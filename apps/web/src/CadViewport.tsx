import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CabinetPart } from "@cabix/core";
type ViewPreset = "iso" | "front" | "top";
interface ModulePlacement { id: string; name: string; x: number; z: number; }
interface Props {
  parts: CabinetPart[]; modules: ModulePlacement[];
  cabinetSize: { width: number; height: number; depth: number };
  viewPreset?: ViewPreset; finishColor?: string; selectedPartId?: string | null;
  onModuleMove?: (id: string, x: number, z: number) => void;
}
export default function CadViewport({ parts, modules, cabinetSize, viewPreset="iso", finishColor="#c7a77f", selectedPartId=null, onModuleMove }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host=hostRef.current; if(!host)return;
    const scene=new THREE.Scene(); scene.background=new THREE.Color("#17232c");
    const camera=new THREE.PerspectiveCamera(42,1,1,20000);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.1; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.domElement.className="cad-canvas"; host.appendChild(renderer.domElement);
    const center=new THREE.Vector3(cabinetSize.width/2,cabinetSize.height/2,cabinetSize.depth/2);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.enableDamping=true; controls.dampingFactor=.075; controls.minDistance=180; controls.maxDistance=12000;
    controls.enablePan=true; controls.target.copy(center);
    scene.add(new THREE.HemisphereLight("#e5edf5","#202b38",2.15));
    const key=new THREE.DirectionalLight("#fff0d7",3.1);
    key.position.set(cabinetSize.width*1.4,cabinetSize.height*1.8,-cabinetSize.depth*1.8);
    key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key);
    const fill=new THREE.DirectionalLight("#9bc9df",1.15);
    fill.position.set(-cabinetSize.width,cabinetSize.height,cabinetSize.depth*2); scene.add(fill);
    const rim=new THREE.DirectionalLight("#f5f8ff",.75);
    rim.position.set(cabinetSize.width*1.8,cabinetSize.height*.5,cabinetSize.depth); scene.add(rim);
    const grid=new THREE.GridHelper(Math.max(cabinetSize.width,cabinetSize.depth)*3,48,"#465763","#2b3b46");
    grid.position.set(cabinetSize.width/2,-2,cabinetSize.depth/2); scene.add(grid);
    const base=new THREE.Color(finishColor);
    const groups=new Map<string,THREE.Group>(); const pickables:THREE.Object3D[]=[];
    for(const module of modules){
      const group=new THREE.Group(); group.position.set(module.x,0,module.z); group.userData.moduleId=module.id;
      for(const part of parts){
        const geometry=new THREE.BoxGeometry(part.sizeMm.x,part.sizeMm.y,part.sizeMm.z);
        const selected=selectedPartId===module.id+":"+part.id;
        const color=part.kind==="back"?base.clone().multiplyScalar(.58):base.clone().multiplyScalar(part.kind==="shelf"?1.06:.94);
        const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
          color,roughness:.74,metalness:.015,
          emissive:selected?new THREE.Color("#0c6d92"):new THREE.Color("#000000"),
          emissiveIntensity:selected?.28:0
        }));
        mesh.position.set(part.positionMm.x+part.sizeMm.x/2,part.positionMm.y+part.sizeMm.y/2,part.positionMm.z+part.sizeMm.z/2);
        mesh.castShadow=true; mesh.receiveShadow=true; mesh.userData.moduleId=module.id;
        group.add(mesh); pickables.push(mesh);
        const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({
          color:selected?"#58d5f4":"#384a59",transparent:true,opacity:selected?1:.82
        }));
        edge.position.copy(mesh.position); group.add(edge);
      }
      scene.add(group); groups.set(module.id,group);
    }
    const largest=Math.max(cabinetSize.width,cabinetSize.height,cabinetSize.depth);
    if(viewPreset==="front"){camera.position.set(center.x,center.y,center.z-largest*2.5);camera.up.set(0,1,0);}
    else if(viewPreset==="top"){camera.position.set(center.x,center.y+largest*2.5,center.z);camera.up.set(0,0,-1);}
    else{camera.position.set(center.x+largest*1.15,center.y+largest*.85,center.z-largest*1.6);camera.up.set(0,1,0);}
    camera.lookAt(center); controls.target.copy(center); controls.update();

    const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
    const ground=new THREE.Plane(new THREE.Vector3(0,1,0),0), hit=new THREE.Vector3();
    let drag:{id:string;group:THREE.Group;startX:number;startZ:number;origin:THREE.Vector3}|null=null;
    const setPointer=(event:PointerEvent)=>{
      const rect=renderer.domElement.getBoundingClientRect();
      pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
      pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(pointer,camera);
    };
    const down=(event:PointerEvent)=>{
      if(event.button!==0)return; setPointer(event);
      const found=raycaster.intersectObjects(pickables,false)[0]; if(!found)return;
      const id=found.object.userData.moduleId as string, group=groups.get(id);
      if(!group||!raycaster.ray.intersectPlane(ground,hit))return;
      drag={id,group,startX:group.position.x,startZ:group.position.z,origin:hit.clone()};
      controls.enabled=false; renderer.domElement.style.cursor="grabbing";
      renderer.domElement.setPointerCapture(event.pointerId); event.preventDefault();
    };
    const move=(event:PointerEvent)=>{
      setPointer(event);
      if(!drag){renderer.domElement.style.cursor=raycaster.intersectObjects(pickables,false).length?"grab":"default";return;}
      if(!raycaster.ray.intersectPlane(ground,hit))return;
      drag.group.position.x=Math.max(0,drag.startX+hit.x-drag.origin.x);
      drag.group.position.z=Math.max(0,drag.startZ+hit.z-drag.origin.z);
    };
    const up=(event:PointerEvent)=>{
      if(!drag)return; const current=drag; drag=null; controls.enabled=true;
      renderer.domElement.style.cursor="grab";
      if(renderer.domElement.hasPointerCapture(event.pointerId))renderer.domElement.releasePointerCapture(event.pointerId);
      onModuleMove?.(current.id,current.group.position.x,current.group.position.z);
    };
    renderer.domElement.addEventListener("pointerdown",down);
    renderer.domElement.addEventListener("pointermove",move);
    renderer.domElement.addEventListener("pointerup",up);
    renderer.domElement.addEventListener("pointercancel",up);
    const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(w<=0||h<=0)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    let frame=0; const animate=()=>{frame=window.requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}; animate();
    return ()=>{
      window.cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
      renderer.domElement.removeEventListener("pointerdown",down);
      renderer.domElement.removeEventListener("pointermove",move);
      renderer.domElement.removeEventListener("pointerup",up);
      renderer.domElement.removeEventListener("pointercancel",up);
      scene.traverse(object=>{
        if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments){
          object.geometry.dispose(); const materials=Array.isArray(object.material)?object.material:[object.material];
          materials.forEach(material=>material.dispose());
        }
      });
      renderer.dispose();renderer.domElement.remove();
    };
  },[parts,modules,cabinetSize,viewPreset,finishColor,selectedPartId,onModuleMove]);
  return <div className="cad-viewport" ref={hostRef} aria-label="Drag cabinet modules to arrange the kitchen assembly" />;
}
