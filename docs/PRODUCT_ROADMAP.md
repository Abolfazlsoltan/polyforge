# PolyForge Product Roadmap

**Product direction:** an interactive geometry-to-fabrication workspace for learning, exploring, measuring, unfolding, and physically producing polyhedra.

PolyForge connects mathematical correctness with a practical result: choose a solid, understand its geometry, unfold it into a usable 2D net, and export files for paper construction or 3D printing.

## Product promise

A focused tool for polyhedra — not a general-purpose CAD replacement.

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
- [ ] Clear empty/error states and a short in-app help panel

### Phase 2 — 2D unfolding
**Exit gate:** supported convex solids can be unfolded into a connected, non-overlapping 2D net with a documented algorithm and test coverage.
- [ ] Define a renderer-independent net data model
- [ ] Build face adjacency and spanning-tree unfolding for supported convex solids
- [ ] Detect/report overlap and unsupported cases rather than silently returning a bad net
- [ ] Preview and inspect the 2D net
- [ ] Generate configurable glue tabs
- [ ] Export dimensioned SVG with scale, margins, and cut/fold line styles

### Phase 3 — Fabrication and physical feedback
**Exit gate:** exported files are validated and can be opened by common downstream tools.
- [ ] STL export for closed, valid meshes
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

A successful APK compilation alone does not make PolyForge beta or production-ready. Debug APKs are for testing; public release requires a separately signed release build and a documented signing/release process.

## Current truth
The repository is in **pre-alpha**. The five Platonic-solid data model, canonical viewer adapter, measurements, five-solid selector, live Euler/geometry readout, cross-solid element highlighting, responsive shell, and Android debug packaging workflow are on the default branch. Remaining Phase 1 work includes concise empty/error states and in-app help. Browser/WebGL interaction testing and physical Android installation/smoke testing have not been completed. 2D unfolding, manufacturing exports, persistence, and localization remain future work.
