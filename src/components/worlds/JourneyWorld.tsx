import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  GraduationCap,
} from 'lucide-react';
import {
  JOURNEY_SLIDES,
  PROFILE_INFO,
  SHIPPED_LIVE_SITES,
} from '../../data/portfolioData';
import {
  BushIllustration,
  CaveAtmosphere,
  FirefliesLayer,
  FloatingBrickBlock,
  HillIllustration,
  SpinningCoin,
} from '../WorldArt';
import { StageGroundNav } from '../StageGroundNav';

interface JourneyWorldProps {
  onNavigate: (index: number) => void;
  onCollectCoin: () => void;
  onInteract: () => void;
}

export function JourneyWorld({
  onNavigate,
  onCollectCoin,
  onInteract,
}: JourneyWorldProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const current = JOURNEY_SLIDES[activeSlide];

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + JOURNEY_SLIDES.length) % JOURNEY_SLIDES.length;
    setActiveSlide(wrapped);
    onInteract();
  };

  return (
    <section
      id="journey"
      aria-label="Education and Engineering Craft"
      className="relative w-full lg:w-screen shrink-0 min-h-screen lg:h-screen bg-stage-cave flex items-center justify-center overflow-hidden px-4 sm:px-8 pt-20 pb-36"
    >
      {/* Living Cave Stalactites, Drifting Mist & Fireflies */}
      <CaveAtmosphere />
      <FirefliesLayer count={7} />

      {/* Background Scenery matching Gamefolio dark cave stage */}
      <div className="hidden sm:flex lg:hidden items-center gap-2 absolute top-[24%] left-[10%]">
        <SpinningCoin onCollect={onCollectCoin} />
        <SpinningCoin onCollect={onCollectCoin} />
        <SpinningCoin onCollect={onCollectCoin} />
      </div>

      <FloatingBrickBlock
        blocks={3}
        className="hidden md:flex lg:hidden absolute top-[39%] left-12"
      />

      <BushIllustration className="hidden md:block absolute bottom-9 right-44 lg:right-52 w-32 z-10" />
      <HillIllustration className="hidden sm:block absolute bottom-9 right-4 lg:right-10 w-44 lg:w-52 z-10" />

      {/* Center Content */}
      <div className="relative z-20 max-w-3xl w-full mx-auto text-center -mt-10 lg:-mt-16">
        <h2 className="font-pixel text-2xl sm:text-3xl lg:text-4xl text-[#FFE01B] mb-6 drop-shadow-[0_3px_0_rgba(255,255,255,0.08)]">
          Education &amp; Craft
        </h2>

        <div
          role="region"
          aria-label="Education and engineering highlights"
          className="relative bg-[#1C1A59] border-2 border-indigo-300/30 arcade-panel rounded-xl px-6 sm:px-12 py-7 sm:py-8 max-w-2xl mx-auto"
        >
          <button
            type="button"
            onClick={() => goTo(activeSlide - 1)}
            aria-label="Previous highlight"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => goTo(activeSlide + 1)}
            aria-label="Next highlight"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Emblem or Real Profile Photo */}
          <div className="mx-auto w-16 h-16 rounded-full overflow-hidden border-2 border-[#FFE01B]/80 bg-indigo-950 flex items-center justify-center shadow-md">
            {current.badgeType === 'photo' ? (
              <img
                src={PROFILE_INFO.profileImage}
                alt="Portrait of Mithlesh Kumar Das"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : current.badgeType === 'craft' ? (
              <Code2 className="w-7 h-7 text-[#FFE01B]" />
            ) : (
              <GraduationCap className="w-7 h-7 text-[#FFE01B]" />
            )}
          </div>

          <p className="text-sm sm:text-[15px] text-white/95 max-w-lg mx-auto mt-4 leading-relaxed">
            “{current.quote}”
          </p>

          <h3 className="font-pixel text-xs sm:text-base text-[#FFE01B] mt-5">
            {current.href ? (
              <a
                href={current.href}
                target="_blank"
                rel="noreferrer"
                className="hover:underline inline-flex items-center gap-1.5"
              >
                <span>{current.title}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              current.title
            )}
          </h3>

          <p className="text-xs sm:text-sm text-indigo-200 mt-1.5">
            {current.subtitle}
          </p>

          {/* Dot Indicators */}
          <div
            role="tablist"
            aria-label="Select education or engineering slide"
            className="flex items-center justify-center gap-2.5 mt-5"
          >
            {JOURNEY_SLIDES.map((slide, idx) => {
              const selected = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show highlight: ${slide.title}`}
                  onClick={() => goTo(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] ${
                    selected
                      ? 'w-7 bg-white'
                      : 'w-2.5 bg-white/35 hover:bg-white/70'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Shipped Production Strip (matches Gamefolio "Trusted By" row) */}
        <div className="mt-7">
          <h3 className="font-pixel text-sm sm:text-base text-white mb-4">
            Shipped Live
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
            {SHIPPED_LIVE_SITES.map((site) => (
              <a
                key={site.name}
                href={site.href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white transition-colors"
              >
                <span
                  className="w-3.5 h-3.5 rounded-sm shrink-0 transition-transform group-hover:scale-110"
                  style={{ backgroundColor: site.accentColor }}
                  aria-hidden="true"
                />
                <span>{site.name}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <StageGroundNav stageIndex={4} ground="brick" onNavigate={onNavigate} />
    </section>
  );
}
