import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface AtmosphereFXProps {
  nightFactorRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

function createSoftSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic lunar albedo map with dark basalt maria and crater rims.
 */
function createLunarAlbedoTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D9DDE4';
  ctx.fillRect(0, 0, w, h);

  let seed = 31415;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Large dark basalt maria patches
  for (let i = 0; i < 16; i++) {
    const cx = rand() * w;
    const cy = 22 + rand() * (h - 44);
    const r = 12 + rand() * 28;
    const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    g.addColorStop(0, 'rgba(112, 118, 128, 0.58)');
    g.addColorStop(0.65, 'rgba(130, 136, 146, 0.30)');
    g.addColorStop(1, 'rgba(130, 136, 146, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered craters with bright sunlit rims & dark bowls
  for (let i = 0; i < 65; i++) {
    const cx = rand() * w;
    const cy = 10 + rand() * (h - 20);
    const r = 2 + rand() * 7;
    ctx.fillStyle = 'rgba(102, 108, 118, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 247, 250, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - 0.5, cy - 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const MOON_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MOON_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uLightDir;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vec3 albedo = texture2D(uMap, vUv).rgb;
    float ndl = dot(normalize(vNormal), normalize(uLightDir));
    float lit = smoothstep(-0.16, 0.42, ndl);
    // Linear-space lunar shading so dark basalt maria & craters read crisply without whiteout
    vec3 earthshine = albedo * vec3(0.03, 0.045, 0.085);
    vec3 sunlit = albedo * vec3(0.88, 0.86, 0.80);
    vec3 col = mix(earthshine, sunlit, lit);
    gl_FragColor = vec4(col, uOpacity);
  }
`;

interface PuffSpec {
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  driftX: number;
  driftZ: number;
  phase: number;
  scale: number;
  rise: number;
  kind: 'mist' | 'smoke' | 'steam';
}

interface BirdSpec {
  radius: number;
  height: number;
  speed: number;
  phase: number;
  flapSpeed: number;
  scale: number;
}

export function AtmosphereFX({ nightFactorRef, reducedMotion }: AtmosphereFXProps) {
  const spriteTex = useMemo(() => createSoftSpriteTexture(), []);
  const lunarTex = useMemo(() => createLunarAlbedoTexture(), []);
  const puffGroupRef = useRef<THREE.Group | null>(null);
  const fireflyRef = useRef<THREE.Points | null>(null);
  const birdGroupRef = useRef<THREE.Group | null>(null);
  const moonMeshRef = useRef<THREE.Mesh | null>(null);
  const moonMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const moonHaloRef = useRef<THREE.Sprite | null>(null);
  const hazeGroupRef = useRef<THREE.Group | null>(null);

  const moonUniforms = useMemo(
    () => ({
      uMap: { value: lunarTex },
      uOpacity: { value: 0 },
      uLightDir: { value: new THREE.Vector3(-0.72, 0.32, 0.61).normalize() },
    }),
    [lunarTex]
  );

  // Soft plumes: waterfall mist, Tea House chimney smoke, and brass kettle steam
  const puffs = useMemo<PuffSpec[]>(() => {
    const list: PuffSpec[] = [];
    for (let i = 0; i < 16; i++) {
      list.push({
        baseX: 14.0 + (Math.random() - 0.5) * 2.6,
        baseY: -7.4,
        baseZ: -3.8 + (Math.random() - 0.5) * 2.2,
        speed: 0.18 + Math.random() * 0.16,
        driftX: (Math.random() - 0.35) * 1.4,
        driftZ: (Math.random() - 0.5) * 1.1,
        phase: Math.random(),
        scale: 1.5 + Math.random() * 1.7,
        rise: 3.2 + Math.random() * 1.8,
        kind: 'mist',
      });
    }
    for (let i = 0; i < 8; i++) {
      list.push({
        baseX: 1.55,
        baseY: 7.0,
        baseZ: 6.85,
        speed: 0.22 + Math.random() * 0.1,
        driftX: 1.2 + Math.random() * 0.8,
        driftZ: -0.6 + Math.random() * 0.5,
        phase: i / 8,
        scale: 0.65 + Math.random() * 0.55,
        rise: 3.6,
        kind: 'smoke',
      });
    }
    for (let i = 0; i < 6; i++) {
      list.push({
        baseX: -0.72,
        baseY: 2.35,
        baseZ: 9.98,
        speed: 0.36 + Math.random() * 0.15,
        driftX: 0.25 + (Math.random() - 0.5) * 0.2,
        driftZ: (Math.random() - 0.5) * 0.2,
        phase: i / 6,
        scale: 0.32 + Math.random() * 0.22,
        rise: 1.5,
        kind: 'steam',
      });
    }
    return list;
  }, []);

  const { fireflyGeo, fireflySeeds } = useMemo(() => {
    const count = 75;
    const pos = new Float32Array(count * 3);
    const seeds: Array<{ bx: number; by: number; bz: number; sp: number; ph: number }> = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 2.5 + Math.random() * 10.2;
      const bx = Math.cos(angle) * rad;
      const bz = Math.sin(angle) * rad;
      const by = 1.6 + Math.random() * 6.4;
      pos[i * 3] = bx;
      pos[i * 3 + 1] = by;
      pos[i * 3 + 2] = bz;
      seeds.push({ bx, by, bz, sp: 0.4 + Math.random() * 0.8, ph: Math.random() * Math.PI * 2 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { fireflyGeo: geo, fireflySeeds: seeds };
  }, []);

  const birds = useMemo<BirdSpec[]>(() => {
    return Array.from({ length: 7 }, (_, i) => ({
      radius: 13 + (i % 3) * 5.5,
      height: 12.5 + (i % 4) * 2.2,
      speed: 0.2 + (i % 3) * 0.06,
      phase: (i / 7) * Math.PI * 2,
      flapSpeed: 5.2 + (i % 3) * 1.1,
      scale: 0.42 + (i % 2) * 0.14,
    }));
  }, []);

  const wingGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([0, 0, -0.35, 1, 0, 0, 0, 0, 0.25]), 3)
    );
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => {
    return () => {
      spriteTex.dispose();
      lunarTex.dispose();
      fireflyGeo.dispose();
      wingGeo.dispose();
    };
  }, [spriteTex, lunarTex, fireflyGeo, wingGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const nf = nightFactorRef.current;

    if (puffGroupRef.current) {
      puffGroupRef.current.children.forEach((child, i) => {
        const spec = puffs[i];
        if (!spec || !(child instanceof THREE.Sprite)) return;
        const life = reducedMotion ? spec.phase : (t * spec.speed + spec.phase) % 1;
        child.position.set(
          spec.baseX + spec.driftX * life + Math.sin(t * 0.9 + i) * 0.15,
          spec.baseY + spec.rise * life,
          spec.baseZ + spec.driftZ * life
        );
        const s = spec.scale * (0.65 + life * 1.15);
        child.scale.set(s, s, 1);
        const fade = Math.sin(life * Math.PI);
        const mat = child.material as THREE.SpriteMaterial;
        mat.opacity =
          spec.kind === 'mist'
            ? fade * THREE.MathUtils.lerp(0.32, 0.18, nf)
            : fade * THREE.MathUtils.lerp(0.42, 0.28, nf);
      });
    }

    if (fireflyRef.current) {
      const mat = fireflyRef.current.material as THREE.PointsMaterial;
      mat.opacity = Math.max(0, (nf - 0.18) / 0.82) * 0.95;
      fireflyRef.current.visible = nf > 0.18;
      if (!reducedMotion && fireflyRef.current.visible) {
        const attr = fireflyRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < fireflySeeds.length; i++) {
          const s = fireflySeeds[i];
          attr.setXYZ(
            i,
            s.bx + Math.sin(t * s.sp + s.ph) * 0.65,
            s.by + Math.cos(t * s.sp * 0.85 + s.ph) * 0.45,
            s.bz + Math.sin(t * s.sp * 0.7 + s.ph * 1.7) * 0.65
          );
        }
        attr.needsUpdate = true;
      }
    }

    if (birdGroupRef.current) {
      birdGroupRef.current.visible = nf < 0.75;
      if (!reducedMotion && birdGroupRef.current.visible) {
        birdGroupRef.current.children.forEach((bird, i) => {
          const spec = birds[i];
          if (!spec) return;
          const a = t * spec.speed + spec.phase;
          const x = Math.cos(a) * spec.radius;
          const z = Math.sin(a) * spec.radius - 2.0;
          const y = spec.height + Math.sin(a * 2.0) * 0.65;
          bird.position.set(x, y, z);
          bird.rotation.y = -a;
          const flap = Math.sin(t * spec.flapSpeed + spec.phase) * 0.62;
          if (bird.children[0]) bird.children[0].rotation.z = flap;
          if (bird.children[1]) bird.children[1].rotation.z = -flap;
        });
      }
    }

    // 3D Cratered Lunar Phase Sphere & Silvery Corona (mutate live uniforms directly)
    const moonOp = Math.max(0, (nf - 0.15) / 0.85);
    if (moonMatRef.current) {
      moonMatRef.current.uniforms.uOpacity.value = moonOp;
    }
    if (moonMeshRef.current) {
      moonMeshRef.current.visible = nf > 0.15;
    }
    if (moonHaloRef.current) {
      moonHaloRef.current.visible = nf > 0.15;
      const mat = moonHaloRef.current.material as THREE.SpriteMaterial;
      mat.opacity = moonOp * 0.32;
    }

    // Layered aerial haze veils drifting across Kanchenjunga slopes
    if (hazeGroupRef.current && !reducedMotion) {
      hazeGroupRef.current.children.forEach((child, i) => {
        if (!(child instanceof THREE.Sprite)) return;
        const baseX = (i - 3.5) * 28;
        child.position.x = baseX + Math.sin(t * 0.05 + i * 1.4) * 9;
        const mat = child.material as THREE.SpriteMaterial;
        mat.color.set(nf > 0.5 ? '#263244' : '#F6DEC9');
        mat.opacity = THREE.MathUtils.lerp(0.3, 0.2, nf);
      });
    }
  });

  return (
    <group>
      {/* Waterfall Mist, Chimney Smoke & Kettle Steam */}
      <group ref={puffGroupRef}>
        {puffs.map((p, i) => (
          <sprite key={i} position={[p.baseX, p.baseY, p.baseZ]}>
            <spriteMaterial
              map={spriteTex}
              color={p.kind === 'mist' ? '#DFF4FB' : '#F6EFE6'}
              transparent
              opacity={0.25}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>

      {/* Golden Night Fireflies */}
      <points ref={fireflyRef} geometry={fireflyGeo} frustumCulled={false}>
        <pointsMaterial
          color="#FFD86B"
          map={spriteTex}
          size={4.5}
          sizeAttenuation={false}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* Circling Himalayan Birds (Dawn) */}
      <group ref={birdGroupRef}>
        {birds.map((b, i) => (
          <group key={i} scale={[b.scale, b.scale, b.scale]}>
            <mesh geometry={wingGeo}>
              <meshBasicMaterial color="#2B3440" side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={wingGeo} scale={[-1, 1, 1]}>
              <meshBasicMaterial color="#2B3440" side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Layered Aerial Mountain Haze Veils across Kanchenjunga slopes */}
      <group ref={hazeGroupRef}>
        {Array.from({ length: 8 }, (_, i) => (
          <sprite
            key={i}
            position={[(i - 3.5) * 28, -10 + (i % 3) * 7, -125 - (i % 2) * 28]}
            scale={[92 + (i % 3) * 22, 26 + (i % 2) * 10, 1]}
          >
            <spriteMaterial
              map={spriteTex}
              color="#F6DEC9"
              transparent
              opacity={0.3}
              depthWrite={false}
              fog={false}
            />
          </sprite>
        ))}
      </group>

      {/* 3D Cratered Lunar Phase Sphere + Silvery Corona */}
      <sprite ref={moonHaloRef} position={[62, 18, -210]} scale={[42, 42, 1]} visible={false}>
        <spriteMaterial
          map={spriteTex}
          color="#A8C0F0"
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <mesh ref={moonMeshRef} position={[62, 18, -205]} visible={false} rotation={[0, -0.4, 0.15]}>
        <sphereGeometry args={[7.2, 32, 24]} />
        <shaderMaterial
          ref={moonMatRef}
          transparent
          fog={false}
          uniforms={moonUniforms}
          vertexShader={MOON_VERT}
          fragmentShader={MOON_FRAG}
        />
      </mesh>
    </group>
  );
}
