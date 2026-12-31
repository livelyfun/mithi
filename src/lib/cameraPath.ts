export type StationId =
  | 'hero'
  | 'about'
  | 'journey'
  | 'projects'
  | 'skills'
  | 'contact'
  | 'summit';

export interface CameraStop {
  position: [number, number, number];
  look: [number, number, number];
  dwell: number;
  fov: number;
  section: StationId;
  label: string;
}

export const STATIONS: readonly { id: StationId; label: string; shortLabel: string }[] = [
  { id: 'hero', label: 'Himalayan Terrace', shortLabel: 'Start' },
  { id: 'about', label: 'Chiya Pasal · About', shortLabel: 'About' },
  { id: 'journey', label: 'Chortens · Journey', shortLabel: 'Journey' },
  { id: 'projects', label: 'Ghatta · Projects', shortLabel: 'Projects' },
  { id: 'skills', label: 'Stupa · Skills', shortLabel: 'Skills' },
  { id: 'contact', label: 'Hulak Ghar · Contact', shortLabel: 'Contact' },
  { id: 'summit', label: 'Summit · Build Together', shortLabel: 'Summit' },
] as const;

/**
 * Fallback camera stops in glTF Y-up coordinates: (bx, bz, -by)
 * matching blender/scripts/15_hotspots_camera.py.
 */
export const DEFAULT_CAMERA_STOPS: readonly CameraStop[] = [
  {
    section: 'hero',
    label: 'Himalayan Terrace',
    position: [0.0, 24.0, 96.0],
    look: [0.0, 2.2, -2.0],
    dwell: 0.3,
    fov: 28,
  },
  {
    section: 'about',
    label: 'Chiya Pasal',
    position: [5.2, 6.4, 26.8],
    look: [0.8, 3.2, 7.8],
    dwell: 0.35,
    fov: 28,
  },
  {
    section: 'journey',
    label: 'Milestone Chortens',
    position: [24.5, 7.2, 11.5],
    look: [7.6, 2.8, 1.0],
    dwell: 0.35,
    fov: 28,
  },
  {
    section: 'projects',
    label: 'Ghatta Workshop',
    position: [19.5, 8.8, 11.2],
    look: [7.2, 4.0, -4.4],
    dwell: 0.35,
    fov: 28,
  },
  {
    section: 'skills',
    label: 'Stupa Courtyard',
    position: [-22.5, 11.4, 15.5],
    look: [-6.4, 7.6, -1.0],
    dwell: 0.35,
    fov: 28,
  },
  {
    section: 'contact',
    label: 'Hulak Ghar',
    position: [-21.0, 12.6, 6.5],
    look: [-4.6, 8.0, -6.8],
    dwell: 0.35,
    fov: 28,
  },
  {
    section: 'summit',
    label: 'Summit',
    position: [12.5, 18.2, 21.0],
    look: [0.0, 10.6, -7.2],
    dwell: 0.4,
    fov: 28,
  },
];

/**
 * Maps raw scroll progress (0..1) to spline parameter t (0..1) so the camera
 * pauses briefly ("dwells") at each landmark before easing smoothly to the next.
 */
export function mapProgressWithDwell(
  p: number,
  stops: readonly CameraStop[] = DEFAULT_CAMERA_STOPS
): { t: number; index: number; local: number } {
  const n = Math.max(1, stops.length - 1);
  const clamped = Math.min(Math.max(p, 0), 1);
  if (clamped >= 1) {
    return { t: 1, index: stops.length - 1, local: 0 };
  }
  const scaled = clamped * n;
  const seg = Math.min(Math.floor(scaled), n - 1);
  const local = scaled - seg;
  const dwell = Math.min(Math.max(stops[seg]?.dwell ?? 0, 0), 0.85);
  const move = local < dwell ? 0 : (local - dwell) / (1 - dwell);
  const eased = move * move * (3 - 2 * move);
  const activeIndex = move > 0.5 ? Math.min(seg + 1, stops.length - 1) : seg;
  return { t: (seg + eased) / n, index: activeIndex, local };
}

export function getScrollProgressForStop(index: number, total: number = DEFAULT_CAMERA_STOPS.length): number {
  if (total <= 1) return 0;
  const clamped = Math.min(Math.max(index, 0), total - 1);
  return clamped / (total - 1);
}
