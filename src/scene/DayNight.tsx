import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

interface DayNightProps {
  night: boolean;
  shadowSize: number;
  onNightFactor?: (factor: number) => void;
}

const DAY_FOG = new THREE.Color('#D9B496');
const NIGHT_FOG = new THREE.Color('#131A29');
const SUN_DIR = new THREE.Vector3(-42, 18, -210).normalize();
const MOON_DIR = new THREE.Vector3(62, 18, -205).normalize();

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uNight;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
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
      p = m * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp((dir.y + 0.14) / 0.68, 0.0, 1.0);

    // ---- DAY: Linear-space Rayleigh + Mie Dawn Sky ----
    vec3 dayHorizon = vec3(0.70, 0.45, 0.30);   // warm #D9B496 linear
    vec3 dayRose    = vec3(0.58, 0.38, 0.36);   // soft dusty rose
    vec3 dayMidBlue = vec3(0.14, 0.28, 0.52);   // alpine blue
    vec3 dayZenith  = vec3(0.04, 0.11, 0.29);   // deep Himalayan morning zenith

    vec3 daySky = mix(dayHorizon, dayRose, smoothstep(0.0, 0.22, elev));
    daySky = mix(daySky, dayMidBlue, smoothstep(0.18, 0.48, elev));
    daySky = mix(daySky, dayZenith, smoothstep(0.45, 0.95, elev));

    // Gentle solar Mie scattering + controlled bloom-ready core
    float sunDot = max(dot(dir, uSunDir), 0.0);
    float mieBroad = pow(sunDot, 6.0) * 0.26;
    float mieTight = pow(sunDot, 48.0) * 0.55;
    float sunCore = smoothstep(0.9985, 0.9995, sunDot) * 1.45;
    float rayAngle = atan(dir.y - uSunDir.y, dir.x - uSunDir.x);
    float rays = pow(max(sin(rayAngle * 7.0 + uTime * 0.04) * 0.5 + 0.5, 0.0), 3.0)
               * pow(sunDot, 10.0) * 0.12;

    daySky += vec3(0.85, 0.52, 0.24) * (mieBroad + rays);
    daySky += vec3(1.0, 0.78, 0.48) * mieTight;
    daySky += vec3(1.0, 0.92, 0.74) * sunCore;

    // High-altitude drifting cirrus wisps
    if (dir.y > -0.02) {
      vec2 cuv = dir.xz / max(dir.y + 0.28, 0.14) * 1.45;
      cuv.x += uTime * 0.008;
      float warp = fbm(cuv * 0.65);
      float cirrus = fbm(vec2(cuv.x * 1.1 + warp * 0.9, cuv.y * 2.6));
      float mask = smoothstep(0.54, 0.84, cirrus) * smoothstep(-0.02, 0.22, dir.y);
      vec3 cColor = mix(vec3(0.68, 0.58, 0.54), vec3(0.95, 0.66, 0.42), pow(sunDot, 2.5));
      daySky = mix(daySky, cColor, mask * 0.36);
    }

    // ---- NIGHT: Linear-space Alpine Sky + Lunar Scatter + Milky Way ----
    vec3 nightHorizon = vec3(0.012, 0.020, 0.042); // matches #131A29 fog
    vec3 nightMid     = vec3(0.005, 0.010, 0.026);
    vec3 nightZenith  = vec3(0.002, 0.004, 0.013);

    vec3 nightSky = mix(nightHorizon, nightMid, smoothstep(0.0, 0.30, elev));
    nightSky = mix(nightSky, nightZenith, smoothstep(0.28, 0.95, elev));

    // Soft silvery lunar Mie scatter halo
    float moonDot = max(dot(dir, uMoonDir), 0.0);
    nightSky += vec3(0.08, 0.12, 0.24) * pow(moonDot, 6.0) * 0.35;
    nightSky += vec3(0.18, 0.24, 0.42) * pow(moonDot, 48.0) * 0.55;

    // Diagonal Milky Way dust band arching over Kanchenjunga
    vec3 mwNormal = normalize(vec3(0.58, 0.46, 0.67));
    float mwPlane = abs(dot(dir, mwNormal));
    float mwBand = exp(-mwPlane * mwPlane * 16.0) * smoothstep(-0.04, 0.25, dir.y);
    float mwNoise = fbm(dir.xy * 5.0 + dir.z * 2.8);
    float mwDust = smoothstep(0.32, 0.78, mwNoise);
    vec3 mwCol = mix(vec3(0.035, 0.055, 0.12), vec3(0.095, 0.085, 0.16), mwNoise);
    nightSky += mwCol * mwBand * mwDust * 0.85;

    // High-altitude night wisps catching moonlight
    if (dir.y > 0.0) {
      vec2 nuv = dir.xz / max(dir.y + 0.32, 0.14) * 1.4;
      nuv.x += uTime * 0.005;
      float nc = smoothstep(0.58, 0.86, fbm(nuv * 1.3)) * smoothstep(0.0, 0.22, dir.y);
      nightSky = mix(nightSky, vec3(0.035, 0.05, 0.09), nc * (0.28 + pow(moonDot, 3.0) * 0.35));
    }

    vec3 col = mix(daySky, nightSky, uNight);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vColor = aColor;
    vTwinkle = 0.60 + 0.40 * sin(uTime * (1.2 + mod(aPhase * 3.1, 2.6)) + aPhase * 6.2831);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float alpha = smoothstep(0.5, 0.04, d) * vTwinkle * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.95 + vTwinkle * 0.35), alpha);
  }
`;

export function DayNight({ night, shadowSize, onNightFactor }: DayNightProps) {
  const { scene, gl } = useThree();
  const factorRef = useRef(night ? 1 : 0);
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const skyMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const starMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const fogRef = useMemo(() => new THREE.Fog('#D9B496', 90, 275), []);

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNight: { value: night ? 1 : 0 },
      uSunDir: { value: SUN_DIR.clone() },
      uMoonDir: { value: MOON_DIR.clone() },
    }),
    []
  );

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: night ? 0.96 : 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl]
  );

  const starGeo = useMemo(() => {
    const count = 650;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color('#B8D0FF'),
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#FFF0D2'),
      new THREE.Color('#FFD199'),
    ];

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(0.02 + rand() * 0.90);
      const r = 195 + rand() * 25;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) - 10;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      sizes[i] = 1.6 + Math.pow(rand(), 2.8) * 3.8;
      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      phases[i] = rand();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, []);

  useEffect(() => {
    scene.fog = fogRef;
    return () => {
      if (scene.fog === fogRef) scene.fog = null;
      starGeo.dispose();
    };
  }, [scene, fogRef, starGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const target = night ? 1 : 0;
    factorRef.current = THREE.MathUtils.lerp(factorRef.current, target, 1 - Math.exp(-dt * 4.0));
    const f = factorRef.current;

    // Mutate the live material's cloned uniforms directly!
    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uTime.value = t;
      skyMatRef.current.uniforms.uNight.value = f;
    }
    if (starMatRef.current) {
      starMatRef.current.uniforms.uTime.value = t;
      starMatRef.current.uniforms.uOpacity.value = Math.max(0, (f - 0.16) / 0.84) * 0.96;
    }

    fogRef.color.lerpColors(DAY_FOG, NIGHT_FOG, f);
    onNightFactor?.(f);

    if (sunRef.current) {
      sunRef.current.color.lerpColors(
        new THREE.Color('#FFE0BC'),
        new THREE.Color('#9DB4FF'),
        f
      );
      sunRef.current.intensity = THREE.MathUtils.lerp(2.75, 0.88, f);
      sunRef.current.position.set(
        THREE.MathUtils.lerp(-22, 18, f),
        THREE.MathUtils.lerp(28, 32, f),
        THREE.MathUtils.lerp(26, 18, f)
      );
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerpColors(
        new THREE.Color('#A8C9EE'),
        new THREE.Color('#3E5380'),
        f
      );
      hemiRef.current.groundColor.lerpColors(
        new THREE.Color('#8C7660'),
        new THREE.Color('#1A1E28'),
        f
      );
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.95, 0.42, f);
    }
    if (starsRef.current) {
      starsRef.current.visible = f > 0.15;
    }
  });

  return (
    <>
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
        <sphereGeometry args={[1, 32, 20]} />
        <shaderMaterial
          ref={skyMatRef}
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
        />
      </mesh>

      <points ref={starsRef} geometry={starGeo} frustumCulled={false}>
        <shaderMaterial
          ref={starMatRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={starUniforms}
          vertexShader={STAR_VERTEX_SHADER}
          fragmentShader={STAR_FRAGMENT_SHADER}
          toneMapped={false}
        />
      </points>

      <hemisphereLight ref={hemiRef} args={['#A8C9EE', '#8C7660', 0.95]} />
      <directionalLight
        ref={sunRef}
        position={[-22, 28, 26]}
        intensity={2.75}
        color="#FFE0BC"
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
