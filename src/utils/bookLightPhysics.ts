export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-6) return { x: 0, y: 0, z: 1 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Schlick Fresnel approximation for dielectric leather / coated bookbinding cloth.
 * F0 = 0.04 corresponds to IOR ~1.5 (waxed calfskin / linen hardcover).
 */
export function schlickFresnel(nDotV: number, f0 = 0.04): number {
  const clamped = Math.max(0, Math.min(1, nDotV));
  return f0 + (1 - f0) * Math.pow(1 - clamped, 5);
}

export interface MicrofacetSurfaceSample {
  diffuse: number;
  specular: number;
  fresnel: number;
  rim: number;
  attenuation: number;
}

/**
 * Evaluates physically-inspired lighting (Lambertian diffuse + GGX/Blinn microfacet specular
 * + Schlick Fresnel grazing sheen + inverse-square distance attenuation) at a point on a
 * curved hardcover leather surface.
 */
export function evaluateBookSurfaceLighting(params: {
  normal: Vec3;
  surfacePos: Vec3;
  lightPos: Vec3;
  viewPos?: Vec3;
  roughness?: number;
  f0?: number;
}): MicrofacetSurfaceSample {
  const N = normalize3(params.normal);
  const viewPos = params.viewPos ?? { x: 0, y: 0, z: 3.2 };
  const roughness = Math.max(0.12, Math.min(0.95, params.roughness ?? 0.42));
  const f0 = params.f0 ?? 0.045;

  const toLight = {
    x: params.lightPos.x - params.surfacePos.x,
    y: params.lightPos.y - params.surfacePos.y,
    z: params.lightPos.z - params.surfacePos.z,
  };
  const distSq = Math.max(
    0.35,
    toLight.x * toLight.x + toLight.y * toLight.y + toLight.z * toLight.z,
  );
  const attenuation = Math.min(1.4, 2.2 / (1 + 0.28 * distSq));

  const L = normalize3(toLight);
  const V = normalize3({
    x: viewPos.x - params.surfacePos.x,
    y: viewPos.y - params.surfacePos.y,
    z: viewPos.z - params.surfacePos.z,
  });
  const H = normalize3({ x: L.x + V.x, y: L.y + V.y, z: L.z + V.z });

  const nDotL = Math.max(0, dot3(N, L));
  const nDotV = Math.max(0, dot3(N, V));
  const nDotH = Math.max(0, dot3(N, H));

  // Microfacet roughness -> specular exponent mapping (smooth calfskin has tighter lobe)
  const shininess = Math.max(6, Math.round(Math.pow(1 - roughness, 2) * 96));
  const fresnel = schlickFresnel(nDotV, f0);
  const specCore = Math.pow(nDotH, shininess) * (nDotL > 0 ? 1 : 0);
  const specular = Math.min(1, specCore * (0.35 + fresnel * 1.8) * attenuation);

  // Subtle rim backscatter from gallery wall bounce at grazing angles
  const rim = Math.pow(1 - nDotV, 3) * 0.24;

  return {
    diffuse: Math.min(1, nDotL * attenuation),
    specular,
    fresnel,
    rim,
    attenuation,
  };
}

/**
 * Generates a physically-shaded CSS gradient across a cylindrical leather book spine
 * (either vertical standing spine at 90deg or horizontal stacked spine at 180deg)
 * from a moving studio light source in normalized shelf coordinates [-1..1].
 */
export function buildCylindricalSpineLightGradient(params: {
  orientation: "vertical" | "horizontal";
  lightX: number; // -1 (left) .. 1 (right)
  lightY: number; // -1 (top) .. 1 (bottom)
  itemX: number; // -1 .. 1 normalized position on shelf
  itemY?: number; // -1 .. 1 normalized vertical position in stack
  roughness?: number;
  gradientAngleDeg?: number;
}): string {
  const {
    orientation,
    lightX,
    lightY,
    itemX,
    itemY = 0,
    roughness = 0.44,
    gradientAngleDeg,
  } = params;
  const lightPos: Vec3 = {
    x: lightX * 1.9,
    y: -lightY * 1.4 + 0.55,
    z: 1.85,
  };

  // Sample 7 surface normals across the curved spine profile (-72deg to +72deg)
  const anglesDeg = [-72, -48, -24, 0, 24, 48, 72];
  const stops = anglesDeg.map((deg, idx) => {
    const pct = Math.round((idx / (anglesDeg.length - 1)) * 100);
    const rad = (deg * Math.PI) / 180;
    const normal: Vec3 =
      orientation === "vertical"
        ? { x: Math.sin(rad), y: 0.08, z: Math.cos(rad) }
        : { x: 0.22, y: -Math.sin(rad), z: Math.cos(rad) };

    const sample = evaluateBookSurfaceLighting({
      normal,
      surfacePos: { x: itemX, y: -itemY, z: 0 },
      lightPos,
      roughness,
    });

    // Combine direct diffuse + Fresnel specular + subtle ambient bounce into highlight/shadow delta
    const luminanceDelta = sample.diffuse * 0.24 + sample.specular * 0.3 + sample.rim * 0.12 - 0.18;
    if (luminanceDelta >= 0) {
      const alpha = Math.min(0.28, luminanceDelta).toFixed(3);
      return `rgba(255,248,238,${alpha}) ${pct}%`;
    }
    const shadowAlpha = Math.min(0.42, Math.abs(luminanceDelta) * 1.45).toFixed(3);
    return `rgba(4,4,6,${shadowAlpha}) ${pct}%`;
  });

  const resolvedAngle =
    typeof gradientAngleDeg === "number"
      ? `${gradientAngleDeg}deg`
      : orientation === "vertical"
        ? "90deg"
        : "180deg";
  return `linear-gradient(${resolvedAngle}, ${stops.join(", ")})`;
}

export interface CastShadowMetrics {
  offsetX: number;
  offsetY: number;
  blur: number;
  opacity: number;
}

/**
 * Ray-projected cast shadow geometry: projects an object's silhouette away from
 * the studio key light with physically proportional umbra offset and penumbra blur.
 */
export function computeDirectionalCastShadow(params: {
  lightX: number; // -1 .. 1
  lightY: number; // -1 .. 1
  itemX: number; // -1 .. 1
  elevation: number; // 0 (resting) .. 1 (lifted/selected)
}): CastShadowMetrics {
  const dx = params.itemX - params.lightX;
  const heightFactor = 1 + params.elevation * 1.45;
  const offsetX = Math.round(dx * 16 * heightFactor);
  const offsetY = Math.round(
    (7 + params.elevation * 14) * (1 + Math.max(0, -params.lightY) * 0.35),
  );
  const blur = Math.round(12 + params.elevation * 16 + Math.abs(dx) * 6);
  const opacity = Number(Math.max(0.24, Math.min(0.72, 0.56 - params.elevation * 0.14)).toFixed(2));
  return { offsetX, offsetY, blur, opacity };
}
