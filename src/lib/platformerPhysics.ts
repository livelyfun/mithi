export interface PlatformRect {
  id: string;
  stageIndex: number;
  /** X offset within the stage (0..1 normalized to stageWidth) */
  xRatio: number;
  /** Width in px */
  width: number;
  /** Height from the top of the ground floor in px (positive = higher up) */
  elevation: number;
  height: number;
  kind: 'brick' | 'question' | 'pipe' | 'ledge';
  rewardText?: string;
}

export interface WorldCoin {
  id: string;
  stageIndex: number;
  xRatio: number;
  /** Height above ground floor in px */
  elevation: number;
}

export interface PatrolBug {
  id: string;
  stageIndex: number;
  minXRatio: number;
  maxXRatio: number;
  speed: number;
}

export interface LiveBugState {
  id: string;
  x: number;
  dir: 1 | -1;
  squashed: boolean;
  squashTimer: number;
}

export interface PlayerPhysicsState {
  /** World X position in px (center of player) */
  x: number;
  /** Height above ground floor in px (>= 0, 0 = standing on ground) */
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsRemaining: number;
  walkCycle: number;
  squashX: number;
  squashY: number;
  hurtTimer: number;
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
}

export interface StepResult {
  player: PlayerPhysicsState;
  bugs: LiveBugState[];
  jumped: boolean;
  landed: boolean;
  collectedCoinIds: string[];
  hitBlockIds: string[];
  stompedBugIds: string[];
  bumpedBug: boolean;
  reachedGoal: boolean;
}

export const PLAYER_HALF_W = 24;
export const PLAYER_H = 68;
export const GRAVITY = 2150; // px/s^2 downward
export const JUMP_VELOCITY = 790; // px/s upward
export const DOUBLE_JUMP_VELOCITY = 670;
export const MOVE_ACCEL = 2900;
export const MOVE_FRICTION = 2400;
export const MAX_RUN_SPEED = 470;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.13;

export const WORLD_PLATFORMS: readonly PlatformRect[] = [
  // World 1 (Hero): floating question block & green warp pipe on right
  {
    id: 'q-hero-1',
    stageIndex: 0,
    xRatio: 0.34,
    width: 52,
    elevation: 132,
    height: 44,
    kind: 'question',
    rewardText: 'BIT STUDENT · BIRATNAGAR',
  },
  {
    id: 'pipe-hero-end',
    stageIndex: 0,
    xRatio: 0.78,
    width: 68,
    elevation: 72,
    height: 72,
    kind: 'pipe',
  },
  // World 2 (About): jumpable brick platform left & question block right
  {
    id: 'brick-about-1',
    stageIndex: 1,
    xRatio: 0.14,
    width: 156,
    elevation: 120,
    height: 44,
    kind: 'brick',
  },
  {
    id: 'q-about-1',
    stageIndex: 1,
    xRatio: 0.84,
    width: 52,
    elevation: 132,
    height: 44,
    kind: 'question',
    rewardText: 'FULL-STACK · AI · RAG',
  },
  // World 3 (Services): brick ledge left, question block center-right, pipe right
  {
    id: 'brick-services-1',
    stageIndex: 2,
    xRatio: 0.15,
    width: 112,
    elevation: 118,
    height: 44,
    kind: 'brick',
  },
  {
    id: 'q-services-1',
    stageIndex: 2,
    xRatio: 0.8,
    width: 52,
    elevation: 132,
    height: 44,
    kind: 'question',
    rewardText: 'DOCKER + CI/CD READY',
  },
  // World 4 (Projects): question block & pipe
  {
    id: 'q-projects-1',
    stageIndex: 3,
    xRatio: 0.08,
    width: 52,
    elevation: 128,
    height: 44,
    kind: 'question',
    rewardText: '7 PRODUCTION PROJECTS',
  },
  {
    id: 'pipe-projects-end',
    stageIndex: 3,
    xRatio: 0.8,
    width: 68,
    elevation: 72,
    height: 72,
    kind: 'pipe',
  },
  // World 5 (Journey): symmetrical brick platforms + question block
  {
    id: 'brick-journey-l',
    stageIndex: 4,
    xRatio: 0.11,
    width: 148,
    elevation: 124,
    height: 44,
    kind: 'brick',
  },
  {
    id: 'q-journey-1',
    stageIndex: 4,
    xRatio: 0.85,
    width: 52,
    elevation: 130,
    height: 44,
    kind: 'question',
    rewardText: 'POSTGRESQL + .NET 10',
  },
  // World 6 (Contact): green bouncy ledge on left
  {
    id: 'ledge-contact-1',
    stageIndex: 5,
    xRatio: 0.11,
    width: 140,
    elevation: 116,
    height: 36,
    kind: 'ledge',
  },
];

export const WORLD_COINS: readonly WorldCoin[] = [
  // Hero coin arc over pipe & ground
  { id: 'c-0-1', stageIndex: 0, xRatio: 0.62, elevation: 42 },
  { id: 'c-0-2', stageIndex: 0, xRatio: 0.72, elevation: 118 },
  { id: 'c-0-3', stageIndex: 0, xRatio: 0.8, elevation: 142 },
  // About coins above brick platform
  { id: 'c-1-1', stageIndex: 1, xRatio: 0.16, elevation: 158 },
  { id: 'c-1-2', stageIndex: 1, xRatio: 0.21, elevation: 158 },
  { id: 'c-1-3', stageIndex: 1, xRatio: 0.89, elevation: 42 },
  // Services coins
  { id: 'c-2-1', stageIndex: 2, xRatio: 0.17, elevation: 156 },
  { id: 'c-2-2', stageIndex: 2, xRatio: 0.68, elevation: 42 },
  { id: 'c-2-3', stageIndex: 2, xRatio: 0.74, elevation: 42 },
  // Projects coins arcing cleanly over the warp pipe
  { id: 'c-3-1', stageIndex: 3, xRatio: 0.14, elevation: 42 },
  { id: 'c-3-2', stageIndex: 3, xRatio: 0.74, elevation: 114 },
  { id: 'c-3-3', stageIndex: 3, xRatio: 0.82, elevation: 138 },
  // Journey coins
  { id: 'c-4-1', stageIndex: 4, xRatio: 0.13, elevation: 162 },
  { id: 'c-4-2', stageIndex: 4, xRatio: 0.17, elevation: 162 },
  { id: 'c-4-3', stageIndex: 4, xRatio: 0.21, elevation: 162 },
  // Contact coins arcing above the CV signpost toward the Goal Flagpole
  { id: 'c-5-1', stageIndex: 5, xRatio: 0.14, elevation: 152 },
  { id: 'c-5-2', stageIndex: 5, xRatio: 0.72, elevation: 52 },
  { id: 'c-5-3', stageIndex: 5, xRatio: 0.81, elevation: 132 },
];

export const PATROL_BUGS: readonly PatrolBug[] = [
  { id: 'bug-1', stageIndex: 1, minXRatio: 0.34, maxXRatio: 0.66, speed: 78 },
  { id: 'bug-2', stageIndex: 2, minXRatio: 0.34, maxXRatio: 0.64, speed: 88 },
  { id: 'bug-3', stageIndex: 3, minXRatio: 0.35, maxXRatio: 0.65, speed: 94 },
  { id: 'bug-4', stageIndex: 4, minXRatio: 0.36, maxXRatio: 0.66, speed: 92 },
];

export function createInitialPlayer(stageWidth: number): PlayerPhysicsState {
  return {
    x: Math.round(stageWidth * 0.5),
    y: 0,
    vx: 0,
    vy: 0,
    facing: 'right',
    grounded: true,
    coyoteTimer: COYOTE_TIME,
    jumpBufferTimer: 0,
    jumpsRemaining: 2,
    walkCycle: 0,
    squashX: 1,
    squashY: 1,
    hurtTimer: 0,
  };
}

export function createInitialBugs(stageWidth: number): LiveBugState[] {
  return PATROL_BUGS.map((bug) => ({
    id: bug.id,
    x: (bug.stageIndex + (bug.minXRatio + bug.maxXRatio) * 0.5) * stageWidth,
    dir: 1,
    squashed: false,
    squashTimer: 0,
  }));
}

export function getPlatformWorldBounds(platform: PlatformRect, stageWidth: number) {
  const left = platform.stageIndex * stageWidth + platform.xRatio * stageWidth;
  return {
    left,
    right: left + platform.width,
    top: platform.elevation,
    bottom: Math.max(0, platform.elevation - platform.height),
  };
}

export function getGoalFlagWorldX(stageWidth: number, stageCount: number = 6): number {
  return (stageCount - 1) * stageWidth + stageWidth * 0.865;
}

export function stepPlatformerSimulation(params: {
  player: PlayerPhysicsState;
  bugs: LiveBugState[];
  collectedCoins: ReadonlySet<string>;
  usedBlocks: ReadonlySet<string>;
  input: InputSnapshot;
  rawDt: number;
  stageWidth: number;
  stageCount?: number;
}): StepResult {
  const {
    collectedCoins,
    usedBlocks,
    input,
    stageWidth,
    stageCount = 6,
  } = params;
  const dt = Math.min(Math.max(params.rawDt, 0.001), 0.05);
  const worldMaxX = stageCount * stageWidth - 48;
  const prevY = params.player.y;
  const wasGrounded = params.player.grounded;

  const p: PlayerPhysicsState = { ...params.player };
  let jumped = false;
  let landed = false;
  let bumpedBug = false;
  const collectedCoinIds: string[] = [];
  const hitBlockIds: string[] = [];
  const stompedBugIds: string[] = [];

  // Tick timers
  if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.grounded) {
    p.coyoteTimer = COYOTE_TIME;
    p.jumpsRemaining = 2;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  // Horizontal acceleration & friction
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.vx += moveDir * MOVE_ACCEL * dt;
    p.vx = Math.max(-MAX_RUN_SPEED, Math.min(MAX_RUN_SPEED, p.vx));
    p.facing = moveDir > 0 ? 'right' : 'left';
  } else {
    const decel = MOVE_FRICTION * dt;
    if (Math.abs(p.vx) <= decel) {
      p.vx = 0;
    } else {
      p.vx -= Math.sign(p.vx) * decel;
    }
  }

  // Execute buffered jump (ground/coyote or mid-air double jump)
  if (p.jumpBufferTimer > 0) {
    if (p.coyoteTimer > 0) {
      p.vy = JUMP_VELOCITY;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpsRemaining = 1;
      p.squashX = 0.84;
      p.squashY = 1.2;
      jumped = true;
    } else if (p.jumpsRemaining > 0) {
      p.vy = DOUBLE_JUMP_VELOCITY;
      p.jumpBufferTimer = 0;
      p.jumpsRemaining = 0;
      p.squashX = 0.86;
      p.squashY = 1.16;
      jumped = true;
    }
  }

  // Variable jump height cut when releasing jump early while ascending
  if (!input.jumpHeld && p.vy > 280) {
    p.vy *= 0.86;
  }

  // Apply gravity & integrate position
  p.vy -= GRAVITY * dt;
  p.x = Math.max(48, Math.min(worldMaxX, p.x + p.vx * dt));
  p.y += p.vy * dt;
  p.grounded = false;

  // Platform collisions (land on top OR head-bonk from below)
  for (const plat of WORLD_PLATFORMS) {
    const bounds = getPlatformWorldBounds(plat, stageWidth);
    const overlapsX = p.x + PLAYER_HALF_W > bounds.left + 4 && p.x - PLAYER_HALF_W < bounds.right - 4;
    if (!overlapsX) continue;

    // Landing on top of platform
    if (p.vy <= 0 && prevY >= bounds.top - 8 && p.y <= bounds.top) {
      p.y = bounds.top;
      p.vy = 0;
      p.grounded = true;
      continue;
    }

    // Head-bonking a floating block from underneath
    if (
      plat.kind !== 'pipe' &&
      p.vy > 0 &&
      prevY + PLAYER_H <= bounds.bottom + 14 &&
      p.y + PLAYER_H >= bounds.bottom
    ) {
      p.y = Math.max(0, bounds.bottom - PLAYER_H);
      p.vy = -120;
      if (plat.kind === 'question' && !usedBlocks.has(plat.id)) {
        hitBlockIds.push(plat.id);
      }
    }
  }

  // Floor collision
  if (p.y <= 0) {
    p.y = 0;
    p.vy = 0;
    p.grounded = true;
  }

  // Detect landing squash
  if (!wasGrounded && p.grounded) {
    landed = true;
    p.squashX = 1.2;
    p.squashY = 0.8;
  }

  // Exponentially damp squash/stretch back toward 1
  const damp = Math.min(1, dt * 14);
  p.squashX += (1 - p.squashX) * damp;
  p.squashY += (1 - p.squashY) * damp;

  // Sync walk gait cycle to horizontal distance traveled
  if (p.grounded && Math.abs(p.vx) > 15) {
    p.walkCycle += (Math.abs(p.vx) * dt) / 26;
  } else if (p.grounded) {
    p.walkCycle = 0;
  }

  // Coin pickups
  for (const coin of WORLD_COINS) {
    if (collectedCoins.has(coin.id)) continue;
    const coinX = coin.stageIndex * stageWidth + coin.xRatio * stageWidth;
    const coinY = coin.elevation;
    const dx = Math.abs(p.x - coinX);
    const dy = Math.abs(p.y + PLAYER_H * 0.5 - coinY);
    if (dx < 34 && dy < 44) {
      collectedCoinIds.push(coin.id);
    }
  }

  // Update patrolling bugs & check stomp / bump collisions
  const nextBugs: LiveBugState[] = params.bugs.map((bugState, idx) => {
    const def = PATROL_BUGS[idx];
    if (!def) return bugState;

    if (bugState.squashed) {
      return {
        ...bugState,
        squashTimer: Math.max(0, bugState.squashTimer - dt),
      };
    }

    const minX = def.stageIndex * stageWidth + def.minXRatio * stageWidth;
    const maxX = def.stageIndex * stageWidth + def.maxXRatio * stageWidth;
    let nextX = bugState.x + bugState.dir * def.speed * dt;
    let nextDir = bugState.dir;
    if (nextX <= minX) {
      nextX = minX;
      nextDir = 1;
    } else if (nextX >= maxX) {
      nextX = maxX;
      nextDir = -1;
    }

    // Check collision with player
    const dx = Math.abs(p.x - nextX);
    if (dx < 32 && p.y < 38) {
      // Descending from above -> stomp!
      if (p.vy < -20 || prevY >= 24) {
        stompedBugIds.push(bugState.id);
        p.vy = 540; // bounce upward!
        p.grounded = false;
        p.jumpsRemaining = 1;
        p.squashX = 1.18;
        p.squashY = 0.84;
        return {
          ...bugState,
          x: nextX,
          dir: nextDir,
          squashed: true,
          squashTimer: 0.45,
        };
      } else if (p.hurtTimer <= 0) {
        // Playful knockback hop (no punishing game over)
        bumpedBug = true;
        p.hurtTimer = 0.85;
        p.vy = 380;
        p.vx = p.x < nextX ? -260 : 260;
        p.grounded = false;
      }
    }

    return {
      ...bugState,
      x: nextX,
      dir: nextDir,
    };
  });

  const goalX = getGoalFlagWorldX(stageWidth, stageCount);
  const reachedGoal = Math.abs(p.x - goalX) < 42;

  return {
    player: p,
    bugs: nextBugs,
    jumped,
    landed,
    collectedCoinIds,
    hitBlockIds,
    stompedBugIds,
    bumpedBug,
    reachedGoal,
  };
}
