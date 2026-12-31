import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface GrassFieldProps {
  reducedMotion: boolean;
}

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

const CLUMP_TINTS = [
  new THREE.Color('#8BA862'),
  new THREE.Color('#9DB96E'),
  new THREE.Color('#6F8F4D'),
  new THREE.Color('#A8BA6D'),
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

/**
 * Builds a single-mesh organic 5-blade curved grass clump with dark root-to-sunlit-tip vertex shading.
 */
function buildGrassClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const rootCol = new THREE.Color('#233818');
  const midCol = new THREE.Color('#4B6B2F');
  const tipCol = new THREE.Color('#9AB55D');
  const tmpCol = new THREE.Color();

  const blades = 5;
  const segs = 3;
  let vertOffset = 0;

  for (let b = 0; b < blades; b++) {
    const yaw = (b / blades) * Math.PI * 2 + (b % 2) * 0.35;
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);
    const sx = -dz;
    const sz = dx;
    const height = 0.28 + (b % 3) * 0.085;
    const arch = 0.14 + (b % 2) * 0.06;
    const baseWidth = 0.042;
    const radOff = 0.035;

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const w = baseWidth * (1 - t * 0.92);
      const y = height * t;
      const out = radOff + arch * t * t;
      const cx = dx * out;
      const cz = dz * out;

      if (t < 0.5) tmpCol.lerpColors(rootCol, midCol, t * 2);
      else tmpCol.lerpColors(midCol, tipCol, (t - 0.5) * 2);

      // Left & right vertex of blade ribbon
      positions.push(cx - sx * w, y, cz - sz * w);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      uvs.push(0, t);

      positions.push(cx + sx * w, y, cz + sz * w);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      uvs.push(1, t);
    }

    for (let s = 0; s < segs; s++) {
      const i0 = vertOffset + s * 2;
      indices.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
    }
    vertOffset += (segs + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function GrassField({ reducedMotion }: GrassFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const geometry = useMemo(() => buildGrassClumpGeometry(), []);

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float tipWeight = uv.y;
          float worldPhase = instanceMatrix[3].x * 0.65 + instanceMatrix[3].z * 0.55;
          transformed.x += sin(uTime * 2.1 + worldPhase) * 0.095 * tipWeight * tipWeight;
          transformed.z += cos(uTime * 1.65 + worldPhase * 1.3) * 0.055 * tipWeight * tipWeight;`
        );
    };
    mat.customProgramCacheKey = () => 'himalayan-grass-clumps-v2';
    return mat;
  }, [uniforms]);

  const count = 1100;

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
      const r = 1.6 + Math.sqrt(rand()) * 11.6;
      const bx = Math.cos(a) * r;
      const by = Math.sin(a) * r + 0.6;
      const gz = groundZ(bx, by);
      if (gz === null || !isClear(bx, by)) continue;

      dummy.position.set(bx, gz - 0.03, -by);
      dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
      const s = 0.72 + rand() * 0.85;
      dummy.scale.set(s, s * (0.75 + rand() * 0.6), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);
      mesh.setColorAt(placed, CLUMP_TINTS[placed % CLUMP_TINTS.length]);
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
