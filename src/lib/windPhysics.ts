export interface ClothFlagParams {
  anchorX: number;
  anchorY: number;
  length: number;
  height: number;
  timeSec: number;
  phaseOffset?: number;
  waveSpeed?: number;
  waveCycles?: number;
  amplitude?: number;
  taper?: number;
  swallowtail?: boolean;
}

export interface ClothFlagGeometry {
  fillPath: string;
  stripePath: string;
  shadowPath: string;
}

/**
 * Smooth organic wind gust multiplier (0.65..1.65) combining steady breeze
 * with overlapping low-frequency gust swells.
 */
export function computeWindStrength(timeSec: number): number {
  const slowGust = Math.sin(timeSec * 0.9) * 0.32;
  const mediumGust = Math.sin(timeSec * 2.15 + 1.1) * 0.18;
  const ripple = Math.sin(timeSec * 4.3 + 2.4) * 0.06;
  return Math.max(0.55, Math.min(1.75, 1.05 + slowGust + mediumGust + ripple));
}

/**
 * Generates realistic traveling-wave SVG paths for a wind-blown flag anchored at
 * (anchorX, anchorY). Displacement is strictly 0 at the flagpole edge (u = 0)
 * and grows smoothly toward the fluttering tail (u = 1).
 */
export function buildClothFlagGeometry(params: ClothFlagParams): ClothFlagGeometry {
  const {
    anchorX,
    anchorY,
    length,
    height,
    timeSec,
    phaseOffset = 0,
    waveSpeed = 6.4,
    waveCycles = 1.45,
    amplitude = 7.5,
    taper = 0.22,
    swallowtail = true,
  } = params;

  const segments = 8;
  const gust = computeWindStrength(timeSec + phaseOffset * 0.3);
  const topPts: Array<{ x: number; y: number }> = [];
  const midPts: Array<{ x: number; y: number }> = [];
  const botPts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const envelope = Math.pow(u, 1.25);
    const wavePhase = u * Math.PI * 2 * waveCycles - timeSec * waveSpeed + phaseOffset;
    const primaryWave = Math.sin(wavePhase) * amplitude * gust * envelope;
    const secondaryWave = Math.sin(wavePhase * 1.9 + 0.7) * (amplitude * 0.28) * envelope;
    const dy = primaryWave + secondaryWave;

    // Subtle wind lift + cloth foreshortening when curving
    const lift = -u * (gust - 0.85) * 4.5;
    const foreshorten = Math.abs(Math.cos(wavePhase)) * 1.6 * u;
    const x = anchorX + u * length - foreshorten;
    const halfH = (height * 0.5) * (1 - taper * u);
    const centerY = anchorY + height * 0.5 + dy + lift;

    topPts.push({ x, y: centerY - halfH });
    midPts.push({ x, y: centerY });
    botPts.push({ x, y: centerY + halfH });
  }

  const fmt = (pt: { x: number; y: number }) =>
    `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;

  const topLine = topPts.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${fmt(pt)}`).join(' ');
  const tailNotch = swallowtail
    ? (() => {
        const lastMid = midPts[segments];
        const notchPt = { x: lastMid.x - length * 0.16, y: lastMid.y };
        return ` L${fmt(notchPt)}`;
      })()
    : '';
  const botLine = [...botPts]
    .reverse()
    .map((pt) => `L${fmt(pt)}`)
    .join(' ');

  const fillPath = `${topLine}${tailNotch} ${botLine} Z`;

  // Decorative center stripe following the exact cloth wave
  const stripePts = midPts.slice(1, segments);
  const stripePath = stripePts
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${fmt(pt)}`)
    .join(' ');

  // Soft fold shadow band on lower third of cloth for 3D ripple realism
  const shadowTop = midPts.map((pt, idx) => ({
    x: pt.x,
    y: pt.y + (botPts[idx].y - pt.y) * 0.35,
  }));
  const shadowPath =
    shadowTop.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${fmt(pt)}`).join(' ') +
    ' ' +
    [...botPts]
      .reverse()
      .map((pt) => `L${fmt(pt)}`)
      .join(' ') +
    ' Z';

  return { fillPath, stripePath, shadowPath };
}
