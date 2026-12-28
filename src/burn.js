// Trùm gục: giáp cháy thành than từ những vệt hồng nhiệt, rồi rã ra thành tro bụi bay theo gió
import * as THREE from 'three';
import { R } from './core.js';
export const BURN = { u: { value: 0 }, o: { value: new THREE.Vector3() }, s: { value: .32 } };
const N3 = `float bh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float bf(vec3 p){return bn(p)*.55+bn(p*2.3+5.)*.3+bn(p*5.1+9.)*.15;}`;
const done = new WeakSet(), shaders = [];
function patch(m) {
  if (done.has(m)) return; done.add(m);
  if (m.isShaderMaterial) { shaders.push(m); return; }
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); Object.assign(s.uniforms, { uBurn: BURN.u, uBO: BURN.o, uBS: BURN.s });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bW;').replace('#include <project_vertex>', '#include <project_vertex>\nbW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 bW;uniform float uBurn,uBS;uniform vec3 uBO;${N3}`)
      .replace('void main() {', 'void main() {\nfloat bq=bf((bW-uBO)*uBS)-(bW.y-uBO.y)*.012;float bt=uBurn*1.3-.25;if(uBurn>0.&&bq<bt)discard;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
if(uBurn>0.){float ch=smoothstep(bt+.42,bt+.1,bq);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.05+vec3(.01,.009,.008),ch);
float e=smoothstep(bt+.045,bt,bq);float cr=smoothstep(.06,0.,abs(bn(bW*1.7)-.5))*ch*smoothstep(bt+.3,bt+.08,bq);
gl_FragColor.rgb+=vec3(5.,1.3,.22)*e*e+vec3(2.2,.5,.08)*cr*(.6+.4*sin(uBurn*40.+bW.y*3.));}`);
  };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|burn';
  m.needsUpdate = true;
}
// Đăng ký một hay nhiều hình trùm để có thể đốt
export function burnable(...roots) { for (const r of roots) r?.traverse?.(o => { if (o.material) for (const m of [].concat(o.material)) patch(m); }); }
// Trả hình về nguyên vẹn khi một trùm mới xuất hiện
export function unburn() { BURN.u.value = 0; for (const m of shaders) m.visible = true; }
// k: 0..1 tiến độ cháy. p: tâm trùm. size: bán kính. parts: hệ hạt để tung tro và than hồng
export function burnStep(k, p, size, parts, dt, vz = 0) {
  BURN.u.value = Math.min(1, Math.max(BURN.u.value, k)); BURN.o.value.set(p.x, p.y, p.z); BURN.s.value = 3.2 / Math.max(4, size);
  for (const m of shaders) m.visible = k < .35;
  if (k <= 0 || k >= 1) return; const n = Math.ceil(dt * 90 * Math.sin(k * Math.PI) + .2);
  for (let i = 0; i < n; i++) {
    const x = p.x + R(-size, size), y = p.y + R(-size * .5, size * .9), z = p.z + R(-size, size);
    // than hồng bay lên
    parts.add({ x, y, z, vx: R(-2, 2), vy: R(2, 7), vz: R(-2, 2) + vz, life: R(.8, 1.8), s0: R(.08, .2), s1: .02, r: 9, g: R(2, 3.5), b: .5, k: 1, drag: 1.2, grav: -1.5 });
    // tro xám cuộn lên rồi tan
    if (i % 2 === 0) parts.add({ x, y, z, vx: R(-1.5, 1.5), vy: R(1, 3.5), vz: R(-1.5, 1.5) + vz, life: R(1.6, 3), s0: size * R(.08, .16), s1: size * R(.3, .5), r: .09, g: .085, b: .08, a: .5, k: 0, drag: .8 });
  }
}
