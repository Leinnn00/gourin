// パーツ1個の強さ: 同じ車どうしで、片方だけがそのパーツを持つときの勝率   node tools/parttest.mjs [試合数]
import { fight } from './simtest.mjs'; import { PARTS } from '../src/sim/parts.js'; const N = +process.argv[2] || 60, only = process.argv[3];
const run = (k, id) => { let w = 0, n = 0; for (let i = 0; i < N; i++) { const a = { kind: k, parts: { [id]: 1 } }, b = { kind: k, parts: {} }, r = fight(i + 1, i & 1 ? [b, a] : [a, b]); if (r.w < 0) continue; n++; if ((r.w === 0) === !(i & 1)) w++; } return Math.round(w / n * 100); };
for (const id in PARTS) { if (only && !id.startsWith(only)) continue; const q = PARTS[id], ks = q.c === 'n' ? ['red', 'blue', 'yellow'] : [q.c]; console.log(id.padEnd(11), q.r, q.n.padEnd(9, '　'), ks.map(k => k[0] + run(k, id)).join(' ')); }
