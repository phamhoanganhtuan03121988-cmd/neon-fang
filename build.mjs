// Gói mã nguồn, âm thanh và font thành MỘT file HTML, nhấp đúp là chơi (không cần server)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const b64 = f => readFileSync(f).toString('base64');
const sfx = { name: 'sfx', setup(b) { b.onResolve({ filter: /^sfx$/ }, () => ({ path: 'sfx', namespace: 'sfx' })); b.onLoad({ filter: /.*/, namespace: 'sfx' }, () => ({ contents: 'export default ' + JSON.stringify(Object.fromEntries(readdirSync('assets/audio').filter(f => f.endsWith('.mp3')).map(f => [f.slice(0, -4), b64('assets/audio/' + f)]))) })); } };
const art = { name: 'art', setup(b) { b.onResolve({ filter: /^art$/ }, () => ({ path: 'art', namespace: 'art' })); b.onLoad({ filter: /.*/, namespace: 'art' }, () => ({ contents: 'export default ' + JSON.stringify(Object.fromEntries(readdirSync('assets/story').filter(f => f.endsWith('.webp')).map(f => [f.slice(0, -5), b64('assets/story/' + f)]))) })); } };
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', logLevel: 'warning', plugins: [sfx, art] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const R = { vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB', latin: 'U+0000-00FF,U+2000-206F,U+2190-2193,U+2212,U+2215' };
const fonts = [['Saira Condensed', 'saira-condensed', 600, 'normal'], ['Saira Condensed', 'saira-condensed', 700, 'normal'], ['Saira Condensed', 'saira-condensed', 800, 'normal'], ['Saira Semi Condensed', 'saira-semi-condensed', 500, 'normal'], ['Saira Semi Condensed', 'saira-semi-condensed', 600, 'normal']].flatMap(([fam, id, w, st]) => Object.keys(R).map(s => `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};unicode-range:${R[s]};src:url(data:font/woff2;base64,${b64(`node_modules/@fontsource/${id}/files/${id}-${s}-${w}-${st}.woff2`)}) format("woff2")}`)).join('\n');
const icons = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${b64('assets/icon.svg')}"><link rel="icon" type="image/png" sizes="64x64" href="data:image/png;base64,${b64('assets/icon-64.png')}"><link rel="apple-touch-icon" href="data:image/png;base64,${b64('assets/icon-180.png')}">`;
const html = readFileSync('src/index.html', 'utf8').replace('<title>', () => icons + '<title>').replace('/*FONT*/', () => fonts).replace('<!--JS-->', () => `<script>${js}</script>`);
writeFileSync('Titanmaw.html', html); writeFileSync('index.html', html); // index.html dành cho GitHub Pages
console.log('OK', (html.length / 1e6).toFixed(2), 'MB');
