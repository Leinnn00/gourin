// 闘技場の地形と置物。中心対称（180度回すと重なる）なので左右どちらの出撃位置も条件は同じ。単位はメートル
import { PI, clamp } from './dmath.js';
export const HALF = 60;
const boxes = [], ramps = [], pads = [], props = [];
const rot = (o, f) => { f(o); f({ ...o, x: -o.x, z: -o.z, ya: (o.ya || 0) + PI, r180: 1 }); };
const box = (x, z, w, d, h, k) => rot({ x, z }, q => boxes.push({ x0: q.x - w / 2, x1: q.x + w / 2, z0: q.z - d / 2, z1: q.z + d / 2, h, k, r180: q.r180 || 0 }));
// 斜面。dir: 上る向き 0=+z 1=+x 2=-z 3=-x
const ramp = (x, z, w, d, h, dir) => { for (const s of [0, 2]) { const m = s ? -1 : 1; ramps.push({ x0: x * m - w / 2, x1: x * m + w / 2, z0: z * m - d / 2, z1: z * m + d / 2, h, dir: (dir + s) % 4 }); } };
// 中央の台
boxes.push({ x0: -6, x1: 6, z0: -6, z1: 6, h: 1.5, k: 'dais', r180: 0 }); ramp(0, -9.5, 12, 7, 1.5, 0); ramp(-9.5, 0, 7, 12, 1.5, 1);
// 東西の高台と坂
box(42, 0, 11, 30, 3.4, 'deck'); ramp(42, -22, 11, 14, 3.4, 0); ramp(42, 22, 11, 14, 3.4, 2);
// 遮蔽物
box(22, 25, 13, 9, 5.2, 'shop'); box(-22, 25, 9, 13, 5.2, 'koban'); box(17, 46, 2.6, 2.6, 16, 'pillar'); box(-32, 44, 2.6, 2.6, 16, 'pillar'); box(-20, 4, 2.2, 8, 2.6, 'wall');
for (const [x, z, a] of [[54, -9, 0], [54, 9, 0], [9, 54, 1], [-9, 54, 1], [23, 3.6, 3]]) rot({ x, z, ya: a * PI / 2 }, q => pads.push({ x: q.x, z: q.z, ya: q.ya }));
// 壊せる置物: r=当たりの半径 h=高さ hp boom=爆発
export const PROP = {
  car: { r: 1.7, h: 1.5, hp: 90 }, van: { r: 1.9, h: 2.4, hp: 120 }, vend: { r: .8, h: 2, hp: 40 }, cone: { r: .4, h: .8, hp: 1 }, lamp: { r: .35, h: 5.5, hp: 25 }, sign: { r: .7, h: 2.6, hp: 25 }, crate: { r: .9, h: 1.6, hp: 30 }, stall: { r: 2.1, h: 2.8, hp: 70 }, booth: { r: .8, h: 2.5, hp: 35 }, tank: { r: 1, h: 1.9, hp: 30, boom: 1 }, barrier: { r: 1, h: 1, hp: 20 }, trash: { r: .5, h: 1.1, hp: 5 }, drum: { r: .6, h: 1.2, hp: 15, boom: .6 },
};
const L = [
  ['car', 30, 34, .3], ['car', 10, 34, 1.6], ['van', -12, 36, .1], ['car', 34, 48, 1.2], ['van', 50, 40, 0], ['car', 53, 30, .1], ['car', -10, 20, 2.2], ['car', 27, 10, .2],
  ['vend', 14.4, 27, 1.57], ['vend', 14.4, 24.6, 1.57], ['vend', -16.6, 22, -1.57], ['vend', 31, 2.6, 0], ['vend', 33, 2.6, 0], ['booth', -28, 19, 0], ['booth', 12, 47, 0],
  ['stall', 6, 25, 1.57], ['stall', -40, 34, .4], ['stall', 22, 36, 3.1], ['tank', 47.5, 50, 0], ['tank', 30.5, 24, 0], ['tank', -27.8, 31, 0], ['tank', -13, 8, 0], ['drum', 49, 51.8, 0], ['drum', 14, 12, 0], ['drum', 15.6, 13, 0], ['drum', -34, 18, 0],
  ['lamp', 13, 17, 0], ['lamp', -13, 15, 0], ['lamp', 34, 20, 0], ['lamp', -6, 44, 0], ['lamp', 24, 53, 0], ['lamp', 50, 20, 0], ['lamp', -50, 40, 0],
  ['sign', 15, 31, .4], ['sign', -17, 32.5, 0], ['sign', 8, 40, .2], ['sign', -30, 26, 1.2], ['sign', 47, -34, .4], ['crate', 28, 16, .2], ['crate', 29.8, 16.8, .5], ['crate', 28.6, 18.4, .1], ['crate', -47, 47, .3], ['crate', -49, 46, .8], ['crate', -47.6, 49.6, 0],
  ['barrier', -4, 32, 0], ['barrier', 0, 32, 0], ['barrier', 4, 32, 0], ['barrier', 36, 36, .8], ['barrier', -24, 48, 1.57], ['cone', -6.5, 32, 0], ['cone', 6.5, 32, 0], ['cone', 24, 44, 0], ['cone', 26, 45, 0], ['cone', 28, 46, 0], ['cone', -16, 16, 0], ['cone', -18, 17, 0],
  ['trash', 16, 20, 0], ['trash', 17.2, 19.6, 0], ['trash', -29, 33, 0], ['trash', 54, 48, 0], ['trash', -55, 30, 0],
];
for (const [k, x, z, ya] of L) rot({ x, z, ya }, q => props.push({ k, x: q.x, z: q.z, ya: q.ya, i: props.length }));
export const A = { boxes, ramps, pads, props };
export const SPAWN = [[0, -44, 0], [0, 44, PI]];
export const rampH = (r, x, z) => { const u = r.dir & 1 ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0), t = clamp(u, 0, 1); return r.h * (r.dir < 2 ? t : 1 - t); };
// その場所の地面の高さ。y より大きく上にある床は無視する
export function ground(x, z, y) { let g = 0; for (const b of boxes) if (b.h > g && b.h <= y + .75 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) g = b.h; for (const r of ramps) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { const h = rampH(r, x, z); if (h > g && h <= y + .95) g = h; } return g; }
// 弾が当たる固体の高さ
export function solid(x, z) { let g = 0; for (const b of boxes) if (b.h > g && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) g = b.h; for (const r of ramps) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { const h = rampH(r, x, z); if (h > g) g = h; } return g; }
// 線分が箱に遮られるか。遮られる位置 0..1（なければ 1）
export function cast(x0, y0, z0, x1, y1, z1) { let best = 1; const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0; for (const b of boxes) { let a = 0, c = 1; if (dx === 0) { if (x0 < b.x0 || x0 > b.x1) continue; } else { let p = (b.x0 - x0) / dx, q = (b.x1 - x0) / dx; if (p > q) { const t = p; p = q; q = t; } if (p > a) a = p; if (q < c) c = q; } if (dz === 0) { if (z0 < b.z0 || z0 > b.z1) continue; } else { let p = (b.z0 - z0) / dz, q = (b.z1 - z0) / dz; if (p > q) { const t = p; p = q; q = t; } if (p > a) a = p; if (q < c) c = q; } if (a >= c || a >= best) continue; if (y0 + dy * a < b.h) best = a; else if (y0 + dy * c < b.h && dy < 0) { const t = (b.h - y0) / dy; if (t < best) best = t; } } return best; }
