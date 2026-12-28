import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carSet } from './props.js';
import { detail, grid, Kit, crease } from './geo.js';
import { U, NOISE, FOG, Batch, rng, R, LITE, lo } from './core.js';
const isLand = s => ['port', 'desert', 'canyon', 'cave', 'storm', 'snow', 'fort', 'hall'].includes(s);
export const Z = { cityEnd: -3000, skyEnd: -5900, seaStart: -5750 };
const ROW = 12, FRONT = 19;
// ---------- Bảng hiệu (atlas vẽ bằng canvas) ----------
const VERT = ['KARAOKE', 'KHÁCH SẠN', 'PHỞ', 'CÀ PHÊ', 'FASHION', 'NHÀ HÀNG', 'SPA', 'HOTEL', 'BÚN BÒ', 'BAR', 'TIỆM VÀNG', 'CINEMA', 'TRÀ SỮA', 'GYM', 'BOOKS', 'LẨU'];
const SHOP = ['CÀ PHÊ SÀI GÒN', 'THỜI TRANG', 'KÍNH MẮT', 'BÁNH MÌ 24H', 'TIỆM TRÀ', 'NHÀ SÁCH', 'ĐIỆN MÁY', 'SKY CINEMA', 'HOA TƯƠI', 'PHỞ GIA TRUYỀN', 'ĐỒNG HỒ', 'NHÀ THUỐC', 'TRANG SỨC', 'GIÀY DÉP', 'SIÊU THỊ', 'ÂM NHẠC', 'CƠM TẤM', 'MỸ PHẨM', 'XE MÁY', 'TIỆM BÁNH', 'NỘI THẤT', 'ẢNH CƯỚI', 'ĐỒ CHƠI', 'HẢI SẢN'];
const BILL = ['GIẢM TỚI|50%', 'NEW|COLLECTION', 'ĐÊM HỘI|ÁNH SÁNG', 'SIÊU SALE|CUỐI NĂM'];
function atlas(aniso) {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const cols = ['#ffd6a0', '#8fd0e0', '#ffbf80', '#f2e9d8', '#7fbfd2', '#ffb08a', '#f2e9d8', '#ffcd8c'], F = '"Saira Condensed","Arial Narrow",sans-serif';
  VERT.forEach((t, i) => {
    const x = i * 128, k = cols[i % 8], inv = false; g.fillStyle = inv ? k : '#0c0b12'; g.fillRect(x, 0, 128, 512); g.strokeStyle = inv ? '#fff' : k; g.lineWidth = 4; g.strokeRect(x + 9, 9, 110, 494);
    g.fillStyle = inv ? '#120a10' : k; const ch = [...t.replace(' ', '')], s = Math.min(96, 460 / ch.length); g.font = `700 ${s}px ${F}`; ch.forEach((q, j) => g.fillText(q, x + 64, 256 + (j - (ch.length - 1) / 2) * s * 1.0 + s * .06));
  });
  SHOP.forEach((t, i) => {
    const x = (i % 4) * 512, y = 512 + (i >> 2) * 128, k = cols[(i * 5 + 2) % 8], m = i % 4; g.fillStyle = ['#141a26', '#1b191d', '#16202a', '#211b1a'][m]; g.fillRect(x, y, 512, 128);
    g.fillStyle = k; let s = 78; do { g.font = `700 ${s}px ${F}`; s -= 3; } while (g.measureText(t).width > 470); g.fillText(t, x + 256, y + 68);
  });
  BILL.forEach((t, i) => {
    const x = (i % 2) * 1024, y = 1280 + (i >> 1) * 384; g.clearRect(x, y, 1024, 384); g.fillStyle = '#fff'; const [a, b] = t.split('|'); g.textAlign = 'left';
    let s = 170; do { g.font = `800 ${s}px ${F}`; s -= 4; } while (Math.max(g.measureText(a).width, g.measureText(b).width) > 920); g.fillText(a, x + 50, y + 115); g.fillText(b, x + 50, y + 275); g.textAlign = 'center';
  });
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = aniso; T.premultiplyAlpha = false; return T;
}
const uvV = i => [i / 16, .75, (i + 1) / 16, 1], uvS = i => { const x = (i % 4) / 4, y = 1 - (512 + (i >> 2) * 128) / 2048; return [x, y - 1 / 16, x + .25, y]; }, uvB = i => { const x = (i % 2) / 2, y = 1 - (1280 + (i >> 1) * 384) / 2048; return [x, y - .1875, x + .5, y]; };
// ---------- Vật liệu nhà: phòng 3D giả bên trong kính ----------
function buildingMat(shop, cyl) {
  const m = new THREE.MeshStandardMaterial({ color: shop ? 0x15161c : 0x0c0e15, roughness: .32, metalness: .55, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; s.uniforms.uShift = U.uShift;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bW,bN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 bm=modelMatrix;
      #ifdef USE_INSTANCING
      bm=modelMatrix*instanceMatrix;
      #endif
      bW=(bm*vec4(position,1.)).xyz;bN=normalize(mat3(bm)*normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 bW,bN;uniform float uTime,uShift;${NOISE}
     float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return step(max(d.x,d.y),0.);}
     float man(vec2 p,float x,float H,float r){p.x-=x;float b=step(length((p-vec2(0.,H*.92))*vec2(1.25,1.)),H*.075);float w=mix(.13,.24,smoothstep(H*.35,H*.78,p.y))*(1.-smoothstep(H*.76,H*.86,p.y)*.75);b=max(b,step(abs(p.x),w*(.9+.1*r))*step(H*.42,p.y)*step(p.y,H*.85));b=max(b,step(abs(abs(p.x)-.085),.065)*step(p.y,H*.44));return b;}
     vec3 room(vec2 uv,vec3 d,vec3 S,vec3 tint,float sd){vec2 id=floor(uv/S.xy);vec3 p=vec3(fract(uv/S.xy)*S.xy,0.);float ty=floor(h21(id*1.3+sd)*4.);vec3 rc=h23(id+sd*3.);
      vec3 inv=1./(abs(d)+1e-4);vec3 t=vec3((d.x>0.?S.x-p.x:p.x)*inv.x,(d.y>0.?S.y-p.y:p.y)*inv.y,S.z*inv.z);
      float m=min(t.x,min(t.y,t.z));vec3 h=p+d*m;float dep=1.-.45*h.z/S.z;vec3 c;vec3 wl=mix(vec3(.62,.56,.5),.35+.45*rc,.35);float ao=smoothstep(0.,.7,h.y)*.35+.65;
      if(m==t.y){vec2 g=h.xz;if(d.y>0.){float sp=smoothstep(.17,.13,length(fract(g/vec2(1.5,1.6))*vec2(1.5,1.6)-vec2(.75,.8)));c=tint*(.4+6.*sp);}else{float pl=step(.02,fract(g.x*2.2));float n=h21(floor(vec2(g.x*2.2,g.y*.7+floor(g.x*2.2)*.37)));c=tint*vec3(.44,.28,.17)*(.65+.4*n)*(.6+.4*pl);float sp=length(fract(g/vec2(1.5,1.6))*vec2(1.5,1.6)-vec2(.75,.8));c+=tint*.3*exp(-sp*sp*5.);}}
      else if(m==t.z){c=tint*wl*ao*(.55+.6*exp(-abs(h.y-S.y*.86)*1.3));vec2 q=h.xy;float X=S.x;
       if(ty<1.){vec2 b=vec2(q.x*9.,q.y*2.1);float r=h21(floor(b)+id*5.);float bk=step(fract(b.y),.5+.35*r)*step(.12,fract(b.x))*bx(q,vec2(X*.5,1.55),vec2(X*.42,1.35));float sh=bx(q,vec2(X*.5,1.55),vec2(X*.44,1.42));c=mix(c,tint*vec3(.2,.12,.07),sh);c=mix(c,tint*mix(vec3(.5),h23(floor(b)+id),.55)*.75,bk);}
       else if(ty<2.){for(int k=0;k<2;k++){float yy=1.25+float(k)*1.35;float gx=q.x*5.5;float r=h21(vec2(floor(gx),float(k))+id*7.);float g=step(abs(fract(gx)-.5),.36+.1*r)*step(yy-.55-.4*r,q.y)*step(q.y,yy+.28-.5*abs(fract(gx)-.5)*.5)*step(.35,q.x)*step(q.x,X-.35);c=mix(c,tint*mix(vec3(.4),h23(vec2(floor(gx),float(k)+3.)+id),.5)*(.6+.4*sin(gx*25.)*.4+.3),g);c=mix(c,vec3(.03),step(abs(q.y-yy-.3),.025)*step(.3,q.x)*step(q.x,X-.3));}}
       else if(ty<3.){float bd=bx(q,vec2(X*.5,2.65),vec2(X*.36,.62));float ln=step(.5,fract(q.y*7.))*step(h21(vec2(floor(q.y*7.),floor(q.x*2.5))+id),.75)*step(.25,fract(q.x*9.+h11(floor(q.y*7.))));c=mix(c,vec3(.03,.035,.03)+tint*.75*ln*bx(q,vec2(X*.5,2.65),vec2(X*.32,.5)),bd);float ct=bx(q,vec2(X*.5,.6),vec2(X*.4,.6));c=mix(c,tint*vec3(.32,.17,.08)*(.7+.3*step(.06,fract(q.x*1.6))),ct);float bt=step(abs(fract(q.x*5.)-.5),.22)*step(1.2,q.y)*step(q.y,1.45+.2*h21(vec2(floor(q.x*5.),1.)+id))*bx(q,vec2(X*.5,1.4),vec2(X*.38,.4));c=mix(c,tint*h23(vec2(floor(q.x*5.),9.)+id),bt);}
       else{vec2 a=q-vec2(X*.5,1.9);float fr=bx(q,vec2(X*.5,1.95),vec2(X*.3,.95));float pc=fbm(a*1.7+id*5.);c=mix(c,tint*mix(rc*.9,rc.zxy*1.4,smoothstep(.35,.6,pc))*.9,fr);c=mix(c,vec3(.04),bx(q,vec2(X*.5,1.95),vec2(X*.3+.06,1.01))*(1.-fr));}}
      else{c=tint*wl*ao*(.4+.5*exp(-abs(h.y-S.y*.86)*1.2));float sh=step(.5,rc.y)*step(.6,h.z)*step(h.z,S.z-.4)*step(h.y,2.7);float ln=step(.9,fract(h.y*1.5));float it=step(fract(h.y*1.5),.3+.45*h21(floor(vec2(h.z*5.,h.y*1.5))+id))*step(.2,fract(h.z*5.));c=mix(c,tint*mix(vec3(.12,.08,.05),mix(vec3(.45),h23(floor(vec2(h.z*5.,h.y*1.5))+id),.45)*.6,it)*(1.-.7*ln),sh);}
      c*=dep;
      // lớp vật ở giữa phòng: bàn, đèn thả, khách, ma-nơ-canh
      for(int k=${lo(1, 0)};k>=0;k--){float z=1.1+float(k)*1.9;float tt=z*inv.z;if(tt<m){vec2 q=p.xy+d.xy*tt;float r=h21(id*3.+float(k)*7.+sd),x=S.x*(.22+.56*r);
        float tb=max(bx(q,vec2(S.x-x,.78),vec2(.55,.035)),bx(q,vec2(S.x-x,.38),vec2(.035,.4)));c=mix(c,tint*vec3(.3,.18,.1),tb);
        float wr=step(length(q-vec2(S.x-x,S.y-1.35)),.17);c=mix(c,tint*2.6,wr);c=mix(c,vec3(.02),bx(q,vec2(S.x-x,S.y-.6),vec2(.012,.6)));
        if(r>.3){float g=man(q,x,1.72+.12*r,r);vec3 cl=mix(vec3(.06),h23(id+float(k)*9.+2.)*.55,step(.72,q.y)*step(q.y,1.46));if(q.y>1.46)cl=vec3(.3,.18,.12);c=mix(c,tint*cl*(.5+.6*smoothstep(0.,1.8,q.y)),g);}}}
      return c;}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(bN.y)<.5){vec3 T=cross(vec3(0,1,0),bN);vec3 V=normalize(bW-cameraPosition);vec3 d=vec3(dot(V,T),V.y,max(.02,-dot(V,bN)));
       ${cyl ? 'vec2 uv=vec2(atan(bN.x,bN.z)*28.,bW.y);' : 'vec2 uv=vec2(dot(bW+vec3(0.,0.,uShift),T),bW.y);'}
       float sd=floor(bW.x/60.)*3.+floor((bW.z+uShift)/70.)*7.;
       ${shop ? `
       float fl=floor(uv.y/4.6);vec2 S=vec2(fl<.5?6.:4.,4.6);vec2 c=fract(uv/S);vec2 id=floor(uv/S);float r=h21(id+sd);vec3 hc=h23(id*1.7+sd);
       vec3 tint=fl<.5?(h11(floor(uv.x/18.)+5.3)>.62?vec3(.13,.17,.24):mix(vec3(.95,.55,.27),vec3(.82,.62,.4),step(.6,h11(floor(uv.x/18.))))):(r>.86?vec3(.12,.27,.36):r>.52?vec3(.55,.37,.21):vec3(.035,.045,.07));
       float dF=length(bW-cameraPosition);vec3 I=tint*(.34+.2*r)*(.5+.7*c.y);if(dF<${lo('90.', '40.')})I=mix(room(uv,d,vec3(S,5.5),tint,sd),I,.3+.7*smoothstep(${lo('45.,90.', '22.,40.')},dF));vec2 fw=fwidth(uv);
       float fr=smoothstep(.0,.08+fw.x,min(c.x,1.-c.x)*S.x-.04)*smoothstep(0.,.1+fw.y,min(c.y,1.-c.y)*S.y-(fl<.5?.05:.22));
       totalEmissiveRadiance+=I*fr*(fl<.5?1.15:.75);roughnessFactor=mix(.5,.05,fr);diffuseColor.rgb*=mix(1.,.15,fr);totalEmissiveRadiance+=vec3(.1,.12,.16)*fr*smoothstep(.02,.0,abs(fract((uv.x+uv.y*.6)*.09+sd*.3)-.5)-.03)*.35;` : `
       vec2 S=vec2(2.6+2.*h11(sd),3.6);vec2 q=uv/S,id=floor(q),c=fract(q);float r=h21(id+sd),r2=h21(vec2(floor(id.x/5.),id.y)+sd*2.);
       float dens=.07+.2*h11(sd+4.);float on=step(1.-dens,r*.55+r2*.45+.06);vec3 col=mix(vec3(1.,.72,.36),vec3(.72,.86,1.),step(.62,h21(id.yy+sd)));
       float fw=max(fwidth(q.x),fwidth(q.y));float wide=step(.5,h11(sd+9.));vec2 e=vec2(mix(.09,.02,wide),.2);
       float w=smoothstep(e.x,e.x+.04+fw,min(c.x,1.-c.x))*smoothstep(e.y,e.y+.05+fw,min(c.y,1.-c.y));
       float shade=.35+.65*fract(r*17.)*(.6+.6*c.y);float k=mix(on*w*shade,dens*.32,smoothstep(.35,1.1,fw));
       totalEmissiveRadiance+=col*k*.7;roughnessFactor=mix(.5,.08,w);`}
      }`);
  };
  m.customProgramCacheKey = () => 'bld' + shop + cyl; return m;
}
export function makeEnv(renderer, kind) {
  const s = new THREE.Scene(), P = new THREE.PMREMGenerator(renderer), add = (x, y, z, w, h, d, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  s.background = new THREE.Color(kind === 'sea' ? 0x04304f : 0x0b0e1c);
  if (kind === 'sea') { add(0, 20, 0, 40, 1, 40, 0x7fd8ff, 3.2); add(0, -20, 0, 60, 1, 60, 0x02101c, 1); add(-20, 2, 0, 1, 3, 30, 0x1a80b0, 1.5); }
  else {
    const r = rng(5); add(0, -9, 0, 60, 1, 60, 0x0a0a0c, 1);
    for (const q of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -24 + i * 8; add(q * 14, -2 + r() * 2, z, 1, 4, 5, [0xffb878, 0xfff0dc, 0xffa060][i % 3], 2.5); add(q * 15, 7 + r() * 4, z + 3, 1, 4, 5, [0xffc890, 0x6ab4e8, 0xc8d8ff, 0x7aa4dc][i % 4], 2.4); add(q * 13, 3, z, .4, .3, 7, 0xffffff, 8); }
    add(0, 19, 4, 12, .5, 5, 0xbfd4ff, 7); add(0, 12, 22, 14, 3, .5, 0xffe0c0, 5); if (kind === 'sky') add(0, 18, 0, 40, 1, 40, 0x35406a, 1);
  }
  const t = P.fromScene(s, .02).texture; P.dispose(); return t;
}
function fishGeo() { // cá: thân thuôn, vây, đuôi chẻ
  const K = new Kit(), A = [.42, .62, .72]; K.add(grid(lo(10, 6), lo(10, 6), (u, v) => { const a = v * Math.PI * 2, r = Math.sin(Math.PI * Math.pow(u, .7)) * .5 + .02; return [Math.cos(a) * r * .22, Math.sin(a) * r * .42, u * .95 - .5]; }, { ang: 1 }), A); const tri = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); K.add(g, c); }; const F = [.75, .5, .2]; tri([[0, 0, .4], [0, .24, .72], [0, .02, .56]], F); tri([[0, 0, .4], [0, -.02, .56], [0, -.24, .72]], F); tri([[0, .18, -.12], [0, .34, .14], [0, .13, .25]], F); tri([[0, -.17, 0], [0, -.3, .2], [0, -.1, .2]], F); for (const s of [-1, 1]) K.add(new THREE.SphereGeometry(.03, 6, 5), [.02, .02, .02], [s * .06, .04, -.36]); return K.build();
}
function coralGeo() { // san hô phân nhánh
  const K = new Kit(), r = rng(31), go = (p, d, l, w, n) => { const q = p.clone().addScaledVector(d, l), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)), t = .35 + .65 * Math.min(1, q.y); K.cyl([t, t, t], p.clone().add(q).multiplyScalar(.5).toArray(), w, l * 1.05, [e.x, e.y, e.z], lo(6, 8), w * .72); if (!n) return K.add(LITE ? new THREE.OctahedronGeometry(w) : new THREE.SphereGeometry(w * .95, 6, 5), [1.5, 1.5, 1.5], q.toArray()); for (let i = 0; i < (n > 1 ? 3 : 2); i++) go(q, d.clone().add(new THREE.Vector3(r() - .5, r() * .3, r() - .5).multiplyScalar(1.5)).normalize(), l * .74, w * .72, n - 1); }; go(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), .34, .07, lo(3, 2)); return K.build();
}
export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.city = new THREE.Group(); this.sky = new THREE.Group(); this.sea = new THREE.Group(); scene.add(this.city, this.sky, this.sea);
    this.tex = atlas(renderer.capabilities.getMaxAnisotropy());
    this.sign = new THREE.ShaderMaterial({ uniforms: { ...U, t: { value: this.tex } }, vertexShader: `varying vec2 vUv;varying vec3 wp;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 vUv;varying vec3 wp;uniform sampler2D t;${FOG}${NOISE}
      void main(){vec4 c=texture2D(t,vUv);vec3 o=c.rgb*.8;if(vUv.y<.375){vec2 p=vec2(vUv.x*8.,vUv.y*8.);float id=floor(vUv.x*2.)+2.*floor(vUv.y/.1875);float a=fbm(p+uTime*.12+id*9.);float b=fbm(p*1.3+a*4.-uTime*.1);
       bool cool=mod(id,2.)>.5;vec3 A=cool?vec3(.03,.1,.2):vec3(.2,.09,.06);vec3 B=cool?vec3(.09,.32,.42):vec3(.55,.3,.13);o=mix(mix(A,B,smoothstep(.2,.8,b)),vec3(1.05,1.,.92),c.a);}
       gl_FragColor=vec4(fogIt(o,wp),1.);}` });
    this.dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .5, envMapIntensity: .6 });
    this.dark.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bW,bN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nbW=(modelMatrix*vec4(position,1.)).xyz+vec3(0.,0.,uShift);bN=normal;').replace('varying vec3 bW,bN;', 'uniform float uShift;varying vec3 bW,bN;'); q.uniforms.uShift = U.uShift; q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 bW,bN;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      float gr=fbm(bW.xz*.8+bW.y);diffuseColor.rgb*=.75+.5*gr;float wetS=0.;if(bN.y>.9&&bW.y<.3){vec2 q=bW.xz/vec2(.6,.6);float rw=floor(q.y);q.x+=mod(rw,2.)*.5;vec2 f=fract(q),w=fwidth(q)*1.2;vec2 e=min(f,1.-f);float ln=min(smoothstep(.02,.05+w.x,e.x),smoothstep(.02,.05+w.y,e.y));ln=mix(ln,.86,smoothstep(.2,.7,max(w.x,w.y)));float ax=abs(bW.x);float tac=step(12.9,ax)*step(ax,13.5);vec3 pv=mix(vec3(.13,.128,.135),vec3(.2,.185,.17),h21(floor(q)));pv=mix(pv,vec3(.42,.3,.06)*(.7+.5*smoothstep(.3,.2,length(fract(bW.xz*8.)-.5))),tac);if(ax>12.4)diffuseColor.rgb=pv*(.68+.32*ln)*(.75+.4*gr);wetS=smoothstep(.45,.6,fbm(bW.xz*.45+9.));diffuseColor.rgb*=1.-.4*wetS;}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+(gr-.5)*.3,.12,wetS);'); };
    this.neon = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.shop = buildingMat(true); this.tower = buildingMat(false);
    this.leaf = this.leafMat(); this.leaf.vertexColors = true;
    this.buildCity(); this.buildTowers(); this.buildGround(); this.buildSky(); this.buildSea();
  }
  leafMat() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = rng(3);
    for (let i = 0; i < 95; i++) { g.save(); const a = r() * 6.28, q = Math.sqrt(r()) * 52; g.translate(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); g.rotate(r() * 7); const v = 45 + r() * 95; g.fillStyle = `rgb(${v * (.5 + r() * .25)},${v},${v * .25})`; g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(0, -6, 10, 0); g.quadraticCurveTo(0, 6, -9, 0); g.fill(); g.strokeStyle = 'rgba(210,235,140,.35)'; g.lineWidth = .7; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: .8, emissive: 0x2a3a10, emissiveMap: t, emissiveIntensity: .7 });
  }
  buildCity() {
    // 5 mẫu dãy phố dài 120 m, xếp lại luân phiên dọc đại lộ
    const L = 120; this.L = L; this.chunks = [];
    for (let v = 0; v < 5; v++) {
      const r = rng(100 + v * 17), S = new Batch(), D = new Batch(), N = new Batch(), G = new Batch(), T = new Batch(); const pick = a => a[Math.floor(r() * a.length)];
      const neon = [[1.5, 1.05, .6], [.3, .8, 1.05], [1.4, 1.08, .7]]; // bảng màu chung: nền xanh đêm, đèn vàng ấm, điểm xanh ngọc
      for (const s of [-1, 1]) {
        D.box(s * (ROW + 3.5), .08, -L / 2, 7, .16, L, [.16, .16, .18]); D.box(s * (ROW + .15), .1, -L / 2, .3, .22, L, [.4, .4, .42]);
        let z = 0; while (z < L - 1) {
          let w = 15 + r() * 13; if (L - z - w < 15) w = L - z; const h = 4.6 * (2 + Math.floor(r() * 3)) + 1, zc = -(z + w / 2), x = s * (FRONT + 9 + r() * .8), fx = x - s * 9;
          S.box(x, h / 2, zc, 18, h, w - .5);
          D.box(fx - s * 1.1, 4.75, zc, 2.4, .35, w - .8, [.06, .06, .07]); N.box(fx - s * 2.32, 4.75, zc, .07, .1, w - .8, [1.25, 1.05, .8]);
          for (let k = 1.5; k < w - 1.5; k += 2.4) N.box(fx - s * 1.3, 4.56, -(z + k), .5, .04, .5, [3, 2.3, 1.5]);
          D.box(fx - s * .2, h + .3, zc, .9, .6, w - .4, [.07, .07, .08]); const nc = pick(neon); if (r() > .55) N.box(fx - s * .68, h + .35, zc, .08, .12, w - .4, nc); if (r() > .9) N.box(fx - s * .1, h / 2 + 2, -(z + .4), .1, h - 5, .12, pick(neon));
          for (let k = 0; k <= w - 1; k += (w - 1) / Math.round(w / 5)) { D.box(fx - s * .1, 2.35, -(z + .5 + k), .22, 4.7, .16, [.07, .07, .08]); if (k < w - 3 && r() > .5) D.box(fx - s * .1, h * .5 + 2.3, -(z + .5 + k), .3, h - 5, .1, [.09, .09, .1]); }
          D.box(fx - s * .12, .3, zc, .3, .35, w - .6, [.12, .1, .09]); D.box(fx - s * .08, 3.7, zc, .16, .1, w - .6, [.07, .07, .08]); const dz = -(z + w * (.3 + r() * .4)); for (const q of [-1.1, 0, 1.1]) D.box(fx - s * .14, 1.85, dz + q, .16, 3.6, .09, [.3, .27, .2]); for (const q of [-.16, .16]) D.box(fx - s * .3, 1.7, dz + q, .05, .9, .05, [.75, .7, .6]); D.box(fx - s * .9, .17, dz, 1.3, .03, 2.2, [.09, .04, .04]);
          for (let fl = 1; fl < (h - 1) / 4.6; fl++) { D.box(fx - s * .15, fl * 4.6 + .02, zc, .4, .24, w - .5, [.1, .1, .115]); if (r() > .45) { const az = -(z + 2 + r() * (w - 4)), ay = fl * 4.6 + .75; D.box(fx - s * .5, ay, az, .55, .75, 1.05, [.42, .42, .42]); D.box(fx - s * .79, ay, az - .12, .03, .55, .55, [.05, .05, .05]); D.box(fx - s * .5, ay - .45, az, .5, .06, .9, [.12, .12, .12]); } }
          if (r() > .5) { const aw = Math.min(6, w - 3), az0 = zc - aw / 2, ca = [[.5, .04, .03], [.04, .22, .12], [.45, .25, .04], [.05, .1, .28]][Math.floor(r() * 4)]; for (let k = 0; k < aw / .5; k++) { const a = az0 + k * .5, b = a + .5, c = k % 2 ? [.62, .6, .55] : ca, q = s > 0 ? [[fx, 4.3, a], [fx - 2.1, 3.45, a], [fx - 2.1, 3.45, b], [fx, 4.3, b]] : [[fx, 4.3, b], [fx + 2.1, 3.45, b], [fx + 2.1, 3.45, a], [fx, 4.3, a]]; D.quad(q[3], q[2], q[1], q[0], [-s * .4, .9, 0], c); D.quad(q[0], q[1], q[2], q[3], [s * .4, -.9, 0], c.map(v => v * .5)); const X = fx - s * 2.1, e = s > 0 ? [a, b] : [b, a]; D.quad([X, 3.15, e[0]], [X, 3.15, e[1]], [X, 3.45, e[1]], [X, 3.45, e[0]], [-s, 0, 0], c); } }
          for (let k = 0; k < 2; k++) { const bx2 = x + (r() - .5) * 6, bz = zc + (r() - .5) * w * .6; D.box(bx2, h + 1.0, bz, 2.4, 1.6, 2.2, [.16, .16, .17]); D.box(bx2, h + 1.95, bz, 1.2, .3, 1.2, [.08, .08, .08]); }
          // biển tên tiệm
          const sw = Math.min(w * .7, 11), q = uvS(Math.floor(r() * 24)); G.quad([fx - s * 1.0, 5.1, zc - s * sw / 2], [fx - s * 1.0, 5.1, zc + s * sw / 2], [fx - s * 1.0, 5.1 + sw * .2, zc + s * sw / 2], [fx - s * 1.0, 5.1 + sw * .2, zc - s * sw / 2], [-s, 0, 0], [1, 1, 1], q); D.box(fx - s * .75, 5.1 + sw * .1, zc, .4, sw * .22, sw + .3, [.05, .05, .06]);
          // biển dọc
          const nv = r() > .5 ? 1 : 0; for (let k = 0; k < nv; k++) { const u = uvV(Math.floor(r() * 16)), hh = 5 + r() * 2.5, bw = hh / 4, zz = -(z + w * (.12 + .7 * k)), y0 = 6.2 + r() * 3, a = fx - s * (1.2 + bw), b = fx - s * 1.2, x0 = Math.min(a, b), x1 = Math.max(a, b);
            G.quad([x0, y0, zz + .16], [x1, y0, zz + .16], [x1, y0 + hh, zz + .16], [x0, y0 + hh, zz + .16], [0, 0, 1], [1, 1, 1], u); G.quad([x1, y0, zz - .16], [x0, y0, zz - .16], [x0, y0 + hh, zz - .16], [x1, y0 + hh, zz - .16], [0, 0, -1], [1, 1, 1], u); D.box((x0 + x1) / 2, y0 + hh / 2, zz, bw + .12, hh + .12, .28, [.03, .03, .04]); D.box(fx - s * .6, y0 + hh * .8, zz, 1.4, .12, .12, [.2, .2, .2]); }
          // bảng quảng cáo lớn
          if (r() > .8) { const bw = Math.min(w - 2, 17), bh = bw * .375, y0 = h + 1.6, u = uvB(Math.floor(r() * 4)), bx = fx - s * 1.0; G.quad([bx, y0, zc - s * bw / 2], [bx, y0, zc + s * bw / 2], [bx, y0 + bh, zc + s * bw / 2], [bx, y0 + bh, zc - s * bw / 2], [-s, 0, 0], [1, 1, 1], u); D.box(fx - s * .6, y0 + bh / 2, zc, .7, bh + .5, bw + .5, [.05, .05, .06]); D.box(fx, h + .8, zc, .4, 1.8, bw * .6, [.1, .1, .1]); }
          z += w;
        }
        for (let k = 9; k < L; k += 20) { // cây và đèn đường
          const tx = s * (ROW + 2.2), tz = -k, seg = (a, b, w, c) => { for (const [ux, uz] of [[1, 0], [0, 1]]) for (const f of [1, -1]) D.quad([a[0] - ux * w * f, a[1], a[2] - uz * w * f], [a[0] + ux * w * f, a[1], a[2] + uz * w * f], [b[0] + ux * w * .6 * f, b[1], b[2] + uz * w * .6 * f], [b[0] - ux * w * .6 * f, b[1], b[2] - uz * w * .6 * f], [uz * f, .2, ux * f], c); }, BR = [.1, .065, .04]; if ((k - 9) / 20 % 2 === 0) {
          D.box(tx, .3, tz, 1.7, .4, 1.7, [.2, .19, .18]); D.box(tx, .5, tz, 1.4, .04, 1.4, [.05, .035, .025]); seg([tx, .4, tz], [tx + .1, 1.9, tz], .15, BR); seg([tx + .1, 1.8, tz], [tx, 3.2, tz + .1], .11, BR); D.box(tx + .05, 1.4, tz, .15, 2.4, .15, BR);
          const cl = [[0, 4.6, 0, 1.25]]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), rr = 1 + r() * .5; cl.push([Math.cos(a) * rr, 3.5 + r() * 1.5, Math.sin(a) * rr, .75 + r() * .4]); } for (const [cx, cy, cz, cr] of cl) { seg([tx, 2.3 + r() * .6, tz], [tx + cx * .85, cy, tz + cz * .85], .05, BR); for (let i = 0; i < 15; i++) { const a = r() * 6.28, e = Math.acos(2 * r() - 1), q = cr * (.55 + .5 * r()), nx = Math.cos(a) * Math.sin(e), ny = Math.cos(e), nz = Math.sin(a) * Math.sin(e), X = tx + cx + nx * q, Y = cy + ny * q * .85, Zz = tz + cz + nz * q, o = .42 + r() * .22, b = r() * 6.28, ux = Math.cos(b) * o, uz = Math.sin(b) * o, t = (r() - .5) * .8, sh = .45 + .55 * Math.max(0, .5 + ny * .5) * (.75 + .5 * r()); T.quad([X - ux, Y - o, Zz - uz], [X + ux, Y - o + t, Zz + uz], [X + ux + t * .3, Y + o, Zz + uz], [X - ux, Y + o - t, Zz - uz], [nx * .7, ny * .7 + .4, nz * .7], [sh * (.85 + r() * .3), sh, sh * .8]); } }
          for (let i = 0; i < 9; i++) N.box(tx + .06, .75 + i * .22, tz, .34, .025, .34, [1.5, .95, .42]); }
          { const bz = tz - 4; for (let i = 0; i < 4; i++) D.box(tx + s * (.2 + i * .14), .62, bz, .11, .05, 1.9, [.28, .15, .07]); for (let i = 0; i < 3; i++) D.box(tx + s * .78, .82 + i * .14, bz, .05, .1, 1.9, [.28, .15, .07]); for (const q of [-.8, .8]) { D.box(tx + s * .42, .36, bz + q, .6, .45, .07, [.06, .06, .07]); D.box(tx + s * .8, .85, bz + q, .06, .6, .07, [.06, .06, .07]); } D.box(tx + s * .3, .65, bz - 1.9, .5, .95, .5, [.06, .11, .09]); D.box(tx + s * .3, 1.16, bz - 1.9, .56, .08, .56, [.14, .14, .15]);
            for (let i = 0; i < 1; i++) { const pz = tz - 7 - i * 2; D.box(s * (ROW + .75), .55, pz, .16, .8, .16, [.09, .09, .1]); N.box(s * (ROW + .75), .84, pz, .175, .05, .175, [2, 1.5, .9]); } if (r() > .9) { D.box(tx, .5, tz + 3.4, .26, .7, .26, [.5, .04, .03]); D.box(tx, .68, tz + 3.4, .46, .14, .14, [.5, .04, .03]); D.box(tx, .9, tz + 3.4, .2, .12, .2, [.4, .03, .03]); } }
          const lx = s * (ROW + .9), lz = -(k + 10); D.box(lx, .5, lz, .34, .9, .34, [.1, .1, .11]); D.box(lx, 4.4, lz, .15, 7.6, .15, [.1, .1, .11]); D.box(lx - s * .35, 8.25, lz, .9, .1, .12, [.1, .1, .11]); D.box(lx - s * 1.1, 8.42, lz, 1.0, .1, .12, [.1, .1, .11]); D.box(lx - s * 2, 8.42, lz, 1.4, .12, .34, [.16, .16, .17]); N.box(lx - s * 2, 8.34, lz, 1.15, .05, .24, [5, 3.9, 2.5]); N.box(lx, 7.2, lz, .17, .5, .17, [.8, .58, .34]); D.box(lx - s * .42, 6.4, lz, .84, .56, .04, [.55, .025, .02]); D.box(lx - s * .42, 6.72, lz, .9, .04, .05, [.3, .26, .15]); { const X = lx - s * .42, q = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? .085 : .21; q.push([X + Math.cos(a) * R, 6.4 + Math.sin(a) * R]); } for (let i = 1; i < 10; i += 2) for (const f of [1, -1]) { const Zz = lz + f * .035, A = q[i], B = q[(i + 1) % 10], C = q[(i + 2) % 10], O = [X, 6.4], P = [O, A, B, C].map(v => [v[0], v[1], Zz]); if (f < 0) P.reverse(); D.quad(...P, [0, 0, f], [1.0, .62, .03]); } }
        }
      }
      const g = new THREE.Group(); g.add(new THREE.Mesh(S.build(), this.shop), new THREE.Mesh(D.build(), this.dark), new THREE.Mesh(N.build(), this.neon), new THREE.Mesh(G.build(), this.sign), new THREE.Mesh(T.build(), this.leaf)); this.chunks.push(g);
    }
    this.placed = []; for (let i = -2; i < 25; i++) { const c = this.chunks[((i * 3) % 5 + 5) % 5].clone(); c.position.z = -i * L; c.zi = -i * L; this.city.add(c); this.placed.push(c); }
    // Tòa tháp tròn cuối phố: nơi mãnh thú leo lên
    const cy = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 270, 64, 1), buildingMat(false, true)); cy.position.set(0, 135, Z.cityEnd - 28); this.scene.add(cy); this.cyl = cy;
    const nm = new THREE.Mesh(mergeGeometries(Array.from({ length: 17 }, (_, i) => new THREE.TorusGeometry(28.15, i === 16 ? .4 : .12, 5, 90).rotateX(Math.PI / 2).translate(0, 14 + i * 16, 0))), new THREE.MeshBasicMaterial({ color: new THREE.Color(.8, 1.3, 2.2) })); nm.position.set(0, 0, Z.cityEnd - 28); this.scene.add(nm); this.cylN = nm;
  }
  buildTowers() {
    const r = rng(77), list = []; this.obst = [];
    // Phố lặp mỗi 600 m, bầu trời lặp mỗi 624 m: đấu trường trùm nối vòng mà không thấy mối nối
    const look = () => [r() > .82 ? .4 : 0, Math.floor(r() * 7), Math.floor(r() * 5)], row = (n, f) => { const a = Array.from({ length: n }, () => { const l = []; f(l); return l.map(b => [...b, ...look()]); }); return i => a[i % n]; };
    const cityRow = row(13, l => { for (const s of [-1, 1]) { l.push([s * (50 + r() * 6), r() * 8, 24 + r() * 8, 60 + r() ** 1.5 * 190, 28 + r() * 10]); l.push([s * (105 + r() * 16), 0, 34, 90 + r() * 190, 34]); if (r() > .4) l.push([s * (175 + r() * 40), 0, 40, 80 + r() * 240, 38]); } });
    for (let i = 0, z; (z = 160 - i * 600 / 13) > Z.cityEnd - 60; i++) for (const b of cityRow(i)) list.push([b[0], z + b[1], ...b.slice(2)]);
    const skyRow = row(8, l => { const n = r() > .35 ? 1 : 2; let last = 999; for (let i = 0; i < n; i++) { let x = -62 + r() * 124; if (Math.abs(x - last) < 60) x = last > 0 ? last - 70 : last + 70; last = x; l.push([x, 0, 20 + r() * 9, 95 + r() * 130, 22 + r() * 9]); } l.n = n; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) if (r() > .15) l.push([s * (105 + k * 52 + r() * 18), r() * 30 - 15, 26 + r() * 14, 50 + r() * (k > 2 ? 270 : 200), 26 + r() * 14]); });
    for (let i = 0, z; (z = Z.cityEnd - 345 - i * 78) > Z.skyEnd + 260; i++) for (const b of skyRow(i)) { list.push([b[0], z + b[1], ...b.slice(2)]); if (Math.abs(b[0]) < 104 && !b[1]) this.obst.push({ x: b[0], z, w: b[2], h: b[3], d: b[4] }); }
    // đường chân trời phía sau bờ biển
    for (let i = 0; i < 90; i++) { const x = -560 + i * 12.6; if (Math.abs(x) > 40) list.push([x, Z.seaStart + 50 + r() * 60, 15 + r() * 14, 40 + r() * r() * 230, 20, ...look()]); }
    const lit = list.filter(b => b[5]), geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0); const im = new THREE.InstancedMesh(geo, this.tower, list.length), f = .02, e = new Batch(); for (const [x, z, w, d] of [[0, .5, 1, f], [0, -.5, 1, f], [.5, 0, f, 1], [-.5, 0, f, 1]]) e.box(x, 0, z, w + f, 1, d + f);
    const ne = new THREE.InstancedMesh(e.build(), new THREE.MeshBasicMaterial({}), lit.length), m = new THREE.Matrix4(), c = new THREE.Color();
    // bay phía xa của phố không được chặn đường
    list.forEach(([x, z, w, h, d], i) => { m.makeScale(w, h, d).setPosition(x, 0, z); im.setMatrixAt(i, m); });
    lit.forEach(([x, z, w, h, d, on, k], i) => { m.makeScale(w, on, d).setPosition(x, h + .3, z); ne.setMatrixAt(i, m); ne.setColorAt(i, c.setRGB(...(k % 2 ? [.25, .7, 1] : [1.3, .92, .52]))); });
    { const K = new Kit(), G = [.075, .075, .085]; if (LITE) { const B = new THREE.BoxGeometry(1, 1, 1); K.add(B, G, [.18, .5, .1], [0, 0, 0], [.42, 1, .36]); K.add(B, [.05, .05, .055], [-.25, .3, -.22], [0, 0, 0], [.3, .6, .3]); K.cyl([.3, .3, .32], [.2, 1.9, .1], .012, 2, [0, 0, 0], 4); } else { K.box(G, [.18, .5, .1], [.42, 1, .36], [0, 0, 0], .02); K.box([.05, .05, .055], [-.25, .3, -.22], [.3, .6, .3], [0, 0, 0], .02); for (const [x, z] of [[-.25, .25], [-.05, -.3], [.35, -.3]]) K.cyl([.12, .12, .13], [x, .2, z], .07, .4, [0, 0, 0], 12); K.cyl([.3, .3, .32], [.2, 1.9, .1], .012, 2.0, [0, 0, 0], 6); K.cyl([.3, .3, .32], [.32, 1.5, .02], .008, 1.2, [0, 0, 0], 6); } const rf = new THREE.InstancedMesh(K.build(), this.dark, list.length), rl = new THREE.InstancedMesh(LITE ? new THREE.OctahedronGeometry(.5) : new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .3, .22) }), list.length); list.forEach(([x, z, w, h, d, , , j], i) => { m.makeScale(w, 6 + j * 1.6, d).setPosition(x, h, z); rf.setMatrixAt(i, m); m.makeScale(1, 1, 1).setPosition(x + w * .2, h + 2.9 * (6 + j * 1.6), z + d * .1); rl.setMatrixAt(i, m); }); rf.frustumCulled = rl.frustumCulled = false; this.scene.add(rf, rl); this.roofs = [rf, rl]; }
    im.frustumCulled = ne.frustumCulled = false; this.towers = im; this.edges = ne; this.scene.add(im, ne); this.blist = list; this.litIx = new Map(lit.map((b, i) => [b, i])); this.down = new Map();
  }
  buildGround() {
    const vs = `varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
    this.road = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 3400).rotateX(-Math.PI / 2).translate(0, .01, -1400), new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: `varying vec3 wp;uniform sampler2D uRefl;uniform mat4 uReflM;uniform vec3 uPl;uniform float uHead,uShift;${FOG}${NOISE}
      void main(){vec2 p=wp.xz+vec2(0.,uShift);float dist=length(uCam-wp);float n=fbm(p*.35),f=vn(p*9.)*.6+vn(p*23.)*.4,wet=smoothstep(.36,.62,fbm(p*vec2(.11,.055)+4.));
       vec3 a=vec3(.02,.021,.025)*(.6+.8*n)*(.75+.5*f);
       float ax=abs(p.x),aa=fwidth(p.x)+.02;float wear=.45+.55*smoothstep(.3,.6,vn(p*3.)*.6+n*.5);
       float y=smoothstep(.1+aa,.1,abs(ax-.24));float dash=smoothstep(.09+aa,.09,abs(ax-5.))*step(fract(p.y/9.),.42)+smoothstep(.07+aa,.07,abs(ax-9.4));
       a=mix(a,vec3(.55,.33,.035),y*wear);a=mix(a,vec3(.42),dash*wear*.8);
       float cw=mod(p.y,240.)-120.;float zb=step(abs(cw),2.4)*step(ax,11.6)*step(fract(p.x/1.3),.52);a=mix(a,vec3(.45)*(.6+.5*f),zb*wear);a=mix(a,vec3(.42),step(abs(abs(cw)-4.),.22)*step(ax,11.6)*wear*.9);
       float cr=abs(fbm(p*.55+3.)-.5)+abs(vn(p*4.)-.5)*.02;a*=1.-.4*smoothstep(.009+aa*.1,.003,cr)*smoothstep(.5,.62,fbm(p*.09+21.))*smoothstep(90.,40.,dist);vec2 pt=floor(p/vec2(6.,17.));vec2 pf2=abs(fract(p/vec2(6.,17.))-.5);if(h21(pt)>.82){float ip=step(pf2.x,.3)*step(pf2.y,.27);a*=mix(1.,.62,ip);}
       vec2 mc=vec2(mod(p.x+3.7,7.4)-3.7,mod(p.y+13.,52.)-26.);float mr=length(vec2(ax-3.6,mc.y));float mh=smoothstep(.46+aa,.44,mr);float ptn=.5+.5*step(.5,fract((p.x+p.y)*5.))*step(.5,fract((p.x-p.y)*5.));a=mix(a,vec3(.055)*ptn*(.6+.6*step(mr,.36)),mh);
       float gt=step(10.9,ax)*step(ax,11.7)*step(abs(mod(p.y,40.)-20.),.6);a=mix(a,vec3(.012)+.05*step(.5,fract(p.y*7.)),gt);
       vec3 V=normalize(uCam-wp);float fr=pow(1.-max(V.y,0.),4.);
       vec4 r=uReflM*vec4(wp,1.);vec2 ru=r.xy/r.w;vec2 o=(vec2(vn(p*2.3),vn(p*2.3+40.))-.5)*mix(.03,.006,wet);
       float lod=${lo('mix(3.4,1.2,wet)', 'mix(2.4,.3,wet)')};vec3 R=vec3(0.);float ws=0.;for(int i=-${lo(3, 1)};i<=${lo(3, 1)};i++){float k=float(i)${lo('', '*2.')};float w=exp(-k*k*.14);R+=min(textureLod(uRefl,ru+o+vec2(k*.0015,k*mix(.03,.012,wet)),lod).rgb,vec3(6.))*w;ws+=w;}R/=ws;
       vec3 c=a*(vec3(1.1,.95,.95)+R*2.)+R*mix(.1,.4,wet)*(.35+.65*fr)*(.8+.4*f);
       vec2 q=wp.xz-uPl.xz;float fw=-q.y;float cone=smoothstep(2.,9.,fw)*exp(-fw*.03)*(exp(-pow((q.x-1.)/(1.+fw*.13),2.))+exp(-pow((q.x+1.)/(1.+fw*.13),2.)));c+=(a*9.+.008)*cone*vec3(1.,.93,.8)*uHead;
       float sh=exp(-pow(q.x/1.9,2.)*1.2-pow(q.y/4.4,2.)*1.4)*exp(-max(0.,uPl.y)*.35);c*=1.-.82*sh;
       gl_FragColor=vec4(fogIt(c,wp),1.);}` }));
    this.scene.add(this.road);
    this.land = new THREE.Mesh(new THREE.PlaneGeometry(1600, 6300).rotateX(-Math.PI / 2).translate(0, -.12, -2620), new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: `varying vec3 wp;uniform float uShift;${FOG}${NOISE}
      void main(){vec2 p=wp.xz+vec2(0.,uShift);vec3 c=vec3(.012,.013,.018)+.012*fbm(p*.06);
       vec2 g=vec2(abs(fract(p.x/52.+.5)-.5)*52.,abs(fract(p.y/78.)-.5)*78.);float a=smoothstep(8.,7.,g.x),b=smoothstep(7.,6.,g.y);
       vec3 rd=vec3(.05,.045,.05);c=mix(c,rd,max(a,b));
       float l1=a*smoothstep(1.,.3,abs(g.x-3.))*step(.55,fract(p.y/11.+uTime*(p.x>0.?1.2:-1.)+h11(floor(p.x/26.))));float l2=b*smoothstep(1.,.3,abs(g.y-3.))*step(.6,fract(p.x/12.+uTime*.9+h11(floor(p.y/39.))));
       c+=.5*(l1+l2)*mix(vec3(2.6,.25,.12),vec3(2.4,2.,1.5),step(.5,h21(floor(p/39.))));c+=vec3(.9,.45,.16)*.22*(exp(-g.x*.16)+exp(-g.y*.16));
       if(abs(p.x)<19.5&&wp.z>-3000.)c=vec3(.01);
       gl_FragColor=vec4(fogIt(c,wp),1.);}` })); this.scene.add(this.land);
    this.ocean = new THREE.Mesh(new THREE.PlaneGeometry(3000, 6000).rotateX(-Math.PI / 2).translate(0, 0, Z.seaStart - 3000), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: `varying vec3 wp;uniform sampler2D uRefl;uniform mat4 uReflM;${FOG}${NOISE}
      float H(vec2 p){float t=uTime;return fbm(p*.09+vec2(t*.25,t*.1))*1.6+${lo('fbm(p*.33-vec2(t*.3,-t*.4))*.5+vn(p*1.3+t)*.1', 'vn(p*.5-vec2(t*.3,-t*.4))*.42')};}
      void main(){vec2 p=wp.xz;float e=.35,h=H(p);vec2 g=vec2(H(p+vec2(e,0.))-h,H(p+vec2(0.,e))-h)/e;float dist=length(uCam-wp);g/=1.+dist*.006;vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(uCam-wp);
       if(uCam.y<0.){float s=smoothstep(.1,1.,abs(V.y));float r=pow(1.-abs(fbm(p*.12+g+uTime*.2)*2.-1.),6.);vec3 c=mix(vec3(.02,.2,.36),vec3(.25,.75,.95),s*s)+vec3(.5,.8,.9)*r*s*1.4;gl_FragColor=vec4(fogIt(c,wp),1.);return;}
       float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec4 r=uReflM*vec4(wp,1.);vec2 ru=r.xy/r.w+N.xz*vec2(.06,.16);
       vec3 R=(textureLod(uRefl,ru,${lo('2.', '1.')}).rgb+textureLod(uRefl,ru+vec2(0.,.03),${lo('3.', '2.')}).rgb+textureLod(uRefl,ru-vec2(0.,.03),${lo('3.', '2.')}).rgb)/3.;vec3 c=vec3(.006,.014,.028)+min(R,vec3(5.))*F*1.25+vec3(.03,.045,.07)*max(0.,g.y);
       gl_FragColor=vec4(fogIt(c,wp),1.);}` })); this.scene.add(this.ocean);
  }
  buildSky() {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 d;uniform float uWater,uFlash;uniform vec3 uSkyA,uSkyB,uSkyC;${FOG}${NOISE}
      void main(){vec3 v=normalize(d);if(uWater>.5){gl_FragColor=vec4(uFogCol*(1.+max(v.y,0.)*2.2),1.);return;}
       float y=max(v.y,0.);vec3 c=mix(uSkyA,uSkyB,smoothstep(0.,.55,y));c+=uSkyC*exp(-y*7.);
       vec2 p=v.xz/(y+.16);float n=fbm(p*1.1+uTime*.012),m=fbm(p*2.6-uTime*.01+n);float k=smoothstep(.44,.72,n*.65+m*.45)*smoothstep(.0,.12,y);
       vec3 cl=mix(vec3(.024,.032,.052),vec3(.12,.1,.11),smoothstep(.3,.7,m)*(1.-y*.7));c=mix(c,cl*(uSkyA/vec3(.034,.046,.085)*.6+.4)+uFlash*vec3(.5,.6,.8)*smoothstep(.4,.8,m),k*.85);
       vec2 s=p*70.;float st=step(.985,h21(floor(s)))*smoothstep(.4,.0,length(fract(s)-.5));c+=st*(1.-k)*smoothstep(.2,.6,y)*.7;
       gl_FragColor=vec4(mix(c,uFogCol,v.y<0.?1.:exp(-y*16.)),1.);}` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.scene.add(this.dome);
  }
  static bed(x, z) { return -74 + Math.sin(x * .021 + z * .013) * 6 + Math.sin(z * .031) * 5 + Math.max(0, Math.abs(x) - 55) * .55 + Math.sin(x * .11) * Math.sin(z * .09) * 2.2; }
  buildSea() {
    const g = new THREE.PlaneGeometry(420, 480, 70, 80).rotateX(-Math.PI / 2); this.bedMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);w.y=-74.+sin(w.x*.021+w.z*.013)*6.+sin(w.z*.031)*5.+max(0.,abs(w.x)-55.)*.55+sin(w.x*.11)*sin(w.z*.09)*2.2;wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 wp;${FOG}${NOISE}
      void main(){vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));vec2 p=wp.xz;float n=fbm(p*.12)*.6+fbm(p*.9)*.4;vec3 c=mix(vec3(.015,.05,.07),vec3(.09,.15,.15),n);
       vec2 q=p*.16;float t=uTime*.5;float a=1.-abs(fbm(q+t*.3)*2.-1.),b=1.-abs(fbm(q*1.2-t*.25+7.)*2.-1.);c*=.5+.7*abs(N.y);c+=vec3(.1,.34,.4)*pow(min(a,b),7.)*1.6;gl_FragColor=vec4(fogIt(c,wp),1.);}` })); this.bedMesh.frustumCulled = false; this.sea.add(this.bedMesh);
    // đá ngầm và san hô phát sáng
    const r = rng(9), geo = new THREE.IcosahedronGeometry(1, lo(7, 3)), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 + y * 5) + .09 * Math.sin(x * 13 + z * 9) * Math.sin(y * 12 + z * 7) + .05 * Math.sin(x * 29 + y * 23) * Math.cos(z * 31); p.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals();
    const n = 260, im = new THREE.InstancedMesh(geo, detail(new THREE.MeshStandardMaterial({ color: 0x2a444a, roughness: .9 }), { sc: 1.6, amt: 1.1, bump: .9 }), n), co = new THREE.InstancedMesh(coralGeo(), new THREE.MeshStandardMaterial({ roughness: .6, vertexColors: true, emissive: 0xffffff, emissiveIntensity: .0 }), lo(700, 420)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    this.rocks = []; for (let i = 0; i < n; i++) { const side = r() > .3, x = side ? (r() > .5 ? 1 : -1) * (58 + r() * 60) : -45 + r() * 90, z = Z.skyEnd - 260 - r() * 2100, s = side ? 7 + r() * 13 : 3 + r() * 5, sy = side ? s * (1 + r() * 2.2) : s * (1 + r() * 1.6), y = World.bed(x, z); q.setFromEuler(e.set(0, r() * 6, r() * .3)); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, sy, s)); im.setMatrixAt(i, m); if (!side) this.rocks.push({ x, y, z, s, sy }); }
    for (let i = 0; i < lo(700, 420); i++) { const gx = Math.floor(i / lo(7, 4.2)), rr = rng(gx + 50), x = -60 + rr() * 120 + (r() - .5) * 5, z = Z.skyEnd - 220 - rr() * 2100 + (r() - .5) * 5; q.setFromEuler(e.set((r() - .5) * .9, r() * 6, (r() - .5) * .9)); const s = 1 + r() * 2.4; m.compose(new THREE.Vector3(x, World.bed(x, z) - .3, z), q, new THREE.Vector3(s * 1.1, s * 1.3, s * 1.1)); co.setMatrixAt(i, m); const k = rr(); co.setColorAt(i, k < .33 ? c.setRGB(.1, .5, .55) : k < .66 ? c.setRGB(.8, .36, .3) : c.setRGB(.2, .36, .62)); }
    im.frustumCulled = co.frustumCulled = false; this.sea.add(im, co);
    // tia nắng xiên
    const rg = new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0); this.rays = new THREE.InstancedMesh(rg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: `varying vec2 u;varying float s;varying vec3 wp;void main(){u=uv;s=float(gl_InstanceID);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 u;varying float s;varying vec3 wp;${FOG}void main(){float a=sin(u.x*3.1416);a*=a*u.y*u.y*smoothstep(1.,.8,u.y)*(.5+.5*sin(uTime*.6+s*2.4));float d=length(wp-uCam);gl_FragColor=vec4(vec3(.1,.34,.44)*a*.42*smoothstep(4.,40.,d)*exp(-d*.008),1.);}` }), 26); this.rays.frustumCulled = false;
    this.rayD = Array.from({ length: 26 }, () => [-90 + r() * 180, r() * 260, 7 + r() * 16]); this.sea.add(this.rays);
    // đàn cá
    const fg = fishGeo(); this.fish = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .32, side: THREE.DoubleSide }), lo(420, 210)); this.fish.frustumCulled = false; this.sea.add(this.fish); this.fd = Array.from({ length: lo(420, 210) }, (_, i) => ({ g: i % 6, a: r() * 6.28, r: 3 + r() * 9, y: (r() - .5) * 7, s: .5 + r() * .5 }));
  }
  // Tòa nhà sập: lún xuống, nghiêng về phía đường; qua sau camera thì dựng lại (phố lặp vòng)
  topple(z0, side, near = 90) { if (!this.towers.visible) return null; let best = -1, bd = 1e9; this.blist.forEach((b, i) => { const ax = Math.abs(b[0]); if (this.down.has(i) || ax < 40 || ax > 140 || (side && Math.sign(b[0]) !== side)) return; const d = Math.abs(b[1] - z0) + (ax - 40) * .4; if (d < bd && Math.abs(b[1] - z0) < near) { bd = d; best = i; } }); if (best < 0) return null; const b = this.blist[best], f = { i: best, t: 0, b, s: Math.sign(b[0]), rx: (Math.random() - .5) * .25 }; this.down.set(best, f); return f; }
  fallStep(dt, cz) { if (!this.down.size) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0), [rf, rl] = this.roofs, li = i => this.litIx.get(this.blist[i]);
    for (const [i, f] of this.down) { const [x, z, w, h, d, , , j] = f.b;
      if (z > cz + 60 || z < cz - 1200) { this.towers.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, 0, z)); rf.setMatrixAt(i, m.makeScale(w, 6 + j * 1.6, d).setPosition(x, h, z)); rl.setMatrixAt(i, m.makeScale(1, 1, 1).setPosition(x + w * .2, h + 2.9 * (6 + j * 1.6), z + d * .1)); const l = li(i); if (l !== undefined) this.edges.setMatrixAt(l, m.makeScale(w, f.b[5], d).setPosition(x, h + .3, z)); this.down.delete(i); }
      else { f.t += dt; const k = Math.min(1, f.t / 3.4), kk = k * k, sh = f.t < 3.4 ? Math.sin(f.t * 47) * .5 * (1 - k) : 0; this.towers.setMatrixAt(i, m.compose(v.set(x + sh, -h * .9 * kk, z), q.setFromEuler(e.set(f.rx * .3 * kk, 0, f.s * .055 * kk)), sc.set(w, h, d))); rf.setMatrixAt(i, Z0); rl.setMatrixAt(i, Z0); const l = li(i); if (l !== undefined) this.edges.setMatrixAt(l, Z0); }
    }
    for (const o of [this.towers, rf, rl, this.edges]) o.instanceMatrix.needsUpdate = true; }
  update(cam, st, t) {
    const cz = cam.position.z, cy = cam.position.y; U.uCam.value.copy(cam.position);
    if (isLand(st)) { for (const c of this.placed) c.visible = false; for (const o of [this.cyl, this.cylN, this.towers, this.edges, ...this.roofs, this.land, this.road, this.sea, this.ocean]) o.visible = false; return; }
    for (const c of this.placed) c.visible = c.zi - this.L < cz + 150 && c.zi > cz - lo(640, 500) && cy > -1 && cy < 200;
    const under = cy < 0; this.under = under;
    this.cyl.visible = this.cylN.visible = !under && cz > Z.cityEnd - 700; this.towers.visible = this.edges.visible = this.roofs[0].visible = this.roofs[1].visible = !under; this.land.visible = !under; this.road.visible = !under && cz > Z.cityEnd - 200 && cy < 220; this.sea.visible = under; this.ocean.visible = cz < Z.seaStart + 1400;
    this.leaf.visible = true;
    if (under) {
      this.bedMesh.position.set(0, 0, Math.round((cz - 160) / 6) * 6); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      this.rayD.forEach(([x, z, w], i) => { const zz = cz - (((z - cz) % 260) + 260) % 260 + 20; m.compose(new THREE.Vector3(x, 1, zz), q.setFromEuler(e.set(0, 0, .3)), new THREE.Vector3(w, 72, 1)); this.rays.setMatrixAt(i, m); }); this.rays.instanceMatrix.needsUpdate = true;
      this.fd.forEach((f, i) => { const k = f.g, a = f.a + t * (.35 + f.s * .2), gx = Math.sin(k * 2.4) * 34, gz = cz - 40 - ((((k * 57 - cz * .6) % 300) + 300) % 300), gy = -24 - (k * 9) % 30; m.compose(new THREE.Vector3(gx + Math.cos(a) * f.r, gy + f.y + Math.sin(t + f.a) * .6, gz + Math.sin(a) * f.r), q.setFromEuler(e.set(0, -a + Math.PI, 0)), new THREE.Vector3(f.s, f.s, f.s)); this.fish.setMatrixAt(i, m); }); this.fish.instanceMatrix.needsUpdate = true;
    }
  }
}
// ---------- Xe cộ ----------
export class Cars {
  constructor(scene, cap = 70) {
    const mk = (g, m) => { const i = new THREE.InstancedMesh(g, m, cap); i.frustumCulled = false; scene.add(i); return i; };
    const PM = THREE[lo('MeshPhysicalMaterial', 'MeshStandardMaterial')], M = [new PM({ metalness: .5, roughness: lo(.3, .14), ...(LITE ? {} : { clearcoat: 1, clearcoatRoughness: .04 }), envMapIntensity: 1.15 }), new PM({ color: 0x07090d, metalness: .6, roughness: .04, envMapIntensity: 1.5 }), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .38 }), new THREE.MeshBasicMaterial({ vertexColors: true })];
    this.sets = carSet().map(g => g.map((x, i) => mk(x, M[i]))); this.sets.forEach(q => q[0].setColorAt(0, new THREE.Color()));
    this.cap = cap; this.pal = [0x5a1a16, 0x3a4048, 0x1a2f4a, 0x9aa0a8, 0x0c0e13, 0xb8842a, 0x4a5058, 0x1c353c].map(c => new THREE.Color(c));
    this.parked = []; const r = rng(21); for (let z = -20; z > -612; z -= 7 + r() * 9) for (const s of [-1, 1]) if (r() > .55) { const c = Math.floor(r() * 8), q = z + r() * 3; for (let k = 0; k < 5; k++) if (q - k * 600 > Z.cityEnd + 60) this.parked.push({ x: s * 10.75, z: q - k * 600, ry: s > 0 ? 0 : Math.PI, c }); }
  }
  draw(list, cz, city = true) {
    const n = [0, 0, 0, 0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), crush = new THREE.Vector3(1.06, .82, .9), p = new THREE.Vector3(), o = new THREE.Vector3();
    const put = c => { const k = c.k ?? (c.k = c.c === 5 ? 3 : [0, 2, 0, 1, 1, 3, 1, 2][c.c]), S = this.sets[k], j = n[k]; if (j >= this.cap) return; if (c.rb) { const t = c.rb.translation(), r = c.rb.rotation(); q.set(r.x, r.y, r.z, r.w); o.set(0, -.8, 0).applyQuaternion(q); p.set(t.x, t.y, t.z).add(o); } else { q.setFromAxisAngle(Y, c.ry); p.set(c.x, 0, c.z); } m.compose(p, q, c.rb ? crush : one); for (const i of S) i.setMatrixAt(j, m); S[0].setColorAt(j, this.pal[c.c]); n[k]++; };
    list.forEach(put); if (city && cz > Z.cityEnd - 100) for (const c of this.parked) if (!c.gone && c.z < cz + 15 && c.z > cz - lo(300, 185)) put(c);
    this.sets.forEach((S, k) => { for (const i of S) { i.count = n[k]; i.visible = n[k] > 0; i.instanceMatrix.needsUpdate = true; } S[0].instanceColor.needsUpdate = true; });
  }
}
