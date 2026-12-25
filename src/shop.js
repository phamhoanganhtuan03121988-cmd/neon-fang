// Xưởng: linh kiện nhặt được, cấp nâng, màu sơn, đòn đặc biệt. Lưu ngay trên máy người chơi
import { IDS } from './garage.js';
export const COST = [40, 80, 140, 220, 320];
// [mã, tên, mô tả một cấp, hàm đổi cấp thành chữ]
export const TRACK = [
  ['Động cơ', 'Chạy nhanh hơn, nitro lâu cạn', l => `+${l * 2}% tốc độ, nitro tốn ít hơn ${l * 8}%`],
  ['Vỏ giáp', 'Trúng đòn mất ít giáp hơn', l => `Giảm ${l * 6}% sát thương phải chịu`],
  ['Vũ khí', 'Đạn và đòn đánh mạnh hơn', l => `+${l * 8}% sát thương`],
  ['Lõi năng lượng', 'Cuồng Nộ mau đầy, đòn đặc biệt mau hồi', l => `Cuồng Nộ nhanh hơn ${l * 12}%, hồi đòn nhanh hơn ${l * 6}%`],
];
// Màu sơn: [tên, màu tuyến tính, giá, màu ô bấm]
export const PAINT = [
  ['Nguyên bản', null, 0, ''], ['Trắng ngọc', [.66, .64, .58], 60, '#d4d1c8'], ['Đen than', [.02, .021, .025], 60, '#22242a'], ['Bạc', [.34, .36, .4], 60, '#9aa0aa'], ['Đỏ rượu', [.19, .008, .016], 80, '#7a1c26'],
  ['Cam cháy', [.62, .17, .015], 80, '#d47322'], ['Xanh hải quân', [.016, .06, .2], 80, '#224476'], ['Xanh ngọc', [.012, .2, .19], 100, '#1c7f7c'], ['Cát sa mạc', [.46, .32, .16], 100, '#b59a6f'], ['Vàng rồng', [.72, .4, .05], 0, '#e0aa3e', 'Hạ Rồng thép để mở'],
];
// Đòn đặc biệt: [tên, biểu tượng, mô tả, hồi chiêu giây, giá]
export const SPEC = {
  rocket: ['Giàn tên lửa', 'rack', 'Phóng mười tên lửa, tự bám mục tiêu', 12, 150], wing: ['Cặp drone hộ tống', 'wing', 'Hai drone bay kèm, bắn giúp trong 8 giây', 17, 150], cannon: ['Pháo hạm', 'cannon', 'Chùm sáng thẳng tắp, xuyên thủng mọi thứ phía trước', 14, 150], orbit: ['Vành lửa', 'orbit', 'Sáu cầu lửa quay quanh thân, đốt kẻ áp sát', 15, 150], chain: ['Sét dây chuyền', 'volt', 'Năm luồng sét nhảy qua các mục tiêu gần nhất', 12, 150],
  mirror: ['Khiên phản đạn', 'mirror', 'Bốn giây không mất giáp, đạn địch bật ngược lại', 19, 220], pulse: ['Bom xung điện', 'pulse', 'Xóa sạch đạn địch, làm lính và trùm khựng lại', 15, 300],
};
const OWN = { truck: 'rocket', super: 'wing', cont: 'cannon', tank: 'orbit', bus: 'chain' };
export const specs = id => [OWN[id], 'mirror', 'pulse'];
const KEY = 'tmbh_sho', num = (v, a, b) => Math.min(b, Math.max(a, Math.floor(+v) || 0)); let raw = {}; try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const D = { p: num(raw.p, 0, 999999), dragon: raw.dragon ? 1 : 0, car: {} }; for (const id of IDS) { const c = raw.car?.[id] || {}; D.car[id] = { lv: TRACK.map((_, i) => num(c.lv?.[i], 0, 5)), pt: num(c.pt, 0, PAINT.length - 1), own: [...new Set([0, ...(Array.isArray(c.own) ? c.own : [])])].filter(i => PAINT[i]), mv: (Array.isArray(c.mv) ? c.mv : []).filter(k => specs(id).includes(k)), sk: '' }; const q = D.car[id]; if (q.mv.includes(c.sk)) q.sk = c.sk; }
let dirty = false, t0 = 0;
export const shop = {
  get parts() { return D.p; }, car: id => D.car[id], m: { sp: 1, nit: 1, arm: 1, dmg: 1, rage: 1, cd: 1 }, sk: '',
  save(now = true) { if (!now && performance.now() - t0 < 2500) return; if (!dirty) return; dirty = false; t0 = performance.now(); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} },
  add(n) { D.p += n; dirty = true; shop.save(false); },
  use(id) { const c = D.car[id], [a, b, w, e] = c.lv; Object.assign(shop.m, { sp: 1 + a * .02, nit: 1 - a * .08, arm: 1 - b * .06, dmg: 1 + w * .08, rage: 1 + e * .12, cd: 1 - e * .06 }); shop.sk = c.sk; },
  price: (id, i) => COST[D.car[id].lv[i]] ?? 0, open: i => !PAINT[i][4] || !!D.dragon, has: (id, i) => i === 0 || D.car[id].own.includes(i) || (PAINT[i][4] && !!D.dragon),
  pay(n) { if (D.p < n) return false; D.p -= n; dirty = true; return true; },
  up(id, i) { const c = D.car[id]; if (c.lv[i] >= 5 || !shop.pay(COST[c.lv[i]])) return false; c.lv[i]++; shop.save(); return true; },
  paint(id, i) { const c = D.car[id]; if (!shop.open(i)) return false; if (!shop.has(id, i)) { if (!shop.pay(PAINT[i][2])) return false; c.own.push(i); } c.pt = i; dirty = true; shop.save(); return true; },
  move(id, k) { const c = D.car[id]; if (!c.mv.includes(k)) { if (!shop.pay(SPEC[k][4])) return false; c.mv.push(k); c.sk = k; } else c.sk = c.sk === k ? '' : k; dirty = true; shop.save(); return true; },
  dragon() { if (D.dragon) return false; D.dragon = 1; dirty = true; shop.save(); return true; },
};
addEventListener('pagehide', () => shop.save()); document.addEventListener('visibilitychange', () => document.hidden && shop.save());
