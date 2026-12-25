// Phòng trưng bày: năm xe đứng trên băng chuyền, vuốt để kéo qua lại, nhả tay thì khớp vào bệ xoay
import * as THREE from 'three';
import { Kit } from './geo.js';
import { U, FOG, NOISE, clamp, damp, lerp, smooth, lo } from './core.js';
import { IDS } from './garage.js';
const { sin, cos, PI, abs, round, floor, max, min, exp } = Math, N = IDS.length, mod = i => ((i % N) + N) % N, wrap = u => u - N * round(u / N);
// màu nhấn, khoảng cách máy quay, chiều dài bóng
const LOOK = { truck: [[1, .3, .1], 19, 4.6], super: [[1, .6, .14], 13.5, 2.7], cont: [[.3, .6, 1], 23.5, 6.4], tank: [[1, .46, .12], 23, 6.2], bus: [[.24, .78, .68], 21.5, 5.6] };
const VS = 'varying vec3 wp;varying vec2 vu;void main(){vu=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
export const HALL_ZONE = [0x070a11, .0105, .5, 0x6a86a8, 0x141210, 0xfff0dc, 2.3, [.012, .017, .027], [.004, .006, .011], [.01, .013, .02]];
export class Hall {
  constructor(g, mech) {
    this.g = g; this.m = mech; this.pos = this.tgt = this.vel = 0; this.t = 0; this.drag = false; this.idx = 0; this.on = {}; this.pulse = 9; this.scan = 9; this.rest = 0; this.armed = false; this.go = -1; this.px = this.py = this.sx = this.sy = 0; this.tk = 0;
    this.ac = new THREE.Color(...LOOK.truck[0]); const u = this.u = { ...U, uAc: { value: this.ac }, uRot: { value: 0 }, uPulse: { value: 9 }, uS: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 99, 0, 4)) }, uYaw: { value: 0 }, uLamp: { value: 1 } };
    const add = (transparent) => ({ transparent, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `varying vec3 wp;varying vec2 vu;uniform sampler2D uRefl;uniform mat4 uReflM;uniform vec3 uAc,uPl;uniform float uRot,uPulse,uYaw,uHead,uLamp;uniform vec4 uS[3];${FOG}${NOISE}
      float ln(float d,float w,float a){return smoothstep(w+a,w,abs(d));}
      void main(){vec2 p=wp.xz;float r=length(p),a=atan(p.y,p.x)/6.2832,aa=fwidth(r)*1.2;vec3 V=normalize(uCam-wp);
       vec2 t=p/3.2,f=fract(t),w=fwidth(t)*1.2;float seam=min(smoothstep(.004,.012+w.x,min(f.x,1.-f.x)),smoothstep(.004,.012+w.y,min(f.y,1.-f.y)));
       float n=vn(p*1.7)*.6+vn(p*vec2(31.,3.))*.4,plate=smoothstep(7.6+aa,7.6,r);vec3 c=mix(vec3(.016,.02,.028)*(.7+.6*n)*(.35+.65*seam),vec3(.03,.034,.042)*(.8+.4*vn(vec2(r*22.,a*9.))),plate);
       vec4 q=uReflM*vec4(wp,1.);vec2 ru=q.xy/q.w+(vec2(vn(p*3.),vn(p*3.+30.))-.5)*.006;float F=.1+.75*pow(1.-max(V.y,0.),4.);
       vec3 R=vec3(0.);for(int i=0;i<${lo(4, 2)};i++)R+=min(textureLod(uRefl,ru+vec2(0.,float(i)*${lo('.007', '.012')}),${lo('1.4', '.6')}+float(i)*.7).rgb,vec3(5.));c+=R/${lo('4.', '2.')}*F*mix(.75,1.,plate);
       for(int i=0;i<3;i++){vec4 s=uS[i];vec2 d=p-s.xy;float cs=cos(s.z),sn=sin(s.z);d=vec2(cs*d.x-sn*d.y,sn*d.x+cs*d.y);c*=1.-.86*smoothstep(1.35,.55,length(vec2(d.x/1.55,d.y/s.w)));}
       float cs=cos(uYaw),sn=sin(uYaw);vec2 h=p-uPl.xz;h=vec2(cs*h.x-sn*h.y,sn*h.x+cs*h.y);float fw=-h.y;c+=vec3(1.,.9,.74)*uHead*.09*smoothstep(3.,8.,fw)*exp(-fw*.09)*(exp(-pow((h.x-1.)/(1.+fw*.14),2.))+exp(-pow((h.x+1.)/(1.+fw*.14),2.)));
       vec3 A=uAc*uLamp,I=vec3(.34,.62,.8)*uLamp;
       c+=A*(ln(r-7.6,.05,aa)*2.6+exp(-abs(r-7.6)*2.6)*.1);
       float k=fract(a*90.+uRot*18.),big=step(fract(a*18.+uRot*3.6),.2),band=step(8.15,r)*step(r,8.45+.45*big);c+=mix(I*.32,A*1.5,big)*band*smoothstep(.0,.05,k)*smoothstep(.26,.2,k);
       float arc=step(.12,fract(a*3.-uRot*.6))*step(fract(a*3.-uRot*.6),.86);c+=I*ln(r-11.4,.025,aa)*arc*.8;c+=I*ln(r-19.,.03,aa)*.4;
       c+=(A*1.4+.1)*exp(-pow((r-uPulse*21.)/(.35+uPulse*1.4),2.))*max(0.,1.-uPulse)*1.1;
       gl_FragColor=vec4(fogIt(c,wp),1.);}` })); g.add(this.floor);
    // vách tròn: tấm thép và khe sáng dọc, sáng chạy theo hướng vuốt
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 42, 64, 1, true).translate(0, 21, 0), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: VS, fragmentShader: `varying vec3 wp;varying vec2 vu;uniform vec3 uAc;uniform float uRot,uPulse,uLamp;${FOG}${NOISE}
      void main(){float a=vu.x*48.+uRot*1.4,i=floor(a),f=fract(a),y=wp.y,w=fwidth(a);float sd=smoothstep(.0,.05,f)*smoothstep(1.,.95,f);vec3 c=vec3(.021,.026,.036)*(.45+.55*sd)*(.7+.5*vn(vec2(a*2.,y*.5)))*exp(-y*.045);
       c*=.6+.4*step(.06,fract(y/5.4));float on=step(.55,h11(mod(i,48.)+3.)),hh=5.+9.*h11(mod(i,48.)*1.7);float s=smoothstep(.035+w,.03,abs(f-.5))*step(1.2,y)*step(y,hh)*on;float run=.35+.9*pow(.5+.5*sin(y*.55-uTime*1.3+i*1.9),6.);
       vec3 L=mix(vec3(.34,.62,.82),uAc,step(.72,h11(mod(i,48.)*2.3)));c+=L*s*run*uLamp*1.5;c+=L*on*exp(-abs(f-.5)*9.)*exp(-max(0.,y-hh)*.5)*.012*uLamp;
       gl_FragColor=vec4(c,1.);}` })); g.add(this.wall);
    // cổng sáng sau lưng xe, vòng đèn trần
    const D = new Kit(), dark = [.045, .052, .066], mid = [.09, .1, .12]; D.add(new THREE.TorusGeometry(9.4, .62, lo(8, 5), lo(72, 40)), dark, [0, 5.4, 17]); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; D.box(mid, [cos(a) * 9.5, 5.4 + sin(a) * 9.5, 16.8], [1.5, .8, 1.5], [0, 0, a], .06); }
    D.add(new THREE.TorusGeometry(11, .4, 6, lo(56, 32)).rotateX(PI / 2), dark, [0, 15.4, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; D.box(dark, [cos(a) * 11, 19, sin(a) * 11], [.24, 7, .24]); }
    g.add(this.solid = new THREE.Mesh(D.build(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .42, envMapIntensity: .9 }))); this.glow = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); this.cool = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.75, 2), fog: false });
    this.gate = new THREE.Mesh(new THREE.TorusGeometry(8.72, .09, 6, lo(96, 56)).translate(0, 5.4, 16.6), this.glow); this.lamp = new THREE.Mesh(new THREE.TorusGeometry(10.5, .13, 6, lo(72, 40)).rotateX(PI / 2).translate(0, 15.1, 0), this.cool); g.add(this.gate, this.lamp);
    // hai tay máy đứng hầu hai bên bệ
    this.arms = [-1, 1].map(s => { const b = new THREE.Group(), l1 = new THREE.Group(), l2 = new THREE.Group(), K = (f, m = 1) => { const k = new Kit(); f(k); const o = new THREE.Mesh(k.build(), this.solid.material); o.castShadow = true; return o; }, am = [.34, .19, .05];
      b.add(K(k => { k.cyl(mid, [0, .35, 0], 1.05, .7, [0, 0, 0], 20); k.cyl(am, [0, 1.1, 0], .62, 1, [0, 0, 0], 16); k.cyl(mid, [0, 1.75, 0], .5, 1.3, [0, 0, PI / 2], 14); })); l1.position.y = 1.75; l1.add(K(k => { k.box(am, [0, 1.75, 0], [.62, 3.5, .8]); k.box(dark, [.36, 1.7, 0], [.12, 2.5, .4]); k.cyl(mid, [0, 3.5, 0], .4, 1.1, [0, 0, PI / 2], 14); })); l2.position.y = 3.5; l2.add(K(k => { k.box(am, [0, 0, -1.4], [.46, .5, 2.8]); k.cyl(mid, [0, 0, -3], .2, .9, [PI / 2, 0, 0], 10); k.box(dark, [0, 0, -3.5], [.7, .16, .3]); }));
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 6), this.glow); eye.position.set(0, 0, -3.72); l2.add(eye); l1.add(l2); b.add(l1); b.position.set(s * 9.8, 0, 8.6); b.rotation.y = s * .75; g.add(b); return { b, l1, l2, s }; });
    const fx = (geo, fs) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, ...add(true), vertexShader: VS, fragmentShader: `varying vec3 wp;varying vec2 vu;uniform vec3 uAc,uCam;uniform float uLamp,uTime;void main(){${fs}}` })); m.frustumCulled = false; g.add(m); return m; };
    this.beam = fx(new THREE.CylinderGeometry(10.4, 7.2, 15, lo(48, 28), 1, true).translate(0, 7.6, 0), 'float e=pow(max(vu.y,0.),1.6);gl_FragColor=vec4(vec3(.5,.62,.78)*e*.035*uLamp,1.);'); this.band = fx(new THREE.CylinderGeometry(7, 7, 1.1, lo(56, 32), 1, true), 'float e=exp(-abs(vu.y-.5)*22.)*1.5+exp(-abs(vu.y-.5)*6.)*.22;gl_FragColor=vec4(uAc*e*(.8+.2*sin(vu.x*700.)),1.);'); this.band.visible = false;
    this.car = {}; for (const id of IDS) { const s = this.car[id] = mech.still(id); s.visible = false; g.add(s); }
    const was = mech.id; for (const id of IDS) mech.setCar(id); mech.setCar(was); // dựng sẵn để đổi xe không khựng
  }
  get id() { return IDS[this.idx]; }
  enter(id) { const i = IDS.indexOf(id); this.pos = this.tgt = this.idx = i; this.vel = 0; this.go = -1; this.drag = false; this.pulse = 0; this.scan = 0; this.armed = false; this.rest = 1; this.t = 0; this.ac.setRGB(...LOOK[id][0]); this.D = LOOK[id][1] + 7; this.u.uLamp.value = 0; this.on.pick?.(id, 0); }
  // vuốt: d tính bằng số xe
  hold() { if (this.go >= 0) return false; this.drag = true; this.p0 = this.pos; this.vel = 0; return true; }
  pull(d, dt) { if (!this.drag) return; const o = this.pos; this.pos = this.p0 + d; this.vel = lerp(this.vel, (this.pos - o) / max(dt, .004), .5); }
  free() { if (!this.drag) return; this.drag = false; this.armed = true; const v = clamp(this.vel, -9, 9), near = round(this.p0), go = this.pos + v * .2 - near, a = abs(go); this.tgt = near + (a < .2 ? 0 : Math.sign(go) * clamp(round(a), 1, 2)); }
  move(d) { if (this.go >= 0) return; if (!this.drag) { this.tgt = round(this.tgt) + d; this.armed = true; } }
  to(id) { this.move(wrap(IDS.indexOf(id) - mod(round(this.tgt)))); }
  form(f) { if (this.go >= 0 || !this.still) return false; if (this.m.id !== this.id) this.swap(); this.on.morph?.(f); return true; }
  swap() { this.m.setCar(this.id); this.on.swap?.(this.id); }
  launch(end) { if (this.go >= 0) return; if (this.drag) this.free(); this.tgt = round(this.tgt); this.pos = this.tgt; this.vel = 0; this.pick(); if (this.m.id !== this.id) this.swap(); this.go = 0; this.end = end; this.pulse = 0; this.on.launch?.(this.id); }
  get still() { return !this.drag && abs(this.tgt - this.pos) < .015 && abs(this.vel) < .08; }
  pick() { const i = mod(round(this.pos)); if (i === this.idx) return; const d = Math.sign(wrap(i - this.idx)); this.idx = i; this.on.pick?.(this.id, d); }
  spot(u, o) { o.x = -u * 17; o.z = u * u * 7 + abs(u) * 4; o.yaw = -.72 + sin(this.t * .32) * .34 * max(0, 1 - abs(u)) - u * .3; return o; }
  // P: vị trí xe thật (đang biến hình được), cam: máy quay
  step(dt, P, cam) {
    this.t += dt; const u = this.u, m = this.m;
    if (!this.drag) { this.vel += ((this.tgt - this.pos) * 95 - this.vel * 15.5) * dt; this.pos += this.vel * dt; } this.pick();
    if (m.cur !== 'truck' && !m.morphing && abs(this.pos - round(this.pos)) > .12 && this.go < 0) this.on.morph?.('truck', .45);
    const tk = floor(this.pos * 9); if (tk !== this.tk) { this.tk = tk; if (this.armed || this.drag) this.on.tick?.(min(1, abs(this.vel) / 7), tk % 9 === 0); } this.on.slide?.(this.armed || this.drag ? abs(this.vel) : 0);
    if (this.still) { if (this.armed) { this.armed = false; this.pos = this.tgt; this.vel = 0; this.pulse = this.scan = 0; this.rest = 0; this.on.lock?.(this.id); } if ((this.rest += dt) > .28 && m.id !== this.id && this.go < 0) this.swap(); } else this.rest = 0;
    this.pulse = min(9, this.pulse + dt * 1.15); this.scan = min(9, this.scan + dt * 1.05); u.uPulse.value = this.pulse; u.uRot.value = this.pos * .5 + this.t * .012;
    const L = LOOK[this.id], c = this.ac, q = 1 - exp(-6 * dt); c.r += (L[0][0] - c.r) * q; c.g += (L[0][1] - c.g) * q; c.b += (L[0][2] - c.b) * q; u.uLamp.value = damp(u.uLamp.value, this.go >= 0 ? 2.2 : 1, this.go >= 0 ? 7 : 3.2, dt); const l = u.uLamp.value * (1 + 1.2 * exp(-this.pulse * 7)); this.glow.color.setRGB(c.r * 2.4 * l + .15, c.g * 2.4 * l + .1, c.b * 2.4 * l + .1); this.cool.color.setRGB(1.5 * l, 1.75 * l, 2 * l);
    this.band.visible = this.scan < 1; this.band.position.y = .3 + smooth(0, 1, this.scan) * 5.6; for (const a of this.arms) { const k = exp(-this.pulse * 1.7) * smooth(0, .12, this.pulse), b = sin(this.t * .7 + a.s) * .05; a.l1.rotation.x = -.12 + b - k * .22; a.l2.rotation.x = -.5 - b * 1.6 + k * .5; a.b.rotation.y = a.s * (.75 + sin(this.t * .4) * .1); }
    // xếp chỗ: xe thật ở ô của nó, bốn xe kia là tượng
    let n = 0; const S = u.uS.value, o = {}; for (const s of S) s.set(0, 99, 0, 4); IDS.forEach((id, i) => { const w = wrap(i - this.pos), see = abs(w) < 1.7 && !(this.go > .15 && i !== this.idx), me = m.id === id; this.spot(w, o); if (me) { m.off = !see; P.x = o.x; P.z = o.z; P.yaw = o.yaw; } const e = this.car[id]; e.visible = see && !me; e.position.set(o.x, 0, o.z); e.rotation.y = o.yaw; if (see && n < 3 && !(me && m.cur !== 'truck' && m.cur !== 'beast')) S[n++].set(o.x, o.z, o.yaw, LOOK[id][2]); });
    const fly = m.cur === 'eagle' ? 3.6 : m.cur === 'shark' ? 3.2 : 0; P.y = damp(P.y, fly + (fly ? sin(this.t * 1.1) * .25 : 0), 4, dt); P.pitch = P.roll = P.vx = P.vy = 0; P.sp = 0;
    let D = 0, W = 0; IDS.forEach((id, i) => { const w = max(0, 1 - abs(wrap(i - this.pos))); D += LOOK[id][1] * w; W += w; }); D = D / max(W, .01) * (fly ? innerHeight < 500 ? 1.4 : 1.12 : 1); this.D = damp(this.D, D, 5, dt); this.sx = damp(this.sx, this.px, 4, dt); this.sy = damp(this.sy, this.py, 4, dt);
    let d = this.D * (innerHeight < 500 ? .8 : 1) + min(3, abs(this.vel) * .35), x = d * .1, y = 2.5 + d * .045, tx = x, ty = lerp(1.9, 2.5, smooth(13, 20, this.D)) + fly * .35;
    this.sh = damp(this.sh || 0, this.shop ? d * .105 : 0, 5, dt); x -= this.sh; tx -= this.sh; x += this.sx * 1.6; y += -this.sy * .8;
    if (this.go >= 0) { const g = this.go += dt, k = smooth(0, .45, g); P.yaw = lerp(P.yaw, 0, k); P.z = lerp(P.z, 0, k) - 62 * max(0, g - .4) ** 1.7; P.sp = 70 * smooth(.35, .8, g); x = lerp(x, 5.2, k); y = lerp(y, 1.15, k); tx = lerp(tx, P.x * .6, k); ty = lerp(ty, 2, k); if (g > 1.2) { const e = this.end; this.go = -1; this.end = null; e?.(); return; } }
    cam.position.set(x, y, -d); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, this.go >= 0 ? max(-d + 7, P.z) : 0); cam.fov = 36 + (this.go >= 0 ? 16 * smooth(.3, .9, this.go) : 0); cam.updateProjectionMatrix(); u.uYaw.value = P.yaw;
  }
  lights(key, p1, p2) { key.position.set(7, 15, -12); key.target.position.set(0, 1.5, 0); p1.position.set(-10, 5.5, 8); p1.color.copy(this.ac); p1.intensity = 190 * this.u.uLamp.value; p2.position.set(10, 5, 5); p2.color.setRGB(.5, .74, 1); p2.intensity = 120 * this.u.uLamp.value; }
}
