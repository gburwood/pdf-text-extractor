import test from 'node:test';
import assert from 'node:assert/strict';
import { createPdfText } from '../src/pdf-text.js';

const item = (text, x, y, width = 5) => ({ str: text, width, transform: [10, 0, 0, 10, x, 100 - y] });
function loader(pages) {
  return { getDocument() { return { promise: Promise.resolve({ numPages: pages.length, async getPage(n) {
    const page = pages[n - 1];
    if (page instanceof Error) throw page;
    return { getViewport: () => ({ height: 100 }), async getTextContent() { if (page.error) throw page.error; return { items: page }; } };
  } }) }; } };
}
async function setup(pages) { const pdf = createPdfText(loader(pages)); await pdf.Init('fixture.pdf'); return pdf; }

test('pages, blank pages, zero Y, indices, accessors and no implicit global', async () => {
  const pdf = await setup([[item('b', 20, 0), item('a', 10, 0), item('next', 10, 10)], [], [item('third', 10, 10)]]);
  await pdf.ExtractText();
  const d = pdf.Document;
  assert.equal(d.PagesText.length, 3);
  assert.deepEqual(d.PagesText.map(p => p.row.length), [2, 0, 1]);
  assert.equal(d.GetDocumentText(), '__PAGE_1\na b \nnext \n__PAGE_2\n__PAGE_3\nthird \n');
  assert.deepEqual(d.GetLineFlat(1, 0).map(t => t.TEXT), ['a', 'b']);
  assert.deepEqual(d.GetColumnFlat(1, 0, 1).map(t => t.TEXT), ['b']);
  assert.deepEqual(d.GetColumnFlat(3, 0, 0).map(t => t.TEXT), ['third']);
  assert.deepEqual(d.GetPageFlat(2), []);
  assert.equal(d.GetColumnJSON(2, 0, 0).text, 'third');
  assert.equal(Object.hasOwn(globalThis, 'that'), false);
  await pdf.ExtractText();
  assert.equal(d.FlatPagesText.length, 4);
});

test('exact default and inclusive anchored tolerance with left-to-right columns', async () => {
  const pdf = await setup([[item('right', 30, 10), item('left', 5, 10.5), item('separate', 10, 11.01)]]);
  await pdf.ExtractText();
  assert.equal(pdf.Document.PagesText[0].row.length, 3);
  pdf.Document.options.rowTolerance = 0.5;
  await pdf.ExtractText();
  assert.equal(pdf.Document.PagesText[0].row.length, 2);
  assert.deepEqual(pdf.Document.GetLineJSON(0, 0).column.map(c => c.text), ['left', 'right']);
  assert.equal(pdf.Document.GetColumnFlat(1, 0, 0)[0].TEXT, 'left');
  pdf.Document.options.rowTolerance = 1;
  await pdf.ExtractText();
  assert.equal(pdf.Document.PagesText[0].row.length, 2);
});

test('loading, page, content, options and callback errors reject and clear output', async () => {
  const broken = createPdfText({ getDocument() { return { promise: Promise.reject(new Error('load')) }; } });
  await assert.rejects(broken.Init('bad'), /load/);
  await assert.rejects(broken.ExtractText(), /Init/);
  for (const page of [new Error('page'), { error: new Error('content') }]) {
    const pdf = await setup([page]);
    await assert.rejects(pdf.ExtractText(), /page|content/);
    assert.deepEqual(pdf.Document.FlatPagesText, []);
  }
  const pdf = await setup([[item('x', 1, 1)]]);
  pdf.Document.options.rowTolerance = -1;
  await assert.rejects(pdf.ExtractText(), /rowTolerance/);
  pdf.Document.options.rowTolerance = 0;
  pdf.Document.options.assignPersonalStatement = async () => { throw new Error('callback'); };
  await assert.rejects(pdf.ExtractText(), /callback/);
  assert.deepEqual(pdf.Document.PagesText, []);
  pdf.Document.options.assignPersonalStatement = null;
  pdf.Document.options.statementDate = [0, 2, () => { throw new Error('date'); }];
  await assert.rejects(pdf.ExtractText(), /date/);
});

test('date, user callbacks and CSV configuration', async () => {
  const pdf = await setup([[item('2026-12-01', 1, 10), item('description', 20, 10)]]);
  const d = pdf.Document;
  d.options.statementDate = [0, 10, (_, text) => text];
  d.options.assignPersonalStatement = function () { this.FlatPagesText.forEach(t => { t.USER = 'alice'; }); };
  await pdf.ExtractText();
  assert.equal(d.StatementDate, '2026-12-01');
  assert.deepEqual(d.GetUsers(), ['alice']);
  assert.equal(d.GetPersonalStatementFlat('alice')[0].length, 2);
  assert.throws(() => d.GetGenericCSV('alice'), /CSVColumns/);
  Object.assign(d.options, { CSVColumns: [{ id: [0, 10], description: [10, 50] }], tableRowStart: 0, tableRowEnd: 100, tableRowStartRegex: '^2026' });
  d.options.csvOptions.PK = 'id';
  assert.deepEqual(d.GetGenericCSV('alice'), [{ id: '2026-12-01', description: 'description' }]);
});
