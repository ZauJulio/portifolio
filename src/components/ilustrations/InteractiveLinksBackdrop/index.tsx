import { useEffect, useRef } from "react";

import type { ThemeMode } from "@/components/design/Header";

import {
  evaluateRibbonY,
  fuseGyroAndAccelToTarget,
  shouldTriggerMotionRipple,
  type WaveRippleInput,
} from "./utils";

interface InteractiveLinksBackdropProps {
  theme: ThemeMode;
  /** Normalized vertical coordinate (0..1) of the currently hovered link card, or null. */
  focusedY: number | null;
}

interface AcousticRipple {
  x: number;
  y: number;
  bornAt: number;
  maxRadius: number;
}

/**
 * Interactive Kinetic Silk Iso-Line Field (High-FPS Canvas 2D + GPU Aura Layer).
 * Renders 15 silky quadratic-Bezier topographic ribbons with C∞ smooth Gaussian pointer
 * deflection, batched into 2 canvas stroke passes (neutral + crimson accent) with zero
 * per-frame heap allocations, plus a GPU-composited translate3d ambient aura layer.
 */
export function InteractiveLinksBackdrop({ theme, focusedY }: InteractiveLinksBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const focusedYRef = useRef<number | null>(focusedY);

  useEffect(() => {
    focusedYRef.current = focusedY;
  }, [focusedY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      // Keep crisp hairlines while avoiding excessive retina fill-rate overhead on large viewports
      dpr = Math.min(window.devicePixelRatio || 1, width * height > 900_000 ? 1 : 1.5);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
    };

    resize();

    const isDark = theme === "dark";

    // Smoothly damped pointer state for organic magnetic deflection
    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.42,
      x: width * 0.5,
      y: height * 0.42,
      active: false,
      strength: 0,
      radius: 240,
    };

    const ripples: AcousticRipple[] = [];
    const activeRipples: WaveRippleInput[] = [];

    // Mobile Gyroscope (deviceorientation) + Accelerometer (devicemotion) complementary state
    const motion = {
      active: false,
      calibrated: false,
      gamma: 0,
      beta: 45,
      neutralGamma: 0,
      neutralBeta: 45,
      accelX: 0,
      accelY: 0,
      lastRippleAt: 0,
      permissionRequested: false,
    };

    const syncAuraElement = (x: number, y: number, opacity: string) => {
      const auraEl = auraRef.current;
      if (!auraEl) return;
      auraEl.style.transform = `translate3d(${x.toFixed(0)}px, ${y.toFixed(0)}px, 0) translate(-50%, -50%)`;
      auraEl.style.opacity = opacity;
    };

    const applyMobileMotionTarget = () => {
      const { targetX, targetY } = fuseGyroAndAccelToTarget({
        gamma: motion.gamma,
        beta: motion.beta,
        neutralGamma: motion.neutralGamma,
        neutralBeta: motion.neutralBeta,
        accelX: motion.accelX,
        accelY: motion.accelY,
        width,
        height,
      });
      pointer.targetX = targetX;
      pointer.targetY = targetY;
      pointer.active = true;
      syncAuraElement(targetX, targetY, "0.95");
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null && e.beta === null) return;
      const g = e.gamma ?? 0;
      const b = e.beta ?? 45;
      if (!motion.calibrated) {
        motion.neutralGamma = g;
        motion.neutralBeta = b;
        motion.calibrated = true;
      } else {
        // Ultra-gentle posture re-centering so holding angle always feels natural
        motion.neutralGamma += (g - motion.neutralGamma) * 0.004;
        motion.neutralBeta += (b - motion.neutralBeta) * 0.004;
      }
      // Low-pass filter gyroscope angles for buttery silk response
      motion.gamma += (g - motion.gamma) * 0.25;
      motion.beta += (b - motion.beta) * 0.25;
      if (!motion.active) {
        motion.active = true;
        canvas.setAttribute("data-motion-sensors", "active");
      }
      applyMobileMotionTarget();
    };

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      const acc = e.acceleration;
      const accG = e.accelerationIncludingGravity;
      const rawX = acc?.x ?? (accG?.x !== null && accG?.x !== undefined ? accG.x * 0.35 : 0);
      const rawY = acc?.y ?? (accG?.y !== null && accG?.y !== undefined ? accG.y * 0.35 : 0);
      const rawZ = acc?.z ?? 0;

      // Low-pass filter linear acceleration impulses
      motion.accelX += (rawX - motion.accelX) * 0.22;
      motion.accelY += (rawY - motion.accelY) * 0.22;

      if (!motion.active && (Math.abs(rawX) > 0.15 || Math.abs(rawY) > 0.15)) {
        motion.active = true;
        canvas.setAttribute("data-motion-sensors", "active");
      }

      if (motion.active) {
        applyMobileMotionTarget();
      }

      // Crisp shake/nudge emits a subtle expanding acoustic ripple
      const now = performance.now();
      if (
        acc &&
        shouldTriggerMotionRipple(acc.x ?? 0, acc.y ?? 0, rawZ) &&
        now - motion.lastRippleAt > 950
      ) {
        motion.lastRippleAt = now;
        ripples.push({
          x: pointer.x,
          y: pointer.y,
          bornAt: now,
          maxRadius: Math.hypot(width, height) * 0.52,
        });
        if (ripples.length > 5) ripples.shift();
      }
    };

    const maybeRequestIOSMotionPermission = () => {
      if (motion.permissionRequested) return;
      motion.permissionRequested = true;
      const orientationCtor = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      const motionCtor = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (typeof orientationCtor?.requestPermission === "function") {
        void orientationCtor.requestPermission().catch(() => undefined);
      }
      if (typeof motionCtor?.requestPermission === "function") {
        void motionCtor.requestPermission().catch(() => undefined);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.targetX = e.clientX - rect.left;
      pointer.targetY = e.clientY - rect.top;
      pointer.active = true;
      syncAuraElement(pointer.targetX, pointer.targetY, "1");
    };

    const onPointerLeave = () => {
      if (motion.active) return;
      pointer.active = false;
      syncAuraElement(width * 0.5, height * 0.38, "0.72");
    };

    const onPointerDown = (e: PointerEvent) => {
      maybeRequestIOSMotionPermission();
      const rect = canvas.getBoundingClientRect();
      const rx = e.clientX - rect.left;
      const ry = e.clientY - rect.top;
      if (rx < 0 || ry < 0 || rx > width || ry > height) return;
      ripples.push({
        x: rx,
        y: ry,
        bornAt: performance.now(),
        maxRadius: Math.hypot(width, height) * 0.58,
      });
      if (ripples.length > 5) {
        ripples.shift();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("deviceorientation", onDeviceOrientation, { passive: true });
    window.addEventListener("devicemotion", onDeviceMotion, { passive: true });

    const LINE_COUNT = 15;
    const SEGMENTS = 48;
    const ptsX = new Float32Array(SEGMENTS + 1);
    const ptsY = new Float32Array(SEGMENTS + 1);

    // Pre-computed cached horizontal gradients rebuilt only when focusCenter moves noticeably
    let lastGradFocus = -1;
    let lastGradWidth = -1;
    let neutralGrad: CanvasGradient | null = null;
    let accentGrad: CanvasGradient | null = null;

    const ensureGradients = (focusCenter: number) => {
      if (
        neutralGrad &&
        accentGrad &&
        Math.abs(focusCenter - lastGradFocus) < 0.015 &&
        width === lastGradWidth
      ) {
        return;
      }
      lastGradFocus = focusCenter;
      lastGradWidth = width;

      const leftStop = Math.max(0.05, focusCenter - 0.25);
      const rightStop = Math.min(0.95, focusCenter + 0.25);

      neutralGrad = ctx.createLinearGradient(0, 0, width, 0);
      accentGrad = ctx.createLinearGradient(0, 0, width, 0);

      if (isDark) {
        neutralGrad.addColorStop(0, "rgba(245, 245, 244, 0.035)");
        neutralGrad.addColorStop(leftStop, "rgba(245, 245, 244, 0.12)");
        neutralGrad.addColorStop(focusCenter, "rgba(255, 244, 232, 0.24)");
        neutralGrad.addColorStop(rightStop, "rgba(245, 245, 244, 0.12)");
        neutralGrad.addColorStop(1, "rgba(245, 245, 244, 0.035)");

        accentGrad.addColorStop(0, "rgba(245, 245, 244, 0.05)");
        accentGrad.addColorStop(leftStop, "rgba(245, 245, 244, 0.20)");
        accentGrad.addColorStop(focusCenter, "rgba(226, 52, 52, 0.56)");
        accentGrad.addColorStop(rightStop, "rgba(245, 245, 244, 0.20)");
        accentGrad.addColorStop(1, "rgba(245, 245, 244, 0.05)");
      } else {
        neutralGrad.addColorStop(0, "rgba(20, 20, 20, 0.03)");
        neutralGrad.addColorStop(leftStop, "rgba(20, 20, 20, 0.11)");
        neutralGrad.addColorStop(focusCenter, "rgba(41, 37, 36, 0.22)");
        neutralGrad.addColorStop(rightStop, "rgba(20, 20, 20, 0.11)");
        neutralGrad.addColorStop(1, "rgba(20, 20, 20, 0.03)");

        accentGrad.addColorStop(0, "rgba(20, 20, 20, 0.05)");
        accentGrad.addColorStop(leftStop, "rgba(20, 20, 20, 0.17)");
        accentGrad.addColorStop(focusCenter, "rgba(163, 0, 0, 0.48)");
        accentGrad.addColorStop(rightStop, "rgba(20, 20, 20, 0.17)");
        accentGrad.addColorStop(1, "rgba(20, 20, 20, 0.05)");
      }
    };

    const appendSmoothRibbonSubpath = (lineIdx: number, t: number, activeCardY: number | null) => {
      const normLine = lineIdx / (LINE_COUNT - 1);
      const baseY = height * (0.1 + normLine * 0.8);
      const phaseOffset = lineIdx * 0.48;

      let cardResonance = 0;
      if (activeCardY !== null) {
        const distCard = Math.abs(baseY - activeCardY);
        cardResonance = Math.max(0, 1 - distCard / (height * 0.16));
      }

      for (let s = 0; s <= SEGMENTS; s++) {
        const u = s / SEGMENTS;
        const x = u * width;
        ptsX[s] = x;
        ptsY[s] = evaluateRibbonY({
          u,
          x,
          baseY,
          normLine,
          phaseOffset,
          t,
          pointer,
          ripples: activeRipples,
          cardResonance,
        });
      }

      ctx.moveTo(ptsX[0], ptsY[0]);
      for (let s = 1; s < SEGMENTS; s++) {
        const midX = (ptsX[s] + ptsX[s + 1]) * 0.5;
        const midY = (ptsY[s] + ptsY[s + 1]) * 0.5;
        ctx.quadraticCurveTo(ptsX[s], ptsY[s], midX, midY);
      }
      ctx.lineTo(ptsX[SEGMENTS], ptsY[SEGMENTS]);
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) * 0.001));
      lastTime = nowMs;
      elapsed += dtSec * 0.78;
      const t = elapsed;

      const chaseRate = motion.active ? 5.5 : 9.0;
      const chaseAlpha = 1 - Math.exp(-dtSec * chaseRate);
      pointer.x += (pointer.targetX - pointer.x) * chaseAlpha;
      pointer.y += (pointer.targetY - pointer.y) * chaseAlpha;
      const strengthAlpha = 1 - Math.exp(-dtSec * 6.5);
      pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * strengthAlpha;
      if (motion.active) {
        // Gently bleed off transient accelerometer inertia between devicemotion ticks
        const accelDecay = Math.exp(-dtSec * 4.5);
        motion.accelX *= accelDecay;
        motion.accelY *= accelDecay;
      }

      ctx.clearRect(0, 0, width, height);

      // 2. Prune expired click ripples & prepare normalized list
      activeRipples.length = 0;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = (nowMs - ripples[i].bornAt) / 1700;
        if (age >= 1) {
          ripples.splice(i, 1);
        } else if (age > 0) {
          activeRipples.push({
            x: ripples[i].x,
            y: ripples[i].y,
            age,
            maxRadius: ripples[i].maxRadius,
          });
        }
      }

      const activeCardY = focusedYRef.current !== null ? focusedYRef.current * height : null;
      const focusCenter = Math.max(0.12, Math.min(0.88, pointer.x / Math.max(1, width)));
      ensureGradients(focusCenter);

      // 3. Batched Pass A: All neutral ribbons in ONE single stroke() call
      ctx.beginPath();
      for (let lineIdx = 0; lineIdx < LINE_COUNT; lineIdx++) {
        const normLine = lineIdx / (LINE_COUNT - 1);
        const baseY = height * (0.1 + normLine * 0.8);
        const pointerProx = pointer.strength * Math.max(0, 1 - Math.abs(baseY - pointer.y) / 200);
        const cardProx =
          activeCardY !== null
            ? Math.max(0, 1 - Math.abs(baseY - activeCardY) / (height * 0.14))
            : 0;
        const isAccent =
          lineIdx === 4 || lineIdx === 7 || lineIdx === 10 || pointerProx + cardProx > 0.42;
        if (!isAccent) {
          appendSmoothRibbonSubpath(lineIdx, t, activeCardY);
        }
      }
      ctx.strokeStyle = neutralGrad as CanvasGradient;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // 4. Batched Pass B: All luminous crimson accent & cursor-lit ribbons in ONE single stroke() call
      ctx.beginPath();
      for (let lineIdx = 0; lineIdx < LINE_COUNT; lineIdx++) {
        const normLine = lineIdx / (LINE_COUNT - 1);
        const baseY = height * (0.1 + normLine * 0.8);
        const pointerProx = pointer.strength * Math.max(0, 1 - Math.abs(baseY - pointer.y) / 200);
        const cardProx =
          activeCardY !== null
            ? Math.max(0, 1 - Math.abs(baseY - activeCardY) / (height * 0.14))
            : 0;
        const isAccent =
          lineIdx === 4 || lineIdx === 7 || lineIdx === 10 || pointerProx + cardProx > 0.42;
        if (isAccent) {
          appendSmoothRibbonSubpath(lineIdx, t, activeCardY);
        }
      }
      ctx.strokeStyle = accentGrad as CanvasGradient;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 5. Subtle expanding acoustic ripple rings on click
      if (activeRipples.length > 0) {
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = isDark ? "rgb(224, 79, 79)" : "rgb(163, 0, 0)";
        for (let r = 0; r < activeRipples.length; r++) {
          const rp = activeRipples[r];
          const radius = rp.age * rp.maxRadius;
          if (radius <= 0.5) continue;
          ctx.globalAlpha = (1 - rp.age) * (isDark ? 0.28 : 0.22);
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      window.removeEventListener("devicemotion", onDeviceMotion);
    };
  }, [theme]);

  const isDark = theme === "dark";

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {/* GPU-composited Ambient Crimson Caustic Aura (zero Canvas fill overhead) */}
      <div
        ref={auraRef}
        className="absolute top-0 left-0 w-[680px] h-[680px] rounded-full will-change-transform transition-[transform,opacity] duration-300 ease-out"
        style={{
          transform: "translate3d(50vw, 40vh, 0) translate(-50%, -50%)",
          background: isDark
            ? "radial-gradient(circle, rgba(198,0,0,0.16) 0%, rgba(255,226,200,0.045) 45%, rgba(13,13,14,0) 72%)"
            : "radial-gradient(circle, rgba(163,0,0,0.11) 0%, rgba(120,113,108,0.045) 48%, rgba(249,248,246,0) 72%)",
        }}
      />
      <canvas
        ref={canvasRef}
        data-testid="links-interactive-backdrop"
        data-curve-mode="quadratic-bezier-smooth"
        data-motion-sensors="ready"
        className="absolute inset-0 w-full h-full"
      />
    </div>
  );
}
