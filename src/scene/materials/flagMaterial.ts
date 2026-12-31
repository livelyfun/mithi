import * as THREE from 'three';

export interface FlagMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: { uTime: { value: number } };
  dispose: () => void;
}

function createLungtaClothTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F5F2EB';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let i = 0; i < size; i += 4) {
    ctx.fillRect(0, i, size, 1);
    ctx.fillRect(i, 0, 1, size);
  }

  ctx.strokeStyle = 'rgba(30,26,22,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  ctx.fillStyle = 'rgba(30,26,22,0.24)';
  for (let y = 26; y <= size - 26; y += 12) {
    for (let x = 22; x < size - 28; x += 14) {
      const w = 6 + ((x * 7 + y * 3) % 6);
      ctx.fillRect(x, y, w, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createFlagMaterial(): FlagMaterialHandle {
  const uniforms = { uTime: { value: 0 } };
  const map = createLungtaClothTexture();

  const material = new THREE.MeshStandardMaterial({
    name: 'M_Flag',
    vertexColors: true,
    map,
    roughness: 0.92,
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
  material.customProgramCacheKey = () => 'himalayan-flag-cloth-v2';

  return {
    material,
    uniforms,
    dispose: () => {
      map.dispose();
      material.dispose();
    },
  };
}
