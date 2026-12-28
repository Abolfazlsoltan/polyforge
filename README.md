# PolyForge

**Interactive geometry → physical fabrication tool**

PolyForge is a focused workspace for exploring polyhedra, understanding their mathematics, unfolding them into 2D nets, and preparing files for physical construction or 3D printing.

It is not a general-purpose CAD replacement. Its purpose is to bridge reliable geometry with practical fabrication.

## Product vision

> Explore a solid. Understand its geometry. Unfold it. Make it real.

### Product goals
- Explore polyhedra in an interactive 3D viewer.
- Inspect faces, edges, and vertices.
- Calculate reliable geometric measurements.
- Generate connected 2D nets with optional glue tabs.
- Export SVG cutting/folding templates and validated 3D meshes.
- Save and reopen projects.
- Provide a clean, accessible desktop and Android experience with Persian/RTL and English/LTR support.

The detailed goals, staged delivery plan, release gates, and non-goals live in [Product Roadmap](docs/PRODUCT_ROADMAP.md). Module boundaries and engineering rules are in [Architecture](docs/ARCHITECTURE.md).

## Current status

**Release stage: pre-alpha · Version: 0.1.0**

The repository contains a Vite + TypeScript + Three.js geometry explorer for all five Platonic solids, with face/edge/vertex selection and live measurements. Its renderer-independent core can unfold supported convex solids into 2D face layouts, generate glue tabs with collision reporting, and export dimensioned SVG templates. An interactive 2D net workspace shows that layout beside the 3D model.

| Area | Status | Notes |
|---|---|---|
| Project skeleton and initial viewer | Done | Vite, TypeScript, Three.js, orbit controls |
| Canonical Platonic-solid data | Done | Five indexed solid definitions |
| Viewer integration with canonical data | Done | PR #5 merged; default tetrahedron uses indexed core data |
| Measurements and compact panel | Done | PR #11 merged; unit tests cover the five Platonic solids |
| CI and reproducible npm checks | Done | PR #19 merged; type-check, all test runners, and production build run on pull requests |
| Android debug build pipeline | Done | PR #12 merged; CI built and uploaded a debug APK; physical-device testing remains outstanding |
| Signed Android release workflow | Implemented | Uses a persistent keystore from one protected secret; main builds and version tags publish signed pre-releases; first signed run must verify the secret |
| Dark application shell | Done | PR #20 merged; responsive desktop/mobile frame |
| In-app help panel | Done | PR #39 merged; keyboard-accessible guide covers navigation, selection, live measurements, and Escape dismissal |
| WebGL startup error state | Done | PR #34 merged; accessible recovery panel, disabled solid controls, no measurements panel; focused UI test |
| Face, edge, and vertex selection | Done | PR #22 and PR #24 merged; picking works across all five solids |
| Five-solid selector and live measurements | Done | PR #24 merged; model, selection state, and geometry readout stay synchronized |
| 2D unfolding core | Done | PR #26 merged; BFS face tree, edge-length invariants, overlap/unsupported results |
| Glue tabs and dimensioned SVG | Done | PR #28 merged; deterministic tabs, collision reporting, mm scale/margins, cut/fold layers |
| Interactive 2D net preview | Done | Wide screens show the net beside the model; narrow screens switch between 3D and 2D. Face selection stays in sync, with pan, zoom, fit, cut/fold/tab layers, and SVG download only after a successful core export. Browser and device interaction checks remain outstanding. See [2D net preview](docs/NET_PREVIEW.md). |
| STL / 3MF export | Planned | Phase 3; validated mesh export remains future work |
| Save/load, localization, and release polish | Planned | Phase 4 |

A successful debug APK build proves that the current code can be packaged. It does not prove full feature completeness, device compatibility, signed release readiness, or production quality. See the [release levels and gates](docs/PRODUCT_ROADMAP.md#release-levels).

## Technology

- **3D viewer:** Three.js
- **Language:** TypeScript
- **Build/dev server:** Vite
- **Android packaging:** Capacitor 9 (reproducible debug APK workflow merged in PR #12)
- **Android release signing:** persistent-key Release APKs with direct GitHub Release downloads; see [Android APK builds and releases](docs/ANDROID_RELEASES.md)
- **Geometry algorithms:** renderer-independent modules under `src/core`
- **Exports:** SVG, STL, and 3MF are planned; each format requires validation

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

The CI workflow runs type-checking, tests, and a production build on pull requests to `main` and pushes to `main`. The test suite covers measurements, canonical geometry conversion, viewer selection, unfolding invariants, glue-tab collisions, SVG serialization, and net-preview view-box transforms. The Android workflow uses `npm run android:sync` to rebuild web assets and sync the Capacitor project. Pull requests produce debug APK artifacts without reading signing secrets. Trusted pushes to `main` and `v*` tags use the persistent `POLYFORGE` secret to sign Release APKs; successful main builds publish a permanent pre-release with a direct APK asset. Physical-device installation and smoke tests remain outstanding.

## Roadmap

| Phase | Goal | Exit condition |
|---|---|---|
| 0 | Reliable foundation | Reproducible install, checks, CI, and debug Android build |
| 1 | Geometry explorer MVP | Five solids, selection, measurements, responsive UI |
| 2 | 2D unfolding | Tested connected nets, overlap handling, glue tabs, SVG |
| 3 | Fabrication | Validated STL/3MF, dimensions, basic printability feedback |
| 4 | Projects and learning | Save/load, Persian/English, accessibility, mobile polish |

The full checklist is maintained in [docs/PRODUCT_ROADMAP.md](docs/PRODUCT_ROADMAP.md). Do not check an item off until its acceptance criteria are implemented and verified.

## Contributing

PolyForge is prepared for collaboration by people and AI coding agents.

1. Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
2. Pick and claim one focused GitHub issue before significant code changes.
3. Work on a feature branch and keep the change within the issue scope.
4. Add tests and state exactly what you validated.
5. Open a pull request using the repository template.

Glue-tab generation, dimensioned SVG export, and the interactive 2D net workspace are implemented; see [Printing 2D nets](docs/PRINTING_NETS.md), [2D net preview](docs/NET_PREVIEW.md), and the [tetrahedron sample](samples/tetrahedron-net.svg). Phase 1 geometry exploration is implemented. The WebGL startup error state is on the default branch and covered by a focused UI test (PR #34). Remaining release gates: browser/WebGL interaction checks and physical Android smoke testing. Phase 2 now includes the unfolding core, glue tabs, SVG output, and the in-app net preview. See all [open issues](https://github.com/Abolfazlsoltan/polyforge/issues).

## License

No license has been selected yet. Until a license is added, do not assume the public repository grants permission to reuse, distribute, or modify its code.

**Maintainer:** Abolfazl Soltani  
**Repository:** https://github.com/Abolfazlsoltan/polyforge
