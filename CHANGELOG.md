# Changelog

## 1.3.0

- Add rectangle and ellipse tools with drag previews, whole-item erasing, undo/redo, and native Square/Circle export.
- Add text boxes with an Obsidian input dialog, stored line wrapping, font sizing, and native FreeText appearances.
- Add true PDF text-layer highlighting with DOM rectangles, PDF QuadPoints, and native Highlight export.
- Introduce sidecar schema version 2 with validated shapes, texts, and highlights while preserving version-1 stroke migration.
- Replace existing sidecars through temporary files, backups, and rollback to avoid destination-exists failures on repeated saves.
- Ignore late input/dialog commits after leaf close and expand renderer, schema, input, and persistence regression tests.

## 1.2.0

- Replace the floating draggable toolbar and FAB with one docked toolbar directly above each PDF leaf.
- Remove toolbar position and collapsed-state persistence.
- Support current Obsidian PDF.js containers and data-numbered pages while retaining legacy selectors.
- Enable mouse drawing in Auto mode and make overlay pointer handling explicit.
- Size Ink annotation rectangles so PDF.js preserves wide pen and highlighter strokes.
- Keep accepted drawing pointerdown events from triggering Obsidian's annotation popups.
- Update regression tests, the manual test plan, and installable release metadata.

## 1.1.0

- Target the latest stable Obsidian API (`1.16.0`) and retain desktop-only, stable-API usage.
- Write sidecars through sibling temporary files and atomic rename, preserving the original on failure.
- Make close flushing idempotent and retryable, serialize workspace refreshes, and await auto-burn callbacks.
- Retain failed sessions for retry and route viewer/lifecycle failures to user-facing Notices.
- Add rotated/crop-box/multi-page PDF fixtures and direct batch delta/collision regression tests.
- Add `npm run verify`, an installable `dist/ink-on-pdf` package, a tracked minified `main.js`, and CI/manual-tag artifact workflows.

## 1.0.0

- M1: added MutationObserver PDF page overlays, pdf.js-compatible coordinate conversion, and pen drawing.
- M2: added versioned JSON sidecars, validation, debounced autosave, close flushing, and repaint on reopen.
- M3: added immutable undo/redo history, whole-stroke erasing, and temporary barrel-button erasing.
- M4: added Auto/Pen/Finger input policies, pen priority, two-pointer cancellation/pass-through, highlighter compositing, and the draggable collapsible toolbar.
- M5: added single-file export as native ISO 32000 Ink annotations using pdf-lib.
- M6: added multi-page lifecycle cleanup, hide-ink behavior, and the complete settings tab.
- M7: added vault-wide batch export, SHA-256 delta skipping, result modal, destination collision handling, and optional auto-burn on close.
- Added release documentation, manual test plan, stable-API typing compatibility, and patched build/test tooling.
