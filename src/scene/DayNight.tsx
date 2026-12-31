import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

interface DayNightProps {
  night: boolean;
  shadowSize: number;
  onNightFactor?: (factor: number) => void;
}

const DAY_COLORS = {
  skyTop: new THREE.Color('#6FA4D6'),
  skyHorizon: new THREE.Color('#F6C9A8'),
  fog: new THREE.Color('#F6C9A8'),
  sun: new THREE.Color('#FFE2C0'),
  hemiSky: new THREE.Color('#A8C9EE'),
  hemiGround: new THREE.Color('#8C7660'),
};

const NIGHT_COLORS = {
  skyTop: new THREE.Color('#0E1424'),
  skyHorizon: new THREE.Color('#2B3440'),
  fog: new THREE.Color('#2B3440'),
  sun: new THREE.Color('#9DB4FF'),
  hemiSky: new THREE.Color('#3E5380'),
  hemiGround: new THREE.Color('#1A1E28'),
};

export function DayNight({ night, shadowSize, onNightFactor }: DayNightProps) {
  const { scene } = useThree();
  const factorRef = useRef(night ? 1 : 0);
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const fogRef = useMemo(() => new THREE.Fog('#F6C9A8', 85, 265), []);

  const skyUniforms = useMemo(
    () => ({
      uTop: { value: DAY_COLORS.skyTop.clone() },
      uHorizon: { value: DAY_COLORS.skyHorizon.clone() },
    }),
    []
  );

  const starGeo = useMemo(() => {
    const count = 480;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(THREE.MathUtils.randFloat(0.02, 0.92));
      const r = 195 + Math.random() * 25;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) - 8;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    scene.fog = fogRef;
    return () => {
      if (scene.fog === fogRef) scene.fog = null;
      starGeo.dispose();
    };
  }, [scene, fogRef, starGeo]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = night ? 1 : 0;
    factorRef.current = THREE.MathUtils.lerp(factorRef.current, target, 1 - Math.exp(-dt * 3.5));
    const f = factorRef.current;

    skyUniforms.uTop.value.lerpColors(DAY_COLORS.skyTop, NIGHT_COLORS.skyTop, f);
    skyUniforms.uHorizon.value.lerpColors(DAY_COLORS.skyHorizon, NIGHT_COLORS.skyHorizon, f);
    fogRef.color.lerpColors(DAY_COLORS.fog, NIGHT_COLORS.fog, f);
    onNightFactor?.(f);

    if (sunRef.current) {
      sunRef.current.color.lerpColors(DAY_COLORS.sun, NIGHT_COLORS.sun, f);
      sunRef.current.intensity = THREE.MathUtils.lerp(2.7, 0.85, f);
      sunRef.current.position.set(
        THREE.MathUtils.lerp(-22, 18, f),
        THREE.MathUtils.lerp(28, 32, f),
        THREE.MathUtils.lerp(26, 18, f)
      );
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerpColors(DAY_COLORS.hemiSky, NIGHT_COLORS.hemiSky, f);
      hemiRef.current.groundColor.lerpColors(DAY_COLORS.hemiGround, NIGHT_COLORS.hemiGround, f);
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.95, 0.42, f);
    }
    if (starsRef.current) {
      const mat = starsRef.current.material as THREE.PointsMaterial;
      mat.opacity = Math.max(0, (f - 0.25) / 0.75) * 0.88;
      starsRef.current.visible = f > 0.2;
    }
  });

  return (
    <>
      {/* Procedural HDRI Environment IBL (bakes once per Dawn/Night toggle) */}
      <Environment key={night ? 'env-night' : 'env-day'} resolution={256} frames={1}>
        {night ? (
          <>
            <Lightformer form="ring" intensity={0.9} color="#1B2845" position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={30} />
            <Lightformer form="circle" intensity={2.6} color="#B2C8FF" position={[18, 12, -20]} scale={10} />
            <Lightformer form="rect" intensity={0.55} color="#2B3440" position={[0, 2, -24]} scale={[50, 12, 1]} />
            <Lightformer form="rect" intensity={0.45} color="#6E4A28" position={[0, -10, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[32, 32, 1]} />
          </>
        ) : (
          <>
            <Lightformer form="ring" intensity={1.8} color="#8FB8DE" position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={30} />
            <Lightformer form="circle" intensity={5.2} color="#FFE0B0" position={[-18, 10, -22]} scale={12} />
            <Lightformer form="rect" intensity={1.4} color="#F6C9A8" position={[0, 1, -24]} scale={[55, 14, 1]} />
            <Lightformer form="rect" intensity={0.85} color="#8C6A4F" position={[0, -10, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[34, 34, 1]} />
          </>
        )}
      </Environment>

      <mesh scale={[300, 300, 300]} frustumCulled={false}>
        <sphereGeometry args={[1, 24, 16]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vWorldPos;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldPos = wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `}
          fragmentShader={`
            uniform vec3 uTop;
            uniform vec3 uHorizon;
            varying vec3 vWorldPos;
            void main() {
              float h = clamp((normalize(vWorldPos).y + 0.22) / 0.56, 0.0, 1.0);
              vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 1.0, h));
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      <points ref={starsRef} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          color="#F0F5FF"
          size={2.2}
          sizeAttenuation={false}
          fog={false}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>

      <hemisphereLight ref={hemiRef} args={['#A8C9EE', '#8C7660', 0.95]} />
      <directionalLight
        ref={sunRef}
        position={[-22, 28, 26]}
        intensity={2.7}
        color="#FFE2C0"
        castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 1024, shadowSize || 1024]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-16}
        shadow-camera-near={2}
        shadow-camera-far={95}
        shadow-bias={-0.0005}
        shadow-radius={3.5}
      />
    </>
  );
}
