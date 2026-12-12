import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import {
  StudioRoomEnvironment,
  createContactShadowTexture,
  createHeadbandTexture,
  createPaperLeavesTexture,
  detectSoftwareWebGL,
} from "@/components/3d/stageHelpers";

import { extractDominantColor, getCachedDominantColor } from "./dominantColor";
import { DEFAULT_STUDIO_LIGHT, type StudioLightPosition } from "./materials";

import type { LeatherStyleConfig } from "./leather";
import type { Book } from "@indago/hyper-json";

interface Book3DExhibitionStageProps {
  book: Book;
  leather: LeatherStyleConfig;
  studioLight?: StudioLightPosition;
}

function extractTexturePath(cssUrl: string): string | null {
  const match = cssUrl.match(/url\(["']?([^"')]+)["']?\)/);
  if (!match || match[1].startsWith("data:")) return null;
  return match[1];
}

function createWovenBuckramBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const warp = ((x + y) / step) % 2 === 0;
        ctx.fillStyle = warp ? "#b8b8b8" : "#5c5c5c";
        ctx.fillRect(x, y, step - 1, step / 2);
        ctx.fillStyle = warp ? "#6a6a6a" : "#adadad";
        ctx.fillRect(x, y + step / 2, step - 1, step / 2 - 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function FixedCameraRig() {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.position.set(-0.32, 1.5, 7.65);
    camera.lookAt(0, 0.9, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate]);
  return null;
}

interface BookSceneProps {
  book: Book;
  leather: LeatherStyleConfig;
  studioLight: StudioLightPosition;
  isSoftwareGl: boolean;
  targetYawRef: React.MutableRefObject<number>;
  invalidateRef: React.MutableRefObject<(() => void) | null>;
}

const DEFAULT_BOOK_YAW = 0.72;

function HardcoverBookScene({
  book,
  leather,
  studioLight,
  isSoftwareGl,
  targetYawRef,
  invalidateRef,
}: BookSceneProps) {
  const { gl, invalidate } = useThree();
  const bookGroupRef = useRef<THREE.Group>(null);
  const currentYawRef = useRef(DEFAULT_BOOK_YAW);
  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy()), [gl]);

  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      if (invalidateRef.current === invalidate) {
        invalidateRef.current = null;
      }
    };
  }, [invalidate, invalidateRef]);

  // Smoothly damp horizontal-only Y rotation and stop rendering once settled (0 idle CPU)
  useFrame((_, rawDelta) => {
    const group = bookGroupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.08);
    const targetY = targetYawRef.current;
    const nextY = THREE.MathUtils.damp(currentYawRef.current, targetY, 11, delta);

    currentYawRef.current = nextY;
    group.rotation.set(0, nextY, 0);

    if (Math.abs(targetY - nextY) > 0.0006) {
      invalidate();
    }
  });

  const [coverEntry, setCoverEntry] = useState<{ src: string; tex: THREE.Texture } | null>(null);
  const [loadedLeatherBump, setLoadedLeatherBump] = useState<{
    path: string;
    tex: THREE.Texture;
  } | null>(null);

  // Procedural bookbinding & grounding textures (created once, cleanly disposed on unmount)
  const procedural = useMemo(() => {
    const pageSideTex = createPaperLeavesTexture(true);
    pageSideTex.anisotropy = maxAniso;
    const pageTopTex = createPaperLeavesTexture(false);
    pageTopTex.anisotropy = maxAniso;
    const headbandTex = createHeadbandTexture();
    const contactShadowTex = createContactShadowTexture(0.72);
    return { pageSideTex, pageTopTex, headbandTex, contactShadowTex };
  }, [maxAniso]);

  useEffect(() => {
    return () => {
      procedural.pageSideTex.dispose();
      procedural.pageTopTex.dispose();
      procedural.headbandTex.dispose();
      procedural.contactShadowTex.dispose();
    };
  }, [procedural]);

  // Load book cover texture in SRGBColorSpace
  useEffect(() => {
    if (!book.cover) return;
    const src = book.cover;
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    let loaded: THREE.Texture | null = null;
    loader.load(src, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      loaded = tex;
      setCoverEntry({ src, tex });
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [book.cover, maxAniso]);

  const coverTex = book.cover && coverEntry?.src === book.cover ? coverEntry.tex : null;

  // Load binding bump texture (CC0 leather grain OR procedural woven linen buckram)
  const leatherPath = extractTexturePath(leather.textureUrl);
  const [repeatX, repeatY] = leather.pbr.repeat;

  const clothBumpTex = useMemo(() => {
    if (leatherPath) return null;
    const tex = createWovenBuckramBumpTexture();
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  }, [leatherPath, repeatX, repeatY, maxAniso]);

  useEffect(() => {
    return () => {
      clothBumpTex?.dispose();
    };
  }, [clothBumpTex]);

  useEffect(() => {
    if (!leatherPath) return;
    let cancelled = false;
    let loaded: THREE.Texture | null = null;

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(leatherPath, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      loaded = tex;
      setLoadedLeatherBump({ path: leatherPath, tex });
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [leatherPath, repeatX, repeatY, maxAniso]);

  const leatherBumpTex = leatherPath
    ? loadedLeatherBump?.path === leatherPath
      ? loadedLeatherBump.tex
      : null
    : clothBumpTex;

  const [extractedColor, setExtractedColor] = useState<{ src: string; hex: string } | null>(null);
  const cachedDominantHex = book.cover ? getCachedDominantColor(book.cover) : null;

  useEffect(() => {
    if (!book.cover || cachedDominantHex) return;
    const src = book.cover;
    let cancelled = false;
    void extractDominantColor(src).then((hex) => {
      if (!cancelled && hex) setExtractedColor({ src, hex });
    });
    return () => {
      cancelled = true;
    };
  }, [book.cover, cachedDominantHex]);

  const dominantHex =
    cachedDominantHex ??
    (book.cover && extractedColor?.src === book.cover ? extractedColor.hex : null);

  // Derive balanced binding & pressed French-groove colors from the book cover
  const { leatherHex, grooveHex } = useMemo(() => {
    const baseHex = dominantHex || book.accentColor || "#322B28";
    const parsed = new THREE.Color(baseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    parsed.getHSL(hsl);
    if (hsl.l > 0.72) {
      parsed.setHSL(hsl.h, Math.min(hsl.s + 0.06, 0.35), 0.72);
    }
    const groove = parsed.clone().multiplyScalar(0.62);
    return {
      leatherHex: `#${parsed.getHexString()}`,
      grooveHex: `#${groove.getHexString()}`,
    };
  }, [dominantHex, book.accentColor]);

  // Custom bookmark ribbon geometry (created once, cleanly disposed)
  const ribbonGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.038, 0.22);
    shape.lineTo(0.038, 0.22);
    shape.lineTo(0.038, 0);
    shape.lineTo(0, 0.055);
    shape.lineTo(-0.038, 0);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  useEffect(() => {
    return () => ribbonGeo.dispose();
  }, [ribbonGeo]);

  // Trigger on-demand redraw AFTER React commits updated props or asynchronously loaded textures
  useEffect(() => {
    invalidate();
  }, [
    book.id,
    leather.id,
    leatherHex,
    studioLight.x,
    studioLight.y,
    coverTex,
    leatherBumpTex,
    invalidate,
  ]);

  const { pbr, spineStyle } = leather;
  const bookW = 1.44;
  const bookH = 2.12;
  const bookD = spineStyle === "cloth-minimal" ? 0.28 : spineStyle === "medallion" ? 0.34 : 0.31;
  const boardThick = 0.036;
  const spineRadius = bookD / 2;
  const pageW = bookW - 0.07;
  const pageH = bookH - 0.075;
  const pageD = bookD - boardThick * 2 - 0.01;

  // Distinct raised spine hubs & metallic foil band placements per binding edition
  const spineBands = useMemo(() => {
    switch (spineStyle) {
      case "classic-hubs":
        return {
          hubYs: [0.24, 0.64, 1.06, 1.48, 1.88],
          foilYs: [0.16, 0.32, 1.8, 1.96],
          hasMedallion: false,
        };
      case "double-band":
        return {
          hubYs: [0.32, 0.39, 1.03, 1.1, 1.74, 1.81],
          foilYs: [0.24, 1.89],
          hasMedallion: false,
        };
      case "cloth-minimal":
        return {
          hubYs: [] as number[],
          foilYs: [0.18, 0.24, 1.88, 1.94],
          hasMedallion: false,
        };
      case "medallion":
        return {
          hubYs: [0.28, 0.56, 1.56, 1.84],
          foilYs: [0.18, 0.66, 1.46, 1.94],
          hasMedallion: true,
        };
      case "ribbed-edition":
        return {
          hubYs: [0.2, 0.31, 0.42, 1.7, 1.81, 1.92],
          foilYs: [0.5, 1.62],
          hasMedallion: false,
        };
    }
  }, [spineStyle]);

  const keyX = studioLight.x * 2.95;
  const keyY = 2.45 + -studioLight.y * 1.75;
  const keyZ = 2.35 + (1 - Math.abs(studioLight.x)) * 0.65;
  const fillX = Math.abs(keyX) < 0.2 ? -2.6 : -keyX * 1.15;

  const bindingMatKey = `${leather.id}-${leatherBumpTex ? "b" : "p"}`;

  return (
    <>
      <FixedCameraRig />
      <StudioRoomEnvironment intensity={0.28} />

      {/* 3-Point Physically-Based Museum Lighting Rig */}
      <hemisphereLight args={[0x9eb2d0, 0x1c1816, 0.34]} />
      <directionalLight
        color={0xffebd1}
        intensity={1.5}
        position={[keyX, keyY, keyZ]}
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-1.6}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-radius={3.5}
      />
      <directionalLight color={0x9ab4da} intensity={0.36} position={[fillX, 1.65, 1.85]} />
      <directionalLight color={0xff8c72} intensity={0.92} position={[2.4, 2.2, -2.5]} />

      {/* Sculpted 2-Tier Circular Museum Pedestal Base */}
      <group>
        <mesh position={[0, -0.065, 0]} receiveShadow>
          <cylinderGeometry args={[1.12, 1.18, 0.13, 64]} />
          <meshStandardMaterial
            color="#2c2d35"
            roughness={0.52}
            metalness={0.24}
            envMapIntensity={0.9}
          />
        </mesh>

        <mesh position={[0, -0.185, 0]} receiveShadow>
          <cylinderGeometry args={[1.24, 1.3, 0.11, 64]} />
          <meshStandardMaterial
            color="#1f2027"
            roughness={0.62}
            metalness={0.22}
            envMapIntensity={0.75}
          />
        </mesh>

        {/* Brushed warm-metallic upper inlay rim */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <torusGeometry args={[1.12, 0.01, 14, 64]} />
          <meshStandardMaterial color="#9c7b62" roughness={0.34} metalness={0.72} />
        </mesh>

        {/* Subtle stepped lower metallic rim */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.13, 0]}>
          <torusGeometry args={[1.24, 0.007, 12, 64]} />
          <meshStandardMaterial color="#525461" roughness={0.42} metalness={0.55} />
        </mesh>

        {/* Soft radial AO contact shadow beneath the book */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-studioLight.x * 0.12, 0.003, 0.01]}>
          <planeGeometry args={[1.88, 0.94]} />
          <meshBasicMaterial
            map={procedural.contactShadowTex}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Composite Hardcover Book Assembly (Horizontal-Only Spin) with Edition-Specific Binding */}
      <group ref={bookGroupRef} position={[0.02, 0.0, -0.04]} rotation={[0, DEFAULT_BOOK_YAW, 0]}>
        {/* Part 1: Front Hardcover Board (binding edges + cover artwork on +Z face) */}
        <mesh position={[0, bookH / 2, bookD / 2 - boardThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[bookW, bookH, boardThick]} />
          {[0, 1, 2, 3, 5].map((faceIdx) => (
            <meshPhysicalMaterial
              key={`f${faceIdx}-${bindingMatKey}`}
              attach={`material-${faceIdx}`}
              color={leatherHex}
              roughness={pbr.roughness}
              metalness={pbr.metalness}
              clearcoat={pbr.clearcoat}
              clearcoatRoughness={pbr.clearcoatRoughness}
              sheen={pbr.sheen}
              sheenRoughness={pbr.sheenRoughness}
              sheenColor="#f7ece0"
              bumpMap={leatherBumpTex}
              bumpScale={pbr.bumpScale}
            />
          ))}
          <meshPhysicalMaterial
            key={`f4-${book.id}-${coverTex ? "m" : "n"}-${bindingMatKey}`}
            attach="material-4"
            color={coverTex ? "#edeae4" : leatherHex}
            map={coverTex}
            roughness={Math.min(0.88, pbr.roughness + 0.06)}
            metalness={0.02}
            clearcoat={pbr.clearcoat * 0.65}
            clearcoatRoughness={pbr.clearcoatRoughness}
            sheen={pbr.sheen * 0.6}
            sheenRoughness={pbr.sheenRoughness}
            bumpMap={leatherBumpTex}
            bumpScale={pbr.bumpScale * 0.72}
          />
        </mesh>

        {/* Part 2: Rear Hardcover Binding Board */}
        <mesh position={[0, bookH / 2, -bookD / 2 + boardThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[bookW, bookH, boardThick]} />
          <meshPhysicalMaterial
            key={`back-${bindingMatKey}`}
            color={leatherHex}
            roughness={pbr.roughness}
            metalness={pbr.metalness}
            clearcoat={pbr.clearcoat}
            clearcoatRoughness={pbr.clearcoatRoughness}
            sheen={pbr.sheen}
            sheenRoughness={pbr.sheenRoughness}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={pbr.bumpScale}
          />
        </mesh>

        {/* Part 3: Spine Shell (Rounded leather OR crisp flat-back cloth spine) */}
        {spineStyle === "cloth-minimal" ? (
          <mesh position={[-bookW / 2 - 0.014, bookH / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.042, bookH, bookD]} />
            <meshPhysicalMaterial
              key={`spine-flat-${bindingMatKey}`}
              color={leatherHex}
              roughness={pbr.roughness}
              metalness={pbr.metalness}
              clearcoat={pbr.clearcoat}
              sheen={pbr.sheen}
              sheenRoughness={pbr.sheenRoughness}
              sheenColor="#f5ede2"
              bumpMap={leatherBumpTex}
              bumpScale={pbr.bumpScale}
            />
          </mesh>
        ) : (
          <mesh position={[-bookW / 2, bookH / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry
              args={[spineRadius, spineRadius, bookH, 24, 1, false, Math.PI, Math.PI]}
            />
            <meshPhysicalMaterial
              key={`spine-${bindingMatKey}`}
              color={leatherHex}
              roughness={pbr.roughness}
              metalness={pbr.metalness}
              clearcoat={pbr.clearcoat}
              clearcoatRoughness={pbr.clearcoatRoughness}
              sheen={pbr.sheen}
              sheenRoughness={pbr.sheenRoughness}
              sheenColor="#f7ece0"
              bumpMap={leatherBumpTex}
              bumpScale={pbr.bumpScale}
            />
          </mesh>
        )}

        {/* Part 4: Pressed French-Groove Spine Hinges */}
        <mesh position={[-bookW / 2 + 0.064, bookH / 2, bookD / 2 + 0.0005]}>
          <boxGeometry args={[0.016, bookH - 0.03, 0.005]} />
          <meshPhysicalMaterial color={grooveHex} roughness={0.82} metalness={0.04} />
        </mesh>
        <mesh position={[-bookW / 2 + 0.064, bookH / 2, -bookD / 2 - 0.0005]}>
          <boxGeometry args={[0.016, bookH - 0.03, 0.005]} />
          <meshPhysicalMaterial color={grooveHex} roughness={0.82} metalness={0.04} />
        </mesh>

        {/* Part 5A: Edition-Specific Raised Sewn-Signature Spine Hubs */}
        {spineBands.hubYs.map((hy) => (
          <mesh
            key={`hub-${hy}`}
            position={[-bookW / 2, hy, 0]}
            rotation={[Math.PI / 2, 0, Math.PI / 2]}
          >
            <torusGeometry args={[spineRadius + 0.004, 0.01, 10, 24, Math.PI]} />
            <meshPhysicalMaterial
              key={`hub-${hy}-${bindingMatKey}`}
              color={leatherHex}
              roughness={pbr.roughness}
              metalness={pbr.metalness}
              clearcoat={pbr.clearcoat}
              clearcoatRoughness={pbr.clearcoatRoughness}
              sheen={pbr.sheen}
              sheenRoughness={pbr.sheenRoughness}
              sheenColor="#f7ece0"
              bumpMap={leatherBumpTex}
              bumpScale={pbr.bumpScale}
            />
          </mesh>
        ))}

        {/* Part 5B: Metallic Foil Tooling Bands on Spine */}
        {spineBands.foilYs.map((fy) =>
          spineStyle === "cloth-minimal" ? (
            <mesh key={`foil-${fy}`} position={[-bookW / 2 - 0.036, fy, 0]}>
              <boxGeometry args={[0.004, 0.012, bookD - 0.04]} />
              <meshStandardMaterial color={pbr.foilColor} metalness={0.82} roughness={0.28} />
            </mesh>
          ) : (
            <mesh
              key={`foil-${fy}`}
              position={[-bookW / 2, fy, 0]}
              rotation={[Math.PI / 2, 0, Math.PI / 2]}
            >
              <torusGeometry args={[spineRadius + 0.0015, 0.004, 8, 24, Math.PI]} />
              <meshStandardMaterial color={pbr.foilColor} metalness={0.84} roughness={0.26} />
            </mesh>
          ),
        )}

        {/* Part 5C: Victorian Medallion Plaque for Calfskin Edition */}
        {spineBands.hasMedallion && (
          <mesh
            position={[-bookW / 2 - spineRadius - 0.003, bookH / 2, 0]}
            rotation={[Math.PI / 4, 0, 0]}
          >
            <boxGeometry args={[0.008, 0.14, 0.14]} />
            <meshStandardMaterial color={pbr.foilColor} metalness={0.85} roughness={0.25} />
          </mesh>
        )}

        {/* Part 6: Recessed Multi-Leaf Paper Block with Edition-Specific Fore-Edge Finish */}
        <mesh position={[-0.015, bookH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[pageW, pageH, pageD]} />
          <meshStandardMaterial
            attach="material-0"
            color={pbr.edgeColor}
            map={procedural.pageSideTex}
            roughness={pbr.edgeRoughness}
            metalness={pbr.edgeMetalness}
          />
          <meshStandardMaterial
            attach="material-1"
            color={pbr.edgeColor}
            map={procedural.pageSideTex}
            roughness={pbr.edgeRoughness}
            metalness={pbr.edgeMetalness}
          />
          <meshStandardMaterial
            attach="material-2"
            color={pbr.edgeColor}
            map={procedural.pageTopTex}
            roughness={pbr.edgeRoughness}
            metalness={pbr.edgeMetalness}
          />
          <meshStandardMaterial
            attach="material-3"
            color={pbr.edgeColor}
            map={procedural.pageTopTex}
            roughness={pbr.edgeRoughness}
            metalness={pbr.edgeMetalness}
          />
          <meshStandardMaterial
            attach="material-4"
            color={pbr.edgeColor}
            map={procedural.pageSideTex}
            roughness={pbr.edgeRoughness}
            metalness={pbr.edgeMetalness}
          />
          <meshStandardMaterial
            attach="material-5"
            color={pbr.edgeColor}
            map={procedural.pageSideTex}
            roughness={pbr.edgeRoughness}
            metalness={pbr.edgeMetalness}
          />
        </mesh>

        {/* Part 7: Top & Bottom Woven Silk Headbands */}
        <mesh position={[-bookW / 2 + 0.01, bookH - 0.034, 0]}>
          <cylinderGeometry
            args={[pageD / 2 + 0.006, pageD / 2 + 0.006, 0.032, 16, 1, false, Math.PI, Math.PI]}
          />
          <meshStandardMaterial map={procedural.headbandTex} roughness={0.72} metalness={0.02} />
        </mesh>
        <mesh position={[-bookW / 2 + 0.01, 0.034, 0]}>
          <cylinderGeometry
            args={[pageD / 2 + 0.006, pageD / 2 + 0.006, 0.032, 16, 1, false, Math.PI, Math.PI]}
          />
          <meshStandardMaterial map={procedural.headbandTex} roughness={0.72} metalness={0.02} />
        </mesh>

        {/* Part 8: Edition-Tinted Silk Bookmark Ribbon */}
        <mesh
          geometry={ribbonGeo}
          position={[0.24, 0.015, bookD / 2 - 0.06]}
          rotation={[-0.14, 0, 0]}
        >
          <meshPhysicalMaterial
            color={pbr.ribbonColor}
            roughness={0.42}
            sheen={0.85}
            sheenColor="#ffcccc"
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </>
  );
}

/**
 * Physically-based 3D Hardcover Book Exhibition Stage built with React Three Fiber (@react-three/fiber).
 * Renders on-demand (frameloop="demand") with RoomEnvironment IBL, 3-point museum studio lighting,
 * 2-tier circular bronze-rimmed pedestal, and edition-specific leather/buckram book assembly.
 */
export function Book3DExhibitionStage({
  book,
  leather,
  studioLight = DEFAULT_STUDIO_LIGHT,
}: Book3DExhibitionStageProps) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const isSoftwareGl = useMemo(() => (mounted ? detectSoftwareWebGL() : false), [mounted]);
  const [webglReady, setWebglReady] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const targetYawRef = useRef(DEFAULT_BOOK_YAW);
  const invalidateRef = useRef<(() => void) | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
  }>({ active: false, pointerId: -1, lastX: 0 });

  // Reset to editorial 3/4 pose smoothly when selecting another book
  useEffect(() => {
    targetYawRef.current = DEFAULT_BOOK_YAW;
    invalidateRef.current?.();
  }, [book.id]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
    };
    setIsDragging(true);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.lastX;
    drag.lastX = e.clientX;

    // Horizontal-only 360° inspection (vertical pitch locked to 0)
    targetYawRef.current += dx * 0.0115;
    invalidateRef.current?.();
  }, []);

  const endDrag = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    drag.active = false;
    drag.pointerId = -1;
    setIsDragging(false);
  }, []);

  const handleDoubleClick = useCallback(() => {
    targetYawRef.current = DEFAULT_BOOK_YAW;
    invalidateRef.current?.();
  }, []);

  if (!webglReady) {
    return (
      <div className="relative z-10 flex flex-col items-center justify-center w-full py-6">
        <img
          src={book.cover}
          alt={book.title}
          className="w-48 sm:w-56 aspect-[2/3] object-cover rounded-r-md shadow-2xl border border-white/15"
        />
      </div>
    );
  }

  return (
    <div
      data-testid="book-3d-stage"
      data-r3f="true"
      data-scene-ready={sceneReady ? "true" : "false"}
      data-interactive-spin="horizontal"
      data-light-origin="top-center"
      data-pedestal-visible="true"
      data-binding-style={leather.id}
      data-spine-style={leather.spineStyle}
      className="relative z-10 w-full flex flex-col items-center"
    >
      {/* Museum Hardcover 3D Loading Overlay — dissolves once WebGL paints */}
      <div
        data-testid="book-3d-loading"
        aria-hidden={sceneReady}
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center transition-opacity duration-500 ease-out ${
          sceneReady ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="relative flex flex-col items-center">
          <div className="relative w-36 h-52 sm:w-40 sm:h-56 rounded-r-md rounded-l-[3px] border border-stone-400/50 dark:border-stone-600/70 bg-gradient-to-br from-stone-200/90 via-stone-100/80 to-stone-300/80 dark:from-stone-800/90 dark:via-stone-900/90 dark:to-stone-950/95 shadow-2xl overflow-hidden flex flex-col justify-between p-4">
            <span className="liquid-glass-wave absolute inset-y-0 -left-1/2 w-[120%] opacity-55" />
            <span className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 to-transparent" />
            <div className="relative z-10 space-y-2 pl-2 pt-2">
              <div className="h-2.5 w-3/4 rounded bg-stone-400/50 dark:bg-stone-600/60" />
              <div className="h-2 w-1/2 rounded bg-stone-400/35 dark:bg-stone-700/60" />
            </div>
            <div className="relative z-10 pl-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#C60000] animate-pulse" />
              <span className="text-[9px] font-mono uppercase tracking-[0.16em] text-stone-600 dark:text-stone-400">
                3D Edition
              </span>
            </div>
          </div>
          <div className="mt-2.5 w-48 h-4 rounded-full bg-gradient-to-b from-stone-400/55 to-stone-500/20 dark:from-stone-600/60 dark:to-stone-900/40 border border-amber-700/35 shadow-lg" />
        </div>
      </div>

      <button
        type="button"
        aria-label={`${book.title} — ${book.author}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={handleDoubleClick}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            targetYawRef.current -= 0.25;
            invalidateRef.current?.();
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            targetYawRef.current += 0.25;
            invalidateRef.current?.();
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            targetYawRef.current = DEFAULT_BOOK_YAW;
            invalidateRef.current?.();
          }
        }}
        className={`block border-0 bg-transparent p-0 w-full h-[365px] sm:h-[405px] select-none touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-[#C60000]/60 rounded-xl transition-opacity duration-500 ease-out ${
          sceneReady ? "opacity-100" : "opacity-0"
        } ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        {mounted && (
          <Canvas
            frameloop="demand"
            shadows={!isSoftwareGl}
            dpr={isSoftwareGl ? 1 : [1, 2]}
            camera={{ fov: 26, near: 0.1, far: 40, position: [-0.32, 1.5, 7.65] }}
            gl={{
              antialias: !isSoftwareGl,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.9,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.domElement.setAttribute("data-testid", "exhibition-hardcover-book");
              gl.domElement.setAttribute("data-leather-bound", "true");
              gl.domElement.setAttribute("data-leather-style", leather.id);
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                setWebglReady(false);
              });
              requestAnimationFrame(() => {
                requestAnimationFrame(() => setSceneReady(true));
              });
            }}
          >
            <HardcoverBookScene
              book={book}
              leather={leather}
              studioLight={studioLight}
              isSoftwareGl={isSoftwareGl}
              targetYawRef={targetYawRef}
              invalidateRef={invalidateRef}
            />
          </Canvas>
        )}
      </button>
    </div>
  );
}
