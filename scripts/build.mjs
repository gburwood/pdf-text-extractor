import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['src/pdf-text.js'], outfile: 'dist/pdf-text.mjs', bundle: true, format: 'esm', platform: 'browser', target: ['es2022'] });
await copyFile(require.resolve('pdfjs-dist/build/pdf.worker.min.mjs'), 'dist/pdf.worker.min.mjs');
