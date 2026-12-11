import type { CSSProperties, MutableRefObject } from 'react';
import {
  PATROL_BUGS,
  WORLD_COINS,
  WORLD_PLATFORMS,
  getGoalFlagWorldX,
  getPlatformWorldBounds,
} from '../lib/platformerPhysics';
import { WindFlagSvgGroup } from './WindFlag';

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

export interface WorldParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  kind: 'dust' | 'sparkle';
  color: string;
  size: number;
}

interface GamePlayLayerProps {
  stageWidth: number;
  collectedCoins: ReadonlySet<string>;
  usedBlocks: ReadonlySet<string>;
  bumpedBlockId: string | null;
  goalReached: boolean;
  popups: readonly FloatingPopup[];
  particles: readonly WorldParticle[];
  bugRefs: MutableRefObject<Record<string, HTMLDivElement | null>>;
  onClickCoin: (coinId: string, x: number, y: number) => void;
  onClickBlock: (blockId: string, x: number, y: number, rewardText?: string) => void;
}

export function GamePlayLayer({
  stageWidth,
  collectedCoins,
  usedBlocks,
  bumpedBlockId,
  goalReached,
  popups,
  particles,
  bugRefs,
  onClickCoin,
  onClickBlock,
}: GamePlayLayerProps) {
  const goalX = getGoalFlagWorldX(stageWidth, 6);

  return (
    <div
      className="hidden lg:block absolute left-0 right-0 bottom-11 top-0 z-25 pointer-events-none select-none overflow-hidden"
      aria-hidden="false"
    >
      {/* Solid Jumpable Platforms: Bricks, Question Blocks, Pipes, Ledges */}
      {WORLD_PLATFORMS.map((plat) => {
        const bounds = getPlatformWorldBounds(plat, stageWidth);
        const isUsed = usedBlocks.has(plat.id);
        const isBumped = bumpedBlockId === plat.id;

        if (plat.kind === 'pipe') {
          return (
            <div
              key={plat.id}
              data-testid={`platform-${plat.id}`}
              className="absolute"
              style={{
                left: `${bounds.left}px`,
                bottom: '0px',
                width: `${plat.width}px`,
                height: `${plat.height}px`,
              }}
            >
              {/* Classic glossy 2D green warp pipe */}
              <div className="w-full h-7 rounded-t-md bg-gradient-to-r from-[#15803D] via-[#4ADE80] to-[#166534] border-[3px] border-[#14281D] shadow-md" />
              <div className="mx-1.5 h-[calc(100%-26px)] bg-gradient-to-r from-[#166534] via-[#22C55E] to-[#14532D] border-x-[3px] border-[#14281D]" />
            </div>
          );
        }

        if (plat.kind === 'question') {
          return (
            <button
              key={plat.id}
              type="button"
              onClick={() =>
                onClickBlock(
                  plat.id,
                  bounds.left + plat.width / 2,
                  bounds.top + 12,
                  plat.rewardText
                )
              }
              aria-label={
                isUsed
                  ? 'Opened mystery block'
                  : `Hit mystery block: ${plat.rewardText ?? 'Bonus'}`
              }
              title={isUsed ? 'Already discovered!' : 'Jump underneath or click!'}
              style={{
                left: `${bounds.left}px`,
                bottom: `${bounds.bottom}px`,
                width: `${plat.width}px`,
                height: `${plat.height}px`,
                transform: isBumped ? 'translateY(-14px)' : 'translateY(0px)',
              }}
              className={`pointer-events-auto absolute flex items-center justify-center rounded-sm border-[3px] border-[#2B1B0E] transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                isUsed
                  ? 'bg-[#8C6239] text-[#4E341D] shadow-[inset_0_3px_0_rgba(255,255,255,0.2)]'
                  : 'bg-[#FACC15] hover:bg-[#FDE047] text-[#78350F] shadow-[inset_0_4px_0_#FEF08A,inset_0_-4px_0_#CA8A04,0_6px_14px_rgba(0,0,0,0.3)]'
              }`}
            >
              {/* 4 pixel corner rivets */}
              <span className="absolute top-1 left-1 w-1.5 h-1.5 bg-[#2B1B0E]/60" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#2B1B0E]/60" />
              <span className="absolute bottom-1 left-1 w-1.5 h-1.5 bg-[#2B1B0E]/60" />
              <span className="absolute bottom-1 right-1 w-1.5 h-1.5 bg-[#2B1B0E]/60" />
              <span className="font-pixel text-base leading-none">
                {isUsed ? '✓' : '?'}
              </span>
            </button>
          );
        }

        if (plat.kind === 'ledge') {
          return (
            <div
              key={plat.id}
              style={{
                left: `${bounds.left}px`,
                bottom: `${bounds.bottom}px`,
                width: `${plat.width}px`,
                height: `${plat.height}px`,
              }}
              className="absolute rounded-sm bg-gradient-to-b from-[#4ADE80] to-[#16A34A] border-[3px] border-[#143322] shadow-[inset_0_4px_0_#BBF7D0,0_8px_16px_rgba(0,0,0,0.35)]"
            />
          );
        }

        // Solid terracotta brick platform
        const brickCount = Math.max(2, Math.round(plat.width / 48));
        return (
          <div
            key={plat.id}
            style={{
              left: `${bounds.left}px`,
              bottom: `${bounds.bottom}px`,
              width: `${plat.width}px`,
              height: `${plat.height}px`,
            }}
            className="absolute flex shadow-[0_8px_16px_rgba(0,0,0,0.3)]"
          >
            {Array.from({ length: brickCount }).map((_, idx) => (
              <div
                key={idx}
                className="flex-1 h-full bg-[#E26A36] border-t-4 border-l-4 border-[#FDBA8C] border-r-4 border-b-4 border-r-[#9A3412] border-b-[#9A3412]"
              />
            ))}
          </div>
        );
      })}

      {/* Collectible Spinning Coins */}
      {WORLD_COINS.map((coin) => {
        if (collectedCoins.has(coin.id)) return null;
        const left = coin.stageIndex * stageWidth + coin.xRatio * stageWidth;
        return (
          <button
            key={coin.id}
            type="button"
            onClick={() => onClickCoin(coin.id, left, coin.elevation)}
            aria-label={`Collect coin ${coin.id}`}
            style={{
              left: `${left - 16}px`,
              bottom: `${coin.elevation - 16}px`,
            }}
            className="pointer-events-auto absolute w-8 h-8 rounded-full bg-[#FFE01B] text-[#78350F] font-bold text-sm border-[2.5px] border-[#92400E] shadow-[0_0_14px_rgba(255,224,27,0.8)] animate-spin-coin flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
          >
            $
          </button>
        );
      })}

      {/* Patrolling 8-bit Code Bug Enemies (positioned at 60fps via refs) */}
      {PATROL_BUGS.map((bug) => (
        <div
          key={bug.id}
          ref={(el) => {
            bugRefs.current[bug.id] = el;
          }}
          data-testid={`patrol-${bug.id}`}
          style={{
            left: '0px',
            bottom: '0px',
          }}
          className="absolute w-11 h-10 will-change-transform"
        >
          <svg
            viewBox="0 0 48 44"
            className="w-full h-full animate-bug-waddle drop-shadow-[0_3px_4px_rgba(0,0,0,0.38)]"
          >
            {/* Antennae */}
            <path d="M16 12 L10 4" stroke="#24160E" strokeWidth="3" strokeLinecap="round" />
            <path d="M32 12 L38 4" stroke="#24160E" strokeWidth="3" strokeLinecap="round" />
            <circle cx="10" cy="4" r="2.5" fill="#FFE01B" stroke="#24160E" strokeWidth="2" />
            <circle cx="38" cy="4" r="2.5" fill="#FFE01B" stroke="#24160E" strokeWidth="2" />
            {/* Feet */}
            <ellipse cx="14" cy="39" rx="6" ry="4" fill="#24160E" />
            <ellipse cx="34" cy="39" rx="6" ry="4" fill="#24160E" />
            {/* Red beetle shell */}
            <path
              d="M8 34 C6 18 14 10 24 10 C34 10 42 18 40 34 Z"
              fill="#EF4444"
              stroke="#24160E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Angry eyebrows + eyes */}
            <circle cx="18" cy="23" r="4.5" fill="#FFFFFF" stroke="#24160E" strokeWidth="2" />
            <circle cx="30" cy="23" r="4.5" fill="#FFFFFF" stroke="#24160E" strokeWidth="2" />
            <circle cx="19" cy="23.5" r="2" fill="#111827" />
            <circle cx="29" cy="23.5" r="2" fill="#111827" />
            <path d="M13 17 L22 20" stroke="#24160E" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M35 17 L26 20" stroke="#24160E" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
      ))}

      {/* Classic End-of-Level Goal Flagpole in World 6 with Live 60fps Cloth Pennant */}
      <div
        data-testid="goal-flagpole"
        style={{ left: `${goalX}px`, bottom: '0px' }}
        className="absolute flex flex-col items-center"
      >
        <div className="w-5 h-5 rounded-full bg-[#FFE01B] border-2 border-[#78350F] shadow-[0_0_12px_rgba(255,224,27,0.8)]" />
        <div className="relative w-2 h-52 bg-gradient-to-r from-slate-200 via-white to-slate-400 border-x border-slate-700">
          <svg
            viewBox="0 0 110 56"
            className="absolute left-1.5 w-24 h-12 overflow-visible transition-all duration-500 ease-out"
            style={{ top: goalReached ? '4px' : '108px' }}
            aria-label={goalReached ? 'Stage clear flag' : 'Goal flag'}
          >
            <WindFlagSvgGroup
              anchorX={0}
              anchorY={10}
              length={88}
              height={32}
              fill={goalReached ? '#4ADE80' : '#FACC15'}
              shadowFill={goalReached ? '#15803D' : '#CA8A04'}
              stroke="#78350F"
              strokeWidth={3}
              waveSpeed={6.5}
              amplitude={7}
              swallowtail={true}
              label={goalReached ? 'CLEAR!' : 'GOAL'}
              labelColor="#451A03"
            />
          </svg>
        </div>
        <div className="w-9 h-4 bg-[#E26A36] border-2 border-[#7C2D12]" />
      </div>

      {/* Tactile Footstep Dust Puffs & Golden Sparkle Particles */}
      {particles.map((pt) => {
        const customVars = {
          left: `${pt.x}px`,
          bottom: `${pt.y}px`,
          width: `${pt.size}px`,
          height: `${pt.size}px`,
          backgroundColor: pt.color,
          '--dx': `${pt.dx}px`,
          '--dy': `${pt.dy}px`,
        } as CSSProperties;

        return (
          <span
            key={pt.id}
            style={customVars}
            className={
              pt.kind === 'dust'
                ? 'absolute rounded-full animate-dust-puff'
                : 'absolute rotate-45 shadow-[0_0_8px_rgba(255,224,27,0.9)] animate-sparkle-burst'
            }
          />
        );
      })}

      {/* Floating Arcade Score / Fact Popups */}
      {popups.map((popup) => (
        <div
          key={popup.id}
          style={{
            left: `${popup.x}px`,
            bottom: `${popup.y}px`,
            color: popup.color,
          }}
          className="absolute -translate-x-1/2 font-pixel text-[10px] sm:text-xs whitespace-nowrap drop-shadow-[0_2px_0_rgba(0,0,0,0.85)] animate-popup-rise"
        >
          {popup.text}
        </div>
      ))}
    </div>
  );
}
