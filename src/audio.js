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
  // ---------- Gara ----------
  // Tiếng băng chuyền: rè điện từ và gió, to và cao dần theo tốc độ vuốt
  slide(v) {
    const c = this.c; if (!c || c.state !== 'running') return; if (this.sl?.c !== c) { if (!v) return; const g = c.createGain(), f = c.createBiquadFilter(), s = c.createBufferSource(), o = c.createOscillator(), o2 = c.createOscillator(), h = c.createGain(), l = c.createBiquadFilter(); g.gain.value = h.gain.value = 0; s.buffer = this.nb; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; o.type = 'sawtooth'; o2.type = 'square'; l.type = 'lowpass'; l.frequency.value = 900; s.connect(f).connect(g).connect(this.uiBus); o.connect(l); o2.connect(l); l.connect(h).connect(this.uiBus); s.start(); o.start(); o2.start(); this.sl = { c, g, f, o, o2, h }; }
    const S = this.sl, t = c.currentTime, k = clamp(v / 8, 0, 1), set = (p, x, q = .035) => p.setTargetAtTime(x, t, q); set(S.g.gain, k ** .7 * .5, k ? .03 : .09); set(S.f.frequency, 380 + k * 2300); set(S.h.gain, k ** .6 * .085, k ? .03 : .1); set(S.o.frequency, 62 + k * 150); set(S.o2.frequency, 124.6 + k * 301);
  }
  gar(n, id, k = 0) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime, B = this.uiBus, P = (s, q) => this.play(s, { bus: B, wet: 0, ...q }), key = { truck: 0, super: 7, cont: -5, tank: -2, bus: 3 }[id] || 0, hz = q => 293.7 * 2 ** ((key + q) / 12);
    switch (n) {
      case 'tick': if (t - (this.tkT || 0) < .022) return; this.tkT = t; this.tone(t, .022, 1500 + k * 1500, 900, .1 + k * .05, 'square', B); this.noise(t, .016, 6200, 4200, .2, 'highpass', B); break;
      case 'pick': P('hover', { v: .5, r: 1.25 }); this.tone(t, .09, hz(12), hz(12), .07, 'triangle', B); break;
      case 'lock': P('clang', { v: .5, r: .52 }); P('ticks', { v: .4, r: 1.35 }); this.tone(t, .34, 118, 38, .6, 'sine', B); this.noise(t, .05, 2600, 700, .3, 'bandpass', B); [0, 7, 12].forEach((q, i) => this.tone(t + .05 + i * .055, .5 - i * .06, hz(q), hz(q), .07, 'triangle', B)); break;
      case 'rev': this.rev1(id, t + .12); break;
      case 'buy': P('ticks', { v: .7, r: 1.25 }); P('clang', { v: .45, r: .8, d: .1 }); P('ring', { v: .5, r: .85, d: .16 }); this.noise(t, .22, 5200, 2600, .18, 'highpass', B); [0, 7, 12, 16].forEach((q, i) => this.tone(t + .12 + i * .06, .4, hz(q), hz(q), .06, 'triangle', B)); break;
      case 'no': this.tone(t, .1, 190, 150, .16, 'square', B); this.tone(t + .11, .14, 150, 115, .16, 'square', B); break;
      case 'morph': P('morph', { v: .85, r: 1 / Math.max(.6, k) ** .3 }); if (k > .6) { P('ticks', { v: .5, r: 1.2 }); P('ticks', { v: .4, r: .85, d: .3 }); P('clang', { v: .5, r: .55, d: .62 }); this.tone(t + .62, .4, 100, 34, .55, 'sine', B); } break;
      case 'roar': { const r = { truck: 1, super: 1.35, cont: .72, tank: .8, bus: 1.05 }[id]; P('roar1', { v: .8, r: .74 * r }); P('roar2', { v: .65, r: .64 * r, d: .04 }); this.dip(.5, .7); break; }
      case 'jump': P('whoosh', { v: 1, r: .7 }); P('whoosh', { v: .8, r: .95, d: .22 }); P('roar2', { v: .35, r: 1.7, d: .05 }); break;
      case 'splash': P('sonar', { v: .4 }); P('bubbles', { v: .7 }); P('roar2', { v: .4, r: .5 }); break;
      case 'go': P('click', { v: .8 }); P('riser', { v: .6, r: 1.7 }); P('hit', { v: .6, r: 1.1 }); this.tone(t, .5, 110, 34, .7, 'sine', B); [0, 7, 12, 19].forEach((q, i) => this.tone(t + i * .05, .7, hz(q), hz(q), .07, 'triangle', B)); this.rev1(id, t + .02, 1); P('fire', { v: .8, r: .9, d: .38 }); P('whoosh', { v: 1.1, r: .62, d: .62 }); P('skid', { v: .35, r: 1.05, d: .3 }); this.dip(.4, .8); break;
    }
  }
  // Rồ ga: tiếng máy thật uốn cao độ, kèm nét riêng của từng xe
  rev1(id, t, go = 0) {
    const c = this.c, b = this.b.Lengine, B = this.uiBus; if (!b) return; const e = { truck: .9, super: 1.75, cont: .72, tank: .78, bus: 1 }[id], s = c.createBufferSource(), g = c.createGain(), r = s.playbackRate, a = g.gain, T = go ? 1.25 : id === 'super' ? 1.35 : 1.15; this.rv?.gain.setTargetAtTime(0, c.currentTime, .05); this.rv = g; s.buffer = b; s.loop = true; s.connect(g).connect(B);
    r.setValueAtTime(.55 * e, t); a.setValueAtTime(0, t); a.linearRampToValueAtTime(.62, t + .05); if (go) { r.exponentialRampToValueAtTime(1.9 * e, t + .5); r.exponentialRampToValueAtTime(1.45 * e, t + .58); r.exponentialRampToValueAtTime(2.3 * e, t + T); a.setValueAtTime(.7, t + T - .25); } else { r.exponentialRampToValueAtTime(1.55 * e, t + .2); r.exponentialRampToValueAtTime(.85 * e, t + .42); r.exponentialRampToValueAtTime(1.95 * e, t + .64); r.exponentialRampToValueAtTime(.6 * e, t + T); a.setValueAtTime(.6, t + .66); } a.linearRampToValueAtTime(0, t + T + .05); s.start(t, .1); s.stop(t + T + .1); s.onended = () => g.disconnect();
    if (id === 'super') { this.tone(t + .1, .55, 700, 2500, .028, 'sawtooth', B); this.noise(t + .62, .25, 3800, 900, .12, 'bandpass', B, 2); this.play('fire', { bus: B, wet: 0, v: .3, r: 1.8, d: t - c.currentTime + .72 }); }
    else if (id === 'truck') { if (!go) for (const f of [155.6, 196, 233]) { this.tone(t + .72, .5, f, f * .97, .05, 'sawtooth', B); } } else if (id === 'cont') { this.noise(t + .75, .6, 5200, 2400, .2, 'highpass', B); this.play('groan', { bus: B, wet: 0, v: .3, r: .8, d: t - c.currentTime + .1 }); }
    else if (id === 'tank') { this.noise(t + .7, .45, 4600, 1800, .16, 'highpass', B); this.play('fire', { bus: B, wet: 0, v: .4, r: .7, d: t - c.currentTime + .15 }); } else if (id === 'bus' && !go) { for (const q of [.66, .84]) for (const f of [392, 494]) this.tone(t + q, .13, f, f, .045, 'square', B); this.noise(t + 1.02, .35, 5600, 3000, .13, 'highpass', B); }
  }
  ui(n) { this.play(n, { bus: this.uiBus, v: n === 'hover' ? .35 : .8, wet: 0, gap: .05 }); }
  // Tổ hợp nhiều lớp cho từng tình huống. o: vị trí, L: người nghe, k: độ mạnh
  fx(n, o, L, k = 1) {
    if (!Number.isFinite(k)) k = 1;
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
      case 'sonic': this.play('boom2', { v: .75, r: 1.25, wet: .5 }); this.play('whoosh', { v: 1.1, r: 1.7 }); this.sub?.(.5); break;
      case 'screech': { const t = this.c.currentTime; for (let i = 0; i < 3; i++) { this.tone(t + i * .09, .16, 2300 + i * 500, 5200, .07, 'sawtooth'); this.tone(t + i * .09, .16, 3100, 1500, .05, 'square'); } this.play('roar2', { v: .35, r: 2.1 }); this.play('sonar', { v: .25, r: 1.6 }); break; }
      case 'tail': this.play('whoosh', { v: 1.2, r: .5 }); this.play('boom2', { v: .7, r: .5, d: .14 }); this.play('bubbles', { v: .8, d: .1 }); break;
      case 'claw': this.play('whoosh', { v: 1.1, r: 1.35, wet: .2 }); this.play('whoosh', { v: .7, r: .8, d: .03 }); break; case 'clawhit': this.play('crash2', { v: .7, r: 1.25 }); this.play('clang', { v: .6, r: .8 }); this.sub(.5, 120, .25); break;
      case 'ult': this.play('roar1', { v: 1, r: .55, wet: .6 }); this.play('boom2', { v: .9, r: .7 }); this.play('riser', { v: .5, r: 1.6 }); this.play('fire', { v: .8, r: .7, d: .05 }); this.sub(1, 70, 1.2); this.dip(.7, .9); break;
      case 'horn': { const t = this.c.currentTime; for (const f of [146, 185, 220]) this.tone(t, .85, f, f * .96, .11, 'sawtooth'); break; } case 'charge': this.tone(this.c.currentTime, 1.5, 180, 1500, .09, 'sawtooth'); this.play('zap', { v: .4, r: .6 }); break; case 'beam': this.tone(this.c.currentTime, 2.7, 160, 95, .16, 'sawtooth'); this.noise(this.c.currentTime, 2.7, 2600, 700, .22, 'bandpass'); this.play('zap', { v: .9, r: .7 }); break;
      case 'rock': A('rocks', { v: 1, r: .8, wet: .4 }); A('crash4', { v: .55, r: .6 }); if (near) this.sub(.55, 85, .45); break; case 'static': this.play('zap', { v: .22, r: 1.7 }); break; case 'crackle': A('fire', { v: .45, r: 1.6 }); A('rocks', { v: .4, r: 1.5 }); break; case 'flame': this.play('fire', { v: 1, r: .6 }); this.play('fire', { v: .8, r: .85, d: .6 }); this.play('roar2', { v: .5, r: .6 }); this.noise(this.c.currentTime, 2.8, 900, 380, .3, 'lowpass'); break;
      case 'breath': this.play('fire', { v: .75, r: .75 }); this.noise(this.c.currentTime, .95, 950, 420, .16, 'lowpass'); break;
      case 'thunder': A('boom1', { v: 1, r: .55, wet: .9 }); A('zap', { v: .6, r: .7 }); if (near) { this.sub(1, 75, 1.1); this.dip(.5, .6); } break; case 'caralarm': { const t = this.c.currentTime + .25; for (let i = 0; i < 8; i++) this.tone(t + i * .19, .15, i % 2 ? 880 : 1180, i % 2 ? 870 : 1170, .035, 'square'); break; }
      case 'title': this.play('hit', { v: .55, r: 1.1, wet: .4 }); break; case 'riser': this.play('riser', { v: .8 }); break; case 'win': this.play('win', { v: .9 }); break; case 'die': this.play('boom3', { v: 1, r: .7, wet: .6 }); this.play('bossdie', { v: .8, r: .8 }); this.play('groan', { v: .7, r: .55, d: .3 }); this.sub(1, 80, 1.2); this.dip(.9, 1.6); break;
      case 'drone': A('drone', { v: .5, gap: .5 }); break; case 'sonar': this.play('sonar', { v: .22, wet: .8 }); break; case 'lock': this.play('hover', { v: .3, r: 1.5, wet: 0, gap: .2 }); break;
    }
  }
  update({ form, speed, boost, under, play, stage, menu, low, alt, eng = 1 }) {
    if (!this.c) return; const t = this.c.currentTime, k = speed / 80, set = (p, v, q = .12) => p.setTargetAtTime(v, t, q), L = this.loops, tr = form === 'truck', on = play || menu;
    if (L.engine) { const g = (speed % 19) / 19; set(L.engine.o.playbackRate, tr ? (.62 + g * .5 + k * .42 + (boost ? .18 : 0)) * eng : .5, .07); set(L.engine.g.gain, tr && on ? (menu ? .2 : .3 + (boost ? .14 : 0)) : 0); }
    const f = form === 'shark' ? 36 + k * 26 : form === 'eagle' ? 62 + k * 62 : 44 + k * 44; this.eo.forEach(o => set(o.frequency, f * o.k * (tr ? eng : 1), .06)); set(this.ef.frequency, 200 + k * 520 + (boost ? 700 : 0)); set(this.eg.gain, on && !tr ? { beast: .085, eagle: .06, shark: .075 }[form] * (menu ? .5 : 1) : 0);
    if (L.wind) { set(L.wind.o.playbackRate, .75 + k * .75); set(L.wind.g.gain, under ? 0 : on ? k * k * .42 * (form === 'eagle' ? 1.7 : 1) + (boost ? .12 : 0) : .02); } if (L.sea) set(L.sea.g.gain, under ? .55 : 0, .2); if (L.city) set(L.city.g.gain, !under && (stage === 'city' || stage === 'climb' || (stage === 'sky' && alt < 60)) ? .22 : 0, .4); if (L.alarm) set(L.alarm.g.gain, low ? .13 : 0, .1);
    set(this.lp.frequency, under ? 1500 : 20000, .12); set(this.wet.gain, (stage === 'city' || stage === 'fort' || stage === 'canyon' || stage === 'port' || stage === 'cave') && !under ? .55 : under ? .4 : .2, .3); if (under && play && t - (this.sn || 0) > 7) { this.sn = t; this.fx('sonar'); }
  }
  // Bass méo: răng cưa qua bộ lọc mở rồi khép, rồi qua bộ bão hòa cho gằn tiếng
  grit(t, dur, f, g, cut = 1400) {
    const c = this.c; if (!this.dist || this.dist.context !== c) { this.dist = c.createWaveShaper(); const n = 1024, k = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; k[i] = Math.tanh(x * 3.2) / Math.tanh(3.2); } this.dist.curve = k; this.dist.oversample = '2x'; this.dist.connect(this.mg); }
    const a = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(160, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur);
    for (const [k, ty] of [[1, 'sawtooth'], [1.006, 'sawtooth'], [.5, 'square']]) { const o = c.createOscillator(); o.type = ty; o.frequency.value = f * k; o.connect(lp); o.start(t); o.stop(t + dur); } lp.connect(a).connect(this.dist);
  }
  // Nhạc màn hình chính: 150 nhịp, trống dồn, bass méo, riff kim loại, dồn lên mỗi 8 ô nhịp
  theme() {
    const S = 60 / 150 / 4, g = this.mg, P = [0, 3, 7, 10, 12, 10, 7, 3];
    while (this.nx < this.c.currentTime + .15) {
      const t = this.nx, i = this.st++, b = i % 16, bar = Math.floor(i / 16) % 16, sec = bar >> 2, root = [73.4, 58.3, 65.4, 55][bar % 4], fill = bar % 8 === 7, big = bar >= 8;
      // trống: kick bốn phách, snare 2 và 4, hi-hat mười sáu, dồn trống cuối câu
      if (b % 4 === 0 && !(fill && b > 11)) { this.tone(t, .3, 165, 42, .95, 'sine', g); this.noise(t, .012, 4000, 1500, .35, 'bandpass', g); }
      if (b % 8 === 4) { this.noise(t, .2, 2200, 900, .5, 'bandpass', g, 1.2); this.tone(t, .12, 220, 150, .25, 'triangle', g); this.noise(t + .012, .14, 1500, 1200, .22, 'bandpass', g, 2); }
      if (fill && b >= 8) { this.noise(t, .1, 1800 + b * 120, 900, .26 + (b - 8) * .04, 'bandpass', g); this.tone(t, .14, 120 + b * 10, 70, .35, 'sine', g); }
      this.noise(t, b % 4 === 2 ? .11 : .028, 9500, 7200, b % 4 === 2 ? .12 : .07, 'highpass', g);
      if (b === 0 && bar % 4 === 0) this.noise(t, 1.6, 7000, 3000, .16, 'highpass', g);
      // bass: nảy theo móc đơn, quãng tám nhảy để tạo đà
      if (b % 4 !== 0) this.grit(t, S * .9, root * ([3, 7, 11, 14].includes(b) ? 2 : 1), .2, big ? 2200 : 1300);
      else this.grit(t, S * .5, root * .5, .14, 600);
      // hợp âm chặn (power chord) đầu ô nhịp và nhịp nghịch
      if (b === 0 || b === 6 || b === 10) for (const k of [2, 3, 4]) this.tone(t, b ? .22 : .5, root * k, root * k, .045, 'sawtooth', g);
      // riff chính ở nửa sau, lên quãng tám ở đoạn cao trào
      if (sec >= 1 && b % 2 === 0) { const q = P[(b / 2 + bar) % 8] + (sec === 3 ? 12 : 0); this.tone(t, S * 1.8, root * 4 * 2 ** (q / 12), root * 4 * 2 ** (q / 12), sec === 3 ? .065 : .05, 'square', g); }
      // tiếng gió vút lên báo đoạn mới
      if (fill && b === 0) this.noise(t, S * 16, 400, 9000, .14, 'bandpass', g, 2.5);
      this.nx += S;
    }
  }
  // Nhạc nền 128 nhịp, đậm dần theo tình thế (heat 0..1)
  music() {
    if (!this.on || document.hidden) { this.nx = this.c.currentTime + .1; return; } if (this.menu) { if (!this.wasMenu) { this.st = 0; this.wasMenu = 1; } return this.theme(); } if (this.wasMenu) { this.wasMenu = 0; this.st = 0; } const S = 60 / 128 / 4, H = this.heat ?? .4;
    while (this.nx < this.c.currentTime + .15) { const t = this.nx, i = this.st++, b = i % 16, bar = Math.floor(i / 16) % 8, root = [36.7, 36.7, 43.65, 32.7, 36.7, 36.7, 49, 55][bar], g = this.mg;
      if (H > .25) { if (b % 4 === 0) this.tone(t, .22, 130, 38, .55, 'sine', g); if (b % 8 === 4) { this.noise(t, .18, 3200, 900, .26, 'bandpass', g); this.tone(t, .1, 210, 150, .12, 'triangle', g); } if (b % 2) this.noise(t, b % 4 === 3 ? .07 : .035, 9000, 7000, .07, 'highpass', g); }
      if (![0, 7].includes(b)) this.tone(t, S * 1.2, root * (b % 8 === 6 ? 2 : 1), root, H > .25 ? .18 : .1, 'sawtooth', g); if (bar >= 4 && H > .25 && [0, 3, 6, 10, 12].includes(b)) this.tone(t, .3, root * [8, 12, 9.6, 8, 14.2][[0, 3, 6, 10, 12].indexOf(b)], root * 8, .05, 'triangle', g); if (H > .8 && b % 2 === 0) this.tone(t, .09, root * (b % 4 ? 6 : 4), root * 4, .05, 'square', g); if (b === 0 && bar % 2 === 0) for (const k of [4, 4.76, 6]) this.tone(t, S * 30, root * k, root * k * 1.002, .035, 'sawtooth', g); this.nx += S; }
  }
}
