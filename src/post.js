import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U, NOISE, LITE, lo } from './core.js';
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const mat = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
export class Post {
  constructor(renderer) {
    this.r = renderer; this.q = new FullScreenQuad();
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    // Bản nhẹ: ảnh HDR 32 bit thay vì 64, không cần bản sao độ sâu, bỏ lượt nhòe chuyển động
    if (LITE && renderer.extensions.has('EXT_color_buffer_float')) Object.assign(o, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat });
    this.scene = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples: lo(4, 2) });
    if (!LITE) this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.blur = LITE ? this.scene : new THREE.WebGLRenderTarget(4, 4, o);
    this.mips = Array.from({ length: lo(6, 5) }, () => new THREE.WebGLRenderTarget(4, 4, o));
    this.ups = Array.from({ length: lo(5, 4) }, () => new THREE.WebGLRenderTarget(4, 4, o));
    this.refl = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    U.uRefl.value = this.refl.texture;
    this.prev = new THREE.Matrix4(); this.cut = true;
    // Nhòe chuyển động theo camera, chừa con robot (alpha = 0) ra cho nét
    this.mBlur = mat({ t: { value: this.scene.texture }, d: { value: this.scene.depthTexture }, inv: { value: new THREE.Matrix4() }, prev: { value: new THREE.Matrix4() }, k: { value: .5 } }, `
      varying vec2 vUv;uniform sampler2D t,d;uniform mat4 inv,prev;uniform float k;${NOISE}
      void main(){vec4 c=texture2D(t,vUv);float z=texture2D(d,vUv).x;
       vec4 w=inv*vec4(vec3(vUv,z)*2.-1.,1.);w/=w.w;vec4 p=prev*w;vec2 v=(vUv-(p.xy/p.w*.5+.5))*k;
       if(p.w<=0.)v=vec2(0.);float l=length(v);v*=min(l,.035)/max(l,1e-5)*c.a;
       vec3 s=c.rgb;float n=1.;float j=h21(gl_FragCoord.xy)-.5;
       if(l>.0008)for(int i=0;i<${lo(9, 4)};i++){vec4 q=texture2D(t,vUv+v*((float(i)+j)/${lo('8.', '3.')}-.5)*2.);float w2=step(.5,q.a);s+=min(q.rgb,vec3(12.))*w2;n+=w2;}
       s/=n; if(!(s.x<1e4&&s.y<1e4&&s.z<1e4&&s.x>=0.&&s.y>=0.&&s.z>=0.))s=vec3(0.);
       gl_FragColor=vec4(s,1.);}`);
    this.mDown = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, `
      varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float th;
      void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);s+=min(texture2D(t,vUv+vec2(x,y)*px).rgb,vec3(20.))*w;}
       s/=16.;if(!(s.x<1e4&&s.y<1e4&&s.z<1e4))s=vec3(0.);if(th>0.){float b=max(s.r,max(s.g,s.b));s*=smoothstep(th*.6,th*1.8,b);}gl_FragColor=vec4(s,1.);}`);
    this.mUp = mat({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, `
      varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px;
      void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);s+=texture2D(t,vUv+vec2(x,y)*px).rgb*w;}
       gl_FragColor=vec4(texture2D(b,vUv).rgb+s/16.*.85,1.);}`);
    this.mFin = mat({ t: { value: this.blur.texture }, b: { value: this.ups[0].texture }, uTime: U.uTime, uWater: U.uWater, ab: { value: 0 }, hurt: { value: 0 }, flash: { value: 0 }, sw: { value: new THREE.Vector4(.5, .5, 0, 0) }, asp: { value: 1.77 }, punch: { value: 0 }, fade: { value: 0 }, expo: { value: 1.15 } }, `
      varying vec2 vUv;uniform sampler2D t,b;uniform float uTime,uWater,ab,hurt,flash,fade,expo,asp,punch;uniform vec4 sw;${NOISE}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 p=vUv-.5,u=vUv;float r2=dot(p,p);
       u+=uWater*.0022*vec2(sin(vUv.y*24.+uTime*2.1),cos(vUv.x*20.+uTime*1.7));
       vec2 sd=(vUv-sw.xy)*vec2(asp,1.);float sl=length(sd),sg=(sl-sw.z)/(.03+sw.z*.16),sb=exp(-sg*sg)*sw.w;u-=sd/max(sl,1e-3)*vec2(1./asp,1.)*sb;
       vec2 o=p*r2*(.002+ab*.016)+p*sb*.25;
       vec3 c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);
       if(punch>.004){vec3 q=c;float j=h21(gl_FragCoord.xy+7.);for(int i=1;i<8;i++)q+=min(texture2D(t,u+(sw.xy-u)*punch*(float(i)+j-.5)/8.*smoothstep(.08,.55,sl)).rgb,vec3(14.));c=q/8.;}
       c+=texture2D(b,u).rgb*${lo('.13', '.15')};c+=c*sb*6.;c*=expo*(1.-r2*.8);
       c+=flash*vec3(1.,.8,.6);c=aces(c*.82);
       c=mix(c,c*c*(3.-2.*c),.25);
       c=mix(c,vec3(.75,.03,.02),hurt*smoothstep(.12,.5,r2));
       c=pow(c,vec3(1./2.2));c+=(h21(gl_FragCoord.xy+fract(uTime)*311.)-.5)*.012;
       gl_FragColor=vec4(c*(1.-fade),1.);}`);
    this.virt = new THREE.PerspectiveCamera();
  }
  size(w, h) {
    this.w = w; this.h = h; this.scene.setSize(w, h); if (!LITE) this.blur.setSize(w, h);
    this.refl.setSize(w >> lo(1, 2), h >> lo(1, 2)); let a = w >> lo(1, 2), b = h >> lo(1, 2);
    this.mips.forEach((m, i) => { m.setSize(Math.max(2, a), Math.max(2, b)); if (this.ups[i]) this.ups[i].setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; });
    this.mFin.uniforms.asp.value = w / h; this.cut = true;
  }
  pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.q.render(this.r); }
  // Ảnh phản chiếu qua mặt phẳng y = 0 (đường ướt, mặt biển)
  reflect(scene, cam, hide) {
    const v = this.virt, p = cam.getWorldPosition(new THREE.Vector3()), q = cam.getWorldQuaternion(new THREE.Quaternion());
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    v.position.set(p.x, -p.y, p.z); v.up.set(up.x, -up.y, up.z);
    v.lookAt(p.x + dir.x, -(p.y + dir.y), p.z + dir.z); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    v.projectionMatrix.copy(cam.projectionMatrix);
    U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0).applyMatrix4(v.matrixWorldInverse), P = v.projectionMatrix, e = P.elements;
    const c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const s = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(s)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
    const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(scene, v);
    this.r.shadowMap.autoUpdate = sh; hide.forEach((o, i) => o.visible = vis[i]);
  }
  render(scene, cam, blurK) {
    const r = this.r; r.setRenderTarget(this.scene); r.clear(); r.render(scene, cam);
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.cut) { this.prev.copy(vp); this.cut = false; }
    const B = this.mBlur.uniforms; B.inv.value.copy(vp).invert(); B.prev.value.copy(this.prev); B.k.value = blurK; this.prev.copy(vp);
    if (!LITE) this.pass(this.mBlur, this.blur);
    let src = this.blur; const D = this.mDown.uniforms;
    this.mips.forEach((m, i) => { D.t.value = src.texture; { const k = LITE && !i ? 1.6 : 1; D.px.value.set(k / src.width, k / src.height); } D.th.value = i ? 0 : .95; this.pass(this.mDown, m); src = m; });
    const P = this.mUp.uniforms;
    for (let i = this.ups.length - 1; i >= 0; i--) { P.t.value = src.texture; P.b.value = this.mips[i].texture; P.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.ups[i]); src = this.ups[i]; }
    this.pass(this.mFin, null);
  }
}
