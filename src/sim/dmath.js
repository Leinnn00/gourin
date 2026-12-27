// 決定論の数学。オンライン対戦では2台が同じ計算をするので、ブラウザ差が出る Math.sin などは sim で使わない
export const PI = 3.141592653589793, TAU = PI * 2, HP = PI / 2;
export const wrap = a => a - TAU * Math.floor((a + PI) / TAU);
export function sin(x) {
  x = wrap(x); if (x > HP) x = PI - x; else if (x < -HP) x = -PI - x;
  const y = x * x; return x * (1 + y * (-1 / 6 + y * (1 / 120 + y * (-1 / 5040 + y * (1 / 362880 - y / 39916800)))));
}
export const cos = x => sin(x + HP);
export function atan2(y, x) {
  if (x === 0 && y === 0) return 0;
  const ax = Math.abs(x), ay = Math.abs(y), a = Math.min(ax, ay) / Math.max(ax, ay), s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
  if (ay > ax) r = HP - r; if (x < 0) r = PI - r; return y < 0 ? -r : r;
}
export const len2 = (x, z) => Math.sqrt(x * x + z * z);
export const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
// 状態 o.r を進める乱数（0以上1未満）
export function rnd(o) { o.r = (o.r + 0x6D2B79F5) | 0; let t = Math.imul(o.r ^ (o.r >>> 15), 1 | o.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
