# Known issues in the original baseline

The code in `src/pdf-text.js` is intentionally unchanged. The following issues were identified by static review; no runtime regression tests have been run.

## Critical / high

1. **Implicit global `that`.** Multiple methods assign `that = this` without a declaration. This leaks shared global state and can break nested or concurrent calls; `GetGenericCSV` accesses it before assigning it locally.
2. **Broken flat accessors.** `GetLineFlat` calls unqualified `GetPageFlat()` with no arguments; `GetColumnFlat` similarly calls unqualified `GetLineFlat()`. They will generally throw.
3. **Page/row assembly boundary bugs.** Sorting by page and Y, then comparing only `Y_POS` to decide when a new row starts, can carry rows between pages. When page changes with the same Y value, rows can also be attached to the wrong page. Empty pages are not explicitly represented.
4. **Exact Y equality.** Fractional text transforms can split a visual row into several rows. A configurable vertical tolerance or baseline clustering is needed.
5. **Promise errors are not propagated.** Rejections from `getPage` / `getTextContent` and `Promise.all` are not caught or forwarded in the custom Promise wrappers; callers can hang.
6. **Incomplete defaults.** `statementDate`, `CSVColumns`, table bounds and row-start regex are accessed without validation. A standalone call can throw.
7. **Non-reentrant singleton.** `window.PdfText` and shared arrays permit calls to interfere with each other.

## Other defects / limitations

8. `pdfPage._pageInfo.view[3]` uses a private PDF.js member; use a public viewport API.
9. `pdfjsLib.getDocument(url,{fontExtraProperties: true})` may not apply the option as intended, depending on PDF.js version.
10. `FONT_SIZE = item.transform[0]` is not a general font-size calculation for rotated or transformed text.
11. `GetGenericCSV` uses `CSVRow[PK].trim()??""`; calling `.trim()` on `undefined` fails before nullish coalescing can help.
12. `GetGenericCSV` may drop or include rows inconsistently, notably when primary keys are blank, when a record starts before the configured table region, or when table line template indices exceed `CSVColumns`.
13. `GetPersonalStatementJSON(user)` collects *whole pages* for any matched user, then relies on row-level labels later; mixed-user pages need careful filtering.
14. `GetPersonalStatementFlat(user)` returns nested arrays despite the name.
15. `GetGenericCSV` produces objects, not actual RFC 4180 CSV text.
16. `StatementDate` attempts parsing on items in a configured X range without an explicit Y/page bound.
17. Text items can be out of reading order, fragmented, overlap or be rotated; text-only PDF extraction does not handle scanned pages without OCR.
18. `GetDocumentJSON` and similar names return JavaScript objects rather than serialized JSON.
19. The API mixes 0-based and 1-based page numbering.
20. No tests, pinned dependencies, published licence or compatibility matrix have been provided.

## Priority

First add tests from sanitized, representative PDFs. Then fix state handling, error propagation, page/row boundaries and options validation without silently changing expected extracted values.
