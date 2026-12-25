// Truyện đầu mỗi màn: ba tranh (Bầy Hoang phá hoại, dân bỏ chạy, Chính phủ cầu cứu) rồi Titanmaw nhận lệnh. Bấm Tiếp để lật
import * as THREE from 'three';
import { Kit } from './geo.js';
import { U, lerp, damp } from './core.js';
import { slide, plate } from './ui.js';
const { sin, PI, min, max } = Math, NEWS = 'Tin khẩn', GOV = 'Chính phủ', HQ = 'Chỉ huy Titanmaw';
// Mỗi màn: trùm, hai câu về cảnh phá hoại, lời cầu cứu, mệnh lệnh, cách hạ, hình thú nhận nhiệm vụ
const B = {
  city: ['rig', '23 giờ 47. Bầy Hoang, lũ máy biến hình nổi loạn, tràn vào thành phố.', 'Chúng lật xe, đuổi theo dân thường. Cảnh sát không cản nổi.', 'Chúng tôi mất cả khu trung tâm rồi. Titanmaw, xin hãy cứu người dân!', 'Đã rõ. Toàn đội bỏ lớp ngụy trang. Hạ Tê giác thép, mở đường cho dân thoát.', 'Phá giáp sau lưng nó, rồi bắn vào lõi', 'beast'],
  sky: ['ship', 'Cú đêm thép vừa cắt điện từng khu phố. Cả thành phố chìm trong bóng tối.', 'Phi kích bắn xuống đường. Không máy bay cứu hộ nào cất cánh được.', 'Hàng nghìn người đang kẹt trên các tòa tháp. Xin giành lại bầu trời!', 'Đã rõ. Bay lên, hạ Cú đêm thép trước khi trời sáng.', 'Né tia laser, chờ nó quá nhiệt rồi dồn hỏa lực', 'eagle'],
  sea: ['octo', 'Bạch tuộc thép trồi lên giữa vịnh, quấn lấy tàu chở dân sơ tán.', 'Cá máy lao lên boong. Con tàu đang nghiêng dần.', 'Hơn ba trăm người còn trên tàu. Chúng tôi không có gì chặn được nó!', 'Đã rõ. Lặn xuống, kéo nó ra xa tàu và hạ nó dưới đáy vịnh.', 'Bắn vào mắt nó, đớp khi nó áp sát', 'shark'],
  port: ['crab', 'Cua thép xé tung bến cảng để cướp những lõi năng lượng cuối cùng.', 'Công nhân ca đêm bị bầy sói máy dồn vào giữa bãi container.', 'Mất bến cảng là mất đường tiếp tế. Xin giữ lấy nó bằng mọi giá!', 'Đã rõ. Vào cảng, chặn chuyến hàng và hạ Cua thép.', 'Nhìn càng mà né, đánh lúc nó mắc kẹt', 'beast'],
  desert: ['worm', 'Đoàn xe sơ tán băng qua sa mạc thì mặt đất nứt ra. Sâu cát ở ngay bên dưới.', 'Bọ cạp máy vây kín đoàn xe. Mọi người phải bỏ xe mà chạy.', 'Chúng tôi mất liên lạc với cả đoàn sơ tán. Xin hãy tìm họ!', 'Đã rõ. Ra sa mạc, hạ Sâu cát và đưa đoàn xe về.', 'Tránh luồng bụi, đánh lúc nó vừa trồi lên', 'beast'],
  canyon: ['golem', 'Khổng lồ dung nham thức dậy, ném đá xuống những ngôi làng dưới chân núi.', 'Dung nham cắt đường, sói máy đuổi sát phía sau.', 'Dân làng chỉ còn một con đường để thoát. Xin hãy giữ con đường đó!', 'Đã rõ. Vào hẻm núi, dập tắt lò rèn của nó.', 'Đánh trả đá nó ném cho vỡ ngực, rồi bắn vào lõi', 'beast'],
  cave: ['ant', 'Dưới lòng núi, Kiến chúa đẻ ra cả trăm lính mới mỗi đêm.', 'Thợ mỏ bị kẹt trong tổ của nó. Lối ra duy nhất đã sập.', 'Vẫn còn tín hiệu của thợ mỏ dưới đó. Xin đừng bỏ họ lại!', 'Đã rõ. Xuống hang, phá tổ và mở lối cho thợ mỏ.', 'Chặn cú lao của nó, bắn lõi khi nó bò lên trần', 'beast'],
  storm: ['', 'Đội trực thăng chở người bị thương bay vào giữa cơn bão.', 'Phi kích bám theo từng chiếc một. Họ không có vũ khí.', 'Trực thăng của chúng tôi đang rơi. Có ai nghe thấy không?', 'Titanmaw nghe rõ. Bay vào bão, dọn sạch đường cho họ.', 'Thấy cột sáng mờ thì bay dạt ra, sét sắp đánh', 'eagle'],
  snow: ['', 'Trạm gác trên đèo tuyết thất thủ. Bầy Hoang tràn xuống núi.', 'Những người gác đèo chạy bộ giữa tuyết, bầy sói máy ngay sau lưng.', 'Vượt qua đèo là tới các thị trấn. Xin chặn chúng ở đó!', 'Đã rõ. Vượt đèo, đẩy chúng về tận sào huyệt.', 'Đường trơn, bẻ lái sớm hơn một nhịp', 'beast'],
  fort: ['dragon', 'Rồng thép đã gom đủ lõi năng lượng. Cả quân đoàn sắp thức dậy.', 'Các đơn vị cuối cùng đang rút lui. Pháo đài mở cổng cho chúng tràn ra.', 'Đây là hy vọng cuối cùng của chúng ta. Trái Đất trông vào các bạn!', 'Toàn đội Titanmaw, trận cuối. Hạ Rồng thép, kết thúc chuyện này.', 'Né luồng lửa, đón đầu lúc nó lao xuống', 'beast'],
};
const ORD = Object.keys(B), PIC = (st, n) => n < 2 ? st + (n + 1) : n === 2 ? 'gov' + (ORD.indexOf(st) % 3 + 1) : ''; // tên tranh của từng trang
const BED = { sea: 'splash', storm: 'thunder' }; // tiếng nền riêng
const SX = 600; // căn cứ dựng xa ngoài bản đồ
export function brief(X, T) {
  const { G, P, E, scene, cam, parts, mech, sfx } = X, S = () => X.S(), F = () => X.F(), std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  let cur = null, i = 0, u = 0, lockT = 0, base = null, bo = 0, nb = 0;
  const look = (x, y, z, tx, ty, tz, fov = 50) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.fov = fov * (innerWidth < innerHeight * 1.5 ? 1.15 : 1); cam.updateProjectionMatrix(); }, mesh = (k, m = std) => new THREE.Mesh(k.build(), m);
  const sign = (w, h, W, H, f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.paint = (...a) => { f(c.getContext('2d'), W, H, ...a); t.needsUpdate = true; }; return m; };
  const show = o => { if (base) base.visible = o === base && !!o; };
  function wipe() { E.boss = null; F().hide(); show(null); X.clearAll(); U.uShift.value = 0; }
  const room = () => { wipe(); G.stage = 'city'; S().calm = 1; Object.assign(P, { x: SX, y: 0, z: 0, vx: 0, vy: 0, sp: 0, pitch: 0, yaw: 0, roll: 0 }); };
  // ---------- Căn cứ Titanmaw ----------
  function buildBase() {
    base = new THREE.Group(); const a = new Kit(), l = new Kit(), D = [.06, .065, .08], M = [.13, .14, .165]; a.box([.05, .053, .062], [0, -.1, 0], [40, .2, 52]); a.box(D, [0, 8, -20], [40, 18, .5]); a.box(D, [0, 8, 26], [40, 18, .5]); a.box([.03, .032, .04], [0, 15.5, 0], [40, .4, 52]);
    for (const s of [-1, 1]) { a.box(D, [s * 17, 8, 0], [.5, 18, 52]); for (let q = 0; q < 7; q++) { const z = -17 + q * 6.4; a.box(M, [s * 16, 7, z], [1.2, 15, .9], [0, 0, 0], .08); a.box(M, [s * 11.5, 14.2, z], [9.5, .7, .7], [0, 0, s * -.12], .1); l.box([4.4, 3, 1.5], [s * 15.32, 6, z], [.06, 7, .16]); } l.box([5, 1.5, .4], [s * 6.4, .02, 2], [.16, .03, 34]); a.box(M, [s * 13.2, 1, -8], [2.6, 2, 5], [0, 0, 0], .06); a.box([.34, .1, .05], [s * 13, .8, 5], [2.2, 1.6, 3], [0, 0, 0], .06); l.box([3.6, 3.4, 3], [s * 4.5, 14.9, 0], [.35, .08, 36]); }
    a.cyl(M, [0, .04, 0], 6.2, .1, [0, 0, 0], 56); l.add(new THREE.TorusGeometry(6.15, .06, 6, 72).rotateX(PI / 2), [5, 1.6, .5], [0, .1, 0]); a.box(M, [0, 8.5, -19.6], [19.4, 5.6, .3], [0, 0, 0], .05); base.add(mesh(a), mesh(l, glow));
    const s = sign(18.6, 4.9, 1490, 392, (c, W, H) => { c.fillStyle = '#0b0d14'; c.fillRect(0, 0, W, H); const g = document.querySelectorAll('#menu h1 path'); c.save(); const k = 1.72; c.translate((W - 706 * k) / 2, (H - 100 * k) / 2); c.scale(k, k); g.forEach((p, q) => { c.fillStyle = q ? '#ff4a2a' : '#fff'; c.fill(new Path2D(p.getAttribute('d')), 'evenodd'); }); c.restore(); }); s.paint(); s.position.set(0, 8.5, -19.4); base.add(s); base.position.set(SX, 0, 0); scene.add(base);
  }
  let form = 'beast', a1 = 0; function order(b) { room(); if (!base) buildBase(); form = b[6]; show(base); mech.root.scale.setScalar(1); X.setForm('truck', 0); mech.root.rotation.set(0, 0, 0); P.yaw = 2.7; mech.s.air = 0; a1 = 0; }
  function orderStep(dt) {
    P.yaw = 2.62; const fl = form !== 'beast'; if (u > 1.1 && !a1) { a1 = 1; X.setForm(form, 1.3); parts.sparks({ x: SX, y: 1.5, z: 0 }, 60, 14, [9, 4, 1], [0, 0, 0]); } if (u > 2.6 && a1 === 1) { a1 = 2; mech.s.roar = 1.6; X.snd.fx('roar'); G.shake = .7; } if (a1 === 2 && u < 4) mech.s.roar = max(mech.s.roar, 1); if (fl && a1) { P.y = damp(P.y, 4.4 + sin(u * 1.6) * .25, 3, dt); mech.s.air = 1; mech.s.flap = 1; }
    const s = 1 - (1 - min(1, u / 8)) ** 2; look(SX + lerp(-6, 4.5, s), lerp(1.6, 2.4, s), lerp(16, fl ? 19 : 14.5, s), SX, fl ? 4.2 : 3.2, 0, 48);
  }
  // ---------- Tranh ----------
  function plateStep(dt) { look(SX, 3, 16, SX, 3, 0); if ((bo -= dt) > 0) return; bo = 1.5 + Math.random() * 1.3; nb++; if (i === 2) return; if (nb % 3 === 2 && B[cur.st][0]) sfx('roar', null, .8); else sfx(BED[cur.st] && nb % 2 ? BED[cur.st] : 'boom', null, .55); plate.shake(); }
  // ---------- Lật trang ----------
  function go(n) { const b = B[cur.st]; i = n; u = 0; X.post.cut = true; G.fade = n === 3 ? .6 : 0; G.flash = 0; bo = .35; if (n === 0) { room(); if (!base) buildBase(); show(base); nb = 0; } if (n === 2) sfx('horn'); if (n === 3) order(b); plate(PIC(cur.st, n), PIC(cur.st, n + 1)); slide(n, [NEWS, NEWS, GOV, HQ][n], b[1 + n], n === 3 ? (b[0] ? 'Cách hạ: ' : 'Lưu ý: ') + b[5] : ''); }
  T.brief = (st, then) => {
    cur = { st, then }; lockT = 0; const keep = { ...P }, form0 = mech.cur, stage = G.stage, time = G.time;
    X.startCine(1e9, (t, dt) => { mech.root.scale.setScalar(i === 3 ? 1 : 1e-4); G.time = time; u += dt; G.tsT = 1; i < 3 ? plateStep(dt) : orderStep(dt); }, () => {
      cur = null; slide(-1); plate(''); wipe(); S().calm = 0; mech.root.scale.setScalar(1); mech.s.roar = 0; Object.assign(P, keep); G.stage = stage; X.setForm(form0, 0); document.body.classList.remove('story'); then();
    }, []); document.body.classList.add('story'); go(0);
  };
  T.next = () => { if (!cur || G.mode !== 'play' || performance.now() - lockT < 250) return; lockT = performance.now(); X.snd.fx('click'); X.snd.ui?.('click'); i < 3 ? go(i + 1) : T.leave(); };
  T.leave = () => { const c = X.cine(); if (cur && c) c.t = c.dur; };
  T.drop = () => { if (!cur) return; cur = null; mech.root.scale.setScalar(1); slide(-1); plate(''); show(null); document.body.classList.remove('story'); };
  T.telling = () => !!cur; T.still = () => !!cur && i < 3 && u > .5; // tranh che kín màn hình: khỏi vẽ 3D
  T.lamps = (p1, p2, key) => { if (!cur) return; p1.position.set(SX - 9, 7, 8); p2.position.set(SX + 9, 6, 6); p1.color.set(0xffe2c0); p2.color.set(0xff9a5a); p1.intensity = 150; p2.intensity = 120; key.position.set(SX + 3, 14, 11); };
}
