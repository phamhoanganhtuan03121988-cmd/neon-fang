import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NOISE, LITE, lo } from './core.js';
const { sin, cos, PI, abs, max, min, sqrt } = Math, flat = g => g.index ? g.toNonIndexed() : g;
export const crease = (g, a = .6) => toCreasedNormals(flat(g), a);
// Lưới từ hàm (u, v) -> [x, y, z]; pick(i, j) lọc ô
export function grid(nu, nv, fn, { flip = false, pick = null, ang = .6 } = {}) {
  const p = [], uv = [], P = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(fn(i / nu, j / nv, i, j));
  const at = (i, j) => { p.push(...P[i * (nv + 1) + j]); uv.push(i / nu, j / nv); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (pick && !pick(i, j)) continue; const q = flip ? [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]] : [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; q.forEach(a => at(...a)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return toCreasedNormals(g, ang);
}
// Gom nhiều khối thành một mesh có màu đỉnh
export class Kit {
  constructor() { this.l = []; }
  add(g, col = [1, 1, 1], pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1]) { g = flat(g).clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.clearGroups(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...sc))); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.l.push(g); return this; }
  box(col, pos, sz, rot, r = .08) { return this.add(rbox(r), col, pos, rot, sz); }
  cyl(col, pos, r, h, rot, n = 16, r2 = r) { if (LITE) n = Math.max(4, Math.ceil(n * .55)); return this.add(new THREE.CylinderGeometry(r2, r, h, n), col, pos, rot); }
  build() { return mergeGeometries(this.l); }
}
export const rbox = (r = .08, s = 2) => new RoundedBoxGeometry(1, 1, 1, lo(s, 1), r);
// ---------- Khuôn mảnh robot ----------
export function plate() { // giáp cong, có sống giữa, mép gấp và lòng dày
  const W = [.5, .8, .97, 1, .95, .84, .66, .42, .14], H = [.45, .75, .95, 1, 1, .95, .84, .66, .42], X = [-.5, -.46, -.33, -.3, -.09, -.05, .05, .09, .3, .33, .46, .5, .4, 0, -.4], Z = [-.04, .12, .27, .22, .36, .47, .47, .36, .22, .27, .12, -.04, -.1, .06, -.1];
  const n = X.length, body = grid(8, n, (u, v, i, j) => { const k = j % n; return [X[k] * W[i], -.5 + u, Z[k] * H[i] + (.5 - 2 * (u - .5) ** 2) * .06]; }, { ang: .42 });
  const cap = i => { const s = new THREE.Shape(); X.forEach((x, k) => s[k ? 'lineTo' : 'moveTo'](x * W[i], Z[k] * H[i])); return flat(new THREE.ShapeGeometry(s)); }; return mergeGeometries([body, cap(0).rotateX(0).translate(0, 0, 0)].map((g, q) => { if (q) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), -.5, p.getY(i)); g.computeVertexNormals(); } return g; }));
}
export function hull() { // tấm giáp khối: mặt phẳng lớn, vát cạnh, gờ viền, góc xén
  const U = [0, .02, .13, .16, .5, .8, .84, .98, 1], W = [.62, .7, .97, 1, 1, .9, .84, .54, .46], X = [-.5, -.47, -.31, -.27, .27, .31, .47, .5, .42, 0, -.42], Z = [-.22, .1, .42, .36, .36, .42, .1, -.22, -.26, .02, -.26], n = X.length;
  return grid(8, n, (u, v, i, j) => { const k = j % n, e = i === 0 || i === 8, r = i === 2 || i === 6 ? .04 : 0; return [X[k] * W[i], U[i] - .5, e ? -.16 + Z[k] * .2 : Z[k] + (k === 3 || k === 4 ? r : 0) + (.25 - (U[i] - .5) ** 2) * .5 - .06]; }, { ang: .3 });
}
export function shell() { // vỏ giáp cong hình khiên: sống giữa, viền gờ, chóp nhọn dần
  const X = [-.5, -.49, -.43, -.41, -.24, -.05, 0, .05, .24, .41, .43, .49, .5, .42, 0, -.42], n = X.length, w = u => u < .2 ? .7 + .3 * sin(u / .2 * PI / 2) : u < .5 ? 1 : 1 - .86 * ((u - .5) / .5) ** 1.8;
  return grid(16, n, (u, v, i, j) => { const k = j % n, x = X[k], q = 1 - (2 * x) ** 2, L = .42 * (1 - (2 * u - .9) ** 2), e = i === 0 ? .5 : 1; let z = k > 12 ? q * .3 - .12 : q * .4 + (abs(x) < .06 ? .04 + (x === 0) * .035 : 0) + (abs(x) > .42 && abs(x) < .495 ? .06 : 0); return [x * w(u), u - .5, z * e * (.35 + .65 * w(u)) + L - .22]; }, { ang: .42 });
}
export function sabre() { // lưỡi đao cong: mép sắc, sống dày, rãnh máu
  const n = 8, X = [0, .34, .5, .3, 0, -.3, -.5, -.34], Z = [.5, .2, -.1, -.38, -.46, -.38, -.1, .2]; return grid(14, n, (u, v, i, j) => { const k = j % n, w = u < .12 ? .7 + u * 2.5 : (1 - ((u - .12) / .88) ** 1.7), t = max(.015, w); return [X[k] * t * (1 - u * .4), u - .5, Z[k] * t * .62 + sin(u * PI * .92) * .42 - .2]; }, { ang: .35, flip: true });
}
export const spike = () => grid(8, 8, (u, v) => { const a = v * PI * 2, r = .5 * (1 - u) ** .75, s = 1 + .35 * abs(cos(a)); return [cos(a) * r * s * .75, u - .5, sin(a) * r + sin(u * PI) * .34 - .17]; }, { ang: .5, flip: true }); // gai cong lưỡi dao
export const tooth = () => grid(8, 10, (u, v) => { const a = v * PI * 2, r = .5 * sqrt(max(0, 1 - u ** 1.7)) * (u < .08 ? 1.15 : 1); return [cos(a) * r, u - .5, sin(a) * r + u * u * .55 - .1]; }, { ang: 1, flip: true });
export function feather() { // lông kim loại: sống giữa, phiến xẻ rãnh, đầu tròn
  const w = u => u < .1 ? .28 + u * 2 : u < .78 ? .48 : .48 * sqrt(max(0, 1 - ((u - .78) / .22) ** 2)); const vane = grid(18, 6, (u, v, i) => { const s = v * 2 - 1, c = abs(s) > .9 ? (i % 2 ? .93 : 1.03) : 1; return [s * w(u) * c, u - .5 - abs(s) * .05, .26 * (1 - s * s) + (abs(s) > .5 ? -.05 : 0) - u * u * .4]; }, { ang: .35 });
  const sh = grid(8, 6, (u, v) => { const a = v * PI * 2, r = .075 * (1 - u * .85); return [cos(a) * r, u * .96 - .5, sin(a) * r * 3.2 + .3 - u * u * .4]; }, { ang: 1, flip: true }); return mergeGeometries([vane, sh]);
}
export const piston = () => crease(new THREE.LatheGeometry([[.0, -.5], [.36, -.5], [.5, -.47], [.5, -.4], [.36, -.38], [.36, -.34], [.44, -.33], [.44, .02], [.5, .03], [.5, .09], [.4, .1], [.26, .11], [.26, .37], [.42, .38], [.5, .42], [.5, .47], [.36, .5], [0, .5]].map(a => new THREE.Vector2(...a)), lo(14, 8)), .7);
export function bellows() { const p = [new THREE.Vector2(0, -.5)]; const n = lo(18, 10); for (let i = 0; i <= n; i++) p.push(new THREE.Vector2(i % 2 ? .5 : .43, -.5 + i / n)); p.push(new THREE.Vector2(0, .5)); return crease(new THREE.LatheGeometry(p, lo(18, 9)), .5); }
export function pipe() { return crease(new THREE.LatheGeometry([[0, -.5], [.44, -.5], [.5, -.488], [.5, -.46], [.465, -.455], [.465, .455], [.5, .46], [.5, .488], [.44, .5], [.36, .5], [.36, .4], [0, .4]].map(a => new THREE.Vector2(...a)), lo(22, 10)), .7); }
export function gear() { const s = new THREE.Shape(), n = 18; for (let i = 0; i < n; i++) for (const [o, r] of [[0, .41], [.2, .5], [.5, .5], [.7, .41]]) { const a = (i + o) / n * PI * 2; s[i || o ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } for (let k = 0; k < 6; k++) { const h = new THREE.Path(); h.absarc(cos(k * PI / 3) * .25, sin(k * PI / 3) * .25, .075, 0, 6.3); s.holes.push(h); } return mergeGeometries([crease(new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelSize: .015, bevelThickness: .1, bevelSegments: 1, curveSegments: lo(7, 3) }).translate(0, 0, -.4)), crease(new THREE.CylinderGeometry(.13, .15, 1.5, 6).rotateX(PI / 2)), crease(new THREE.TorusGeometry(.34, .03, lo(6, 4), lo(30, 16)).scale(1, 1, 5))]).rotateY(PI / 2); }
export function fender() { return mergeGeometries([[.5, .43, 1], [.515, .465, .09], [.515, .465, -.09]].map(([a, b, w], i) => { const s = new THREE.Shape(); s.absarc(0, 0, a, -.15, PI + .15); s.absarc(0, 0, b, PI + .15, -.15, true); const d = i ? .1 : .94; return crease(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .008, bevelThickness: .03, bevelSegments: 1, curveSegments: lo(26, 12) }).translate(0, 0, i === 1 ? .37 : i === 2 ? -.47 : -.47)); })).rotateY(PI / 2); }
export function curved() { const s = new THREE.Shape(); s.absarc(0, 0, 1, 0, PI / 2); s.absarc(0, 0, .86, PI / 2, 0, true); return crease(new THREE.ExtrudeGeometry(s, { depth: .92, bevelEnabled: true, bevelSize: .02, bevelThickness: .04, bevelSegments: 1, curveSegments: lo(12, 6) }).translate(0, 0, -.46)); } // vỏ cong 1/4
export const rib = () => crease(new THREE.TorusGeometry(.5, .05, lo(8, 5), lo(36, 18), PI * 1.72), 1.2).rotateZ(PI * .64).applyMatrix4(new THREE.Matrix4().makeScale(.955, .955, 1.7));
export function wheel() {
  const L = (a, n) => crease(new THREE.LatheGeometry(a.map(([x, y]) => new THREE.Vector2(x, y)), n).rotateZ(PI / 2), .5), tyre = [L([[.3, -.46], [.33, -.5], [.44, -.5], [.475, -.44], [.485, -.38], [.485, -.13], [.465, -.12], [.465, -.06], [.485, -.05], [.485, .05], [.465, .06], [.465, .12], [.485, .13], [.485, .38], [.475, .44], [.44, .5], [.33, .5], [.3, .46]], lo(32, 18))], rim = [L([[.001, .3], [.05, .3], [.062, .27], [.062, .17], [.085, .16], [.085, .1], [.19, .08], [.215, .12], [.235, .3], [.27, .42], [.3, .47], [.318, .47], [.318, -.47], [.3, -.47], [.27, -.42], [.235, -.3], [.215, -.12], [.19, -.08], [.001, -.1]], lo(30, 16))];
  const nt = lo(30, 14); for (let i = 0; i < nt; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / nt * PI * 2; tyre.push(flat(new THREE.BoxGeometry(.24, .03, .062)).applyMatrix4(new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(s * .33, .488, 0)).multiply(new THREE.Matrix4().makeRotationY(s * .35)))); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; for (const s of [-1, 1]) rim.push(crease(new THREE.CylinderGeometry(.017, .02, .1, 6).rotateZ(PI / 2).translate(s * .13, sin(a) * .145, cos(a) * .145))); } return mergeGeometries([mergeGeometries(tyre), mergeGeometries(rim)], true);
}
// ---------- Vật liệu có chi tiết tự sinh (ố, xước, rãnh tấm) ----------
export function detail(m, { sc = 1, panel = 0, amt = .5, bump = 0, tech = 0, tc = [3.2, 1.35, .25], spots = 0 } = {}) {
  if (LITE) bump = 0;
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP,oN;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 oP,oN;${NOISE}\nfloat tri(vec3 p,vec3 n){n=abs(n);${lo('n/=n.x+n.y+n.z;return fbm(p.yz)*n.x+fbm(p.xz+7.)*n.y+fbm(p.xy+13.)*n.z;', 'return fbm(n.x>n.y&&n.x>n.z?p.yz:n.y>n.z?p.xz+7.:p.xy+13.);')}}`).replace('#include <map_fragment>', `#include <map_fragment>
    float dA=tri(oP*${(sc * 1.7).toFixed(3)},oN),dB=tri(oP*${(sc * 7).toFixed(3)}+3.,oN);diffuseColor.rgb*=1.+${amt.toFixed(2)}*((dA-.45)*2.2+(dB-.45)*1.2);
    ${panel ? `{vec2 pq=abs(oN.y)>.7?oP.xz:(abs(oN.x)>.7?oP.zy:oP.xy);pq*=${panel.toFixed(2)};float rw=floor(pq.y);vec2 pc=fract(vec2(pq.x+h11(rw)*.7,pq.y));vec2 pe=min(pc,1.-pc);vec2 fw=fwidth(pq)*1.2;float pl=max(1.-smoothstep(.015,.03+fw.x,pe.x),1.-smoothstep(.015,.03+fw.y,pe.y));diffuseColor.rgb*=(1.-.7*pl)*(.8+.4*h21(floor(vec2(pq.x+h11(rw)*.7,pq.y))));}` : ''}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${spots ? `{vec3 sp=oP*${spots.toFixed(2)},ip=floor(sp),fp=fract(sp);float b1=9.;vec3 cid=ip,dv=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 n=vec3(i,j,k),q=fract(sin(vec3(dot(ip+n,vec3(127.1,311.7,74.7)),dot(ip+n,vec3(269.5,183.3,246.1)),dot(ip+n,vec3(113.5,271.9,124.6))))*43758.5453),r=n+q*.7+.15-fp;float d=length(r);if(d<b1){b1=d;cid=ip+n;dv=r;}}float hh=h21(cid.xy+cid.z),sz=.23+.07*hh,ang=atan(dv.y,dv.x+dv.z*.7);float d=b1+.05*sin(ang*3.+hh*11.)+.035*sin(ang*5.+hh*3.);float lob=.5+.5*sin(ang*(3.+floor(hh*2.))+hh*20.);float th=.06+.05*lob;float ring=(1.-smoothstep(th*.55,th,abs(d-sz)))*smoothstep(.06,.2,lob),core=1.-smoothstep(sz-.08,sz-.04,d),dot2=1.-smoothstep(.1,.14,b1*(1.+.4*sin(ang*3.+hh*9.)));float isR=step(.3,h21(cid.yz+3.));diffuseColor.rgb*=isR>.5?mix(vec3(1.),vec3(.04,.03,.025),ring)*mix(vec3(1.),vec3(.74,.5,.32),core):mix(vec3(1.),vec3(.05,.04,.03),dot2);}` : ''}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(dA-.45)*.6,.05,1.);')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${tech ? `{vec3 an=abs(oN);vec2 pq=an.y>.6?oP.xz:(an.x>.6?oP.zy:oP.xy);pq*=${tech.toFixed(3)};float rw=floor(pq.y);vec2 qq=vec2(pq.x+h11(rw)*.7,pq.y),id=floor(qq),pc=fract(qq),pe=min(pc,1.-pc),fw=fwidth(pq);float lx=1.-smoothstep(0.,fw.x*1.4+.012,pe.x),ly=1.-smoothstep(0.,fw.y*1.4+.012,pe.y),sl=max(lx,ly);float on=step(.6,h21(id+3.1));totalEmissiveRadiance+=vec3(${tc.map(v => v.toFixed(2)).join(',')})*sl*on*(1.-smoothstep(.2,.9,an.y*an.y));}` : ''}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${bump ? `{float hB=(dA*2.+dB)*${bump.toFixed(2)};vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(hB)*r1+dFdy(hB)*r2);normal=normalize(abs(dt)*normal+gd);}` : ''}`); };
  m.customProgramCacheKey = () => ['dt', sc, panel, amt, bump, tech, tc, spots].join(); return m;
}

// Khối thon theo trục z. P: [z, y giữa, nửa rộng, cao lên, cao xuống]; k < 1 thì tiết diện vuông hơn
export function loft(P, nu = 16, nv = 12, k = .8, ang = .6) {
  const n = P.length - 1, q = v => Math.sign(v) * abs(v) ** k, at = (u, c) => { const x = u * n, i = min(n - 1, Math.floor(x)), t = x - i, a = P[max(0, i - 1)][c], b = P[i][c], d = P[i + 1][c], e = P[min(n, i + 2)][c]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); };
  return grid(lo(nu, Math.ceil(nu * .7)), lo(nv, Math.ceil(nv * .75)), (u, v) => { const a = v * PI * 2, s = sin(a); return [q(cos(a)) * max(.01, at(u, 2)), at(u, 1) + q(s) * max(.01, s > 0 ? at(u, 3) : at(u, 4)), at(u, 0)]; }, { ang, flip: P[n][0] > P[0][0] });
}
// Ống cong thuôn theo đường qua các điểm; r(u) là bán kính, f bẹt theo trục phụ
export function tube(pts, r, nu = 14, nv = 8, f = 1, ang = .8) {
  const c = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), N = lo(nu, Math.ceil(nu * .7)), F = c.computeFrenetFrames(N), M = Array.from({ length: N + 1 }, (_, i) => c.getPointAt(i / N));
  return grid(N, lo(nv, max(4, Math.ceil(nv * .7))), (u, v, i) => { const a = v * PI * 2, R = typeof r === 'function' ? r(u) : r * (1 - u * .92), x = cos(a) * R, y = sin(a) * R * f, n = F.normals[i], b = F.binormals[i], p = M[i]; return [p.x + n.x * x + b.x * y, p.y + n.y * x + b.y * y, p.z + n.z * x + b.z * y]; }, { ang, flip: true });
}
