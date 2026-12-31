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
    roughness: 0.14,
    metalness: 0.1,
    emissive: new THREE.Color('#2D7A91'),
    emissiveIntensity: 0.22,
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
        float ripple = sin(uTime * 3.2 + position.x * 1.9 + position.z * 1.5 + position.y * 2.2) * 0.03;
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
        float flowCoord = mix(vWaterWorldPos.x * 1.4 - vWaterWorldPos.z * 0.8, vWaterWorldPos.y * 1.8, isFall);
        float streak1 = sin(flowCoord * 3.8 + uTime * 4.8);
        float streak2 = cos(vWaterWorldPos.z * 5.2 + vWaterWorldPos.x * 3.1 - uTime * 3.1);
        float foam = smoothstep(0.62, 0.96, streak1 * 0.65 + streak2 * 0.45);
        float edgeFoam = isFall * smoothstep(0.1, 0.8, sin(vWaterWorldPos.y * 2.6 + uTime * 5.5) * 0.5 + 0.5) * 0.45;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.96, 1.0), clamp(foam * 0.65 + edgeFoam, 0.0, 0.78));`
      );
  };
  material.customProgramCacheKey = () => 'himalayan-water-foam-v2';

  return {
    material,
    uniforms,
    dispose: () => material.dispose(),
  };
}
