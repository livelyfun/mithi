import { Component, Suspense, useCallback, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_CAMERA_STOPS, type CameraStop } from '../lib/cameraPath';
import { useSceneQuality } from './useSceneQuality';
import { DayNight } from './DayNight';
import { CameraRig } from './CameraRig';
import { Island, type IslandActions } from './Island';

interface IslandCanvasProps extends IslandActions {
  night: boolean;
  progressRef: MutableRefObject<number>;
  onActiveStationChange: (index: number) => void;
}

class CanvasErrorBoundary extends Component<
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
  progressRef,
  onActiveStationChange,
  onHoverLabel,
  onSelectProject,
  onSelectSkill,
  onSelectJourney,
  onNavigateSection,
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
    <CanvasErrorBoundary fallback={posterFallback}>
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
            />
          </Suspense>
          <CameraRig
            stops={stops}
            progressRef={progressRef}
            reducedMotion={quality.reducedMotion}
            onActiveStationChange={onActiveStationChange}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
