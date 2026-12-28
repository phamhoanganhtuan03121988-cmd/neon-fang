// Lối đánh của Cua thép (bến cảng), Sâu cát (sa mạc), Kiến chúa (lòng đất)
import * as THREE from 'three';
import { crabModel, wormModel, antModel, WS } from './bossmodels.js';
import { R, clamp, damp, smooth, lerp, lo } from './core.js';
const { sin, cos, PI, abs, max, min } = Math;
export function foes2(X, T, sup, litf) {
  const { G, P, E, scene, parts, sfx, hint, tip, impact, hurt, gain } = X, { F, warp, eshot, dying, open } = T, S = () => X.S(), f = () => X.mech.cur;
  const cr = crabModel(), wo = wormModel(), an = antModel(), all = [cr.g, wo.g, wo.seg, wo.lit, an.g]; for (const o of all) { o.visible = false; scene.add(o); } let hist = []; const o = new THREE.Object3D(), a = new THREE.Vector3();
  const doors = (m, b, dt) => { b.dk = damp(b.dk || 0, b.open > 0 || b.die !== undefined ? 1 : 0, 9, dt); for (const d of m.doors) { d.position.x = d.s * b.dk * m.slide; d.rotation.y = d.s * b.dk * .8; } };
  // Xe tăng tốc húc vào trùm đang mắc kẹt
  const ram = (b, dt, on, y) => { b.hc = (b.hc || 0) - dt; if (on && G.boost && f() === 'truck' && b.hc < 0) { b.hc = .7; const s = { x: (b.x + P.x) / 2, y, z: P.z - 6 }; P.sp *= .72; b.dist += 5; G.rec = 1.2; impact(s, 1.5, { stop: .07 }); return s; } return null; };
  const wreck = (b, x, y, z) => { if (b.hp < b.max * .6 && Math.random() < .3) parts.smoke({ x, y, z }, 1, { size: 1.8, v0: [0, 2, -P.sp * .8], a: .4, life: 1.2, col: [.05, .05, .055] }); };
  function stun(b, s, t) { b.done = 1; F.hitBoss(14, s, 'melee'); if (b.hp <= 0) return; open(b, t); impact(s, 1.6, { stop: .08 }); G.shake = 1.3; gain(600, 'Đánh choáng'); sfx('tower', b); hint('Nó choáng rồi! Bắn vào lõi', 2.4); P.sp *= .85; }
  // ---------- Cua thép ----------
  function crab(b, dt) {
    if (P.z < -1980) warp(480); if (b.die !== undefined) { if (dying(b, dt, 6)) return; } else {
      const rage = b.hp < b.max / 2; b.s += dt; b.cd -= dt; let far = 33, tx = sin(b.t * .8) * 4.5, k = 1.7;
      if (b.st === 'go' && b.s > 2.4) { b.st = 'run'; b.s = 0; }
      if (b.st === 'run') {
        if (b.cd < 0) { b.n = (b.n || 0) + 1; b.cd = b.n % (rage ? 5 : 4) ? .2 : 1.5; eshot(b.x + (b.n % 2 ? 2.2 : -2.2), 10, b.z + 3, R(-2.5, 2.5)); sfx('eshot', b); }
        if ((b.fl = (b.fl ?? 1.5) - dt) < 0) { b.fl = rage ? 1.6 : 2.5; S().burst(clamp(P.x + R(-3, 3), -7, 7), P.z - P.sp * 1.2 - 4, 1.2, 2, 5); }
        if (b.s > (rage ? 4 : 5)) { b.st = 'pinch'; b.s = 0; b.hit = 0; b.side = P.x >= 0 ? 1 : -1; sfx('charge'); hint(`Nó giương càng bên ${b.side > 0 ? 'phải' : 'trái'}! Lách sang bên kia`, 1.8); }
      }
      if (b.st === 'pinch') { tx = b.side * 1.5; k = 2.6; far = b.s < 1.2 ? 21 : 13; if (b.s > 1.2 && !b.hit) { b.hit = 1; const p = { x: b.side * 4.6, y: .6, z: P.z - 5 }; sfx('tower', p); impact(p, 1.7); G.shake = 1.4; X.dec.add(2, p.x, p.z, 12, 12, R(6)); S().slabs(p.x, p.z, lo(20, 9), X.soil(), 1); parts.sparks(p, 60, 20, [9, 4, 1], [0, 0, -P.sp * .6]); if (P.x * b.side > .4 && P.y < 3.4) { hurt(18, 'Càng nào giương lên thì lách sang bên kia'); P.sp *= .7; } hint(f() === 'beast' ? tip('Càng nó mắc kẹt! <kbd>K</kbd> đánh vỡ giáp', 'Càng nó mắc kẹt! Đánh vỡ giáp') : tip('Càng nó mắc kẹt! Giữ <kbd>Shift</kbd> húc vỡ giáp', 'Càng nó mắc kẹt! Giữ <b>Nitro</b> mà húc'), 2.6); } if (b.s > 4.4) { b.st = 'run'; b.s = 0; b.cd = .8; } }
      if (b.st === 'open') { far = f() === 'beast' ? 12.5 : 21; tx = sin(b.t * .5) * 2.5; k = 2.2; b.open -= dt; if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.sh = 2; b.cd = 1; sfx('stomp'); } if (Math.random() < .6) parts.fire({ x: b.x, y: 7, z: b.z + 2.5 }, 1, { sp: 2, size: 1.1, v0: [0, 3, -P.sp * .85], life: .35 }); }
      const s = ram(b, dt, b.st === 'pinch' && b.hit && b.dist < 16, 3); if (s) F.hitBoss(13, s, 'melee', 3);
      b.dist = damp(b.dist, far, k, dt); b.x = damp(b.x, clamp(tx, -5, 5), 1.7, dt); sup()(b, dt); wreck(b, b.x + 2, 10, b.z - 4); if (Math.random() < .5) parts.sparks({ x: b.x + R(-6, 6), y: .2, z: b.z - 2 }, 2, 7, [9, 4, 1], [0, 1, -P.sp * .5]);
    }
    b.z = P.z - b.dist; const m = cr, w = b.t * 10, dn = b.die !== undefined ? smooth(0, 2.2, b.die) : 0, pin = b.st === 'pinch'; m.g.position.set(b.x, 0, b.z - 3); m.g.rotation.y = sin(b.t * .8) * .14; m.body.position.y = 6.1 + abs(sin(w)) * .28 - dn * 4.6 - (b.open > 0 ? 1.1 : 0); m.body.rotation.set(b.open > 0 ? -.12 : pin && b.s < 1.2 ? -.1 : .03, 0, sin(w) * .03 + dn * .3);
    for (const l of m.legs) { const q = w + l.i * 2.1 + (l.s > 0 ? PI : 0); l.rotation.set(0, sin(q) * .3, l.s * (max(0, cos(q)) * .2 + (b.open > 0 ? -.12 : 0) - dn * .5)); }
    for (const q of m.arms) { const act = pin && q.s === b.side; let r = -.32 + sin(b.t * 2 + q.s) * .12, y = q.s * -.25, op = .25 + .2 * sin(b.t * 4 + q.s); if (act) { r = b.s < 1.2 ? -1.45 * smooth(0, .7, b.s) : .5; y = q.s * -.12; op = b.s < 1.2 ? .8 : .05; } if (b.open > 0) { r = .42; y = q.s * .5; op = .5; } q.rotation.x = damp(q.rotation.x, r, act && b.s > 1.15 ? 26 : 8, dt); q.rotation.y = damp(q.rotation.y, y, 6, dt); q.fin.rotation.x = damp(q.fin.rotation.x, -op, 12, dt); }
    doors(m, b, dt); litf()(m, b);
  }
  // ---------- Sâu cát ----------
  const sand = (x, z, n, k = 1) => parts.smoke({ x, y: .5, z }, n, { size: 2.2 * k, sx: 2.2 * k, sy: .5, sp: 6 * k, up: 3, a: .5, life: 1.4, v0: [0, 2, -P.sp * .4], col: [.3, .21, .12] });
  function worm(b, dt) {
    if (P.z < -1980) warp(480); let mouth = .15; if (b.die !== undefined) { if (dying(b, dt, 5)) return; b.y = max(-1, b.y - dt * 5); mouth = 1; } else {
      const rage = b.hp < b.max / 2; b.s += dt; b.cd -= dt; let far = 37, tx = sin(b.t * .62) * 8, ty = 3.5 + 8.5 * sin(b.t * 1.75), k = 1.5, ky = 6, up = 0;
      if (b.st === 'go' && b.s > 2.4) { b.st = 'run'; b.s = 0; b.cd = .5; }
      if (b.st === 'run') {
        if (b.cd < 0 && b.y > 6) { b.cd = rage ? .85 : 1.35; mouth = 1; const v = 38, z = b.z + 4, t = (P.z - z) / v, q = S().rock(b.x, b.y, z, R(1.35, 1.9), (P.x + P.vx * .35 * t - b.x) / t, (1.4 - b.y + 11 * t * t) / t, v - P.sp, { foe: 1, keep: 1 }); q.hp = 99; b.mt = .3; sfx('eshot', q); if (!b.tp) { b.tp = 1; hint(tip('Nó khạc đá! <kbd>K</kbd> đánh hoặc <kbd>Shift</kbd> húc để trả lại', 'Nó khạc đá! Đánh hoặc giữ <b>Nitro</b> húc để trả lại'), 3.4); } }
        if (b.s > (rage ? 5 : 6.8)) { b.st = 'dig'; b.s = 0; b.bx = P.x; sfx('boss'); hint('Nó lặn xuống cát! Rời khỏi luồng bụi', 2.2); }
      }
      if (b.st === 'dig') { ty = -11; far = 15; k = 2; if (b.s < 1.75) b.bx = damp(b.bx, P.x, rage ? 6 : 4.2, dt); tx = b.bx; const z = P.z - lerp(34, 9, min(1, b.s / 2)); if (b.s > .5) { sand(b.bx, z, 2, .8); G.shake = max(G.shake, .25); if (Math.random() < .5) parts.sparks({ x: b.bx, y: .2, z }, 2, 7, [5, 3, 1.2], [0, 2, 0]); }
        if (b.s > 2.15) { b.st = 'up'; b.s = 0; b.done = 0; b.x = b.bx; b.y = -4; b.dist = 8; b.up = 1; const p = { x: b.x, y: 1, z: P.z - 8 }; sfx('tower', p); sfx('roar'); impact(p, 1.8); G.shake = 1.5; X.dec.add(2, p.x, p.z, 15, 15, R(6)); S().slabs(p.x, p.z, lo(26, 11), X.soil(), 1.1); sand(p.x, p.z, 22, 1.6); if (abs(P.x - b.x) < 3.7 && P.y < 4) { hurt(18, 'Rời khỏi luồng bụi trước khi nó trồi lên'); P.sp *= .7; } hint(f() === 'beast' ? tip('Nó kẹt giữa đường! <kbd>K</kbd> đánh ngay', 'Nó kẹt giữa đường! Đánh ngay') : tip('Nó kẹt giữa đường! Giữ <kbd>Shift</kbd> húc', 'Nó kẹt giữa đường! Giữ <b>Nitro</b> mà húc'), 2.4); } }
      if (b.st === 'up') { up = 1; far = 13.5; tx = b.x; ty = 7.5; ky = 9; mouth = .5 + .3 * sin(b.t * 7); if (b.s > 3.6) { b.st = 'run'; b.s = 0; b.cd = 1; } }
      if (b.st === 'open') { up = 1; far = f() === 'beast' ? 14 : 20; tx = sin(b.t * .6) * 3; ty = 6.4 + sin(b.t * 2) * .5; k = 2.2; mouth = 1.15; b.open -= dt; if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.cd = 1; sfx('boss'); } if (Math.random() < .5) parts.fire({ x: b.x, y: b.y, z: b.z + 3 }, 1, { sp: 2, size: 1, v0: [0, 3, -P.sp * .85], life: .35 }); }
      const s = !b.done && ram(b, dt, b.st === 'up' && b.dist < 16.5 && abs(b.x - P.x) < 5, 4); if (s) stun(b, s, 5.6);
      if ((b.mt = (b.mt || 0) - dt) > 0) mouth = 1; b.up = damp(b.up || 0, up, 4, dt); b.dist = damp(b.dist, far, k, dt); b.x = damp(b.x, clamp(tx, -9, 9), b.st === 'dig' ? 5 : 1.6, dt); b.y = damp(b.y, ty, ky, dt); sup()(b, dt); wreck(b, b.x, b.y + 2, b.z - 5);
    }
    b.z = P.z - b.dist; b.mo = damp(b.mo || 0, mouth, 10, dt); const m = wo; m.head.position.set(b.x, b.y, b.z); m.head.lookAt(lerp(b.x, P.x, .5), b.y + (b.open > 0 ? -5 : b.up > .5 ? -3.5 : -1), P.z + 2); m.head.rotateZ(b.t * .5); for (const j of m.jaws) j.q.rotation.x = -b.mo * .95 + .12; litf()(m, b);
    hist.unshift([b.t, b.x, b.y]); while (hist.length > 2 && hist[hist.length - 1][0] < b.t - 3) hist.pop(); let j = 0; const at = i => { const t = b.t - i * .058; while (j < hist.length - 2 && hist[j + 1][0] > t) j++; const h = hist[j], n = hist[j + 1] || h, q = h[0] === n[0] ? 0 : clamp((h[0] - t) / (h[0] - n[0]), 0, 1), u = min(1, i / 6), x1 = lerp(h[1], n[1], q), y1 = lerp(h[2], n[2], q), x2 = b.x + sin(b.t * 2 - i * .35) * .7 * u, y2 = b.y - .4 - i * i * .16 - i * .5; return a.set(lerp(x1, x2, b.up), lerp(y1, y2, b.up), b.z - 3 - lerp(i * 2.15, sin(min(1, i / 7) * 1.57) * 6, b.up)).clone(); };
    let p = at(0); for (let i = 0; i < WS; i++) { const n = at(i + 1), s = 3 * (1 - .7 * (i / WS) ** 1.6); o.position.copy(p).add(n).multiplyScalar(.5); o.lookAt(p); o.scale.set(s, s, max(1.2, p.distanceTo(n)) * 1.18); o.updateMatrix(); m.seg.setMatrixAt(i, o.matrix); m.lit.setMatrixAt(i, o.matrix); if (p.y * n.y < 0 && Math.random() < .5) sand(p.x, p.z, 1, .9); p = n; } m.seg.instanceMatrix.needsUpdate = m.lit.instanceMatrix.needsUpdate = true;
  }
  // ---------- Kiến chúa ----------
  function ant(b, dt) {
    if (P.z < -1980) warp(480); if (b.die !== undefined) { if (dying(b, dt, 5)) return; b.roof = 0; } else {
      const rage = b.hp < b.max / 2; b.s += dt; b.cd -= dt; let far = 31, tx = sin(b.t * .75) * 5, k = 1.6;
      if (b.st === 'go' && b.s > 2.4) { b.st = 'run'; b.s = 0; }
      if (b.st === 'run') {
        if (b.cd < 0) { b.cd = rage ? 1.15 : 1.6; for (const q of rage ? [-5, -2, 2, 5] : [-3.5, 0, 3.5]) eshot(b.x, 6.5, b.z + 5, q, 50); sfx('eshot', b); b.mt = .25; }
        if ((b.eg = (b.eg ?? 2) - dt) < 0) { b.eg = rage ? 2 : 3; X.mine(b.x + R(-3, 3), 1.2, b.z - 2, 1); } if ((b.dr = (b.dr ?? 3) - dt) < 0 && E.drones.length < 3) { b.dr = 8; for (let i = -1; i < 2; i += 2) X.drone(i * 6, 7, 42, 9); }
        if (b.s > (rage ? 4.6 : 6)) { b.mv = (b.mv || 0) + 1; b.s = 0; b.done = 0; if (b.mv % 2) { b.st = 'rush'; sfx('boss'); hint(f() === 'beast' ? tip('Nó sắp lao tới! Chờ sát rồi <kbd>K</kbd> đánh', 'Nó sắp lao tới! Chờ sát rồi đánh') : tip('Nó sắp lao tới! Giữ <kbd>Shift</kbd> húc thẳng vào', 'Nó sắp lao tới! Giữ <b>Nitro</b> húc thẳng vào'), 2.4); } else { b.st = 'climb'; sfx('charge'); hint('Nó bò lên trần, lộ lõi ở ngực! Né nhũ đá mà bắn', 2.6); } }
      }
      if (b.st === 'climb') { b.roof = 1; far = 27; if (b.s > .9) { open(b, rage ? 5.4 : 5); b.fl = .2; } }
      if (b.st === 'rush') { k = b.s < 1 ? 1.4 : 2.6; far = b.s < 1 ? 27 : 11.5; tx = P.x; if (b.s > 3.3) { far = 6; k = 6; if (b.dist < 9.5 && !b.done) { b.done = 1; if (abs(b.x - P.x) < 4 && P.y < 3.6) { hurt(19, 'Đánh hoặc húc trước khi nó cắn, hay lách sang bên'); P.sp *= .6; } } } if (b.s > 4.1) { b.st = 'run'; b.s = 0; b.cd = .8; } }
      if (b.st === 'open') { far = b.roof ? 25 : f() === 'beast' ? 14 : 20; tx = sin(b.t * .6) * (b.roof ? 5 : 3); k = 2; b.open -= dt; if (b.roof && (b.fl -= dt) < 0 && b.open > .8) { b.fl = rage ? .55 : .8; S().burst(clamp(P.x + R(-3.5, 3.5), -7.5, 7.5), P.z - P.sp * 1.05 - 3, 1.05, 2, 4); } if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.cd = 1; if (b.roof) { b.roof = 0; sfx('tower', b); G.shake = max(G.shake, .8); } } if (Math.random() < .5) parts.fire({ x: b.x, y: b.y, z: b.z + 3 }, 1, { sp: 2, size: 1, v0: [0, b.roof ? -3 : 3, -P.sp * .85], life: .35 }); }
      const s = !b.done && ram(b, dt, b.st === 'rush' && b.s > 1 && b.dist < 15.5 && abs(b.x - P.x) < 5, 3.5); if (s) stun(b, s, 5.4);
      b.dist = damp(b.dist, far, k, dt); b.x = damp(b.x, clamp(tx, -6.5, 6.5), 2, dt); sup()(b, dt); wreck(b, b.x, 9, b.z - 6);
    }
    b.z = P.z - b.dist; b.rf = damp(b.rf || 0, b.roof ? 1 : 0, 3.6, dt); const m = an, w = b.t * 11, dn = b.die !== undefined ? smooth(0, 2.2, b.die) : 0, rear = b.st === 'rush' && b.s < 1 ? smooth(0, .5, b.s) : 0, q = smooth(0, 1, b.rf); b.y = lerp(5.9, 13, q); m.g.position.set(b.x, lerp(0, 20, q), b.z - 3.5); m.g.rotation.set(0, sin(b.t * .75) * -.08, q * PI);
    m.body.position.y = 5.2 + abs(sin(w)) * .22 - dn * 4 + rear * 1.4; m.body.rotation.x = damp(m.body.rotation.x, -rear * .5 - (b.open > 0 && !b.roof ? .34 : 0) + (b.roof ? .2 : 0) + dn * .3, 7, dt); m.body.rotation.z = sin(w) * .02 + dn * .5; m.ab.rotation.x = .42 + sin(b.t * 1.6) * .07 + rear * .3; m.head.rotation.set(b.open > 0 ? -.5 : .12 - rear * .2, sin(b.t * 1.1) * .22, 0);
    if ((b.mt = (b.mt || 0) - dt) < -9) b.mt = 0; const mo = b.st === 'rush' ? .75 + .25 * sin(b.t * 18) : b.open > 0 ? .7 : b.mt > 0 ? .6 : .18 + .12 * sin(b.t * 5); for (const j of m.mand) j.rotation.y = damp(j.rotation.y, j.s * mo * .8, 14, dt);
    for (const l of m.legs) { const r = w + l.i * 2.1 + (l.s > 0 ? PI : 0); l.rotation.set(0, sin(r) * .32, l.s * (max(0, cos(r)) * .22 - dn * .6)); } doors(m, b, dt); litf()(m, b);
  }
  const D = { crab: { g: [cr.g], b: { name: 'Cua thép', hp: 200, dist: 150, y: 6.7, sh: 2, r: 5.6 } }, worm: { g: [wo.g, wo.seg, wo.lit], b: { name: 'Sâu cát', hp: 285, dist: 140, y: -8, r: 4.6 } }, ant: { g: [an.g], b: { name: 'Kiến chúa', hp: 330, dist: 130, y: 5.9, r: 5 } } };
  return {
    def: k => D[k]?.b, start(k) { const d = D[k]; if (!d) return false; hist = []; for (const m of d.g) m.visible = true; return true; }, roots: all, hide() { for (const m of all) m.visible = false; }, step: { crab, worm, ant, models: { crab: cr, worm: wo, ant: an } },
    claw(b, dm, br) {
      if (b.kind === 'crab') { if ((b.st === 'pinch' && b.hit && b.dist < 18) || (b.open > 0 && b.dist < 16)) { F.hitBoss(dm, { x: b.x, y: 6, z: b.z + 2 }, 'melee', br); return 1; } return 0; }
      if (b.kind === 'worm' || b.kind === 'ant') { const on = b.kind === 'worm' ? b.st === 'up' : b.st === 'rush' && b.s > 1; if (on && !b.done && b.dist < 17.5 && abs(b.x - P.x) < 6.5) { stun(b, { x: b.x, y: 4.5, z: b.z + 3 }, 5.5); return 1; } if (b.open > 0 && !b.roof && b.dist < 17) { F.hitBoss(dm, { x: b.x, y: 5, z: b.z + 3 }, 'melee'); return 1; } return 0; }
      return undefined;
    },
  };
}
