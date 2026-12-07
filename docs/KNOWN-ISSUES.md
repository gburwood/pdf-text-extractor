# Known issues and limitations

This project remains unverified against representative real PDFs. Synthetic tests do not establish table extraction accuracy or browser compatibility beyond the tested configuration.

- The default export is mutable and is not safe for overlapping calls. Use separate `createPdfText()` instances for separate documents.
- Personal-statement accessors copy entire matching pages, including content from other users. Do not treat them as access-control boundaries.
- `GetGenericCSV` returns objects, not CSV text. Its legacy record-boundary and final-row validation behavior may include or drop unexpected rows. Table configuration is layout-specific.
- Statement-date detection uses only X bounds, not page or Y bounds. Moment.js parsing can be ambiguous for non-ISO inputs.
- PDF text can be fragmented, out of order, overlapping or rotated. Font size uses `transform[0]` and is not a general transformed-font measurement. Y inversion uses viewport height; rotated or offset page geometry is not fully handled.
- Exact Y matching is the default; nonzero tolerance uses a first-item anchor and may merge nearby distinct rows or split a sloped row. Inspect results for each layout.
- Scanned PDFs require OCR, which is not provided.
- JSON-named accessors return objects; flat and nested page indices use different bases.
- The browser bundle requires an accessible adjacent worker and appropriate MIME types and CSP. Real-document and broader browser compatibility remain to be established.
- Dependencies are directly pinned but no lockfile or published licence is provided. Transitive dependency resolution can change between installations.
