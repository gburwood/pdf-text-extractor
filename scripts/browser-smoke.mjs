import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

// Generate a small valid PDF with a blank second page and ASCII text on page one.
function fixture() {
  const stream = 'BT /F1 12 Tf 20 100 Td (Hello PDF) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}
const requests = [];
const server = createServer(async (req, res) => {
  requests.push(req.url);
  try {
    if (req.url === '/') { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><title>PDF smoke</title>'); }
    else if (req.url === '/fixture.pdf') { res.setHeader('Content-Type', 'application/pdf'); res.end(fixture()); }
    else if (['/pdf-text.mjs', '/pdf.worker.min.mjs', '/pdf.min.mjs', '/moment.mjs', '/geometry.mjs'].includes(req.url)) { res.setHeader('Content-Type', 'text/javascript'); res.end(await readFile('dist' + req.url)); }
    else { res.statusCode = 404; res.end(); }
  } catch { res.statusCode = 500; res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const result = await page.evaluate(async () => {
    const { default: pdf, logicalPage, VERSION } = await import('/pdf-text.mjs');
    await pdf.Init('/fixture.pdf');
    await pdf.ExtractText();
    const geometry = await pdf.ExtractGeometry();
    return { version: VERSION, text: pdf.Document.GetDocumentText(), pages: pdf.Document.PagesText.length, blank: pdf.Document.PagesText[1].row.length, logical: logicalPage(geometry[0]).row.flatMap(r => r.column.map(c => c.text)).join(' ') };
  });
  assert.equal(result.version, '0.3.0-alpha.1');
  assert.match(result.text, /Hello PDF/);
  assert.match(result.logical, /Hello PDF/);
  assert.equal(result.pages, 2);
  assert.equal(result.blank, 0);
  assert.ok(requests.includes('/pdf.worker.min.mjs'), 'matching worker should be requested');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
