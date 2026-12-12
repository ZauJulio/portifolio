import test from "node:test";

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
} from "./turntableKinematics";

import assert from "node:assert/strict";

test("spinning state smoothly accelerates platter and cues tonearm onto vinyl grooves", () => {
  let state = createInitialTurntableState(false);
  assert.equal(state.platterSpeed, 0);
  assert.equal(state.tonearmYaw, REST_TONEARM_YAW);

  // Advance 2.5 seconds at ~60fps
  let active = false;
  for (let i = 0; i < 150; i++) {
    const res = stepTurntableKinematics(state, true, 1 / 60);
    state = res.state;
    active = res.active;
  }

  assert.equal(active, true);
  assert.ok(
    Math.abs(state.platterSpeed - TARGET_SPIN_RAD_PER_SEC) < 0.02,
    `expected platter speed near ${TARGET_SPIN_RAD_PER_SEC}, got ${state.platterSpeed}`,
  );
  assert.ok(
    Math.abs(state.tonearmYaw - ACTIVE_TONEARM_YAW) < 0.01,
    `expected tonearm yaw near ${ACTIVE_TONEARM_YAW}, got ${state.tonearmYaw}`,
  );
  assert.ok(
    Math.abs(state.tonearmPitch - ACTIVE_TONEARM_PITCH) < 0.01,
    `expected tonearm lowered onto record, got ${state.tonearmPitch}`,
  );
  assert.ok(Math.abs(state.switchAngle - SWITCH_ON_ANGLE) < 0.01);
});

test("pausing turntable decelerates platter, lifts tonearm back to rest, and settles to idle", () => {
  let state = createInitialTurntableState(true);
  let active = true;

  for (let i = 0; i < 240; i++) {
    const res = stepTurntableKinematics(state, false, 1 / 60);
    state = res.state;
    active = res.active;
  }

  assert.equal(active, false, "paused turntable should settle to idle (0 GPU frames)");
  assert.equal(state.platterSpeed, 0);
  assert.equal(state.tonearmYaw, REST_TONEARM_YAW);
  assert.equal(state.tonearmPitch, REST_TONEARM_PITCH);
  assert.equal(state.switchAngle, SWITCH_OFF_ANGLE);
});

test("inspection yaw clamping and click vs drag discrimination work reliably", () => {
  assert.equal(clampInspectionYaw(2.0), MAX_INSPECTION_YAW);
  assert.equal(clampInspectionYaw(-2.0), -MAX_INSPECTION_YAW);
  assert.equal(clampInspectionYaw(0.25), 0.25);

  assert.equal(isPointerClick(100, 100, 102, 103), true);
  assert.equal(isPointerClick(100, 100, 118, 102), false);
});

test("horizontal rotation smoothly tracks full 360-degree targets and settles cleanly", () => {
  let yaw = INITIAL_HERO_YAW;
  const target = INITIAL_HERO_YAW + Math.PI * 1.4;
  let active = true;

  for (let i = 0; i < 120; i++) {
    const res = stepHorizontalRotation(yaw, target, 1 / 60);
    yaw = res.yaw;
    active = res.active;
  }

  assert.equal(active, false, "horizontal yaw damping should settle cleanly");
  assert.ok(Math.abs(yaw - target) < 0.001);
});
