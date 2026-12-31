import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface VolumetricCloudsProps {
  nightFactorRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

const SUN_DIR = new THREE.Vector3(-64, 24, -165).normalize();
const MOON_DIR = new THREE.Vector3(62, 22, -185).normalize();

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  let v = 0;
  let a = 0.52;
  let freq = 1;
  for (let i = 0; i < 5; i++) {
    v += a * vnoise(x * freq, y * freq);
    freq *= 2.07;
    a *= 0.48;
  }
  return v;
}

/**
 * Generates a 256x256 fractal noise-eroded billowing cumulus texture with feathery organic wisps.
 */
function createCloudPuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const lobes = [
    { cx: 0.5, cy: 0.54, rx: 0.36, ry: 0.28, w: 0.92 },
    { cx: 0.32, cy: 0.60, rx: 0.26, ry: 0.22, w: 0.78 },
    { cx: 0.68, cy: 0.58, rx: 0.27, ry: 0.23, w: 0.80 },
    { cx: 0.42, cy: 0.40, rx: 0.23, ry: 0.22, w: 0.72 },
    { cx: 0.59, cy: 0.43, rx: 0.22, ry: 0.20, w: 0.68 },
  ];

  for (let py = 0; py < size; py++) {
    const v = py / (size - 1);
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      // Combine billowing silhouette lobes
      let shape = 0;
      for (const l of lobes) {
        const dx = (u - l.cx) / l.rx;
        const dy = (v - l.cy) / l.ry;
        const d = Math.sqrt(dx * dx + dy * dy);
        const fall = Math.max(0, 1 - d);
        shape = Math.max(shape, Math.pow(fall, 1.45) * l.w);
      }

      // Erode edges with multi-octave FBM noise for feathery wisps
      const n1 = fbm(u * 5.5 + 1.3, v * 5.5 + 2.7);
      const n2 = fbm(u * 12.0 - 3.1, v * 12.0 + 5.2);
      const erosion = n1 * 0.68 + n2 * 0.32;

      const alpha = Math.max(0, Math.min(1, (shape - (1 - erosion) * 0.44) * 2.15));
      // Subtle internal density value in RGB for soft vertical shading
      const density = Math.max(0, Math.min(1, erosion * 0.65 + shape * 0.45));

      const idx = (py * size + px) * 4;
      const g = Math.floor(density * 255);
      data[idx] = g;
      data[idx + 1] = g;
      data[idx + 2] = g;
      data[idx + 3] = Math.floor(alpha * alpha * (3 - 2 * alpha) * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const CLOUD_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform float uNight;
  uniform float uOpacity;
  uniform float uLayerBias;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  float henyeyGreenstein(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.001), 1.5));
  }

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.015) discard;

    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    // Vertical self-shadowing from sunlit billowing tops down to cooler bases
    float verticalLit = clamp(smoothstep(0.10, 0.88, vUv.y + uLayerBias * 0.25) * 0.82 + tex.r * 0.26, 0.0, 1.0);
    // Silver lining strongest along feathery thin edges
    float edgeMask = (1.0 - smoothstep(0.28, 0.88, tex.a));

    // ---- DAY: Warm Dawn Forward Scattering + Violet-Blue Shaded Bases ----
    float sunCos = dot(viewDir, normalize(uSunDir));
    float sunHG = clamp(henyeyGreenstein(sunCos, 0.62) * 0.48, 0.0, 1.45);
    vec3 dayBase = vec3(0.34, 0.30, 0.40);
    vec3 dayMid  = vec3(0.76, 0.56, 0.50);
    vec3 dayTop  = vec3(0.98, 0.80, 0.62);
    vec3 dayCol = mix(dayBase, dayMid, smoothstep(0.0, 0.55, verticalLit));
    dayCol = mix(dayCol, dayTop, smoothstep(0.45, 1.0, verticalLit));
    dayCol += vec3(1.0, 0.68, 0.38) * sunHG * (0.28 + edgeMask * 0.72);

    // ---- NIGHT: Cool Slate Tops + Faint Lunar Forward Rim ----
    float moonCos = dot(viewDir, normalize(uMoonDir));
    float moonHG = clamp(henyeyGreenstein(moonCos, 0.66) * 0.42, 0.0, 1.1);
    vec3 nightBase = vec3(0.008, 0.014, 0.030);
    vec3 nightTop  = vec3(0.068, 0.095, 0.165);
    vec3 nightCol = mix(nightBase, nightTop, verticalLit);
    nightCol += vec3(0.22, 0.32, 0.54) * moonHG * (0.25 + edgeMask * 0.75);

    vec3 col = mix(dayCol, nightCol, uNight);
    float alpha = tex.a * uOpacity * mix(1.0, 0.68, uNight);
    gl_FragColor = vec4(col, alpha);
  }
`;

interface CloudPuff {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  layerBias: number;
  speed: number;
  phase: number;
  baseOpacity: number;
}

export function VolumetricClouds({ nightFactorRef, reducedMotion }: VolumetricCloudsProps) {
  const { camera } = useThree();
  const puffTex = useMemo(() => createCloudPuffTexture(), []);
  const quadGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const groupRef = useRef<THREE.Group | null>(null);

  const puffs = useMemo<CloudPuff[]>(() => {
    const list: CloudPuff[] = [];
    let seed = 7717;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const addBank = (
      cx: number,
      cy: number,
      cz: number,
      spreadX: number,
      spreadY: number,
      spreadZ: number,
      count: number,
      sizeBase: number,
      speed: number,
      opacity: number
    ) => {
      for (let i = 0; i < count; i++) {
        const rx = (rand() - 0.5) * 2;
        const ry = (rand() - 0.35) * 2;
        const rz = (rand() - 0.5) * 2;
        const s = sizeBase * (0.72 + rand() * 0.68);
        list.push({
          x: cx + rx * spreadX,
          y: cy + ry * spreadY,
          z: cz + rz * spreadZ,
          sx: s * (1.28 + rand() * 0.55),
          sy: s * (0.64 + rand() * 0.28),
          layerBias: THREE.MathUtils.clamp(ry * 0.55, -0.5, 0.5),
          speed,
          phase: rand() * Math.PI * 2,
          baseOpacity: opacity * (0.68 + rand() * 0.44),
        });
      }
    };

    // Sky cumulus banks framing the floating island and Kanchenjunga peaks
    addBank(-32, 19, -36, 9, 2.6, 5, 16, 11.2, 0.14, 0.54);
    addBank(34, 15, -34, 10, 2.8, 5, 16, 11.5, 0.11, 0.54);
    addBank(-22, 10, -8, 6.5, 1.8, 4, 12, 7.6, 0.18, 0.42);
    addBank(26, 11, -12, 7.5, 2.0, 4, 12, 8.4, 0.16, 0.44);
    addBank(4, 24, -64, 14, 3.0, 7, 16, 14.0, 0.08, 0.38);

    // Sea of soft clouds swirling below the waterfall & floating island underside
    addBank(14.5, -7.8, -3.5, 6.2, 1.5, 5.0, 22, 7.0, 0.2, 0.50);
    addBank(-12.5, -8.4, -2.5, 7.0, 1.8, 5.5, 18, 7.9, 0.17, 0.46);
    addBank(0.0, -11.5, -4.0, 15.0, 2.2, 10.0, 32, 12.2, 0.12, 0.36);

    return list;
  }, []);

  const materials = useMemo(() => {
    return puffs.map(
      (p) =>
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            uMap: { value: puffTex },
            uSunDir: { value: SUN_DIR.clone() },
            uMoonDir: { value: MOON_DIR.clone() },
            uNight: { value: 0 },
            uOpacity: { value: p.baseOpacity },
            uLayerBias: { value: p.layerBias },
          },
          vertexShader: CLOUD_VERT,
          fragmentShader: CLOUD_FRAG,
        })
    );
  }, [puffs, puffTex]);

  useEffect(() => {
    return () => {
      puffTex.dispose();
      quadGeo.dispose();
      materials.forEach((m) => m.dispose());
    };
  }, [puffTex, quadGeo, materials]);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const nf = nightFactorRef.current;

    for (let i = 0; i < g.children.length; i++) {
      const mesh = g.children[i];
      const p = puffs[i];
      const mat = materials[i];
      if (!mesh || !p || !mat) continue;

      mesh.quaternion.copy(camera.quaternion);
      if (!reducedMotion) {
        mesh.position.x = p.x + Math.sin(t * p.speed + p.phase) * 2.4;
        mesh.position.y = p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 0.28;
      }
      mat.uniforms.uNight.value = nf;
    }
  });

  return (
    <group ref={groupRef}>
      {puffs.map((p, i) => (
        <mesh
          key={i}
          geometry={quadGeo}
          material={materials[i]}
          position={[p.x, p.y, p.z]}
          scale={[p.sx, p.sy, 1]}
        />
      ))}
    </group>
  );
}
