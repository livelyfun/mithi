import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface GrassFieldProps {
  reducedMotion: boolean;
}

// Mirrors terrace rings in blender/scripts/12_vegetation.py (Blender Z-up -> glTF Y-up: x, z, -y)
const TERRACES: readonly [number, number, number, number][] = [
  [0.0, 0.0, 13.5, 0.6],
  [0.0, 0.8, 11.9, 1.2],
  [0.0, 2.2, 10.3, 1.8],
  [0.0, 3.4, 8.9, 2.4],
  [-0.3, 4.4, 7.6, 3.0],
  [-0.4, 5.2, 6.4, 3.6],
];

const KEEP_OUT: readonly [number, number, number][] = [
  [0.2, -7.8, 3.8],
  [7.0, 4.6, 4.7],
  [-6.4, 1.0, 4.35],
  [-5.0, 6.8, 3.55],
  [-5.2, -5.2, 2.05],
  [9.5, 4.8, 1.6],
];

const GRASS_COLORS = [
  new THREE.Color('#7FA66A'),
  new THREE.Color('#A8C686'),
  new THREE.Color('#649154'),
  new THREE.Color('#8FB36F'),
];

function groundZ(bx: number, by: number): number | null {
  for (let i = TERRACES.length - 1; i >= 0; i--) {
    const [cx, cy, r, zTop] = TERRACES[i];
    if (Math.hypot(bx - cx, by - cy) <= r - 0.35) {
      return zTop;
    }
  }
  return null;
}

function isClear(bx: number, by: number): boolean {
  for (const [kx, ky, kr] of KEEP_OUT) {
    if (Math.hypot(bx - kx, by - ky) < kr) return false;
  }
  return true;
}

export function GrassField({ reducedMotion }: GrassFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(0.065, 0.34, 3, 1);
    g.translate(0, 0.17, 0);
    return g;
  }, []);

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.92,
      metalness: 0.0,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float tipWeight = clamp(position.y / 0.34, 0.0, 1.0);
          float worldPhase = instanceMatrix[3].x * 0.65 + instanceMatrix[3].z * 0.55;
          transformed.x += sin(uTime * 2.1 + worldPhase) * 0.075 * tipWeight * tipWeight;
          transformed.z += cos(uTime * 1.6 + worldPhase * 1.3) * 0.045 * tipWeight * tipWeight;`
        );
    };
    mat.customProgramCacheKey = () => 'himalayan-grass-wind-v1';
    return mat;
  }, [uniforms]);

  const count = 780;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let placed = 0;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let attempt = 0; attempt < count * 6 && placed < count; attempt++) {
      const a = rand() * Math.PI * 2;
      const r = 1.8 + Math.sqrt(rand()) * 11.4;
      const bx = Math.cos(a) * r;
      const by = Math.sin(a) * r + 0.6;
      const gz = groundZ(bx, by);
      if (gz === null || !isClear(bx, by)) continue;

      // Convert Blender (bx, by, gz) -> glTF Y-up (bx, gz, -by)
      dummy.position.set(bx, gz - 0.02, -by);
      dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
      const s = 0.72 + rand() * 0.75;
      dummy.scale.set(s, s * (0.8 + rand() * 0.55), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);
      mesh.setColorAt(placed, GRASS_COLORS[placed % GRASS_COLORS.length]);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    if (!reducedMotion) {
      uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      receiveShadow
      frustumCulled={false}
    />
  );
}
