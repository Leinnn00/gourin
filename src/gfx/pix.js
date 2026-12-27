// 点描の絵を直接配列に描く。rgb と「発光の強さ(a)」を別々に持てる
import * as T from 'three';
import { dots, width, size } from '../ui/font.js';
export class Pix {
  constructor(w, h, c = 0, e = 0) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); this.rect(0, 0, w, h, c, e); }
  px(x, y, c, e = 0) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (x + y * this.w) * 4, d = this.d; d[i] = c >> 16 & 255; d[i + 1] = c >> 8 & 255; d[i + 2] = c & 255; d[i + 3] = e; }
  rect(x, y, w, h, c, e = 0) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, e); }
  frame(x, y, w, h, c, e = 0) { this.rect(x, y, w, 1, c, e); this.rect(x, y + h - 1, w, 1, c, e); this.rect(x, y, 1, h, c, e); this.rect(x + w - 1, y, 1, h, c, e); }
  mul(x, y, k) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (x + y * this.w) * 4; for (let q = 0; q < 3; q++) this.d[i + q] = Math.max(0, Math.min(255, this.d[i + q] * k)); }
  text(f, s, x, y, c, e = 0, k = 1, al = 0) { x -= Math.round(width(f, s, k) * al); dots(f, s, (a, b) => this.rect(x + a * k, y + b * k, k, k, c, e)); }
  vtext(f, s, x, y, c, e = 0, k = 1) { const S = size(f); [...s].forEach((ch, i) => this.text(f, ch, x + Math.round((S * k - width(f, ch, k)) / 2), y + i * (S + 1) * k, c, e, k)); }
  tex(o = {}) { const t = new T.DataTexture(this.d, this.w, this.h, T.RGBAFormat); t.flipY = false; t.wrapS = t.wrapT = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.magFilter = T.NearestFilter; t.minFilter = o.mip === false ? T.NearestFilter : T.LinearMipmapLinearFilter; t.generateMipmaps = o.mip !== false; t.anisotropy = o.an ?? 4; t.needsUpdate = true; return t; }
}
export const prng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
