# API reference (baseline v0.1.0)

This documents **observed intent**, not a tested compatibility guarantee.

## Loading and extraction

`window.PdfText.Init(url)` is asynchronous. It clears previous output, stores the URL and calls PDF.js `getDocument`, retaining the PDF document.

`window.PdfText.ExtractText()` launches per-page text extraction, sorts the resulting flat items, invokes `Document.AssignPersonalStatement()` and constructs nested pages. It returns a Promise; baseline error paths can leave that promise pending.

`window.PdfText.getPageText(pageNum)` extracts item strings and coordinates from a 1-based page number.

## Document accessors

| Method | Intended return |
| --- | --- |
| `GetDocumentText()` | Concatenated page text, prefixed with `__PAGE_n` |
| `GetPageText(pageNo)` | Text of one page (0-based index) |
| `GetLineText(pageNo, lineNo)` | Text of one row |
| `GetColumnText(pageNo, lineNo, colNo)` | Text of one item plus space |
| `GetDocumentJSON()` | Nested `PagesText` array (not a JSON string) |
| `GetPageJSON(pageNo)` | Nested page object |
| `GetLineJSON(pageNo, lineNo)` | Nested row object |
| `GetColumnJSON(pageNo, lineNo, colNo)` | Nested column object |
| `GetDocumentFlat()` | Flat `FlatPagesText` array |
| `GetPageFlat(pageNo)` | Flat items whose `PAGE_NO` equals `pageNo` (1-based) |
| `GetLineFlat(pageNo, lineNo)` | Intended flat row items; currently broken |
| `GetColumnFlat(pageNo, lineNo, colNo)` | Intended flat column item; currently broken |
| `GetUsers()` | Distinct `USER` values from flat items |
| `GetPersonalStatementJSON(user)` | Nested pages containing any items tagged with user |
| `GetPersonalStatementFlat(user)` | Array of per-page flat-item arrays for tagged user |
| `GetGenericCSV(user)` | Array of field/value objects derived from configured x-coordinate ranges |

Some methods rely on undeclared global `that` and may fail or use unintended state.

## Shapes

Flat items have `PAGE_NO`, `X_POS`, `X_POS_END`, `Y_POS`, `TEXT`, `PAGE_HEIGHT`, `FONT_SIZE`, `WIDTH` and later `ROW_INDEX`, `COL_INDEX`. Optional callback-supplied values include `USER` and `KEY`.

Nested pages have `index`, `row` and sometimes `height`; rows have `user`, `ypos`, `Key` and `column`; columns have `text`, `xpos`, `ypos`, `width`, `fontsize`.

## Configuration

`Document.options` defaults:

- `defaultTextFormatter(currentValue, text)`: joins with a space and trims.
- `csvOptions.PK`: defaults to the empty string, so configure a key field.
- `csvOptions.validRow(c1, c2)`: defaults to `c1 != c2`.

Other **required application-provided** settings used by the baseline:

- `statementDate = [xMin, xMax, parser(item, text)]`, where the parser returns something accepted by Moment.js.
- `assignPersonalStatement`: callback called with `this` bound to `Document`; expected to annotate `FlatPagesText` with user information.
- `CSVColumns`: array of line templates; each property maps to `[xMin, xMax, optionalFormatter]`.
- `tableRowStart` and `tableRowEnd`: y-coordinate bounds.
- `tableRowStartRegex`: regex source used to recognize the start of a new record.

`CSVColumns` formatters are called as `formatter(row, text, accumulatedRow, fieldName)` with `this` bound to `Document`. They must return a string, because the baseline calls `.trim()` on the result.

## Coordinate/index conventions

- PDF page numbers in flat output start at **1**.
- Most nested accessors take **0-based** page indices.
- X/Y positions are derived from the PDF text transforms, with Y inverted relative to page height.
- Rows are grouped by **exact floating-point Y equality**, so even small variations can split visually aligned text.

See [known issues](KNOWN-ISSUES.md).
