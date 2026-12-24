// KURYE 27: oyun döngüsü, oyuncu, sini, kamera, HUD
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { World, clamp, lerp } from './world.js';
import { Human, Bike, Enemy, Drone, Truck, Boss, FX, trayMesh, mat, angDiff } from './actors.js';
import { Audio } from './audio.js';
import { missions } from './missions.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const touch = matchMedia('(pointer:coarse)').matches;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('kurye27_' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kurye27_' + k, JSON.stringify(v)); } catch { } }
};
class Abort extends Error { }
const ease = (k, dt) => 1 - Math.exp(-k * dt);

// günün anları: alacakaranlık, gece, derin gece, şafak öncesi, gündoğumu
const TOD = [
  { top: '#16324a', hor: '#d9743c', sun: [-1, .10, .25], sc: '#ffab70', si: 2.5, hs: '#8fa6c0', hg: '#8a6348', hi: 1.75, fog: '#9c6b56', fd: .00055, star: .25, ex: 1.05 },
  { top: '#061523', hor: '#1c3a4a', sun: [.45, .55, -.7], sc: '#a9cbe6', si: 1.6, hs: '#5f8cab', hg: '#4d463f', hi: 1.45, fog: '#142a36', fd: .0011, star: 1, ex: 1.12 },
  { top: '#050f18', hor: '#23303a', sun: [.45, .55, -.7], sc: '#b9d2e4', si: 1.7, hs: '#6a8ca4', hg: '#5e4a3a', hi: 1.55, fog: '#1b2830', fd: .0013, star: .9, ex: 1.12 },
  { top: '#173049', hor: '#b5605a', sun: [1, .08, .1], sc: '#ffb08a', si: .9, hs: '#6c87a5', hg: '#5d463c', hi: 1.6, fog: '#7a5a5e', fd: .0008, star: .4, ex: 1.05 },
  { top: '#2f7fc0', hor: '#ffbd72', sun: [1, .26, .12], sc: '#ffd09a', si: 4.4, hs: '#a4cbea', hg: '#a88660', hi: 1.7, fog: '#dcb999', fd: .00026, star: 0, ex: 1.08 }
];

class Game {
  constructor() {
    Object.assign(this, {
      q: store.get('q', touch ? 0 : 2), sens: store.get('sens', 1), time: 0, state: 'load', keys: {}, enemies: [], shots: [], barrels: [], rocks: [], waves: [], waiters: [], tmp: [],
      stats: { ko: 0, hit: 0, perf: 0, t: 0, deaths: 0, best: 0 }, found: new Set(store.get('nuts', [])), pieces: 0, hp: 100, foc: 1, ts: 1, combo: 0, comboT: 0, iv: 0, shk: 0, tod: 0, todT: 0,
      cy: 0, cp: .16, cd: 5, sd: 0, dd: 5, music: 0, run: 0, blip: 0, hitstop: 0, kcd: 0, rcd: 0, rollT: 0, regen: 0, hurtT: 0, coy: 0, pdT: 0, lookT: 0, scale: 1, ft: .016, fc: 0, fade: 0
    });
  }
  async init() {
    const hi = this.q > 1, r = this.r = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = this.q > 0; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2('#142a36', .001); this.cam = new THREE.PerspectiveCamera(62, 1, .15, 6000); this.audio = new Audio();
    this.hemi = new THREE.HemisphereLight('#fff', '#333', 1); const s = this.sun = new THREE.DirectionalLight('#fff', 1); s.castShadow = true; s.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(s.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 }); s.shadow.bias = -.0006; s.shadow.normalBias = .5; this.scene.add(this.hemi, s, s.target);
    this.pl = Array.from({ length: hi ? 4 : 2 }, () => { const l = new THREE.PointLight('#ffc182', 0, 26, 1.5); this.scene.add(l); return l; });
    const map = await (await fetch('data/map.json')).json(), w = this.world = new World(map, this.scene, this.q === 0); await w.build(t => $('#loadt').textContent = t);
    this.fx = new FX(this); this.bike = new Bike(w); this.scene.add(this.bike.g);
    this.hero = new Human({ top: '#d39a2f', leg: '#22303a', helmet: '#ece5d4', shoe: '#efe9dc', glove: '#1c2124' }); this.scene.add(this.hero.g);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.3, .34, .16), mat('#1c5b57')); bag.position.set(0, .36, -.24); bag.castShadow = true; this.hero.sp.add(bag);
    this.p = this.hero.g.position; this.v = V(); this.vy = 0; this.yaw = 0; this.pv = V(); this.pp = V();
    this.tray = { m: trayMesh(), st: 'hand', p: V(), v: V(), q: [], t: 0, pow: 1, w: 0, charge: 0 }; this.scene.add(this.tray.m); this.trail = this.mkTrail();
    this.shotG = new THREE.CapsuleGeometry(.05, .5, 3, 6); this.shotG.rotateX(Math.PI / 2);
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 90, 20, 1, true), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C('#ff8b3a') }, t: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float t;void main(){float a=pow(1.-u.y,2.2)*(.5+.25*sin(u.y*60.-t*5.));gl_FragColor=vec4(c*a,a);}'
    })); this.beacon.visible = false; this.scene.add(this.beacon);
    this.mkNuts(); this.mkMap();
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: [0, 2, 4][this.q] })); this.composer.addPass(new RenderPass(this.scene, this.cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .55, .55, .92); if (this.q) this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, t: { value: 0 }, s: { value: 0 }, h: { value: 0 }, f: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float t,s,h,f;varying vec2 u;float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec2 d=u-.5;float l=dot(d,d),k=.0012+.012*s+.006*h;vec3 c=vec3(texture2D(tDiffuse,u-d*k).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+d*k).b);float g=dot(c,vec3(.3,.59,.11));
      c=mix(c,vec3(g)*vec3(1.12,.95,.78),s*.45);c=mix(vec3(g),c,1.08);c*=1.-l*(.75+s*.8);c=mix(c,vec3(.55,.05,.02),h*smoothstep(.12,.5,l));c+=(r(u+fract(t))-.5)*.028;gl_FragColor=vec4(c*(1.-f),1.);}`
    }); this.composer.addPass(this.grade);
    this.hud = $('#hud').getContext('2d'); this.mm = $('#mini').getContext('2d'); addEventListener('resize', () => this.size()); this.size(); this.bind(); this.setTod(0, 1);
    this.at(1052, -522, -1.65); this.menu(); this.last = performance.now(); r.setAnimationLoop(t => this.frame(t));
  }
  size() {
    const w = innerWidth, h = innerHeight; this.pr = Math.min(devicePixelRatio, [1, 1.25, 1.6][this.q]) * this.scale; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.composer.setPixelRatio(this.pr); this.composer.setSize(w, h);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const c = $('#hud'), k = Math.min(devicePixelRatio, 2); c.width = w * k; c.height = h * k; this.hud.setTransform(k, 0, 0, k, 0, 0); this.fx.m.uniforms.h.value = h * this.pr * .9; if (this.state === 'pause') this.render();
  }

  /* ---------- girdi ---------- */
  bind() {
    const K = this.keys, map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump' };
    const act = { KeyF: () => this.toggleBike(), KeyE: () => K.use = 1, KeyC: () => this.roll(), ControlLeft: () => this.roll(), KeyV: () => this.kick(), KeyQ: () => this.focus(), KeyR: () => this.callBike(), KeyM: () => this.bigMap() };
    addEventListener('keydown', e => {
      if (e.code === 'Escape' || e.code === 'KeyP') return this.pause(); if (this.state !== 'play') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
      const k = map[e.code]; if (k) { if (k === 'jump' && !K.jump) this.jump(); K[k] = 1; } if (!e.repeat) act[e.code]?.();
    });
    addEventListener('keyup', e => { const k = map[e.code]; if (k) K[k] = 0; if (e.code === 'KeyE') K.use = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
    const c = $('#hud');
    c.addEventListener('mousedown', e => { if (this.state !== 'play' || touch) return; if (document.pointerLockElement !== c && !this.noLock) this.lock(); if (e.button === 0) this.aimStart(); if (e.button === 2) this.kick(); });
    addEventListener('mouseup', e => { if (e.button === 0) this.aimEnd(); }); c.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (this.state !== 'play' || touch) return; this.mx = e.clientX; if (document.pointerLockElement === c || this.noLock) this.look(e.movementX, e.movementY); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) this.locked = 1; else if (this.locked && this.state === 'play' && !this.cine) this.pause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(true); });
    if (touch) this.bindTouch();
  }
  lock() { if (touch) return; try { const p = $('#hud').requestPointerLock(); p?.catch?.(() => { this.noLock = true; }); } catch { this.noLock = true; } setTimeout(() => { if (!document.pointerLockElement && this.state === 'play') this.noLock = true; }, 900); }
  look(x, y) { const k = .0023 * this.sens * (this.tray.charge > 0 ? .7 : 1); this.cy -= clamp(x, -90, 90) * k; this.cp = clamp(this.cp + clamp(y, -90, 90) * k, -.75, 1.2); this.lookT = 1.6; }
  bindTouch() {
    document.body.classList.add('touch'); $('#bigh').textContent = 'Dokun, kapat'; const st = $('#stick'), nb = st.firstElementChild, K = this.keys; let sid = null, lid = null, lx, ly, sx, sy;
    addEventListener('touchstart', e => { for (const t of e.changedTouches) { if (this.state !== 'play' || t.target.closest('button,#mini,#big')) continue; if (t.clientX < innerWidth * .42) { sid = t.identifier; sx = t.clientX; sy = t.clientY; st.style.left = sx - 60 + 'px'; st.style.top = sy - 60 + 'px'; } else { lid = t.identifier; lx = t.clientX; ly = t.clientY; } } }, { passive: true });
    addEventListener('touchmove', e => {
      if (this.state === 'play' && e.cancelable) e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === sid) { let x = (t.clientX - sx) / 50, y = (t.clientY - sy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nb.style.transform = `translate(${x * 40}px,${y * 40}px)`; K.ax = x; K.ay = -y; if (!this.riding) K.run = l > 1.25 ? 1 : 0; }
        if (t.identifier === lid) { this.look((t.clientX - lx) * 2.2, (t.clientY - ly) * 2); lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; K.ax = K.ay = K.run = 0; nb.style.transform = ''; } if (t.identifier === lid) lid = null; } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
    const B = (id, dn, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); dn(); }); b.addEventListener('touchend', e => { e.preventDefault(); up?.(); }); };
    B('#tThrow', () => this.aimStart(), () => this.aimEnd()); B('#tKick', () => this.kick()); B('#tJump', () => { this.jump(); K.jump = 1; }, () => K.jump = 0); B('#tRoll', () => { if (this.riding) K.run = 1; else this.roll(); }, () => K.run = 0);
    B('#tBike', () => { if (!this.riding && this.p.distanceTo(this.bike.p) > 4) this.callBike(); else this.toggleBike(); }); B('#tUse', () => K.use = 1, () => K.use = 0); B('#tFoc', () => this.focus()); $('#tPause').onclick = () => this.pause(); $('#mini').onclick = $('#big').onclick = () => { if (this.state === 'play') this.bigMap(); };
  }

  /* ---------- menüler ---------- */
  menu() {
    this.state = 'menu'; document.body.dataset.s = 'menu'; const m = store.get('m', 0) || window.claude?.hot?.data?.m || 0;
    $('#cont').hidden = !(m > 0 && m < missions.length); $('#cont').onclick = () => this.play(m); $('#start').onclick = () => this.play(0);
    for (const b of [$('#sound'), $('#sound2')]) b.onclick = () => { this.muted = !this.muted; this.audio.mute(this.muted); for (const q of [$('#sound'), $('#sound2')]) q.textContent = this.muted ? 'Ses kapalı' : 'Ses açık'; };
    for (const b of [$('#qual'), $('#qual2')]) { b.textContent = ['Kalite: düşük', 'Kalite: orta', 'Kalite: yüksek'][this.q]; b.onclick = () => { store.set('q', (this.q + 1) % 3); location.reload(); }; }
    $('#sens').value = this.sens; $('#sens').oninput = e => { this.sens = +e.target.value; store.set('sens', this.sens); }; $('#resume').onclick = () => this.pause(); $('#retry').onclick = () => { this.pause(); this.play(this.mi); };
    $('#quit').onclick = $('#again').onclick = () => location.reload(); $('#roam').onclick = () => { $('#end').hidden = true; this.free(); };
  }
  pause(force) {
    if (this.state === 'play') { this.state = 'pause'; document.body.dataset.s = 'pause'; document.exitPointerLock?.(); this.audio.engine(false, 0, 0); this.bm = false; $('#big').hidden = true; }
    else if (this.state === 'pause' && !force) { this.state = 'play'; document.body.dataset.s = 'play'; this.lock(); this.last = performance.now(); }
  }
  abort() { const l = this.waiters; this.waiters = []; for (const w of l) w.no(new Abort()); }
  async play(i) {
    this.audio.start(); this.audio.play('ui'); this.state = 'play'; document.body.dataset.s = 'play'; this.lock(); const id = ++this.run; this.abort();
    for (; i < missions.length; i++) {
      this.mi = i; store.set('m', i); const M = missions[i];
      for (; ;) {
        this.reset(); await new Promise(r => setTimeout(r)); if (id !== this.run) return;
        try { this.card(M.title, M.sub); await M.play(this); if (id !== this.run) return; break; } catch (e) { if (!(e instanceof Abort)) { console.error(e); throw e; } if (id !== this.run) return; }
      }
    }
  }
  reset() {
    for (const e of this.enemies) this.scene.remove(e.g); for (const l of [this.shots, this.barrels, this.rocks, this.waves]) { for (const s of l) this.scene.remove(s.m); l.length = 0; } this.enemies = [];
    for (const o of this.tmp) { this.scene.remove(o); if (o.box) o.box.y1 = -1e9; } this.tmp = [];
    Object.assign(this, { hp: 100, dead: false, foc: 1, focOn: false, goal: null, timer: null, boss: null, prog: null, combo: 0, iv: 1.5, cine: null, vy: 0, rollT: 0 }); Object.assign(this.tray, { st: 'hand', charge: 0, q: [], pow: 1 }); this.v.set(0, 0, 0); this.hero.m.rotation.x = 0; $('#dlg').classList.remove('on'); $('#obj').textContent = '';
  }
  free() {
    this.run++; this.abort(); this.reset(); this.state = 'play'; document.body.dataset.s = 'play'; this.audio.start(); this.lock(); this.setTod(4, 1); this.world.powTarget.fill(1); this.music = 4; this.roam = true;
    const n = this.world.nodes[this.world.nearNode(-70, -125)]; this.at(n.x, n.z, 1.5); this.obj(`Serbest gezinti: ${27 - this.found.size} altın fıstık kaldı`);
  }

  /* ---------- görev yardımcıları ---------- */
  until(f) { return new Promise((ok, no) => this.waiters.push({ f, ok, no })); }
  sleep(t) { const a = this.time + t; return this.until(() => this.time > a); }
  async say(n, t, d) { d ||= clamp(t.length * .058, 2, 6.5); const e = $('#dlg'); e.querySelector('b').textContent = n; e.querySelector('p').textContent = t; e.classList.add('on'); this.audio.play('ui'); const id = this.did = (this.did || 0) + 1; await this.sleep(d); if (this.did === id) e.classList.remove('on'); }
  chat(...l) { const k = this.cid = (this.cid || 0) + 1; (async () => { try { for (const [n, t] of l) { if (k !== this.cid) return; await this.say(n, t); } } catch (e) { if (!(e instanceof Abort)) throw e; } })(); }
  obj(t) { const e = $('#obj'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  hint(t, d = 5) { const e = $('#hint'); e.textContent = t; e.classList.add('on'); clearTimeout(this.ht); this.ht = setTimeout(() => e.classList.remove('on'), d * 1000); }
  card(a, b) { const c = $('#card'); c.querySelector('h2').textContent = a; c.querySelector('p').textContent = b; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  setGoal(x, z, r = 6, y) { this.goal = { x, z, y: y ?? this.world.terrain(x, z), r }; this.gps = null; this.gt = 0; }
  async reach(x, z, r = 7, y) { this.setGoal(x, z, r, y); await this.until(() => Math.hypot(this.pp.x - x, this.pp.z - z) < r && Math.abs(this.pp.y - this.goal.y) < 4); this.goal = null; this.audio.play('pick'); }
  spawn(kind, x, z, o) { const e = kind === 'drone' ? new Drone(this, x, (o?.y ?? this.world.terrain(x, z)) + 9, z, o) : new Enemy(this, kind, x, z, o); this.enemies.push(e); return e; }
  pack(x, z, list, o = {}) { return list.map((k, i) => { const a = i / list.length * 6.28 + .4, r = (o.r || 5) + (i % 2) * 2; return this.spawn(k, x + Math.cos(a) * r, z + Math.sin(a) * r, o); }); }
  alive(l) { return l.filter(e => !e.dead).length; }
  power(z, on) { for (const i of [].concat(z)) this.world.powTarget[i] = on ? 1 : 0; }
  setTod(k, now) { this.todT = k; if (now) this.tod = k; }
  prop(m, x, y, z, ry = 0) { m.position.set(x, y, z); m.rotation.y = ry; m.traverse(o => { o.castShadow = o.receiveShadow = true; }); this.scene.add(m); this.tmp.push(m); return m; }
  async hold(label, t, x, z, r = 3) {
    let k = 0; this.setGoal(x, z, r);
    await this.until(dt => {
      const d = Math.hypot(this.pp.x - x, this.pp.z - z), near = d < r && !this.riding;
      if (near && this.keys.use) { k += dt; this.hero.act ||= { n: 'use', d: .3, t: 0 }; if (Math.random() < .3) this.fx.spark(x, this.goal.y + 1.4, z, 2); } else k = Math.max(0, k - dt * .5);
      this.prog = near ? { label, k: k / t } : d < r + 2 && this.riding ? { label: 'F ile motordan in', k: 0 } : null; return k >= t;
    }); this.prog = null; this.goal = null;
  }
  piece() { this.pieces = Math.min(5, this.pieces + 1); this.audio.play('perfect'); this.card(`Mozaik parçası ${this.pieces}/5`, 'Şafağın Kızı tamamlanıyor'); }
  at(x, z, yaw = 0) { this.bike.place(x, z, yaw); this.mount(true); this.pp.copy(this.bike.p); this.cf = null; this.cy = yaw; this.cp = .16; }

  /* ---------- oyuncu eylemleri ---------- */
  mount(q) { this.riding = true; this.bike.b.add(this.hero.g); this.hero.g.position.set(0, -.04, -.34); this.hero.g.rotation.set(0, 0, 0); this.hero.m.rotation.x = 0; if (!q) this.audio.play('kick'); }
  dismount(q) {
    if (!this.riding) return; this.riding = false; const b = this.bike; this.scene.add(this.hero.g); const p = { x: b.p.x + Math.cos(b.yaw) * 1.1, z: b.p.z - Math.sin(b.yaw) * 1.1, y: b.p.y }; this.world.collide(p, .4);
    this.p.set(p.x, this.world.ground(p.x, p.z, b.p.y + .5), p.z); this.yaw = b.yaw; this.v.copy(b.v).multiplyScalar(q ? 0 : .8); this.vy = q ? 0 : 4 + b.speed * .12; if (!q && b.speed > 12) this.rollT = .5; this.gnd = false; this.pp.copy(this.p);
  }
  toggleBike() { if (this.dead || this.cine) return; if (this.riding) this.dismount(); else if (this.p.distanceTo(this.bike.p) < 4) this.mount(); else this.hint('Motor uzakta: R ile çağır', 2); }
  callBike() { if (this.riding || this.dead || this.p.y > this.world.terrain(this.p.x, this.p.z) + 2) return; const a = this.cy + 2.4; this.bike.place(this.p.x + Math.sin(a) * 3.4, this.p.z + Math.cos(a) * 3.4, this.cy); this.audio.play('horn'); }
  jump() {
    if (this.riding || this.dead || this.cine) return; if (this.gnd || this.coy > 0) { this.vy = 8.6; this.gnd = false; this.coy = 0; this.dj = 1; this.audio.play('jump'); }
    else if (this.dj) { this.dj = 0; this.vy = 7.4; this.fx.dust(this.p.x, this.p.y, this.p.z, 6); this.audio.play('jump'); }
  }
  roll() {
    if (this.riding || this.dead || this.rollT > 0 || this.rcd > 0 || this.cine) return; this.rollT = .42; this.rcd = .62; this.iv = Math.max(this.iv, .38); const m = this.dir || V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.v.set(m.x * 13, 0, m.z * 13); this.yaw = Math.atan2(m.x, m.z); this.audio.play('roll');
    if (this.shots.some(s => !s.own && s.m.position.distanceTo(this.pp) < 4.5) || this.enemies.some(e => e.atk > 0 && !e.struck && e.p.distanceTo(this.p) < 4)) this.perfDodge();
  }
  perfDodge() { if (this.pdT > this.time) return; this.pdT = this.time + 1; this.blip = .55; this.foc = Math.min(1, this.foc + .2); this.audio.play('slow'); this.fx.text(this.pp, 'KIL PAYI', '#9ff0e2'); }
  kick() {
    if (this.dead || this.kcd > 0 || this.riding || this.cine) return; this.kcd = .55; this.hero.do('kick', .42); this.audio.play('roll');
    const n = this.enemies.filter(e => !e.dead && e.kind !== 'boss').sort((a, b) => a.p.distanceToSquared(this.p) - b.p.distanceToSquared(this.p))[0]; if (n && n.p.distanceTo(this.p) < 5) { const d = n.p.clone().sub(this.p); this.yaw = Math.atan2(d.x, d.z); this.v.set(d.x, 0, d.z).setLength(6); }
    setTimeout(() => {
      if (this.dead || this.state !== 'play') return; let h = 0;
      for (const e of this.enemies) if (!e.dead && Math.hypot(e.p.x - this.p.x, e.p.z - this.p.z) < 2.7 + e.k.s * .3 && Math.abs(e.p.y - this.p.y) < 3) { e.hit(1, this.p, 11); h++; }
      for (const s of this.shots) if (!s.own && s.m.position.distanceTo(this.pp) < 3.2) { s.own = 1; s.v.multiplyScalar(-1.5); s.m.material = mat('#ffb36b', { emissive: '#ffb36b', emissiveIntensity: 4 }); h++; }
      if (h) { this.audio.play('kick'); this.shake(.25); this.hitstop = .05; this.style(20 * h); }
    }, 130);
  }
  focus() { if (this.focOn) this.focOn = false; else if (this.foc > .25) { this.focOn = true; this.audio.play('slow'); } }

  /* ---------- bakır sini ---------- */
  aimStart() { if (this.dead || this.cine) return; const t = this.tray; if (t.st === 'ret' && t.p.distanceTo(this.pp) < 13) t.perf = 1; else if (t.st !== 'hand') t.miss = 1; else { t.charge = .001; t.q = []; } }
  aimEnd() { const t = this.tray; if (t.charge > 0 && t.st === 'hand' && !this.dead) this.throwTray(); t.charge = 0; }
  target(ex = []) {
    const f = this.cam.getWorldDirection(V()), o = this.cam.position, eye = this.pp.clone().setY(this.pp.y + 1.5), l0 = []; for (const e of this.enemies) { if (e.dead || ex.includes(e)) continue; const d = V().copy(e.pos).sub(o), l = d.length(); if (l > 62) continue; const a = f.angleTo(d); if (a < .42 + (l < 14 ? .5 : 0)) l0.push([a * 1.6 + l * .009, e]); }
    l0.sort((a, b) => a[0] - b[0]); for (const [, e] of l0) if (e.kind === 'boss' || e.kind === 'truck' || this.world.los(eye, e.pos)) return e; return null;
  }
  throwTray() {
    const t = this.tray, f = this.cam.getWorldDirection(V()); this.hero.do('throw', .34); this.audio.play('throw'); if (!t.q.length) { const e = this.target(); if (e) t.q.push(e); }
    t.p.copy(this.pp); t.p.y += 1.35; Object.assign(t, { st: 'fly', t: 0, b: 2, n: 0, w: 0, last: null, perf: 0, miss: 0 });
    const aim = t.q[0] ? V().copy(t.q[0].pos).sub(t.p).normalize() : this.cam.position.clone().addScaledVector(f, 45).sub(t.p).normalize(); t.v.copy(aim).multiplyScalar(this.riding ? 50 + this.bike.speed : 47); if (t.q[0]) t.v.addScaledVector(V(-aim.z, 0, aim.x), 10 * (Math.random() < .5 ? 1 : -1)); if (!this.riding) this.yaw = Math.atan2(aim.x, aim.z);
  }
  upTray(dt, raw) {
    const t = this.tray, m = t.m;
    if (t.st === 'hand') {
      if (t.charge > 0) { t.charge += raw; if (t.charge > .25 && t.q.length < Math.min(4, Math.floor((t.charge - .1) / .15))) { const e = this.target(t.q); if (e) { t.q.push(e); this.audio.play('ui'); } } t.q = t.q.filter(e => !e.dead); }
      this.hero.R.h.getWorldPosition(t.p); m.position.copy(t.p); this.hero.sp.getWorldQuaternion(m.quaternion); m.rotateZ(1.5); m.scale.setScalar(t.pow > 1 ? 1.15 : 1); this.trail.reset(t.p); return;
    }
    t.t += dt; const speed = t.v.length();
    if (t.st === 'fly') {
      const e = t.q[0];
      if (e && !e.dead) { const d = V().copy(e.pos).sub(t.p), l = d.length(); t.v.lerp(d.normalize().multiplyScalar(Math.max(48, Math.min(speed, 80))), ease(9 + t.t * 14, dt)); if (l < 1.3 + e.k.s * .45 || l < speed * dt) this.trayHit(e); }
      else if (e) t.q.shift(); else if (t.t > .75 || t.n) t.st = 'ret';
      if (!t.q.length && t.st === 'fly') for (const x of this.enemies) if (!x.dead && x !== t.last && x.pos.distanceTo(t.p) < 1.6 + x.k.s * .4) { this.trayHit(x); break; }
      const b = this.world.blocked(t.p.x + t.v.x * dt, t.p.y, t.p.z + t.v.z * dt), g = this.world.terrain(t.p.x, t.p.z);
      if (b && !b.car && !(e && t.p.distanceTo(e.pos) < 4)) {
        const q = { x: t.p.x + t.v.x * dt, z: t.p.z + t.v.z * dt, y: t.p.y }, h = this.world.collide(q, .5, t.p.y, .1); if (h) { const d = t.v.x * h.nx + t.v.z * h.nz; if (d < 0) { t.v.x -= 2 * d * h.nx; t.v.z -= 2 * d * h.nz; } }
        this.fx.spark(t.p.x, t.p.y, t.p.z, 8); this.audio.play('wall'); if (!t.q.length) { const nx = this.nearFoe(t.p, 18); if (nx) t.q.push(nx); } if (++t.w > 3) t.st = 'ret';
      }
      if (t.p.y < g + .3) { t.p.y = g + .35; t.v.y = Math.abs(t.v.y) * .6; } if (t.t > 3) t.st = 'ret';
    } else {
      const d = this.pp.clone().setY(this.pp.y + 1.3).sub(t.p), l = d.length(); t.v.lerp(d.normalize().multiplyScalar(44 + l * .7 + (this.riding ? this.bike.speed : 0)), ease(11, dt));
      if (l < Math.max(1.3, speed * dt * 1.2) || t.t > 6) {
        t.st = 'hand'; if (t.perf && !t.miss) { t.pow = 2; this.stats.perf++; this.audio.play('perfect'); this.fx.text(this.pp, 'TAM KIVAMINDA', '#ffd27a'); this.style(30); this.foc = Math.min(1, this.foc + .12); } else { t.pow = 1; this.audio.play('catch'); } t.miss = t.perf = 0;
      }
    }
    t.p.addScaledVector(t.v, dt); m.position.copy(t.p); m.rotation.set(.25, this.time * 32, 0); m.scale.setScalar(t.pow > 1 ? 1.5 : 1.15); this.trail.push(t.p, t.pow > 1);
  }
  nearFoe(p, r, no) { return this.enemies.filter(x => !x.dead && x !== no && x.pos.distanceTo(p) < r).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0]; }
  trayHit(e) {
    const t = this.tray; e.hit(t.pow, t.p, 8); this.audio.play('hit'); this.stats.hit++; this.hitstop = .045; this.shake(.18); this.style(25); t.last = e; t.n++; t.t = 0; t.q.shift();
    if (!t.q.length && t.b-- > 0 && e.kind !== 'boss' && e.kind !== 'truck') { const n = this.nearFoe(t.p, 13, e); if (n) t.q.push(n); } if (!t.q.length) t.st = 'ret';
  }
  mkTrail() {
    const N = 26, g = new THREE.BufferGeometry(), P = new Float32Array(N * 6), A = new Float32Array(N * 2), I = [], pts = []; for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); for (let i = 0; i < N; i++) A[i * 2] = A[i * 2 + 1] = 1 - i / N;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 1)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C('#ff8a3a') } }, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform vec3 c;void main(){gl_FragColor=vec4(c*v*v*1.6,v);}' })); m.frustumCulled = false; this.scene.add(m);
    const up = () => { for (let i = 0; i < N; i++) { const p = pts[Math.min(i, pts.length - 1)], w = .3 * (1 - i / N); P.set([p.x, p.y + w, p.z, p.x, p.y - w, p.z], i * 6); } g.attributes.position.needsUpdate = true; };
    return { reset: p => { pts.length = Math.max(0, pts.length - 3); if (pts.length < 2) { pts.length = 0; pts.push(p.clone()); } m.visible = pts.length > 1; up(); }, push: (p, s) => { m.visible = true; pts.unshift(p.clone()); if (pts.length > N) pts.pop(); m.material.uniforms.c.value.set(s ? '#ffe08a' : '#ff8a3a'); up(); } };
  }

  /* ---------- hasar, stil, atışlar ---------- */
  hurt(d) { if (this.iv > 0 || this.dead || this.cine) return; this.hp -= d * (this.riding ? .7 : 1); this.regen = 5; this.iv = .35; this.hurtT = 1; this.shake(.4); this.audio.play('hurt'); this.combo = Math.floor(this.combo * .6); if (this.hp <= 0) this.die(); }
  die() { this.hp = 0; this.dead = true; this.stats.deaths++; this.audio.play('down'); if (this.riding) this.dismount(true); this.blip = 1.5; this.card('Sipariş gecikti', 'Baştan alıyoruz'); const id = this.run; setTimeout(() => { if (!this.dead || id !== this.run) return; if (this.roam) this.free(); else this.abort(); }, 2200); }
  style(n) { this.combo += n; this.comboT = 5; this.stats.best = Math.max(this.stats.best, this.combo); }
  onKill(e) { this.stats.ko++; this.style(100); this.foc = Math.min(1, this.foc + .12); if (!this.alive(this.enemies) && e.kind !== 'drone') { this.blip = .7; this.audio.play('slow'); } if (Math.random() < .35) this.bike.nitro = Math.min(1, this.bike.nitro + .3); }
  alert(p, r) { for (const e of this.enemies) if (e.st === 'guard' && e.p.distanceTo(p) < r) e.st = 'chase'; }
  shake(v) { this.shk = Math.min(1.2, this.shk + v); }
  pushP(x, z) { if (this.riding) { this.bike.v.x += x; this.bike.v.z += z; } else { this.v.x += x; this.v.z += z; this.vy = 5; this.gnd = false; } }
  shoot(p, v, dmg) { const m = new THREE.Mesh(this.shotG, mat('#8ef4ff', { emissive: '#5fe8ff', emissiveIntensity: 5 })); m.position.copy(p); m.lookAt(p.clone().add(v)); this.scene.add(m); this.shots.push({ m, v, t: 2.6, dmg }); }
  barrel(x, y, z, v, s) { const m = new THREE.Mesh(this.bg ||= new THREE.CylinderGeometry(.45, .45, 1.2, 14).rotateZ(Math.PI / 2), mat('#a8352a', { emissive: '#ff3a1a', emissiveIntensity: .35 })); m.position.set(x, y, z); m.castShadow = true; this.scene.add(m); this.barrels.push({ m, v: V(v.x * .45 - v.z * .12 * s, 3, v.z * .45 + v.x * .12 * s), t: 6 }); }
  rock(x, y, z, tx, tz) { const m = new THREE.Mesh(this.rg ||= new THREE.DodecahedronGeometry(1.5, 0), mat('#a3957c', { roughness: 1 })); m.position.set(x, y, z); m.castShadow = true; this.scene.add(m); const T = 1.25, ty = this.world.terrain(tx, tz); this.rocks.push({ m, v: V((tx - x) / T, (ty - y) / T + 9 * T, (tz - z) / T), t: T }); this.fx.ring(tx, tz, 4, T, '#ff8a2a'); }
  wave(x, z, R, sp) { const g = new THREE.TorusGeometry(1, .035, 6, 64); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, this.world.terrain(x, z) + .5, z); this.scene.add(m); this.waves.push({ m, x, z, r: 4, R, sp }); }
  bossPhase(p) {
    this.shake(1); this.audio.play('horn'); const B = this.boss;
    if (p === 2) { this.chat(['Kepçe Kadir', 'Tepsiyle iş makinesi mi durdurulurmuş? Çocuklar, girin!']); this.pack(B.cx - 30, B.cz + 30, ['usta', 'civi', 'usta'], { alert: 1 }); }
    else { this.chat(['Kepçe Kadir', 'Bu tepeyi de seni de düzlerim!']); this.spawn('drone', B.cx + 20, B.cz); this.spawn('drone', B.cx - 20, B.cz); this.pack(B.cx, B.cz - 40, ['civi', 'usta'], { alert: 1 }); }
  }

  /* ---------- altın fıstıklar ---------- */
  mkNuts() {
    const w = this.world, g = new THREE.SphereGeometry(.34, 14, 10), pts = []; g.scale(.8, 1.35, .8); this.nuts = []; const sh = mat('#e8c98a', { emissive: '#b9823a', emissiveIntensity: .7, roughness: .4 }), gr = mat('#8ecb4a', { emissive: '#6fae2c', emissiveIntensity: 1.4 });
    for (const gap of [175, 110, 60]) for (let k = 0; k < w.nodes.length && pts.length < 27; k++) { const n = w.nodes[(k * 173 + 40) % w.nodes.length]; if (!n.ok || pts.some(p => Math.hypot(p.x - n.x, p.z - n.z) < gap)) continue; pts.push(w.free(n.x + 9, n.z + 7, 1.5)); }
    pts.forEach((p, i) => { const o = new THREE.Group(), a = new THREE.Mesh(g, sh), b = new THREE.Mesh(g, gr); a.scale.set(1, 1, .55); a.position.z = -.12; b.scale.setScalar(.8); o.add(a, b); o.position.set(p.x, w.terrain(p.x, p.z) + 1.1, p.z); o.visible = !this.found.has(i); this.scene.add(o); this.nuts.push(o); });
  }
  upNuts() {
    this.nuts.forEach((o, i) => {
      if (!o.visible) return; o.rotation.y = this.time * 1.6 + i; if (o.position.distanceTo(this.pp) > 2.8) return; o.visible = false; this.found.add(i); store.set('nuts', [...this.found]); this.audio.play('pick'); this.hp = Math.min(100, this.hp + 35); this.bike.nitro = this.foc = 1; this.fx.text(this.pp, `FISTIK ${this.found.size}/27`, '#b9e67a');
      if (this.roam) this.obj(this.found.size === 27 ? '27/27: Antep’in bütün fıstığı sende' : `Serbest gezinti: ${27 - this.found.size} altın fıstık kaldı`);
    });
  }

  /* ---------- harita ---------- */
  mkMap() {
    const w = this.world, c = this.mapc = document.createElement('canvas'), W = w.x1 - w.x0, H = w.z1 - w.z0; c.width = W; c.height = H; const g = c.getContext('2d'), im = document.createElement('canvas'); im.width = W / 10 | 0; im.height = H / 10 | 0; const ig = im.getContext('2d');
    for (let j = 0; j < im.height; j++) for (let i = 0; i < im.width; i++) { const x = w.x0 + i * 10, z = w.z0 + j * 10, y = w.terrain(x, z), s = clamp((w.terrain(x + 4, z + 4) - y) * .5 + .5), q = Math.floor(y / 10) % 2; ig.fillStyle = `rgb(${22 + s * 22 + q * 4 | 0},${40 + s * 30 + q * 5 | 0},${38 + s * 24 + q * 4 | 0})`; ig.fillRect(i, j, 1, 1); }
    g.drawImage(im, 0, 0, W, H); g.translate(-w.x0, -w.z0); g.lineCap = g.lineJoin = 'round';
    for (const pass of [1, 0]) for (const r of w.roadPts) { g.beginPath(); r.P.forEach((p, i) => i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)); g.lineWidth = r.w + pass * 3; g.strokeStyle = pass ? '#0b1615' : { main: '#e9dfc8', res: '#b4ac99', dirt: '#6f5f49' }[r.kind]; g.stroke(); }
    const box = (b, k) => { g.save(); g.translate(b[0], b[1]); g.rotate(b[4]); g.fillStyle = k; g.fillRect(-b[2] / 2, -b[3] / 2, b[2], b[3]); g.restore(); }; for (const b of w.map.buildings) box(b, '#c2693c'); for (const b of w.map.skeletons) box(b, '#77746c'); box([26, 35, 66, 52, .45], '#e6e6e0'); g.fillStyle = '#6fb3a8'; for (const m of w.map.mosques) { g.beginPath(); g.arc(m[0], m[1], 12, 0, 7); g.fill(); }
  }
  bigMap() { if (this.cine) return; this.bm = !this.bm; $('#big').hidden = !this.bm; if (this.bm) this.drawBig(); }
  drawBig() {
    const c = $('#bigc'), w = this.world, k = 1450 / (w.x1 - w.x0); c.width = 1450; c.height = (w.z1 - w.z0) * k; const g = c.getContext('2d'), X = x => (x - w.x0) * k, Z = z => (z - w.z0) * k, dot = (x, z, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); }; g.drawImage(this.mapc, 0, 0, c.width, c.height);
    if (this.gps) { g.strokeStyle = '#ff9440'; g.lineWidth = 5; g.beginPath(); this.gps.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); }
    const zc = {}; for (const b of w.map.buildings) { const q = zc[b[7]] ||= [0, 0, 0]; q[0] += b[0]; q[1] += b[1]; q[2]++; } g.textAlign = 'center'; g.font = '700 21px "Barlow Condensed",Arial';
    for (const i in zc) { const q = zc[i], x = X(q[0] / q[2]), y = Z(q[1] / q[2]), t = w.map.zones[i]; g.lineWidth = 6; g.strokeStyle = 'rgba(8,18,17,.9)'; g.strokeText(t, x, y); g.fillStyle = w.powTarget[i] > 0 ? '#ffe2ac' : '#8aa09c'; g.fillText(t, x, y); }
    for (const n of this.nuts) if (n.visible) dot(n.position.x, n.position.z, 4, '#a4da5c'); if (this.goal) dot(this.goal.x, this.goal.z, 10, '#ff7a2a'); g.save(); g.translate(X(this.pp.x), Z(this.pp.z)); g.rotate(Math.PI - this.cy); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 11); g.lineTo(0, 6); g.lineTo(-9, 11); g.fill(); g.restore();
  }

  /* ---------- kare ---------- */
  frame(now) {
    const real = (now - this.last) / 1000 || .016, raw = clamp(real, .001, .05); this.last = now; if (this.state === 'pause' || this.state === 'load') return; this.r.info.reset(); if (!this.bm) this.tick(raw); this.render();
    this.ft = lerp(this.ft, Math.min(real, .2), .03); if (++this.fc > 150 && this.fc % 90 === 0 && !document.hidden && this.ft > .026 && this.scale > .55) { this.scale *= .86; this.size(); }
  }
  tick(raw) {
    this.blip = Math.max(0, this.blip - raw); this.hitstop = Math.max(0, this.hitstop - raw); if (this.focOn) { this.foc -= raw * .2; if (this.foc <= 0) { this.foc = 0; this.focOn = false; } } else this.foc = Math.min(1, this.foc + raw * .025);
    const want = this.hitstop > 0 ? .05 : this.focOn || this.blip > 0 ? .28 : 1; this.ts = this.hitstop > 0 ? want : lerp(this.ts, want, ease(14, raw)); const dt = raw * this.ts, pd = raw * lerp(this.ts, 1, this.focOn ? .55 : 0); this.time += dt; if (this.state === 'play') this.stats.t += raw;
    if (this.state === 'menu') { const a = this.time * .035 + 2.2; this.cam.position.set(-60 + Math.sin(a) * 330, 175, 20 + Math.cos(a) * 330); this.cam.lookAt(-40, 62, 10); this.sunC = V(-60, 70, 10); this.bike.idle(dt); this.hero.anim(dt, 'ride'); this.tray.m.position.y = -99; }
    else {
      if (!this.cine) this.sunC = this.pp; this.upPlayer(pd, raw); this.upTray(pd, raw); this.enemies = this.enemies.filter(e => e.update(dt) || (this.scene.remove(e.g), false)); this.upStuff(dt); this.upNuts(); this.upCam(raw);
      if (this.timer != null && !this.dead) { this.timer -= dt; if (this.timer <= 0) { this.timer = null; this.die(); } }
      this.beacon.visible = !!this.goal && !this.cine; if (this.goal) { this.beacon.position.set(this.goal.x, this.goal.y + 45, this.goal.z); this.beacon.material.uniforms.t.value = this.time; this.gt = (this.gt || 0) - raw; if (this.gt <= 0) { this.gt = 1.2; this.gps = this.world.route(this.pp.x, this.pp.z, this.goal.x, this.goal.z); } } else this.gps = null;
      if (!this.dead) for (const w of [...this.waiters]) if (w.f(dt)) { const i = this.waiters.indexOf(w); if (i >= 0) { this.waiters.splice(i, 1); w.ok(); } }
    }
    this.fx.update(dt); this.world.update(dt, this.time); this.upLight(raw); const fight = this.enemies.some(e => !e.dead && e.st !== 'guard' && e.st);
    this.audio.music(this.boss && !this.boss.dead ? 3 : fight || this.timer ? 2 : this.state === 'menu' ? 0 : this.music, lerp(.72, 1, this.ts)); this.audio.engine(this.riding && this.state === 'play', clamp(this.bike.speed / 34), this.bike.boosting ? 1 : 0);
  }
  upPlayer(dt, raw) {
    const K = this.keys, w = this.world; for (const k of ['iv', 'kcd', 'rcd', 'regen', 'comboT']) this[k] -= dt; if (this.regen < 0 && !this.dead) this.hp = Math.min(100, this.hp + dt * 14); if (this.comboT < 0) this.combo = Math.max(0, this.combo - dt * 200); this.hurtT = Math.max(0, this.hurtT - raw * 1.6);
    let f = clamp((K.f ? 1 : 0) - (K.b ? 1 : 0) + (K.ay || 0), -1, 1), s = clamp((K.r ? 1 : 0) - (K.l ? 1 : 0) + (K.ax || 0), -1, 1); if (this.cine || this.dead) f = s = 0;
    if (this.riding) {
      this.bike.update(dt, { f, s: -s, brake: K.jump, boost: K.run }, this); this.pp.copy(this.bike.p); this.pv.copy(this.bike.v); this.hero.anim(dt, 'ride', 0, { boost: this.bike.boosting });
      if (this.bike.speed > 10) for (const e of this.enemies) if (!e.dead && e instanceof Enemy && Math.hypot(e.p.x - this.pp.x, e.p.z - this.pp.z) < 1.5 + e.k.s * .4 && Math.abs(e.p.y - this.pp.y) < 2 && !(e.ram > this.time)) { e.ram = this.time + .7; e.hit(e.kind === 'balyoz' ? 2 : 3, this.pp, 12); this.audio.play('kick'); this.shake(.35); this.bike.v.multiplyScalar(.86); }
      return;
    }
    this.bike.idle(dt); const p = this.p, sy = Math.sin(this.cy), cy = Math.cos(this.cy); let mx = sy * f - cy * s, mz = cy * f + sy * s, mode = 'idle'; const l = Math.hypot(mx, mz); if (l > .05) { mx /= Math.max(1, l); mz /= Math.max(1, l); this.dir = V(mx, 0, mz).normalize(); } else this.dir = null;
    const sp = (K.run ? 8.6 : 5.6) * (this.tray.charge > .25 ? .55 : 1);
    if (this.rollT > 0) { this.rollT -= dt; mode = 'roll'; this.v.multiplyScalar(Math.exp(-1.2 * dt)); this.hero.m.rotation.x += dt * 15; }
    else { this.hero.m.rotation.x = 0; const a = ease(this.gnd ? 12 : 3.5, dt); this.v.x += (mx * sp - this.v.x) * a; this.v.z += (mz * sp - this.v.z) * a; if (this.tray.charge > .2) this.yaw += angDiff(this.yaw, this.cy) * Math.min(1, dt * 14); else if (l > .1) this.yaw += angDiff(this.yaw, Math.atan2(mx, mz)) * Math.min(1, dt * 12); }
    p.x += this.v.x * dt; p.z += this.v.z * dt; w.collide(p, .42, p.y); this.vy -= 23 * dt; p.y += this.vy * dt; const g = w.ground(p.x, p.z, p.y);
    if (p.y <= g || (this.gnd && this.vy <= 0 && p.y - g < .55)) { if (!this.gnd && this.vy < -9) { this.fx.dust(p.x, g, p.z, 8); this.shake(.1); if (this.vy < -21) this.hurt((-this.vy - 21) * 5); } p.y = g; this.vy = 0; this.gnd = true; this.coy = .1; this.dj = 1; } else { this.gnd = false; this.coy -= dt; if (mode !== 'roll') mode = 'air'; }
    const v = Math.hypot(this.v.x, this.v.z); if (mode === 'idle' && v > .5) mode = 'run'; if (this.dead) { mode = 'stun'; this.hero.m.rotation.x = -1.4; } this.hero.g.rotation.set(0, this.yaw, 0); this.hero.anim(dt, mode, v); this.pp.copy(p); this.pv.set(this.v.x, 0, this.v.z);
  }
  upStuff(dt) {
    const w = this.world, P = this.pp, keep = (l, f) => l.filter(o => f(o, o.m.position) || (this.scene.remove(o.m), false));
    this.shots = keep(this.shots, (s, p) => {
      s.t -= dt; p.addScaledVector(s.v, dt); let k = s.t > 0 && p.y > w.terrain(p.x, p.z) && !w.blocked(p.x, p.y, p.z);
      if (k && s.own) { const e = this.nearFoe(p, 1.3); if (e) { e.hit(2, P, 5); this.style(60); k = false; } } else if (k) { const dy = p.y - P.y; if ((p.x - P.x) ** 2 + (p.z - P.z) ** 2 < .5 && dy > -.1 && dy < 1.9) { this.hurt(s.dmg); k = false; } }
      if (!k) this.fx.spark(p.x, p.y, p.z, 4); return k;
    });
    this.barrels = keep(this.barrels, (b, p) => {
      b.t -= dt; b.v.y -= 18 * dt; p.addScaledVector(b.v, dt); const g = w.terrain(p.x, p.z) + .45; if (p.y < g) { p.y = g; b.v.y = Math.abs(b.v.y) * .4; } b.m.rotation.x += dt * 9;
      const near = Math.hypot(p.x - P.x, p.z - P.z) < 1.9 && Math.abs(p.y - P.y) < 2.4, tr = this.tray.st !== 'hand' && this.tray.p.distanceTo(p) < 1.8; if (near) { this.hurt(16); if (this.riding) this.bike.v.multiplyScalar(.55); } if (near || tr) { this.fx.boom(p.x, p.y, p.z, .9); this.audio.play('boom', .6); this.shake(.4); } return !(near || tr || b.t < 0);
    });
    this.rocks = keep(this.rocks, (r, p) => { r.t -= dt; r.v.y -= 18 * dt; p.addScaledVector(r.v, dt); r.m.rotation.x += dt * 5; if (r.t > 0) return true; this.fx.dust(p.x, p.y, p.z, 24); this.audio.play('boom', .6); this.shake(.5); if (Math.hypot(p.x - P.x, p.z - P.z) < 4.2) this.hurt(18); return false; });
    this.waves = keep(this.waves, v => { v.r += v.sp * dt; v.m.scale.set(v.r, 6, v.r); v.m.material.opacity = Math.max(0, 1 - v.r / v.R); if (Math.abs(Math.hypot(P.x - v.x, P.z - v.z) - v.r) < 1.1 && P.y - w.terrain(P.x, P.z) < .7 && !v.h) { v.h = 1; this.hurt(12); } return v.r < v.R; });
  }
  upCam(raw) {
    const c = this.cam, w = this.world; this.shk *= Math.exp(-5 * raw); this.lookT -= raw; if (this.cine) return this.cine(this, raw); if (this.noLock && !touch && this.mx != null) { const e = this.mx / innerWidth; if (e < .06) this.cy += raw * 1.6; if (e > .94) this.cy -= raw * 1.6; }
    let D = 4.3, h = 1.62, side = .62, fov = 62;
    if (this.riding) { const v = this.bike.speed; if (this.lookT < 0 && v > 3) { this.cy += angDiff(this.cy, this.bike.yaw) * ease(3.2, raw); this.cp = lerp(this.cp, .16, ease(2, raw)); } D = 5.6 + v * .05; h = 1.75; side = 0; fov = 64 + v * .55 + (this.bike.boosting ? 9 : 0); } else if (this.tray.charge > .2) { D = 3; fov = 54; side = .8; }
    if (this.boss) { D += 3.5; h += .8; } if (this.focOn) fov -= 6; this.cd = lerp(this.cd, D, ease(7, raw)); this.sd = lerp(this.sd, side, ease(7, raw)); this.cf ||= this.pp.clone(); this.cf.x = lerp(this.cf.x, this.pp.x, ease(28, raw)); this.cf.z = lerp(this.cf.z, this.pp.z, ease(28, raw)); this.cf.y = lerp(this.cf.y, this.pp.y, ease(14, raw)); if (this.cf.distanceTo(this.pp) > 12) this.cf.copy(this.pp);
    const sy = Math.sin(this.cy), cy = Math.cos(this.cy), cp = Math.cos(this.cp), sp = Math.sin(this.cp), o = V(this.cf.x - cy * this.sd, this.cf.y + h, this.cf.z + sy * this.sd); let d = this.cd; for (let t = .5; t <= this.cd; t += .3) { const x = o.x - sy * cp * t, y = o.y + sp * t, z = o.z - cy * cp * t, b = w.blocked(x, y, z); if (b && !b.car) { d = Math.max(.6, t - .4); break; } } this.dd = d < this.dd ? d : lerp(this.dd, d, ease(6, raw));
    const j = this.shk * .16, t = this.time * 60; c.position.set(o.x - sy * cp * this.dd + Math.sin(t * 1.1) * j, o.y + sp * this.dd + Math.sin(t * 1.7) * j, o.z - cy * cp * this.dd); c.position.y = Math.max(c.position.y, w.terrain(c.position.x, c.position.z) + .45); c.lookAt(c.position.x + sy * cp, c.position.y - sp, c.position.z + cy * cp); c.rotateZ(Math.sin(t * 1.3) * j * .12 + (this.riding ? this.bike.lean * .12 : 0)); c.fov = lerp(c.fov, fov, ease(6, raw)); c.updateProjectionMatrix(); this.hero.g.visible = this.dd > .9;
  }
  upLight(raw) {
    this.tod += clamp(this.todT - this.tod, -raw * .22, raw * .22); const i = Math.floor(this.tod), a = TOD[i], b = TOD[Math.min(4, i + 1)], k = this.tod - i, col = n => C(a[n]).lerp(C(b[n]), k), num = n => lerp(a[n], b[n], k), U = this.world.uSky;
    U.top.value.copy(col('top')); U.hor.value.copy(col('hor')); U.star.value = num('star'); const s = V(...a.sun).normalize().lerp(V(...b.sun).normalize(), k); s.y = Math.max(s.y, .06); s.normalize(); U.sun.value.copy(s);
    this.sun.color.copy(col('sc')); this.sun.intensity = num('si') * (a.sun[0] !== b.sun[0] ? Math.abs(k * 2 - 1) * .9 + .1 : 1); this.hemi.color.copy(col('hs')); this.hemi.groundColor.copy(col('hg')); this.hemi.intensity = num('hi'); this.scene.fog.color.copy(col('fog')); this.scene.fog.density = num('fd'); this.r.toneMappingExposure = num('ex');
    const cc = this.sunC || this.pp, sd = s.clone(); sd.y = Math.max(sd.y, .3); sd.normalize(); const S = this.state === 'menu' || this.cine ? 230 : 75, sc = this.sun.shadow.camera; if (sc.right !== S) { sc.left = sc.bottom = -S; sc.right = sc.top = S; sc.far = S * 5; sc.updateProjectionMatrix(); }
    const q = S * 8 / this.sun.shadow.mapSize.x; this.sun.target.position.set(Math.round(cc.x / q) * q, Math.round(cc.y), Math.round(cc.z / q) * q); this.sun.position.copy(this.sun.target.position).addScaledVector(sd, S * 2.4); this.world.sky.position.copy(this.cam.position);
    const dark = clamp(num('star') * 1.4); this.bike.light.intensity = this.riding ? 60 + 260 * dark : 0; this.bloom.strength = .28 + .34 * dark; this.world.pools.material.opacity = .25 + .75 * dark;
    this.lt = (this.lt || 0) - raw; if (this.lt < 0 || !this.nl) { this.lt = .25; this.world.cull(this.cam.position.x, this.cam.position.z, !!this.cine); this.nl = this.world.lamps.map(l => [(l.x - cc.x) ** 2 + (l.z - cc.z) ** 2, l]).sort((x, y) => x[0] - y[0]).slice(0, this.pl.length).map(x => x[1]); } this.pl.forEach((l, i) => { const n = this.nl[i]; l.position.set(n.x, this.world.terrain(n.x, n.z) + 7, n.z); l.intensity = 75 * dark * this.world.uPow.value[n.zi]; });
  }
  render() { const g = this.grade.uniforms; g.t.value = this.time; g.s.value = lerp(g.s.value, this.focOn ? 1 : this.blip > 0 ? .5 : 0, .12); g.h.value = Math.max(this.hurtT, this.hp < 30 && this.state === 'play' ? .35 + .15 * Math.sin(this.time * 6) : 0); g.f.value = this.fade; this.composer.render(); this.drawHud(); }

  /* ---------- HUD ---------- */
  proj(p) { const v = V(p.x, p.y, p.z).project(this.cam); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, b: v.z > 1 }; }
  drawHud() {
    const g = this.hud, W = innerWidth, H = innerHeight; g.clearRect(0, 0, W, H); if (this.state !== 'play' || this.cine) return; const cu = '#e58a45', cr = '#f3ead7', dk = 'rgba(10,20,19,.68)', F = (s, w = 700) => `${w} ${s}px "Barlow Condensed",Arial`, t = this.tray, cx = W / 2, cy = H / 2, cm = touch || W < 760, po = W < 620;
    const arc = (x, y, r, k, c, w) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, -1.571, -1.571 + 6.283 * k); g.stroke(); }, bar = (x, y, w, h, k, c) => { g.fillStyle = dk; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x, y, w * clamp(k), h); }, txt = (s, x, y, f, c = cr, al = 'center') => { g.font = f; g.textAlign = al; g.lineWidth = 4; g.strokeStyle = 'rgba(8,18,17,.7)'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }; g.lineCap = 'round'; g.lineJoin = 'round';
    arc(cx, cy, t.charge > .2 ? 13 : 7, 1, t.st === 'hand' ? cr : 'rgba(243,234,215,.35)', 2); if (t.st === 'ret') arc(cx, cy, 7 + t.p.distanceTo(this.pp) * 1.6, 1, cu, 2); if (t.pow > 1 && t.st === 'hand') { g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill(); }
    const mk = (e, soft) => { const q = this.proj(e.pos); if (q.b) return; g.save(); g.translate(q.x, q.y); if (!soft) g.rotate(this.time * 3); g.strokeStyle = soft ? 'rgba(243,234,215,.6)' : cu; g.lineWidth = soft ? 1.5 : 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(0, 0, soft ? 15 : 21, k * 1.571 + .35, k * 1.571 + 1.2); g.stroke(); } g.restore(); }; if (t.st === 'hand') { if (t.q.length) t.q.forEach(e => mk(e)); else { const e = this.target(); if (e) mk(e, 1); } }
    for (const e of this.enemies) { if (e.dead || e.kind === 'boss' || e.hp >= e.max) continue; const p = e.pos, q = this.proj({ x: p.x, y: p.y + 1.1 * e.k.s, z: p.z }); if (!q.b) bar(q.x - 24, q.y, 48, 5, e.hp / e.max, cu); }
    for (const x of this.fx.texts) { const q = this.proj(x.p); if (q.b) continue; g.globalAlpha = clamp(x.t * 2); txt(x.s, q.x, q.y, F(x.s === '!' ? 44 : 23, 800), x.c); g.globalAlpha = 1; }
    if (this.goal) { const q = this.proj({ x: this.goal.x, y: this.goal.y + 2.6, z: this.goal.z }), d = Math.hypot(this.goal.x - this.pp.x, this.goal.z - this.pp.z); let x = q.x, y = q.y; if (q.b) { x = x > cx ? 46 : W - 46; y = H * .55; } x = clamp(x, 46, W - 46); y = clamp(y, 100, H - 150); g.fillStyle = cu; g.beginPath(); g.moveTo(x, y + 11); g.lineTo(x - 9, y - 2); g.lineTo(x, y - 13); g.lineTo(x + 9, y - 2); g.fill(); txt(d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m', x, y - 20, F(17)); }
    const bx = cm ? 66 : 82, by = cm ? 70 : H - 84, R = cm ? 38 : 48; arc(bx, by, R, 1, dk, 9); arc(bx, by, R, this.hp / 100, this.hp < 30 ? '#ff5236' : cr, 9); arc(bx, by, R - 11, 1, dk, 5); arc(bx, by, R - 11, this.foc, '#63c4b4', 5);
    if (this.riding) { txt(Math.round(this.bike.speed * 3.6), bx, by + 7, F(30, 800)); txt('km/sa', bx, by + 21, F(13, 600)); bar(bx + R + 14, by + R - 10, 130, 9, this.bike.nitro, cu); txt('Turbo', bx + R + 14, by + R - 17, F(15, 600), cr, 'left'); } else txt(Math.ceil(this.hp), bx, by + 9, F(27, 800));
    for (let i = 0; i < 5; i++) { g.save(); g.translate(bx + R + 24 + i * 23, by - 6); g.rotate(.785); g.fillStyle = i < this.pieces ? cu : dk; g.fillRect(-6.5, -6.5, 13, 13); g.strokeStyle = cr; g.lineWidth = 1.2; g.strokeRect(-6.5, -6.5, 13, 13); g.restore(); }
    if (this.combo > 40) { const Y = H * (cm ? .36 : .42); txt(['Eyi', 'Gözel', 'Yaman', 'Canavar', 'Antep işi!'][Math.min(4, this.combo / 260 | 0)], W - 32, Y, F(46, 800), cu, 'right'); txt(Math.round(this.combo) + ' puan', W - 32, Y + 26, F(21, 600), cr, 'right'); const k = clamp(this.comboT / 5); g.fillStyle = cu; g.fillRect(W - 32 - 110 * k, Y + 35, 110 * k, 4); }
    if (this.boss && !this.boss.dead) { const w = Math.min(560, W * .6), x = cx - w / 2, y = po ? 212 : cm ? 128 : H - 44; bar(x, y, w, 13, this.boss.hp / 30, this.boss.open ? '#ffd27a' : cu); g.fillStyle = '#0c1716'; for (const k of [1 / 3, 2 / 3]) g.fillRect(x + w * k - 1.5, y, 3, 13); txt('Kepçe Kadir', x, y - 8, F(20), cr, 'left'); }
    if (this.timer != null) txt(`${Math.floor(this.timer / 60)}:${String(Math.floor(this.timer % 60)).padStart(2, '0')}`, cx, po ? 250 : 118, F(50, 800), this.timer < 20 ? '#ff5a3a' : cr); if (this.prog) { bar(cx - 115, H * .64, 230, 12, this.prog.k, '#63c4b4'); txt(this.prog.label, cx, H * .64 - 9, F(20)); }
    const m = this.mm, S = 200, z = this.riding ? 2.5 - clamp(this.bike.speed / 40) : 2.8, w = this.world, px = this.pp.x, pz = this.pp.z; m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#132422'; m.fillRect(0, 0, 400, 400); m.translate(S, S * 1.22); m.rotate(this.cy + Math.PI); m.scale(z, z); m.drawImage(this.mapc, w.x0 - px, w.z0 - pz);
    if (this.gps) { m.strokeStyle = '#ff9440'; m.lineWidth = 5; m.lineJoin = 'round'; m.beginPath(); this.gps.forEach((p, i) => i ? m.lineTo(p[0] - px, p[1] - pz) : m.moveTo(p[0] - px, p[1] - pz)); m.stroke(); }
    const dot = (x, y, c, r) => { m.fillStyle = c; m.beginPath(); m.arc(x - px, y - pz, r / z, 0, 7); m.fill(); }; for (const n of this.nuts) if (n.visible) dot(n.position.x, n.position.z, '#a4da5c', 6); for (const e of this.enemies) if (!e.dead) dot(e.p.x, e.p.z, '#ff4a32', e.k.s > 2 ? 14 : 8); if (!this.riding) dot(this.bike.p.x, this.bike.p.z, '#63c4b4', 9);
    if (this.goal) { let x = this.goal.x - px, y = this.goal.z - pz; const l = Math.hypot(x, y), q = 150 / z; if (l > q) { x *= q / l; y *= q / l; } dot(x + px, y + pz, '#ff8a3a', 13); } m.setTransform(1, 0, 0, 1, S, S * 1.22); m.fillStyle = '#fff'; m.beginPath(); m.moveTo(0, -15); m.lineTo(10, 12); m.lineTo(0, 6); m.lineTo(-10, 12); m.fill();
  }

  /* ---------- final ---------- */
  async finale() {
    this.setTod(4); this.music = 4; this.world.powTarget.fill(1); this.goal = null; this.timer = null; for (const e of this.enemies) if (!e.dead) e.hit(99, this.pp); this.iv = 1e9; this.bike.v.multiplyScalar(.2); const t0 = this.time;
    this.cine = g => { const a = (g.time - t0) * .05 + 2.4, u = clamp((g.time - t0) / 9), k = u * u * (3 - 2 * u), R = lerp(26, 360, k), c = g.pp.clone().lerp(V(-20, 70, 0), k); g.cam.position.set(c.x + Math.sin(a) * R, c.y + 5 + R * .34, c.z + Math.cos(a) * R); g.cam.lookAt(c); g.sunC = c; };
    await this.say('Doç. Leman', 'Beş parça da tamam. İki bin yıl toprağın altında bekledi, bir gece de senin kasanda.'); await this.say('Hayriye Usta', 'Sinin çizilmiş. Getir, döverim. Bir de kahve getir, soğumuş olmasın.'); await this.sleep(1.5);
    this.state = 'end'; document.exitPointerLock?.(); document.body.dataset.s = 'end'; $('#end').hidden = false; this.mosaic($('#mos')); const s = this.stats;
    $('#st').innerHTML = [['Süre', `${Math.floor(s.t / 60)} dk ${Math.floor(s.t % 60)} sn`], ['Etkisiz hale getirilen', s.ko], ['Sini isabeti', s.hit], ['Tam kıvamında yakalama', s.perf], ['En iyi seri', Math.round(s.best)], ['Altın fıstık', `${this.found.size}/27`]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join(''); store.set('m', 0);
  }
  mosaic(c) { // Şafağın Kızı: taş taş döşenen özgün desen
    const g = c.getContext('2d'), N = 62, s = c.width / N, L = [], E = (x, y, a, b, X, Y) => ((x - X) / a) ** 2 + ((y - Y) / b) ** 2; g.fillStyle = '#5d4a3a'; g.fillRect(0, 0, c.width, c.height);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1, r = Math.hypot(x, y); let k = Math.sin(Math.atan2(y + .05, x) * 13) > 0 ? '#d9893f' : '#e9bd74'; if (r > .93) k = r < .985 ? '#7a2f22' : (i + j) % 6 < 3 ? '#38575c' : '#d9caa9';
      if (r < .93 && (E(x, y, .56, .66, 0, .02) < 1 || E(x, y, .66, .4, 0, .42) < 1)) k = ['#4a2a1c', '#5d3521', '#3a2017'][(i * 2 + j) % 3]; if (r < .93 && y > .58 && E(x, y, .75, .5, 0, 1.05) < 1) k = (i + j) % 3 ? '#1f6a66' : '#2c837b'; if (Math.abs(x) < .14 && y > .4 && y < .72) k = '#c98f68';
      if (E(x, y, .39, .52, 0, .06) < 1) k = x > .12 ? '#cf9770' : x < -.2 ? '#f0c9a0' : '#e2b085'; for (const q of [-.17, .17]) { if (E(x, y, .13, .075, q, 0) < 1) k = '#f6efe0'; if (E(x, y, .062, .075, q + .02, 0) < 1) k = '#20383a'; if (y > -.17 && y < -.12 && Math.abs(x - q) < .15) k = '#3a2017'; if (Math.abs(y + .078) < .02 && Math.abs(x - q) < .13) k = '#3a2017'; }
      if (Math.abs(x + .03) < .022 && y > -.05 && y < .2) k = '#b87b55'; if (Math.abs(y - .215) < .02 && Math.abs(x) < .07) k = '#a86a48'; if (E(x, y, .105, .035, 0, .345) < 1) k = '#b1452f'; if (y < -.4 && y > -.5 && Math.abs(x) < .46) k = i % 3 ? '#e7b04a' : '#7a2f22'; L.push([i, j, k, r + Math.random() * .35]);
    }
    L.sort((a, b) => a[3] - b[3]); let n = 0; const go = () => { for (let q = 0; q < 34 && n < L.length; q++, n++) { const [i, j, k] = L[n]; g.save(); g.translate((i + .5) * s, (j + .5) * s); g.rotate((Math.random() - .5) * .22); g.fillStyle = k; g.globalAlpha = .86 + Math.random() * .14; g.fillRect(-s * .43, -s * .43, s * .86, s * .86); g.restore(); } if (n < L.length) requestAnimationFrame(go); }; go();
  }
}
const G = window.__k = new Game(); G.Truck = Truck; G.Boss = Boss; try { window.claude?.hot?.snapshot(() => ({ m: G.mi || 0 })); } catch { }
G.init().catch(e => { console.error(e); $('#loadt').textContent = 'Oyun açılamadı: ' + e.message; });
