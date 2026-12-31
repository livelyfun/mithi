import { useEffect, useState } from 'react';

export type QualityTier = 'high' | 'low' | 'static';

export interface SceneQuality {
  tier: QualityTier;
  dpr: [number, number];
  shadowSize: number;
  reducedMotion: boolean;
  webglSupported: boolean;
}

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

function detectIntegratedOrWeakGpu(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext)) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
    return /intel|hd graphics|uhd|swiftshader|llvmpipe|mesa|mali|adreno|powervr/.test(renderer);
  } catch {
    return false;
  }
}

export function useSceneQuality(): SceneQuality {
  const [quality, setQuality] = useState<SceneQuality>({
    tier: 'low',
    dpr: [1, 1],
    shadowSize: 1024,
    reducedMotion: false,
    webglSupported: true,
  });

  useEffect(() => {
    const webglSupported = detectWebGL();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const weakGpu = detectIntegratedOrWeakGpu();

    if (!webglSupported) {
      setQuality({
        tier: 'static',
        dpr: [1, 1],
        shadowSize: 0,
        reducedMotion,
        webglSupported: false,
      });
      return;
    }

    if (weakGpu || isMobile || reducedMotion) {
      setQuality({
        tier: 'low',
        dpr: [1, 1],
        shadowSize: 1024,
        reducedMotion,
        webglSupported: true,
      });
      return;
    }

    setQuality({
      tier: 'high',
      dpr: [1, 1.5],
      shadowSize: 2048,
      reducedMotion: false,
      webglSupported: true,
    });
  }, []);

  return quality;
}
