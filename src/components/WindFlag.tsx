import { useEffect, useRef } from 'react';
import { buildClothFlagGeometry } from '../lib/windPhysics';

interface WindFlagSvgGroupProps {
  anchorX: number;
  anchorY: number;
  length: number;
  height: number;
  fill: string;
  shadowFill: string;
  stroke?: string;
  strokeWidth?: number;
  stripeColor?: string;
  phaseOffset?: number;
  waveSpeed?: number;
  amplitude?: number;
  swallowtail?: boolean;
  label?: string;
  labelColor?: string;
}

/**
 * Real-time 60fps traveling-wave SVG cloth flag (updates DOM path directly,
 * zero React state updates inside requestAnimationFrame).
 */
export function WindFlagSvgGroup({
  anchorX,
  anchorY,
  length,
  height,
  fill,
  shadowFill,
  stroke = '#3B2A14',
  strokeWidth = 3.5,
  stripeColor,
  phaseOffset = 0,
  waveSpeed = 6.6,
  amplitude = 8,
  swallowtail = true,
  label,
  labelColor = '#78350F',
}: WindFlagSvgGroupProps) {
  const fillRef = useRef<SVGPathElement | null>(null);
  const shadowRef = useRef<SVGPathElement | null>(null);
  const stripeRef = useRef<SVGPathElement | null>(null);
  const labelRef = useRef<SVGTextElement | null>(null);

  const initial = buildClothFlagGeometry({
    anchorX,
    anchorY,
    length,
    height,
    timeSec: 0,
    phaseOffset,
    waveSpeed,
    amplitude,
    swallowtail,
  });

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const geom = buildClothFlagGeometry({
        anchorX,
        anchorY,
        length,
        height,
        timeSec: t,
        phaseOffset,
        waveSpeed,
        amplitude,
        swallowtail,
      });

      if (fillRef.current) fillRef.current.setAttribute('d', geom.fillPath);
      if (shadowRef.current) shadowRef.current.setAttribute('d', geom.shadowPath);
      if (stripeRef.current) stripeRef.current.setAttribute('d', geom.stripePath);
      if (labelRef.current) {
        const waveY = Math.sin(0.55 * Math.PI * 2 - t * waveSpeed + phaseOffset) * (amplitude * 0.35);
        labelRef.current.setAttribute(
          'transform',
          `translate(0, ${waveY.toFixed(1)})`
        );
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [anchorX, anchorY, length, height, phaseOffset, waveSpeed, amplitude, swallowtail]);

  return (
    <g>
      <path
        ref={fillRef}
        d={initial.fillPath}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path ref={shadowRef} d={initial.shadowPath} fill={shadowFill} opacity="0.45" />
      {stripeColor && (
        <path
          ref={stripeRef}
          d={initial.stripePath}
          fill="none"
          stroke={stripeColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {label && (
        <text
          ref={labelRef}
          x={anchorX + length * 0.42}
          y={anchorY + height * 0.56}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={labelColor}
          fontSize="10"
          fontFamily="'Press Start 2P', monospace"
        >
          {label}
        </text>
      )}
    </g>
  );
}
