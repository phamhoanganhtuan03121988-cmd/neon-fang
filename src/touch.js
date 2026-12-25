import { MOBILE, clamp } from './core.js';
import { icon, upIcon } from './ui.js';
import { SPEC } from './shop.js';
import { VH, MV } from './garage.js';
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
  dash: S('<path d="M4 9h11M2 16h13M4 23h11M17 7l9 9-9 9"/>', 3),
  stomp: S('<path d="M10 3h9v11h5l2 5H10zM4 27l5-3 4 4 4-5 4 5 4-4 4 3"/>', 2.4),
  fist: S('<path d="M7 14V9a2.500 2.500 0 0 1 5 0V7a2.500 2.500 0 0 1 5 0v1a2.500 2.500 0 0 1 5 0v2a2.500 2.500 0 0 1 5 0v8c0 6-4 10-10 10S7 25 7 20zm5-5v5m5-6v6m5-4v4M7 14c5 0 9 1 9 5"/>', 2.3),
  ult: S('<path d="M16 29c-6 0-9.500-4-9.500-9 0-5 4-7.500 5-14 4 2 5.500 5 5.500 8 1.500-1 2.200-2.500 2.200-4 4 3 6.300 6.500 6.300 10.500 0 5-3.500 8.500-9.500 8.500z"/>', 2.6),
  roll: S('<path d="M25.5 12A10.5 10.5 0 1 0 26 19"/><path d="M26.5 4.5V12H19"/>', 2.8),
  stab: S('<path d="M2 16h20M22 9l8 7-8 7M6 9v14"/>', 3), bite2: S('<path d="M3 6c8 5 18 5 26 0l-4 9-3.5-4-3 5L16 11.5 13.5 16l-3-5L7 15zM5 27c7-4 15-4 22 0l-3.5-7-3 3.5-2-4-2.5 4-2.5-4-2 4-3-3.5z"/>', 2),
  crate: S('<path d="M4 5h24v11H4zM10 5v11M16 5v11M22 5v11M10 22l6 6 6-6"/>', 2.4), tail: S('<path d="M16 29V17M16 17C13 9 8 6 2 7c2 6 7 10 14 10zM16 17c3-8 8-11 14-10-2 6-7 10-14 10z"/>', 2.4),
  roll2: S('<path d="M16 16c0-3 5-3 5 1 0 5-9 6-11 0C8 9 16 5 22 8c7 4 7 14 1 19"/><path d="M9 22l-5 5"/>', 2.8), sonar: S('<path d="M5 12v8M11 9c3 4 3 10 0 14M17 6c5 6 5 14 0 20M23 3c7 8 7 18 0 26"/>', 2.8), volt: S('<path d="M18 2 7 18h8l-2 12 12-17h-8z"/>', 2.6),
  bite: S('<path d="M3 6c8 5 18 5 26 0l-4 9-3.5-4-3 5L16 11.5 13.5 16l-3-5L7 15zM5 27c7-4 15-4 22 0l-3.5-7-3 3.5-2-4-2.5 4-2.5-4-2 4-3-3.5z"/>', 2),
};
const LB = { truck: { fire: 'Bắn', nitro: 'Nitro', morph: 'Hóa thú' }, beast: { fire: 'Bắn', nitro: 'Phóng', act: ['jump', 'Nhảy'], claw: 'Vồ', morph: 'Hóa xe' }, eagle: { fire: 'Bắn', nitro: 'Phóng', act: ['roll', 'Lộn vòng'], claw: 1 }, shark: { fire: 'Sóng âm', nitro: 'Phóng', act: ['bite', 'Đớp'], claw: 1 } };
const KEY = { fire: 'KeyJ', nitro: 'ShiftLeft', act: 'Space', morph: 'KeyE', claw: 'KeyK', ult: 'KeyQ', spec: 'KeyF' }, ALL = ['fire', 'nitro', 'act', 'morph', 'claw', 'ult', 'spec'];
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
  $('#hud').after(root); for (const b of ALL) B[b] = $('#t-' + b); stick = $('#stick'); knob = stick.firstChild; B.claw.firstChild.innerHTML = IC.claw; B.claw.lastChild.textContent = 'Vồ'; B.ult.firstChild.innerHTML = IC.ult; B.ult.lastChild.textContent = 'Cuồng Nộ'; B.ult.hidden = B.claw.hidden = B.spec.hidden = true;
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
export function touchHud(form, en, canMorph, city, full, car, sk, k) {
  if (!isTouch()) return; const L = LB[form];
  if (last.form !== form || last.car !== car) { last.form = form; last.car = car; const mv = MV[car][form]; B.claw.firstChild.innerHTML = IC[mv ? mv[1] : VH[car].ic]; B.claw.lastChild.textContent = mv ? mv[0] : VH[car].cl; const p = (k, i, t) => { B[k].firstChild.innerHTML = i; B[k].lastChild.textContent = t; }; p('fire', IC.fire, L.fire); p('nitro', IC.nitro, L.nitro); B.act.hidden = !L.act; B.claw.hidden = !L.claw; if (L.act) p('act', IC[L.act[0]], L.act[1]); if (L.morph) p('morph', icon(form === 'truck' ? 'beast' : 'truck'), L.morph); }
  if (last.sk !== sk) { last.sk = sk; B.spec.hidden = !sk; if (sk) { B.spec.firstChild.innerHTML = upIcon(SPEC[sk][1]); B.spec.lastChild.textContent = SPEC[sk][0].split(' ').slice(0, 2).join(' '); } } if (sk) { const q = Math.round(k * 50) * 2; if (last.q !== q) { last.q = q; B.spec.style.setProperty('--p', q + '%'); B.spec.classList.toggle('off', q < 100); } }
  if (last.u !== full) { last.u = full; B.ult.hidden = !full; }
  const m = !(L.morph && city); if (last.m !== m) { last.m = m; B.morph.hidden = m; } if (last.cm !== canMorph) { last.cm = canMorph; B.morph.classList.toggle('off', !canMorph); }
  const e = Math.round(en / 4) * 4; if (last.e !== e) { last.e = e; B.nitro.style.setProperty('--p', e + '%'); B.nitro.classList.toggle('off', e < 1); }
}
// Vào toàn màn hình và khóa ngang (Android; iPhone không cho web làm việc này)
export async function goFull() { if (!MOBILE) return; try { const d = document.documentElement; if (!document.fullscreenElement) await d.requestFullscreen?.({ navigationUI: 'hide' }); await window.screen.orientation?.lock?.('landscape'); } catch {} }
