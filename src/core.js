import * as THREE from 'three';
// Điện thoại và máy tính bảng: tự chọn đồ họa nhẹ; Cài đặt > Đồ họa có thể ép (0 tự động, 1 nhẹ, 2 đầy đủ)
const UA = navigator.userAgent;
export const MOBILE = matchMedia('(hover:none) and (pointer:coarse)').matches || /Android|iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
export const GFX = (() => { try { return JSON.parse(localStorage.getItem('tmbh_cfg'))?.gfx || 0; } catch { return 0; } })();
// Điện thoại luôn chạy bản nhẹ: ép bản đầy đủ thì iPhone chỉ còn 7-10 khung/giây
export const LITE = MOBILE || GFX === 1;
// Mức giảm tải lúc đang chơi (chỉ bản nhẹ): r độ nét, p mật độ hạt, f số khung giữa hai lần vẽ phản chiếu
export const LV = [{ r: 1, p: .6, f: 2 }, { r: .88, p: .45, f: 3 }, { r: .76, p: .32, f: 4 }, { r: .64, p: .22, f: 6 }, { r: .52, p: .15, f: 8 }], lv = { i: 0 };
export const lo = (full, lite) => LITE ? lite : full;
// Uniform dùng chung cho mọi shader tự viết
export const U = {
  uTime: { value: 0 },
  uFogCol: { value: new THREE.Color(0x0b0d1c) },
  uFogDen: { value: 0.0022 },
  uWater: { value: 0 },
  uCam: { value: new THREE.Vector3() },
  uPl: { value: new THREE.Vector3() },
  uHead: { value: 1 },
  uShift: { value: 0 }, // bù hoa văn khi đấu trường trùm nối vòng
  uFlash: { value: 0 }, // chớp sét
  uSkyA: { value: new THREE.Color(.034, .046, .085) }, uSkyB: { value: new THREE.Color(.007, .014, .042) }, uSkyC: { value: new THREE.Color(.06, .036, .026) },
  uRefl: { value: null },
  uReflM: { value: new THREE.Matrix4() },
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h23(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${lo(4, 3)};i++){s+=a*vn(p);p=p*2.03+17.3;a*=.5;}return s${lo('', '*1.07')};}
`;
export const FOG = `
uniform vec3 uFogCol;uniform float uFogDen;uniform vec3 uCam;uniform float uTime;
vec3 fogIt(vec3 c,vec3 wp){float d=length(wp-uCam)*uFogDen;return mix(uFogCol,c,exp(-d*d));}
`;
// Gom nhiều hình hộp / tấm phẳng vào một mesh
export class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; }
  quad(a, b, c, d, n, col = [1, 1, 1], uv = [0, 0, 1, 1]) {
    this.p.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) { this.n.push(...n); this.c.push(...col); }
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.i.push(this.v, this.v + 1, this.v + 2, this.v, this.v + 2, this.v + 3); this.v += 4;
  }
  box(x, y, z, w, h, d, col = [1, 1, 1]) {
    const X = x + w / 2, Y = y + h / 2, Z = z + d / 2, a = x - w / 2, b = y - h / 2, c = z - d / 2;
    this.quad([a, b, Z], [X, b, Z], [X, Y, Z], [a, Y, Z], [0, 0, 1], col);
    this.quad([X, b, c], [a, b, c], [a, Y, c], [X, Y, c], [0, 0, -1], col);
    this.quad([X, b, Z], [X, b, c], [X, Y, c], [X, Y, Z], [1, 0, 0], col);
    this.quad([a, b, c], [a, b, Z], [a, Y, Z], [a, Y, c], [-1, 0, 0], col);
    this.quad([a, Y, Z], [X, Y, Z], [X, Y, c], [a, Y, c], [0, 1, 0], col);
    this.quad([a, b, c], [X, b, c], [X, b, Z], [a, b, Z], [0, -1, 0], col);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); return g;
  }
}
