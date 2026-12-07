# PDF Text Extractor 0.3.0-alpha.1

## Reconciled baseline

The original GitHub main branch is unchanged. The archived modern v0.2.0 source was reconciled at commit a6104fc1753a87de31b09e911a47dbc6b7892ec0; src/pdf-text.js in that checkpoint has Git blob ffc6b4eb656a76b2dbad448c8f7cdad60c871817. Geometry is unchanged from commit 0cd6e48a70c6846bc5c5096906dd14c3a63cb504. The integration only adds API access and packaging, not new geometric algorithms.

## Build and consume

Use Node 20.11 or later, `npm ci`, `npm test`, and `npm run build`. The build uses native browser modules instead of the previous esbuild two-file bundle, avoiding the platform-specific bundler binary. It retains PDF.js 4.10.38 and Moment.js 2.30.1. Existing dev dependencies remain locked. Deploy the complete manifest-listed distribution alongside manifest.json; preserve sibling filenames. The checked-in distribution-manifest.json records the verified build. No dependency is loaded from a CDN. Vendor the full set in Template Builder when the integration is approved, not just pdf-text.mjs and the worker.

```js
import { createPdfText, logicalPage, VERSION } from './vendor/pdf-text.mjs';
const pdf = createPdfText();
await pdf.Init('/documents/report.pdf');
await pdf.ExtractText(); // existing behaviour
const evidence = await pdf.ExtractGeometry(); // separate opt-in operation
const pages = evidence.map(page => logicalPage(page, {
  mode: 'reading', angle: 90, angleTolerance: 1,
  rowTolerance: 1, whitespace: 'ignore'
}));
```

## Validation

Node 22.16.0: eight unit tests pass. Build twice and compare manifest.json: identical. Replayed all 15 PDFs in the mixed-orientation test suite using the built distribution and the v0.4.0-alpha.1 Template Builder runtime. Compared legacy nested rows to Claude run 2 builder-vendor-rows.json for each PDF, and each template/frame pair to its P-output CSV and P-diagnostics JSON. All 15 legacy outputs and all 16 geometry datasets (120 records, including summary rows) and diagnostic arrays match. ROT-007 uses two separate extraction passes; ROT-003 spatial context is still unresolved. These are regression checks against prior results, not fresh external ground truth. PDF.js reported standardFontDataUrl warnings in Node but completed extraction. No PDFs, reference data or personal information are committed.

Browser smoke test was attempted: Playwright's pinned Chromium executable was unavailable; the system Chromium override launched but navigation to the local HTTP test server was blocked by the execution environment. Browser acceptance, full geometry overlay validation, grouped PDF export, and updating the Builder vendor distribution remain outstanding. Run `npx playwright install chromium` and `npm run test:browser` locally. Optionally set CHROMIUM_EXECUTABLE_PATH to an installed Chromium executable. The original extractor and template runtime algorithms remain unchanged.
