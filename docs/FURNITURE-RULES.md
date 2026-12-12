# Furniture Rules — Initial Domain Notes

## Rule design

Furniture rules must be explicit, named, versioned and testable. Avoid embedding cabinet-specific assumptions in generic geometry code.

## Initial rule families

- Overall cabinet dimensions and allowed ranges.
- Board thickness and material compatibility.
- Side, top, bottom, back and partition placement.
- Front overlay/inset relationships and reveal gaps.
- Shelf clearances and support constraints.
- Drawer box, runner and front relationships.
- Hinge and fitting clearances.
- Edge-band assignment by part edge.
- Drilling pattern placement and collision checks.

## Validation behavior

A rule violation returns a diagnostic containing a stable code, severity, affected entity IDs, measured value, allowed range or expected relation, and a human-readable explanation. A hard violation prevents manufacturing output.

## Reference observations

Observed behavior from external furniture configurator experiments may inform test cases, but must not be treated as a complete specification or copied as proprietary implementation. Each adopted rule needs an independently documented rationale and a reproducible fixture.

## First milestone

Define one cabinet family and its construction assumptions completely before adding a broad catalog. Include at least one valid fixture, boundary fixtures and invalid fixtures.
