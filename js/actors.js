// Karakterler, motosiklet, bakır sini, düşmanlar, kepçe
import * as THREE from 'three';
import { clamp, lerp } from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mats = new Map();
export const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .65, ...o })); return mats.get(k); };
const glow = (c, i = 2) => mat(c, { emissive: c, emissiveIntensity: i });
const G = { cap: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), box: (x, y, z) => new THREE.BoxGeometry(x, y, z), sph: r => new THREE.SphereGeometry(r, 20, 14), cyl: (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n) };
const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return d; };

/* ---------- insan ---------- */
export class Human {
  constructor(o) {
    const g = this.g = new THREE.Group(), m = this.m = new THREE.Group(); g.add(m); const skin = mat(o.skin || '#b98260'), top = mat(o.top), leg = mat(o.leg || '#23282d'), dark = mat('#15181a');
    this.hip = new THREE.Group(); this.hip.position.y = .94; m.add(this.hip); this.sp = new THREE.Group(); this.hip.add(this.sp);
    add(this.hip, G.box(.34, .2, .24), leg, 0, 0, 0); const ch = add(this.sp, G.cap(.2, .28), top, 0, .34, 0); ch.scale.set(1.12, 1, .82);
    add(this.sp, G.box(.44, .05, .36), o.vest ? glow(o.vest, .7) : dark, 0, .3, 0); if (o.vest) { add(this.sp, G.box(.05, .42, .36), glow(o.vest, .7), .12, .36, 0); add(this.sp, G.box(.05, .42, .36), glow(o.vest, .7), -.12, .36, 0); }
    this.head = new THREE.Group(); this.head.position.y = .74; this.sp.add(this.head); add(this.head, G.cyl(.06, .07, .12), skin, 0, -.05, 0); add(this.head, G.sph(.125), skin, 0, .1, 0).scale.set(.92, 1.1, 1);
    if (o.helmet) { add(this.head, G.sph(.185), mat(o.helmet, { roughness: .25 }), 0, .13, 0).scale.set(.95, 1.03, 1.08); add(this.head, G.sph(.172), mat('#0b0f12', { roughness: .08, metalness: .6 }), 0, .125, .038).scale.set(.93, .62, 1); add(this.head, G.box(.05, .02, .3), glow('#e08a3e', 1.6), 0, .325, -.01); add(this.head, G.box(.2, .02, .02), glow('#ffb36b', 2.5), 0, .02, .2); }
    if (o.hat) { const h = mat(o.hat, { roughness: .35 }); add(this.head, new THREE.SphereGeometry(.165, 18, 9, 0, 6.3, 0, 1.6), h, 0, .15, 0); add(this.head, G.cyl(.2, .2, .02), h, 0, .15, .03); add(this.head, G.box(.2, .09, .05), dark, 0, .02, .105); }
    const arm = s => { const a = new THREE.Group(); a.position.set(.27 * s, .52, 0); this.sp.add(a); add(a, G.sph(.085), top); add(a, G.cap(.062, .2), top, 0, -.15, 0); const f = new THREE.Group(); f.position.y = -.3; a.add(f); add(f, G.cap(.05, .19), o.sleeve ? mat(o.sleeve) : top, 0, -.13, 0); const h = add(f, G.sph(.06), o.glove ? mat(o.glove) : skin, 0, -.29, 0); return { a, f, h }; };
    const lg = s => { const a = new THREE.Group(); a.position.set(.1 * s, -.06, 0); this.hip.add(a); add(a, G.cap(.085, .27), leg, 0, -.2, 0); const f = new THREE.Group(); f.position.y = -.42; a.add(f); add(f, G.cap(.066, .27), leg, 0, -.19, 0); add(f, G.box(.12, .1, .27), mat(o.shoe || '#e8e2d4'), 0, -.41, .05); return { a, f }; };
    this.L = arm(1); this.R = arm(-1); this.l = lg(1); this.r = lg(-1); this.t = Math.random() * 9; this.pose = {}; this.act = null; this.flash = 0;
  }
  // tür: idle run air ride roll stun
  anim(dt, mode, sp = 0, o = {}) {
    this.t += dt * (mode === 'run' ? 4.2 + sp * 1.15 : 1.8); const t = this.t, s = Math.sin(t), c = Math.cos(t), k = clamp(sp / 8), P = { hy: .94, sx: .04, sy: 0, sz: 0, la: [.1, 0, .12], ra: [.1, 0, -.12], lf: -.25, rf: -.25, ll: 0, rl: 0, lk: .05, rk: .05, mx: 0, my: 0, hx: 0 };
    if (mode === 'idle') { P.sx = .05 + s * .015; P.hy = .935 + s * .006; P.ll = .06; P.rl = -.08; }
    if (mode === 'run') { P.hy = .9 + Math.abs(c) * .06 * k; P.sx = .1 + k * .2; P.sy = s * .16 * k; P.la = [-s * (.4 + .7 * k), 0, .14]; P.ra = [s * (.4 + .7 * k), 0, -.14]; P.lf = P.rf = -.5 - k * .9; P.ll = s * (.35 + .6 * k); P.rl = -P.ll; P.lk = Math.max(0, -c) * (.5 + 1.1 * k) + .1; P.rk = Math.max(0, c) * (.5 + 1.1 * k) + .1; P.ll *= -1; P.rl *= -1; }
    if (mode === 'air') { P.sx = .2; P.ll = -.7; P.lk = 1.1; P.rl = .3; P.rk = .7; P.la = [-.6, 0, .9]; P.ra = [-.6, 0, -.9]; }
    if (mode === 'ride') { P.hy = .92; P.sx = .5 + (o.boost ? .25 : 0); P.la = [-1.25, 0, .22]; P.ra = [-1.25, 0, -.22]; P.lf = P.rf = -.35; P.ll = -1.15; P.rl = -1.15; P.lk = P.rk = 1.45; P.hx = -.35; }
    if (mode === 'roll') { P.hy = .55; P.sx = 1; P.ll = P.rl = -1.6; P.lk = P.rk = 2; P.la = [-1.2, 0, .3]; P.ra = [-1.2, 0, -.3]; P.lf = P.rf = -1.5; }
    if (mode === 'stun') { P.sx = .5 + s * .1; P.sz = Math.sin(t * 2) * .15; P.la = [.3, 0, .4]; P.ra = [.3, 0, -.4]; P.hx = .4; }
    if (this.act) { const a = this.act; a.t += dt; const u = a.t / a.d; if (u >= 1) this.act = null; else { const w = Math.sin(Math.min(1, u * 1.3) * Math.PI); if (a.n === 'throw') { const q = u < .3 ? -u / .3 : 1 - (u - .3) / .7; P.ra = [lerp(P.ra[0], -1.45, w), q * 1.1, -.5 - .7 * w]; P.rf = -.2; P.sy = q * .75; } if (a.n === 'kick') { P.rl = -1.75 * w; P.rk = .15; P.sx = -.35 * w; P.my = u * 6.28; } if (a.n === 'swing') { P.ra = [u < .45 ? -2.6 * (u / .45) : lerp(-2.6, .4, (u - .45) / .3), 0, -.2]; P.rf = -.3; P.sx = u > .45 ? .5 : -.15; } if (a.n === 'aim') { P.ra = [-1.5, 0, -.1]; P.rf = 0; P.la = [-1.35, 0, -.35]; P.lf = -.5; P.sy = .15; } if (a.n === 'use') { P.la = [-1.2, 0, 0]; P.ra = [-1.2, 0, 0]; P.sx = .3; } } }
    if (o.crouch) { P.hy -= .25; P.lk += .8; P.rk += .8; P.ll -= .4; P.rl -= .4; }
    const q = this.pose, K = mode === 'roll' ? 30 : 16; for (const n in P) { if (Array.isArray(P[n])) { q[n] ||= [0, 0, 0]; for (let i = 0; i < 3; i++) q[n][i] = damp(q[n][i], P[n][i], K, dt); } else q[n] = n === 'my' ? P[n] : damp(q[n] ?? P[n], P[n], K, dt); }
    this.hip.position.y = q.hy; this.sp.rotation.set(q.sx, q.sy, q.sz); this.head.rotation.x = q.hx - q.sx * .6; this.m.rotation.y = q.my;
    this.L.a.rotation.set(...q.la); this.R.a.rotation.set(...q.ra); this.L.f.rotation.x = q.lf; this.R.f.rotation.x = q.rf; this.l.a.rotation.x = q.ll; this.r.a.rotation.x = q.rl; this.l.f.rotation.x = q.lk; this.r.f.rotation.x = q.rk;
  }
  do(n, d) { this.act = { n, d, t: 0 }; }
}

export function trayMesh() {
  const g = new THREE.Group(), cu = mat('#c96f35', { metalness: .85, roughness: .3, emissive: '#7a2f0c', emissiveIntensity: .7 });
  add(g, G.cyl(.36, .33, .035, 28), cu); add(g, new THREE.TorusGeometry(.36, .025, 8, 32), glow('#ff9a4a', 1.4), 0, .02, 0, Math.PI / 2); add(g, new THREE.TorusGeometry(.2, .012, 6, 24), mat('#f0b27a', { metalness: .8, roughness: .3 }), 0, .025, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) { const a = i * .785; add(g, G.box(.13, .012, .025), mat('#f0b27a', { metalness: .8, roughness: .3 }), Math.cos(a) * .27, .024, Math.sin(a) * .27, 0, -a, 0); } return g;
}

/* ---------- motosiklet ---------- */
export class Bike {
  constructor(world) {
    this.w = world; const g = this.g = new THREE.Group(), b = this.b = new THREE.Group(); g.add(b); const rd = mat('#1c5b57', { roughness: .3, metalness: .3 }), bl = mat('#14171a'), cr = mat('#9aa3a8', { metalness: .9, roughness: .3 }), cu = mat('#c96f35', { metalness: .7, roughness: .35 });
    const wh = z => { const w = new THREE.Group(); w.position.set(0, .33, z); b.add(w); add(w, new THREE.TorusGeometry(.27, .075, 10, 24), bl, 0, 0, 0, 0, Math.PI / 2); add(w, G.cyl(.17, .17, .05), cr, 0, 0, 0, 0, 0, Math.PI / 2); add(w, G.box(.06, .5, .05), cr); add(w, G.box(.06, .05, .5), cr); return w; };
    this.fw = new THREE.Group(); this.fw.position.z = .72; b.add(this.fw); this.w1 = wh(0); b.remove(this.w1); this.fw.add(this.w1); this.w2 = wh(-.68);
    add(b, G.box(.3, .32, .55), bl, 0, .5, -.02); const tk = add(b, G.cap(.17, .36), rd, 0, .82, .22, 1.35); tk.scale.x = .9; add(b, G.box(.26, .11, .74), bl, 0, .84, -.36, -.05); add(b, G.box(.2, .22, .4), rd, 0, .72, -.62, -.35); add(this.fw, G.box(.06, .72, .07), cr, .1, .62, -.1, -.35); add(this.fw, G.box(.06, .72, .07), cr, -.1, .62, -.1, -.35); add(this.fw, G.box(.24, .06, .46), rd, 0, .66, 0); add(this.fw, G.box(.72, .04, .05), bl, 0, 1.04, -.24);
    const hd = add(this.fw, G.sph(.13), rd, 0, .92, 0); hd.scale.z = .8; add(this.fw, G.sph(.1), glow('#fff0cf', 5), 0, .92, .05); add(b, G.cyl(.05, .06, .6), cr, .19, .4, -.45, 1.4); this.tail = add(b, G.box(.2, .06, .04), glow('#ff2a18', 3), 0, .82, -.83);
    add(b, G.box(.52, .5, .48), mat('#d8892e', { roughness: .5 }), 0, 1.2, -.72); add(b, G.box(.54, .05, .5), cu, 0, 1.45, -.72);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8892e'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#17211f'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('27', 64, 96); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.MeshStandardMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .55 }); add(b, new THREE.PlaneGeometry(.42, .42), pm, 0, 1.2, -.965, 0, Math.PI); add(b, new THREE.PlaneGeometry(.42, .42), pm, .265, 1.2, -.72, 0, Math.PI / 2); add(b, new THREE.PlaneGeometry(.42, .42), pm, -.265, 1.2, -.72, 0, -Math.PI / 2);
    this.light = new THREE.SpotLight('#ffe9c4', 0, 75, .5, .6, 1.2); this.light.position.set(0, 1.1, .8); this.light.target.position.set(0, -.6, 14); b.add(this.light, this.light.target);
    this.p = g.position; this.v = V(); this.yaw = 0; this.steer = 0; this.lean = 0; this.nitro = 1; this.air = false; this.vy = 0; this.pitch = 0; this.drift = 0;
  }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  place(x, z, yaw) { const f = this.w.free(x, z, 1.5); this.p.set(f.x, this.w.ground(f.x, f.z), f.z); this.yaw = yaw; this.v.set(0, 0, 0); this.vy = 0; }
  update(dt, inp, game) { // inp: {f,s,brake,boost}
    const w = this.w, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let vf = this.v.x * fx + this.v.z * fz, vs = this.v.x * fz - this.v.z * fx;
    const road = w.onRoad(this.p.x, this.p.z, 2), max = (road === 'main' || road === 'res' ? 27 : 20) * (inp.boost && this.nitro > 0 ? 1.4 : 1); this.boosting = inp.boost && this.nitro > .01 && inp.f > 0;
    if (this.boosting) this.nitro = Math.max(0, this.nitro - dt * .22); else this.nitro = Math.min(1, this.nitro + dt * (inp.brake && this.speed > 9 ? .22 : .05));
    if (!this.air) {
      if (inp.f > 0) vf += (vf < max ? (this.boosting ? 26 : 15) * (1 - Math.max(0, vf) / max * .75) : -6) * dt * inp.f; else if (inp.f < 0) vf += (vf > .5 ? -30 : -9) * dt; else vf -= vf * .55 * dt; vf = Math.max(vf, -6); if (vf > max) vf -= (vf - max) * 2 * dt;
      const e = 2, gr = (w.terrain(this.p.x + fx * e, this.p.z + fz * e) - w.terrain(this.p.x - fx * e, this.p.z - fz * e)) / (2 * e); vf -= clamp(gr, -.5, .5) * 5 * dt;
      const grip = inp.brake ? 1.5 : 9; vs *= Math.exp(-grip * dt); if (inp.brake && vf > 5) vf -= 5 * dt;
      this.steer = damp(this.steer, inp.s, 8, dt); const rate = this.steer * clamp(Math.abs(vf) / 7) * (inp.brake ? 2.9 : lerp(2.2, 1.15, clamp(vf / 30))) * Math.sign(vf || 1); this.yaw += rate * dt;
      if (inp.brake) vs += rate * vf * dt * .75; this.drift = Math.abs(vs);
    } else this.yaw += inp.s * dt * 1.2;
    const f2x = Math.sin(this.yaw), f2z = Math.cos(this.yaw); if (!this.air) { this.v.x = f2x * vf + f2z * vs; this.v.z = f2z * vf - f2x * vs; }
    this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; const pre = this.speed, hit = w.collide(this.p, .85, this.p.y, 1.3);
    if (hit) { const d = this.v.x * hit.nx + this.v.z * hit.nz; if (d < 0) { this.v.x -= hit.nx * d * 1.35; this.v.z -= hit.nz * d * 1.35; if (d < -7) { game.shake(.5); game.audio.play('kick'); game.fx.spark(this.p.x, this.p.y + .7, this.p.z, 14); if (d < -17) game.hurt(8, this.p); } this.v.multiplyScalar(d < -6 ? .7 : .97); } }
    const g = w.ground(this.p.x, this.p.z, this.p.y); this.vy -= 22 * dt; this.p.y += this.vy * dt; const was = this.air;
    if (this.p.y <= g + .02) { if (was && this.vy < -7) { game.shake(.3); game.audio.play('kick'); game.fx.dust(this.p.x, g, this.p.z, 14); } const gv = (g - (this.pg ?? g)) / Math.max(dt, .001); this.p.y = g; this.vy = clamp(gv, -14, 11); this.air = false; if (was && this.vy > 0) this.vy = 0; } else if (this.p.y > g + .35) this.air = true; this.pg = g;
    if (this.p.y > g && this.p.y < g + .35 && this.vy < 0) { this.p.y = damp(this.p.y, g, 12, dt); this.air = false; }
    const a = w.ground(this.p.x + f2x * .8, this.p.z + f2z * .8, this.p.y), c = w.ground(this.p.x - f2x * .8, this.p.z - f2z * .8, this.p.y); this.pitch = damp(this.pitch, this.air ? clamp(-this.vy * .03, -.4, .4) : -Math.atan2(a - c, 1.6), 9, dt);
    this.lean = damp(this.lean, clamp(this.steer * vf * .03, -.62, .62) + (inp.brake ? this.steer * .22 : 0), 9, dt); this.pose(dt, vf);
    if (inp.brake && this.drift > 3 && !this.air) { game.fx.dust(this.p.x - f2x * .7, this.p.y, this.p.z - f2z * .7, 1); game.fx.skid(this); }
    if (road === 'dirt' || !road) if (pre > 8 && Math.random() < .5) game.fx.dust(this.p.x - f2x, this.p.y, this.p.z - f2z, 1);
    this.vf = vf;
  }
  idle(dt) { this.v.multiplyScalar(Math.exp(-3 * dt)); this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; this.w.collide(this.p, .85); this.p.y = this.w.ground(this.p.x, this.p.z, this.p.y + .5); this.lean = damp(this.lean, .16, 5, dt); this.steer = damp(this.steer, .3, 5, dt); this.boosting = false; this.pose(dt, 0); }
  pose(dt, vf) { this.g.rotation.set(0, this.yaw, 0); this.b.rotation.set(this.pitch, 0, -this.lean); this.fw.rotation.y = this.steer * .4; this.w1.rotation.x += vf * dt / .33; this.w2.rotation.x += vf * dt / .33; }
}

/* ---------- düşman ---------- */
const KIND = {
  usta: { hp: 2, sp: 5.4, hat: '#e2b120', top: '#38444c', vest: '#d86a1c', r: 1.9, cd: 1.5, dmg: 11, s: 1 },
  civi: { hp: 2, sp: 4, hat: '#c4372a', top: '#4a4038', vest: '#c9d434', r: 22, cd: 2.1, dmg: 7, s: 1 },
  balyoz: { hp: 7, sp: 3.7, hat: '#24282c', top: '#5a2b25', vest: '#d86a1c', r: 3, cd: 2.4, dmg: 24, s: 1.42 }
};
export class Enemy {
  constructor(game, kind, x, z, o = {}) {
    this.game = game; this.kind = kind; const k = this.k = KIND[kind]; this.hp = k.hp; this.max = k.hp; this.h = new Human({ hat: k.hat, top: k.top, vest: k.vest, leg: '#2b3036', shoe: '#5b4632', skin: ['#b98260', '#a87050', '#c8966f'][Math.random() * 3 | 0] }); this.g = this.h.g; this.g.scale.setScalar(k.s); this.p = this.g.position;
    const f = game.world.free(x, z, 1.4), y = o.y ?? game.world.ground(f.x, f.z); if (o.y != null) this.p.set(x, y, z); else this.p.set(f.x, y, f.z); this.home = this.p.clone(); this.v = V(); this.yaw = Math.random() * 6; this.cd = 1 + Math.random(); this.st = o.alert ? 'chase' : 'guard'; this.r = .45 * k.s; this.strafe = Math.random() < .5 ? 1 : -1; this.see = o.see || 34; this.leash = o.leash;
    if (kind === 'usta') { add(this.h.R.h, G.box(.05, .05, .62), mat('#8d959b', { metalness: .8, roughness: .35 }), 0, 0, .28); add(this.h.R.h, G.box(.16, .05, .13), mat('#8d959b', { metalness: .8, roughness: .35 }), 0, 0, .6); }
    if (kind === 'civi') { add(this.h.R.h, G.box(.09, .16, .36), mat('#c4372a'), 0, -.04, .12); this.muz = add(this.h.R.h, G.box(.05, .05, .1), glow('#7ff0ff', 1.5), 0, 0, .34); }
    if (kind === 'balyoz') { add(this.h.R.h, G.cyl(.03, .03, 1.1, 8), mat('#6b4a2c'), 0, 0, .4, Math.PI / 2); add(this.h.R.h, G.box(.42, .2, .2), mat('#4b5258', { metalness: .7, roughness: .4 }), 0, 0, .95); }
    game.scene.add(this.g); this.center = V(); this.mark = 0; this.up = 0;
  }
  get pos() { return this.center.set(this.p.x, this.p.y + 1.15 * this.k.s, this.p.z); }
  hit(d, from, kb = 6) {
    if (this.dead) return; this.hp -= d; const g = this.game, dx = this.p.x - from.x, dz = this.p.z - from.z, l = Math.hypot(dx, dz) || 1, m = this.kind === 'balyoz' ? .35 : 1; this.v.x += dx / l * kb * m; this.v.z += dz / l * kb * m; this.st = this.st === 'guard' ? 'chase' : this.st; g.alert(this.p, 26);
    if (this.kind !== 'balyoz' || d >= 2) { this.stun = this.kind === 'balyoz' ? .5 : .75; this.atk = 0; } g.fx.spark(this.p.x, this.p.y + 1.2, this.p.z, 12);
    if (this.hp <= 0) { this.dead = true; this.dt = 0; this.up = 5.5; this.v.x = dx / l * 9; this.v.z = dz / l * 9; g.onKill(this); }
  }
  update(dt) {
    const g = this.game, w = g.world, pl = g.pp, h = this.h, k = this.k;
    if (this.dead) { this.dt += dt; this.up -= 20 * dt; this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; w.collide(this.p, .4); const gr = w.ground(this.p.x, this.p.z, this.p.y); this.p.y = Math.max(gr + .12, this.p.y + this.up * dt); if (this.p.y <= gr + .13) this.v.multiplyScalar(Math.exp(-6 * dt)); h.m.rotation.x = damp(h.m.rotation.x, -1.5, 9, dt); h.anim(dt, 'air'); if (this.dt > 1.6) { const s = 1 - (this.dt - 1.6) / .5; this.g.scale.setScalar(Math.max(.01, s) * k.s); if (Math.random() < .5) g.fx.ember(this.p.x, this.p.y + .3, this.p.z); } return this.dt < 2.1; }
    const dx = pl.x - this.p.x, dz = pl.z - this.p.z, d = Math.hypot(dx, dz), dy = Math.abs(pl.y - this.p.y); let mx = 0, mz = 0, mode = 'idle'; this.cd -= dt;
    if (this.st === 'guard') { if (d < this.see && dy < 9 && (d < 12 || w.los(this.pos, { x: pl.x, y: pl.y + 1.2, z: pl.z }))) { this.st = 'chase'; g.alert(this.p, 18); g.fx.text(this.p, '!'); } }
    else if (this.stun > 0) { this.stun -= dt; mode = 'stun'; }
    else if (this.atk > 0) { this.atk -= dt; if (!this.struck && this.atk < this.atkHit) { this.struck = true; this.strike(d, dy); } }
    else {
      this.yaw += angDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); const ux = dx / (d || 1), uz = dz / (d || 1);
      if (this.kind === 'civi') { const los = (this.lt = (this.lt || 0) - dt) < 0 ? (this.lt = .4, this.los = w.los(this.pos, { x: pl.x, y: pl.y + 1.2, z: pl.z })) : this.los; const want = d > 17 || !los ? 1 : d < 9 ? -1 : 0; mx = ux * want - uz * this.strafe * .6; mz = uz * want + ux * this.strafe * .6; if (Math.random() < dt * .4) this.strafe *= -1; if (this.cd < 0 && d < 30 && los) { this.atk = .75; this.atkHit = .2; this.struck = false; h.do('aim', .8); this.cd = k.cd + Math.random(); } }
      else { if (d > k.r * .75) { mx = ux; mz = uz; } if (d < k.r && dy < 2 && this.cd < 0) { this.atk = this.kind === 'balyoz' ? 1.15 : .75; this.atkHit = this.atk * .45; this.struck = false; h.do('swing', this.atk); this.cd = k.cd + Math.random() * .6; if (this.kind === 'balyoz') g.fx.ring(this.p.x + Math.sin(this.yaw) * 1.8, this.p.z + Math.cos(this.yaw) * 1.8, 2.8, .62, '#ff5a2a', this.p.y); } }
      for (const e of g.enemies) if (e !== this && !e.dead) { const ax = this.p.x - e.p.x, az = this.p.z - e.p.z, q = ax * ax + az * az; if (q < 3.2 && q > .001) { mx += ax / q * .9; mz += az / q * .9; } }
    }
    const l = Math.hypot(mx, mz), sp = l > .1 ? k.sp * (d > 14 ? 1.25 : 1) : 0; if (sp) { mx = mx / l * sp; mz = mz / l * sp; } const a = 1 - Math.exp(-7 * dt); this.v.x += (mx - this.v.x) * a; this.v.z += (mz - this.v.z) * a;
    const ox = this.p.x, oz = this.p.z; this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; const c = w.collide(this.p, this.r, this.p.y); if (c && sp) { this.p.x += -c.nz * this.strafe * sp * dt * .8; this.p.z += c.nx * this.strafe * sp * dt * .8; if (Math.random() < dt * .3) this.strafe *= -1; }
    let gy = w.ground(this.p.x, this.p.z, this.p.y); if (this.leash != null && gy < this.leash - 1) { this.p.x = ox; this.p.z = oz; this.v.set(0, 0, 0); gy = w.ground(ox, oz, this.p.y); } this.p.y = gy < this.p.y ? Math.max(gy, this.p.y - 12 * dt) : damp(this.p.y, gy, 20, dt);
    const vv = Math.hypot(this.v.x, this.v.z); if (mode === 'idle' && vv > .6) mode = 'run'; this.g.rotation.y = this.yaw; h.anim(dt, mode, vv); return true;
  }
  strike(d, dy) {
    const g = this.game, k = this.k;
    if (this.kind === 'civi') { const a = this.pos.clone().add(V(Math.sin(this.yaw) * .7, .15, Math.cos(this.yaw) * .7)), t = V(g.pp.x, g.pp.y + 1.1, g.pp.z).addScaledVector(g.pv, clamp(d / 30, 0, .5) * .7); t.x += (Math.random() - .5) * 1.4; t.z += (Math.random() - .5) * 1.4; g.shoot(a, t.sub(a).normalize().multiplyScalar(27), k.dmg); g.audio.play('nail', clamp(1.3 - d / 40)); }
    else if (this.kind === 'balyoz') { const x = this.p.x + Math.sin(this.yaw) * 1.8, z = this.p.z + Math.cos(this.yaw) * 1.8; g.fx.dust(x, this.p.y, z, 18); g.shake(.4); g.audio.play('boom', .45); if (Math.hypot(g.pp.x - x, g.pp.z - z) < 2.9 && dy < 1.4) g.hurt(k.dmg, this.p); }
    else { g.audio.play('throw', .4); if (d < k.r + .4 && dy < 1.6) g.hurt(k.dmg, this.p); }
  }
}

export class Drone {
  constructor(game, x, y, z, o = {}) {
    this.game = game; this.kind = 'drone'; const g = this.g = new THREE.Group(); this.p = g.position; this.p.set(x, y, z); this.hp = this.max = 1; this.v = V(); this.cd = 1 + Math.random() * 2; this.a = Math.random() * 6; this.o = o; const b = mat('#23292e', { metalness: .5, roughness: .4 }); this.k = { s: 1 };
    add(g, G.box(.6, .18, .6), b); this.eye = add(g, G.sph(.13), glow('#ff3b22', 4), 0, -.1, .28); this.rot = []; for (const a of [1, -1]) for (const c of [1, -1]) { add(g, G.box(.1, .05, .8), b, a * .4, .04, c * .4, 0, a * c * .785); this.rot.push(add(g, G.cyl(.32, .32, .015, 12), mat('#9fb0b8', { transparent: true, opacity: .35 }), a * .66, .12, c * .66)); } game.scene.add(g); this.st = 'chase';
  }
  get pos() { return this.p; }
  hit(d) { if (this.dead) return; this.dead = true; this.dt = 0; this.game.fx.boom(this.p.x, this.p.y, this.p.z, .6); this.game.audio.play('zap'); this.game.onKill(this); }
  update(dt) {
    const g = this.game, pl = g.pp; if (this.dead) { this.dt += dt; this.v.y -= 16 * dt; this.p.addScaledVector(this.v, dt); this.g.rotation.x += 9 * dt; this.g.rotation.z += 7 * dt; if (this.p.y < g.world.ground(this.p.x, this.p.z, this.p.y) + .2) { g.fx.boom(this.p.x, this.p.y, this.p.z, .5); return false; } return this.dt < 3; }
    this.a += dt * .7; const R = this.o.R || 11, t = V(pl.x + Math.cos(this.a) * R + g.pv.x * .9, pl.y + 6 + Math.sin(this.a * 2.3) * 1.5, pl.z + Math.sin(this.a) * R + g.pv.z * .9), d = t.sub(this.p); const m = this.o.sp || 13; if (d.length() > m) d.setLength(m); this.v.lerp(d.multiplyScalar(1.7), 1 - Math.exp(-2.5 * dt)); if (this.o.fast && this.v.length() > 34) this.v.setLength(34);
    this.p.addScaledVector(this.v, dt); const gy = g.world.terrain(this.p.x, this.p.z) + 3; if (this.p.y < gy) this.p.y = gy; const bb = g.world.blocked(this.p.x, this.p.y, this.p.z); if (bb) this.p.y += 14 * dt; this.g.rotation.set(this.v.z * .02, Math.atan2(pl.x - this.p.x, pl.z - this.p.z), -this.v.x * .02); for (const r of this.rot) r.rotation.y += dt * 40;
    this.cd -= dt; const L = this.p.distanceTo(pl); this.eye.scale.setScalar(this.cd < .5 ? 1.6 + Math.sin(this.cd * 40) * .5 : 1); if (this.cd < 0 && L < 34) { this.cd = 2.4 + Math.random() * 1.4; const a = this.p.clone(), q = V(pl.x, pl.y + 1, pl.z).addScaledVector(g.pv, L / 30 * .75); g.shoot(a, q.sub(a).normalize().multiplyScalar(30), 6); g.audio.play('nail', .7); } return true;
  }
}

/* ---------- kamyon (kaçak yük) ---------- */
export class Truck {
  constructor(game, path) {
    this.game = game; this.kind = 'truck'; this.path = path; this.i = 0; this.sp = 0; this.hp = this.max = 12; const g = this.g = new THREE.Group(); this.p = g.position; this.k = { s: 1 }; const y = mat('#b5562a', { roughness: .5 }), d = mat('#202428'), s = mat('#6f665a');
    add(g, G.box(2.3, 1.7, 1.9), y, 0, 1.75, 2.7); add(g, G.box(2.1, .75, .1), mat('#0f1a20', { roughness: .1 }), 0, 2.05, 3.66); add(g, G.box(2.2, .35, 7), d, 0, .85, 0); add(g, G.box(2.5, .15, 4.7), s, 0, 1.15, -1.1); for (const x of [-1.2, 1.2]) add(g, G.box(.12, 1.3, 4.7), y, x, 1.8, -1.1); add(g, G.box(2.5, 1.3, .12), y, 0, 1.8, 1.2); add(g, G.box(1.7, 1.1, 2.6), mat('#8b6a40'), 0, 1.75, -1); add(g, G.box(1.72, .12, 2.62), glow('#ffb05a', 1), 0, 1.9, -1);
    this.wh = []; for (const x of [-1.05, 1.05]) for (const z of [2.6, -1.6, -2.7]) this.wh.push(add(g, G.cyl(.5, .5, .38), d, x, .5, z, 0, 0, Math.PI / 2)); for (const x of [-.85, .85]) { add(g, G.box(.3, .2, .05), glow('#fff2d0', 5), x, 1.2, 3.68); add(g, G.box(.3, .15, .05), glow('#ff2414', 3), x, 1.05, -3.5); }
    const l = this.light = new THREE.SpotLight('#ffe6bf', 160, 60, .5, .6, 1.2); l.position.set(0, 1.6, 3.8); l.target.position.set(0, 0, 18); g.add(l, l.target); this.p.set(path[0][0], 0, path[0][1]); this.p.y = game.world.terrain(this.p.x, this.p.z); this.yaw = Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]); this.cd = 4; this.c = V(); game.scene.add(g); this.v = V(); this.ic = 0;
  }
  get pos() { return this.c.set(this.p.x, this.p.y + 1.8, this.p.z); }
  hit(d) { if (this.dead) return; this.hp -= d; this.game.fx.spark(this.p.x, this.p.y + 1.8, this.p.z, 16); this.sp *= .86; if (this.hp <= 0) { this.dead = true; this.game.fx.boom(this.p.x, this.p.y + 1, this.p.z, 1.6); this.game.audio.play('boom'); this.game.shake(.9); this.light.intensity = 0; this.game.onKill(this); } }
  update(dt) {
    const g = this.game, w = g.world, d = Math.hypot(g.pp.x - this.p.x, g.pp.z - this.p.z); this.ic -= dt;
    if (this.dead) this.sp *= Math.exp(-2.2 * dt); else { const want = d > 130 ? 11 : d > 60 ? 17 : d < 22 ? 24.5 : 21; this.sp = lerp(this.sp, want, 1 - Math.exp(-.8 * dt)); }
    const t = this.path[(this.i + 1) % this.path.length], dx = t[0] - this.p.x, dz = t[1] - this.p.z; if (Math.hypot(dx, dz) < 6) this.i = (this.i + 1) % this.path.length; const df = angDiff(this.yaw, Math.atan2(dx, dz)); this.yaw += clamp(df, -1.9 * dt, 1.9 * dt); const s = this.sp * (Math.abs(df) > .6 ? .62 : 1); this.v.set(Math.sin(this.yaw) * s, 0, Math.cos(this.yaw) * s); this.p.addScaledVector(this.v, dt);
    const y = w.terrain(this.p.x, this.p.z); this.p.y = lerp(this.p.y, y, 1 - Math.exp(-14 * dt)); const a = w.terrain(this.p.x + Math.sin(this.yaw) * 3, this.p.z + Math.cos(this.yaw) * 3), b = w.terrain(this.p.x - Math.sin(this.yaw) * 3, this.p.z - Math.cos(this.yaw) * 3); this.g.rotation.set(-Math.atan2(a - b, 6), this.yaw, this.dead ? .12 : 0, 'YXZ'); for (const q of this.wh) q.rotation.x += s * dt / .5;
    if (this.hp < 6 && Math.random() < .4) g.fx.smoke(this.p.x, this.p.y + 2.4, this.p.z); if (this.dead) { if (Math.random() < .3) g.fx.ember(this.p.x, this.p.y + 1.5, this.p.z); return true; }
    this.cd -= dt; if (this.cd < 0 && d < 55) { this.cd = 2.3 + Math.random(); g.barrel(this.p.x - Math.sin(this.yaw) * 4, this.p.y + 1.6, this.p.z - Math.cos(this.yaw) * 4, this.v, Math.random() < .5 ? 1 : -1); }
    if (d < 3.2 && this.ic < 0 && g.riding) { this.ic = .8; g.shake(.5); g.audio.play('hit'); this.hit(g.bike.boosting ? 2 : 1); const px = g.pp.x - this.p.x, pz = g.pp.z - this.p.z, l = Math.hypot(px, pz) || 1; g.bike.v.x += px / l * 9; g.bike.v.z += pz / l * 9; g.hurt(4, this.p); } return true;
  }
}

/* ---------- KEPÇE ---------- */
export class Boss {
  constructor(game, x, z, R) {
    this.game = game; this.kind = 'boss'; this.k = { s: 3 }; this.cx = x; this.cz = z; this.R = R; this.hp = this.max = 30; this.phase = 1; const g = this.g = new THREE.Group(); this.p = g.position; const f = game.world.free(x, z, 5); this.p.set(f.x, game.world.terrain(f.x, f.z), f.z); this.v = V();
    const y = mat('#d0861a', { roughness: .45, metalness: .2 }), d = mat('#1d2124', { roughness: .8 }), s = mat('#8a9196', { metalness: .8, roughness: .35 }); g.scale.setScalar(1.25);
    for (const q of [-1.7, 1.7]) { add(g, G.box(1, 1.3, 6), d, q, .75, 0); for (let i = -2; i <= 2; i++) add(g, G.cyl(.42, .42, 1.06), s, q, .6, i * 1.15, 0, 0, Math.PI / 2); }
    const t = this.t = new THREE.Group(); t.position.y = 1.5; g.add(t); add(t, G.cyl(1.4, 1.5, .4), d); add(t, G.box(3.6, 1.5, 4.4), y, 0, 1, -.9); add(t, G.box(3.7, 1.2, 1.2), d, 0, .95, -3.1); add(t, G.box(1.4, 1.9, 2), mat('#12191d', { roughness: .1, metalness: .4 }), 1.1, 2.4, .9); add(t, G.box(1.5, .15, 2.1), y, 1.1, 3.4, .9); for (const q of [.7, 1.5]) add(t, G.box(.28, .18, .1), glow('#fff2d0', 6), q, 3.6, 1.95); this.eyeL = new THREE.SpotLight('#ffdca8', 170, 60, .55, .6, 1.2); this.eyeL.position.set(1.1, 3.6, 2); this.eyeL.target.position.set(0, -1, 16); t.add(this.eyeL, this.eyeL.target);
    this.b1 = new THREE.Group(); this.b1.position.set(-.6, 1.6, 1); t.add(this.b1); add(this.b1, G.box(.7, .9, 5.4), y, 0, 0, 2.6); this.b2 = new THREE.Group(); this.b2.position.z = 5.2; this.b1.add(this.b2); add(this.b2, G.box(.55, .7, 4), y, 0, 0, 1.8); this.b3 = new THREE.Group(); this.b3.position.z = 3.7; this.b2.add(this.b3); add(this.b3, G.box(1.9, .2, 1.4), s, 0, -.4, .7); add(this.b3, G.box(1.9, 1.2, .2), s, 0, .1, 0); add(this.b3, G.box(.15, 1.1, 1.4), s, .9, .1, .7); add(this.b3, G.box(.15, 1.1, 1.4), s, -.9, .1, .7); for (let i = -2; i <= 2; i++) add(this.b3, G.box(.16, .14, .5), s, i * .42, -.42, 1.55);
    this.core = new THREE.Group(); this.core.position.set(-.6, 2.5, -1.6); t.add(this.core); this.cm = new THREE.MeshStandardMaterial({ color: '#ff6a2a', emissive: '#ff4a12', emissiveIntensity: 1 }); add(this.core, G.cyl(.55, .7, 1), this.cm); add(this.core, new THREE.TorusGeometry(.8, .09, 8, 20), s, 0, 0, 0, Math.PI / 2);
    game.scene.add(g); this.yaw = 0; this.ty = 0; this.a = [-.6, 1.2, .4]; this.ta = [...this.a]; this.st = 'idle'; this.tm = 2; this.c = V(); this.open = 0; this.wr = .5;
  }
  get pos() { return this.core.getWorldPosition(this.c); }
  hit(d) {
    if (this.dead) return; const g = this.game; if (!this.open) { d *= .34; g.fx.text(this.pos, 'ZIRH'); } else d *= 1.7; this.hp -= d; g.fx.spark(this.c.x, this.c.y, this.c.z, 24); if (this.open) g.fx.boom(this.c.x, this.c.y, this.c.z, .4); g.shake(.25);
    const ph = this.hp < 10 ? 3 : this.hp < 20 ? 2 : 1; if (ph > this.phase) { this.phase = ph; g.bossPhase(ph); this.open = 0; this.go('roar', 1.6); } if (this.hp <= 0) { this.dead = true; this.dt = 0; this.cm.emissiveIntensity = 0; g.onKill(this); }
  }
  go(s, t) { this.st = s; this.tm = t; this.t0 = t; this.done = false; }
  update(dt) {
    const g = this.game, w = g.world, pl = g.pp, dx = pl.x - this.p.x, dz = pl.z - this.p.z, d = Math.hypot(dx, dz), F = [1, 1.25, 1.55][this.phase - 1]; if (this.dead) { this.dt += dt; this.ta = [.32, .5, .6]; this.arm(dt, 2); if (this.dt < 4 && Math.random() < dt * 5) { g.fx.boom(this.p.x + (Math.random() - .5) * 6, this.p.y + 1 + Math.random() * 4, this.p.z + (Math.random() - .5) * 6, 1); g.audio.play('boom', .5); } this.eyeL.intensity *= .96; if (Math.random() < .3) g.fx.smoke(this.p.x, this.p.y + 4, this.p.z); return true; }
    this.tm -= dt; const u = 1 - this.tm / this.t0, want = Math.atan2(dx, dz); let mv = 0; this.open = Math.max(0, this.open - dt);
    const turn = r => { this.ty += clamp(angDiff(this.ty, want), -r * dt, r * dt); }, tip = r => ({ x: this.p.x + Math.sin(this.ty) * r, z: this.p.z + Math.cos(this.ty) * r });
    if (this.st === 'idle') { turn(1.7 * F); this.ta = [-.6 + Math.sin(g.time * 2) * .05, 1.25, .4]; this.yaw += clamp(angDiff(this.yaw, want), -.8 * dt, .8 * dt); mv = d > 13 ? 5.5 * F : 0; if (this.tm < 0) { const r = Math.random(); if (d > 24) r < .5 ? this.go('rock', 1.5 / F) : this.go('charge', 3); else if (r < .5) { this.go('slam', 1.35 / F); this.sr = clamp(d, 8, 14); } else if (r < .8) this.go('sweep', 1.9 / F); else this.go('rock', 1.5 / F); } }
    else if (this.st === 'slam') { if (u < .55) { turn(2.6 * F); this.ta = [-1.15, .7, -.2]; this.sr = lerp(this.sr, clamp(d, 8, 14), dt * 4); if (!this.wn && u > .15) { this.wn = 1; } } else { if (!this.warned) { this.warned = true; const q = tip(this.sr); this.q = q; g.fx.ring(q.x, q.z, 5, this.tm, '#ff4a1f'); } this.ta = u > .82 ? [.12, .55, .5] : [-1.2, .6, -.3]; } if (this.tm < 0) { const q = this.q; g.fx.boom(q.x, w.terrain(q.x, q.z) + .5, q.z, .7); g.fx.dust(q.x, w.terrain(q.x, q.z), q.z, 40); g.shake(1); g.audio.play('boom'); if (Math.hypot(pl.x - q.x, pl.z - q.z) < 5) g.hurt(26, this.p); g.wave(q.x, q.z, 26, 15 * Math.sqrt(F)); this.warned = false; this.open = 3.6 / Math.sqrt(F); this.go('stuck', this.open); g.hint('Kepçe saplandı! Parlayan motora fırlat', 2.5); } }
    else if (this.st === 'stuck') { this.ta = [.12, .55, .5]; if (this.tm < 0) this.go('idle', 1.1 / F); }
    else if (this.st === 'sweep') { this.ta = u < .4 ? [-.28, .5, .3] : [.1, .42, .3]; if (u < .4) { this.ty += clamp(angDiff(this.ty, want - 1.9), -4 * dt, 4 * dt); if (!this.warned) { this.warned = true; g.fx.ring(this.p.x, this.p.z, 14, this.tm * .45, '#ff8a2a'); } } else { this.ty += 6.6 * F * dt * .75; if (!this.done && d < 14.5 && Math.abs(angDiff(this.ty, want)) < .35 && pl.y - w.terrain(pl.x, pl.z) < 1.3) { this.done = true; g.hurt(20, this.p); } if (Math.random() < .7) { const q = tip(12); g.fx.dust(q.x, w.terrain(q.x, q.z), q.z, 2); } } if (this.tm < 0) { this.warned = false; this.open = 1.8 / F; this.go('idle', 1.3 / F); } }
    else if (this.st === 'rock') { turn(3); this.ta = u < .6 ? [.05, .6, 1] : [-1.1, .3, -.6]; if (!this.done && u > .72) { this.done = true; for (let i = 0; i < this.phase; i++) g.rock(this.p.x + Math.sin(this.ty) * 5, this.p.y + 9, this.p.z + Math.cos(this.ty) * 5, pl.x + g.pv.x * .8 + (i ? (Math.random() - .5) * 12 : 0), pl.z + g.pv.z * .8 + (i ? (Math.random() - .5) * 12 : 0)); g.audio.play('throw'); } if (this.tm < 0) this.go('idle', 1 / F); }
    else if (this.st === 'charge') { this.ta = [-.15, .7, .5]; if (u < .2) { this.yaw += clamp(angDiff(this.yaw, want), -3 * dt, 3 * dt); turn(4); } else { mv = 15 * F; this.ty = lerp(this.ty, this.ty + angDiff(this.ty, this.yaw), dt * 5); if (!this.done && d < 5.2) { this.done = true; g.hurt(22, this.p); g.pushP(dx / d * 14, dz / d * 14); } } if (this.tm < 0 || Math.hypot(this.p.x - this.cx, this.p.z - this.cz) > this.R) this.go('idle', .9); }
    else if (this.st === 'roar') { this.ta = [-1.3 + Math.sin(g.time * 30) * .04, .9, -.5]; if (this.tm < 0) this.go('idle', .5); }
    if (mv) { this.p.x += Math.sin(this.yaw) * mv * dt; this.p.z += Math.cos(this.yaw) * mv * dt; if (Math.random() < .5) g.fx.dust(this.p.x, this.p.y, this.p.z, 1); } const ox = this.p.x - this.cx, oz = this.p.z - this.cz, l = Math.hypot(ox, oz); if (l > this.R) { this.p.x = this.cx + ox / l * this.R; this.p.z = this.cz + oz / l * this.R; } w.collide(this.p, 4.2);
    this.p.y = lerp(this.p.y, w.terrain(this.p.x, this.p.z), 1 - Math.exp(-8 * dt)); const n = w.normal(this.p.x, this.p.z), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n); this.g.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), this.yaw)); this.t.rotation.y = this.ty - this.yaw; this.arm(dt, this.st === 'slam' && u > .8 ? 22 : 7); this.cm.emissiveIntensity = this.open ? 5 + Math.sin(g.time * 18) * 2.5 : .5; return true;
  }
  arm(dt, k) { for (let i = 0; i < 3; i++) this.a[i] = damp(this.a[i], this.ta[i], k, dt); this.b1.rotation.x = this.a[0]; this.b2.rotation.x = this.a[1]; this.b3.rotation.x = this.a[2]; }
}

/* ---------- parçacık ve etkiler ---------- */
export class FX {
  constructor(game) {
    this.game = game; const N = this.N = 1600; this.i = 0; this.d = Array.from({ length: N }, () => ({ l: 0 })); const g = this.geo = new THREE.BufferGeometry(); this.P = new Float32Array(N * 3); this.C = new Float32Array(N * 4); this.S = new Float32Array(N); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.C, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.S, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 c;attribute float s;varying vec4 vc;uniform float h;void main(){vc=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(s*h/max(-p.z,.3),260.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec4 vc;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,r);if(a<.01)discard;gl_FragColor=vec4(vc.rgb*a,abs(vc.a)*a);}' }); this.m = m; const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; game.scene.add(p); this.rings = []; this.texts = []; this.sk = [];
  }
  em(x, y, z, vx, vy, vz, l, s, r, g, b, a, gr = 0, grow = 0) { const d = this.d[this.i = (this.i + 1) % this.N]; Object.assign(d, { x, y, z, vx, vy, vz, l, m: l, s, r, g, b, a, gr, grow }); }
  spark(x, y, z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 9; this.em(x, y, z, Math.cos(a) * s, Math.random() * 7, Math.sin(a) * s, .25 + Math.random() * .4, .14, 3, 1.5, .5, 0, 16); } }
  ember(x, y, z) { this.em(x + (Math.random() - .5), y, z + (Math.random() - .5), 0, 1.5 + Math.random() * 2, 0, .9, .11, 2.6, 1, .3, 0, -1); }
  dust(x, y, z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = Math.random() * (n > 10 ? 6 : 1.5); this.em(x, y + .2, z, Math.cos(a) * s, .5 + Math.random() * 1.6, Math.sin(a) * s, .7 + Math.random() * .8, .7, .20, .155, .11, .3, .5, 1.8); } }
  smoke(x, y, z) { this.em(x + (Math.random() - .5), y, z + (Math.random() - .5), .6, 2 + Math.random() * 1.5, 0, 1.8, 1, .03, .03, .035, .4, -.3, 1.6); }
  boom(x, y, z, k) { for (let i = 0; i < 40 * k; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.5, s = (3 + Math.random() * 11) * k; this.em(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s, .3 + Math.random() * .6, .9 * k, 3.4, 1.3, .25, 0, 6, .6); } for (let i = 0; i < 14 * k; i++) this.smoke(x, y, z); this.spark(x, y, z, 20 * k); }
  skid() { }
  ring(x, z, R, t, c, y) { const w = this.game.world, g = new THREE.RingGeometry(.93, 1, 48, 1), f = new THREE.CircleGeometry(1, 40); g.rotateX(-Math.PI / 2); f.rotateX(-Math.PI / 2); const o = new THREE.Group(), M = a => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }); const a = new THREE.Mesh(g, M(.9)), b = new THREE.Mesh(f, M(.25)); o.add(a, b); o.position.set(x, (y ?? w.terrain(x, z)) + .25, z); o.quaternion.setFromUnitVectors(V(0, 1, 0), y == null ? w.normal(x, z) : V(0, 1, 0)); a.scale.setScalar(R); this.game.scene.add(o); this.rings.push({ o, b, R, t, T: t }); }
  text(p, s, c = '#ffb066') { this.texts.push({ p: V(p.x, p.y + (s === '!' ? 2.3 : .8), p.z), s, c, t: .9 }); }
  update(dt) {
    for (let i = 0; i < this.N; i++) { const d = this.d[i]; if (d.l <= 0) { this.S[i] = 0; continue; } d.l -= dt; d.vy -= d.gr * dt; const k = Math.exp(-1.6 * dt); d.vx *= k; d.vz *= k; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.s += d.grow * dt; const u = clamp(d.l / d.m); this.P[i * 3] = d.x; this.P[i * 3 + 1] = d.y; this.P[i * 3 + 2] = d.z; const e = d.a ? 1 : 1; const lit = d.a ? .7 : 1; this.C[i * 4] = d.r * u * e * lit; this.C[i * 4 + 1] = d.g * u * e * lit; this.C[i * 4 + 2] = d.b * u * e * lit; this.C[i * 4 + 3] = d.a * u; this.S[i] = d.s; }
    for (const n of ['position', 'c', 's']) this.geo.attributes[n].needsUpdate = true;
    this.rings = this.rings.filter(r => { r.t -= dt; r.b.scale.setScalar(r.R * clamp(1 - r.t / r.T) + .01); if (r.t <= 0) { this.game.scene.remove(r.o); return false; } return true; });
    this.texts = this.texts.filter(t => (t.t -= dt, t.p.y += dt * 1.4, t.t > 0));
  }
}
