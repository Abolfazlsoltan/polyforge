# Interactive 2D net workspace

> Implementation status: proposed in [PR #31](https://github.com/Abolfazlsoltan/polyforge/pull/31). It is not part of the default branch until the pull request is reviewed and merged.

## What it shows

The workspace consumes the renderer-independent `unfoldPolyhedron` and `generateGlueTabs` results. It does not read geometry back from Three.js meshes.

- Each unfolded polygon is a selectable face, labelled with its canonical face index.
- Cut edges are solid light lines; fold hinges and glue-tab bases are dashed blue lines.
- Glue tabs are shown as separate filled polygons with explicit outer cut edges.
- Selecting a face in either the 2D net or 3D viewer synchronizes the face highlight in the other view.
- On wider screens, the 3D viewer and 2D preview appear side by side. On narrow screens, the header exposes 3D and 2D view buttons.

## Interaction

- Drag inside the net to pan. Pointer events support mouse, pen, and touch dragging.
- Use the mouse wheel or the + / − controls to zoom. The Fit control restores the original bounds.
- Activate a face with a click/tap, or focus it and press Enter/Space.

The preview is not a manual net editor: faces, hinges, and tabs cannot be repositioned or reshaped in this iteration.

## Export safety

SVG download is enabled only when the unfolding result is `success` and glue-tab generation also returns `success`. If face overlap, tab collision, or an unsupported geometry is reported, the status remains visible and the export button is disabled.

The current UI export defaults to **10 mm per model unit** and an **8 mm page margin**. These are explicit defaults, not a configurable print dialog. For downstream printing, verify the exported SVG dimensions and print at 100% scale with fit-to-page disabled. See [Printing 2D nets](PRINTING_NETS.md).

## Validation and known limitations

The pull request adds pure tests for view-box calculation, anchored zoom, and pointer-drag panning. CI has passed the repository type-check, all 62 tests, and the production build for the PR head.

Browser interaction checks, pinch-to-zoom, physical Android installation, and print-output verification have not yet been performed. The unfolding core still uses a deterministic breadth-first spanning tree; it does not search alternate trees to avoid overlaps. Tab collisions are reported, not automatically redesigned.
