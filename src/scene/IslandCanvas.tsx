import { Component, Suspense, useCallback, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { DEFAULT_CAMERA_STOPS, type CameraStop } from '../lib/cameraPath';
import { useSceneQuality } from './useSceneQuality';
import { DayNight } from './DayNight';
import { CameraRig } from './CameraRig';
import { Island, type IslandActions } from './Island';
import { AtmosphereFX } from './AtmosphereFX';
import { GrassField } from './GrassField';
import { VolumetricClouds } from './VolumetricClouds';

interface IslandCanvasProps extends IslandActions {
  night: boolean;
  exploreMode: boolean;
  progressRef: MutableRefObject<number>;
  onActiveStationChange: (index: number) => void;
}

class SafeBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export function IslandCanvas({
  night,
  exploreMode,
  progressRef,
  onActiveStationChange,
  onHoverLabel,
  onSelectProject,
  onSelectSkill,
  onSelectJourney,
  onNavigateSection,
  onChime,
  onDing,
}: IslandCanvasProps) {
  const quality = useSceneQuality();
  const [stops, setStops] = useState<readonly CameraStop[]>(DEFAULT_CAMERA_STOPS);
  const nightFactorRef = useRef(night ? 1 : 0);

  const handleStopsLoaded = useCallback((loaded: readonly CameraStop[]) => {
    setStops(loaded);
  }, []);

  const handleNightFactor = useCallback((f: number) => {
    nightFactorRef.current = f;
  }, []);

  const posterFallback = (
    <div
      className="fixed inset-0 z-0 bg-cover bg-center"
      style={{
        backgroundImage: `url('/images/himalayan-terrace-poster.png')`,
        filter: night ? 'brightness(0.45) saturate(0.85)' : 'none',
      }}
      aria-hidden="true"
    />
  );

  if (quality.tier === 'static') {
    return posterFallback;
  }

  return (
    <SafeBoundary fallback={posterFallback}>
      <div className="fixed inset-0 z-0" aria-hidden="true">
        <Canvas
          shadows={quality.shadowSize > 0 ? 'percentage' : false}
          dpr={quality.dpr}
          camera={{
            fov: 28,
            near: 0.4,
            far: 420,
            position: DEFAULT_CAMERA_STOPS[0].position,
          }}
          gl={{
            antialias: quality.tier === 'high',
            powerPreference: 'default',
            toneMapping: THREE.AgXToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <DayNight
            night={night}
            shadowSize={quality.shadowSize}
            onNightFactor={handleNightFactor}
          />
          <AtmosphereFX nightFactorRef={nightFactorRef} reducedMotion={quality.reducedMotion} />
          <VolumetricClouds nightFactorRef={nightFactorRef} reducedMotion={quality.reducedMotion} />
          <GrassField reducedMotion={quality.reducedMotion} />
          <Suspense fallback={null}>
            <Island
              nightFactorRef={nightFactorRef}
              reducedMotion={quality.reducedMotion}
              onStopsLoaded={handleStopsLoaded}
              onHoverLabel={onHoverLabel}
              onSelectProject={onSelectProject}
              onSelectSkill={onSelectSkill}
              onSelectJourney={onSelectJourney}
              onNavigateSection={onNavigateSection}
              onChime={onChime}
              onDing={onDing}
            />
          </Suspense>
          <CameraRig
            stops={stops}
            progressRef={progressRef}
            reducedMotion={quality.reducedMotion}
            exploreMode={exploreMode}
            onActiveStationChange={onActiveStationChange}
          />
          {!quality.reducedMotion && (
            <SafeBoundary fallback={null}>
              <EffectComposer multisampling={0}>
                <N8AO
                  halfRes={quality.tier !== 'high'}
                  aoRadius={0.95}
                  intensity={2.0}
                  distanceFalloff={0.78}
                  color="#121826"
                />
                <Bloom
                  mipmapBlur
                  luminanceThreshold={1.05}
                  intensity={night ? 0.9 : 0.32}
                  radius={0.62}
                />
                <Vignette eskil={false} offset={0.24} darkness={night ? 0.5 : 0.22} />
              </EffectComposer>
            </SafeBoundary>
          )}
        </Canvas>
      </div>
    </SafeBoundary>
  );
}
