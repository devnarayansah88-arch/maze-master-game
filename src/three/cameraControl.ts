export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface CameraSnapshot {
  position: Vec3Like;
  target: Vec3Like;
  distance: number;
}

export const CAMERA_MIN_DISTANCE = 9;
export const CAMERA_MAX_DISTANCE = 54;
export const CAMERA_ZOOM_STEP_RATIO = 0.82;
export const CAMERA_ZOOM_SETTLE_EPSILON = 0.02;

export function clampCameraDistance(distance: number): number {
  if (!Number.isFinite(distance) || distance <= 0) {
    return CAMERA_MAX_DISTANCE;
  }
  return Math.max(CAMERA_MIN_DISTANCE, Math.min(CAMERA_MAX_DISTANCE, distance));
}

export function distanceBetween(a: Vec3Like, b: Vec3Like): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.hypot(dx, dy, dz);
}

/**
 * Computes the next target camera distance for a discrete zoom step (+1 = zoom in, -1 = zoom out).
 * Returns the exact current distance unchanged when locked.
 */
export function computeZoomTargetDistance(
  currentDistance: number,
  direction: 'in' | 'out',
  locked: boolean,
): number {
  const safeCurrent = clampCameraDistance(currentDistance);
  if (locked) return safeCurrent;
  const next =
    direction === 'in'
      ? safeCurrent * CAMERA_ZOOM_STEP_RATIO
      : safeCurrent / CAMERA_ZOOM_STEP_RATIO;
  return clampCameraDistance(next);
}

/**
 * Computes a world position along the same camera->target ray at `nextDistance`.
 * Preserves viewing angle (azimuth & elevation) exactly.
 */
export function computePositionAtDistance(
  position: Vec3Like,
  target: Vec3Like,
  nextDistance: number,
): Vec3Like {
  const safeDist = clampCameraDistance(nextDistance);
  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const currentDist = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(currentDist) || currentDist < 1e-5) {
    return {
      x: target.x,
      y: target.y + safeDist * 0.8,
      z: target.z + safeDist * 0.6,
    };
  }
  const scale = safeDist / currentDist;
  return {
    x: target.x + dx * scale,
    y: target.y + dy * scale,
    z: target.z + dz * scale,
  };
}

/**
 * Advances a smooth exponential zoom interpolation by `dt` seconds without overshooting.
 */
export function stepSmoothDistance(
  currentDistance: number,
  goalDistance: number,
  dt: number,
  speed = 10,
): { distance: number; settled: boolean } {
  const clampedGoal = clampCameraDistance(goalDistance);
  const safeDt = Math.max(0, Math.min(dt, 0.05));
  if (Math.abs(clampedGoal - currentDistance) <= CAMERA_ZOOM_SETTLE_EPSILON) {
    return { distance: clampedGoal, settled: true };
  }
  const alpha = 1 - Math.exp(-speed * safeDt);
  const next = currentDistance + (clampedGoal - currentDistance) * alpha;
  if (Math.abs(clampedGoal - next) <= CAMERA_ZOOM_SETTLE_EPSILON) {
    return { distance: clampedGoal, settled: true };
  }
  return { distance: clampCameraDistance(next), settled: false };
}

export function createCameraSnapshot(position: Vec3Like, target: Vec3Like): CameraSnapshot {
  return {
    position: { x: position.x, y: position.y, z: position.z },
    target: { x: target.x, y: target.y, z: target.z },
    distance: distanceBetween(position, target),
  };
}

export function snapshotsEqual(a: CameraSnapshot | null, b: CameraSnapshot | null, eps = 1e-4): boolean {
  if (!a || !b) return false;
  return (
    Math.abs(a.position.x - b.position.x) <= eps &&
    Math.abs(a.position.y - b.position.y) <= eps &&
    Math.abs(a.position.z - b.position.z) <= eps &&
    Math.abs(a.target.x - b.target.x) <= eps &&
    Math.abs(a.target.y - b.target.y) <= eps &&
    Math.abs(a.target.z - b.target.z) <= eps
  );
}

export interface CameraTriggerState {
  cameraPreset: string;
  activeTurn: string;
  cameraResetNonce: number;
  isShowcaseMode: boolean;
  width: number;
  height: number;
}

/**
 * Determines whether a change in props/viewport should trigger an automatic camera transition.
 * Strictly returns false while locked, and never triggers a jump simply from unlocking.
 */
export function shouldTriggerAutoTransition(
  prev: CameraTriggerState,
  next: CameraTriggerState,
  locked: boolean,
): boolean {
  if (locked) return false;
  if (prev.cameraResetNonce !== next.cameraResetNonce) return true;
  if (prev.cameraPreset !== next.cameraPreset) return true;
  if (prev.isShowcaseMode !== next.isShowcaseMode) return true;
  if (prev.width !== next.width || prev.height !== next.height) return true;
  // Turn changes only reposition the camera when using the 'player' (Follow Turn) preset
  if (prev.activeTurn !== next.activeTurn && next.cameraPreset === 'player' && !next.isShowcaseMode) {
    return true;
  }
  return false;
}

/**
 * Computes symmetric look-at target Z so Follow Turn mirrors framing cleanly between Blue (+Z) and Red (-Z).
 */
export function computeFollowTargetZ(
  aspect: number,
  cameraPreset: string,
  activeTurn: string,
): number {
  const baseZ = aspect < 0.75 ? 0.15 : 0.52;
  return cameraPreset === 'player' && activeTurn === 'red' ? -baseZ : baseZ;
}

