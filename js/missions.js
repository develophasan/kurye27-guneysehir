// Öykü: Güneyşehir'de uzun bir gece. Bütün kişiler ve olaylar kurmacadır.
import * as THREE from 'three';
import { GB } from './world.js';
import { mat } from './actors.js';
const C = h => new THREE.Color(h), U = 'Hayriye Usta', L = 'Doç. Leman', K = 'Kepçe Kadir', D = 'Derya', dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), touch = matchMedia('(pointer:coarse)').matches, all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function trafo(g, x, z) {
  const f = g.world.free(x, z, 3.4), b = new GB(); b.box(0, 1.5, 0, 3.6, 3, 2.8, C('#b9b29f')); b.box(0, 3.1, 0, 4, .25, 3.2, C('#4a4f52')); b.box(0, 1.25, 1.42, 1.3, 2.2, .08, C('#3f5c57')); b.box(1.2, 1.8, 1.44, .5, .5, .05, C('#e2b120')); for (const s of [-1, 0, 1]) b.cyl(s, 3.2, 0, .14, .1, .9, C('#6d3b28'), 8);
  const y = g.world.terrain(f.x, f.z), m = g.prop(new THREE.Mesh(b.build(), plain), f.x, y, f.z), lamp = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff3322', emissive: '#ff2a12', emissiveIntensity: 5 })); lamp.position.set(-1.2, 2.3, 1.5); m.add(lamp);
  m.box = g.world.addBox(f.x, f.z, 3.6, 2.8, 0, y - 1, y + 3.2); return { x: f.x, z: f.z + 2.7, lamp };
}
function slabMesh() {
  const g = new THREE.Group(), cols = ['#d9893f', '#e9bd74', '#7a2f22', '#38575c', '#e4d6b8']; g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, .16), mat('#6f5a44')));
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const c = cols[(i * 3 + j * 5 + i * j) % 5], t = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .05), mat(c, { emissive: c, emissiveIntensity: .5 })); t.position.set(-.5 + i * .143, -.5 + j * .143, .09); g.add(t); } return g;
}
async function pickup(g, x, y, z) {
  const m = g.prop(slabMesh(), x, y + 1.2, z); g.setGoal(x, z, 2.6, y);
  await g.until(() => { m.rotation.y = g.time * 1.5; m.position.y = y + 1.2 + Math.sin(g.time * 3) * .12; return Math.hypot(g.pp.x - x, g.pp.z - z) < 2.8 && Math.abs(g.pp.y - y) < 3; }); m.visible = false; g.goal = null; g.piece();
}
const node = (g, x, z) => g.world.nodes[g.world.nearNode(x, z)];

export const missions = [
  {
    title: 'Son sipariş', sub: 'Güneyşehir, akşam alacası', async play(g) {
      g.pieces = 0; g.setTod(0, 1); g.world.powTarget.fill(1); g.world.uPow.value.fill(1); g.music = 1; g.at(1052, -522, -1.65); const n = node(g, -70, -128);
      g.hint(touch ? 'Sol taraf: sür. Sağ taraf: bak. Zıpla: el freni. Turbo: hızlan' : 'WASD sür, fare bak, Shift turbo, Boşluk el freni', 8); g.obj('Kahveyi 3. Etap’a yetiştir');
      g.chat([U, 'Derya, menengiç kahvesi soğumadan 3. Etap’a. Siniyi de unutma, elli yıllık bakır o.'], [D, 'Yirmi yedi numara yolda usta.'], [U, 'Tepedeki halkaya çık. Şantiyede bu saatte kamyon çalışıyor, hayırlara vesile değil.']);
      await g.reach(n.x, n.z, 9); g.music = 0; g.obj(''); for (const i of [10, 9, 8, 7, 6, 4, 5, 3, 11, 2, 1, 0]) { g.power(i, false); g.audio.play('down'); await g.sleep(.3); } g.setTod(1); g.shake(.5);
      await g.say(D, 'Usta... bütün mahalle karardı. Etap etap söndü.'); await g.say(U, 'Arıza değil bu, kesmişler. Kepçe Kadir’in adamları. Kazıda bir şey buldular, kimse görmesin istiyorlar.');
    }
  },
  {
    title: 'Bakır sini', sub: 'Halka, 3. Etap önü', async play(g) {
      g.setTod(1, g.tod < .5); g.power(all, false); const n = node(g, -70, -128); g.at(n.x, n.z, -1.6); await g.sleep(.6); g.dismount(true); g.music = 1; g.obj('Pusuyu dağıt');
      const a = g.pack(n.x - 22, n.z + 8, ['usta', 'usta', 'usta'], { alert: 1 }); g.hint(touch ? 'Sini: fırlat. Basılı tut: birden çok hedef işaretle' : 'Sol tık: siniyi fırlat. Basılı tut: birden çok hedef işaretle', 9);
      g.chat([D, 'Yemek siparişi değilmiş bu.'], [U, 'Siniyi at, döner gelir. Bakırın hafızası vardır.']); await g.until(() => !g.alive(a)); g.hint('Sini dönerken tekrar bas: tam kıvamında yakalarsan sonraki atış iki kat vurur', 8); await g.sleep(2);
      const b = g.pack(n.x + 24, n.z + 10, ['usta', 'civi', 'usta', 'civi'], { alert: 1 }); g.chat([K, 'Bir kurye mi durduracak bizi? Üstüne yürüyün!']); await g.sleep(3); g.hint(touch ? 'Yuvarlan, tekme at. Tekme çivileri geri yollar' : 'C yuvarlan, V ya da sağ tık tekme. Tekme çivileri geri yollar', 8); await g.until(() => !g.alive(b));
      const c = g.pack(n.x - 20, n.z - 4, ['balyoz', 'usta', 'civi'], { alert: 1 }); g.hint(touch ? 'Yavaşlat: menengiç anı' : 'Q: menengiç anı, zaman yavaşlar', 6); await g.until(() => !g.alive(c));
      await g.say(D, 'Birinin cebinden taş çıktı. Küçük, renkli, kare kare.'); await g.say(L, 'O bir tessera! Ben Leman, müzedenim. Kazıda bir taban mozaiği bulundu: Şafağın Kızı. Beş parçaya böldüler, şafakta kaçıracaklar.');
    }
  },
  {
    title: 'Işıkları yak', sub: 'Üç trafo, on iki bölge', async play(g) {
      g.pieces = 0; g.setTod(1, g.tod < .9); g.power(all, false); g.music = 1; const n = node(g, -190, -90); g.at(n.x, n.z, 2.6); g.obj('Üç trafoyu geri aç (M: harita)'); g.chat([L, 'Karanlıkta çalışıyorlar. Işık gelirse saklanamazlar.'], [U, 'Üç trafo var. Batıda 6. Etap, kuzeydoğuda Kuzey Adası, güneyde yamaç.']);
      let left = [[-512, -186, [3, 4, 5, 6], ['usta', 'usta', 'civi', 'usta']], [598, -402, [7, 8, 9, 10], ['civi', 'usta', 'balyoz', 'civi']], [44, 470, [0, 1, 2, 11], ['usta', 'civi', 'usta', 'civi', 'balyoz']]].map(([x, z, zs, p]) => ({ t: trafo(g, x, z), zs, e: g.pack(x, z, p, { r: 8, see: 40 }) })), i = 0;
      const near = () => left.reduce((a, b) => dist(a.t, g.pp) < dist(b.t, g.pp) ? a : b);
      while (left.length) {
        let s = near(); g.setGoal(s.t.x, s.t.z); await g.until(() => { const q = near(); if (q !== s && dist(q.t, g.pp) < 60) { s = q; g.setGoal(s.t.x, s.t.z); } return dist(s.t, g.pp) < 50; });
        if (g.alive(s.e)) g.obj('Nöbetçileri temizle'); await g.until(() => !g.alive(s.e)); g.obj(touch ? 'Trafoyu çalıştır: Kullan’ı basılı tut' : 'Trafoyu çalıştır: E’yi basılı tut'); await g.hold('Şalteri kaldır', 2.2, s.t.x, s.t.z, 3.4);
        s.t.lamp.material.color.set('#38e08a'); s.t.lamp.material.emissive.set('#22d070'); g.audio.play('power'); for (const z of s.zs) { g.power(z, true); await g.sleep(.35); } g.shake(.3); left = left.filter(q => q !== s); i++; g.hp = 100; g.obj(left.length ? `Kalan trafo: ${left.length}` : '');
        if (i === 1) g.chat([U, 'Gördüm! Pencereler yandı. Balkonlardan alkış geliyor.']); if (i === 2) g.chat([K, 'Şu kuryeyi biri durdursun! Kamyonu yola çıkarın!']);
      }
      const p = g.world.free(g.pp.x + 5, g.pp.z + 4, 1.5); await pickup(g, p.x, g.world.terrain(p.x, p.z), p.z); await g.say(L, 'İlk parça! Gözler bu parçada. Ama bir kamyon bulvara çıktı, yükü ağır.');
    }
  },
  {
    title: 'Kaçak yük', sub: 'Bulvar ve çevre yolu', async play(g) {
      g.pieces = 1; g.setTod(1, 1); g.power(all, true); g.music = 2; const W = [[330, -440], [1005, 25], [905, 262], [450, 455], [-10, 395], [-300, 215], [-395, -40], [-320, -245], [-215, -510], [330, -440]]; let path = []; for (let i = 1; i < W.length; i++) path.push(...g.world.route(...W[i - 1], ...W[i]));
      path = path.filter((p, i) => !i || Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) > 4); path.pop(); const s = path[0], e = path[1], yaw = Math.atan2(e[0] - s[0], e[1] - s[1]); g.at(s[0] - Math.sin(yaw) * 48, s[1] - Math.cos(yaw) * 48, yaw);
      const T = new g.Truck(g, path); g.enemies.push(T); g.obj('Kamyonu durdur'); g.hint('Siniyi fırlat, turboyla çarp. Kırmızı varillerden kaç ya da siniyle patlat', 8); g.chat([D, 'Kamyon önümde. Kasasında taş plakalar var!'], [U, 'Motoruna dikkat et, kaskına daha çok dikkat et.']); let d1 = 0, d2 = 0; const dr = () => g.spawn('drone', T.p.x, T.p.z, { fast: 1, sp: 30 });
      await g.until(() => { g.goal = { x: T.p.x, y: T.p.y + 2, z: T.p.z, r: 1 }; if (T.hp < 9 && !d1) { d1 = 1; dr(); dr(); g.chat([K, 'Dronları kaldırın, ensesine binin!']); } if (T.hp < 5 && !d2) { d2 = 1; dr(); } return T.dead; }); g.goal = null; g.blip = 1.2; await g.sleep(2.2);
      const f = g.world.free(T.p.x + Math.cos(T.yaw) * 4, T.p.z - Math.sin(T.yaw) * 4, 1.5); g.obj('Parçaları al'); await pickup(g, f.x, g.world.terrain(f.x, f.z), f.z); g.pieces = 3; await g.say(D, 'İki parça birden! Etti üç.'); await g.say(L, 'Dördüncüyü şantiyeye saklamışlar, en üst kata. Vinçle indirecekler.');
    }
  },
  {
    title: 'Sekiz kat yukarı', sub: '2. Bölge şantiyesi', async play(g) {
      g.pieces = 3; g.setTod(2, g.tod < 1); g.power(all, true); g.music = 1; const T = g.world.tower, b = T.world(-T.w / 2 - 8, T.d / 2 + 9, 0), f = g.world.free(b.x, b.z, 2); g.at(f.x, f.z, Math.atan2(T.x - f.x, T.z - f.z)); await g.sleep(.3); g.dismount(true); g.obj('Yaya rampadan çatıya tırman'); g.hint('Zıpla, havada bir kez daha zıpla. Döşemelere alttan zıplayarak da çıkabilirsin', 8);
      g.chat([D, 'Asansör yok tabii.'], [U, 'Merdiven sevaptır, bacak yapar.']); const put = (k, u, v, fl) => { const q = T.world(u, v, fl); return g.spawn(k, q.x, q.z, { y: q.y, leash: q.y, see: 20 }); };
      for (const a of [['usta', 4, 0, 1], ['usta', -6, 2, 1], ['civi', 8, -3, 2], ['usta', -8, 0, 3], ['civi', 0, -4, 3], ['balyoz', 4, 0, 4], ['civi', -9, 0, 5], ['usta', 6, 3, 5], ['civi', 9, 2, 6], ['usta', -5, -3, 6], ['usta', 0, 2, 7]]) put(...a); const top = T.world(6, 0, T.F); g.setGoal(top.x, top.z, 3, top.y);
      await g.until(() => g.pp.y > top.y - .6); g.obj('Dronları düşür'); g.music = 2; const d = [0, 1, 2, 3].map(i => g.spawn('drone', top.x + Math.cos(i * 1.6) * 24, top.z + Math.sin(i * 1.6) * 24, { y: top.y })); g.chat([K, 'Yukarı çıktı mı? İyi, aşağısı sekiz kat.']); await g.until(() => !g.alive(d)); g.obj('Mozaik parçasını al'); await pickup(g, top.x, top.y, top.z); g.music = 1;
      await g.say(D, 'Dört. Buradan bütün Güneyşehir görünüyor, ışıl ışıl.'); await g.say(L, 'Halkanın ortasına bak. Su deposunun yanında bir kepçe çalışıyor. Son parça onun altında!');
    }
  },
  {
    title: 'Kepçe', sub: 'Halkanın tepesi, su deposu', async play(g) {
      g.pieces = 4; g.setTod(2, 1); g.power(all, true); g.music = 1; const n = node(g, -200, 0); g.at(n.x, n.z, 1.57); g.obj('Halkanın ortasına gir'); await g.reach(-140, 15, 22); if (g.riding) g.dismount(); await g.say(K, 'Demek yirmi yedi numara sensin. Bu tepeyi ben kazdım, içindekini de ben alırım!', 3.6);
      const B = g.boss = new g.Boss(g, -75, 20, 58); g.enemies.push(B); g.music = 3; g.obj('Kepçeyi devir'); g.hint('Turuncu daireden çık, yer dalgasında zıpla. Kepçe saplanınca parlayan motora vur', 9); await g.until(() => B.dead); g.obj(''); for (const e of g.enemies) if (e !== B && !e.dead) e.hit(99, g.pp); g.blip = 2.2; g.setTod(3); await g.sleep(4);
      const f = g.world.free(B.p.x + 7, B.p.z + 5, 2); await pickup(g, f.x, g.world.terrain(f.x, f.z), f.z); await g.say(K, 'Dronlar... kuryeyi... bırakmayın...'); await g.say(L, 'Müze aracı doğu girişinde, tabelanın önünde. Güneş doğmadan yetişmen lazım, peşindeler!');
    }
  },
  {
    title: 'Şafak', sub: 'Halkadan doğu kapısına', async play(g) {
      g.pieces = 5; g.setTod(3, 1); g.power(all, true); g.music = 2; const n = node(g, -90, 140), s = g.world.sign, e = node(g, s.x - 14, s.z); g.at(n.x, n.z, 1.5);
      const v = new GB(); v.box(0, 1.35, 0, 2.1, 1.9, 5, C('#e9e6dc')); v.box(0, 1.8, 2.2, 1.9, .7, .8, C('#1b2a30')); for (const q of [-1.06, 1.06]) v.box(q, 1.3, -.4, .02, .5, 2.6, C('#1c5b57')); for (const a of [-1, 1]) for (const b of [-1.6, 1.6]) v.box(a, .4, b, .3, .8, .8, C('#15181a')); const f = g.world.free(e.x + 5, e.z + 6, 2.5); g.prop(new THREE.Mesh(v.build(), plain), f.x, g.world.terrain(f.x, f.z), f.z, 1.2);
      const R = g.world.route(n.x, n.z, e.x, e.z), seg = i => Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); let len = 0, k = 0, acc = 0; for (let i = 1; i < R.length; i++) { len += seg(i); acc += seg(i); if (acc > 330 && k < 4) { acc = 0; g.pack(R[i][0], R[i][1], [['usta', 'civi'], ['civi', 'usta', 'usta'], ['balyoz', 'civi'], ['usta', 'usta', 'civi']][k++], { r: 3, see: 45 }); } }
      g.timer = Math.round(len / 17 + 14); g.obj('Mozaiği doğu girişine yetiştir'); g.hint('Turboyu düzlükte kullan, el freniyle kayarak doldur', 6); g.chat([U, 'Bas yavrum, şafak söküyor!'], [D, 'Yirmi yedi numara, son sipariş!']);
      let nx = g.time + 6; g.setGoal(e.x, e.z, 11); await g.until(() => { if (g.time > nx && g.alive(g.enemies.filter(q => q.kind === 'drone')) < 3) { nx = g.time + 9; const a = g.bike.yaw + 3; g.spawn('drone', g.pp.x + Math.sin(a) * 30, g.pp.z + Math.cos(a) * 30, { fast: 1, sp: 30 }); } return dist(g.pp, e) < 11; }); g.obj(''); await g.finale();
    }
  }
];
