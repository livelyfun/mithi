import type { RefObject } from 'react';

interface HeroCharacterProps {
  facing: 'left' | 'right';
  isMoving: boolean;
  isJumping: boolean;
  isDesktopWorldMode: boolean;
  worldRef?: RefObject<HTMLButtonElement | null>;
  onJump: () => void;
}

export function HeroCharacter({
  facing,
  isMoving,
  isJumping,
  isDesktopWorldMode,
  worldRef,
  onJump,
}: HeroCharacterProps) {
  return (
    <button
      ref={worldRef}
      type="button"
      onClick={onJump}
      aria-label="Jump character"
      title="Press Space or W to jump! Double-tap for double jump!"
      data-testid="hero-character"
      data-facing={facing}
      data-state={isJumping ? 'jumping' : isMoving ? 'walking' : 'idle'}
      className={
        isDesktopWorldMode
          ? 'hidden lg:block absolute left-0 bottom-[38px] z-30 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] rounded-xl will-change-transform origin-bottom'
          : 'lg:hidden fixed bottom-[18px] left-1/2 z-30 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] rounded-xl transition-transform duration-200 ease-out'
      }
      style={
        isDesktopWorldMode
          ? undefined
          : {
              transform: `translateX(-50%) translateY(${isJumping ? '-54px' : '0px'})`,
            }
      }
    >
      <div
        className={`w-16 h-20 sm:w-[74px] sm:h-[88px] ${
          isJumping ? '' : isMoving ? 'animate-char-walk' : 'animate-char-idle'
        }`}
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
        }}
      >
        <svg viewBox="0 0 92 110" className="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.34)]">
          {/* Flowing royal cape animated by wind & running speed */}
          <g
            className={isMoving || isJumping ? 'animate-cape-run' : 'animate-cape-idle'}
            style={{ transformOrigin: '32px 58px' }}
          >
            <path
              d={
                isMoving || isJumping
                  ? 'M26 56 C8 66 2 82 6 92 C19 94 34 86 42 74 Z'
                  : 'M28 58 C18 70 15 84 18 94 C28 94 38 88 44 76 Z'
              }
              fill="#1D4ED8"
              stroke="#24160E"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </g>

          {/* Back shoe */}
          <ellipse
            cx={isMoving ? '33' : '38'}
            cy={isJumping ? '92' : '99'}
            rx="11"
            ry="7"
            fill="#991B1B"
            stroke="#24160E"
            strokeWidth="4"
          />

          {/* Front shoe */}
          <ellipse
            cx={isMoving ? '64' : '56'}
            cy={isJumping ? '98' : '100'}
            rx="12"
            ry="7"
            fill="#B91C1C"
            stroke="#24160E"
            strokeWidth="4"
          />

          {/* Tunic / Body */}
          <path
            d="M32 56 H62 L66 88 H28 Z"
            fill="#0284C7"
            stroke="#24160E"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Belt & Gold Buckle */}
          <rect x="29" y="76" width="36" height="8" fill="#78350F" stroke="#24160E" strokeWidth="3.5" />
          <rect x="44" y="74" width="12" height="12" rx="2" fill="#FACC15" stroke="#24160E" strokeWidth="3" />

          {/* Back Arm */}
          <path
            d={isJumping ? 'M60 60 C72 52 78 42 76 34' : 'M60 62 C70 64 76 60 76 54'}
            fill="none"
            stroke="#24160E"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={isJumping ? 'M60 60 C72 52 78 42 76 34' : 'M60 62 C70 64 76 60 76 54'}
            fill="none"
            stroke="#0284C7"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx="76"
            cy={isJumping ? '33' : '53'}
            r="6"
            fill="#FDBA8C"
            stroke="#24160E"
            strokeWidth="3.5"
          />

          {/* Front Arm */}
          <path
            d={isJumping ? 'M34 60 C22 54 16 44 18 36' : 'M34 62 C26 70 28 78 36 80'}
            fill="none"
            stroke="#24160E"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={isJumping ? 'M34 60 C22 54 16 44 18 36' : 'M34 62 C26 70 28 78 36 80'}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx={isJumping ? '18' : '37'}
            cy={isJumping ? '35' : '80'}
            r="6"
            fill="#FDBA8C"
            stroke="#24160E"
            strokeWidth="3.5"
          />

          {/* Head */}
          <circle cx="48" cy="39" r="21" fill="#FDBA8C" stroke="#24160E" strokeWidth="4" />

          {/* Hair */}
          <path
            d="M27 36 C25 22 36 16 49 17 C60 18 67 24 67 32 C61 28 52 27 42 29 C36 31 32 36 32 42 C29 41 27 39 27 36 Z"
            fill="#78350F"
            stroke="#24160E"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Golden Arcade Crown */}
          <path
            d="M32 22 L30 7 L41 14 L48 4 L55 14 L66 7 L64 22 Z"
            fill="#FACC15"
            stroke="#24160E"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />

          {/* Cheerful Face with lifelike periodic eye blink */}
          <g className="animate-hero-blink" style={{ transformOrigin: '57px 37px' }}>
            <circle cx="52" cy="37" r="2.7" fill="#24160E" />
            <circle cx="62" cy="37" r="2.7" fill="#24160E" />
          </g>
          <circle cx="46" cy="43" r="3" fill="#FB923C" opacity="0.45" />
          <path
            d={isJumping ? 'M50 45 Q57 52 63 45' : 'M50 46 Q56 50 62 46'}
            fill="none"
            stroke="#24160E"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </button>
  );
}
