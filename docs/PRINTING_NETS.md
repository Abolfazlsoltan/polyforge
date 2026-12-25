# Printing 2D nets

PolyForge's SVG output is a dimensioned template, not a screenshot of the 3D viewer.

## Line meanings

- **Solid dark lines — cut:** cut the outer boundaries and the three exposed sides of each glue tab.
- **Blue dashed lines — fold:** score or crease the shared hinges and the base of each glue tab.
- One tab is attached to one side of each cut edge. Shared hinge edges never receive glue tabs.
- If the selected tab dimensions intersect another face or tab, generation reports the collision. Resolve it before exporting; the exporter refuses a collided tab layout.

## Scale and page size

The SVG records physical page dimensions in millimetres. The scale option means *millimetres per model unit*; it does not infer a real-world size for a mathematical solid. The default is 10 mm per model unit. Page margin defaults to 8 mm on each side.

When printing, choose **100% / Actual size** and disable **Fit to page**, **Shrink oversized pages**, or similar scaling. Check the paper size and the SVG's declared width and height before cutting. For a different physical model size, regenerate the SVG with a different scale rather than resizing the file in the print dialog.

## Sample

See [samples/tetrahedron-net.svg](../samples/tetrahedron-net.svg) for a four-face tetrahedron template with separate cut, fold, and tab-cut groups. It is an illustrative template at its declared dimensions; it has not been validated with a physical printer or paper assembly.

## Current limitations

- The current algorithm supports closed, consistently wound, strictly convex polyhedra with planar convex faces.
- It uses one deterministic breadth-first unfolding tree. If that tree produces overlapping faces, the algorithm reports the overlap; it does not search alternate trees.
- The current glue-tab generator chooses one owner side deterministically and reports tab collisions. It does not automatically redesign the tabs to avoid collisions.
- The SVG exporter is renderer-independent. It does not yet include a browser preview, automatic page tiling, registration marks, or STL/3MF export.
