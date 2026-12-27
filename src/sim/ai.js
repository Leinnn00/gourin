// CPUの運転手。人と同じ入力（ハンドル・アクセル・ボタン）だけで戦う
import { PI, wrap, atan2, sin, cos, len2, clamp, rnd } from './dmath.js';
import { A, PROP, cast } from './arena.js';
import { B, packIn } from './sim.js';
const LV = [ // delay=反応の遅れ(コマ) fire=撃つ割合 dodge=回避する確率 boost=加速の積極さ skill=ドリフトや必殺の使い方
  { delay: 26, fire: .5, dodge: .1, boost: .3, skill: .3 }, { delay: 15, fire: .78, dodge: .4, boost: .65, skill: .7 }, { delay: 7, fire: 1, dodge: .75, boost: 1, skill: 1 }];
export const newAI = (lv, seed) => ({ ...LV[clamp(lv, 0, 2) | 0], r: seed | 0, side: 1, sideT: 0, stuck: 0, rev: 0, dg: 0, dgA: 0, hist: [], fT: 0, fOn: 1, bst: 0, orb: 0 });
const free = (c, a, d) => { const x = c.x + sin(a) * d, z = c.z + cos(a) * d; let k = cast(c.x, c.y + 1, c.z, x, c.y + 1, z); const m = 57; for (const [p, v] of [[c.x, x], [c.z, z]]) if (Math.abs(v) > m) k = Math.min(k, clamp((m - Math.abs(p)) / (Math.abs(v) - Math.abs(p) || 1), 0, 1)); return k; };
export function think(S, i, M) {
  const c = S.cars[i], E0 = S.cars[1 - i]; M.hist.push([E0.x, E0.z, E0.vx, E0.vz]); if (M.hist.length > 60) M.hist.shift(); const h = M.hist[Math.max(0, M.hist.length - 1 - M.delay)], e = { x: h[0] + h[2] * M.delay / 90, z: h[1] + h[3] * M.delay / 90, vx: h[2], vz: h[3] };
  if (S.ph !== 1 || c.dead) return packIn({ st: 0, th: S.ph === 2 && !c.dead ? .4 : 0, b: 0 });
  const dx = e.x - c.x, dz = e.z - c.z, d = len2(dx, dz), be = atan2(dx, dz), rel = wrap(be - c.yaw), sp = len2(c.vx, c.vz), hp = c.hp / c.st.hp, k = c.kind; let b = 0;
  if (--M.sideT <= 0) { M.sideT = 90 + rnd(M) * 170; M.side = rnd(M) < .5 ? 1 : -1; }
  // 行きたい方角
  let want, rush = 0; const pk = S.pk.on && (hp < .65 || S.pk.k === 0 && c.gz < 60) && len2(c.x, c.z) < len2(E0.x, E0.z) + 14;
  if (k === 'yellow') { const lead = clamp(d / 45, 0, .9), tx = e.x + e.vx * lead, tz = e.z + e.vz * lead; want = atan2(tx - c.x, tz - c.z); rush = 1; if (c.lch < 1 && d < 13 && c.scd > 40) want = be + M.side * 1.9; }
  else { const near = k === 'red' ? 20 : k === 'boss' ? 16 : 13, far = k === 'red' ? 36 : k === 'boss' ? 34 : 27, t = clamp((d - near) / (far - near), 0, 1), off = (2.15 - 1.75 * t) * M.side; want = be + (c.lk ? off : .15 * M.side); if (k === 'blue' && d < far && Math.abs(rel) > .9) want = be + .75 * M.side; }
  if (k === 'red' && d < 15 && c.bo > 25 && M.bst <= 0 && rnd(M) < .05 * M.boost) { M.bst = 30; M.dg = 30; M.dgA = be + M.side * 2.2; }
  if (pk) { want = atan2(-c.x, -c.z); rush = 1; }
  // 回避
  if (M.dg > 0) { M.dg--; want = M.dgA; } else if (S.f % 6 === 0) { let hot = 0; for (const p of S.pr) if (p.o !== i && p.r) { const px = c.x - p.x, pz = c.z - p.z, l = len2(px, pz), v = len2(p.vx, p.vz) || 1; if (l < 22 && (px * p.vx + pz * p.vz) / l / v > .8) hot = 1; } for (const q of S.hz) if (q.o !== i && q.k !== 'mine' && len2(q.x - c.x, q.z - c.z) < q.r + 3) hot = 1; if (E0.ut > 0 && k !== 'x') hot = 1; if (E0.ln > 0 && d < 20) hot = 1; if (hot && rnd(M) < M.dodge * .45) { M.dg = 26; M.dgA = be + (rnd(M) < .5 ? 1 : -1) * (1.35 + rnd(M) * .5); M.bst = 26; } }
  // 障害物を避けて、いちばん良い方角を選ぶ
  let best = -9, ba = c.yaw; const look = 13 + sp * .45; for (let n = 0; n < 24; n++) { const a = want + (n & 1 ? 1 : -1) * ((n + 1) >> 1) * PI / 12, f = free(c, a, look), f1 = free(c, a + .16, look * .7), f2 = free(c, a - .16, look * .7); let s = cos(a - want) * 1.0 + cos(a - c.yaw) * .35 + Math.min(f, f1, f2) * 2.6; if (Math.min(f, f1, f2) < .3) s -= 1.6; if (s > best) { best = s; ba = a; } }
  let df = wrap(ba - c.yaw), st = clamp(df * 2.4, -1, 1), th = 1;
  if (sp < 2.5 && S.t > 60 && c.stun <= 0) M.stuck++; else M.stuck = Math.max(0, M.stuck - 2); if (M.stuck > 26) { M.rev = 34; M.stuck = 0; } if (M.rev > 0) { M.rev--; th = -1; st = -st; }
  if (Math.abs(df) > .85 && sp > 13 && M.skill > .5 && M.rev <= 0) b |= B.DRIFT; else if (c.dr && Math.abs(df) > .35 && c.dc < 60) b |= B.DRIFT;
  if (Math.abs(df) > 1.9 && sp > 18 && !(b & B.DRIFT)) th = .3;
  const go = Math.abs(df) < .45 && c.gr; if (M.bst > 0) { M.bst--; if (c.bo > 4) b |= B.BOOST; } else if (go && c.bo > 45 && rnd(M) < M.boost * (rush && d > 14 ? .09 : !c.lk || d > 45 ? .05 : .012)) M.bst = 24 + rnd(M) * 40;
  // 攻撃
  if (--M.fT <= 0) { M.fT = 22 + rnd(M) * 50; M.fOn = rnd(M) < M.fire ? 1 : 0; } const L = c.lk && M.fOn;
  if (k === 'red' || k === 'boss') { if (L && d < 70 && Math.abs(rel) < 2.1) b |= B.MAIN; if (L && c.scd <= 0 && d < 58 && rnd(M) < .06 * M.fire) b |= B.SUB; if (c.gz >= 100 && c.lk && rnd(M) < .02 + .03 * M.skill) b |= B.ULT; }
  else if (k === 'blue') { if (L && d < 62 && Math.abs(rel) < 1.05 && !(M.cool > 0)) b |= B.MAIN; if (c.heat > 88 && M.skill > .6) M.cool = 60; if (M.cool > 0) M.cool--; if (L && c.scd <= 0 && d < 15 && Math.abs(rel) < 1.1 && rnd(M) < .25 * M.fire) b |= B.SUB; if (c.gz >= 100 && c.lk && d < 40 && rnd(M) < .02 + .03 * M.skill) b |= B.ULT; }
  else { const ok = E0.inv <= 0; if (L && ok && d < 17 && Math.abs(rel) < 1.15 && rnd(M) < .12 * M.fire + .02 && Math.abs(E0.y - c.y) < 2.4) b |= B.MAIN; if (E0.stun > 4 && d < 16 && c.lch > 0) b |= B.MAIN; if (L && c.scd <= 0 && d > 8 && d < 33 && Math.abs(rel) < 1.5 && rnd(M) < .07 * M.fire + .005) b |= B.SUB; if (c.gz >= 100 && c.lk && d < 45 && rnd(M) < .03 * M.skill + .01) b |= B.ULT; }
  return packIn({ st, th, b });
}
