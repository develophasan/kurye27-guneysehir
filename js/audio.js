// Tüm sesler yordamsal: bakır çınlaması, motor, darbuka + hicaz müzik
export class Audio {
  constructor() { this.on = false; this.level = 0; this.next = 0; this.step = 0; this.phrase = []; this.vol = .8; }
  start() {
    if (this.on) { this.ac.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = this.ac = new AC(); this.out = a.createDynamicsCompressor(); this.master = a.createGain(); this.master.gain.value = this.vol; this.out.connect(this.master).connect(a.destination);
    this.mus = a.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out); this.fx = a.createGain(); this.fx.gain.value = .8; this.fx.connect(this.out);
    const len = a.sampleRate * 2.2, ir = a.createBuffer(2, len, a.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    this.rev = a.createConvolver(); this.rev.buffer = ir; const rg = a.createGain(); rg.gain.value = .35; this.rev.connect(rg).connect(this.out);
    const nb = this.noise = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // motor
    this.eg = a.createGain(); this.eg.gain.value = 0; this.ef = a.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 500; this.ef.connect(this.eg).connect(this.fx); this.eo = [1, 1.502, .5].map((m, i) => { const o = a.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.m = m; o.connect(this.ef); o.start(); return o; });
    // rüzgâr
    const w = a.createBufferSource(); w.buffer = nb; w.loop = true; const wf = a.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 340; wf.Q.value = .6; this.wg = a.createGain(); this.wg.gain.value = .03; w.connect(wf).connect(this.wg).connect(this.out); w.start();
    this.on = true; this.next = a.currentTime + .1;
  }
  mute(v) { this.vol = v ? 0 : .8; if (this.on) this.master.gain.setTargetAtTime(this.vol, this.ac.currentTime, .05); }
  tone(f, t, d, g, type = 'sine', dest = this.fx, f2 = 0) { const a = this.ac, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(v).connect(dest); o.start(t); o.stop(t + d + .05); return v; }
  hiss(t, d, g, f, q = 1, type = 'bandpass', dest = this.fx, f2 = 0) { const a = this.ac, s = a.createBufferSource(), b = a.createBiquadFilter(), v = a.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(b).connect(v).connect(dest); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
  play(n, g = 1) {
    if (!this.on) return; const t = this.ac.currentTime;
    const clang = (b, v, d) => [1, 2.32, 3.17, 4.61, 6.2].forEach((m, i) => this.tone(b * m, t, d / (1 + i * .5), v / (1 + i * .8), 'sine', i < 2 ? this.rev : this.fx) && this.tone(b * m * 1.004, t, d / (1 + i * .6), v / (2 + i), 'sine'));
    ({
      throw: () => { this.hiss(t, .28, .35 * g, 700, 2, 'bandpass', this.fx, 2600); this.tone(620, t, .3, .05, 'triangle', this.rev, 900); },
      hit: () => { clang(410 + Math.random() * 90, .3 * g, 1.1); this.tone(150, t, .14, .5 * g, 'sine', this.fx, 45); this.hiss(t, .07, .4 * g, 1800, .7); },
      wall: () => { clang(640, .13 * g, .7); this.hiss(t, .05, .2, 3000, 1); },
      catch: () => clang(880, .12, .5), perfect: () => { clang(880, .2, 1); this.tone(1320, t, .5, .12, 'sine', this.rev); },
      kick: () => { this.tone(130, t, .16, .55, 'sine', this.fx, 40); this.hiss(t, .1, .3, 900, .8); },
      hurt: () => { this.tone(210, t, .22, .4, 'sawtooth', this.fx, 70); this.hiss(t, .12, .3, 500, .8); },
      nail: () => { this.hiss(t, .06, .22 * g, 2600, 1.5); this.tone(900, t, .05, .1 * g, 'square', this.fx, 300); },
      roll: () => this.hiss(t, .25, .2, 500, 1, 'bandpass', this.fx, 1100), jump: () => this.hiss(t, .12, .12, 800, 1),
      boom: () => { this.tone(90, t, 1.1, .9 * g, 'sine', this.fx, 24); this.hiss(t, 1.1, .7 * g, 900, .4, 'lowpass', this.fx, 90); this.hiss(t, .8, .25, 400, .5, 'lowpass', this.rev); },
      power: () => { [220, 277, 330, 440, 554, 659].forEach((f, i) => this.tone(f, t + i * .07, 1.4, .1, 'triangle', this.rev)); this.tone(50, t, 1.6, .4, 'sawtooth', this.fx, 100); },
      down: () => { this.tone(120, t, 1.8, .6, 'sawtooth', this.fx, 22); this.tone(60, t, 2.4, .5, 'sine', this.fx, 20); },
      pick: () => [660, 880, 1175].forEach((f, i) => this.tone(f, t + i * .06, .35, .13, 'triangle', this.rev)),
      ui: () => this.tone(520, t, .1, .1, 'triangle'), zap: () => this.hiss(t, .2, .2 * g, 4200, 3),
      slow: () => { this.tone(300, t, .8, .25, 'sine', this.rev, 70); }, horn: () => { for (const f of [311, 392]) this.tone(f, t, .7, .16, 'sawtooth', this.rev); }
    })[n]?.();
  }
  engine(on, rpm, boost) { if (!this.on) return; const t = this.ac.currentTime; this.eg.gain.setTargetAtTime(on ? .1 + rpm * .09 : 0, t, .08); this.ef.frequency.setTargetAtTime(280 + rpm * 1500 + boost * 900, t, .08); for (const o of this.eo) o.frequency.setTargetAtTime((42 + rpm * 118 + boost * 22) * o.m, t, .06); }
  // 0 sakin, 1 yolculuk, 2 dövüş, 3 patron, 4 şafak
  music(level, slow = 1) {
    if (!this.on) return; const a = this.ac; if (this.next < a.currentTime - .5) this.next = a.currentTime + .05; this.level = level;
    const bpm = [84, 104, 116, 126, 96][level], s16 = 60 / bpm / 4 / slow;
    while (this.next < a.currentTime + .18) { this.beat(this.next, s16); this.next += s16; this.step++; }
  }
  beat(t, d) {
    const L = this.level, s = this.step % 16, bar = this.step / 16 | 0, m = this.mus, SC = L === 4 ? [0, 2, 4, 5, 7, 9, 11] : [0, 1, 4, 5, 7, 8, 10], root = 146.83, N = i => root * 2 ** ((SC[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7)) / 12);
    const chord = [0, 0, L === 4 ? 3 : 1, L === 4 ? 4 : 0][bar % 4];
    if (s === 0) { for (const k of [0, 2, 4]) { const f = N(chord + k) / 2; for (const dt of [.997, 1.004]) { const o = this.ac.createOscillator(), b = this.ac.createBiquadFilter(), v = this.ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f * dt; b.type = 'lowpass'; b.frequency.value = 420 + L * 130; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.03, t + d * 5); v.gain.linearRampToValueAtTime(0, t + d * 17); o.connect(b).connect(v); v.connect(m); v.connect(this.rev); o.start(t); o.stop(t + d * 18); } } }
    const dum = (g = 1) => { this.tone(118, t, .22, .55 * g, 'sine', m, 52); this.hiss(t, .03, .12, 700, 1, 'bandpass', m); }, tek = g => { this.hiss(t, .05, .28 * g, 3300, 2.2, 'bandpass', m); this.tone(420, t, .05, .08 * g, 'triangle', m, 300); };
    if (L > 0) { // darbuka: maksum -> çiftetelli yoğunlaşma
      const pat = L >= 2 ? 'D.TtD.tTDtT.D.Tt' : 'D..T..T.D...T...'; const c = pat[s]; if (c === 'D') dum(); if (c === 'T') tek(1); if (c === 't') tek(.45); if (L >= 2 && s % 2) this.hiss(t, .025, .07, 8000, 1, 'highpass', m);
    }
    if (L >= 2) { const b = [0, 0, 7, 0, 0, 0, 7, 5, 0, 0, 7, 0, 1, 0, 4, 1][s]; if (s % 2 === 0 || L === 3) { const o = this.ac.createOscillator(), f = this.ac.createBiquadFilter(), v = this.ac.createGain(); o.type = 'sawtooth'; o.frequency.value = N(chord + b) / 4; f.type = 'lowpass'; f.Q.value = 8; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(130, t + d * 1.6); v.gain.setValueAtTime(.2, t); v.gain.exponentialRampToValueAtTime(.001, t + d * 1.8); o.connect(f).connect(v).connect(m); o.start(t); o.stop(t + d * 2); } if (s === 0 || s === 8) this.tone(95, t, .28, .7, 'sine', m, 34); }
    // hicaz ezgi (ney/zurna arası)
    if (s === 0 && bar % 2 === 0) { let n = 4 + (Math.random() * 4 | 0); this.phrase = []; for (let i = 0; i < 32; i++) { if (Math.random() < (L >= 2 ? .42 : L ? .24 : .14) || i === 0) { n = Math.max(0, Math.min(11, n + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); this.phrase[i] = i > 26 ? 7 : n; } } }
    const q = this.phrase[(this.step % 32)]; if (q != null && bar % 8 < 6) { const o = this.ac.createOscillator(), l = this.ac.createOscillator(), lg = this.ac.createGain(), f = this.ac.createBiquadFilter(), v = this.ac.createGain(), D = d * (L >= 2 ? 2 : 4.5); o.type = L >= 2 ? 'square' : 'triangle'; o.frequency.setValueAtTime(N(q) * .97, t); o.frequency.linearRampToValueAtTime(N(q), t + .05); l.frequency.value = 5.6; lg.gain.value = N(q) * .012; l.connect(lg).connect(o.frequency); f.type = 'bandpass'; f.frequency.value = L >= 2 ? 1300 : 900; f.Q.value = .7; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(L >= 2 ? .075 : .1, t + .03); v.gain.linearRampToValueAtTime(0, t + D); o.connect(f).connect(v); v.connect(m); v.connect(this.rev); o.start(t); l.start(t); o.stop(t + D + .05); l.stop(t + D + .05); }
  }
}
