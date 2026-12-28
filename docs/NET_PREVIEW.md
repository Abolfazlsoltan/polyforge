# Interactive 2D net workspace

The workspace consumes the renderer-independent `unfoldPolyhedron` and `generateGlueTabs` results. It does not read geometry back from Three.js meshes.

## What it shows

- Each unfolded polygon is a selectable face, labelled with its canonical face index.
- Cut edges are solid light lines. Fold hinges and glue-tab bases are dashed blue lines.
- Glue tabs are filled polygons with explicit outer cut edges.
- Selecting a face in either the 2D net or the 3D viewer synchronizes the face highlight in the other view.
- On screens wider than 900px, the 3D viewer and 2D preview sit side by side. Narrower screens show a 3D/2D switch in the header.

## Interaction

- Drag inside the net to pan. Pointer events support mouse, pen, and one-finger touch dragging.
- Use the mouse wheel or the + / − controls to zoom. Fit restores the original bounds.
- Activate a face with a click or tap, or focus it and press Enter or Space.

The preview is not a manual net editor. Faces, hinges, and tabs cannot be repositioned in this version.

## Export safety

SVG download is enabled only when unfolding returns `success` and glue-tab generation also returns `success`. Overlap, tab collision, and unsupported results stay visible, and the export button stays disabled. An overlapping net is never offered as ready to export.

The UI export defaults to **10 mm per model unit** and an **8 mm page margin**. These are fixed defaults, not a print dialog. Print the SVG at 100% scale with fit-to-page disabled. See [Printing 2D nets](PRINTING_NETS.md).

## Limitations

- If the WebGL viewer cannot start, the solid selector is disabled and the net stays on the initial tetrahedron. The 2D preview itself does not need WebGL.
- There is no pinch-to-zoom, face rearrangement, alternate spanning-tree search, or automatic tab redesign.
- Browser interaction checks, physical Android installation, and print-output verification have not been performed for this workspace.
- View-box, zoom, and pan math is covered by unit tests. The SVG serializer remains the existing core exporter.
