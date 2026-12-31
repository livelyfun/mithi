import * as THREE from 'three';

export interface WaterMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: { uTime: { value: number } };
  dispose: () => void;
}

export function createWaterMaterial(): WaterMaterialHandle {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({
    name: 'M_Water',
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.08,
    emissive: new THREE.Color('#2D7A91'),
    emissiveIntensity: 0.18,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ripple = sin(uTime * 3.0 + position.x * 1.7 + position.z * 1.3 + position.y * 2.1) * 0.025;
        transformed.y += ripple;`
      );
  };
  material.customProgramCacheKey = () => 'himalayan-water-ripple-v1';

  return {
    material,
    uniforms,
    dispose: () => material.dispose(),
  };
}
