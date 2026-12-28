// Trùm phố "Tê giác thép", trùm trời "Cú đêm thép", tên lửa, vệt vuốt, sóng gầm, tia laser
import * as THREE from 'three';
import { grid, Kit, detail, plate, spike, hull, sabre, feather, loft, tube, crease, tooth } from './geo.js';
import { lerp, lo } from './core.js';
const { sin, cos, PI, abs, max, sqrt } = Math, D = [.05, .052, .06], M = [.24, .25, .28], O = [.5, .075, .03], B = [.015, .015, .018];
export const armor = (o = {}) => detail(new THREE.MeshStandardMaterial({ metalness: .8, roughness: .36, vertexColors: true, envMapIntensity: 1.9 }), { sc: .6, amt: .5, panel: .5, tech: .5, ...o });
export const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true });
// Lõi năng lượng: mống mắt xoáy, màu và độ mở đổi theo trạng thái
export const coreMesh = r => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(9, 3, .5) }, t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 c;uniform float t;void main(){float r=length(p.xy)/${r.toFixed(2)},a=atan(p.y,p.x);float f=.5+.5*sin(a*9.+r*14.-t*7.);gl_FragColor=vec4(c*(.25+f*.6+smoothstep(.5,.0,r)*1.3),1.);}` }));
// Hai cánh giáp che lõi, trượt sang hai bên khi vỡ
function shutters(g, mat, w, h, y, z) { return [-1, 1].map(s => { const k = new Kit(); k.box(M, [s * w * .25, 0, 0], [w * .5, h, .34], [0, 0, 0], .08); for (let i = 0; i < 4; i++) k.box(i % 2 ? D : O, [s * w * .25, h * (.36 - i * .24), .2], [w * .42, h * .16, .16], [.3, 0, 0], .04); k.add(spike(), M, [s * w * .4, 0, .3], [PI / 2, 0, 0], [.5, 1.1, .5]); const m = new THREE.Mesh(k.build(), mat); m.position.set(0, y, z); g.add(m); m.s = s; return m; }); }
// Cửa lõi kiểu màn trập: mỗi bên bốn cánh đao xếp quanh lõi, mở thì xòe sang hai bên
function iris(g, mat, r, y, z, P) { return [-1, 1].map(s => { const k = new Kit(); for (let i = 0; i < 4; i++) { const t = (-67.5 + i * 45) * PI / 180, c = cos(t), n = sin(t); k.add(plate(), i % 2 ? P.M : P.A, [s * c * r * .56, n * r * .56, .1 + (i % 2) * .1], [-.12, 0, s * (t - PI / 2)], [r * .95, r * 1.12, .55]); k.add(spike(), P.M, [s * c * r * .98, n * r * .98, .22], [.5, 0, s * (t - PI / 2)], [r * .16, r * .5, r * .16]); } const m = new THREE.Mesh(k.build(), mat); m.position.set(0, y, z); g.add(m); m.s = s; return m; }); }
// ---------- Tê giác thép: chiến xa bọc giáp lưng gù, mông vạm vỡ, sừng kép ----------
export function rigModel() {
  const g = new THREE.Group(), a = new Kit(), l = new Kit(), mat = armor(), neon = glow(), D = [.085, .085, .09], M = [.42, .41, .39], A = [.23, .19, .14], T = [.74, .66, .5], E = [10, 4.4, .8]; mat.envMapIntensity = 2.2;
  a.add(loft([[-7.2, 3.3, .7, .6, .7], [-6.3, 3.5, 1.5, 1.2, 1.2], [-4.6, 3.6, 2.0, 1.7, 1.7], [-2.4, 3.4, 2.3, 2.1, 1.7], [.4, 3.3, 2.45, 2.5, 1.7], [3, 3.2, 2.5, 2.2, 1.7], [5, 3.1, 2.25, 1.7, 1.5], [6, 3.05, 1.7, 1.3, 1.3]], 30, 22, .78), D);
  // giáp lưng xếp lớp, gai dọc sống
  for (let i = 0; i < 6; i++) { const z = 4.6 - i * 1.75, h = 5.1 + sin((i + .6) / 6 * PI) * 1.05; a.add(hull(), i % 2 ? M : A, [0, h - .15, z], [-PI / 2 + .2, 0, 0], [3 - i * .12, 2.3, 1.1]); a.add(sabre(), M, [0, h + .75, z - .2], [.55, 0, 0], [.32, 1.7 - Math.abs(i - 2) * .16, .75]); l.box(E, [0, h + .45, z + .95], [2.6, .07, .08]); for (const s of [-1, 1]) { a.add(plate(), i % 2 ? A : M, [s * 2.05, h - 1.0, z], [-.5, s * 1.0, 0], [2.1, 2.5, 1]); l.box(E, [s * 1.55, h - .35, z + .6], [.07, .07, 1.4], [-.3, 0, -s * .7]); } }
  for (const s of [-1, 1]) {
    // hông, vai cuộn cơ
    for (const [z, k] of [[3.9, 1.12], [-4.1, 1]]) { a.add(loft([[-1.9 * k, 0, .3, .3, .3], [-1.1 * k, .15, .85, 1.05, .9], [.2, .2, 1.05, 1.35, 1], [1.2 * k, .05, .75, .95, .8], [1.8 * k, -.1, .25, .3, .3]], 14, 14), D, [s * 2.45, 2.55, z]); a.add(plate(), A, [s * 3.15, 3.15, z + .15], [-.1, s * 1.35, 0], [2.7 * k, 2.3, 1.3]); a.add(plate(), M, [s * 3.3, 2.35, z + .15], [.1, s * 1.45, 0], [2.0 * k, 1.5, 1]); a.add(hull(), M, [s * 3.5, 3.9, z], [0, 0, -s * 1.1], [2 * k, 1.6, .7]); l.box(E, [s * 3.3, 3.2, z], [.06, .06, 2.2 * k], [0, 0, -s * .5]); }
    a.add(plate(), M, [s * 2.7, 2.5, 0], [0, s * PI / 2, 0], [2.6, 2.4, .9]); l.box(E, [s * 2.98, 1.85, 0], [.06, .09, 3.6]);
    // ống xả đôi hai bên
    for (const [x, y, h] of [[1.95, 5.3, 2.5], [2.45, 4.9, 2.0]]) { a.add(tube([[s * x, y - 1.2, 3.6], [s * (x + .1), y, 3.9], [s * (x + .28), y + h * .5, 4.5]], () => .24, 10, 10), M); a.cyl(B, [s * (x + .3), y + h * .54, 4.56], .3, .3, [.8, 0, 0], 14); l.add(new THREE.CircleGeometry(.19, 12), [8, 2.2, .4], [s * (x + .32), y + h * .54 + .13, 4.7], [-.75, 0, 0]); }
    // đuôi xe: mắt đèn xếch, răng cản
    a.add(plate(), D, [s * 2.0, 3.3, 5.65], [-.15, s * .55, s * .3], [1.3, 2.7, .7]); a.add(plate(), A, [s * 2.35, 4.35, 5.35], [-.5, s * .6, s * .5], [1.2, 1.8, .7]); l.box(E, [s * 2.05, 3.98, 6.08], [1.0, .2, .1], [0, s * .5, s * .42], .3); l.box(E, [s * 2.2, 2.5, 6.05], [.12, .9, .1], [0, s * .5, -s * .25], .3); for (let i = 0; i < 3; i++) a.add(sabre(), M, [s * (.65 + i * .75), 1.25 + i * .12, 6.2 - i * .12], [2.5, 0, s * .2 * i], [.34, 1.3, .45]);
    // đầu: sừng cằm, tai, mắt
    a.add(sabre(), T, [s * .95, 2.75, -7.1], [-1.25, 0, -s * .3], [.55, 2.6, .7]); a.add(spike(), D, [s * 1.35, 4.9, -5.3], [-.35, 0, -s * .5], [.5, 1.5, .4]); l.box(E, [s * 1.25, 4.05, -6.2], [.5, .16, .3], [0, 0, s * .35]);
  }
  a.add(loft([[-5.4, 3.6, 1.9, 1.9, 1.6], [-7, 3.3, 2.1, 1.7, 1.7], [-8.6, 2.9, 1.7, 1.3, 1.5], [-9.8, 2.6, 1.2, 1, 1.2], [-10.4, 2.5, .5, .4, .5]], 18, 16, .75), D); a.add(hull(), A, [0, 4.75, -7.3], [-1.35, 0, 0], [3.2, 3.2, 1]); a.add(hull(), M, [0, 3.9, -9.4], [-1.1, 0, 0], [2.2, 1.8, .8]);
  for (const s of [-1, 1]) { a.box(D, [s * 1.35, 4.55, -8.1], [1.9, .45, .9], [-.2, s * .35, s * .45]); l.box([11, 4.6, .7], [s * 1.5, 4.12, -8.45], [1.0, .17, .14], [0, s * .35, s * .38]); a.add(plate(), M, [s * 1.9, 3.1, -8], [0, s * 1.3, 0], [1.6, 2.2, .7]); a.add(sabre(), M, [s * 1.7, 5.4, -6.2], [-.2, 0, -s * .5], [.55, 1.8, .6]); a.add(plate(), A, [s * 1.2, 2.1, -9.6], [.6, s * .5, 0], [1.4, 1.2, .6]); }
  a.add(sabre(), T, [0, 5.1, -10.2], [-.65, 0, 0], [1.5, 6.6, 2.4]); a.add(sabre(), T, [0, 4.9, -8.0], [-.45, 0, 0], [.8, 2.6, 1.2]); a.add(sabre(), T, [0, 5.35, -5.7], [-.5, 0, 0], [.75, 2.4, 1.1]); a.add(hull(), A, [0, 4.7, -5.6], [-1.05, 0, 0], [2.6, 2.6, .9]);
  // vành lõi
  a.add(new THREE.TorusGeometry(1.62, .3, 10, 36), M, [0, 3.05, 6.0]); a.add(new THREE.TorusGeometry(2.0, .16, 8, 36), D, [0, 3.05, 5.8]); a.cyl(B, [0, 3.05, 5.7], 1.5, .6, [PI / 2, 0, 0], 28); for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2; a.add(spike(), i % 2 ? M : A, [cos(t) * 2.0, 3.05 + sin(t) * 2.0, 6.05], [.75, 0, t - PI / 2], [.34, .95, .3]); } l.add(new THREE.TorusGeometry(1.86, .045, 5, 40), E, [0, 3.05, 6.08]);
  a.cyl(M, [0, 6.05, -.4], 1.35, .5, [0, 0, 0], 24, 1.1); g.add(new THREE.Mesh(a.build(), mat), new THREE.Mesh(l.build(), neon));
  // bốn chân bọc giáp thay bánh xe: đùi giáp tròn, cẳng chân, móng rộng
  const lk = new Kit(); lk.add(loft([[.8, 0, .95, .9, .9], [-.2, -.1, 1.15, 1.1, 1.1], [-1.3, -.15, .8, .8, .8], [-1.9, -.1, .55, .55, .55]], 12, 14, .9).rotateX(-PI / 2), D); lk.add(plate(), A, [0, -.4, .55], [.15, 0, 0], [2.2, 2.4, 1.1]); lk.add(plate(), M, [0, .35, .3], [-.3, 0, 0], [2.4, 1.6, 1]); lk.cyl(D, [0, -2.1, .1], .82, 1.3, [0, 0, 0], 12, .7); lk.cyl(M, [0, -2.75, .25], 1.0, .4, [0, 0, 0], 14, 1.05); for (let i = -1; i <= 1; i++) lk.add(sabre(), T, [i * .4, -2.75, .9], [1.9, 0, 0], [.26, .7, .3]); lk.box(E, [0, -.2, 1.0], [.07, 1.6, .07]);
  const lg = lk.build(), wheels = [], legs = [[-1, 3.7], [1, 3.7], [-1, -4], [1, -4]].map(([q, z], i) => { const m = new THREE.Mesh(lg, mat); m.position.set(q * 2.45, 2.75, z); m.ph = i === 0 || i === 3 ? 0 : PI; g.add(m); return m; });
  const tk = new Kit(); tk.add(loft([[-1.5, .5, .5, .3, .3], [-.8, .6, 1.15, .75, .5], [.6, .55, 1.1, .6, .5], [1.4, .5, .5, .3, .3]], 12, 14, .65), D); tk.add(hull(), A, [0, 1.15, -.1], [-PI / 2 + .1, 0, 0], [1.9, 2.3, .8]); for (const s of [-1, 1]) { tk.cyl(D, [s * .55, .6, 2.1], .2, 2.6, [PI / 2, 0, 0], 14); tk.cyl(M, [s * .55, .6, 1.5], .29, .7, [PI / 2, 0, 0], 14); tk.cyl(M, [s * .55, .6, 3.4], .3, .55, [PI / 2, 0, 0], 14); tk.add(spike(), M, [s * .95, 1.2, -.7], [-.9, 0, -s * .4], [.28, 1.3, .28]); }
  const gun = new THREE.Mesh(tk.build(), mat); gun.position.set(0, 6.15, -.4); g.add(gun); const core = coreMesh(1.25); core.position.set(0, 3.05, 5.75); g.add(core);
  return { g, gun, wheels, legs, core, neon, doors: iris(g, mat, 1.62, 3.05, 6.25, { M, A }), slide: 2 };
}
// ---------- Cú đêm thép: mặt cú quay về phía người chơi, mắt hổ phách, sải cánh lông thép ----------
export function shipModel() {
  const g = new THREE.Group(), a = new Kit(), l = new Kit(), mat = armor({ tc: [.5, 1.6, 3.6], tech: .22 }), neon = glow(), D = [.03, .032, .04], M = [.17, .18, .21], A = [.075, .08, .095], K = [.34, .22, .08], E = [1.1, 4.2, 9], Y = [7, .35, .05], RH = [9, 1.1, .1], wings = []; mat.envMapIntensity = 2.8; mat.emissive.set(0x020306);
  // thân bầu, ngực nhô
  a.add(loft([[-9.5, 1.4, .9, .8, .8], [-7, 1.2, 2.4, 2, 2], [-3, .8, 3.5, 2.8, 3], [1.5, .5, 3.9, 3.1, 3.4], [5, .6, 3.7, 3, 3.4], [7.2, .8, 3, 2.8, 3], [8.6, 1, 1.9, 2, 2]], 28, 22, .9), D);
  // đầu to, mặt phẳng hình đĩa
  a.add(loft([[5, 4.3, 2.4, 2.3, 2], [6.8, 4.4, 3.7, 3.1, 2.7], [8.9, 4.4, 3.95, 3.2, 2.8], [10.3, 4.3, 3.5, 2.8, 2.5], [10.9, 4.2, 2.6, 2.1, 1.9], [11.15, 4.2, .6, .5, .5]], 24, 24, .88), A);
  for (let i = -3; i <= 3; i++) for (let k = 0; k < 3; k++) { const t = i * .36 + k * .18, r = 3.3 - k * .2; a.add(plate(), (i + k) % 2 ? D : M, [sin(t) * r, 4.6 + cos(t) * r * .85, 8.2 - k * 1.6], [-PI / 2 + .35, 0, -t], [1.5, 2.2, .7]); }
  for (const s of [-1, 1]) {
    // đĩa mặt, viền, mắt, mày cau
    a.add(new THREE.SphereGeometry(1, 20, 14), [.02, .022, .026], [s * 1.7, 4.6, 10.55], [0, 0, 0], [1.85, 1.85, .5]); a.add(new THREE.TorusGeometry(1.85, .2, 8, 28), M, [s * 1.7, 4.6, 10.7]); for (let i = 0; i < 16; i++) { const t = i / 16 * PI * 2; if (s * cos(t) < -.35) continue; a.add(sabre(), i % 2 ? K : D, [s * 1.7 + cos(t) * 2.35, 4.6 + sin(t) * 2.35, 10.35], [0, 0, t - PI / 2], [.34, 1.2 + (i % 2) * .5, .4]); }
    l.add(new THREE.SphereGeometry(1, 20, 14), Y, [s * 1.7, 4.62, 10.9], [0, 0, 0], [1.02, 1.02, .4]); l.add(new THREE.TorusGeometry(1.3, .07, 5, 28), E, [s * 1.7, 4.62, 11.12]); a.add(new THREE.SphereGeometry(1, 14, 10), [.01, .01, .01], [s * 1.7, 4.6, 11.22], [0, 0, s * .2], [.17, .82, .14]); l.add(new THREE.TorusGeometry(.62, .06, 5, 24), [9, 1.2, .15], [s * 1.7, 4.6, 11.18]); a.add(sabre(), D, [s * 3.3, 4.2, 10.6], [-.2, 0, -s * 1.9], [.45, 1.8, .5]);
    a.box(D, [s * 1.65, 5.2, 11.4], [3.5, .95, .6], [-.2, 0, s * .5]); a.box(M, [s * 1.7, 5.68, 11.3], [3.6, .3, .6], [-.2, 0, s * .5]); l.box(RH, [s * 1.65, 4.73, 11.72], [2.9, .05, .05], [0, 0, s * .5]); a.add(sabre(), K, [s * 2.6, 6.55, 10.2], [-.3, 0, -s * 1.25], [.5, 2, .6]);
    // tai lông dựng
    a.add(sabre(), M, [s * 2.9, 8.3, 7.6], [-.8, 0, -s * .5], [1.15, 5.8, 1.2]); a.add(sabre(), K, [s * 2.2, 7.7, 6.8], [-.95, 0, -s * .3], [.7, 3.6, .9]); a.add(sabre(), D, [s * 3.4, 7.1, 7.9], [-.6, 0, -s * .95], [.6, 3, .8]); l.box(E, [s * 2.75, 7.5, 8.3], [.08, 2.6, .08], [-.75, 0, -s * .5]);
    // cánh: xương, lông phủ, lông bay dài vuốt về sau
    const wk = new Kit(), wl = new Kit();
    const bone = [[s * 3, 2.6, 3], [s * 8, 4.4, 1.4], [s * 13.5, 5.2, -1.2], [s * 21, 4.4, -5.2]]; wk.add(tube(bone, u => .9 - .65 * u, 24, 10), D); wl.add(tube(bone.map(p => [p[0], p[1] + .55, p[2] + .5]), u => .09 - .05 * u, 24, 5), E);
    // vuốt quặp ở khớp cổ tay cánh
    wk.add(sabre(), K, [s * 13.8, 6.4, -.2], [-1.1, 0, -s * .25], [.7, 3, .8]); wk.add(sabre(), M, [s * 14.6, 6, -.5], [-1.2, 0, -s * .7], [.5, 2.2, .6]); wl.add(new THREE.SphereGeometry(.45, 10, 8), RH, [s * 13.5, 5.3, -1.2]);
    for (let i = 0; i < 14; i++) { const u = i / 13, x = 3.6 + u * 16.8, y = 2.7 + sin(u * 2.1) * 2.1, z = 2.8 - u * 7.6, L = 5.6 + u * 5, f = .12 + u * 1.0, dx = s * sin(f), dz = -cos(f);
      // lưỡi lông thép: viền sáng chạy dọc, mũi nung đỏ
      wl.add(tube([[s * x + dx * .6, y + .05, z + dz * .6], [s * x + dx * L * .5 - dz * s * .5, y - .12, z + dz * L * .5 + dx * s * .5], [s * x + dx * L * .96, y - .25, z + dz * L * .96]], .055, 10, 4), E); wl.add(new THREE.ConeGeometry(.28, 1.5, 4), RH, [s * x + dx * (L + .2), y - .26, z + dz * (L + .2)], [-PI / 2, 0, -s * f]);
      if (i % 2) wk.add(spike(), M, [s * x, y + .55, z + .9], [PI / 2 - .2, 0, -s * .3], [.3, 1.5 + u, .3]);
      wk.add(feather(), i % 2 ? A : D, [s * x + dx * L * .48, y - .25, z + dz * L * .48], [-PI / 2, 0, -s * f], [2.3, L, 1]); wk.add(feather(), i % 3 ? M : K, [s * x + dx * 1.9, y + .12, z + dz * 1.9 + .4], [-PI / 2, 0, -s * (f * .85)], [1.8, 3.8, .9]); }
    for (let i = 0; i < 6; i++) { const u = i / 5; wk.add(plate(), i % 2 ? M : A, [s * (4.2 + u * 11), 3.6 + sin(u * 2.1) * 1.5, 2.2 - u * 4.6], [-PI / 2 + .25, 0, -s * (1.3 - u * .2)], [2.2 - u * .8, 2.8, 1]); wl.box(E, [s * (4.6 + u * 11), 4.35 + sin(u * 2.1) * 1.5, 2.9 - u * 4.6], [1.6, .06, .08], [0, -s * .45, 0]); }
    for (const [k, m] of [[wk, mat], [wl, neon]]) { const o = new THREE.Mesh(k.build().translate(-s * 3, -2.6, -3), m); o.position.set(s * 3, 2.6, 3); o.rotation.set(-.5, s * .12, s * .34); o.side = s; wings.push(o); g.add(o); }
    // động cơ dưới cánh: cửa hút phía trước, ống phụt phía sau
    a.add(loft([[1, 0, .7, .7, .7], [2.2, 0, 1.2, 1.2, 1.2], [5, 0, 1.3, 1.3, 1.3], [6.4, 0, 1.15, 1.15, 1.15]], 12, 18, 1), D, [s * 7.2, .3, 0]); a.add(new THREE.TorusGeometry(1.15, .18, 8, 24), M, [s * 7.2, .3, 6.4]); l.add(new THREE.CircleGeometry(.95, 20), [.5, .03, .01], [s * 7.2, .3, 6.3]); l.add(new THREE.TorusGeometry(.55, .06, 5, 20), RH, [s * 7.2, .3, 6.35]); for (let i = 0; i < 6; i++) a.box(D, [s * 7.2, .3, 6.38], [1.8, .1, .08], [0, 0, i * PI / 6]); for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2; a.add(sabre(), A, [s * 7.2 + cos(t) * 1.25, .3 + sin(t) * 1.25, 5.2], [PI / 2, t + PI / 2, 0], [.3, 1.4, .3]); }
    // chân, vuốt quặp
    a.cyl(D, [s * 2.2, -2.7, 4.4], .55, 2, [.35, 0, 0], 12, .75); for (let i = -1; i <= 1; i++) a.add(sabre(), K, [s * 2.2 + i * .6, -4.2, 5.5], [2.4, 0, i * .3], [.5, 2.8, .7]);
  }
  // ngực: giáp vảy, vành lõi
  for (let k = 0; k < 3; k++) for (let i = -2; i <= 2; i++) { const t = i * .42 + (k % 2) * .21; a.add(plate(), (i + k) % 2 ? A : D, [sin(t) * 3, -1.4 + k * 1.1 + cos(t) * .4, 6.6 + cos(t) * .9 - k * .3], [-.25, t, 0], [1.6, 1.8, .7]); }
  a.add(new THREE.TorusGeometry(2.3, .34, 10, 40), M, [0, -.2, 8.55]); a.cyl([.012, .012, .015], [0, -.2, 8.2], 2.15, .7, [PI / 2, 0, 0], 30); for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2; a.add(spike(), i % 2 ? M : K, [cos(t) * 2.75, -.2 + sin(t) * 2.75, 8.5], [.8, 0, t - PI / 2], [.36, 1.1, .34]); } l.add(new THREE.TorusGeometry(2.66, .06, 5, 44), E, [0, -.2, 8.75]);
  // mỏ quặp
  a.add(tooth(), M, [0, 3.3, 11.5], [PI * .82, 0, 0], [1.1, 2.9, 1.2]); l.box(RH, [0, 3.9, 12.05], [.06, 1.3, .06], [-.3, 0, 0]); a.add(hull(), M, [0, 5.2, 11], [-.2, 0, 0], [1, 1.4, .5]);
  // sống lưng, đuôi xòe
  for (let i = 0; i < 5; i++) a.add(sabre(), i % 2 ? M : K, [0, 4 - abs(i - 1.5) * .25, 3.6 - i * 2.5], [.9, 0, 0], [.34, 2.2, .9]);
  for (let i = -4; i <= 4; i++) a.add(feather(), i % 2 ? M : D, [i * .9, 1.6 - abs(i) * .15, -11.5 + abs(i) * .35], [-PI / 2 + .12, 0, i * .16], [1.6, 6.2, 1]);
  g.add(new THREE.Mesh(a.build(), mat), new THREE.Mesh(l.build(), neon)); const core = coreMesh(1.85); core.position.set(0, -.2, 8.1); g.add(core);
  return { g, core, neon, wings, doors: iris(g, mat, 2.3, -.2, 8.9, { M, A }), slide: 2.9, muzzle: new THREE.Vector3(0, 2.6, 12) };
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
