export interface TurntableKinematicsState {
  /** Current platter angular velocity in rad/s */
  platterSpeed: number;
  /** Accumulated platter rotation angle in radians */
  platterAngle: number;
  /** Tonearm horizontal sweep angle (0 = rest cradle, ACTIVE_TONEARM_YAW = playing on vinyl groove) */
  tonearmYaw: number;
  /** Tonearm vertical cue lift (0 = stylus resting on record, TONEARM_LIFT_PITCH = lifted clear) */
  tonearmPitch: number;
  /** Power toggle switch tilt angle in radians */
  switchAngle: number;
}

/** Visual 33⅓ RPM speed (slightly slower than true 3.49 rad/s so center label artwork stays legible while spinning) */
export const TARGET_SPIN_RAD_PER_SEC = 1.65;
export const REST_TONEARM_YAW = 0;
export const ACTIVE_TONEARM_YAW = 0.44;
export const REST_TONEARM_PITCH = 0.065;
export const ACTIVE_TONEARM_PITCH = 0;
export const SWITCH_ON_ANGLE = 0.34;
export const SWITCH_OFF_ANGLE = -0.34;

export const MAX_INSPECTION_YAW = 0.52;
export const CLICK_DRAG_THRESHOLD_PX = 6;

export function createInitialTurntableState(isSpinning: boolean): TurntableKinematicsState {
  return {
    platterSpeed: isSpinning ? TARGET_SPIN_RAD_PER_SEC : 0,
    platterAngle: 0,
    tonearmYaw: isSpinning ? ACTIVE_TONEARM_YAW : REST_TONEARM_YAW,
    tonearmPitch: isSpinning ? ACTIVE_TONEARM_PITCH : REST_TONEARM_PITCH,
    switchAngle: isSpinning ? SWITCH_ON_ANGLE : SWITCH_OFF_ANGLE,
  };
}

function dampValue(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Advances platter inertia, S-tonearm cueing/tracking sweep, and chrome power switch lever.
 * Returns whether the turntable still has active motion (used to sleep on-demand WebGL when settled).
 */
export function stepTurntableKinematics(
  state: TurntableKinematicsState,
  isSpinning: boolean,
  rawDelta: number,
): { state: TurntableKinematicsState; active: boolean } {
  const dt = Math.min(Math.max(rawDelta, 0), 0.12);

  const targetSpeed = isSpinning ? TARGET_SPIN_RAD_PER_SEC : 0;
  const targetYaw = isSpinning ? ACTIVE_TONEARM_YAW : REST_TONEARM_YAW;
  const targetSwitch = isSpinning ? SWITCH_ON_ANGLE : SWITCH_OFF_ANGLE;

  const nextSpeed = dampValue(state.platterSpeed, targetSpeed, isSpinning ? 4.2 : 3.4, dt);
  const nextYaw = dampValue(state.tonearmYaw, targetYaw, 6.2, dt);

  // Cueing realism: keep tonearm slightly lifted while sweeping across the rim, lower smoothly once over the grooves
  const isOverGrooves = nextYaw > ACTIVE_TONEARM_YAW * 0.78;
  const targetPitch = isSpinning && isOverGrooves ? ACTIVE_TONEARM_PITCH : REST_TONEARM_PITCH;
  const nextPitch = dampValue(state.tonearmPitch, targetPitch, 9.5, dt);

  const nextSwitch = dampValue(state.switchAngle, targetSwitch, 14, dt);

  // Platter rotates clockwise when viewed from above (negative Y rotation in Three.js right-handed space)
  const nextAngle = (state.platterAngle - nextSpeed * dt) % (Math.PI * 2);

  const settled =
    !isSpinning &&
    Math.abs(nextSpeed) < 0.004 &&
    Math.abs(nextYaw - targetYaw) < 0.002 &&
    Math.abs(nextPitch - targetPitch) < 0.002 &&
    Math.abs(nextSwitch - targetSwitch) < 0.002;

  return {
    state: {
      platterSpeed: settled ? 0 : nextSpeed,
      platterAngle: nextAngle,
      tonearmYaw: settled ? targetYaw : nextYaw,
      tonearmPitch: settled ? targetPitch : nextPitch,
      switchAngle: settled ? targetSwitch : nextSwitch,
    },
    active: !settled,
  };
}

export const INITIAL_HERO_YAW = (-25 * Math.PI) / 180;
export const HORIZONTAL_DRAG_SENSITIVITY = 0.0085;

export function clampInspectionYaw(yaw: number): number {
  return Math.max(-MAX_INSPECTION_YAW, Math.min(MAX_INSPECTION_YAW, yaw));
}

/**
 * Smoothly damps horizontal turntable yaw toward the user's dragged target angle (full 360° Y-axis rotation).
 * Returns whether angular damping is still active so on-demand WebGL sleeps once settled.
 */
export function stepHorizontalRotation(
  currentYaw: number,
  targetYaw: number,
  rawDelta: number,
): { yaw: number; active: boolean } {
  const dt = Math.min(Math.max(rawDelta, 0), 0.12);
  const diff = targetYaw - currentYaw;
  if (Math.abs(diff) < 0.0008) {
    return { yaw: targetYaw, active: false };
  }
  const nextYaw = dampValue(currentYaw, targetYaw, 11.5, dt);
  const remaining = Math.abs(targetYaw - nextYaw);
  if (remaining < 0.0008) {
    return { yaw: targetYaw, active: false };
  }
  return { yaw: nextYaw, active: true };
}

export function isPointerClick(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): boolean {
  return Math.hypot(endX - startX, endY - startY) < CLICK_DRAG_THRESHOLD_PX;
}
