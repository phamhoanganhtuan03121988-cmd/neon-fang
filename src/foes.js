// Trùm hẻm núi "Khổng lồ dung nham" và trùm cuối "Rồng thép"
import * as THREE from 'three';
import { Kit, detail, spike, plate } from './geo.js';
import { coreMesh, armor, glow } from './rigs.js';
import { U, NOISE, R, clamp, damp, smooth, lerp, lo } from './core.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, abs, hypot } = Math;
// Đá bazan nứt dung nham
function lavaMat() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true }), hot = { value: 1 }; m.onBeforeCompile = s => { s.uniforms.uHot = hot; s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 oP;uniform float uHot,uTime;${NOISE}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{vec2 q=vec2(oP.x+oP.z*.7,oP.y+oP.z*.3)*.42;float c=abs(fbm(q+3.)-.5);diffuseColor.rgb*=.7+.6*fbm(q*3.);totalEmissiveRadiance+=vec3(2.6,.62,.09)*smoothstep(.04,.006,c)*uHot*(.75+.25*sin(uTime*3.+oP.y));}`); }; m.hot = hot; return m; }
const rockAt = (k, x, y, z, sx, sy, sz, c = [.115, .1, .1], a = 0) => k.add(new THREE.IcosahedronGeometry(1, lo(2, 1)), c, [x, y, z], [a, a * 1.7, a * .6], [sx, sy, sz]);
function golemModel() {
  const g = new THREE.Group(), m = lavaMat(), H = [.085, .075, .078], body = new Kit();
  rockAt(body, 0, 9.6, -1.6, 5.4, 4.4, 3.6); rockAt(body, 0, 6.2, -1.2, 3.6, 2.6, 2.8, H, .5); for (const s of [-1, 1]) { rockAt(body, s * 4.9, 12.4, -1.4, 2.9, 2.6, 2.8, undefined, s); for (let i = 0; i < 3; i++) body.add(spike(), [.2, .15, .14], [s * (3.6 + i * 1.2), 14.3 - i * .5, -2.4], [-.5, 0, -s * (.25 + i * .3)], [1.1, 3.4 - i * .5, 1.1]); rockAt(body, s * 2.9, 9.7, 1.4, 1.5, 2.6, 1.3, H, s * 2); }
  rockAt(body, 0, 12.4, 1.2, 2.6, 1.1, 1.3, H, .8); g.add(new THREE.Mesh(body.build(), m));
  const hk = new Kit(), hl = new Kit(); rockAt(hk, 0, 0, 0, 1.9, 1.7, 1.9); rockAt(hk, 0, -.9, .8, 1.5, .8, 1.2, H, .4); rockAt(hk, 0, .75, .9, 1.7, .5, .9, H, 1); for (const s of [-1, 1]) { hk.add(spike(), [.26, .2, .18], [s * 1.7, 1.3, -.1], [0, 0, -s * .9], [.9, 3, .9]); hl.box([12, 3.4, .5], [s * .72, .22, 1.72], [.62, .2, .2], [0, 0, s * .3]); } hl.box([5, 1.2, .2], [0, -.62, 1.85], [1.5, .12, .14]);
  const head = new THREE.Group(); head.add(new THREE.Mesh(hk.build(), m), new THREE.Mesh(hl.build(), glow())); head.position.set(0, 15.2, .6); g.add(head);
  const arms = [-1, 1].map(s => { const k = new Kit(); rockAt(k, s * .5, -2.4, 0, 1.5, 2.6, 1.5); rockAt(k, s * .7, -6.2, .8, 1.9, 2.5, 1.9, H, .7); rockAt(k, s * .7, -9.2, 1.4, 2.5, 2.1, 2.4, undefined, 1.4); for (let i = 0; i < 3; i++) k.add(spike(), [.24, .18, .16], [s * (.7 + (i - 1) * 1.1), -10.4, 3], [PI / 2 + .3, 0, 0], [.8, 1.8, .8]); const o = new THREE.Group(); o.add(new THREE.Mesh(k.build(), m)); o.position.set(s * 6.6, 12.8, -.6); g.add(o); o.s = s; return o; });
  const legs = [-1, 1].map(s => { const k = new Kit(); rockAt(k, 0, -1.6, 0, 1.8, 2.3, 1.8, H); rockAt(k, 0, -4.4, .3, 2.2, 1.5, 2.6); const o = new THREE.Mesh(k.build(), m); o.position.set(s * 2.4, 5.6, -1.2); g.add(o); o.s = s; return o; });
  const core = coreMesh(1.7); core.position.set(0, 9.6, 1.9); g.add(core);
  const doors = [-1, 1].map(s => { const k = new Kit(); rockAt(k, s * .9, 0, 0, 1.3, 2.3, .8, H, s); rockAt(k, s * 1.1, .9, .4, .9, .9, .6, undefined, 1); const o = new THREE.Mesh(k.build(), m); o.position.set(0, 9.6, 3.3); o.s = s; g.add(o); return o; });
  return { g, m, head, arms, legs, core, doors, slide: 2.1 };
}
const NS = 34;
function dragonModel() {
  const g = new THREE.Group(), mat = armor(), nm = glow(), S = [.34, .36, .41], D = [.075, .08, .095], G = [.62, .42, .16], E = [.4, .05, .035]; mat.envMapIntensity = 2.6;
  const h = new Kit(), l = new Kit(); h.box(D, [0, .3, 0], [3, 1.9, 3.6], [0, 0, 0], .4); h.box(S, [0, .75, 2.6], [2.1, 1, 3.2], [.12, 0, 0], .35); h.box(G, [0, 1.3, 3.9], [1.5, .5, .7], [.2, 0, 0], .2); h.box(E, [0, 1.45, .4], [1.5, .6, 3], [-.12, 0, 0], .25);
  for (const s of [-1, 1]) {
    h.add(plate(), S, [s * 1.6, .5, .2], [0, s * 1.2, 0], [2.2, 2.4, .8]); h.box(G, [s * .95, 1.35, 1.35], [.9, .32, 1.3], [.1, 0, -s * .45], .12); l.box([2.2, 9, 11], [s * 1.12, 1.02, 1.75], [.42, .24, .62], [0, 0, -s * .3]);
    h.add(spike(), G, [s * 1.15, 2.5, -1.5], [-1.05, 0, -s * .3], [.7, 4.6, .7]); h.add(spike(), G, [s * 1.75, 2.6, -2.6], [-.4, 0, -s * .7], [.45, 2.2, .45]); for (let i = 0; i < 4; i++) h.add(spike(), i % 2 ? E : S, [s * (1.7 + i * .16), .9 - i * .7, -1.6 - i * .25], [-1.2, 0, -s * (.7 + i * .2)], [.6, 2.7, .3]);
    for (let i = 0; i < 4; i++) h.add(spike(), [.75, .73, .68], [s * .85, .02, 3.9 - i * .7], [PI, 0, 0], [.24, i ? .6 : 1.05, .24]); for (let i = 0; i < 6; i++) h.cyl(G, [s * (1.1 + i * .42), .7 - i * .12 + sin(i) * .25, 4 - i * .5], .07 - i * .008, .8, [.3, s * 1, PI / 2], 5);
  }
  const jk = new Kit(); jk.box(D, [0, -.2, 1.8], [1.8, .5, 3.6], [0, 0, 0], .2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) jk.add(spike(), [.75, .73, .68], [s * .72, .3, 3.3 - i * .7], [0, 0, 0], [.22, .55, .22]); jk.add(spike(), E, [0, -.5, 3], [1.9, 0, 0], [.5, 1.8, .4]);
  const head = new THREE.Group(), jaw = new THREE.Mesh(jk.build(), mat); jaw.position.set(0, -.45, .5); head.add(new THREE.Mesh(h.build(), mat), new THREE.Mesh(l.build(), nm), jaw); const core = coreMesh(.85); core.position.set(0, -.1, 1.9); head.add(core); head.scale.setScalar(1.75); g.add(head);
  const s = new Kit(), sl = new Kit(); s.cyl(D, [0, 0, 0], 1.12, 1.9, [PI / 2, 0, 0], 12); s.add(new THREE.TorusGeometry(1.14, .2, 6, lo(16, 10)), S, [0, 0, .7]); s.add(plate(), E, [0, 1.02, 0], [-PI / 2, 0, 0], [1.5, 2, .5]); s.add(spike(), G, [0, 1.75, -.2], [-.5, 0, 0], [.42, 1.7, .5]); for (const q of [-1, 1]) { s.add(plate(), S, [q * 1.05, .1, 0], [-PI / 2, q * 1.35, 0], [1.4, 1.9, .5]); sl.box([.7, 3.2, 4], [q * .92, -.62, 0], [.1, .12, 1.1]); }
  const seg = new THREE.InstancedMesh(s.build(), mat, NS), lit = new THREE.InstancedMesh(sl.build(), nm, NS); seg.frustumCulled = lit.frustumCulled = false;
  return { g, head, jaw, core, seg, lit };
}
export function foes(X, T) {
  const { G, P, E, scene, parts, deb, sfx, hint, tip, impact, hurt, gain } = X, { F, warp, eshot, dying, open, beam } = T, go = golemModel(), dr = dragonModel(); go.g.visible = dr.g.visible = dr.seg.visible = dr.lit.visible = false; go.g.scale.setScalar(1.12); scene.add(go.g, dr.g, dr.seg, dr.lit);
  const o = new THREE.Object3D(), a = V3(), S = () => X.S(); let hist = [];
  const supply = (b, dt) => { if ((b.co = (b.co ?? 1) - dt) < 0) { b.co = 3.2; b.cn = (b.cn || 0) + 1; const x = R(-7, 7); for (let i = 0; i < 5; i++) E.cores.push({ x, y: 1.2, z: P.z - 200 - i * 5, k: 0 }); if (b.cn % 3 === 0) E.cores.push({ x: -x, y: 1.4, z: P.z - 215, k: 1 }); } };
  const lit = (m, b) => { const u = m.core.material.uniforms; u.t.value = b.t; b.open > 0 ? u.c.value.setRGB(12, 5 + 3 * sin(b.t * 16), 1) : u.c.value.setRGB(6, .9, .2); };
  function golem(b, dt) {
    if (P.z < -1980) warp(480); if (b.die !== undefined) { if (dying(b, dt, 5)) return; } else {
      const rage = b.hp < b.max / 2; b.s += dt; b.cd -= dt; let far = 44, tx = sin(b.t * .6) * 4, k = 1.6;
      if (b.st === 'go' && b.s > 2.4) { b.st = 'run'; b.s = 0; b.cd = .6; }
      if (b.st === 'run') {
        if (b.cd < 0 && !b.th) { b.th = .01; b.arm = b.arm ? 0 : 1; sfx('stomp'); }
        if (b.th) { b.th += dt; if (b.th > .62) { b.th = 0; b.cd = rage ? .75 : 1.25; const x = b.x + (b.arm ? 7 : -7), y = 15, z = b.z + 3, v = 38, t = (P.z - z) / v, r = R(1.35, 1.9), q = S().rock(x, y, z, r, (P.x + P.vx * .35 * t - x) / t, (1.4 - y + 11 * t * t) / t, v - P.sp, { foe: 1, hot: 1, keep: 1 }); q.hp = 99; sfx('eshot', q); if (!b.tp) { b.tp = 1; hint(tip('Đá đang bay tới! <kbd>K</kbd> vồ hoặc <kbd>Shift</kbd> húc để đánh trả', 'Đá đang bay tới! Bấm <b>Vồ</b> hoặc giữ <b>Nitro</b> húc để đánh trả'), 4.5); } } }
        if (b.s > (rage ? 5.5 : 7) && !b.th) { b.st = 'slam'; b.s = 0; b.hit = 0; sfx('charge'); }
      }
      if (b.st === 'slam') { k = 2.4; far = b.s < 1.1 ? 34 : 13; if (b.s > 1.1 && !b.hit) { b.hit = 1; sfx('tower', b); impact({ x: b.x, y: 1, z: b.z + 4 }, 1.7); G.shake = 1.3; X.dec.add(2, b.x, b.z + 4, 18, 18, R(6)); S().slabs(b.x, b.z + 4, lo(24, 10), [.2, .12, .08], 1.2); const sf = Math.floor(R(3)); [-6, 0, 6].forEach((x, i) => i !== sf && S().burst(x, P.z - P.sp * 1.02, .95)); hint(f() === 'beast' ? tip('Tay nó mắc kẹt! Áp sát <kbd>K</kbd> vồ vỡ ngực', 'Tay nó mắc kẹt! Áp sát bấm <b>Vồ</b>') : tip('Tay nó mắc kẹt! Giữ <kbd>Shift</kbd> húc vỡ ngực', 'Tay nó mắc kẹt! Giữ <b>Nitro</b> mà húc'), 2.8); } if (b.s > 4.3) { b.st = 'run'; b.s = 0; b.cd = .8; } }
      if (b.st === 'open') { far = 22; tx = sin(b.t * .5) * 3; k = 2.2; b.open -= dt; if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.sh = 4; b.cd = 1; sfx('boss'); } }
      if (G.boost && f() === 'truck' && b.dist < 15 && b.st === 'slam' && (b.hc = (b.hc || 0) - dt) < 0) { b.hc = .7; const s = { x: (b.x + P.x) / 2, y: 3, z: P.z - 6 }; F.hitBoss(13, s, 'melee', 3); impact(s, 1.5, { stop: .07 }); P.sp *= .72; b.dist += 5; G.rec = 1.2; }
      b.dist = damp(b.dist, far, k, dt); b.x = damp(b.x, clamp(b.st === 'slam' ? P.x : tx, -5, 5), 1.4, dt); supply(b, dt);
      if (Math.random() < .4) parts.smoke({ x: b.x + R(-5, 5), y: 1, z: b.z }, 1, { size: 2, v0: [0, 2, -P.sp * .6], a: .4, life: 1.3, col: [.17, .12, .1] }); if (b.open > 0) parts.fire({ x: b.x, y: 10.6, z: b.z + 3 }, 1, { sp: 3, size: 1.2, v0: [0, 2, -P.sp * .85], life: .35 });
    }
    b.z = P.z - b.dist; const m = go, w = b.t * 6.2, st = b.st === 'slam', dn = b.die !== undefined ? smooth(0, 2.3, b.die) : 0; m.g.position.set(b.x, abs(sin(w)) * .5 - dn * 7, b.z - 2); m.g.rotation.set(st ? (b.s < 1.1 ? -.12 : .3) * smooth(0, .5, b.s < 1.1 ? b.s : (b.s - 1.1) * 3) : -dn * .5, sin(b.t * .6) * .08, sin(w) * .025); m.legs.forEach(l => l.rotation.x = sin(w) * l.s * .5);
    m.arms.forEach((q, i) => { let r = sin(w) * -q.s * .28 + .12, z = q.s * .12; if (b.th && b.arm === i) { const u = b.th / .62; r = u < .7 ? -3 * smooth(0, .7, u) : lerp(-3, -1, (u - .7) / .3); } if (st) r = b.s < 1.1 ? -2.8 * smooth(0, .8, b.s) : -.75; if (b.open > 0) { r = .3; z = q.s * .75; } q.rotation.x = damp(q.rotation.x, r, b.s > 1.05 && st ? 22 : 10, dt); q.rotation.z = damp(q.rotation.z, z, 6, dt); }); m.head.rotation.set(b.open > 0 ? -.45 : .1, sin(b.t * .9) * .25, 0); m.m.hot.value = b.open > 0 ? 2.2 : 1 + (b.hp < b.max / 2 ? .6 : 0);
    b.dk = damp(b.dk || 0, b.open > 0 || b.die !== undefined ? 1 : 0, 9, dt); for (const d of m.doors) { d.position.x = d.s * b.dk * m.slide; d.rotation.y = d.s * b.dk * .7; } lit(m, b);
  }
  const f = () => X.mech.cur;
  function dragon(b, dt) {
    if (P.z < -2020) warp(480); let mouth = .12; if (b.die !== undefined) { if (dying(b, dt, 4)) return; b.y = Math.max(2, b.y - dt * 5); mouth = .7; } else {
      const rage = b.hp < b.max / 2; b.s += dt; b.cd -= dt; let far = 30, tx = sin(b.t * .85) * 9, ty = 10.5 + sin(b.t * 1.5) * 3.5, k = 1.5, kx = 1.8;
      if (b.st === 'go' && b.s > 2.8) { b.st = 'run'; b.s = 0; }
      if (b.st === 'run') { if (b.cd < 0) { b.n = (b.n || 0) + 1; b.cd = b.n % (rage ? 6 : 4) ? .16 : 1.3; eshot(b.x, b.y - 1, b.z + 6, R(-2.5, 2.5)); sfx('eshot', b); mouth = .5; } if (rage && (b.bu = (b.bu || 2) - dt) < 0) { b.bu = 2.2; S().burst(R(-7, 7), P.z - P.sp * 1.15, 1.1); } if (b.s > (rage ? 4.5 : 6)) { b.mv = (b.mv || 0) + 1; b.st = b.mv % 2 ? 'aim' : 'dive'; b.s = 0; b.done = 0; b.bx = P.x + (P.x > 0 ? -7 : 7); sfx(b.st === 'aim' ? 'charge' : 'boss'); hint(b.st === 'aim' ? 'Nó sắp phun lửa! Chạy dạt khỏi vệt cháy' : f() === 'beast' ? tip('Nó lao xuống! Áp sát thì <kbd>K</kbd> vồ vào đầu', 'Nó lao xuống! Áp sát thì bấm <b>Vồ</b>') : tip('Nó lao xuống! Giữ <kbd>Shift</kbd> húc thẳng vào đầu', 'Nó lao xuống! Giữ <b>Nitro</b> húc thẳng vào đầu'), 2.8); } }
      if (b.st === 'aim' || b.st === 'fire') { far = 30; tx = b.bx * .7; ty = 12; const hot = b.st === 'fire', v = (rage ? 8.6 : 7) * dt, dx = P.x - b.bx; mouth = hot ? .75 : .35; if (hot) b.bx += clamp(dx, -v, v); const e = { x: b.bx, y: .3, z: P.z - 1 }, m = V3(b.x, b.y - 1.6, b.z + 6);
        if (!hot) { beam.visible = true; beam.position.copy(m); beam.lookAt(e.x, e.y, e.z); beam.children[0].scale.set(.1, .1, m.distanceTo(e)); beam.children[1].scale.set(.04, .04, m.distanceTo(e)); if (b.s > 1.3) { b.st = 'fire'; b.s = 0; beam.visible = false; sfx('flame'); } }
        else { for (let i = 0; i < lo(5, 3); i++) { const t = .32, q = R(0, .3); parts.add({ x: m.x + (e.x - m.x) * q + R(-.4, .4), y: m.y + (e.y - m.y) * q, z: m.z + (e.z - m.z) * q, vx: (e.x - m.x) / t, vy: (e.y - m.y) / t, vz: (e.z - m.z) / t - P.sp, life: t * R(.8, 1.1), s0: .7, s1: 2.6, r: 5.5, g: 1.7, b: .3, k: 0 }); } parts.fire({ x: e.x, y: .5, z: P.z - 2 }, 3, { sp: 4, size: 1.2, v0: [0, 3, -P.sp * .4], life: .4 }); if (Math.random() < .4) X.dec.add(0, e.x, P.z - 2, 4, 5, R(6)); G.shake = Math.max(G.shake, .2); if (abs(dx) < 2.3 && P.y < 3.4) hurt(13, 'Lách khỏi luồng lửa'); if (b.s > 2.8) { open(b, 4.6); sfx('wall', b); hint('Họng nó quá nhiệt! Dồn đạn vào lõi', 2.5); } } }
      if (b.st === 'dive') { k = 1.9; kx = 2.8; far = b.s > 4 ? 4 : 13; if (b.s > 4) k = 5; tx = P.x; ty = 3.4; mouth = .3 + .4 * smooth(3, 4, b.s); if (G.boost && f() === 'truck' && b.dist < 16.5 && b.s > .9 && abs(b.x - P.x) < 4.5 && !b.done) stun(b, { x: b.x, y: 3, z: b.z + 5 }); if (b.s > 4 && b.dist < 8 && !b.done) { b.done = 1; if (abs(b.x - P.x) < 4 && P.y < 3.5) { hurt(20, 'Né sang bên hoặc đánh vào đầu trước khi nó đớp'); P.sp *= .55; } } if (b.s > 4.8) { b.st = 'run'; b.s = 0; b.cd = .8; } }
      if (b.st === 'open') { far = 21; k = 2.2; tx = sin(b.t * .7) * 3.5; ty = 5.4; mouth = .85; b.open -= dt; if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.cd = 1; sfx('boss'); } if (Math.random() < .6) parts.fire({ x: b.x, y: b.y, z: b.z + 5 }, 1, { sp: 2, size: 1, v0: [0, 3, -P.sp * .85], life: .35 }); }
      b.dist = damp(b.dist, far, k, dt); b.x = damp(b.x, clamp(tx, -10, 10), kx, dt); b.y = damp(b.y, ty, 1.9, dt); supply(b, dt); if (b.hp < b.max * .6 && Math.random() < .3) parts.smoke({ x: b.x, y: b.y + 1, z: b.z - 6 }, 1, { size: 1.8, v0: [0, 1, -P.sp * .8], a: .4, life: 1.2, col: [.05, .05, .055] });
    }
    b.z = P.z - b.dist; b.mo = damp(b.mo || 0, mouth, 9, dt); dr.head.position.set(b.x, b.y, b.z); dr.head.lookAt(lerp(b.x, P.x, .45), b.y - (b.y - 2) * .32, P.z + 4); dr.head.rotateZ(sin(b.t * 1.2) * .12 + (b.die || 0) * .5); dr.jaw.rotation.x = b.mo; lit(dr, b);
    hist.unshift([b.t, b.x, b.y]); while (hist.length > 2 && hist[hist.length - 1][0] < b.t - 3) hist.pop(); let j = 0; const at = i => { const t = b.t - i * .055; while (j < hist.length - 2 && hist[j + 1][0] > t) j++; const h = hist[j], n = hist[j + 1] || h, q = h[0] === n[0] ? 0 : clamp((h[0] - t) / (h[0] - n[0]), 0, 1), u = Math.min(1, i / 9); return a.set(lerp(h[1], n[1], q) + sin(b.t * 2.1 - i * .34) * 2.6 * u, lerp(h[2], n[2], q) + 1.2 * u + cos(b.t * 1.7 - i * .3) * 2 * u + u * 1.5 + i * .16, b.z - 1.6 - i * 2.35).clone(); };
    let p = at(0); for (let i = 0; i < NS; i++) { const n = at(i + 1), s = 1.75 * (i < 3 ? .82 + i * .08 : 1 - .82 * ((i - 3) / (NS - 3)) ** 1.6); o.position.copy(p).add(n).multiplyScalar(.5); o.lookAt(p); o.scale.set(s, s, p.distanceTo(n) / 1.75); o.updateMatrix(); dr.seg.setMatrixAt(i, o.matrix); dr.lit.setMatrixAt(i, o.matrix); p = n; } dr.seg.instanceMatrix.needsUpdate = dr.lit.instanceMatrix.needsUpdate = true;
  }
  function stun(b, s) { b.done = 1; F.hitBoss(14, s, 'melee'); if (b.hp <= 0) return; open(b, 5.6); impact(s, 1.6, { stop: .08 }); G.shake = 1.3; gain(600, 'Choáng rồng'); sfx('tower', b); hint('Nó choáng rồi! Bắn vào họng', 2.4); P.sp *= .8; }
  return {
    start(kind) { hist = []; (kind === 'golem' ? go : dr).g.visible = true; if (kind === 'dragon') dr.seg.visible = dr.lit.visible = true; },
    hide() { go.g.visible = dr.g.visible = dr.seg.visible = dr.lit.visible = false; }, golem, dragon,
    claw(b, tail) { if (b.kind === 'golem' && b.st === 'slam' && b.dist < 19) { F.hitBoss(tail ? 13 : 7, { x: b.x, y: 7, z: b.z + 3 }, 'melee', tail ? 2 : 1); return 1; } if (b.kind === 'dragon' && b.st === 'dive' && b.dist < 17.5 && b.y < 6.5 && abs(b.x - P.x) < 6 && !b.done) { stun(b, { x: b.x, y: 3.4, z: b.z + 5 }); return 1; } if (b.kind === 'dragon' && b.open > 0 && b.dist < 17) { F.hitBoss(7, { x: b.x, y: 4, z: b.z + 5 }, 'melee'); return 1; } return 0; },
  };
}
