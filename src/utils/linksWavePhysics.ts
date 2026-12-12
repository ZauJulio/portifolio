export interface WaveRippleInput {
  x: number;
  y: number;
  age: number;
  maxRadius: number;
}

export interface PointerFieldInput {
  x: number;
  y: number;
  strength: number;
  radius?: number;
}

/**
 * Evaluates a C∞ smooth magnetic dipole deflection around the pointer.
 * Uses the analytical derivative of a Gaussian (dy * exp(-r² / 2σ²)) so there is
 * ZERO sign discontinuity or square-wave cliff when a ribbon crosses pointer.y.
 */
export function evaluateSmoothPointerDeflection(
  x: number,
  y: number,
  pointer: PointerFieldInput,
): number {
  if (pointer.strength <= 0.002) return 0;
  const radius = pointer.radius ?? 240;
  const dx = x - pointer.x;
  const dy = y - pointer.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius * 2.25) return 0;

  const sigma = radius * 0.42;
  const invTwoSigmaSq = 1 / (2 * sigma * sigma);
  const gaussian = Math.exp(-distSq * invTwoSigmaSq);
  // Smooth odd dipole peaking gently at |dy| = sigma and passing smoothly through 0 at dy = 0
  return (dy / sigma) * gaussian * 48 * pointer.strength;
}

/**
 * Evaluates a smooth organic multi-harmonic wave offset + smooth acoustic ripple displacement.
 */
export function evaluateRibbonY(params: {
  u: number;
  x: number;
  baseY: number;
  normLine: number;
  phaseOffset: number;
  t: number;
  pointer: PointerFieldInput;
  ripples: WaveRippleInput[];
  cardResonance: number;
}): number {
  const { u, x, baseY, normLine, phaseOffset, t, pointer, ripples, cardResonance } = params;

  // Smooth multi-harmonic silk wave flow
  const wave1 = Math.sin(u * Math.PI * 2.1 + t * 1.25 + phaseOffset) * 19;
  const wave2 = Math.cos(u * Math.PI * 3.4 - t * 0.92 + phaseOffset * 1.35) * 9.5;
  const wave3 = Math.sin(u * Math.PI * 1.15 + t * 0.52 - normLine * 2.8) * 12;

  let y = baseY + wave1 + wave2 + wave3;

  // Smooth C∞ pointer gravity field (no square steps)
  y += evaluateSmoothPointerDeflection(x, y, pointer);

  // Smooth cosine-windowed acoustic ripples on click/tap
  for (let r = 0; r < ripples.length; r++) {
    const rp = ripples[r];
    if (rp.age <= 0 || rp.age >= 1) continue;
    const waveRadius = rp.age * rp.maxRadius;
    const dx = x - rp.x;
    const dy = y - rp.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const band = Math.abs(dist - waveRadius);
    if (band < 110) {
      const tBand = band / 110;
      // Smooth Hann window (0.5 * (1 + cos(pi * t))) has 0 slope at both center and edges
      const envelope = 0.5 * (1 + Math.cos(Math.PI * tBand)) * (1 - rp.age);
      y += Math.sin((dist - waveRadius) * 0.045) * 16 * envelope;
    }
  }

  // Smooth Gaussian-windowed horizontal resonance when hovering a link card
  if (cardResonance > 0.015) {
    const centerEnvelope = Math.exp(-Math.pow((u - 0.5) * 2.5, 2));
    y += Math.sin(u * Math.PI * 5.2 + t * 3.4) * 6.5 * cardResonance * centerEnvelope;
  }

  return y;
}

export interface MobileMotionSample {
  /** DeviceOrientation gamma (left/right tilt in degrees, typically -90..90) */
  gamma: number;
  /** DeviceOrientation beta (front/back tilt in degrees, typically -180..180) */
  beta: number;
  /** Calibrated neutral holding angle gamma */
  neutralGamma: number;
  /** Calibrated neutral holding angle beta */
  neutralBeta: number;
  /** Smoothed linear acceleration X (m/s², excluding gravity) */
  accelX: number;
  /** Smoothed linear acceleration Y (m/s², excluding gravity) */
  accelY: number;
  width: number;
  height: number;
}

/**
 * Fuses mobile gyroscope tilt (deviceorientation) with accelerometer linear inertia
 * (devicemotion) into a smooth, bounded focal coordinate inside the viewport.
 */
export function fuseGyroAndAccelToTarget(sample: MobileMotionSample): {
  targetX: number;
  targetY: number;
} {
  const { gamma, beta, neutralGamma, neutralBeta, accelX, accelY, width, height } = sample;
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  // Relative tilt normalized smoothly to [-1, +1] over comfortable ±32° wrist movement
  const relGamma = clamp((gamma - neutralGamma) / 32, -1, 1);
  const relBeta = clamp((beta - neutralBeta) / 28, -1, 1);

  // Subtle accelerometer inertial offset clamped so abrupt bumps stay organic
  const inertialX = clamp(accelX / 10, -1, 1) * 0.22;
  const inertialY = clamp(-accelY / 10, -1, 1) * 0.22;

  const normX = clamp(0.5 + (relGamma * 0.38 + inertialX), 0.1, 0.9);
  const normY = clamp(0.45 + (relBeta * 0.36 + inertialY), 0.12, 0.88);

  return {
    targetX: normX * width,
    targetY: normY * height,
  };
}

/**
 * Returns true when a crisp linear accelerometer impulse exceeds the gentle ripple threshold.
 */
export function shouldTriggerMotionRipple(accelX: number, accelY: number, accelZ: number): boolean {
  const magnitude = Math.hypot(accelX, accelY, accelZ);
  return magnitude >= 11.5;
}
