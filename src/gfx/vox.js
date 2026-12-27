// ボクセルの彫刻と、面だけのメッシュへの変換。色は 0xRRGGBB、発光は E(色,強さ) で上位に詰める
import * as T from 'three';
export const E = (c, e = 8) => c + e * 0x1000000;
const K = (x, y, z) => (x + 512) + (y + 512) * 1024 + (z + 512) * 1048576;
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export class Vox {
  constructor() { this.m = new Map(); this.sym = true; this.o = [0, 0, 0]; }
  at(x, y, z) { this.o = [x, y, z]; return this; }          // 以後の座標の原点
  mirror(b) { this.sym = b; return this; }                   // 左右対称に置く（x → -1-x）
  get(x, y, z) { return this.m.get(K(x, y, z)); }
  put(x, y, z, c) { const k = K(x, y, z); if (c === null) this.m.delete(k); else this.m.set(k, c); }
  set(x, y, z, c) { x += this.o[0]; y += this.o[1]; z += this.o[2]; this.put(x, y, z, c); if (this.sym) this.put(-1 - x, y, z, c); return this; }
  box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  // f(x,y,z) が色を返した所だけ置く（undefined=何もしない null=消す）
  fill(x0, y0, z0, x1, y1, z1, f) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const c = f(x, y, z); if (c !== undefined) this.set(x, y, z, c); } return this; }
  // すでにある所だけ塗り替える
  paint(x0, y0, z0, x1, y1, z1, f) { const [a, b, d] = this.o; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const g = this.get(x + a, y + b, z + d); if (g === undefined) continue; const c = typeof f === 'function' ? f(x, y, z, g) : f; if (c !== undefined) this.set(x, y, z, c); } return this; }
  // 軸 a('x'|'y'|'z') の円柱。中心は (p,q)、半径 r、a0..a1
  cyl(a, p, q, r, a0, a1, c) { const R = Math.ceil(r); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const d = Math.sqrt(i * i + j * j); if (d > r) continue; for (let k = a0; k <= a1; k++) { const v = typeof c === 'function' ? c(d, k, i, j) : c; if (v === undefined) continue; if (a === 'x') this.set(k, p + i, q + j, v); else if (a === 'y') this.set(p + i, k, q + j, v); else this.set(p + i, q + j, k, v); } } return this; }
  add(v, x = 0, y = 0, z = 0) { for (const [k, c] of v.m) { const a = k % 1024 - 512, b = Math.floor(k / 1024) % 1024 - 512, d = Math.floor(k / 1048576) - 512; this.put(a + x, b + y, d + z, c); } return this; }
  each(f) { for (const [k, c] of this.m) f(k % 1024 - 512, Math.floor(k / 1024) % 1024 - 512, Math.floor(k / 1048576) - 512, c); }
  // 破片用に、表面のボクセルを間引いて返す
  shell(n, u, piv = [0, 0, 0]) { const o = []; this.each((x, y, z, c) => { if (!this.get(x + 1, y, z) || !this.get(x - 1, y, z) || !this.get(x, y + 1, z) || !this.get(x, y - 1, z) || !this.get(x, y, z + 1) || !this.get(x, y, z - 1)) o.push([(x + .5 - piv[0]) * u, (y + .5 - piv[1]) * u, (z + .5 - piv[2]) * u, c]); }); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(h3(i, 7, 3) * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o.slice(0, n); }
  // opt.merge: 同じ色の面を横につなげて数を減らす（置物用。色むらは付けない）
  geometry(u = .125, piv = [0, 0, 0], opt = {}) {
    const RUN = opt.merge ? new Map() : null; if (RUN) opt = { ...opt, noise: 0 };
    const P = [], N = [], C = [], I = [], ns = opt.noise ?? .05, G = (x, y, z) => this.m.has(K(x, y, z));
    let n = 0; const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const [k, c] of this.m) {
      const x = k % 1024 - 512, y = Math.floor(k / 1024) % 1024 - 512, z = Math.floor(k / 1048576) - 512, e = Math.floor(c / 0x1000000), r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
      const nz = e ? 1 : 1 + (h3(x, y, z) - .5) * 2 * ns;
      for (let f = 0; f < 6; f++) {
        const d = D[f]; if (G(x + d[0], y + d[1], z + d[2])) continue;
        const a = f >> 1, s = f & 1 ? -1 : 1, b1 = [0, 0, 0], b2 = [0, 0, 0]; b1[(a + 1) % 3] = 1; b2[(a + 2) % 3] = 1;
        const nx = x + d[0], ny = y + d[1], nzz = z + d[2];
        // 角のハイライト: 同じ面の隣が空いている方向（凸の縁）を数える
        let ed = 0; if (!e) for (const t of [b1, b2]) for (const q of [1, -1]) if (!G(x + t[0] * q, y + t[1] * q, z + t[2] * q) && !G(nx + t[0] * q, ny + t[1] * q, nzz + t[2] * q)) ed++;
        const hi = e ? 1 : 1 + Math.min(ed, 2) * (f === 2 ? .15 : f === 3 ? 0 : .08);
        const ao = [], cc4 = [], pp4 = [];
        for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          pp4.push((x + .5 + d[0] * .5 + b1[0] * p * .5 + b2[0] * q * .5 - piv[0]) * u, (y + .5 + d[1] * .5 + b1[1] * p * .5 + b2[1] * q * .5 - piv[1]) * u, (z + .5 + d[2] * .5 + b1[2] * p * .5 + b2[2] * q * .5 - piv[2]) * u);
          let v = 1; if (!e) { const s1 = G(nx + b1[0] * p, ny + b1[1] * p, nzz + b1[2] * p) ? 1 : 0, s2 = G(nx + b2[0] * q, ny + b2[1] * q, nzz + b2[2] * q) ? 1 : 0, cc = G(nx + b1[0] * p + b2[0] * q, ny + b1[1] * p + b2[1] * q, nzz + b1[2] * p + b2[2] * q) ? 1 : 0; v = [.52, .68, .84, 1][s1 && s2 ? 0 : 3 - s1 - s2 - cc]; }
          ao.push(v); const w = v * nz * hi; cc4.push(Math.min(255, r * w), Math.min(255, g * w), Math.min(255, b * w), Math.min(255, e * 16));
        }
        if (RUN && ao[0] === ao[1] && ao[1] === ao[2] && ao[2] === ao[3]) { const pos = [x, y, z], ax = (a + 1) % 3, run = pos[ax]; pos[ax] = 0; const key = f + '|' + pos + '|' + cc4.slice(0, 4).map(v => v | 0); (RUN.get(key) || RUN.set(key, new Map()).get(key)).set(run, { pp4, cc4, d, s }); continue; }
        for (let i = 0; i < 4; i++) N.push(d[0] * 127, d[1] * 127, d[2] * 127); P.push(...pp4); C.push(...cc4);
        const t = ao[0] + ao[2] > ao[1] + ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]; if (s < 0) t.reverse(); for (const i of t) I.push(n + i); n += 4;
      }
    }
    if (RUN) for (const m of RUN.values()) { const ks = [...m.keys()].sort((a, b) => a - b); for (let i = 0; i < ks.length;) { let j = i; while (j + 1 < ks.length && ks[j + 1] === ks[j] + 1) j++; const A = m.get(ks[i]), B = m.get(ks[j]); P.push(...A.pp4.slice(0, 3), ...B.pp4.slice(3, 9), ...A.pp4.slice(9, 12)); C.push(...A.cc4); for (let k = 0; k < 4; k++) N.push(A.d[0] * 127, A.d[1] * 127, A.d[2] * 127); const t = [0, 1, 2, 0, 2, 3]; if (A.s < 0) t.reverse(); for (const k of t) I.push(n + k); n += 4; i = j + 1; } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); geo.setAttribute('acol', new T.BufferAttribute(new Uint8Array(C), 4, true)); geo.setIndex(I); return geo;
  }
}
