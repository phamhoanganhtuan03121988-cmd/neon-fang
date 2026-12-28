import * as THREE from 'three';
import { detail, plate, spike, tooth, feather, piston, bellows, pipe, gear, fender, curved, hull, shell, sabre, rib, wheel, rbox } from './geo.js';
import { VH } from './garage.js';
import { U, NOISE, clamp, lerp, smooth, rng, R, LITE } from './core.js';
import { Form, CLS, COL, RED, DK, CH, GUN, WHITE, EYE, ORG, STEEL, EDGE, RED2, BLK, BONE, V, sin, cos, PI, max, min, abs } from './form.js';
import { BUILD, CAR } from './beasts.js';
export function truck() {
  const f = new Form(); f.bone('body', 'root', [0, 0, 0]); const b = 'body', q = (c, ...a) => f.add(c, b, ...a);
  q('D', [0, .78, .2], [1.0, .4, 8.4]); q('D', [0, 1.05, -2.9], [1.5, .9, 2.4]);
  // lưới tản nhiệt, cản, đèn
  q('C', [0, 1.72, -4.28], [1.6, 1.75, .16]); q('D', [0, 1.7, -4.33], [1.36, 1.5, .14], [0, 0, 0], [.01, .01, .012]); for (let i = 0; i < 17; i++) q('C', [-.62 + i * .0775, 1.7, -4.4], [.03, 1.5, .09]); for (const y of [1.2, 1.7, 2.2]) q('C', [0, y, -4.37], [1.36, .03, .06]); q('C', [0, 2.5, -4.42], [.5, .14, .05]);
  q('T', [.34, 3.78, -1.0], [.13, .7, .13], [PI / 2, 0, 0]); q('T', [-.34, 3.78, -.95], [.13, .85, .13], [PI / 2, 0, 0]); q('X', [0, 2.3, -4.36], [.2, .08, .04]); for (const s of [-1, 1]) q('K', [s * .5, 2.62, -2.0], [.03, .6, .03], [-.2, 0, s * 1.0]);
  q('C', [0, .62, -4.62], [2.62, .5, .34]); q('C', [0, .98, -4.55], [2.2, .12, .2]); q('B', [0, 2.72, -4.2], [.12, .3, .3], [.3, 0, 0]); q('D', [0, .6, -4.8], [.9, .2, .05]);
  for (const s of [-1, 1]) {
    q('C', [s * 1.05, 1.5, -4.05], [.56, .36, .5]); for (const k of [0, 1]) q('L', [s * (.92 + k * .27), 1.5, -4.32], [.21, .24, .06], [0, 0, 0], [13, 12, 10]); q('L', [s * 1.05, .62, -4.8], [.3, .16, .04], [0, 0, 0], [8, 5, 2]);
    // mui: nhiều tấm rời, lộ khe tối như phim
    for (let i = 0; i < 4; i++) { const z = -3.95 + i * .56, w = .78 + i * .03, y = 1.95 + i * .035; q('R', [s * w, y - .15, z], [.12, .9, .52], [0, 0, s * .06]); q('Q', [s * (w - .4), y + .27, z], s > 0 ? [.46, .4, .53] : [.4, .46, .53], [0, 0, s > 0 ? 0 : PI / 2]); q('C', [s * (w + .065), y - .3, z], [.02, .05, .5]); }
    for (let i = 0; i < 5; i++) q('D', [s * .9, 1.75, -2.75 + i * .1], [.06, .4, .05]);
    q('N', [s * 1.08, .62, -3.3], [.62, 1.62, 1.62]); q('R', [s * 1.08, .95, -2.25], [.6, .1, .7], [.5, 0, 0]); q('R', [s * 1.1, 1.12, -4.1], [.5, .3, .42]);
    q('W', [s * 1.06, .56, -3.3], [.42, 1.12, 1.12]); for (const z of [2.1, 3.3]) { q('W', [s * 1.1, .56, z], [.34, 1.12, 1.12]); q('W', [s * .72, .56, z], [.34, 1.12, 1.12]); q('N', [s * .92, .62, z], [.8, 1.36, 1.36], [0, 0, 0], DK); }
    // cabin
    q('R', [s * 1.12, 1.55, -1.25], [.14, .62, 1.25]); q('R', [s * 1.12, 2.12, -1.25], [.13, .44, 1.25]); q('R', [s * 1.08, 2.75, -1.75], [.1, .85, .12], [-.22, 0, 0]); q('R', [s * 1.1, 2.75, -.72], [.12, .85, .2]); q('X', [s * 1.05, 2.72, -1.2], [.05, .72, .95]); q('B', [s * 1.21, 2.0, -.85], [.05, .06, .22]);
    q('C', [s * 1.52, 2.7, -1.85], [.07, .78, .3]); q('X', [s * 1.52, 2.7, -1.69], [.05, .7, .26], [0, 0, 0], [.2, .22, .26]); q('T', [s * 1.32, 2.4, -1.85], [.04, .42, .04], [0, 0, PI / 2]); q('T', [s * 1.32, 2.95, -1.85], [.05, .45, .05], [0, 0, PI / 2]); q('R', [s * .4, 3.46, -1.1], [.8, .16, .85]); q('Q', [s * .78, 3.16, -1.1], s > 0 ? [.42, .38, .86] : [.38, .42, .86], [0, 0, s > 0 ? 0 : PI / 2]); q('R', [s * .6, 3.4, -.55], [1.0, .24, .4]); q('X', [s * .56, 2.82, -1.92], [1.0, .74, .05], [-.24, 0, 0]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) q('R', [s * 1.16, 1.5 + j * .82, .05 + i * .78], [.13, .76, .73]); for (let i = 0; i < 2; i++) { q('R', [s * .4, 3.93, .05 + i * .78], [.82, .12, .75]); q('Q', [s * .79, 3.55, .05 + i * .78], s > 0 ? [.44, .43, .76] : [.43, .44, .76], [0, 0, s > 0 ? 0 : PI / 2]); } q('X', [s * 1.225, 2.75, .05], [.03, .34, .5]); q('C', [s * 1.235, 2.75, .05], [.02, .42, .58]); for (let i = 0; i < 3; i++) q('L', [s * 1.24, 1.22, -1.5 + i * 1.1], [.03, .06, .14], [0, 0, 0], [6, 2.6, .4]); q('D', [s * 1.21, 1.72, -1.25], [.02, .04, 1.2]); q('D', [s * 1.19, 2.32, -.62], [.03, 1.7, .035]); q('G', [s * 1.24, .82, -.75], [.05, .3, .3]); q('R', [s * .6, 2.6, .88], [1.1, 2.2, .1], [0, 0, 0], [.35, .03, .02]); q('A', [s * .5, 3.65, -.5], [.95, .8, .3], [-.75, 0, 0]);
    // ống xả, bình dầu, bậc
    q('T', [s * 1.36, 3.0, .98], [.24, 3.4, .24]); q('T', [s * 1.36, 2.4, .98], [.34, 1.4, .34], [0, 0, 0], GUN); q('B', [s * 1.36, 4.72, 1.05], [.2, .3, .2], [.5, 0, 0]);
    q('T', [s * 1.05, .82, -.75], [.68, 1.7, .68], [PI / 2, 0, 0]); q('T', [s * 1.05, .82, .75], [.6, 1.0, .6], [PI / 2, 0, 0]); q('C', [s * 1.2, .5, -1.7], [.3, .08, .5]); q('C', [s * 1.2, .95, -1.7], [.3, .08, .5]); q('H', [s * 1.05, .82, -.4], [.72, .72, .8]); q('H', [s * 1.05, .82, -1.1], [.72, .72, .8]);
    q('L', [s * .85, 1.02, 4.25], [.4, .14, .05], [0, 0, 0], [7, .3, .15]); q('D', [s * .9, .65, 4.15], [.75, .7, .05]); q('D', [s * .45, 1.0, 2.5], [.14, .24, 3.4]);
  }
  for (let i = 0; i < 4; i++) q('R', [0, 2.59 + i * .037, -3.95 + i * .56], [.86 + i * .06, .1, .53]); q('C', [0, 2.7, -3.1], [.05, .05, 2.2], [-.066, 0, 0]); for (let i = 0; i < 5; i++) q('L', [-.8 + i * .4, 3.58, -1.45], [.14, .1, .12], [0, 0, 0], [7, 3, .5]);
  q('R', [0, 3.38, -1.72], [2.2, .1, .5], [.3, 0, 0], [.4, .03, .02]); q('C', [0, 1.2, 2.6], [1.1, .12, 1.3]); q('K', [0, 1.3, 2.6], [.9, .1, .9]); q('G', [0, 1.15, 1.6], [.2, .7, .7], [0, 0, 1.57]); q('K', [0, .6, 2.1], [.16, 2.2, .16], [0, 0, 1.57]); q('K', [0, .6, 3.3], [.16, 2.2, .16], [0, 0, 1.57]); q('K', [0, .56, -3.3], [.16, 2.1, .16], [0, 0, 1.57]);
  // lưng buồng ngủ: khung, cửa lưới, thang leo, đèn làm việc, chắn bùn, biển số
  q('D', [0, 2.45, 1.225], [1.5, 1.9, .05]); q('C', [0, 3.46, 1.25], [1.7, .06, .07]); q('C', [0, 1.5, 1.25], [1.7, .06, .07]); for (let i = 0; i < 9; i++) q('D', [0, 1.75 + i * .1, 1.27], [.9, .045, .05], [.5, 0, 0], [.05, .05, .055]); q('R', [0, 3.0, 1.27], [1.3, .62, .07]); q('X', [0, 3.0, 1.31], [.9, .3, .03]); q('C', [0, 3.0, 1.3], [.98, .38, .03]);
  for (const s of [-1, 1]) { q('T', [s * .16 + .72, 2.6, 1.38], [.05, 2.3, .05]); q('C', [s * .82, 2.5, 1.26], [.05, 1.95, .06]); q('L', [s * .62, 3.62, 1.3], [.26, .12, .08], [0, 0, 0], [6, 5, 3.6]); q('L', [s * .2, 3.62, 1.3], [.12, .06, .06], [0, 0, 0], [6, .3, .15]); q('D', [s * .9, .32, 4.1], [.72, .5, .04], [0, 0, 0], [.02, .02, .022]); q('C', [s * .9, .16, 4.13], [.6, .06, .02]); q('T', [s * .5, 1.3, 1.9], [.07, 1.5, .07], [PI / 2 - .25, 0, 0], s > 0 ? [.4, .03, .02] : [.03, .1, .4]); q('L', [s * .38, 1.0, 4.28], [.14, .12, .04], [0, 0, 0], [6, 2.4, .3]); }
  for (let i = 0; i < 6; i++) q('T', [.72, 1.65 + i * .38, 1.38], [.035, .32, .035], [0, 0, PI / 2]); q('C', [0, .92, 4.2], [2.3, .1, .08]); q('C', [0, .62, 4.22], [.62, .24, .03], [0, 0, 0], [.75, .75, .7]);
  f.wheels = [...f.s.W]; return f;
}
export function beast() { // dáng mãnh thú: ngực nở, vai cao, lưng xuôi, đầu to ngẩng, bờm lưỡi thép
  const f = new Form(), sg = (c, ...a) => f.seg(c, ...a);
  f.bone('body', 'root', [0, 2.9, 0]); f.bone('chest', 'body', [0, .15, -1.1]); f.bone('hips', 'body', [0, -.1, 1.45]); f.bone('neck', 'chest', [0, .62, -.95], [.62, 0, 0]); f.bone('head', 'neck', [0, .08, -.95], [-.72, 0, 0], 1.42); f.bone('jaw', 'head', [0, -.2, .02], [-.08, 0, 0]);
  const c = 'chest', b = 'body', h = 'hips', H = 'head', J = 'jaw';
  // ---- đầu: ngắn, bè, trán giáp dốc, mày sụp che mắt
  f.add('D', H, [0, .08, -.2], [.86, .62, .95]); f.add('D', H, [0, .04, -.82], [.44, .26, .8], [.1, 0, 0], BLK); f.add('D', H, [0, -.05, -1.12], [.34, .12, .5], [0, 0, 0], BLK); f.add('L', H, [0, -.16, -.3], [.4, .12, .8], [0, 0, 0], [7, 2, .4]);
  sg('V', H, [0, .12, -.35], [0, -.02, -1.56], .54, .34, RED2, [0, 1, 0]); sg('V', H, [0, .36, .5], [0, .2, -1.08], .62, .36, RED, [0, 1, 0]); sg('U', H, [0, .5, .3], [0, .4, -.45], .16, .16, STEEL, [0, 1, 0]); sg('J', H, [0, .42, -.5], [0, .98, .75], .16, .34, STEEL, [0, 1, -.4]); f.add('D', H, [0, -.03, -1.33], [.3, .13, .14], [-.3, 0, 0], BLK);
  for (const s of [-1, 1]) {
    sg('V', H, [s * .66, .56, .15], [s * .17, .24, -1.08], .36, .34, RED, [s * .55, 1, -.25]); // mày
    f.add('L', H, [s * .4, .2, -.78], [.27, .055, .09], [0, -s * .72, s * .5], [15, 1.7, .5]); f.add('D', H, [s * .37, .18, -.7], [.42, .22, .16], [0, -s * .72, s * .45], [.008, .008, .01]);
    sg('V', H, [s * .5, .02, .45], [s * .36, -.08, -.92], .46, .34, RED, [s, .1, 0]); sg('V', H, [s * .34, .05, -.42], [s * .11, -.03, -1.62], .36, .3, RED2, [s, .35, -.1]); for (let i = 0; i < 3; i++) sg('U', H, [s * (.3 - i * .035), .17 - i * .02, -.78 - i * .15], [s * (.13 - i * .02), .25 - i * .03, -.84 - i * .15], .07, .12, GUN, [s * .3, 1, -.2]); sg('P', H, [s * .43, -.12, -.1], [s * .24, -.1, -1.2], .07, .07);
    // sừng đôi quét ra sau, vây má
    sg('K', H, [s * .36, .36, .1], [s * .5, .62, .3], .26, .26); sg('J', H, [s * .45, .52, .2], [s * .86, 1.12, 1.75], .3, .62, STEEL, [s * .1, -.8, 1]); sg('J', H, [s * .5, .3, .2], [s * 1.08, .52, 1.35], .24, .46, RED, [s * .6, -.6, .6]);
    for (let i = 0; i < 3; i++) sg('J', H, [s * .5, .08 - i * .16, .1 - i * .04], [s * (1.0 - i * .13), -.02 - i * .3, 1.0 - i * .15], .2, .38, i % 2 ? RED : GUN, [s, 0, .4]);
    // răng: nanh lớn phía trước
    for (let i = 0; i < 6; i++) { const z = -1.26 + i * .19, x = s * (.17 + i * .035), l = [.17, .36, .18, .24, .2, .16][i]; sg('Y', H, [x, -.07, z], [x * .96, -.1 - l, z + .05], .1 + (i === 1) * .05, .12 + (i === 1) * .05, BONE, [s, 0, 0]); }
    for (let i = 0; i < 6; i++) { const z = -1.1 + i * .18, x = s * (.15 + i * .034), l = [.32, .17, .21, .17, .2, .15][i]; sg('Y', J, [x, .0, z], [x * .97, .04 + l, z + .03], .1 + (i === 0) * .04, .11 + (i === 0) * .04, BONE, [s, 0, 0]); }
    sg('U', J, [s * .4, -.1, .15], [s * .16, -.1, -1.16], .32, .22, BLK, [s, -.2, 0]); sg('U', J, [s * .42, -.14, .22], [s * .29, -.16, -.62], .3, .26, RED, [s, -.35, 0]); sg('J', J, [s * .38, -.2, -.1], [s * .55, -.5, .72], .15, .28, GUN, [s, -.4, 0]); f.add('G', J, [s * .42, 0, .05], [.12, .4, .4]);
  }
  f.add('D', J, [0, -.1, -.5], [.42, .14, 1.1]); f.add('L', J, [0, -.01, -.35], [.24, .05, .6], [0, 0, 0], [5, 1.3, .3]); sg('U', J, [0, -.2, .1], [0, -.17, -1.2], .36, .2, BLK, [0, -1, 0]); sg('J', J, [0, -.18, -1.0], [0, -.5, -.72], .14, .2, GUN, [0, 0, -1]);
  // ---- cổ + bờm lưỡi thép ba tầng
  f.add('K', 'neck', [0, -.02, -.35], [1.0, 1.5, 1.0], [PI / 2, 0, 0]); for (const s of [-1, 1]) { sg('P', 'neck', [s * .34, -.42, .35], [s * .26, -.34, -.95], .2, .2); sg('U', 'neck', [s * .46, -.1, .3], [s * .38, -.05, -.9], .6, .3, BLK, [s, -.1, 0]); }
  sg('U', 'neck', [0, .46, .3], [0, .4, -.85], .7, .3, RED, [0, 1, 0]); for (let i = 0; i < 3; i++) sg('U', 'neck', [0, -.46 + i * .02, .1 - i * .3], [0, -.42, -.35 - i * .28], .6 - i * .05, .24, i % 2 ? GUN : BLK, [0, -1, 0]);
  for (const [z, n, r0, r1, L, w, o] of [[-.62, 9, .44, .86, .95, .3, 0], [-.2, 10, .54, 1.12, 1.25, .36, .5], [.22, 9, .62, 1.32, 1.5, .42, 0]]) for (let i = 0; i < n; i++) { const a = lerp(-.55, PI + .55, (i + .5) / n), k = 1 + .22 * sin(a), x = cos(a), y = sin(a); sg((i + o * 2) % 2 ? 'A' : 'J', 'neck', [x * r0, y * r0, z], [x * r1 * k, y * r1 * k, z + L * (i % 2 ? .82 : 1)], w, (i + o * 2) % 2 ? .22 : w * 1.3, (i + o * 2) % 2 ? (i % 4 === 1 ? RED2 : RED) : (i % 3 ? GUN : STEEL), [x, y, -.2]); }
  // ---- lồng ngực đặc, lưới tản nhiệt xe tải làm giáp ngực, lõi cháy phía sau
  f.add('D', c, [0, -.08, .05], [1.55, 1.75, 2.0]); f.add('D', c, [0, -.2, -.95], [1.2, 1.3, .5], [.12, 0, 0]); f.add('L', c, [0, -.28, -1.2], [.86, .8, .06], [.12, 0, 0], [6, 1.7, .35]);
  for (let i = 0; i < 9; i++) f.add('C', c, [-.4 + i * .1, -.28, -1.26], [.045, .9, .09], [.12, 0, 0]); f.add('C', c, [0, .2, -1.2], [1.02, .1, .16], [.12, 0, 0]); f.add('C', c, [0, -.76, -1.31], [.9, .1, .16], [.12, 0, 0]); sg('U', c, [0, -.72, -1.22], [0, -1.02, .5], .8, .32, BLK, [0, -1, -.1]); sg('U', c, [0, -.98, .2], [0, -.88, 1.3], .7, .28, GUN, [0, -1, 0]);
  sg('U', c, [0, .86, -.85], [0, .84, 1.05], .62, .34, BLK, [0, 1, 0]);
  for (const s of [-1, 1]) {
    sg('V', c, [s * .72, .55, -1.0], [s * .46, -1.05, -1.2], .78, .44, RED, [s * .6, 0, -1]); f.add('C', c, [s * .7, .16, -1.36], [.36, .26, .12], [0, s * .4, 0]); f.add('L', c, [s * .72, .16, -1.42], [.28, .17, .08], [0, s * .4, 0], [13, 12, 10]);
    sg('V', c, [s * .5, .74, .25], [s * .44, .6, 1.75], .74, .4, RED2, [s * .42, 1, 0]); sg('V', c, [s * .52, .84, -1.0], [s * .54, .8, .9], .86, .44, RED, [s * .42, 1, 0]);
    for (let i = 0; i < 4; i++) sg('U', c, [s * (.8 - i * .02), .5, .1 + i * .32], [s * (.72 - i * .05), -.78, .42 + i * .3], .42, .28, i % 2 ? BLK : RED, [s, -.05, 0]); for (let i = 0; i < 3; i++) f.add('L', c, [s * .8, -.1, .42 + i * .31], [.06, .75, .05], [.22, 0, 0], [6, 1.8, .35]);
    // ống xả dựng xiên sau vai
    sg('T', c, [s * .66, .7, .55], [s * .98, 1.72, 1.35], .3, .3, CH); sg('T', c, [s * .64, .62, .5], [s * .82, 1.2, .94], .42, .42, GUN); sg('T', c, [s * .5, .7, .85], [s * .74, 1.42, 1.5], .22, .22, CH);
    f.bone('ex' + (s > 0 ? 'R' : 'L'), c, [s * .98, 1.72, 1.35]); f.add('W', b, [s * .3, -.1, .3], [.2, .5, .5]); f.add('W', b, [s * .3, -.1, .8], [.2, .5, .5]);
  }
  // ---- eo thon, lưng xuôi
  f.add('K', b, [0, -.02, .45], [1.18, 1.7, 1.3], [PI / 2, 0, 0]); f.add('L', b, [0, -.05, .5], [1.1, .5, .9], [0, 0, 0], [4, 1.1, .2]); f.add('D', h, [0, .02, 0], [1.15, 1.1, 1.35]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) sg('U', b, [s * (.6 - i * .03), .5, -.15 + i * .38], [s * (.5 - i * .02), -.6, .12 + i * .34], .4, .26, i % 2 ? RED2 : BLK, [s, 0, 0]); sg('U', b, [s * .36, .64, -.2], [s * .4, .58, 1.2], .56, .28, RED, [s * .5, 1, 0]); sg('P', b, [s * .5, -.52, -.5], [s * .42, -.4, 1.2], .2, .2);
    sg('V', h, [s * .36, .6, -.65], [s * .24, .3, 1.25], .78, .4, RED, [s * .45, 1, 0]); sg('U', h, [s * .5, .3, .35], [s * .25, -.1, 1.15], .56, .28, BLK, [s, .3, .5]);
  }
  sg('U', b, [0, -.6, -.3], [0, -.45, 1.4], .6, .24, BLK, [0, -1, 0]);
  for (let i = 0; i < 8; i++) { const z = -1.75 + i * .48, y = 1.12 - max(0, i - 1) * .085, l = 1.05 - abs(i - 1.5) * .1; f.add('D', b, [0, y - .1, z], [.3, .3, .4], [0, 0, 0], BLK); sg('J', b, [0, y - .05, z], [0, y + l * .8, z + .95 * l], .17, .52 * l, i % 2 ? RED : STEEL, [0, 1, -.7]); if (i < 6) for (const s of [-1, 1]) sg('J', b, [s * .2, y - .08, z + .2], [s * .55, y + l * .42, z + .95], .12, .3 * l, GUN, [s * .4, 1, -.5]); }
  // ---- chân: bắp to, ống giáp loe, móng lớn
  const claw = (n, r, s) => { f.add('D', n, [0, .0, -.05], [r * 1.5, r * .8, r * 1.6]); sg('U', n, [0, .2, r * .75], [0, .06, -r * 1.25], r * 1.7, r * .55, RED, [0, 1, -.15]); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * r * .5, z = -r * (1.05 - abs(i - 1.5) * .12); sg('U', n, [x, .04, z + .1], [x * 1.18, -.02, z - r * .72], r * .46, r * .42, i % 2 ? BLK : GUN, [0, 1, 0]); sg('J', n, [x * 1.18, .06, z - r * .5], [x * 1.3, -r * .5, z - r * 1.65], r * .24, r * .5, EDGE, [0, 1, -.6]); } sg('J', n, [0, .05, r * .7], [0, -r * .3, r * 1.4], r * .2, r * .36, EDGE, [0, 1, .5]); };
  const joint = (n, r, s) => { f.add('K', n, [0, 0, 0], [r * 1.5, r * 1.9, r * 1.5], [0, 0, PI / 2]); f.add('G', n, [s * r * .95, 0, 0], [r * .4, r * 1.35, r * 1.35], [0, 0, 0], GUN); };
  for (const s of [-1, 1]) {
    const S = s > 0 ? 'R' : 'L', fu = 'fu' + S, fl = 'fl' + S, fp = 'fp' + S, hu = 'hu' + S, hl = 'hl' + S, hm = 'hm' + S, hp = 'hp' + S;
    f.bone(fu, c, [s * 1.2, .02, -.35], [-.35, 0, s * .07]); f.bone(fl, fu, [s * .06, -1.4, 0], [.55, 0, -s * .05]); f.bone(fp, fl, [0, -1.32, 0], [-.2, 0, 0]);
    joint(fu, .5, s); f.add('W', fu, [s * .3, -.02, .02], [.34, 1.12, 1.12]); sg('K', fu, [0, 0, 0], [s * .06, -1.4, 0], .52, .52); joint(fl, .33, s);
    // giáp vai ba lớp trùm bánh xe
    sg('V', fu, [s * .3, .62, .04], [s * .5, -.86, -.02], 1.5, .62, BLK, [s, .25, 0]); sg('V', fu, [s * .02, .9, .05], [s * .72, -.32, 0], 1.55, .8, RED, [s, .62, 0]); sg('V', fu, [s * -.12, 1.1, .1], [s * .72, .3, .04], 1.12, .62, RED2, [s * .8, 1, 0]); sg('U', fu, [s * .34, .98, .06], [s * .8, .1, .02], .14, .22, STEEL, [s, .62, 0]); for (let i = 0; i < 3; i++) sg('J', fu, [s * (.3 + i * .16), 1.02 - i * .24, .2 + i * .1], [s * (1.0 + i * .14), 1.86 - i * .5, 1.25 + i * .05], .24, .6, i === 1 ? RED : STEEL, [s * .5, .6, -.6]);
    sg('V', fu, [s * .34, -.25, -.1], [s * .28, -1.6, -.04], .8, .46, RED, [s, 0, -.25]); sg('U', fu, [s * .04, -.2, -.36], [s * .06, -1.3, -.26], .6, .34, BLK, [0, 0, -1]); sg('U', fu, [0, -.3, .36], [s * .05, -1.25, .24], .6, .32, GUN, [0, 0, 1]); sg('P', fu, [-s * .28, -.1, .1], [-s * .18, -1.25, .1], .22, .22);
    sg('K', fl, [0, 0, 0], [0, -1.3, 0], .42, .42); sg('U', fl, [s * .24, .18, 0], [s * .3, -1.28, 0], .78, .42, RED, [s, 0, 0]); sg('V', fl, [0, -1.3, -.34], [0, .42, -.3], .66, .4, RED, [0, 0, -1]); sg('U', fl, [-s * .22, -.1, 0], [-s * .24, -1.2, 0], .6, .24, BLK, [-s, 0, 0]); f.add('C', fl, [s * .1, -1.16, 0], [.72, .14, .78]); sg('P', fl, [s * .05, -.05, .3], [s * .05, -1.15, .26], .22, .22);
    for (let i = 0; i < 3; i++) sg('J', fl, [s * .2, .05 - i * .4, .2], [s * (.42 - i * .04), .62 - i * .42, 1.05 - i * .16], .17, .46, i === 1 ? RED : STEEL, [s * .2, -.8, .8]); f.add('L', fl, [s * .47, -.5, -.02], [.05, .5, .07], [0, 0, 0], [7, 2, .4]); claw(fp, .5, s);
    f.bone(hu, h, [s * .82, 0, .1], [.5, 0, s * .06]); f.bone(hl, hu, [s * .04, -1.2, 0], [-1.15, 0, 0]); f.bone(hm, hl, [0, -1.08, 0], [.8, 0, 0]); f.bone(hp, hm, [0, -.62, 0], [-.15, 0, 0]);
    joint(hu, .48, s); f.add('W', hu, [s * .22, -.05, .05], [.3, 1.05, 1.05]); sg('K', hu, [0, 0, 0], [s * .04, -1.2, 0], .56, .56); sg('V', hu, [s * .2, .5, .12], [s * .34, -1.42, -.1], 1.36, .62, BLK, [s, .1, 0]); sg('V', hu, [s * .24, .82, .1], [s * .52, -.8, .0], 1.3, .7, RED, [s, .25, 0]); sg('U', hu, [s * .56, .5, .06], [s * .7, -.3, .03], .13, .2, STEEL, [s, .2, 0]); sg('U', hu, [0, .1, -.38], [0, -1.16, -.3], .66, .4, RED2, [0, 0, -1]); sg('U', hu, [0, .1, .42], [0, -1.0, .28], .68, .36, GUN, [0, 0, 1]); sg('J', hu, [s * .5, .3, .3], [s * .72, .86, 1.2], .2, .5, STEEL, [s * .3, .6, -.6]);
    joint(hl, .32, s); sg('K', hl, [0, 0, 0], [0, -1.08, 0], .38, .38); sg('V', hl, [s * .18, .2, 0], [s * .16, -1.25, 0], .88, .52, RED, [s, 0, 0]); sg('U', hl, [0, .2, -.24], [0, -.95, -.2], .5, .32, BLK, [0, 0, -1]); sg('P', hl, [0, -.05, .28], [0, -1.0, .2], .2, .2); sg('J', hl, [0, .1, -.3], [0, .5, -.75], .16, .3, STEEL, [0, .5, -1]);
    joint(hm, .24, s); sg('K', hm, [0, 0, 0], [0, -.6, 0], .32, .32); sg('U', hm, [s * .12, .18, 0], [s * .14, -.64, 0], .66, .4, RED2, [s, 0, 0]); sg('J', hm, [0, .05, .15], [0, .5, .68], .14, .3, STEEL, [0, -.5, 1]); sg('U', hm, [0, .05, -.18], [0, -.6, -.16], .42, .24, BLK, [0, 0, -1]); claw(hp, .48, s);
  }
  // ---- đuôi: đốt giáp, chùm lưỡi đao ở chóp
  let p = h; for (let i = 0; i < 9; i++) { const n = 't' + i, r = .56 * (1 - i * .075); f.bone(n, p, [0, i ? 0 : .12, i ? .5 : .7], [i < 3 ? .1 : -.13, 0, 0]); f.add('K', n, [0, 0, .25], [r * .85, .54, r * .85], [PI / 2, 0, 0]); sg('U', n, [0, r * .36, -.06], [0, r * .33, .58], r * 1.1, r * .5, i % 2 ? RED2 : RED, [0, 1, 0]); for (const s of [-1, 1]) sg('U', n, [s * r * .4, -.02, -.04], [s * r * .38, -.02, .56], r * .8, r * .4, BLK, [s, 0, 0]); sg('J', n, [0, r * .5, .05], [0, r * 1.35, .72], r * .26, r * .8, i % 2 ? GUN : STEEL, [0, 1, -.6]); p = n; }
  sg('J', 't8', [0, 0, .35], [0, .35, 2.3], .2, .8, EDGE, [0, -1, 0]); for (const s of [-1, 1]) { sg('J', 't8', [s * .05, 0, .3], [s * .72, .12, 1.5], .16, .6, STEEL, [-s, 0, .2]); sg('J', 't7', [s * .1, 0, .3], [s * .75, .1, 1.05], .14, .45, RED, [-s, 0, .2]); } return f;
}
export function eagle() {
  const f = new Form(); f.bone('body', 'root', [0, 0, 0]); f.bone('neck', 'body', [0, .3, -1.5], [.35, 0, 0]); f.bone('head', 'neck', [0, .1, -1.05], [-.4, 0, 0], 1.15); f.bone('jaw', 'head', [0, -.16, -.1], [-.12, 0, 0]); f.bone('tail', 'body', [0, 0, 1.7]);
  const b = 'body'; f.add('K', b, [0, 0, 0], [.95, 3.2, .85], [PI / 2, 0, 0]); f.add('D', b, [0, .1, -.6], [1.0, .75, 1.5]); f.add('L', b, [0, -.3, -.4], [.6, .3, 1.4], [0, 0, 0], ORG);
  for (let i = 0; i < 9; i++) { const z = -1.5 + i * .38, r = 1.5 - abs(i - 2.6) * .13; f.add('H', b, [0, -.05, z], [r, r * .95, 1.5]); f.seg('S', b, [0, .5, z], [0, 1.0, z + .8], .3, .15, i % 2 ? GUN : [.4, .03, .02], [1, 0, 0]); }
  for (let i = 0; i < 6; i++) f.add('H', 'neck', [0, 0, .25 - i * .22], [.85 - i * .06, .85 - i * .06, 1.1]); f.add('K', 'neck', [0, 0, -.3], [.5, 1.3, .5], [PI / 2, 0, 0]);
  const h = 'head', j = 'jaw'; f.add('D', h, [0, .08, -.3], [.55, .5, .8]); f.seg('A', h, [0, .28, .35], [0, .22, -.95], .62, .4, RED, [0, 1, 0]); f.seg('B', h, [0, .1, -.6], [0, -.25, -1.65], .42, .4, [.9, .75, .45], [0, 1, 0]); f.seg('B', h, [0, .16, -.5], [0, .06, -1.35], .5, .35, CH, [0, 1, 0]); f.seg('B', j, [0, -.02, -.1], [0, -.08, -1.05], .32, .2, GUN, [0, 1, 0]); f.add('L', h, [0, -.1, -.4], [.24, .1, .5], [0, 0, 0], ORG);
  for (const s of [-1, 1]) {
    f.add('L', h, [s * .29, .16, -.42], [.06, .1, .2], [0, 0, s * .3], EYE); f.seg('A', h, [s * .28, .1, .3], [s * .2, .05, -.8], .36, .25, RED, [s, 0, 0]); for (let i = 0; i < 4; i++) f.seg(i % 2 ? 'A' : 'S', h, [s * .15, .3 - i * .1, .1], [s * (.25 + i * .16), .75 - i * .22, 1.1 + i * .05], .2, .1, i % 2 ? RED : GUN, [0, 1, 0]);
    for (let i = 0; i < 4; i++) { f.seg('A', b, [s * .4, .45 - i * .26, -1.55], [s * .5, .35 - i * .26, .4 + i * .3], .5, .3, i % 2 ? DK : RED, [s, 1 - i * .5, 0]); f.seg('A', b, [s * .4, .3 - i * .22, .1], [s * .3, .2 - i * .15, 1.8], .42, .25, i % 2 ? RED : DK, [s, .8 - i * .5, 0]); }
    f.seg('T', b, [s * .35, -.35, -1.4], [s * .3, -.3, 1.6], .12, .12); f.seg('T', b, [s * .5, .3, -1.2], [s * .35, .25, 1.6], .1, .1); f.add('W', b, [s * .45, .1, -.8], [.26, .85, .85]); f.add('W', b, [s * .3, -.05, 0], [.24, .7, .7]); f.add('W', b, [s * .28, 0, .8], [.2, .6, .6]); f.add('W', b, [s * .2, 0, 1.3], [.18, .45, .45]); f.add('N', b, [s * .62, .12, -.8], [.4, 1.2, 1.2]);
    f.add('T', b, [s * .55, -.45, 1.5], [.5, 1.1, .5], [PI / 2, 0, 0], GUN); f.add('L', b, [s * .55, -.45, 2.08], [.32, .32, .06], [0, 0, 0], [12, 5, 1.4]);
    const S = s > 0 ? 'R' : 'L'; f.bone('w1' + S, b, [s * .6, .3, -.7]); f.bone('w2' + S, 'w1' + S, [s * 2.5, 0, 0]); f.bone('w3' + S, 'w2' + S, [s * 2.9, 0, 0]); const len = [2.5, 2.9, 2.6];
    for (let k = 0; k < 3; k++) {
      const n = 'w' + (k + 1) + S, L = len[k], z1 = [-.7, .55, .9][k], z0 = [0, -.7, -.15][k], r = .22 - k * .05; f.b[n].position.z += k === 1 ? -.7 : k === 2 ? 0 : 0;
      f.seg('K', n, [0, 0, 0], [s * L, 0, 0], r * 2, r * 2); f.seg('T', n, [0, .12, .14], [s * L, .1, .12], .1, .1); f.seg('T', n, [0, -.12, .2], [s * L, -.08, .16], .09, .09); f.add('G', n, [0, 0, 0], [.3, .6, .6], [0, PI / 2, 0]); f.add('K', n, [0, 0, 0], [.5, .5, .5]);
      for (let i = 0; i < 4; i++) { const x = s * L * (i + .1) / 4; f.seg('A', n, [x, .1, -.12], [x + s * L * .3, .1, -.12], .5, .3, i % 2 ? RED : [.5, .035, .02], [0, .8, -1]); if (i % 2) f.seg('S', n, [x, .1, -.1], [x + s * .5, .35, -.6], .16, .1, GUN, [0, 1, 0]); }
      const nf = [7, 9, 10][k]; for (let i = 0; i < nf; i++) { const t = (i + .5) / nf, x = s * L * t, a = k === 2 ? t * 1.05 : k === 1 ? .12 * t : 0, Lf = k === 2 ? 3.4 - t * .9 : k === 1 ? 2.7 + t * .6 : 2.2 + t * .4; f.seg('F', n, [x, -.02 - i * .006, .05], [x + s * Math.sin(a) * Lf, -.1, Math.cos(a) * Lf], k === 2 ? .44 : .46, .1, i % 3 === 1 ? [.05, .05, .056] : [.014, .015, .018], [0, 1, 0]); f.seg('F', n, [x, .07, 0], [x + s * Math.sin(a) * Lf * .6, .0, Math.cos(a) * Lf * .62], .43, .12, RED, [0, 1, 0]); f.seg('F', n, [x + .1, .13, -.05], [x + .1 + s * Math.sin(a) * Lf * .3, .09, Math.cos(a) * Lf * .33], .4, .12, i % 2 ? [.3, .3, .32] : [.36, .025, .015], [0, 1, 0]); }
    }
    f.bone('lg' + S, b, [s * .4, -.45, .7], [.9, 0, 0]); f.bone('lk' + S, 'lg' + S, [0, -.8, 0], [-2.2, 0, 0]); f.limb('lg' + S, .8, .27, s, false); f.limb('lk' + S, .7, .18, s, false); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .13; f.seg('Y', 'lk' + S, [x, -.7, 0], [x * 2.2, -1.25, i === 3 ? .35 : -.3], .11, .13); }
  }
  for (let i = 0; i < 11; i++) { const a = (i - 5) * .13; f.seg('F', 'tail', [sin(a) * .3, -abs(i - 5) * .015, 0], [sin(a) * 3.1, -abs(i - 5) * .05, cos(a) * 3.1], .5, .1, i % 2 ? [.06, .06, .07] : RED, [0, 1, 0]); } f.add('D', 'tail', [0, 0, .1], [.7, .35, .7]); f.seg('A', 'tail', [0, .1, -.4], [0, .1, .9], .8, .4, RED, [0, 1, 0]); return f;
}
export function shark() {
  const f = new Form(), N = 10, SK = [.018, .02, .026], SK2 = [.045, .048, .056], prof = [1.0, 1.22, 1.32, 1.28, 1.15, .98, .78, .58, .4, .26]; f.bone('body', 'root', [0, 0, 0]); f.bone('s0', 'body', [0, 0, -2.4]); for (let i = 1; i < N; i++) f.bone('s' + i, 's' + (i - 1), [0, 0, .8]);
  for (let i = 0; i < N; i++) {
    const n = 's' + i, r = prof[i], r2 = prof[min(N - 1, i + 1)]; f.add('K', n, [0, 0, .3], [r * .9, .8, r], [PI / 2, 0, 0]); f.add('H', n, [0, 0, 0], [r * 1.8, r * 1.95, 1.5], [0, 0, 0], GUN); if (i % 2 === 0) f.add('G', n, [0, 0, .2], [.2, r, r], [0, PI / 2, 0]);
    const m = i < 7 ? 11 : 7; for (let k = 0; k < m; k++) { const a = (k + (i % 2) * .5) / m * PI * 2, c = cos(a), s = sin(a), top = s > .1; f.seg('A', n, [c * r * .92, s * r, -.25], [c * r2 * .95, s * r2, 1.15], r * .92, .24, k % 4 === 1 && i % 3 === 1 ? [.4, .03, .02] : top ? SK : SK2, [c, s, 0]); }
    f.seg('S', n, [0, r * .95, 0], [0, r * 1.05 + .45, .9], .24, .12, GUN, [1, 0, 0]); if (i < 4) for (const s of [-1, 1]) f.seg('T', n, [s * r * .98, .15, -.4], [s * r2 * .98, .12, .5], .1, .1);
  }
  f.bone('head', 's0', [0, .1, -.5], [0, 0, 0]); f.bone('jaw', 'head', [0, -.42, .1], [-.2, 0, 0]); const h = 'head', j = 'jaw';
  f.add('D', h, [0, .12, -.7], [1.55, .95, 1.7]); f.add('D', h, [0, .16, -1.9], [1.0, .55, 1.3]); f.seg('A', h, [0, .5, .5], [0, .32, -2.0], 1.3, .6, SK, [0, 1, 0]); f.seg('A', h, [0, .42, -1.0], [0, .16, -3.0], 1.05, .5, SK, [0, 1, 0]); f.add('L', h, [0, -.2, -.6], [.7, .1, 1.2], [0, 0, 0], [6, .7, .3]);
  for (const s of [-1, 1]) {
    f.seg('A', h, [s * .85, .32, .5], [s * .5, .2, -2.3], 1.0, .55, SK, [s, .4, 0]); f.seg('A', h, [s * .82, -.05, .4], [s * .42, .02, -2.4], .75, .42, SK2, [s, -.1, 0]); f.seg('S', h, [s * .5, .5, -.8], [s * .8, .85, .7], .3, .15, GUN, [s, 1, 0]);
    for (let i = 0; i < 3; i++) f.add('L', h, [s * (1.12 - i * .13), .3 - i * .02, -.35 - i * .42], [.12, .15, .28], [0, s * .22, s * .3], [12, .9, .5]); for (let i = 0; i < 5; i++) f.add('L', 's1', [s * 1.18, .05, -.35 + i * .22], [.12, 1.0 - abs(i - 2) * .12, .08], [0, 0, s * .05], [10, .8, .4]);
    for (let i = 0; i < 10; i++) { const z = -.3 - i * .225, x = s * (.74 - i * .045), l = i % 2 ? .5 : .36; f.seg('Y', h, [x, -.08, z], [x * .9, -.1 - l, z + .06], .14, .15, undefined, [s, 0, 0]); f.seg('Y', j, [x * .92, .0, z + .15], [x * .85, l * .85, z + .1], .13, .14, undefined, [s, 0, 0]); }
    f.seg('A', j, [s * .66, -.14, .3], [s * .26, -.1, -2.4], .8, .4, SK2, [s, -.5, 0]); f.seg('C', j, [s * .6, -.05, .1], [s * .28, -.05, -2.2], .18, .24, GUN, [s, 0, 0]);
    const S = s > 0 ? 'R' : 'L'; f.bone('pf' + S, 's2', [s * .95, -.45, -.1], [0, 0, -s * .3]); for (let i = 0; i < 9; i++) f.seg('F', 'pf' + S, [s * i * .16, 0, -.3 + i * .16], [s * (1.7 + i * .16), 0, .7 + i * .26], .42, .14, i % 3 === 1 ? RED : SK, [0, 1, 0]); f.seg('T', 'pf' + S, [0, 0, -.35], [s * 2.2, 0, .7], .13, .1); f.add('W', 's2', [s * 1.0, -.4, 0], [.3, .7, .7]); f.add('W', 's1', [s * .4, 0, 0], [.3, .7, .7]); f.add('W', 's3', [s * .4, 0, 0], [.3, .7, .7]); f.add('W', 's5', [s * .3, 0, 0], [.25, .5, .5]); f.add('W', 's4', [s * .3, 0, .2], [.25, .5, .5]); f.add('N', 's2', [s * .98, -.4, 0], [.4, 1, 1], [0, 0, 0], SK); for (let i = 0; i < 4; i++) f.seg('F', 's6', [s * .4, -.3, i * .1], [s * 1.1, -.65, .8 + i * .14], .3, .1, SK, [0, 1, 0]);
  }
  f.add('D', j, [0, -.12, -1.0], [.8, .2, 2.1]); f.seg('A', j, [0, -.2, .3], [0, -.16, -2.55], 1.0, .36, SK2, [0, -1, 0]);
  for (let i = 0; i < 9; i++) f.seg('F', 's3', [0, .9, -.5 + i * .17], [0, 3.0 - i * .24, 1.15 + i * .07], .46, .14, i % 3 === 1 ? RED : SK, [1, 0, 0]); f.bone('fin', 's9', [0, 0, .5]); for (let i = 0; i < 10; i++) { f.seg('F', 'fin', [0, .05, i * .05], [0, 2.7 - i * .22, 1.9 - i * .06], .36, .12, i % 4 === 1 ? RED : SK, [1, 0, 0]); f.seg('F', 'fin', [0, -.05, i * .05], [0, -1.9 + i * .16, 1.4 - i * .05], .32, .12, i % 4 === 1 ? RED : SK, [1, 0, 0]); } return f;
}
// ---------- Chuyển động từng loài ----------
const pose = (f, n, x = 0, y = 0, z = 0) => { const o = f.b[n]; if (!o) return; o.rotation.set(o.rest.x + x, o.rest.y + y, o.rest.z + z); };
const ANIM = {
  truck(f, s) { const b = f.b.body; b.position.y = sin(s.t * 31) * .012 + sin(s.t * 7) * .015; b.rotation.set(-s.acc * .02, 0, s.steer * -.045); for (const w of f.wheels) w.spin = true; },
  beast(f, s) {
    const g = clamp(s.speed / 42, 0, 1), a = s.air, p = s.ph, run = g * (1 - a), idle = 1 - g; const w = f.gait ?? 1; f.b.body.position.y = (f.y0 ?? 2.86) + run * (sin(p * 2 + .6) * .1 + sin(p + .5) * .22 * w) - (1 - g) * .02 * sin(s.t * 2) + s.crouch * -.5; f.b.body.rotation.set(run * cos(p + .3) * .11 * w + a * s.vy * .018, 0, -s.steer * .16);
    pose(f, 'chest', run * sin(p + .2) * .13, -s.steer * .1); pose(f, 'hips', -run * sin(p + .2) * .2, s.steer * .12); pose(f, 'neck', -run * cos(p) * .12 + s.roar * (f.bi ? .16 : .55) + a * .1, -s.steer * .18); pose(f, 'head', run * cos(p + .5) * .1 + s.roar * (f.bi ? .12 : -.2), -s.steer * .2, s.roar * sin(s.t * 40) * .04); pose(f, 'jaw', -s.roar * .75 - .06 * run * (1 + sin(p)) - .05 * idle * sin(s.t * 2));
    const L = (S, o, claw) => { const q = p + o, sw = sin(q), lift = max(0, cos(q)); pose(f, 'fu' + S, run * sw * .85 + a * .9 + claw * 1.3, 0, claw * .3); pose(f, 'fl' + S, run * lift * 1.15 + a * .3 - claw * .6 * 0, 0, 0); pose(f, 'fp' + S, -run * (lift * 1.3 + sw * .4) + a * -.5); }, H = (S, o) => { const q = p + o, sw = sin(q), lift = max(0, cos(q)); pose(f, 'hu' + S, run * sw * .8 - a * .9); pose(f, 'hl' + S, -run * lift * .8 + a * .5); pose(f, 'hm' + S, run * lift * .5 - a * .3); pose(f, 'hp' + S, -run * (lift * .7 + sw * .5)); };
    if (f.bi) { pose(f, 'fuL', -.3 + s.claw * .9); pose(f, 'fuR', -.3 + (s.clawR || 0) * .9); H('L', 0); H('R', PI); } else { const d = f.trot ? PI : .55; L('L', 0, s.claw); L('R', d, s.clawR || 0); H('L', f.trot ? PI + .5 : 2.7); H('R', f.trot ? .5 : 3.2); } for (let i = 0; i < 8; i++) pose(f, 'k' + i, sin(s.t * 1.7 - i * .5) * .1 + run * sin(p - i * .4) * .07 - s.roar * (i ? .28 : .1) - s.claw * .12, 0, sin(s.t * 1.3 - i * .4) * .07 - s.steer * .06); for (const [S, g2] of [['L', -1], ['R', 1]]) pose(f, 'ear' + S, 0, g2 * (sin(s.t * 1.9) * .1 + s.roar * .4 + run * sin(p * 2) * .1)); for (let i = 0; i < 16; i++) pose(f, 'm' + i, sin(s.t * 2.3 - i * .7) * (.025 + i * .006) + run * sin(p - .6 - i * .5) * (.04 + i * .008) - s.roar * .06, sin(s.t * 1.6 - i * .5) * .03 - s.steer * .05, sin(s.t * 1.9 - i * .4) * .02); for (let i = 0; i < 12; i++) pose(f, 't' + i, run * sin(p - i * .5) * (.04 + i * .012) + idle * .025 * sin(s.t * 1.5 - i * .5), sin(s.t * 1.9 - i * .6) * (.05 + i * .018) * (1 + run * .4) + s.steer * (.05 + i * .012));
  },
  eagle(f, s) {
    if (f.anim) return f.anim(f, s);
    const amp = lerp(.16, .62, s.flap), w = s.ph2, k = [.75, .6, .5]; f.b.body.rotation.set(0, 0, 0); f.b.body.position.y = -sin(w) * amp * .5;
    for (const [S, g] of [['L', -1], ['R', 1]]) for (let i = 0; i < 3; i++) { const v = sin(w - i * .75) * amp * k[i] + [.16, -.05, -.1][i] + s.fold * [-.5, .2, .3][i]; pose(f, 'w' + (i + 1) + S, cos(w - i * .6) * amp * .18, g * (-s.fold * [-.7, 1.5, -1.6][i] * -1 + [-.1, .16, -.12][i]), g * v); }
    pose(f, 'neck', -s.pitch * .5 + s.roar * .3, -s.steer * .25); pose(f, 'head', s.pitch * .3, -s.steer * .25, s.steer * .2); pose(f, 'jaw', -s.roar * .7); pose(f, 'tail', -s.pitch * .5 + sin(w) * .06, 0, s.steer * .35); for (const S of ['L', 'R']) { pose(f, 'lg' + S, s.claw * -.9); pose(f, 'lk' + S, s.claw * 1.6); }
  },
  shark(f, s) { if (f.anim) return f.anim(f, s); const w = s.ph3; for (let i = 0; i < 10; i++) pose(f, 's' + i, s.pitch * -.05, sin(w - i * .55) * (.02 + i * .016) + s.steer * (i ? .06 : -.2)); pose(f, 'fin', 0, sin(w - 6) * .3); pose(f, 'head', s.pitch * .15 + s.roar * .22, -s.steer * .12); pose(f, 'jaw', -s.roar * .7 - .07 - .05 * sin(s.t * 1.7)); for (const [S, g] of [['L', -1], ['R', 1]]) pose(f, 'pf' + S, s.pitch * .3, 0, g * (s.steer * g * .35 + sin(s.t * 1.8) * .07)); },
};
// ---------- Robot ----------
export const FORMS = ['truck', 'beast', 'eagle', 'shark'];
function greeble(f, seed, amt) {
  const r = rng(seed), M = new THREE.Matrix4(), L = (x, y, z, sx, sy, sz, rx = 0, rz = 0) => M.clone().compose(V([x, y, z]), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V([sx, sy, sz]));
  for (const a of [...f.s.A]) { const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z3 = new THREE.Vector3(); a.m.extractBasis(X, Y, Z3); const w = X.length(), l = Y.length(), d = Z3.length(); if (l < .55 || r() > amt) continue; const put = (c, m, col) => f.s[c].push({ b: a.b, m: a.m.clone().multiply(m), col: col || COL[CLS[c]] });
    put('D', L((r() - .5) * .3, -.1 + r() * .3, .5, .2 + r() * .2, .16 + r() * .22, .16 / Math.max(d, .25) * .5)); put('P', L(.32 * (r() > .5 ? 1 : -1), 0, .3, .075 / w, .7, .075 / d));  if (r() > .5) put('D', L(-.1, -.38, .38, .5, .06 / l, .1 / d), GUN); if (r() > .6) put('S', L(.3, .1, .5, .16, .5, .5, -.3, -.25), GUN); }
  return f;
}
export class Mech {
  constructor(scene) {
    this.cur = 'truck'; this.from = null; this.k = 1; this.uHeat = { value: 0 }; this.group = scene; this.im = {}; this.parts = [];
    const G = { R: rbox(.075, 3), A: plate(), F: feather(), N: fender(), D: rbox(.09, 2), K: bellows(), S: spike(), C: rbox(.07, 2), T: pipe(), P: piston(), B: spike(), H: rib(), G: gear(), W: wheel(), L: rbox(.1, 2), X: rbox(.05, 2), Y: tooth(), Q: curved(), U: hull(), J: sabre(), V: shell() };
    const tx = this.grime(), PM = o => { if (!LITE) return new THREE.MeshPhysicalMaterial(o); const { clearcoat, clearcoatRoughness, ...q } = o; return new THREE.MeshStandardMaterial(q); }, std = o => this.patch(PM({ map: tx.c, roughnessMap: tx.r, ...(LITE ? {} : { bumpMap: tx.r, bumpScale: 1.2 }), ...o }));
    const M = { paint: std({ metalness: .55, roughness: .62, clearcoat: .7, clearcoatRoughness: .22, envMapIntensity: 1.5, side: THREE.DoubleSide }), dark: std({ metalness: .85, roughness: .62, envMapIntensity: 1.5 }), chrome: std({ metalness: 1, roughness: .36, envMapIntensity: 1.35, side: THREE.DoubleSide }), steel: std({ metalness: .95, roughness: .4, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: 1.4, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial(), glass: this.patch(PM({ metalness: .9, roughness: .06, envMapIntensity: 1.6 })), bone: this.patch(PM({ metalness: .35, roughness: .3, envMapIntensity: 1.3, emissive: 0x2a2622 })) };
    M.glow.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;'); }; const rub = this.patch(PM({ color: 0x0a0a0b, roughness: .8 })); this.M = M;
    this.K = { G, M, rub }; const vc = o => detail(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), { sc: 1.1, amt: .22 }); this.pm = { spot: detail(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .42, envMapIntensity: 1.4 }), { sc: 1.5, amt: .3, spots: 4 }), hide: detail(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .33, envMapIntensity: 1.7 }), { sc: 1.5, amt: .55 }), skin: detail(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .5, envMapIntensity: 1.3 }), { sc: 2, amt: .4 }), paint: vc({ metalness: .55, roughness: .26, envMapIntensity: 1.5 }), trim: vc({ metalness: .8, roughness: .42, envMapIntensity: 1.5 }), glass: new THREE.MeshStandardMaterial({ color: 0x05070b, metalness: .9, roughness: .08, envMapIntensity: 1.5 }), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) };
    this.s = this.st0(); this.root = new THREE.Object3D(); this.setCar('truck');
  }
  // Đổi xe: dựng lại bốn hình dạng rồi ghép cặp mảnh
  setCar(id) {
    if (this.id === id) return; this.id = id; const scene = this.group, { G, M, rub } = this.K; const K0 = this.kept ||= {}; for (const c in this.im) scene.remove(this.im[c]); for (const p of this.parts) scene.remove(p.o);
    if (K0[id]) { ({ f: this.f, parts: this.parts, im: this.im, n: this.n } = K0[id]); for (const c in this.im) scene.add(this.im[c]); for (const p of this.parts) scene.add(p.o); return this.setColors(1); }
    this.f = BUILD(id, greeble); this.parts = FORMS.flatMap(n => (this.f[n].parts || []).map(p => ({ ...p, n }))).map((p, i) => { const o = new THREE.Mesh(p.g, this.pm[p.m]); o.castShadow = p.m !== 'lit'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.d = new THREE.Vector3(Math.sin(i * 2.4) * 2.4, 1.5 + i % 3, (p.z || 0) * 1.2); scene.add(o); return { ...p, o }; });
    const r = rng(8), P = new THREE.Vector3(); this.im = {}; this.n = 0;
    for (const n of FORMS) { this.f[n].root.updateMatrixWorld(true); ANIM[n](this.f[n], this.st0()); }
    for (const c in CLS) { // ghép cặp mảnh giữa các dạng theo vị trí gần nhau
      const cnt = max(...FORMS.map(n => this.f[n].s[c].length)); if (!cnt) continue; for (const n of FORMS) { const f = this.f[n], a = f.s[c]; f.root.updateMatrixWorld(true); for (const s of a) { P.setFromMatrixPosition(s.m).applyMatrix4(s.b.matrixWorld); s.key = P.z * 2 + P.x * .6; } a.sort((x, y) => x.key - y.key); const out = [], y0 = n === 'truck' ? 1.4 : n === 'beast' ? 2.4 : 0; for (let i = 0; i < cnt; i++) { const e = a.length && a[Math.floor(i * a.length / cnt)]; out.push(null); if (a.length === cnt) out[i] = a[i]; } if (a.length < cnt) { const used = new Set(); for (let i = 0; i < a.length; i++) { let j = Math.floor(i * cnt / a.length); while (used.has(j)) j++; used.add(j); out[j] = a[i]; } for (let i = 0; i < cnt; i++) if (!out[i]) out[i] = { b: f.b.body, m: new THREE.Matrix4().makeScale(1e-3, 1e-3, 1e-3).setPosition((r() - .5) * .8, n === 'truck' ? y0 : 0, (r() - .5) * 2.5), col: COL[CLS[c]], hid: true }; } f.s[c] = out; }
      const m = new THREE.InstancedMesh(G[c], c === 'W' ? [rub, M.chrome] : M[CLS[c]], cnt); m.frustumCulled = false; m.castShadow = c !== 'L'; m.receiveShadow = c !== 'L'; m.rnd = Array.from({ length: cnt }, () => ({ d: r(), ax: new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), sp: 2 + r() * 5, out: .6 + r() * 1.7 })); m.setColorAt(0, new THREE.Color()); scene.add(m); this.im[c] = m; this.n += cnt;
    }
    this.setColors(1); K0[id] = { f: this.f, parts: this.parts, im: this.im, n: this.n };
  }
  // Sơn lại: chỉ đổi những mảnh mang màu sơn của xe, giữ nguyên thép, đèn, sọc
  dye(id, f, own, c) {
    const pal = VH[id].pal; for (const k in CLS) if (k !== 'L') for (const s of f.s[k] || []) { if (s.pq === undefined) s.pq = id === 'truck' && s.col[0] > s.col[1] * 6 && s.col[0] > .1 ? s.col[0] / .5 : 0; if (!s.pq) continue; s.c0 ||= s.col; s.col = c ? c.map(v => v * s.pq) : s.c0; }
    if (!own || !pal) return; const pl = Math.hypot(...pal); for (const p of f.parts || []) { if (p.m !== 'paint' && p.m !== 'hide') continue; const a = p.g.attributes.color, u = p.g.userData; if (!a) continue; if (!u.c0) { u.c0 = a.array.slice(); u.q = new Float32Array(a.count); for (let i = 0; i < a.count; i++) { const r = u.c0[i * 3], g = u.c0[i * 3 + 1], b = u.c0[i * 3 + 2], l = Math.hypot(r, g, b), d = (r * pal[0] + g * pal[1] + b * pal[2]) / pl; u.q[i] = l > pl * .3 && d / l > .9985 ? d / pl * (id === 'bus' ? .35 : 1) : 0; if (id === 'bus' && l > .3 && Math.abs(g / r - .967) < .03 && Math.abs(b / r - .833) < .04) u.q[i] = r / .6; } } for (let i = 0; i < a.count; i++) if (u.q[i]) for (let j = 0; j < 3; j++) a.array[i * 3 + j] = c ? c[j] * u.q[i] : u.c0[i * 3 + j]; a.needsUpdate = true; }
  }
  repaint(id, c, still) { const K = this.kept?.[id]; if (K) { for (const n of FORMS) this.dye(id, K.f[n], true, c); if (this.id === id && !this.morphing) this.setColors(1); } if (still) { const { f, im } = still.userData, k = new THREE.Color(); this.dye(id, f, true, c); for (const n in im) { f.s[n].forEach((e, i) => im[n].setColorAt(i, k.setRGB(...e.col))); im[n].instanceColor.needsUpdate = true; } } }
  // Tượng đứng yên của một xe, cho phòng trưng bày
  still(id) {
    const g = new THREE.Group(), f = CAR[id](); g.userData = { f, im: {} }; const { G, M, rub } = this.K; f.root.updateMatrixWorld(true); ANIM.truck(f, this.st0()); f.root.updateMatrixWorld(true);
    for (const c in CLS) { const a = f.s[c] || []; if (!a.length) continue; const m = new THREE.InstancedMesh(G[c], c === 'W' ? [rub, M.chrome] : M[CLS[c]], a.length), k = new THREE.Color(); a.forEach((e, i) => { m.setMatrixAt(i, M4.multiplyMatrices(e.b.matrixWorld, e.m)); m.setColorAt(i, k.setRGB(...e.col)); }); m.frustumCulled = false; m.castShadow = c !== 'L'; g.add(m); g.userData.im[c] = m; }
    for (const p of f.parts || []) { const o = new THREE.Mesh(p.g, this.pm[p.m]); o.frustumCulled = false; o.castShadow = p.m !== 'lit'; o.applyMatrix4(f.b.body.matrixWorld); g.add(o); } return g;
  }
  st0() { return { t: 0, ph: 0, ph2: 0, ph3: 0, speed: 0, steer: 0, acc: 0, air: 0, vy: 0, crouch: 0, roar: 0, atk: 0, claw: 0, flap: .5, fold: 0, pitch: 0 }; }
  patch(m) { m.onBeforeCompile = s => { s.uniforms.uHeat = this.uHeat; s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vI;varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvI=float(gl_InstanceID);vL=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vI;varying vec3 vL;uniform float uHeat,uTime;${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
      {float h=h11(vI*3.1);vec2 q=abs(vL.x)>.42?vL.zy:(abs(vL.y)>.42?vL.xz:vL.xy);vec2 fw=fwidth(q)*1.3;vec2 e=abs(abs(q)-.4);vec2 in2=step(abs(q),vec2(.405));float g=max((1.-smoothstep(.006,.012+fw.x,e.x))*in2.y,(1.-smoothstep(.006,.012+fw.y,e.y))*in2.x)*step(.35,h);
       g=max(g,(1.-smoothstep(.008,.016+fw.y,abs(q.y-(h-.5)*.5)))*in2.x*step(.72,h));vec2 b=abs(q)-.345;float bl=length(b);g=max(g,smoothstep(.026,.02,bl)*smoothstep(.012,.018,bl)*step(.5,h));diffuseColor.rgb*=1.-.75*g;
       float ed=max(abs(q.x),abs(q.y));float n1=vn(q*13.+vI),n2=vn(q*vec2(60.,9.)+vI*3.);float wr=smoothstep(.42,.5,ed)*smoothstep(.42,.7,n1);wr=max(wr,smoothstep(.86,.95,n2)*.6*step(.4,n1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.24,.23),wr*.6);diffuseColor.rgb*=.86+.16*vn(q*3.+vI*2.)+.1*vn(q*24.+vI);}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(uHeat>.001){float h=h11(vI*1.7);float n=vn(vL.xy*5.+vL.z*4.+uTime*3.+vI);totalEmissiveRadiance+=vec3(5.,1.5,.25)*uHeat*step(.62,h)*smoothstep(.45,.85,n);}`).replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;'); }; return m; }
  grime() { // xước sơn, bụi bẩn
    const S = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), h = b.getContext('2d'), r = rng(4); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(0,125,0)'; h.fillRect(0, 0, S, S);
    for (let i = 0; i < 240; i++) { const x = r() * S, y = r() * S, q = 10 + r() * 70, o = g.createRadialGradient(x, y, 0, x, y, q), v = r() * .11; o.addColorStop(0, `rgba(20,14,10,${v})`); o.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = o; g.fillRect(x - q, y - q, q * 2, q * 2); const p = h.createRadialGradient(x, y, 0, x, y, q), w = r() > .5 ? 230 : 40; p.addColorStop(0, `rgba(0,${w},0,${v * 2.4})`); p.addColorStop(1, `rgba(0,${w},0,0)`); h.fillStyle = p; h.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let i = 0; i < 200; i++) { const x = r() * S, y = r() * S, l = 6 + r() * 50, n = r() * 6.3; for (const [q, c] of [[g, r() > .5 ? 'rgba(255,250,240,.5)' : 'rgba(10,8,8,.55)'], [h, 'rgba(0,240,0,.6)']]) { q.strokeStyle = c; q.lineWidth = .5 + r() * 1.3; q.beginPath(); q.moveTo(x, y); q.lineTo(x + cos(n) * l, y + sin(n) * l); q.stroke(); } }
    const t = c => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; }, o = { c: t(a), r: t(b) }; o.c.colorSpace = THREE.SRGBColorSpace; return o;
  }
  setColors(k) { const c = new THREE.Color(), d = new THREE.Color(); for (const n in this.im) { const m = this.im[n], B = this.f[this.cur].s[n], A = this.from && this.f[this.from].s[n]; for (let i = 0; i < m.count; i++) { c.setRGB(...B[i].col); if (A && k < 1) c.lerp(d.setRGB(...A[i].col), 1 - k); m.setColorAt(i, c); } m.instanceColor.needsUpdate = true; } }
  morph(to, dur = 1) { if (to === this.cur) return; this.from = this.cur; this.cur = to; this.k = 0; this.dur = dur; }
  get morphing() { return this.k < 1; }
  update(dt, wheelRot) {
    if (this.off) { this.k = 1; for (const n in this.im) this.im[n].visible = false; for (const p of this.parts) p.o.visible = false; return; }
    const s = this.s; s.t += dt; s.ph += dt * (3 + s.speed * .19); s.ph2 += dt * lerp(2.6, 8.5, s.flap); s.ph3 += dt * (3 + s.speed * .1);
    if (this.k < 1) { this.k = min(1, this.k + dt / this.dur); this.setColors(this.k); } const K = this.k; this.uHeat.value = K < 1 ? sin(K * PI) : 0;
    const B = this.f[this.cur], A = K < 1 ? this.f[this.from] : null; for (const [f, n] of [[B, this.cur], [A, this.from]]) if (f) { ANIM[n](f, s); f.root.position.copy(this.root.position); f.root.quaternion.copy(this.root.quaternion); f.root.scale.copy(this.root.scale); f.root.updateMatrixWorld(true); }
    for (const p of this.parts) { const b = this.cur === p.n ? B : this.from === p.n && A ? A : null, t = this.cur === p.n ? K : 1 - K; p.o.visible = !!b && t > .02; if (!p.o.visible) continue; const k = smooth(.1, .95, t), q = 1 - k; M5.makeScale(k, k, k).setPosition(p.o.d.x * q, p.o.d.y * q + (p.b ? 0 : 1.4) * q, p.o.d.z * q); p.o.matrix.multiplyMatrices(b.b[p.b || 'body'].matrixWorld, M5); p.o.matrixWorldNeedsUpdate = true; }
    const m = M4, wr = R4.makeRotationX(-wheelRot);
    for (const n in this.im) {
      const im = this.im[n], a = im.instanceMatrix.array, sb = B.s[n], sa = A && A.s[n];
      for (let i = 0; i < im.count; i++) {
        const e = sb[i]; m.multiplyMatrices(e.b.matrixWorld, e.m); if (e.spin) m.multiply(wr);
        if (A) {
          const g = sa[i], r = im.rnd[i], t = smooth(0, 1, clamp(K * 1.75 - r.d * .75, 0, 1)); if (t < 1) {
            M5.multiplyMatrices(g.b.matrixWorld, g.m); if (g.spin) M5.multiply(wr); m.decompose(p1, q1, s1); M5.decompose(p0, q0, s0); p0.lerp(p1, t); q0.slerp(q1, t); s0.lerp(s1, t); const arc = sin(t * PI);
            if (arc > 0) { p1.copy(this.root.position); p1.y += this.cur === 'eagle' || this.cur === 'shark' ? 0 : 1.8; q1.setFromAxisAngle(r.ax, arc * r.sp); q0.multiply(q1); p1.subVectors(p0, p1).normalize(); p0.addScaledVector(p1, arc * r.out); if (g.hid || e.hid) s0.multiplyScalar(1); } m.compose(p0, q0, s0);
          }
        }
        m.toArray(a, i * 16);
      }
      im.visible = !!A || sb.some(e => !e.hid); im.instanceMatrix.needsUpdate = true;
    }
  }
  bonePos(n, o = new THREE.Vector3()) { const b = this.f[this.cur].b[n]; return b ? o.setFromMatrixPosition(b.matrixWorld) : o.copy(this.root.position); }
}
const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), R4 = new THREE.Matrix4(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), s0 = new THREE.Vector3(), s1 = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
