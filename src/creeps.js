// Lính chặn đường, bẫy, ải phục kích trước trùm và các đòn cuồng bạo của trùm
import * as THREE from 'three';
import { U, R, clamp, damp, lerp, smooth, lo } from './core.js';
import { mobModel, TH, NETR } from './mobs.js';
import { cfg } from './ui.js';
import { shop } from './shop.js';
const { sin, cos, PI, abs, hypot, max, min, sign, floor } = Math;
export const DIFF = { hurt: () => [.65, 1, 1.4][cfg.diff], hp: () => [.75, 1.25, 1.6][cfg.diff] };
// Máu, cỡ sát thương tối đa mỗi cú, điểm, tên
const LOOT = { bike: 2, guard: 4, hound: 2, crawl: 3, turret: 3, jet: 2, fish: 1, eel: 4, jelly: 2, net: 2 }, BOUNTY = { rig: 35, ship: 40, octo: 45, crab: 45, worm: 50, golem: 55, ant: 55, dragon: 90 }, pay = n => Math.max(1, Math.round(n * [.75, 1, 1.4][cfg.diff]));
const DEF = { bike: [5, 250, 'Quái xế'], guard: [13, 500, 'Xe khiên'], hound: [6, 300, 'Sói máy'], crawl: [9, 350, 'Bọ máy'], turret: [8, 300, 'Tháp pháo'], jet: [4, 250, 'Phi kích'], fish: [2.5, 150, 'Cá máy'], eel: [14, 500, 'Lươn điện'], jelly: [6, 250, 'Sứa điện'], net: [5, 300, 'Lưới điện'] };
const BOSSN = { bike: 'Trùm quái xế', guard: 'Pháo đài di động', hound: 'Sói đầu đàn', crawl: 'Bọ chúa', jet: 'Phi đội trưởng', eel: 'Lươn tổ' }, CAVE = { crawl: 'Kiến lính' }, DES = { crawl: 'Bọ cạp máy', '*': 'Bọ cạp chúa' };
// Các đợt phục kích. Dấu * là thủ lĩnh
const WAVES = {
  city: [['bike', 5], ['guard', 2, 'bike', 4], ['jet', 3, 'bike', 3, '*bike', 1]], sky: [['jet', 5], ['jet', 5, 'net', 2], ['jet', 4, '*jet', 1]], sea: [['fish', 10], ['eel', 2, 'fish', 6], ['fish', 6, '*eel', 1]],
  port: [['guard', 2, 'bike', 3], ['hound', 6], ['bike', 3, 'hound', 2, '*guard', 1]], desert: [['crawl', 5], ['bike', 4, 'crawl', 3], ['crawl', 3, '*crawl', 1]], canyon: [['hound', 6], ['jet', 4, 'hound', 3], ['hound', 3, '*hound', 1]],
  cave: [['crawl', 5], ['jet', 4, 'crawl', 3], ['crawl', 3, '*crawl', 1]], fort: [['guard', 3, 'jet', 2], ['hound', 4, 'bike', 3], ['jet', 2, 'hound', 2, '*guard', 1]],
};
// Lính rải dọc đường và bẫy của từng vùng
const POOL = { city: ['bike', 2, 'jet', 2, 'guard', 1], sky: ['jet', 3], sea: ['fish', 5, 'eel', 1], port: ['bike', 2, 'guard', 1, 'hound', 2], desert: ['bike', 2, 'crawl', 2], canyon: ['hound', 2, 'jet', 2], cave: ['crawl', 2, 'hound', 2], storm: ['jet', 4, 'jet', 3], snow: ['hound', 3, 'bike', 3, 'guard', 1], fort: ['hound', 2, 'guard', 1, 'bike', 3] };
const TRAP = { city: ['saw', 'burst', 'sink', 'quake'], sky: ['net'], sea: ['jelly', 'jelly', 'net'], port: ['saw', 'fall', 'turret', 'sink'], desert: ['burst', 'turret', 'roll', 'sink', 'quake'], canyon: ['burst', 'roll', 'turret', 'quake', 'sink'], cave: ['fall', 'saw', 'fall', 'quake', 'sink'], storm: ['net'], snow: ['roll', 'saw', 'fall', 'sink'], fort: ['turret', 'saw', 'burst', 'quake', 'sink'] };
// [chặng, điểm vòng lại, độ dài vòng, trùm]
const GATE = { city: [-1800, 600, 'rig'], sky: [-4074, 624, 'ship'], sea: [-1e9, 0, 'boss'], port: [-1980, 480, 'crab'], desert: [-1980, 480, 'worm'], canyon: [-1980, 480, 'golem'], cave: [-1980, 480, 'ant'], fort: [-2020, 480, 'dragon'] };
// Trùm: hệ số máu, giáp ban đầu
const BHP = { rig: 2.3, ship: 2.3, octo: 2.5, crab: 3.1, worm: 2.4, golem: 2.5, ant: 2.1, dragon: 1.6 }, SH = { rig: 3, golem: 4, crab: 2 };
export function creeps(X) {
  const { G, P, E, scene, parts, deb, dec, mech, sfx, hint, tip, title, impact, explode, gain, hurt } = X, F = () => X.F(), S = () => X.S(), gnd = () => P.y >= 0 && G.stage !== 'sky' && G.stage !== 'storm', wet = () => P.y < 0;
  let A = null, done = {}, told = {}, trapT = 0; E.haz = []; const col = () => TH[G.stage] || TH.city;
  // ---------- Thanh máu nổi ----------
  const N = 16, bar = [0x05070c, 0xffffff].map((c, i) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(.5, 0, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 1 : .55, depthTest: false, depthWrite: false, fog: false }), N); m.frustumCulled = false; m.count = 0; m.renderOrder = 8 + i; m.setColorAt(0, new THREE.Color()); scene.add(m); return m; }), dm = new THREE.Object3D(), cc = new THREE.Color();
  // ---------- Vệt đỏ báo làn ----------
  const lane = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 90).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(3.2, .42, .12) }, a: { value: 0 }, t: U.uTime }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float a,t;void main(){float e=smoothstep(.42,.5,abs(v.x-.5)),s=smoothstep(.45,.55,fract(v.y*16.+abs(v.x-.5)*1.4+t*1.6));gl_FragColor=vec4(c*a*(.05+.75*e+.13*s)*smoothstep(1.,.55,v.y),1.);}' })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }), LX = [-6.5, -2.17, 2.17, 6.5]; let LN = null;
  function lanes(n, safe) { if (LN || !gnd()) return; const k = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, safe); LN = { t: 0, d: 1.25, bad: [0, 1, 2, 3].filter(i => !k.includes(i)), n }; sfx('charge'); if (!told.lane) { told.lane = 1; hint('Làn nào sáng đỏ là sắp nổ, chạy sang làn tối', 3.4); } }
  function laneStep(dt) {
    if (!LN) { for (const m of lane) m.visible = false; return; } const o = LN; o.t += dt; const hot = o.t > o.d; lane.forEach((m, i) => { m.visible = o.bad.includes(i); m.position.set(LX[i], .13, P.z - 30); m.material.uniforms.a.value = hot ? 1.6 * (1 - (o.t - o.d) / .5) : .35 + .5 * o.t / o.d + .25 * sin(o.t * 22) * (o.t / o.d); });
    if (hot) { if (!o.hit) { o.hit = 1; sfx('boom', { x: 0, y: 1, z: P.z - 12 }, .8); G.shake = max(G.shake, .7); G.flash = max(G.flash, .06); for (const i of o.bad) for (let q = 0; q < lo(9, 5); q++) { const z = P.z + 4 - q * 8; parts.fire({ x: LX[i] + R(-1.4, 1.4), y: .4, z }, 2, { sp: 3, size: 1.5, v0: [0, 16, -P.sp * .5], life: .45, col: [col().L[0] * .55, col().L[1] * .55, col().L[2] * .55] }); if (q % 3 === 0) parts.smoke({ x: LX[i], y: .5, z }, 1, { size: 2, up: 4, a: .35, v0: [0, 4, -P.sp * .3] }); } } if (o.t < o.d + .28 && P.y < 4.5 && o.bad.some(i => abs(P.x - LX[i]) < 2.1)) hurt(13, 'Chạy sang làn không sáng đỏ'); if (o.t > o.d + .5) LN = o.n > 1 ? null : null; }
  }
  // ---------- Sinh lính ----------
  const nameOf = (k, el) => el ? (k === 'crawl' && G.stage === 'desert' ? DES['*'] : BOSSN[k]) : (G.stage === 'cave' && CAVE[k]) || (G.stage === 'desert' && DES[k]) || DEF[k][2];
  function mob(k, o = {}) {
    if (E.drones.length > lo(11, 8)) return null; const el = !!o.el, [h, pt] = DEF[k], mx = h * (el ? 5.5 : 1) * (k === 'net' || k === 'jelly' ? 1 : DIFF.hp() * (o.wv ? 1.5 : 1)), m = mobModel(k, G.stage); scene.add(m.o); if (el) m.o.scale.multiplyScalar(k === 'guard' ? 1.35 : 1.6); if (k === 'jet' && !gnd()) m.o.scale.multiplyScalar(1.45);
    const d = { k, el, o: m.o, v: m.v, mob: 1, pt: pt * (el ? 5 : 1), nm: nameOf(k, el), max: mx, h: mx, cap: el ? mx * .16 : max(6, mx * .6), iv: 0, t: 0, st: 'in', s: 0, q: 60, x: 0, y: 0, z: 0, hd: 0, ry: k === 'bike' || k === 'hound' || k === 'jet' ? PI : 0, ph: R(6), cd: R(1.2, 2.6), rm: R(2.5, 5), r: m.v.r * (el ? 1.5 : 1), wv: o.wv, i: o.i || 0, ox: 0, oy: 0, guard: k === 'guard' };
    // Mọi đòn trong game đều trừ thẳng vào hp: chỗ này lo giáp khiên và giới hạn mỗi cú cho thủ lĩnh
    Object.defineProperty(d, 'hp', { get: () => d.h, set: v => { let n = d.h - v; if (n <= 0) { d.h = v; return; } if (d.iv > 0 && n > 4) return; if (d.guard && n < 4.5) { n *= .12; if (Math.random() < .4) sfx('ping', d); } n = min(n, d.cap); if (n > 4) d.iv = .28; d.h -= n; d.hb = 2.5; if (d.h < .05) d.h = 0; } });
    const sd = d.i % 2 ? -1 : 1; if (k === 'bike') { d.q = 120 + d.i * 9; d.x = sd * R(4, 7); } else if (k === 'hound') { d.q = 110 + d.i * 8; d.x = sd * R(5, 7.5); } else if (k === 'crawl') { d.q = 100 + d.i * 12; d.x = sd * R(2, 6); } else if (k === 'guard') { d.q = 95 + d.i * 10; d.x = sd * 3.4; } else if (k === 'jet') { d.q = 150 + d.i * 10; d.x = P.x + sd * R(9, 22); } else if (k === 'fish') { d.q = 120; d.x = P.x + R(-14, 14); } else if (k === 'eel') { d.q = 130; d.x = P.x; }
    else { d.q = o.q || 330; d.x = o.x ?? 0; } d.ox = (d.i % 4 - 1.5) * (k === 'fish' ? 6 : 10) + R(-2, 2); d.oy = (floor(d.i / 2) % 3 - .8) * 6; d.y = gnd() ? d.v.cy : P.y + d.oy; if (o.y !== undefined) d.y = o.y; d.z = P.z - d.q; E.drones.push(d); m.o.position.set(d.x, d.y - d.v.cy, d.z); return d;
  }
  const squad = (l, wv) => { let i = 0; const out = []; for (let j = 0; j < l.length; j += 2) { const el = l[j][0] === '*'; for (let n = 0; n < l[j + 1]; n++) out.push([l[j].replace('*', ''), { el, wv, i: i++ }]); } return out; };
  // ---------- Bẫy ----------
  // ---------- Hố sụt và động đất ----------
  // Miệng hố: vành đất vỡ lởm chởm, lòng hố tối sâu, đáy le lói dung nham hoặc ánh đèn theo vùng
  const PG = new THREE.CircleGeometry(1, lo(48, 28)).rotateX(-PI / 2), PV = 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    PF = `varying vec2 q;uniform float o,t;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float a=atan(q.y,q.x),r=length(q),j=.12*n(vec2(a*3.,1.))+.08*n(vec2(a*9.,4.)),R=o*(.86+j);if(r>R+.14)discard;
      float rim=smoothstep(R+.14,R,r)*smoothstep(R-.02,R+.05,r),pit=smoothstep(R,R-.04,r),dp=pow(1.-r/max(R,.01),1.6);
      vec3 col=mix(vec3(.16,.13,.11),vec3(.01,.008,.007),smoothstep(0.,.35,dp))+c*pow(dp,2.2)*(.75+.25*sin(t*3.+a*4.))*o;
      float cr=step(.82,n(q*6.))*smoothstep(R+.6,R+.14,r);gl_FragColor=vec4(mix(vec3(.3,.26,.22)*(.7+.6*n(vec2(a*14.,2.))),col,pit),max(pit,rim));}`;
  const pitMesh = () => { const m = new THREE.Mesh(PG, new THREE.ShaderMaterial({ uniforms: { o: { value: 0 }, t: U.uTime, c: { value: new THREE.Color() } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 2; m.frustumCulled = false; return m; };
  // Cột sáng bốc lên từ lòng hố, mảng nhựa đường vỡ dựng ngược quanh miệng
  const SG = new THREE.CylinderGeometry(1, .7, 1, lo(28, 16), 1, true).translate(0, .5, 0), SM = c => new THREE.ShaderMaterial({ uniforms: { c: { value: c }, a: { value: 0 }, t: U.uTime }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float a,t;void main(){float k=pow(1.-v.y,2.2)*(.65+.35*sin(v.x*40.+t*6.-v.y*9.));gl_FragColor=vec4(c*k*a,1.);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const SLAB = new THREE.BoxGeometry(1, .35, 1.4), SLM = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: .9, metalness: .05 });
  let QK = null;
  // Một hố sụt: nứt trước, gần tới thì sập. rx, rz bán kính theo ngang và dọc đường
  function sink(x, z, rx = R(3.4, 4.4), rz = R(3.6, 5.5), wait = 110) { const o = pitMesh(), L = col().L; o.material.uniforms.c.value.setRGB(L[0] * .6, L[1] * .6, L[2] * .6); o.position.set(x, .16, z); o.scale.set(rx, 1, rz); const sh = new THREE.Mesh(SG, SM(new THREE.Color(L[0] * .28, L[1] * .28, L[2] * .28))); sh.scale.set(.75, 0, .75); sh.frustumCulled = false; o.add(sh); const n = lo(9, 6); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + R(-.2, .2), b = new THREE.Mesh(SLAB, SLM); b.position.set(cos(a) * .95, -.4, sin(a) * .95); b.rotation.set(0, -a, 0); b.rotateZ(R(.5, 1.1)); b.scale.set(R(.5, .9) / rx * 2.2, 1, R(.6, 1.1) / rz * 2.4); b.visible = false; o.add(b); } scene.add(o); dec.add(2, x, z, rx * 2.6, rz * 2.6); E.haz.push({ k: 'pit', o, z, x, rx, rz, t: 0, op: 0, wait }); }
  function sinks(z, n = 1 + (Math.random() < .5)) { const l = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, min(3, n)); l.forEach((i, j) => sink(LX[i] + R(-.6, .6), z - j * R(14, 26))); if (!told.pit) { told.pit = 1; hint(tip('Đường nứt là sắp sụt! Lách sang làn khác hoặc hóa thú rồi <kbd>Space</kbd> nhảy qua', 'Đường nứt là sắp sụt! Lách sang làn khác hoặc hóa thú rồi <b>Nhảy</b>'), 3.6); } }
  function quake() { if (QK || !gnd()) return; QK = { t: 0, d: 4.2, n: 0, nx: .3 }; sfx('thunder', { x: P.x, y: 0, z: P.z - 20 }); sfx('rock', { x: P.x, y: 2, z: P.z - 30 }); title('Động đất!', 'Mặt đường đang nứt toác, vừa né vừa đánh'); }
  function quakeStep(dt) {
    if (!QK) return; if (!gnd() || G.mode !== 'play') { QK = null; return; } const q = QK; q.t += dt; const k = sin(min(1, q.t / q.d) * PI);
    G.shake = max(G.shake, .25 + .5 * k); if (P.y < 1) P.x = clamp(P.x + (sin(q.t * 9) * 2.2 + sin(q.t * 3.1) * 1.6) * k * dt, -8.5, 8.5);
    if ((q.nx -= dt) < 0 && q.t < q.d - .6) { q.nx = R(.5, .8); q.n++; const z = P.z - P.sp * .9 - R(70, 110);
      if (q.n % 2) { const i = floor(R(0, 4)), w = R(2.4, 3.2); sink(LX[i], z, w, R(5, 8), 140); } // khe nứt dài theo làn
      else for (let i = 0; i < 2; i++) { const x = R(-7, 7), zz = z - i * 18; S().rock(x, R(24, 32), zz, R(1, 1.6), R(-1.5, 1.5), 0, R(2, 5), { keep: 1 }); parts.smoke({ x, y: 22, z: zz }, 4, { size: 2.2, sy: 3, a: .3, col: [.2, .17, .14] }); }
      sfx('rock', { x: 0, y: 1, z }); }
    if (q.t > q.d) QK = null;
  }
  function pitStep(h, dt) {
    h.t += dt; const d = P.z - h.z; if (d < -20) { scene.remove(h.o); return false; }
    if (!h.op && d < h.wait) { h.op = 1e-3; sfx('rock', { x: h.x, y: 0, z: h.z }); parts.smoke({ x: h.x, y: .6, z: h.z }, lo(14, 7), { size: 2.6, sx: h.rx * .7, sy: .4, a: .45, up: 1.6, col: [.22, .19, .16], v0: [0, 3, 0] }); deb.chunk({ x: h.x, y: .8, z: h.z }, 10, 0, [.18, .16, .14], 1); G.shake = max(G.shake, .35); }
    if (h.op) { h.op = min(1, h.op + dt * 2.6); if (d > -5 && d < 260 && Math.random() < dt * 30) { const a = R(6.28), L = col().L, x = h.x + cos(a) * h.rx * R(0, .6), z = h.z + sin(a) * h.rz * R(0, .6); parts.add({ x, y: .3, z, vx: R(-1, 1), vy: R(5, 11), vz: R(-1, 1), life: R(.6, 1.2), s0: R(.1, .22), s1: .03, r: L[0] * .8, g: L[1] * .8, b: L[2] * .8, k: 1, drag: .8 }); if (Math.random() < .5) parts.smoke({ x, y: .8, z }, 1, { size: 1.8, grow: 2.5, up: 3, sp: 1, a: .35, col: [.16, .13, .11] }); } } h.o.material.uniforms.o.value = h.op ** .6; h.o.position.set(h.x, .16, h.z); { const sh = h.o.children[0], e = h.op ** .5; sh.scale.y = e * (6 + 2 * sin(h.t * 3)); sh.material.uniforms.a.value = e * (h.hit ? .5 : 1); for (let i = 1; i < h.o.children.length; i++) { const b = h.o.children[i]; b.visible = h.op > 0; b.position.y = -.4 + .55 * e; } }
    if (h.op > .3 && !h.hit && P.y < 1.2 && ((P.x - h.x) / (h.rx * .8)) ** 2 + ((P.z - 2 - h.z) / (h.rz * .8)) ** 2 < 1) {
      h.hit = 1; sfx('tower', P); impact({ x: P.x, y: .5, z: P.z - 2 }, 1.2, { stop: .06 }); parts.smoke({ x: P.x, y: .5, z: P.z - 2 }, 8, { size: 2, a: .5, up: 3, col: [.2, .17, .14] }); deb.chunk({ x: P.x, y: .5, z: P.z - 2 }, 12, -P.sp * .3, [.18, .16, .14], 1);
      P.sp *= .45; P.vy = 10; P.vx = sign(P.x - h.x || 1) * 10; hurt(16, tip('Né hố sụt: lách sang làn khác hoặc hóa thú rồi <kbd>Space</kbd> nhảy qua', 'Né hố sụt: lách sang làn khác hoặc hóa thú rồi <b>Nhảy</b>'));
    }
    if (!h.ok && !h.hit && h.op && P.z < h.z - h.rz) { h.ok = 1; gain(120, 'Né hố sụt'); }
    return true;
  }
  function trap(k) {
    const q = P.sp * 1 + 250; if (k === 'sink') return gnd() && sinks(P.z - q); if (k === 'quake') return quake(); if (k === 'burst') { S().burst(R(-6.5, 6.5), P.z - q, 1.05, 0, 5); return S().burst(R(-6.5, 6.5), P.z - q - 26, 1.05, 0, 5); } if (k === 'fall') { for (let i = 0; i < 3; i++) S().burst(R(-6.5, 6.5), P.z - q - i * 16, 1.05, 2, 5); return; }
    if (k === 'roll') { const s = Math.random() > .5 ? 1 : -1; for (let i = 0; i < 3; i++) S().rock(R(-6, 6), 3, P.z - 210 - i * 24, R(1.4, 2.1), R(-2, 2) * s, 0, 15, { keep: 1 }); return; } if (k === 'turret') { const s = Math.random() > .5 ? 1 : -1; mob('turret', { x: s * 10.8, q: 260 }); return mob('turret', { x: -s * 10.8, q: 310 }); }
    if (k === 'saw') { const m = mobModel('saw', G.stage); scene.add(m.o); E.haz.push({ k, o: m.o, v: m.v, z: P.z - q, x: 0, t: R(6) }); return; }
    if (k === 'jelly') { for (let i = 0; i < 4; i++) mob('jelly', { x: clamp(P.x + R(-24, 24), -40, 40), y: clamp(P.y + R(-14, 14), -54, -14), q: 190 + i * 30 }); return; } if (k === 'net') mob('net', { x: clamp(P.x + R(-8, 8), -50, 50), y: wet() ? clamp(P.y + R(-6, 6), -50, -20) : clamp(P.y + R(-8, 8), 50, 140), q: 260 });
  }
  function hazards(dt) { quakeStep(dt); E.haz = E.haz.filter(h => { if (h.k === 'pit') return pitStep(h, dt); h.t += dt; if (P.z - h.z < -14) { scene.remove(h.o); return false; } h.x = sin(h.t * 1.5) * 6.6; h.o.position.set(0, 0, h.z); h.v.w.position.x = h.x; h.v.w.rotation.z -= dt * 13; if (P.z - h.z < 150 && Math.random() < .6) parts.sparks({ x: h.x, y: .2, z: h.z }, 3, 9, [9, 4, 1], [sign(cos(h.t * 1.5)) * -6, 4, 0]); if (!h.hit && abs(P.z - 2 - h.z) < 3.2 && P.y < 2.3 && abs(P.x - h.x) < 3) { h.hit = 1; sfx('zap'); impact({ x: h.x, y: 1.4, z: h.z }, 1, { stop: .04 }); parts.sparks({ x: P.x, y: 1.4, z: h.z }, 70, 20, [9, 4, 1], [0, 3, -P.sp * .7]); P.vx = sign(P.x - h.x || 1) * 16; hurt(14, tip('Lách qua lưỡi cưa, hoặc hóa thú rồi <kbd>Space</kbd> nhảy qua', 'Lách qua lưỡi cưa, hoặc hóa thú rồi <b>Nhảy</b>')); } if (!h.ok && !h.hit && P.z < h.z - 3) { h.ok = 1; gain(150, 'Né cưa'); } return true; }); }
  // ---------- Từng loại lính ----------
  const shot = (d, sx = 0, v = 34, y = 0) => { F().eshot(d.x, d.y + y, d.z + 2, sx, v); d.fx = .12; }, move = (d, x, y, q, k, dt) => { const ox = d.x; d.x = damp(d.x, x, k, dt); d.y = damp(d.y, y, k, dt); d.q = damp(d.q, q, k, dt); d.vx = damp(d.vx || 0, (d.x - ox) / max(dt, .001), 8, dt); }, bite = (d, n, why, w = 2, h = 3) => { if (d.bt > 0 || abs(d.x - P.x) > w || abs(d.y - P.y - (gnd() ? 1.4 : 0)) > h || abs(d.q) > 4.4) return false; d.bt = 1; hurt(n, why); return true; }, set = (d, st) => { d.st = st; d.s = 0; }, fast = d => d.el ? 1.5 : 1;
  const AI = {
    bike(d, dt) {
      const y = d.v.cy, sl = d.x > P.x ? 1 : -1; d.ry = PI; if (d.st === 'in') { move(d, d.x, y, 16 + d.i % 4 * 3.5, 1.5, dt); if (d.q > 9) set(d, 'ride'); }
      else if (d.st === 'ride') { move(d, clamp(sin(d.t * .8 + d.ph) * 7, -7.6, 7.6), y, 15 + d.i % 4 * 3.5 + sin(d.t * .7 + d.ph) * 2, 1.6, dt); if ((d.cd -= dt * fast(d)) < 0) { d.n = (d.n || 0) + 1; d.cd = d.n % (d.el ? 4 : 2) ? .18 : R(1.8, 2.8); shot(d, R(-1.5, 1.5)); sfx('eshot', d); } if ((d.rm -= dt * fast(d)) < 0) { d.sd = sl; set(d, 'side'); sfx('horn', d); } }
      else if (d.st === 'side') { move(d, clamp(P.x + d.sd * 4.8, -8.4, 8.4), y, .5, 2.6, dt); if (d.s > .5 && Math.random() < .7) parts.sparks({ x: d.x - d.sd, y: .3, z: d.z }, 3, 9, [9, 4, 1], [0, 2, -P.sp * .6]); if (d.s > 1.25) set(d, 'slam'); }
      else { move(d, P.x - d.sd * .5, y, .5, 8, dt); if (bite(d, d.el ? 13 : 9, 'Nó áp sườn thì đánh, hoặc tăng tốc bỏ nó lại')) { P.vx = -d.sd * 20; sfx('car', d, .8); impact({ x: (d.x + P.x) / 2, y: 1.2, z: P.z }, .9); } if (d.s > .5) { d.rm = R(3.5, 6); set(d, 'ride'); } }
      for (const w of d.v.w) w.rotation.x += P.sp * dt * 1.9; d.lean = clamp(-(d.vx || 0) * .055, -.6, .6);
    },
    guard(d, dt) {
      const y = d.v.cy; d.ry = 0; if (d.st === 'in') { move(d, d.x, y, 24, 1.5, dt); if (d.q < 34) set(d, 'ride'); } else if (d.st === 'ride') { move(d, clamp(P.x * .8 + (d.i % 2 ? -2.5 : 2.5) * (d.el ? 0 : 1), -6.4, 6.4), y, 22 + d.i % 3 * 5, 1.1, dt); if ((d.cd -= dt * fast(d)) < 0) { d.cd = R(2, 2.8); for (const q of d.el ? [-6, -3, 0, 3, 6] : [-3.5, 0, 3.5]) shot(d, q, 26, 2); sfx('eshot', d); } if ((d.rm -= dt * fast(d)) < 0 && d.t > 4) { set(d, 'crush'); sfx('horn', d); if (!told.guard) { told.guard = 1; hint(tip('Khiên chặn hết đạn. <kbd>K</kbd> đánh hoặc <kbd>Shift</kbd> húc cho vỡ', 'Khiên chặn hết đạn. Đánh hoặc giữ <b>Nitro</b> húc cho vỡ'), 3.6); } } }
      else { move(d, d.s < .8 ? P.x : d.x, y, d.s < .9 ? 15 : 3.5, d.s < .9 ? 2 : 4.5, dt); if (d.s > .9) bite(d, 14, 'Né sang bên khi xe khiên phanh gấp', 3); if (d.s > 1.9) { d.rm = R(4.5, 7); set(d, 'ride'); } }
      d.v.t.rotation.y = Math.atan2(P.x - d.x, d.q); d.lean = 0;
    },
    hound(d, dt) {
      const y = d.v.cy, sd = d.i % 2 ? -1 : 1; let run = 1; if (d.st === 'in') { move(d, clamp(P.x + sd * 5, -7.8, 7.8), y, 20, d.q < 6 ? 1.7 : 1.8, dt); d.ry = PI; if (d.q > 14) set(d, 'ride'); }
      else if (d.st === 'ride') { move(d, clamp(sin(d.t * 1.1 + d.ph) * 7, -7.6, 7.6), y, 20 + d.i % 3 * 4, 1.9, dt); d.ry = PI; if ((d.rm -= dt * fast(d)) < 0) { set(d, 'turn'); sfx('roar', d, .4); } }
      else if (d.st === 'turn') { d.ry = damp(d.ry, 0, 11, dt); move(d, d.x, y - .25, 19, 3, dt); run = .5; d.v.jaw.rotation.x = .5; if (Math.random() < .5) parts.sparks({ x: d.x, y: .15, z: d.z }, 3, 7, [9, 4, 1], [0, 2, -P.sp * .4]); if (d.s > .4 && !d.fl) { d.fl = 1; parts.star({ x: d.x, y: d.y + .7, z: d.z + 2.4 }, 4, col().L.map(v => v * .8), .3, -P.sp); } if (d.s > .72) { set(d, 'leap'); d.fl = 0; d.x0 = d.x; d.lx = clamp(P.x + P.vx * .35, -8, 8); sfx('claw', d); } }
      else { const u = d.s / .72; d.ry = 0; d.x = lerp(d.x0, d.lx, min(1, u)); d.q = lerp(19, -9, u); d.y = y + sin(min(1, u) * PI) * 2.6; run = 0; if (bite(d, d.el ? 15 : 11, tip('Sói quay đầu là sắp vồ: lách đi, hoặc <kbd>K</kbd> đánh lúc nó nhảy tới', 'Sói quay đầu là sắp vồ: lách đi hoặc đánh lúc nó nhảy tới'), 2.1)) impact(d, .8); if (u > 1) { d.rm = R(2.4, 4.4); d.v.jaw.rotation.x = 0; d.q = 95 + R(0, 25); d.x = R(-6.5, 6.5); set(d, 'in'); } }
      const w = d.t * 15; for (const l of d.v.lg) l.rotation.x = run ? sin(w + l.ph) * .85 * run : -.5; d.pit = d.st === 'leap' ? -.35 + d.s * .9 : sin(w + 1) * .07; d.v.head.rotation.x = d.st === 'turn' ? -.25 : -sin(w + 1) * .07; d.lean = clamp(-(d.vx || 0) * .03, -.3, .3);
    },
    crawl(d, dt) {
      const y = d.v.cy; d.ry = 0; if (d.st === 'in') { move(d, d.x, y, 27 + d.i % 3 * 5, 1.3, dt); if (d.q < 42) set(d, 'ride'); }
      else if (d.st === 'ride') { move(d, clamp(sin(d.t * .9 + d.ph) * 7, -7, 7), y, 26 + d.i % 3 * 5, 1.4, dt); if ((d.cd -= dt * fast(d)) < 0) { d.cd = R(2, 3.2); if (d.i % 2 || d.el) { S().burst(clamp(P.x + P.vx * .4 + R(-2, 2), -7.5, 7.5), P.z - P.sp * 1.15 - 3, 1.15, 2, 5); if (d.el) S().burst(clamp(P.x + R(-6, 6), -7.5, 7.5), P.z - P.sp * 1.35 - 6, 1.3, 2, 5); } else for (const q of [-1.8, 1.8]) shot(d, q, 30); sfx('eshot', d); } if ((d.rm -= dt * fast(d)) < 0) { set(d, 'rear'); sfx('charge', d, .5); } }
      else if (d.st === 'rear') { move(d, clamp(P.x, -7.4, 7.4), y + .3, 22, 2.4, dt); if (d.s > .85) { set(d, 'rush'); } }
      else { move(d, d.x, y, -9, 2.1, dt); if (bite(d, d.el ? 15 : 12, 'Nó giương càng là sắp lao thẳng: lách sang bên hoặc đánh trả', 2.7)) P.sp *= .7; if (d.q < -7) { d.rm = R(4, 6.5); d.q = 90; d.x = R(-6, 6); set(d, 'in'); } }
      const up = d.st === 'rear' || d.st === 'rush', w = d.t * 13; for (const l of d.v.lg) l.rotation.set(0, sin(w + l.ph) * .38, l.s * max(0, cos(w + l.ph)) * .25); for (const c of d.v.cl) { c.rotation.x = damp(c.rotation.x, up ? -.75 : -.1 + sin(d.t * 3 + c.s) * .1, 9, dt); c.rotation.y = damp(c.rotation.y, up ? c.s * -.25 : c.s * .15, 9, dt); } d.pit = up ? -.16 : 0;
    },
    turret(d, dt) { d.q = P.z - d.z; d.y = d.v.cy; const q = d.q; d.v.t.rotation.y = damp(d.v.t.rotation.y, Math.atan2(P.x + P.vx * .2 - d.x, max(4, q)), 6, dt); if (q < 170 && q > 22 && (d.cd -= dt) < 0) { d.n = (d.n || 0) + 1; d.cd = d.n % 3 ? .15 : 1.3; shot(d, R(-1.5, 1.5), 46); sfx('eshot', d); } return q > -12; },
    jet(d, dt) { flyer(d, dt, 40, 10); d.o.rotation.order = 'YXZ'; if (d.st !== 'dive') { d.ry = damp(d.ry, d.st === 'in' && d.q < 26 ? PI : 0, 5, dt); d.pit = damp(d.pit || 0, 0, 5, dt); } if (Math.random() < .8) for (const s of [-1, 1]) parts.fire({ x: d.x + s * .7, y: d.y, z: d.z + (d.ry > 1.6 ? 2 : -2) }, 1, { sp: .4, size: .34, v0: [0, 0, -P.sp * .9], life: .12, col: col().L.map(v => v * .6) }); d.lean = clamp((d.vx || 0) * (d.ry > 1.6 ? -.03 : .03), -.9, .9); },
    fish(d, dt) { flyer(d, dt, 28, 7); d.v.tail.rotation.y = sin(d.t * 16 + d.ph) * .6; d.v.jaw.rotation.x = d.st === 'dive' ? .6 : d.st === 'lock' ? .35 : .08; d.yw = sin(d.t * 16 + d.ph + 1) * .1; d.ry = 0; if (Math.random() < .15) parts.bubbles(d, 1, .5, [0, 0, -P.sp * .5]); },
    eel(d, dt) {
      d.ry = 0; const w = d.t * (d.el ? 1.2 : .95) + d.ph; move(d, clamp(P.x * .7 + sin(w) * 24, -42, 42), clamp(P.y + sin(w * 1.7) * 11, -56, -11), d.st === 'in' ? 38 : 34, 1.4, dt); if (d.st === 'in' && d.q < 60) set(d, 'ride'); if (d.st === 'ride' && (d.cd -= dt * fast(d)) < 0) { d.cd = R(2.2, 3); for (const q of d.el ? [-9, -6, -3, 0, 3, 6, 9] : [-5, 0, 5]) shot(d, q, 12); sfx('zap', d); parts.star(d, 7, [1, 6, 7], .2, -P.sp); }
      (d.hs ||= []).unshift([d.x, d.y]); if (d.hs.length > 70) d.hs.pop(); d.v.jaw.rotation.x = .2 + .15 * sin(d.t * 4); d.v.seg.forEach((m, i) => { const h = d.hs[min(d.hs.length - 1, (i + 1) * 5)], k = 1 / d.o.scale.x; m.position.set((h[0] - d.x) * k, (h[1] - d.y) * k, -1.1 - i * 1.3); }); if (Math.random() < .3) parts.sparks(d, 2, 9, [1, 6, 8], [0, 0, -P.sp], false);
    },
    jelly(d, dt) { d.q = P.z - d.z; d.y += sin(d.t * 1.7 + d.ph) * dt * 2; const c = (d.t + d.ph) % 2.6, p = c > 2 ? sin((c - 2) / .6 * PI) : 0; d.sq = 1 + p * .35; if (c > 2.2 && !d.zp) { d.zp = 1; if (d.q < 120) { parts.star(d, 13, [1, 6, 7], .28, 0); sfx('zap', d, .5); } if (hypot(d.x - P.x, d.y - P.y, d.q) < 8.5) hurt(12, 'Sứa phồng lên là sắp phóng điện, đừng lại gần'); } if (c < 1) d.zp = 0; d.ry += dt * .5; return d.q > -12; },
    net(d, dt) { d.q = P.z - d.z; d.rl = (d.rl ?? R(3)) + dt * .75; const u = d.q; if (d.pq > 0 && u <= 0) { const c = cos(d.rl), s = sin(d.rl), dx = P.x - d.x, dy = P.y - d.y, a = dx * c + dy * s, b = abs(-dx * s + dy * c); if (abs(a) < NETR + 1 && b < 2) { sfx('zap'); impact({ x: P.x, y: P.y, z: P.z - 3 }, 1, { ring: false }); parts.sparks(P, 60, 20, col().L, [0, 0, -P.sp * .7], false); hurt(14, 'Bay qua phần trống của lưới điện, hoặc bắn vỡ chốt ở giữa'); } else if (hypot(dx, dy) < NETR + 4) gain(200, 'Lách lưới'); } d.pq = u; d.lean = d.rl; d.ry = 0; return u > -12; },
  };
  // Bay theo đội hình, khóa mục tiêu rồi bổ nhào
  function flyer(d, dt, dist, dm) {
    const g = gnd(), cy = g ? 6.5 + (d.i % 3) * 1.6 : clamp(P.y + d.oy, wet() ? -56 : 40, wet() ? -10 : 158), tx = (g ? 0 : P.x * .85) + d.ox * (g ? .5 : 1) + sin(d.t * .9 + d.ph) * (g ? 3 : 7);
    if (d.st === 'in') { move(d, tx, cy, dist + d.i % 3 * 6, 1.4, dt); if (abs(d.q - dist) < 16) set(d, 'ride'); }
    else if (d.st === 'ride') { move(d, tx, cy + sin(d.t * 1.6 + d.ph) * 2, dist + d.i % 3 * 6, 1.5, dt); if (d.k === 'jet' && (d.cd -= dt * fast(d)) < 0) { d.n = (d.n || 0) + 1; d.cd = d.n % (d.el ? 5 : 2) ? .2 : R(1.8, 3); shot(d, R(-2, 2), 24); sfx('eshot', d); } if ((d.rm -= dt * fast(d)) < 0) { set(d, 'lock'); sfx('drone', d); } }
    else if (d.st === 'lock') { move(d, d.x, d.y, dist * .8, 2, dt); if (Math.random() < .5) parts.star({ x: d.x, y: d.y, z: d.z + 3 }, 1.8, col().L.map(v => v * .5), .1, -P.sp); if (d.s > .75) { set(d, 'dive'); d.lx = P.x + P.vx * .35; d.ly = P.y + (g ? 1.3 : P.vy * .35); d.x0 = d.x; d.y0 = d.y; d.q0 = d.q; sfx('pass', d, 1); } }
    else { const u = d.s / (d.k === 'fish' ? .8 : .95); d.x = lerp(d.x0, d.lx, u); d.y = lerp(d.y0, d.ly, u); d.q = lerp(d.q0, 0, u); if (d.k === 'jet') { d.ry = Math.atan2(d.lx - d.x0, d.q0); d.pit = Math.atan2(d.y0 - d.ly, d.q0); } if (g && d.y < 1.2) d.y = 1.2; if (bite(d, dm * (d.el ? 1.4 : 1), 'Nó chớp sáng là sắp bổ nhào, đổi hướng ngay', 2.6, 2.8)) { impact(d, .8, { ring: false }); if (!d.el && d.k === 'jet') d.hp = 0; } if (u > 1.35) { d.rm = R(3, 6); d.pit = 0; d.q = 140 + R(0, 30); d.y = cy; set(d, 'in'); } }
  }
  const strong = () => mech.cur === 'beast' || G.boost || P.dash > 0 || P.barrel > .1;
  function step(d, dt) {
    d.t += dt; d.s += dt; d.iv -= dt; d.bt = (d.bt || 0) - dt; d.hb = (d.hb || 0) - dt; if (d.hp <= 0) { die(d); return false; }
    if (AI[d.k](d, dt) === false || (d.leave && (d.lv = (d.lv || 0) + dt) > 1.5)) { scene.remove(d.o); return false; } if (d.k !== 'turret' && d.k !== 'jelly' && d.k !== 'net') { d.z = P.z - d.q; for (const o of E.drones) if (o !== d && o.mob && abs(o.q - d.q) < 5 && abs(o.x - d.x) < 3.4 && abs(o.y - d.y) < 3) d.x += (d.x >= o.x ? 1 : -1) * dt * 5; }
    // Húc: xe đang nitro hoặc mãnh thú thì nghiền, còn không thì cả hai cùng xước
    if (gnd() && d.k !== 'jet' && d.k !== 'turret' && abs(d.x - P.x) < d.r * .75 + .6 && abs(d.q - 3) < d.r + 1.4 && P.y < 2.4 && !(d.rc > d.t)) { d.rc = d.t + .55; const st = strong(); d.hp -= st ? 11 : 3; G.rec = .8; impact({ x: (d.x + P.x) / 2, y: 1.4, z: P.z - 4 }, st ? 1.1 : .6, { stop: st ? .05 : .02 }); sfx('car', d, st ? 1 : .6); parts.sparks({ x: (d.x + P.x) / 2, y: 1.2, z: P.z - 4 }, 50, 18, [9, 4, 1], [0, 0, -P.sp * .8]); d.q += 3; d.x += sign(d.x - P.x || 1) * 1.2; if (!st && d.k !== 'hound') hurt(6, tip('Giữ <kbd>Shift</kbd> hoặc hóa thú rồi hãy húc', 'Giữ <b>Nitro</b> hoặc hóa thú rồi hãy húc')); }
    const o = d.o; o.position.set(d.x, d.y - d.v.cy * (d.el ? 1 : 1), d.z); o.rotation.set(d.pit || 0, d.ry + (d.yw || 0), d.lean || 0, 'YXZ'); if (gnd() && d.v.cy) o.position.y = max(0, d.y - d.v.cy); if (d.sq) o.scale.setScalar(d.v.sc * d.sq); if (d.fx > 0) { if (d.fx > .1) parts.star({ x: d.x, y: d.y, z: d.z + 2.5 }, 2, col().L.map(v => v * .7), .08, -P.sp); d.fx -= dt; }
    if (d.el && Math.random() < .5) parts.fire({ x: d.x + R(-1.5, 1.5), y: d.y + R(0, 1.6), z: d.z }, 1, { sp: 1, size: .5, v0: [0, 3, -P.sp * .9], life: .3, col: col().L.map(v => v * .4) }); if (d.h < d.max * .4 && Math.random() < .3) parts.smoke(d, 1, { size: .8, sp: 1, v0: [0, 2, -P.sp * .85], a: .3, life: .8, col: wet() ? [.1, .2, .26] : [.05, .05, .055] }); return true;
  }
  // Linh kiện văng ra từ xác lính, tự bay về phía người chơi
  function loot(p, n) { n = pay(n); const m = min(n, lo(6, 4)); for (let i = 0; i < m; i++) E.cores.push({ x: gnd() ? clamp(p.x + R(-2.5, 2.5), -8.4, 8.4) : p.x + R(-4, 4), y: gnd() ? 1.3 : p.y + R(-3, 3), z: min(p.z, P.z - 26) - i * 3.2, k: 3, n: floor(n / m) + (i < n % m ? 1 : 0) }); }
  function bank(n, why) { n = pay(n); shop.add(n); G.stats.part = (G.stats.part || 0) + n; X.pop(why, n); }
  function die(d) {
    const p = { x: d.x, y: d.y, z: d.z }, k = d.el ? 2 : d.k === 'fish' ? .6 : 1; explode(p, k, -P.sp); if (!wet()) { deb.chunk(p, lo(d.el ? 26 : 9, d.el ? 12 : 5), -P.sp * .8, col().A.map(v => v * 1.4), d.el ? 1 : .6); deb.crumbs(p, 16, 9, -P.sp * .8, col().D.map(v => v * 2)); } scene.remove(d.o); loot(d, d.el ? 12 : LOOT[d.k]); gain(d.pt, 'Hạ ' + d.nm); G.stats.kill++; F().rage(d.el ? 30 : 4); if (d.k !== 'fish' || Math.random() < .4) for (let i = 0; i < (d.el ? 8 : 2); i++) E.cores.push({ x: gnd() ? clamp(d.x + R(-1.5, 1.5), -8, 8) : d.x + R(-2, 2), y: gnd() ? 1.2 : d.y, z: min(d.z, P.z - 24) - i * 4, k: d.el && i === 0 ? 1 : 0 }); if (d.el) { G.tsT = .25; G.hold = .35; sfx('bossdie'); G.shake = 1.1; }
  }
  // ---------- Ải phục kích ----------
  function gate(st) {
    if (done[st] || !WAVES[st]) return true; if (!A) { A = { st, w: -1, q: [], t: 0, rest: 1.6, max: 1 }; trapT = 5; sfx('horn'); title('Phục kích', 'Hạ hết ba đợt lính chặn đường để gặp trùm'); } return false;
  }
  const alive = () => E.drones.filter(d => d.wv && d.hp > 0);
  function ambush(dt) {
    if (!A) return; const [lim, per] = GATE[A.st]; if (A.st !== G.stage) { A = null; return; } if (P.z < lim) F().warp(per); const L = alive(); A.t += dt;
    if (!A.q.length && !L.length) { if ((A.rest -= dt) < 0) { if (++A.w >= WAVES[A.st].length) { done[A.st] = 1; A = null; G.hp = min(100, G.hp + 35); F().rage(30); sfx('win'); bank(12, 'Linh kiện phá vây'); for (const h of E.haz) scene.remove(h.o); E.haz = []; title('Phá vây', 'Hồi 35 giáp. Trùm đang tới'); G.gap = 2.6; return; } A.q = squad(WAVES[A.st][A.w], 1); A.max = A.q.reduce((s, [k, o]) => s + DEF[k][0] * (o.el ? 5.5 : 1) * DIFF.hp() * 1.5, 0); A.t = 0; A.rest = 1.3; if (A.w) sfx('horn'); } }
    else if (A.q.length && L.length < lo(6, 5) && (A.sp = (A.sp || 0) - dt) < 0) { A.sp = .45; const [k, o] = A.q[0]; if (mob(k, o)) { A.q.shift(); if (o.el) { title(nameOf(k, 1), 'Thủ lĩnh ra mặt'); sfx('roar'); } } } if (A.t > 60) for (const d of L) d.leave = 1;
    if ((trapT -= dt) < 0) { trapT = R(3.4, 5) / (cfg.diff === 2 ? 1.3 : 1); const l = TRAP[A.st]; trap(l[floor(Math.random() * l.length)]); if (Math.random() < .6) { const x = gnd() ? R(-6, 6) : clamp(P.x + R(-16, 16), -40, 40), y = gnd() ? 1.2 : wet() ? clamp(P.y + R(-8, 8), -52, -14) : clamp(P.y + R(-10, 10), 48, 145); for (let i = 0; i < 5; i++) E.cores.push({ x, y, z: P.z - 200 - i * 5, k: i === 4 && Math.random() < .35 ? 1 : 0 }); } }
  }
  const hud = () => { if (!A || A.w < 0 || A.w > 2) return null; const h = alive().reduce((s, d) => s + d.h, 0) + A.q.reduce((s, [k, o]) => s + DEF[k][0] * (o.el ? 5.5 : 1) * DIFF.hp() * 1.5, 0); return { name: `Phục kích, đợt ${A.w + 1} trên 3`, hp: h, max: A.max, open: 0 }; };
  // ---------- Rải lính dọc đường ----------
  function path(st, at, r, z0, z1, gap) { const L = POOL[st], T = TRAP[st]; if (!L) return; let n = 0; for (let z = z0; z > z1; z -= gap * (.8 + r() * .4)) { const j = floor(r() * L.length / 2) * 2, q = r(); n++; if (n % 2) at(z, 60, () => squad([L[j], L[j + 1]]).forEach(([k, o]) => mob(k, o))); else at(z, 150, () => trap(T[floor(q * T.length)])); } }
  const chief = (at, z, k) => at(z, 60, () => { const d = mob(k, { el: 1 }); if (d) { title(d.nm, 'Thủ lĩnh chặn đường'); sfx('roar'); } });
  // ---------- Trùm cuồng bạo ----------
  const calmB = b => { b.open = 0; b.stun = 0; b.st = 'run'; b.s = 0; b.cd = 1.2; b.th = 0; b.roof = 0; b.done = 0; LN = null; if (SH[b.kind]) b.sh = SH[b.kind]; };
  function cap(b, d) { const n = b.ph || 0, lim = [.66, .33][n]; if (b.iv2 > 0) return 0; return lim && b.hp - d <= b.max * lim ? (b.next = 1, max(0, b.hp - b.max * lim)) : d; }
  const RING = () => { const b = E.boss, w = gnd() ? 1 : 0; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = 7.5, T = .85, v = b.dist / T - P.sp; E.shots.push({ x: b.x, y: b.y, z: b.z + 4, vx: (P.x + P.vx * .4 + cos(a) * r - b.x) / T, vy: (P.y + P.vy * .4 + sin(a) * r - b.y) / T, vz: v, t: 0 }); } sfx('eshot', b); };
  const GRID = () => { const b = E.boss; for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) { const T = .95, v = b.dist / T - P.sp; E.shots.push({ x: b.x, y: b.y, z: b.z + 4, vx: (P.x + i * 6 - b.x) / T, vy: (P.y + j * 6 - b.y) / T, vz: v, t: 0 }); } sfx('eshot', b); };
  const FAN = n => { const b = E.boss, g = R(-7, 7); for (let i = 0; i < n; i++) { const x = -8.5 + 17 * i / (n - 1); if (abs(x - g) < 2.6) continue; const T = .95, v = b.dist / T - P.sp, y = min(9, b.y); E.shots.push({ x: b.x, y, z: b.z + 4, vx: (x - b.x) / T, vy: (1.5 - y) / T, vz: v, t: 0 }); } sfx('eshot', b); };
  // ---------- Chiêu riêng của từng trùm ----------
  const ahead = (d = 1.15, l = 30) => P.z - P.sp * d - l, gap1 = () => floor(Math.random() * 4), later = (b, ms, f) => setTimeout(() => E.boss === b && b.hp > 0 && G.mode === 'play' && f(), ms);
  const WALL = (b, hole = 1) => { const gi = floor(R(-2, 3)), gj = floor(R(-1, 2)); for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) { if (abs(i - gi) < hole && abs(j - gj) < hole) continue; const T = 1, v = b.dist / T - P.sp; E.shots.push({ x: b.x, y: b.y, z: b.z + 4, vx: (P.x + i * 5.5 - b.x) / T, vy: (P.y + j * 5.5 - b.y) / T, vz: v, t: 0 }); } sfx('eshot', b); };
  const SPIRAL = (b, n = 3) => { for (let r = 0; r < n; r++) later(b, r * 330, () => { for (let i = 0; i < 12; i++) { const a = (i + r * .5) / 12 * PI * 2, T = .9, v = b.dist / T - P.sp, q = 5 + r * 2.5; E.shots.push({ x: b.x, y: b.y, z: b.z + 4, vx: (P.x + cos(a) * q - b.x) / T, vy: (P.y + sin(a) * q - b.y) / T, vz: v, t: 0 }); } sfx('eshot', b); }); };
  const RAIN = (n, hot) => { const g = gap1(); let c = 0; for (let i = 0; c < n && i < 20; i++) { const l = floor(Math.random() * 4); if (l === g) continue; S().burst(LX[l] + R(-1, 1), ahead(1, 40) - c * R(10, 18), 1.15, hot ? 2 : 0, 20); c++; } };
  const ROLL = (hot, z = P.z - 210) => { const g = gap1(); for (let i = 0; i < 4; i++) if (i !== g) S().rock(LX[i], 3, z, R(1.7, 2.1), 0, 0, 22, { keep: 1, hot }); sfx('rock', { x: 0, y: 2, z }); };
  const PIT = (n = 1) => { const l = [0, 1, 2, 3].sort((a, b) => abs(LX[a] - P.x) - abs(LX[b] - P.x)); for (let i = 0; i < n; i++) sink(LX[l[i]] + R(-.4, .4), ahead(1.25, 40) - i * 6, R(3.6, 4.2), R(5, 6.5), 400); G.shake = max(G.shake, .5); sfx('rock', { x: P.x, y: 0, z: P.z - 40 }); };
  const SIG = {
    rig: [['Pháo sừng: làn đỏ sắp nổ', (b, p) => lanes(1, p ? 1 : 2)], ['Đá lăn: tìm làn trống mà chạy', (b, p) => { ROLL(0); if (p) later(b, 900, () => ROLL(0)); }], ['Giậm sụt đường: lách khỏi hố', (b, p) => PIT(p ? 2 : 1)]],
    ship: [['Bão lông thép: lách vào chỗ hở', (b, p) => { WALL(b); if (p) later(b, 700, () => WALL(b)); }], ['Vòng lông xoáy', (b, p) => SPIRAL(b, p ? 4 : 3)], ['Lưới điện', () => trap('net')]],
    octo: [['Xoáy mực: né từng vòng đạn', (b, p) => SPIRAL(b, p > 1 ? 5 : 3)], ['Sứa điện vây quanh', () => trap('jelly')], ['Lưới đạn', (b, p) => { GRID(); if (p) later(b, 600, () => WALL(b)); }]],
    crab: [['Càng kẹp: chạy sang làn tối', (b, p) => lanes(1, p > 1 ? 1 : 2)], ['Ném container: nhìn vòng sáng mà né', (b, p) => RAIN(p ? 4 : 3, 1)], ['Bọt axit', (b, p) => FAN(p ? 16 : 13)]],
    worm: [['Nó đào dưới đường: lách khỏi hố', (b, p) => PIT(p ? 2 : 1)], ['Mạch cát phun', (b, p) => RAIN(p ? 5 : 3, 0)], ['Động đất', (b, p) => { quake(); if (p > 1) later(b, 1200, () => PIT(1)); }]],
    golem: [['Mưa thiên thạch', (b, p) => RAIN(p ? 6 : 4, 1)], ['Dung nham tràn làn', (b, p) => lanes(1, p ? 1 : 2)], ['Đá lăn bốc lửa', (b, p) => { ROLL(1); if (p) later(b, 800, () => ROLL(1)); }]],
    ant: [['Đàn kiến bay', (b, p) => { for (let i = 0; i < 2 + p; i++) mob('jet', { i }); }], ['Axit tràn làn', (b, p) => lanes(1, p ? 1 : 2)], ['Hang sụt', (b, p) => { PIT(1); RAIN(p ? 3 : 2, 0); }]],
    dragon: [['Mưa lửa', (b, p) => RAIN(p ? 6 : 4, 1)], ['Làn lửa', (b, p) => lanes(1, 1)], ['Vòng lửa', (b, p) => { RING(); FAN(p ? 16 : 13); }]],
  };
  function plus(b, dt) {
    if (b.die !== undefined || G.mode !== 'play' || b.t < 3) return; if (b.iv2 > 0) b.iv2 -= dt;
    if (b.next && !(b.iv2 > 0)) { b.next = 0; b.ph = (b.ph || 0) + 1; b.iv2 = 2; calmB(b); F().noBeam(); sfx('roar'); sfx('boss'); title('Cuồng bạo', b.ph === 1 ? 'Nó gọi thêm lính' : 'Nó dốc hết sức, giữ vững'); G.shake = 1.4; G.tsT = .35; G.hold = .35; impact({ x: b.x, y: b.y, z: b.z + 5 }, 1.5); for (let i = 0; i < 3; i++) parts.star({ x: b.x, y: b.y, z: b.z + 6 }, 16 - i * 4, [9, 3, .6], .4, -P.sp); b.xt = 2.6; b.y9 = 0; const l = WAVES[G.stage === 'boss' ? 'sea' : G.stage]?.[0]; if (l) squad([l[0], min(l[1], b.ph === 1 ? 2 : 3)]).forEach(([k, o]) => mob(k, o)); }
    if (b.iv2 > 0) { if (Math.random() < .8) parts.fire({ x: b.x + R(-5, 5), y: b.y + R(-3, 4), z: b.z + 3 }, 2, { sp: 3, size: 1.3, v0: [0, 5, -P.sp * .85], life: .4 }); return; }
    if ((b.xt = (b.xt ?? 4) - dt) < 0 && !(b.open > 0) && !(b.stun > 0) && b.st !== 'beam' && b.st !== 'fire' && b.st !== 'up' && !b.rush) { const ph = b.ph || 0; b.xn = (b.xn || 0) + 1; b.xt = [4.3, 3.4, 2.6][ph] * R(.85, 1.15); const f = SIG[b.kind]; if (f && f[(b.xn - 1) % f.length]) { const [nm, go] = f[(b.xn - 1) % f.length]; if (!told['s' + b.kind + nm]) { told['s' + b.kind + nm] = 1; hint(nm, 2.6); } go(b, ph); } }
  }
  return {
    loot, bounty: b => bank(BOUNTY[b.kind] || 40, 'Linh kiện trùm'), step, mob, trap, gate, path, chief, plus, cap, hud, lanes, busy: () => !!A, scale(b) { b.hp = b.max = Math.round(b.hp * (BHP[b.kind] || 1) * DIFF.hp()); },
    reset(ck) { A = null; LN = null; G.gap = 0; done = {}; for (const k in GATE) if (GATE[k][2] === ck) done[k] = 1; }, clear() { for (const h of E.haz) scene.remove(h.o); E.haz = []; LN = null; QK = null; A = null; for (const m of [...lane, ...bar]) m.count !== undefined ? m.count = 0 : m.visible = false; },
    update(dt) { if (G.gap > 0) { G.gap -= dt; const q = GATE[G.stage]; if (q && P.z < q[0]) F().warp(q[1]); } hazards(dt); laneStep(dt); ambush(dt); },
    draw(cam) { let j = 0; for (const d of E.drones) if (d.mob && j < N && (d.hb > 0 || d.el) && d.h > 0 && P.z - d.z > 2) { const w = d.el ? 4.2 : 2, y = d.y + (d.el ? 3.6 : 2.4), k = clamp((P.z - d.z) / 22, .6, 2); dm.quaternion.copy(cam.quaternion); dm.position.set(d.x, y, d.z); dm.translateX(-w * k / 2); dm.scale.set(w * k, .2 * k, 1); dm.updateMatrix(); bar[0].setMatrixAt(j, dm.matrix); dm.scale.set(w * k * d.h / d.max, .13 * k, 1); dm.updateMatrix(); bar[1].setMatrixAt(j, dm.matrix); bar[1].setColorAt(j, d.el ? cc.setRGB(2.4, .9, .15) : cc.setRGB(2, .35, .2)); j++; } for (const m of bar) { m.count = j; m.instanceMatrix.needsUpdate = true; } if (bar[1].instanceColor) bar[1].instanceColor.needsUpdate = true; },
  };
}
