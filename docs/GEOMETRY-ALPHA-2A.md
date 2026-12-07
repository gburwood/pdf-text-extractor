# Alpha 2A: opt-in geometry foundation

This module is a first geometric extraction increment. It does not replace src/pdf-text.js, alter its legacy coordinate convention, or depend on a particular PDF.js import or a new package. Supply an already loaded PDF.js document or page.

```js
import { readDocumentGeometry, logicalPage } from './src/geometry.mjs';
const geometry = await readDocumentGeometry(pdf.Document.pdfDocument);
const pages = geometry.map(g => logicalPage(g, {
  mode: 'reading', angle: 90, angleTolerance: 1,
  rowTolerance: 1, whitespace: 'ignore'
}));
```

- readPageGeometry(page, pageNumber) preserves every text item (including whitespace), source index, raw matrix, baseline origins, raw/display angles, advance scale, font size estimate, font and direction metadata, and approximate font-metric quadrilaterals. Non-text marked-content entries are skipped.
- readDocumentGeometry(document) processes all pages in order.
- logicalPage(geometry, options) returns a page with index, width, height, row and column data compatible with the Template Builder runtime. Each column has a fragmentId linking to the original item. It does not mutate the evidence.
- mode=display (default) uses PDF.js viewport coordinates, including page rotation/crop/scale. mode=reading projects raw PDF coordinates onto an explicitly selected reading angle (counterclockwise from raw +X), with top-down Y and the projected crop box as origin. Reading units are raw PDF units; display positions are viewport units. Column widths and font sizes remain raw text metrics in both modes.
- angleTolerance=null retains all orientations; a numeric tolerance filters against the requested raw angle, even in display mode. Do not use it to discard mixed-orientation headers indiscriminately.
- whitespace=anchor (default) retains whitespace when grouping. whitespace=ignore excludes it from logical rows, not from raw evidence. This is an opt-in experiment, not whitespace attachment.
- rowTolerance is an anchored, inclusive baseline grouping tolerance. Rotated text envelopes are estimates, not exact glyph/clipping bounds; true vertical writing and RTL reading order are not reconstructed.
- No automatic orientation detection, region selection, spatial context, browser overlay or grouped PDF export integration is included.

## Validation

Run `node --test tests/geometry.test.mjs` (Node 22 tested). The development environment additionally exercised all 15 mixed-orientation PDFs using PDF.js 4.10.38 and the existing Template Builder runtime: all selected outputs matched the previous benchmark CSVs, including 30 agstat detail records, 10 rotated detail records plus pooled summary, six ROT-006 records and three rotated ROT-007 records. ROT-008 used raw reading-frame coordinates and updated table bounds. ROT-003 spatial context remains unresolved. These are regression comparisons, not new independent ground truth. No external PDF or derived data is committed to this public repository.

## Baseline and next steps

GitHub main contains the original browser IIFE. The previously tested v0.2.0 ES-module distribution is not yet reconciled with that public source tree. This module deliberately works alongside either API using its loaded PDF.js document. Establish the modern source/build baseline before bundling this module into the Template Builder. Keep existing extraction defaults untouched until compatibility and browser acceptance tests pass.
