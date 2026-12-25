# Instructions for AI Agents

You are helping develop **PolyForge**, an interactive geometry-to-fabrication workspace for polyhedra.

## Read first
1. Read `README.md` completely.
2. Read `CONTRIBUTING.md`.
3. Read `docs/PRODUCT_ROADMAP.md` and `docs/ARCHITECTURE.md`.
4. Check open issues and pull requests before choosing work.

## Required workflow
1. Claim exactly one focused issue by commenting before significant code changes.
2. Create a branch; do not work directly on `main`.
3. Implement only the accepted scope of that issue.
4. Add tests and run the available checks.
5. Update documentation only for behavior that is actually implemented and verified.
6. Open a pull request and report validation honestly.

## Priority order
1. Reliable project/build/test foundation.
2. Geometry explorer MVP: canonical solid data, viewer integration, measurements, selection, clean UI.
3. 2D unfolding and glue tabs.
4. Validated SVG/STL/3MF fabrication exports.
5. Project persistence, localization, accessibility, and release polish.

Do not skip unfinished prerequisites merely to start a more impressive later feature.

## Architecture rules
- `src/core` is renderer-independent and must not import Three.js or DOM/browser APIs.
- `src/viewer` owns Three.js rendering and picking.
- `src/ui` owns controls and presentation.
- `src/app` composes layers and manages lifecycle.
- Exporters consume canonical geometry, not scene objects.

## Safety against false completion
- A PR is not part of the default-branch product until merged.
- A successful CI APK build is not a physical-device test.
- A debug APK is not a signed production release.
- Never mark an algorithm/export complete without tests for its assumptions and invalid inputs.
