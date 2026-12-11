import { ArrowLeft, ArrowRight } from 'lucide-react';
import { WORLD_STAGES } from '../lib/gameWorld';

interface StageGroundNavProps {
  stageIndex: number;
  ground: 'brick' | 'grass';
  onNavigate: (index: number) => void;
}

export function StageGroundNav({
  stageIndex,
  ground,
  onNavigate,
}: StageGroundNavProps) {
  const prevStage = stageIndex > 0 ? WORLD_STAGES[stageIndex - 1] : null;
  const nextStage =
    stageIndex < WORLD_STAGES.length - 1 ? WORLD_STAGES[stageIndex + 1] : null;

  return (
    <div
      className={`absolute bottom-0 inset-x-0 h-11 z-20 flex items-center justify-center ${
        ground === 'brick' ? 'ground-brick-rows' : 'ground-grass'
      }`}
    >
      <div className="relative flex items-center justify-center w-64 h-full">
        {prevStage && (
          <button
            type="button"
            onClick={() => onNavigate(stageIndex - 1)}
            aria-label={`Go to previous world: ${prevStage.label}`}
            className="absolute left-7 sm:left-6 w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 border-2 border-white text-white flex items-center justify-center transition-all hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {nextStage && (
          <button
            type="button"
            onClick={() => onNavigate(stageIndex + 1)}
            aria-label={`Go to next world: ${nextStage.label}`}
            className="absolute right-7 sm:right-6 w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 border-2 border-white text-white flex items-center justify-center transition-all hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
