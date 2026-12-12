import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { BookItem } from '@/lib/cmsAdapter';
import { PRECOMPUTED_BOOK_COVER_COLORS } from '@/utils/coverColor';
import type { LeatherStyleConfig } from '@/utils/leatherTexture';
import { DEFAULT_STUDIO_LIGHT, type StudioLightPosition } from '@/utils/bookshelfMaterials';
import {
  StudioRoomEnvironment,
  createContactShadowTexture,
  createHeadbandTexture,
  createPaperLeavesTexture,
  detectSoftwareWebGL,
} from '@/utils/r3fStageHelpers';

interface Book3DExhibitionStageProps {
  book: BookItem;
  leather: LeatherStyleConfig;
  studioLight?: StudioLightPosition;
}

function extractTexturePath(cssUrl: string): string {
  const match = cssUrl.match(/url\(["']?([^"')]+)["']?\)/);
  return match ? match[1] : '/textures/leather-calfskin.webp';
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
  book: BookItem;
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

  const [coverTex, setCoverTex] = useState<THREE.Texture | null>(null);
  const [leatherBumpTex, setLeatherBumpTex] = useState<THREE.Texture | null>(null);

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
    if (!book.cover) {
      setCoverTex(null);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    let loaded: THREE.Texture | null = null;
    loader.load(book.cover, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      loaded = tex;
      setCoverTex(tex);
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [book.cover, maxAniso]);

  // Load CC0 leather grain bump map (linear space)
  const leatherPath = extractTexturePath(leather.textureUrl);
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    let loaded: THREE.Texture | null = null;
    loader.load(leatherPath, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2.2, 3.0);
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      loaded = tex;
      setLeatherBumpTex(tex);
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [leatherPath, maxAniso]);

  // Derive balanced leather & pressed French-groove colors from the book cover
  const { leatherHex, grooveHex } = useMemo(() => {
    const baseHex = PRECOMPUTED_BOOK_COVER_COLORS[book.id] || '#322B28';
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
  }, [book.id]);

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
  }, [book.id, leather.id, studioLight.x, studioLight.y, coverTex, leatherBumpTex, invalidate]);

  const bookW = 1.44;
  const bookH = 2.12;
  const bookD = 0.31;
  const boardThick = 0.036;
  const spineRadius = bookD / 2;
  const pageW = bookW - 0.07;
  const pageH = bookH - 0.075;
  const pageD = bookD - boardThick * 2 - 0.01;
  const hubYs = [0.24, 0.64, 1.06, 1.48, 1.88];

  const keyX = studioLight.x * 2.95;
  const keyY = 2.45 + -studioLight.y * 1.75;
  const keyZ = 2.35 + (1 - Math.abs(studioLight.x)) * 0.65;
  const fillX = Math.abs(keyX) < 0.2 ? -2.6 : -keyX * 1.15;

  return (
    <>
      <FixedCameraRig />
      <StudioRoomEnvironment intensity={0.26} />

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

      {/* Composite 8-Part Hardcover Leatherbound Book Assembly (Horizontal-Only Spin) */}
      <group
        ref={bookGroupRef}
        position={[0.02, 0.0, -0.04]}
        rotation={[0, DEFAULT_BOOK_YAW, 0]}
      >
        {/* Part 1: Front Hardcover Board (leather edges + cover artwork on +Z face) */}
        <mesh position={[0, bookH / 2, bookD / 2 - boardThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[bookW, bookH, boardThick]} />
          <meshPhysicalMaterial
            key={`f0-${leatherBumpTex ? 'b' : 'p'}`}
            attach="material-0"
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
          <meshPhysicalMaterial
            key={`f1-${leatherBumpTex ? 'b' : 'p'}`}
            attach="material-1"
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
          <meshPhysicalMaterial
            key={`f2-${leatherBumpTex ? 'b' : 'p'}`}
            attach="material-2"
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
          <meshPhysicalMaterial
            key={`f3-${leatherBumpTex ? 'b' : 'p'}`}
            attach="material-3"
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
          <meshPhysicalMaterial
            key={`f4-${book.id}-${coverTex ? 'm' : 'n'}-${leatherBumpTex ? 'b' : 'p'}`}
            attach="material-4"
            color={coverTex ? '#edeae4' : leatherHex}
            map={coverTex}
            roughness={0.62}
            metalness={0.02}
            clearcoat={0.14}
            clearcoatRoughness={0.48}
            sheen={0.22}
            sheenRoughness={0.68}
            bumpMap={leatherBumpTex}
            bumpScale={0.02}
          />
          <meshPhysicalMaterial
            key={`f5-${leatherBumpTex ? 'b' : 'p'}`}
            attach="material-5"
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
        </mesh>

        {/* Part 2: Rear Hardcover Leather Board */}
        <mesh position={[0, bookH / 2, -bookD / 2 + boardThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[bookW, bookH, boardThick]} />
          <meshPhysicalMaterial
            key={`back-${leatherBumpTex ? 'b' : 'p'}`}
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
        </mesh>

        {/* Part 3: Rounded Cylindrical Leather Spine */}
        <mesh position={[-bookW / 2, bookH / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[spineRadius, spineRadius, bookH, 24, 1, false, Math.PI, Math.PI]} />
          <meshPhysicalMaterial
            key={`spine-${leatherBumpTex ? 'b' : 'p'}`}
            color={leatherHex}
            roughness={0.58}
            metalness={0.04}
            clearcoat={0.2}
            clearcoatRoughness={0.46}
            sheen={0.35}
            sheenRoughness={0.62}
            sheenColor="#f7ece0"
            bumpMap={leatherBumpTex}
            bumpScale={0.028}
          />
        </mesh>

        {/* Part 4: Pressed French-Groove Spine Hinges */}
        <mesh position={[-bookW / 2 + 0.064, bookH / 2, bookD / 2 + 0.0005]}>
          <boxGeometry args={[0.016, bookH - 0.03, 0.005]} />
          <meshPhysicalMaterial color={grooveHex} roughness={0.82} metalness={0.04} />
        </mesh>
        <mesh position={[-bookW / 2 + 0.064, bookH / 2, -bookD / 2 - 0.0005]}>
          <boxGeometry args={[0.016, bookH - 0.03, 0.005]} />
          <meshPhysicalMaterial color={grooveHex} roughness={0.82} metalness={0.04} />
        </mesh>

        {/* Part 5: 5 Raised Sewn-Signature Leather Spine Binding Hubs */}
        {hubYs.map((hy) => (
          <mesh
            key={hy}
            position={[-bookW / 2, hy, 0]}
            rotation={[Math.PI / 2, 0, Math.PI / 2]}
          >
            <torusGeometry args={[spineRadius + 0.004, 0.011, 10, 24, Math.PI]} />
            <meshPhysicalMaterial
              key={`hub-${hy}-${leatherBumpTex ? 'b' : 'p'}`}
              color={leatherHex}
              roughness={0.58}
              metalness={0.04}
              clearcoat={0.2}
              clearcoatRoughness={0.46}
              sheen={0.35}
              sheenRoughness={0.62}
              sheenColor="#f7ece0"
              bumpMap={leatherBumpTex}
              bumpScale={0.028}
            />
          </mesh>
        ))}

        {/* Part 6: Recessed Multi-Leaf Ivory Paper Block */}
        <mesh position={[-0.015, bookH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[pageW, pageH, pageD]} />
          <meshStandardMaterial attach="material-0" map={procedural.pageSideTex} roughness={0.88} />
          <meshStandardMaterial attach="material-1" map={procedural.pageSideTex} roughness={0.88} />
          <meshStandardMaterial attach="material-2" map={procedural.pageTopTex} roughness={0.9} />
          <meshStandardMaterial attach="material-3" map={procedural.pageTopTex} roughness={0.9} />
          <meshStandardMaterial attach="material-4" map={procedural.pageSideTex} roughness={0.88} />
          <meshStandardMaterial attach="material-5" map={procedural.pageSideTex} roughness={0.88} />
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

        {/* Part 8: Peeking Crimson Silk Bookmark Ribbon */}
        <mesh
          geometry={ribbonGeo}
          position={[0.24, 0.015, bookD / 2 - 0.06]}
          rotation={[-0.14, 0, 0]}
        >
          <meshPhysicalMaterial
            color="#c60000"
            roughness={0.42}
            sheen={0.85}
            sheenColor="#ff9999"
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
 * 2-tier circular bronze-rimmed pedestal, and 8-part leatherbound book assembly.
 */
export function Book3DExhibitionStage({
  book,
  leather,
  studioLight = DEFAULT_STUDIO_LIGHT,
}: Book3DExhibitionStageProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isSoftwareGl = useMemo(() => (mounted ? detectSoftwareWebGL() : false), [mounted]);
  const [webglReady, setWebglReady] = useState(true);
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

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
    };
    setIsDragging(true);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.lastX;
    drag.lastX = e.clientX;

    // Horizontal-only 360° inspection (vertical pitch locked to 0)
    targetYawRef.current += dx * 0.0115;
    invalidateRef.current?.();
  }, []);

  const endDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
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
      data-interactive-spin="horizontal"
      data-light-origin="top-center"
      data-pedestal-visible="true"
      className="relative z-10 w-full flex flex-col items-center"
    >
      <div
        role="application"
        aria-label={`${book.title} — ${book.author}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={handleDoubleClick}
        className={`w-full h-[365px] sm:h-[405px] select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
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
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.9,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.domElement.setAttribute('data-testid', 'exhibition-hardcover-book');
              gl.domElement.setAttribute('data-leather-bound', 'true');
              gl.domElement.setAttribute('data-leather-style', leather.id);
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglReady(false);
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
      </div>
    </div>
  );
}
