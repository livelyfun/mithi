import { useState } from 'react';
import { ChevronLeft, ChevronRight, Cpu, Layers, Server, ShieldCheck } from 'lucide-react';
import { SERVICE_SLIDES, type ServiceSlide } from '../../data/portfolioData';
import {
  BushIllustration,
  CloudIllustration,
  DistantHorizonHills,
  FloatingBrickBlock,
  HillIllustration,
  SkyBirds,
  SpinningCoin,
  SunIllustration,
  SwayingGrassTufts,
  TreeIllustration,
  WindBreezeStreaks,
} from '../WorldArt';
import { StageGroundNav } from '../StageGroundNav';

interface ServicesWorldProps {
  onNavigate: (index: number) => void;
  onCollectCoin: () => void;
  onInteract: () => void;
}

function ServiceIcon({ icon }: { icon: ServiceSlide['icon'] }) {
  switch (icon) {
    case 'layers':
      return <Layers className="w-6 h-6" />;
    case 'server':
      return <Server className="w-6 h-6" />;
    case 'cpu':
      return <Cpu className="w-6 h-6" />;
    case 'shield':
      return <ShieldCheck className="w-6 h-6" />;
  }
}

export function ServicesWorld({
  onNavigate,
  onCollectCoin,
  onInteract,
}: ServicesWorldProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const current = SERVICE_SLIDES[activeSlide];

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + SERVICE_SLIDES.length) % SERVICE_SLIDES.length;
    setActiveSlide(wrapped);
    onInteract();
  };

  return (
    <section
      id="services"
      aria-label="My Services"
      className="relative w-full lg:w-screen shrink-0 min-h-screen lg:h-screen bg-stage-sky flex items-center justify-center overflow-hidden px-4 sm:px-8 pt-20 pb-36"
    >
      {/* Background Scenery */}
      <DistantHorizonHills farColor="#1E40AF" nearColor="#1D4ED8" opacity={0.25} />
      <WindBreezeStreaks color="rgba(255,255,255,0.36)" />
      <SunIllustration className="absolute top-16 right-6 sm:right-12 w-20 h-20 sm:w-28 sm:h-28" />
      <CloudIllustration
        mode="cross"
        duration="22s"
        delay="-9s"
        className="absolute top-20 left-0 w-28 sm:w-32 opacity-92"
      />
      <CloudIllustration
        mode="cross"
        duration="32s"
        delay="-21s"
        className="hidden md:block absolute top-32 left-0 w-20 opacity-75"
      />
      <SkyBirds top="24%" duration="16s" delay="-7s" />
      <SwayingGrassTufts color="#15803D" highlight="#4ADE80" />
      <FloatingBrickBlock
        blocks={2}
        className="hidden md:flex lg:hidden absolute top-28 left-12"
      />
      <SpinningCoin
        onCollect={onCollectCoin}
        className="hidden sm:inline-flex lg:hidden absolute bottom-[38%] left-[24%]"
      />

      <TreeIllustration className="hidden sm:block absolute bottom-9 left-6 lg:left-10 w-28 lg:w-32 z-10" />
      <BushIllustration className="hidden md:block absolute bottom-9 right-44 lg:right-52 w-32 z-10" />
      <HillIllustration className="hidden sm:block absolute bottom-9 right-4 lg:right-10 w-44 lg:w-52 z-10" />

      {/* Center Services Slider */}
      <div className="relative z-20 max-w-2xl w-full mx-auto text-center -mt-12 lg:-mt-20">
        <h2 className="font-pixel text-2xl sm:text-3xl lg:text-4xl text-[#FFE01B] mb-7 drop-shadow-[0_3px_0_rgba(15,23,42,0.28)]">
          My Services
        </h2>

        <div
          role="region"
          aria-label="Services showcase slider"
          className="relative bg-[#0E5975]/95 border-2 border-white/25 arcade-panel rounded-xl px-6 sm:px-12 py-8 sm:py-9"
        >
          <button
            type="button"
            onClick={() => goTo(activeSlide - 1)}
            aria-label="Previous service"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => goTo(activeSlide + 1)}
            aria-label="Next service"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="w-14 h-14 rounded-full bg-[#EF233C] text-white mx-auto flex items-center justify-center shadow-[0_4px_12px_rgba(239,35,60,0.45)]">
            <ServiceIcon icon={current.icon} />
          </div>

          <h3 className="font-pixel text-sm sm:text-lg text-[#FFE01B] mt-5 leading-snug">
            {current.title}
          </h3>

          <p className="text-sm sm:text-[15px] text-white/95 max-w-md mx-auto mt-3 leading-relaxed">
            {current.description}
          </p>

          <p className="text-xs text-sky-200/90 mt-4 font-medium">
            {current.stackNote}
          </p>

          {/* Dot Indicators */}
          <div
            role="tablist"
            aria-label="Select a service slide"
            className="flex items-center justify-center gap-2.5 mt-6"
          >
            {SERVICE_SLIDES.map((slide, idx) => {
              const selected = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show service: ${slide.title}`}
                  onClick={() => goTo(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] ${
                    selected
                      ? 'w-7 bg-white'
                      : 'w-2.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <StageGroundNav stageIndex={2} ground="grass" onNavigate={onNavigate} />
    </section>
  );
}
