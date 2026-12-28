// Trang xem riêng từng trùm để chuốt hình (chỉ dùng khi phát triển): /.view/view.html#crab
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rigModel, shipModel } from '../src/rigs.js';
import { dragonModel, crabModel, wormModel, antModel, NS, WS } from '../src/bossmodels.js';
import { golemModel } from '../src/foes.js';
import { bossModel } from '../src/props.js';
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.style.margin = 0; document.body.appendChild(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c0e14); const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
const key = new THREE.DirectionalLight(0xffc890, 2.2); key.position.set(8, 14, 10); const rim = new THREE.DirectionalLight(0x6a8cff, 1.6); rim.position.set(-10, 6, -12); scene.add(key, rim, new THREE.HemisphereLight(0x8090b0, 0x201810, .5));
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .85 })); scene.add(floor);
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 800);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
function chain(im, n, f) { for (let i = 0; i < n; i++) { const [x, y, z, s = 1] = f(i); const [x2, y2, z2] = f(i + 1); M4.lookAt(V.set(x, y, z), new THREE.Vector3(x2, y2, z2), THREE.Object3D.DEFAULT_UP); Q.setFromRotationMatrix(M4); im.setMatrixAt(i, M4.compose(V.set(x, y, z), Q, S1.set(s, s, s))); } im.instanceMatrix.needsUpdate = true; im.count = n; }
const K = {
  rig: () => { const m = rigModel(); m.g.position.y = 0; return [m.g, 14]; },
  ship: () => { const m = shipModel(); m.g.position.y = 6; return [m.g, 26]; },
  octo: () => { const B = bossModel(), seg = new THREE.InstancedMesh(B.seg, B.bm, 128), g = new THREE.Group(); g.add(B.g); B.g.position.y = 9; for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; for (let i = 0; i < 16; i++) { const u = i / 15, R = 3 + u * 9, s = 1 - u * .7; M4.compose(V.set(Math.cos(t) * R, 9 - 3 - u * 5 + Math.sin(u * 5 + a) * 1.5, Math.sin(t) * R), Q.setFromEuler(new THREE.Euler(0, -t, 0)), S1.set(s, s, s)); seg.setMatrixAt(a * 16 + i, M4); } } g.add(seg); return [g, 24]; },
  crab: () => { const m = crabModel(); return [m.g, 26]; },
  worm: () => { const m = wormModel(), g = new THREE.Group(); m.head.position.set(0, 9, 0); m.head.rotation.x = -.35; g.add(m.g); const fw = i => [0, 9 - i * 1.0 * Math.cos(i * .08), -1.5 - i * 1.6, 2.6 - i * .03]; chain(m.seg, WS, fw); chain(m.lit, WS, fw); g.add(m.seg, m.lit); return [g, 30]; },
  golem: () => { const m = golemModel(); m.g.position.y = 10.4; return [m.g, 30]; },
  ant: () => { const m = antModel(); return [m.g, 26]; },
  dragon: () => { const m = dragonModel(), g = new THREE.Group(); m.head.position.set(0, 10, 0); g.add(m.g); chain(m.seg, NS, i => [Math.sin(i * .25) * 4, 10 - i * .1, -2.5 - i * 1.4, 1.9 - i * .02]); chain(m.lit, NS, i => [Math.sin(i * .25) * 4, 10 - i * .1, -2.5 - i * 1.4, 1.9 - i * .02]); g.add(m.seg, m.lit); m.fin.position.set(0, 6, -68); for (const l of m.legs) { l.position.set(Math.sin(l.i * .25) * 4 + l.q * 1.6, 8.5, -2.5 - l.i * 1.4); } return [g, 34]; },
};
let obj, D = 20, yaw = .6, pit = .25, ty = 6;
function load() { const [k, a] = location.hash.slice(1).split(','); if (obj) scene.remove(obj); const [o, d] = (K[k] || K.crab)(); obj = o; D = d; if (a) yaw = +a; scene.add(o); const b = new THREE.Box3().setFromObject(o); ty = (b.min.y + b.max.y) / 2; const sz = b.getSize(new THREE.Vector3()); D = Math.max(sz.x, sz.y, sz.z) * 1.5; obj.position.x = -(b.min.x + b.max.x) / 2; obj.position.z = -(b.min.z + b.max.z) / 2; draw(); }
function draw() { cam.position.set(Math.sin(yaw) * D * Math.cos(pit), ty + Math.sin(pit) * D, Math.cos(yaw) * D * Math.cos(pit)); cam.lookAt(0, ty, 0); r.render(scene, cam); }
addEventListener('hashchange', load); addEventListener('pointermove', e => { if (e.buttons) { yaw -= e.movementX * .01; pit = Math.max(-.3, Math.min(1.4, pit + e.movementY * .01)); draw(); } }); addEventListener('wheel', e => { D *= e.deltaY > 0 ? 1.1 : .9; draw(); });
window.V = { set: (y, p, d) => { yaw = y; pit = p; if (d) D *= d; draw(); }, load };
load();
