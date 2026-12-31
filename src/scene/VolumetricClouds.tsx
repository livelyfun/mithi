import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface VolumetricCloudsProps {
  nightFactorRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

/**
 * Generates an organic multi-lobe cumulus puff sprite texture with soft feathery edges.
 */
function createCloudPuffTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawLobe = (cx: number, cy: number, r: number, a: number) => {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    grad.addColorStop(0, `rgba(255,255,255,${a})`);
    grad.addColorStop(0.5, `rgba(255,255,255,${a * 0.55})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Multi-lobe billowing silhouette
  drawLobe(64, 62, 46, 0.72);
  drawLobe(42, 68, 34, 0.55);
  drawLobe(88, 66, 36, 0.58);
  drawLobe(56, 44, 30, 0.52);
  drawLobe(78, 48, 28, 0.48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface CloudPuff {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  layer: 'top' | 'mid' | 'base';
  speed: number;
  phase: number;
  baseOpacity: number;
}

const DAY_TOP = new THREE.Color('#F5DFCA');
const DAY_MID = new THREE.Color('#DFC0BC');
const DAY_BASE = new THREE.Color('#9A889E');

const NIGHT_TOP = new THREE.Color('#475878');
const NIGHT_MID = new THREE.Color('#253147');
const NIGHT_BASE = new THREE.Color('#131926');

export function VolumetricClouds({ nightFactorRef, reducedMotion }: VolumetricCloudsProps) {
  const puffTex = useMemo(() => createCloudPuffTexture(), []);
  const groupRef = useRef<THREE.Group | null>(null);
  const tmpColor = useMemo(() => new THREE.Color(), []);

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
        const layer: CloudPuff['layer'] = ry > 0.35 ? 'top' : ry < -0.25 ? 'base' : 'mid';
        const s = sizeBase * (0.72 + rand() * 0.65);
        list.push({
          x: cx + rx * spreadX,
          y: cy + ry * spreadY,
          z: cz + rz * spreadZ,
          sx: s * (1.2 + rand() * 0.55),
          sy: s * (0.62 + rand() * 0.3),
          layer,
          speed,
          phase: rand() * Math.PI * 2,
          baseOpacity: opacity * (0.7 + rand() * 0.45),
        });
      }
    };

    // Sky cumulus banks framing the floating island and Kanchenjunga peaks
    addBank(-32, 19, -36, 9, 2.6, 5, 16, 10.5, 0.14, 0.55);
    addBank(34, 15, -34, 10, 2.8, 5, 16, 11.0, 0.11, 0.55);
    addBank(-22, 10, -8, 6.5, 1.8, 4, 12, 7.2, 0.18, 0.44);
    addBank(26, 11, -12, 7.5, 2.0, 4, 12, 8.0, 0.16, 0.46);
    addBank(4, 24, -64, 14, 3.0, 7, 16, 13.5, 0.08, 0.38);

    // Sea of soft clouds swirling below the waterfall & floating island underside
    addBank(14.5, -7.8, -3.5, 6.2, 1.5, 5.0, 22, 6.6, 0.2, 0.52);
    addBank(-12.5, -8.4, -2.5, 7.0, 1.8, 5.5, 18, 7.5, 0.17, 0.46);
    addBank(0.0, -11.5, -4.0, 15.0, 2.2, 10.0, 32, 11.5, 0.12, 0.36);

    return list;
  }, []);

  useEffect(() => {
    return () => puffTex.dispose();
  }, [puffTex]);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const nf = nightFactorRef.current;

    for (let i = 0; i < g.children.length; i++) {
      const sp = g.children[i];
      const p = puffs[i];
      if (!sp || !p || !(sp instanceof THREE.Sprite)) continue;

      if (!reducedMotion) {
        sp.position.x = p.x + Math.sin(t * p.speed + p.phase) * 2.4;
        sp.position.y = p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 0.28;
      }

      const mat = sp.material as THREE.SpriteMaterial;
      if (p.layer === 'top') tmpColor.lerpColors(DAY_TOP, NIGHT_TOP, nf);
      else if (p.layer === 'mid') tmpColor.lerpColors(DAY_MID, NIGHT_MID, nf);
      else tmpColor.lerpColors(DAY_BASE, NIGHT_BASE, nf);

      mat.color.copy(tmpColor);
      mat.opacity = p.baseOpacity * THREE.MathUtils.lerp(1.0, 0.72, nf);
    }
  });

  return (
    <group ref={groupRef}>
      {puffs.map((p, i) => (
        <sprite key={i} position={[p.x, p.y, p.z]} scale={[p.sx, p.sy, 1]}>
          <spriteMaterial
            map={puffTex}
            color="#DFC0BC"
            transparent
            opacity={p.baseOpacity}
            depthWrite={false}
            fog={false}
          />
        </sprite>
      ))}
    </group>
  );
}
