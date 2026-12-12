# CABIX Parametric CAD

Private engineering workspace for a parametric furniture CAD/CAM platform.

## Product direction

Build a deterministic, testable furniture-design engine that can generate cabinet geometry, parts, hardware placements and manufacturing outputs from editable parameters. The 3D editor is a client of the engine—not the source of business rules.

## Engineering principles

- **Millimetres are canonical.** Convert units only at import/export or rendering boundaries.
- **Deterministic model.** The same inputs and rule-set version must produce the same model output.
- **Core before UI.** Geometry, constraints and furniture rules remain independent of React, Three.js and persistence.
- **Explicit constraints.** Invalid dimensions and unsupported configurations return structured diagnostics; never silently distort a design.
- **Manufacturing-aware.** Part dimensions, edge banding, drilling and CNC operations are first-class domain data.

## Repository layout

```text
apps/web/                 Browser-based parametric editor (planned)
apps/api/                 Application API (planned)
packages/core/             Domain model and orchestration
packages/geometry/         Geometry primitives and transforms
packages/constraints/      Dimension and layout constraints
packages/furniture/        Cabinet and furniture rules
packages/hardware/         Fittings and drilling patterns
packages/materials/        Boards, thicknesses and edge materials
packages/manufacturing/    Part lists and CNC-oriented output
packages/shared/           Shared schemas and utilities
services/nesting/          Sheet nesting optimizer (planned)
docs/                      Architecture and domain specifications
tests/                     Cross-package fixtures and integration tests
```

## Proposed stack

TypeScript monorepo with pnpm and Turborepo; React + Vite for the web editor; Three.js for viewport rendering; Zod for boundary validation; Vitest for tests. API, database and optimization services are introduced behind stable package contracts as requirements are validated.

## Status

Architecture and workspace foundation. Domain algorithms and UI are not implemented yet. See [Roadmap](docs/ROADMAP.md).

## Development

Node.js LTS and pnpm are expected. Workspace scripts will be added as packages are implemented.
