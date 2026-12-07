import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const require = createRequire(import.meta.url);
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
await mkdir('dist', { recursive: true });
let source = await readFile('src/pdf-text.js', 'utf8');
for (const [from, to] of [["from 'pdfjs-dist'", "from './pdf.min.mjs'"], ["from 'moment'", "from './moment.mjs'"]]) {
  if (!source.includes(from)) throw new Error(`Missing expected import: ${from}`);
  source = source.replace(from, to);
}
await writeFile('dist/pdf-text.mjs', source);
const assets = [
  ['src/geometry.mjs', 'geometry.mjs'],
  [require.resolve('pdfjs-dist/build/pdf.min.mjs'), 'pdf.min.mjs'],
  [require.resolve('pdfjs-dist/build/pdf.worker.min.mjs'), 'pdf.worker.min.mjs'],
  [require.resolve('moment/dist/moment.js'), 'moment.mjs'],
  [require.resolve('pdfjs-dist/LICENSE'), 'LICENSE-pdfjs.txt'],
  [require.resolve('moment/LICENSE'), 'LICENSE-moment.txt']
];
for (const [src, dest] of assets) await copyFile(src, `dist/${dest}`);
const files = {};
for (const name of ['pdf-text.mjs', ...assets.map(a => a[1])]) {
  const data = await readFile(`dist/${name}`);
  files[name] = { bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };
}
await writeFile('dist/manifest.json', JSON.stringify({ name: pkg.name, version: pkg.version, format: 'browser-esm', entry: 'pdf-text.mjs', dependencies: pkg.dependencies, files }, null, 2) + '\n');
