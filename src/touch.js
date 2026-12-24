import { MOBILE, clamp } from './core.js';
import { icon } from './ui.js';
// Điều khiển cảm ứng: tay trái là cần lái nổi (chạm đâu hiện đó), tay phải là cụm nút.
// Một ngón đặt giữa hai nút sẽ nhấn cả hai, và trượt ngón từ nút này sang nút kia được.
const $ = s => document.querySelector(s);
export const pad = { x: 0, y: 0, on: false };
const S = (d, w = 2.4) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const IC = {
  fire: S('<circle cx="16" cy="16" r="8.5"/><path d="M16 3v8M16 21v8M3 16h8M21 16h8"/>'),
  nitro: S('<path d="m8 16 8-8 8 8M8 25l8-8 8 8"/>', 3.4),
  jump: S('<path d="M16 21V5M9 11.5 16 4.5l7 7M6 27h20"/>', 2.8),
  claw: S('<path d="M8 27C6 18 7 10 11 4M15 28c-2-9-1-17 3-23M22 27c-1-8 0-14 4-20"/>', 3.2),
  ult: S('<path d="M16 29c-6 0-9.500-4-9.500-9 0-5 4-7.500 5-14 4 2 5.500 5 5.500 8 1.500-1 2.200-2.500 2.200-4 4 3 6.300 6.500 6.300 10.500 0 5-3.500 8.500-9.500 8.500z"/>', 2.6),
  roll: S('<path d="M25.5 12A10.5 10.5 0 1 0 26 19"/><path d="M26.5 4.5V12H19"/>', 2.8),
  bite: S('<path d="M3 6c8 5 18 5 26 0l-4 9-3.5-4-3 5L16 11.5 13.5 16l-3-5L7 15zM5 27c7-4 15-4 22 0l-3.5-7-3 3.5-2-4-2.5 4-2.5-4-2 4-3-3.5z"/>', 2),
};
const LB = { truck: { fire: 'Bắn', nitro: 'Nitro', morph: 'Hóa thú' }, beast: { fire: 'Bắn', nitro: 'Tăng tốc', act: ['jump', 'Nhảy'], claw: 'Vồ', morph: 'Hóa xe' }, eagle: { fire: 'Bắn', nitro: 'Tăng tốc', act: ['roll', 'Lộn vòng'] }, shark: { fire: 'Sóng âm', nitro: 'Tăng tốc', act: ['bite', 'Đớp'] } };
const KEY = { fire: 'KeyJ', nitro: 'ShiftLeft', act: 'Space', morph: 'KeyE', claw: 'KeyK', ult: 'KeyQ' }, ALL = ['fire', 'nitro', 'act', 'morph', 'claw', 'ult'];
export const isTouch = () => document.body.classList.contains('touch');
let keys, down, B = {}, root, stick, knob, sid = null, ox = 0, oy = 0, R = 60, last = {}; const fingers = new Map();
export const buzz = ms => { if (isTouch() && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(ms); } catch {} };
export function setTouch(v) { if (isTouch() !== v) { document.body.classList.toggle('touch', v); if (!v) release(); } }
export function release() { sid = null; pad.x = pad.y = 0; pad.on = false; fingers.clear(); if (!root) return; sync(); knob.style.transform = ''; stick.style.transform = ''; stick.classList.remove('on'); }
// Nút nào đang có ngón tay đè (vùng chạm rộng hơn hình 16%)
function hit(x, y) { const r = []; for (const k in B) { const b = B[k]; if (b.hidden) continue; const q = b.getBoundingClientRect(), d = Math.hypot(x - q.left - q.width / 2, y - q.top - q.height / 2) / (q.width / 2); if (d < 1.32) r.push([d, k]); } r.sort((a, b) => a[0] - b[0]); return r.filter(([d], i) => !i || d < 1.3).map(a => a[1]); }
function sync() { const on = new Set([...fingers.values()].flat()); for (const k in B) { const c = KEY[k], v = on.has(k); if (!!last[k] === v) continue; last[k] = v; keys[c] = v; if (v) { down[c] = true; buzz(9); } B[k].classList.toggle('on', v); } }
function move(e) { let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy); if (l > R) { ox += dx * (1 - R / l); oy += dy * (1 - R / l); place(); dx *= R / l; dy *= R / l; } const f = v => { const a = Math.abs(v) / R; return a < .1 ? 0 : Math.sign(v) * Math.min(1, (a - .1) / .72); }; pad.x = f(dx); pad.y = -f(dy); knob.style.transform = `translate(${dx}px,${dy}px)`; }
let hx = 0, hy = 0; const place = () => { stick.style.transform = `translate(${ox - hx}px,${oy - hy}px)`; };
export function initTouch(k, d, onPause) {
  keys = k; down = d; root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = `<div id="stick"><i></i></div>` + ALL.map(b => `<div class="tb" id="t-${b}"><span></span><em></em></div>`).join('') + `<button id="t-pause" aria-label="Tạm dừng"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>`;
  $('#hud').after(root); for (const b of ALL) B[b] = $('#t-' + b); stick = $('#stick'); knob = stick.firstChild; B.claw.firstChild.innerHTML = IC.claw; B.claw.lastChild.textContent = 'Vồ'; B.ult.firstChild.innerHTML = IC.ult; B.ult.lastChild.textContent = 'Cuồng Nộ'; B.ult.hidden = B.claw.hidden = true;
  root.addEventListener('pointerdown', e => {
    if (e.target.closest('#t-pause') || e.pointerType === 'mouse') return; e.preventDefault(); const h = hit(e.clientX, e.clientY);
    if (h.length || e.clientX > innerWidth * .5) { fingers.set(e.pointerId, h); sync(); }
    else if (sid === null) { sid = e.pointerId; stick.style.transform = ''; const q = stick.getBoundingClientRect(); R = q.width * .42; hx = q.left + q.width / 2; hy = q.top + q.height / 2; ox = clamp(e.clientX, R, innerWidth); oy = clamp(e.clientY, R, innerHeight - R * .6); place(); stick.classList.add('on'); pad.on = true; move(e); }
    try { root.setPointerCapture(e.pointerId); } catch {}
  });
  root.addEventListener('pointermove', e => { if (e.pointerId === sid) move(e); else if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, hit(e.clientX, e.clientY)); sync(); } });
  const up = e => { if (e.pointerId === sid) { sid = null; pad.x = pad.y = 0; pad.on = false; knob.style.transform = stick.style.transform = ''; stick.classList.remove('on'); } else if (fingers.delete(e.pointerId)) sync(); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  $('#t-pause').addEventListener('click', onPause);
  for (const t of ['touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (!e.target.closest?.('.scr')) e.preventDefault(); }, { passive: false });
  // Laptop màn cảm ứng: chạm thì hiện nút, bấm phím thì ẩn đi
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); }, true);
  addEventListener('keydown', e => { if (!MOBILE && isTouch() && /^(Key|Arrow|Shift|Space)/.test(e.code)) setTouch(false); }, true);
  $('#turn').addEventListener('click', goFull); setTouch(MOBILE);
}
// Trạng thái nút theo hình dạng hiện tại
export function touchHud(form, en, canMorph, city, full) {
  if (!isTouch()) return; const L = LB[form];
  if (last.form !== form) { last.form = form; const p = (k, i, t) => { B[k].firstChild.innerHTML = i; B[k].lastChild.textContent = t; }; p('fire', IC.fire, L.fire); p('nitro', IC.nitro, L.nitro); B.act.hidden = !L.act; B.claw.hidden = !L.claw; if (L.act) p('act', IC[L.act[0]], L.act[1]); if (L.morph) p('morph', icon(form === 'truck' ? 'beast' : 'truck'), L.morph); }
  if (last.u !== full) { last.u = full; B.ult.hidden = !full; }
  const m = !(L.morph && city); if (last.m !== m) { last.m = m; B.morph.hidden = m; } if (last.cm !== canMorph) { last.cm = canMorph; B.morph.classList.toggle('off', !canMorph); }
  const e = Math.round(en / 4) * 4; if (last.e !== e) { last.e = e; B.nitro.style.setProperty('--p', e + '%'); B.nitro.classList.toggle('off', e < 1); }
}
// Vào toàn màn hình và khóa ngang (Android; iPhone không cho web làm việc này)
export async function goFull() { if (!MOBILE) return; try { const d = document.documentElement; if (!document.fullscreenElement) await d.requestFullscreen?.({ navigationUI: 'hide' }); await window.screen.orientation?.lock?.('landscape'); } catch {} }
