import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CabinetPart } from "@cabix/core";

type ViewPreset = "iso" | "front" | "top";
interface Props {
  parts: CabinetPart[];
  cabinetSize: { width: number; height: number; depth: number };
  viewPreset?: ViewPreset;
  finishColor?: string;
  selectedPartId?: string | null;
}

export default function CadViewport({ parts, cabinetSize, viewPreset = "iso", finishColor = "#c7a77f", selectedPartId = null }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#17232c");
    const camera = new THREE.PerspectiveCamera(42, 1, 1, 12000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "cad-canvas";
    host.appendChild(renderer.domElement);

    const center = new THREE.Vector3(cabinetSize.width / 2, cabinetSize.height / 2, cabinetSize.depth / 2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 180;
    controls.maxDistance = 6500;
    controls.enablePan = true;
    controls.target.copy(center);

    scene.add(new THREE.HemisphereLight("#e5edf5", "#202b38", 2.15));
    const key = new THREE.DirectionalLight("#fff0d7", 3.1);
    key.position.set(cabinetSize.width * 1.4, cabinetSize.height * 1.8, -cabinetSize.depth * 1.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const fill = new THREE.DirectionalLight("#9bc9df", 1.15);
    fill.position.set(-cabinetSize.width, cabinetSize.height, cabinetSize.depth * 2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight("#f5f8ff", 0.75);
    rim.position.set(cabinetSize.width * 1.8, cabinetSize.height * 0.5, cabinetSize.depth);
    scene.add(rim);

    const gridSize = Math.max(cabinetSize.width, cabinetSize.depth) * 3;
    const grid = new THREE.GridHelper(gridSize, 36, "#465763", "#2b3b46");
    grid.position.set(cabinetSize.width / 2, -2, cabinetSize.depth / 2);
    scene.add(grid);

    const base = new THREE.Color(finishColor);
    for (const part of parts) {
      const geometry = new THREE.BoxGeometry(part.sizeMm.x, part.sizeMm.y, part.sizeMm.z);
      const selected = part.id === selectedPartId;
      const color = part.kind === "back" ? base.clone().multiplyScalar(0.58) : base.clone().multiplyScalar(part.kind === "shelf" ? 1.06 : 0.94);
      const material = new THREE.MeshStandardMaterial({
        color, roughness: 0.74, metalness: 0.015,
        emissive: selected ? new THREE.Color("#0c6d92") : new THREE.Color("#000000"),
        emissiveIntensity: selected ? 0.28 : 0,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(part.positionMm.x + part.sizeMm.x / 2, part.positionMm.y + part.sizeMm.y / 2, part.positionMm.z + part.sizeMm.z / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: selected ? "#58d5f4" : "#384a59", transparent: true, opacity: selected ? 1 : 0.82 }));
      edge.position.copy(mesh.position);
      scene.add(edge);
    }

    const largest = Math.max(cabinetSize.width, cabinetSize.height, cabinetSize.depth);
    if (viewPreset === "front") {
      camera.position.set(center.x, center.y, center.z - largest * 2.5);
      camera.up.set(0, 1, 0);
    } else if (viewPreset === "top") {
      camera.position.set(center.x, center.y + largest * 2.5, center.z);
      camera.up.set(0, 0, -1);
    } else {
      camera.position.set(center.x + largest * 1.25, center.y + largest * 0.8, center.z - largest * 1.7);
      camera.up.set(0, 1, 0);
    }
    camera.lookAt(center);
    controls.target.copy(center);
    controls.update();

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (width <= 0 || height <= 0) return;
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
  }, [parts, cabinetSize, viewPreset, finishColor, selectedPartId]);

  return <div className="cad-viewport" ref={hostRef} aria-label="Interactive 3D cabinet editor" />;
}
