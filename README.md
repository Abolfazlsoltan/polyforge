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

**Stage:** Project scaffolding & architecture definition  
**Version:** 0.1.0 (pre-alpha)

| Area                        | Status     | Notes |
|----------------------------|------------|-------|
| Repository & documentation | ✅ Done   | This README |
| Tech stack decision        | 🔄 In progress | See below |
| Core geometry engine       | ❌ Not started | |
| 3D viewer                  | ❌ Not started | |
| Net generation             | ❌ Not started | Key differentiator |
| Manufacturing export       | ❌ Not started | Key differentiator |
| UI / UX                    | ❌ Not started | |

---

## Recommended Tech Stack (Flexible)

We prefer technologies that are strong for interactive 3D + web + future mobile, while remaining solo-developer friendly.

**Primary direction (current recommendation):**

- **Frontend / 3D**: TypeScript + Three.js (or React Three Fiber)
- **Build tool**: Vite
- **Geometry utilities**: Custom + selected open-source computational geometry libraries
- **Export**: STL / 3MF generation from meshes
- **Future mobile**: Progressive Web App first, or Capacitor / native later

Alternative that is also valid:
- **Godot 4** (especially if stronger focus on native mobile / game-like interaction is desired)

Final decision should be confirmed after the first spike (basic polyhedron viewer + measurements).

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

### Phase 0 — Foundation (Current)
- [x] Create repository
- [x] Write project vision & README
- [ ] Decide final tech stack after spike
- [ ] Set up project skeleton (Vite + TypeScript + Three.js or Godot)
- [ ] Basic linting / formatting / CI

### Phase 1 — Core Viewer MVP
- [ ] Load and display Platonic solids
- [ ] Orbit / pan / zoom controls
- [ ] Face / edge / vertex highlighting
- [ ] Basic measurements panel (volume, surface area, face count...)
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

## How to Contribute / Continue Work

1. Read this README carefully.
2. Check the **Roadmap** section above for the current priority.
3. Prefer small, focused changes with clear commit messages.
4. Keep geometry logic in `core/` as pure and testable as possible.
5. Update this README when a phase or major task is completed.

If you are an AI agent:  
Start from the highest incomplete item in the current Phase. Prefer implementing one vertical slice end-to-end rather than many incomplete features.

---

## License

To be decided (likely MIT or a permissive license).  
For now the repository is public.

---

**Maintainer:** Abolfazl Soltani  
**Repository:** https://github.com/Abolfazlsoltan/polyforge
