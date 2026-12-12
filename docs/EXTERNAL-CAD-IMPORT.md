# External CAD import

CABIX web accepts source CAD JSON exports in plain `.json` and gzip-compressed `.json.gz` formats.

## Supported source fields

- `info`: source article/order metadata.
- `panels`: panel polygon contours, thickness, position and quaternion transform.
- `furn_meshes`: triangulated 3D hardware meshes (`verts` + `tris`).
- `fittings.sections`: cylindrical hardware sections.
- `specification`, `dims`, `anims`: retained source metadata.
- Panel metadata such as `mat`, `tex`, `butts`, `pockets`, `holes`, `cuts` and `bevels` remains available in the inspector and parts table.

## Runtime behavior

Import and gzip decompression happen locally in the browser. The viewer builds panel solids from source polygon contours and 3D transforms, renders hardware from source vertices/triangles, draws fitting sections, and highlights selectable panels. The uploaded source is not sent to CABIX servers.

Limits: 32 MB compressed input and 160 MB expanded JSON. The first importer release visually renders panel contours, thickness, transforms, mesh hardware and fitting sections. Machining pockets appear as translucent insets; edge banding, cuts, holes and bevel data remain available as exact source metadata but are not yet applied as full solid boolean/CAM operations.
