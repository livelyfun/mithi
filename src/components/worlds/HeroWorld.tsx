import { PROFILE_INFO } from '../../data/portfolioData';
import {
  BushIllustration,
  CastleIllustration,
  CloudIllustration,
  DistantHorizonHills,
  SkyBirds,
  SpinningCoin,
  SunIllustration,
  TreeIllustration,
  WindBreezeStreaks,
} from '../WorldArt';
import { StageGroundNav } from '../StageGroundNav';

interface HeroWorldProps {
  onNavigate: (index: number) => void;
  onCollectCoin: () => void;
}

export function HeroWorld({ onNavigate, onCollectCoin }: HeroWorldProps) {
  return (
    <section
      id="hero"
      aria-label="Home — Mithlesh Kumar Das"
      className="relative w-full lg:w-screen shrink-0 min-h-screen lg:h-screen bg-stage-sky flex items-center justify-center overflow-hidden px-4 sm:px-8 pt-20 pb-36"
    >
      {/* Atmospheric Horizon & Living Sky Layer */}
      <DistantHorizonHills farColor="#1E40AF" nearColor="#1D4ED8" opacity={0.28} />
      <WindBreezeStreaks color="rgba(255,255,255,0.4)" />
      <CloudIllustration
        mode="cross"
        duration="20s"
        delay="-5s"
        className="absolute top-16 left-0 w-28 sm:w-36 opacity-95"
      />
      <CloudIllustration
        mode="cross"
        duration="28s"
        delay="-16s"
        className="hidden md:block absolute top-28 left-0 w-24 opacity-85"
      />
      <CloudIllustration
        mode="cross"
        duration="36s"
        delay="-28s"
        className="hidden lg:block absolute top-40 left-0 w-20 opacity-65"
      />
      <SkyBirds top="19%" duration="15s" delay="-4s" />
      <SunIllustration className="absolute top-16 right-6 sm:right-12 w-20 h-20 sm:w-28 sm:h-28" />

      <CastleIllustration className="hidden sm:block absolute bottom-9 left-3 lg:left-14 w-56 md:w-72 lg:w-[340px] z-10" />
      <BushIllustration className="hidden md:block absolute bottom-9 right-32 lg:right-44 w-32 lg:w-36 z-10" />
      <TreeIllustration className="hidden sm:block absolute bottom-9 right-3 lg:right-10 w-28 lg:w-36 z-10" />

      {/* Center Hero Content */}
      <div className="relative z-20 max-w-4xl mx-auto text-center -mt-6 sm:-mt-12">
        <div className="relative inline-block">
          <h1 className="font-pixel text-2xl sm:text-4xl lg:text-[46px] text-white uppercase leading-snug tracking-wide text-balance drop-shadow-[0_4px_0_rgba(15,23,42,0.22)]">
            {PROFILE_INFO.fullName}
          </h1>
          <SpinningCoin
            onCollect={onCollectCoin}
            className="hidden sm:inline-flex absolute -top-4 -right-9"
          />
        </div>

        <h2 className="font-pixel text-sm sm:text-xl lg:text-2xl text-[#FFE01B] mt-3 sm:mt-4 drop-shadow-[0_3px_0_rgba(15,23,42,0.25)]">
          {PROFILE_INFO.role}
        </h2>

        <p className="text-sm sm:text-base text-white/95 max-w-xl mx-auto mt-4 leading-relaxed font-normal">
          {PROFILE_INFO.subRole} — {PROFILE_INFO.heroLead}
        </p>

        <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate(1)}
            className="font-pixel text-xs sm:text-[13px] uppercase tracking-wide text-white bg-[#DC2626] hover:bg-[#B91C1C] px-7 py-3.5 rounded-full shadow-[0_4px_0_#7F1D1D] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            Press Start
          </button>

          <button
            type="button"
            onClick={() => onNavigate(5)}
            className="font-pixel text-xs sm:text-[13px] uppercase tracking-wide text-white bg-[#007A33] hover:bg-[#006128] px-7 py-3.5 rounded-full shadow-[0_4px_0_#064E3B] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            Contact Me
          </button>
        </div>

        <p className="hidden lg:block font-pixel text-[9px] text-blue-100/95 tracking-wide mt-6 drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
          A / D or ARROWS to Run · SPACE to Double-Jump · Hit ? Blocks &amp; Stomp Bugs
        </p>
      </div>

      <StageGroundNav stageIndex={0} ground="brick" onNavigate={onNavigate} />
    </section>
  );
}
