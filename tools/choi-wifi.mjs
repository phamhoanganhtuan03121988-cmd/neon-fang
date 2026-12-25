// Phát game cho điện thoại cùng Wi-Fi: node tools/choi-wifi.mjs
// Chỉ phát đúng một file game, không mở thư mục nào khác trên máy.
// Điện thoại gửi lỗi khởi động (nếu có) về cửa sổ này; đoạn báo lỗi chỉ chèn lúc phát, không nằm trong file game.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { networkInterfaces } from 'node:os';
const FILE = new URL('../Titanmaw.html', import.meta.url), PORT = 5199, now = () => new Date().toLocaleTimeString('vi');
const PROBE = `<script>(function(){var n=0,T=Date.now(),L=function(m){if(n++>80)return;try{var x=new XMLHttpRequest();x.open('POST','/log');x.send(((Date.now()-T)/1000).toFixed(1)+'s '+String(m).slice(0,1500))}catch(e){}};
L('MO TRANG '+navigator.userAgent+' | '+innerWidth+'x'+innerHeight+' dpr'+devicePixelRatio);
addEventListener('error',function(e){L('LOI '+e.message+' @'+e.lineno+':'+e.colno+' '+(e.error&&e.error.stack||''))},true);addEventListener('unhandledrejection',function(e){L('LOI HUA '+(e.reason&&(e.reason.stack||e.reason)))});
['error','warn'].forEach(function(k){var o=console[k];console[k]=function(){L(k+' '+[].map.call(arguments,function(a){return a&&a.stack||a}).join(' '));o.apply(console,arguments)}});
document.addEventListener('webglcontextlost',function(){L('MAT WEBGL')},true);addEventListener('pagehide',function(){L('ROI TRANG')});
var c=0,t=setInterval(function(){var b=document.querySelector('#load b'),G=window.GAME;L('tt '+(G?'che do '+G.G.mode+' man '+G.G.stage+' fps '+(G.G.fps||0).toFixed(0)+' | '+G.G.perf+' |':'dang tai '+(b?b.style.transform:'?'))+' '+innerWidth+'x'+innerHeight);if(++c>40)clearInterval(t)},3000)})()</script>`;
createServer(async (q, s) => {
  const ip = q.socket.remoteAddress, path = q.url.split('?')[0];
  if (q.method === 'POST' && path === '/log') { let b = ''; q.on('data', d => { if (b.length < 4000) b += d; }); q.on('end', () => { console.log(now(), ip, b.replace(/[\x00-\x09\x0b-\x1f]/g, ' ')); s.writeHead(204).end(); }); return; }
  if (q.method !== 'GET' || path !== '/') { s.writeHead(404).end(); return; }
  try {
    const gz = /gzip/.test(q.headers['accept-encoding'] || ''), b = Buffer.from((await readFile(FILE, 'utf8')).replace('<style>', () => PROBE + '<style>')), t = Date.now();
    s.on('close', () => console.log(now(), ip, s.writableFinished ? `tải xong ${Date.now() - t} ms` : 'ĐỨT GIỮA CHỪNG'));
    s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...(gz && { 'content-encoding': 'gzip' }) }).end(gz ? gzipSync(b) : b);
  } catch (e) { s.writeHead(500).end(); console.error(e.message); }
}).on('error', e => { console.log(e.code === 'EADDRINUSE' ? `Máy chủ đã chạy sẵn rồi, cứ mở địa chỉ cổng ${PORT} trên điện thoại.` : e.message); }).listen(PORT, '0.0.0.0', () => {
  for (const [n, l] of Object.entries(networkInterfaces())) for (const a of l) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254')) console.log(`${n}: http://${a.address}:${PORT}`);
});
