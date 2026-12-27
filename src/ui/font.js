// 1ビットの点で焼いた文字。s=8px m=12px l=16px n=8px太字(数字) x=44px（見出し） y=64px（ロゴ）
import F from './font.json';
const dec = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; };
for (const k in F) F[k].b = dec(F[k].b);
const G = (f, c) => F[f].g[c] || F[f === 's' ? 'm' : f].g[c] || F.l.g[c] || F.m.g[c] || F[f].g['?'];
const FB = (f, c) => F[f].g[c] ? f : f === 's' && F.m.g[c] ? 'm' : F.l.g[c] ? 'l' : F.m.g[c] ? 'm' : f;
export const size = f => F[f].s;
export const width = (f, s, k = 1, sp = 0) => { let w = 0; for (const c of s) w += (G(f, c)?.[5] ?? 6) + sp; return w * k; };
// 点ごとに cb(x,y) を呼ぶ
export function dots(f, s, cb, sp = 0) { let x = 0; for (const c of s) { const q = FB(f, c), g = F[q].g[c] || F[f].g['?'], b = F[q].b; if (!g) continue; const [o, w, h, ox, oy, adv] = g, row = (w + 7) >> 3; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (b[o + y * row + (i >> 3)] & (128 >> (i & 7))) cb(x + ox + i, oy + y); x += adv + sp; } return x; }
const cache = new Map(), hex = c => [c >> 16 & 255, c >> 8 & 255, c & 255];
// o: {k 倍率, ol 縁取り色, sh 影の色, g 下側の色（上下の塗り分け）, sp 字間}
export function sprite(f, s, col, o = {}) {
  const key = f + '|' + s + '|' + col + '|' + (o.k || 1) + '|' + (o.ol ?? '') + '|' + (o.sh ?? '') + '|' + (o.g ?? '') + '|' + (o.sp || 0) + '|' + (o.ow || 1); let c = cache.get(key); if (c) { cache.delete(key); cache.set(key, c); return c; }
  const k = o.k || 1, ow = o.ol !== undefined ? (o.ow || 1) : 0, W = Math.max(1, width(f, s, 1, o.sp || 0) + 6), H = Math.ceil(F[f].s * 1.3) + 6, m = new Uint8Array(W * H); dots(f, s, (x, y) => { x += 3; y += 3; if (x >= 0 && y >= 0 && x < W && y < H) m[x + y * W] = 1; }, o.sp || 0);
  c = document.createElement('canvas'); c.width = W * k + ow * 2 + 2; c.height = H * k + ow * 2 + 2; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data, put = (x, y, q) => { if (x < 0 || y < 0 || x >= c.width || y >= c.height) return; const i = (x + y * c.width) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; };
  const each = cb => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[x + y * W]) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) cb(x * k + a + ow, y * k + b + ow, y); };
  if (o.sh !== undefined) { const q = hex(o.sh); each((x, y) => { for (let i = -ow; i <= ow; i++) for (let j = -ow; j <= ow; j++) put(x + i + 1, y + j + 1, q); }); } if (ow) { const q = hex(o.ol); each((x, y) => { for (let i = -ow; i <= ow; i++) for (let j = -ow; j <= ow; j++) if (i * i + j * j <= ow * ow + 1) put(x + i, y + j, q); }); }
  const q = hex(col), q2 = o.g !== undefined ? hex(o.g) : q, S = F[f].s; each((x, y, r) => put(x, y, r - 3 > S * .55 ? q2 : q)); g.putImageData(im, 0, 0); c.ox = 3 * k + ow; c.w = width(f, s, k, o.sp || 0); cache.set(key, c); if (cache.size > 700) cache.delete(cache.keys().next().value); return c;
}
// al: 0=左 .5=中央 1=右
export function text(g, f, s, x, y, col, al = 0, o = {}) { s = String(s); const c = sprite(f, s, col, o); g.drawImage(c, Math.round(x - c.w * al) - c.ox, Math.round(y) - c.ox); return c.w; }
export const clearFont = () => cache.clear();
