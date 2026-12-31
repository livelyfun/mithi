import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CAMERA_STOPS,
  getScrollProgressForStop,
  mapProgressWithDwell,
} from './cameraPath.ts';

test('mapProgressWithDwell pins endpoints and clamps out-of-range inputs', () => {
  assert.equal(mapProgressWithDwell(0).t, 0);
  assert.equal(mapProgressWithDwell(0).index, 0);
  assert.equal(mapProgressWithDwell(-0.5).t, 0);
  assert.equal(mapProgressWithDwell(1).t, 1);
  assert.equal(mapProgressWithDwell(1).index, DEFAULT_CAMERA_STOPS.length - 1);
  assert.equal(mapProgressWithDwell(1.8).t, 1);
});

test('mapProgressWithDwell is monotonically non-decreasing across the full climb', () => {
  let prev = -1;
  for (let i = 0; i <= 200; i++) {
    const p = i / 200;
    const { t } = mapProgressWithDwell(p);
    assert.ok(t >= prev - 1e-12, `t decreased at p=${p}: ${t} < ${prev}`);
    prev = t;
  }
});

test('mapProgressWithDwell holds t flat inside a stop dwell window', () => {
  const n = DEFAULT_CAMERA_STOPS.length - 1;
  const seg = 1;
  const startP = seg / n;
  const insideDwellP = (seg + 0.15) / n;
  assert.equal(mapProgressWithDwell(startP).t, mapProgressWithDwell(insideDwellP).t);
});

test('getScrollProgressForStop maps indices to 0..1 boundaries', () => {
  assert.equal(getScrollProgressForStop(0), 0);
  assert.equal(getScrollProgressForStop(DEFAULT_CAMERA_STOPS.length - 1), 1);
  assert.equal(getScrollProgressForStop(-3), 0);
  assert.equal(getScrollProgressForStop(99), 1);
});
