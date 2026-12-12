import { useEffect } from "react";

import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

function get2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return ctx;
}

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Cached so we only probe a throwaway context once per session.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === "undefined") return true;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

/**
 * Declarative React Three Fiber studio IBL component using Three.js RoomEnvironment.
 * Guarantees crisp metallic and clearcoat reflections on every device with zero external HDR fetches.
 */
export function StudioRoomEnvironment({ intensity = 0.28 }: { intensity?: number }) {
  const getThree = useThree((s) => s.get);

  useEffect(() => {
    const { gl, scene, invalidate } = getThree();
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = intensity;
    pmremGenerator.dispose();
    invalidate();

    return () => {
      if (scene.environment === envRT.texture) {
        scene.environment = null;
      }
      envRT.dispose();
    };
  }, [getThree, intensity]);

  return null;
}

/**
 * Generates a soft-feathered studio softbox texture (luminous hot core fading softly to edges)
 * mimicking real Profoto / Broncolor product-photography light modifiers.
 */
function createFeatheredSoftboxTexture(coreHex: string, peakBoost = 1): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = get2dContext(canvas);

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 256, 128);

  const c = new THREE.Color(coreHex);
  const r = Math.min(255, Math.round(c.r * 255 * peakBoost));
  const g = Math.min(255, Math.round(c.g * 255 * peakBoost));
  const b = Math.min(255, Math.round(c.b * 255 * peakBoost));

  const grad = ctx.createRadialGradient(128, 64, 12, 128, 64, 126);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.55, `rgba(${r},${g},${b},0.88)`);
  grad.addColorStop(0.82, `rgba(${r},${g},${b},0.34)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a studio cyclorama gradient dome (dark charcoal ceiling, warm-neutral bounce horizon,
 * subtle warm studio table bounce below) so metals reflect natural studio luminance instead of void black.
 */
function createStudioCycloramaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = get2dContext(canvas);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#1F2024"); // Deep slate-charcoal studio ceiling
  grad.addColorStop(0.28, "#383A40"); // Mid upper bounce
  grad.addColorStop(0.48, "#62656D"); // Soft luminous horizon bounce (gives brushed metals a silky sheen)
  grad.addColorStop(0.56, "#48474A"); // Horizon transition
  grad.addColorStop(0.75, "#25221F"); // Subtle warm table bounce
  grad.addColorStop(1.0, "#131212"); // Floor shadow
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Commercial product-photography studio lightbox IBL environment built procedurally with PMREMGenerator.
 * Combines a graded studio cyclorama dome, feathered Profoto-style softboxes, and black negative-fill flags
 * so brushed aluminum gleams bright satin silver while dark shadows and chrome highlights stay razor-sharp.
 */
export function MoodyHiFiStudioEnvironment({ intensity = 1.15 }: { intensity?: number }) {
  const getThree = useThree((s) => s.get);

  useEffect(() => {
    const { gl, scene, invalidate } = getThree();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#1B1C20");

    const disposables: Array<{ dispose: () => void }> = [];

    // Curved Studio Cyclorama Dome
    const domeTex = createStudioCycloramaTexture();
    const domeGeo = new THREE.SphereGeometry(20, 32, 20);
    const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));
    disposables.push(domeTex, domeGeo, domeMat);

    const addSoftbox = (
      pos: [number, number, number],
      lookTarget: [number, number, number],
      size: [number, number],
      colorHex: string,
      emissiveIntensity: number,
    ) => {
      const tex = createFeatheredSoftboxTexture(colorHex, 1);
      const geo = new THREE.PlaneGeometry(size[0], size[1]);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color(colorHex).multiplyScalar(emissiveIntensity),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(lookTarget[0], lookTarget[1], lookTarget[2]);
      envScene.add(mesh);
      disposables.push(tex, geo, mat);
    };

    const addNegativeFlag = (
      pos: [number, number, number],
      lookTarget: [number, number, number],
      size: [number, number],
    ) => {
      const geo = new THREE.PlaneGeometry(size[0], size[1]);
      const mat = new THREE.MeshBasicMaterial({ color: "#050506", side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(lookTarget[0], lookTarget[1], lookTarget[2]);
      envScene.add(mesh);
      disposables.push(geo, mat);
    };

    // 1. Soft Overhead Studio Fill Canopy (balanced soft-ivory studio fill)
    addSoftbox([-2.2, 10.5, 1.8], [0, 0, 0], [13, 6.2], "#F8F5F0", 3.0);

    // 2. Primary Upper-Left Soft Ivory Key Light (+30% gentle warmth sculpting walnut & brushed aluminum)
    addSoftbox([-9.2, 6.4, 5.6], [0, 0.5, 0], [11.0, 6.8], "#F6EDE2", 5.4);

    // 3. Rear-Right Subtle Warm-Ivory Rim Accent (soft highlight on satin tonearm & smoked acrylic hood)
    addSoftbox([7.8, 5.4, -8.2], [0, 0.8, 0], [9.0, 3.2], "#EFE3D5", 2.75);

    // 4. Right-Front Subtle Cool-Steel Shadow Fill (gives soft brushed metals natural tonal separation)
    addSoftbox([10.5, 3.4, 5.8], [0, 0.5, 0], [7.5, 4.6], "#CAD3DE", 1.4);

    // 5. Front Low Horizon Specular Strip (gives brushed aluminum faceplate & feet a soft silky sheen)
    addSoftbox([-0.8, 1.6, 11.2], [0, 0.5, 0], [12.5, 2.2], "#F4F0EA", 1.9);

    // 6. Black Studio Negative-Fill Flags (deep contrast on right shadow side & crisp metallic edges)
    addNegativeFlag([-8.5, 2.4, -7.2], [0, 0.5, 0], [7.5, 6.5]);
    addNegativeFlag([7.2, 7.6, 4.8], [0, 0.5, 0], [6.5, 5.0]);

    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envRT = pmremGenerator.fromScene(envScene, 0.018);
    scene.environment = envRT.texture;
    scene.environmentIntensity = intensity;
    pmremGenerator.dispose();
    disposables.forEach((d) => d.dispose());
    invalidate();

    return () => {
      if (scene.environment === envRT.texture) {
        scene.environment = null;
      }
      envRT.dispose();
    };
  }, [getThree, intensity]);

  return null;
}

/**
 * Procedural soft radial contact shadow texture for grounding 3D models onto pedestals/plinths.
 */
export function createContactShadowTexture(opacityPeak = 0.78): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = get2dContext(canvas);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, `rgba(0,0,0,${opacityPeak})`);
  grad.addColorStop(0.45, `rgba(0,0,0,${(opacityPeak * 0.52).toFixed(2)})`);
  grad.addColorStop(0.8, "rgba(0,0,0,0.08)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic multi-pass studio table drop shadow matching a rectangular turntable plinth:
 * combines a wide directional key-light penumbra with a tight dark under-chassis ambient occlusion core.
 */
export function createPlinthDropShadowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = get2dContext(canvas);

  const drawRoundedRect = (x: number, y: number, rw: number, rh: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + rw - r, y);
    ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
    ctx.lineTo(x + rw, y + rh - r);
    ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
    ctx.lineTo(x + r, y + rh);
    ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Pass 1: Broad soft directional studio shadow offset away from front-left key light
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetX = 24;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  drawRoundedRect(92, 74, 312, 224, 24);
  ctx.fill();
  ctx.restore();

  // Pass 2: Medium ambient shadow hugging the wooden cabinet overhang
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.58)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "rgba(0, 0, 0, 0.56)";
  drawRoundedRect(96, 78, 308, 220, 18);
  ctx.fill();
  ctx.restore();

  // Pass 3: Tight dark contact occlusion directly beneath the chassis skirt
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
  drawRoundedRect(104, 84, 294, 208, 12);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural ivory paper leaves striation texture for hardcover book page blocks.
 */
export function createPaperLeavesTexture(verticalLines: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = get2dContext(canvas);

  ctx.fillStyle = "#EAE3D5";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 256; i += 2) {
    const shade = 212 + Math.round(Math.sin(i * 0.7) * 14 + (i % 6 === 0 ? -16 : 6));
    ctx.fillStyle = `rgb(${shade}, ${shade - 7}, ${shade - 18})`;
    if (verticalLines) {
      ctx.fillRect(i, 0, 1.2, 256);
    } else {
      ctx.fillRect(0, i, 256, 1.2);
    }
  }

  const grad = verticalLines
    ? ctx.createLinearGradient(0, 0, 256, 0)
    : ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(30,24,18,0.28)");
  grad.addColorStop(0.08, "rgba(30,24,18,0.03)");
  grad.addColorStop(0.92, "rgba(30,24,18,0.03)");
  grad.addColorStop(1, "rgba(30,24,18,0.32)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Procedural woven crimson & ivory silk headband texture for hardcover spine cavities.
 */
export function createHeadbandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 16;
  const ctx = get2dContext(canvas);
  for (let x = 0; x < 64; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? "#A30000" : "#E7DFD2";
    ctx.fillRect(x, 0, 4, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Procedural 12-inch vinyl LP concentric micro-groove bump + albedo textures.
 * Generates authentic track-band spacing and subtle specular sheen striations.
 */
export function createVinylGrooveTextures(): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const half = size / 2;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = get2dContext(albedoCanvas);

  actx.fillStyle = "#0B0B0D";
  actx.fillRect(0, 0, size, size);

  // Subtle radial specular sheen wedges mimicking real vinyl anisotropic reflections
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI) {
    const sheenGrad = actx.createLinearGradient(
      half + Math.cos(angle) * half,
      half + Math.sin(angle) * half,
      half - Math.cos(angle) * half,
      half - Math.sin(angle) * half,
    );
    sheenGrad.addColorStop(0, "rgba(255,255,255,0.03)");
    sheenGrad.addColorStop(0.5, "rgba(255,255,255,0)");
    sheenGrad.addColorStop(1, "rgba(255,255,255,0.03)");
    actx.fillStyle = sheenGrad;
    actx.fillRect(0, 0, size, size);
  }

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = get2dContext(bumpCanvas);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);

  // Draw fine concentric micro-grooves + wider quiet lead-in/track-gap bands
  for (let r = 112; r < 248; r += 2) {
    const isTrackGap = r === 152 || r === 188 || r === 222;
    const isRunOut = r < 124;

    actx.beginPath();
    actx.arc(half, half, r, 0, Math.PI * 2);
    actx.strokeStyle = isTrackGap
      ? "rgba(255,255,255,0.09)"
      : isRunOut
        ? "rgba(255,255,255,0.025)"
        : r % 4 === 0
          ? "rgba(255,255,255,0.065)"
          : "rgba(0,0,0,0.42)";
    actx.lineWidth = isTrackGap ? 2.2 : 1;
    actx.stroke();

    bctx.beginPath();
    bctx.arc(half, half, r, 0, Math.PI * 2);
    bctx.strokeStyle = isTrackGap ? "#525252" : r % 4 === 0 ? "#C8C8C8" : "#3C3C3C";
    bctx.lineWidth = 1;
    bctx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { albedoMap, bumpMap };
}

/**
 * Procedural fine linear brushed anodized aluminum bump map for turntable plinth and platter.
 */
export function createBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = get2dContext(canvas);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const v = 112 + Math.round(Math.sin(y * 1.9) * 12 + Math.cos(y * 7.3) * 10);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}
