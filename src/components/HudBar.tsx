import { Star, Volume2, VolumeX } from 'lucide-react';
import { WORLD_STAGES } from '../lib/gameWorld';

interface HudBarProps {
  activeStage: number;
  progressPercent: number;
  score: number;
  coinsCollected: number;
  totalCoins: number;
  bugsFixed: number;
  totalBugs: number;
  goalReached: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectStage: (index: number) => void;
}

export function HudBar({
  activeStage,
  progressPercent,
  score,
  coinsCollected,
  totalCoins,
  bugsFixed,
  totalBugs,
  goalReached,
  soundEnabled,
  onToggleSound,
  onSelectStage,
}: HudBarProps) {
  return (
    <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-7 py-3.5 flex items-center justify-between gap-4 sm:gap-6 pointer-events-none">
      {/* Zone 1: Arcade Player Name + Score */}
      <div className="pointer-events-auto flex items-center gap-4 shrink-0">
        <button
          type="button"
          onClick={() => onSelectStage(0)}
          className="font-pixel text-sm sm:text-base tracking-wide text-white uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.55)] hover:text-[#FFE01B] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFE01B] rounded px-1 py-1"
        >
          MITHLESH
        </button>

        <div className="hidden sm:flex flex-col leading-none drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">
          <span className="font-pixel text-[8px] text-white/80 uppercase">
            WORLD 1-{activeStage + 1}
          </span>
          <span
            data-testid="hud-score"
            className="font-pixel text-[11px] text-[#FFE01B] tabular-nums mt-1"
          >
            {String(score).padStart(6, '0')}
          </span>
        </div>
      </div>

      {/* Zone 2: Clean single-line World Map Nav (desktop) */}
      <nav
        aria-label="Portfolio worlds"
        className="hidden lg:flex items-center gap-5 pointer-events-auto"
      >
        {WORLD_STAGES.map((stage, idx) => {
          const isActive = idx === activeStage;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(idx)}
              aria-current={isActive ? 'step' : undefined}
              className={`text-[13px] font-medium tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] transition-colors cursor-pointer whitespace-nowrap shrink-0 pb-1 border-b-2 focus-visible:outline-2 focus-visible:outline-[#FFE01B] ${
                isActive
                  ? 'text-[#FFE01B] border-[#FFE01B]'
                  : 'text-white/90 border-transparent hover:text-white hover:border-white/60'
              }`}
            >
              {stage.shortLabel}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Coins, Bugs Fixed, 8-Bit Sound, Level Progress Bar */}
      <div className="pointer-events-auto flex items-center gap-3 shrink-0">
        <div
          aria-label={`Coins collected: ${coinsCollected} of ${totalCoins}`}
          data-testid="hud-coins"
          className="hidden md:inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#FFE01B] drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] tabular-nums whitespace-nowrap"
        >
          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#FFE01B] text-[#78350F] font-sans font-extrabold text-[10px] border border-[#78350F]">
            $
          </span>
          <span>
            {coinsCollected}/{totalCoins}
          </span>
        </div>

        <div
          aria-label={`Code bugs fixed: ${bugsFixed} of ${totalBugs}`}
          data-testid="hud-bugs"
          className="hidden xl:inline-flex items-center gap-1 font-pixel text-[10px] text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] tabular-nums whitespace-nowrap"
        >
          <Star className="w-3.5 h-3.5 text-[#FFE01B] fill-[#FFE01B]" />
          <span>
            {bugsFixed}/{totalBugs}
          </span>
        </div>

        {goalReached && (
          <span className="hidden sm:inline-block font-pixel text-[9px] text-[#FFE01B] drop-shadow-[0_2px_0_rgba(0,0,0,0.7)] whitespace-nowrap">
            CLEAR!
          </span>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute 8-bit sound effects' : 'Enable 8-bit sound effects'}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Mute 8-bit SFX (M)' : 'Enable 8-bit SFX (M)'}
          className="w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 border-2 border-white/50 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] shrink-0"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <div
          role="progressbar"
          aria-label="Portfolio exploration progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          data-testid="hud-progress"
          className="w-24 sm:w-36 h-4 rounded-full bg-black/35 border-2 border-white p-0.5 shadow-[0_2px_8px_rgba(0,0,0,0.35)] overflow-hidden shrink-0"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FF6B00] to-[#FF9500] transition-all duration-150 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </header>
  );
}
