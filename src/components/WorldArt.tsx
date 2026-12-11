import { useId, useState, type CSSProperties } from 'react';
import { WindFlagSvgGroup } from './WindFlag';

export function SunIllustration({ className = '' }: { className?: string }) {
  const gradId = useId();
  return (
    <div className={`select-none pointer-events-none ${className}`} aria-hidden="true">
      <div className="relative w-full h-full">
        {/* Soft atmospheric volumetric sunbeams fanning diagonally down-left */}
        <div
          className="hidden sm:block absolute -top-6 right-4 w-[440px] h-[520px] origin-top-right animate-sunbeam-sweep pointer-events-none"
          style={{
            background:
              'conic-gradient(from 196deg at 92% 8%, transparent 0deg, rgba(254, 240, 138, 0.28) 12deg, transparent 24deg, rgba(254, 249, 195, 0.2) 38deg, transparent 52deg, rgba(254, 240, 138, 0.16) 66deg, transparent 82deg)',
            maskImage: 'radial-gradient(ellipse 85% 85% at 92% 8%, black 20%, transparent 74%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 85% at 92% 8%, black 20%, transparent 74%)',
          }}
        />
        {/* Pulsing warm solar corona */}
        <div className="absolute -inset-3 rounded-full bg-yellow-200/55 blur-2xl animate-sun-halo" />
        <svg
          viewBox="0 0 110 110"
          className="relative w-full h-full drop-shadow-[0_0_18px_rgba(253,224,71,0.75)]"
        >
          <defs>
            <radialGradient id={gradId} cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="55%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#EA580C" />
            </radialGradient>
          </defs>
          {/* Briskly rotating outer sun rays */}
          <g className="animate-sun-rays" style={{ transformOrigin: '55px 55px' }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <polygon
                key={i}
                points={i % 2 === 0 ? '55,4 62,24 48,24' : '55,11 60,25 50,25'}
                fill={i % 2 === 0 ? '#FDE047' : '#F59E0B'}
                stroke="#3B2B14"
                strokeWidth="2.4"
                strokeLinejoin="round"
                transform={`rotate(${i * 30} 55 55)`}
              />
            ))}
          </g>
          {/* Shaded glowing solar core */}
          <circle
            cx="55"
            cy="55"
            r="24"
            fill={`url(#${gradId})`}
            stroke="#3B2B14"
            strokeWidth="3.5"
          />
          <circle cx="47" cy="46" r="6.5" fill="#FFFFFF" opacity="0.55" />
        </svg>
      </div>
    </div>
  );
}

export function CloudIllustration({
  className = '',
  mode = 'cross',
  duration = '24s',
  delay = '-8s',
  tint = 'day',
}: {
  className?: string;
  mode?: 'cross' | 'gentle';
  duration?: string;
  delay?: string;
  tint?: 'day' | 'night';
}) {
  const animStyle: CSSProperties = {
    animationDuration: duration,
    animationDelay: delay,
  };

  const mainFill = tint === 'night' ? '#4338CA' : '#FFFFFF';
  const shadowFill = tint === 'night' ? '#312E81' : '#BFDBFE';
  const strokeColor = tint === 'night' ? '#1E1B4B' : '#2F3B4C';

  return (
    <svg
      viewBox="0 0 168 92"
      style={animStyle}
      className={`select-none pointer-events-none will-change-transform ${
        mode === 'cross' ? 'animate-cloud-drift' : 'animate-drift-cloud'
      } ${className}`}
      aria-hidden="true"
    >
      {/* Ambient underside cloud puff for volume */}
      <path
        d="M36 76 C18 76 10 64 12 50 C14 38 26 32 36 34 C42 19 58 12 76 16 C90 19 99 28 103 37 C112 32 128 36 135 47 C144 49 149 58 146 67 C143 74 135 76 126 76 Z"
        fill={mainFill}
        stroke={strokeColor}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Volumetric shaded cloud base */}
      <path
        d="M22 66 C34 73 122 75 142 65 C140 72 132 74 122 74 L38 74 C28 74 23 71 22 66 Z"
        fill={shadowFill}
        opacity={tint === 'night' ? 0.65 : 0.85}
      />
      {/* Sunlit upper crown highlight */}
      <path
        d="M46 28 C54 18 72 16 86 22"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        opacity={tint === 'night' ? 0.2 : 0.9}
      />
    </svg>
  );
}

export function DistantHorizonHills({
  farColor = '#1D4ED8',
  nearColor = '#2563EB',
  opacity = 0.28,
}: {
  farColor?: string;
  nearColor?: string;
  opacity?: number;
}) {
  return (
    <svg
      viewBox="0 0 1440 190"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ opacity }}
      className="pointer-events-none select-none absolute left-0 right-0 bottom-9 w-full h-32 sm:h-44 z-0"
    >
      <path
        d="M0 190 L0 120 Q160 40 340 105 T720 88 T1120 112 T1440 78 L1440 190 Z"
        fill={farColor}
      />
      <path
        d="M0 190 L0 142 Q220 82 440 132 T920 118 T1320 136 L1440 124 L1440 190 Z"
        fill={nearColor}
        opacity="0.78"
      />
    </svg>
  );
}

export function SwayingGrassTufts({
  color = '#15803D',
  highlight = '#4ADE80',
}: {
  color?: string;
  highlight?: string;
}) {
  const positions = ['5%', '13%', '23%', '34%', '46%', '58%', '70%', '81%', '92%'];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute left-0 right-0 bottom-[41px] h-7 z-20 overflow-hidden"
    >
      {positions.map((left, idx) => (
        <svg
          key={left}
          viewBox="0 0 42 26"
          className="absolute bottom-0 w-9 h-6 origin-bottom animate-grass-wave will-change-transform"
          style={{
            left,
            animationDelay: `${-(idx * 0.27).toFixed(2)}s`,
            animationDuration: `${(1.9 + (idx % 3) * 0.25).toFixed(2)}s`,
          }}
        >
          <path
            d="M8 26 Q4 14 2 6 Q11 12 14 26 Z"
            fill={color}
          />
          <path
            d="M17 26 Q18 11 21 2 Q25 13 24 26 Z"
            fill={highlight}
          />
          <path
            d="M27 26 Q32 14 39 7 Q35 16 33 26 Z"
            fill={color}
          />
        </svg>
      ))}
    </div>
  );
}

export function SkyBirds({
  top = '18%',
  duration = '17s',
  delay = '-4s',
  className = '',
}: {
  top?: string;
  duration?: string;
  delay?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`select-none pointer-events-none absolute left-0 animate-bird-cross will-change-transform ${className}`}
      style={{ top, animationDuration: duration, animationDelay: delay }}
    >
      <div className="flex items-center gap-3.5">
        <svg viewBox="0 0 28 14" className="w-7 h-3.5 text-slate-900/75">
          <g className="animate-wing-flap" style={{ transformOrigin: '14px 8px' }}>
            <path
              d="M2 10 Q8 1 14 8 Q20 1 26 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
        <svg viewBox="0 0 28 14" className="w-5 h-3 text-slate-900/60 translate-y-2.5">
          <g
            className="animate-wing-flap"
            style={{ transformOrigin: '14px 8px', animationDelay: '0.16s' }}
          >
            <path
              d="M2 10 Q8 1 14 8 Q20 1 26 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
        <svg viewBox="0 0 28 14" className="hidden sm:block w-4 h-2.5 text-slate-900/45 -translate-y-1.5">
          <g
            className="animate-wing-flap"
            style={{ transformOrigin: '14px 8px', animationDelay: '0.08s' }}
          >
            <path
              d="M2 10 Q8 1 14 8 Q20 1 26 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

export function WindBreezeStreaks({
  color = 'rgba(255,255,255,0.48)',
  className = '',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 180 24"
        className="absolute left-0 top-[26%] w-40 h-5 animate-breeze-streak"
        style={{ animationDuration: '5.2s', animationDelay: '-1.2s' }}
      >
        <path
          d="M4 13 Q52 5 110 13 T172 10"
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <svg
        viewBox="0 0 180 24"
        className="hidden sm:block absolute left-0 top-[48%] w-32 h-4 animate-breeze-streak"
        style={{ animationDuration: '6.8s', animationDelay: '-3.8s' }}
      >
        <path
          d="M6 12 Q60 18 116 10 T172 13"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <svg
        viewBox="0 0 180 24"
        className="hidden md:block absolute left-0 top-[68%] w-28 h-3.5 animate-breeze-streak"
        style={{ animationDuration: '6s', animationDelay: '-2.4s' }}
      >
        <path
          d="M6 11 Q54 6 114 14 T170 9"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function DriftingLeaves({
  tint = '#A3E635',
  accent = '#FDE047',
}: {
  tint?: string;
  accent?: string;
}) {
  const leaves = [
    { top: '12%', duration: '9.5s', delay: '-2s', color: tint, size: 'w-4 h-3' },
    { top: '28%', duration: '11.5s', delay: '-6s', color: accent, size: 'w-3.5 h-2.5' },
    { top: '46%', duration: '10.2s', delay: '-4.2s', color: tint, size: 'w-3.5 h-2.5' },
    { top: '62%', duration: '12.5s', delay: '-8.5s', color: accent, size: 'w-3 h-2' },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden">
      {leaves.map((leaf, idx) => (
        <svg
          key={idx}
          viewBox="0 0 20 12"
          className={`absolute left-0 animate-leaf-float will-change-transform ${leaf.size}`}
          style={{
            top: leaf.top,
            animationDuration: leaf.duration,
            animationDelay: leaf.delay,
          }}
        >
          <path
            d="M2 8 C6 1 14 1 18 5 C14 11 6 11 2 8 Z"
            fill={leaf.color}
            opacity="0.9"
          />
        </svg>
      ))}
    </div>
  );
}

export function FirefliesLayer({ count = 7 }: { count?: number }) {
  const spots = [
    { top: '18%', left: '12%', delay: '0s', duration: '4.6s' },
    { top: '34%', left: '84%', delay: '-1.5s', duration: '5.4s' },
    { top: '56%', left: '16%', delay: '-2.8s', duration: '4.4s' },
    { top: '48%', left: '78%', delay: '-1.9s', duration: '5.1s' },
    { top: '24%', left: '68%', delay: '-3.6s', duration: '5.3s' },
    { top: '66%', left: '88%', delay: '-0.8s', duration: '4.8s' },
    { top: '72%', left: '26%', delay: '-2.2s', duration: '5.0s' },
  ].slice(0, count);

  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden">
      {spots.map((spot, idx) => (
        <span
          key={idx}
          className="absolute w-2.5 h-2.5 rounded-full bg-[#FEF08A] shadow-[0_0_14px_4px_rgba(253,224,71,0.85)] animate-firefly will-change-transform"
          style={{
            top: spot.top,
            left: spot.left,
            animationDelay: spot.delay,
            animationDuration: spot.duration,
          }}
        />
      ))}
    </div>
  );
}

export function CaveAtmosphere() {
  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0">
      {/* Subtle cave roof stalactite silhouettes */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="w-full h-24 opacity-45"
      >
        <path
          d="M0 0 H1440 V26 L1370 72 L1315 24 L1230 62 L1170 18 L1040 54 L975 16 L840 46 L760 12 L620 48 L530 16 L410 64 L340 20 L215 76 L140 24 L60 66 L0 28 Z"
          fill="#02030A"
        />
      </svg>
      {/* Low drifting cave mist near the brick floor */}
      <div
        className="absolute bottom-10 -left-16 w-[60%] h-24 rounded-full bg-indigo-400/15 blur-3xl animate-mist-drift"
        style={{ animationDuration: '9s' }}
      />
      <div
        className="absolute bottom-12 right-0 w-[50%] h-20 rounded-full bg-sky-300/10 blur-3xl animate-mist-drift"
        style={{ animationDuration: '11s', animationDelay: '-4s' }}
      />
    </div>
  );
}

export function CastleIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 380 390"
      className={`select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {/* Chimney smoke puffs rising from the left tower & blowing right with the wind */}
      <g>
        <circle
          cx="82"
          cy="214"
          r="9"
          fill="#FFFFFF"
          className="animate-smoke-rise"
          style={{ animationDelay: '0s', animationDuration: '3.2s' }}
        />
        <circle
          cx="86"
          cy="212"
          r="11"
          fill="#E2E8F0"
          className="animate-smoke-rise"
          style={{ animationDelay: '-1.1s', animationDuration: '3.2s' }}
        />
        <circle
          cx="84"
          cy="214"
          r="8"
          fill="#F8FAFC"
          className="animate-smoke-rise"
          style={{ animationDelay: '-2.2s', animationDuration: '3.2s' }}
        />
      </g>

      {/* Center tall spire flagpole + LIVE 60fps wave-rippling royal banner */}
      <line x1="176" y1="26" x2="176" y2="95" stroke="#3B2A14" strokeWidth="6" strokeLinecap="round" />
      <circle cx="176" cy="24" r="5" fill="#FACC15" stroke="#3B2A14" strokeWidth="2.5" />
      <WindFlagSvgGroup
        anchorX={179}
        anchorY={30}
        length={70}
        height={32}
        fill="#DC2626"
        shadowFill="#7F1D1D"
        stripeColor="#FACC15"
        phaseOffset={0}
        waveSpeed={6.8}
        amplitude={9}
      />

      {/* Center conical roof with shaded right side */}
      <polygon points="176,84 126,184 226,184" fill="#C2591A" stroke="#3B2A14" strokeWidth="5" strokeLinejoin="round" />
      <polygon points="176,84 226,184 188,184" fill="#9A3412" opacity="0.45" />

      {/* Center tower body with sun-lit left + shadowed right edge */}
      <rect x="134" y="182" width="84" height="196" fill="#E8B32D" stroke="#3B2A14" strokeWidth="5" />
      <rect x="196" y="182" width="20" height="194" fill="#B45309" opacity="0.24" />
      {/* Center battlements */}
      <path
        d="M120 182 H232 V214 H120 Z"
        fill="#E8B32D"
        stroke="#3B2A14"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <rect x="128" y="168" width="22" height="18" fill="#E8B32D" stroke="#3B2A14" strokeWidth="4.5" />
      <rect x="165" y="168" width="22" height="18" fill="#E8B32D" stroke="#3B2A14" strokeWidth="4.5" />
      <rect x="202" y="168" width="22" height="18" fill="#E8B32D" stroke="#3B2A14" strokeWidth="4.5" />

      {/* Right turret flagpole + LIVE 60fps staggered pennant */}
      <line x1="274" y1="96" x2="274" y2="152" stroke="#3B2A14" strokeWidth="5" strokeLinecap="round" />
      <circle cx="274" cy="94" r="4" fill="#FACC15" stroke="#3B2A14" strokeWidth="2" />
      <WindFlagSvgGroup
        anchorX={277}
        anchorY={100}
        length={56}
        height={24}
        fill="#D97706"
        shadowFill="#78350F"
        stripeColor="#FEF08A"
        phaseOffset={2.2}
        waveSpeed={7.5}
        amplitude={7.5}
      />

      <polygon points="274,145 234,218 314,218" fill="#C2591A" stroke="#3B2A14" strokeWidth="5" strokeLinejoin="round" />
      <polygon points="274,145 314,218 284,218" fill="#9A3412" opacity="0.45" />
      <rect x="242" y="218" width="66" height="160" fill="#E8B32D" stroke="#3B2A14" strokeWidth="5" />
      <rect x="290" y="218" width="16" height="158" fill="#B45309" opacity="0.25" />
      <rect x="235" y="216" width="80" height="24" fill="#E8B32D" stroke="#3B2A14" strokeWidth="5" />
      {/* Right turret window with warm flickering torchlight */}
      <circle cx="275" cy="274" r="17" fill="#FDE047" opacity="0.24" className="animate-lantern-flicker" />
      <path d="M266 286 V266 A9 9 0 0 1 284 266 V286 Z" fill="#6B3D12" stroke="#3B2A14" strokeWidth="4" />
      <path
        d="M269 283 V268 A6 6 0 0 1 281 268 V283 Z"
        fill="#FEF08A"
        className="animate-lantern-flicker"
        style={{ animationDelay: '0.6s' }}
      />

      {/* Left lower tower with chimney vent */}
      <rect x="74" y="212" width="18" height="14" fill="#C98A1A" stroke="#3B2A14" strokeWidth="4" />
      <rect x="44" y="250" width="88" height="128" fill="#E8B32D" stroke="#3B2A14" strokeWidth="5" />
      <rect x="112" y="250" width="18" height="126" fill="#B45309" opacity="0.24" />
      <rect x="36" y="236" width="104" height="24" fill="#E8B32D" stroke="#3B2A14" strokeWidth="5" />
      <rect x="44" y="220" width="20" height="18" fill="#E8B32D" stroke="#3B2A14" strokeWidth="4.5" />
      <rect x="78" y="220" width="20" height="18" fill="#E8B32D" stroke="#3B2A14" strokeWidth="4.5" />
      <rect x="112" y="220" width="20" height="18" fill="#E8B32D" stroke="#3B2A14" strokeWidth="4.5" />
      {/* Left tower window with warm torchlight */}
      <circle cx="88" cy="306" r="18" fill="#FDE047" opacity="0.22" className="animate-lantern-flicker" />
      <path d="M78 318 V298 A10 10 0 0 1 98 298 V318 Z" fill="#6B3D12" stroke="#3B2A14" strokeWidth="4" />
      <path
        d="M81 315 V300 A7 7 0 0 1 95 300 V315 Z"
        fill="#FEF08A"
        className="animate-lantern-flicker"
        style={{ animationDelay: '1.2s' }}
      />

      {/* Main keep front wall */}
      <rect x="118" y="280" width="128" height="98" fill="#F0BD38" stroke="#3B2A14" strokeWidth="5" />
      <rect x="120" y="282" width="124" height="10" fill="#B45309" opacity="0.18" />

      {/* Arched wooden gate */}
      <path
        d="M150 378 V324 A32 32 0 0 1 214 324 V378 Z"
        fill="#7C4A19"
        stroke="#3B2A14"
        strokeWidth="5"
      />
      <line x1="182" y1="292" x2="182" y2="378" stroke="#3B2A14" strokeWidth="4" />
      <line x1="150" y1="336" x2="214" y2="336" stroke="#3B2A14" strokeWidth="4" />

      {/* Flickering wall torches flanking the castle gate */}
      <g>
        <rect x="132" y="338" width="5" height="15" rx="1" fill="#3B2A14" />
        <circle cx="134.5" cy="332" r="13" fill="#F97316" opacity="0.32" className="animate-lantern-flicker" />
        <g className="animate-torch-flame" style={{ transformOrigin: '134.5px 338px' }}>
          <path d="M134.5 322 C139 328 140 335 134.5 338 C129 335 130 328 134.5 322 Z" fill="#F97316" />
          <path d="M134.5 326 C137 330 137 334 134.5 336 C132 334 132 330 134.5 326 Z" fill="#FEF08A" />
        </g>

        <rect x="227" y="338" width="5" height="15" rx="1" fill="#3B2A14" />
        <circle cx="229.5" cy="332" r="13" fill="#F97316" opacity="0.32" className="animate-lantern-flicker" />
        <g
          className="animate-torch-flame"
          style={{ transformOrigin: '229.5px 338px', animationDelay: '0.24s' }}
        >
          <path d="M229.5 322 C234 328 235 335 229.5 338 C224 335 225 328 229.5 322 Z" fill="#F97316" />
          <path d="M229.5 326 C232 330 232 334 229.5 336 C227 334 227 330 229.5 326 Z" fill="#FEF08A" />
        </g>
      </g>

      {/* Center upper window with warm glow */}
      <circle cx="177" cy="240" r="18" fill="#FDE047" opacity="0.24" className="animate-lantern-flicker" />
      <path d="M167 252 V232 A10 10 0 0 1 187 232 V252 Z" fill="#6B3D12" stroke="#3B2A14" strokeWidth="4" />
      <path
        d="M170 249 V234 A7 7 0 0 1 184 234 V249 Z"
        fill="#FEF08A"
        className="animate-lantern-flicker"
      />

      {/* Subtle stone masonry accents */}
      <rect x="132" y="302" width="10" height="7" rx="2" fill="#C98A1A" opacity="0.55" />
      <rect x="220" y="314" width="12" height="7" rx="2" fill="#C98A1A" opacity="0.55" />
      <rect x="58" y="338" width="12" height="7" rx="2" fill="#C98A1A" opacity="0.55" />
      <rect x="258" y="328" width="12" height="7" rx="2" fill="#C98A1A" opacity="0.55" />

      {/* Grounded contact shadow */}
      <line x1="22" y1="378" x2="338" y2="378" stroke="#3B2A14" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function TreeIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 185"
      className={`select-none pointer-events-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      {/* Planted shaded bark trunk */}
      <path
        d="M68 112 C70 138 66 158 54 176 H106 C94 158 90 138 92 112 Z"
        fill="#854D1E"
        stroke="#312011"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M88 114 C86 138 90 158 100 174 H105 C94 158 90 138 92 112 Z" fill="#5C3210" opacity="0.45" />
      <path d="M76 126 V165" stroke="#5C3210" strokeWidth="3.5" strokeLinecap="round" />

      {/* Vividly swaying multi-layered foliage crown */}
      <g className="animate-foliage-sway" style={{ transformOrigin: '80px 118px' }}>
        {/* Back shadow canopy */}
        <path
          d="M44 122 C22 120 12 100 18 82 C22 68 34 62 44 62 C44 36 66 18 88 22 C110 26 122 44 120 62 C136 62 148 76 144 94 C140 112 124 122 106 120 C96 128 66 128 44 122 Z"
          fill="#4D8B22"
          stroke="#273D14"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Sunlit upper foliage cluster swaying at slight phase offset */}
        <g className="animate-foliage-inner" style={{ transformOrigin: '78px 80px' }}>
          <path
            d="M40 94 C26 88 26 70 42 64 C44 40 66 24 88 28 C108 32 118 48 116 64 C130 66 138 78 132 92 C118 106 60 106 40 94 Z"
            fill="#65A30D"
          />
          <circle cx="62" cy="52" r="11" fill="#A3E635" opacity="0.52" />
          <circle cx="96" cy="48" r="12" fill="#A3E635" opacity="0.44" />
          <circle cx="48" cy="88" r="8" fill="#84CC16" opacity="0.45" />
        </g>
        <circle cx="110" cy="100" r="9" fill="#365314" opacity="0.35" />
      </g>

      {/* Live leaves periodically detaching from the tree crown on wind gusts */}
      <path
        d="M128 74 C133 68 140 68 143 72 C139 77 132 77 128 74 Z"
        fill="#84CC16"
        stroke="#273D14"
        strokeWidth="1.4"
        className="animate-tree-leaf"
        style={{ animationDelay: '0s', animationDuration: '3.8s' }}
      />
      <path
        d="M114 62 C119 57 125 57 128 61 C124 65 118 65 114 62 Z"
        fill="#A3E635"
        stroke="#273D14"
        strokeWidth="1.4"
        className="animate-tree-leaf"
        style={{ animationDelay: '-1.9s', animationDuration: '4.4s' }}
      />
    </svg>
  );
}

export function BushIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 90"
      className={`select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <g className="animate-bush-rustle" style={{ transformOrigin: '80px 84px' }}>
        <path
          d="M16 84 C12 64 26 48 44 50 C48 28 70 16 90 22 C108 27 116 42 118 50 C134 48 148 64 144 84 Z"
          fill="#4D8B22"
          stroke="#273D14"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M24 76 C24 60 36 52 48 54 C52 34 70 24 88 28 C102 32 108 44 110 54 C122 52 134 62 132 76 Z"
          fill="#65A30D"
        />
        <circle cx="60" cy="44" r="7" fill="#A3E635" opacity="0.52" />
        <circle cx="92" cy="52" r="8" fill="#3F6212" opacity="0.3" />
        <circle cx="116" cy="68" r="5" fill="#A3E635" opacity="0.45" />
      </g>
    </svg>
  );
}

export function HillIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 130"
      className={`select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M12 126 C44 68 78 16 114 16 C150 16 180 68 208 126 Z"
        fill="#538D22"
        stroke="#243B14"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* Shadowed right slope */}
      <path
        d="M114 18 C148 20 178 70 205 124 H134 C132 80 124 44 114 18 Z"
        fill="#365314"
        opacity="0.28"
      />
      <path
        d="M72 110 C84 74 100 44 114 34"
        fill="none"
        stroke="#A3E635"
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.38"
      />
    </svg>
  );
}

export function MountainIllustration({ className = '' }: { className?: string }) {
  return (
    <div className={`select-none pointer-events-none ${className}`} aria-hidden="true">
      <div className="relative w-full h-full">
        <svg viewBox="0 0 320 260" className="w-full h-full">
          <path
            d="M14 256 L132 22 C142 6 178 6 188 22 L306 256 Z"
            fill="#9A5B25"
            stroke="#3F240D"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Shaded eastern ridge for alpine depth */}
          <path
            d="M162 12 L188 22 L302 254 H182 Z"
            fill="#5C3210"
            opacity="0.35"
          />
          {/* Snow cap */}
          <path
            d="M132 22 C142 6 178 6 188 22 L212 70 L190 56 L172 78 L156 54 L136 74 L112 62 Z"
            fill="#FEF3C7"
            stroke="#3F240D"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Rock patches */}
          <ellipse cx="104" cy="186" rx="14" ry="20" fill="#7C4417" opacity="0.45" />
          <ellipse cx="212" cy="198" rx="18" ry="12" fill="#451A03" opacity="0.35" />
          <ellipse cx="158" cy="144" rx="12" ry="16" fill="#7C4417" opacity="0.35" />
        </svg>
        {/* Drifting alpine mist gliding past the mountain slope */}
        <div
          className="absolute top-[28%] -left-6 w-40 h-9 rounded-full bg-white/30 blur-md animate-mist-drift"
          style={{ animationDuration: '7.5s' }}
        />
      </div>
    </div>
  );
}

export function FlowerIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 70 96"
      className={`select-none pointer-events-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <g className="animate-flower-nod" style={{ transformOrigin: '35px 90px' }}>
        <path d="M35 46 V92" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
        <path
          d="M35 76 C22 72 16 62 20 56 C26 56 32 64 35 72"
          fill="#22C55E"
          stroke="#14532D"
          strokeWidth="3"
        />
        <path
          d="M35 76 C48 72 54 62 50 56 C44 56 38 64 35 72"
          fill="#22C55E"
          stroke="#14532D"
          strokeWidth="3"
        />
        {Array.from({ length: 6 }).map((_, i) => (
          <circle
            key={i}
            cx="35"
            cy="18"
            r="9"
            fill="#F97316"
            stroke="#431407"
            strokeWidth="3"
            transform={`rotate(${i * 60} 35 32)`}
          />
        ))}
        <circle cx="35" cy="32" r="9" fill="#FACC15" stroke="#431407" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function MoonIllustration({ className = '' }: { className?: string }) {
  return (
    <div className={`select-none pointer-events-none ${className}`} aria-hidden="true">
      <div className="relative w-full h-full">
        <div className="absolute -inset-3 rounded-full bg-amber-300/35 blur-2xl animate-sun-halo" />
        <svg viewBox="0 0 100 100" className="relative w-full h-full animate-float-slow">
          <path
            d="M58 14 C34 16 18 36 22 60 C26 82 48 94 70 86 C80 82 88 74 90 64 C74 72 54 64 48 48 C42 34 48 20 58 14 Z"
            fill="#FBBF24"
            stroke="#451A03"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="42" cy="64" r="4.5" fill="#D97706" opacity="0.55" />
          <circle cx="58" cy="76" r="3.5" fill="#D97706" opacity="0.55" />
          <circle cx="36" cy="44" r="3" fill="#FEF08A" opacity="0.6" />
        </svg>
      </div>
    </div>
  );
}

export function FloatingBrickBlock({
  blocks = 3,
  className = '',
}: {
  blocks?: number;
  className?: string;
}) {
  return (
    <div
      className={`flex select-none pointer-events-none shadow-[0_8px_18px_rgba(0,0,0,0.22)] ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: blocks }).map((_, idx) => (
        <div
          key={idx}
          className="w-12 h-12 sm:w-14 sm:h-14 bg-[#E26A36] border-t-4 border-l-4 border-[#F59B6D] border-r-4 border-b-4 border-r-[#9A3412] border-b-[#9A3412]"
        />
      ))}
    </div>
  );
}

export function FloatingGreenLedge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`w-36 h-10 bg-[#4ADE80] border-t-4 border-l-4 border-[#BBF7D0] border-r-4 border-b-4 border-r-[#15803D] border-b-[#15803D] shadow-[0_8px_18px_rgba(0,0,0,0.3)] select-none pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}

export function SpinningCoin({
  className = '',
  onCollect,
}: {
  className?: string;
  onCollect?: () => void;
}) {
  const [collected, setCollected] = useState(false);

  const handleClick = () => {
    if (collected) return;
    setCollected(true);
    onCollect?.();
    window.setTimeout(() => setCollected(false), 1400);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Collect arcade coin"
      title="Collect coin"
      className={`group cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-full transition-transform ${className}`}
    >
      {collected ? (
        <span className="font-pixel text-[11px] text-[#FFE01B] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
          +1
        </span>
      ) : (
        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#FFE01B] text-[#78350F] font-bold text-sm border-2 border-[#B45309] shadow-[0_0_16px_rgba(255,224,27,0.75)] animate-spin-coin group-hover:scale-110 transition-transform">
          $
        </span>
      )}
    </button>
  );
}

export function CvSignpost({
  href,
  className = '',
  onClick,
}: {
  href: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={onClick}
      aria-label="Download Mithlesh Kumar Das CV PDF"
      className={`group inline-flex flex-col items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] rounded transition-transform hover:-translate-y-1.5 ${className}`}
    >
      <div className="relative flex items-center justify-center px-4 py-2 bg-[#D99B52] border-2 border-[#5C3411] rounded-l-md shadow-md group-hover:bg-[#E7AD63] transition-colors origin-bottom animate-sign-sway">
        <span className="font-pixel text-[10px] tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.75)] whitespace-nowrap">
          CV PDF
        </span>
        <span
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[15px] border-y-transparent border-l-[14px] border-l-[#5C3411]"
          aria-hidden="true"
        />
        <span
          className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[12px] border-y-transparent border-l-[11px] border-l-[#D99B52] group-hover:border-l-[#E7AD63] transition-colors"
          aria-hidden="true"
        />
      </div>
      <div className="w-2.5 h-8 bg-[#854D1E] border-x-2 border-[#5C3411]" aria-hidden="true" />
    </a>
  );
}
