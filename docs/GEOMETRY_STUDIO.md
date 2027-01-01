# PolyForge Geometry Studio

## Product direction

PolyForge is evolving into a touch-first mathematical geometry studio with a fabrication workspace. The goal is to make geometric construction, visual exploration, measurement, and physical output parts of one coherent application.

The existing Platonic-solid explorer, unfolding algorithms, glue tabs, and SVG manufacturing work remain valuable. They become a dedicated **Polyhedra & Fabrication** workspace rather than the limit of the whole product.

## Workspace model

### 2D Construction
A precise geometric plane for creating and editing points, segments, lines, rays, circles, arcs, triangles, regular polygons, and free polygons. Construction operations include intersections, midpoints, parallel/perpendicular lines, angle measurements, bisectors, and geometric constraints.

### 3D Geometry
A 3D scene for creating and inspecting points, vectors, lines, planes, boxes, prisms, pyramids, cylinders, cones, spheres, and polyhedra. Later editing tools add transforms, sections, extrusion/revolution, and supported solid operations.

### Polyhedra & Fabrication
The existing Platonic-solid explorer and net pipeline: face/edge/vertex inspection, measurements, unfolding, overlap diagnostics, glue tabs, dimensioned SVG, and later validated STL/3MF export.

## Interaction and visual design

The intended interface is a high-density but calm geometry workspace:
- A compact top bar for document, workspace, undo/redo, units, and view controls.
- A collapsible tool rail grouped by construction, measurement, transform, and view.
- A central canvas that receives the largest share of the screen.
- Context-sensitive inspector for selected object properties, exact dimensions, color, and construction parameters.
- A compact status/readout area for coordinates, angle, scale, snap state, and warnings.
- Consistent selection, hover, construction, warning, and disabled states; colors communicate meaning rather than decoration.
- Responsive desktop/tablet/mobile layouts, with large touch targets and no interaction that depends on hover alone.

## Touch and pointer model

The interaction layer should use pointer events and an explicit gesture state machine:
- One pointer: select, draw, drag, or pan depending on the active tool and target.
- Two pointers: pinch zoom and anchored pan; in 3D, orbit/zoom behavior must be predictable and must not accidentally select geometry.
- Mouse wheel and keyboard shortcuts remain available on desktop.
- Snap targets and selected entities receive a visible highlight and haptic feedback where supported.
- Gestures must support cancellation, pointer loss, device rotation, and browser safe-area changes.
- A gesture must never commit a partial geometric object when the pointer is cancelled.

## Mathematical conventions

The renderer-independent core uses:
- Cartesian 2D coordinates with +X right and +Y up.
- Radians for internal angle values; degrees are a presentation conversion.
- Counter-clockwise positive polygon winding; signed area preserves orientation.
- Explicit tolerance arguments/defaults for geometric comparisons; no hidden display rounding in calculations.
- Unit-neutral coordinates. A document-level unit scale will be introduced separately.
- Typed results for ambiguous intersections (point, parallel, coincident, none, or overlap) rather than silently selecting one case.

The current `src/core/geometry2d` implementation provides validated points, vectors, lines, rays, segments, circles, simple polygons, regular polygons, triangles, intersections, constructions, and measurement functions. It is the mathematical foundation, not a drawing UI.

## 2D workspace implementation status

The renderer-independent 2D mathematical kernel and first interactive drawing workspace are merged on `main` in [PR #47](https://github.com/Abolfazlsoltan/polyforge/pull/47).

The merged workspace includes:
- 2D/3D workspace switching without removing the current polyhedron viewer.
- Select, point, segment, infinite line, ray, circle, triangle, regular polygon, and pan tools.
- Cartesian grid, one-unit snapping, configurable regular-polygon side count, and a geometry colour palette.
- Selection inspector with coordinates, lengths, radii, angles, perimeter, area, centroid, and triangle classification.
- Undo/redo, deletion, keyboard shortcuts, mouse-wheel zoom, pointer pan, and anchored two-finger pinch zoom/pan.
- Responsive tool rail, drawing canvas, context inspector, coordinate readout, and accessible control labels.

The workspace includes automated tests for view transforms, responsive aspect ratio, snapping, pinch math, fit-to-view, and undo/redo. Browser interaction, physical Android gestures, accessibility with assistive technology, and visual review on a range of screen sizes remain external smoke-test gates. The 2D workspace does not yet provide freehand paths, arcs, layer management, constraints, drag-to-edit existing geometry, or a full parametric construction history.

## Advanced 2D construction implementation status

The advanced 2D construction slice was merged in [PR #57](https://github.com/Abolfazlsoltan/polyforge/pull/57) and closed [Issue #54](https://github.com/Abolfazlsoltan/polyforge/issues/54). It extends the merged basic canvas with:
- Arc and sector construction from center, start, and end points, with clockwise/counter-clockwise sweep.
- Angle construction and smaller/reflex angle readouts in degrees and radians.
- Regular star polygons with side count and vertex-skip controls.
- Tangent lines from an external/on-circle point.
- Parallel and perpendicular lines through a selected point, and angle-bisector rays.
- Line-line, line-circle, and circle-circle intersection construction with explicit tangent, parallel, coincident, and no-intersection states.

Algorithms remain in the renderer-independent `src/core/geometry2d/advancedConstructions.ts`; the drawing workspace contains only interaction and SVG presentation. Browser/Android visual and gesture smoke tests remain outstanding.

## General 3D modeling workspace

The first general 3D modeling workspace is merged in [PR #52](https://github.com/Abolfazlsoltan/polyforge/pull/52). It is separate from the original Platonic-solid and fabrication workspace.

The merged workspace includes:
- A dedicated general 3D route beside 2D Construction and Polyhedra & Fabrication.
- Three.js adapter for the renderer-independent `geometry3d` core.
- Sphere, box/cuboid, cylinder, cone, regular prism, and regular pyramid creation.
- Numeric center/dimension editing with an Apply action; selection restores the object's actual source parameters.
- Live inspector for dimensions, topology counts, surface area, volume, and centroid.
- Recoloring, selection, deletion, undo/redo, camera fit/reset, scene grid/axes, lighting, and selection highlights.
- Selected-object duplication with deep-copied geometry, a unique name/ID, a one-unit +X offset, Undo/Redo, and the `Shift+D` shortcut ([PR #68](https://github.com/Abolfazlsoltan/polyforge/pull/68); under review).
- One-finger orbit and two-finger dolly/pan controls.

The first slice is not a full CAD editor. Direct drag-to-transform handles, boolean union/subtract/intersect, cross-section tools, mesh repair, constraints/assemblies, STL/3MF export from this workspace, and project persistence remain future work. Browser/WebGL and physical Android gesture smoke tests are still separate release gates.

## 3D mathematics kernel implementation status

The first renderer-independent 3D kernel was merged in [PR #49](https://github.com/Abolfazlsoltan/polyforge/pull/49).

The merged implementation includes:
- 3D point/vector arithmetic, normalized lines/rays/segments, and planes.
- Sphere, box, finite cylinder, and cone parameter models.
- Closed indexed box, regular prism, and regular pyramid mesh builders.
- Line/plane, ray/plane, segment/plane, plane/plane, and line/line relation classifications (including parallel, coincident, intersecting, and skew cases).
- Sphere, box, cylinder, cone, and closed mesh measurements for area, volume, and centroid.
- Column-major 4×4 matrix transforms for translation, rotation, scaling, composition, and pivot rotation.
- Tests for exact reference cases, large translations, invalid inputs, mesh closure/winding, and transformations.

The merged kernel is renderer-independent and unit-neutral. Sphere/cylinder/cone remain analytic primitives; the box/prism/pyramid builders return indexed polygonal meshes suitable for future viewer/export adapters. The general 3D canvas, selection/editing UI, touch orbit controls, and interactive measurement inspector remain separate work.

## 3D transforms, section analysis and local projects

The 3D continuity slice was merged in [PR #59](https://github.com/Abolfazlsoltan/polyforge/pull/59), closing [Issue #58](https://github.com/Abolfazlsoltan/polyforge/issues/58). It adds:
- Pivoted per-object translation, rotation around X/Y/Z, and positive uniform scaling, with transform-aware surface area, volume, centroid and dimension readouts.
- Renderer-independent plane section calculation for validated closed polygon meshes, returning an ordered section loop or explicit tangent/no-section states.
- A section overlay in the 3D viewer with an axis-normal and offset control; section changes participate in Undo/Redo.
- A versioned local JSON project format with bounded file size and object/mesh/transform validation.
- Local autosave, explicit Save, JSON export, and Open/import controls; no server or cloud storage is required.

The first section slice targets validated closed polygon meshes such as boxes, prisms and pyramids. It is not a general Boolean solid engine and does not automatically repair self-intersecting meshes. Browser/device testing and cross-version project migration remain release gates. Boolean union/intersection/difference and parametric geometric constraints are tracked separately in [Issue #60](https://github.com/Abolfazlsoltan/polyforge/issues/60).

## Delivery sequence

1. **Mathematical kernel:** stable primitive types, constructions, measurements, tolerance policy, and tests.
2. **2D workbench:** drawing tools, selection, snapping, layers, undo/redo, style controls, and touch gestures.
3. **3D workbench:** primitive generators, selection, transforms, measurement inspector, and cross-sections.
4. **Mathematics layer:** expressions, reusable parameters, units, construction dependencies, and explanations.
5. **Fabrication integration:** preserve nets and SVG, then add validated mesh exports and printability feedback.
6. **Product polish:** save/load, Persian/RTL and English/LTR, accessibility, performance, Android/browser smoke tests.

## Scope discipline

PolyForge should be a focused geometry and mathematical construction environment, not an attempt to reproduce every feature of a full mechanical CAD suite. A capability is shipped only when its geometry, interaction, error states, tests, and mobile behavior are coherent. The roadmap prioritizes a smaller set of reliable tools over a large collection of decorative or partially working buttons.
