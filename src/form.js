// Khung xương và bảng mảnh dùng chung cho mọi xe và mãnh thú
import * as THREE from 'three';
export const V = (a) => new THREE.Vector3(...a), { sin, cos, PI, max, min, abs } = Math;
// ---------- Khuôn mảnh ghép ----------
// Loại mảnh: [hình, vật liệu]
export const CLS = { R: 'paint', A: 'paint', F: 'paint', N: 'paint', D: 'dark', K: 'dark', S: 'dark', C: 'chrome', T: 'chrome', B: 'chrome', H: 'chrome', G: 'chrome', W: 'wheel', L: 'glow', X: 'glass', Y: 'bone', P: 'chrome', Q: 'paint', U: 'paint', J: 'steel', V: 'paint' };
export const RED = [.5, .03, .016], DK = [.055, .058, .066], CH = [.8, .8, .82], GUN = [.2, .2, .22], WHITE = [1, 1, 1], EYE = [9, 1.1, .5], ORG = [6, 2.2, .5];
export const COL = { paint: RED, dark: DK, chrome: CH, steel: CH, wheel: WHITE, glow: ORG, glass: [.02, .025, .035], bone: [.82, .8, .76] };
// ---------- Khung xương + ô gắn mảnh ----------
export class Form {
  constructor() { this.root = new THREE.Object3D(); this.b = { root: this.root }; this.s = {}; for (const k in CLS) this.s[k] = []; this.w = {}; }
  bone(n, p, pos, rot = [0, 0, 0], sc = 1) { const o = new THREE.Object3D(); o.position.set(...pos); o.rotation.set(...rot); o.scale.setScalar(sc); this.b[p].add(o); o.rest = o.rotation.clone(); o.p0 = o.position.clone(); this.b[n] = o; return o; }
  add(c, bone, pos, sc, rot = [0, 0, 0], col) { const m = new THREE.Matrix4().compose(V(pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(sc)); this.s[c].push({ b: this.b[bone], m, col: col || COL[CLS[c]] }); }
  // đặt mảnh nối từ p0 đến p1, mặt gờ quay về hướng out
  seg(c, bone, p0, p1, w, d, col, out = [0, 0, 1]) {
    const a = V(p0), b = V(p1), Y = b.clone().sub(a), l = Y.length(); Y.normalize(); let Z = V(out); Z.addScaledVector(Y, -Z.dot(Y)); if (Z.lengthSq() < 1e-4) Z = abs(Y.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), Z.addScaledVector(Y, -Z.dot(Y)); Z.normalize(); const X = Y.clone().cross(Z);
    const m = new THREE.Matrix4().makeBasis(X.multiplyScalar(w), Y.multiplyScalar(l), Z.multiplyScalar(d)).setPosition(a.add(b).multiplyScalar(.5)); this.s[c].push({ b: this.b[bone], m, col: col || COL[CLS[c]] });
  }
  limb(bone, L, r, s, spk = true) { // một đốt chân máy móc: lõi, piston, giáp, gai
    this.seg('K', bone, [0, 0, 0], [0, -L, 0], r * .8, r * .8); this.add('G', bone, [s * r * .3, 0, 0], [r * .7, r * 1.7, r * 1.7]); this.add('K', bone, [0, 0, 0], [r * 1.25, r * 1.5, r * 1.25], [0, 0, PI / 2]);
    this.seg('P', bone, [s * r * .5, -.05, r * .55], [s * r * .2, -L * .92, r * .4], r * .4, r * .4); this.seg('P', bone, [-s * r * .5, -.05, r * .45], [-s * r * .2, -L * .92, r * .4], r * .34, r * .34);
    this.seg('B', bone, [0, -L * .2, r * .5], [0, -L * .7, r * .65], r * .45, r * .3);
    this.seg('A', bone, [s * r * .5, r * .5, -.02], [s * r * .55, -L * .6, 0], r * 1.7, r * .9, RED, [s, 0, -.3]); this.seg('A', bone, [s * r * .15, -L * .1, -r * .5], [s * r * .1, -L * .98, -r * .4], r * 1.25, r * .7, [.5, .035, .02], [s * .4, 0, -1]); this.seg('A', bone, [s * r * .5, -L * .5, r * .1], [s * r * .4, -L * 1.02, 0], r * 1.1, r * .7, DK, [s, 0, .2]);
    this.seg('R', bone, [-s * r * .5, -L * .15, 0], [-s * r * .45, -L * .75, 0], r * .2, r * .8, [.4, .03, .02]);
    if (spk) { this.seg('S', bone, [0, -L * .15, r * .4], [s * r * .7, L * .3, r * 2.2], r * .5, r * .3, GUN); this.seg('S', bone, [0, -L * .5, r * .4], [s * r * .5, -L * .2, r * 1.9], r * .4, r * .25, GUN); }
  }
  paw(bone, r, s, n = 4) { this.add('D', bone, [0, -.08, -r * .5], [r * 1.5, r * .7, r * 1.8]); this.seg('A', bone, [0, .05, r * .5], [0, 0, -r * 1.6], r * 1.6, r * .7, RED, [0, 1, 0]); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * r * .5; this.seg('D', bone, [x, -.05, -r * .9], [x * 1.25, -.1, -r * 1.9], r * .36, r * .4, GUN); this.seg('Y', bone, [x * 1.25, -.05, -r * 1.8], [x * 1.4, -r * .75, -r * 3], r * .26, r * .34); } }
}
export const STEEL = [.42, .42, .45], EDGE = [.72, .72, .75], RED2 = [.36, .022, .014], BLK = [.03, .031, .036], BONE = [.86, .82, .74];
