import { describe, expect, it } from "vitest";

import {
  ACTIVE_TONEARM_PITCH,
  ACTIVE_TONEARM_YAW,
  INITIAL_HERO_YAW,
  MAX_INSPECTION_YAW,
  REST_TONEARM_PITCH,
  REST_TONEARM_YAW,
  SWITCH_OFF_ANGLE,
  SWITCH_ON_ANGLE,
  TARGET_SPIN_RAD_PER_SEC,
  clampInspectionYaw,
  createInitialTurntableState,
  isPointerClick,
  stepHorizontalRotation,
  stepTurntableKinematics,
} from "./kinematics";

describe("turntableKinematics", () => {
  it("spinning state smoothly accelerates platter and cues tonearm onto vinyl grooves", () => {
    let state = createInitialTurntableState(false);
    expect(state.platterSpeed).toBe(0);
    expect(state.tonearmYaw).toBe(REST_TONEARM_YAW);

    // Advance 2.5 seconds at ~60fps
    let active = false;
    for (let i = 0; i < 150; i++) {
      const res = stepTurntableKinematics(state, true, 1 / 60);
      state = res.state;
      active = res.active;
    }

    expect(active).toBe(true);
    expect(Math.abs(state.platterSpeed - TARGET_SPIN_RAD_PER_SEC)).toBeLessThan(0.02);
    expect(Math.abs(state.tonearmYaw - ACTIVE_TONEARM_YAW)).toBeLessThan(0.01);
    expect(Math.abs(state.tonearmPitch - ACTIVE_TONEARM_PITCH)).toBeLessThan(0.01);
    expect(Math.abs(state.switchAngle - SWITCH_ON_ANGLE)).toBeLessThan(0.01);
  });

  it("pausing turntable decelerates platter, lifts tonearm back to rest, and settles to idle", () => {
    let state = createInitialTurntableState(true);
    let active = true;

    for (let i = 0; i < 240; i++) {
      const res = stepTurntableKinematics(state, false, 1 / 60);
      state = res.state;
      active = res.active;
    }

    expect(active).toBe(false);
    expect(state.platterSpeed).toBe(0);
    expect(state.tonearmYaw).toBe(REST_TONEARM_YAW);
    expect(state.tonearmPitch).toBe(REST_TONEARM_PITCH);
    expect(state.switchAngle).toBe(SWITCH_OFF_ANGLE);
  });

  it("inspection yaw clamping and click vs drag discrimination work reliably", () => {
    expect(clampInspectionYaw(2.0)).toBe(MAX_INSPECTION_YAW);
    expect(clampInspectionYaw(-2.0)).toBe(-MAX_INSPECTION_YAW);
    expect(clampInspectionYaw(0.25)).toBe(0.25);

    expect(isPointerClick(100, 100, 102, 103)).toBe(true);
    expect(isPointerClick(100, 100, 118, 102)).toBe(false);
  });

  it("horizontal rotation smoothly tracks full 360-degree targets and settles cleanly", () => {
    let yaw = INITIAL_HERO_YAW;
    const target = INITIAL_HERO_YAW + Math.PI * 1.4;
    let active = true;

    for (let i = 0; i < 120; i++) {
      const res = stepHorizontalRotation(yaw, target, 1 / 60);
      yaw = res.yaw;
      active = res.active;
    }

    expect(active).toBe(false);
    expect(Math.abs(yaw - target)).toBeLessThan(0.001);
  });
});
