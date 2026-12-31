import * as THREE from 'three';

export interface GlowMaterialHandle {
  material: THREE.MeshStandardMaterial;
  setNightFactor: (factor: number) => void;
  dispose: () => void;
}

export function createGlowMaterial(): GlowMaterialHandle {
  const material = new THREE.MeshStandardMaterial({
    name: 'M_Glow',
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.0,
    emissive: new THREE.Color('#FFC067'),
    emissiveIntensity: 0.65,
    toneMapped: false,
  });

  return {
    material,
    setNightFactor: (factor: number) => {
      // Values above 1.05 trigger selective mipmap bloom cleanly at night
      material.emissiveIntensity = THREE.MathUtils.lerp(0.65, 2.8, factor);
    },
    dispose: () => material.dispose(),
  };
}
