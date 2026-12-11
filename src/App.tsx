import { useCallback, useEffect, useRef, useState } from 'react';
import {
  WORLD_STAGES,
  clampStageIndex,
  computeProgressPercent,
  getActiveStageFromScroll,
  getStageScrollTarget,
  type ProjectItem,
} from './lib/gameWorld';
import {
  PATROL_BUGS,
  WORLD_COINS,
  WORLD_PLATFORMS,
  createInitialBugs,
  createInitialPlayer,
  stepPlatformerSimulation,
  type LiveBugState,
  type PlayerPhysicsState,
} from './lib/platformerPhysics';
import { soundEngine } from './lib/soundEffects';
import { HudBar } from './components/HudBar';
import { HeroCharacter } from './components/HeroCharacter';
import {
  GamePlayLayer,
  type FloatingPopup,
  type WorldParticle,
} from './components/GamePlayLayer';
import { ArcadeControls } from './components/ArcadeControls';
import { HeroWorld } from './components/worlds/HeroWorld';
import { AboutWorld } from './components/worlds/AboutWorld';
import { ServicesWorld } from './components/worlds/ServicesWorld';
import { ProjectsWorld } from './components/worlds/ProjectsWorld';
import { JourneyWorld } from './components/worlds/JourneyWorld';
import { ContactWorld } from './components/worlds/ContactWorld';
import { ProjectsModal } from './components/ProjectsModal';

export function App() {
  const scrollerRef = useRef<HTMLElement | null>(null);
  const heroDomRef = useRef<HTMLButtonElement | null>(null);
  const bugRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Live 60fps simulation refs (decoupled from React render cycle)
  const stageWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const playerRef = useRef<PlayerPhysicsState>(
    createInitialPlayer(stageWidthRef.current)
  );
  const bugsRef = useRef<LiveBugState[]>(createInitialBugs(stageWidthRef.current));
  const keysRef = useRef({
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
  });
  const collectedSetRef = useRef<Set<string>>(new Set());
  const usedBlocksSetRef = useRef<Set<string>>(new Set());
  const goalReachedRef = useRef(false);
  const popupCounterRef = useRef(1);
  const particleCounterRef = useRef(1);
  const lastRunDustTimeRef = useRef(0);
  const programmaticNavUntilRef = useRef(0);
  const lastCharacterVisualRef = useRef({
    facing: 'right' as 'left' | 'right',
    moving: false,
    jumping: false,
  });
  const mobileJumpTimerRef = useRef<number | null>(null);

  const [stageWidth, setStageWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const [activeStage, setActiveStage] = useState(0);
  const [progressPercent, setProgressPercent] = useState(() =>
    computeProgressPercent(0, 1, WORLD_STAGES.length)
  );
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isMoving, setIsMoving] = useState(false);
  const [isJumping, setIsJumping] = useState(false);

  const [score, setScore] = useState(0);
  const [collectedCoins, setCollectedCoins] = useState<Set<string>>(() => new Set());
  const [usedBlocks, setUsedBlocks] = useState<Set<string>>(() => new Set());
  const [bumpedBlockId, setBumpedBlockId] = useState<string | null>(null);
  const [bugsFixed, setBugsFixed] = useState(0);
  const [goalReached, setGoalReached] = useState(false);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [particles, setParticles] = useState<WorldParticle[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [modalMode, setModalMode] = useState<'closed' | 'all' | 'detail'>('closed');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const isDesktopHorizontal = () =>
    typeof window !== 'undefined' && window.innerWidth >= 1024;

  const spawnPopup = useCallback((x: number, y: number, text: string, color = '#FFE01B') => {
    const id = popupCounterRef.current++;
    setPopups((prev) => [...prev.slice(-6), { id, x, y, text, color }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id));
    }, 1350);
  }, []);

  const spawnDust = useCallback((x: number, y: number, count = 3) => {
    const created: WorldParticle[] = Array.from({ length: count }).map((_, idx) => {
      const spread = count === 1 ? 0 : (idx - (count - 1) / 2) * 14;
      return {
        id: particleCounterRef.current++,
        x: x + spread * 0.4,
        y: Math.max(2, y),
        dx: spread + (idx % 2 === 0 ? -6 : 6),
        dy: -16,
        kind: 'dust',
        color: 'rgba(255, 255, 255, 0.78)',
        size: count === 1 ? 7 : 9,
      };
    });
    const ids = new Set(created.map((p) => p.id));
    setParticles((prev) => [...prev.slice(-18), ...created]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 480);
  }, []);

  const spawnSparkles = useCallback((x: number, y: number, color = '#FFE01B') => {
    const vectors = [
      { dx: -28, dy: -32 },
      { dx: 28, dy: -30 },
      { dx: -16, dy: -46 },
      { dx: 18, dy: -44 },
      { dx: 0, dy: -52 },
    ];
    const created: WorldParticle[] = vectors.map((vec) => ({
      id: particleCounterRef.current++,
      x,
      y,
      dx: vec.dx,
      dy: vec.dy,
      kind: 'sparkle',
      color,
      size: 8,
    }));
    const ids = new Set(created.map((p) => p.id));
    setParticles((prev) => [...prev.slice(-18), ...created]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 560);
  }, []);

  const triggerJump = useCallback(() => {
    if (isDesktopHorizontal()) {
      keysRef.current.jumpJustPressed = true;
      keysRef.current.jumpHeld = true;
      window.setTimeout(() => {
        keysRef.current.jumpHeld = false;
      }, 190);
      return;
    }

    setIsJumping(true);
    soundEngine.play('jump');
    if (mobileJumpTimerRef.current !== null) {
      window.clearTimeout(mobileJumpTimerRef.current);
    }
    mobileJumpTimerRef.current = window.setTimeout(() => {
      setIsJumping(false);
    }, 340);
  }, []);

  const navigateToStage = useCallback((targetIndex: number) => {
    const clamped = clampStageIndex(targetIndex);
    const sw = stageWidthRef.current;
    const prevX = playerRef.current.x;
    const targetX = clamped * sw + sw * 0.5;

    keysRef.current.left = false;
    keysRef.current.right = false;
    programmaticNavUntilRef.current = performance.now() + 950;

    playerRef.current.x = targetX;
    playerRef.current.y = 0;
    playerRef.current.vx = 0;
    playerRef.current.vy = 0;
    playerRef.current.grounded = true;
    playerRef.current.facing = targetX >= prevX ? 'right' : 'left';
    setFacing(playerRef.current.facing);

    soundEngine.play('whoosh');
    setActiveStage(clamped);

    const container = scrollerRef.current;
    if (isDesktopHorizontal() && container) {
      const left = getStageScrollTarget(clamped, container.clientWidth);
      container.scrollTo({ left, behavior: 'smooth' });
      const maxScroll = Math.max(1, container.scrollWidth - container.clientWidth);
      setProgressPercent(computeProgressPercent(left, maxScroll, WORLD_STAGES.length));
    } else {
      const stageId = WORLD_STAGES[clamped]?.id;
      const el = stageId ? document.getElementById(stageId) : null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleCollectDecorativeCoin = useCallback(() => {
    setScore((prev) => prev + 100);
    soundEngine.play('coin');
  }, []);

  const handleClickWorldCoin = useCallback(
    (coinId: string, x: number, y: number) => {
      if (collectedSetRef.current.has(coinId)) return;
      collectedSetRef.current.add(coinId);
      setCollectedCoins(new Set(collectedSetRef.current));
      setScore((prev) => prev + 100);
      soundEngine.play('coin');
      spawnPopup(x, y + 20, '+100', '#FFE01B');
      spawnSparkles(x, y, '#FFE01B');
    },
    [spawnPopup, spawnSparkles]
  );

  const handleClickBlock = useCallback(
    (blockId: string, x: number, y: number, rewardText?: string) => {
      setBumpedBlockId(blockId);
      window.setTimeout(() => setBumpedBlockId(null), 180);
      if (usedBlocksSetRef.current.has(blockId)) {
        soundEngine.play('bump');
        return;
      }
      usedBlocksSetRef.current.add(blockId);
      setUsedBlocks(new Set(usedBlocksSetRef.current));
      setScore((prev) => prev + 150);
      soundEngine.play('block');
      spawnPopup(x, y + 28, rewardText ?? '+150 BONUS!', '#FEF08A');
      spawnSparkles(x, y + 10, '#FEF08A');
    },
    [spawnPopup, spawnSparkles]
  );

  const handleUiInteract = useCallback(() => {
    soundEngine.play('click');
  }, []);

  const handleOpenProject = useCallback((project: ProjectItem) => {
    soundEngine.play('click');
    setSelectedProject(project);
    setModalMode('detail');
  }, []);

  const handleOpenAllProjects = useCallback(() => {
    soundEngine.play('click');
    setModalMode('all');
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalMode('closed');
  }, []);

  // Track viewport resize so world geometry stays exact
  useEffect(() => {
    const onResize = () => {
      const nextW = window.innerWidth;
      const prevW = stageWidthRef.current || nextW;
      const ratio = playerRef.current.x / Math.max(1, prevW);
      stageWidthRef.current = nextW;
      playerRef.current.x = ratio * nextW;
      bugsRef.current = bugsRef.current.map((b, idx) => {
        const def = PATROL_BUGS[idx];
        if (!def) return b;
        return {
          ...b,
          x: (def.stageIndex + (def.minXRatio + def.maxXRatio) * 0.5) * nextW,
        };
      });
      setStageWidth(nextW);
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Main 60fps 2D Platformer Simulation Loop (desktop horizontal world)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const container = scrollerRef.current;
      if (isDesktopHorizontal() && container && modalMode === 'closed') {
        const sw = container.clientWidth || stageWidthRef.current;
        if (Math.abs(sw - stageWidthRef.current) > 2) {
          stageWidthRef.current = sw;
          setStageWidth(sw);
        }

        const res = stepPlatformerSimulation({
          player: playerRef.current,
          bugs: bugsRef.current,
          collectedCoins: collectedSetRef.current,
          usedBlocks: usedBlocksSetRef.current,
          input: {
            left: keysRef.current.left,
            right: keysRef.current.right,
            jumpJustPressed: keysRef.current.jumpJustPressed,
            jumpHeld: keysRef.current.jumpHeld,
          },
          rawDt,
          stageWidth: sw,
          stageCount: WORLD_STAGES.length,
        });

        keysRef.current.jumpJustPressed = false;
        playerRef.current = res.player;
        bugsRef.current = res.bugs;

        // Direct DOM transform for butter-smooth 60fps character rendering
        const heroEl = heroDomRef.current;
        if (heroEl) {
          heroEl.style.transform = `translate3d(${res.player.x - 37}px, ${-res.player.y}px, 0) scale(${res.player.squashX.toFixed(3)}, ${res.player.squashY.toFixed(3)})`;
        }

        // Update patrolling bug DOM elements directly
        res.bugs.forEach((bug) => {
          const el = bugRefs.current[bug.id];
          if (!el) return;
          if (bug.squashed && bug.squashTimer <= 0) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else if (bug.squashed) {
            el.style.opacity = String(Math.max(0, bug.squashTimer / 0.45));
            el.style.transform = `translate3d(${bug.x - 22}px, 8px, 0) scale(1.35, 0.35)`;
          } else {
            el.style.opacity = '1';
            el.style.transform = `translate3d(${bug.x - 22}px, 0px, 0) scaleX(${bug.dir})`;
          }
        });

        // Smooth camera follow while running with keyboard or D-pad
        const isActivelyRunning =
          keysRef.current.left || keysRef.current.right || Math.abs(res.player.vx) > 20;
        if (isActivelyRunning && now >= programmaticNavUntilRef.current) {
          const maxScroll = Math.max(0, container.scrollWidth - sw);
          const desiredScroll = Math.max(0, Math.min(maxScroll, res.player.x - sw * 0.5));
          const diff = desiredScroll - container.scrollLeft;
          if (Math.abs(diff) > 0.5) {
            container.scrollLeft += diff * Math.min(1, rawDt * 12);
          }
        }

        // Periodic footstep dust puff when sprinting along the ground
        if (
          res.player.grounded &&
          Math.abs(res.player.vx) > 190 &&
          now - lastRunDustTimeRef.current > 210
        ) {
          lastRunDustTimeRef.current = now;
          const trailOffset = res.player.facing === 'right' ? -14 : 14;
          spawnDust(res.player.x + trailOffset, res.player.y + 2, 1);
        }

        // Sync discrete character animation flags only when changed
        const movingNow = Math.abs(res.player.vx) > 25 && res.player.grounded;
        const jumpingNow = !res.player.grounded;
        const prevVis = lastCharacterVisualRef.current;
        if (prevVis.facing !== res.player.facing) {
          prevVis.facing = res.player.facing;
          setFacing(res.player.facing);
        }
        if (prevVis.moving !== movingNow) {
          prevVis.moving = movingNow;
          setIsMoving(movingNow);
        }
        if (prevVis.jumping !== jumpingNow) {
          prevVis.jumping = jumpingNow;
          setIsJumping(jumpingNow);
        }

        // Process discrete gameplay events
        if (res.jumped) {
          soundEngine.play('jump');
          spawnDust(res.player.x, res.player.y + 4, 3);
        }

        if (res.landed) {
          spawnDust(res.player.x, res.player.y + 2, 4);
        }

        if (res.collectedCoinIds.length > 0) {
          for (const coinId of res.collectedCoinIds) {
            collectedSetRef.current.add(coinId);
            const def = WORLD_COINS.find((c) => c.id === coinId);
            if (def) {
              const cx = def.stageIndex * sw + def.xRatio * sw;
              spawnPopup(cx, def.elevation + 18, '+100', '#FFE01B');
              spawnSparkles(cx, def.elevation, '#FFE01B');
            }
          }
          setCollectedCoins(new Set(collectedSetRef.current));
          setScore((prev) => prev + res.collectedCoinIds.length * 100);
          soundEngine.play('coin');
        }

        if (res.hitBlockIds.length > 0) {
          for (const blockId of res.hitBlockIds) {
            usedBlocksSetRef.current.add(blockId);
            setBumpedBlockId(blockId);
            window.setTimeout(() => setBumpedBlockId(null), 180);
            const def = WORLD_PLATFORMS.find((p) => p.id === blockId);
            if (def) {
              const bx = def.stageIndex * sw + def.xRatio * sw + def.width * 0.5;
              spawnPopup(bx, def.elevation + 26, def.rewardText ?? '+150 BONUS!', '#FEF08A');
              spawnSparkles(bx, def.elevation + 12, '#FEF08A');
            }
          }
          setUsedBlocks(new Set(usedBlocksSetRef.current));
          setScore((prev) => prev + res.hitBlockIds.length * 150);
          soundEngine.play('block');
        }

        if (res.stompedBugIds.length > 0) {
          setBugsFixed((prev) => prev + res.stompedBugIds.length);
          setScore((prev) => prev + res.stompedBugIds.length * 250);
          soundEngine.play('stomp');
          spawnPopup(res.player.x, res.player.y + 62, '+250 BUG FIXED!', '#4ADE80');
          spawnSparkles(res.player.x, res.player.y + 18, '#4ADE80');
        }

        if (res.bumpedBug) {
          soundEngine.play('bump');
          spawnPopup(res.player.x, res.player.y + 68, 'OOPS! BUG!', '#FCA5A5');
        }

        if (res.reachedGoal && !goalReachedRef.current) {
          goalReachedRef.current = true;
          setGoalReached(true);
          setScore((prev) => prev + 1000);
          soundEngine.play('victory');
          spawnPopup(res.player.x - 40, 180, 'STAGE CLEAR +1000!', '#FFE01B');
          spawnSparkles(res.player.x, 120, '#FFE01B');
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [modalMode, spawnDust, spawnPopup, spawnSparkles]);

  // Desktop horizontal scroll & wheel translation
  useEffect(() => {
    const container = scrollerRef.current;
    if (!container) return;

    const handleHorizontalScroll = () => {
      if (!isDesktopHorizontal()) return;
      const scrollLeft = container.scrollLeft;
      const maxScroll = Math.max(1, container.scrollWidth - container.clientWidth);
      setProgressPercent(
        computeProgressPercent(scrollLeft, maxScroll, WORLD_STAGES.length)
      );
      setActiveStage(
        getActiveStageFromScroll(
          scrollLeft,
          container.clientWidth,
          WORLD_STAGES.length
        )
      );

      // Keep hero inside viewport ONLY when scrolling manually via mouse wheel (not during programmatic HUD nav)
      if (
        performance.now() >= programmaticNavUntilRef.current &&
        !keysRef.current.left &&
        !keysRef.current.right &&
        Math.abs(playerRef.current.vx) < 20
      ) {
        const minVisibleX = scrollLeft + 64;
        const maxVisibleX = scrollLeft + container.clientWidth - 64;
        if (playerRef.current.x < minVisibleX || playerRef.current.x > maxVisibleX) {
          const nextX = scrollLeft + container.clientWidth * 0.5;
          playerRef.current.facing = nextX >= playerRef.current.x ? 'right' : 'left';
          playerRef.current.x = nextX;
        }
      }
    };

    const handleWheel = (event: WheelEvent) => {
      if (!isDesktopHorizontal() || modalMode !== 'closed') return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        programmaticNavUntilRef.current = 0;
        container.scrollBy({
          left: event.deltaY * 1.35,
          behavior: 'auto',
        });
      }
    };

    container.addEventListener('scroll', handleHorizontalScroll, { passive: true });
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('scroll', handleHorizontalScroll);
      container.removeEventListener('wheel', handleWheel);
    };
  }, [modalMode]);

  // Mobile vertical scroll listener for HUD progress
  useEffect(() => {
    const handleVerticalScroll = () => {
      if (isDesktopHorizontal()) return;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setProgressPercent(
        computeProgressPercent(scrollTop, maxScroll, WORLD_STAGES.length)
      );
      setActiveStage(
        getActiveStageFromScroll(scrollTop, window.innerHeight, WORLD_STAGES.length)
      );
    };

    window.addEventListener('scroll', handleVerticalScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleVerticalScroll);
  }, []);

  // Unified Keyboard Input (WASD + Arrows + Space + M mute + focus-loss hygiene)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      const tag = el?.tagName?.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(el?.isContentEditable);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (modalMode !== 'closed' || isTypingTarget(event.target)) return;

      const key = event.key;
      if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        event.preventDefault();
        keysRef.current.right = true;
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        event.preventDefault();
        keysRef.current.left = true;
      } else if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W') {
        event.preventDefault();
        if (!keysRef.current.jumpHeld) {
          keysRef.current.jumpJustPressed = true;
        }
        keysRef.current.jumpHeld = true;
      } else if (key === 'm' || key === 'M') {
        event.preventDefault();
        handleToggleSound();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key;
      if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        keysRef.current.right = false;
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        keysRef.current.left = false;
      } else if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W') {
        keysRef.current.jumpHeld = false;
      }
    };

    const clearKeys = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      keysRef.current.jumpHeld = false;
      keysRef.current.jumpJustPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, [handleToggleSound, modalMode]);

  useEffect(() => {
    return () => {
      if (mobileJumpTimerRef.current !== null) {
        window.clearTimeout(mobileJumpTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden lg:overflow-hidden"
      data-active-stage={WORLD_STAGES[activeStage]?.id}
    >
      <HudBar
        activeStage={activeStage}
        progressPercent={progressPercent}
        score={score}
        coinsCollected={collectedCoins.size}
        totalCoins={WORLD_COINS.length}
        bugsFixed={bugsFixed}
        totalBugs={PATROL_BUGS.length}
        goalReached={goalReached}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onSelectStage={navigateToStage}
      />

      <main
        ref={scrollerRef}
        className="relative flex flex-col lg:flex-row lg:w-screen lg:h-screen lg:overflow-x-auto lg:overflow-y-hidden no-scrollbar"
      >
        {/* Inner full-width world container holding all 6 stages + playable 2D layer */}
        <div className="relative flex flex-col lg:flex-row shrink-0">
          <div className="shrink-0">
            <HeroWorld
              onNavigate={navigateToStage}
              onCollectCoin={handleCollectDecorativeCoin}
            />
          </div>

          <div className="shrink-0">
            <AboutWorld
              onNavigate={navigateToStage}
              onCollectCoin={handleCollectDecorativeCoin}
            />
          </div>

          <div className="shrink-0">
            <ServicesWorld
              onNavigate={navigateToStage}
              onCollectCoin={handleCollectDecorativeCoin}
              onInteract={handleUiInteract}
            />
          </div>

          <div className="shrink-0">
            <ProjectsWorld
              onNavigate={navigateToStage}
              onSelectProject={handleOpenProject}
              onOpenAllProjects={handleOpenAllProjects}
              onInteract={handleUiInteract}
            />
          </div>

          <div className="shrink-0">
            <JourneyWorld
              onNavigate={navigateToStage}
              onCollectCoin={handleCollectDecorativeCoin}
              onInteract={handleUiInteract}
            />
          </div>

          <div className="shrink-0">
            <ContactWorld
              onNavigate={navigateToStage}
              onSuccessSubmit={() => {
                setScore((prev) => prev + 500);
                soundEngine.play('success');
              }}
            />
          </div>

          {/* Interactive 2D Platformer World Entities & Playable Desktop Character */}
          <GamePlayLayer
            stageWidth={stageWidth}
            collectedCoins={collectedCoins}
            usedBlocks={usedBlocks}
            bumpedBlockId={bumpedBlockId}
            goalReached={goalReached}
            popups={popups}
            particles={particles}
            bugRefs={bugRefs}
            onClickCoin={handleClickWorldCoin}
            onClickBlock={handleClickBlock}
          />

          <HeroCharacter
            facing={facing}
            isMoving={isMoving}
            isJumping={isJumping}
            isDesktopWorldMode={true}
            worldRef={heroDomRef}
            onJump={triggerJump}
          />
        </div>
      </main>

      {/* Mobile compact character */}
      <HeroCharacter
        facing={facing}
        isMoving={isMoving}
        isJumping={isJumping}
        isDesktopWorldMode={false}
        onJump={triggerJump}
      />

      {/* Desktop bottom-corner tactile 2D Arcade D-Pad & Jump Button */}
      <ArcadeControls
        onPressLeft={(down) => {
          keysRef.current.left = down;
        }}
        onPressRight={(down) => {
          keysRef.current.right = down;
        }}
        onPressJump={(down) => {
          if (down && !keysRef.current.jumpHeld) {
            keysRef.current.jumpJustPressed = true;
          }
          keysRef.current.jumpHeld = down;
        }}
      />

      <ProjectsModal
        mode={modalMode}
        selectedProject={selectedProject}
        onClose={handleCloseModal}
        onSelectProject={handleOpenProject}
        onBackToAll={handleOpenAllProjects}
      />
    </div>
  );
}

export default App;
