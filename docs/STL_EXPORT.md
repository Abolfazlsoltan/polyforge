# ASCII STL export

PolyForge can write an ASCII STL file from a canonical indexed mesh. The writer lives in `src/core/export/stl.ts` and does not read Three.js scene objects.

## What is validated

Export succeeds only when the mesh:

- has finite vertex coordinates
- uses valid, non-repeating face indices
- is closed: every edge belongs to exactly two faces
- is manifold: no edge belongs to more than two faces
- has a consistent winding across shared edges
- has outward faces, so the signed volume is positive
- encloses a non-zero volume

Open, inward, degenerate, or non-finite meshes return `status: 'unsupported'` and no file body.

Polygon faces are fan-triangulated from their first vertex. That matches the measurement kernel. Convex faces, including the Platonic solids and generated boxes, prisms, and pyramids, are supported. Concave faces are not repaired.

## Units and scale

STL has no unit field. `exportAsciiStl` multiplies every coordinate by `scale` (default `1`) and records the caller's unit label on the result object, not inside the file.

If a slicer treats STL numbers as millimetres, pass `scale` as millimetres per model unit. A box of size `2` exported with `scale: 10` has volume `8000` in file units.

## Not in this slice

- Binary STL
- A download button in the viewer
- 3MF serialization

3MF needs a maintained writer and a schema check before any file is produced. No 3MF library is selected yet, so this module does not emit 3MF.
