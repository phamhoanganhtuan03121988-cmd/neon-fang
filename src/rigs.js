// Trùm phố "Tê giác thép", trùm trời "Cú đêm thép", tên lửa, vệt vuốt, sóng gầm, tia laser
import * as THREE from 'three';
import { grid, Kit, detail, plate, spike, hull, sabre, feather, loft, tube, crease } from './geo.js';
import { lerp, lo } from './core.js';
const { sin, cos, PI, abs, max, sqrt } = Math, D = [.05, .052, .06], M = [.24, .25, .28], O = [.5, .075, .03], B = [.015, .015, .018];
export const armor = () => detail(new THREE.MeshStandardMaterial({ metalness: .8, roughness: .36, vertexColors: true, envMapIntensity: 1.9 }), { sc: .6, amt: .5 });
export const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true });
// Lõi năng lượng: mống mắt xoáy, màu và độ mở đổi theo trạng thái
export const coreMesh = r => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(9, 3, .5) }, t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 c;uniform float t;void main(){float r=length(p.xy)/${r.toFixed(2)},a=atan(p.y,p.x);float f=.5+.5*sin(a*9.+r*14.-t*7.);gl_FragColor=vec4(c*(.25+f*.6+smoothstep(.5,.0,r)*1.3),1.);}` }));
// Hai cánh giáp che lõi, trượt sang hai bên khi vỡ
function shutters(g, mat, w, h, y, z) { return [-1, 1].map(s => { const k = new Kit(); k.box(M, [s * w * .25, 0, 0], [w * .5, h, .34], [0, 0, 0], .08); for (let i = 0; i < 4; i++) k.box(i % 2 ? D : O, [s * w * .25, h * (.36 - i * .24), .2], [w * .42, h * .16, .16], [.3, 0, 0], .04); k.add(spike(), M, [s * w * .4, 0, .3], [PI / 2, 0, 0], [.5, 1.1, .5]); const m = new THREE.Mesh(k.build(), mat); m.position.set(0, y, z); g.add(m); m.s = s; return m; }); }
// Cửa lõi kiểu màn trập: mỗi bên bốn cánh đao xếp quanh lõi, mở thì xòe sang hai bên
function iris(g, mat, r, y, z, P) { return [-1, 1].map(s => { const k = new Kit(); for (let i = 0; i < 4; i++) { const t = (-67.5 + i * 45) * PI / 180, c = cos(t), n = sin(t); k.add(plate(), i % 2 ? P.M : P.A, [s * c * r * .56, n * r * .56, .1 + (i % 2) * .1], [-.12, 0, s * (t - PI / 2)], [r * .95, r * 1.12, .55]); k.add(spike(), P.M, [s * c * r * .98, n * r * .98, .22], [.5, 0, s * (t - PI / 2)], [r * .16, r * .5, r * .16]); } const m = new THREE.Mesh(k.build(), mat); m.position.set(0, y, z); g.add(m); m.s = s; return m; }); }
// ---------- Tê giác thép: chiến xa bọc giáp lưng gù, mông vạm vỡ, sừng kép ----------
export function rigModel() {
  const g = new THREE.Group(), a = new Kit(), l = new Kit(), mat = armor(), neon = glow(), D = [.055, .058, .068], M = [.3, .31, .35], A = [.36, .045, .026], T = [.7, .66, .56], E = [10, 1.7, .35]; mat.envMapIntensity = 2.2;
  a.add(loft([[-7.2, 3.3, .7, .6, .7], [-6.3, 3.5, 1.5, 1.2, 1.2], [-4.6, 3.6, 2.0, 1.7, 1.7], [-2.4, 3.4, 2.3, 2.1, 1.7], [.4, 3.3, 2.45, 2.5, 1.7], [3, 3.2, 2.5, 2.2, 1.7], [5, 3.1, 2.25, 1.7, 1.5], [6, 3.05, 1.7, 1.3, 1.3]], 30, 22, .78), D);
  // giáp lưng xếp lớp, gai dọc sống
  for (let i = 0; i < 6; i++) { const z = 4.6 - i * 1.75, h = 5.1 + sin((i + .6) / 6 * PI) * 1.05; a.add(hull(), i % 2 ? M : A, [0, h - .15, z], [-PI / 2 + .2, 0, 0], [3 - i * .12, 2.3, 1.1]); a.add(sabre(), M, [0, h + .75, z - .2], [.55, 0, 0], [.32, 1.7 - Math.abs(i - 2) * .16, .75]); l.box(E, [0, h + .3, z + .95], [.8, .07, .08]); for (const s of [-1, 1]) { a.add(plate(), i % 2 ? A : M, [s * 2.05, h - 1.0, z], [-.5, s * 1.0, 0], [2.1, 2.5, 1]); a.add(spike(), M, [s * 2.35, h - .1, z], [-.4, 0, -s * .85], [.36, 1.3, .4]); } }
  for (const s of [-1, 1]) {
    // hông, vai cuộn cơ
    for (const [z, k] of [[3.9, 1.12], [-4.1, 1]]) { a.add(loft([[-1.9 * k, 0, .3, .3, .3], [-1.1 * k, .15, .85, 1.05, .9], [.2, .2, 1.05, 1.35, 1], [1.2 * k, .05, .75, .95, .8], [1.8 * k, -.1, .25, .3, .3]], 14, 14), D, [s * 2.45, 2.55, z]); a.add(plate(), A, [s * 3.15, 3.15, z + .15], [-.1, s * 1.35, 0], [2.7 * k, 2.3, 1.3]); a.add(plate(), M, [s * 3.3, 2.35, z + .15], [.1, s * 1.45, 0], [2.0 * k, 1.5, 1]); for (const q of [-1, 0, 1]) a.add(spike(), M, [s * 3.55, 3.7 - Math.abs(q) * .3, z + q * .85], [q * .5, 0, -s * 1.15], [.38, 1.25, .38]); }
    a.add(plate(), M, [s * 2.7, 2.5, 0], [0, s * PI / 2, 0], [2.6, 2.4, .9]); l.box(E, [s * 2.98, 1.85, 0], [.06, .09, 3.6]);
    // ống xả đôi hai bên
    for (const [x, y, h] of [[1.95, 5.3, 2.5], [2.45, 4.9, 2.0]]) { a.add(tube([[s * x, y - 1.2, 3.6], [s * (x + .1), y, 3.9], [s * (x + .28), y + h * .5, 4.5]], () => .24, 10, 10), M); a.cyl(B, [s * (x + .3), y + h * .54, 4.56], .3, .3, [.8, 0, 0], 14); l.add(new THREE.CircleGeometry(.19, 12), [8, 2.2, .4], [s * (x + .32), y + h * .54 + .13, 4.7], [-.75, 0, 0]); }
    // đuôi xe: mắt đèn xếch, răng cản
    a.add(plate(), D, [s * 2.0, 3.3, 5.65], [-.15, s * .55, s * .3], [1.3, 2.7, .7]); a.add(plate(), A, [s * 2.35, 4.35, 5.35], [-.5, s * .6, s * .5], [1.2, 1.8, .7]); l.box(E, [s * 2.05, 3.98, 6.08], [1.0, .2, .1], [0, s * .5, s * .42], .3); l.box(E, [s * 2.2, 2.5, 6.05], [.12, .9, .1], [0, s * .5, -s * .25], .3); for (let i = 0; i < 3; i++) a.add(sabre(), M, [s * (.65 + i * .75), 1.25 + i * .12, 6.2 - i * .12], [2.5, 0, s * .2 * i], [.34, 1.3, .45]);
    // đầu: sừng cằm, tai, mắt
    a.add(sabre(), T, [s * .95, 2.75, -7.1], [-1.25, 0, -s * .3], [.55, 2.6, .7]); a.add(spike(), D, [s * 1.35, 4.9, -5.3], [-.35, 0, -s * .5], [.5, 1.5, .4]); l.box(E, [s * 1.25, 4.05, -6.2], [.5, .16, .3], [0, 0, s * .35]);
  }
  a.add(sabre(), T, [0, 5.15, -7.3], [-.75, 0, 0], [1.05, 4.6, 1.7]); a.add(sabre(), T, [0, 5.35, -5.7], [-.5, 0, 0], [.75, 2.4, 1.1]); a.add(hull(), A, [0, 4.7, -5.6], [-1.05, 0, 0], [2.6, 2.6, .9]);
  // vành lõi
  a.add(new THREE.TorusGeometry(1.62, .3, 10, 36), M, [0, 3.05, 6.0]); a.add(new THREE.TorusGeometry(2.0, .16, 8, 36), D, [0, 3.05, 5.8]); a.cyl(B, [0, 3.05, 5.7], 1.5, .6, [PI / 2, 0, 0], 28); for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2; a.add(spike(), i % 2 ? M : A, [cos(t) * 2.0, 3.05 + sin(t) * 2.0, 6.05], [.75, 0, t - PI / 2], [.34, .95, .3]); } l.add(new THREE.TorusGeometry(1.86, .045, 5, 40), E, [0, 3.05, 6.08]);
  a.cyl(M, [0, 6.05, -.4], 1.35, .5, [0, 0, 0], 24, 1.1); g.add(new THREE.Mesh(a.build(), mat), new THREE.Mesh(l.build(), neon));
  const wh = new Kit(); for (const s of [-1, 1]) { wh.add(new THREE.TorusGeometry(.82, .34, 8, 24).rotateY(PI / 2), B, [s * 2.65, 0, 0], [0, 0, 0], [1.7, 1, 1]); wh.cyl(M, [s * 3.05, 0, 0], .66, .22, [0, 0, PI / 2], 14, .5); for (let i = 0; i < 14; i++) { const t = i / 14 * PI * 2; wh.box(D, [s * 2.65, cos(t) * 1.13, sin(t) * 1.13], [1.05, .14, .24], [t, 0, 0]); } for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; wh.add(sabre(), A, [s * 3.24, cos(t) * .4, sin(t) * .4], [t, 0, 0], [.16, .7, .22]); } }
  const wg = wh.build(), wheels = [3.9, .1, -4.1].map(z => { const m = new THREE.Mesh(wg, mat); m.position.set(0, 1.14, z); g.add(m); return m; });
  const tk = new Kit(); tk.add(loft([[-1.5, .5, .5, .3, .3], [-.8, .6, 1.15, .75, .5], [.6, .55, 1.1, .6, .5], [1.4, .5, .5, .3, .3]], 12, 14, .65), D); tk.add(hull(), A, [0, 1.15, -.1], [-PI / 2 + .1, 0, 0], [1.9, 2.3, .8]); for (const s of [-1, 1]) { tk.cyl(D, [s * .55, .6, 2.1], .2, 2.6, [PI / 2, 0, 0], 14); tk.cyl(M, [s * .55, .6, 1.5], .29, .7, [PI / 2, 0, 0], 14); tk.cyl(M, [s * .55, .6, 3.4], .3, .55, [PI / 2, 0, 0], 14); tk.add(spike(), M, [s * .95, 1.2, -.7], [-.9, 0, -s * .4], [.28, 1.3, .28]); }
  const gun = new THREE.Mesh(tk.build(), mat); gun.position.set(0, 6.15, -.4); g.add(gun); const core = coreMesh(1.25); core.position.set(0, 3.05, 5.75); g.add(core);
  return { g, gun, wheels, core, neon, doors: iris(g, mat, 1.62, 3.05, 6.25, { M, A }), slide: 2 };
}
// ---------- Cú đêm thép: sải cánh nhiều lớp lông thép, đuôi xòe quạt ----------
export function shipModel() {
  const g = new THREE.Group(), a = new Kit(), l = new Kit(), mat = armor(), neon = glow(), D = [.1, .115, .15], M = [.44, .47, .54], A = [.07, .13, .27], K = [.6, .4, .16], E = [1.4, 5, 9]; mat.envMapIntensity = 3; mat.emissive.set(0x0b0f18);
  a.add(loft([[8.4, .3, 1.9, 1.7, 1.7], [6.8, .3, 2.8, 2.5, 2.6], [3.4, .2, 3.7, 3.0, 3.2], [-1, .3, 3.9, 2.9, 3.0], [-5, .7, 3.0, 2.3, 2.3], [-7.6, 1.3, 2.7, 2.2, 1.9], [-10, 1.5, 2.2, 1.8, 1.7], [-11.6, 1.2, .8, .7, .8]], 30, 24, .9), D);
  // lông giáp xếp vảy trên lưng và hai sườn
  for (let k = 0; k < 6; k++) for (let i = -3; i <= 3; i++) { const t = i * .42 + (k % 2) * .21, z = 6 - k * 2.3, r = 3.55 - Math.abs(k - 1.5) * .16; a.add(plate(), (i + k) % 3 ? (k % 2 ? A : M) : K, [sin(t) * r * 1.06, .35 + cos(t) * r * .84, z], [-PI / 2 + .24, 0, -t], [1.75, 2.9, .85]); }
  for (let i = 0; i < 5; i++) { a.add(sabre(), i % 2 ? M : K, [0, 4 - Math.abs(i - 1.5) * .22, 4.6 - i * 2.2], [.8, 0, 0], [.34, 2.3, .95]); }
  for (const s of [-1, 1]) {
    // cánh: xương cánh, ba lớp lông
    a.add(tube([[s * 3, 1, 0], [s * 7.5, 2.4, -2.2], [s * 13, 3.3, -.8], [s * 17.5, 3.4, 2.4]], u => .75 - .55 * u, 22, 10), D); for (let i = 0; i < 7; i++) { const u = i / 6; a.add(plate(), i % 2 ? M : A, [s * (4 + u * 12.4), 1.75 + sin(u * 2.2) * 1.75, -1 - sin(u * PI) * 1.5 + u * 2.4], [-PI / 2 + .3, 0, -s * (1.25 - u * .15)], [2.3 - u * .9, 3.2, 1.1]); }
    for (let i = 0; i < 11; i++) { const u = i / 10, x = 3.8 + u * 13.4, y = 1.2 + sin(u * 2.2) * 1.8, z = .4 - sin(u * PI) * 1.4 + u * 2.2, L = 7.2 - Math.abs(u - .55) * 3.4; a.add(feather(), i % 2 ? A : D, [s * (x + u * L * .36), y - .35, z + L * .42], [PI / 2 - .06, 0, -s * (.1 + u * .85)], [1.75, L, 1.1]); if (i < 10) a.add(feather(), i % 3 ? M : K, [s * (x + .4 + u * 1.2), y + .06, z + 1.7], [PI / 2 - .1, 0, -s * (.1 + u * .7)], [1.5, 3.7, 1]); }
    for (let i = 0; i < 4; i++) l.box(E, [s * (6 + i * 3), 1.95 + sin((i + 1) / 4 * 2.2) * 1.4, .35 - sin((i + 1) / 4 * PI) * 1.4 + i * .5], [1.8, .09, .12], [0, s * -.1, s * .12]);
    // động cơ treo dưới cánh
    a.add(loft([[-3.2, 0, .5, .5, .5], [-2, 0, 1.25, 1.25, 1.25], [.6, 0, 1.45, 1.45, 1.45], [2.8, 0, 1.15, 1.15, 1.15]], 14, 20, 1), D, [s * 7.2, -.6, 3.6]); for (let i = 0; i < 8; i++) { const t = i / 8 * PI * 2; a.add(sabre(), M, [s * 7.2 + cos(t) * 1.22, -.6 + sin(t) * 1.22, 6.5], [PI / 2, t + PI / 2, 0], [.5, 1.5, .4]); } a.add(new THREE.TorusGeometry(1.24, .2, 8, 28), M, [s * 7.2, -.6, 6.3]); l.add(new THREE.CircleGeometry(1.08, 24), [1.2, 4.6, 8], [s * 7.2, -.6, 6.45]); l.add(new THREE.TorusGeometry(1.5, .05, 5, 30), E, [s * 7.2, -.6, 4.2]);
    // đầu cú: tai lông, mắt, móng vuốt
    a.add(sabre(), M, [s * 1.7, 4.1, -8.6], [.5, 0, -s * .45], [.7, 3.4, .8]); l.add(new THREE.SphereGeometry(.55, 14, 10), [11, 6, .8], [s * 1.35, 1.9, -11.1]); for (let i = 0; i < 3; i++) a.add(sabre(), K, [s * (2 + i * .7), -3.6, 1.4 + i * .3], [2.7, 0, s * .15], [.36, 2.4, .6]); a.cyl(D, [s * 2.6, -2.7, 1.2], .5, 1.6, [.4, 0, 0], 12, .7);
  }
  // đuôi xòe
  for (let i = -4; i <= 4; i++) { a.add(feather(), i % 2 ? M : A, [i * 1.05, 2.5 - Math.abs(i) * .28, 9.4 - Math.abs(i) * .5], [PI / 2 - .42, 0, -i * .17], [1.7, 6, 1.1]); } a.add(sabre(), K, [0, .7, -12], [-2, 0, 0], [.8, 2, .9]);
  a.add(new THREE.TorusGeometry(2.3, .36, 10, 40), M, [0, .3, 8.1]); a.cyl(B, [0, .3, 7.7], 2.15, .8, [PI / 2, 0, 0], 30); for (let i = 0; i < 14; i++) { const t = i / 14 * PI * 2; a.add(spike(), i % 2 ? M : K, [cos(t) * 2.7, .3 + sin(t) * 2.7, 8.1], [.8, 0, t - PI / 2], [.42, 1.3, .4]); } l.add(new THREE.TorusGeometry(2.62, .06, 5, 44), [9, 1.6, .35], [0, .3, 8.3]);
  a.add(loft([[4, -3.2, .5, .5, .4], [5.4, -3.2, 1.1, .8, .7], [7.4, -3.2, .8, .7, .7]], 10, 14), A); a.cyl(D, [0, -3.2, 7.9], .62, 2.4, [PI / 2, 0, 0], 20); a.add(new THREE.TorusGeometry(.7, .18, 8, 22), M, [0, -3.2, 9.1]); l.add(new THREE.CircleGeometry(.5, 18), [9, 1.6, .4], [0, -3.2, 9.12]);
  g.add(new THREE.Mesh(a.build(), mat), new THREE.Mesh(l.build(), neon)); const core = coreMesh(1.85); core.position.set(0, .3, 7.6); g.add(core);
  return { g, core, neon, doors: iris(g, mat, 2.3, .3, 8.4, { M, A }), slide: 2.9, muzzle: new THREE.Vector3(0, -3.2, 9.4) };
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
