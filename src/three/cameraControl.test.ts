import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  clampCameraDistance,
  computeFollowTargetZ,
  computePositionAtDistance,
  computeZoomTargetDistance,
  createCameraSnapshot,
  distanceBetween,
  shouldTriggerAutoTransition,
  snapshotsEqual,
  stepSmoothDistance,
  type CameraTriggerState,
} from './cameraControl';

test('clampCameraDistance enforces min/max zoom limits and handles invalid values', () => {
  assert.equal(clampCameraDistance(2), CAMERA_MIN_DISTANCE);
  assert.equal(clampCameraDistance(200), CAMERA_MAX_DISTANCE);
  assert.equal(clampCameraDistance(24), 24);
  assert.equal(clampCameraDistance(Number.NaN), CAMERA_MAX_DISTANCE);
  assert.equal(clampCameraDistance(-5), CAMERA_MAX_DISTANCE);
});

test('computeZoomTargetDistance steps smoothly in/out and ignores input when locked', () => {
  const start = 20;
  const zoomedIn = computeZoomTargetDistance(start, 'in', false);
  const zoomedOut = computeZoomTargetDistance(start, 'out', false);
  assert.ok(zoomedIn < start && zoomedIn >= CAMERA_MIN_DISTANCE);
  assert.ok(zoomedOut > start && zoomedOut <= CAMERA_MAX_DISTANCE);

  // Repeated zoom stops cleanly at limits
  let d = 20;
  for (let i = 0; i < 40; i++) d = computeZoomTargetDistance(d, 'in', false);
  assert.equal(d, CAMERA_MIN_DISTANCE);

  for (let i = 0; i < 40; i++) d = computeZoomTargetDistance(d, 'out', false);
  assert.equal(d, CAMERA_MAX_DISTANCE);

  // Locked prevents both zoom in and zoom out completely
  assert.equal(computeZoomTargetDistance(18.5, 'in', true), 18.5);
  assert.equal(computeZoomTargetDistance(18.5, 'out', true), 18.5);
});

test('computePositionAtDistance preserves exact viewing direction and target', () => {
  const target = { x: 0, y: -0.1, z: 0.52 };
  const startPos = { x: 6, y: 12, z: 10.52 };
  const nextDist = 12;
  const nextPos = computePositionAtDistance(startPos, target, nextDist);

  assert.ok(Math.abs(distanceBetween(nextPos, target) - nextDist) < 1e-6);

  // Normalized ray direction matches before and after zoom
  const origD = distanceBetween(startPos, target);
  const nextD = distanceBetween(nextPos, target);
  assert.ok(Math.abs((startPos.x - target.x) / origD - (nextPos.x - target.x) / nextD) < 1e-6);
  assert.ok(Math.abs((startPos.y - target.y) / origD - (nextPos.y - target.y) / nextD) < 1e-6);
  assert.ok(Math.abs((startPos.z - target.z) / origD - (nextPos.z - target.z) / nextD) < 1e-6);
});

test('stepSmoothDistance converges smoothly without overshoot', () => {
  let current = 30;
  const goal = 15;
  let steps = 0;
  while (steps < 120) {
    const res = stepSmoothDistance(current, goal, 0.016, 10);
    assert.ok(res.distance <= current);
    assert.ok(res.distance >= goal);
    current = res.distance;
    steps += 1;
    if (res.settled) break;
  }
  assert.equal(current, goal);
  assert.ok(steps > 3 && steps < 100);
});

test('createCameraSnapshot preserves exact coordinates across lock state', () => {
  const pos = { x: 4.25, y: 11.7, z: 8.9 };
  const target = { x: 0, y: -0.1, z: 0.52 };
  const snapA = createCameraSnapshot(pos, target);
  const snapB = createCameraSnapshot({ ...pos }, { ...target });
  assert.equal(snapshotsEqual(snapA, snapB), true);
  assert.equal(snapshotsEqual(snapA, createCameraSnapshot({ ...pos, x: pos.x + 0.01 }, target)), false);
});

test('shouldTriggerAutoTransition strictly blocks all camera motion while locked', () => {
  const base: CameraTriggerState = {
    cameraPreset: 'player',
    activeTurn: 'blue',
    cameraResetNonce: 1,
    isShowcaseMode: false,
    width: 1440,
    height: 900,
  };

  // Every possible trigger must return false when locked
  assert.equal(shouldTriggerAutoTransition(base, { ...base, activeTurn: 'red' }, true), false);
  assert.equal(shouldTriggerAutoTransition(base, { ...base, cameraPreset: 'top' }, true), false);
  assert.equal(shouldTriggerAutoTransition(base, { ...base, cameraResetNonce: 2 }, true), false);
  assert.equal(shouldTriggerAutoTransition(base, { ...base, width: 390, height: 844 }, true), false);
  assert.equal(shouldTriggerAutoTransition(base, { ...base, isShowcaseMode: true }, true), false);

  // When unlocked, identical state triggers nothing (no jump on toggle OFF)
  assert.equal(shouldTriggerAutoTransition(base, { ...base }, false), false);

  // When unlocked, iso preset turn change does NOT move camera
  const isoBase = { ...base, cameraPreset: 'iso' };
  assert.equal(shouldTriggerAutoTransition(isoBase, { ...isoBase, activeTurn: 'red' }, false), false);

  // When unlocked, 'player' (Follow Turn) preset turn change DOES follow turn
  assert.equal(shouldTriggerAutoTransition(base, { ...base, activeTurn: 'red' }, false), true);
  // Explicit reset, preset change, showcase toggle, and resize trigger normally when unlocked
  assert.equal(shouldTriggerAutoTransition(isoBase, { ...isoBase, cameraResetNonce: 2 }, false), true);
  assert.equal(shouldTriggerAutoTransition(isoBase, { ...isoBase, cameraPreset: 'top' }, false), true);
  assert.equal(shouldTriggerAutoTransition(isoBase, { ...isoBase, width: 844, height: 390 }, false), true);
});

test('computeFollowTargetZ mirrors controls.target.z symmetrically for Red in Follow Turn mode', () => {
  // Desktop / landscape aspect (>= 0.75)
  assert.equal(computeFollowTargetZ(16 / 9, 'player', 'blue'), 0.52);
  assert.equal(computeFollowTargetZ(16 / 9, 'player', 'red'), -0.52);
  // Portrait phone aspect (< 0.75)
  assert.equal(computeFollowTargetZ(390 / 844, 'player', 'blue'), 0.15);
  assert.equal(computeFollowTargetZ(390 / 844, 'player', 'red'), -0.15);
  // Non-follow presets keep fixed base target Z regardless of turn
  assert.equal(computeFollowTargetZ(16 / 9, 'iso', 'red'), 0.52);
  assert.equal(computeFollowTargetZ(16 / 9, 'top', 'red'), 0.52);
  assert.equal(computeFollowTargetZ(390 / 844, 'iso', 'red'), 0.15);
});

