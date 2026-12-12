import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";

import {
  MoodyHiFiStudioEnvironment,
  createContactShadowTexture,
  createPlinthDropShadowTexture,
  detectSoftwareWebGL,
} from "@/components/3d/stageHelpers";

import {
  HORIZONTAL_DRAG_SENSITIVITY,
  INITIAL_HERO_YAW,
  createInitialTurntableState,
  isPointerClick,
  stepHorizontalRotation,
  stepTurntableKinematics,
} from "./kinematics";
import {
  createControlPlateTextures,
  createHiFiVinylTextures,
  createKnurledMetalBumpTexture,
  createWalnutWoodTextures,
  drawVintageRecordLabel,
} from "./textures";

import type { Favorite } from "@indago/hyper-json";

// Initialize RectAreaLight LTC lookup tables once at module load
RectAreaLightUniformsLib.init();

interface Turntable3DStageProps {
  track: Favorite;
  isSpinning: boolean;
  onToggleSpin: () => void;
  ariaLabel: string;
}

// Default hero 3/4 yaw angle before user horizontal drag inspection

function TurntableCameraRig() {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.position.set(0.32, 5.15, 8.35);
    camera.lookAt(0.0, 0.92, -0.22);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate]);
  return null;
}

/**
 * Adds two authentic photographic RectAreaLight softboxes on hardware GPUs
 * (skipped on software WebGL per threejs skill budget; PMREM softboxes carry identical visual placement).
 */
function StudioRectAreaSoftboxes({ enabled }: { enabled: boolean }) {
  const { scene } = useThree();

  useEffect(() => {
    if (!enabled) return;

    const overhead = new THREE.RectAreaLight("#f7f4ef", 4.4, 6.8, 3.0);
    overhead.position.set(-1.1, 4.2, 0.9);
    overhead.lookAt(-0.2, 0.7, 0.0);

    const frontLeft = new THREE.RectAreaLight("#f3eadf", 3.2, 5.0, 2.8);
    frontLeft.position.set(-4.4, 2.4, 3.6);
    frontLeft.lookAt(0.0, 0.55, 0.2);

    scene.add(overhead, frontLeft);
    return () => {
      scene.remove(overhead, frontLeft);
      overhead.dispose();
      frontLeft.dispose();
    };
  }, [enabled, scene]);

  return null;
}

interface VintageWalnutTurntableSceneProps {
  track: Favorite;
  isSpinning: boolean;
  isSoftwareGl: boolean;
  targetYawRef: React.MutableRefObject<number>;
  invalidateRef: React.MutableRefObject<(() => void) | null>;
  stageContainerRef: React.RefObject<HTMLDivElement | null>;
}

function VintageWalnutTurntableScene({
  track,
  isSpinning,
  isSoftwareGl,
  targetYawRef,
  invalidateRef,
  stageContainerRef,
}: VintageWalnutTurntableSceneProps) {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy()), [gl]);

  const turntableRootGroupRef = useRef<THREE.Group>(null);
  const currentYawRef = useRef(INITIAL_HERO_YAW);
  const platterSpinGroupRef = useRef<THREE.Group>(null);
  const tonearmYawGroupRef = useRef<THREE.Group>(null);
  const tonearmPitchGroupRef = useRef<THREE.Group>(null);
  const powerLeverRef = useRef<THREE.Group>(null);
  const toggleSwitch2Ref = useRef<THREE.Group>(null);

  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      if (invalidateRef.current === invalidate) {
        invalidateRef.current = null;
      }
    };
  }, [invalidate, invalidateRef]);

  const kinematicsRef = useRef(createInitialTurntableState(isSpinning));
  const isSpinningRef = useRef(isSpinning);
  const pacerTimerRef = useRef<number | null>(null);
  const pacerActiveRef = useRef(false);

  useEffect(() => {
    isSpinningRef.current = isSpinning;
    invalidate();
  }, [isSpinning, invalidate]);

  // Software-WebGL safe frame pacer using WebGL2 fenceSync (afterDraw pattern)
  const scheduleSoftwareFrame = useCallback(() => {
    if (!isSoftwareGl || pacerActiveRef.current) return;
    pacerActiveRef.current = true;

    const webgl = gl.getContext() as WebGL2RenderingContext | null;
    const sync =
      webgl && typeof webgl.fenceSync === "function"
        ? webgl.fenceSync(webgl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
    if (sync && webgl) {
      webgl.flush();
    }

    const poll = () => {
      if (sync && webgl) {
        const status = webgl.getSyncParameter(sync, webgl.SYNC_STATUS);
        if (status === webgl.UNSIGNALED) {
          pacerTimerRef.current = window.setTimeout(poll, 8);
          return;
        }
        webgl.deleteSync(sync);
      }
      pacerTimerRef.current = window.setTimeout(() => {
        pacerActiveRef.current = false;
        invalidate();
      }, 95);
    };

    pacerTimerRef.current = window.setTimeout(poll, 8);
  }, [gl, invalidate, isSoftwareGl]);

  useEffect(() => {
    return () => {
      if (pacerTimerRef.current !== null) {
        window.clearTimeout(pacerTimerRef.current);
        pacerTimerRef.current = null;
      }
      pacerActiveRef.current = false;
    };
  }, []);

  // Procedural studio PBR textures (created once, cleanly disposed on unmount)
  const textures = useMemo(() => {
    const walnut = createWalnutWoodTextures(maxAniso);
    const controlPlate = createControlPlateTextures(maxAniso);
    const vinyl = createHiFiVinylTextures(maxAniso);
    const knurlBump = createKnurledMetalBumpTexture(maxAniso);
    const contactShadow = createContactShadowTexture(0.84);
    const partAoShadow = createContactShadowTexture(0.62);
    const plinthDropShadow = createPlinthDropShadowTexture();
    return {
      walnut,
      controlPlate,
      vinyl,
      knurlBump,
      contactShadow,
      partAoShadow,
      plinthDropShadow,
    };
  }, [maxAniso]);

  useEffect(() => {
    return () => {
      textures.walnut.albedoMap.dispose();
      textures.walnut.bumpMap.dispose();
      textures.controlPlate.albedoMap.dispose();
      textures.controlPlate.bumpMap.dispose();
      textures.vinyl.albedoMap.dispose();
      textures.vinyl.normalMap.dispose();
      textures.vinyl.roughnessMap.dispose();
      textures.vinyl.anisotropyMap.dispose();
      textures.knurlBump.dispose();
      textures.contactShadow.dispose();
      textures.partAoShadow.dispose();
      textures.plinthDropShadow.dispose();
    };
  }, [textures]);

  // Dynamic center record label texture displaying vintage crimson ring + live track artwork
  const labelAssets = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    drawVintageRecordLabel(canvas, track.title, track.artist, null);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAniso;
    texture.needsUpdate = true;
    return { canvas, texture };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxAniso]);

  useEffect(() => {
    return () => {
      labelAssets.texture.dispose();
    };
  }, [labelAssets]);

  useEffect(() => {
    let cancelled = false;
    drawVintageRecordLabel(
      labelAssets.canvas,
      track.title,
      track.artist,
      null,
      labelAssets.texture,
    );
    invalidate();

    if (!track.cover) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      drawVintageRecordLabel(
        labelAssets.canvas,
        track.title,
        track.artist,
        img,
        labelAssets.texture,
      );
      invalidate();
    };
    img.onerror = () => {
      if (cancelled) return;
      drawVintageRecordLabel(
        labelAssets.canvas,
        track.title,
        track.artist,
        null,
        labelAssets.texture,
      );
      invalidate();
    };
    img.src = track.cover;

    return () => {
      cancelled = true;
    };
  }, [track.cover, track.title, track.artist, labelAssets, invalidate]);

  // Chamfered furniture & machined-metal geometries (beveled edges catch genuine studio highlights)
  const geometries = useMemo(() => {
    // 1. Machined aluminum platter lathe profile (stepped chamfered rim)
    const platterPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.255, 0.0),
      new THREE.Vector2(1.278, 0.024),
      new THREE.Vector2(1.278, 0.165),
      new THREE.Vector2(1.246, 0.198),
      new THREE.Vector2(0.0, 0.198),
    ];
    const platterGeo = new THREE.LatheGeometry(platterPoints, 72);

    // 2. Top circular vinyl disc with explicit tangent attributes for GGX anisotropic groove BRDF
    const vinylTopGeo = new THREE.CircleGeometry(1.194, 72);
    vinylTopGeo.computeTangents();

    // 3. Precision S-shaped chrome tonearm wand
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, -0.34),
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.015, 0.0, 0.42),
      new THREE.Vector3(0.055, -0.005, 0.78),
      new THREE.Vector3(-0.045, -0.012, 1.08),
      new THREE.Vector3(-0.185, -0.018, 1.31),
    ]);
    const tonearmTubeGeo = new THREE.TubeGeometry(armCurve, 44, 0.024, 14, false);

    // 4. Hand-sanded beveled walnut plinth rails & undercut skirt (RoundedBoxGeometry catches warm edge light)
    const walnutSkirtGeo = new RoundedBoxGeometry(4.28, 0.13, 3.36, 3, 0.025);
    const walnutFrontBackGeo = new RoundedBoxGeometry(4.46, 0.4, 0.21, 4, 0.028);
    const walnutSideGeo = new RoundedBoxGeometry(0.21, 0.4, 3.16, 4, 0.028);
    const headshellGeo = new RoundedBoxGeometry(0.138, 0.058, 0.29, 3, 0.014);
    const hingeGeo = new RoundedBoxGeometry(0.32, 0.092, 0.185, 3, 0.015);

    return {
      platterGeo,
      vinylTopGeo,
      tonearmTubeGeo,
      walnutSkirtGeo,
      walnutFrontBackGeo,
      walnutSideGeo,
      headshellGeo,
      hingeGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const vinylNormalScale = useMemo(() => new THREE.Vector2(0.28, 0.28), []);

  // Frame loop: advances horizontal drag damping, vinyl platter spin, S-tonearm cueing/tracking, and switch levers
  useFrame((_, rawDelta) => {
    const dt = isSoftwareGl ? Math.min(Math.max(rawDelta, 0.016), 0.11) : Math.min(rawDelta, 0.06);
    const { state, active: kinematicsActive } = stepTurntableKinematics(
      kinematicsRef.current,
      isSpinningRef.current,
      dt,
    );
    kinematicsRef.current = state;

    const { yaw: nextYaw, active: yawActive } = stepHorizontalRotation(
      currentYawRef.current,
      targetYawRef.current,
      dt,
    );
    currentYawRef.current = nextYaw;

    if (turntableRootGroupRef.current) {
      turntableRootGroupRef.current.rotation.y = nextYaw;
    }

    if (stageContainerRef.current) {
      stageContainerRef.current.dataset.yawDeg = String(Math.round((nextYaw * 180) / Math.PI));
    }

    if (platterSpinGroupRef.current) {
      platterSpinGroupRef.current.rotation.y = state.platterAngle;
    }

    if (tonearmYawGroupRef.current) {
      tonearmYawGroupRef.current.rotation.y = -0.14 - state.tonearmYaw * 1.18;
    }

    if (tonearmPitchGroupRef.current) {
      tonearmPitchGroupRef.current.rotation.x = -state.tonearmPitch;
    }

    if (toggleSwitch2Ref.current) {
      toggleSwitch2Ref.current.rotation.x = state.switchAngle;
    }

    if (powerLeverRef.current) {
      powerLeverRef.current.rotation.y = isSpinningRef.current ? 0.38 : -0.32;
    }

    if (kinematicsActive || yawActive) {
      if (isSoftwareGl) {
        scheduleSoftwareFrame();
      } else {
        invalidate();
      }
    }
  });

  const footPositions: [number, number][] = [
    [-1.74, 1.3],
    [1.74, 1.3],
    [-1.74, -1.3],
    [1.74, -1.3],
  ];

  const platterPos: [number, number, number] = [-0.4, 0.58, -0.18];
  const tonearmPivotPos: [number, number, number] = [1.36, 0.58, -0.42];

  return (
    <>
      <TurntableCameraRig />

      {/* Commercial photo-studio cyclorama + directional upper-left softbox IBL */}
      <MoodyHiFiStudioEnvironment intensity={1.12} />

      {/* Authentic RectAreaLight studio softboxes on hardware GPUs */}
      <StudioRectAreaSoftboxes enabled={!isSoftwareGl} />

      {/* Balanced Ambient Bounce (+30% gentle warmth on lower bounce, cool-silver sky for brushed metals) */}
      <hemisphereLight args={[0xc2cbd6, 0x201b17, 0.25]} />

      {/* Primary Directional Soft-Ivory Studio Key Light from Upper-Left */}
      <directionalLight
        color={0xf7eee3}
        intensity={2.98}
        position={[-5.4, 5.8, 3.8]}
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={4}
      />

      {/* Focused Upper-Left Soft-Ivory Studio Spotlight */}
      <spotLight
        color={0xf5ebdd}
        intensity={18.8}
        distance={16}
        angle={0.56}
        penumbra={0.85}
        decay={1.55}
        position={[-4.2, 5.2, 2.8]}
      />

      {/* Soft Overhead-Left Point Pool illuminating platter, vibrant cover art & walnut */}
      <pointLight
        color={0xf4ece0}
        intensity={4.9}
        distance={9.5}
        decay={2}
        position={[-2.15, 3.05, 0.95]}
      />

      {/* Soft Grazing Rim Light sculpting satin brushed tonearm & smoked acrylic cover */}
      <directionalLight color={0xe8d9c8} intensity={1.2} position={[3.8, 3.6, -4.4]} />

      {/* Restrained Cool-Silver Shadow-Side Fill for soft brushed aluminum depth */}
      <directionalLight color={0xc6d1de} intensity={0.42} position={[5.2, 3.0, 3.8]} />

      {/* Horizontally Rotatable Grounded Vintage Walnut Hi-Fi Turntable Root Assembly */}
      <group ref={turntableRootGroupRef} rotation={[0, INITIAL_HERO_YAW, 0]}>
        {/* Realistic multi-pass rectangular studio drop shadow grounding the plinth in dark & light themes */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.14, 0.002, 0.08]}>
          <planeGeometry args={[7.2, 5.5]} />
          <meshBasicMaterial
            map={textures.plinthDropShadow}
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </mesh>

        {/* Part 1: 4 Machined Brushed Aluminum Isolation Feet with Rubber Pads & Foot AO Shadows */}
        {footPositions.map(([fx, fz]) => (
          <group key={`${fx}-${fz}`} position={[fx, 0, fz]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.02, 0.004, 0.02]}>
              <planeGeometry args={[0.72, 0.72]} />
              <meshBasicMaterial
                map={textures.partAoShadow}
                transparent
                opacity={0.75}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.2, 0.21, 0.028, 28]} />
              <meshStandardMaterial color="#101012" roughness={0.86} metalness={0.06} />
            </mesh>
            <mesh position={[0, 0.092, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.225, 0.21, 0.13, 36]} />
              <meshStandardMaterial
                color="#D5D9DF"
                bumpMap={textures.controlPlate.bumpMap}
                bumpScale={0.003}
                roughness={0.3}
                metalness={0.88}
                envMapIntensity={1.28}
              />
            </mesh>
          </group>
        ))}

        {/* Part 2: Beveled Oil-Rubbed American Walnut Plinth (Hand-Sanded Chamfered Rails) */}
        <group>
          <mesh
            geometry={geometries.walnutSkirtGeo}
            position={[0, 0.2, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.walnut.albedoMap}
              bumpMap={textures.walnut.bumpMap}
              bumpScale={0.014}
              color="#C2AFA0"
              roughness={0.46}
              metalness={0.02}
              clearcoat={0.24}
              clearcoatRoughness={0.36}
              envMapIntensity={0.94}
            />
          </mesh>

          {/* Front Walnut Rail */}
          <mesh
            geometry={geometries.walnutFrontBackGeo}
            position={[0, 0.43, 1.66]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.walnut.albedoMap}
              bumpMap={textures.walnut.bumpMap}
              bumpScale={0.016}
              color="#FFFFFF"
              roughness={0.36}
              metalness={0.03}
              clearcoat={0.4}
              clearcoatRoughness={0.24}
              envMapIntensity={1.15}
            />
          </mesh>

          {/* Rear Walnut Rail */}
          <mesh
            geometry={geometries.walnutFrontBackGeo}
            position={[0, 0.43, -1.66]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.walnut.albedoMap}
              bumpMap={textures.walnut.bumpMap}
              bumpScale={0.016}
              color="#FFFFFF"
              roughness={0.36}
              metalness={0.03}
              clearcoat={0.4}
              clearcoatRoughness={0.24}
              envMapIntensity={1.15}
            />
          </mesh>

          {/* Left Walnut Rail */}
          <mesh
            geometry={geometries.walnutSideGeo}
            position={[-2.12, 0.43, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.walnut.albedoMap}
              bumpMap={textures.walnut.bumpMap}
              bumpScale={0.016}
              color="#FFFFFF"
              roughness={0.36}
              metalness={0.03}
              clearcoat={0.4}
              clearcoatRoughness={0.24}
              envMapIntensity={1.15}
            />
          </mesh>

          {/* Right Walnut Rail */}
          <mesh
            geometry={geometries.walnutSideGeo}
            position={[2.12, 0.43, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.walnut.albedoMap}
              bumpMap={textures.walnut.bumpMap}
              bumpScale={0.016}
              color="#FFFFFF"
              roughness={0.36}
              metalness={0.03}
              clearcoat={0.4}
              clearcoatRoughness={0.24}
              envMapIntensity={1.15}
            />
          </mesh>
        </group>

        {/* Part 3: Recessed Satin Obsidian Anodized Top Deck with Subtle Metallic Falloff */}
        <mesh position={[0, 0.42, 0]} receiveShadow>
          <boxGeometry args={[4.04, 0.32, 3.12]} />
          <meshPhysicalMaterial
            color="#151519"
            bumpMap={textures.controlPlate.bumpMap}
            bumpScale={0.002}
            roughness={0.34}
            metalness={0.36}
            clearcoat={0.28}
            clearcoatRoughness={0.32}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* Part 4: Soft Satin Brushed Anodized Aluminum Front Control Strip */}
        <group>
          <mesh position={[0, 0.592, 1.24]} receiveShadow>
            <boxGeometry args={[4.02, 0.024, 0.62]} />
            <meshStandardMaterial
              attach="material-0"
              color="#CFD3DA"
              roughness={0.3}
              metalness={0.86}
              envMapIntensity={1.25}
            />
            <meshStandardMaterial
              attach="material-1"
              color="#CFD3DA"
              roughness={0.3}
              metalness={0.86}
              envMapIntensity={1.25}
            />
            <meshStandardMaterial
              attach="material-2"
              map={textures.controlPlate.albedoMap}
              bumpMap={textures.controlPlate.bumpMap}
              bumpScale={0.006}
              color="#FFFFFF"
              roughness={0.31}
              metalness={0.83}
              envMapIntensity={1.25}
            />
            <meshStandardMaterial
              attach="material-3"
              color="#B4B8C0"
              roughness={0.34}
              metalness={0.84}
            />
            <meshStandardMaterial
              attach="material-4"
              color="#CFD3DA"
              roughness={0.3}
              metalness={0.86}
              envMapIntensity={1.25}
            />
            <meshStandardMaterial
              attach="material-5"
              color="#CFD3DA"
              roughness={0.3}
              metalness={0.86}
              envMapIntensity={1.25}
            />
          </mesh>

          {/* Left Rotary Paddle Switch (POWER / 33-45) + Grounded Contact AO */}
          <group position={[-1.58, 0.604, 1.22]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.02, 0.002, 0.02]}>
              <planeGeometry args={[0.38, 0.38]} />
              <meshBasicMaterial
                map={textures.partAoShadow}
                transparent
                opacity={0.55}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.012, 0]}>
              <cylinderGeometry args={[0.13, 0.135, 0.024, 28]} />
              <meshStandardMaterial
                color="#C6CBD4"
                roughness={0.24}
                metalness={0.9}
                envMapIntensity={1.35}
              />
            </mesh>
            <group ref={powerLeverRef} rotation={[0, isSpinning ? 0.38 : -0.32, 0]}>
              <mesh position={[0, 0.072, 0]} castShadow>
                <cylinderGeometry args={[0.105, 0.11, 0.11, 28]} />
                <meshStandardMaterial
                  color="#E2E6EC"
                  roughness={0.2}
                  metalness={0.92}
                  envMapIntensity={1.4}
                />
              </mesh>
              <mesh position={[0, 0.072, 0.095]} castShadow>
                <boxGeometry args={[0.044, 0.102, 0.13]} />
                <meshStandardMaterial
                  color="#E8ECF2"
                  roughness={0.18}
                  metalness={0.92}
                  envMapIntensity={1.4}
                />
              </mesh>
            </group>
          </group>

          {/* Center-Right Chrome Toggle Switch 1 (33 1/3 RPM selector) */}
          <group position={[0.54, 0.604, 1.2]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.015, 0.002, 0.015]}>
              <planeGeometry args={[0.2, 0.2]} />
              <meshBasicMaterial
                map={textures.partAoShadow}
                transparent
                opacity={0.52}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.028, 6]} />
              <meshStandardMaterial
                color="#D6DBE2"
                roughness={0.2}
                metalness={0.94}
                envMapIntensity={1.4}
              />
            </mesh>
            <group rotation={[0.26, 0, 0]}>
              <mesh position={[0, 0.09, 0]} castShadow>
                <cylinderGeometry args={[0.022, 0.015, 0.16, 16]} />
                <meshStandardMaterial
                  color="#F2F5FA"
                  roughness={0.1}
                  metalness={0.98}
                  envMapIntensity={1.6}
                />
              </mesh>
              <mesh position={[0, 0.172, 0]}>
                <sphereGeometry args={[0.024, 16, 16]} />
                <meshStandardMaterial
                  color="#F8FAFD"
                  roughness={0.08}
                  metalness={0.98}
                  envMapIntensity={1.6}
                />
              </mesh>
            </group>
          </group>

          {/* Center-Right Chrome Toggle Switch 2 (ON / OFF — animates with playback) */}
          <group position={[0.88, 0.604, 1.2]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.015, 0.002, 0.015]}>
              <planeGeometry args={[0.2, 0.2]} />
              <meshBasicMaterial
                map={textures.partAoShadow}
                transparent
                opacity={0.52}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.028, 6]} />
              <meshStandardMaterial
                color="#D6DBE2"
                roughness={0.2}
                metalness={0.94}
                envMapIntensity={1.4}
              />
            </mesh>
            <group ref={toggleSwitch2Ref} rotation={[isSpinning ? 0.34 : -0.34, 0, 0]}>
              <mesh position={[0, 0.09, 0]} castShadow>
                <cylinderGeometry args={[0.022, 0.015, 0.16, 16]} />
                <meshStandardMaterial
                  color="#F2F5FA"
                  roughness={0.1}
                  metalness={0.98}
                  envMapIntensity={1.6}
                />
              </mesh>
              <mesh position={[0, 0.172, 0]}>
                <sphereGeometry args={[0.024, 16, 16]} />
                <meshStandardMaterial
                  color="#F8FAFD"
                  roughness={0.08}
                  metalness={0.98}
                  envMapIntensity={1.6}
                />
              </mesh>
            </group>
          </group>

          {/* Far-Right Knurled Aluminum Pitch / Speed Dial + Grounded Contact AO */}
          <group position={[1.48, 0.604, 1.2]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.025, 0.002, 0.025]}>
              <planeGeometry args={[0.48, 0.48]} />
              <meshBasicMaterial
                map={textures.partAoShadow}
                transparent
                opacity={0.58}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.015, 0]}>
              <cylinderGeometry args={[0.17, 0.175, 0.03, 36]} />
              <meshStandardMaterial
                color="#A6ACB6"
                roughness={0.3}
                metalness={0.9}
                envMapIntensity={1.3}
              />
            </mesh>
            {/* Knurled cylindrical barrel */}
            <mesh position={[0, 0.085, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.158, 0.115, 36]} />
              <meshStandardMaterial
                color="#DCE0E8"
                bumpMap={textures.knurlBump}
                bumpScale={0.012}
                roughness={0.24}
                metalness={0.92}
                envMapIntensity={1.4}
              />
            </mesh>
            <mesh position={[0, 0.145, 0]}>
              <cylinderGeometry args={[0.136, 0.15, 0.014, 36]} />
              <meshStandardMaterial
                color="#ECEFF4"
                roughness={0.16}
                metalness={0.94}
                envMapIntensity={1.45}
              />
            </mesh>
            <mesh position={[0, 0.153, -0.082]}>
              <cylinderGeometry args={[0.014, 0.014, 0.004, 14]} />
              <meshStandardMaterial color="#7E2C30" roughness={0.38} metalness={0.1} />
            </mesh>
          </group>
        </group>

        {/* Part 5: Heavy Soft-Brushed Aluminum Platter & Spinning Anisotropic 12-Inch Vinyl LP */}
        <group position={platterPos}>
          {/* Deep soft contact AO grounding the platter onto the obsidian deck */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.06, 0.003, 0.06]}>
            <planeGeometry args={[2.95, 2.95]} />
            <meshBasicMaterial
              map={textures.contactShadow}
              transparent
              opacity={0.78}
              depthWrite={false}
            />
          </mesh>

          <group ref={platterSpinGroupRef}>
            {/* Beveled Soft-Brushed Satin Aluminum Platter */}
            <mesh geometry={geometries.platterGeo} castShadow receiveShadow>
              <meshStandardMaterial
                color="#D9DDE4"
                bumpMap={textures.controlPlate.bumpMap}
                bumpScale={0.0035}
                roughness={0.27}
                metalness={0.89}
                envMapIntensity={1.32}
              />
            </mesh>

            {/* Anti-static matte black rubber mat */}
            <mesh position={[0, 0.206, 0]} receiveShadow>
              <cylinderGeometry args={[1.215, 1.22, 0.018, 64]} />
              <meshStandardMaterial color="#121215" roughness={0.86} metalness={0.04} />
            </mesh>

            {/* 12-inch Vinyl LP Side Edge Cylinder (pure desaturated black) */}
            <mesh position={[0, 0.226, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[1.195, 1.195, 0.022, 72]} />
              <meshPhysicalMaterial
                color="#0A0A0A"
                roughness={0.36}
                metalness={0.04}
                clearcoat={0.35}
                envMapIntensity={0.45}
              />
            </mesh>

            {/* Refined Desaturated Matte-Satin Black GGX Anisotropic Micro-Grooved Vinyl LP Top Surface */}
            <mesh
              geometry={geometries.vinylTopGeo}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.2385, 0]}
              receiveShadow
            >
              <meshPhysicalMaterial
                map={textures.vinyl.albedoMap}
                normalMap={textures.vinyl.normalMap}
                normalScale={vinylNormalScale}
                roughnessMap={textures.vinyl.roughnessMap}
                anisotropy={0.38}
                anisotropyMap={textures.vinyl.anisotropyMap}
                color="#FFFFFF"
                roughness={0.98}
                metalness={0.02}
                clearcoat={0.14}
                clearcoatRoughness={0.44}
                envMapIntensity={0.42}
              />
            </mesh>

            {/* Enlarged Center Record Label with High-Saturation Matte-Paper Album Cover Art */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.242, 0]}>
              <circleGeometry args={[0.56, 64]} />
              <meshStandardMaterial
                map={labelAssets.texture}
                emissiveMap={labelAssets.texture}
                emissive="#FFFFFF"
                emissiveIntensity={0.14}
                color="#FFFFFF"
                roughness={0.78}
                metalness={0.0}
                envMapIntensity={0.22}
                polygonOffset
                polygonOffsetFactor={-1}
                polygonOffsetUnits={-1}
              />
            </mesh>
          </group>

          {/* Machined Stainless Center Spindle Pin */}
          <mesh position={[0, 0.305, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.028, 0.13, 20]} />
            <meshStandardMaterial
              color="#F0F3F8"
              roughness={0.12}
              metalness={0.98}
              envMapIntensity={1.6}
            />
          </mesh>
        </group>

        {/* Part 6: Precision S-Shaped Articulated Chrome Tonearm Assembly */}
        <group position={tonearmPivotPos}>
          {/* Contact AO under tonearm gimbal plate */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.04, 0.003, 0.04]}>
            <planeGeometry args={[1.05, 1.05]} />
            <meshBasicMaterial
              map={textures.partAoShadow}
              transparent
              opacity={0.72}
              depthWrite={false}
            />
          </mesh>

          <mesh position={[0, 0.024, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.37, 0.39, 0.048, 44]} />
            <meshStandardMaterial
              color="#D4D8DF"
              bumpMap={textures.controlPlate.bumpMap}
              bumpScale={0.003}
              roughness={0.28}
              metalness={0.89}
              envMapIntensity={1.3}
            />
          </mesh>
          <mesh position={[0, 0.056, 0]}>
            <cylinderGeometry args={[0.25, 0.27, 0.022, 36]} />
            <meshStandardMaterial color="#18191D" roughness={0.4} metalness={0.55} />
          </mesh>
          <mesh position={[0.24, 0.09, 0.11]} castShadow>
            <cylinderGeometry args={[0.072, 0.075, 0.09, 24]} />
            <meshStandardMaterial
              color="#D4D8E0"
              roughness={0.2}
              metalness={0.92}
              envMapIntensity={1.4}
            />
          </mesh>

          {/* Tonearm Rest Post & Forked Black Cradle */}
          <group position={[-0.12, 0.048, 0.52]}>
            <mesh position={[0, 0.135, 0]}>
              <cylinderGeometry args={[0.024, 0.032, 0.27, 16]} />
              <meshStandardMaterial
                color="#D0D5DD"
                roughness={0.22}
                metalness={0.92}
                envMapIntensity={1.35}
              />
            </mesh>
            <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.042, 0.014, 10, 20, Math.PI]} />
              <meshStandardMaterial color="#121215" roughness={0.45} metalness={0.25} />
            </mesh>
          </group>

          {/* Cueing Lever Tab */}
          <mesh position={[-0.29, 0.11, 0.14]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[0.22, 0.022, 0.055]} />
            <meshStandardMaterial
              color="#D6DBE2"
              roughness={0.2}
              metalness={0.94}
              envMapIntensity={1.4}
            />
          </mesh>

          {/* Gimbal Turret Pillar */}
          <mesh position={[0, 0.19, 0]} castShadow>
            <cylinderGeometry args={[0.135, 0.155, 0.26, 32]} />
            <meshStandardMaterial
              color="#DCE0E8"
              roughness={0.18}
              metalness={0.94}
              envMapIntensity={1.45}
            />
          </mesh>

          {/* Articulated Horizontal Yaw Assembly */}
          <group ref={tonearmYawGroupRef} position={[0, 0.37, 0]} rotation={[0, -0.66, 0]}>
            <mesh position={[0, 0.02, 0]} castShadow>
              <cylinderGeometry args={[0.125, 0.125, 0.16, 28]} />
              <meshStandardMaterial
                color="#E2E6EE"
                roughness={0.16}
                metalness={0.95}
                envMapIntensity={1.5}
              />
            </mesh>
            <mesh position={[0, 0.105, 0]}>
              <cylinderGeometry args={[0.095, 0.115, 0.022, 24]} />
              <meshStandardMaterial
                color="#F0F3F8"
                roughness={0.14}
                metalness={0.96}
                envMapIntensity={1.55}
              />
            </mesh>

            {/* Articulated Vertical Cueing Pitch Assembly */}
            <group ref={tonearmPitchGroupRef} position={[0, 0.01, 0]}>
              {/* Rear Cylindrical Counterweight with Knurling + Scale Ring */}
              <mesh position={[0, 0, -0.34]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.112, 0.112, 0.24, 28]} />
                <meshStandardMaterial
                  color="#DCE0E8"
                  bumpMap={textures.knurlBump}
                  bumpScale={0.008}
                  roughness={0.2}
                  metalness={0.94}
                  envMapIntensity={1.45}
                />
              </mesh>
              <mesh position={[0, 0, -0.215]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.116, 0.116, 0.032, 28]} />
                <meshStandardMaterial color="#18191C" roughness={0.44} metalness={0.35} />
              </mesh>

              {/* S-Shaped Soft Satin-Brushed Chrome Tonearm Wand */}
              <mesh geometry={geometries.tonearmTubeGeo} castShadow>
                <meshStandardMaterial
                  color="#E8ECF2"
                  roughness={0.18}
                  metalness={0.94}
                  envMapIntensity={1.45}
                />
              </mesh>

              {/* Bayonet Locking Collar */}
              <mesh position={[-0.185, -0.018, 1.31]} rotation={[Math.PI / 2, 0, 0.42]}>
                <cylinderGeometry args={[0.036, 0.036, 0.065, 18]} />
                <meshStandardMaterial color="#16171A" roughness={0.38} metalness={0.55} />
              </mesh>

              {/* Sculpted Balanced Burgundy Hi-Fi Headshell + Cartridge + Diamond Stylus */}
              <group position={[-0.245, -0.035, 1.43]} rotation={[0.04, -0.44, 0]}>
                <mesh geometry={geometries.headshellGeo} position={[0, 0.01, 0]} castShadow>
                  <meshPhysicalMaterial
                    color="#62262A"
                    roughness={0.24}
                    metalness={0.36}
                    clearcoat={0.8}
                    clearcoatRoughness={0.16}
                    envMapIntensity={1.25}
                  />
                </mesh>
                <mesh position={[0.095, 0.015, 0.04]} rotation={[0, 0, 0.25]}>
                  <boxGeometry args={[0.09, 0.012, 0.022]} />
                  <meshStandardMaterial
                    color="#E5E9EF"
                    roughness={0.2}
                    metalness={0.92}
                    envMapIntensity={1.38}
                  />
                </mesh>
                <mesh position={[0, -0.038, 0.02]}>
                  <boxGeometry args={[0.095, 0.052, 0.19]} />
                  <meshStandardMaterial color="#141414" roughness={0.48} metalness={0.3} />
                </mesh>
                <mesh position={[0, -0.065, 0.082]}>
                  <boxGeometry args={[0.072, 0.032, 0.065]} />
                  <meshStandardMaterial color="#853136" roughness={0.3} metalness={0.2} />
                </mesh>
                <mesh position={[0, -0.092, 0.088]} rotation={[0.25, 0, 0]}>
                  <coneGeometry args={[0.008, 0.032, 8]} />
                  <meshStandardMaterial
                    color="#F0F3F8"
                    roughness={0.12}
                    metalness={0.98}
                    envMapIntensity={1.6}
                  />
                </mesh>
              </group>
            </group>
          </group>
        </group>

        {/* Part 7: Beveled Matte-Black Rear Hinges + Realistic Smoked Acrylic Dust Cover */}
        <group position={[0, 0.625, -1.66]}>
          <mesh geometry={geometries.hingeGeo} position={[-1.24, 0.03, 0.04]} castShadow>
            <meshStandardMaterial color="#151518" roughness={0.34} metalness={0.45} />
          </mesh>
          <mesh geometry={geometries.hingeGeo} position={[1.24, 0.03, 0.04]} castShadow>
            <meshStandardMaterial color="#151518" roughness={0.34} metalness={0.45} />
          </mesh>

          {/* Hinged Neutral Smoked Acrylic Lid pitched open at natural ~42° so top rim stays cleanly unclipped */}
          <group position={[0, 0.05, 0]} rotation={[-0.74, 0, 0]}>
            <mesh position={[0, 0.36, 1.72]} renderOrder={6}>
              <boxGeometry args={[4.36, 0.024, 3.44]} />
              <meshPhysicalMaterial
                color="#1B1917"
                transparent
                opacity={0.21}
                roughness={0.03}
                metalness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.02}
                ior={1.5}
                reflectivity={1.0}
                envMapIntensity={2.5}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[-2.17, 0.18, 1.72]} renderOrder={6}>
              <boxGeometry args={[0.024, 0.36, 3.44]} />
              <meshPhysicalMaterial
                color="#161514"
                transparent
                opacity={0.3}
                roughness={0.04}
                metalness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.03}
                envMapIntensity={2.2}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[2.17, 0.18, 1.72]} renderOrder={6}>
              <boxGeometry args={[0.024, 0.36, 3.44]} />
              <meshPhysicalMaterial
                color="#161514"
                transparent
                opacity={0.3}
                roughness={0.04}
                metalness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.03}
                envMapIntensity={2.2}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.18, 3.43]} renderOrder={6}>
              <boxGeometry args={[4.36, 0.36, 0.024]} />
              <meshPhysicalMaterial
                color="#161514"
                transparent
                opacity={0.28}
                roughness={0.04}
                metalness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.03}
                envMapIntensity={2.2}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.18, 0.01]} renderOrder={6}>
              <boxGeometry args={[4.36, 0.36, 0.024]} />
              <meshPhysicalMaterial
                color="#161514"
                transparent
                opacity={0.28}
                roughness={0.04}
                metalness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.03}
                envMapIntensity={2.2}
                depthWrite={false}
              />
            </mesh>
            {/* Subtle Soft-Smoked Cut Acrylic Glass Rim */}
            <mesh position={[-2.17, 0.008, 1.72]} renderOrder={7}>
              <boxGeometry args={[0.026, 0.014, 3.44]} />
              <meshPhysicalMaterial
                color="#706B66"
                transparent
                opacity={0.46}
                roughness={0.06}
                metalness={0.2}
                clearcoat={1.0}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[2.17, 0.008, 1.72]} renderOrder={7}>
              <boxGeometry args={[0.026, 0.014, 3.44]} />
              <meshPhysicalMaterial
                color="#706B66"
                transparent
                opacity={0.46}
                roughness={0.06}
                metalness={0.2}
                clearcoat={1.0}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.008, 3.43]} renderOrder={7}>
              <boxGeometry args={[4.36, 0.014, 0.026]} />
              <meshPhysicalMaterial
                color="#706B66"
                transparent
                opacity={0.46}
                roughness={0.06}
                metalness={0.2}
                clearcoat={1.0}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      </group>
    </>
  );
}

/**
 * Interactive 3D Vintage Walnut Hi-Fi Turntable Stage built with React Three Fiber.
 * Supports smooth 360° horizontal drag rotation around the Y-axis (vertical camera pitch locked),
 * click-to-toggle playback + articulated S-tonearm cueing, elevated top z-index,
 * commercial studio lightbox IBL, RectAreaLight softboxes, beveled walnut cabinetry,
 * and GGX anisotropic vinyl grooves.
 */
export function Turntable3DStage({
  track,
  isSpinning,
  onToggleSpin,
  ariaLabel,
}: Turntable3DStageProps) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const isSoftwareGl = useMemo(() => (mounted ? detectSoftwareWebGL() : false), [mounted]);
  const [webglReady, setWebglReady] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const stageContainerRef = useRef<HTMLDivElement>(null);
  const targetYawRef = useRef(INITIAL_HERO_YAW);
  const invalidateRef = useRef<(() => void) | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    const dx = e.clientX - session.lastX;
    session.lastX = e.clientX;
    if (dx !== 0) {
      targetYawRef.current += dx * HORIZONTAL_DRAG_SENSITIVITY;
      invalidateRef.current?.();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    dragSessionRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    if (isPointerClick(session.startX, session.startY, e.clientX, e.clientY)) {
      onToggleSpin();
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    dragSessionRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  if (!webglReady) {
    return (
      <div
        data-testid="turntable-platter"
        data-spinning={isSpinning ? "true" : "false"}
        className="pointer-events-auto relative z-[99999] w-72 h-72 sm:w-80 sm:h-80 rounded-2xl bg-[#1E1915] border border-stone-700 flex items-center justify-center overflow-hidden shadow-2xl"
      >
        <img
          src={track.cover}
          alt={track.title}
          className="w-40 h-40 rounded-full object-cover border-4 border-[#9A161A]"
        />
      </div>
    );
  }

  return (
    <div
      ref={stageContainerRef}
      data-testid="turntable-platter"
      data-r3f="true"
      data-scene-ready={sceneReady ? "true" : "false"}
      data-style="vintage-walnut-hifi"
      data-interactive-spin="horizontal"
      data-yaw-deg={String(Math.round((INITIAL_HERO_YAW * 180) / Math.PI))}
      data-spinning={isSpinning ? "true" : "false"}
      data-track-id={track.id}
      className="pointer-events-none relative z-[99999] w-full h-[340px] sm:h-[450px] lg:h-[520px] flex items-center justify-center overflow-visible"
    >
      {/* Turntable 3D Stage Loading Overlay — crossfades out once WebGL paints */}
      <div
        data-testid="turntable-loading"
        aria-hidden={sceneReady}
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center transition-opacity duration-500 ease-out ${
          sceneReady ? "opacity-0" : "opacity-65"
        }`}
      >
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-2xl border border-stone-300/35 dark:border-stone-700/35 bg-stone-200/30 dark:bg-stone-900/30 backdrop-blur-sm flex flex-col items-center justify-center gap-3 overflow-hidden saturate-50">
          <span className="liquid-glass-wave absolute inset-y-0 -left-1/2 w-[120%] opacity-25" />
          <div className="relative w-28 h-28 rounded-full border border-stone-400/30 dark:border-stone-600/35 bg-stone-800/45 dark:bg-stone-900/55 flex items-center justify-center animate-vinyl-spin">
            <span className="absolute inset-2 rounded-full border border-white/8" />
            <span className="absolute inset-4 rounded-full border border-white/8" />
            <span className="absolute inset-6 rounded-full border border-white/8" />
            <span className="w-9 h-9 rounded-full bg-stone-500/45 dark:bg-stone-600/45 border border-stone-300/35 flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-stone-900/60" />
            </span>
          </div>
          <span className="relative z-10 text-[10px] font-mono uppercase tracking-[0.18em] text-stone-500/75 dark:text-stone-400/70">
            33⅓ RPM · Studio Deck
          </span>
        </div>
      </div>

      {/* Expanded non-blocking WebGL canvas bleed so corners and lid float cleanly above adjacent cards without clipping */}
      <div
        aria-hidden="true"
        className={`pointer-events-none [&_*]:!pointer-events-none absolute inset-y-0 -inset-x-5 sm:-inset-x-10 lg:-inset-x-28 transition-opacity duration-500 ease-out ${
          sceneReady ? "opacity-100" : "opacity-0"
        }`}
      >
        {mounted && (
          <Canvas
            className="pointer-events-none"
            style={{ pointerEvents: "none" }}
            frameloop="demand"
            shadows={!isSoftwareGl}
            dpr={isSoftwareGl ? 1 : [1, 2]}
            camera={{ fov: 32, near: 0.1, far: 45, position: [0.32, 5.15, 8.35] }}
            gl={{
              antialias: !isSoftwareGl,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.15,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.domElement.setAttribute("data-testid", "turntable-3d-canvas");
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                setWebglReady(false);
              });
              requestAnimationFrame(() => {
                requestAnimationFrame(() => setSceneReady(true));
              });
            }}
          >
            <VintageWalnutTurntableScene
              track={track}
              isSpinning={isSpinning}
              isSoftwareGl={isSoftwareGl}
              targetYawRef={targetYawRef}
              invalidateRef={invalidateRef}
              stageContainerRef={stageContainerRef}
            />
          </Canvas>
        )}
      </div>

      {/* Interactive drag & click surface confined to the turntable column so player card controls remain fully clickable */}
      <button
        type="button"
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleSpin();
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            targetYawRef.current -= 0.25;
            invalidateRef.current?.();
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            targetYawRef.current += 0.25;
            invalidateRef.current?.();
          }
        }}
        className={`block border-0 bg-transparent p-0 pointer-events-auto relative z-10 w-full h-full select-none touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-[#C60000]/60 rounded-2xl ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      />
    </div>
  );
}
