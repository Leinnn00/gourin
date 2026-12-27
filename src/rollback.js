// 先読みと巻き戻し。相手の入力を「さっきと同じ」と仮定して進め、違っていたらその時点まで戻って計算し直す
import { clone, digest, step } from './sim/sim.js';
const FR = 1000 / 60, RING = 72, SURE = new Set(['ko', 'end', 'timeup', 'od', 'go', 'count', 'pick', 'pkup', 'rage']); // SURE は確定するまで画面に出さない
const key = e => e.t + '|' + (e.i ?? '') + '|' + (e.n ?? '') + '|' + (e.k ?? '') + '|' + (e.m ?? '');
export class Rollback {
  constructor(S, me, o) { this.S = S; this.me = me; this.delay = o.delay ?? 2; this.max = o.max ?? 9; this.tx = o.send; this.id = o.id || 1; this.f = 0; this.loc = Array(this.delay).fill(0x108); this.rem = []; this.used = []; this.R = -1; this.ack = -1; this.snap = Array(RING); this.rb = Infinity; this.rtt = o.rtt || 0; this.rf = 0; this.rt = 0; this.la = 0; this.ra = 0; this.echo = 0; this.et = 0; this.n = 0; this.sk = 0; this.stall = 0; this.last = 0; this.ev = []; this.held = []; this.shown = []; this.fix = [[0, 0], [0, 0]]; this.dg = new Map(); this.bad = 0; this.st = { rb: 0, fr: 0, mx: 0, skip: 0, stall: 0 }; }
  // 1コマ進める。進めたら true
  tick(I, now, before) {
    this.n++; if (!this.last) this.last = now; if (this.rb < this.f) this.redo();
    if (this.f - this.R - 1 >= this.max + (this.R < 0 ? this.delay : 0)) { this.stall++; this.st.stall++; this.send(now); return false; } this.stall = 0;
    if (this.rt) { this.la += ((this.f - (this.rf + (now - this.rt) / FR)) - this.la) * .1; const ahead = (this.la - this.ra) / 2; if (ahead > .9 && this.n - this.sk > (ahead > 3 ? 2 : 9)) { this.sk = this.n; this.st.skip++; this.send(now); return false; } }
    this.loc[this.f + this.delay] = I; before?.(); this.step(false); this.send(now); return true;
  }
  step(redo) {
    const g = this.f, S = this.S; this.snap[g % RING] = { g, s: clone(S) }; if (g % 60 === 0) this.dg.delete(g); const r = this.rem[g] ?? this.rem[this.R] ?? 0x108, l = this.loc[g] ?? 0x108; this.used[g] = r; step(S, this.me ? [r, l] : [l, r]);
    for (const e of S.ev) { if (SURE.has(e.t)) { this.held.push({ g, e }); continue; } const k = key(e), m = redo && this.shown.find(z => !z.ok && z.k === k && Math.abs(z.g - g) <= 10); if (m) { m.ok = 1; m.g = g; continue; } this.shown.push({ g, k, ok: 1 }); this.ev.push(e); } S.ev = []; this.f++;
  }
  redo() { const S = this.S, to = this.f, r = this.rb, b = S.cars.map(c => [c.x, c.z]); Object.assign(S, clone(this.snap[r % RING].s)); this.f = r; this.held = this.held.filter(h => h.g < r); for (const z of this.shown) if (z.g >= r) z.ok = 0; while (this.f < to) this.step(true); this.rb = Infinity; this.shown = this.shown.filter(z => z.g > to - 45); S.cars.forEach((c, i) => { this.fix[i][0] += b[i][0] - c.x; this.fix[i][1] += b[i][1] - c.z; }); this.st.rb++; this.st.fr += to - r; this.st.mx = Math.max(this.st.mx, to - r); }
  take() { const o = this.ev; this.ev = []; if (this.held.length) this.held = this.held.filter(h => { if (h.g <= this.R) { o.push(h.e); return false; } return true; }); return o; }
  send(now) { const a = this.ack + 1, n = Math.max(0, Math.min(90, this.loc.length - a)), v = new DataView(new ArrayBuffer(38 + n * 2)); let h = -1, d = 0; const c = Math.min(this.R + 1, this.f - 1), k = c - c % 60; if (k > 0) { if (!this.dg.has(k)) { const s = this.snap[k % RING]; if (s && s.g === k && this.rb === Infinity) this.dg.set(k, digest(s.s)); } if (this.dg.has(k)) { h = k; d = this.dg.get(k); } for (const x of this.dg.keys()) if (x < k - 600) this.dg.delete(x); }
    v.setUint8(0, this.id); v.setUint8(1, n); v.setInt32(2, this.f); v.setInt32(6, this.R); v.setInt32(10, a); v.setFloat32(14, this.la); v.setUint32(18, now >>> 0); v.setUint32(22, this.echo); v.setUint16(26, this.et ? Math.min(65535, now - this.et) : 65535); v.setInt32(28, h); v.setUint32(32, d); for (let i = 0; i < n; i++) v.setUint16(38 + i * 2, this.loc[a + i]); this.tx(v.buffer, now); }
  receive(buf, now) { const v = new DataView(buf); if (v.byteLength < 38 || v.getUint8(0) !== this.id) return; const n = v.getUint8(1); if (v.byteLength < 38 + n * 2) return; const f = v.getInt32(2), a = v.getInt32(10); this.last = now; this.ack = Math.max(this.ack, Math.min(v.getInt32(6), this.loc.length - 1)); if (f >= this.rf) { this.rf = f; this.rt = now; this.ra = v.getFloat32(14); this.echo = v.getUint32(18); this.et = now; } const hold = v.getUint16(26); if (hold < 65535) { const r = (now >>> 0) - v.getUint32(22) - hold; if (r >= 0 && r < 5000) this.rtt = this.rtt ? this.rtt + (r - this.rtt) * .08 : r; }
    for (let i = 0; i < n; i++) { const g = a + i; if (g !== this.R + 1) continue; const x = v.getUint16(38 + i * 2); this.rem[g] = x; this.R = g; if (g < this.f && this.used[g] !== x) this.rb = Math.min(this.rb, g); } const h = v.getInt32(28); if (h > 0 && this.dg.has(h) && this.dg.get(h) !== v.getUint32(32)) this.bad++; }
}
export const pickDelay = (ms, relay) => relay ? (ms < 120 ? 4 : 6) : ms < 40 ? 1 : ms < 90 ? 2 : ms < 150 ? 3 : 4;
