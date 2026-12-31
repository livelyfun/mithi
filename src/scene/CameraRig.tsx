import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mapProgressWithDwell, type CameraStop } from '../lib/cameraPath';

interface CameraRigProps {
  stops: readonly CameraStop[];
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  onActiveStationChange: (index: number) => void;
}

export function CameraRig({
  stops,
  progressRef,
  reducedMotion,
  onActiveStationChange,
}: CameraRigProps) {
  const { camera } = useThree();
  const currentPos = useRef(new THREE.Vector3(...stops[0].position));
  const currentLook = useRef(new THREE.Vector3(...stops[0].look));
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const lastIndexRef = useRef(-1);

  const { posCurve, lookCurve } = useMemo(() => {
    const posPts = stops.map((s) => new THREE.Vector3(...s.position));
    const lookPts = stops.map((s) => new THREE.Vector3(...s.look));
    return {
      posCurve: new THREE.CatmullRomCurve3(posPts, false, 'catmullrom', 0.45),
      lookCurve: new THREE.CatmullRomCurve3(lookPts, false, 'catmullrom', 0.45),
    };
  }, [stops]);

  useFrame(({ pointer }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { t, index } = mapProgressWithDwell(progressRef.current, stops);
    if (index !== lastIndexRef.current) {
      lastIndexRef.current = index;
      onActiveStationChange(index);
    }

    posCurve.getPoint(t, desiredPos);
    lookCurve.getPoint(t, desiredLook);

    if (!reducedMotion) {
      desiredPos.x += pointer.x * 1.1;
      desiredPos.y += pointer.y * 0.65;
    }

    const alpha = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    currentPos.current.lerp(desiredPos, alpha);
    currentLook.current.lerp(desiredLook, alpha);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}
