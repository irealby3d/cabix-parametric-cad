import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CabinetPart } from "@cabix/core";

interface CadViewportProps {
  parts: CabinetPart[];
  cabinetSize: { width: number; height: number; depth: number };
}

const partColors: Record<CabinetPart["kind"], string> = {
  side: "#c7a987",
  horizontal: "#d8bd98",
  back: "#8c7056",
  shelf: "#e0c49c",
};

export default function CadViewport({ parts, cabinetSize }: CadViewportProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b1524");

    const camera = new THREE.PerspectiveCamera(42, 1, 1, 12000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "cad-canvas";
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 180;
    controls.maxDistance = 6500;
    controls.target.set(
      cabinetSize.width / 2,
      cabinetSize.height / 2,
      cabinetSize.depth / 2,
    );

    scene.add(new THREE.HemisphereLight("#dbeafe", "#172235", 2.0));

    const keyLight = new THREE.DirectionalLight("#fff1d8", 3.0);
    keyLight.position.set(
      cabinetSize.width * 1.4,
      cabinetSize.height * 1.8,
      -cabinetSize.depth * 1.8,
    );
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#7dd3fc", 1.0);
    fillLight.position.set(-cabinetSize.width, cabinetSize.height, cabinetSize.depth * 2);
    scene.add(fillLight);

    const gridSize = Math.max(cabinetSize.width, cabinetSize.depth) * 3;
    const grid = new THREE.GridHelper(gridSize, 30, "#24415c", "#182b40");
    grid.position.set(cabinetSize.width / 2, -2, cabinetSize.depth / 2);
    scene.add(grid);

    for (const part of parts) {
      const geometry = new THREE.BoxGeometry(
        part.sizeMm.x,
        part.sizeMm.y,
        part.sizeMm.z,
      );
      const material = new THREE.MeshStandardMaterial({
        color: partColors[part.kind],
        roughness: 0.78,
        metalness: 0.02,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(
        part.positionMm.x + part.sizeMm.x / 2,
        part.positionMm.y + part.sizeMm.y / 2,
        part.positionMm.z + part.sizeMm.z / 2,
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);

      const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({ color: "#37475a", transparent: true, opacity: 0.9 }),
      );
      outline.position.copy(mesh.position);
      scene.add(outline);
    }

    const largestDimension = Math.max(
      cabinetSize.width,
      cabinetSize.height,
      cabinetSize.depth,
    );
    const center = new THREE.Vector3(
      cabinetSize.width / 2,
      cabinetSize.height / 2,
      cabinetSize.depth / 2,
    );
    camera.position.set(
      center.x + largestDimension * 1.25,
      center.y + largestDimension * 0.8,
      center.z - largestDimension * 1.7,
    );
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

    let frameId = 0;
    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          for (const material of materials) material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [parts, cabinetSize]);

  return <div className="cad-viewport" ref={hostRef} aria-label="3D cabinet preview" />;
}
