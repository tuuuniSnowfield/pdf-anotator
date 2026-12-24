# Ink on PDF

Ink on PDF is a desktop-only Obsidian plugin for annotating the built-in PDF.js viewer with a mouse, stylus, or finger. Version 1.3.0 provides pen and marker strokes, true PDF text highlighting, rectangles, ellipses, text boxes, whole-item erasing, undo/redo, local JSON sidecars, and native PDF export. It does not replace or fork the viewer and makes no runtime network requests.

## Build, test, and install

```sh
npm install --no-package-lock
npm run verify
npm run package
```

Install `dist/ink-on-pdf/` as `<vault>/.obsidian/plugins/ink-on-pdf/`. The only runtime dependency is `pdf-lib`. Version `1.3.0` targets Obsidian `1.16.x` with the stable `1.16.0` API, declares `isDesktopOnly: true`, and uses public APIs only. CI and manual-tag workflows upload the installable directory as an artifact; they do not publish automatically.

## Tools and input

Each open PDF leaf has a docked toolbar directly above the viewer. All controls have at least 44px hit targets.

- **Pen** draws pressure-sensitive freehand strokes. **Marker** draws semi-transparent freehand strokes.
- **Text mark** drags across PDF text-layer rectangles and creates real text highlight quadrilaterals. Hovering alone never creates an annotation; drag across the text to mark it.
- **Rect** and **Ellipse** create outlined shapes from a drag. **Text** opens a text dialog after a click or drag; Ctrl/Cmd+Enter confirms, and Cancel or empty text creates nothing.
- **Erase** removes a whole stroke, shape, text box, or text-highlight gesture. **Undo/Redo** covers every item type.
- **Auto** allows mouse and pen. Touch draws until a pen has been seen, then pen takes priority. **Pen only** and **Finger only** restrict input; mouse draws only in Auto.
- A second pointer cancels the active gesture. Accepted drawing pointerdown events do not trigger Obsidian's annotation popups; other viewer input remains available.

Ink and item geometry is stored in PDF user-space coordinates, so zooming and scrolling do not detach it. `Hide ink` changes visibility only and never deletes sidecar data.

## Sidecar storage (master format)

Each PDF `folder/notes.pdf` uses `folder/notes.pdf.ink.json`. Version 2 keeps the four item types separate and writes all four arrays on every page:

```json
{
  "version": 2,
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
      ],
      "shapes": [
        {
          "shape": "rectangle",
          "color": "#1769aa",
          "width": 2,
          "opacity": 1,
          "bounds": [50, 50, 150, 100]
        }
      ],
      "texts": [
        {
          "lines": ["Hello", "world"],
          "color": "#202124",
          "opacity": 1,
          "fontSize": 14,
          "bounds": [50, 150, 200, 200]
        }
      ],
      "highlights": [
        {
          "color": "#f2b600",
          "opacity": 0.35,
          "quads": [50, 300, 200, 300, 50, 280, 200, 280]
        }
      ]
    }
  ]
}
```

- `page` is 1-based. Pages with no items are omitted. `strokes[].tool` is `pen` or `highlighter`; points are `[x, y, pressure]`.
- `shapes[].shape` is `rectangle` or `ellipse`. `bounds` is `[x0, y0, x1, y1]` with normalized corners in PDF user space.
- `texts[].lines` contains the confirmed, wrapped lines. `fontSize` is in PDF user-space units; screen and export use these same lines and clip overflow to the box bounds.
- `highlights[].quads` contains eight numbers per quadrilateral: top-left, top-right, bottom-left, bottom-right. Multiple quads can belong to one drag gesture.
- Version-1 sidecars remain readable. Their strokes are migrated in memory and written as version 2 on the next successful edit; existing strokes are not discarded.

Saves use a sibling temporary file. When replacing an existing sidecar, the previous file is moved to a unique backup before installation; a failed installation restores that backup. Successful saves remove temporary and backup files. A rollback failure reports the backup path instead of silently discarding the previous data. Close flushing remains idempotent and retryable, and late dialog/input commits after leaf close are ignored.

## Native PDF export and batch delta

**Export current PDF with ink** writes `<name> annotated.pdf` beside the source by default. **Export all annotated PDFs** scans for `*.ink.json`, writes to the configured vault-relative folder (`annotated/` by default), and opens a result modal. `{name}` expands to the source basename without `.pdf`.

Export uses `pdf-lib` and native ISO 32000 annotations: `/Ink` for pen and freehand marker strokes, `/Highlight` with `/QuadPoints` for text marking, `/Square` and `/Circle` for shapes, and `/FreeText` with `/Contents`, `/DA`, and an appearance stream for text boxes. Source bytes are never overwritten during drawing or export.

Text boxes use built-in Helvetica with WinAnsi encoding, not custom or rich-text fonts. Characters that Helvetica cannot encode produce an export error Notice rather than a silently corrupted copy. Successful exports store a SHA-256 hash per sidecar in plugin `data.json`, never in the sidecar. Batch skips unchanged existing destinations; changed content, missing destinations, or changed output paths export again. Failed exports do not advance the hash. Optional auto-burn runs after a successful close flush.

## Validation limits and troubleshooting

Automated checks cover schema migration, every item type, coordinate conversion, input routing, save replacement/rollback, close retries, batch deltas, and native PDF objects. Renderer smoke tests do not replace a real Obsidian GUI, physical touchscreen, or external-reader test. Text-layer selection, rotated pages, stylus pressure, and two-finger pass-through require the manual steps in `TEST PLAN.md`.

Obsidian's public `onunload()` is synchronous; the host may not await the plugin's close promise during application quit. Close the PDF leaf before quitting when preservation matters. If a saving Notice persists, copy its full text. Temporary `.tmp-*` and backup `.bak-*` paths in that message are recovery evidence and must not be deleted before the previous sidecar is verified.

All processing is local. There are no image tools, collaboration features, mobile-app support, custom fonts, or runtime network calls. See `TEST PLAN.md` and `CHANGELOG.md` for release and verification details.
