import { clamp, R } from './core.js';
import SFX from 'sfx';
// Hiệu ứng: mẫu thu thật từ TiengDong.com (assets/audio). Nhạc nền: tổng hợp bằng code
const pick = a => a[Math.floor(Math.random() * a.length)];
export class Sound {
  constructor() { this.on = true; this.b = {}; this.last = {}; this.vol = { music: .6, sfx: .85 }; this.n = 0; }
  start() {
    if (this.c) return this.wake(); this.build(); setInterval(() => this.music(), 50); setInterval(() => this.watch(), 500);
  }
  // Máy ngắt tiếng (cuộc gọi, khóa màn, đổi tai nghe): đánh thức lại, không được thì dựng lại cả bộ phát
  wake() { if (this.c.state === 'running') return; if (this.stuck > 2) return this.build(); this.c.resume().catch(() => {}); }
  watch() {
    const c = this.c; if (document.hidden) { this.stuck = 0; return; } let bad = c.state !== 'running' || c.currentTime === this.ct; this.ct = c.currentTime;
    if (!bad && this.on && this.vol.music > .02) { this.probe.getFloatTimeDomainData(this.pb); let p = 0; for (const v of this.pb) p = v === v ? Math.max(p, Math.abs(v)) : NaN; bad = !(p > 1e-7); }
    this.stuck = bad ? (this.stuck || 0) + 1 : 0; if (!bad) this.tries = 0; if (bad && c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); else if (this.stuck > 5 * (1 + (this.tries || 0))) { this.tries = (this.tries || 0) + 1; this.build(); }
  }
  build() {
    if (this.c) { this.c.onstatechange = null; this.c.close().catch(() => {}); } this.stuck = 0; this.n = 0; this.last = {}; this.ct = -1; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} const c = this.c = new AudioContext(), G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.master = G(1); const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .16; this.master.gain.value = this.on ? 1 : 0; this.probe = c.createAnalyser(); this.probe.fftSize = 2048; this.pb = new Float32Array(2048); this.master.connect(lim).connect(this.probe).connect(c.destination);
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.sfx = G(this.vol.sfx); this.sfx.connect(this.lp).connect(this.master); this.uiBus = G(this.vol.sfx); this.uiBus.connect(this.master); this.out = this.sfx;
    this.duck = G(1); this.mus = G(this.vol.music); this.mg = G(.5); this.mg.connect(this.duck).connect(this.mus).connect(this.master);
    // Vang của dãy phố: đáp ứng xung tự sinh
    const n = c.sampleRate * 1.7 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * t); d[i] = y * (1 - t) ** 3.2; } } this.rev = c.createConvolver(); this.rev.buffer = ir; this.wet = G(.5); this.rev.connect(this.wet).connect(this.sfx);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
    // Tua-bin cho mãnh thú, đại bàng, cá mập; xe tải dùng tiếng máy thật
    this.eg = G(0); this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 300; this.eo = [1, 1.007, .5].map((k, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.k = k; o.connect(this.ef); o.start(); return o; }); this.ef.connect(this.eg).connect(this.sfx);
    this.loops = {}; this.nx = c.currentTime + .1; this.st = 0;
    this.ready = Promise.all(Object.entries(SFX).map(async ([k, s]) => { if (!this.b[k]) { const u = Uint8Array.from(atob(s), x => x.charCodeAt(0)); try { this.b[k] = await c.decodeAudioData(u.buffer); } catch (e) { console.warn('Không giải mã được', k, e); } } if (k[0] === 'L' && this.b[k] && this.c === c) { const o = c.createBufferSource(), g = G(0); o.buffer = this.b[k]; o.loop = true; o.connect(g); g.connect(this.sfx); o.start(0, Math.random()); this.loops[k.slice(1)] = { o, g }; } }));
  }
  setVol(k, v) { this.vol[k] = v; if (this.c) { const t = this.c.currentTime; if (k === 'music') this.mus.gain.setTargetAtTime(v, t, .03); else for (const g of [this.sfx, this.uiBus]) g.gain.setTargetAtTime(v, t, .03); } }
  toggle() { this.on = !this.on; if (this.master) this.master.gain.setTargetAtTime(this.on ? 1 : 0, this.c.currentTime, .02); return this.on; }
  // v âm lượng, r tốc độ phát, pan trái phải, d trễ, wet độ vang, gap chống dồn tiếng
  play(n, { v = 1, r = 1, pan = 0, d = 0, wet = .25, lp = 0, gap = .03, bus = this.sfx } = {}) {
    const c = this.c, b = c && this.b[n]; if (!b || v < .012 || c.state !== 'running' || this.n > 42) return; const now = c.currentTime + d; if (Math.abs(now - (this.last[n] ?? -9)) < gap) return; this.last[n] = now;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = r * R(.95, 1.05); g.gain.value = v; p.pan.value = clamp(pan, -.9, .9); let e = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); e = f; } e.connect(g).connect(p).connect(bus); if (wet && bus === this.sfx) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(this.rev); w.k = 1; }
    this.n++; s.onended = () => { if (this.c === c) this.n--; p.disconnect(); }; s.start(now); return s;
  }
  // Phát tại một điểm trong thế giới: xa thì nhỏ và đục, lệch thì nghe lệch
  at(n, o, L, k = {}) { const dx = o.x - L.x, D = Math.hypot(dx, (o.y ?? 0) - L.y, o.z - L.z), a = 1 / (1 + (Math.max(0, D - 10) / 32) ** 1.5); return this.play(n, { ...k, v: (k.v ?? 1) * a, pan: dx / (10 + D * .7), d: (k.d ?? 0) + Math.min(.25, Math.max(0, D - 20) / 340), lp: D > 35 ? clamp(16000 * 35 / D * a * 1.6, 500, 18000) : k.lp }); }
  dip(k = .5, t = .5) { if (!this.c) return; const g = this.duck.gain, n = this.c.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(1 - k, n, .012); g.setTargetAtTime(1, n + .09, t); }
  sub(v = .8, f = 95, dur = .7) { this.tone(this.c.currentTime, dur, f, 26, v); }
  tone(t, dur, f0, f1, g, type = 'sine', dst = this.sfx) { const c = this.c, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(a).connect(dst); o.start(t); o.stop(t + dur); }
  noise(t, dur, f0, f1, g, type = 'lowpass', dst = this.sfx, q = .8) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(a).connect(dst); s.start(t, Math.random()); s.stop(t + dur); }
  ui(n) { this.play(n, { bus: this.uiBus, v: n === 'hover' ? .35 : .8, wet: 0, gap: .05 }); }
  // Tổ hợp nhiều lớp cho từng tình huống. o: vị trí, L: người nghe, k: độ mạnh
  fx(n, o, L, k = 1) {
    if (!this.c || this.c.state !== 'running') return; const A = (s, q) => o && L ? this.at(s, o, L, q) : this.play(s, q), far = o && L ? Math.hypot(o.x - L.x, o.z - L.z) : 0, near = far < 45;
    switch (n) {
      case 'boom': A(pick(['boom1', 'boom2', 'boom3']), { v: .85 * k, r: R(.8, 1.05) / Math.max(.8, k ** .3), wet: .5 }); A('wreck', { v: .3, r: 1.1, d: .05 }); if (near) { this.sub(.6 * Math.min(1.3, k), 90, .8); this.dip(.55, .5); } break;
      case 'wall': A('wall', { v: 1, r: R(.9, 1), wet: .5 }); A(pick(['crash1', 'crash2', 'crash4']), { v: .9, r: .72 }); A('rubble', { v: .75, d: .1 }); A('rocks', { v: 1, d: .35 }); this.sub(1, 100, .9); this.dip(.75, .7); break;
      case 'glasswall': A('glass', { v: 1.1, wet: .4 }); A('glass', { v: .6, r: 1.45, d: .07 }); A('crash3', { v: .7, r: .8 }); this.sub(.8, 90, .6); this.dip(.6, .5); break;
      case 'tower': A('wall', { v: 1, r: .85, wet: .5 }); A('crash4', { v: 1, r: .7 }); A('rubble', { v: .8, d: .12 }); A('groan', { v: .5, d: .1, r: .8 }); this.sub(1, 85, 1); this.dip(.75, .7); break;
      case 'car': A(pick(['crash1', 'crash2', 'crash3', 'crash4']), { v: .95 * k, r: R(.85, 1.08), wet: .35 }); A('wreck', { v: .6 * k, r: R(.95, 1.15), d: .03 }); A('glass', { v: .5 * k, r: 1.35, d: .04 }); this.sub(.6 * k, 110, .4); this.dip(.5, .4); break;
      case 'land': A(pick(['crash1', 'crash3']), { v: .7 * k, r: R(1, 1.25), gap: .08 }); A('clang', { v: .3 * k, r: R(.6, .9), d: .02 }); break;
      case 'hurt': this.play('clang', { v: .7, r: .62 }); this.play(pick(['crash2', 'crash3']), { v: .6, r: 1.15 }); this.play('groan', { v: .35, r: 1.2, d: .06 }); this.dip(.5, .5); break;
      case 'zap': A('zap', { v: .9 }); break; case 'ping': A('clang', { v: .22, r: R(1.3, 1.9), gap: .05 }); break; case 'chip': A('rocks', { v: .7, r: 1.4, gap: .1 }); A('clang', { v: .12, r: .8, gap: .06 }); break;
      case 'shot': this.play('shot', { v: .26, r: R(.95, 1.2), pan: R(-.15, .15), wet: .3 }); break; case 'eshot': A('shot2', { v: .4, r: .7 }); break;
      case 'core': this.play('core', { v: .3, r: k, wet: .1, gap: .04 }); break; case 'ring': this.play('ring', { v: .5, r: 1.15 }); break; case 'armor': this.play('ring', { v: .55, r: .85 }); break;
      case 'jump': this.play('whoosh', { v: .9, r: .85 }); this.play('ticks', { v: .25, r: 1.5 }); break; case 'roll': this.play('whoosh', { v: 1, r: .7 }); this.play('whoosh', { v: .7, r: 1.1, d: .16 }); break; case 'dash': this.play('roar2', { v: .8, r: .85 }); this.play('fire', { v: .5, r: 1.2 }); break;
      case 'stomp': this.play('crash3', { v: .75, r: .62, wet: .4 }); this.play('clang', { v: .25, r: .5 }); this.sub(.8, 80, .35); break; case 'nitro': this.play('fire', { v: .8, r: .9 }); break;
      case 'pass': A('whoosh', { v: 1.1 * k, r: R(.6, .8), wet: .1, gap: .12 }); break; case 'skid': this.play('skid', { v: .4, r: R(.9, 1.1), gap: .7 }); break; case 'scrape': this.play('groan', { v: .3, r: 1.7, gap: .45 }); break;
      case 'splash': this.play('splash', { v: 1.3 }); this.play('boom2', { v: .8, r: .6, d: .02 }); this.play('bubbles', { v: .9, d: .5 }); this.sub(1, 80, 1); this.dip(.7, .9); break;
      case 'morph': this.play('morph', { v: 1 }); this.play('ticks', { v: .5, r: 1.2 }); this.play('ticks', { v: .45, r: .85, d: .38 }); this.play('groan', { v: .35, r: .8 }); this.play('clang', { v: .6, r: .55, d: k * .82 }); this.play('crash2', { v: .55, r: .8, d: k * .84 }); this.dip(.4, .6); break;
      case 'roar': this.play('roar1', { v: .95, r: .72, wet: .5 }); this.play('roar2', { v: .8, r: .62, wet: .5, d: .04 }); this.dip(.6, .8); break; case 'boss': this.play('boss', { v: .95, r: .72, wet: .7 }); this.play('roar2', { v: .5, r: .45 }); this.dip(.6, 1); break;
      case 'bosshit': A('bosshit', { v: .5 * k, r: R(.9, 1.15), gap: .09 }); A('clang', { v: .3 * k, r: .6, gap: .06 }); break; case 'bossdie': this.play('bossdie', { v: 1, r: .6, wet: .7 }); this.play('boss', { v: .9, r: .5, d: .2 }); break;
      case 'claw': this.play('whoosh', { v: 1.1, r: 1.35, wet: .2 }); this.play('whoosh', { v: .7, r: .8, d: .03 }); break; case 'clawhit': this.play('crash2', { v: .7, r: 1.25 }); this.play('clang', { v: .6, r: .8 }); this.sub(.5, 120, .25); break;
      case 'ult': this.play('roar1', { v: 1, r: .55, wet: .6 }); this.play('boom2', { v: .9, r: .7 }); this.play('riser', { v: .5, r: 1.6 }); this.play('fire', { v: .8, r: .7, d: .05 }); this.sub(1, 70, 1.2); this.dip(.7, .9); break;
      case 'horn': { const t = this.c.currentTime; for (const f of [146, 185, 220]) this.tone(t, .85, f, f * .96, .11, 'sawtooth'); break; } case 'charge': this.tone(this.c.currentTime, 1.5, 180, 1500, .09, 'sawtooth'); this.play('zap', { v: .4, r: .6 }); break; case 'beam': this.tone(this.c.currentTime, 2.7, 160, 95, .16, 'sawtooth'); this.noise(this.c.currentTime, 2.7, 2600, 700, .22, 'bandpass'); this.play('zap', { v: .9, r: .7 }); break;
      case 'rock': A('rocks', { v: 1, r: .8, wet: .4 }); A('crash4', { v: .55, r: .6 }); if (near) this.sub(.55, 85, .45); break; case 'static': this.play('zap', { v: .22, r: 1.7 }); break; case 'crackle': A('fire', { v: .45, r: 1.6 }); A('rocks', { v: .4, r: 1.5 }); break; case 'flame': this.play('fire', { v: 1, r: .6 }); this.play('fire', { v: .8, r: .85, d: .6 }); this.play('roar2', { v: .5, r: .6 }); this.noise(this.c.currentTime, 2.8, 900, 380, .3, 'lowpass'); break;
      case 'thunder': A('boom1', { v: 1, r: .55, wet: .9 }); A('zap', { v: .6, r: .7 }); if (near) { this.sub(1, 75, 1.1); this.dip(.5, .6); } break; case 'caralarm': { const t = this.c.currentTime + .25; for (let i = 0; i < 8; i++) this.tone(t + i * .19, .15, i % 2 ? 880 : 1180, i % 2 ? 870 : 1170, .035, 'square'); break; }
      case 'title': this.play('hit', { v: .55, r: 1.1, wet: .4 }); break; case 'riser': this.play('riser', { v: .8 }); break; case 'win': this.play('win', { v: .9 }); break; case 'die': this.play('boom3', { v: 1, r: .7, wet: .6 }); this.play('bossdie', { v: .8, r: .8 }); this.play('groan', { v: .7, r: .55, d: .3 }); this.sub(1, 80, 1.2); this.dip(.9, 1.6); break;
      case 'drone': A('drone', { v: .5, gap: .5 }); break; case 'sonar': this.play('sonar', { v: .22, wet: .8 }); break; case 'lock': this.play('hover', { v: .3, r: 1.5, wet: 0, gap: .2 }); break;
    }
  }
  update({ form, speed, boost, under, play, stage, menu, low, alt }) {
    if (!this.c) return; const t = this.c.currentTime, k = speed / 80, set = (p, v, q = .12) => p.setTargetAtTime(v, t, q), L = this.loops, tr = form === 'truck', on = play || menu;
    if (L.engine) { const g = (speed % 19) / 19; set(L.engine.o.playbackRate, tr ? .62 + g * .5 + k * .42 + (boost ? .18 : 0) : .5, .07); set(L.engine.g.gain, tr && on ? (menu ? .2 : .3 + (boost ? .14 : 0)) : 0); }
    const f = form === 'shark' ? 36 + k * 26 : form === 'eagle' ? 62 + k * 62 : 44 + k * 44; this.eo.forEach(o => set(o.frequency, f * o.k, .06)); set(this.ef.frequency, 200 + k * 520 + (boost ? 700 : 0)); set(this.eg.gain, on && !tr ? { beast: .085, eagle: .06, shark: .075 }[form] * (menu ? .5 : 1) : 0);
    if (L.wind) { set(L.wind.o.playbackRate, .75 + k * .75); set(L.wind.g.gain, under ? 0 : on ? k * k * .42 * (form === 'eagle' ? 1.7 : 1) + (boost ? .12 : 0) : .02); } if (L.sea) set(L.sea.g.gain, under ? .55 : 0, .2); if (L.city) set(L.city.g.gain, !under && (stage === 'city' || stage === 'climb' || (stage === 'sky' && alt < 60)) ? .22 : 0, .4); if (L.alarm) set(L.alarm.g.gain, low ? .13 : 0, .1);
    set(this.lp.frequency, under ? 1500 : 20000, .12); set(this.wet.gain, (stage === 'city' || stage === 'fort' || stage === 'canyon') && !under ? .55 : under ? .4 : .2, .3); if (under && play && t - (this.sn || 0) > 7) { this.sn = t; this.fx('sonar'); }
  }
  // Nhạc nền 128 nhịp, đậm dần theo tình thế (heat 0..1)
  music() {
    if (!this.on || document.hidden) { this.nx = this.c.currentTime + .1; return; } const S = 60 / 128 / 4, H = this.heat ?? .4;
    while (this.nx < this.c.currentTime + .15) { const t = this.nx, i = this.st++, b = i % 16, bar = Math.floor(i / 16) % 8, root = [36.7, 36.7, 43.65, 32.7, 36.7, 36.7, 49, 55][bar], g = this.mg;
      if (H > .25) { if (b % 4 === 0) this.tone(t, .22, 130, 38, .55, 'sine', g); if (b % 8 === 4) { this.noise(t, .18, 3200, 900, .26, 'bandpass', g); this.tone(t, .1, 210, 150, .12, 'triangle', g); } if (b % 2) this.noise(t, b % 4 === 3 ? .07 : .035, 9000, 7000, .07, 'highpass', g); }
      if (![0, 7].includes(b)) this.tone(t, S * 1.2, root * (b % 8 === 6 ? 2 : 1), root, H > .25 ? .18 : .1, 'sawtooth', g); if (bar >= 4 && H > .25 && [0, 3, 6, 10, 12].includes(b)) this.tone(t, .3, root * [8, 12, 9.6, 8, 14.2][[0, 3, 6, 10, 12].indexOf(b)], root * 8, .05, 'triangle', g); if (H > .8 && b % 2 === 0) this.tone(t, .09, root * (b % 4 ? 6 : 4), root * 4, .05, 'square', g); if (b === 0 && bar % 2 === 0) for (const k of [4, 4.76, 6]) this.tone(t, S * 30, root * k, root * k * 1.002, .035, 'sawtooth', g); this.nx += S; }
  }
}
