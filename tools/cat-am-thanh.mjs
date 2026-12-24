// Cắt, căn điểm nổ và cân âm lượng các tiếng tải từ tiengdong.com -> assets/audio
// Dùng: node tools/cat-am-thanh.mjs <thư mục mp3 gốc>
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
const src = process.argv[2], SR = 44100;
// tên: [file gốc, bắt đầu, kết thúc, đỉnh, {loop: giây chồng mép, fi, fo}]
const C = {
  boom1: ['tieng-no-ngan-vang-doi', 0, 2.2, .95], boom2: ['tieng-bom-no-trong-phim-khoa-hoc-vien-tuong', .9, 3.0, .95], boom3: ['tieng-no-lon', 0, 3, .95],
  wall: ['tieng-sung-dai-bac-ban-vao-tuong-thanh', 0, 4.4, .95], rubble: ['tieng-sat-lo-dat-da', 1.9, 6.6, .8, { fi: .02 }], rocks: ['tieng-da-vo-roi-xuong', 0, 3.2, .8],
  glass: ['tieng-no-va-do-vo-do-thuy-tinh-tan-tan', .3, 3.1, .95],
  crash1: ['tieng-cu-va-cham-nang-khien-vat-hu-hong-roi-xuong', .1, 1.3, .95], crash2: ['tieng-cu-va-cham-nang-khien-vat-hu-hong-roi-xuong', 4.0, 5.2, .95], crash3: ['tieng-cu-va-cham-nang-khien-vat-hu-hong-roi-xuong', 8.0, 9.1, .95], crash4: ['tieng-cu-va-cham-nang-khien-vat-hu-hong-roi-xuong', 11.7, 13.0, .95],
  wreck: ['car-crash-skid-sound-effect', 11.2, 14.4, .95], skid: ['am-thanh-thang-xe', .1, 1.2, .7],
  clang: ['tieng-thanh-kiem-chem-vao-kim-loai-1-tieng', .235, .64, .8], groan: ['am-thanh-ma-sat-kim-loai-vang-vong', .3, 2.0, .7, { fi: .05, fo: .7 }], ticks: ['am-thanh-robot-loi-hoat-dong', .15, 1.1, .8], morph: ['hieu-ung-am-thanh-bien-hinh', .4, 2.1, .9, { fi: .02, fo: .3 }],
  whoosh: ['tieng-vung-dao-quo-gay-vut', .08, .6, .8, { fi: .03, raw: 1 }], fire: ['am-thanh-ma-thuat-lua-vut-qua', 0, 2.3, .9], zap: ['tieng-dien-no-am-thanh-thuc', 1.0, 3.3, .9], drone: ['tieng-fpv-drone-bay-ngang-qua-toc-do-cao', 4.9, 8, .8, { fi: .4, fo: .8, raw: 1 }],
  shot: ['tieng-sung-laze-ban', 1.6, 1.89, .8, { fo: .08 }], shot2: ['tieng-sung-laze-ban', 0, .55, .8, { fo: .15 }],
  roar1: ['tieng-cop-keu-hung-du', 20.2, 21.7, .95, { fo: .3 }], roar2: ['tieng-chua-son-lam-gam-ru', 21.4, 22.9, .95, { fo: .25 }], boss: ['tieng-keu-kinh-di-cua-sinh-vat-khung-long', 1.2, 6.4, .9, { fi: .1, fo: 1.5, raw: 1 }], bossdie: ['tieng-ram-cua-con-quai-vat-chet-dau-don', 0, 2.3, .95],
  bosshit: ['am-thanh-trung-don-tan-cong-ma-thuat', 1.62, 2.7, .9], core: ['am-thanh-lua-chon-dung', .03, .34, .7, { fo: .06 }], ring: ['am-thanh-phep-thuat-xuat-hien-ngan', .3, 1.9, .7, { fo: .5 }], win: ['am-thanh-chuc-mung-chien-thang', 0, 3, .9],
  riser: ['riser-sound-effect', 1.4, 3.0, .8, { raw: 1, fi: .2, fo: .02 }], hit: ['tieng-buum-keo-dai-vang-vong-kinh-di', 0, 5, .9, { fo: 2.5 }], sonar: ['tieng-bip-tu-may-do-tim-radar', 0, 2.3, .7], splash: ['tieng-song-bien-vo-vao-bo', 0, 0, .95],
  click: ['tieng-nhan-vao-nut-may-tinh', 1.2, 1.384, .8, { fo: .02 }], hover: ['tieng-nhan-vao-nut-may-tinh', .1, .2, .6, { fo: .02 }],
  Lengine: ['tieng-dong-co-xe-tai-chay-khong-tai', .3, 5.3, .85, { loop: .5 }], Lwind: ['tieng-gio-thoi-manh-co-tuyet', 1.4, 8.8, .8, { loop: 1.4 }], Lsea: ['am-thanh-moi-truong-duoi-nuoc-sau', 1, 11, .8, { loop: 1.5 }], Lcity: ['am-thanh-moi-truong-dong-nguoi-nhon-nhip', 3, 13, .8, { loop: 1.5 }], Lalarm: ['tieng-chuong-canh-bao-dien-tu-vien-tuong', .05, 4.05, .7, { loop: .02 }], bubbles: ['tieng-bong-bong-tu-day-bien', 1.8, 4.0, .8, { fi: .05, fo: .6, raw: 1 }],
};
const run = (a, input) => { const r = spawnSync('ffmpeg', a, { input, maxBuffer: 1 << 29 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
let sum = 0; for (const [n, [f, a, b, pk, o = {}]] of Object.entries(C)) {
  const raw = run(['-v', 'error', '-i', `${src}/${f}.mp3`, '-ac', '1', '-ar', SR, '-f', 'f32le', '-']), all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), amp = d => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return m; };
  let d = all.slice(a * SR, b ? b * SR : undefined);
  if (n === 'splash') { let best = 0, at = 0; const W = SR >> 1; for (let i = 0; i + W < all.length; i += W >> 2) { let e = 0; for (let j = 0; j < W; j += 8) e += all[i + j] ** 2; if (e > best) { best = e; at = i; } } d = all.slice(Math.max(0, at - SR * .15), at + SR * 2.6); }
  let m = amp(d); if (!o.loop && !o.raw) { let i = 0; while (i < d.length && Math.abs(d[i]) < m * .12) i++; d = d.slice(Math.max(0, i - 130)); m = amp(d); }
  if (o.loop) { const X = Math.round(o.loop * SR), L = d.length - X, e = d.slice(0, L); for (let i = 0; i < X; i++) { const k = i / X; e[i] = d[i] * Math.sqrt(k) + d[L + i] * Math.sqrt(1 - k); } d = e; m = amp(d); }
  else { const fi = (o.fi ?? .002) * SR, fo = (o.fo ?? Math.min(.35, d.length / SR * .3)) * SR; for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, i / fi, (d.length - i) / fo); }
  for (let i = 0; i < d.length; i++) d[i] *= pk / m;
  run(['-v', 'error', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', '-', '-c:a', 'libmp3lame', '-b:a', n[0] === 'L' ? '64k' : '80k', '-y', `assets/audio/${n}.mp3`], Buffer.from(d.buffer));
  sum += statSync(`assets/audio/${n}.mp3`).size; let e = 0; for (const v of d) e += v * v; console.log(n.padEnd(9), (d.length / SR).toFixed(2) + 's', 'rms', (20 * Math.log10(Math.sqrt(e / d.length))).toFixed(1));
}
console.log('Tổng', (sum / 1024 | 0) + ' KB');
