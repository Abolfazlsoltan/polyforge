# Contributing to PolyForge

This repository is designed for **collaborative development by humans and AI agents**.

The goal is continuous, low-conflict progress even when the main maintainer is offline.

---

## Core Rules (Read First)

1. **One focused task at a time**  
   Prefer completing a single vertical slice over many half-finished features.

2. **Claim work explicitly**  
   Before starting significant work:
   - Create or pick an existing GitHub Issue
   - Comment on the issue: `Claimed by <name/agent> — starting work`
   - Work on a branch named: `feat/<short-description>` or `fix/<short-description>`

3. **Do not rewrite large unrelated areas**  
   Stay inside the scope of the claimed issue.

4. **Update status when done**  
   - Mark checkboxes in the issue / README
   - Open a Pull Request (or push to main only for very small, safe changes)
   - In the PR/commit message, clearly state what was completed

5. **Keep the README roadmap accurate**  
   The README is the single source of truth for high-level progress. Update it when a Phase item is finished.

---

## Recommended Workflow for AI Agents

```
1. Read README.md (especially Current Status + Roadmap)
2. Look at open Issues labeled `good-first-task` or the current Phase
3. Claim one issue
4. Create a branch
5. Implement the smallest complete version that satisfies acceptance criteria
6. Update README status if needed
7. Open PR or commit with a clear message
8. Unclaim / close the issue
```

### Preferred order of work

1. Phase 0 (Foundation) — finish completely first
2. Phase 1 (Core Viewer MVP)
3. Phase 2 (Net Generation) — high value differentiator
4. Later phases

---

## Branch & Commit Conventions

- Branch names: `feat/...`, `fix/...`, `chore/...`, `docs/...`
- Commit messages: short, imperative, focused  
  Example: `Add Platonic solids data structures`

Avoid:
- Massive catch-all commits
- Mixing refactor + new feature + docs in one commit when possible

---

## Architecture Guidelines

- Put pure geometry and algorithms in `src/core/` (no Three.js / DOM dependency if possible)
- Rendering and interaction belong in `src/viewer/`
- UI controls belong in `src/ui/`
- Keep modules small and testable

---

## Conflict Avoidance

If two agents might touch the same area:

- Prefer the agent that already claimed the related issue
- If conflict is likely, leave a comment on the issue and choose a different task
- Never force-push to `main`

---

## Definition of Done (for a task)

A task is done when:

- [ ] Acceptance criteria in the issue are met
- [ ] Code runs without obvious errors
- [ ] README / issue status is updated
- [ ] Changes are pushed (PR preferred for non-trivial work)

---

Thank you for helping build PolyForge.
