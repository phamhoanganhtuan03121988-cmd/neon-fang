// Cận chiến, Cuồng Nộ, trùm phố, trùm trời, thẻ nâng cấp. main.js đưa vào mọi thứ dùng chung qua X.
import * as THREE from 'three';
import { U, clamp, lerp, damp, R } from './core.js';
import { foes } from './foes.js';
import { rigModel, shipModel, rocketModel, slashMesh, waveMesh, beamMesh } from './rigs.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hyp = Math.hypot;
export const UPS = {
  spread: ['Đạn chùm', 'Mỗi lần bắn ra ba viên'], gatling: ['Nòng xoay', 'Bắn nhanh hơn 45%'], missile: ['Tên lửa đuổi', 'Cứ 3 giây tự phóng một quả vào mục tiêu gần nhất'], fire: ['Nitro bốc lửa', 'Tăng tốc tốn nửa năng lượng, lửa đốt sạch đạn và kẻ địch quanh thân'],
  vamp: ['Răng hút máu', 'Mỗi cú vồ, đớp, lộn trúng đích hồi 7 giáp'], thunder: ['Vuốt sấm', 'Vồ, đớp và lộn vòng phóng sét vào ba mục tiêu gần nhất'], armor: ['Giáp dày', 'Giảm 35% sát thương phải nhận'], hot: ['Máu nóng', 'Thanh Cuồng Nộ đầy nhanh hơn 60%'], magnet: ['Nam châm', 'Hút lõi năng lượng từ xa, mỗi lõi hồi gấp đôi'], spare: ['Lõi dự phòng', 'Vỡ giáp thì sống lại một lần với nửa giáp'],
};
export const ULT = { truck: 'Lao lửa', beast: 'Gầm xung kích', eagle: 'Mưa tên lửa', shark: 'Sóng hủy diệt' };
// Điểm chơi tiếp: [chặng, z, số nâng cấp đã có]
export const CK = { city: ['city', 0, 0], rig: ['city', -1130, 0], tower: ['city', -2300, 1], sky: ['sky', -3090, 1], ship: ['sky', -3930, 1], coast: ['sky', -5350, 2], sea: ['sea', -6160, 2], boss: ['sea', -7930, 3], canyon: ['canyon', 0, 4], golem: ['canyon', -1180, 4], crater: ['canyon', -2120, 5], storm: ['storm', -60, 5], fort: ['fort', 0, 6], dragon: ['fort', -1230, 6] };
export function fight(X) {
  const { G, P, E, scene, parts, deb, dec, mech, sfx, hint, tip, title, impact, explode, gain, hurt, buzz, world } = X, has = k => G.ups.includes(k);
  const rig = rigModel(), ship = shipModel(), rocket = rocketModel(), slash = slashMesh(), wave = waveMesh(), beam = beamMesh(), wet = () => P.y < 0;
  for (const o of [rig.g, ship.g]) { o.visible = false; scene.add(o); } scene.add(slash, wave, beam); rig.g.scale.setScalar(1.4); ship.g.scale.setScalar(1.3);
  let cd = 0, combo = 0, ct = -9, sl = 0, wv = null, fireT = 0, autoT = 0, calm = 0, warned = -99; const volley = [];
  const F = { rocket, UPS, has }, arm = b => b.kind === 'rig' || b.kind === 'golem';
  // ---------- Sát thương lên kẻ thường ----------
  const vs = (o, q = 0) => hyp(o.x - P.x, (o.y ?? 1) - P.y - q, o.z - P.z);
  F.smash = (c, k = 1) => { const s = Math.sign(c.x - P.x || R(-1, 1)); deb.car(c, { x: s * R(6, 13) * k, y: R(9, 14), z: -P.sp * .9 - 12 * k }); c.big = 1; deb.wheels(c, 3, { x: s * 8, z: -P.sp }); deb.crumbs({ x: c.x, y: 1.2, z: c.z }, 26, 10, -P.sp * .9, [.75, .95, 1.1]); parts.sparks({ x: c.x, y: 1, z: c.z }, 50, 20, [9, 4, 1], [0, 0, -P.sp * .8]); sfx('car', { x: c.x, y: 1, z: c.z }); G.stats.car++; };
  const heal = () => { if (has('vamp')) { G.hp = Math.min(100, G.hp + 7); parts.sparks({ x: P.x, y: P.y + 2, z: P.z }, 16, 8, [1, 8, 2], [0, 0, -P.sp], false); } };
  F.rage = n => { if (G.ult > 0 || calm > 0 || G.mode !== 'play') return; const o = G.rage; G.rage = Math.min(100, G.rage + n * (has('hot') ? 1.6 : 1)); if (o < 100 && G.rage >= 100) { sfx('armor'); buzz(30); if (!G.ultTip) { G.ultTip = 1; hint(tip('Cuồng Nộ đã đầy! Bấm <kbd>Q</kbd> tung tuyệt chiêu', 'Cuồng Nộ đã đầy! Bấm nút lửa để tung tuyệt chiêu'), 5); } } };
  function bolt(o) { const a = V3(P.x, P.y + 2, P.z - 3), b = V3(o.x, o.y ?? 1, o.z), n = 16; for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n), j = Math.sin(i / n * 3.14) * 1.6; parts.add({ x: p.x + R(-j, j), y: p.y + R(-j, j), z: p.z, vz: -P.sp, life: .2, s0: .55, s1: .1, r: 2, g: 6, b: 12, k: 4 }); } parts.star(o, 4, [2, 6, 12], .18, -P.sp); }
  function zap() { if (!has('thunder')) return; const l = [...E.drones, ...E.mines, ...E.traffic.filter(c => !c.rb)].filter(o => P.z - o.z > -4 && vs(o) < 75).sort((a, b) => vs(a) - vs(b)).slice(0, 3); if (E.boss && E.boss.hp > 0 && l.length < 3) l.push(E.boss); if (!l.length) return; sfx('zap'); for (const o of l) { bolt(o); if (o === E.boss) F.hitBoss(5, o, 'melee', 1); else if (o.v !== undefined && !o.o) { F.smash(o); gain(150, 'Sét đánh'); } else if (o.hp) o.hp -= 3; else o.dead = true; } }
  F.melee = () => { heal(); zap(); };
  // ---------- Vồ trái, vồ phải, quật đuôi ----------
  F.claw = () => {
    if (cd > 0 || mech.cur !== 'beast' || mech.morphing || G.mode !== 'play') return; combo = G.time - ct < 1 ? (combo + 1) % 3 : 0; ct = G.time; const tail = combo === 2, s = mech.s; cd = tail ? .55 : .3; if (tail) P.spin = 1; else s[combo ? 'clawR' : 'claw'] = 1.35; s.roar = Math.max(s.roar, .6); sfx('claw'); sl = 1; slash.k = combo; P.sp += 5;
    let n = 0; const w = tail ? 7 : 4.8, far = tail ? 11 : 13;
    for (const c of E.traffic) if (!c.rb && Math.abs(c.x - P.x) < w && P.z - c.z > -5 && P.z - c.z < far) { F.smash(c, tail ? 1.6 : 1); gain(180, tail ? 'Quật đuôi' : 'Vồ nát'); n++; }
    for (const d of E.drones) if (Math.abs(d.x - P.x) < w + 2 && Math.abs(d.y - P.y) < 9 && P.z - d.z < far + 5) { d.hp = 0; n++; } for (const m of E.mines) if (Math.abs(m.x - P.x) < w && P.z - m.z < far && P.z - m.z > -4) { m.dead = true; m.safe = 1; n++; }
    E.shots = E.shots.filter(q => { if (q.me || hyp(q.x - P.x, q.y - P.y - 1.5) > 5 || Math.abs(q.z - P.z) > far + 4) return true; parts.star(q, 2, [9, 4, 1], .12, -P.sp); n++; return false; });
    const b = E.boss; if (b && b.kind === 'rig' && b.dist < far && Math.abs(b.x - P.x) < 6) { F.hitBoss(tail ? 13 : 7, { x: b.x, y: 4.2, z: b.z + .6 }, 'melee', tail ? 2 : 1); n++; } if (b && b.hp > 0) n += foe.claw(b, tail); n += X.S().claw(w, far);
    if (n) { impact({ x: P.x, y: 2, z: P.z - 7 }, tail ? 1.3 : .9, { stop: .06 }); sfx('clawhit'); F.melee(); }
  };
  // ---------- Tuyệt chiêu ----------
  F.ult = () => {
    if (G.rage < 100 || G.mode !== 'play' || mech.morphing) return; const f = mech.cur; G.rage = 0; calm = 4; title(ULT[f], ''); sfx('ult'); G.kick = .8; G.flash = .25; G.inv = Math.max(G.inv, 1); buzz(80); G.stats.ult = (G.stats.ult || 0) + 1;
    if (f === 'truck') { G.ult = 4.5; mech.s.acc = 2; } else if (f === 'eagle') for (let i = 0; i < 14; i++) volley.push(i * .09); else { wv = { r: 0, max: 95, seen: new Set() }; mech.s.roar = 1.6; G.tsT = .3; G.hold = .3; G.shake = 1.4; if (f === 'beast') { X.S().blast(P.x, P.z - 14, 36, 1.3); X.S().slabs(P.x, P.z - 5, 14); for (const o of E.rocks) if (P.z - o.z < 90 && !o.mine) X.S().shatter(o); dec.add(2, P.x, P.z - 1, 14, 14, R(6)); parts.ring({ x: P.x, y: .1, z: P.z }, 40, [3, 1.4, .5], .7); } else parts.bubbles(P, 60, 4); }
  };
  function missile(i, d = 2.6) { const s = i % 2 ? 1 : -1, o = { x: P.x + s * 3, y: P.y + 1, z: P.z - 1, vx: s * R(14, 30), vy: R(4, 22), vz: -(P.sp + 78), t: 0, me: true, ms: 1, d, tg: null }; E.shots.push(o); sfx('shot'); parts.smoke(o, 3, { size: .7, v0: [0, 0, -P.sp * .8], a: .3, life: .5 }); }
  F.seek = s => { const l = [...E.drones, ...E.mines].filter(o => o.z < s.z - 4 && s.z - o.z < 200); if (E.boss && E.boss.hp > 0) l.push(E.boss, E.boss); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
  // ---------- Đánh trùm ----------
  F.hitBoss = (n, s, how = 'gun', br = 1) => {
    const b = E.boss; if (!b || b.hp <= 0) return; s = { x: s.x, y: s.y ?? 3, z: s.z };
    if (arm(b) && !b.open) {
      if (how === 'gun') { sfx('ping', s); parts.sparks(s, 8, 12, [9, 6, 3], [0, 0, -P.sp], false); if (G.time - warned > 9) { warned = G.time; hint(b.kind === 'golem' ? tip('Đạn không xuyên được đá. <kbd>K</kbd> vồ hoặc húc trả những tảng đá nó ném', 'Đạn không xuyên được đá. <b>Vồ</b> hoặc húc trả những tảng đá nó ném') : tip('Đạn không xuyên được giáp. Chờ nó lùi sát rồi <kbd>K</kbd> vồ, hoặc húc bằng <kbd>Shift</kbd>', 'Đạn không xuyên giáp. Chờ nó lùi sát rồi <b>Vồ</b>, hoặc giữ <b>Nitro</b> mà húc'), 4.5); } return; }
      b.sh -= how === 'ult' ? 9 : br; F.rage(3); X.hitmark(true); deb.chunk(s, 10, -P.sp, b.kind === 'golem' ? [.2, .14, .11] : [.3, .3, .33], .8); parts.sparks(s, 40, 20, [9, 4, 1], [0, 0, -P.sp]); sfx('tower', s); if (b.sh <= 0) { open(b, 6.5); hint(b.kind === 'golem' ? 'Ngực đá vỡ! Bắn vào lõi' : 'Giáp vỡ! Bắn vào lõi', 2.5); sfx('wall', s); impact(s, 1.7, { stop: .09 }); G.shake = 1.4; gain(800, 'Phá giáp'); } return;
    }
    const d = n * (how !== 'gun' ? 1 : arm(b) ? 1.35 : b.kind === 'ship' || b.kind === 'dragon' ? (b.open ? 1.9 : .35) : b.open ? 1.8 : .75); b.hp -= d; X.hitmark(true); sfx('bosshit', s, n > 3 ? 1.8 : 1); parts.star(s, n > 3 ? 9 : 3, b.kind === 'octo' ? [6, 1, 4] : [9, 4, 1], .14, -P.sp); parts.sparks(s, 12, 14, b.kind === 'octo' ? [9, 1, 5] : [9, 4, 1], [0, 0, -P.sp], false); G.score += Math.round(40 * d); F.rage(d * .28);
    if (b.hp <= 0) { b.die = 0; b.open = 0; sfx('bossdie'); for (const m of E.mines) m.dead = m.safe = true; E.shots = E.shots.filter(q => q.me); noBeam(); }
  };
  const open = (b, t) => { b.open = t; b.st = 'open'; b.s = 0; }, noBeam = () => { beam.visible = false; };
  F.hide = () => { foe.hide(); rig.g.visible = ship.g.visible = wave.visible = slash.visible = false; noBeam(); wv = null; volley.length = 0; };
  F.start = kind => {
    if (kind === 'golem' || kind === 'dragon') { const g = kind === 'golem'; E.boss = Object.assign(g ? { kind, name: 'Khổng lồ dung nham', hp: 240, max: 240, dist: 150, x: 0, y: 10.4, sh: 4, r: 6 } : { kind, name: 'Rồng thép', hp: 520, max: 520, dist: 190, x: 0, y: 40, r: 5, bx: 0 }, { t: 0, s: 0, st: 'go', cd: 1.4, open: 0, z: P.z - 150 }); foe.start(kind); sfx('boss'); sfx('roar'); return g ? title('Khổng lồ dung nham', 'Đánh trả đá nó ném cho vỡ ngực, rồi bắn vào lõi') : title('Rồng thép', 'Né luồng lửa, đón đầu lúc nó lao xuống'); }
    E.boss = kind === 'rig' ? { kind, name: 'Tê giác thép', hp: 200, max: 200, dist: 170, x: 0, y: 4.3, sh: 3, r: 4.6 } : { kind, name: 'Cú đêm thép', hp: 230, max: 230, dist: 230, x: 0, y: 130, r: 7, bx: P.x, by: P.y };
    Object.assign(E.boss, { t: 0, s: 0, st: 'go', cd: 2, md: 3, tr: 1, co: 1, hc: 0, open: 0, z: P.z - E.boss.dist }); (kind === 'rig' ? rig : ship).g.visible = true; sfx('boss'); sfx('horn');
    kind === 'rig' ? title('Tê giác thép', 'Phá giáp sau lưng nó, rồi bắn vào lõi') : title('Cú đêm thép', 'Né tia laser, chờ nó quá nhiệt rồi dồn hỏa lực');
  };
  // Nối vòng đấu trường: dời mọi thứ đi đúng một chu kỳ, hoa văn bù lại bằng uShift
  function warp(d) { P.z += d; U.uShift.value -= d; X.cam.position.z += d; for (const k of ['cores', 'drones', 'shots', 'mines', 'traffic', 'walls', 'lasers', 'rocks', 'bursts']) for (const o of E[k]) { o.z += d; if (o.rb) { const t = o.rb.translation(); o.rb.setTranslation({ x: t.x, y: t.y, z: t.z + d }, false); } } for (const p of parts.l) p.z += d; deb.shift(d); dec.shift(d); X.S().shift(d); if (E.boss) E.boss.z += d; X.post.cut = true; }
  const eshot = (x, y, z, sx = 0, v = 62) => { const T = Math.max(.25, (P.z - z) / (v + P.sp)); E.shots.push({ x, y, z, vx: (P.x + P.vx * T * .5 + sx - x) / T, vy: (P.y + (P.y > 5 ? 0 : 1.6) - y) / T, vz: v, t: 0 }); };
  function dying(b, dt, r) { const o = Math.floor(b.die / .2); b.die += dt; if (Math.floor(b.die / .2) !== o) { explode({ x: b.x + R(-r, r), y: Math.max(1, b.y + R(-2, 4)), z: b.z - R(0, 8) }, 1.7, -P.sp); deb.chunk({ x: b.x, y: b.y + 1, z: b.z - 3 }, 14, -P.sp, [.25, .25, .28], 1.3); } b.dist = damp(b.dist, 30, 1, dt); if (b.kind === 'ship') { b.y -= b.die * 14 * dt; b.roll = (b.roll || 0) + dt * .5; } if (b.die > 2.3 && G.mode === 'play') { explode(b, 4, -P.sp); G.score += 3000; F.hide(); E.boss = null; X.beaten(b.kind); return true; } }
  const doors = (m, b, dt) => { b.dk = damp(b.dk || 0, b.open > 0 || b.die !== undefined ? 1 : 0, 9, dt); for (const d of m.doors) { d.position.x = d.s * b.dk * m.slide; d.rotation.y = d.s * b.dk * .5; } const u = m.core.material.uniforms; u.t.value = b.t; b.open > 0 ? u.c.value.setRGB(12, 5 + 3 * Math.sin(b.t * 16), 1) : u.c.value.setRGB(6, .5, .3); };
  function rigStep(b, dt) {
    if (P.z < -1800) warp(600); if (b.die !== undefined) { if (dying(b, dt, 3)) return; } else {
      const f = mech.cur, push = f === 'truck' && G.boost, rage = b.hp < b.max / 2; b.s += dt; b.hc -= dt; b.cd -= dt; b.md -= dt; let far = 34, tx = Math.sin(b.t * .75) * 5.2, k = 1.5;
      if (b.st === 'go') { k = 1.8; if (b.s > 2.2) { b.st = 'run'; b.s = 0; } }
      if (b.st === 'run') { far = push && G.ult > 0 ? 5 : 32; if (b.cd < 0) { b.n = (b.n || 0) + 1; b.cd = b.n % (rage ? 5 : 3) ? .17 : rage ? 1.3 : 1.8; eshot(b.x, 8, b.z - 5, R(-2, 2)); sfx('eshot', { x: b.x, y: 5, z: b.z }); } if (b.md < 0) { b.md = rage ? 1.8 : 2.6; X.mine(b.x, 1, b.z + 1.5); } if (b.s > (rage ? 5 : 6)) { b.st = 'ram'; b.s = 0; b.done = 0; sfx('horn'); hint(f === 'beast' ? tip('Nó lùi sát! <kbd>K</kbd> vồ vỡ giáp', 'Nó lùi sát! Bấm <b>Vồ</b> để phá giáp') : tip('Nó lùi sát! Giữ <kbd>Shift</kbd> húc vỡ giáp, hoặc <kbd>E</kbd> hóa thú để vồ', 'Nó lùi sát! Giữ <b>Nitro</b> húc vỡ giáp, hoặc <b>Hóa thú</b> để vồ'), 3); } }
      if (b.st === 'ram') { tx = P.x; k = 2.4; far = push ? 4.5 : 10.5; if (b.s > 4) { far = 3.5; k = 7; if (b.dist < 6.2 && !b.done) { b.done = 1; if (Math.abs(b.x - P.x) < 4.7) { hurt(20, 'Né sang bên hoặc phá giáp trước khi nó húc'); P.sp *= .5; sfx('tower', P); impact({ x: P.x, y: 2, z: P.z - 4 }, 1.4, { stop: .06 }); } } } if (b.s > 4.7) { b.st = 'run'; b.s = 0; b.cd = 1; } }
      if (b.st === 'open') { far = f === 'beast' ? 10.5 : push ? 4.5 : 23; tx = Math.sin(b.t * .6) * 3.5; k = 2.2; b.open -= dt; if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.sh = 3; b.cd = 1; sfx('stomp'); } }
      b.dist = damp(b.dist, far, k, dt); b.x = damp(b.x, clamp(tx, -4.4, 4.4), b.st === 'ram' && b.s > 3.6 ? .4 : 1.7, dt);
      if (push && b.dist < 7.2 && Math.abs(b.x - P.x) < 5.2 && b.hc < 0) { b.hc = .7; const s = { x: (b.x + P.x) / 2, y: 2.6, z: P.z - 5 }; F.hitBoss(13, s, 'melee', 3); impact(s, 1.5, { stop: .07 }); P.sp *= .72; b.dist += 5; G.rec = 1.2; if (b.open <= 0) sfx('car', s); }
      if ((b.bu = (b.bu ?? 3) - dt) < 0) { b.bu = R(3.5, 5.5); b.bn = (b.bn || 0) + 1; b.bn % 2 ? X.S().burst(Math.random() > .5 ? 17 : -17, P.z - 95, 0, 1) : X.S().burst(R(-6, 6), P.z - 95, .7); }
      for (const c of E.traffic) if (!c.rb && Math.abs(c.x - b.x) < 4.2 && Math.abs(c.z - b.z + 6) < 9) F.smash(c);
      if ((b.tr -= dt) < 0) { b.tr = 2.1; const s = Math.random() > .45; E.traffic.push({ x: (s ? 1 : -1) * (Math.random() > .5 ? 2.6 : 6.9), z: P.z - 330, v: s ? 14 : -13, ry: s ? 0 : Math.PI, c: Math.floor(R(0, 8)) }); }
      if ((b.co -= dt) < 0) { b.co = 3.4; b.cn = (b.cn || 0) + 1; const x = R(-7, 7); for (let i = 0; i < 5; i++) E.cores.push({ x, y: 1.2, z: P.z - 200 - i * 5, k: 0 }); if (b.cn % 3 === 0) E.cores.push({ x: -x, y: 1.4, z: P.z - 215, k: 1 }); }
      if (b.hp < b.max * .6 && Math.random() < .3) parts.smoke({ x: b.x + R(-2, 2), y: 7, z: b.z - R(2, 10) }, 1, { size: 1.6, v0: [0, 3, -P.sp * .8], a: .45, life: 1.2, col: [.05, .05, .055] }); if (Math.random() < .5) parts.sparks({ x: b.x + R(-3, 3), y: .2, z: b.z }, 2, 7, [9, 4, 1], [0, 1, -P.sp * .5]); if (b.open > 0 && Math.random() < .6) parts.fire({ x: b.x, y: 4.2, z: b.z + .6 }, 1, { sp: 2, size: .8, v0: [0, 2, -P.sp * .85], life: .3 });
    }
    b.z = P.z - b.dist; const m = rig; m.g.position.set(b.x, Math.abs(Math.sin(b.t * 13)) * .07, b.z - 9.1); m.g.rotation.set(b.st === 'ram' ? .035 : 0, damp(m.g.rotation.y, Math.cos(b.t * .75) * -.06, 4, dt), b.die !== undefined ? Math.sin(b.die * 9) * .1 : 0); m.gun.rotation.y = damp(m.gun.rotation.y, Math.atan2(P.x - b.x, b.dist + 6), 5, dt); for (const w of m.wheels) w.rotation.x -= P.sp * dt / 1.57; m.neon.color.setScalar(b.st === 'ram' ? 1.4 + Math.sin(b.t * 22) : 1); doors(m, b, dt);
  }
  function shipStep(b, dt) {
    if (P.z < -4074) warp(624); if (b.die !== undefined) { if (dying(b, dt, 8)) return; } else {
      const rage = b.hp < b.max / 2; b.s += dt; b.cd -= dt; let far = 46, k = 1.4, tx = P.x * .75 + Math.sin(b.t * .75) * 17, ty = P.y + 5 + Math.sin(b.t * .9) * 9;
      if (b.st === 'go') { if (b.s > 2.6) { b.st = 'run'; b.s = 0; } }
      if (b.st === 'run') { if (b.cd < 0) { b.cd = rage ? 1.7 : 2.3; for (const s of rage ? [-1, 0, 1] : [-1, 1]) X.mine(b.x + s * 10, b.y + (s ? 0 : 5), b.z + 2, 2); sfx('eshot', b); } if (b.s > 6) { b.st = 'aim'; b.s = 0; b.bx = P.x + R(-20, 20); b.by = P.y + R(-10, 10); sfx('charge'); hint('Nó khóa mục tiêu! Bay ngang để né tia laser', 2.4); } }
      if (b.st === 'aim' || b.st === 'beam') { tx = P.x * .6 + b.x * .4; ty = Math.max(b.y, P.y + 4); const hot = b.st === 'beam', v = (rage ? 19 : 15.5) * dt; if (hot) { const dx = P.x - b.bx, dy = P.y - b.by, l = hyp(dx, dy) || 1; b.bx += dx / l * Math.min(l, v); b.by += dy / l * Math.min(l, v); } else { b.bx = damp(b.bx, P.x, 3, dt); b.by = damp(b.by, P.y, 3, dt); }
        const o = V3(b.x, b.y - 4.5, b.z + 1), e = V3(b.bx, b.by, P.z), l = o.distanceTo(e) + 5; beam.visible = true; beam.position.copy(o); beam.lookAt(e); const w = hot ? .8 + Math.sin(b.t * 60) * .12 : .07; beam.children[0].scale.set(w * 1.6, w * 1.6, l); beam.children[1].scale.set(w * .5, w * .5, l);
        if (hot) { G.shake = Math.max(G.shake, .22); parts.sparks(e, 5, 16, [12, 2, .6], [0, 0, -P.sp * .6], false); if (hyp(b.bx - P.x, b.by - P.y) < 2.7) hurt(15, tip('<kbd>Space</kbd> lộn vòng để thoát tia laser', 'Bấm <b>Lộn vòng</b> để thoát tia laser')); }
        if (!hot && b.s > 1.5) { b.st = 'beam'; b.s = 0; sfx('beam'); } else if (hot && b.s > 2.7) { noBeam(); open(b, 5.8); hint(tip('Quá nhiệt! Bắn vào lõi, hoặc <kbd>Shift</kbd> áp sát rồi <kbd>Space</kbd> lộn vòng chém', 'Quá nhiệt! Bắn vào lõi, hoặc giữ <b>Tăng tốc</b> áp sát rồi <b>Lộn vòng</b>'), 3.5); sfx('wall', b); parts.smoke({ x: b.x, y: b.y, z: b.z }, 14, { size: 3, a: .4, v0: [0, 2, -P.sp * .8] }); } }
      if (b.st === 'open') { far = G.boost ? 13 : 38; k = 2; tx = P.x * .9 + Math.sin(b.t * .6) * 7; ty = P.y + 3; b.open -= dt; if (P.barrel > .1 && b.dist < 20 && hyp(b.x - P.x, b.y - P.y) < 9 && !b.bit) { b.bit = 1; const s = { x: b.x, y: b.y, z: b.z + 1 }; F.hitBoss(16, s, 'melee'); impact(s, 1.6, { stop: .08 }); sfx('clawhit'); gain(500, 'Cánh chém'); F.melee(); b.dist += 12; } if (P.barrel <= 0) b.bit = 0; if (Math.random() < .7) parts.fire({ x: b.x + R(-1, 1), y: b.y, z: b.z + .5 }, 1, { sp: 3, size: 1.3, v0: [0, 3, -P.sp * .85], life: .4 }); if (b.open <= 0) { b.open = 0; b.st = 'run'; b.s = 0; b.cd = 1; sfx('stomp'); } }
      if (b.open > 0 && G.boost) { tx = P.x; ty = P.y; } for (const o of world.obst) if (o.z < b.z + 50 && o.z > b.z - 90 && b.y < o.h + 9) { const w = o.w / 2 + 17; if (Math.abs(tx - o.x) < w) tx = o.x + ((P.x + b.x) / 2 > o.x ? w : -w); }
      b.dist = damp(b.dist, far, k, dt); b.vx = damp(b.vx || 0, clamp((tx - b.x) * 1.5, -34, 34), 3, dt); b.x += b.vx * dt; b.y = damp(b.y, clamp(ty, 48, 168), 1.6, dt);
      if ((b.co -= dt) < 0) { b.co = 4; b.cn = (b.cn || 0) + 1; const x = clamp(P.x + R(-22, 22), -60, 60), y = clamp(P.y + R(-14, 14), 50, 145), z = P.z - 260; if (!world.obst.some(o => Math.abs(o.z - z) < 30 && Math.abs(o.x - x) < o.w / 2 + 9 && y < o.h + 8)) for (let i = 0; i < 6; i++) E.cores.push({ x, y, z: z - i * 6, k: i === 5 && b.cn % 3 === 0 ? 1 : 0 }); }
      if (b.hp < b.max * .6 && Math.random() < .4) parts.smoke({ x: b.x + 7, y: b.y, z: b.z }, 1, { size: 2, v0: [0, 1, -P.sp * .7], a: .4, life: 1.4, col: [.05, .05, .055] });
    }
    b.z = P.z - b.dist; for (const s of [-1, 1]) parts.fire({ x: b.x + s * 9.4, y: b.y - .9, z: b.z - 1.8 }, 1, { sp: 1, size: .8, v0: [0, 0, -P.sp * .75], life: .2, col: [1, 3, 6] });
    ship.g.position.set(b.x, b.y - .4, b.z - 11.2); ship.g.rotation.set(Math.sin(b.t) * .04, 0, clamp(-(b.vx || 0) * .016, -.45, .45) + (b.roll || 0)); ship.neon.color.setScalar(b.st === 'aim' ? 1.3 + Math.sin(b.t * 30) : 1); doors(ship, b, dt);
  }
  const foe = foes(X, { F, warp, eshot, dying, open, beam });
  F.boss = (b, dt) => b.kind === 'rig' ? rigStep(b, dt) : b.kind === 'ship' ? shipStep(b, dt) : foe[b.kind](b, dt);
  // ---------- Mỗi khung hình ----------
  F.update = dt => {
    cd -= dt; calm -= dt; P.spin = Math.max(0, (P.spin || 0) - dt * 2.3); if (G.ult > 0) { G.ult -= dt; G.inv = Math.max(G.inv, .35); G.en = Math.max(G.en, 30); G.shake = Math.max(G.shake, .18); parts.fire({ x: P.x + R(-1.6, 1.6), y: R(.5, 3.4), z: P.z - 5 }, 3, { sp: 3, size: 1.2, v0: [0, 1, -P.sp * .55], life: .32 }); parts.sparks({ x: P.x, y: 1.5, z: P.z - 5 }, 5, 14, [10, 4, 1], [0, 2, -P.sp * .4]); }
    slash.visible = sl > 0; if (sl > 0) { sl -= dt * 5; const k = 1 - Math.max(0, sl), c = slash.k; slash.material.color.setRGB(12, 5, 1.6).multiplyScalar(Math.max(0, sl) ** .7); if (c === 2) { slash.position.set(P.x, 1.6, P.z); slash.rotation.set(-1.57, 0, k * 7); slash.scale.setScalar(1.7 + k * .5); } else { const s = c ? -1 : 1; slash.position.set(P.x - s * (1.8 - k), 2.3, P.z - 5.5 - k * 2); slash.rotation.set(-.25, 0, s * (.7 - k * 1.3) + (c ? 3.14 : 0)); slash.scale.setScalar(.85 + k * .35); } }
    wave.visible = !!wv; if (wv) { wv.r += dt * 120; const q = wv.r / wv.max; wave.position.set(P.x, P.y + (wet() ? 0 : 1), P.z); wave.scale.setScalar(Math.max(.1, wv.r)); wave.material.uniforms.a.value = (1 - q) ** .8; wave.material.uniforms.c.value.setRGB(...(wet() ? [.8, 3.6, 5] : [6, 2.4, .7]));
      const on = (o, f, q = 0) => { if (!wv.seen.has(o) && vs(o, q) < wv.r) { wv.seen.add(o); f(o); } }; for (const c of E.traffic) if (!c.rb) on(c, () => { F.smash(c, 1.8); gain(150, 'Gầm tung'); }); for (const d of E.drones) on(d, () => d.hp = 0); for (const m of E.mines) on(m, () => m.dead = m.safe = true); for (const w of E.walls) if (!w.broken) on({ x: w.x || 0, y: P.y, z: w.z, w }, () => { if (w.broken) return; deb.breakWall(w, P.x, P.y + 3, -60, 1.3); G.stats.wall++; sfx('wall', { x: 0, y: 3, z: w.z }); gain(500, 'Phá tường'); }); E.shots = E.shots.filter(s => s.me || vs(s) > wv.r); if (E.boss) on(E.boss, b => { F.hitBoss(wet() ? 24 : 16, b, 'ult'); if (b.kind === 'octo') b.stun = 3; }); if (wv.r > wv.max) wv = null; }
    for (let i = volley.length - 1; i >= 0; i--) if ((volley[i] -= dt) < 0) { volley.splice(i, 1); missile(i); }
    if (has('missile') && G.mode === 'play' && (autoT -= dt) < 0 && (E.drones.length || E.mines.length || (E.boss && E.boss.hp > 0))) { autoT = 3; missile(Math.floor(U.uTime.value) % 2, 3); }
    for (const s of E.shots) if (s.ms && Math.random() < .8) parts.fire(s, 1, { sp: .6, size: .5, v0: [0, 0, -P.sp * .8], life: .25 });
    if (has('fire') && G.boost) { for (const q of [-1, 1]) parts.fire({ x: P.x + q * R(1, 1.9), y: P.y + R(.1, .9), z: P.z + R(-2, 3) }, 1, { sp: 1, size: .5, v0: [q * 2, 2, -P.sp * .72], life: .3 }); if ((fireT -= dt) < 0) { fireT = .2; E.shots = E.shots.filter(s => s.me || vs(s, 1) > 11); for (const d of E.drones) if (vs(d) < 26) d.hp -= 1; for (const m of E.mines) if (vs(m) < 13) m.dead = m.safe = true; if (E.boss && E.boss.dist < 26 && E.boss.hp > 0 && (E.boss.open > 0 || !arm(E.boss))) F.hitBoss(1.4, E.boss, 'melee'); } }
    // Lộn vòng: cánh chém đạn, tên lửa và drone gần
    if (P.barrel > .1) { let n = 0; E.shots = E.shots.filter(s => { if (s.me || vs(s) > 9) return true; parts.star(s, 2, [9, 4, 1], .12, -P.sp); return false; }); for (const m of E.mines) if (vs(m) < 10 && !m.dead) { m.dead = m.safe = true; n++; } for (const d of E.drones) if (vs(d) < 14 && d.hp > 0) { d.hp = 0; n++; } if (n && !P.cut) { P.cut = 1; F.melee(); } if (P.barrel > .9 && !P.zp) { P.zp = 1; zap(); } } else P.cut = P.zp = 0;
  };
  // ---------- Chọn nâng cấp ----------
  F.pick = then => { const l = Object.keys(UPS).filter(k => !has(k)), c = []; while (c.length < 3 && l.length) c.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); X.release(); G.mode = 'pick'; X.pickUI(c.map(k => [k, ...UPS[k]]), k => { G.ups.push(k); if (k === 'spare') G.spare = true; sfx('armor'); G.mode = 'play'; X.screen(null); X.last(); then(); }); sfx('ring'); };
  F.need = (n, then) => G.ups.length < n ? F.pick(() => F.need(n, then)) : then();
  return F;
}
