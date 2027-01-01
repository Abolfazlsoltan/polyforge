# PolyForge

**Interactive mathematical geometry studio → physical fabrication**

PolyForge is evolving into a touch-first geometry studio for 2D construction, 3D modeling, geometric measurement, and physical fabrication. The current application is a 3D explorer for regular polyhedra with a renderer-independent unfolding and SVG manufacturing core. The longer-term product joins precise construction tools and 3D geometry in one workspace while retaining polyhedra fabrication as a specialist workflow.

It is not intended to replace full mechanical CAD systems. Its focus is mathematical construction, visual exploration, precise measurement, and accessible fabrication workflows.

## Product vision

> Construct in 2D. Explore in 3D. Measure precisely. Make it real.

### Product goals
- Draw and construct 2D geometry: points, lines, rays, segments, circles, arcs, sectors, triangles, angles, regular polygons, and star polygons; add tangents, intersections, angle bisectors, parallel and perpendicular constructions.
- Build and inspect 3D geometry: points, vectors, planes, common solids, and polyhedra.
- Measure lengths, angles, areas, perimeters, surface areas, and volumes with reliable calculations.
- Provide intersections, perpendicular/parallel constructions, snapping, transformations, and reusable parameters.
- Preserve unfolding, glue tabs, SVG templates, and validated 3D fabrication exports.
- Provide a modern, touch-first workspace with responsive layouts, accessibility, Persian/RTL, and English/LTR.

The detailed goals, staged delivery plan, release gates, and non-goals live in [Product Roadmap](docs/PRODUCT_ROADMAP.md). Module boundaries and engineering rules are in [Architecture](docs/ARCHITECTURE.md).

## Current status

**Release stage: pre-alpha · Version: 0.1.0**

The default branch contains a Vite + TypeScript + Three.js Geometry Studio with three connected workspaces: 2D Construction, general 3D Geometry, and Polyhedra & Fabrication. The 2D workspace includes basic and advanced constructions (PRs #45, #47, and #57). The general 3D workspace supports sphere, box, cylinder, cone, prism, and pyramid creation/editing (PR #52), pivoted translation/rotation/uniform scale, closed-mesh sections, and local JSON project save/import/export (PR #59). The original Platonic-solid explorer and net/fabrication workflow remain available as a separate workspace. Boolean solid operations and parametric constraints are tracked in Issue #60. Browser and physical-device gesture testing remain outstanding. See [docs/GEOMETRY_STUDIO.md](docs/GEOMETRY_STUDIO.md) for the product direction and current limitations.

| Area | Status | Notes |
|---|---|---|
| Project skeleton and initial viewer | Done | Vite, TypeScript, Three.js, orbit controls |
| Canonical Platonic-solid data | Done | Five indexed solid definitions |
| Viewer integration with canonical data | Done | PR #5 merged; default tetrahedron uses indexed core data |
| Measurements and compact panel | Done | PR #11 merged; unit tests cover the five Platonic solids |
| CI and reproducible npm checks | Done | PR #19 merged; type-check, all test runners, and production build run on pull requests |
| Android debug build pipeline | Done | PR #12 merged; CI built and uploaded a debug APK; physical-device testing remains outstanding |
| Signed Android release workflow | Configured, awaiting verification | Requires the protected single Base64 `POLYFORGE_ANDROID_SIGNING_BUNDLE_B64` secret; trusted workflow must pass `apksigner verify` before release automation is considered complete |
| Dark application shell | Done | PR #20 merged; responsive desktop/mobile frame |
| In-app help panel | Done | PR #39 merged; keyboard-accessible guide covers navigation, selection, live measurements, and Escape dismissal |
| WebGL startup error state | Done | PR #34 merged; accessible recovery panel, disabled solid controls, no measurements panel; focused UI test |
| Face, edge, and vertex selection | Done | PR #22 and PR #24 merged; picking works across all five solids |
| Five-solid selector and live measurements | Done | PR #24 merged; model, selection state, and geometry readout stay synchronized |
| 2D unfolding core | Done | PR #26 merged; BFS face tree, edge-length invariants, overlap/unsupported results |
| Glue tabs and dimensioned SVG | Done | PR #28 merged; deterministic tabs, collision reporting, mm scale/margins, cut/fold layers |
| Interactive 2D net preview | In progress | A renderer-independent viewport-math slice now handles SVG letterboxing, pointer-to-net mapping, anchored zoom, and pixel pan; the preview workspace UI and end-to-end acceptance criteria remain incomplete |
| General 2D geometry kernel | Done | PR #45 merged; renderer-independent primitives, constructions, intersections, measurements, and tests |
| General 3D geometry kernel | Done | PR #49 merged; 3D vectors, primitives, indexed meshes, intersections, transformations, and measurements |
| General 3D modeling workspace | Done | PR #52 merged; separate Three.js scene for sphere, box, cylinder, cone, prism and pyramid creation/editing, inspector and touch orbit controls |
| General 2D drawing workspace | Done | PR #47 merged; responsive SVG canvas, construction tools, snapping, inspector, undo/redo, and pointer-based pinch/pan; browser/device smoke testing remains |
| Advanced 2D constructions | Done | PR #57 merged; arcs, sectors, angles, star polygons, tangents, angle bisectors, parallel/perpendicular construction and intersections |
| 3D transforms, sections and local projects | Done | PR #59 merged; pivoted transforms, closed-mesh section overlays, Undo/Redo, local autosave, and validated JSON import/export |
| Boolean solid operations and parametric constraints | Planned | Issue #60 scopes union/intersection/difference for validated closed solids and deterministic geometric constraints |
| STL / 3MF export | In progress | ASCII STL validates closed outward meshes, scales coordinates, and round-trips volume in tests. Binary STL, in-app download, and 3MF remain open. See [STL export](docs/STL_EXPORT.md). |
| Save/load, localization, and release polish | Planned | Phase 4 |

A successful debug APK build proves that the current code can be packaged. It does not prove full feature completeness, device compatibility, signed release readiness, or production quality. See the [release levels and gates](docs/PRODUCT_ROADMAP.md#release-levels).

## Technology

- **3D viewer:** Three.js
- **Language:** TypeScript
- **Build/dev server:** Vite
- **Android packaging:** Capacitor 9 (reproducible debug APK workflow merged in PR #12)
- **Android release signing:** persistent-key Release APKs with direct GitHub Release downloads; see [Android APK builds and releases](docs/ANDROID_RELEASES.md)
- **Geometry algorithms:** renderer-independent modules under `src/core`, including the `geometry2d` and `geometry3d` kernels
- **Exports:** dimensioned SVG nets, plus validated ASCII STL for closed outward meshes. Binary STL and 3MF still require their own validation.

## Architecture

```
src/
  core/       # Pure geometry, topology, measurements, nets, export logic
  viewer/     # Three.js rendering, camera, picking, visual feedback
  ui/         # Controls, panels, localization and accessibility
  app/        # Composition, application state and lifecycle
  shared/     # Small cross-layer types and utilities
```

Core geometry must not depend on Three.js, browser globals, or UI packages. The viewer owns rendering; UI owns presentation; exporters consume canonical geometry rather than scraping rendered scene objects.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before adding a new module.

## Run locally

Requirements: **Node.js 24** and npm.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

The CI workflow runs type-checking, tests, and a production build on pull requests to `main` and pushes to `main`. The test suite covers 2D primitive validation, arcs, sectors, angles, star polygons, tangents, line/circle intersections, polygon/circle/triangle measurements, 3D primitives and solid meshes, pivoted transformations, mesh section cases, local project round-trips and schema validation, polyhedron measurements, viewer selection, unfolding invariants, glue-tab collisions, SVG serialization, and ASCII STL validation. The Android workflow uses `npm run android:sync` to rebuild web assets and sync the Capacitor project. Pull requests produce debug APK artifacts without reading signing secrets. Trusted pushes to `main` and `v*` tags use the single Base64 `POLYFORGE_ANDROID_SIGNING_BUNDLE_B64` secret to sign Release APKs; successful main builds publish a permanent pre-release with a direct APK asset. Physical-device installation and smoke tests remain outstanding.

## Roadmap

| Phase | Goal | Exit condition |
|---|---|---|
| 0 | Reliable foundation | Reproducible install, checks, CI, and debug Android build |
| 1 | Geometry explorer MVP | Five solids, selection, measurements, responsive UI |
| 2 | 2D unfolding | Tested connected nets, overlap handling, glue tabs, SVG |
| 3 | Fabrication | Validated STL/3MF, dimensions, basic printability feedback |
| 4 | Projects and learning | Save/load, Persian/English, accessibility, mobile polish |
| 5 | Geometry Studio | 2D construction, 3D primitives, precise tools, touch gestures, and reusable calculations |

The detailed feature direction is maintained in [docs/GEOMETRY_STUDIO.md](docs/GEOMETRY_STUDIO.md), with engineering scope and release gates in [docs/PRODUCT_ROADMAP.md](docs/PRODUCT_ROADMAP.md). Do not mark a feature complete until its acceptance criteria are implemented and verified.

## Contributing

PolyForge is prepared for collaboration by people and AI coding agents.

1. Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
2. Pick and claim one focused GitHub issue before significant code changes.
3. Work on a feature branch and keep the change within the issue scope.
4. Add tests and state exactly what you validated.
5. Open a pull request using the repository template.

Glue-tab generation and dimensioned SVG export are implemented; see [Printing 2D nets](docs/PRINTING_NETS.md) and the [tetrahedron sample](samples/tetrahedron-net.svg). Phase 1 geometry exploration is implemented. The WebGL startup error state is on the default branch and covered by a focused UI test (PR #34). Remaining release gates: browser/WebGL interaction checks and physical Android smoke testing. Phase 2 now includes the unfolding core, glue tabs, and SVG output; an interactive 2D preview remains future work. See all [open issues](https://github.com/Abolfazlsoltan/polyforge/issues).

## License

No license has been selected yet. Until a license is added, do not assume the public repository grants permission to reuse, distribute, or modify its code.

**Maintainer:** Abolfazl Soltani  
**Repository:** https://github.com/Abolfazlsoltan/polyforge
