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

The repository contains a Vite + TypeScript + Three.js foundation, canonical indexed data for the five Platonic solids, a viewer with face/edge/vertex highlighting, and tested geometry measurements. PR #24 adds a five-solid selector, live model switching, and synchronized measurements; it is under review.

| Area | Status | Notes |
|---|---|---|
| Project skeleton and initial viewer | Done | Vite, TypeScript, Three.js, orbit controls |
| Canonical Platonic-solid data | Done | Five indexed solid definitions |
| Viewer integration with canonical data | Done | PR #5 merged; default tetrahedron uses indexed core data |
| Measurements and compact panel | Done | PR #11 merged; unit tests cover the five Platonic solids |
| CI and reproducible npm checks | Done | PR #19 merged; type-check, all test runners, and production build run on pull requests |
| Android debug build pipeline | Done | PR #12 merged; CI built and uploaded a debug APK; physical-device testing remains outstanding |
| Dark application shell | Done | PR #20 merged; responsive desktop/mobile frame |
| Face, edge, and vertex selection | Done | PR #22 merged; PR #24 extends selection across all five solids |
| Five-solid selector and live measurements | In review | PR #24; switches the 3D model and synchronizes geometry calculations |
| 2D unfolding and glue tabs | Planned | Phase 2 |
| SVG / STL / 3MF export | Planned | Phase 3 |
| Save/load, localization, and release polish | Planned | Phase 4 |

A successful debug APK build proves that the current code can be packaged. It does not prove full feature completeness, device compatibility, signed release readiness, or production quality. See the [release levels and gates](docs/PRODUCT_ROADMAP.md#release-levels).

## Technology

- **3D viewer:** Three.js
- **Language:** TypeScript
- **Build/dev server:** Vite
- **Android packaging:** Capacitor 9 (reproducible debug APK workflow merged in PR #12)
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

The CI workflow runs type-checking, tests, and a production build on pull requests to `main` and pushes to `main`. The test suite covers measurements, canonical geometry conversion, and viewer-selection mapping. The Android debug workflow uses `npm run android:sync` to rebuild web assets and sync the Capacitor project. CI creates a debug APK artifact; installation and physical-device tests remain outstanding. Debug builds are for testing, not production release.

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

Current Phase 1 work: five-solid selection and live measurement updates in [PR #24](https://github.com/Abolfazlsoltan/polyforge/pull/24), followed by browser/device interaction checks. See all [open issues](https://github.com/Abolfazlsoltan/polyforge/issues).

## License

No license has been selected yet. Until a license is added, do not assume the public repository grants permission to reuse, distribute, or modify its code.

**Maintainer:** Abolfazl Soltani  
**Repository:** https://github.com/Abolfazlsoltan/polyforge
