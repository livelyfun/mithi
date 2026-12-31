import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_CAMERA_STOPS, type CameraStop, type StationId } from '../lib/cameraPath';
import { findById, getInteractionLabel } from '../lib/stationMap';
import { JOURNEY_SLIDES, PROFILE_INFO, PROJECTS, SKILL_GROUPS } from '../data/portfolioData';
import type { ProjectItem } from '../data/types';
import { createTactileVertexMaterial } from './materials/tactileVertexMaterial';
import { createFlagMaterial } from './materials/flagMaterial';
import { createWaterMaterial } from './materials/waterMaterial';
import { createGlowMaterial } from './materials/glowMaterial';

export interface IslandActions {
  onHoverLabel: (label: string | null) => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectSkill: (skillId: string) => void;
  onSelectJourney: (journeyId: string) => void;
  onNavigateSection: (section: StationId) => void;
  onChime?: () => void;
  onDing?: () => void;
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
  vel: number;
  itemId?: string;
}

interface PropLiftEntry {
  obj: THREE.Object3D;
  baseY: number;
  baseRotY: number;
  itemId: string;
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
  onChime,
  onDing,
}: IslandProps) {
  const { scene } = useGLTF('/models/himalayan-terrace.glb', '/draco/');
  const hoveredIdRef = useRef<string | null>(null);
  const animsRef = useRef<AnimEntry[]>([]);
  const propLiftsRef = useRef<PropLiftEntry[]>([]);
  const windBoostRef = useRef(0);
  const flagTimeRef = useRef(0);

  const materials = useMemo(() => {
    const vertexHandle = createTactileVertexMaterial();
    const flagHandle = createFlagMaterial();
    const waterHandle = createWaterMaterial();
    const glowHandle = createGlowMaterial();
    return { vertexHandle, flagHandle, waterHandle, glowHandle };
  }, []);

  useEffect(() => {
    return () => {
      materials.vertexHandle.dispose();
      materials.flagHandle.dispose();
      materials.waterHandle.dispose();
      materials.glowHandle.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [materials]);

  useLayoutEffect(() => {
    const anims: AnimEntry[] = [];
    const propLifts: PropLiftEntry[] = [];
    const stopsByIdx = new Map<number, Partial<CameraStop>>();
    let phaseCounter = 0;

    scene.updateMatrixWorld(true);
    scene.traverse((obj) => {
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
        anims.push({ obj, kind: 'wheel', baseY: obj.position.y, baseX: obj.position.x, phase: 0, vel: 0.72 });
      } else if (role === 'prayerWheel') {
        anims.push({
          obj,
          kind: 'prayerWheel',
          baseY: obj.position.y,
          baseX: obj.position.x,
          phase: phaseCounter++ * 0.7,
          vel: 0.35,
          itemId: obj.userData.itemId as string | undefined,
        });
      } else if (role === 'cloud') {
        anims.push({
          obj,
          kind: 'cloud',
          baseY: obj.position.y,
          baseX: obj.position.x,
          phase: phaseCounter++ * 1.3,
          vel: 0,
        });
      } else if (role === 'floatRock') {
        anims.push({
          obj,
          kind: 'floatRock',
          baseY: obj.position.y,
          baseX: obj.position.x,
          phase: phaseCounter++ * 1.9,
          vel: 0,
        });
      }

      if (role === 'projectProp' && typeof obj.userData.itemId === 'string') {
        propLifts.push({
          obj,
          baseY: obj.position.y,
          baseRotY: obj.rotation.y,
          itemId: obj.userData.itemId,
        });
      }

      if (obj instanceof THREE.Mesh) {
        if (role === 'cloud') {
          obj.visible = false;
          return;
        }
        const matName = (Array.isArray(obj.material) ? obj.material[0]?.name : obj.material?.name) || '';
        if (matName.startsWith('M_Glow')) obj.material = materials.glowHandle.material;
        else if (matName.startsWith('M_Water')) obj.material = materials.waterHandle.material;
        else if (matName.startsWith('M_Flag')) obj.material = materials.flagHandle.material;
        else obj.material = materials.vertexHandle.material;

        const isBackdrop = obj.name.startsWith('Mtn_');
        obj.castShadow = !isBackdrop;
        obj.receiveShadow = true;
      }
    });

    animsRef.current = anims;
    propLiftsRef.current = propLifts;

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

    // Flag wind speed with click-triggered gust burst decay
    windBoostRef.current = Math.max(0, windBoostRef.current - dt * 1.4);
    flagTimeRef.current += dt * (1.0 + windBoostRef.current * 2.8);
    materials.flagHandle.uniforms.uTime.value = flagTimeRef.current;
    materials.waterHandle.update(t);

    for (const a of animsRef.current) {
      if (a.kind === 'wheel') {
        a.obj.rotation.x += dt * a.vel;
      } else if (a.kind === 'prayerWheel') {
        const isHovered = a.itemId && hoveredIdRef.current === `skill:${a.itemId}`;
        if (isHovered) {
          a.vel = THREE.MathUtils.lerp(a.vel, 5.2, 1 - Math.exp(-dt * 4.5));
        } else {
          a.vel = THREE.MathUtils.lerp(a.vel, 0.35, 1 - Math.exp(-dt * 1.1));
        }
        a.obj.rotation.y += dt * a.vel;
      } else if (a.kind === 'cloud') {
        a.obj.position.x = a.baseX + Math.sin(t * 0.14 + a.phase) * 1.4;
        a.obj.position.y = a.baseY + Math.cos(t * 0.22 + a.phase) * 0.22;
      } else if (a.kind === 'floatRock') {
        a.obj.position.y = a.baseY + Math.sin(t * 0.55 + a.phase) * 0.28;
      }
    }

    // Smooth hover lift & turntable rotation on miniature project props
    for (const p of propLiftsRef.current) {
      const hovered = hoveredIdRef.current === `project:${p.itemId}`;
      const targetY = hovered ? p.baseY + 0.22 : p.baseY;
      p.obj.position.y = THREE.MathUtils.lerp(p.obj.position.y, targetY, 1 - Math.exp(-dt * 9.0));
      if (hovered) {
        p.obj.rotation.y += dt * 1.4;
      } else {
        p.obj.rotation.y = THREE.MathUtils.lerp(p.obj.rotation.y, p.baseRotY, 1 - Math.exp(-dt * 5.0));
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

  const boostPrayerWheel = (skillId: string) => {
    for (const a of animsRef.current) {
      if (a.kind === 'prayerWheel' && a.itemId === skillId) {
        a.vel = Math.min(a.vel + 6.5, 11.0);
      }
    }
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
      const key = `skill:${itemId}`;
      if (hoveredIdRef.current !== key) {
        boostPrayerWheel(itemId);
        onChime?.();
      }
      hoveredIdRef.current = key;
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
      if (proj) {
        onChime?.();
        onSelectProject(proj);
      }
    } else if (role === 'prayerWheel' && itemId) {
      boostPrayerWheel(itemId);
      onChime?.();
      onSelectSkill(itemId);
      onNavigateSection('skills');
    } else if (role === 'chorten' && itemId) {
      onDing?.();
      onSelectJourney(itemId);
      onNavigateSection('journey');
    } else if (role === 'menuBoard') {
      onNavigateSection('about');
    } else if (role === 'mailbox' || role === 'noticeBoard') {
      onDing?.();
      onNavigateSection('contact');
    } else if (role === 'parcelCV') {
      onDing?.();
      const a = document.createElement('a');
      a.href = PROFILE_INFO.cvPath;
      a.download = 'Mithlesh_Kumar_Das_CV.pdf';
      a.click();
    } else if (role === 'flag' && itemId === 'summit-flag') {
      windBoostRef.current = 2.6;
      onDing?.();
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
