import * as THREE from 'three';

export interface TactileVertexMaterialHandle {
  material: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Creates a seamless 256x256 procedural micro-grain normal/roughness canvas pair
 * so stone, brick, plaster, timber, and rock surfaces catch real HDRI light.
 */
function createMicroGrainMaps(): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const heights = new Float32Array(size * size);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Multi-scale value noise for organic stone/plaster grain
  const coarse = new Float32Array(32 * 32);
  for (let i = 0; i < coarse.length; i++) coarse[i] = rand();

  const sampleCoarse = (u: number, v: number) => {
    const x = u * 32;
    const y = v * 32;
    const x0 = Math.floor(x) & 31;
    const y0 = Math.floor(y) & 31;
    const x1 = (x0 + 1) & 31;
    const y1 = (y0 + 1) & 31;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = coarse[y0 * 32 + x0];
    const b = coarse[y0 * 32 + x1];
    const c = coarse[y1 * 32 + x0];
    const d = coarse[y1 * 32 + x1];
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const h = sampleCoarse(u, v) * 0.6 + rand() * 0.4;
      heights[y * size + x] = h;
    }
  }

  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const strength = 1.65;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      const rv = Math.round((0.72 + heights[y * size + x] * 0.28) * 255);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

export function createTactileVertexMaterial(): TactileVertexMaterialHandle {
  const { normalMap, roughnessMap } = createMicroGrainMaps();

  const material = new THREE.MeshStandardMaterial({
    name: 'M_Vertex',
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.0,
    normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap,
    envMapIntensity: 1.05,
  });

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTacWorldPos;\nvarying vec3 vTacWorldNorm;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 tacWp = modelMatrix * vec4(transformed, 1.0);
        vTacWorldPos = tacWp.xyz;
        vTacWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTacWorldPos;
        varying vec3 vTacWorldNorm;
        float tacHash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float tacNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(tacHash(i + vec3(0,0,0)), tacHash(i + vec3(1,0,0)), f.x),
                mix(tacHash(i + vec3(0,1,0)), tacHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(tacHash(i + vec3(0,0,1)), tacHash(i + vec3(1,0,1)), f.x),
                mix(tacHash(i + vec3(0,1,1)), tacHash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tacMacro = tacNoise(vTacWorldPos * 0.9);
        float tacFine = tacNoise(vTacWorldPos * 4.5);
        float tacMicro = tacNoise(vTacWorldPos * 14.0);
        float tacGrain = (tacMacro * 0.45 + tacFine * 0.35 + tacMicro * 0.20) - 0.5;

        // Detect hammered gold/brass (#E0A93B -> linear ~0.74, 0.40, 0.04)
        float isGold = 0.0;
        float isSnow = 0.0;
        float isWet = 0.0;
        #ifdef USE_COLOR
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          isGold = smoothstep(0.18, 0.42, diffuseColor.r - diffuseColor.b)
                 * smoothstep(0.08, 0.28, diffuseColor.g - diffuseColor.b)
                 * smoothstep(0.32, 0.56, diffuseColor.r)
                 * smoothstep(0.18, 0.40, diffuseColor.g);
          isSnow = smoothstep(0.55, 0.80, lum)
                 * smoothstep(0.20, 0.05, abs(diffuseColor.r - diffuseColor.b))
                 * smoothstep(6.5, 9.5, vTacWorldPos.y);
        #endif

        // Subtle moisture darkening near east stream & waterfall
        float streamDist = length(vec2(vTacWorldPos.x - 10.5, vTacWorldPos.z + 4.4));
        isWet = (1.0 - smoothstep(1.4, 3.8, streamDist)) * (1.0 - smoothstep(3.2, 6.2, vTacWorldPos.y));

        // Break up flat triangles with tactile stone/plaster/wood variation
        float grainStrength = mix(0.13, 0.05, isSnow);
        diffuseColor.rgb *= (1.0 + tacGrain * grainStrength);
        // Subtle vertical crevice patina darkening on vertical faces
        float vertWall = 1.0 - abs(vTacWorldNorm.y);
        diffuseColor.rgb *= (1.0 - vertWall * (0.06 - tacFine * 0.04));
        // Wet stone darkening near stream
        diffuseColor.rgb *= mix(1.0, 0.78, isWet * 0.75);
        // Crisp cool alpine tint on snow
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.95, 0.98, 1.05), isSnow * 0.55);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + tacGrain * 0.14, 0.15, 0.98);
        roughnessFactor = mix(roughnessFactor, 0.24, isGold);
        roughnessFactor = mix(roughnessFactor, 0.62, isSnow * 0.65);
        roughnessFactor = mix(roughnessFactor, 0.28, isWet * 0.65);
        // Subtle frosty sparkle on snow crystals
        float sparkle = smoothstep(0.92, 0.99, tacMicro) * isSnow;
        roughnessFactor = max(0.08, roughnessFactor - sparkle * 0.45);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.86, isGold);`
      );
  };
  material.customProgramCacheKey = () => 'himalayan-tactile-pbr-v1';

  return {
    material,
    dispose: () => {
      normalMap.dispose();
      roughnessMap.dispose();
      material.dispose();
    },
  };
}
