import * as THREE from 'three';

export interface WaterMaterialHandle {
  material: THREE.MeshPhysicalMaterial;
  uniforms: { uTime: { value: number } };
  update: (time: number) => void;
  dispose: () => void;
}

function createWaterNormalMap(): THREE.CanvasTexture {
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      h[y * size + x] =
        Math.sin(u * 2 + v * 3) * 0.35 +
        Math.cos(u * 5 - v * 2) * 0.25 +
        Math.sin(u * 3 - v * 6) * 0.2 +
        Math.cos(u * 8 + v * 4) * 0.12;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const strength = 2.4;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * strength;
      const dy = (h[yp * size + x] - h[ym * size + x]) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

export function createWaterMaterial(): WaterMaterialHandle {
  const uniforms = { uTime: { value: 0 } };
  const normalMap = createWaterNormalMap();

  const material = new THREE.MeshPhysicalMaterial({
    name: 'M_Water',
    vertexColors: true,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.333,
    reflectivity: 0.92,
    envMapIntensity: 1.65,
    normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    emissive: new THREE.Color('#1E5B6E'),
    emissiveIntensity: 0.14,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec3 vWaterWorldPos;\nvarying vec3 vWaterWorldNorm;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ripple = sin(uTime * 3.4 + position.x * 2.1 + position.z * 1.6 + position.y * 2.3) * 0.032;
        transformed.y += ripple;
        vec4 wPosWater = modelMatrix * vec4(transformed, 1.0);
        vWaterWorldPos = wPosWater.xyz;
        vWaterWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec3 vWaterWorldPos;\nvarying vec3 vWaterWorldNorm;'
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float isFall = clamp(1.0 - abs(vWaterWorldNorm.y), 0.0, 1.0);
        float flowCoord = mix(vWaterWorldPos.x * 1.4 - vWaterWorldPos.z * 0.8, vWaterWorldPos.y * 1.9, isFall);
        float streak1 = sin(flowCoord * 3.8 + uTime * 5.0);
        float streak2 = cos(vWaterWorldPos.z * 5.4 + vWaterWorldPos.x * 3.2 - uTime * 3.4);
        float foam = smoothstep(0.58, 0.94, streak1 * 0.65 + streak2 * 0.45);
        float edgeFoam = isFall * smoothstep(0.08, 0.78, sin(vWaterWorldPos.y * 2.8 + uTime * 5.8) * 0.5 + 0.5) * 0.52;
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.82, 0.96, 1.02), vec3(0.92, 0.98, 1.0), clamp(foam * 0.68 + edgeFoam, 0.0, 0.82));`
      );
  };
  material.customProgramCacheKey = () => 'himalayan-water-physical-v3';

  return {
    material,
    uniforms,
    update: (time: number) => {
      uniforms.uTime.value = time;
      normalMap.offset.set(time * 0.09, -time * 0.14);
    },
    dispose: () => {
      normalMap.dispose();
      material.dispose();
    },
  };
}
