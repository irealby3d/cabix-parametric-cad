# CABIX Parametric CAD

Private engineering workspace for a parametric furniture CAD/CAM platform.

## Product direction

Build a deterministic, testable furniture-design engine that generates cabinet geometry, parts, hardware placements and manufacturing outputs from editable parameters. The 3D editor is a client of the engine, not the source of business rules.

## Implemented

- Base-cabinet parametric generator with input validation, carcass panel dimensions, assembled positions, 3D solid sizes and optional equal-clearance shelves.
- Geometry primitives for axis-aligned bounding boxes and positive-volume overlap checks.
- Browser-based parametric preview using React, Vite and Three.js. Change dimensions and shelf count to update the 3D assembly and cut list.
- GitHub Actions CI for package tests, TypeScript checks and web production build.

## Workspace

- apps/web: parametric cabinet editor and Three.js viewport
- packages/core: domain model and base-cabinet rule set
- packages/geometry: AABB and overlap primitives
- packages/constraints: dimension and layout constraints (planned)
- packages/furniture: wider cabinet/furniture rule catalog (in progress)
- packages/hardware: fittings and drilling patterns (planned)
- packages/materials: boards, thicknesses and edge materials (planned)
- packages/manufacturing: cut lists, edge-banding and CNC export (planned)
- services/nesting: sheet nesting optimizer (planned)
- docs: architecture and domain specifications

## Run locally

Requires Node.js 22+ and pnpm 10+.

    pnpm install
    pnpm --filter @cabix/web dev

The development server prints its local URL (normally http://localhost:5173).

## Validate

    pnpm test
    pnpm typecheck
    pnpm --filter @cabix/web build

## Engineering notes

All domain dimensions use millimetres. Current base-carcass-001 rules are documented in [First cabinet MVP](docs/FIRST-CABINET-MVP.md). Fronts, drawers, hardware, joints, edge-banding, CNC exports, API and persistence are not implemented yet.
