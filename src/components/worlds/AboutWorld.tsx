import { PROFILE_INFO } from '../../data/portfolioData';
import {
  DistantHorizonHills,
  DriftingLeaves,
  FloatingBrickBlock,
  SpinningCoin,
  SwayingGrassTufts,
  WindBreezeStreaks,
} from '../WorldArt';
import { StageGroundNav } from '../StageGroundNav';

interface AboutWorldProps {
  onNavigate: (index: number) => void;
  onCollectCoin: () => void;
}

export function AboutWorld({ onNavigate, onCollectCoin }: AboutWorldProps) {
  return (
    <section
      id="about"
      aria-label="About Me"
      className="relative w-full lg:w-screen shrink-0 min-h-screen lg:h-screen bg-stage-meadow flex items-center justify-center overflow-hidden px-4 sm:px-8 pt-20 pb-36"
    >
      <DistantHorizonHills farColor="#065F46" nearColor="#047857" opacity={0.4} />
      <WindBreezeStreaks color="rgba(255,255,255,0.28)" />
      <DriftingLeaves tint="#A3E635" accent="#FEF08A" />
      <SwayingGrassTufts color="#14532D" highlight="#4ADE80" />

      {/* Decorative coins/bricks on smaller screens (desktop uses solid interactive GamePlayLayer) */}
      <FloatingBrickBlock
        blocks={3}
        className="hidden md:flex lg:hidden absolute top-28 left-12"
      />
      <SpinningCoin
        onCollect={onCollectCoin}
        className="sm:inline-flex lg:hidden absolute top-[24%] right-[22%]"
      />

      {/* Content */}
      <div className="relative z-20 max-w-4xl w-full mx-auto -mt-10 lg:-mt-16">
        <h2 className="font-pixel text-2xl sm:text-3xl lg:text-4xl text-[#FFE01B] text-center mb-6 sm:mb-8 drop-shadow-[0_3px_0_rgba(0,0,0,0.28)]">
          About Me
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <article className="bg-[#117A58]/90 border-2 border-white/25 arcade-panel rounded-xl p-6 sm:p-7 flex flex-col">
            <h3 className="font-pixel text-base sm:text-lg text-white mb-4">
              My Story
            </h3>
            <div className="space-y-4 text-sm text-emerald-50/95 leading-relaxed">
              {PROFILE_INFO.storyParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </article>

          <article className="bg-[#117A58]/90 border-2 border-white/25 arcade-panel rounded-xl p-6 sm:p-7 flex flex-col">
            <h3 className="font-pixel text-base sm:text-lg text-white mb-4">
              Skills
            </h3>
            <ul className="space-y-2.5 text-sm text-emerald-50/95 leading-relaxed">
              {PROFILE_INFO.skillHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="text-[#FFE01B] font-bold shrink-0" aria-hidden="true">
                    •
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>

      <StageGroundNav stageIndex={1} ground="grass" onNavigate={onNavigate} />
    </section>
  );
}
