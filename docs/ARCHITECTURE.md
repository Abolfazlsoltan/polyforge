# PolyForge Architecture

## Runtime flow
`src/core` owns canonical geometry and pure algorithms. `src/viewer` adapts geometry to Three.js and handles 3D interaction. `src/ui` presents controls and information. The application entry point composes these layers.

```
User input
   |
src/ui  <----> application state / app composition
   |                         |
   |                    src/viewer
   |                         |
   |                    Three.js scene
   |
   +---- reads results from src/core
                             |
                 pure geometry algorithms
                             |
                 canonical polyhedron data

src/core/export and src/core/nets produce format-neutral data;
format-specific adapters serialize SVG / STL / 3MF.
```

## Target module layout
```
src/
  core/
    geometry2d/     # 2D points, vectors, curves, polygons, constructions, measurements
    geometry3d/     # 3D primitives, vectors, planes, and solid construction (next track)
    polyhedra/       # canonical vertices, indexed faces, topology
    measurements/    # V/E/F, area, volume, centroid
    topology/        # adjacency, manifold and connectivity helpers
    nets/            # unfolding and 2D net data
    manufacturing/   # tabs, units, thickness and validation
    export/           # format-neutral export contracts and serializers
  viewer/             # Three.js scene, camera, picking and visual feedback
  ui/                 # controls, panels, localization, drawing workspace and accessibility
  app/                # composition, application state and lifecycle
  shared/             # small cross-layer types and utilities
```
Do not create empty folders just to match this diagram. Add a module when its first real task is implemented.

## Dependency rules
- `core` must not import Three.js, browser globals, DOM APIs, or UI packages.
- `core/geometry2d` owns coordinate math, primitives, intersections, constructions, and measurements; renderers adapt these contracts without changing their meaning.
- `core/geometry3d` owns 3D vector math, primitive definitions, indexed mesh builders, intersections, transformations, and solid measurements; Three.js is only an adapter in `src/viewer`.
- The 2D drawing workspace is a presentation adapter: SVG rendering, pointer gestures, view transforms, and tool state belong under `src/ui/drawing2d`; exact geometry must call `src/core/geometry2d`.
- Keep 2D world coordinates Cartesian (+X right, +Y up) and internal angles in radians; invert screen Y only in the rendering adapter.
- Geometry is unit-neutral until a document/unit layer is introduced. Tolerances must be explicit and calculations must not silently round values.
- `viewer` may depend on `core` and Three.js; it owns all geometry conversion and rendering.
- `ui` may call application/viewer interfaces but must not duplicate geometry algorithms.
- Export algorithms should consume canonical/core data, not scrape meshes from the rendered scene.
- Application state should use stable solid IDs and selection IDs, not Three.js object references as persistent data.
- Keep file-format serialization at the edge of the system; core geometry remains format-neutral.

## Core geometry contract
The canonical polyhedron representation should define:
- finite 3D vertex coordinates;
- polygon faces as indices into the vertex array;
- stable solid identifiers and human-readable metadata;
- documented winding/orientation and unit conventions.

Algorithms must state their assumptions. For example, volume calculations require a closed, consistently oriented mesh; planar polygon faces are required by the current polygon-area approach. Invalid input should produce a useful typed error or documented exception, never a plausible-looking number.

## Testing strategy
- Unit tests: 2D primitive validation, intersections, polygon/circle/triangle measurements, topology, 3D measurements, unfolding, overlap checks, tabs, and project schema.
- Property/invariant tests: valid indices, edge incidence, connectedness, orientation, area/volume sanity, and stable serialization.
- Viewer tests: keep pure index mapping testable without WebGL; add browser smoke tests for rendering and selection.
- Export tests: parse generated files and verify units, dimensions, face counts, and geometry validity.
- End-to-end smoke tests: load a solid, inspect it, unfold it, export, and reopen a project.
- Android: install and launch the debug APK on a real device; check touch, rotation, resizing, and lifecycle behavior.

## Engineering quality gates
Every non-trivial pull request should:
1. Link one focused issue.
2. Preserve the layer boundaries above.
3. Add or update tests for behavior changed.
4. Pass `npm run build` and the repository's test/check scripts.
5. Include screenshots or a short recording for visible UI changes when practical.
6. State what was not tested and any remaining limitations.

Do not claim a browser or device test was run unless it actually was.
