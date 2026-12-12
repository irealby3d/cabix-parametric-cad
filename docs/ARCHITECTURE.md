# System Architecture

## 1. Architectural boundaries

The system is organized as a domain engine surrounded by adapters and user interfaces.

- **Domain packages** own furniture concepts, geometry, constraints, material rules and manufacturing semantics.
- **Web application** owns interaction, selection, editing workflows and viewport presentation.
- **API** owns authentication, project persistence, collaboration and versioned access to domain operations.
- **Infrastructure adapters** own database, file storage, import/export and background jobs.

The domain engine must not import React, Three.js, database clients, HTTP frameworks or cloud SDKs.

## 2. Data flow

1. UI submits a versioned design specification.
2. Boundary schemas validate and normalize units and identifiers.
3. The domain engine resolves parameters and constraints.
4. Geometry and furniture rules produce a normalized assembly and part graph.
5. Validation returns errors, warnings and rule identifiers.
6. Render adapters convert the model to viewport meshes; manufacturing adapters convert it to part schedules and machine-oriented operations.
7. Persistence stores the input specification, engine/rule versions and generated artifacts or reproducible references.

## 3. Suggested package responsibilities

| Package | Responsibility |
|---|---|
| core | Design document, IDs, orchestration, diagnostics, versioning |
| geometry | Vectors, planes, bounds, transforms, intersections |
| constraints | Dimension domains, alignment, adjacency, clearances |
| furniture | Carcass, fronts, shelves, drawers, backs and assembly rules |
| hardware | Hinges, slides, connectors and drilling templates |
| materials | Board catalog, thickness, grain direction, edge materials |
| manufacturing | Part list, edge-band operations, drilling and export contracts |
| shared | Stable primitives and serialization helpers |

## 4. Persistence model

Persist the editable source specification as the source of truth. Generated geometry and manufacturing outputs are derived artifacts and must carry the source revision plus engine/rule-set version. PostgreSQL is a candidate for project metadata and structured documents; object storage is a candidate for larger exports and previews. Select concrete storage only after access, collaboration and deployment requirements are finalized.

## 5. Reliability

- Use immutable input documents and explicit revision numbers.
- Return structured diagnostics with stable codes and affected entity IDs.
- Keep calculations deterministic and unit-tested.
- Version rule sets and migration logic.
- Reject impossible configurations rather than silently repairing user intent.
- Add golden fixtures for representative cabinet configurations.

## 6. Rendering

Three.js is a presentation adapter. Mesh generation must be reproducible from domain output; rendering precision, camera state and materials must not leak into engineering calculations.

## 7. Security and deployment

Keep secrets server-side. Validate all client-supplied documents at API boundaries. Enforce project-level authorization before reads and writes. CI should run formatting, lint, type checks and deterministic tests on every pull request.
