# Roadmap (proposed)

This is a planning document, not evidence of completed work.

## v0.1.0: baseline

- [x] Preserve the source as supplied in conversation
- [x] Add initial documentation and known-issues register
- [ ] Validate against a real, sanitized PDF fixture
- [ ] Confirm dependency versions and extraction contract

## v0.2.0: stabilization

- [ ] Eliminate implicit global `that` and fix flat accessors
- [ ] Propagate async errors and validate options
- [ ] Correct page boundaries and row grouping with configurable tolerance
- [ ] Handle blank pages and common text transform variations
- [ ] Add unit tests, fixtures and smoke checks

## v0.3.0: reusable configuration

- [ ] Define documented schemas for statement/user mapping and columns
- [ ] Add sample fixtures and browser demonstration
- [ ] Export properly escaped CSV text
- [ ] Add safeguards for mixed-user pages and sensitive data

## v0.4.0: modern architecture

- [ ] Replace singleton with independent extractor instances
- [ ] Pin supported PDF.js versions and document worker configuration
- [ ] Replace unnecessary Moment.js dependency
- [ ] Introduce consistent indices and typed results (with migration path)

## v1.0.0: release candidate

- [ ] Full regression suite and browser compatibility checks
- [ ] Document limitations and security/privacy considerations
- [ ] Choose licence and distribution strategy
