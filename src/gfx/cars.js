// 車両のボクセルモデル。1ボクセル=12.5cm、前方が+z。parts（{id:個数}）を見て形を足す
import { Vox, E } from './vox.js';
export const PAL = {
  red: { a: 0xe8402f, b: 0xa8242c, c: 0xff7a4d, d: 0x6e1a2a, glow: 0xff7a2a, ui: 0xff4a3a },
  blue: { a: 0x2468f0, b: 0x163a9c, c: 0x58a8f8, d: 0x101f4c, glow: 0x46f0ff, ui: 0x3fa0ff },
  yellow: { a: 0xffbf1c, b: 0xd9860f, c: 0xffe56b, d: 0x8a4a10, glow: 0xffd23a, ui: 0xffc825 },
  boss: { a: 0x3a2f52, b: 0x251d3a, c: 0x6a55a0, d: 0x15101f, glow: 0xff2fb0, ui: 0xff3fc0 },
};
const G0 = 0x14161f, G1 = 0x23263a, G2 = 0x363b52, G3 = 0x565d7a, G4 = 0x8790ad, G5 = 0xb9c2d8, W = 0xf1ece0, K = 0x1a1b26, HZ = 0xffc61f, GLS = 0x16294a, GLH = 0x7fd8ff;
const HEAD = E(0xfff0c0, 12), TAIL = E(0xff2848, 11);
const n = (p, k) => p[k] || 0;
const hazard = (x, y, z, w = 4) => ((x + y + z + 400) % (w * 2)) < w ? HZ : K;

function wheel(r, w, hub, spike, big) {
  const v = new Vox(); v.mirror(false); const R = r - .2, h = Math.max(2, Math.round(r * .48));
  v.cyl('x', 0, 0, R + .5, 0, w - 1, (d, k, i, j) => {
    const tread = d > R - .6, a = Math.floor((Math.atan2(i, j) + Math.PI) / (Math.PI * 2) * (big ? 14 : 16));
    if (tread && ((a + (k < w / 2 ? 0 : 1)) & 1) && (k > 0 && k < w - 1)) return undefined;
    if (d <= h && (k === w - 1 || k === 0)) return d < 1.2 ? hub.a : (Math.abs(i) < 1 || Math.abs(j) < 1) ? G4 : hub.b;
    if (d <= h) return undefined;
    if (d <= h + 1 && k === w - 1) return G3;
    return tread ? G1 : (k === w - 1 || k === 0) ? 0x20222f : G0;
  });
  v.cyl('x', 0, 0, h, 1, w - 2, G2);
  if (spike) for (let q = 0; q < 3; q++) v.box(w + q, -(1 - (q > 0 ? 1 : 0)), -(1 - (q > 0 ? 1 : 0)), w + q, q ? 0 : 1, q ? 0 : 1, q === 2 ? W : G4);
  return v;
}
// 断面（上端 top(z)・半幅 hw(y,z)）で車体を押し出す
const hull = (v, z0, z1, y0, top, hw, col) => v.fill(0, y0, z0, 16, 26, z1, (x, y, z) => y <= top(z, x) && x <= hw(y, z) ? col(x, y, z) : undefined);

function red(p, s) {
  const C = s.pal, v = s.body, plate = n(p, 'n_armor');
  v.box(0, 4, -21, 6, 7, 19, (x, y, z) => (z % 5 === 0 ? G2 : G1));
  // 本体。運転席は前、後ろは平らな甲板
  const top = z => z >= 17 ? 12 - (z - 16) * .75 : z >= 6 ? Math.min(15, 12 + (18 - z) * 1.05) : 11;
  hull(v, -23, 22, 8, top, (y, z) => y <= 10 ? 7 : y <= 11 ? (z > 19 ? 11 - (z - 19) : z < -21 ? 10 : 11) : 9 - (y > 14 ? 1 : 0), (x, y, z) => {
    if (y > 11 && z >= 6) { if (z === 6 || x === 9) return C.b; return C.a; }
    if (y === 11 && z < 6) return x > 9 ? C.c : G2;
    return y <= 8 ? C.b : C.a;
  });
  v.paint(0, 13, 13, 8, 15, 18, (x, y, z) => (x <= 7 ? (y === 15 || (x + y) % 6 === 0 ? GLH : GLS) : undefined));      // フロントガラス
  v.paint(8, 12, 8, 9, 14, 12, (x, y) => (y === 14 ? GLH : GLS));                                             // 横窓
  v.box(5, 16, 11, 8, 17, 13, (x, y, z) => (z === 13 && y === 17 ? E(0xffb040, 11) : G2));          // 屋根の灯火
  v.paint(0, 9, -23, 11, 10, 22, (x, y, z, c) => (z % 9 === 0 && x > 9 ? C.d : c));                         // 分割線
  
  v.box(11, 11, -22, 13, 12, 18, (x, y, z) => (y === 12 ? (x === 13 ? C.b : C.c) : x === 13 ? C.d : G2)); v.box(8, 11, -22, 10, 11, 18, (x, y, z) => (z % 9 === 0 ? C.d : C.a));           // フェンダー
  v.box(8, 4, -2, 10, 8, 5, (x, y, z) => (x === 10 ? (y === 8 ? C.c : (z + y) % 4 === 0 ? G2 : G3) : G1));    // 横タンク
  // 前面
  v.box(0, 3, 21, 9, 7, 23, (x, y, z) => (z === 23 && y > 3 ? hazard(x, y, 0) : G2));
  v.box(6, 8, 22, 8, 9, 23, HEAD); v.box(0, 8, 22, 4, 9, 22, (x) => (x % 2 ? G0 : G3)); v.box(9, 7, 21, 9, 10, 23, G3);
  // 後部
  v.box(3, 12, -21, 8, 12, -19, G2); v.box(9, 11, -20, 10, 17, -19, (x, y) => (y > 15 ? G0 : G3)); v.box(6, 8, -24, 9, 9, -24, TAIL); v.box(0, 5, -24, 4, 9, -23, (x, y) => (y % 2 ? G1 : G2));
  s.thr.push([4, 6.5, -24, 1]); 
  s.wheels.push(...[[14, 1], [-3.5 + 0, 0], [-15, 0]].map(([z, st]) => ({ x: 8, z, steer: st })));
  s.a = { hood: [0, 11, 17], roof: [0, 16, 8], deck: [0, 12, -14], side: [12, 15, -8], nose: [0, 5, 24], rear: [0, 7, -24], fend: [13, 12, 10], belly: 3, len: [-22, 21], sideZ: [-20, 12] };
  // 砲塔
  const t = new Vox(); s.turret = { vox: t, pos: [0, 12, -6] };
  const rail = p.r_rail, long = n(p, 'r_barrel'), twin = n(p, 'r_twin'), fire = n(p, 'r_fire'), nuke = p.r_nuke;
  t.cyl('y', 0, 0, 6.4, 0, 0, G2);
  t.fill(0, 1, -8, 8, 8, 8, (x, y, z) => { const b = y - 1; if (x > 7 - (y > 6 ? 1 : 0) || z > 8 - b * .6 || z < -8 + (y > 6 ? 1 : 0) || (x > 5 && z > 5 - b * .5)) return undefined; return y === 8 ? C.c : y <= 2 ? C.b : C.a; });
  t.paint(0, 2, -8, 8, 7, 7, (x, y, z, c) => (z === -2 ? C.d : c)); t.paint(6, 4, -7, 8, 5, 1, W);
  t.box(2, 9, -5, 5, 10, -2, (x, y) => (y === 10 ? G3 : G2)); t.box(3, 9, 1, 4, 9, 3, GLH);
  // 砲身（1〜3門）
  const b = new Vox(); s.barrel = { vox: b, pos: [0, 5, 7] }; const L = 19 + long * 5 + (rail ? 4 : 0), xs = twin >= 2 ? [0, 6] : twin ? [2] : [0], rr = 1;
  for (const cx of xs) {
    if (rail) { b.box(cx, -2, 0, cx + 1, -2, L, (x, y, z) => (z % 4 === 0 ? E(0x66e8ff, 12) : G4)); b.box(cx, 1, 0, cx + 1, 1, L, (x, y, z) => (z % 4 === 0 ? E(0x66e8ff, 12) : G4)); b.box(cx, -1, 0, cx, 0, L - 2, E(0x9ff4ff, 9)); b.box(cx, -2, 0, cx + 2, 1, 4, G2); }
    else {
      b.box(cx, -2, 0, cx + rr, 1, L, (x, y, z) => (fire && z > L - 11 ? E(0xff7a20, 5) : z % 6 === 5 ? G2 : y === 1 ? G4 : G3)); b.box(cx, -3, 0, cx + 2, 2, 5, (x, y, z) => (z === 5 ? C.c : C.b));
      b.box(cx, -3, L - 3, cx + 2, 2, L, (x, y, z) => (z === L - 1 ? G0 : y === 2 ? G5 : long ? G4 : G2)); if (cx) b.box(cx - 1, -3, L - 3, cx - 1, 2, L, (x, y, z) => (z === L - 1 ? G0 : G2));
      if (long) b.box(cx, -3, 9, cx + 2, 2, 11, C.a);
    }
  }
  s.muz.main = (twin >= 2 ? [[0, 0], [7, 0], [-7, 0]] : twin ? [[3, 0], [-3, 0]] : [[0, 0]]).map(q => [q[0], q[1], L + 1]);
  // ミサイルポッド
  const pod = n(p, 'r_pod'), pw = 3 + pod, ph = 4 + pod * 1, tip = nuke ? E(0x7dff5a, 7) : 0xffe9d0;
  t.box(8, 2, -7, 8 + pw, 2 + ph, 3, (x, y, z) => (x === 8 + pw || y === 2 + ph ? C.b : G2)); t.box(8, 1, -4, 8, 3, 0, G3);
  for (let i = 0; i < 1 + pod; i++) for (let j = 0; j < 2 + (pod > 0 ? 1 : 0); j++) { t.box(9 + i * 2, 3 + j * 2, 4, 9 + i * 2, 3 + j * 2, 4, tip); t.set(9 + i * 2, 3 + j * 2, 3, G0); }
  s.muz.sub = [[9.5 + pod, 5, 4], [-9.5 - pod, 5, 4]];
  if (fire) for (let i = 0; i < fire; i++) { t.box(1 + i * 3, 2, -11, 3 + i * 3, 6, -9, (x, y) => (y === 6 ? G4 : y === 4 ? E(0xff8a20, 9) : 0xd4502a)); }
  if (p.r_cluster) t.fill(0, 7, -8, 5, 10, -6, (x, y, z) => ((x * x + (y - 7) ** 2) <= 20 ? (x % 3 === 1 ? HZ : G2) : undefined));
  if (nuke) { v.at(0, 0, 0).mirror(false).cyl('z', 14, 0, 2.6, -22, -11, (d, k) => (k > -14 ? E(0x8dff4a, 9) : k === -17 || k === -18 ? HZ : G4)); v.mirror(true); v.box(3, 12, -20, 4, 13, -14, G2); }
  if (n(p, 'r_mortar')) for (let i = 0; i < p.r_mortar; i++) { const z = -19 + i * 5; v.box(5, 12, z, 9, 13, z + 3, G2); v.box(6, 14, z + 1, 8, 18, z + 2, (x, y) => (y === 18 ? G0 : y === 16 ? C.c : G3)); s.muz.mortar.push([7, 19, z + 1], [-7, 19, z + 1]); }
  if (n(p, 'r_react')) { const k = p.r_react; for (let z = -20; z < 15; z += 5) { if (z > -4 && z < 4) continue; v.box(13, 12, z, 13 + k, 14, z + 3, (x, y, q) => (y === 14 ? 0xd8c9a8 : 0xa5947a)); } v.box(0, 9, 22, 4, 11, 22 + k, (x, y) => (x === 2 ? 0x7d6f5d : 0xc4b494)); }
  if (p.r_flame) { v.box(10, 3, 20, 12, 6, 25, (x, y, z) => (z > 23 ? G0 : z === 23 ? E(0xff7a20, 11) : 0xc6492a)); s.muz.flame.push([11, 5, 26], [-11, 5, 26]); }
}

function blue(p, s) {
  const C = s.pal, v = s.body, cy = E(C.glow, 10);
  const wz = [12, -14];
  const hw = (y, z) => { let w = z > 15 ? 9 - (z - 15) * .75 : z < -19 ? 8 : 8; if (y > 7) w -= (y - 7) * .9; if (wz.some(q => Math.abs(z - q) <= 6) && y <= 8 && y >= 6) w = 10; if (y <= 3) w = Math.min(w, 7); return w; };
  const top = (z, x) => z > 7 ? 4.6 + (23 - z) * .24 : z > -8 ? 8.4 : 8 + Math.max(0, (-z - 14) * .22);
  hull(v, -21, 23, 3, top, hw, (x, y, z) => (y <= 3 ? G1 : y <= 4 ? C.b : C.a));
  for (const q of wz) v.fill(7, 0, q - 7, 13, 9, q + 7, (x, y, z) => ((y - 4.5) ** 2 + (z - q) ** 2 < (5.4 + n(p, 'n_tire') * .9) ** 2 ? null : undefined));  // ホイールアーチ
  v.box(0, 3, -20, 6, 5, 20, G1);
  // キャノピー
  v.fill(0, 8, -9, 6, 13, 9, (x, y, z) => { const a = (z + 1) / 9.2, h = (y - 7.6) / 4.7, b = x / 5.6; return a * a + h * h + b * b <= 1 ? (y >= 11 && z < 2 && x < 3 ? C.b : (x + z) % 7 === 0 && z > 2 ? GLH : GLS) : undefined; });
  v.paint(0, 9, -9, 6, 13, -5, C.a); v.paint(0, 8, 2, 0, 13, 9, C.b);
  // 差し色と発光
  v.paint(0, 4, 8, 2, 12, 23, (x, y, z, c) => (x <= 1 && c === C.a ? W : x === 2 && c === C.a ? C.b : undefined));
  v.paint(7, 4, -7, 9, 4, 5, cy); v.box(8, 3, -6, 8, 3, 4, cy);
  v.paint(0, 4, 21, 8, 5, 23, (x, y, z) => (y === 4 ? G2 : undefined)); v.box(4, 6, 19, 6, 6, 20, HEAD); v.box(0, 3, 22, 3, 3, 23, cy);
  v.paint(5, 6, -21, 9, 9, -8, (x, y, z, c) => (c === C.a && z % 6 === 0 ? C.d : undefined));
  v.fill(8, 9, 7, 10, 9, 17, (x, y, z) => (Math.abs(z - 12) < 4 && x < 10 ? C.c : undefined)); v.fill(8, 9, -19, 10, 9, -9, (x, y, z) => (Math.abs(z + 14) < 4 && x < 10 ? C.c : undefined));
  // 後部: 推進器と小さな羽
  v.box(2, 4, -24, 6, 8, -21, (x, y, z) => (x === 2 || x === 6 || y === 4 || y === 8 ? (z === -24 ? G4 : G2) : z < -22 ? null : z === -21 ? E(C.glow, 6) : cy)); v.box(7, 6, -22, 9, 6, -22, TAIL); s.thr.push([4.5, 6.5, -24, 1.15]);
  v.paint(0, 7, -20, 4, 10, -10, (x, y, z, c) => (c === C.a || c === C.b || c === C.d ? (z % 3 === 0 ? G0 : G2) : undefined)); v.paint(5, 8, -20, 6, 10, -10, W);
  if (!p.n_wing) { v.box(6, 9, -20, 6, 11, -18, G2); v.box(3, 12, -21, 9, 12, -18, (x, y, z) => (z === -18 ? C.c : x === 9 ? W : C.a)); v.box(9, 11, -21, 9, 13, -18, C.b); }
  s.wheels.push({ x: 7, z: 12, steer: 1 }, { x: 7, z: -14, steer: 0 });
  s.a = { hood: [0, 8, 13], roof: [0, 13, -2], deck: [0, 9, -13], side: [9, 6, -1], nose: [0, 4, 24], rear: [0, 6, -24], fend: [9, 9, 12], belly: 2, len: [-20, 20], sideZ: [-7, 5] };
  // 機銃
  const side = n(p, 'b_side'), gat = n(p, 'b_gat'), storm = p.b_storm, ap = n(p, 'b_ap'), cool = n(p, 'b_cool');
  const gun = (big) => { const g = new Vox(); g.mirror(false); const L = 12 + ap * 2; g.box(-1, -1, -5, 2, 2, 2, (x, y, z) => (y === 2 ? C.c : z === -5 ? G3 : G2)); if (gat || storm) { g.cyl('z', 0, 0, 2.3 + gat * .3, 3, L, (d, k, i, j) => (k === 5 || k === L - 1 ? G4 : (i + j) & 1 ? undefined : G3)); g.box(-2, -2, 3, 3, 3, 3, G2); } else { g.box(-1, 0, 3, -1, 1, L, G3); g.box(2, 0, 3, 2, 1, L, G3); g.box(-1, 0, L - 1, 2, 1, L - 1, G4); } if (storm) g.box(-1, 3, -4, 2, 4, 1, (x, y, z) => (z % 2 ? cy : G2)); if (cool) for (let i = 0; i < cool; i++) g.box(3, -1, -4 + i * 3, 4, 2, -3 + i * 3, (x, y) => (y % 2 ? E(0x9fe8ff, 6) : G5)); if (ap) g.box(-2, -3, -3, 1, -2, 0, (x, y, z) => (z % 2 ? HZ : 0xb0701a)); return { v: g, L }; };
  const g0 = gun(); s.gunSpin = gat || storm;
  const spots = [[7, 9, 9]]; const sx = p.n_armor ? 13 : 10; if (side > 0) spots.push([sx, 6, 0]); if (side > 1) spots.push([6, 12, -11]);
  for (const [x, y, z] of spots) { s.guns.push({ vox: g0.v, pos: [x, y, z], m: 1 }, { vox: g0.v, pos: [-x - 1, y, z], m: -1 }); s.muz.main.push([x + .5, y + .5, z + g0.L + 1], [-x - .5, y + .5, z + g0.L + 1]); if (y === 6) v.box(8, 6, -2, sx - 1, 7, 1, G2); if (y === 12) v.box(5, 8, -12, 7, 10, -9, G2); }
  // 副兵装: 散弾ランチャー
  v.box(0, 6, 15, 2, 8, 19, (x, y, z) => (z === 19 ? (x % 2 ? G0 : cy) : y === 8 ? G4 : G2)); s.muz.sub = [[0, 7.5, 21]];
  if (p.b_tesla) { v.box(0, 13, -8, 1, 14, -6, G2); v.box(0, 15, -7, 0, 18, -7, G4); v.fill(0, 19, -9, 2, 22, -5, (x, y, z) => (x * x + (y - 20.5) ** 2 + (z + 7) ** 2 < 5 ? E(0xb58cff, 13) : undefined)); s.a.tesla = [0, 20, -7]; }
  if (p.b_home) { v.at(0, 0, 0).mirror(false).box(-5, 12, -8, -5, 16, -8, G4); v.fill(-8, 16, -10, -2, 19, -6, (x, y, z) => { const d = (x + 5) ** 2 + (z + 8) ** 2; return Math.abs(d / 5 - (y - 16) * 1.0) < 1 ? W : undefined; }); v.set(-5, 18, -8, E(0xff5050, 12)); v.mirror(true); }
  if (p.b_rico) v.box(9, 7, 6, 11, 8, 8, (x, y) => (y === 8 ? E(0xffe25a, 10) : G3));
  if (p.b_after) { v.box(9, 5, -21, 11, 8, -16, (x, y, z) => (z === -21 ? E(0xc56bff, 12) : y === 8 ? C.c : G2)); s.thr.push([10.5, 7, -21, .6]); v.paint(7, 4, -7, 9, 4, 5, E(0xc56bff, 11)); }
  if (p.b_ciws) { const t = new Vox(); t.cyl('y', 0, 0, 3.2, 0, 1, G2); t.box(0, 2, -3, 2, 5, 2, (x, y) => (y === 5 ? W : 0xd6dbe8)); t.box(0, 6, -2, 1, 7, 0, W); t.box(0, 3, 3, 0, 4, 10, (x, y, z) => (z % 3 === 0 ? G4 : G2)); s.ciws = { vox: t, pos: [0, p.b_tesla ? 11 : 13, p.b_tesla ? 0 : -3] }; if (p.b_tesla) s.ciws.pos = [0, 13, 1]; }
}

function yellow(p, s) {
  const C = s.pal, v = s.body, sp = n(p, 'y_spike');
  v.box(0, 6, -20, 6, 9, 17, (x, y, z) => (z % 6 === 0 ? G3 : G1)); v.box(0, 7, -14, 10, 8, -12, G2); v.box(0, 7, 12, 10, 8, 14, G2);
  // 車体: ボンネット、運転席、荷台
  const top = z => z > 3 ? 14 - (z > 14 ? (z - 14) * .5 : 0) : z > -9 ? 20 - (z > 0 ? (z - 0) * 1.4 : 0) : 12;
  hull(v, -20, 18, 9, top, (y, z) => y > 14 ? 7 - (y > 18 ? 1 : 0) : z > 3 ? 7 : 8, (x, y, z) => (y <= 10 ? C.b : C.a));
  v.paint(0, 15, 0, 6, 18, 5, (x, y) => (x < 6 ? (y === 18 ? GLH : GLS) : undefined)); v.paint(6, 15, -6, 8, 18, -2, (x, y) => (y === 18 ? GLH : GLS)); v.paint(0, 15, -9, 5, 18, -8, GLS);
  v.box(0, 21, -7, 6, 21, -1, C.b); v.box(1, 22, -3, 6, 23, -2, (x) => (x % 2 ? E(0xfff0b0, 12) : G2));                 // 屋根のライトバー
  v.box(8, 11, -8, 8, 20, -8, G4); v.box(8, 13, 3, 8, 20, 3, G4); v.box(8, 21, -8, 8, 21, 3, G4);                        // ロールケージ
  v.paint(0, 14, 4, 2, 14, 16, K); v.box(0, 15, 6, 4, 16, 13, (x, y, z) => (y === 16 ? (z % 2 ? G4 : G2) : G3)); v.box(5, 14, 6, 6, 15, 12, (x, y, z) => (z % 2 ? G5 : G3)); // むき出しのエンジン
  v.paint(8, 9, -20, 8, 12, -9, (x, y, z) => hazard(0, y, z, 3)); v.box(0, 12, -19, 6, 12, -11, G1); v.box(7, 13, -20, 8, 13, -9, C.c);
  v.box(9, 9, -11, 10, 22, -10, (x, y) => (y > 19 ? G0 : y > 17 ? E(0xff6a20, 5) : G4));                                    // 排気筒
  v.box(3, 9, 18, 6, 11, 19, HEAD); v.box(0, 9, 18, 2, 12, 18, (x) => (x % 2 ? G0 : G3)); v.box(5, 9, -21, 8, 10, -21, TAIL); s.thr.push([3.5, 8, -21, 1]);
  // フェンダー
  for (const z of [12, -13]) v.fill(8, 13, z - 7, 13, 17, z + 7, (x, y, q) => { const d = Math.sqrt((q - z) ** 2 + (y - 7.5) ** 2); return d > 8.2 && d < 9.6 ? (x === 13 ? C.b : C.a) : undefined; });
  // 前面の排土板
  const spk = sp > 0, drill = p.y_drill;
  v.box(6, 5, 18, 8, 7, 22, G3); v.box(4, 9, 19, 5, 10, 22, G5);
  v.fill(0, 2, 21, 14 + (sp > 1 ? 1 : 0), 13 + sp, 26, (x, y, z) => { const c = 22 + ((y - 7) * .28) ** 2 + (x > 11 ? (x - 11) * .5 : 0); return z >= c && z < c + 2 ? (y <= 3 ? G5 : y >= 12 + sp ? C.c : hazard(x, y, 0, 4)) : undefined; });
  if (spk) for (let x = 2; x <= 13; x += 4 - sp) for (let q = 0; q < 4 + sp; q++) v.box(x, 6 + (q > 1 ? 1 : 0), 24 + q, x + (q > 1 ? 0 : 1), 7, 24 + q, q > 2 ? W : G5);
  s.wheels.push({ x: 9, z: 12, steer: 1 }, { x: 9, z: -13, steer: 0 });
  s.a = { hood: [0, 17, 10], roof: [0, 22, -5], deck: [0, 13, -15], side: [9, 10, 0], nose: [0, 6, 27], rear: [0, 9, -21], fend: [13, 16, 12], belly: 5, len: [-19, 17], sideZ: [-4, 3] };
  s.muz.main = [[0, 8, 27]];
  // フック発射台
  const w = n(p, 'y_wire'), t = new Vox(); s.turret = { vox: t, pos: [0, 13, -15], hook: 1 };
  t.cyl('y', 0, 0, 4.4, 0, 1, G2); t.box(0, 2, -4, 3 + (w ? 1 : 0), 6, 2, (x, y) => (y === 6 ? C.c : x >= 3 ? C.b : G2)); t.cyl('x', 4, -1, 2.4 + w * .5, 3, 5 + w, (d) => (d > 1.5 ? G4 : HZ)); t.box(0, 3, 3, 1, 5, 7, G3);
  const h = new Vox(); s.hook = { vox: h, pos: [0, 4, 8] }; h.box(0, -1, 0, 0, 0, 5, G5); for (let q = 0; q < 4 + w; q++) { h.set(1 + Math.min(q, 2 + w), -1, 5 - q, w ? HZ : W); h.set(0, 1 + Math.min(q, 2), 5 - q, w ? HZ : W); h.set(0, -2 - Math.min(q, 2), 5 - q, w ? HZ : W); }
  s.muz.sub = [[0, 17, -7]];
  if (drill) { const d = new Vox(); d.mirror(false); for (let z = 0; z < 15; z++) { const r = 5.6 - z * .38; d.cyl('z', 0, 0, r, z, z, (q, k, i, j) => (q > r - 1.3 ? ((Math.floor((Math.atan2(i, j) + 3.15) / 6.3 * 9 + z * .9)) % 3 === 0 ? HZ : G5) : G2)); } s.spins.push({ vox: d, pos: [0, 7.5, 25], ax: 'z', sp: 16, tag: 'drill' }); }
  if (n(p, 'y_saw')) { const k = p.y_saw, r = 5 + k * 1.2, d = new Vox(); d.mirror(false); d.cyl('y', 0, 0, r + 1, 0, 0, (q, a, i, j) => { const an = Math.floor((Math.atan2(i, j) + 3.15) / 6.3 * 14); return q > r ? (an & 1 ? undefined : W) : q > r - 1.5 ? G5 : q < 2 ? E(0xff5a20, 9) : G4; }); s.spins.push({ vox: d, pos: [14.5, 8, 0], ax: 'y', sp: 30, tag: 'saw' }, { vox: d, pos: [-14.5, 8, 0], ax: 'y', sp: -30, tag: 'saw' }); v.box(8, 7, -1, 14, 7, 1, G3); }
  if (p.y_pile) { v.box(0, 14, 14, 2, 17, 21, (x, y, z) => (y === 17 ? C.c : z === 21 ? G0 : G2)); const pb = new Vox(); pb.box(0, -1, 0, 0, 0, 9, (x, y, z) => (z > 6 ? W : G5)); s.pile = { vox: pb, pos: [0, 16, 19] }; }
  if (p.y_hammer) { const m = new Vox(); m.box(0, 0, -1, 1, 13, 0, (x, y) => (y % 4 === 0 ? HZ : G3)); m.box(0, 13, -5, 4, 19, 4, (x, y, z) => (z < -3 ? E(0xff7a20, 10) : x === 4 || y === 19 ? G5 : hazard(x, y, z, 3))); s.hammer = { vox: m, pos: [0, 21, -5] }; v.box(2, 21, -7, 4, 23, -3, G2); }
  if (p.y_wave) v.box(9, 11, 18, 11, 14, 21, (x, y, z) => (z === 21 ? E(0xffe27a, 13) : G2));
  if (n(p, 'y_vamp')) for (let i = 0; i < p.y_vamp * 2 + 1; i++) v.box(9, 10, -4 + i * 2, 10, 13, -4 + i * 2, E(0x58ff8a, 9));
  if (p.y_nitro) { v.box(0, 13, -20, 2, 16, -17, (x, y, z) => (z === -20 ? E(0x58c8ff, 13) : 0x2f7be0)); s.thr.push([1.6, 15, -21, 1.2]); }
  if (p.y_plasma) { const b = new Vox(); b.mirror(false); b.box(0, 0, -9, 13, 0, 0, (x, y, z) => (z < -9 + x * .7 ? undefined : z > -2 ? E(0xffffff, 14) : E(0xff5ad8, 12))); s.blade = [{ vox: b, pos: [11, 9, 17], m: 1 }, { vox: b, pos: [-11, 9, 17], m: -1 }]; v.box(9, 8, 14, 12, 10, 18, G2); }
  if (p.y_rage) { v.fill(5, 21, -4, 12, 30, 2, (x, y, z) => { const q = (y - 21) / 9, cx = 6 + Math.sin(q * 2.2) * 5, r = 1.9 * (1 - q) + .5; return (x - cx) ** 2 + (z + 1 - q * 2) ** 2 < r * r ? (q > .6 ? E(0xff3a30, 9) : 0xffe9b0) : undefined; }); v.paint(0, 15, 0, 5, 17, 5, (x, y) => (y === 16 && x > 1 ? E(0xff2020, 14) : undefined)); }
}

function boss(p, s) {
  const C = s.pal, v = s.body, m = E(C.glow, 11);
  v.box(0, 5, -30, 9, 9, 28, (x, y, z) => (z % 5 === 0 ? G2 : G1));
  const top = z => z >= 20 ? 15 - (z - 20) * .8 : z >= 8 ? Math.min(23, 15 + (20 - z) * 1.1) : 15;
  hull(v, -31, 30, 10, top, (y, z) => y <= 15 ? (z > 24 ? 14 - (z - 24) : 14) : 11 - (y > 20 ? 1 : 0), (x, y, z) => (y === 15 && z < 8 ? (x > 12 ? C.c : G1) : y <= 11 ? C.b : z % 11 === 0 ? C.d : C.a));
  v.paint(0, 18, 12, 9, 21, 19, (x, y, z) => ((y === 19 || y === 20) && x < 9 ? m : G0)); v.paint(13, 12, -31, 14, 12, 30, (x, y, z) => (z % 4 ? m : undefined));
  for (let i = 0; i < 6; i++) v.box(2 + i * 2, 24 + Math.max(0, 3 - Math.abs(i - 3)), 8, 2 + i * 2, 25 + Math.max(0, 3 - Math.abs(i - 3)) * 2, 9, i % 2 ? C.c : W);
  v.fill(0, 2, 29, 15, 16, 36, (x, y, z) => { const c = 30 + ((y - 8) * .3) ** 2; return z >= c && z < c + 2 ? (y <= 3 ? G5 : (x + y) % 8 < 4 ? m : K) : undefined; });
  for (let x = 1; x < 15; x += 4) for (let q = 0; q < 6; q++) v.box(x, 7 + (q > 2 ? 1 : 0), 32 + q, x + (q > 2 ? 0 : 1), 8, 32 + q, q > 3 ? W : G4);
  v.box(9, 10, 30, 12, 12, 31, E(0xff5ad0, 13)); v.box(8, 10, -32, 12, 12, -32, TAIL); v.box(11, 15, -22, 13, 27, -20, (x, y) => (y > 24 ? G0 : y > 22 ? m : G3)); v.box(11, 15, -28, 13, 25, -26, (x, y) => (y > 22 ? G0 : G3));
  s.thr.push([4, 9, -32, 1.6]); s.wheels.push({ x: 11, z: 21, steer: 1 }, { x: 11, z: 5, steer: 1 }, { x: 11, z: -9, steer: 0 }, { x: 11, z: -23, steer: 0 });
  s.a = { hood: [0, 15, 22], roof: [0, 24, 10], deck: [0, 16, -20], side: [15, 11, -8], nose: [0, 6, 33], rear: [0, 9, -32], fend: [14, 15, 14], belly: 4, len: [-29, 27], sideZ: [-24, 18] };
  const t = new Vox(); s.turret = { vox: t, pos: [0, 16, -6] }; t.cyl('y', 0, 0, 9.4, 0, 1, G2);
  t.fill(0, 2, -12, 11, 9, 10, (x, y, z) => { const b = y - 2; if (x > 10 - (y > 7 ? 2 : 0) || z > 10 - b || (x > 7 && z > 5 - b * .5)) return undefined; return y === 9 ? C.c : y === 5 ? m : C.a; });
  const b = new Vox(); s.barrel = { vox: b, pos: [0, 6, 8] }; for (const cx of [2]) { b.box(cx, -2, 0, cx + 2, 1, 24, (x, y, z) => (z % 6 === 0 ? m : G3)); b.box(cx - 1, -3, 21, cx + 3, 2, 24, (x, y, z) => (z === 22 ? m : G2)); } s.muz.main = [[4, 0, 26], [-4, 0, 26]];
  t.box(12, 2, -10, 17, 9, 4, (x, y, z) => (x === 17 || y === 9 ? C.b : G2)); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) t.box(13 + i * 2, 3 + j * 2, 5, 13 + i * 2, 3 + j * 2, 5, E(0xff5a5a, 6)); s.muz.sub = [[14, 6, 6], [-14, 6, 6]];
  const g = new Vox(); g.mirror(false); g.box(-1, -1, -5, 2, 2, 2, G2); g.cyl('z', 0, 0, 2.4, 3, 14, (d, k, i, j) => (k === 13 ? m : (i + j) & 1 ? undefined : G4)); s.gunSpin = 1; s.guns.push({ vox: g, pos: [13, 17, 12], m: 1 }, { vox: g, pos: [-14, 17, 12], m: -1 }); v.box(12, 15, 9, 14, 16, 13, G2); s.muz.gun = [[13.5, 17.5, 28], [-13.5, 17.5, 28]];
}

// 無色パーツ。車種ごとの取り付け位置 s.a を使う
function common(p, s) {
  const v = s.body, C = s.pal, A = s.a, k = s.kind;
  const eng = n(p, 'n_engine'), arm = n(p, 'n_armor'), bst = n(p, 'n_boost'), cyG = E(C.glow, 11);
  if (eng) { const [, y, z] = A.hood; v.at(0, y + (k === 'yellow' ? 0 : 1), z - 3).box(0, 0, -3, 2, 1 + eng, 2, (x, q, w) => (q === 1 + eng ? (w % 2 ? G0 : G5) : (w + q) % 2 ? G4 : G3)); for (let i = 0; i < eng; i++) v.box(3, 0, -3 + i * 2, 4, 1 + eng, -3 + i * 2, (x, q) => (q > eng ? E(0xff7a20, 8) : G5)); v.at(0, 0, 0); }
  if (arm) { const [x, y] = A.side, [z0, z1] = A.sideZ; const cl = [0x9aa4bd, 0xc3cbdd, 0xe9d9a0][arm - 1]; const X = k === 'blue' ? 10 : k === 'yellow' ? 10 : 13; for (let z = z0; z + 5 <= z1 + 1; z += 7) v.box(X, y - 3, z, X + (arm > 1 ? 1 : 0), y + 1 + (arm > 2 ? 1 : 0), z + 5, (a, b, c) => ((b === y - 3 || c === z || c === z + 5) ? 0x5e6884 : (c - z === 2 && b === y - 1) ? G1 : cl)); const [, hy, hz] = A.hood; v.box(4, hy + 1, hz - 4, 6, hy + 1, hz + 1, cl); }
  if (bst) { const [, y, z] = A.rear; const pos = [[7, y + 3], [3, y + 6], [11, y + 1]]; for (let i = 0; i < bst; i++) { const [x, yy] = pos[i]; v.at(x, yy, z).cyl('z', 0, 0, 2.2, -3, 4, (d, q) => (q === -3 ? (d < 1.4 ? E(C.glow, 13) : G5) : q === 3 ? C.a : d > 1.4 ? G3 : G1)); v.at(0, 0, 0); s.thr.push([x + .5, yy + .5, z - 3, .8]); } }
  if (p.n_wing) { const [, y, z] = A.deck; const w = k === 'blue' ? 11 : 12, zz = A.rear[2] + 3, yy = y + (k === 'yellow' ? 8 : k === 'red' ? 9 : 6); v.box(6, y - 1, zz, 6, yy, zz + 1, G3); v.box(0, yy, zz - 3, w, yy, zz + 2, (x, q, c) => (c === zz - 3 ? cyG : c === zz + 2 ? C.c : C.a)); v.box(w, yy - 2, zz - 3, w, yy + 2, zz + 2, C.b); }
  if (n(p, 'n_shield')) for (let i = 0; i < p.n_shield; i++) { const [, y] = A.deck, z = A.len[0] + 5 + i * 26; const yy = i ? A.hood[1] + 1 : y; v.fill(i ? 5 : 7, yy, z - 2, i ? 8 : 10, yy + 4, z + 2, (x, q, c) => { const d = (x - (i ? 6 : 8.5)) ** 2 + (q - yy) ** 2 + (c - z) ** 2; return d < 7 ? (d < 3.2 || q > yy + 1 ? E(0x62ffe0, 10) : G3) : undefined; }); }
  if (n(p, 'n_mine')) { const [, y, z] = A.rear; v.box(0, y - 3, z - 3, 4 + p.n_mine, y - 2, z, G2); for (let i = 0; i < 1 + p.n_mine; i++) v.box(1 + i * 2, y - 1, z - 2, 1 + i * 2, y, z - 1, (x, q) => (q === y ? E(0xff3030, 11) : HZ)); }
  if (n(p, 'n_reactor')) { const [, y, z] = A.deck; const zz = k === 'red' ? -21 : k === 'blue' ? -11 : -10; const yy = k === 'red' ? 13 : k === 'blue' ? 9 : 13; for (let i = 0; i < p.n_reactor; i++) v.box(3, yy + i * 3, zz, 5, yy + 1 + i * 3, zz + 2, (x, q, c) => (x === 4 || c === zz + 1 ? E(0xffd84a, 13) : G2)); }
  if (n(p, 'n_scope')) { const [, y, z] = A.roof; v.at(0, 0, 0).mirror(false); for (let i = 0; i < p.n_scope; i++) { const x = i ? -5 : 4; v.box(x, y, z - 1, x + 1, y + 2, z + 3, (a, q, c) => (c === z + 3 && q > y ? E(0xff4060, 13) : G2)); } v.mirror(true); }
  if (p.n_adr) { const [, y] = A.side, X = k === 'blue' ? 8 : k === 'yellow' ? 9 : 10, yy = k === 'red' ? 13 : y + 2; v.box(X, yy, A.len[0] + 2, X, yy, A.len[1] - 8, (x, q, c) => (c % 3 ? E(0xff2f5a, 8) : G2)); }
  if (p.n_smash) { const [, y, z] = A.nose; const w = k === 'yellow' ? 13 : k === 'red' ? 11 : 8; for (let q = 0; q < 3; q++) v.box(0, y - 2 + q * (k === 'blue' ? 1 : 2), z + (q === 1 ? 1 : 0), w - q, y - 2 + q * (k === 'blue' ? 1 : 2), z + 1 + (q === 1 ? 1 : 0), (x) => (x % 5 === 4 ? G2 : G5)); }
  if (p.n_double) { const [, y, z] = A.roof; v.at(0, 0, 0).box(2, y, z - 4, 3, y + 1, z - 3, (x, q) => (q === y + 1 ? E(x === 2 ? 0x5affc8 : 0xff7af0, 13) : G2)); v.box(2, y + 2, z - 3, 2, y + 6, z - 3, (x, q) => (q === y + 6 ? E(0x5affc8, 13) : G4)); }
  s.under = p.n_core ? 0xff3cf0 : null; if (p.n_core) { v.box(6, A.belly, A.len[0] + 4, 6, A.belly, A.len[1] - 4, E(0xff3cf0, 14)); }
}

export function buildCar(kind, parts = {}) {
  const s = { kind, u: kind === 'boss' ? .125 : .125, pal: PAL[kind], body: new Vox(), wheels: [], guns: [], spins: [], thr: [], muz: { main: [], sub: [], mortar: [], flame: [] }, drones: parts.b_drone || 0, repair: parts.n_repair || 0 };
  ({ red, blue, yellow, boss })[kind](parts, s); common(parts, s);
  const tire = parts.n_tire || 0, base = { red: [5.2, 5], blue: [4.6, 4], yellow: [7.2, 5], boss: [7.6, 6] }[kind];
  s.lift = tire * 1.6; const r = base[0] + tire * .8, w = base[1] + tire; // 径が増えたぶん車体も持ち上げる
  s.wheelR = r; s.wheelVox = wheel(r, w, s.pal, false, kind === 'yellow' || kind === 'boss');
  const L = s.wheels; s.wheels = []; for (const q of L) { s.wheels.push({ x: q.x + .0, y: r, z: q.z, m: 1, steer: q.steer }, { x: -q.x, y: r, z: q.z, m: -1, steer: q.steer }); }
  return s;
}
