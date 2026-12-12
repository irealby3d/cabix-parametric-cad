# First cabinet MVP: base carcass

## Scope

The first executable rule set is base-carcass-001. It generates a rectangular base-cabinet carcass: two sides, top, bottom, rear panel and optional internal shelves.

It does not yet generate fronts, drawers, feet, plinths, joints, grooves, hardware, edge banding, grain direction or CNC machining.

## Inputs

All dimensions are millimetres.

| Parameter | Meaning | Initial accepted range |
|---|---|---:|
| widthMm | External width | 200–2400 |
| heightMm | External height | 200–2400 |
| depthMm | External depth | 200–1200 |
| boardThicknessMm | Carcass panel thickness | 12–30 |
| backThicknessMm | Rear panel thickness | 3–12; default 3 |
| shelfCount | Equally spaced shelves | Integer 0–12; default 0 |

These are initial software guardrails, not a claim that every combination is suitable for every material or use case. Material-specific restrictions will belong in catalog and rule layers.

## Construction assumptions

- Left and right sides span full external height and depth.
- Top and bottom panels fit between the sides.
- The back panel fits between the sides and between top/bottom panels.
- The back occupies the final backThicknessMm of cabinet depth.
- Shelves fit between the sides and stop at the back panel.
- Shelves are distributed to give equal clear vertical spaces above, below and between them.

For external width W, height H, depth D, carcass thickness T and back thickness B:

- Internal width = W - 2T
- Internal height = H - 2T
- Usable panel depth = D - B

For N shelves, clear gap = (H - 2T - N*T) / (N + 1). A negative value returns SHELF_STACK_EXCEEDS_INTERIOR.

## Example: 600 × 720 × 560 mm, 18 mm carcass, 3 mm back

| Part | Quantity | Cut size (mm) | Solid size X × Y × Z (mm) |
|---|---:|---:|---:|
| Side | 2 | 560 × 720 × 18 | 18 × 720 × 560 |
| Top | 1 | 564 × 557 × 18 | 564 × 18 × 557 |
| Bottom | 1 | 564 × 557 × 18 | 564 × 18 × 557 |
| Back | 1 | 564 × 684 × 3 | 564 × 684 × 3 |
| Shelf (optional) | 0+ | 564 × 557 × 18 | 564 × 18 × 557 |

## Coordinates and geometry

Origin is the outside front-left-bottom corner. X increases left-to-right, Y bottom-to-top and Z front-to-rear. Each part reports its lower-front-left assembled origin, panel cut dimensions and axis-aligned solid size. The separate geometry package provides AABB creation and positive-volume overlap checks; face contact is not treated as a collision.

## Acceptance tests

Tests cover expected panel sizes, axis-aligned solid sizes, shelf position, invalid input, impossible shelf stacks, deterministic output and defaults. Geometry tests cover AABB construction, face contact, positive overlap, tolerance and invalid box sizes. Geometry changes require regression-test updates and a rule-set version change where cabinet output changes.
