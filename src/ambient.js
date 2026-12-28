// Không khí chiến trường: cột khói lửa từ những khu bị phá ở xa, đèn pha quân đội quét trời
import * as THREE from 'three';
import { U, NOISE, lo, rng } from './core.js';
const BB = `attribute float seed;varying vec2 v;varying float sd,fd;uniform vec3 uCam;
void main(){v=uv;sd=seed;vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float w=length(instanceMatrix[0].xyz),h=length(instanceMatrix[1].xyz);
vec3 f=c-uCam;f.y=0.;f=normalize(f);vec3 r=vec3(f.z,0.,-f.x);float sp=1.+position.y*1.6;vec3 p=c+r*position.x*w*sp+vec3(0.,position.y*h,0.);fd=length(c.xz-uCam.xz);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
// [có khói, màu lửa, có đèn pha, độ đậm khói]
const ST = { city: [1, [3, 1.1, .25], 1, 1], port: [1, [3, 1.1, .25], 1, .9], desert: [1, [3, 1.3, .35], 0, .7], canyon: [1, [4, 1.2, .2], 0, 1.1], fort: [1, [3.5, 1, .2], 1, 1], snow: [1, [2.5, 1, .3], 0, .6], storm: [0], cave: [0], sky: [0], sea: [0], boss: [0] };
export function ambient(scene) {
  const N = lo(12, 6), r = rng(5);
  const geo = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, .5, 0), seed = new THREE.InstancedBufferAttribute(new Float32Array(N).map(() => r() * 100), 1); geo.setAttribute('seed', seed);
  const smoke = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uCam: U.uCam, t: U.uTime, fc: { value: new THREE.Color() }, k: { value: 1 } }, vertexShader: BB,
    fragmentShader: `varying vec2 v;varying float sd,fd;uniform float t,k;uniform vec3 fc;${NOISE}
void main(){float y=v.y,x=(v.x-.5)*2.;float n=fbm(vec2(x*1.6+sd,y*3.2-t*.22+sd))*1.2,n2=fbm(vec2(x*3.+sd*2.,y*6.-t*.5));float w=.35+y*.55;float m=smoothstep(w,w*.3,abs(x+sin(y*3.+sd+t*.1)*.15*y))*smoothstep(1.,.55,y)*smoothstep(0.,.06,y);float a=m*smoothstep(.25,.75,n*.8+n2*.35)*1.1*k;
vec3 col=mix(vec3(.07,.06,.055),vec3(.2,.17,.15),n2);col+=fc*.12*pow(max(0.,1.-y),1.5)*n;col+=fc*pow(max(0.,1.-y*3.2),2.)*(.6+.4*sin(t*9.+sd))*n;a*=smoothstep(2400.,1300.,fd)*smoothstep(40.,120.,fd);gl_FragColor=vec4(col,a);}` }), N);
  smoke.frustumCulled = false; smoke.renderOrder = -1;
  // ánh lửa sát chân cột khói
  const fire = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uCam: U.uCam, t: U.uTime, fc: smoke.material.uniforms.fc }, vertexShader: BB,
    fragmentShader: `varying vec2 v;varying float sd,fd;uniform float t;uniform vec3 fc;${NOISE}
void main(){float x=(v.x-.5)*2.,y=v.y;float n=fbm(vec2(x*3.+sd,y*4.-t*1.6));float m=smoothstep(.9,.1,abs(x))*smoothstep(1.,0.,y+n*.5)*smoothstep(2400.,1200.,fd);gl_FragColor=vec4(fc*m*(.5+.8*n),1.);}` }), N);
  fire.frustumCulled = false;
  // đèn pha: nón sáng mờ dần theo chiều dài
  const L = 5, cone = new THREE.CylinderGeometry(9, .8, 1, 20, 1, true).translate(0, .5, 0), beams = Array.from({ length: L }, (_, i) => { const m = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: .55 } },
    vertexShader: 'varying float y;varying vec3 n,vp;void main(){y=clamp(position.y,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);vp=p.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float y;varying vec3 n,vp;uniform float a;void main(){float e=pow(abs(dot(n,normalize(-vp))),1.5);gl_FragColor=vec4(vec3(.85,.9,1.)*a*e*pow(1.-y,1.6),1.);}' })); m.scale.set(1, 420, 1); m.frustumCulled = false; m.p = { x: (i % 2 ? 1 : -1) * (60 + r() * 120), z: -r() * 700, ph: r() * 6, sp: .2 + r() * .25 }; scene.add(m); return m; });
  const col = []; for (let i = 0; i < N; i++) col.push({ x: 0, z: 1e9, w: 30, h: 160 }); scene.add(smoke, fire);
  const M = new THREE.Matrix4(); let last = '';
  function place(c, cz, far) { const s = r() > .5 ? 1 : -1; c.x = r() < .45 ? s * (8 + r() * 45) : s * (75 + r() * 230); c.z = cz - (far ? 450 + r() * 800 : 1000 + r() * 250); c.w = 40 + r() * 40; c.h = 180 + r() * 200; }
  return {
    update(cam, st, t) {
      const o = ST[st] || [0], on = !!o[0] && cam.position.y < 300 && cam.position.y > -1, cz = cam.position.z; smoke.visible = fire.visible = on; for (const b of beams) b.visible = on && !!o[2];
      if (!on) return; if (st !== last) { last = st; smoke.material.uniforms.fc.value.setRGB(...o[1]); smoke.material.uniforms.k.value = o[3]; for (const c of col) place(c, cz, 1); }
      col.forEach((c, i) => { if (c.z > cz + 60 || c.z < cz - 1400) place(c, cz, 0); smoke.setMatrixAt(i, M.makeScale(c.w, c.h, 1).setPosition(c.x, -4, c.z)); fire.setMatrixAt(i, M.makeScale(c.w * .9, c.w * .55, 1).setPosition(c.x, -3, c.z + .5)); }); smoke.instanceMatrix.needsUpdate = fire.instanceMatrix.needsUpdate = true;
      for (const b of beams) { const p = b.p; let z = cz - ((((cz - p.z) % 800) + 800) % 800) - 150; b.position.set(p.x, 0, z); b.rotation.set(Math.sin(t * p.sp + p.ph) * .35, 0, Math.sign(p.x) * (.4 + Math.sin(t * p.sp * .7 + p.ph * 2) * .25)); }
    },
  };
}
