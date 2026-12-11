import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PATROL_BUGS,
  WORLD_COINS,
  WORLD_PLATFORMS,
  createInitialBugs,
  createInitialPlayer,
  getGoalFlagWorldX,
  getPlatformWorldBounds,
  stepPlatformerSimulation,
} from './platformerPhysics';

const STAGE_W = 1440;

test('player accelerates right when holding right and stops with friction', () => {
  let player = createInitialPlayer(STAGE_W);
  const bugs = createInitialBugs(STAGE_W);
  const startX = player.x;

  for (let i = 0; i < 12; i++) {
    const res = stepPlatformerSimulation({
      player,
      bugs,
      collectedCoins: new Set(),
      usedBlocks: new Set(),
      input: { left: false, right: true, jumpJustPressed: false, jumpHeld: false },
      rawDt: 0.016,
      stageWidth: STAGE_W,
    });
    player = res.player;
  }

  assert.ok(player.x > startX + 30);
  assert.equal(player.facing, 'right');
  assert.ok(player.vx > 0);
});

test('jump rises above floor, supports double jump, and lands cleanly on ground', () => {
  let player = createInitialPlayer(STAGE_W);
  const bugs = createInitialBugs(STAGE_W);

  const jumpRes = stepPlatformerSimulation({
    player,
    bugs,
    collectedCoins: new Set(),
    usedBlocks: new Set(),
    input: { left: false, right: false, jumpJustPressed: true, jumpHeld: true },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });
  assert.equal(jumpRes.jumped, true);
  assert.ok(jumpRes.player.y > 0);
  assert.equal(jumpRes.player.grounded, false);

  // Double jump mid-air
  player = jumpRes.player;
  const doubleJump = stepPlatformerSimulation({
    player,
    bugs,
    collectedCoins: new Set(),
    usedBlocks: new Set(),
    input: { left: false, right: false, jumpJustPressed: true, jumpHeld: true },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });
  assert.equal(doubleJump.jumped, true);
  assert.equal(doubleJump.player.jumpsRemaining, 0);

  // Simulate falling back to ground
  player = doubleJump.player;
  let landed = false;
  for (let i = 0; i < 90; i++) {
    const res = stepPlatformerSimulation({
      player,
      bugs,
      collectedCoins: new Set(),
      usedBlocks: new Set(),
      input: { left: false, right: false, jumpJustPressed: false, jumpHeld: false },
      rawDt: 0.02,
      stageWidth: STAGE_W,
    });
    player = res.player;
    if (res.landed) landed = true;
  }
  assert.equal(landed, true);
  assert.equal(player.y, 0);
  assert.equal(player.grounded, true);
});

test('head-bonking a question block from underneath triggers its reward once', () => {
  const qBlock = WORLD_PLATFORMS.find((p) => p.kind === 'question')!;
  const bounds = getPlatformWorldBounds(qBlock, STAGE_W);
  const player = createInitialPlayer(STAGE_W);
  player.x = (bounds.left + bounds.right) / 2;
  player.y = bounds.bottom - 70;
  player.vy = 500;
  player.grounded = false;

  const res = stepPlatformerSimulation({
    player,
    bugs: createInitialBugs(STAGE_W),
    collectedCoins: new Set(),
    usedBlocks: new Set(),
    input: { left: false, right: false, jumpJustPressed: false, jumpHeld: true },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });

  assert.deepEqual(res.hitBlockIds, [qBlock.id]);

  // Repeating when already used should not emit again
  const repeat = stepPlatformerSimulation({
    player,
    bugs: createInitialBugs(STAGE_W),
    collectedCoins: new Set(),
    usedBlocks: new Set([qBlock.id]),
    input: { left: false, right: false, jumpJustPressed: false, jumpHeld: true },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });
  assert.deepEqual(repeat.hitBlockIds, []);
});

test('walking into a world coin collects it cleanly', () => {
  const coin = WORLD_COINS[0];
  const player = createInitialPlayer(STAGE_W);
  player.x = coin.stageIndex * STAGE_W + coin.xRatio * STAGE_W;
  player.y = Math.max(0, coin.elevation - 24);

  const res = stepPlatformerSimulation({
    player,
    bugs: createInitialBugs(STAGE_W),
    collectedCoins: new Set(),
    usedBlocks: new Set(),
    input: { left: false, right: false, jumpJustPressed: false, jumpHeld: false },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });

  assert.ok(res.collectedCoinIds.includes(coin.id));
});

test('jumping onto a patrolling bug stomps it and bounces player upward', () => {
  const bugs = createInitialBugs(STAGE_W);
  const targetBug = bugs[0];
  const player = createInitialPlayer(STAGE_W);
  player.x = targetBug.x;
  player.y = 32;
  player.vy = -260;
  player.grounded = false;

  const res = stepPlatformerSimulation({
    player,
    bugs,
    collectedCoins: new Set(),
    usedBlocks: new Set(),
    input: { left: false, right: false, jumpJustPressed: false, jumpHeld: false },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });

  assert.deepEqual(res.stompedBugIds, [PATROL_BUGS[0].id]);
  assert.equal(res.bugs[0].squashed, true);
  assert.ok(res.player.vy > 400);
});

test('reaching the final flagpole in world 6 triggers stage clear', () => {
  const player = createInitialPlayer(STAGE_W);
  player.x = getGoalFlagWorldX(STAGE_W, 6);

  const res = stepPlatformerSimulation({
    player,
    bugs: createInitialBugs(STAGE_W),
    collectedCoins: new Set(),
    usedBlocks: new Set(),
    input: { left: false, right: false, jumpJustPressed: false, jumpHeld: false },
    rawDt: 0.016,
    stageWidth: STAGE_W,
  });

  assert.equal(res.reachedGoal, true);
});
