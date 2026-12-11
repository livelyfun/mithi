import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClothFlagGeometry, computeWindStrength } from './windPhysics';

test('computeWindStrength stays within realistic positive gust bounds over time', () => {
  for (let t = 0; t < 20; t += 0.25) {
    const w = computeWindStrength(t);
    assert.ok(w >= 0.55 && w <= 1.75, `wind strength out of bounds: ${w}`);
  }
});

test('buildClothFlagGeometry keeps flagpole anchor fixed while fluttering tail changes over time', () => {
  const g0 = buildClothFlagGeometry({
    anchorX: 178,
    anchorY: 32,
    length: 62,
    height: 30,
    timeSec: 0,
  });
  const g1 = buildClothFlagGeometry({
    anchorX: 178,
    anchorY: 32,
    length: 62,
    height: 30,
    timeSec: 0.35,
  });

  // Starts pinned at anchorX=178, anchorY=32
  assert.ok(g0.fillPath.startsWith('M178.0 32.0'));
  assert.ok(g1.fillPath.startsWith('M178.0 32.0'));
  // Tail visibly ripples between t=0 and t=0.35
  assert.notEqual(g0.fillPath, g1.fillPath);
  assert.ok(g0.stripePath.startsWith('M'));
  assert.ok(g0.shadowPath.endsWith('Z'));
});
