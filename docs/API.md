# API reference

Import the default `PdfText` singleton from `dist/pdf-text.mjs`, or use the named `createPdfText()` factory for isolated instances. The optional factory argument is a PDF.js-compatible loader, useful for tests. The build deploys a matching PDF.js worker alongside the module. Do not run simultaneous operations on the same instance.

## Loading and extraction

- `Init(url)` clears prior results and loads a URL using PDF.js. It rejects on load errors and leaves no loaded document after failure.
- `ExtractText()` requires a loaded document, clears previous output, extracts pages, invokes the optional assignment callback and builds nested pages. It rejects on page, text, option, date-parser and callback errors; extraction failures clear partial results. A repeated call replaces prior results.
- `getPageText(pageNum)` appends a single page's flat items to `_ALL_TEXT` and resolves `true`; `pageNum` is 1-based. This low-level method does not build document views.

## Accessors

`Document.GetDocumentText`, `GetPageText`, `GetLineText` and `GetColumnText` return formatted text. The corresponding `GetDocumentJSON`, `GetPageJSON`, `GetLineJSON` and `GetColumnJSON` return JavaScript objects, not JSON strings. Nested page, row and column arguments are 0-based. All PDF pages, including blanks, have a nested page entry.

`GetDocumentFlat`, `GetPageFlat`, `GetLineFlat` and `GetColumnFlat` return arrays of flat items. Their page argument is the 1-based PDF page number; row and column arguments are 0-based. Missing flat matches return empty arrays. Flat items include `PAGE_NO`, `X_POS`, `X_POS_END`, `Y_POS`, `PAGE_HEIGHT`, `FONT_SIZE`, `WIDTH`, `TEXT`, `ROW_INDEX` and `COL_INDEX`. Nested pages have `index`, `row` and, for pages with text items, `height`; rows have `user`, `ypos`, `Key`, `column`; columns have `text`, `xpos`, `ypos`, `width`, `fontsize`. Empty text items remain in both representations so indices agree.

`GetUsers()` returns distinct `USER` values, including undefined if present. `GetPersonalStatementJSON(user)` and `GetPersonalStatementFlat(user)` return copies of whole pages containing a matching user, not user-filtered content. The latter returns an array of per-page arrays. Treat both as sensitive on mixed-user pages.

## Configuration

Set properties on `Document.options` before extraction:

- `rowTolerance`: finite nonnegative PDF coordinate units, default `0`. Items are sorted by page and Y; a row includes items at most this distance from its first Y, inclusive. Rows never cross pages. Columns within a row are ordered by X.
- `statementDate`: optional `[xMin, xMax, parser]`; matching X bounds are inclusive. The parser receives `(item, text)` and its return is parsed by bundled Moment.js. The first valid date becomes `StatementDate` in `YYYY-MM-DD` format.
- `assignPersonalStatement`: optional function, called with `this` bound to `Document` after flat extraction. It may annotate items with `USER` and `KEY`; a returned promise is awaited.

`GetGenericCSV(user)` requires `CSVColumns` (nonempty array of line templates whose fields map to `[xMin, xMax, optionalFormatter]`), `csvOptions.PK` (a field in the first template), `csvOptions.validRow`, finite increasing `tableRowStart`/`tableRowEnd`, and a valid `tableRowStartRegex` source string. X ranges are lower-inclusive and upper-exclusive; Y bounds are exclusive. The default `validRow(c1, c2)` returns `c1 != c2`. A custom formatter is called with `this` bound to `Document` and arguments `(row, text, accumulatedRow, fieldName)` and must return a string. The default formatter joins text with spaces. This API returns an array of objects and retains legacy record-boundary behavior; inspect results for your layout.

See [known issues](KNOWN-ISSUES.md) for extraction limitations.

## Opt-in geometry (0.3.0-alpha.1)

After `await pdf.Init(url)`, `await pdf.ExtractGeometry()` returns fresh geometric evidence for every page. It does not replace or populate the legacy flat or nested rows and does not invoke legacy assignment or date callbacks. `ExtractText()` continues to use the original coordinates and defaults. The module exports `VERSION`, `readPageGeometry`, `readDocumentGeometry` and `logicalPage` as well as the original singleton and factory. Pass each returned page to `logicalPage(page, options)` to select a reading frame and group fragments. See [geometry documentation](GEOMETRY-ALPHA-2A.md) and [release notes](RELEASE-0.3.0-alpha.1.md).
