// Đòn riêng (phím K) và tuyệt chiêu của từng thú bay, thú biển
import * as THREE from 'three';
import { R, clamp, damp, lo } from './core.js';
const hyp = Math.hypot, N = 10;
export function wild(c) {
  const { scene, G, P, E, mech, parts, F, sfx, gain, impact, deb, bolt, heal, burst, V3 } = c; let run = null; const rings = [];
  // Vòng sóng bay tới trước: siêu âm, sóng đuôi, tiếng nổ phá tường âm thanh
  // Vòng xung kích vẽ bằng shader: vành dày có lõi trắng nóng, viền tán sắc, hai gợn sóng phụ và tia tỏa
  const RG = new THREE.PlaneGeometry(2, 2), RV = 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    RF = `varying vec2 q;uniform vec3 c;uniform float k,t,s;
    float h(float x){return fract(sin(x*127.1)*43758.5);}
    void main(){float r=length(q),a=atan(q.y,q.x),w=.05+.06*k;
      float m=exp(-pow((r-.86)/w,2.)),hot=exp(-pow((r-.86)/(w*.28),2.)),in1=exp(-pow((r-.86+.2*s)/(w*.7),2.))*.45,in2=exp(-pow((r-.86+.38*s)/(w*.5),2.))*.22;
      float ray=pow(max(0.,sin(a*18.+h(floor(a*3.))*6.)),6.)*smoothstep(.35,.86,r)*smoothstep(1.,.86,r)*.6,fill=smoothstep(.9,.2,r)*smoothstep(0.,.86,r)*.1;
      float rip=.7+.3*sin(a*7.+t*20.)*sin(a*3.-t*9.);
      vec3 col=c*(m*rip+in1+in2+ray+fill)+vec3(1.)*hot*length(c)*.35+vec3(c.b,c.r,c.g)*.25*exp(-pow((r-.86-w)/(w*.6),2.));
      float e=k*smoothstep(1.,.97,r);if(e*(m+in1+ray+fill)<.003)discard;gl_FragColor=vec4(col*e,1.);}`,
    pool = Array.from({ length: N }, () => { const m = new THREE.Mesh(RG, new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, k: { value: 1 }, t: { value: 0 }, s: { value: 1 } }, vertexShader: RV, fragmentShader: RF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = false; m.renderOrder = 11; scene.add(m); return m; });
  const CG = new THREE.BoxGeometry(1.5, 1.5, 3.4), box = new THREE.InstancedMesh(CG, new THREE.MeshStandardMaterial({ metalness: .5, roughness: .5 }), 24), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), O1 = new THREE.Vector3(1, 1, 1), A = V3(); for (let i = 0; i < 24; i++) box.setColorAt(i, new THREE.Color(...[[.03, .16, .42], [.62, .17, .02], [.5, .5, .52]][i % 3])); box.count = 0; box.frustumCulled = false; scene.add(box);
  const ring = o => { if (rings.length >= N) rings.shift(); rings.push({ x: P.x, y: P.y, z: P.z - 3, r: 2, t: 0, life: .8, v: 110, grow: 20, dm: 0, how: 'melee', col: [1, 6, 5], seen: new Set(), ...o }); };
  const live = () => E.boss && E.boss.hp > 0 && E.boss.die === undefined ? E.boss : null;
  const hitB = (far, dm, how = 'melee', w = 12) => { const b = live(); if (!b || P.z - b.z > far || hyp(b.x - P.x, b.y - P.y) > w + b.r) return 0; F.hitBoss(dm, { x: b.x, y: b.y, z: b.z + 3 }, how); return 1; };
  // Quét drone, mìn, đạn địch trong hộp w x h x far trước mặt
  const cut = (w, h, far, name, dm = 99) => { let n = 0; const on = (o, k = 0) => Math.abs(o.x - P.x) < w + k && Math.abs(o.y - P.y) < h + k && P.z - o.z < far && P.z - o.z > -6; for (const d of E.drones) if (d.hp > 0 && on(d, 2)) { d.hp -= dm; n++; } for (const m of E.mines) if (!m.dead && on(m, 2)) { m.dead = m.safe = true; n++; } E.shots = E.shots.filter(s => { if (s.me || !on(s, 1)) return true; parts.star(s, 1.8, [6, 4, 2], .12, -P.sp); return false; }); if (n && name) gain(150 * n, name); return n; };
  const land = (n, k = 1) => { if (!n) return; impact({ x: P.x, y: P.y, z: P.z - 8 }, k, { stop: .05 }); sfx('clawhit'); F.melee(); };
  const near = (far, w = 60) => { const l = [...E.drones.filter(d => d.hp > 0), ...E.mines.filter(m => !m.dead)].filter(o => P.z - o.z > 0 && P.z - o.z < far && hyp(o.x - P.x, o.y - P.y) < w).sort((a, b) => b.z - a.z); const b = live(); if (b && P.z - b.z < far) l.unshift(b); return l; };
  const crate = (d, i, s = 1) => { E.shots.push({ x: P.x + (i % 2 ? 1 : -1) * 1.2, y: P.y - 2, z: P.z - 2, vx: R(-14, 14) * s, vy: -R(2, 9), vz: -(P.sp + R(70, 88)), t: 0, me: true, ms: 1, cn: 1, d, tg: null, q: R(6) }); sfx('pass', { x: P.x, y: P.y, z: P.z - 4 }, .7); };
  const fire = (k, wide) => { mech.bonePos('head', A); const sw = wide ? Math.sin(G.time * 5) * .4 : 0; for (let i = 0; i < k; i++) { const v = R(55, 85), h = R(.55, 1); parts.add({ x: A.x, y: A.y - .1, z: A.z - 1.4, vx: (sw + R(-.1, .1)) * v, vy: R(-.09, .09) * v, vz: -P.sp - v, life: R(.35, .55), s0: .4, s1: wide ? 4.5 : 2.8, r: 2.4 * h, g: .72 * h * h, b: .08, k: 0 }); } };
  const shock = (n, far, dm, how) => { const l = near(far, 90); let k = 0; for (const o of l.slice(0, n)) { bolt(o); k++; if (o === E.boss) F.hitBoss(dm, { x: o.x, y: o.y, z: o.z + 3 }, how); else if (o.hp) o.hp -= 4; else o.dead = o.safe = true; } return k; };
  const go = (t, every, f, end) => { run = { t, T: t, every, nx: 0, f, end, n: 0 }; };
  const s = mech.s;
  // ---------- Phím K ----------
  const K = {
    eagle: {
      truck() { s.claw = 1.5; s.roar = .8; P.sp += 14; sfx('claw'); parts.star({ x: P.x, y: P.y - 1.5, z: P.z - 5 }, 5, [8, 4, 1.2], .16, -P.sp); land(cut(9, 8, 30, 'Quắp nát') + hitB(44, 8)); return 1; },
      super() { s.atk = 1; P.sp += 72; G.inv = Math.max(G.inv, .65); G.kick = Math.max(G.kick, .7); sfx('dash'); sfx('sonic'); ring({ v: -20, grow: 46, life: .5, col: [2.4, 1.4, .45] }); let b = 0; go(.5, .07, () => { const n = cut(6, 6, 34, 'Xuyên thủng') + (b ? 0 : b = hitB(62, 9, 'melee', 16)); if (n) land(n, .9); }); return 1.25; },
      cont() { s.atk = .8; for (let i = 0; i < 3; i++) crate(3, i); return 1.05; },
      tank() { s.roar = 1; s.atk = .5; fire(4); if (G.time - (K.br || -9) > .85) { K.br = G.time; sfx('breath'); } if (cut(8, 7, 50, 'Thiêu rụi', 1.2) + hitB(56, 1)) { c.X.hitmark(); heal(); } return .13; },
      bus() { s.atk = 1; s.roar = 1; sfx('screech'); for (let i = 0; i < 3; i++) ring({ t: -i * .09, dm: i ? 0 : 7, grow: 24, life: .75, v: 125, name: 'Tan vỡ' }); return 1.1; },
    },
    shark: {
      truck() { s.roar = 1.5; P.sp += 12; sfx('claw'); parts.bubbles({ x: P.x, y: P.y, z: P.z - 6 }, 16, 2); land(cut(7, 7, 24, 'Cắn nát') + hitB(32, 9)); return 1; },
      super() { s.atk = 1; P.sp += 78; G.inv = Math.max(G.inv, .55); G.kick = Math.max(G.kick, .6); sfx('dash'); parts.bubbles(P, 30, 2); let b = 0; go(.5, .07, () => { parts.star({ x: P.x, y: P.y, z: P.z - 9 }, 2.4, [4, 7, 9], .1, -P.sp); const n = cut(5, 5, 32, 'Đâm xuyên') + (b ? 0 : b = hitB(60, 9, 'melee', 16)); if (n) land(n, 1); }); return 1.2; },
      cont() { s.atk = 1; P.sp += 8; sfx('tail'); setTimeout(() => { if (mech.cur === 'shark' && G.mode === 'play') { ring({ dm: 9, grow: 30, life: .85, v: 82, col: [1.2, 4, 7], name: 'Quật bay' }); ring({ t: -.08, grow: 26, life: .8, v: 82, col: [.8, 2.6, 5] }); parts.bubbles({ x: P.x, y: P.y, z: P.z + 3 }, 40, 4); } }, 160); return 1.35; },
      tank() { P.barrel = 1; P.sp += 26; s.roar = 1.5; s.atk = 1; G.inv = Math.max(G.inv, .5); sfx('claw'); sfx('roll'); go(.6, .12, () => { s.roar = 1.3; for (let i = 0; i < 6; i++) { const a = R(6.28); parts.bubbles({ x: P.x + Math.cos(a) * 3, y: P.y + Math.sin(a) * 3, z: P.z - R(0, 8) }, 2, .5); } const n = cut(7, 7, 26, 'Ngoạm xoáy') + hitB(34, 2.2); if (n) land(n, .7); }); return 1.45; },
      bus() { s.atk = 1; sfx('zap'); parts.star(P, 7, [1, 6, 5], .2, -P.sp); if (shock(4, 95, 5.5, 'melee')) { heal(); G.shake = Math.max(G.shake, .4); } else for (let i = 0; i < 3; i++) bolt({ x: P.x + R(-16, 16), y: P.y + R(-10, 10), z: P.z - R(25, 45) }); return 1.05; },
    },
  };
  // ---------- Tuyệt chiêu ----------
  const slow = () => { s.roar = 1.6; G.tsT = .3; G.hold = .3; G.shake = 1.2; };
  const U = {
    eagle: {
      super() { slow(); go(3.4, .42, () => { sfx('sonic'); ring({ v: 60, grow: 58, life: .75, dm: 4.4, how: 'ult', col: [6, 3.6, 1.2], z: P.z - 14 }); G.shake = Math.max(G.shake, .6); }, () => {}, 1); run.each = () => { s.atk = 1; P.sp = damp(P.sp, 104, 6, 1 / 60); G.inv = Math.max(G.inv, .4); }; },
      cont() { slow(); go(2.1, .13, i => { s.atk = .8; crate(2.5, i, 2.4); }); },
      tank() { slow(); G.hp = Math.min(100, G.hp + 35); c.pop('Giáp', 35); burst(); go(3, .15, i => { s.roar = 1.2; fire(7, true); if (i % 5 === 0) sfx('breath'); cut(20, 14, 75, 'Thiêu rụi', 2); hitB(80, 1.1, 'ult', 30); for (let k = 0; k < 4; k++) { const a = R(6.28); parts.fire({ x: P.x + Math.cos(a) * 4, y: P.y + Math.sin(a) * 3, z: P.z + R(-3, 4) }, 1, { sp: 1, size: .8, v0: [0, 2, -P.sp * .8], life: .4 }); } }); run.each = () => { G.inv = Math.max(G.inv, .4); }; },
      bus() { slow(); go(2.2, .32, () => { s.atk = 1; s.roar = 1.2; sfx('screech'); ring({ dm: 5, how: 'ult', grow: 46, life: .95, v: 120, name: 'Tan vỡ' }); ring({ t: -.07, grow: 40, life: .9, v: 120, col: [.7, 3.5, 3] }); }); },
    },
    shark: {
      super() { slow(); go(2.7, .19, i => { s.atk = 1; sfx('claw'); const l = near(110, 80), o = l[i % Math.max(1, Math.min(4, l.length))]; if (!o) return; for (let k = 0; k < 14; k++) { const t = k / 13; parts.add({ x: P.x + (o.x - P.x) * t, y: P.y + (o.y - P.y) * t, z: P.z - 8 + (o.z - P.z + 8) * t, vz: -P.sp, life: .2, s0: .7, s1: .1, r: 7, g: 5, b: 1.6, k: 2 }); } parts.star(o, 6, [8, 6, 2], .15, -P.sp); if (o === E.boss) F.hitBoss(2.4, { x: o.x + R(-3, 3), y: o.y + R(-3, 3), z: o.z + 4 }, 'ult'); else if (o.hp) o.hp = 0; else o.dead = o.safe = true; }); run.each = () => { G.inv = Math.max(G.inv, .4); P.sp = damp(P.sp, 72, 4, 1 / 60); }; },
      cont() { slow(); burst(); s.atk = 1; go(1.8, .6, () => { s.atk = 1; sfx('tail'); ring({ dm: 5, how: 'ult', grow: 70, life: 1.2, v: 95, col: [1.4, 4.4, 8], name: 'Cuốn phăng' }); parts.bubbles(P, 50, 6); }); },
      tank() { slow(); go(3, .15, i => { if (i % 4 === 0) sfx('roll'); s.roar = 1.3; for (let k = 0; k < 12; k++) { const a = G.time * 14 + k * .52, r = 3 + k * .5; parts.bubbles({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, z: P.z - k * 2.4 }, 1, .3); } const n = cut(16, 16, 65, 'Cuốn nát'); hitB(65, 1.7, 'ult', 22); if (n) land(n, .7); }); run.each = () => { if (P.barrel <= .06) P.barrel = 1; G.inv = Math.max(G.inv, .4); }; },
      bus() { slow(); go(2.6, .2, () => { s.atk = 1; sfx('zap'); if (!shock(3, 130, 2.5, 'ult')) bolt({ x: P.x + R(-30, 30), y: P.y + R(-18, 18), z: P.z - R(20, 70) }); parts.star(P, 9, [1, 6, 5], .12, -P.sp); G.shake = Math.max(G.shake, .35); }); run.each = () => { E.shots = E.shots.filter(q => q.me || hyp(q.x - P.x, q.y - P.y, q.z - P.z) > 16); }; },
    },
  };
  return {
    key: (f, id) => K[f][id](), ult: (f, id) => { const u = U[f][id]; if (!u) return false; u(); return true; }, shift(d) { for (const r of rings) r.z += d; },
    pool, clear() { run = null; rings.length = 0; for (const m of pool) m.visible = false; box.count = 0; },
    update(dt) {
      if (run) { const r = run; if (mech.cur !== 'eagle' && mech.cur !== 'shark' || mech.morphing || G.mode !== 'play') run = null; else { r.each?.(); r.nx -= dt; if (r.nx <= 0) { r.nx += r.every; r.f(r.n++); } if ((r.t -= dt) <= 0 && run === r) run = null; } }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; if ((r.t += dt) < 0) { r.x = P.x; r.y = P.y; r.z = P.z - 3; continue; } r.z -= (P.sp + r.v) * dt; r.r += r.grow * dt; if (r.t > r.life) { rings.splice(i, 1); continue; } if (!r.dm) continue; const on = (o, k, f) => { if (!r.seen.has(o) && o.z > r.z - 4 && o.z < P.z + 4 && hyp(o.x - r.x, o.y - r.y) < r.r + k) { r.seen.add(o); f(); return 1; } return 0; }; let n = 0;
        for (const d of E.drones) if (d.hp > 0) n += on(d, 3, () => d.hp = 0); for (const m of E.mines) if (!m.dead) n += on(m, 3, () => m.dead = m.safe = true); E.shots = E.shots.filter(q => q.me || q.z < r.z || hyp(q.x - r.x, q.y - r.y) > r.r + 1); if (n) { if (r.name) gain(150 * n, r.name); heal(); sfx('clawhit'); } const b = live(); if (b) on(b, b.r, () => { F.hitBoss(r.dm, { x: b.x, y: b.y, z: b.z + 3 }, r.how); if (r.how === 'melee') heal(); });
      }
      pool.forEach((m, i) => { const r = rings[i]; m.visible = !!r && r.t >= 0; if (!m.visible) return; const k = 1 - r.t / r.life; m.position.set(r.x, r.y, r.z); m.scale.set(r.r * 1.16, r.r * 1.16, 1); const u = m.material.uniforms; u.c.value.setRGB(...r.col).multiplyScalar(.9); u.k.value = k * k * (3 - 2 * k) * Math.min(1, r.t * 14); u.t.value = r.t; u.s.value = .6 + .4 * k; });
      let j = 0; for (const q of E.shots) if (q.cn && j < 24) { q.q += dt * 3; Q.setFromEuler(EU.set(q.q, q.q * .6, 0)); box.setMatrixAt(j++, M.compose(A.set(q.x, q.y, q.z), Q, O1)); } box.count = j; box.instanceMatrix.needsUpdate = true;
    },
  };
}
