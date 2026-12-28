import { build } from 'esbuild'; import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('.view', { recursive: true });
await build({ entryPoints: ['tools/view.js'], bundle: true, format: 'iife', outfile: '.view/view.js', logLevel: 'warning', plugins: [{ name: 'stub', setup(b) { b.onResolve({ filter: /^(sfx|art)$/ }, a => ({ path: a.path, namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default {}' })); } }] });
writeFileSync('.view/view.html', '<!doctype html><meta charset=utf-8><title>view</title><body><script src="view.js"></script></body>');
console.log('view ok');
