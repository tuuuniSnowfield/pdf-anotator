# Ink on PDF

Ink on PDF is a desktop-only Obsidian plugin for drawing with a mouse, stylus, or finger over the built-in PDF.js viewer. It provides pen, highlighter, whole-stroke eraser, undo/redo, local JSON sidecars, and native PDF Ink export. It does not replace or fork the viewer and makes no runtime network requests.

## Build, test, and install

```sh
npm install --no-package-lock
npm run verify
npm run package
```

Install the generated `dist/ink-on-pdf/` directory as `<vault>/.obsidian/plugins/ink-on-pdf/`. The only runtime dependency is `pdf-lib`; the other packages are build/test tools. Version `1.2.0` targets Obsidian `1.16.x` with the stable `1.16.0` API, declares `isDesktopOnly: true`, and uses stable APIs only. CI and manual-tag workflows upload the same installable directory as an artifact; they do not publish automatically.

## Drawing and touch

Each open PDF leaf has a docked toolbar directly above the built-in viewer. It contains Pen, Highlighter, Eraser, Undo, Redo, five color dots, and a width slider. All controls have at least 44px hit targets.

- **Auto** (default): mouse and pen input draw. Pen input uses pressure-sensitive width. Touch draws only until a pen has been seen in the plugin session; afterwards pen takes priority.
- **Pen only** and **Finger only** restrict drawing to that pointer type. Mouse draws only in Auto; other input remains available to the viewer.
- A second pointer cancels the active stroke without saving a partial stroke, releases capture, and passes the gesture through for viewer scroll/zoom.
- The pen barrel button (`buttons === 32`) temporarily invokes the eraser. Hover input is ignored; drawing uses pointerdown/move/up and pointer capture.
- Highlighters are semi-transparent. Same-style paths are composited together on screen and in export to avoid overlap darkening.

Open a PDF, choose a tool, and draw directly on any rendered page. Ink is stored in PDF user-space coordinates, so zooming and scrolling do not detach it. The settings tab controls input mode, export folder, filename pattern, auto-burn, autosave interval, and hide-ink. `Hide ink` changes visibility only; it never deletes sidecar data.

## Sidecar storage (master format)

Each PDF `folder/notes.pdf` has an optional master sidecar at `folder/notes.pdf.ink.json`. The plugin writes this exact version-1 shape:

```json
{
  "version": 1,
  "pdf": "notes.pdf",
  "pages": [
    {
      "page": 1,
      "strokes": [
        {
          "tool": "pen",
          "color": "#d20f39",
          "width": 2.5,
          "opacity": 1,
          "points": [[10, 20, 0.5], [30, 40, 0.8]]
        }
      ]
    }
  ]
}
```

- `version` is the schema version, currently `1`; `pdf` is the PDF basename.
- `pages` contains only pages with ink. `page` is the 1-based PDF page number.
- `tool` is `pen` or `highlighter`; erasers remove whole strokes and are not saved as strokes.
- `color` is a CSS hex color, `width` is in PDF user-space units, and `opacity` is from 0 to 1.
- Each point is `[x, y, pressure]`. `x` and `y` use the page crop box and rotation, not screen pixels; pressure is from 0 to 1.
- Points are ordered along the stroke. No export hashes, editor state, or plugin-specific fields are added to this JSON.

The sidecar is the durable, human-readable master; the original PDF is never modified during drawing. Saves are debounced (1 second by default), written to a sibling temporary file, and atomically renamed over the master. Close flushing is idempotent and retryable; failed sessions remain tracked instead of being discarded. Reopening loads and repaints the sidecar. A missing sidecar starts empty; a corrupt or locked sidecar produces an Obsidian Notice and is never silently replaced. This documented schema is intended to outlive the plugin.

## PDF export and batch delta

**Export current PDF with ink** writes `<name> annotated.pdf` beside the source by default. **Export all annotated PDFs** scans the vault for `*.ink.json`, writes copies to the configured vault-relative export folder (`annotated/` by default), and opens a result modal listing exported, skipped, and failed files. `{name}` in the filename pattern expands to the source basename without `.pdf`.

Export uses `pdf-lib` to create native ISO 32000 `/Subtype /Ink` annotations with `/InkList`, `/C`, `/BS /W`, `/Rect`, and opacity (`/CA`). The source bytes are not overwritten. Pressure remains in the sidecar; native InkList has no per-point pressure channel, so exported annotations use the stroke width.

Successful exports store a SHA-256 content hash per sidecar in the plugin's own `data.json`, not in the sidecar. Batch skips an unchanged sidecar when its destination already exists; changed content, a missing destination, or a changed output path is exported again. Failed exports do not advance the hash. **Auto-burn on file close** is off by default; when enabled, a successfully flushed PDF with a sidecar is exported to the same batch destination and hash state.

## Validation limits

Automated checks cover the core algorithms, atomic-write failure behavior, task ordering, and real PDF fixtures. They do not replace a real Obsidian smoke test, touchscreen testing, or external PDF-reader testing. Obsidian's public `onunload()` signature is synchronous: close operations are awaited inside the plugin, but the host may not wait for the returned promise during application quit. Leaf-close flushing is awaited; application-quit behavior is an explicit manual test in `TEST PLAN.md`.

## Engineering and scope

Framework-free coordinate, schema, history, input-policy, hash/delta, and PDF-burning functions live in `src/core`; Obsidian and DOM integration lives in `src/ui`. Vitest covers coordinate round-trips, schema validation, history/erasing, input policy, native annotations, highlighter grouping, and SHA-256 deltas. See `TEST PLAN.md` for manual desktop tests and `CHANGELOG.md` for release notes.

All processing is local. There are no shapes, image or text-box tools, collaboration features, mobile-app support, or runtime network calls.
