# Parametric Engine Specification

## Objective

Transform a compact, editable set of furniture parameters into a validated assembly, component parts and downstream manufacturing data.

## Input document (initial concept)

A design document should include:

- `schemaVersion` and `ruleSetVersion`
- project and assembly identifiers
- global units (canonical internal unit: millimetres)
- board/material catalog references
- cabinet dimensions and construction mode
- component parameters (thicknesses, gaps, offsets, overhangs)
- hardware selections and placement policies
- optional manufacturing preferences

The exact schema is to be defined alongside the first supported cabinet type; do not prematurely freeze a broad generic schema.

## Calculation pipeline

1. Parse and validate the document.
2. Resolve defaults and material references.
3. Evaluate hard constraints and dimensional feasibility.
4. Generate assembly coordinate frames.
5. Generate component solids and part boundaries.
6. Apply front, shelf, drawer and hardware placement rules.
7. Produce diagnostics and a normalized result graph.
8. Derive part schedules, edge-band lengths and drilling operations.

## Constraint classes

- **Hard constraints:** physically impossible or unsupported dimensions; block generation.
- **Soft constraints:** preferred proportions or clearances; produce warnings.
- **Derived constraints:** values calculated from other parameters; never independently edited unless explicitly overridden.

## Result contract

A calculation result should contain the normalized input, generated assembly graph, part records, diagnostics, engine version and rule-set version. Each part should have a stable ID, material, thickness, dimensions, orientation/grain metadata and edge-treatment metadata where applicable.

## Determinism and testing

For a fixed input and fixed rule-set version, output ordering and numeric results must be stable. Use explicit tolerances for floating-point comparisons. Test boundary dimensions, unsupported combinations, unit conversion and regression fixtures.

## Open decisions

- Supported cabinet construction modes and first target module.
- Coordinate convention and axis orientation.
- Whether arbitrary polygonal parts are required in V1.
- Hardware catalog ownership and update strategy.
- CNC machine dialects and export priorities.
