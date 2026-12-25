// Cốt truyện: đoạn mở đầu, cảnh trùm xuất hiện, khoảnh khắc hạ trùm, lời bộ đàm và cảnh kết
import * as THREE from 'three';
import { U, clamp, lerp, smooth, damp, R, lo } from './core.js';
import { gone, capt } from './ui.js';
import { brief } from './brief.js';
const { sin, cos, max, min, abs } = Math, HQ = 'Chỉ huy', NEWS = 'Đài thành phố';
// Tám thủ lĩnh Bầy Hoang
export const CHIEF = {
  rig: ['Tê giác thép'],
  ship: ['Cú đêm thép'],
  octo: ['Bạch tuộc thép'],
  crab: ['Cua thép'],
  worm: ['Sâu cát'],
  golem: ['Khổng lồ dung nham'],
  ant: ['Kiến chúa'],
  dragon: ['Rồng thép'],
};
const NAME = { truck: 'xe đầu kéo', super: 'siêu xe', cont: 'xe container', tank: 'xe bồn', bus: 'xe buýt' };
export function story(X) {
  const { G, P, E, scene, cam, parts, deb, mech, sfx, impact, explode, title } = X, T = {}, met = new Set(), S = () => X.S(), F = () => X.F(), air = () => P.y > 20, wet = () => P.y < 0;
  // ---------- Xe cảnh sát: xe thường gắn dàn đèn nháy ----------
  const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(.62, .2, .3), new THREE.MeshBasicMaterial(), 24), o = new THREE.Object3D(), col = new THREE.Color(); bar.frustumCulled = false; bar.count = 0; bar.setColorAt(0, col); scene.add(bar); let cops = [];
  T.cop = (x, z, ry = 0, v = 0) => { const c = { x, z, v, ry, c: 7, k: 0, cop: 1 }; E.traffic.push(c); cops.push(c); return c; };
  T.draw = () => {
    let j = 0; const t = U.uTime.value; cops = cops.filter(c => E.traffic.includes(c)); for (const c of cops) { if (j > 22 || abs(c.z - P.z) > 260) continue; const w = floor(t * 5 + c.x) % 2; let y = 1.52; o.rotation.set(0, c.ry, 0); o.position.set(c.x, 0, c.z); if (c.rb) { const q = c.rb.rotation(), p = c.rb.translation(); o.quaternion.set(q.x, q.y, q.z, q.w); o.position.set(p.x, p.y, p.z); y = .72; } o.updateMatrix(); const M = o.matrix.clone(); for (const s of [-1, 1]) { o.position.set(s * .34, y, .15); o.rotation.set(0, 0, 0); o.updateMatrix(); bar.setMatrixAt(j, o.matrix.premultiply(M)); const on = (s > 0) === !!w; bar.setColorAt(j++, s > 0 ? col.setRGB(on ? 9 : .5, on ? .9 : .04, on ? .5 : .03) : col.setRGB(on ? .6 : .03, on ? 2.6 : .1, on ? 9 : .5)); } }
    bar.count = j; bar.visible = j > 0; bar.instanceMatrix.needsUpdate = bar.instanceColor.needsUpdate = true;
  };
  const floor = Math.floor, look = (x, y, z, tx, ty, tz, fov = 50) => { if (X.gnd()) { x = clamp(x, -13, 13); y = max(.7, y); } cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.fov = fov; cam.updateProjectionMatrix(); }, cut = () => { X.post.cut = true; };
  // Dòng xe chạy theo trong lúc chiếu cảnh
  const flow = dt => { for (const c of E.traffic) if (c.rb) c.t += dt; else c.z -= c.v * dt; deb.hasCars = E.traffic.some(c => c.rb); if (X.gnd()) S().update(dt); };
  const steady = (dt, sp) => { P.sp = damp(P.sp, sp, 2, dt); P.z -= P.sp * dt; P.vx = damp(P.vx, 0, 5, dt); P.x = damp(P.x, 0, 1.6, dt); if (X.gnd()) { P.vy -= 40 * dt; P.y = max(0, P.y + P.vy * dt); if (!P.y) P.vy = 0; mech.s.air = 0; } else P.vy = 0; P.pitch = damp(P.pitch, 0, 4, dt); P.barrel = P.dash = P.spin = 0; mech.s.steer = damp(mech.s.steer, 0, 5, dt); };
  const sweep = () => { G.ult = 0; G.boost = false; for (const s of E.shots) if (s.rk) s.dead = 1; E.shots = []; E.bursts = []; X.C().clear(); X.SP().clear(); for (const m of E.mines) scene.remove(m.o); E.mines = []; };
  // ---------- Trùm ra mắt ----------
  T.arrive = b => {
    if (met.has(b.kind)) return; met.add(b.kind); gone(); const q = CHIEF[b.kind]; if (G.stage === 'city') E.traffic = E.traffic.filter(c => c.rb || c.x < 2); let bo = .5, roar = 0; const sd = b.kind === 'ship' ? -1 : 1, face = { rig: -1, ship: -1 }[b.kind] || 1;
    X.startCine(b.kind === 'dragon' ? 4.8 : 4.2, (t, dt) => {
      steady(dt, wet() ? 24 : 34); b.cd = max(b.cd, 1.6); if (b.kind !== 'octo') { b.st = 'go'; b.s = min(b.s, 1); } b.dist = min(b.dist, 95); X.boss(dt); E.shots = E.shots.filter(s => s.me); flow(dt);
      if (!roar && t > .7) { roar = 1; X.big(q[0], '', 2.6); sfx('roar'); G.shake = 1.1; }
      if ((bo -= dt) < 0) { bo = R(.35, .6); const s = Math.random() > .5 ? 1 : -1, p = X.gnd() ? { x: s * R(9, 15), y: 1.5, z: b.z - R(0, 16) } : { x: b.x + s * R(12, 22), y: b.y + R(-9, 8), z: b.z - R(0, 14) }; explode(p, 1.3, -P.sp * .4); sfx('boom', p); if (X.gnd()) S().blast(p.x, p.z, 9, .8); if (G.stage === 'city') S().burst(s * 17, p.z - 12, 0, 1); }
      const k = smooth(0, 4.2, t), h = b.kind === 'golem' ? 9 : b.kind === 'crab' || b.kind === 'ant' ? 5 : b.y || 4, big = { ship: 34, octo: 40, dragon: 30, rig: 27, golem: 26, crab: 25, ant: 24, worm: 24 }[b.kind] || 19;
      look(b.x + sd * (X.gnd() ? lerp(7.5, 5, k) : lerp(12, 7, k)), X.gnd() ? lerp(2, 3.4, k) + (G.stage === 'desert' ? 1.4 : 0) : b.y - 5 + k * 5, b.z - (b.kind === 'rig' ? 9 : 0) + face * lerp(big + 8, big - 3, k), b.x, h * (X.gnd() ? .8 : 1), b.z - (b.kind === 'rig' ? 9 : 0), 54);
    }, () => {}, []);
  };
  // ---------- Hạ trùm: quay chậm, nổ dây chuyền, rồi siêu thú gầm giữa tàn lửa ----------
  let dead = null; T.slain = b => { dead = { x: b.x, y: b.y, z: b.z }; };
  T.slay = (b, then) => {
    const kind = b.kind, q = CHIEF[kind], last = kind === 'dragon', side = b.x > P.x ? -1 : 1, D = last ? 5.4 : 4; let t1 = 0, roar = 0, shown = 0; dead = null; sweep(); E.traffic = E.traffic.filter(c => c.rb || c.cop || P.z - c.z > 130); G.flash = .45; G.shake = 1.4; G.hold = G.stop = 0; mech.s.roar = 0;
    X.startCine(60, (t, dt) => {
      flow(dt); const c = X.cine();
      if (!dead) {
        steady(dt, wet() ? 22 : 30); G.tsT = b.die < .28 ? .2 : b.die < 2.5 ? .85 : .3; X.boss(dt); const k = smooth(0, 3, b.die), y = X.gnd() ? 4 : b.y;
        if (dead) { const e = { x: dead.x, y: max(X.gnd() ? 3 : -99, dead.y), z: dead.z }; explode(e, lo(4, 3), -P.sp * .3); for (let i = 0; i < 2; i++) parts.star(e, 20 - i * 6, wet() ? [2, 5, 8] : [9, 4, 1], .5, -P.sp * .3); if (X.gnd()) S().slabs(e.x, e.z, lo(26, 12), X.soil(), 1.2); impact(e, 1.6); G.flash = .3; G.shake = 1.6; sfx('boom', e); sfx('thunder', e); t1 = t; return; }
        look(b.x + side * lerp(15, 10, k), y + lerp(1.5, 5, k), b.z + lerp(25, 17, k), b.x, y, b.z - 2, lerp(56, 44, k)); return;
      }
      const u = t - t1; if (u < .75) { G.tsT = .4; steady(dt, 26); cam.lookAt(dead.x, max(X.gnd() ? 3 : -99, dead.y), dead.z); return; }
      if (!shown) { shown = 1; cut(); G.tsT = 1; deb.wipe(P.z + 6); E.cores = []; if (!X.gnd() && !wet()) { P.y = 236; P.x = 0; } if (X.gnd() && mech.cur === 'truck') { X.setForm('beast', .7); sfx('stomp'); } }
      const v = u - .75, g = X.gnd(), z = P.z, y = P.y; steady(dt, g ? 13 : wet() ? 16 : 24);
      if (!roar && v > .95) { roar = 1; mech.s.roar = 1.7; sfx('roar'); X.snd.fx('roar'); sfx('win'); G.shake = .9; impact({ x: P.x, y: y + 1, z: z + 3 }, 1); X.big('Đã hạ ' + q[0], ''); }
      // tàn lửa và xác máy cháy phía sau
      if (!wet()) { for (let i = 0; i < lo(3, 1); i++) parts.add({ x: P.x + R(-14, 14), y: y + R(1, 13), z: z + R(-9, 16), vx: R(-1, 1), vy: R(-1.4, .4), vz: R(-2, 2), life: R(1, 2), s0: .07, s1: .02, r: 8, g: 2.8, b: .4, k: 1, grav: .8, drag: .3 }); if (Math.random() < .7) for (const s of [-1, 1]) { const p = { x: P.x + s * R(5, 11), y: g ? .5 : y + R(-6, 6), z: z + R(8, 20) }; parts.fire(p, 1, { sp: 1.5, size: 1.5, v0: [0, 4, 0], life: .5 }); if (Math.random() < .3) parts.smoke(p, 1, { size: 2.4, v0: [0, 3, 0], a: .3, life: 1.8, col: [.05, .045, .045] }); } } else parts.bubbles({ x: P.x + R(-9, 9), y: y - 5, z: z + R(-8, 8) }, 2, 1);
      const k = v / D, a = lerp(-.75, .55, smooth(0, 1, k)) * side, d = g ? lerp(13, 9.5, k) : lerp(21, 15, k); look(P.x + sin(a) * d, y + (g ? lerp(1.1, 2.2, k) : lerp(-3, 2, k)), z - cos(a) * d, P.x, y + (g ? 3 : .6), z, 50);
      if (v > D) c.t = 1e3;
    }, then, []);
  };
  const town = (z, form = 'truck') => { X.clearAll(); G.stage = 'city'; P.z = z; P.x = 2.6; P.y = P.vx = P.vy = P.roll = P.pitch = P.yaw = 0; X.setForm(form, 0); U.uShift.value = 0; S().reset(); cops = []; cut(); };
  const cars = (z, n, x = [-2.8, -7.6, 7.6], v = 14) => { for (let i = 0; i < n; i++) E.traffic.push({ x: x[i % x.length] + R(-.3, .3), z: z - i * 17 - R(6), v: v + R(-2, 2), ry: 0, c: floor(R(7)) }); };
  // ---------- Kết: thành phố lúc bình minh, cỗ máy lại lẫn vào dòng xe ----------
  T.end = then => {
    G.fade = 1; S().calm = 1; town(-620); let c2 = 0; for (let i = 0; i < 3; i++) T.cop(-7.6, P.z + 10 - i * 26, 0, 12); cars(P.z + 24, 6, [-2.8], 12);
    X.startCine(10.5, (t, dt) => {
      P.sp = 13; P.z -= 13 * dt; P.x = 2.6; flow(dt); T.dawn(); const k = t / 10.5; if (k < .5) look(7.6, 1.2, P.z - 17 + k * 9, 1.6, 2.2, P.z, 46); else { if (!c2) { c2 = 1; cut(); } look(-1.5, 2.6 + (k - .5) * 26, P.z + 15 + (k - .5) * 22, 1.4, 3.4, P.z - 22, 50); }
    }, () => { then(); }, [[.8, NEWS, 'Bầy Hoang đã tan rã. Thành phố an toàn.'], [4, '', `Trên phố lại có một chiếc ${NAME[mech.id]} như bao chiếc khác.`], [7.2, HQ, 'Titanmaw, giữ máy. Khi nào cần, chúng tôi sẽ gọi.']]);
    X.cine().skip = 1; document.body.classList.add('skippable');
  };
  T.dawn = () => { X.zone(1); U.uSkyA.value.setRGB(.42, .22, .13); U.uSkyB.value.setRGB(.05, .085, .19); U.uSkyC.value.setRGB(.55, .25, .1); U.uFogCol.value.set(0x6a5148); scene.fog.color.set(0x6a5148); };
  T.road = () => null;
  // Chạy phụ đề theo giờ của cảnh
  T.caps = c => { if (c.cap) while (c.cap[0] && c.t >= c.cap[0][0]) { const [, w, s] = c.cap.shift(); capt(w, s); if (w) sfx('lock'); } };
  T.skip = () => { if (T.telling()) return T.leave(); const c = X.cine(); if (c && c.skip) c.t = c.dur; };
  // Xe cảnh sát chạy cùng ở màn phố
  let beat = 0; T.patrol = () => { if (G.stage !== 'city' || E.boss) { if (G.stage !== 'city') beat = 0; return; } const n = floor(-P.z / 420); if (P.z > -40) beat = 0; if (n >= beat) { beat = n + 1; for (const s of [-1, 1]) T.cop(s * 7.6, P.z - 150 - (s > 0 ? 14 : 0), 0, 40); } };
  T.reset = () => met.clear(); addEventListener('keydown', e => { const c = X.cine(); if (T.telling() && G.mode === 'play' && ['Enter', 'Space', 'ArrowRight', 'Escape'].includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) e.code === 'Escape' ? T.leave() : T.next(); return; } if (c && c.skip && G.mode === 'play' && ['Enter', 'Escape', 'Space'].includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); T.skip(); } }, true);
  brief(X, T); T.meshes = [bar]; return T;
}
