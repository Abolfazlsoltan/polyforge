# PolyForge

**Interactive geometry → physical fabrication tool**

PolyForge is an interactive 3D application for designing polyhedra and polyhedral structures, with a strong focus on turning mathematical geometry into **something you can actually build** (3D print, laser-cut nets, modular physical models).

It is **not** trying to replace GeoGebra or full CAD systems.  
Its unique value is the bridge between clean interactive geometry and real-world fabrication.

---

## Vision

> From idea and interactive geometry to production-ready physical parts — in one focused tool.

### Core Goals
- Interactive 3D design and exploration of polyhedra
- Real-time geometric measurements (volume, surface area, center of mass, etc.)
- Smart **net (unfolding)** generation suitable for paper / laser cutting (with glue tabs)
- Export of **manufacturing-ready** meshes (STL/3MF with controllable wall thickness)
- Basic physical feedback (stability, center of mass projection)
- Clean, modern, professional UI (dark theme friendly, RTL/Persian support planned)

### Non-Goals (for now)
- Full parametric CAD / freeform modeling
- Advanced FEA / structural simulation
- Replacing professional tools like Rhino + Grasshopper or Fusion 360

---

## Current Status

**Stage:** Foundation almost complete, entering Phase 1  
**Version:** 0.1.0 (pre-alpha)

| Area                        | Status     | Notes |
|----------------------------|------------|-------|
| Repository & documentation | ✅ Done   | README + CONTRIBUTING + AGENTS |
| Tech stack decision        | ✅ Done   | Vite + TypeScript + Three.js |
| Project skeleton           | ✅ Done   | Runnable structure created |
| Basic 3D viewer            | ✅ Done   | Tetrahedron + orbit controls |
| Core geometry engine       | 🟡 In progress | Platonic solids data + measurements |
| Net generation             | ❌ Not started | Key differentiator |
| Manufacturing export       | ❌ Not started | Key differentiator |
| UI / UX                    | 🟡 In progress | Measurements panel |

### Development requirements and checks

Use **Node.js 24** and npm. Install dependencies with the committed lockfile:

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

The test command becomes active when the test suite is merged. CI runs type-checking, available tests, and a production build on pull requests to `main` and pushes to `main`. On the first trusted push, CI creates the missing lockfile and commits it; later installs use `npm ci`.

---

## Tech Stack (Decided)

- **Frontend / 3D**: TypeScript + Three.js
- **Build tool**: Vite
- **Geometry utilities**: Custom modules under `src/core` + selected open-source libraries later
- **Export**: STL / 3MF / SVG (to be implemented)
- **Future mobile**: Progressive Web App first

---

## High-Level Architecture

```
src/
├── core/                 # Pure geometry & algorithms (framework-agnostic)
│   ├── polyhedra/         # Data structures & known solids
│   ├── measurements/     # Volume, area, CoM, etc.
│   ├── nets/             # Unfolding / net generation
│   ├── manufacturing/    # Thickness, tabs, printability helpers
│   └── export/           # STL, 3MF, SVG net exporters
├── viewer/               # 3D rendering & interaction layer
├── ui/                   # Application UI
├── app/                  # App shell, state, routing
└── shared/               # Types, utils, constants
```

**Design principles:**
- Keep geometry/algorithms independent from the renderer as much as possible
- Prefer pure functions and clear data structures
- Make it easy for another developer or AI agent to pick up a single module

---

## Roadmap & Task Tracking

Work is organized so that any contributor (human or AI) can see what remains.

### Phase 0 — Foundation
- [x] Create repository
- [x] Write project vision & README
- [x] Decide tech stack (Vite + TypeScript + Three.js)
- [x] Set up project skeleton
- [x] Basic runnable viewer (tetrahedron + orbit controls)
- [ ] Basic linting / formatting / CI (optional next)

### Phase 1 — Core Viewer MVP (Current priority)
- [x] Proper Platonic solids data in `src/core/polyhedra`
- [ ] Switch viewer to use core polyhedra data (not only Three.js built-in)
- [ ] Face / edge / vertex highlighting
- [x] Basic measurements panel (volume, surface area, face count...)
- [ ] Simple dark professional UI shell

### Phase 2 — Net Generation (Key Feature)
- [ ] Unfolding algorithm for convex polyhedra (start with Platonic + Archimedean)
- [ ] Glue tabs generation
- [ ] 2D SVG export of nets
- [ ] Preview of net in the UI

### Phase 3 — Manufacturing Features
- [ ] Controllable wall thickness
- [ ] STL / 3MF export with thickness
- [ ] Basic printability checks (overhang hints, size limits)
- [ ] Center of mass visualization for physical stability

### Phase 4 — Polish & Expansion
- [ ] More solid families (prisms, antiprisms, Johnson solids...)
- [ ] Parametric controls (scale, truncation, etc.)
- [ ] Persian / RTL UI support
- [ ] Save / load project format
- [ ] PWA / mobile improvements

---

## Multi-Agent Collaboration

This repository is intentionally prepared for continuous development by multiple AI agents and humans.

- Read **CONTRIBUTING.md** and **AGENTS.md** before making changes
- Claim one issue at a time
- Prefer small, complete vertical slices
- Always update the roadmap checkboxes when something is finished

---

## License

To be decided (likely MIT or a permissive license).  
For now the repository is public.

---

**Maintainer:** Abolfazl Soltani  
**Repository:** https://github.com/Abolfazlsoltan/polyforge
