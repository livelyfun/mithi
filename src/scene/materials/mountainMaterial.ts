import * as THREE from 'three';

export interface MountainMaterialHandle {
  material: THREE.ShaderMaterial;
  uniforms: {
    uTime: { value: number };
    uNight: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uMoonDir: { value: THREE.Vector3 };
  };
  update: (time: number, nightFactor: number) => void;
  dispose: () => void;
}

const SUN_DIR_DEFAULT = new THREE.Vector3(-64, 16, -165).normalize();
const MOON_DIR_DEFAULT = new THREE.Vector3(56, 20, -185).normalize();

const VERT = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uCliffMap;
  uniform sampler2D uCliffNor;
  uniform sampler2D uSnowMap;
  uniform sampler2D uSnowNor;
  uniform float uTime;
  uniform float uNight;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = m * p * 2.03 + vec2(2.4, 5.1);
      a *= 0.5;
    }
    return v;
  }

  vec3 triplanarSample(sampler2D tex, vec3 p, vec3 blend, float scale) {
    vec3 cx = texture2D(tex, p.yz * scale).rgb;
    vec3 cy = texture2D(tex, p.xz * scale).rgb;
    vec3 cz = texture2D(tex, p.xy * scale).rgb;
    return cx * blend.x + cy * blend.y + cz * blend.z;
  }

  vec3 triplanarNormal(sampler2D norTex, vec3 p, vec3 n, vec3 blend, float scale, float strength) {
    vec3 tx = texture2D(norTex, p.yz * scale).xyz * 2.0 - 1.0;
    vec3 ty = texture2D(norTex, p.xz * scale).xyz * 2.0 - 1.0;
    vec3 tz = texture2D(norTex, p.xy * scale).xyz * 2.0 - 1.0;
    tx.xy *= strength;
    ty.xy *= strength;
    tz.xy *= strength;
    vec3 nx = vec3(n.x, tx.y + n.y, tx.x + n.z);
    vec3 ny = vec3(ty.x + n.x, n.y, ty.y + n.z);
    vec3 nz = vec3(tz.x + n.x, tz.y + n.y, n.z);
    return normalize(nx * blend.x + ny * blend.y + nz * blend.z);
  }

  void main() {
    vec3 geoN = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);

    // Triplanar weights sharpened for crisp cliffs
    vec3 blend = pow(abs(geoN), vec3(4.0));
    blend /= max(blend.x + blend.y + blend.z, 1e-4);

    // Macro + micro rock & snow sampling (prevents tiling repetition)
    vec3 cliffMacro = triplanarSample(uCliffMap, vWorldPos, blend, 0.018);
    vec3 cliffMicro = triplanarSample(uCliffMap, vWorldPos, blend, 0.068);
    vec3 cliffCol = mix(cliffMacro, cliffMicro, 0.42) * vec3(0.28, 0.30, 0.36);

    vec3 snowMacro = triplanarSample(uSnowMap, vWorldPos, blend, 0.022);
    vec3 snowMicro = triplanarSample(uSnowMap, vWorldPos, blend, 0.085);
    vec3 snowCol = mix(snowMacro, snowMicro, 0.38) * vec3(0.98, 0.99, 1.03);

    // Perturbed world normals for realistic rock striations & wind-packed snow ripples
    vec3 nRock = triplanarNormal(uCliffNor, vWorldPos, geoN, blend, 0.048, 0.95);
    vec3 nSnow = triplanarNormal(uSnowNor, vWorldPos, geoN, blend, 0.055, 0.42);

    // Slope + altitude + ridge-noise snowline calibrated to y=-18..+14 peaks (no stair-stepping!)
    float macroNoise = fbm(vWorldPos.xz * 0.028 + vWorldPos.y * 0.016);
    float fineNoise = fbm(vWorldPos.xz * 0.11 - vWorldPos.y * 0.04);
    float strata = sin(vWorldPos.y * 0.55 + macroNoise * 4.5) * 0.5 + 0.5;
    cliffCol *= (0.72 + 0.38 * strata);

    float altMask = smoothstep(-22.0, -2.0, vWorldPos.y + (macroNoise - 0.5) * 11.0);
    float slope = clamp(nRock.y, 0.0, 1.0);
    float snowSlope = smoothstep(0.38, 0.62, slope + (macroNoise - 0.48) * 0.24 + altMask * 0.20);
    float ridgeAccum = smoothstep(0.45, 0.82, fbm(vWorldPos.xz * 0.042)) * smoothstep(-14.0, 6.0, vWorldPos.y);
    float snowMask = clamp(max(altMask * snowSlope, altMask * 0.90 * smoothstep(0.24, 0.58, geoN.y) + ridgeAccum * 0.28), 0.0, 1.0);
    // Keep extreme sheer rock faces bare dark Himalayan granite
    snowMask *= smoothstep(0.20, 0.46, slope + (fineNoise - 0.5) * 0.15);

    // Glacial ice-blue tint in steep upper crevices / shaded gullies
    float iceMask = (1.0 - snowMask) * smoothstep(-16.0, 8.0, vWorldPos.y) * smoothstep(0.30, 0.60, slope + macroNoise * 0.2) * 0.48;
    vec3 iceTint = vec3(0.34, 0.54, 0.84);

    vec3 albedo = mix(cliffCol, iceTint, iceMask);
    albedo = mix(albedo, snowCol, snowMask);
    vec3 n = normalize(mix(nRock, nSnow, snowMask));

    // Drifting daytime cloud shadows sweeping over Kanchenjunga flanks
    vec2 cloudUv = vWorldPos.xz * 0.011 + vec2(uTime * 0.0085, uTime * 0.003);
    float cloudShadowNoise = fbm(cloudUv);
    float cloudShadow = mix(1.0, mix(0.68, 1.04, smoothstep(0.34, 0.68, cloudShadowNoise)), 1.0 - uNight);

    // ---- DAY: Raking 3/4 Cross-Light (carves snowfields, arêtes & rock faces with golden alpenglow) ----
    vec3 mtnSunDir = normalize(vec3(-0.80, 0.34, 0.48));
    float sunNdl = dot(n, mtnSunDir);
    float sunWrap = max((sunNdl + 0.08) / 1.08, 0.0);
    float alpenFactor = smoothstep(-14.0, 10.0, vWorldPos.y) * mix(0.32, 1.0, snowMask);
    vec3 daySunCol = mix(vec3(1.15, 0.84, 0.62), vec3(1.36, 0.78, 0.52), alpenFactor);
    vec3 dayShadowCol = mix(vec3(0.11, 0.18, 0.36), vec3(0.24, 0.36, 0.58), snowMask);

    float sunRim = pow(clamp(1.0 - max(dot(n, viewDir), 0.0), 0.0, 1.0), 3.0) * max(sunNdl, 0.0);
    vec3 dayLit = albedo * (dayShadowCol * (0.72 + 0.28 * n.y) + daySunCol * sunWrap * 1.25 * cloudShadow);
    dayLit += vec3(1.0, 0.68, 0.46) * sunRim * snowMask * 0.22;

    // ---- NIGHT: Raking Silver Moonlight carving crisp snowy ridges against deep navy shadow ----
    vec3 mtnMoonDir = normalize(vec3(0.76, 0.36, 0.54));
    float moonNdl = dot(n, mtnMoonDir);
    float moonWrap = max((moonNdl + 0.06) / 1.06, 0.0);
    float moonRim = pow(clamp(1.0 - max(dot(n, viewDir), 0.0), 0.0, 1.0), 3.0) * max(moonNdl, 0.0);
    vec3 nightShadowCol = mix(vec3(0.012, 0.020, 0.044), vec3(0.030, 0.048, 0.092), snowMask);
    vec3 nightMoonCol = mix(vec3(0.30, 0.40, 0.64), vec3(0.62, 0.74, 0.98), snowMask);
    vec3 nightLit = albedo * (nightShadowCol + nightMoonCol * moonWrap * 1.12);
    nightLit += vec3(0.38, 0.52, 0.80) * moonRim * mix(0.30, 1.0, snowMask) * 0.26;

    vec3 col = mix(dayLit, nightLit, uNight);

    // ---- Seamless Exponential Height Fog (reaches 1.0 by y=-36, exact match to DayNight lower sky!) ----
    vec3 dayHorizonCol = vec3(0.70, 0.45, 0.30);
    vec3 nightHazeCol  = vec3(0.012, 0.020, 0.042);

    float heightFog = 1.0 - smoothstep(-36.0, -10.0, vWorldPos.y);
    heightFog = pow(clamp(heightFog, 0.0, 1.0), 1.35);

    vec3 hazeCol = mix(dayHorizonCol, nightHazeCol, uNight);
    col = mix(col, hazeCol, clamp(heightFog, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createMountainMaterial(
  cliffDiff: THREE.Texture,
  cliffNor: THREE.Texture,
  snowDiff: THREE.Texture,
  snowNor: THREE.Texture
): MountainMaterialHandle {
  const uniforms = {
    uCliffMap: { value: cliffDiff },
    uCliffNor: { value: cliffNor },
    uSnowMap: { value: snowDiff },
    uSnowNor: { value: snowNor },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSunDir: { value: SUN_DIR_DEFAULT.clone() },
    uMoonDir: { value: MOON_DIR_DEFAULT.clone() },
  };

  const material = new THREE.ShaderMaterial({
    name: 'PBR_Mountain',
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    fog: false,
  });

  return {
    material,
    uniforms,
    update: (time: number, nightFactor: number) => {
      material.uniforms.uTime.value = time;
      material.uniforms.uNight.value = nightFactor;
    },
    dispose: () => {
      material.dispose();
    },
  };
}
