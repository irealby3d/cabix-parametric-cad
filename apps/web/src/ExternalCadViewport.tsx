import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { ExternalCadDocument, ExternalCadPanel } from "./importers/externalCad";
import { panelKey } from "./importers/externalCad";

interface Props {
  document: ExternalCadDocument;
  selectedPanelId: string | null;
  viewPreset?: "iso" | "front" | "top";
  onSelect: (id: string) => void;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function n(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function createShape(points: number[][]): THREE.Shape | null {
  if (points.length < 3) return null;
  const shape = new THREE.Shape();
  shape.moveTo(n(points[0][0]), n(points[0][1]));
  for (let i = 1; i < points.length; i++) shape.lineTo(n(points[i][0]), n(points[i][1]));
  shape.closePath();
  return shape;
}
function setTransform(panel: ExternalCadPanel, group: THREE.Group) {
  const p = panel.pos ?? [0, 0, 0], q = panel.quat ?? [0, 0, 0, 1];
  group.position.set(n(p[0]), n(p[1]), n(p[2]));
  group.quaternion.set(n(q[0]), n(q[1]), n(q[2]), n(q[3], 1)).normalize();
}
function colorFor(panel: ExternalCadPanel) {
  const color = panel.diffuseColor;
  if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) return color;
  const mat = String(panel.mat ?? "").toLowerCase();
  if (mat.includes("металл") || mat.includes("metal")) return "#858c91";
  if (mat.includes("фасад") || mat.includes("fasad")) return "#c8c4ba";
  return "#b9a183";
}
export default function ExternalCadViewport({ document, selectedPanelId, viewPreset = "iso", onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#17232c");
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "cad-canvas";
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#e5edf5", "#202b38", 2.25));
    const key = new THREE.DirectionalLight("#fff0d7", 3.2);
    key.position.set(1400, 1900, -1800);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const fill = new THREE.DirectionalLight("#9bc9df", 1.15);
    fill.position.set(-1200, 1000, 1800);
    scene.add(fill);

    const root = new THREE.Group();
    const panelPickables: THREE.Object3D[] = [];
    for (let i = 0; i < document.panels.length; i++) {
      const panel = document.panels[i];
      const points = Array.isArray(panel.poly) ? panel.poly.filter(point => Array.isArray(point) && point.length >= 2) : [];
      const shape = createShape(points);
      if (!shape) continue;
      if (Array.isArray(panel.holes)) {
        for (const entry of panel.holes) {
          if (!Array.isArray(entry) || entry.length < 3) continue;
          const hole = new THREE.Path();
          const pts = entry as number[][];
          hole.moveTo(n(pts[0][0]), n(pts[0][1]));
          for (let j = 1; j < pts.length; j++) hole.lineTo(n(pts[j][0]), n(pts[j][1]));
          hole.closePath();
          shape.holes.push(hole);
        }
      }
      const id = panelKey(panel, i);
      const depth = Math.max(0.1, n(panel.thick, 16));
      const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 3 });
      geometry.computeVertexNormals();
      const group = new THREE.Group();
      setTransform(panel, group);
      const selected = id === selectedPanelId;
      const solid = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        color: colorFor(panel), roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide,
        emissive: selected ? "#08708b" : "#000000", emissiveIntensity: selected ? 0.26 : 0
      }));
      solid.castShadow = true;
      solid.receiveShadow = true;
      solid.userData.panelId = id;
      group.add(solid);
      panelPickables.push(solid);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20),
        new THREE.LineBasicMaterial({ color: selected ? "#58d5f4" : "#3b4c57", transparent: true, opacity: 0.88 })));

      // Show the stored machining pocket outlines as translucent insets on their declared face.
      for (const pocket of Array.isArray(panel.pockets) ? panel.pockets : []) {
        if (!isRecord(pocket) || !Array.isArray(pocket.pts)) continue;
        const pocketShape = createShape(pocket.pts as number[][]);
        if (!pocketShape) continue;
        const inset = new THREE.Mesh(new THREE.ShapeGeometry(pocketShape),
          new THREE.MeshBasicMaterial({ color: "#40352b", transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }));
        inset.position.z = String(pocket.face ?? "A").toUpperCase() === "B" ? Math.max(0, depth - 0.22) : 0.22;
        inset.renderOrder = 2;
        group.add(inset);
      }
      root.add(group);
    }

    // Source meshes are already in world coordinates and retain their triangulated topology.
    for (const source of document.furn_meshes) {
      const vertices = Array.isArray(source.verts) ? source.verts : [];
      const triangles = Array.isArray(source.tris) ? source.tris : [];
      if (vertices.length < 3 || triangles.length === 0) continue;
      const positions = new Float32Array(vertices.length * 3);
      vertices.forEach((vertex, index) => {
        positions[index * 3] = n(vertex[0]);
        positions[index * 3 + 1] = n(vertex[1]);
        positions[index * 3 + 2] = n(vertex[2]);
      });
      const indices: number[] = [];
      for (const triangle of triangles) {
        if (!Array.isArray(triangle) || triangle.length !== 3) continue;
        const values = triangle.map(value => n(value, -1));
        if (values.every(value => Number.isInteger(value) && value >= 0 && value < vertices.length)) indices.push(...values);
      }
      if (!indices.length) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const isMetal = String(source.name ?? "").toLowerCase().includes("gola");
      const meshColor = typeof source.color === "string" && /^#[0-9a-f]{6}$/i.test(source.color) ? source.color : isMetal ? "#41484d" : "#aeb8bd";
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        color: meshColor, roughness: 0.44, metalness: isMetal ? 0.62 : 0.2, side: THREE.DoubleSide
      }));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    }

    // Fitting sections are stored as a point, direction, radius and length.
    for (const fitting of document.fittings) {
      const sections = Array.isArray(fitting.sections) ? fitting.sections : [];
      for (const section of sections) {
        if (!isRecord(section) || !Array.isArray(section.p) || !Array.isArray(section.d)) continue;
        const p = section.p as number[], d = section.d as number[];
        const direction = new THREE.Vector3(n(d[0]), n(d[1]), n(d[2]));
        const length = n(section.len), radius = n(section.r, 2);
        if (direction.lengthSq() === 0 || length <= 0 || radius <= 0) continue;
        direction.normalize();
        const piece = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8),
          new THREE.MeshStandardMaterial({ color: "#d3d7d9", roughness: 0.42, metalness: 0.4 }));
        piece.position.set(n(p[0]), n(p[1]), n(p[2])).addScaledVector(direction, length / 2);
        piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
        piece.castShadow = true;
        root.add(piece);
      }
    }
    scene.add(root);

    const bounds = new THREE.Box3().setFromObject(root);
    const center = bounds.isEmpty() ? new THREE.Vector3(300, 350, 280) : bounds.getCenter(new THREE.Vector3());
    const size = bounds.isEmpty() ? new THREE.Vector3(600, 700, 560) : bounds.getSize(new THREE.Vector3());
    const largest = Math.max(size.x, size.y, size.z, 300);
    const grid = new THREE.GridHelper(Math.max(900, largest * 3), 48, "#465763", "#2b3b46");
    grid.position.set(center.x, bounds.isEmpty() ? 0 : bounds.min.y - 2, center.z);
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = largest * 0.28;
    controls.maxDistance = largest * 12;
    controls.target.copy(center);
    if (viewPreset === "front") {
      camera.position.set(center.x, center.y, center.z - largest * 2.5);
      camera.up.set(0, 1, 0);
    } else if (viewPreset === "top") {
      camera.position.set(center.x, center.y + largest * 2.5, center.z);
      camera.up.set(0, 0, -1);
    } else {
      camera.position.set(center.x + largest * 1.15, center.y + largest * 0.85, center.z - largest * 1.6);
      camera.up.set(0, 1, 0);
    }
    camera.lookAt(center);
    controls.update();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(panelPickables, false)[0];
      if (hit && typeof hit.object.userData.panelId === "string") onSelect(hit.object.userData.panelId);
    };
    renderer.domElement.addEventListener("pointerdown", down);
    const resize = () => {
      const width = host.clientWidth, height = host.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    let frame = 0;
    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", down);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [document, selectedPanelId, viewPreset, onSelect]);
  return <div className="cad-viewport" ref={hostRef} aria-label="Imported CAD model 3D viewport" />;
}
