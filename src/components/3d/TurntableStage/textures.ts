import * as THREE from "three";

function get2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return ctx;
}

/**
 * Generates rich American Dark Walnut wood grain albedo + bump + roughness textures
 * matching the warm satin-oiled Vintage Walnut Hi-Fi plinth aesthetic.
 */
export function createWalnutWoodTextures(anisotropy = 4): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const actx = get2dContext(albedoCanvas);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = get2dContext(bumpCanvas);

  // Balanced satin American walnut base (+30% warmth/saturation from muted smoked tone)
  actx.fillStyle = "#3F2E23";
  actx.fillRect(0, 0, w, h);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, w, h);

  // Subtle organic cathedral walnut heartwood tonal drift (balanced warm-muted walnut)
  for (let y = 0; y < h; y++) {
    const yn = y / h;
    const wave1 = Math.sin(yn * Math.PI * 3.5 + Math.sin(yn * 3.2) * 1.1);
    const wave2 = Math.sin(yn * Math.PI * 10 + Math.cos(yn * 6.5) * 0.6);
    const fine = Math.sin(yn * Math.PI * 32);
    const band = wave1 * 0.58 + wave2 * 0.28 + fine * 0.14;

    const r = Math.max(45, Math.min(90, Math.round(66 + band * 12)));
    const g = Math.max(32, Math.min(69, Math.round(49 + band * 9.2)));
    const b = Math.max(24, Math.min(53, Math.round(37 + band * 7.2)));

    actx.fillStyle = `rgb(${r},${g},${b})`;
    actx.fillRect(0, y, w, 1);

    const bv = Math.max(106, Math.min(150, Math.round(128 + band * 11)));
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, w, 1);
  }

  // Soft longitudinal warm-chestnut walnut wood figure streaks along X
  for (let i = 0; i < 24; i++) {
    const baseY = (i / 24) * h;
    const amp = 6 + (i % 5) * 2.8;
    const freq = 0.0065 + (i % 4) * 0.0022;
    const phase = i * 1.91;
    const dark = i % 3 !== 1;

    actx.beginPath();
    bctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const yy = baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 1.8) * 1.8;
      if (x === 0) {
        actx.moveTo(x, yy);
        bctx.moveTo(x, yy);
      } else {
        actx.lineTo(x, yy);
        bctx.lineTo(x, yy);
      }
    }
    actx.strokeStyle = dark ? "rgba(17, 11, 8, 0.21)" : "rgba(128, 96, 74, 0.14)";
    actx.lineWidth = dark ? 2.8 : 2.0;
    actx.stroke();

    bctx.strokeStyle = dark ? "rgba(72, 72, 72, 0.22)" : "rgba(156, 156, 156, 0.16)";
    bctx.lineWidth = 1.6;
    bctx.stroke();
  }

  // Fine satin walnut wood pores
  for (let i = 0; i < 640; i++) {
    const px = (i * 73) % w;
    const py = (i * 197 + Math.floor(i / 7) * 13) % h;
    const len = 10 + (i % 24);
    actx.fillStyle = "rgba(15, 10, 7, 0.22)";
    actx.fillRect(px, py, len, 1);
    bctx.fillStyle = "rgba(56, 56, 56, 0.30)";
    bctx.fillRect(px, py, len, 1);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = anisotropy;
  albedoMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = anisotropy;
  bumpMap.needsUpdate = true;

  return { albedoMap, bumpMap };
}

/**
 * Generates brushed silver anodized aluminum faceplate with crisp vintage silkscreen labels
 * for the front control strip (POWER / 33 1/3 / OFF / SPEED).
 */
export function createControlPlateTextures(anisotropy = 4): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 192;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const actx = get2dContext(albedoCanvas);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = get2dContext(bumpCanvas);

  // Soft satin brushed silver anodized aluminum base
  const grad = actx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, "#C5C9CF");
  grad.addColorStop(0.24, "#D9DCE2");
  grad.addColorStop(0.54, "#CBCFD5");
  grad.addColorStop(0.82, "#DDE0E6");
  grad.addColorStop(1, "#BFC3CA");
  actx.fillStyle = grad;
  actx.fillRect(0, 0, w, h);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, w, h);

  // Soft, clearly legible horizontal micro-brushed aluminum grain
  for (let y = 0; y < h; y++) {
    const shade = Math.sin(y * 2.1) * 7.2 + Math.cos(y * 7.7) * 5.8 + Math.sin(y * 15.3) * 2.2;
    actx.fillStyle =
      shade > 0
        ? `rgba(255,255,255,${(shade * 0.019).toFixed(3)})`
        : `rgba(0,0,0,${(-shade * 0.017).toFixed(3)})`;
    actx.fillRect(0, y, w, 1);

    const bv = Math.max(76, Math.min(180, 128 + Math.round(shade * 3.6)));
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, w, 1);
  }

  // Subtle machined border seam line
  actx.strokeStyle = "rgba(20,22,26,0.35)";
  actx.lineWidth = 2.5;
  actx.strokeRect(3, 3, w - 6, h - 6);

  // Crisp vintage silkscreen markings aligned with the 3D switches & dials
  actx.fillStyle = "#1C1E22";
  actx.textAlign = "center";
  actx.textBaseline = "middle";
  actx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";

  actx.fillText("POWER", w * 0.107, h * 0.8);
  actx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  actx.fillText("33 / 45", w * 0.107, h * 0.22);

  actx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
  actx.fillText("33 1/3", w * 0.634, h * 0.8);
  actx.fillText("ON / OFF", w * 0.719, h * 0.8);

  actx.font = "700 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  actx.fillText("SPEED", w * 0.868, h * 0.83);

  const dialCx = w * 0.868;
  const dialCy = h * 0.44;
  for (let i = -5; i <= 5; i++) {
    const a = -Math.PI / 2 + i * 0.34;
    const tx = dialCx + Math.cos(a) * 45;
    const ty = dialCy + Math.sin(a) * 45;
    actx.beginPath();
    actx.arc(tx, ty, i === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
    actx.fillStyle = i === 0 ? "#7C2E31" : "#26282C";
    actx.fill();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = anisotropy;
  albedoMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = anisotropy;
  bumpMap.needsUpdate = true;

  return { albedoMap, bumpMap };
}

/**
 * Generates physically-based 12-inch vinyl LP textures:
 * - albedoMap: deep virgin black vinyl with subtle concentric track-band tonal shifts
 * - normalMap: genuine tangent-space concentric V-groove normals
 * - roughnessMap: silky matte grooves vs glossy silent track-gap & dead-wax rings
 * - anisotropyMap: concentric circular tangent flow so Three.js PBR renders real studio-light-locked hourglass reflections
 */
export function createHiFiVinylTextures(anisotropy = 4): {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
  anisotropyMap: THREE.DataTexture;
} {
  const size = 1024;
  const half = size / 2;

  // 1. Deep achromatic matte-satin virgin black PVC vinyl albedo & realistic roughness canvases
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = get2dContext(albedoCanvas);
  actx.fillStyle = "#0A0A0A";
  actx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = get2dContext(roughCanvas);
  rctx.fillStyle = "#747474"; // ~0.45 muted satin PVC roughness across grooves
  rctx.fillRect(0, 0, size, size);

  // Label occupies up to ~46.9% of vinyl radius (r ≈ 240px); dead-wax spans 240..274px
  for (let r = 236; r < 508; r += 1) {
    const isDeadWax = r < 274;
    const isTrackGap = (r >= 342 && r <= 348) || (r >= 406 && r <= 412) || (r >= 462 && r <= 468);
    const isLip = r >= 501;

    actx.beginPath();
    actx.arc(half, half, r, 0, Math.PI * 2);
    if (isDeadWax || isTrackGap) {
      actx.strokeStyle = "#060606";
    } else if (isLip) {
      actx.strokeStyle = "#141414";
    } else {
      // Pure neutral grayscale pressed-vinyl micro-grooves (zero color saturation)
      const mod = Math.sin(r * 0.92) * 0.5 + 0.5;
      const bandShift = Math.sin(r * 0.14) * 1.4;
      const v = Math.max(8, Math.min(18, Math.round(10 + mod * 5 + bandShift)));
      actx.strokeStyle = `rgb(${v},${v},${v})`;
    }
    actx.lineWidth = 1.25;
    actx.stroke();

    rctx.beginPath();
    rctx.arc(half, half, r, 0, Math.PI * 2);
    if (isDeadWax || isTrackGap || isLip) {
      rctx.strokeStyle = "#303030"; // smooth satin-gloss (~0.19) on silent dividers & dead wax
    } else {
      const grooveRough = Math.round(100 + (Math.sin(r * 0.92) * 0.5 + 0.5) * 28); // ~0.39..0.50
      rctx.strokeStyle = `rgb(${grooveRough},${grooveRough},${grooveRough})`;
    }
    rctx.lineWidth = 1.25;
    rctx.stroke();
  }

  // 2. Smooth Anti-Aliased Tangent-Space Concentric Normal Map + Subtle Radial Anisotropy Map
  const normalData = new Uint8Array(size * size * 4);
  const anisoData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const dy = y - half + 0.5;
    for (let x = 0; x < size; x++) {
      const dx = x - half + 0.5;
      const dist = Math.hypot(dx, dy);
      const idx = (y * size + x) * 4;

      const isDeadWax = dist < 274;
      const isTrackGap =
        (dist >= 342 && dist <= 348) ||
        (dist >= 406 && dist <= 412) ||
        (dist >= 462 && dist <= 468);
      const isLip = dist >= 501;

      if (dist > 236 && dist < 508) {
        const rx = dx / dist;
        const ry = dy / dist;

        // Tangent vector along circular groove: (-ry, rx)
        const tx = -ry;
        const ty = rx;

        // Well-sampled groove normal frequency (~6.5px period at 1024px) to prevent Nyquist moire aliasing
        const grooveSlope =
          isDeadWax || isTrackGap || isLip
            ? 0.0
            : Math.sin(dist * 0.96) * 0.13 + Math.sin(dist * 0.48) * 0.04;
        const nx = rx * grooveSlope;
        const ny = -ry * grooveSlope;
        const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));

        normalData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        normalData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        normalData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        normalData[idx + 3] = 255;

        // Controlled radial anisotropy strength (subtle silk sheen, never blown-out reflection)
        anisoData[idx] = Math.round((tx * 0.5 + 0.5) * 255);
        anisoData[idx + 1] = Math.round((-ty * 0.5 + 0.5) * 255);
        anisoData[idx + 2] = isDeadWax || isTrackGap || isLip ? 24 : 200;
        anisoData[idx + 3] = 255;
      } else {
        normalData[idx] = 128;
        normalData[idx + 1] = 128;
        normalData[idx + 2] = 255;
        normalData[idx + 3] = 255;

        anisoData[idx] = 128;
        anisoData[idx + 1] = 128;
        anisoData[idx + 2] = 0;
        anisoData[idx + 3] = 255;
      }
    }
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = anisotropy;
  albedoMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = anisotropy;
  roughnessMap.needsUpdate = true;

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.flipY = true;
  normalMap.generateMipmaps = true;
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.anisotropy = anisotropy;
  normalMap.needsUpdate = true;

  const anisotropyMap = new THREE.DataTexture(anisoData, size, size, THREE.RGBAFormat);
  anisotropyMap.flipY = true;
  anisotropyMap.generateMipmaps = true;
  anisotropyMap.minFilter = THREE.LinearMipmapLinearFilter;
  anisotropyMap.magFilter = THREE.LinearFilter;
  anisotropyMap.anisotropy = anisotropy;
  anisotropyMap.needsUpdate = true;

  return { albedoMap, normalMap, roughnessMap, anisotropyMap };
}

/**
 * Procedural fine knurling bump texture for the side barrel of the aluminum SPEED dial & counterweight.
 */
export function createKnurledMetalBumpTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = get2dContext(canvas);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 64);

  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = "#E6E6E6";
    ctx.fillRect(x, 0, 2, 64);
    ctx.fillStyle = "#262626";
    ctx.fillRect(x + 2, 0, 2, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws a circular vintage crimson & gold pressed-paper vinyl center label onto a canvas,
 * embedding the active track's center-cropped cover artwork inside the classic red Hi-Fi ring.
 */
export function drawVintageRecordLabel(
  canvas: HTMLCanvasElement,
  title: string,
  artist: string,
  coverImage?: HTMLImageElement | null,
  texture?: THREE.CanvasTexture,
): void {
  const size = canvas.width;
  const half = size / 2;
  const ctx = get2dContext(canvas);

  ctx.clearRect(0, 0, size, size);

  // Subtle warm-burgundy outer rim (+30% richness) framing the vivid center album cover artwork
  const bgGrad = ctx.createRadialGradient(half, half, 12, half, half, half);
  bgGrad.addColorStop(0, "#7E2428");
  bgGrad.addColorStop(0.75, "#681C20");
  bgGrad.addColorStop(1, "#501417");
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  // Center-cropped album artwork filling ~91% of the label medallion with boosted vibrant saturation
  if (coverImage && coverImage.naturalWidth > 0 && coverImage.naturalHeight > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half * 0.91, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const iw = coverImage.naturalWidth;
    const ih = coverImage.naturalHeight;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    const dest = half * 1.82;
    ctx.filter = "saturate(1.42) contrast(1.06)";
    ctx.drawImage(coverImage, sx, sy, side, side, half - dest / 2, half - dest / 2, dest, dest);
    ctx.filter = "none";

    // Very light edge vignette so the saturated cover photo stays crisp and luminous
    const vig = ctx.createRadialGradient(half, half, half * 0.62, half, half, half * 0.92);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(8,8,10,0.09)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  } else {
    // Typographic Vintage Hi-Fi fallback if artwork is still loading or blocked
    ctx.fillStyle = "#E6DFD2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 22px Georgia, serif";
    ctx.fillText("VINTAGE HI-FI", half, half - 92);
    ctx.font = "600 26px Georgia, serif";
    ctx.fillText(title.slice(0, 18), half, half + 74);
    ctx.font = "500 18px ui-monospace, monospace";
    ctx.fillStyle = "rgba(230,223,210,0.84)";
    ctx.fillText(artist.slice(0, 22), half, half + 112);
  }

  // Refined soft champagne-gold hairline rings framing the saturated album cover
  ctx.strokeStyle = "#CBB99B";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(203,185,155,0.78)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.912, 0, Math.PI * 2);
  ctx.stroke();

  // Compact center spindle hole ring
  ctx.fillStyle = "#141414";
  ctx.beginPath();
  ctx.arc(half, half, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#D6D9DE";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (texture) {
    texture.needsUpdate = true;
  }
}
