// src -> 轟輪GOURIN.html と index.html（中身は同じ1ファイル）   node build.mjs [--test]
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const R = path.dirname(fileURLToPath(import.meta.url)), test = process.argv.includes('--test');
export async function bundle(entry, out, html) {
  const r = await build({ entryPoints: [path.join(R, entry)], bundle: true, minify: !test, format: 'iife', write: false, logLevel: 'warning', loader: { '.json': 'json', '.txt': 'text', '.ogg': 'binary' } });
  const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script'), h = fs.readFileSync(path.join(R, html), 'utf8').replace('/*BUNDLE*/', () => js);
  if (test) fs.mkdirSync(path.join(R, 'shots'), { recursive: true });
  for (const f of out) fs.writeFileSync(path.join(R, f), h); return h.length;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = await bundle('src/main.js', test ? ['shots/test.html'] : ['index.html', '轟輪GOURIN.html'], 'src/game.html'); console.log('built', (n / 1e6).toFixed(2) + 'MB'); }
