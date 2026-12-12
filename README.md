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

## Implemented first slices

The core includes a base-cabinet carcass generator (base-carcass-001), dimensional validation, panel cut sizes, assembled positions, axis-aligned solid sizes, optional equally spaced shelves and regression tests.

The geometry package includes axis-aligned bounding-box construction, intersection-volume calculation and positive-volume overlap checks. Face-to-face panel contact is allowed and is not treated as a collision.

See [First cabinet MVP](docs/FIRST-CABINET-MVP.md) for the construction assumptions and exclusions.

## Repository layout

- packages/core: domain model and first executable rule set
- packages/geometry: axis-aligned geometry primitives and overlap checks
- apps/web: browser-based parametric editor (planned)
- apps/api: application API (planned)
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
    pnpm test
    pnpm typecheck

## Status

The first domain-engine and geometry slices are committed as source and tests. CI runs the test and typecheck commands on pushes and pull requests. Frontend, API, manufacturing integrations and CNC exporters are not implemented yet.
