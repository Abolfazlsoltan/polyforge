# Contributing to PolyForge

PolyForge is designed for collaboration by humans and AI agents. The goal is continuous, reviewable progress without conflicting work.

## Before contributing

1. Read `README.md`, `AGENTS.md`, and `docs/ARCHITECTURE.md`.
2. Review the [Product Roadmap](docs/PRODUCT_ROADMAP.md) and open issues.
3. Pick one focused issue and comment: `Claimed by <name/agent> — starting work`.
4. Create a branch named `feat/<short-description>`, `fix/<short-description>`, or `docs/<short-description>`.
5. Implement the smallest complete slice that satisfies the acceptance criteria.
6. Add/update tests and documentation.
7. Open a pull request; do not merge your own work unless the maintainer explicitly authorizes it.

## Architecture boundaries

- `src/core/`: pure geometry and algorithms. No Three.js, DOM, or browser globals.
- `src/viewer/`: Three.js scene, rendering, camera, picking, and visual feedback.
- `src/ui/`: controls, panels, localization, and accessibility.
- `src/app/`: application composition and lifecycle.
- Export logic must consume canonical geometry, not rendered scene objects.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full dependency and testing strategy.

## Quality expectations

For every non-trivial change:
- Link exactly one primary issue.
- Keep scope focused and avoid unrelated refactors.
- Add unit/invariant tests for geometry and serialization behavior.
- Run `npm run build` and all relevant test/check scripts available in the branch.
- For UI changes, include screenshots when practical.
- For export changes, validate the generated file with a parser or downstream tool.
- For Android changes, state whether the APK was merely built or also installed and tested on a device.
- Clearly document anything not tested.

Do not claim a browser/device test, successful export, or release readiness unless it was actually verified.

## Pull requests

Use the repository pull request template. A task is complete when:
- acceptance criteria are met;
- checks and relevant tests pass;
- the README/roadmap accurately reflects shipped work;
- limitations are documented;
- the PR is reviewed and merged.

## Issue templates

Use the Feature Request template for new capabilities and Bug Report template for reproducible defects. Search existing issues before creating duplicates.

Thank you for helping build PolyForge.
