# Roadmap

## Stabilization proposal

- Provide an ES module while retaining the existing method names.
- Scope state, repair flat accessors, propagate errors and validate configuration.
- Assemble page-local rows including blank pages, with exact matching by default and configurable tolerance.
- Bundle PDF.js, its matching worker and Moment.js; add synthetic unit and browser smoke tests.

## Future work

- Validate against sanitized, representative PDFs and a wider browser matrix.
- Define stronger statement/user mapping and table schemas; avoid exposing mixed-user pages.
- Improve geometry for rotated and offset pages and transformed fonts.
- Export properly escaped CSV text and review legacy record-boundary behavior.
- Add a dependency lockfile and choose a licence and distribution strategy.
