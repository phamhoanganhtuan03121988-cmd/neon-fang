// Trùm phố "Tê giác thép", trùm trời "Cú đêm thép", tên lửa, vệt vuốt, sóng gầm, tia laser
import * as THREE from 'three';
import { grid, Kit, detail, plate, spike } from './geo.js';
import { lerp, lo } from './core.js';
const { sin, cos, PI, abs, max, sqrt } = Math, D = [.05, .052, .06], M = [.24, .25, .28], O = [.5, .075, .03], B = [.015, .015, .018];
export const armor = () => detail(new THREE.MeshStandardMaterial({ metalness: .8, roughness: .36, vertexColors: true, envMapIntensity: 1.9 }), { sc: .6, amt: .5 });
export const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true });
// Lõi năng lượng: mống mắt xoáy, màu và độ mở đổi theo trạng thái
export const coreMesh = r => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(9, 3, .5) }, t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 c;uniform float t;void main(){float r=length(p.xy)/${r.toFixed(2)},a=atan(p.y,p.x);float f=.5+.5*sin(a*9.+r*14.-t*7.);gl_FragColor=vec4(c*(.25+f*.6+smoothstep(.5,.0,r)*1.3),1.);}` }));
// Hai cánh giáp che lõi, trượt sang hai bên khi vỡ
function shutters(g, mat, w, h, y, z) { return [-1, 1].map(s => { const k = new Kit(); k.box(M, [s * w * .25, 0, 0], [w * .5, h, .34], [0, 0, 0], .08); for (let i = 0; i < 4; i++) k.box(i % 2 ? D : O, [s * w * .25, h * (.36 - i * .24), .2], [w * .42, h * .16, .16], [.3, 0, 0], .04); k.add(spike(), M, [s * w * .4, 0, .3], [PI / 2, 0, 0], [.5, 1.1, .5]); const m = new THREE.Mesh(k.build(), mat); m.position.set(0, y, z); g.add(m); m.s = s; return m; }); }
export function rigModel() {
  const g = new THREE.Group(), a = new Kit(), l = new Kit(), mat = armor(), neon = glow();
  a.box(D, [0, 1.75, 0], [4.7, 1.5, 12.4], [0, 0, 0], .25); a.box(M, [0, 3.15, .6], [5.5, 1.7, 10.4], [0, 0, 0], .4); a.box(D, [0, 4.35, .3], [4.3, 1.1, 7.6], [0, 0, 0], .35); a.box(M, [0, 4.0, -5.1], [4.4, 1.5, 2.4], [-.3, 0, 0], .3);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { a.add(plate(), i % 2 ? M : O, [s * 2.95, 3.0, 4.7 - i * 2.25], [0, s * PI / 2, 0], [2.3, 2.5, .8]); a.add(spike(), M, [s * 3.15, 3.55, 4.7 - i * 2.25], [0, 0, -s * 1.9], [.5, 1.3, .5]); }
    for (let i = 0; i < 4; i++) a.box(B, [s * 2.28, 4.55, 2.8 - i * 1.5], [.12, .4, 1.1], [0, 0, s * .1], .04); a.cyl(M, [s * 1.75, 5.4, 3.7], .24, 2.1, [.35, 0, 0], 14, .3); a.cyl(B, [s * 1.75, 6.2, 4.02], .2, .5, [.35, 0, 0], 14);
    a.box(D, [s * 2.3, 2.35, 6.15], [1.5, 2.3, .6], [0, 0, 0], .15); a.box(M, [s * 2.4, 1.2, 6.35], [1.2, .55, .5], [0, 0, 0], .1); for (let i = 0; i < 3; i++) l.box([9, .35, .15], [s * 2.45, 2.0 + i * .52, 6.48], [1.0, .16, .05]); l.box([7, 2.6, .5], [s * 3.02, 1.62, 0], [.05, .08, 10.5]); l.box([8, 7.4, 6.6], [s * 1.6, 2.6, -6.3], [.8, .22, .1]);
    a.add(spike(), M, [s * 1.7, 2.0, -7.2], [-PI / 2 - .1, 0, 0], [.9, 3.2, .9]);
  }
  a.add(spike(), [.72, .7, .64], [0, 4.4, -6.9], [-1.05, 0, 0], [1.6, 4.4, 1.6]); a.add(spike(), [.72, .7, .64], [0, 4.9, -5.2], [-.8, 0, 0], [1.1, 2.4, 1.1]);
  a.add(new THREE.TorusGeometry(1.42, .26, 10, 32), M, [0, 3.05, 6.0]); a.cyl(B, [0, 3.05, 5.7], 1.4, .6, [PI / 2, 0, 0], 28); for (let i = 0; i < 10; i++) { const t = i / 10 * PI * 2; a.cyl(D, [cos(t) * 1.44, 3.05 + sin(t) * 1.44, 6.24], .1, .16, [PI / 2, 0, 0], 6); }
  a.cyl(D, [0, 5.05, -.4], 1.55, .5, [0, 0, 0], 24, 1.35);
  g.add(new THREE.Mesh(a.build(), mat), new THREE.Mesh(l.build(), neon));
  const wh = new Kit(); for (const s of [-1, 1]) { wh.cyl(B, [s * 2.6, 0, 0], 1.12, 1.05, [0, 0, PI / 2], 22); wh.cyl(M, [s * 3.12, 0, 0], .62, .16, [0, 0, PI / 2], 14); for (let i = 0; i < 14; i++) { const t = i / 14 * PI * 2; wh.box(D, [s * 2.6, cos(t) * 1.12, sin(t) * 1.12], [1.1, .12, .2], [t, 0, 0]); } for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; wh.box(O, [s * 3.2, cos(t) * .36, sin(t) * .36], [.1, .42, .14], [t, 0, 0]); } }
  const wg = wh.build(), wheels = [4.2, .2, -4.1].map(z => { const m = new THREE.Mesh(wg, mat); m.position.set(0, 1.12, z); g.add(m); return m; });
  const tk = new Kit(); tk.box(M, [0, .55, 0], [2.4, 1.0, 2.6], [0, 0, 0], .35); tk.add(plate(), O, [0, 1.1, 0], [-PI / 2, 0, 0], [2, 2.2, .5]); for (const s of [-1, 1]) { tk.cyl(D, [s * .55, .6, 2.3], .2, 2.4, [PI / 2, 0, 0], 14); tk.cyl(M, [s * .55, .6, 3.4], .28, .5, [PI / 2, 0, 0], 14); }
  const gun = new THREE.Mesh(tk.build(), mat); gun.position.set(0, 5.2, -.4); g.add(gun); const core = coreMesh(1.15); core.position.set(0, 3.05, 5.75); g.add(core);
  return { g, gun, wheels, core, neon, doors: shutters(g, mat, 3.1, 2.9, 3.05, 6.45), slide: 1.9 };
}
export function shipModel() {
  const g = new THREE.Group(), a = new Kit(), l = new Kit(), mat = armor(), neon = glow(), D = [.13, .135, .16], M = [.4, .41, .46], O = [.72, .1, .04]; mat.envMapIntensity = 3; mat.emissive.set(0x140d12);
  a.add(grid(lo(30, 18), lo(28, 18), (u, v) => { const z = lerp(8.6, -15, u), t = v * PI * 2, k = sqrt(max(0, 1 - (u * 2 - 1) ** 6)) * (1 - .55 * u * u), c = cos(t), s = sin(t); return [c * 4.4 * k * (1 + .12 * abs(c)), s * (s > 0 ? 2.7 : 3.1) * k, z]; }, { ang: .6 }), D);
  a.box(M, [0, 2.7, 2.2], [3.6, 1.5, 6.4], [.05, 0, 0], .5); a.box(D, [0, 3.8, 2.8], [2.2, 1.2, 3], [0, 0, 0], .4); for (let i = 0; i < 4; i++) a.box(M, [0, 4.7 + i * .5, 3 + i * .1], [.16, .5, .16]); l.box([1, 4, 7], [0, 3.9, 1.25], [1.7, .28, .1]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { a.add(plate(), i % 2 ? M : O, [s * (3.9 - i * .25), 1.2, 5 - i * 2.8], [-.6, s * 1.15, 0], [2.4, 3.2, .8]); a.box(D, [s * (4.35 - i * .24), -.7, 5 - i * 2.8], [.5, .7, 1.5], [0, 0, 0], .1); l.box([8, 1.2, .3], [s * (4.65 - i * .24), -.7, 5 - i * 2.8], [.06, .16, 1.0]); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const k = i / 5; a.add(plate(), i % 2 ? D : M, [s * (5.2 + i * 1.9), .3 + k * 1.6, 1.2 + k * 4.2], [-PI / 2 + .12, 0, s * (-1.05 + k * .22)], [3.2 - k * .9, 7.4 - k * 2.6, 1.1]); }
    a.cyl(M, [s * 7.2, -.4, 3.6], 1.5, 6.4, [PI / 2, 0, 0], 24, 1.15); a.add(new THREE.TorusGeometry(1.5, .24, 8, 28), D, [s * 7.2, -.4, 6.8]); a.cyl(B, [s * 7.2, -.4, 6.7], 1.4, .3, [PI / 2, 0, 0], 24); l.add(new THREE.CircleGeometry(1.16, 24), [1.2, 4.6, 8], [s * 7.2, -.4, 6.9]); l.add(new THREE.TorusGeometry(1.62, .05, 6, 30), [8, 1.8, .4], [s * 7.2, -.4, 6.6]);
    a.add(spike(), M, [s * 14.6, 2.1, 5.8], [PI / 2, 0, s * -.3], [1, 4.4, 1]); l.add(new THREE.SphereGeometry(.24, 10, 8), s > 0 ? [.6, 9, 1.5] : [10, .5, .3], [s * 14.7, 2.2, 7.4]); a.add(spike(), O, [s * 1.7, 3.9, 6], [.7, 0, -s * .5], [.9, 3.6, .8]);
  }
  a.add(new THREE.TorusGeometry(2.15, .34, 10, 36), M, [0, .3, 8.1]); a.cyl(B, [0, .3, 7.7], 2.1, .8, [PI / 2, 0, 0], 30); a.box(M, [0, -3.1, 5.6], [2.2, 1.3, 3.6], [0, 0, 0], .4); a.cyl(D, [0, -3.2, 7.9], .62, 2.4, [PI / 2, 0, 0], 20); a.add(new THREE.TorusGeometry(.66, .16, 8, 22), O, [0, -3.2, 9.1]);
  g.add(new THREE.Mesh(a.build(), mat), new THREE.Mesh(l.build(), neon)); const core = coreMesh(1.75); core.position.set(0, .3, 7.6); g.add(core);
  return { g, core, neon, doors: shutters(g, mat, 4.6, 4.4, .3, 8.65), slide: 2.7, muzzle: new THREE.Vector3(0, -3.2, 9.4) };
}
export function rocketModel() {
  const a = new Kit(), l = new Kit(); a.cyl(M, [0, 0, 0], .3, 1.9, [PI / 2, 0, 0], 14); a.cyl(O, [0, 0, 1.35], .29, .8, [PI / 2, 0, 0], 14, .03); for (let i = 0; i < 4; i++) { const t = i * PI / 2 + .78; a.box(D, [cos(t) * .42, sin(t) * .42, -.7], [.5, .06, .6], [0, 0, t]); } l.add(new THREE.SphereGeometry(.26, 10, 8), [12, 4, .8], [0, 0, -1.05]); l.add(new THREE.TorusGeometry(.32, .035, 6, 18), [10, .8, .3], [0, 0, .7]);
  const g = new THREE.Group(); g.add(new THREE.Mesh(a.build(), armor()), new THREE.Mesh(l.build(), glow())); return g;
}
const add = (c, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o });
// Ba vệt vuốt cong, thuôn hai đầu
export function slashMesh() {
  const v = [], ix = []; for (let k = 0; k < 4; k++) { const r = 2.1 + k * .62, b = v.length / 3; for (let i = 0; i <= 18; i++) { const u = i / 18, t = -1.15 + u * 2.3, w = sin(u * PI) ** .8 * .15; for (const q of [-1, 1]) v.push(cos(t) * (r + q * w), sin(t) * (r + q * w), 0); if (i < 18) { const n = b + i * 2; ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, add([12, 5, 1.6])); m.frustumCulled = false; m.visible = false; return m;
}
export function waveMesh() { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 } }, vertexShader: 'varying float f;varying vec3 p;void main(){p=position;vec4 v=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(v.xyz),normalize(normalMatrix*position)));gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float f;varying vec3 p;uniform vec3 c;uniform float a;void main(){float k=pow(f,5.)+.05*step(.8,fract(p.y*14.));gl_FragColor=vec4(c*k*a,1.);}' })); m.visible = false; m.frustumCulled = false; return m; }
export function beamMesh() { const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(PI / 2).translate(0, 0, .5), m = new THREE.Group(); m.add(new THREE.Mesh(g, add([5, .5, .25], { opacity: .45 })), new THREE.Mesh(g, add([8, 3.4, 2.2]))); for (const c of m.children) c.frustumCulled = false; m.visible = false; return m; }
