import * as THREE from 'three';

export interface FlagMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: { uTime: { value: number } };
  dispose: () => void;
}

export function createFlagMaterial(): FlagMaterialHandle {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({
    name: 'M_Flag',
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float swayW = uv.y;
        float wave = sin(uTime * 2.4 + position.x * 2.2 + uv.x * 9.0) * 0.065;
        float flutter = cos(uTime * 1.8 + position.z * 2.0 + uv.x * 6.5) * 0.04;
        transformed.x += wave * swayW;
        transformed.z += flutter * swayW;`
      );
  };
  material.customProgramCacheKey = () => 'himalayan-flag-sway-v1';

  return {
    material,
    uniforms,
    dispose: () => material.dispose(),
  };
}
