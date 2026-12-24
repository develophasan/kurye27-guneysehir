// Güneyşehir dünyası: gerçek arazi (DEM), OSM yolları, uydu + Street View'dan çıkarılan bloklar
import * as THREE from 'three';

export const rnd = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296)(27);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
const C = h => new THREE.Color(h);

/* ---------- küçük geometri kurucu ---------- */
export class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; }
  tri(a, b, c, col, k = 1, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    for (const [q, t] of [[a, ua], [b, ub], [c, uc]]) { this.p.push(...q); this.n.push(nx / l, ny / l, nz / l); this.u.push(...t); this.c.push(col.r, col.g, col.b); this.k.push(k); }
  }
  quad(a, b, c, d, col, k = 1, u = [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.tri(a, b, c, col, k, u[0], u[1], u[2]); this.tri(a, c, d, col, k, u[0], u[2], u[3]); }
  // saat yönünün tersine duvar: p0 -> p1 (üstten bakınca dış yüz solda değil sağda)
  wall(x0, z0, x1, z1, y0, y1, col, k = 1, bays = 1, off = 0) {
    this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], col, k, [[off, y0], [off + bays, y0], [off + bays, y1], [off, y1]]);
  }
  box(cx, cy, cz, sx, sy, sz, col, k = 1, ry = 0) {
    const x = sx / 2, y = sy / 2, z = sz / 2, co = Math.cos(ry), si = Math.sin(ry);
    const P = (a, b, c) => [cx + a * co + c * si, cy + b, cz - a * si + c * co];
    const v = [P(-x, -y, -z), P(x, -y, -z), P(x, y, -z), P(-x, y, -z), P(-x, -y, z), P(x, -y, z), P(x, y, z), P(-x, y, z)];
    this.quad(v[4], v[5], v[6], v[7], col, k); this.quad(v[1], v[0], v[3], v[2], col, k); this.quad(v[5], v[1], v[2], v[6], col, k);
    this.quad(v[0], v[4], v[7], v[3], col, k); this.quad(v[7], v[6], v[2], v[3], col, k); this.quad(v[0], v[1], v[5], v[4], col, k);
  }
  hip(cx, y, cz, w, d, h, col) {
    const x = w / 2, z = d / 2, lng = w >= d, r = Math.abs(w - d) / 2;
    const A = [cx - x, y, cz - z], B = [cx + x, y, cz - z], D = [cx + x, y, cz + z], E = [cx - x, y, cz + z];
    if (lng) { const p = [cx - r, y + h, cz], q = [cx + r, y + h, cz]; this.quad(E, D, q, p, col); this.quad(B, A, p, q, col); this.tri(D, B, q, col); this.tri(A, E, p, col); }
    else { const p = [cx, y + h, cz - r], q = [cx, y + h, cz + r]; this.quad(D, B, p, q, col); this.quad(A, E, q, p, col); this.tri(E, D, q, col); this.tri(B, A, p, col); }
  }
  cyl(cx, y0, cz, r0, r1, h, col, seg = 10, k = 1) {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * 6.28319, b = (i + 1) / seg * 6.28319, P = (t, r, y) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r];
      this.quad(P(b, r0, y0), P(a, r0, y0), P(a, r1, y0 + h), P(b, r1, y0 + h), col, k);
      this.tri(P(b, r1, y0 + h), P(a, r1, y0 + h), [cx, y0 + h, cz], col, k);
    }
  }
  beam(a, b, t, col, k = 1) { // iki nokta arası kiriş
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), L = dir.length(); dir.normalize();
    const s = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(t / 2);
    const u = new THREE.Vector3().crossVectors(s, dir).normalize().multiplyScalar(t / 2);
    const Q = (o, i, j) => { const v = o.clone().addScaledVector(s, i).addScaledVector(u, j); return [v.x, v.y, v.z]; };
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const m = c[i], n = c[(i + 1) % 4]; this.quad(Q(A, ...m), Q(A, ...n), Q(B, ...n), Q(B, ...m), col, k); }
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aU', f(this.u, 2)); g.setAttribute('aK', f(this.k, 1));
    return g;
  }
}

const u16 = b64 => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Uint16Array(a.buffer); };

export class World {
  constructor(map, scene, low) {
    this.map = map; this.scene = scene; this.low = low;
    this.uPow = { value: new Float32Array(13).fill(1) }; this.uTime = { value: 0 };
    this.powTarget = new Float32Array(13).fill(1);
    [this.x0, this.z0, this.x1, this.z1] = map.ext;
    this.st = map.step; this.nx = map.nx; this.nz = map.nz;
    const h = u16(map.h); this.H = new Float32Array(h.length); for (let i = 0; i < h.length; i++) this.H[i] = h[i] / 100;
    this.cells = new Map(); this.boxes = []; this.platforms = [];
  }
  /* ---- yükseklik & çarpışma ---- */
  terrain(x, z) {
    let i = (x - this.x0) / this.st, j = (z - this.z0) / this.st;
    i = clamp(i, 0, this.nx - 1.001); j = clamp(j, 0, this.nz - 1.001);
    const a = i | 0, b = j | 0, u = i - a, v = j - b, H = this.H, o = b * this.nx + a, h00 = H[o], h10 = H[o + 1], h01 = H[o + this.nx], h11 = H[o + this.nx + 1];
    return u + v < 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }
  normal(x, z, out = new THREE.Vector3()) { const e = 1.5; return out.set(this.terrain(x - e, z) - this.terrain(x + e, z), 2 * e, this.terrain(x, z - e) - this.terrain(x, z + e)).normalize(); }
  // ayağın altındaki en yüksek yüzey
  ground(x, z, y = 1e9) {
    let g = this.terrain(x, z);
    for (const p of this.platforms) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > p.R2) continue; const h = p.at(dx * p.c + dz * p.s, -dx * p.s + dz * p.c, y + .7); if (h > g && h <= y + .7) g = h; }
    return g;
  }
  key(i, j) { return i * 4096 + j; }
  addBox(x, z, w, d, r, y0, y1, o = {}) {
    const b = { x, z, hw: w / 2, hd: d / 2, c: Math.cos(r), s: Math.sin(r), r, y0, y1, ...o }; this.boxes.push(b);
    const R = Math.hypot(w, d) / 2 + 2, G = 30;
    for (let i = Math.floor((x - R) / G); i <= Math.floor((x + R) / G); i++) for (let j = Math.floor((z - R) / G); j <= Math.floor((z + R) / G); j++) {
      const k = this.key(i + 100, j + 100); (this.cells.get(k) || this.cells.set(k, []).get(k)).push(b);
    }
    return b;
  }
  near(x, z) { return this.cells.get(this.key(Math.floor(x / 30) + 100, Math.floor(z / 30) + 100)) || []; }
  // daireyi kutulardan dışarı iter; normal döner
  collide(p, r, y = p.y, hgt = 1.6) {
    let hit = null;
    for (const b of this.near(p.x, p.z)) {
      if (y > b.y1 - .3 || y + hgt < b.y0) continue;
      const dx = p.x - b.x, dz = p.z - b.z, u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c;
      const eu = Math.abs(u) - b.hw, ev = Math.abs(v) - b.hd; if (eu > r || ev > r) continue;
      let nu = 0, nv = 0, push = 0;
      if (eu > 0 && ev > 0) { const l = Math.hypot(eu, ev); if (l > r) continue; nu = eu / l * Math.sign(u); nv = ev / l * Math.sign(v); push = r - l; }
      else if (eu > ev) { nu = Math.sign(u) || 1; push = r - eu; } else { nv = Math.sign(v) || 1; push = r - ev; }
      const nx = nu * b.c - nv * b.s, nz = nu * b.s + nv * b.c; p.x += nx * push; p.z += nz * push; hit = { nx, nz, b };
    }
    const m = 25; if (p.x < this.x0 + m) p.x = this.x0 + m; if (p.x > this.x1 - m) p.x = this.x1 - m; if (p.z < this.z0 + m) p.z = this.z0 + m; if (p.z > this.z1 - m) p.z = this.z1 - m;
    return hit;
  }
  blocked(x, y, z) { // nokta bir binanın içinde mi
    for (const b of this.near(x, z)) { if (y > b.y1 || y < b.y0) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c + dz * b.s) < b.hw && Math.abs(-dx * b.s + dz * b.c) < b.hd) return b; }
    return null;
  }
  free(x, z, r = 2.5) { const p = { x, z, y: this.terrain(x, z) }; for (let i = 0; i < 12; i++) if (!this.collide(p, r)) break; return p; }
  los(a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3); for (let i = 1; i < n; i++) { const t = i / n, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), z = lerp(a.z, b.z, t); if (this.blocked(x, y, z) || this.terrain(x, z) > y) return false; } return true; }
  zoneAt(x, z) { let m = 1e9, k = -1; for (const b of this.map.buildings) { const d = (b[0] - x) ** 2 + (b[1] - z) ** 2; if (d < m) { m = d; k = b[7]; } } return m < 160 * 160 ? k : -1; }

  /* ---- ortak malzeme: tepe rengi + yordamsal cephe ---- */
  makeMats() {
    const uPow = this.uPow, inj = (m, facade) => {
      m.onBeforeCompile = s => {
        s.uniforms.uPow = uPow;
        s.vertexShader = 'attribute vec2 aU;attribute float aK;attribute vec4 aI;varying vec2 vU;varying float vK;flat varying vec4 vI;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=aU;vK=aK;vI=aI;');
        s.fragmentShader = `varying vec2 vU;varying float vK;flat varying vec4 vI;uniform float uPow[13];float gGlass=0.;vec3 gEm=vec3(0.);
float hs(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float bx(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}\n` + s.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
          float pw=uPow[int(vI.y+.5)];
          ${facade ? `if(vK<.5){
            float h=vU.y,u=vU.x,fl=floor(h/3.),fy=h-fl*3.,co=floor(u),cx=u-co,wh=fwidth(h)*.8+.008,wu=fwidth(u)*.8+.004;
            vec3 cream=vI.z>2.5?vec3(.74,.63,.47):vec3(.79,.76,.69);vec3 acc=vI.z<.5?vec3(.50,.17,.06):vI.z<1.5?vec3(.05,.19,.19):vI.z<2.5?vec3(.13,.15,.17):vec3(.50,.36,.22);
            cream*=.92+.1*hs(vec3(floor(u*.5),floor(h*.4),vI.x));
            vec3 c=cream;bool strip=mod(co,3.)==1.;
            if(strip&&h>3.)c=mix(c,acc,bx(cx,.12,.88,wu)*step(fl,vI.w-.5)*(1.-smoothstep(vI.w*3.-.35,vI.w*3.-.25,h)));
            c=mix(c,vec3(.075,.08,.085),step(3.,h)*bx(fy,-.02,.26,wh)*(strip?.25:1.));
            if(h<3.){vec2 q=vec2(u*3.2,h)*vec2(1.6,3.2);q.x+=floor(q.y)*.47;float b=hs(vec3(floor(q),3.));vec2 f=fract(q);c=mix(vec3(.30,.26,.20),mix(vec3(.50,.43,.33),vec3(.66,.58,.45),b),smoothstep(0.,.12,min(f.x,f.y)));}
            if(h>.2&&h<vI.w*3.){
              float w0=strip?.17:.27,w1=strip?.83:.73;float win=bx(cx,w0,w1,wu)*bx(fy,.85,2.42,wh);
              float fr=win*(1.-bx(cx,w0+.035,w1-.035,wu)*bx(fy,.95,2.32,wh)+bx(cx,.488,.512,wu));fr=clamp(fr,0.,1.);
              float id=hs(vec3(co*1.7,fl*3.1,vI.x*91.7)),lit=step(1.-mix(.012,.46,pw),id);
              vec3 tint=mix(vec3(1.,.62,.28),mix(vec3(1.,.83,.58),vec3(.62,.80,1.),step(.86,fract(id*37.))),fract(id*13.));
              float cur=.55+.45*step(.3,fract(cx*2.+id*7.))*smoothstep(.8,2.4,fy);
              c=mix(c,vec3(.035,.05,.06),win);c=mix(c,vec3(.10,.09,.085),fr*win);gGlass=win*(1.-fr);
              gEm=tint*lit*gGlass*cur*(.55+1.5*fract(id*71.))*(pw<.3&&lit>0.?.35:1.);
              float rail=bx(cx,w0-.02,w1+.02,wu)*bx(fy,.86,1.28,wh);if(h>3.)c=mix(c,vec3(.03),rail*.55*step(.5,fract(cx*18.)));
            }
            diffuseColor.rgb=c;
          }` : ''}
          if(vK>1.5&&vK<2.5){gEm=diffuseColor.rgb*pw*4.;}
          if(vK>2.5&&vK<3.5){gEm=diffuseColor.rgb*3.;}
          if(vK>3.5){vec2 q=vU*vec2(9.,5.);diffuseColor.rgb*=.8+.35*smoothstep(.0,.5,abs(fract(q.x)-.5));}`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,gGlass);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gEm;');
      }; return m;
    };
    this.matB = inj(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0 }), true);
    this.matP = inj(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .05, side: THREE.DoubleSide }), false);
    this.matP.customProgramCacheKey = () => 'P'; this.matB.customProgramCacheKey = () => 'B';
  }
  inst(geo, mat, list, shadow = true, far = 0) { // list: {x,y,z,ry,sx,sy,sz,col,i:[seed,zone,acc,floors]}; görüş dışı parçalar çizilmesin diye 260 m'lik karolara bölünür
    const cells = new Map(), o = new THREE.Object3D(); for (const t of list) { const k = list.length < 30 ? 0 : Math.floor(t.x / 260) * 1000 + Math.floor(t.z / 260); (cells.get(k) || cells.set(k, []).get(k)).push(t); } if (!list.length) cells.set(0, []);
    let first; for (const L of cells.values()) {
      const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index);
      const m = new THREE.InstancedMesh(g, mat, Math.max(1, L.length)), I = new Float32Array(L.length * 4 + 4); let cx = 0, cz = 0;
      L.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); o.scale.set(t.sx || 1, t.sy || t.sx || 1, t.sz || t.sx || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (t.col) m.setColorAt(i, t.col); I.set(t.i || [0, 12, 0, 5], i * 4); cx += t.x / L.length; cz += t.z / L.length; });
      m.count = L.length; g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; this.scene.add(m); first ||= m; if (far) (this.fars ||= []).push({ m, cx, cz, far });
    }
    return first;
  }
  single(geo, x, y, z, ry = 0, zone = 12, shadow = true) { return this.inst(geo, this.matP, [{ x, y, z, ry, i: [0, zone, 0, 0] }], shadow); }

  async build(progress) {
    const step = async (t, f) => { progress(t); await new Promise(r => setTimeout(r)); f(); };
    this.makeMats();
    await step('Arazi oturtuluyor', () => this.buildGround());
    await step('Yollar döşeniyor', () => this.buildRoads());
    await step('Bloklar dikiliyor', () => this.buildBlocks());
    await step('İnşaat kuruluyor', () => this.buildSites());
    await step('Ağaçlar ve lambalar', () => this.buildProps());
    await step('Ufuk çiziliyor', () => this.buildFar());
    this.buildGraph();
  }

  /* ---- zemin ---- */
  buildGround() {
    const { map, st, nx, nz } = this, S = (this.low ? 2048 : 4096) / (this.x1 - this.x0), cv = document.createElement('canvas');
    cv.width = Math.round((this.x1 - this.x0) * S); cv.height = Math.round((this.z1 - this.z0) * S); const g = cv.getContext('2d');
    const cl = map.cls, sm = document.createElement('canvas'); sm.width = cl.nx; sm.height = cl.nz; const sg = sm.getContext('2d'), id = sg.createImageData(cl.nx, cl.nz);
    const pal = [[142, 131, 96], [128, 74, 48], [186, 163, 124], [104, 110, 72]];
    for (let i = 0; i < cl.d.length; i++) { const c = pal[+cl.d[i]], v = .93 + rnd() * .14; for (let k = 0; k < 3; k++) id.data[i * 4 + k] = c[k] * v; id.data[i * 4 + 3] = 255; }
    sg.putImageData(id, 0, 0); g.imageSmoothingQuality = 'high'; g.filter = 'blur(3px)'; g.drawImage(sm, 0, 0, cv.width, cv.height); g.filter = 'none';
    g.setTransform(S, 0, 0, S, -this.x0 * S, -this.z0 * S);
    const rr = (b, w, d, c) => { g.save(); g.translate(b[0], b[1]); g.rotate(b[4]); g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2, -d / 2, w, d, 3); g.fill(); g.restore(); };
    for (const b of map.buildings) rr(b, b[2] + 20, b[3] + 22, '#a39a88');
    for (const b of map.buildings) rr(b, b[2] + 15, b[3] + 15, '#7d766b');
    for (const b of map.buildings) { rr(b, b[2] + 5.5, b[3] + 6, '#7c5238'); g.save(); g.translate(b[0], b[1]); g.rotate(b[4]); g.strokeStyle = '#d9d3c4'; g.lineWidth = .22; for (let x = -b[2] / 2; x < b[2] / 2; x += 2.6) { g.beginPath(); g.moveTo(x, b[3] / 2 + 3.6); g.lineTo(x, b[3] / 2 + 7.2); g.stroke(); } g.restore(); }
    for (const m of map.mosques) rr([m[0], m[1], 0, 0, 0], 44, 44, '#b3a992');
    for (const s of map.skeletons) rr(s, s[2] + 16, s[3] + 16, '#a88a62');
    rr([26, 35, 0, 0, .45], 92, 78, '#b59d74');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; this.groundCanvas = cv;
    // yol altını görsel olarak hafifçe oy
    const low = new Uint8Array(nx * nz);
    for (const [t, w, , p] of map.roads) for (let i = 1; i < p.length; i++) {
      const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.ceil(L / 2.5), R = w / 2 + (t === 'track' ? 0 : 1.6);
      for (let k = 0; k <= n; k++) { const x = lerp(p[i - 1][0], p[i][0], k / n), z = lerp(p[i - 1][1], p[i][1], k / n), a = (x - this.x0) / st, b = (z - this.z0) / st, q = Math.ceil(R / st) + 1; for (let ii = Math.max(0, (a | 0) - q); ii <= Math.min(nx - 1, (a | 0) + q); ii++) for (let jj = Math.max(0, (b | 0) - q); jj <= Math.min(nz - 1, (b | 0) + q); jj++) if (Math.hypot(ii - a, jj - b) * st < R + 1.5) low[jj * nx + ii] = 1; }
    }
    const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: .97 });
    mat.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = `varying vec3 vW;float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float fd=1.-smoothstep(30.,140.,length(vViewPosition)),n=ns(vW.xz*.09)*.5+ns(vW.xz*.6)*.3+ns(vW.xz*3.7)*.2*fd+ns(vW.xz*13.)*.12*fd;
        diffuseColor.rgb*=.62+.72*n;
        float sl=1.-normalize(cross(dFdx(vW),dFdy(vW))).y;sl=min(sl,2.-sl);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.47,.38)*(.55+.75*n),smoothstep(.10,.3,sl)*.8);`);
    };
    const K = 60;
    for (let bj = 0; bj < nz - 1; bj += K) for (let bi = 0; bi < nx - 1; bi += K) {
      const w = Math.min(K, nx - 1 - bi), h = Math.min(K, nz - 1 - bj), P = new Float32Array((w + 1) * (h + 1) * 3), N = new Float32Array(P.length), U = new Float32Array((w + 1) * (h + 1) * 2), I = []; let o = 0; const nv = new THREE.Vector3();
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++, o++) {
        const x = this.x0 + (bi + i) * st, z = this.z0 + (bj + j) * st, q = (bj + j) * nx + bi + i; P.set([x, this.H[q] - (low[q] ? .28 : 0), z], o * 3);
        this.normal(x, z, nv); N.set([nv.x, nv.y, nv.z], o * 3); U.set([(bi + i) / (nx - 1), 1 - (bj + j) / (nz - 1)], o * 2);
        if (i < w && j < h) I.push(o, o + w + 1, o + 1, o + 1, o + w + 1, o + w + 2);
      }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(N, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(U, 2)); ge.setIndex(I);
      const m = new THREE.Mesh(ge, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m);
    }
  }

  /* ---- yollar ---- */
  buildRoads() {
    const tex = (base, draw) => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 512); for (let i = 0; i < 5200; i++) { const v = rnd() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${rnd() * .07})`; g.fillRect(rnd() * 128, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 3); } draw(g); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const line = (g, x, w, a = .75) => { g.fillStyle = `rgba(232,226,208,${a})`; g.fillRect(x, 0, w, 512); };
    const T = {
      main: tex('#45464a', g => { line(g, 5, 2); line(g, 121, 2); g.fillStyle = 'rgba(236,230,212,.8)'; g.fillRect(63, 0, 2.5, 150); g.fillRect(63, 256, 2.5, 150); }),
      res: tex('#5a5856', g => { g.fillStyle = 'rgba(150,120,85,.22)'; g.fillRect(0, 0, 12, 512); g.fillRect(116, 0, 12, 512); }),
      dirt: tex('#a07e58', g => { g.fillStyle = 'rgba(70,48,30,.3)'; g.fillRect(28, 0, 16, 512); g.fillRect(84, 0, 16, 512); }),
      walk: tex('#a9a294', g => { g.strokeStyle = 'rgba(60,55,48,.35)'; for (let y = 0; y < 512; y += 22) g.strokeRect(0, y, 64, 22), g.strokeRect(64, y + 11, 64, 22); }),
      bike: tex('#56708f', g => { line(g, 4, 5); line(g, 119, 5); g.fillStyle = 'rgba(240,240,240,.8)'; g.fillRect(60, 40, 8, 60); g.beginPath(); g.moveTo(44, 100); g.lineTo(84, 100); g.lineTo(64, 140); g.fill(); })
    };
    const acc = {}; for (const k in T) acc[k] = { p: [], u: [], i: [] };
    const ribbon = (a, pts, o0, o1, y, rep) => {
      const n = 3, base = a.p.length / 3; let d = 0;
      pts.forEach((p, i) => {
        if (i) d += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
        for (let k = 0; k <= n; k++) { const o = lerp(o0, o1, k / n), x = p.x + p.nx * o, z = p.z + p.nz * o; a.p.push(x, this.terrain(x, z) + y, z); a.u.push(k / n, d / rep); }
        if (i) for (let k = 0; k < n; k++) { const q = base + i * (n + 1) + k, r = q - n - 1; a.i.push(r, r + 1, q, r + 1, q + 1, q); }
      });
    };
    this.roadPts = [];
    map: for (const [ri, [t, w, one, raw]] of this.map.roads.entries()) {
      const p = []; const inn = q => q[0] > this.x0 + 3 && q[0] < this.x1 - 3 && q[1] > this.z0 + 3 && q[1] < this.z1 - 3;
      const seg = [[]];
      for (let i = 1; i < raw.length; i++) { const L = Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]), n = Math.max(1, Math.ceil(L / 3)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const q = [lerp(raw[i - 1][0], raw[i][0], k / n), lerp(raw[i - 1][1], raw[i][1], k / n)]; if (inn(q)) seg.at(-1).push(q); else if (seg.at(-1).length) seg.push([]); } }
      for (let s of seg) {
        if (s.length < 2) continue;
        for (let k = 0; k < 2; k++) s = s.map((q, i) => i && i < s.length - 1 ? [(s[i - 1][0] + 2 * q[0] + s[i + 1][0]) / 4, (s[i - 1][1] + 2 * q[1] + s[i + 1][1]) / 4] : q);
        const P = s.map((q, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { x: q[0], z: q[1], nx: -dz / l, nz: dx / l, dx: dx / l, dz: dz / l }; });
        const kind = t.startsWith('tertiary') ? 'main' : t === 'residential' ? 'res' : 'dirt', j = (ri % 5) * .008;
        ribbon(acc[kind], P, -w / 2, w / 2, (kind === 'main' ? .11 : kind === 'res' ? .07 : .03) + j, kind === 'main' ? 12 : 14);
        if (kind !== 'dirt') { ribbon(acc.walk, P, w / 2, w / 2 + 2.1, .02, 9); ribbon(acc.walk, P, -w / 2 - 2.1, -w / 2, .02, 9); }
        if (t === 'tertiary') ribbon(acc.bike, P, w / 2 + 2.1, w / 2 + 4.1, .045, 22);
        if (P.length > 6) this.roadPts.push({ t, w, one, P, kind });
      }
    }
    for (const k in acc) {
      const a = acc[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); g.setIndex(a.i); g.computeVertexNormals();
      const N = g.attributes.normal; if (N.getY(0) < 0) { for (let i = 0; i < a.i.length; i += 3) [a.i[i], a.i[i + 1]] = [a.i[i + 1], a.i[i]]; g.setIndex(a.i); g.computeVertexNormals(); }
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: T[k], roughness: k === 'main' ? .62 : .9, polygonOffset: true, polygonOffsetFactor: k === 'main' ? -4 : k === 'res' ? -3 : -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); m.receiveShadow = true; this.scene.add(m);
    }
  }

  /* ---- TOKİ blokları ---- */
  blockGeo(w, d, fl, kind) {
    const g = new GB(), H = fl * 3, cr = C('#d8d2c4'), dk = C('#34373a'), tile = C('#a9532f'), rail = C('#2a2c2e'), con = C('#c9c1b1'), sol = C('#16233a'), white = C('#e6e6e2');
    if (kind === 2) { // okul
      const X = w / 2, Z = d / 2; let o = 0; for (const [a, b, c, e] of [[-X, Z, X, Z], [X, Z, X, -Z], [X, -Z, -X, -Z], [-X, -Z, -X, Z]]) { const L = Math.hypot(c - a, e - b), n = Math.round(L / 3.4); g.wall(a, b, c, e, -4, H, cr, 0, n, o); o += 60; }
      g.box(0, H + .2, 0, w + 1.6, .5, d + 1.6, dk); g.hip(0, H + .4, 0, w + 1.4, d + 1.4, 3, tile); return g.build();
    }
    const ww = w * .40, cw = w - 2 * ww, rc = Math.min(2.6, d * .16); let o = 0;
    const W = (a, b, c, e) => { const n = Math.max(1, Math.round(Math.hypot(c - a, e - b) / 3.1)); g.wall(a, b, c, e, -4, H, cr, 0, n, o); o += 30; };
    for (const s of [-1, 1]) {
      const a = s < 0 ? -w / 2 : cw / 2, b = a + ww; W(a, d / 2, b, d / 2); W(b, d / 2, b, -d / 2); W(b, -d / 2, a, -d / 2); W(a, -d / 2, a, d / 2);
      const cx = (a + b) / 2; g.box(cx, H + .22, 0, ww + 1.7, .5, d + 1.7, dk); g.hip(cx, H + .45, 0, ww + 1.5, d + 1.5, 2.7, tile);
      g.hip(cx, H + .47, d * .22, ww * .62, d * .72, 2.9, tile); g.hip(cx, H + .47, -d * .22, ww * .62, d * .72, 2.9, tile);
      g.box(cx + 1.8, H + 2.9, -d * .2, 1, 2, .8, con); g.box(cx - 2.2, H + 2.7, d * .12, .8, 1.8, .8, con);
      for (const zz of [1.2, 4]) { const y = H + 2.7, z = d * .16 + zz; g.quad([cx - 3, y - .5, z + 1.6], [cx - .4, y - .5, z + 1.6], [cx - .4, y + .7, z], [cx - 3, y + .7, z], sol); g.box(cx - 1.7, y + .85, z - .2, 2.4, .55, .55, white); }
    }
    g.wall(-cw / 2, d / 2 - rc, cw / 2, d / 2 - rc, -4, H, cr, 0, 1, 301); g.wall(cw / 2, -d / 2 + rc, -cw / 2, -d / 2 + rc, -4, H, cr, 0, 1, 331);
    g.box(0, H + .15, 0, cw + .4, .4, d - 2 * rc + 1, dk); g.hip(0, H + .3, 0, cw + 4, d - 2 * rc + .8, 1.7, tile);
    for (let f = 1; f < fl; f++) for (const s of [-1, 1]) { // girintideki ve yan balkonlar
      const z = s * (d / 2 - rc / 2 + .45); g.box(0, f * 3 + .02, z, cw, .22, rc + .9, con); g.box(0, f * 3 + .62, s * (d / 2 + .42), cw, .95, .07, rail);
      if (kind === 0) for (const q of [-1, 1]) { const x = q * (cw / 2 + ww * .5); g.box(x, f * 3 + .02, s * (d / 2 + .55), 2.7, .2, 1.1, con); g.box(x, f * 3 + .58, s * (d / 2 + 1.06), 2.7, .9, .06, f % 2 ? rail : white); }
    }
    for (const s of [-1, 1]) { g.box(0, 1.2, s * (d / 2 - rc + .6), cw * .7, 2.4, 1, dk); g.box(0, 2.6, s * (d / 2 + .3), cw + 1, .25, 2.4, con); g.box(0, 2.42, s * (d / 2 + .6), .5, .08, .5, C('#ffcf8a'), 2); }
    return g.build();
  }
  buildBlocks() {
    const groups = {};
    this.map.buildings.forEach((b, i) => { const k = b[6] + '_' + b[5]; (groups[k] ||= []).push(b); b.y = this.terrain(b[0], b[1]); this.addBox(b[0], b[1], b[2] + .6, b[3] + .6, b[4], b.y - 4, b.y + b[5] * 3 + 2, { roof: 1 }); });
    for (const k in groups) {
      const [kind, fl] = k.split('_').map(Number), W = [27, 34, 50][kind], D = [18.5, 13, 16][kind], g = this.blockGeo(W, D, fl, kind);
      this.inst(g, this.matB, groups[k].map(b => ({ x: b[0], y: b.y, z: b[1], ry: -b[4], sx: b[2] / W, sy: 1, sz: b[3] / D, i: [rnd(), b[7], b[7] === 5 || b[7] === 6 ? 3 : Math.floor(rnd() * 3), fl] })));
    }
    // camiler: koyu kubbe, kuşaklı taş duvar, tek minare (Street View / yer fotoğrafı)
    const st = C('#cfc8b8'), dk = C('#5b5f63'), dm = C('#4a525a'), g = new GB();
    for (let y = 0; y < 8; y++) g.box(0, y + .5, 0, 20, 1, 20, y % 2 ? st : dk); g.cyl(0, 8, 0, 8.6, 8.6, 2.4, st, 24);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 1.5708, b = (i + 1) / 7 * 1.5708; g.cyl(0, 10.4 + Math.sin(a) * 8.4, 0, Math.cos(a) * 8.6, Math.cos(b) * 8.6 + .01, (Math.sin(b) - Math.sin(a)) * 8.4, dm, 24); }
    for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { g.cyl(x, 8, z, 2.2, 2, 1.4, st, 10); g.cyl(x, 9.4, z, 2, .1, 1.8, dm, 10); }
    for (const x of [-7, 0, 7]) g.box(x, 3.2, 10.05, 2.2, 4, .2, C('#ffd79a'), 2);
    g.cyl(13, 0, 8, 1.7, 1.5, 22, st, 12); g.cyl(13, 22, 8, 2.5, 2.5, 1.1, C('#e8dcc0'), 12, 2); g.cyl(13, 23, 8, 1.2, 1.1, 7, st, 12); g.cyl(13, 30, 8, 1.5, .02, 7, dm, 12);
    const ge = g.build(); for (const [x, z] of this.map.mosques) { const y = this.terrain(x, z); this.single(ge, x, y, z, 0, 9); this.addBox(x, z, 20.5, 20.5, 0, y - 2, y + 10); this.addBox(x + 13, z + 8, 3.4, 3.4, 0, y - 2, y + 30); }
    // halkadaki su deposu: altı gözlü beyaz çatı
    const r = new GB(), wt = C('#e9e9e4'), sm = C('#5e6468'); r.box(0, 0, 0, 66, 7.4, 52, C('#b9b5aa')); for (const i of [-1, 0, 1]) for (const j of [-.5, .5]) r.box(i * 21.6, 3.75, j * 25.4, 20.8, .3, 24.6, wt); for (const x of [-10, 12]) r.box(x, 4.2, 9, 2, .8, 2, sm);
    const y = this.terrain(26, 35); this.single(r.build(), 26, y, 35, -.45, 0); this.addBox(26, 35, 66, 52, .45, y - 3, y + 3.9); this.platform(26, 35, 66, 52, .45, (u, v) => Math.abs(u) < 33 && Math.abs(v) < 26 ? y + 3.9 : -1e9);
  }
  platform(x, z, w, d, r, at) { this.platforms.push({ x, z, c: Math.cos(r), s: Math.sin(r), R2: (Math.hypot(w, d) / 2 + 4) ** 2, at }); }

  /* ---- şantiye ---- */
  buildSites() {
    const slabs = [], cols = [], cc = C('#a39d92'), one = new GB(); one.box(0, .5, 0, 1, 1, 1, C('#ffffff')); const G = one.build();
    this.tower = null;
    for (const [x, z, w, d, r, fl] of this.map.skeletons) {
      const y = this.terrain(x, z), climb = x === 319, h = climb ? 3.4 : 3, F = climb ? 8 : fl, co = Math.cos(r), si = Math.sin(r), put = (u, v, yy, a, b, c, L, col = cc) => L.push({ x: x + u * co - v * si, y: yy, z: z + u * si + v * co, ry: -r, sx: a, sy: b, sz: c, col });
      for (let f = 0; f <= F; f++) put(0, 0, y + f * h - .28, w, .28, d, slabs, f % 2 ? cc : C('#b3ab9c'));
      const nu = Math.round(w / 6), nv = Math.max(1, Math.round(d / 6));
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (!climb || i % 2 === 0 || j === 0) put(-w / 2 + .4 + i * (w - .8) / nu, -d / 2 + .4 + j * (d - .8) / nv, y - 3, .5, F * h + 3 + (F < 6 ? 1.3 : 0), .5, cols); }
      if (!climb) this.addBox(x, z, w, d, r, y - 3, y + F * h, {});
      else {
        const dw = 3.4, T = this.tower = { x, z, y, w, d, r, h, F, co, si, world: (u, v, f) => new THREE.Vector3(x + u * co - v * si, y + f * h, z + u * si + v * co) };
        const wood = C('#9a6f3f'), g = new GB();
        for (let f = 0; f < F; f++) { const dir = f % 2 ? -1 : 1, a = -w / 2 * dir, b = w / 2 * dir, y0 = f * h, y1 = (f + 1) * h, v0 = d / 2, v1 = d / 2 + dw; const q = dir > 0 ? [[a, y0, v1], [b, y1, v1], [b, y1, v0], [a, y0, v0]] : [[b, y1, v1], [a, y0, v1], [a, y0, v0], [b, y1, v0]]; g.quad(...q, wood); for (let k = 0; k < 8; k++) { const t = k / 7; g.beam([lerp(a, b, t), lerp(y0, y1, t), v1], [lerp(a, b, t), lerp(y0, y1, t) + 1.1, v1], .08, C('#d6a62c')); } g.beam([a, y0 + 1.1, v1], [b, y1 + 1.1, v1], .1, C('#d6a62c')); g.box(0, y0 + 2.8, d / 2 - 1, .3, .12, .3, C('#ffd9a0'), 3); g.box(-w * .3, y0 + 2.8, -d / 4, .3, .12, .3, C('#ffd9a0'), 3); }
        this.single(g.build(), x, y, z, -r);
        this.platform(x, z, w + 4, d + 8, r, (u, v, top) => {
          let best = -1e9; if (Math.abs(u) > w / 2 + .3) return best;
          if (Math.abs(v) <= d / 2 + .1) { const f = Math.min(F, Math.floor((top - y) / h)); if (f >= 0) best = y + f * h; }
          if (v > d / 2 - .2 && v < d / 2 + dw) for (let f = 0; f < F; f++) { const t = clamp(((f % 2 ? -u : u) + w / 2) / w), q = y + (f + t) * h; if (q <= top && q > best) best = q; }
          return best;
        });
      }
    }
    this.inst(G, this.matP, slabs); this.inst(G, this.matP, cols);
    // kule vinçler
    const cr = new GB(), yl = C('#d99a1f'), H = 46; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cr.beam([a, 0, b], [a, H, b], .22, yl);
    for (let y = 0; y < H; y += 2.6) { const s = (y / 2.6) % 2 ? 1 : -1; cr.beam([-1, y, s], [1, y + 2.6, s], .12, yl); cr.beam([s, y, -1], [s, y + 2.6, 1], .12, yl); }
    cr.box(0, H + 1.3, 0, 2.6, 2.6, 2.6, C('#e8e2d2')); cr.beam([-14, H + 3, 0], [44, H + 3, 0], .5, yl); cr.beam([-14, H + 3, 0], [0, H + 9, 0], .2, yl); cr.beam([44, H + 3, 0], [0, H + 9, 0], .16, yl); cr.beam([0, H, 0], [0, H + 9, 0], .5, yl); cr.box(-12, H + 1.8, 0, 3, 2.6, 2, C('#8b8a86')); cr.beam([30, H + 3, 0], [30, H - 14, 0], .07, C('#222')); cr.box(44, H + 3.4, 0, .5, .5, .5, C('#ff2a1a'), 3); cr.box(0, H + 9.4, 0, .5, .5, .5, C('#ff2a1a'), 3);
    const cg = cr.build(); this.inst(cg, this.matP, [[296, -186, .9], [-120, -360, 2.2], [250, -275, 4], [-650, -95, 5.3], [45, -350, 3], [-690, 150, .4]].map(([x, z, ry]) => { const p = this.free(x, z, 3); this.addBox(p.x, p.z, 2.6, 2.6, 0, p.y, p.y + 46); return { x: p.x, y: p.y, z: p.z, ry }; }));
    // şantiye kulübeleri, hangarlar
    const sh = new GB(); sh.box(0, 1.6, 0, 12, 3.2, 30, C('#cfcdc4')); sh.hip(0, 3.2, 0, 13, 31, 1.6, C('#e2e2dd')); const sr = new GB(); sr.box(0, 1.5, 0, 10, 3, 26, C('#c7bfae')); sr.hip(0, 3, 0, 11, 27, 1.7, C('#7d2e2a'));
    const A = [], B = []; for (const [x, z, r, k] of [[-535, -129, 1.45, 0], [-514, -124, 1.45, 0], [-491, -122, 1.45, 1], [-471, -115, 1.5, 1], [489, -169, -1.1, 0], [519, -225, -1.1, 0], [548, -372, .35, 1], [-502, -697, 0, 0], [-502, -640, 0, 1], [1180, -100, .35, 1], [1196, -106, .35, 0]]) { const y = this.terrain(x, z), ry = k === 0 && r > 1 ? 0 : r < 0 ? r : k && r > 1 ? 0 : -r; (k ? B : A).push({ x, y, z, ry }); this.addBox(x, z, 13, 31, -ry, y - 2, y + 4); }
    this.inst(sh.build(), this.matP, A); this.inst(sr.build(), this.matP, B);
    // moloz ve taş yığınları
    const rk = new THREE.DodecahedronGeometry(1, 0), RG = new GB(), pp = rk.attributes.position; for (let i = 0; i < pp.count; i += 3) { const v = k => [pp.getX(i + k) * (1), pp.getY(i + k) * .7, pp.getZ(i + k)]; RG.tri(v(0), v(1), v(2), C('#ffffff')); }
    const R = []; for (let i = 0; i < 1500; i++) { const x = lerp(this.x0 + 30, this.x1 - 30, rnd()), z = lerp(this.z0 + 30, this.z1 - 30, rnd()), c = this.cls(x, z); if (c === 1 || this.onRoad(x, z, 4) || this.near(x, z).length) continue; const s = .3 + rnd() ** 3 * 2.2; R.push({ x, y: this.terrain(x, z) - .1, z, ry: rnd() * 6, rx: rnd(), sx: s, col: C(rnd() < .5 ? '#b9ad94' : '#9c8c74') }); }
    this.inst(RG.build(), this.matP, R, false);
  }
  cls(x, z) { const c = this.map.cls, i = clamp(Math.floor((x - this.x0) / c.step), 0, c.nx - 1), j = clamp(Math.floor((z - this.z0) / c.step), 0, c.nz - 1); return +c.d[j * c.nx + i]; }
  onRoad(x, z, m = 0) {
    if (!this.rg) { this.rg = new Map(); for (const r of this.roadPts) for (const p of r.P) { const k = this.key(Math.floor(p.x / 12) + 200, Math.floor(p.z / 12) + 200); (this.rg.get(k) || this.rg.set(k, []).get(k)).push([p.x, p.z, r.w / 2, r.kind]); } }
    const a = Math.floor(x / 12) + 200, b = Math.floor(z / 12) + 200;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of this.rg.get(this.key(a + i, b + j)) || []) if (Math.hypot(p[0] - x, p[1] - z) < p[2] + m) return p[3];
    return null;
  }

  /* ---- ağaç, lamba, araba, park ---- */
  buildProps() {
    const { map } = this, g1 = new GB(), g2 = new GB(), g3 = new GB(), br = C('#5b4330');
    g1.cyl(0, 0, 0, .22, .16, 1.6, br, 6); const blob = (g, x, y, z, r, c) => { const ic = new THREE.IcosahedronGeometry(r, 1).attributes.position; for (let i = 0; i < ic.count; i += 3) { const v = k => { const a = ic.getX(i + k), b = ic.getY(i + k), d = ic.getZ(i + k), n = 1 + .22 * Math.sin(a * 7 + d * 5 + b * 9); return [x + a * n, y + b * .8 * n, z + d * n]; }; g.tri(v(0), v(1), v(2), c); } };
    blob(g1, 0, 2.5, 0, 1.6, C('#6f7a4c')); blob(g1, .8, 2.9, .3, 1, C('#7d885a'));
    g2.cyl(0, 0, 0, .2, .14, 1.4, br, 6); for (let i = 0; i < 4; i++) g2.cyl(0, 1 + i * 1.35, 0, 1.9 - i * .4, .15, 2.1, C(i % 2 ? '#2f4a35' : '#36543b'), 8);
    g3.cyl(0, 0, 0, .09, .06, 2.4, br, 5); blob(g3, 0, 3, 0, .95, C('#8f8a3f'));
    const T1 = [], T2 = [], T3 = [];
    for (let x = this.x0 + 30; x < this.x1 - 30; x += 7.5) for (let z = this.z0 + 30; z < this.z1 - 30; z += 7.5) {
      const in1 = this.cls(x, z) === 1, zone = (x > -820 && x < -640 && z > 175 && z < 330 && z > .75 * x + 720) || (x > -440 && x < -200 && z > 350 && z < 560 && z > .8 * x + 690) || (x > 670 && x < 870 && z < -330 && z > -570) || (x > 1130 && z > 150 && z < 420);
      if (!(in1 || zone) || rnd() < .18 || this.onRoad(x, z, 5) || this.near(x, z).some(b => Math.hypot(b.x - x, b.z - z) < 28)) continue; T1.push({ x: x + rnd(), y: this.terrain(x, z) - .1, z: z + rnd(), ry: rnd() * 6, sx: .8 + rnd() * .5 });
    }
    const cars = [], carC = ['#e8e8e6', '#e8e8e6', '#b8bcc0', '#2c3036', '#8d1f1c', '#27466e', '#6e7276', '#d9d4c8'].map(C);
    const bench = [], play = [];
    for (const b of map.buildings) {
      const co = Math.cos(b[4]), si = Math.sin(b[4]), P = (u, v) => [b[0] + u * co - v * si, b[1] + u * si + v * co];
      for (let u = -b[2] / 2 + 1.3; u < b[2] / 2; u += 2.6) if (rnd() < .4) { const [x, z] = P(u, b[3] / 2 + 5.4); if (this.onRoad(x, z, 1.5) || this.blocked(x, this.terrain(x, z) + 1, z)) continue; cars.push({ x, y: this.terrain(x, z), z, ry: -b[4] + Math.PI / 2 * (rnd() < .5 ? 1 : -1), col: carC[rnd() * carC.length | 0], i: [0, 12, 0, 0] }); }
      for (let k = 0; k < 3; k++) { const [x, z] = P((rnd() - .5) * (b[2] + 8), (rnd() < .5 ? -1 : 1) * (b[3] / 2 + 2.6)); if (!this.onRoad(x, z, 1) && !this.blocked(x, this.terrain(x, z) + 1, z)) (rnd() < .45 ? T2 : T3).push({ x, y: this.terrain(x, z), z, ry: rnd() * 6, sx: .7 + rnd() * .6 }); }
    }
    // sokak lambaları
    const L = [], pool = []; let zoneOf = (x, z) => { const k = this.zoneAt(x, z); return k < 0 ? 10 : k; };
    for (const r of this.roadPts) { if (r.kind === 'dirt') continue; const sp = r.t === 'tertiary' ? 13 : 12; for (let i = 6; i < r.P.length; i += sp) { const p = r.P[i], s = r.t === 'tertiary' ? -1 : 1, o = r.w / 2 + 1, x = p.x + p.nx * o * s, z = p.z + p.nz * o * s; if (this.onRoad(x, z, -.2) || this.blocked(x, this.terrain(x, z) + 1, z)) continue; const zi = zoneOf(x, z), y = this.terrain(x, z), dx = -p.nx * s, dz = -p.nz * s; L.push({ x, y, z, ry: Math.atan2(-dz, dx), i: [rnd(), zi, 0, 0] }); pool.push({ x: x + dx * 2.6, z: z + dz * 2.6, zi }); if (r.t === 'tertiary' && i % 2 === 0) { const q = r.w / 2 + 5.2, a = p.x + p.nx * q, b = p.z + p.nz * q; if (!this.onRoad(a, b, 1) && !this.blocked(a, this.terrain(a, b) + 1, b)) T3.push({ x: a, y: this.terrain(a, b), z: b, ry: rnd() * 6, sx: 1 + rnd() * .5 }); } } }
    const lg = new GB(), gr = C('#8d9296'); lg.cyl(0, 0, 0, .13, .08, 7.6, gr, 6); lg.beam([0, 7.5, 0], [1.4, 8.3, 0], .1, gr); lg.beam([1.4, 8.3, 0], [2.7, 8.4, 0], .1, gr); lg.box(2.9, 8.36, 0, .95, .14, .34, gr); lg.box(2.9, 8.26, 0, .8, .07, .28, C('#ffd8a0'), 2);
    this.inst(lg.build(), this.matP, L); this.lamps = pool;
    const pg = new THREE.PlaneGeometry(24, 24, 4, 4); pg.rotateX(-Math.PI / 2); const cx = document.createElement('canvas'); cx.width = cx.height = 128; const q = cx.getContext('2d'), gd = q.createRadialGradient(64, 64, 0, 64, 64, 64); gd.addColorStop(0, 'rgba(255,205,140,.85)'); gd.addColorStop(.4, 'rgba(255,180,105,.32)'); gd.addColorStop(1, 'rgba(255,160,80,0)'); q.fillStyle = gd; q.fillRect(0, 0, 128, 128);
    const pm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cx), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, fog: true });
    pm.onBeforeCompile = s => { s.uniforms.uPow = this.uPow; s.vertexShader = 'attribute vec4 aI;varying float vP;uniform float uPow[13];\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=uPow[int(aI.y+.5)];'); s.fragmentShader = 'varying float vP;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vP*.62;'); };
    const nrm = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler(), qt = new THREE.Quaternion();
    this.pools = this.inst(pg, pm, pool.map(p => { this.normal(p.x, p.z, nrm); e.setFromQuaternion(qt.setFromUnitVectors(up, nrm)); return { x: p.x, y: this.terrain(p.x, p.z) + .3, z: p.z, rx: e.x, ry: e.y, rz: e.z, i: [0, p.zi, 0, 0] }; }), false); this.scene.children.forEach(m => { if (m.material === pm) { m.receiveShadow = false; m.renderOrder = 3; } });
    this.inst(g1.build(), this.matP, T1, !this.low, 950); this.inst(g2.build(), this.matP, T2, true, 700); this.inst(g3.build(), this.matP, T3, true, 600);
    const c = new GB(), w = C('#ffffff'), bl = C('#101418'), gl = C('#1b252b'); c.box(0, .62, 0, 4.1, .62, 1.72, w); c.box(-.15, 1.13, 0, 2.2, .5, 1.5, gl); c.box(-.15, 1.4, 0, 1.9, .08, 1.42, w); for (const x of [-1.25, 1.25]) for (const z of [-.8, .8]) { c.box(x, .33, z, .66, .66, .2, bl); } c.box(2.06, .68, .55, .05, .16, .34, C('#dfe6ea')); c.box(2.06, .68, -.55, .05, .16, .34, C('#dfe6ea')); c.box(-2.06, .72, .6, .05, .14, .3, C('#8a1510')); c.box(-2.06, .72, -.6, .05, .14, .3, C('#8a1510'));
    this.carGeo = c.build(); this.inst(this.carGeo, this.matP, cars, true, 700); for (const k of cars) this.addBox(k.x, k.z, 4.1, 1.8, -k.ry, k.y - 1, k.y + 1.4, { car: 1 });
    // oyun parkları (uydudan) ve mahalle tabelası
    const pk = new GB(); pk.box(0, .05, 0, 14, .1, 12, C('#b5532c')); pk.box(-3, 1.6, 0, 2, .15, 2, C('#e2b13c')); for (const a of [-1, 1]) for (const b of [-1, 1]) pk.beam([-3 + a, 0, b], [-3 + a, 3.4, b], .12, C('#2d7f86')); pk.hip(-3, 3.4, 0, 2.6, 2.6, 1.2, C('#c23b2a')); pk.quad([-2, 1.6, -.5], [1.2, .2, -.5], [1.2, .2, .5], [-2, 1.6, .5], C('#e2b13c')); pk.beam([3, 0, -3], [3, 2.6, -2], .1, C('#2d7f86')); pk.beam([3, 0, 3], [3, 2.6, 2], .1, C('#2d7f86')); pk.beam([3, 2.6, -2], [3, 2.6, 2], .1, C('#2d7f86')); pk.box(3, .6, -.8, .5, .06, .5, bl); pk.box(3, .6, .9, .5, .06, .5, bl);
    this.inst(pk.build(), this.matP, [[172, 180], [-450, -335], [518, -565], [16, 345], [-136, 215]].map(([x, z]) => { const p = this.free(x, z, 7); return { x: p.x, y: p.y, z: p.z, ry: .4 }; }));
    const sg = document.createElement('canvas'); sg.width = 1024; sg.height = 192; const s = sg.getContext('2d'); s.fillStyle = '#d6cfbf'; s.fillRect(0, 0, 1024, 192); s.fillStyle = '#21407a'; s.font = '900 128px "Saira Condensed",Arial'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText('GÜNEYŞEHİR', 512, 102); const tx = new THREE.CanvasTexture(sg); tx.colorSpace = THREE.SRGBColorSpace;
    const sgn = new THREE.Mesh(new THREE.BoxGeometry(18, 3.2, .7), new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .22 })), p = this.free(1118, -508, 6); sgn.position.set(p.x, p.y + 1.7, p.z); sgn.rotation.y = .75; sgn.castShadow = true; this.scene.add(sgn); this.addBox(p.x, p.z, 18, 1, -.75, p.y - 1, p.y + 3.3); this.sign = p;
    // yüksek gerilim hattı (doğu, Street View'da görünüyor)
    const py = new GB(), mt = C('#777d82'); for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) py.beam([a, 0, b], [a * .2, 26, b * .2], .2, mt); for (let y = 0; y < 24; y += 4) { const k = 2 - y * .07; py.beam([-k, y, -k], [k - .25, y + 4, -k + .25], .1, mt); py.beam([-k, y, k], [k - .25, y + 4, k - .25], .1, mt); } for (const y of [18, 21.5, 25]) py.beam([-5, y, 0], [5, y, 0], .22, mt);
    const Py = [[1290, -840], [1395, -610], [1500, -380], [1590, -150], [1600, 90]].map(([x, z]) => ({ x, z, y: this.terrain(x, z), ry: -.4 })); this.inst(py.build(), this.matP, Py);
    const wp = []; for (let i = 1; i < Py.length; i++) for (const y of [18, 21.5, 25]) for (const s of [-5, 5]) { const a = Py[i - 1], b = Py[i]; for (let k = 0; k < 12; k++) for (const t of [k / 12, (k + 1) / 12]) wp.push(lerp(a.x, b.x, t) + s * .9, lerp(a.y, b.y, t) + y - Math.sin(t * Math.PI) * 5, lerp(a.z, b.z, t) + s * .4); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); this.scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2a2d30', transparent: true, opacity: .7 })));
  }

  /* ---- ufuk ---- */
  buildFar() {
    const f = this.map.far, h = u16(f.h), g = new THREE.PlaneGeometry(1, 1, f.nx - 1, f.nz - 1), P = g.attributes.position, col = new Float32Array(P.count * 3), a = C('#8a7a58'), b = C('#6d4a34'), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const ix = i % f.nx, iz = i / f.nx | 0, x = f.x + ix * f.step, z = f.z + iz * f.step; const m = Math.min(x - this.x0, this.x1 - x, z - this.z0, this.z1 - z); let y = h[i] / 100 + f.base - this.map.base; if (m > 0) y -= Math.min(30, m * .5); P.setXYZ(i, x, y - .5, z); c.copy(a).lerp(b, .5 + .5 * Math.sin(x * .013) * Math.cos(z * .017)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); this.scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
    const fh = (x, z) => { const i = clamp(Math.round((x - f.x) / f.step), 0, f.nx - 1), j = clamp(Math.round((z - f.z) / f.step), 0, f.nz - 1); return h[j * f.nx + i] / 100 + f.base - this.map.base; };
    const v = new GB(); v.box(0, 1.6, 0, 1, 5, 1, C('#b8ab95')); v.box(.1, 2.6, .505, .25, 1, .02, C('#ffc070'), 3); v.box(-.505, 2.4, .1, .02, 1, .2, C('#ffc070'), 3);
    this.inst(v.build(), this.matP, this.map.villages.map(q => ({ x: q[0], y: fh(q[0], q[1]), z: q[1], sx: q[2], sy: 1, sz: q[3] })), false);
    this.uSky = { t: { value: 0 }, top: { value: C('#0d1f33') }, hor: { value: C('#c26a3c') }, sun: { value: new THREE.Vector3(-1, .02, .2) }, star: { value: 0 } };
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(4200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...this.uSky }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun;uniform float star,t;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,normalize(sun)),0.);vec3 c=mix(hor,top,pow(y,.42));c+=hor*pow(s,5.)*.7*(1.-y)+vec3(1.,.72,.42)*pow(s,900.)*6.*(1.-star*.8)+vec3(1.,.8,.55)*pow(s,40.)*.25*(1.-star);
      vec3 cp=v/(v.y+.25)*2.2+vec3(t*.01,0.,0.);float cl=n(cp*1.3)*.6+n(cp*3.1)*.4;c=mix(c,hor*1.15+.02,smoothstep(.52,.85,cl)*.45*smoothstep(.0,.18,v.y));
      vec3 q=v*190.,g=floor(q);float r=h(g+3.);float st=step(.9925,r)*smoothstep(.42,.0,length(fract(q)-.5))*(.6+.4*sin(t*2.+r*900.));c+=vec3(.85,.92,1.)*st*star*1.6*smoothstep(.02,.3,v.y);
      vec3 md=normalize(vec3(.45,.55,-.7));float m=dot(v,md);c+=vec3(.95,.95,.85)*smoothstep(.99955,.99968,m)*star*1.8+vec3(.35,.45,.55)*pow(max(m,0.),260.)*star*.35;
      c+=vec3(1.,.55,.25)*pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(.35,0.,-1.))),0.),5.)*exp(-y*11.)*.16*star; gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled = false; this.scene.add(sky);
  }

  /* ---- yol ağı ve rota ---- */
  buildGraph() {
    const N = this.nodes = [], idx = new Map(), id = (x, z) => { const k = Math.round(x) + '_' + Math.round(z); if (!idx.has(k)) { idx.set(k, N.length); N.push({ x, z, e: [] }); } return idx.get(k); };
    for (const [t, , , p] of this.map.roads) { if (t === 'track') continue; for (let i = 1; i < p.length; i++) { const a = id(...p[i - 1]), b = id(...p[i]); if (a === b) continue; const L = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z) * (t.startsWith('tert') ? 1 : t === 'residential' ? 1.15 : 1.5); N[a].e.push([b, L]); N[b].e.push([a, L]); } }
    // en büyük bağlı bileşen
    const comp = new Int32Array(N.length).fill(-1); let best = 0, bi = 0, c = 0; for (let i = 0; i < N.length; i++) if (comp[i] < 0) { const q = [i]; comp[i] = c; let n = 0; while (q.length) { const a = q.pop(); n++; for (const [b] of N[a].e) if (comp[b] < 0) { comp[b] = c; q.push(b); } } if (n > best) { best = n; bi = c; } c++; }
    N.forEach((n, i) => n.ok = comp[i] === bi && n.x > this.x0 + 30 && n.x < this.x1 - 30 && n.z > this.z0 + 30 && n.z < this.z1 - 30);
  }
  nearNode(x, z) { let m = 1e12, k = 0; this.nodes.forEach((n, i) => { if (!n.ok) return; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < m) { m = d; k = i; } }); return k; }
  nearEdge(x, z) { // yol üzerindeki en yakın nokta
    let m = 1e12, r = null; const N = this.nodes; for (let i = 0; i < N.length; i++) { const a = N[i]; if (!a.ok) continue; for (const [j] of a.e) { if (j < i) continue; const b = N[j], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)), px = a.x + dx * t, pz = a.z + dz * t, d = (px - x) ** 2 + (pz - z) ** 2; if (d < m) { m = d; r = { a: i, b: j, x: px, z: pz }; } } } return r;
  }
  route(ax, az, bx, bz) {
    const N = this.nodes, E = this.nearEdge(ax, az), g = this.nearNode(bx, bz), D = new Float64Array(N.length).fill(1e12), P = new Int32Array(N.length).fill(-1), heap = [];
    const push = v => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
    for (const k of [E.a, E.b]) { D[k] = Math.hypot(N[k].x - E.x, N[k].z - E.z); push([D[k], k]); }
    while (heap.length) { const [d, a] = pop(); if (a === g) break; if (d > D[a]) continue; for (const [b, L] of N[a].e) { if (!N[b].ok) continue; const n = d + L; if (n < D[b]) { D[b] = n; P[b] = a; push([n, b]); } } }
    const out = []; for (let k = g; k >= 0; k = P[k]) out.push([N[k].x, N[k].z]); if (Math.hypot(out.at(-1)[0] - E.x, out.at(-1)[1] - E.z) > 1) out.push([E.x, E.z]); return out.reverse();
  }
  cull(x, z, all) { for (const f of this.fars) f.m.visible = all || Math.hypot(f.cx - x, f.cz - z) < f.far; }
  update(dt, t) { this.uSky.t.value = t; for (let i = 0; i < 13; i++) { const a = this.uPow.value, b = this.powTarget[i]; if (a[i] !== b) { const d = b - a[i]; a[i] = Math.abs(d) < .01 ? b : a[i] + d * Math.min(1, dt * 3); if (b > a[i] && Math.random() < .25) a[i] = Math.random() * b; } } }
}
