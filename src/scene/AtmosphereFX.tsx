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
  const puffGroupRef = useRef<THREE.Group | null>(null);
  const fireflyRef = useRef<THREE.Points | null>(null);
  const birdGroupRef = useRef<THREE.Group | null>(null);
  const sunDiscRef = useRef<THREE.Mesh | null>(null);
  const sunHaloRef = useRef<THREE.Sprite | null>(null);
  const moonDiscRef = useRef<THREE.Mesh | null>(null);
  const hazeGroupRef = useRef<THREE.Group | null>(null);

  // Soft plumes: waterfall mist, Tea House chimney smoke, and brass kettle steam
  const puffs = useMemo<PuffSpec[]>(() => {
    const list: PuffSpec[] = [];
    // Waterfall base mist at (14.05, -7.2, -3.8)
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
    // Tea House chimney smoke at (1.55, 6.95, 6.85)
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
    // Brass kettle steam at (-0.72, 2.22, 9.98)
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

  // Warm golden night fireflies around the Chautari pipal tree, lower terraces & path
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

  // Circling Himalayan birds (visible in Dawn mode)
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
      fireflyGeo.dispose();
      wingGeo.dispose();
    };
  }, [spriteTex, fireflyGeo, wingGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const nf = nightFactorRef.current;

    // 1. Update mist, smoke & steam puffs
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
            ? fade * THREE.MathUtils.lerp(0.32, 0.16, nf)
            : fade * THREE.MathUtils.lerp(0.42, 0.28, nf);
      });
    }

    // 2. Update golden fireflies (glow warmly at night)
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

    // 3. Update circling Dawn birds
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

    // 4. Dawn Sun disc, sunrise halo & Night Moon disc
    if (sunDiscRef.current) {
      sunDiscRef.current.visible = nf < 0.85;
      const mat = sunDiscRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - nf * 1.35) * 0.92;
    }
    if (sunHaloRef.current) {
      sunHaloRef.current.visible = nf < 0.85;
      const mat = sunHaloRef.current.material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, 1 - nf * 1.35) * 0.42;
    }
    if (moonDiscRef.current) {
      moonDiscRef.current.visible = nf > 0.15;
      const mat = moonDiscRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (nf - 0.15) / 0.85) * 0.95;
    }
    // 5. Layered aerial haze veils drifting across Kanchenjunga mid-slopes
    if (hazeGroupRef.current && !reducedMotion) {
      hazeGroupRef.current.children.forEach((child, i) => {
        if (!(child instanceof THREE.Sprite)) return;
        const baseX = (i - 3.5) * 28;
        child.position.x = baseX + Math.sin(t * 0.05 + i * 1.4) * 9;
        const mat = child.material as THREE.SpriteMaterial;
        mat.color.set(nf > 0.5 ? '#313C4E' : '#F6DEC9');
        mat.opacity = THREE.MathUtils.lerp(0.32, 0.22, nf);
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

      {/* Golden Night Fireflies (bloom-ready toneMapped={false}) */}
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

      {/* Dawn Sun Disc & Soft Sunrise Halo */}
      <sprite ref={sunHaloRef} position={[-38, 16, -212]} scale={[78, 78, 1]}>
        <spriteMaterial
          map={spriteTex}
          color="#FFD6A0"
          transparent
          opacity={0.42}
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <mesh ref={sunDiscRef} position={[-38, 16, -210]}>
        <circleGeometry args={[12, 32]} />
        <meshBasicMaterial color="#FFE4B5" transparent opacity={0.9} fog={false} toneMapped={false} />
      </mesh>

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
              opacity={0.32}
              depthWrite={false}
              fog={false}
            />
          </sprite>
        ))}
      </group>

      {/* Night Moon Disc */}
      <mesh ref={moonDiscRef} position={[62, 17, -205]} visible={false}>
        <circleGeometry args={[6.2, 32]} />
        <meshBasicMaterial color="#E6EEFF" transparent opacity={0} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
