// 車両モデル（ボクセル）を three.js の部品に組み立て、状態に合わせて動かす
import * as T from 'three';
import { buildCar } from './cars.js';
import { mat, LAYER } from './render.js';
const geoCache = new Map();
export class CarMesh {
  constructor(kind, parts, id = .5) { this.kind = kind; this.id = id; this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); this.mat = mat({ id, rim: 1, near: 5.2 }); this.t = 0; this.build(parts); }
  mesh(vox, piv = [0, 0, 0], parent = this.tilt) { let g = geoCache.get(vox); if (!g) geoCache.set(vox, g = vox.geometry(this.s.u, piv)); const m = new T.Mesh(g, this.mat); m.layers.enable(LAYER.CAST); parent.add(m); return m; }
  build(parts = {}) {
    this.dispose(); const s = this.s = buildCar(this.kind, parts), u = s.u, P = (m, p) => (m.position.set(p[0] * u, p[1] * u, p[2] * u), m); this.parts = parts;
    this.lift = s.lift * u; this.tilt.position.y = this.lift; this.body = this.mesh(s.body);
    this.wheels = s.wheels.map(w => { const h = new T.Group(); P(h, [w.x, w.y, w.z]); h.scale.x = w.m; this.root.add(h); const m = this.mesh(s.wheelVox, [0, .5, .5], h); return { h, m, w }; });
    if (s.turret) { this.turret = P(new T.Group(), s.turret.pos); this.tilt.add(this.turret); this.mesh(s.turret.vox, [0, 0, 0], this.turret); if (s.barrel) { this.barrel = P(new T.Group(), s.barrel.pos); this.turret.add(this.barrel); this.barrelM = this.mesh(s.barrel.vox, [0, 0, 0], this.barrel); } if (s.hook) { this.hook = P(new T.Group(), s.hook.pos); this.turret.add(this.hook); this.mesh(s.hook.vox, [0, 0, 0], this.hook); } }
    this.guns = s.guns.map(g => { const h = P(new T.Group(), [g.pos[0] + .5, g.pos[1] + .5, g.pos[2]]); this.tilt.add(h); this.mesh(g.vox, [.5, .5, 0], h); return h; });
    this.spins = s.spins.map(q => { const h = P(new T.Group(), q.pos); this.tilt.add(h); this.mesh(q.vox, [.5, .5, .5], h); return { h, q }; });
    if (s.pile) { this.pile = P(new T.Group(), s.pile.pos); this.tilt.add(this.pile); this.mesh(s.pile.vox, [0, 0, 0], this.pile); }
    if (s.hammer) { this.hammer = P(new T.Group(), s.hammer.pos); this.tilt.add(this.hammer); this.mesh(s.hammer.vox, [0, 0, 0], this.hammer); this.hammer.rotation.x = -1.05; }
    if (s.blade) this.blades = s.blade.map(b => { const h = P(new T.Group(), b.pos); h.scale.x = b.m; this.tilt.add(h); this.mesh(b.vox, [0, 0, 0], h); return h; });
    if (s.ciws) { this.ciws = P(new T.Group(), s.ciws.pos); this.tilt.add(this.ciws); this.mesh(s.ciws.vox, [0, 0, 0], this.ciws); }
    this.shell = s.body.shell(620, u); if (s.turret) for (const q of s.turret.vox.shell(160, u)) this.shell.push([q[0] + s.turret.pos[0] * u, q[1] + s.turret.pos[1] * u, q[2] + s.turret.pos[2] * u, q[3]]);
    this.root.traverse(o => { o.frustumCulled = false; });
  }
  dispose() { for (const o of [...this.tilt.children]) this.tilt.remove(o); for (const w of this.wheels || []) this.root.remove(w.h); this.turret = this.barrel = this.hook = this.pile = this.hammer = this.ciws = this.blades = null; this.spins = []; this.guns = []; }
}
import { Vox, E } from './vox.js';
import { drone } from '../sim/sim.js';
const lerpA = (a, b, t) => { let d = (b - a) % 6.283185307; if (d > Math.PI) d -= 6.283185307; if (d < -Math.PI) d += 6.283185307; return a + d * t; };
let DV = null; const droneV = () => { if (DV) return DV; const v = new Vox(); v.box(0, 0, -2, 2, 2, 2, (x, y, z) => (y === 2 ? 0x6cc0ff : 0x363b52)); v.box(3, 1, -3, 5, 1, 3, (x, y, z) => ((x - 4) ** 2 + z * z < 10 ? 0xb9c2d8 : undefined)); v.box(0, 0, 3, 0, 0, 6, 0x8790ad); v.set(1, 1, 3, E(0xff5050, 12)); return DV = v; };
let RV = null; const repV = () => { if (RV) return RV; const v = new Vox(); v.box(0, 0, -2, 2, 1, 2, 0xe9e6dc); v.box(0, 2, -1, 0, 2, 1, E(0x58ff8a, 12)); v.box(1, 2, 0, 1, 2, 0, E(0x58ff8a, 12)); v.box(3, 1, -1, 4, 1, 1, 0x8790ad); return RV = v; };
Object.assign(CarMesh.prototype, {
  // c: 今の状態 q: 1つ前 a: 補間の割合
  sync(c, q, a, dt, S, scene) {
    const u = this.s.u, L = (x, y) => x + (y - x) * a, x = L(q.x, c.x) + (this.ox || 0), y = L(q.y, c.y), z = L(q.z, c.z) + (this.oz || 0), ya = lerpA(q.yaw, c.yaw, a); this.root.position.set(x, y, z); this.root.rotation.y = ya; this.t += dt; this.yaw = ya;
    const s = Math.sin(ya), k = Math.cos(ya), vf = c.vx * s + c.vz * k, vr = c.vx * k - c.vz * s; const acc = dt > 0 ? (vf - (this.vf ?? vf)) / dt : 0; this.vf = vf;
    // 車体の傾き。加速で沈み、曲がると外へ傾く
    const tp = (c.gr ? -Math.atan2(c.sl, Math.max(6, Math.abs(vf))) * Math.sign(vf || 1) : Math.max(-.45, Math.min(.35, -c.vy * .018))) - Math.max(-.09, Math.min(.09, acc * .0016)) + (c.ln > 0 ? .1 : 0) - (c.bon ? .035 : 0) - (this.kick || 0), tr = Math.max(-.2, Math.min(.2, -c.yr * vf * .0032 - vr * .008)) * -1; this.kick = (this.kick || 0) * Math.exp(-dt * 9);
    const K = Math.min(1, dt * 11); this.pi = (this.pi || 0) + (tp - (this.pi || 0)) * K; this.ro = (this.ro || 0) + (tr - (this.ro || 0)) * K; const idle = 0, bob = Math.sin(this.t * 9.2 + this.id * 9) * .02 * Math.min(1, Math.abs(vf) / 20); this.tilt.rotation.set(this.pi, 0, this.ro + idle * .3); this.tilt.position.y = this.lift + idle + bob + (this.sq || 0); this.sq = (this.sq || 0) * Math.exp(-dt * 8);
    this.rot = (this.rot || 0) + vf * dt / (this.s.wheelR * u); for (const w of this.wheels) { w.m.rotation.x = this.rot; w.h.rotation.y = w.w.steer ? Math.max(-.5, Math.min(.5, c.yr * .22 * (c.dr ? -.8 : 1))) * 1 : 0; w.h.position.y = w.w.y * u + (c.gr ? Math.sin(this.t * 31 + w.w.z) * .012 * Math.min(1, Math.abs(vf) / 15) : -.12); }
    this.recoil = (this.recoil || 0) * Math.exp(-dt * 10); if (this.turret) { this.turret.rotation.y = c.ty; if (this.barrel) this.barrel.position.z = this.s.barrel.pos[2] * u - this.recoil * .8; if (this.hook) this.hook.visible = !this.hookOut; }
    this.spin = Math.max(0, (this.spin || 0) - dt * 2.2); this.gr = (this.gr || 0) + dt * (this.s.kind === 'boss' ? 24 : 42) * Math.min(1, this.spin * 2.5); for (const g of this.guns) { if (this.s.gunSpin) g.rotation.z = this.gr; g.rotation.y = this.kind === 'boss' ? 0 : c.ty; }
    for (const q of this.spins) { const sp = q.q.sp * (q.q.tag === 'drill' ? (c.ln > 0 ? 2 : .35) : 1); q.h.rotation[q.q.ax] += sp * dt; }
    if (this.pile) { this.pileT = (this.pileT || 0) * Math.exp(-dt * 7); this.pile.position.z = this.s.pile.pos[2] * u + this.pileT * 1.2; }
    if (this.hammer) { const h = c.ham, a0 = -1.05; this.hammer.rotation.x = h > 132 ? a0 - (144 - h) / 12 * .5 : h > 122 ? a0 - .5 + (132 - h) / 10 * 2.9 : h > 60 ? 1.35 - (122 - h) / 62 * 2.4 : a0; }
    if (this.blades) for (const b of this.blades) b.scale.set(b.scale.x > 0 ? (c.ln > 0 ? 1.25 : .8) : (c.ln > 0 ? -1.25 : -.8), 1, 1);
    if (this.ciws) this.ciws.rotation.y = c.cw - ya;
    // 子機
    const dn = this.s.drones, D = this.dr ||= []; while (D.length < dn) { const m = this.mesh(droneV(), [0, 0, 0], scene); m.frustumCulled = false; D.push(m); } D.forEach((m, i) => { m.visible = i < dn && !c.dead; const p = drone(S.f + a, { x, y, z }, i); m.position.set(...p); m.rotation.y = c.lk ? Math.atan2(S.cars[1 - c.i].x - p[0], S.cars[1 - c.i].z - p[2]) : ya; });
    const rn = this.s.repair, Q = this.rp ||= []; while (Q.length < rn) { const m = this.mesh(repV(), [0, 0, 0], scene); m.frustumCulled = false; Q.push(m); } Q.forEach((m, i) => { m.visible = i < rn && !c.dead; const w = this.t * 1.6 + i * 3.1; m.position.set(x + Math.cos(w) * 2.1, y + 2.6 + Math.sin(w * 2) * .2, z + Math.sin(w) * 2.1); m.rotation.y = w * 2; });
    const F = this.mat.uniforms.uFlash.value; F.w = Math.max(0, F.w - Math.max(dt, .008) * 9); this.root.visible = !c.dead; this.tilt.visible = !(c.inv > 0 && !c.ut && (S.f >> 1 & 1) && S.ph === 1 && c.inv > 12);
  },
  flash(c, a) { const F = this.mat.uniforms.uFlash.value; F.set((c >> 16 & 255) / 255 * 2, (c >> 8 & 255) / 255 * 2, (c & 255) / 255 * 2, Math.max(F.w, a)); },
  remove(scene) { scene.remove(this.root); for (const m of [...(this.dr || []), ...(this.rp || [])]) scene.remove(m); },
  // 車体座標（ボクセル単位）→ ワールド
  world(p, o = this.tilt) { const u = this.s.u, v = new T.Vector3((p[0] + (p[0] < 0 ? 0 : 0)) * u, p[1] * u, p[2] * u); return o.localToWorld(v); },
});
