// 戦闘の計算。60分の1秒ごとに step。描画やブラウザの機能には触れない（オンラインでは2台で同じ計算をする）
import { PI, sin, cos, atan2, wrap, len2, len3, clamp, lerp, rnd } from './dmath.js';
import { A, PROP, SPAWN, HALF, ground, solid, cast, rampH } from './arena.js';
import { stats, CARS } from './parts.js';
export const DT = 1 / 60, COUNT = 150, OD = 50 * 60, LIMIT = 90 * 60;
export const B = { DRIFT: 1, BOOST: 2, MAIN: 4, SUB: 8, ULT: 16 };
export const packIn = I => (Math.round(clamp(I.st, -1, 1) * 8) + 8) | (Math.round(clamp(I.th, -1, 1) * 8) + 8) << 5 | I.b << 10;
const lock = (a, d) => (a > d ? a - d : 0);
function car(i, L) {
  const [x, z, yaw] = SPAWN[i], st = stats(L.kind, L.parts || {}); if (L.hpMul) st.hp = Math.round(st.hp * L.hpMul); if (L.dmgMul) st.dmg *= L.dmgMul;
  return { i, kind: L.kind, st, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw, yr: 0, gr: 1, sl: 0, hp: st.hp, sh: st.shield || 0, sht: 0, bo: st.boostCap, bon: 0, bt: 0, gz: 0, dr: 0, dc: 0, tb: 0, ty: 0, lk: 0, mcd: 0, heat: 0, oh: 0, sp: 0, scd: 0, sal: 0, salt: 0, dbl: 0, ut: 0, uk: 0, ux: 0, uz: 0, ln: 0, lx: 0, lz: 0, lhit: 0, lch: 1, lcd: 0, stun: 0, slow: 0, burn: 0, inv: 0, n1: 0, n2: 0, mo: 60, rc: 0, ham: 0, saw: 0, mine: 0, cw: 0, dn: 0, alt: 0, rage: 0, ramt: 0, pin: 0, buf: 0, bufT: 0, air: 0, dealt: 0, cmb: 0, cmbT: 0, dead: 0, hk: 0, scr: 0 };
}
export function newSim(seed, loads, opt = {}) { return { f: 0, r: seed | 0, ph: 0, t: 0, fz: 0, cars: loads.map((l, i) => car(i, l)), pr: [], hz: [], pk: { on: 0, t: 8 * 60, k: 0 }, props: Int16Array.from(A.props, p => PROP[p.k].hp), od: 0, win: -1, over: 0, limit: opt.limit ?? LIMIT, id: 1, ev: [] }; }
export function clone(S) { return { ...S, cars: S.cars.map(c => ({ ...c })), pr: S.pr.map(p => ({ ...p })), hz: S.hz.map(h => ({ ...h })), pk: { ...S.pk }, props: S.props.slice(), ev: [] }; }
export function digest(S) { let h = 2166136261; const f = new Float64Array(1), u = new Int32Array(f.buffer), add = v => { f[0] = v; h = Math.imul(h ^ u[0], 16777619); h = Math.imul(h ^ u[1], 16777619); }; add(S.r); add(S.ph); add(S.pr.length); for (const c of S.cars) for (const k of ['x', 'y', 'z', 'vx', 'vz', 'yaw', 'hp', 'gz', 'bo', 'heat', 'mcd']) add(c[k]); for (const p of S.pr) { add(p.x); add(p.z); } return h >>> 0; }
const ev = (S, t, o) => { o.t = t; o.f = S.f; S.ev.push(o); };
const R = S => rnd(S), rr = (S, a) => (rnd(S) * 2 - 1) * a;
const dmgMul = (S, c) => c.st.dmg * (c.st.p.n_adr && c.hp < c.st.hp * .4 ? 1.3 : 1) * (c.rage === 2 ? 1.4 : 1) * (S.od ? 1.35 : 1);

// ダメージ。kind: 'b'=弾 's'=砲撃 'm'=近接 'f'=炎 'x'=爆風
export function hurt(S, t, a, d, kind, o = {}) {
  if (t.dead || S.ph !== 1 || t.inv > 0) return 0; const st = t.st; let crit = 0;
  if (a && !o.raw) { d *= dmgMul(S, a); if (a.st.crit && kind !== 'f' && R(S) < a.st.crit) { d *= 1.8; crit = 1; } }
  if (st.front && o.dx !== undefined && kind !== 'm' && kind !== 'f' && !o.ap) { const k = -(o.dx * sin(t.yaw) + o.dz * cos(t.yaw)); if (k > .5) d *= 1 - st.front * (kind === 'b' ? 1 : .5); }
  if (t.ln > 0) d *= .5;
  if (st.p.r_react && d >= 45 && t.rc <= 0) { d *= .3; t.rc = 540; ev(S, 'react', { i: t.i, x: t.x, y: t.y + 1, z: t.z }); const e = S.cars[1 - t.i]; if (len2(e.x - t.x, e.z - t.z) < 8) { hurt(S, e, t, 55 * st.p.r_react, 'x'); push(e, t, 14); } }
  t.sht = 240; if (t.sh > 0) { const s = Math.min(t.sh, d); t.sh -= s; d -= s; if (t.sh <= 0) ev(S, 'shbreak', { i: t.i }); if (d <= 0) { ev(S, 'shhit', { i: t.i, x: o.x ?? t.x, y: o.y ?? t.y + 1, z: o.z ?? t.z }); return s; } }
  if (t.hp - d <= 0 && st.p.y_rage && !t.rage) { d = Math.max(0, t.hp - 1); t.rage = 2; t.inv = 150; ev(S, 'rage', { i: t.i }); }
  t.hp -= d; t.gz = Math.min(100, t.gz + d * .035 * st.gauge);
  if (a) { a.dealt += d; a.gz = Math.min(100, a.gz + d * .068 * a.st.gauge * (S.od ? 1.5 : 1)); a.cmb++; a.cmbT = 100; if (kind === 'm' && a.st.p.y_vamp) { const h = d * .1 * a.st.p.y_vamp; heal(S, a, h); } }
  ev(S, 'hit', { i: t.i, d, k: kind, crit, x: o.x ?? t.x, y: o.y ?? t.y + 1, z: o.z ?? t.z, dx: o.dx || 0, dz: o.dz || 0 });
  if (t.hp <= 0) { t.hp = 0; t.dead = 1; S.fz = Math.max(S.fz, 10); ev(S, 'ko', { i: t.i, x: t.x, y: t.y, z: t.z, dx: o.dx || 0, dz: o.dz || 0 }); }
  return d;
}
const heal = (S, c, h) => { if (c.dead) return; const b = c.hp; c.hp = Math.min(c.st.hp, c.hp + h); if (c.hp - b >= 5) ev(S, 'heal', { i: c.i, d: c.hp - b }); };
const push = (t, a, p, up = 0) => { const dx = t.x - a.x, dz = t.z - a.z, l = len2(dx, dz) || 1; p /= t.st.mass; t.vx += dx / l * p; t.vz += dz / l * p; if (up) { t.vy = Math.max(t.vy, up); t.gr = 0; } };
// 爆発。車・置物・機雷にまとめて効く
function blast(S, x, y, z, r, d, a, o = {}) {
  ev(S, 'boom', { x, y, z, r, k: o.k || 'x', i: a ? a.i : -1 });
  for (const t of S.cars) { if (a && t.i === a.i) continue; const l = len3(t.x - x, t.y + .8 - y, t.z - z) - t.st.r * .6; if (l < r) { const k = clamp(1 - Math.max(0, l) / r * .6, 0, 1), q = len2(t.x - x, t.z - z) || 1; hurt(S, t, a, d * k, o.hk || 's', { x: t.x + (x - t.x) * .5, y: Math.max(y, t.y + .6), z: t.z + (z - t.z) * .5, dx: (t.x - x) / q, dz: (t.z - z) / q }); if (o.kb) push(t, { x, z }, o.kb * k, o.up ? o.up * k : 0); if (d * k > 60) S.fz = Math.max(S.fz, 4); } }
  for (const p of A.props) if (S.props[p.i] > 0 && len2(p.x - x, p.z - z) < r + PROP[p.k].r && y < PROP[p.k].h + r) hitProp(S, p, d + 20, a, p.x - x, p.z - z);
}
function hitProp(S, p, d, a, dx, dz) {
  if (S.props[p.i] <= 0) return; S.props[p.i] = Math.max(0, S.props[p.i] - d); if (S.props[p.i] > 0) { ev(S, 'phit', { n: p.i }); return; }
  const q = PROP[p.k], y = groundAt(p.x, p.z), l = len2(dx, dz) || 1; ev(S, 'pbreak', { n: p.i, x: p.x, y, z: p.z, dx: dx / l, dz: dz / l, i: a ? a.i : -1 });
  if (a) { a.gz = Math.min(100, a.gz + 1.2 * a.st.gauge); a.bo = Math.min(a.st.boostCap, a.bo + (a.st.p.n_smash ? 18 : 7)); a.scr++; if (a.st.p.n_smash) heal(S, a, 13); }
  if (q.boom) S.hz.push({ k: 'fuse', x: p.x, y, z: p.z, t: 5, o: a ? a.i : -1, r: 7.5 * (q.boom < 1 ? .75 : 1), d: 110 * q.boom, id: S.id++ });
}
const groundAt = (x, z) => ground(x, z, 5);
const shot = (S, c, k, x, y, z, vx, vy, vz, o) => { const p = { k, o: c.i, x, y, z, vx, vy, vz, t: 60, d: 10, r: 0, g: 0, hm: 0, id: S.id++, n: 0, ...o }; S.pr.push(p); return p; };

// 狙う向き。相手が射界に入って見えていれば、動きを先読みして狙う
function aim(S, c, e, speed, arc, lead = .9, y0 = 1.3) {
  const f = c.yaw; if (e.dead || !c.lk) return { a: f, p: 0, on: 0 };
  let tx = e.x, tz = e.z, d = len2(tx - c.x, tz - c.z); if (speed) { const t = d / speed; tx += e.vx * t * lead; tz += e.vz * t * lead; }
  const a = atan2(tx - c.x, tz - c.z); if (Math.abs(wrap(a - f)) > arc) return { a: f, p: 0, on: 0 };
  d = len2(tx - c.x, tz - c.z); return { a, p: atan2(e.y + .8 - (c.y + y0), Math.max(d, 3)), on: 1, d };
}
const ready = (c, b) => (c.pin & b) || (c.buf & b && c.bufT > 0);
const used = (c, b) => { c.buf &= ~b; };

function weapons(S, c, e) {
  const st = c.st, P = st.p, on = c.pin, cdr = st.cdr; if (c.mcd > 0) c.mcd--; if (c.scd > 0) c.scd--; if (c.oh > 0) { c.oh--; if (!c.oh) { c.heat = 0; ev(S, 'cool', { i: c.i }); } }
  const s = sin(c.yaw), k = cos(c.yaw), wx = (a, f) => c.x + k * a + s * f, wz = (a, f) => c.z - s * a + k * f;
  if (c.stun > 0) return;
  // ---- 主兵装
  if (c.kind === 'red' || c.kind === 'boss') {
    const L = 1 + .25 * (P.r_barrel || 0), sp = 96 * L, g = aim(S, c, e, P.r_rail ? 0 : sp, 2.2, .88, 2), want = g.on ? wrap(g.a - c.yaw) : 0; c.ty = wrap(c.ty + clamp(wrap(want - c.ty), -.11, .11));
    if (on & B.MAIN && c.mcd <= 0 && c.ut <= 0) {
      c.mcd = Math.round((c.kind === 'boss' ? 74 : 62) * cdr); c.n1++; const nuke = P.r_nuke && c.n1 % 4 === 0, nb = c.kind === 'boss' ? 2 : 1 + (P.r_twin || 0), D = (c.kind === 'boss' ? 82 : 140) * (1 + .22 * (P.r_barrel || 0)) * [1, .66, .52][nb - 1] * (P.r_rail ? 1.12 : 1) * (nuke ? 2.4 : 1), ya = c.yaw + c.ty, ty = c.kind === 'boss' ? 2.7 : 2.1, r0 = 3.4;
      for (let n = 0; n < nb; n++) { const off = nb === 1 ? 0 : nb === 2 ? (n ? .45 : -.45) : (n - 1) * .9, a = ya + (nb > 1 ? (n - (nb - 1) / 2) * .022 : 0) + rr(S, c.kind === 'boss' ? .02 : .006), sx = sin(a), cz = cos(a), x = c.x + sin(ya) * r0 + cos(ya) * off - s * .7, z = c.z + cos(ya) * r0 - sin(ya) * off - k * .7, py = g.on ? g.p : 0;
        if (P.r_rail) rail(S, c, e, x, c.y + ty, z, sx, sin(py), cz, D, nuke); else shot(S, c, 'shell', x, c.y + ty, z, sx * sp, sin(py) * sp, cz * sp, { d: D, r: nuke ? 9.5 : 4.8, t: 70, n: nuke ? 1 : 0 }); }
      c.vx -= sin(ya) * 5; c.vz -= cos(ya) * 5; ev(S, 'cannon', { i: c.i, a: ya, n: nb, nuke: nuke ? 1 : 0, rail: P.r_rail ? 1 : 0 });
    }
    if (c.kind === 'boss' && c.lk && !e.dead && c.ut <= 0) { c.cw = c.cw > 0 ? c.cw - 1 : 6; if (!c.cw && S.f % 240 < 110) { c.alt ^= 1; const q = aim(S, c, e, 105, 1.2, .8, 2.4), a = q.a + rr(S, .05), m = c.alt ? 1.7 : -1.7; shot(S, c, 'bul', wx(m, 3.6), c.y + 2.3, wz(m, 3.6), sin(a) * 105, sin(q.p) * 105, cos(a) * 105, { d: 9, t: 50 }); ev(S, 'gun', { i: c.i, m: c.alt ? 0 : 1, a }); } }
  } else if (c.kind === 'blue') {
    const g = aim(S, c, e, 125, 1.05, .92); c.ty = wrap(c.ty + clamp(wrap((g.on ? wrap(g.a - c.yaw) : 0) - c.ty), -.2, .2)); const act = on & B.MAIN && c.oh <= 0 && c.ut <= 0;
    if (act) {
      c.sp = Math.min(1, c.sp + 1 / 80); if (c.mcd <= 0) {
        const rate = (1 + .22 * (P.b_gat || 0)) * (P.b_after && c.bon ? 1.5 : 1) * (P.b_storm ? 1 + c.sp : 1); c.alt += 1; c.mcd += 5.4 * cdr / rate; if (c.mcd < 1) c.mcd = 1; const pairs = 1 + (P.b_side || 0), D = 10.2 * (1 + .18 * (P.b_ap || 0)) * [1, .72, .6][pairs - 1], sp = 125;
        for (let q = 0; q < pairs; q++) for (const m of [1, -1]) { if ((c.alt + (m > 0 ? 1 : 0)) & 1 && pairs === 1 && false) continue; const a = c.yaw + c.ty + rr(S, .02) + m * .004, ox = [.95, 1.35, .85][q] * m, oz = [2.6, 1.5, .2][q], x = wx(ox, oz), z = wz(ox, oz); shot(S, c, 'bul', x, c.y + [1.2, .85, 1.6][q], z, sin(a) * sp, sin(g.p + rr(S, .008)) * sp, cos(a) * sp, { d: D * .5 * (1 + .0), t: 46, hm: P.b_home ? 1.5 : 0, n: P.b_rico ? 2 : 0 }); }
        ev(S, 'gun', { i: c.i, m: 2, a: c.yaw + c.ty, n: pairs }); c.heat += 1.95 / rate * (1 - .35 * (P.b_cool || 0)) * (P.b_storm ? .7 : 1); if (c.heat >= 100) { c.heat = 100; c.oh = 84; c.sp = 0; ev(S, 'over', { i: c.i }); }
      }
    } else { c.sp = Math.max(0, c.sp - 1 / 40); if (c.oh <= 0) c.heat = Math.max(0, c.heat - 42 * DT); }
  } else if (c.kind === 'yellow') {
    c.ty = wrap(c.ty + clamp(wrap((c.lk ? wrap(atan2(e.x - c.x, e.z - c.z) - c.yaw) : 0) - c.ty), -.14, .14)); const mx = P.y_nitro ? 2 : 1; if (c.lch < mx) { c.lcd--; if (c.lcd <= 0) { c.lch++; c.lcd = Math.round((P.y_nitro ? 104 : 88) * cdr); } }
    if (ready(c, B.MAIN) && c.lch > 0 && c.ln <= 0 && c.ut <= 0 && c.mcd <= 0) { used(c, B.MAIN); if (c.lch === mx) c.lcd = Math.round((P.y_nitro ? 104 : 88) * cdr); c.lch--; const g = aim(S, c, e, 62, 1.45, .8), a = g.on ? g.a : c.yaw; c.ln = Math.round(19 * (P.y_drill ? 1.35 : 1)); c.lx = sin(a); c.lz = cos(a); c.lhit = 0; c.mcd = 6; c.n1++; ev(S, 'lunge', { i: c.i, a }); if (P.y_wave) shot(S, c, 'wave', c.x + c.lx * 3, c.y + .6, c.z + c.lz * 3, c.lx * 58, 0, c.lz * 58, { d: 40, t: 30, r: 2.6 }); }
  }
  // ---- 副兵装
  if (ready(c, B.SUB) && c.scd <= 0 && c.ut <= 0 && c.ln <= 0) { used(c, B.SUB); fireSub(S, c, e); if (P.n_double) c.dbl = 26; }
  if (c.dbl > 0 && --c.dbl === 0) { const q = c.scd; fireSub(S, c, e); c.scd = q; }
  if (c.sal > 0 && --c.salt <= 0) { c.salt = 5; c.sal--; const m = c.sal & 1 ? 1 : -1, a = c.yaw + m * (.35 + R(S) * .3), x = wx(m * 1.3, .2), z = wz(m * 1.3, .2); shot(S, c, 'mis', x, c.y + 2.2, z, sin(a) * 20 + c.vx * .5, 7 + R(S) * 4, cos(a) * 20 + c.vz * .5, { d: P.r_nuke ? 44 : 38, r: 3.2, t: 200, hm: 3.8 }); ev(S, 'mfire', { i: c.i, x, y: c.y + 2.2, z }); }
  // ---- 必殺
  if (ready(c, B.ULT) && c.gz >= 100 && c.ut <= 0 && c.ln <= 0 && !e.dead) { used(c, B.ULT); c.gz = 0; S.fz = 38; c.ut = c.kind === 'yellow' ? 96 : c.kind === 'blue' ? 190 : 110; c.uk = 0; c.inv = Math.max(c.inv, c.kind === 'yellow' ? 62 : 20); if (c.kind === 'yellow') { c.vy = 27; c.gr = 0; } ev(S, 'ult', { i: c.i }); }
  if (c.ut > 0) { c.ut--; c.uk++;
    if (c.kind === 'red' || c.kind === 'boss') { if (c.uk > 8 && c.uk % 4 === 0) { const m = (c.uk >> 2) & 1 ? 1 : -1, a = c.yaw + rr(S, 1.2); shot(S, c, 'rkt', wx(m * 1.4, -.4), c.y + 2.3, wz(m * 1.4, -.4), sin(a) * 9 + c.vx * .3, 34 + R(S) * 8, cos(a) * 9 + c.vz * .3, { d: 41, r: 4.4, t: 260, hm: 1, n: 30 + Math.floor(R(S) * 14) }); ev(S, 'mfire', { i: c.i, x: wx(m * 1.4, -.4), y: c.y + 2.6, z: wz(m * 1.4, -.4) }); } }
    else if (c.kind === 'blue') { if (c.uk % 2 === 0) { const m = c.uk & 2 ? 1 : -1, b = atan2(e.x - c.x, e.z - c.z), a = b + m * (.25 + R(S) * .75), x = c.x + sin(a) * 1.6, z = c.z + cos(a) * 1.6; shot(S, c, 'bul', x, c.y + 1.4, z, sin(a) * 80, 5 + R(S) * 9, cos(a) * 80, { d: 6.6, t: 80, hm: 6.5, n: 0 }); ev(S, 'gun', { i: c.i, m: 3, a, x, z }); } }
    else { const T = 62; if (c.uk < T) { const d = len2(e.x - c.x, e.z - c.z), v = Math.min(46, d * 4.2); const a = atan2(e.x + e.vx * .1 - c.x, e.z + e.vz * .1 - c.z); if (c.uk < 50) { c.ux = lerp(c.ux, sin(a) * v, .25); c.uz = lerp(c.uz, cos(a) * v, .25); } else { c.ux *= .8; c.uz *= .8; } c.vx = c.ux; c.vz = c.uz; c.yaw = wrap(c.yaw + clamp(wrap(a - c.yaw), -.12, .12)); if (c.uk === 34) { ev(S, 'mark', { i: c.i }); } if (c.uk > 26 && c.uk < 50) c.vy = Math.max(c.vy, 1.5); if (c.uk === 50) c.vy = -8; if (c.uk > 50) c.vy = -78; c.gr = 0; }
      if ((c.uk >= 52 && c.y <= groundAt(c.x, c.z) + .4) || c.uk === 95) { c.y = groundAt(c.x, c.z); c.gr = 1; c.vy = 0; c.ut = 0; c.inv = 20; blast(S, c.x, c.y + .5, c.z, 12, 260, c, { k: 'slam', hk: 'm', kb: 26, up: 11 }); S.fz = Math.max(S.fz, 8); c.vx = c.vz = 0; } } }
  auto(S, c, e, s, k);
}
function fireSub(S, c, e) {
  const P = c.st.p, cdr = c.st.cdr, s = sin(c.yaw), k = cos(c.yaw);
  if (c.kind === 'red' || c.kind === 'boss') { c.sal = (c.kind === 'boss' ? 6 : 4) + 3 * (P.r_pod || 0); c.salt = 0; c.scd = Math.round(380 * cdr); ev(S, 'sub', { i: c.i }); }
  else if (c.kind === 'blue') { const g = aim(S, c, e, 110, 1.3, .9), a = g.a; for (let n = 0; n < 14; n++) { const q = a + rr(S, .17), v = 96 + R(S) * 30; shot(S, c, 'pel', c.x + s * 2.6, c.y + 1, c.z + k * 2.6, sin(q) * v, (g.on ? sin(g.p) * v : 0) + rr(S, 5), cos(q) * v, { d: 13, t: 17 }); } c.vx -= sin(a) * 13; c.vz -= cos(a) * 13; c.inv = Math.max(c.inv, 9); c.scd = Math.round(290 * cdr * (1 - .2 * (P.b_cool || 0))); ev(S, 'scatter', { i: c.i, a }); }
  else { const w = P.y_wire || 0, g = aim(S, c, e, 92, 1.7, .95), a = g.a; shot(S, c, 'hook', c.x + sin(a) * 1.5, c.y + 1.9, c.z + cos(a) * 1.5, sin(a) * 92, sin(g.p) * 92, cos(a) * 92, { d: 30, t: Math.round(23 * (1 + .25 * w)), n: w }); c.scd = Math.round(350 * cdr * (1 - .2 * w)); ev(S, 'hookf', { i: c.i, a }); }
}
// 自動で働くパーツ
function auto(S, c, e, s, k) {
  const P = c.st.p, d = len2(e.x - c.x, e.z - c.z), live = !e.dead && S.ph === 1; if (c.rc > 0 && --c.rc === 0) ev(S, 'rearm', { i: c.i });
  if (P.r_mortar && live && --c.mo <= 0) { c.mo = 165; for (let n = 0; n < P.r_mortar; n++) { const T = 1.25, tx = e.x + e.vx * T * .7 + rr(S, 3), tz = e.z + e.vz * T * .7 + rr(S, 3), G = 34, x = c.x - s * 2, z = c.z - k * 2; shot(S, c, 'mor', x, c.y + 2.6, z, (tx - x) / T, (0 - c.y - 2.6 + .5 * G * T * T) / T, (tz - z) / T, { d: 86, r: 4.8, g: G, t: 130 }); S.hz.push({ k: 'aim', x: tx, y: 0, z: tz, t: 75, o: c.i, r: 4.6, d: 0, id: S.id++ }); ev(S, 'mfire', { i: c.i, x, y: c.y + 2.8, z, m: 1 }); } }
  if (P.r_flame && live && d < 13 && Math.abs(wrap(atan2(e.x - c.x, e.z - c.z) - c.yaw)) < .75) { c.fl = 1; if (S.f % 6 === 0) { hurt(S, e, c, 12, 'f'); e.burn = Math.max(e.burn, 60); } if (S.f % 3 === 0) ev(S, 'flame', { i: c.i }); }
  if (P.b_drone && live) for (let n = 0; n < P.b_drone; n++) if ((S.f + n * 6) % 13 === 0 && c.lk && d < 55) { const q = drone(S.f, c, n), a = atan2(e.x + e.vx * d / 110 * .8 - q[0], e.z + e.vz * d / 110 * .8 - q[2]) + rr(S, .03); shot(S, c, 'bul', q[0], q[1], q[2], sin(a) * 110, sin(atan2(e.y + .8 - q[1], Math.max(4, d))) * 110, cos(a) * 110, { d: 4.6, t: 40 }); ev(S, 'dgun', { i: c.i, n }); }
  if (P.b_ciws && live && S.f % 5 === 0) { let m = null, md = 17; for (const p of S.pr) if (p.o !== c.i && (p.k === 'mis' || p.k === 'rkt' || p.k === 'mor')) { const l = len3(p.x - c.x, p.y - c.y - 2, p.z - c.z); if (l < md) { md = l; m = p; } } if (m) { m.t = 0; m.cut = 1; ev(S, 'zap', { i: c.i, x: m.x, y: m.y, z: m.z }); c.cw = atan2(m.x - c.x, m.z - c.z); } else if (c.lk && d < 46) { const a = atan2(e.x + e.vx * d / 125 * .85 - c.x, e.z + e.vz * d / 125 * .85 - c.z) + rr(S, .03); c.cw = a; shot(S, c, 'bul', c.x + sin(a) * 1.4, c.y + 2.2, c.z + cos(a) * 1.4, sin(a) * 125, sin(atan2(e.y + .8 - c.y - 2.2, Math.max(4, d))) * 125, cos(a) * 125, { d: 3, t: 40 }); ev(S, 'gun', { i: c.i, m: 4, a }); } }
  if (P.y_saw && live && c.saw <= 0 && d < 4.6 + .3 * P.y_saw && Math.abs(e.y - c.y) < 2) { c.saw = 7; hurt(S, e, c, 3 + 3.2 * P.y_saw, 'm', { x: (c.x + e.x) / 2, y: c.y + 1, z: (c.z + e.z) / 2 }); ev(S, 'grind', { x: (c.x + e.x) / 2, y: c.y + 1, z: (c.z + e.z) / 2 }); } if (c.saw > 0) c.saw--;
  if (P.y_hammer) { if (c.ham > 0) { c.ham--; if (c.ham === 132 && live) { ev(S, 'hammer', { i: c.i, x: c.x + s * 3, y: c.y, z: c.z + k * 3 }); if (d < 7.4) { hurt(S, e, c, 74, 'm'); push(e, c, 15, 5); S.fz = Math.max(S.fz, 5); } } } else if (live && d < 6.4 && Math.abs(e.y - c.y) < 3) { c.ham = 144; ev(S, 'hamup', { i: c.i }); } }
  if (P.n_repair && live && c.hp < c.st.hp) c.hp = Math.min(c.st.hp, c.hp + 8 * P.n_repair * DT);
  if (P.n_mine && live && (c.bon || c.dr) && --c.mine <= 0) { c.mine = 78 - 22 * (P.n_mine - 1); S.hz.push({ k: 'mine', x: c.x - s * 3, y: groundAt(c.x - s * 3, c.z - k * 3), z: c.z - k * 3, t: 15 * 60, o: c.i, r: 3, d: 54, id: S.id++ }); ev(S, 'mined', { x: c.x - s * 3, z: c.z - k * 3 }); }
}
// 子機の位置（見た目とも共通）
export function drone(f, c, n) { const a = f * .035 + n * PI; return [c.x + sin(a) * 2.9, c.y + 3.2 + sin(f * .06 + n * 2) * .3, c.z + cos(a) * 2.9]; }
function rail(S, c, e, x, y, z, dx, dy, dz, D, nuke) {
  const L = 95, w = cast(x, y, z, x + dx * L, y + dy * L, z + dz * L); let end = L * w; const px = e.x - x, py = e.y + .9 - y, pz = e.z - z, t = px * dx + py * dy + pz * dz, off = len3(px - dx * t, py - dy * t, pz - dz * t);
  for (const p of A.props) if (S.props[p.i] > 0) { const q = (p.x - x) * dx + (p.z - z) * dz; if (q > 0 && q < end && len2(p.x - x - dx * q, p.z - z - dz * q) < PROP[p.k].r + .6) hitProp(S, p, 200, c, dx, dz); }
  if (t > 0 && t < end && off < e.st.r + .5) { hurt(S, e, c, D, 's', { x: x + dx * t, y: y + dy * t, z: z + dz * t, dx, dz }); push(e, c, 10); S.fz = Math.max(S.fz, 5); burnZone(S, c, x + dx * t, z + dz * t); if (nuke) blast(S, x + dx * t, y, z + dz * t, 9, 70, c, { k: 'nuke', kb: 14, up: 6 }); }
  const hx = x + dx * end, hy = Math.max(.2, y + dy * end), hz = z + dz * end; ev(S, 'rail', { i: c.i, x, y, z, hx, hy, hz, nuke: nuke ? 1 : 0 });
}
function burnZone(S, c, x, z) { const n = c.st.p.r_fire || 0; if (n) S.hz.push({ k: 'fire', x, y: groundAt(x, z), z, t: 190, o: c.i, r: 3.6, d: 26 + 18 * n, id: S.id++ }); }

function move(S, c, I, e) {
  const st = c.st, s0 = sin(c.yaw), k0 = cos(c.yaw); let vf = c.vx * s0 + c.vz * k0, vr = c.vx * k0 - c.vz * s0;
  const stun = c.stun > 0 || c.dead, th = stun ? 0 : I.th, sr = stun ? 0 : I.st, adr = st.p.n_adr && c.hp < st.hp * .4 ? 1.1 : 1, sl = c.slow > 0 ? .6 : 1; if (c.stun > 0) c.stun--; if (c.slow > 0) c.slow--;
  if (c.ut > 0 && c.kind === 'yellow') { c.x += c.vx * DT; c.z += c.vz * DT; c.vy -= 30 * DT; c.y = Math.max(groundAt(c.x, c.z), c.y + c.vy * DT); collide(S, c); return; }
  if (c.ln > 0) { // 突進
    c.ln--; const ta = atan2(e.x - c.x, e.z - c.z), a = atan2(c.lx, c.lz), dd = len2(e.x - c.x, e.z - c.z); let na = a; if (!c.lhit && !e.dead && c.lk && Math.abs(wrap(ta - a)) < 1.3 && dd > 2) na = a + clamp(wrap(ta - a), -.045, .045); c.lx = sin(na); c.lz = cos(na); const v = 58 * sl; c.vx = c.lx * v; c.vz = c.lz * v; c.yaw = wrap(c.yaw + clamp(wrap(na - c.yaw), -.3, .3)); if (c.ln === 0) { c.vx *= .52; c.vz *= .52; }
    const w = st.p.y_plasma ? 1.6 : 0; if (!c.lhit && !e.dead && dd < st.r + e.st.r + .9 + w && Math.abs(e.y - c.y) < 2.6) lungeHit(S, c, e);
  } else {
    const bw = I.b & B.BOOST && !stun && c.bo > 0 && (c.bon || c.bo > 12); if (bw) { if (!c.bon) { ev(S, 'boost', { i: c.i }); vf += 7; } c.bon = 1; c.bo -= 30 * DT; if (c.bo <= 0) { c.bo = 0; c.bon = 0; } c.bt = 24; } else { c.bon = 0; if (c.bt > 0) c.bt--; else c.bo = Math.min(st.boostCap, c.bo + st.boostRegen * DT); }
    if (c.tb > 0) c.tb--; const top = (c.bon ? st.boostTop : c.tb > 0 ? lerp(st.top, st.boostTop, .75) : st.top) * adr * sl * (c.ut > 0 && c.kind === 'blue' ? 1.3 : 1);
    if (c.gr) {
      const go = c.bon ? Math.max(th, .85) : th, want = go >= 0 ? go * top : go * st.top * .55, acc = (Math.abs(want) < Math.abs(vf) && want * vf >= 0 ? (go === 0 ? 11 : vf > top ? 16 : 14) : want * vf < 0 ? st.acc * 2.1 : c.bon || c.tb > 0 ? st.acc * 2.2 : st.acc * (1.25 - .7 * clamp(Math.abs(vf) / st.top, 0, 1))); vf += clamp(want - vf, -acc * DT, acc * DT);
      // ドリフト
      if (!c.dr && I.b & B.DRIFT && Math.abs(sr) > .25 && vf > 11 && !stun) { c.dr = sr > 0 ? 1 : -1; c.dc = 0; ev(S, 'drift', { i: c.i }); }
      if (c.dr && (!(I.b & B.DRIFT) || vf < 7 || stun)) { const lv = c.dc >= 95 ? 3 : c.dc >= 55 ? 2 : c.dc >= 24 ? 1 : 0; if (lv && !stun) { c.tb = 18 + lv * 14; vf += 4 + lv * 4; c.bo = Math.min(st.boostCap, c.bo + 8 * lv); ev(S, 'turbo', { i: c.i, lv }); } c.dr = 0; c.dc = 0; }
      if (c.dr) { c.dc += (1 + Math.abs(vr) * .02) * (st.p.n_wing ? 1.8 : 1); c.gz = Math.min(100, c.gz + 2.6 * DT * st.gauge); }
      const g = c.dr ? 2.0 : st.grip * (I.b & B.DRIFT ? .55 : 1); vr -= vr * Math.min(1, g * DT);
      const sp = clamp(Math.abs(vf) / 9, .45, 1) * (vf < -1 ? -1 : 1), hi = 1 - .22 * clamp((Math.abs(vf) - st.top) / 20, 0, 1), tr = c.dr ? st.turn * (1.28 + .38 * sr * c.dr) * c.dr : sr * st.turn * sp * hi; c.yr = lerp(c.yr, tr, c.dr ? .16 : .24); if (c.dr) vr += -c.yr * vf * DT * .35;
    } else { c.yr = lerp(c.yr, sr * st.turn * .7, .08); if (c.bon) vf += clamp(top - vf, 0, 20 * DT); c.dr = 0; }
    c.yaw = wrap(c.yaw + c.yr * DT); const s = sin(c.yaw), k = cos(c.yaw), keep = c.dr ? .12 : .55; // 向きを変えた分だけ速度も向きに付いてくる
    const wx = vf * s0 + vr * k0, wz = vf * k0 - vr * s0; let f2 = wx * s + wz * k, r2 = wx * k - wz * s; if (c.gr && Math.abs(r2) > .01) { const q = r2 * keep * (c.dr ? .3 : .22); r2 -= q; f2 += Math.abs(q) * .55 * (f2 >= 0 ? 1 : -1) * (c.dr ? 1 : .6); }
    c.vx = s * f2 + k * r2; c.vz = k * f2 - s * r2;
  }
  c.x += c.vx * DT; c.z += c.vz * DT; collide(S, c);
  // 高さ
  const g = ground(c.x, c.z, c.y); if (c.gr) { const dy = (g - c.y) / DT; if (g > c.y || dy > c.sl - 9) { c.sl = lerp(c.sl, clamp(dy, -22, 22), .5); c.y = g; } else { c.gr = 0; c.vy = clamp(c.sl, 0, 13) * (c.bon ? 1.25 : 1); c.air = 0; if (c.vy > 3) ev(S, 'jump', { i: c.i }); } }
  if (!c.gr) { c.air++; c.vy -= 30 * DT; c.y += c.vy * DT; if (c.y <= g) { c.y = g; c.gr = 1; if (c.vy < -7) ev(S, 'land', { i: c.i, v: -c.vy }); if (c.air > 38) c.bo = Math.min(st.boostCap, c.bo + 15); c.vy = 0; c.sl = 0; } }
  for (const p of A.pads) if (c.gr && c.y < .3 && Math.abs(p.x - c.x) < 2.6 && Math.abs(p.z - c.z) < 2.6 && c.tb < 20) { const px = sin(p.ya), pz = cos(p.ya), a = c.vx * px + c.vz * pz; if (a > 3) { const v = Math.max(44, a); c.vx = lerp(c.vx, px * v, .8); c.vz = lerp(c.vz, pz * v, .8); c.yaw = wrap(c.yaw + clamp(wrap(p.ya - c.yaw), -.5, .5)); c.tb = 46; ev(S, 'pad', { i: c.i, x: p.x, z: p.z }); } }
}
function lungeHit(S, c, e) {
  const P = c.st.p; c.lhit = 1; c.n2++; const pile = P.y_pile && c.n2 % 3 === 0; let d = 114 * c.st.ram / 1.7 * (P.y_plasma ? 1.2 : 1) * (P.y_drill ? 1.08 : 1) * (pile ? 2 : 1); const q = { x: (c.x + e.x) / 2, y: c.y + 1, z: (c.z + e.z) / 2, dx: c.lx, dz: c.lz };
  hurt(S, e, c, d, 'm', q); if (P.y_drill) { e.stun = Math.max(e.stun, 16); hurt(S, e, c, 14, 'm', q); } if (P.y_plasma) e.burn = Math.max(e.burn, 150); push(e, { x: e.x - c.lx, z: e.z - c.lz }, pile ? 40 : 27, pile ? 9 : 4.5); S.fz = Math.max(S.fz, pile ? 11 : 6); if (!P.y_drill) { c.ln = 0; c.vx *= .3; c.vz *= .3; } c.gz = Math.min(100, c.gz + 4 * c.st.gauge); ev(S, 'smash', { i: c.i, ...q, pile: pile ? 1 : 0 });
}
function collide(S, c) {
  const r = c.st.r; let hit = 0, hx = 0, hz = 0; const wall = (nx, nz) => { const vn = c.vx * nx + c.vz * nz; if (vn < 0) { if (vn < -6) { hit = Math.max(hit, -vn); hx = nx; hz = nz; } c.vx -= nx * vn * 1.25; c.vz -= nz * vn * 1.25; const a = atan2(c.vx, c.vz); if (vn > -26 && c.vx * sin(c.yaw) + c.vz * cos(c.yaw) > 3) c.yaw = wrap(c.yaw + clamp(wrap(a - c.yaw), -.06, .06)); } };
  const rect = (b, h) => { if (h <= c.y + .75) return; const px = clamp(c.x, b.x0, b.x1), pz = clamp(c.z, b.z0, b.z1), dx = c.x - px, dz = c.z - pz, d = dx * dx + dz * dz; if (d >= r * r) return; if (d > 0) { const l = Math.sqrt(d); c.x = px + dx / l * r; c.z = pz + dz / l * r; wall(dx / l, dz / l); } else { const q = [c.x - b.x0, b.x1 - c.x, c.z - b.z0, b.z1 - c.z]; let m = 0; for (let i = 1; i < 4; i++) if (q[i] < q[m]) m = i; if (m === 0) { c.x = b.x0 - r; wall(-1, 0); } else if (m === 1) { c.x = b.x1 + r; wall(1, 0); } else if (m === 2) { c.z = b.z0 - r; wall(0, -1); } else { c.z = b.z1 + r; wall(0, 1); } } };
  for (const b of A.boxes) rect(b, b.h); for (const q of A.ramps) { const h = rampH(q, clamp(c.x, q.x0, q.x1), clamp(c.z, q.z0, q.z1)); if (h > c.y + .95) rect(q, h); }
  const H = HALF - r; if (c.x > H) { c.x = H; wall(-1, 0); } if (c.x < -H) { c.x = -H; wall(1, 0); } if (c.z > H) { c.z = H; wall(0, -1); } if (c.z < -H) { c.z = -H; wall(0, 1); }
  if (hit && S.f - c.hk > 12) { c.hk = S.f; ev(S, 'wall', { i: c.i, v: hit, x: c.x - hx * r, y: c.y + .6, z: c.z - hz * r }); }
  if (S.ph === 1 || S.ph === 2) for (const p of A.props) { if (S.props[p.i] <= 0) continue; const q = PROP[p.k], dx = c.x - p.x, dz = c.z - p.z, m = r * .92 + q.r; if (dx * dx + dz * dz > m * m || c.y > q.h) continue; const sp = len2(c.vx, c.vz); if (sp > 8 || q.hp < 10) { hitProp(S, p, 999, c, c.vx, c.vz); const k = q.hp >= 90 ? .9 : .975; c.vx *= k; c.vz *= k; } else { const l = len2(dx, dz) || 1; c.x = p.x + dx / l * m; c.z = p.z + dz / l * m; } }
}
function carcar(S) {
  const [a, b] = S.cars; if (a.dead || b.dead) return; const dx = b.x - a.x, dz = b.z - a.z, m = (a.st.r + b.st.r) * .92, d2 = dx * dx + dz * dz; if (a.ramt > 0) a.ramt--; if (d2 >= m * m || Math.abs(a.y - b.y) > 1.9) return;
  const d = Math.sqrt(d2) || .01, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0, tm = a.st.mass + b.st.mass, ov = m - d; a.x -= nx * ov * b.st.mass / tm; a.z -= nz * ov * b.st.mass / tm; b.x += nx * ov * a.st.mass / tm; b.z += nz * ov * a.st.mass / tm;
  const va = a.vx * nx + a.vz * nz, vb = b.vx * nx + b.vz * nz, cl = va - vb; if (cl <= 0) return; const j = cl * 1.35 / tm; a.vx -= nx * j * b.st.mass; a.vz -= nz * j * b.st.mass; b.vx += nx * j * a.st.mass; b.vz += nz * j * a.st.mass;
  if (cl > 15 && a.ramt <= 0) { a.ramt = 40; const pa = Math.max(0, va), pb = Math.max(0, -vb), q = { x: a.x + nx * a.st.r, y: Math.max(a.y, b.y) + .9, z: a.z + nz * a.st.r }; if (pa > 12 && a.ln <= 0) hurt(S, b, a, (pa - 8) * 1.15 * a.st.ram, 'm', { ...q, dx: nx, dz: nz }); if (pb > 12 && b.ln <= 0) hurt(S, a, b, (pb - 8) * 1.15 * b.st.ram, 'm', { ...q, dx: -nx, dz: -nz }); S.fz = Math.max(S.fz, 4); ev(S, 'ram', { ...q, v: cl }); }
}
function projectiles(S) {
  const out = []; for (const p of S.pr) {
    const c = S.cars[p.o], e = S.cars[1 - p.o]; let dead = 0; if (--p.t <= 0) dead = 2; const ox = p.x, oy = p.y, oz = p.z;
    if (!dead) {
      if (p.k === 'rkt') { if (p.n > 0) { p.n--; p.vy -= 26 * DT; if (p.n === 0) { const T = .8 + R(S) * .3; p.tx = e.x + e.vx * T * (.45 + R(S) * .5) + rr(S, 4.5); p.tz = e.z + e.vz * T * (.45 + R(S) * .5) + rr(S, 4.5); p.vx = (p.tx - p.x) / T; p.vz = (p.tz - p.z) / T; p.vy = -p.y / T; } } }
      else if (p.hm && !e.dead) { const sp = p.k === 'mis' ? Math.min(46, len3(p.vx, p.vy, p.vz) + 34 * DT) : len3(p.vx, p.vy, p.vz); let dx = e.x + e.vx * .12 - p.x, dy = e.y + .8 - p.y, dz = e.z + e.vz * .12 - p.z; const l = len3(dx, dy, dz) || 1, v = len3(p.vx, p.vy, p.vz) || 1; dx /= l; dy /= l; dz /= l; const nx = p.vx / v, ny = p.vy / v, nz = p.vz / v, dot = nx * dx + ny * dy + nz * dz; if (dot > (p.k === 'mis' ? -.35 : p.hm > 4 ? -1 : .35)) { const k = Math.min(1, p.hm * DT / Math.max(.02, 1.2 - dot * .9) * 1.0), ax = nx + (dx - nx) * k, ay = ny + (dy - ny) * k, az = nz + (dz - nz) * k, q = len3(ax, ay, az) || 1; p.vx = ax / q * sp; p.vy = ay / q * sp; p.vz = az / q * sp; } else if (p.k === 'mis') { const q = sp / v; p.vx *= q; p.vy *= q; p.vz *= q; } }
      if (p.g) p.vy -= p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT;
      // 相手に当たったか（1コマで動いた線分と球）
      const R0 = e.st.r + (p.k === 'wave' ? 1.6 : p.k === 'hook' ? .9 : p.k === 'bul' || p.k === 'pel' ? .25 : .5); if (!e.dead && !(p.k === 'wave' && p.n)) { const sx = p.x - ox, sy = p.y - oy, sz = p.z - oz, l2 = sx * sx + sy * sy + sz * sz || 1, u = clamp(((e.x - ox) * sx + (e.y + .9 - oy) * sy + (e.z - oz) * sz) / l2, 0, 1), hx = ox + sx * u, hy = oy + sy * u, hz = oz + sz * u; if (len3(e.x - hx, (e.y + .9 - hy) * 1.15, e.z - hz) < R0) { const skip = (p.k === 'bul' || p.k === 'pel') && e.st.p.b_after && e.bon && R(S) < .5; if (!skip) { p.x = hx; p.y = hy; p.z = hz; dead = strike(S, p, c, e); } } }
    }
    if (!dead) { const g = solid(p.x, p.z); if (p.y < g || p.y < .05) { if (p.k === 'bul' && p.n > 0) { p.n--; const top = p.y < .05 || oy >= solid(ox, oz) && oy > g; const sp = len3(p.vx, p.vy, p.vz), dx = e.x - ox, dy = e.y + .8 - oy, dz = e.z - oz, l = len3(dx, dy, dz) || 1; p.x = ox; p.y = Math.max(.1, oy); p.z = oz; p.vx = dx / l * sp; p.vy = dy / l * sp + (top ? 2 : 0); p.vz = dz / l * sp; p.t = Math.max(p.t, 24); ev(S, 'rico', { x: p.x, y: p.y, z: p.z }); } else if (p.k === 'wave' && p.y > g - 1) p.y = g + .6; else { p.x = ox; p.y = Math.max(.1, oy); p.z = oz; dead = 1; } } if (Math.abs(p.x) > HALF + 6 || Math.abs(p.z) > HALF + 6) dead = 1; }
    if (!dead && p.y < 6) for (const q of A.props) if (S.props[q.i] > 0) { const w = PROP[q.k]; if (p.y < w.h + groundAt(q.x, q.z) && len2(q.x - p.x, q.z - p.z) < w.r + .3) { if (p.k === 'wave') hitProp(S, q, 200, c, p.vx, p.vz); else if (p.k !== 'hook' && p.k !== 'rkt' && p.k !== 'mor') { hitProp(S, q, p.d + (p.r ? 40 : 4), c, p.vx, p.vz); dead = w.hp < 10 ? 0 : 1; if (dead) break; } } }
    if (dead) { if (p.cut) ev(S, 'boom', { x: p.x, y: p.y, z: p.z, r: 1.4, k: 's', i: p.o }); else if (p.r && p.k !== 'wave' && dead !== 3) boom(S, p, c); else if (dead === 1 && p.k !== 'wave') ev(S, 'spark', { x: p.x, y: p.y, z: p.z, k: p.k }); if (p.k === 'hook') ev(S, 'hookend', { i: p.o, ok: dead === 3 ? 1 : 0 }); } else out.push(p);
  } S.pr = out.length > 260 ? out.slice(-260) : out;
}
function boom(S, p, c) { const P = c.st.p; blast(S, p.x, Math.max(.3, p.y), p.z, p.r, p.d, c, { k: p.k === 'shell' ? (p.n ? 'nuke' : 'shell') : p.k, kb: p.n && p.k === 'shell' ? 24 : p.k === 'shell' ? 15 : 4, up: p.n && p.k === 'shell' ? 8 : 0 }); if (p.k === 'shell') { burnZone(S, c, p.x, p.z); if (P.r_cluster) for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + R(S), v = 7 + R(S) * 5; shot(S, c, 'bomb', p.x, Math.max(.6, p.y), p.z, sin(a) * v, 11 + R(S) * 4, cos(a) * v, { d: 17, r: 3, g: 32, t: 100 }); } } }
function strike(S, p, c, e) {
  const l = len2(p.vx, p.vz) || 1, o = { x: p.x, y: p.y, z: p.z, dx: p.vx / l, dz: p.vz / l, ap: c.st.p.b_ap };
  if (p.k === 'bul' || p.k === 'pel') { const d = hurt(S, e, c, p.d, 'b', o); if (d && c.st.p.b_tesla && ++c.n1 >= 18) { c.n1 = 0; hurt(S, e, c, 38, 'x'); e.slow = Math.max(e.slow, 40); ev(S, 'bolt', { i: e.i, x: e.x, y: e.y, z: e.z }); } if (p.k === 'pel') push(e, c, 1.6); return 3; }
  if (p.k === 'wave') { p.n = 1; hurt(S, e, c, p.d, 'm', o); push(e, c, 12); return 0; }
  if (p.k === 'hook') { hurt(S, e, c, p.d, 'm', o); e.stun = Math.max(e.stun, 34 + 10 * p.n); const dx = c.x - e.x, dz = c.z - e.z, d = len2(dx, dz) || 1, v = clamp(d * 2.1, 14, 58), q = Math.min(1, 1.2 / e.st.mass); e.vx = dx / d * v * q; e.vz = dz / d * v * q; e.dr = 0; if (e.gr) { e.vy = 4; e.gr = 0; } c.vx -= dx / d * v * .45; c.vz -= dz / d * v * .45; c.lch = Math.max(c.lch, 1); c.mcd = 0; S.fz = Math.max(S.fz, 5); ev(S, 'hooked', { i: c.i, x: p.x, y: p.y, z: p.z }); return 3; }
  boom(S, p, c); return 3;
}
function hazards(S) { const out = []; for (const h of S.hz) { h.t--; const c = S.cars[h.o] || null; if (h.k === 'fuse') { if (h.t <= 0) { blast(S, h.x, h.y + .8, h.z, h.r, h.d, c, { k: 'tank', kb: 16, up: 6 }); continue; } } else if (h.k === 'fire') { const e = S.cars[1 - h.o]; if (h.t % 10 === 0 && !e.dead && e.y < h.y + 1.5 && len2(e.x - h.x, e.z - h.z) < h.r + 1.4) { hurt(S, e, c, h.d / 6, 'f'); e.burn = Math.max(e.burn, 40); } if (h.t <= 0) continue; } else if (h.k === 'mine') { const e = S.cars[1 - h.o]; if (h.t < 15 * 60 - 30 && !e.dead && Math.abs(e.y - h.y) < 2 && len2(e.x - h.x, e.z - h.z) < h.r + 1) { blast(S, h.x, h.y + .4, h.z, 4.6, h.d, c, { k: 'mine', kb: 9, up: 6 }); continue; } if (h.t <= 0) continue; } else if (h.t <= 0) continue; out.push(h); } S.hz = out; }

export function step(S, ins) {
  S.f++; const [a, b] = S.cars, I = ins.map(n => ({ st: ((n & 31) - 8) / 8, th: ((n >> 5 & 31) - 8) / 8, b: n >> 10 & 31 }));
  for (const c of S.cars) { const n = I[c.i].b; const pr = n & ~c.pb; c.pb = n; c.pin = n; if (pr) { c.buf |= pr; c.bufT = 14; } }
  if (S.fz > 0) { S.fz--; return; }
  for (const c of S.cars) { if (c.bufT > 0 && --c.bufT === 0) c.buf = 0; }
  if (S.ph === 0) { for (const c of S.cars) { c.buf = 0; } if (S.f === COUNT - 120 || S.f === COUNT - 80 || S.f === COUNT - 40) ev(S, 'count', { n: S.f === COUNT - 120 ? 3 : S.f === COUNT - 80 ? 2 : 1 }); if (S.f >= COUNT) { S.ph = 1; ev(S, 'go', {}); } else return; }
  S.t++; if (S.ph === 2) { S.over++; I[S.win >= 0 ? S.win : 0].b &= 3; }
  for (const c of S.cars) {
    const e = S.cars[1 - c.i]; if (c.inv > 0) c.inv--; if (c.cmbT > 0 && --c.cmbT === 0) c.cmb = 0; if (c.sht > 0) c.sht--; else if (c.st.shield && c.sh < c.st.shield) c.sh = Math.min(c.st.shield, c.sh + 38 * DT);
    if (c.burn > 0 && c.burn-- % 12 === 0 && !c.dead) hurt(S, c, e, 3.2, 'f', { raw: 1 });
    const dx = e.x - c.x, dz = e.z - c.z, d = len2(dx, dz); c.lk = !e.dead && d < 78 && cast(c.x, c.y + 1.9, c.z, e.x, e.y + 1.4, e.z) >= 1 ? 1 : 0;
    c.fl = 0; if (!c.dead && S.ph === 1) weapons(S, c, e); if (!c.dead || !c.gr || len2(c.vx, c.vz) > .1) move(S, c, I[c.i], e);
    if (S.ph === 1 && !c.dead) c.gz = Math.min(100, c.gz + (S.od ? 1.7 : .75) * DT * c.st.gauge);
  }
  carcar(S); projectiles(S); hazards(S);
  if (S.ph === 1) { const K = S.pk; if (!K.on) { if (--K.t <= 0) { K.on = 1; K.k = K.k ? 0 : 1; ev(S, 'pkup', {}); } } else for (const c of S.cars) if (!c.dead && len2(c.x, c.z) < 3.4 && c.y < 5) { K.on = 0; K.t = 15 * 60; if (K.k) { heal(S, c, 260); c.bo = c.st.boostCap; } else { c.gz = Math.min(100, c.gz + 45); c.bo = c.st.boostCap; } ev(S, 'pick', { i: c.i, k: K.k }); break; }
    if (!S.od && S.t >= OD) { S.od = 1; ev(S, 'od', {}); }
    if (a.dead || b.dead) { S.ph = 2; S.win = a.dead && b.dead ? -2 : a.dead ? 1 : 0; ev(S, 'end', { w: S.win }); }
    else if (S.t >= S.limit) { const x = a.hp / a.st.hp, y = b.hp / b.st.hp; S.ph = 2; S.win = x === y ? -2 : x > y ? 0 : 1; ev(S, 'timeup', {}); ev(S, 'end', { w: S.win }); } }
}
