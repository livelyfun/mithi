import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_CAMERA_STOPS, type CameraStop, type StationId } from '../lib/cameraPath';
import { findById, getInteractionLabel } from '../lib/stationMap';
import { JOURNEY_SLIDES, PROFILE_INFO, PROJECTS, SKILL_GROUPS } from '../data/portfolioData';
import type { ProjectItem } from '../data/types';
import { createFlagMaterial } from './materials/flagMaterial';
import { createWaterMaterial } from './materials/waterMaterial';
import { createGlowMaterial } from './materials/glowMaterial';

export interface IslandActions {
  onHoverLabel: (label: string | null) => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectSkill: (skillId: string) => void;
  onSelectJourney: (journeyId: string) => void;
  onNavigateSection: (section: StationId) => void;
}

interface IslandProps extends IslandActions {
  nightFactorRef: MutableRefObject<number>;
  reducedMotion: boolean;
  onStopsLoaded?: (stops: readonly CameraStop[]) => void;
}

interface AnimEntry {
  obj: THREE.Object3D;
  kind: 'wheel' | 'prayerWheel' | 'cloud' | 'floatRock';
  baseY: number;
  baseX: number;
  phase: number;
  itemId?: string;
}

export function Island({
  nightFactorRef,
  reducedMotion,
  onStopsLoaded,
  onHoverLabel,
  onSelectProject,
  onSelectSkill,
  onSelectJourney,
  onNavigateSection,
}: IslandProps) {
  const { scene } = useGLTF('/models/himalayan-terrace.glb', '/draco/');
  const hoveredIdRef = useRef<string | null>(null);
  const animsRef = useRef<AnimEntry[]>([]);
  const benchBaseYRef = useRef<Map<string, number>>(new Map());

  const materials = useMemo(() => {
    const vertexMat = new THREE.MeshStandardMaterial({
      name: 'M_Vertex',
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    });
    const flagHandle = createFlagMaterial();
    const waterHandle = createWaterMaterial();
    const glowHandle = createGlowMaterial();
    return { vertexMat, flagHandle, waterHandle, glowHandle };
  }, []);

  useEffect(() => {
    return () => {
      materials.vertexMat.dispose();
      materials.flagHandle.dispose();
      materials.waterHandle.dispose();
      materials.glowHandle.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [materials]);

  useLayoutEffect(() => {
    const anims: AnimEntry[] = [];
    const benchMap = new Map<string, number>();
    const stopsByIdx = new Map<number, Partial<CameraStop>>();
    let phaseCounter = 0;

    scene.updateMatrixWorld(true);
    scene.traverse((obj) => {
      // Collect camera stops/looks from GLB nodes if exported
      const stopMatch = /^CAM_Stop_(\d+)$/.exec(obj.name);
      if (stopMatch) {
        const idx = Number(stopMatch[1]);
        const pos = new THREE.Vector3();
        obj.getWorldPosition(pos);
        const cur = stopsByIdx.get(idx) ?? {};
        cur.position = [pos.x, pos.y, pos.z];
        if (typeof obj.userData.fov === 'number') cur.fov = obj.userData.fov;
        if (typeof obj.userData.dwell === 'number') cur.dwell = obj.userData.dwell;
        if (typeof obj.userData.section === 'string') cur.section = obj.userData.section as StationId;
        stopsByIdx.set(idx, cur);
      }
      const lookMatch = /^CAM_Look_(\d+)$/.exec(obj.name);
      if (lookMatch) {
        const idx = Number(lookMatch[1]);
        const pos = new THREE.Vector3();
        obj.getWorldPosition(pos);
        const cur = stopsByIdx.get(idx) ?? {};
        cur.look = [pos.x, pos.y, pos.z];
        stopsByIdx.set(idx, cur);
      }

      const role = obj.userData.role as string | undefined;
      if (role === 'wheel') {
        anims.push({ obj, kind: 'wheel', baseY: obj.position.y, baseX: obj.position.x, phase: 0 });
      } else if (role === 'prayerWheel') {
        anims.push({
          obj,
          kind: 'prayerWheel',
          baseY: obj.position.y,
          baseX: obj.position.x,
          phase: phaseCounter++ * 0.7,
          itemId: obj.userData.itemId as string | undefined,
        });
      } else if (role === 'cloud') {
        anims.push({
          obj,
          kind: 'cloud',
          baseY: obj.position.y,
          baseX: obj.position.x,
          phase: phaseCounter++ * 1.3,
        });
      } else if (role === 'floatRock') {
        anims.push({
          obj,
          kind: 'floatRock',
          baseY: obj.position.y,
          baseX: obj.position.x,
          phase: phaseCounter++ * 1.9,
        });
      }

      if ((role === 'workbench' || role === 'projectProp') && obj.userData.itemId) {
        benchMap.set(obj.uuid, obj.position.y);
      }

      if (obj instanceof THREE.Mesh) {
        const matName = (Array.isArray(obj.material) ? obj.material[0]?.name : obj.material?.name) || '';
        if (matName.startsWith('M_Glow')) obj.material = materials.glowHandle.material;
        else if (matName.startsWith('M_Water')) obj.material = materials.waterHandle.material;
        else if (matName.startsWith('M_Flag')) obj.material = materials.flagHandle.material;
        else obj.material = materials.vertexMat;

        const isBackdrop = obj.name.startsWith('Mtn_');
        obj.castShadow = role !== 'cloud' && !isBackdrop;
        obj.receiveShadow = role !== 'cloud';
      }
    });

    animsRef.current = anims;
    benchBaseYRef.current = benchMap;

    if (onStopsLoaded && stopsByIdx.size >= DEFAULT_CAMERA_STOPS.length) {
      const merged = DEFAULT_CAMERA_STOPS.map((fallback, idx) => {
        const found = stopsByIdx.get(idx);
        if (found?.position && found?.look) {
          return {
            ...fallback,
            position: found.position,
            look: found.look,
            fov: found.fov ?? fallback.fov,
            dwell: found.dwell ?? fallback.dwell,
            section: found.section ?? fallback.section,
          };
        }
        return fallback;
      });
      onStopsLoaded(merged);
    }
  }, [scene, materials, onStopsLoaded]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    materials.glowHandle.setNightFactor(nightFactorRef.current);

    if (reducedMotion) return;
    materials.flagHandle.uniforms.uTime.value = t;
    materials.waterHandle.uniforms.uTime.value = t;

    for (const a of animsRef.current) {
      if (a.kind === 'wheel') {
        a.obj.rotation.x += dt * 0.65;
      } else if (a.kind === 'prayerWheel') {
        const isHovered = a.itemId && hoveredIdRef.current === `skill:${a.itemId}`;
        a.obj.rotation.y += dt * (isHovered ? 4.2 : 0.35);
      } else if (a.kind === 'cloud') {
        a.obj.position.x = a.baseX + Math.sin(t * 0.14 + a.phase) * 1.4;
        a.obj.position.y = a.baseY + Math.cos(t * 0.22 + a.phase) * 0.22;
      } else if (a.kind === 'floatRock') {
        a.obj.position.y = a.baseY + Math.sin(t * 0.55 + a.phase) * 0.28;
      }
    }
  });

  const findTaggedAncestor = (obj: THREE.Object3D | null): THREE.Object3D | null => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const r = cur.userData?.role as string | undefined;
      if (
        r === 'workbench' ||
        r === 'projectProp' ||
        r === 'prayerWheel' ||
        r === 'chorten' ||
        r === 'mailbox' ||
        r === 'parcelCV' ||
        r === 'noticeBoard' ||
        r === 'menuBoard' ||
        (r === 'flag' && cur.userData?.itemId === 'summit-flag')
      ) {
        return cur;
      }
      cur = cur.parent;
    }
    return null;
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const target = findTaggedAncestor(e.object);
    if (!target) {
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        document.body.style.cursor = 'auto';
        onHoverLabel(null);
      }
      return;
    }
    e.stopPropagation();
    const role = target.userData.role as string;
    const itemId = target.userData.itemId as string | undefined;
    document.body.style.cursor = 'pointer';

    if ((role === 'workbench' || role === 'projectProp') && itemId) {
      const proj = findById(PROJECTS, itemId);
      hoveredIdRef.current = `project:${itemId}`;
      onHoverLabel(proj ? `${proj.title} — click to inspect` : null);
    } else if (role === 'prayerWheel' && itemId) {
      const skill = findById(SKILL_GROUPS, itemId);
      hoveredIdRef.current = `skill:${itemId}`;
      onHoverLabel(skill ? `${skill.title}: ${skill.items.slice(0, 3).join(', ')}` : null);
    } else if (role === 'chorten' && itemId) {
      const j = findById(JOURNEY_SLIDES, itemId);
      hoveredIdRef.current = `journey:${itemId}`;
      onHoverLabel(j ? j.title : null);
    } else {
      hoveredIdRef.current = role;
      onHoverLabel(getInteractionLabel(role, itemId));
    }
  };

  const handlePointerOut = () => {
    hoveredIdRef.current = null;
    document.body.style.cursor = 'auto';
    onHoverLabel(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    const target = findTaggedAncestor(e.object);
    if (!target) return;
    e.stopPropagation();
    const role = target.userData.role as string;
    const itemId = target.userData.itemId as string | undefined;

    if ((role === 'workbench' || role === 'projectProp') && itemId) {
      const proj = findById(PROJECTS, itemId);
      if (proj) onSelectProject(proj);
    } else if (role === 'prayerWheel' && itemId) {
      onSelectSkill(itemId);
      onNavigateSection('skills');
    } else if (role === 'chorten' && itemId) {
      onSelectJourney(itemId);
      onNavigateSection('journey');
    } else if (role === 'menuBoard') {
      onNavigateSection('about');
    } else if (role === 'mailbox' || role === 'noticeBoard') {
      onNavigateSection('contact');
    } else if (role === 'parcelCV') {
      const a = document.createElement('a');
      a.href = PROFILE_INFO.cvPath;
      a.download = 'Mithlesh_Kumar_Das_CV.pdf';
      a.click();
    } else if (role === 'flag' && itemId === 'summit-flag') {
      window.location.href = `mailto:${PROFILE_INFO.email}`;
    }
  };

  return (
    <primitive
      object={scene}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
}

useGLTF.preload('/models/himalayan-terrace.glb', '/draco/');
