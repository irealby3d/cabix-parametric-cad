# CABIX Parametric CAD

Private engineering workspace for a parametric furniture CAD/CAM platform.

## Product direction

Build a deterministic, testable furniture-design engine that generates cabinet geometry, parts, hardware placements and manufacturing outputs from editable parameters. The 3D editor is a client of the engine, not the source of business rules.

## Engineering principles

- Millimetres are canonical. Convert units only at import/export or rendering boundaries.
- Identical inputs and rule-set versions must produce identical output.
- Geometry and furniture rules remain independent of UI and persistence.
- Invalid configurations return structured diagnostics; do not silently distort designs.
- Manufacturing data is a first-class domain concern.

## Implemented first slice

The core includes a base-cabinet carcass generator (base-carcass-001), dimensional validation, panel cut sizes, assembled positions, optional equally spaced shelves and unit tests. Construction assumptions and exclusions are documented in [First cabinet MVP](docs/FIRST-CABINET-MVP.md).

## Repository layout

- packages/core: domain model and first executable rule set
- apps/web: browser-based parametric editor (planned)
- apps/api: application API (planned)
- packages/geometry: geometry primitives and transforms (planned)
- packages/constraints: dimension and layout constraints (planned)
- packages/furniture: cabinet and furniture rules (in progress)
- packages/hardware: fittings and drilling patterns (planned)
- packages/materials: boards, thicknesses and edge materials (planned)
- packages/manufacturing: part lists and CNC-oriented output (planned)
- services/nesting: sheet nesting optimizer (planned)
- docs: architecture and domain specifications

## Development

Node.js LTS and pnpm are expected. From the repository root:

    pnpm install
    pnpm --filter @cabix/core test
    pnpm --filter @cabix/core typecheck

## Status

The first domain-engine slice is committed as source and tests. Run the commands above in a local checkout or CI to verify the code against the selected Node.js/pnpm environment. The frontend, API, manufacturing integrations and CNC exporters are not implemented yet.
