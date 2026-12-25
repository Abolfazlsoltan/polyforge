# Instructions for AI Agents

You are helping develop **PolyForge** — an interactive geometry-to-fabrication tool.

## Before you start any work

1. Read `README.md` completely (Vision, Current Status, Roadmap).
2. Read `CONTRIBUTING.md`.
3. Check open Issues. Prefer issues labeled `good-first-task` or the earliest incomplete Phase item.
4. Claim exactly one issue by commenting on it before writing code.

## How to make progress safely

- Work on a feature branch when the change is non-trivial.
- Keep changes small and reviewable.
- Prefer finishing the current Phase 0 / Phase 1 items before jumping to advanced features (nets, thickness, etc.).
- After finishing, update the relevant checkboxes in README and the issue.

## Priority order (do not skip ahead)

1. Project skeleton runnable (`npm install && npm run dev`)
2. Display at least one Platonic solid with orbit controls
3. Basic measurements (face count, volume, surface area)
4. Simple clean UI shell
5. Only then: net generation and manufacturing features

## What not to do

- Do not invent a completely different product direction.
- Do not remove the multi-agent collaboration rules.
- Do not leave the repository in a broken state.
- Do not claim multiple large issues at once.

## When the repository is idle

If no issue is claimed and Phase 0 is incomplete, your default action should be:

> Finish the project skeleton and make a minimal Three.js scene that shows a cube or tetrahedron with orbit controls.

Then open/update the related issue and mark progress in the README.
