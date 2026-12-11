import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface ArcadeControlsProps {
  onPressLeft: (down: boolean) => void;
  onPressRight: (down: boolean) => void;
  onPressJump: (down: boolean) => void;
}

export function ArcadeControls({
  onPressLeft,
  onPressRight,
  onPressJump,
}: ArcadeControlsProps) {
  return (
    <div
      className="hidden lg:flex fixed bottom-14 inset-x-6 z-30 items-end justify-between pointer-events-none select-none"
      aria-label="2D Platformer Controls"
    >
      {/* Left D-Pad Cluster */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          aria-label="Walk left"
          onPointerDown={() => onPressLeft(true)}
          onPointerUp={() => onPressLeft(false)}
          onPointerLeave={() => onPressLeft(false)}
          onPointerCancel={() => onPressLeft(false)}
          className="w-11 h-11 rounded-lg bg-black/40 hover:bg-black/60 active:translate-y-0.5 border-2 border-white/60 text-white flex items-center justify-center shadow-[0_3px_0_rgba(0,0,0,0.45)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          aria-label="Walk right"
          onPointerDown={() => onPressRight(true)}
          onPointerUp={() => onPressRight(false)}
          onPointerLeave={() => onPressRight(false)}
          onPointerCancel={() => onPressRight(false)}
          className="w-11 h-11 rounded-lg bg-black/45 hover:bg-black/65 active:translate-y-0.5 border-2 border-white/65 text-white flex items-center justify-center shadow-[0_3px_0_rgba(0,0,0,0.45)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Right Jump Action Button */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        <button
          type="button"
          aria-label="Jump"
          onPointerDown={() => onPressJump(true)}
          onPointerUp={() => onPressJump(false)}
          onPointerLeave={() => onPressJump(false)}
          onPointerCancel={() => onPressJump(false)}
          className="inline-flex items-center gap-1.5 px-4 h-11 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] active:translate-y-0.5 border-2 border-white/80 text-white font-pixel text-[10px] shadow-[0_3px_0_#7F1D1D] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
        >
          <ArrowUp className="w-4 h-4" />
          <span>JUMP</span>
        </button>
      </div>
    </div>
  );
}
