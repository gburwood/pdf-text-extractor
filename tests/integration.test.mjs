import test from 'node:test';
import assert from 'node:assert/strict';
import { createPdfText, logicalPage, VERSION } from '../src/pdf-text.js';

test('geometry is opt-in, exported, and leaves legacy extraction unchanged', async () => {
  const page = { pageNumber: 1, view: [0, 0, 100, 200], getViewport: () => ({ width: 100, height: 200, rotation: 0, transform: [1, 0, 0, -1, 0, 200] }), getTextContent: async () => ({ items: [{ str: 'sideways', width: 20, height: 10, transform: [0, 10, -10, 0, 30, 40] }], styles: {} }) };
  const pdf = createPdfText({ getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPage: async () => page }) }) });
  assert.equal(VERSION, '0.3.0-alpha.1');
  await assert.rejects(pdf.ExtractGeometry(), /Init/);
  await pdf.Init('fixture.pdf');
  await pdf.ExtractText();
  const legacy = JSON.stringify(pdf.Document.GetDocumentJSON());
  const geometry = await pdf.ExtractGeometry();
  assert.equal(geometry[0].fragments[0].rawAngle, 90);
  const rows = logicalPage(geometry[0], { mode: 'reading', angle: 90, angleTolerance: 1 });
  assert.equal(rows.row[0].column[0].fontsize, 10);
  assert.equal(JSON.stringify(pdf.Document.GetDocumentJSON()), legacy);
  await pdf.ExtractText();
  assert.equal(JSON.stringify(pdf.Document.GetDocumentJSON()), legacy);
});
