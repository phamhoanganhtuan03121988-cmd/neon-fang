import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { detail, Kit } from './geo.js';
import { U, FOG, NOISE, R, LITE, lo, LV, lv } from './core.js';
// ---------- Hạt: khói, tia lửa, lửa, bong bóng ----------
const MAX = lo(2600, 1000), few = n => LITE ? Math.ceil(n * LV[lv.i].p) : n;
export class Particles {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = {}; for (const [n, s] of [['aP', 3], ['aV', 3], ['aC', 4], ['aM', 3]]) { const b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); this.a[n] = b; }
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aP,aV;attribute vec4 aC;attribute vec3 aM;varying vec2 q;varying vec4 c;varying vec3 wp;varying float k;
       void main(){q=position.xy;c=aC;k=aM.z;wp=aP;vec4 v=viewMatrix*vec4(aP,1.);${lo('', 'if(aM.z<.5){float nz=smoothstep(2.,9.,-v.z);c*=nz;if(nz<.02){gl_Position=vec4(2.,2.,2.,1.);return;}}')}
        if(aM.z<.5){float s=sin(aM.y),o=cos(aM.y);v.xy+=mat2(o,s,-s,o)*position.xy*aM.x;}
        else if(aM.z<1.5){vec3 d=(viewMatrix*vec4(aV,0.)).xyz;float l=length(d.xy);vec2 e=l>1e-3?d.xy/l:vec2(1,0);v.xyz+=d*aM.y*position.x*.5;v.xy+=(vec2(-e.y,e.x)*position.y+e*position.x)*aM.x;}
        else if(aM.z<2.5)v.xy+=position.xy*aM.x;else if(aM.z<3.5)v=viewMatrix*vec4(aP+vec3(position.x,0.,position.y)*aM.x,1.);else v.xy+=position.xy*aM.x*vec2(1.9,1.);
        gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 q;varying vec4 c;varying vec3 wp;varying float k;${FOG}${NOISE}
       void main(){float r=length(q);float a;
        if(k<.5){a=smoothstep(1.,.1,r+(${lo('fbm(q*2.+c.rg*9.+wp.xz*.05)', 'vn(q*2.6+wp.xz*.05)*.9')}-.45)*.7);}
        else if(k<1.5)a=(1.-q.y*q.y)*(1.-q.x*q.x);
        else if(k<2.5)a=smoothstep(1.,.85,r)*(.15+smoothstep(.5,1.,r));
        else if(k<3.5){float n=fbm(q*5.+wp.xz*.1);a=smoothstep(1.,.9,r)*smoothstep(.62,.95,r)*smoothstep(.28,.75,n)*.55;}
        else a=pow(max(0.,1.-r),3.)+max(0.,1.-abs(q.y)*(26.+60.*abs(q.x)))*max(0.,1.-abs(q.x))*.8+max(0.,1.-abs(q.x)*(30.+60.*abs(q.y)))*max(0.,1.-abs(q.y))*.4;
        if(a<.004)discard;
        float f=length(wp-uCam)*uFogDen;f=exp(-f*f);vec3 rgb=c.rgb*(k<.5&&c.a>.01?(.75+.45*q.y):1.);
        gl_FragColor=vec4(rgb*a*f,(k<.5||k>1.5)?a*c.a*f:0.);}`
    }));
    this.m.frustumCulled = false; this.m.renderOrder = 10; scene.add(this.m); this.l = []; this.g = g;
  }
  // kind 0 khói/lửa, 1 tia lửa, 2 bong bóng; alpha 0 = cộng sáng
  add(o) { if (this.l.length >= MAX) this.l.shift(); this.l.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, s0: 1, s1: 1, r: 1, g: 1, b: 1, a: 0, k: 0, grav: 0, drag: 0, rot: R(6.28), floor: false }, o)); }
  sparks(p, n, sp = 14, col = [9, 4, 1], v0 = [0, 0, 0], floor = true) {
    n = few(n);
    for (let i = 0; i < n; i++) { const a = R(6.28), c = R(-.3, 1), s = Math.sqrt(1 - Math.min(1, c * c)), v = R(.25, 1) * sp; this.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s * v + v0[0], vy: c * v + v0[1], vz: Math.sin(a) * s * v + v0[2], life: R(.35, 1), s0: .045, s1: .01, r: col[0], g: col[1], b: col[2], k: 1, grav: 18, floor }); }
  }
  smoke(p, n, { sp = 4, size = 2, grow = 3, col = [.12, .11, .12], a = .55, life = 1.8, v0 = [0, 0, 0], sx = 1, sy = 1, up = .6 } = {}) {
    n = few(n);
    for (let i = 0; i < n; i++) this.add({ x: p.x + R(-sx, sx), y: p.y + R(-sy, sy), z: p.z + R(-1, 1), vx: R(-sp, sp) + v0[0], vy: R(0, sp * up) + v0[1], vz: R(-sp, sp) + v0[2], life: life * R(.6, 1.2), s0: size * R(.6, 1), s1: size * grow, r: col[0], g: col[1], b: col[2], a, k: 0, drag: 1.4, grav: -.6 });
  }
  ring(p, size, col = [2, 1.3, .8], life = .5, a = 0) { this.add({ x: p.x, y: Math.max(p.y, .07), z: p.z, life, s0: size * .12, s1: size, r: col[0], g: col[1], b: col[2], a, k: 3 }); }
  star(p, size, col = [7, 4.2, 2], life = .16, vz = 0) { this.add({ x: p.x, y: p.y, z: p.z, vz, life, s0: size, s1: size * .45, r: col[0], g: col[1], b: col[2], k: 4 }); }
  fire(p, n, { sp = 5, size = 1.4, v0 = [0, 0, 0], life = .5, col = [7, 2.2, .35] } = {}) {
    for (let i = 0; i < n; i++) this.add({ x: p.x, y: p.y, z: p.z, vx: R(-sp, sp) + v0[0], vy: R(-sp, sp) + v0[1], vz: R(-sp, sp) + v0[2], life: life * R(.5, 1.2), s0: size, s1: size * 1.8, r: col[0], g: col[1], b: col[2], k: 0, drag: 2 });
  }
  bubbles(p, n, spread = 2, v0 = [0, 0, 0]) {
    n = few(n);
    for (let i = 0; i < n; i++) this.add({ x: p.x + R(-spread, spread), y: p.y + R(-spread, spread), z: p.z + R(-spread, spread), vx: R(-1, 1) + v0[0], vy: R(1, 4) + v0[1], vz: R(-1, 1) + v0[2], life: R(1, 2.6), s0: R(.04, .16), s1: R(.08, .22), r: .5, g: .85, b: 1.1, a: .12, k: 2, drag: .6 });
  }
  update(dt) {
    const { aP, aV, aC, aM } = this.a; let j = 0;
    for (const p of this.l) {
      p.t += dt; if (p.t >= p.life) continue;
      const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.grav * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.floor && p.y < .04 && p.vy < 0) { p.y = .04; p.vy *= -.35; p.vx *= .7; p.vz *= .7; }
      const f = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * Math.sqrt(f), e = p.k === 0 ? (1 - f) * Math.min(1, f * 12) : 1 - f;
      this.l[j] = p; aP.setXYZ(j, p.x, p.y, p.z); aV.setXYZ(j, p.vx, p.vy, p.vz);
      const m = p.a > 0 ? p.a * e : e; aC.setXYZW(j, p.r * m, p.g * m, p.b * m, p.a > 0 ? m : 0);
      aM.setXYZ(j, s, p.k === 1 ? .035 : p.rot + f, p.k); j++;
    }
    this.l.length = j; this.g.instanceCount = j;
    for (const b of [aP, aV, aC, aM]) { b.clearUpdateRanges(); b.addUpdateRange(0, j * b.itemSize); b.needsUpdate = true; }
  }
}
// ---------- Vật lý mảnh vỡ (Rapier) ----------
function rockGeo(j) {
  const g = new THREE.BoxGeometry(1, 1, 1, lo(2, 1), lo(2, 1), lo(2, 1)).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = k => { const s = Math.sin(x * 127.1 * k + y * 311.7 + z * 74.7 * k + k) * 43758.5; return (s - Math.floor(s) - .5) * j; }; const o = (Math.abs(x) > .4) + (Math.abs(y) > .4) + (Math.abs(z) > .4), c = o > 1 ? 1 - j * .5 : 1; p.setXYZ(i, x * c + h(1), y * c + h(2), z * c + h(3)); }
  g.computeVertexNormals(); return g;
}
function wheelGeo() { const K = new Kit(); K.add(new THREE.TorusGeometry(.27, .1, lo(10, 6), lo(22, 12)).rotateY(Math.PI / 2), [.025, .025, .028], [0, 0, 0], [0, 0, 0], [1.15, 1, 1]); K.cyl([.4, .4, .42], [0, 0, 0], .19, .15, [0, 0, Math.PI / 2], 14); for (let i = 0; i < 5; i++) K.box([.7, .7, .72], [.08, Math.cos(i * 1.257) * .1, Math.sin(i * 1.257) * .1], [.04, .2, .05], [i * 1.257, 0, 0]); return K.build(); }
const N = 1300, NC = 900, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
// Vết cháy, vết bánh xe, vết nứt in lên mặt đường
export class Decals {
  constructor(scene, n = 110) { this.n = n; this.i = 0; this.t = new Float32Array(n).fill(-99); const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aD', this.a);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: `attribute vec3 aD;varying vec3 d;varying vec2 q;varying vec3 wp;void main(){d=aD;q=position.xz*2.;vec4 w=instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 d;varying vec2 q;varying vec3 wp;uniform float uTime;${NOISE}
void main(){float r=length(q),a,g=0.,e=uTime-d.y;if(d.x<.5){float n=fbm(q*3.+d.z);a=smoothstep(1.,.15,r+(n-.4)*.9)*.85;g=smoothstep(.55,.1,r+n*.4)*exp(-e*1.6);}else if(d.x<1.5){a=smoothstep(1.,.7,abs(q.x))*(.45+.4*step(.4,fract(q.x*3.+.5)))*(.5+.5*vn(wp.xz*9.))*.7;}else{float an=atan(q.y,q.x)*2.55+fbm(q*2.+d.z)*2.6;float c=abs(fract(an)-.5);a=smoothstep(.05+.12*r*0.,.0,c*r-.012*(1.-r))*step(r,1.)*(1.-r*.8);a=max(a,smoothstep(.34,.1,r+vn(q*8.+d.z)*.2)*.7);}a*=smoothstep(14.,9.,e);if(a<.01)discard;gl_FragColor=vec4(vec3(.012,.011,.012)+vec3(5.,1.1,.15)*g,a);}` }), n); this.m.frustumCulled = false; this.m.renderOrder = 2; for (let i = 0; i < n; i++) this.m.setMatrixAt(i, HIDE); scene.add(this.m); }
  shift(d) { const a = this.m.instanceMatrix.array; for (let i = 14; i < a.length; i += 16) a[i] += d; this.m.instanceMatrix.needsUpdate = true; }
  add(kind, x, z, w, l = w, ry = 0) { const i = this.i; this.i = (i + 1) % this.n; _m.compose(_p.set(x, .022, z), _q.setFromAxisAngle(_s.set(0, 1, 0), ry), new THREE.Vector3(w, 1, l)); this.m.setMatrixAt(i, _m); this.a.setXYZ(i, kind, U.uTime.value, R(50)); this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = true; }
}
export class Debris {
  constructor(scene, parts) {
    this.parts = parts; this.w = new RAPIER.World({ x: 0, y: -22, z: 0 });
    this.ground = this.w.createCollider(RAPIER.ColliderDesc.cuboid(500, 1, 8000).setTranslation(0, -1, 0).setFriction(.8).setRestitution(.12));
    this.pb = this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -500, 0));
    this.w.createCollider(RAPIER.ColliderDesc.cuboid(1.3, 1.6, 3.2).setFriction(.2), this.pb);
    const mt = detail(new THREE.MeshStandardMaterial({ roughness: .85, metalness: .05, envMapIntensity: .8 }), { sc: 1.5, amt: .9 });
    this.im = new THREE.InstancedMesh(rockGeo(.1), mt, N); this.cr = new THREE.InstancedMesh(rockGeo(.35), mt, NC);
    for (const m of [this.im, this.cr]) { m.frustumCulled = false; m.castShadow = false; for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, HIDE); m.setColorAt(i, _c.set(0x888888)); } scene.add(m); }
    this.wh = new THREE.InstancedMesh(wheelGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 }), 28); this.wh.frustumCulled = false; for (let i = 0; i < 28; i++) this.wh.setMatrixAt(i, HIDE); scene.add(this.wh); this.wl = []; this.wi = 0; this.onLand = null;
    this.free = Array.from({ length: N }, (_, i) => N - 1 - i); this.live = []; this.crumb = []; this.ci = 0; this.acc = 0;
  }
  // Tường gạch: hiện hình trước, chỉ tạo vật thể vật lý lúc bị đâm
  wall({ x = 0, y = 0, z, w = 24, h = 8, d = .8, bw = 1, bh = .57, kind = 'brick', hole = null }) {
    if (LITE) { bw *= 1.5; bh *= 1.4; } // gạch to hơn = ít vật thể vật lý hơn
    const W = { x, y, z, w, h, d, kind, b: [], broken: false }, cols = Math.round(w / bw), rows = Math.round(h / bh);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!this.free.length) break; const i = this.free.pop(), px = x - w / 2 + (c + .5) * bw + (kind === 'brick' && r % 2 ? .25 : -.0) * bw, py = y + (r + .5) * bh;
      const s = [bw * .97, bh * .95, d * R(.92, 1.08)]; _m.compose(_p.set(px, py, z), _q.identity(), _s.set(...s)); this.im.setMatrixAt(i, _m);
      if (kind === 'glass') _c.setRGB(R(.06, .08), R(.19, .23), R(.29, .35)); else if (r % 7 === 6 || (c % 8 === 0)) _c.setScalar(R(.2, .32)); else _c.setRGB(R(.24, .4), R(.07, .12), R(.05, .08));
      if (kind === 'rock') { const g = R(.65, 1.3); _c.setRGB(.2 * g, .135 * g, .105 * g); } if (kind === 'ice') { const g = R(.7, 1.2); _c.setRGB(.42 * g, .56 * g, .68 * g); } if (kind === 'steel') { const g = R(.8, 1.2); r === 2 || r === 3 ? _c.setRGB(...((c >> 1) % 2 ? [.5, .33, .08] : [.03, .032, .036])) : _c.setRGB(.13 * g, .145 * g, .17 * g); }
      if (kind === 'brick' && r === 5) _c.setRGB(...((c >> 1) % 2 ? [.75, .5, .02] : [.03, .03, .03]));
      this.im.setColorAt(i, _c); W.b.push({ i, px, py, pz: z, s });
    }
    this.im.instanceMatrix.needsUpdate = this.im.instanceColor.needsUpdate = true; return W;
  }
  breakWall(W, hx, hy, vz, power = 1) {
    if (W.broken) return; W.broken = true;
    for (const b of W.b) {
      if (LITE && Math.random() > .22 + 1.1 * Math.exp(-((b.px - hx) ** 2 + (b.py - hy) ** 2) / 30)) { this.im.setMatrixAt(b.i, HIDE); this.free.push(b.i); continue; }
      const dx = b.px - hx, dy = b.py - hy, dist = Math.hypot(dx, dy), f = Math.exp(-dist * dist / 22) * power;
      const rb = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(b.px, b.py, b.pz).setLinvel(dx * f * R(2, 6) + R(-1, 1), (dy * 2 + 6) * f * R(.3, 1.4), vz * f * R(.5, 1.25) + R(-1, 1)).setAngvel({ x: R(-9, 9) * f, y: R(-9, 9) * f, z: R(-9, 9) * f }));
      this.w.createCollider(RAPIER.ColliderDesc.cuboid(b.s[0] / 2, b.s[1] / 2, b.s[2] / 2).setDensity(1.6).setFriction(.7).setRestitution(.15), rb);
      this.live.push({ rb, i: b.i, s: b.s, t: 0 });
    }
    W.b = []; this.crumbs({ x: hx, y: hy, z: W.z }, 220, 13, vz * .55, W.kind === 'glass' ? [.15, .3, .42] : W.kind === 'rock' ? [.22, .15, .11] : W.kind === 'ice' ? [.4, .52, .62] : W.kind === 'steel' ? [.2, .22, .26] : [.25, .2, .18]);
  }
  drop(W) { for (const b of W.b) { this.im.setMatrixAt(b.i, HIDE); this.free.push(b.i); } W.b = []; W.broken = true; this.im.instanceMatrix.needsUpdate = true; }
  chunk(p, n, vz, col = [.2, .2, .22], size = 1) {
    for (let k = 0; k < n && this.free.length; k++) {
      const i = this.free.pop(), s = [R(.4, 1.6) * size, R(.3, 1) * size, R(.3, 1.2) * size]; const rb = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x + R(-3, 3), p.y + R(-3, 3), p.z + R(-2, 2)).setLinvel(R(-14, 14), R(-3, 16), vz * R(.3, 1)).setAngvel({ x: R(-8, 8), y: R(-8, 8), z: R(-8, 8) }));
      this.w.createCollider(RAPIER.ColliderDesc.cuboid(s[0] / 2, s[1] / 2, s[2] / 2), rb); const g = R(.7, 1.3); this.im.setColorAt(i, _c.setRGB(col[0] * g, col[1] * g, col[2] * g)); this.live.push({ rb, i, s, t: 0 });
    }
    this.im.instanceColor.needsUpdate = true;
  }
  crumbs(p, n, sp, vz, col) {
    n = few(n);
    for (let k = 0; k < n; k++) { const o = { x: p.x + R(-3, 3), y: Math.max(.2, p.y + R(-2, 3)), z: p.z, vx: R(-sp, sp), vy: R(-2, sp * 1.1), vz: vz * R(.2, 1.4), s: R(.05, .26), t: 0, r: R(6), i: this.ci }; this.ci = (this.ci + 1) % NC; this.crumb = this.crumb.length > NC ? this.crumb.slice(-NC + 1) : this.crumb; const g = R(.6, 1.4); this.cr.setColorAt(o.i, _c.setRGB(col[0] * g, col[1] * g, col[2] * g)); this.crumb.push(o); }
    this.cr.instanceColor.needsUpdate = true;
  }
  // Hất văng xe bằng vật lý thật
  car(car, v) {
    const rb = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(car.x, .8, car.z).setRotation({ x: 0, y: Math.sin(car.ry / 2), z: 0, w: Math.cos(car.ry / 2) }).setLinvel(v.x, v.y, v.z).setAngvel({ x: R(-5, 5), y: R(-4, 4), z: R(-7, 7) }));
    this.w.createCollider(RAPIER.ColliderDesc.cuboid(.95, .6, 2.2).setDensity(.6).setRestitution(.25), rb); car.rb = rb; car.t = 0;
  }
  wheels(c, n, v) { for (let k = 0; k < n; k++) { const i = this.wi; this.wi = (i + 1) % 28; const o = this.wl.find(w => w.i === i); if (o) { this.w.removeRigidBody(o.rb); this.wl.splice(this.wl.indexOf(o), 1); } const rb = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(c.x + R(-1, 1), R(.6, 1.2), c.z + R(-1.6, 1.6)).setLinvel(v.x + R(-9, 9), R(6, 15), v.z * R(.7, 1.3)).setAngvel({ x: R(-30, 5), y: R(-6, 6), z: R(-6, 6) })); this.w.createCollider(RAPIER.ColliderDesc.roundCylinder(.07, .3, .05).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setRestitution(.62).setDensity(1), rb); this.wl.push({ rb, i, t: 0, v: 0 }); } }
  // Dời mọi mảnh vỡ theo trục z khi đấu trường nối vòng
  wipe(z) { for (const o of this.live) { const t = o.rb.translation(); if (t.z < z && Math.abs(t.x) < 10) o.t = 99; } }
  shift(d) { const mv = rb => { const t = rb.translation(); rb.setTranslation({ x: t.x, y: t.y, z: t.z + d }, false); }; for (const o of this.live) mv(o.rb); for (const o of this.wl) mv(o.rb); for (const o of this.crumb) o.z += d; }
  free1(rb) { this.w.removeRigidBody(rb); }
  update(dt, pl, active, killZ) {
    if (dt <= 0) return;
    this.pb.setNextKinematicTranslation(active ? pl : { x: 0, y: -500, z: 0 });
    if (this.live.length || this.hasCars || this.wl.length) { this.w.timestep = Math.min(dt, 1 / 30); this.w.step(); } 
    let j = 0; if (this.wl.length) { for (const w of this.wl) { w.t += dt; const t = w.rb.translation(), vy = w.rb.linvel().y; if (w.v < -5 && vy > -1) this.onLand?.(t, .3); w.v = vy; if (w.t > 7 || t.z > killZ) { this.w.removeRigidBody(w.rb); this.wh.setMatrixAt(w.i, HIDE); continue; } const q = w.rb.rotation(); _m.compose(_p.set(t.x, t.y, t.z), _q.set(q.x, q.y, q.z, q.w), _s.setScalar(1)); this.wh.setMatrixAt(w.i, _m); this.wl[j++] = w; } this.wl.length = j; this.wh.instanceMatrix.needsUpdate = true; j = 0; }
    for (const b of this.live) {
      b.t += dt; const t = b.rb.translation();
      if (b.t > lo(9, 3.5) || t.z > killZ || t.y < -40) { this.w.removeRigidBody(b.rb); this.im.setMatrixAt(b.i, HIDE); this.free.push(b.i); continue; }
      const q = b.rb.rotation(), k = b.t > lo(8, 3) ? Math.max(.01, (lo(9, 3.5) - b.t) / lo(1, .5)) : 1; _m.compose(_p.set(t.x, t.y, t.z), _q.set(q.x, q.y, q.z, q.w), _s.set(b.s[0] * k, b.s[1] * k, b.s[2] * k)); this.im.setMatrixAt(b.i, _m); this.live[j++] = b;
    }
    if (this.live.length) this.im.instanceMatrix.needsUpdate = true; this.live.length = j;
    if (this.crumb.length) {
      j = 0; for (const c of this.crumb) {
        c.t += dt; if (c.t > 4) { this.cr.setMatrixAt(c.i, HIDE); continue; }
        c.vy -= 22 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += dt * 6;
        if (c.y < c.s * .5 && c.y > -5 && c.vy < 0) { c.y = c.s * .5; c.vy *= -.35; c.vx *= .6; c.vz *= .6; if (Math.abs(c.vy) < 1) { c.r -= dt * 6; } }
        _q.set(Math.sin(c.r), Math.cos(c.r * .7), Math.sin(c.r * 1.3), 1).normalize(); _m.compose(_p.set(c.x, c.y, c.z), _q, _s.setScalar(c.s)); this.cr.setMatrixAt(c.i, _m); this.crumb[j++] = c;
      }
      this.crumb.length = j; this.cr.instanceMatrix.needsUpdate = true;
    }
  }
}
