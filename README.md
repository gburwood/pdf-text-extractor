# PDF Text Extractor

A browser-side JavaScript PDF text extractor based on [PDF.js](https://mozilla.github.io/pdf.js/), originally built to turn fixed-layout statements into structured page, row and column data.

> **Status: v0.1.0 baseline (unverified).** This repository preserves the original supplied implementation for review. It has known defects, has not been tested here, and is **not production-ready**.

## What it does

- Loads PDFs with a global `pdfjsLib`.
- Extracts text items with page numbers and x/y coordinates.
- Sorts text items and assembles both flat and nested page/row/column representations.
- Exposes convenience accessors for extracted text and JSON-like objects.
- Supports an application-supplied callback to tag text with users.
- Attempts to parse coordinate-bounded rows into configurable CSV-shaped objects.

It does **not** perform OCR, and `GetGenericCSV` returns an **array of objects**, not a serialized CSV file.

## Files

- `src/pdf-text.js`: the original JavaScript, preserved without intentional fixes.
- `docs/API.md`: entry points, data shapes, configuration and constraints.
- `docs/KNOWN-ISSUES.md`: identified defects and limitations.
- `CHANGELOG.md`: version history.
- `ROADMAP.md`: proposed development plan.

## Requirements

The baseline expects browser globals:

- `pdfjsLib` (PDF.js, with a compatible worker configured for the installed version)
- `moment` (Moment.js), for statement dates
- `window` (it exposes `window.PdfText`)

These libraries are **not bundled**. PDF.js API compatibility varies across versions; the original code uses an older invocation pattern and a private page property. A compatible dependency set has not been validated.

## Intended usage

After loading compatible PDF.js, its worker, Moment.js and `src/pdf-text.js`:

```js
const extractor = window.PdfText;
await extractor.Init("/documents/statement.pdf");

// Required application-specific configuration, e.g.:
// extractor.Document.options.statementDate = [xStart, xEnd, (item, text) => text];
// extractor.Document.options.assignPersonalStatement = function () { ... };
// extractor.Document.options.CSVColumns = [...];
// extractor.Document.options.csvOptions.PK = "TransactionId";
// extractor.Document.options.tableRowStart = 0;
// extractor.Document.options.tableRowEnd = 800;
// extractor.Document.options.tableRowStartRegex = "^\\d";

await extractor.ExtractText();

console.log(extractor.Document.GetDocumentFlat());
console.log(extractor.Document.GetDocumentJSON());
```

The configuration shown above is **illustrative only**; real PDFs need a tailored schema and layout mapping. The baseline is a mutable singleton and is not safe for simultaneous document processing.

## Security and privacy

Statements can contain personal and financial data. Avoid committing actual statements or extracted personal information. Process only files you are authorized to access. Because this version uses a global browser object, isolate sensitive use cases and review the implementation before deployment.

## Development

See [known issues](docs/KNOWN-ISSUES.md) before using it. A future release should add deterministic fixtures, tests and proper error propagation before changing parsing behaviour. No licence has been granted in this repository.
