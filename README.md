# PDF Text Extractor

A browser-side ES module for extracting PDF text into coordinate-based pages, rows and columns. It uses PDF.js and does not perform OCR. `GetGenericCSV` returns objects, not serialized CSV.

This is a pre-release project. The orientation regression covers selected synthetic and external PDFs, not general document accuracy. See [known issues](docs/KNOWN-ISSUES.md) before use.

## Build and use

Requires Node.js 20.11 or later and npm. Install locked dependencies with `npm ci`, then run `npm run build`. Version 0.3.0-alpha.1 produces a browser-native ES module distribution. Deploy every file listed in `dist/manifest.json` together, plus the manifest, on the same HTTP(S) origin. Do not deploy only the old two-file pair: `pdf-text.mjs` now imports sibling geometry, PDF.js and Moment modules. The worker matches the pinned PDF.js version. No globals, CDN or platform-specific bundler executable are needed. Serve modules with JavaScript MIME types and permit module workers in your CSP. See [release notes](docs/RELEASE-0.3.0-alpha.1.md).

```js
import PdfText from './dist/pdf-text.mjs';

await PdfText.Init('/documents/statement.pdf');
PdfText.Document.options.rowTolerance = 0; // exact Y matching (default)
// Optional: PdfText.Document.options.statementDate = [0, 100, (item, text) => text];
// Optional: PdfText.Document.options.assignPersonalStatement = function () { ... };
await PdfText.ExtractText();
console.log(PdfText.Document.GetDocumentFlat());
console.log(PdfText.Document.GetDocumentJSON());
```

The default export is a mutable singleton and does not support concurrent operations. For independent documents, import `createPdfText` and call it once per document. The former `window.PdfText` global is no longer installed; existing method names remain. See [API documentation](docs/API.md) for index conventions, callbacks and CSV configuration.

## Validation

Run `npm test`, `npm run build`, `npx playwright install chromium`, and `npm run test:browser`. The browser smoke test generates a non-sensitive PDF and checks extraction and worker delivery. The orientation regression also compares 15 PDFs against previously captured legacy rows and 16 geometry datasets. Browser acceptance remains outstanding. The fixtures and extracted data are not committed.

## Privacy

Statements can contain personal and financial information. Process only authorized files and do not commit real statements or extracted personal data. Personal-statement views contain whole matching pages, including potentially unrelated users' data. No licence has been granted in this repository.
