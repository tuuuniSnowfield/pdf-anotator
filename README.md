# Ink on PDF

Ink on PDF is a desktop-only Obsidian plugin for drawing pen and highlighter ink over the built-in PDF.js viewer. It supports stylus and touch input, local JSON sidecars, and native PDF Ink export. It does not replace or fork Obsidian's viewer and makes no network requests.

## Build and test

```sh
npm install --no-package-lock
npm run build
npm test
```

Copy `manifest.json`, `main.js`, and `styles.css` to `<vault>/.obsidian/plugins/ink-on-pdf/` after building. The only runtime dependency is `pdf-lib`; the other packages are build/test tools. The plugin uses stable Obsidian APIs and is explicitly desktop-only.

## Sidecar storage (master format)

Each PDF `folder/notes.pdf` has an optional master sidecar at `folder/notes.pdf.ink.json`. The plugin writes this exact version-1 shape (the example is formatted for readability):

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
- Each point is `[x, y, pressure]`. `x` and `y` are PDF page user-space coordinates (not screen pixels), using the page crop box and rotation; pressure is from 0 to 1.
- Points are ordered along the stroke. Highlighter overlap is composited once per page so it does not darken at intersections.

The sidecar is the durable, human-readable master; the PDF is never modified during drawing. Saves are debounced (1 second by default) and flushed when a PDF leaf closes. Reopening loads and repaints the sidecar. A missing sidecar starts empty; a corrupt or locked sidecar produces an Obsidian Notice and is never silently replaced. The JSON schema is intended to remain usable even if this plugin is later uninstalled.

## Privacy and scope

All processing is local. There are no shapes, images, text boxes, collaboration features, mobile-app support, or runtime network calls.
