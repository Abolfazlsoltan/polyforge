# PolyForge Product Roadmap

**Product direction:** a touch-first mathematical geometry studio for 2D construction, 3D modeling, measurement, and physical fabrication.

PolyForge connects mathematical correctness with visual exploration and practical output: construct geometry in 2D, build and inspect solids in 3D, measure precisely, and prepare supported designs for physical construction or 3D printing.

## Product promise

A focused geometry and mathematical construction environment with specialist fabrication workflows — not a full mechanical CAD replacement.

### Primary user journeys
1. **Explore:** open a known solid, rotate and zoom it, inspect faces, edges, and vertices.
2. **Understand:** read trustworthy geometric measurements and learn how the solid is constructed.
3. **Unfold:** generate a connected 2D net, inspect it, and add fabrication-friendly glue tabs.
4. **Make:** export a printable/cuttable SVG or a 3D-printable mesh.
5. **Continue:** save a project and reopen it later.

## Product principles
- Mathematical correctness takes priority over decorative effects.
- Geometry algorithms stay independent of Three.js, the DOM, and UI frameworks.
- Every export must be validated and documented; never label a preview as manufacturing-ready.
- The interface stays focused, responsive, accessible, and usable on desktop and Android.
- Persian/RTL and English/LTR are first-class layout requirements.
- Build in small, testable slices; do not mark a feature complete until its acceptance checks pass.

## Geometry Studio expansion

The long-term product is organized into three connected workspaces:

- **2D Construction:** points, lines, rays, segments, circles, arcs, angles, triangles, regular/free polygons, intersections, geometric constructions, snapping, and constraints.
- **3D Geometry:** points, vectors, lines, planes, boxes, prisms, pyramids, cylinders, cones, spheres, polyhedra, transforms, sections, and live measurements.
- **Polyhedra & Fabrication:** preserve and extend the current Platonic-solid explorer, unfolding, overlap diagnostics, glue tabs, SVG templates, and validated mesh exports.

The interface target is a compact command bar, grouped tool rail, central canvas, context inspector, and coordinate/measurement status strip. Layouts must adapt to desktop, tablet, and phone. No core geometry algorithm belongs in the presentation layer.

#### Delivery track

1. **2D mathematical kernel — merged (PR #45, Issue #44 closed):** renderer-independent primitives, constructions, intersections, angle/area/perimeter measurements, and boundary tests.
2. **2D workbench — merged in PR #47:** interactive drawing, object selection, grid/snap, construction tools, a measurement inspector, undo/redo, and multi-touch pan/zoom; browser/device smoke testing remains.
3. **Advanced 2D constructions — merged in PR #57 (Issue #54 closed):** arcs, sectors, angle marks, star polygons, tangents, perpendicular/parallel construction, angle bisectors, and intersection tools.
4. **3D mathematical kernel — merged in PR #49 (Issue #48 closed):** 3D vectors, analytic primitives, indexed meshes, intersections, transformations, and measurements.
5. **3D workbench — merged in PR #52 (Issue #51 closed):** general solid primitives, editable dimensions, touch orbit controls, selection, recoloring, deletion, undo/redo, and a measurement inspector.
6. **3D transforms, sections and project documents — merged in PR #59 (Issue #58 closed):** pivoted transforms, closed mesh section loops, local autosave, and validated JSON import/export.
7. **Boolean solids and parametric mathematics — Issue #60:** union/intersection/difference for supported closed solids, named dimensions, dependent constructions, units, and deterministic constraints.
8. **Fabrication and project continuity:** preserve net generation and add validated mesh formats, printability feedback, project save/load, and shareable documents.
9. **Product readiness:** Persian/RTL and English/LTR, accessibility, mobile performance, browser/Android interaction testing, and release automation.

The 2D mathematics kernel and first touch-first drawing canvas (PR #47) are merged. Advanced constructions were merged in PR #57. The general 3D modeling workspace (PR #52) is also merged. The renderer-independent 3D mathematics kernel (PR #49) is also merged. Browser/device touch testing remains outstanding. The general 3D workbench is now present. Pivoted transforms, mesh section analysis, and local project documents were merged in PR #59. Boolean solid operations and parametric constraints are tracked under Issue #60. Each workspace has separate acceptance criteria and must be validated end-to-end before being called complete.

## Delivery phases

### Phase 0 — Reliable foundation
**Exit gate:** a new contributor can install dependencies, run the app, run checks, and produce a repeatable debug Android build.
- [x] Vite + TypeScript + Three.js project skeleton
- [x] Initial 3D viewer with orbit controls
- [x] Canonical indexed data for the five Platonic solids
- [x] Automated type-check, build, and test workflow on pull requests (PR #19 merged)
- [x] Lockfile and documented supported Node.js version on the default branch (PR #19 merged)
- [x] Contribution templates and a consistent definition of done (included in this PR)
- [x] Android packaging workflow merged and repeatable (PR #12 merged; Actions uploaded the debug APK)
- [ ] Install and smoke-test the debug APK on a physical Android device

### Phase 1 — Geometry explorer MVP
**Exit gate:** a user can choose each supported Platonic solid, inspect its parts, and trust its basic measurements.
- [x] Render the default tetrahedron from canonical core data (PR #5 merged); solid picker and remaining solids follow separately
- [x] Solid selector and clear selected-solid state (PR #24 merged)
- [x] Face, edge, and vertex hover/selection across all five solids (PR #22 and PR #24 merged)
- [x] Measurements: V/E/F, surface area, volume, centroid where defined; live updates and core Euler characteristic (PR #11 and PR #24 merged)
- [x] Responsive dark application shell with keyboard and touch support (PR #20 merged)
- [x] Clear empty/error state when the WebGL viewer cannot start (PR #34; shell stays up, recovery steps are shown, solid controls and measurements do not imply a live viewer)
- [x] Short in-app help panel (PR #39; keyboard-accessible disclosure covers solid selection, mouse/touch navigation, live measurements, and Escape dismissal)

### Phase 2 — 2D unfolding
**Exit gate:** supported convex solids can be unfolded into a connected, non-overlapping 2D net with a documented algorithm and test coverage.
- [x] Define a renderer-independent net data model (PR #26 merged)
- [x] Build face adjacency and spanning-tree unfolding for supported convex solids (PR #26 merged)
- [x] Detect/report overlap and unsupported cases rather than silently returning a bad net (PR #26 merged)
- [ ] Preview and inspect the 2D net (viewport-math foundation merged in PR #62: SVG letterboxing, pointer mapping, anchored zoom, and pixel pan; full preview UI and end-to-end acceptance checks remain open)
- [x] Generate configurable glue tabs with collision reporting (PR #28 merged)
- [x] Export dimensioned SVG with scale, margins, and cut/fold line styles (PR #28 merged)

### Phase 3 — Fabrication and physical feedback
**Exit gate:** exported files are validated and can be opened by common downstream tools.
- [ ] STL export for closed, valid meshes (ASCII writer, closure/winding checks, and parser round-trip tests are in `src/core/export/stl.ts`; binary STL, UI download, and slicer verification remain)
- [ ] 3MF export after format validation and library selection
- [ ] Optional wall thickness with explicit geometric limits
- [ ] Units, dimensions, and scale controls
- [ ] Basic printability checks and actionable warnings
- [ ] Center-of-mass marker and support-polygon stability explanation

### Phase 4 — Projects and learning experience
**Exit gate:** users can save/share work and use the app in either supported language.
- [ ] Versioned project file format with schema migration policy
- [ ] Save, reopen, duplicate, and export project
- [ ] Persian/RTL and English/LTR localization
- [ ] Guided lessons and concise geometry explanations
- [ ] PWA/offline behavior where technically appropriate
- [ ] Accessibility, performance, and mobile usability review

## Release levels
| Level | Meaning | Required evidence |
|---|---|---|
| Prototype | Demonstrates an idea | Clearly labelled limitations |
| Alpha | Core workflows are being built | Automated checks; known issues documented |
| Beta | Feature-complete for the stated scope | Device/browser smoke tests; export validation; feedback |
| 1.0 | Stable public release | Release notes, versioned artifacts, support path, accessibility and regression checks |

A successful APK compilation alone does not make PolyForge beta or production-ready. Debug APKs are for testing. The signed-release workflow is configured, but automated signing is not verified until the single protected `POLYFORGE_ANDROID_SIGNING_BUNDLE_B64` secret is valid, a trusted main/tag run passes `apksigner verify`, and the resulting APK is attached to a GitHub Release. Physical-device installation and smoke testing remain separate release gates.

## Current truth
The repository is in **pre-alpha**. The five Platonic-solid explorer, live measurements, cross-solid element highlighting, responsive shell, Android debug packaging workflow and configured-but-not-yet-verified signed-release workflow, renderer-independent 2D unfolding core, deterministic glue tabs, and dimensioned SVG export are on the default branch. The broader Geometry Studio direction is documented. The renderer-independent 2D mathematics layer was merged in PR #45, the touch-first drawing workspace in PR #47, and the general 3D mathematics kernel in PR #49. The general 3D editing workbench is merged in PR #52; transform/section/project continuity work is tracked in Issue #58, and parametric constraints and touch-device smoke tests remain outstanding. The unfolding algorithm preserves face-edge lengths and reports positive-area overlaps, but does not search alternate trees to avoid them; glue-tab collisions are reported rather than automatically redesigned. The separate interactive 2D net preview remains incomplete. The Phase 1 WebGL startup fallback (PR #34) and contextual in-app help panel (PR #39) are on the default branch and covered by focused UI tests. Browser/WebGL interaction testing, physical Android installation, binary STL, 3MF, persistence, and localization remain open. ASCII STL validation for closed outward meshes is implemented, but it is not a completed fabrication export until binary STL, an in-app download, and a slicer check exist.
