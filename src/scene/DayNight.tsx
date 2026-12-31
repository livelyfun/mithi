import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

interface DayNightProps {
  night: boolean;
  shadowSize: number;
  onNightFactor?: (factor: number) => void;
}

const DAY_FOG = new THREE.Color('#D9B496');
const NIGHT_FOG = new THREE.Color('#131A29');

export const SUN_DIR = new THREE.Vector3(-64, 16, -165).normalize();
export const MOON_DIR = new THREE.Vector3(56, 20, -185).normalize();

const DAY_SUN_COLOR = new THREE.Color('#FFD8AA');
const NIGHT_MOON_COLOR = new THREE.Color('#9DB8FF');
const DAY_FILL_COLOR = new THREE.Color('#FFE4C8');
const NIGHT_FILL_COLOR = new THREE.Color('#4E6696');
const DAY_HEMI_SKY = new THREE.Color('#8AB8F0');
const NIGHT_HEMI_SKY = new THREE.Color('#30446C');
const DAY_HEMI_GND = new THREE.Color('#4A423A');
const NIGHT_HEMI_GND = new THREE.Color('#161B26');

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
  uniform sampler2D uStarMap;
  varying vec3 vWorldDir;

  const float PI = 3.14159265359;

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

  // Rotate sky direction so the NASA Milky Way galactic plane arches diagonally behind Kanchenjunga
  vec2 starMapUv(vec3 d) {
    float ca = cos(0.72), sa = sin(0.72);
    vec3 r1 = vec3(d.x, d.y * ca - d.z * sa, d.y * sa + d.z * ca);
    float cb = cos(0.45), sb = sin(0.45);
    vec3 r2 = vec3(r1.x * cb + r1.z * sb, r1.y, -r1.x * sb + r1.z * cb);
    float u = atan(r2.z, r2.x) / (2.0 * PI) + 0.5;
    float v = asin(clamp(r2.y, -1.0, 1.0)) / PI + 0.5;
    return vec2(u, v);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    // Align optical horizon to the camera's alpine vista (-0.10) so upper sky & Milky Way fill the frame
    float horizonY = max(dir.y + 0.10, 0.0);
    float elev = clamp(horizonY / 0.24, 0.0, 1.0);

    // Optical-depth airmass approximation for physical Rayleigh + Ozone scattering
    float airmass = 1.0 / (horizonY + 0.085);
    float horizonScatter = clamp(exp(-horizonY * 9.5), 0.0, 1.0);
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float antiSun = clamp(dot(dir, -normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0);

    // ---- DAY: Physical Rayleigh + Mie + Ozone Belt-of-Venus Dawn Sky ----
    vec3 dayHorizon = vec3(0.70, 0.45, 0.30);   // exact linear match to #D9B496 mountain fog
    vec3 dayApricot = vec3(0.84, 0.50, 0.28);   // warm solar horizon glow
    vec3 dayOzone   = vec3(0.48, 0.32, 0.42);   // soft pink-violet Belt of Venus opposite sun
    vec3 dayMidBlue = vec3(0.14, 0.30, 0.62);   // crisp alpine cobalt
    vec3 dayZenith  = vec3(0.035, 0.11, 0.32);  // high-altitude Himalayan morning zenith

    vec3 daySky = mix(dayZenith, dayMidBlue, smoothstep(0.28, 0.08, horizonY));
    vec3 horizTint = mix(dayHorizon, dayApricot, pow(sunDot, 1.8) * 0.80);
    horizTint = mix(horizTint, dayOzone, smoothstep(0.25, 0.95, antiSun) * smoothstep(0.0, 0.18, horizonY + 0.02) * 0.52);
    daySky = mix(daySky, horizTint, horizonScatter);
    // Hold exact uniform fog color below dir.y = -0.10 so zero mountain-base seam can ever appear
    daySky = mix(dayHorizon, daySky, smoothstep(-0.10, -0.04, dir.y));

    // Ozone twilight band slightly above the anti-solar horizon
    float beltBand = exp(-pow((horizonY - 0.09) / 0.06, 2.0)) * pow(antiSun, 1.6) * 0.20;
    daySky += vec3(0.55, 0.28, 0.38) * beltBand * smoothstep(-0.10, -0.04, dir.y);

    // Physical Mie forward scattering + limb-darkened solar disc
    float g = 0.78;
    float hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * sunDot, 1.5);
    float mieAureole = clamp(hg * 0.022, 0.0, 0.85) * (0.45 + 0.55 * clamp(airmass * 0.18, 0.0, 1.0));
    float mieTight = pow(sunDot, 96.0) * 0.65;
    float discMask = smoothstep(0.99905, 0.99945, sunDot);
    float limbDist = clamp((1.0 - sunDot) / 0.00095, 0.0, 1.0);
    float limbDark = sqrt(max(1.0 - limbDist * limbDist, 0.0));
    float sunCore = discMask * (0.72 + 0.65 * limbDark) * 2.1;

    float rayAngle = atan(dir.y - uSunDir.y, dir.x - uSunDir.x);
    float rays = pow(max(sin(rayAngle * 7.0 + uTime * 0.03) * 0.5 + 0.5, 0.0), 3.2)
               * pow(sunDot, 12.0) * 0.095;

    float aboveHoriz = smoothstep(-0.10, -0.03, dir.y);
    daySky += vec3(0.92, 0.56, 0.26) * (mieAureole + rays) * aboveHoriz;
    daySky += vec3(1.0, 0.80, 0.52) * mieTight * aboveHoriz;
    daySky += vec3(1.0, 0.93, 0.78) * sunCore * aboveHoriz;

    // High-altitude drifting cirrus wisps illuminated by rising sun
    if (dir.y > -0.08) {
      vec2 cuv = dir.xz / max(horizonY + 0.22, 0.12) * 1.48;
      cuv.x += uTime * 0.0065;
      float warp = fbm(cuv * 0.62);
      float cirrus = fbm(vec2(cuv.x * 1.15 + warp * 0.95, cuv.y * 2.75));
      float mask = smoothstep(0.55, 0.85, cirrus) * smoothstep(-0.08, 0.06, dir.y);
      vec3 cColor = mix(vec3(0.68, 0.58, 0.56), vec3(1.0, 0.68, 0.42), pow(sunDot, 2.2));
      daySky = mix(daySky, cColor, mask * 0.34);
    }

    // ---- NIGHT: NASA Deep Star Map + Horizon Airglow + Atmospheric Extinction ----
    vec3 nightHorizon = vec3(0.012, 0.020, 0.042); // exact linear match to #131A29 mountain fog
    vec3 nightMid     = vec3(0.004, 0.009, 0.026);
    vec3 nightZenith  = vec3(0.0015, 0.004, 0.012);

    vec3 nightSky = mix(nightHorizon, nightMid, smoothstep(0.0, 0.14, elev));
    nightSky = mix(nightSky, nightZenith, smoothstep(0.18, 0.95, elev));
    // Hold exact uniform fog color below dir.y = -0.10 so zero mountain-base seam can ever appear
    nightSky = mix(nightHorizon, nightSky, smoothstep(-0.10, -0.05, dir.y));

    // Horizon atmospheric extinction calibrated to camera's vista so stars & Milky Way shine above peaks
    float extinction = smoothstep(-0.10, 0.0, dir.y);
    float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
    float moonWashout = 1.0 - clamp(pow(moonDot, 4.0) * 0.62, 0.0, 0.62);

    // Sample NASA SVS Milky Way & starfield map
    vec3 starTex = texture2D(uStarMap, starMapUv(dir)).rgb;
    float texLum = dot(starTex, vec3(0.2126, 0.7152, 0.0722));
    vec3 mwReal = starTex * (1.85 + smoothstep(0.015, 0.30, texLum) * 1.45);

    // Rich Milky Way core band arching diagonally behind Kanchenjunga
    vec3 mwNormal = normalize(vec3(0.42, 0.72, 0.55));
    float mwPlane = abs(dot(dir, mwNormal));
    float mwBand = exp(-mwPlane * mwPlane * 16.0);
    float mwFbm = fbm(dir.xy * 5.8 + dir.z * 3.1);
    float mwRift = smoothstep(0.32, 0.70, fbm(dir.xy * 11.0 - dir.z * 4.2));
    vec3 mwGlow = mix(vec3(0.032, 0.050, 0.115), vec3(0.10, 0.092, 0.175), mwFbm) * mwBand * (1.0 - mwRift * 0.48);

    nightSky += (mwReal * 1.9 + mwGlow * 0.85) * extinction * moonWashout;

    // Subtle natural greenish-blue upper-atmosphere airglow band just above the horizon
    float airglowBand = exp(-pow((horizonY - 0.045) / 0.055, 2.0)) * extinction;
    nightSky += vec3(0.008, 0.022, 0.024) * airglowBand;

    // Silvery lunar Mie scattering halo around moon position
    nightSky += vec3(0.075, 0.115, 0.22) * pow(moonDot, 6.0) * 0.32 * extinction;
    nightSky += vec3(0.18, 0.24, 0.42) * pow(moonDot, 42.0) * 0.45 * extinction;

    // High-altitude night wisps catching moonlight
    if (dir.y > -0.06) {
      vec2 nuv = dir.xz / max(horizonY + 0.28, 0.14) * 1.4;
      nuv.x += uTime * 0.0045;
      float nc = smoothstep(0.58, 0.86, fbm(nuv * 1.35)) * smoothstep(-0.06, 0.08, dir.y);
      nightSky = mix(nightSky, vec3(0.030, 0.046, 0.086), nc * (0.20 + pow(moonDot, 3.0) * 0.28));
    }

    vec3 col = mix(daySky, nightSky, uNight);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aHero;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vExtinction;
  varying float vHero;
  void main() {
    vec3 dir = normalize(position);
    float alt = clamp((dir.y + 0.09) / 0.24, 0.0, 1.0);
    // Horizon extinction aligned to alpine vista so pinpoint stars shine cleanly above peaks
    vExtinction = smoothstep(-0.09, 0.01, dir.y);
    vec3 warmHorizon = mix(vec3(1.0, 0.72, 0.48), aColor, smoothstep(0.0, 0.35, alt));
    vColor = warmHorizon;
    // Stars near horizon scintillate faster due to thicker airmass
    float scintSpeed = mix(3.4, 0.9, alt);
    float scintAmp = mix(0.46, 0.16, alt);
    vTwinkle = (1.0 - scintAmp) + scintAmp * sin(uTime * (scintSpeed + mod(aPhase * 2.8, 2.1)) + aPhase * 6.2831);
    vHero = aHero;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vExtinction;
  varying float vHero;
  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    float d = length(p);
    // Crisp pinpoint Gaussian core
    float core = exp(-d * d * 24.0);
    // Subtle 4-point optical diffraction spikes only on bright 1st-magnitude hero stars
    float spikeH = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 4.5);
    float spikeV = exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 4.5);
    float spikes = (spikeH + spikeV) * 0.42 * vHero;

    float intensity = clamp(core + spikes, 0.0, 1.25);
    float alpha = intensity * smoothstep(0.5, 0.12, d) * vTwinkle * vExtinction * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.95 + vTwinkle * 0.35 + vHero * 0.35), alpha);
  }
`;

export function DayNight({ night, shadowSize, onNightFactor }: DayNightProps) {
  const { scene, gl } = useThree();
  const factorRef = useRef(night ? 1 : 0);
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  const fillRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const skyMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const starMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const fogRef = useMemo(() => new THREE.Fog('#D9B496', 135, 340), []);

  const starMapTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('/textures/space/starmap.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }, []);

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNight: { value: night ? 1 : 0 },
      uSunDir: { value: SUN_DIR.clone() },
      uMoonDir: { value: MOON_DIR.clone() },
      uStarMap: { value: starMapTex },
    }),
    [starMapTex]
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
    const count = 3200;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const heroes = new Float32Array(count);

    // Authentic B-V blackbody stellar color palette
    const palette = [
      new THREE.Color('#9BB8FF'),
      new THREE.Color('#CAD8FF'),
      new THREE.Color('#F8F7FF'),
      new THREE.Color('#FFF1D6'),
      new THREE.Color('#FFD2A1'),
      new THREE.Color('#FFB56C'),
    ];

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const theta = rand() * Math.PI * 2;
      const cosPhi = -0.09 + rand() * 1.09;
      const phi = Math.acos(THREE.MathUtils.clamp(cosPhi, -0.09, 1.0));
      const r = 198 + rand() * 26;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      // Power-law magnitude distribution: crisp pinpoint stars + 40 bright hero stars
      const isHero = i < 40;
      if (isHero) {
        sizes[i] = 3.6 + rand() * 1.6;
        heroes[i] = 1.0;
      } else {
        sizes[i] = 1.25 + Math.pow(rand(), 3.0) * 2.1;
        heroes[i] = 0.0;
      }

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
    geo.setAttribute('aHero', new THREE.BufferAttribute(heroes, 1));
    return geo;
  }, []);

  useEffect(() => {
    scene.fog = fogRef;
    return () => {
      if (scene.fog === fogRef) scene.fog = null;
      starGeo.dispose();
      starMapTex.dispose();
    };
  }, [scene, fogRef, starGeo, starMapTex]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const target = night ? 1 : 0;
    factorRef.current = THREE.MathUtils.lerp(factorRef.current, target, 1 - Math.exp(-dt * 4.0));
    const f = factorRef.current;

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
      sunRef.current.color.lerpColors(DAY_SUN_COLOR, NIGHT_MOON_COLOR, f);
      sunRef.current.intensity = THREE.MathUtils.lerp(3.15, 1.05, f);
      // Synced 3/4 cross-lighting matching sky sun (upper-left) and moon (upper-right)
      sunRef.current.position.set(
        THREE.MathUtils.lerp(-34, 28, f),
        THREE.MathUtils.lerp(24, 26, f),
        THREE.MathUtils.lerp(-10, -12, f)
      );
    }
    if (fillRef.current) {
      fillRef.current.color.lerpColors(DAY_FILL_COLOR, NIGHT_FILL_COLOR, f);
      fillRef.current.intensity = THREE.MathUtils.lerp(0.38, 0.14, f);
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerpColors(DAY_HEMI_SKY, NIGHT_HEMI_SKY, f);
      hemiRef.current.groundColor.lerpColors(DAY_HEMI_GND, NIGHT_HEMI_GND, f);
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.58, 0.24, f);
    }
    if (starsRef.current) {
      starsRef.current.visible = f > 0.15;
    }
  });

  return (
    <>
      <Suspense fallback={null}>
        <Environment
          files={night ? '/hdr/night.hdr' : '/hdr/dawn.hdr'}
          environmentIntensity={night ? 0.42 : 0.88}
        />
      </Suspense>

      <mesh scale={[310, 310, 310]} frustumCulled={false}>
        <sphereGeometry args={[1, 48, 32]} />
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

      <hemisphereLight ref={hemiRef} args={['#8AB8F0', '#4A423A', 0.58]} />
      {/* Soft non-shadow bounce fill preserving front architectural readability without washing out contrast */}
      <directionalLight ref={fillRef} position={[24, 10, 32]} intensity={0.38} color="#FFE4C8" />
      <directionalLight
        ref={sunRef}
        position={[-34, 24, -10]}
        intensity={3.15}
        color="#FFD8AA"
        castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 2048, shadowSize || 2048]}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={17}
        shadow-camera-bottom={-14}
        shadow-camera-near={4}
        shadow-camera-far={90}
        shadow-bias={-0.00015}
        shadow-normalBias={0.028}
        shadow-radius={2.2}
      />
    </>
  );
}
