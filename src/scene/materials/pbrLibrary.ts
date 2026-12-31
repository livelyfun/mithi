import * as THREE from 'three';
import { createFlagMaterial } from './flagMaterial';
import { createGlowMaterial } from './glowMaterial';
import { createWaterMaterial } from './waterMaterial';
import { createTactileVertexMaterial } from './tactileVertexMaterial';
import { createMountainMaterial } from './mountainMaterial';

export interface PBRLibrary {
  materials: Record<string, THREE.Material>;
  update: (time: number, nightFactor: number) => void;
  dispose: () => void;
}

const POLY_HAVEN_SETS: ReadonlyArray<{
  matName: string;
  folder: string;
  repeat: [number, number];
  roughness: number;
  normalScale: number;
  tint?: string;
  envIntensity?: number;
}> = [
  { matName: 'PBR_Grass', folder: 'grass', repeat: [1.1, 1.1], roughness: 0.94, normalScale: 1.05, tint: '#DDE8C8', envIntensity: 0.85 },
  { matName: 'PBR_CliffRock', folder: 'cliff', repeat: [0.9, 0.9], roughness: 0.92, normalScale: 1.35, tint: '#E8E2DC', envIntensity: 0.9 },
  { matName: 'PBR_StoneWall', folder: 'stone', repeat: [1.0, 1.0], roughness: 0.88, normalScale: 1.25, tint: '#F0EAE0', envIntensity: 0.95 },
  { matName: 'PBR_Brick', folder: 'brick', repeat: [1.2, 1.2], roughness: 0.9, normalScale: 1.3, tint: '#F0D5C8', envIntensity: 0.95 },
  { matName: 'PBR_RoofTile', folder: 'roof', repeat: [1.6, 1.6], roughness: 0.86, normalScale: 1.4, tint: '#D48A74', envIntensity: 1.0 },
  { matName: 'PBR_Plaster', folder: 'plaster', repeat: [1.0, 1.0], roughness: 0.9, normalScale: 0.9, tint: '#FAF5EC', envIntensity: 0.95 },
  { matName: 'PBR_Timber', folder: 'timber', repeat: [1.1, 1.1], roughness: 0.82, normalScale: 1.05, tint: '#B88D68', envIntensity: 0.95 },
  { matName: 'PBR_Bark', folder: 'bark', repeat: [1.5, 2.5], roughness: 0.95, normalScale: 1.45, tint: '#C2ABA0', envIntensity: 0.8 },
  { matName: 'PBR_Snow', folder: 'snow', repeat: [1.0, 1.0], roughness: 0.72, normalScale: 0.8, tint: '#F8FBFF', envIntensity: 1.1 },
  { matName: 'PBR_WetRock', folder: 'cliff', repeat: [1.2, 1.2], roughness: 0.28, normalScale: 1.5, tint: '#5C5B5E', envIntensity: 1.35 },
];

/** Procedural alpha-cutout pine needle spray texture for realistic non-cone Himalayan pines. */
function createPineFoliageTexture(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  let seed = 1717;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Central woody twig + side branchlets
  ctx.strokeStyle = '#3D2B1F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.lineTo(128, 32);
  ctx.stroke();

  for (let b = 0; b < 9; b++) {
    const by = 228 - b * 22;
    const span = (1 - b / 11) * 98 + 18;
    for (const dir of [-1, 1]) {
      const ex = 128 + dir * span * (0.85 + rand() * 0.25);
      const ey = by - 26 - rand() * 14;
      ctx.strokeStyle = '#3D2B1F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(128, by);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Clusters of fine pine needles fanning out
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = 128 + (ex - 128) * t;
        const py = by + (ey - by) * t;
        for (let n = 0; n < 4; n++) {
          const ang = Math.atan2(ey - by, ex - 128) + (rand() - 0.5) * 1.45;
          const len = 14 + rand() * 16;
          const g = Math.floor(66 + rand() * 38);
          ctx.strokeStyle = `rgb(${Math.floor(28 + rand() * 20)}, ${g}, ${Math.floor(26 + rand() * 16)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
          ctx.stroke();
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural alpha-cutout broad-leaf spray (Pipal / Tea / Rhododendron foliage). */
function createBroadLeafTexture(blossoms: boolean): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  let seed = blossoms ? 8841 : 5519;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Overlapping pointed botanical leaves
  const leafCount = blossoms ? 16 : 34;
  for (let i = 0; i < leafCount; i++) {
    const cx = 128 + (rand() - 0.5) * 155;
    const cy = 128 + (rand() - 0.5) * 155;
    const ang = rand() * Math.PI * 2;
    const lw = 16 + rand() * 14;
    const lh = 28 + rand() * 24;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const g = Math.floor(88 + rand() * 58);
    ctx.fillStyle = `rgb(${Math.floor(42 + rand() * 34)}, ${g}, ${Math.floor(28 + rand() * 22)})`;
    ctx.beginPath();
    ctx.moveTo(0, -lh * 0.5);
    ctx.quadraticCurveTo(lw * 0.85, 0, 0, lh * 0.5);
    ctx.quadraticCurveTo(-lw * 0.85, 0, 0, -lh * 0.5);
    ctx.fill();
    ctx.restore();
  }

  // Crimson Nepali Laligurans (Rhododendron) flower petals
  if (blossoms) {
    for (let i = 0; i < 22; i++) {
      const cx = 128 + (rand() - 0.5) * 130;
      const cy = 128 + (rand() - 0.5) * 130;
      const petals = 5;
      for (let p = 0; p < petals; p++) {
        const a = (p / petals) * Math.PI * 2 + rand() * 0.4;
        const r = 10 + rand() * 8;
        ctx.fillStyle = `rgb(${Math.floor(175 + rand() * 55)}, ${Math.floor(26 + rand() * 28)}, ${Math.floor(42 + rand() * 30)})`;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.7, r * 0.45, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFE28A';
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function attachFoliageSway(mat: THREE.MeshStandardMaterial, uniforms: { uTime: { value: number } }, strength = 0.05) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float leafWave = sin(uTime * 1.9 + position.x * 1.7 + position.z * 1.3 + position.y * 0.9) * ${strength.toFixed(3)};
        transformed.x += leafWave * uv.y;
        transformed.z += leafWave * 0.5 * uv.y;`
      );
  };
  mat.customProgramCacheKey = () => `himalayan-foliage-sway-${strength.toFixed(3)}`;
}

const CLOUD_SHADOW_MATERIALS = new Set([
  'PBR_Grass',
  'PBR_CliffRock',
  'PBR_StoneWall',
  'PBR_Brick',
  'PBR_RoofTile',
  'PBR_Plaster',
  'PBR_Timber',
  'PBR_Snow',
]);

function attachCloudShadows(
  mat: THREE.MeshStandardMaterial,
  uniforms: { uTime: { value: number }; uNight: { value: number } },
  cacheKey: string
) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCloudTime = uniforms.uTime;
    shader.uniforms.uCloudNight = uniforms.uNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCloudWorldPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 csWp = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          csWp = instanceMatrix * csWp;
        #endif
        vCloudWorldPos = ( modelMatrix * csWp ).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCloudTime;
        uniform float uCloudNight;
        varying vec3 vCloudWorldPos;
        float csHash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }
        float csNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = csHash21(i);
          float b = csHash21(i + vec2(1.0, 0.0));
          float c = csHash21(i + vec2(0.0, 1.0));
          float d = csHash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float csFbm(vec2 p) {
          float v = 0.0;
          v += 0.62 * csNoise(p);
          v += 0.38 * csNoise(p * 2.07 + vec2(4.1, 1.7));
          return v;
        }`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        vec2 csUv = vCloudWorldPos.xz * 0.055 + vec2(uCloudTime * 0.032, uCloudTime * 0.011);
        float csN = csFbm(csUv);
        float csShade = mix(1.0, mix(0.66, 1.0, smoothstep(0.32, 0.72, csN)), 1.0 - uCloudNight);
        reflectedLight.directDiffuse *= csShade;
        reflectedLight.directSpecular *= csShade;`
      );
  };
  mat.customProgramCacheKey = () => `himalayan-cloud-shadow-${cacheKey}`;
}

export function createPBRLibrary(maxAnisotropy: number): PBRLibrary {
  const loader = new THREE.TextureLoader();
  const texturesToDispose: THREE.Texture[] = [];
  const materials: Record<string, THREE.Material> = {};
  const foliageUniforms = { uTime: { value: 0 } };
  const cloudUniforms = { uTime: { value: 0 }, uNight: { value: 0 } };
  let cliffDiffTex: THREE.Texture | null = null;
  let cliffNorTex: THREE.Texture | null = null;
  let snowDiffTex: THREE.Texture | null = null;
  let snowNorTex: THREE.Texture | null = null;

  const loadTex = (url: string, isSRGB: boolean, repeat: [number, number]) => {
    const tex = loader.load(url);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = Math.min(8, maxAnisotropy || 4);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texturesToDispose.push(tex);
    return tex;
  };

  for (const cfg of POLY_HAVEN_SETS) {
    const base = `/textures/pbr/${cfg.folder}`;
    const map = loadTex(`${base}/diff.jpg`, true, cfg.repeat);
    const normalMap = loadTex(`${base}/nor.jpg`, false, cfg.repeat);
    const armMap = loadTex(`${base}/arm.jpg`, false, cfg.repeat);
    if (cfg.matName === 'PBR_CliffRock') {
      cliffDiffTex = map;
      cliffNorTex = normalMap;
    } else if (cfg.matName === 'PBR_Snow') {
      snowDiffTex = map;
      snowNorTex = normalMap;
    }
    const stdMat = new THREE.MeshStandardMaterial({
      name: cfg.matName,
      map,
      normalMap,
      normalScale: new THREE.Vector2(cfg.normalScale, cfg.normalScale),
      roughnessMap: armMap,
      aoMap: armMap,
      aoMapIntensity: 0.75,
      roughness: cfg.roughness,
      metalness: 0.0,
      color: cfg.tint ? new THREE.Color(cfg.tint) : new THREE.Color('#FFFFFF'),
      envMapIntensity: cfg.envIntensity ?? 1.0,
    });
    if (CLOUD_SHADOW_MATERIALS.has(cfg.matName)) {
      attachCloudShadows(stdMat, cloudUniforms, cfg.matName);
    }
    materials[cfg.matName] = stdMat;
  }

  // Hammered metallic Brass/Gold (Stupa spire, prayer wheels, kettle, finials)
  const brassNor = loadTex('/textures/pbr/plaster/nor.jpg', false, [2.0, 2.0]);
  materials.PBR_Brass = new THREE.MeshStandardMaterial({
    name: 'PBR_Brass',
    color: new THREE.Color('#DFAB3E'),
    metalness: 0.88,
    roughness: 0.25,
    normalMap: brassNor,
    normalScale: new THREE.Vector2(0.22, 0.22),
    envMapIntensity: 1.55,
  });

  // Reflective transparent window glass over warm interior rooms
  materials.PBR_Glass = new THREE.MeshPhysicalMaterial({
    name: 'PBR_Glass',
    color: new THREE.Color('#A8C6DC'),
    transparent: true,
    opacity: 0.34,
    roughness: 0.06,
    metalness: 0.05,
    ior: 1.5,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.9,
    depthWrite: false,
  });

  // Warm interior room backing behind recessed window glass
  const interiorGlow = new THREE.MeshStandardMaterial({
    name: 'PBR_InteriorGlow',
    color: new THREE.Color('#5E3E22'),
    emissive: new THREE.Color('#FFB85C'),
    emissiveIntensity: 0.65,
    roughness: 0.8,
    toneMapped: false,
  });
  materials.PBR_InteriorGlow = interiorGlow;

  // Botanical alpha-cutout foliage cards with wind sway
  const pineTex = createPineFoliageTexture();
  const leafTex = createBroadLeafTexture(false);
  const bloomTex = createBroadLeafTexture(true);
  texturesToDispose.push(pineTex, leafTex, bloomTex);

  const pineMat = new THREE.MeshStandardMaterial({
    name: 'PBR_PineFoliage',
    map: pineTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
    envMapIntensity: 0.85,
  });
  attachFoliageSway(pineMat, foliageUniforms, 0.055);
  materials.PBR_PineFoliage = pineMat;

  const leafMat = new THREE.MeshStandardMaterial({
    name: 'PBR_LeafFoliage',
    map: leafTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.9,
  });
  attachFoliageSway(leafMat, foliageUniforms, 0.06);
  materials.PBR_LeafFoliage = leafMat;

  const bloomMat = new THREE.MeshStandardMaterial({
    name: 'PBR_LaliguransBloom',
    map: bloomTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.9,
  });
  attachFoliageSway(bloomMat, foliageUniforms, 0.06);
  materials.PBR_LaliguransBloom = bloomMat;

  // Shared custom handles for Water, Flags, Glow lanterns, and vertex-colored accents
  const waterHandle = createWaterMaterial();
  waterHandle.material.transparent = true;
  waterHandle.material.opacity = 0.82;
  waterHandle.material.vertexColors = false;
  waterHandle.material.color = new THREE.Color('#4A9AB0');
  materials.PBR_Water = waterHandle.material;
  materials.M_Water = waterHandle.material;

  const flagHandle = createFlagMaterial();
  materials.M_Flag = flagHandle.material;

  const glowHandle = createGlowMaterial();
  materials.M_Glow = glowHandle.material;

  const vertexHandle = createTactileVertexMaterial();
  materials.M_Vertex = vertexHandle.material;

  const mountainHandle =
    cliffDiffTex && cliffNorTex && snowDiffTex && snowNorTex
      ? createMountainMaterial(cliffDiffTex, cliffNorTex, snowDiffTex, snowNorTex)
      : null;
  if (mountainHandle) {
    materials.PBR_Mountain = mountainHandle.material;
  }

  return {
    materials,
    update: (time: number, nightFactor: number) => {
      foliageUniforms.uTime.value = time;
      cloudUniforms.uTime.value = time;
      cloudUniforms.uNight.value = nightFactor;
      mountainHandle?.update(time, nightFactor);
      waterHandle.update(time);
      flagHandle.uniforms.uTime.value = time;
      glowHandle.setNightFactor(nightFactor);
      interiorGlow.emissiveIntensity = THREE.MathUtils.lerp(0.55, 2.75, nightFactor);
    },
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose());
      Object.values(materials).forEach((m) => m.dispose());
      mountainHandle?.dispose();
      waterHandle.dispose();
      flagHandle.dispose();
      glowHandle.dispose();
      vertexHandle.dispose();
    },
  };
}
