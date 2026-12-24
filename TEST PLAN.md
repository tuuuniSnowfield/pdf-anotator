# Ink on PDF — manual test plan

Use the newest stable Obsidian (`1.16.2` or newer) on a desktop touchscreen (Surface or tablet PC) with a stylus and a mouse. Create a vault containing `notes.pdf` (at least three pages, with text at the top and bottom) and `second.pdf` (one page). Keep a backup of both PDFs. Run `npm run verify && npm run package`, install `dist/ink-on-pdf/` as `.obsidian/plugins/ink-on-pdf/`, and reload Obsidian between independent cases. Expected results below are requirements, not optional suggestions.

## Release candidate setup

1. Confirm the manifest reports plugin `1.3.0` and minimum Obsidian `1.16.0`; verify the plugin enables without console errors.
2. Open `notes.pdf` and confirm one docked toolbar appears directly above the PDF viewer. Confirm the built-in viewer is unchanged apart from the toolbar and transparent ink overlays.
3. Open `second.pdf` in another leaf and verify that leaf gets its own toolbar above its own viewer.
4. Download the CI `ink-on-pdf` artifact on a clean machine and repeat this setup to verify the packaged `main.js` is complete.

## M1 — overlay and pen

1. Open `notes.pdf`, select **Pen**, and draw a diagonal line on page 1 with the stylus.
2. Verify the line appears above the PDF content, follows the stylus, and has pressure-dependent width.
3. In **Auto**, draw with the mouse and verify a visible stroke follows the pointer and is saved.
4. In **Pen only**, verify touch and mouse do not create strokes. Scroll and zoom to 50%, 100%, and 200%; verify existing ink stays attached to the same PDF coordinates and remains on page 1 when pages 2 and 3 render.
5. Click once with **Pen** over an existing PDF annotation. Verify a small ink dot is created and Obsidian's built-in annotation popup does not open.

## M2 — sidecar persistence

1. Draw one pen stroke on page 1 and one on page 2 of `notes.pdf`; wait two seconds.
2. Open `notes.pdf.ink.json` beside the PDF. Verify `version: 2`, `pdf: "notes.pdf"`, page numbers 1 and 2, points shaped as `[x, y, pressure]`, and the `strokes`, `shapes`, `texts`, and `highlights` arrays.
3. Close and reopen the PDF. Verify both strokes repaint in their original positions. Draw again, close the leaf immediately, reopen, and verify the final stroke was flushed.
4. Temporarily make a copy with invalid JSON as `second.pdf.ink.json`, open `second.pdf`, and verify a Notice appears and the invalid file is unchanged.
5. Draw and immediately quit Obsidian, then reopen the vault. Verify whether the host waited for the asynchronous close flush; also close the leaf before quitting and confirm that path always preserves the stroke. Check that no `.tmp-*` or `.bak-*` files remain after successful saves or resolved replacements.

## M3 — history and eraser

1. Draw two pen strokes, then invoke **Undo ink** twice and **Redo ink** once. Verify exactly the expected stroke disappears/reappears and the sidecar matches after autosave.
2. Select **Eraser** and click directly on one stroke, then drag across the other. Verify each hit removes the entire stroke, not just the touched segment; clicking empty space changes nothing.
3. Start a pen stroke, hold the barrel button while moving over an existing stroke, release it, and finish the gesture. Verify temporary erasing occurs and no unintended partial pen stroke is saved.

## M4 — touch policy and docked toolbar

1. Set **Input mode** to **Auto**. With no pen used since plugin load, draw with one finger; verify touch ink works. Use the pen once, then try touch again; verify touch no longer draws and pen still does. Verify mouse still draws in Auto.
2. Set **Pen only** and verify finger and mouse input reach the viewer without ink. Set **Finger only** and verify finger draws while pen and mouse do not.
3. In Auto or Finger only, start a one-finger stroke and land a second finger before lifting. Verify the first stroke is canceled completely, no partial sidecar stroke appears, and the two-finger gesture scrolls/zooms the viewer. Repeat with pen plus touch.
4. With two PDF leaves open, verify each toolbar stays directly above its own viewer during scrolling and zooming and its controls affect only that leaf. Verify every tool button, color dot, width slider, and font-size input is usable by touch and highlighter overlaps do not darken.

## M5 — single-file native export

1. Draw pen and highlighter strokes on `notes.pdf`, then run **Export current PDF with ink**.
2. Verify `notes annotated.pdf` is created beside `notes.pdf`, the original bytes/timestamp are unchanged, and the copy opens with visible Ink annotations in a PDF reader that supports ISO Ink. A wide horizontal highlighter must remain wide, not collapse to a thin line.
3. Inspect the copy with a PDF object inspector: verify `/Subtype /Ink`, `/InkList`, `/C`, `/BS /W`, `/Rect`, and `/CA` exist. Delete or rename the source PDF and verify export fails with a Notice rather than silently succeeding.

## M6 — pages and settings

1. Draw on all three pages, scroll until PDF.js virtualizes and re-renders pages, and zoom each page. Verify no duplicate canvases, detached ink, or old-page leaks are visible.
2. Change export folder, filename pattern, and autosave interval; verify they persist after reload. Toggle **Hide ink** off/on and verify all pages hide/repaint without changing the sidecar.
3. Set Auto-burn off, close a PDF, and verify no automatic copy is produced.

## M7 — batch, delta, modal, and auto-burn

1. Annotate `notes.pdf` and `second.pdf`, set export folder to `annotated/`, and run **Export all annotated PDFs**. Verify both copies appear there and the modal lists both as EXPORTED.
2. Run the command again without edits. Verify both are SKIPPED and their output timestamps do not change. Edit one sidecar by drawing once, rerun, and verify only that file is EXPORTED.
3. Delete one output copy and rerun; verify that missing destination is recreated even though its sidecar hash is unchanged. Add a corrupt sidecar or missing source PDF and verify its FAILED row does not prevent other rows from exporting.
4. Enable **Auto-burn on file close**, edit `notes.pdf`, and close its leaf. Verify the same `annotated/notes annotated.pdf` copy is updated after the sidecar flush. Disable auto-burn and verify closing no longer updates it.

## M8 — production tools and saving reliability

1. Drag a **Rect** and an **Ellipse**, zoom and scroll, then undo/redo both. Verify their geometry stays attached, the sidecar contains normalized `bounds`, and **Erase** removes each whole shape.
2. Select **Text mark** and drag across words on several lines. Verify only intersected text-layer rectangles are highlighted, hovering alone creates nothing, overlapping marks do not darken within one style, and `/QuadPoints` survives zoom and export.
3. Select **Text**, drag a box, and cancel the dialog; verify nothing is written. Repeat, enter multiline text, and confirm with Ctrl/Cmd+Enter. Verify wrapping, font size, reopen persistence, and a visible `/FreeText` appearance in Obsidian and external readers. Empty text must not create an item.
4. Edit the same PDF at least three times with autosave pauses. Verify every save succeeds without `Destination file already exists`, the newest sidecar is valid version 2, and no `.tmp-*` or `.bak-*` files remain.
5. Open a version-1 sidecar with existing strokes, add a shape, and save. Verify the old strokes remain and the file is migrated to version 2. Lock the destination where the OS permits it, verify the previous sidecar survives a failed replacement, then unlock and verify retry succeeds.
6. Close a leaf while its text dialog is open, then confirm the dialog. Verify the late text is not committed to the closed session.

## Final failure and scope checks

1. Lock a sidecar or destination where the OS permits it, draw/export, and verify a user-facing Notice appears and the original sidecar remains intact.
2. Verify the manifest says desktop-only, no mobile build is needed, no network requests occur, and no images, collaboration, custom fonts, or extra runtime libraries are present. Confirm rectangle, ellipse, text-box, and text-highlight tools are present.
3. Run `npm run verify && npm run package`; require a successful build, all unit/integration tests, project checks, and a complete `dist/ink-on-pdf/` bundle before release.
4. Test the exported copy in Obsidian, a browser PDF.js viewer, Acrobat, and the OS default reader; record any reader that does not render native Ink, Highlight, Square/Circle, FreeText, or opacity correctly. Test a rotated PDF page separately.
