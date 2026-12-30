import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  BOARD_SIZE,
  WALL_GRID_SIZE,
  type BoardTheme,
  type CameraPreset,
  type Coord,
  type GameState,
  type InputMode,
  type Orientation,
  type Player,
  type SmartHint,
  type Wall,
} from '../game/types';
import { classifyPawnMove, getLegalMoves, getShortestPath, validateWallPlacement } from '../game/rules';
import {
  BOARD_TOP_Y,
  CELL_PITCH,
  CELL_SIZE,
  FRAME_MARGIN,
  FRAME_OUTER_SPAN,
  GRID_SPAN,
  GROOVE_FLOOR_Y,
  HALF_GRID,
  RACK_EXTENSION_Z,
  WALL_HEIGHT,
  WALL_LENGTH,
  WALL_THICKNESS,
  cellToWorld,
  reserveWallSlotPosition,
  wallAnchorToWorld,
  wallRotationY,
  worldToWallAnchor,
} from '../three/boardLayout';
import { createProceduralTexturePack, type ProceduralTexturePack } from '../three/textures';
import { detectLowPowerDevice, detectSoftwareWebGL } from '../three/softwareGl';
import {
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  computeFollowTargetZ,
  computePositionAtDistance,
  computeZoomTargetDistance,
  createCameraSnapshot,
  distanceBetween,
  shouldTriggerAutoTransition,
  stepSmoothDistance,
  type CameraSnapshot,
  type CameraTriggerState,
} from '../three/cameraControl';

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

export interface GameBoard3DProps {
  gameState: GameState;
  isShowcaseMode: boolean;
  interactive: boolean;
  inputMode: InputMode;
  theme: BoardTheme;
  cameraPreset: CameraPreset;
  showLegalMoves: boolean;
  showPathHint: boolean;
  smartHint?: SmartHint | null;
  pendingWall?: { row: number; col: number; orientation: Orientation } | null;
  cameraResetNonce: number;
  cameraLocked?: boolean;
  cameraZoomCommand?: { nonce: number; direction: 'in' | 'out' } | null;
  onCellClick: (coord: Coord) => void;
  onWallPlace: (row: number, col: number, orientation: Orientation) => void;
  onPreviewWall?: (wall: { row: number; col: number; orientation: Orientation } | null) => void;
  onInvalidWallAttempt: (reason?: string) => void;
}

const SHOWCASE_WALLS: Wall[] = [
  { row: 2, col: 3, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
  { row: 2, col: 5, orientation: 'V', owner: 'red', placedAtTurn: 2 },
  { row: 4, col: 1, orientation: 'H', owner: 'red', placedAtTurn: 3 },
  { row: 4, col: 4, orientation: 'V', owner: 'blue', placedAtTurn: 4 },
  { row: 5, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 5 },
  { row: 5, col: 2, orientation: 'V', owner: 'blue', placedAtTurn: 6 },
  { row: 3, col: 6, orientation: 'H', owner: 'blue', placedAtTurn: 7 },
];

const SHOWCASE_POS: Record<Player, Coord> = {
  blue: { row: 6, col: 3 },
  red: { row: 2, col: 4 },
};

const PALETTES = {
  walnut: {
    bg: '#161210',
    fog: '#161210',
    groove: '#2a1a10',
    brass: '#d4a652',
    brassRough: 0.24,
    table: '#1e1814',
    tileLight: '#fbf4e8',
    tileDark: '#decab0',
    bluePawn: '#1259f5',
    bluePawnDeep: '#0939b8',
    blueEmissive: '#0c43cf',
    blueWall: '#2259d4',
    blueGlow: '#3b8aff',
    redPawn: '#e51731',
    redPawnDeep: '#b00c22',
    redEmissive: '#c20e28',
    redWall: '#cf2438',
    redGlow: '#ff4d63',
    slotDot: '#8a7250',
  },
  obsidian: {
    bg: '#0c1017',
    fog: '#0c1017',
    groove: '#0e131b',
    brass: '#9bb2cf',
    brassRough: 0.2,
    table: '#11161f',
    tileLight: '#e2ebf4',
    tileDark: '#9fb0c6',
    bluePawn: '#0d5eff',
    bluePawnDeep: '#083db8',
    blueEmissive: '#0e49dc',
    blueWall: '#0c78d4',
    blueGlow: '#388eff',
    redPawn: '#eb1a38',
    redPawnDeep: '#b30d26',
    redEmissive: '#c8122f',
    redWall: '#d6243f',
    redGlow: '#ff4d69',
    slotDot: '#495b74',
  },
  jungle: {
    bg: '#0e1a12',
    fog: '#0e1a12',
    groove: '#132418',
    brass: '#c49a45',
    brassRough: 0.28,
    table: '#132217',
    tileLight: '#d8e3c7',
    tileDark: '#8eb07c',
    bluePawn: '#0d5cff',
    bluePawnDeep: '#083dbf',
    blueEmissive: '#0c47d6',
    blueWall: '#0d6fc7',
    blueGlow: '#388bff',
    redPawn: '#ea1830',
    redPawnDeep: '#b20e21',
    redEmissive: '#c7122a',
    redWall: '#cf2338',
    redGlow: '#ff5266',
    slotDot: '#5d8a5e',
  },
  ice: {
    bg: '#0c1b29',
    fog: '#0c1b29',
    groove: '#102a40',
    brass: '#dceeff',
    brassRough: 0.16,
    table: '#12263a',
    tileLight: '#f0f8ff',
    tileDark: '#b2d4ec',
    bluePawn: '#0842f5',
    bluePawnDeep: '#052ca8',
    blueEmissive: '#0837cf',
    blueWall: '#1254db',
    blueGlow: '#2979ff',
    redPawn: '#e61430',
    redPawnDeep: '#ab0a20',
    redEmissive: '#c40f29',
    redWall: '#d11f38',
    redGlow: '#ff4a61',
    slotDot: '#74a3c7',
  },
  lava: {
    bg: '#190b0a',
    fog: '#190b0a',
    groove: '#451208',
    brass: '#e08b3e',
    brassRough: 0.26,
    table: '#240f0c',
    tileLight: '#8c442d',
    tileDark: '#59291d',
    bluePawn: '#1264ff',
    bluePawnDeep: '#0a43c2',
    blueEmissive: '#0e52e8',
    blueWall: '#1a68e0',
    blueGlow: '#3b90ff',
    redPawn: '#f21834',
    redPawnDeep: '#bd0c24',
    redEmissive: '#d6132f',
    redWall: '#dc243c',
    redGlow: '#ff526b',
    slotDot: '#c2410c',
  },
  galaxy: {
    bg: '#09091a',
    fog: '#09091a',
    groove: '#151238',
    brass: '#c4b5fd',
    brassRough: 0.2,
    table: '#0e0d24',
    tileLight: '#5a529e',
    tileDark: '#36306c',
    bluePawn: '#1268ff',
    bluePawnDeep: '#0a44c4',
    blueEmissive: '#0e56eb',
    blueWall: '#1d76f2',
    blueGlow: '#4093ff',
    redPawn: '#f51b3a',
    redPawnDeep: '#bd0d27',
    redEmissive: '#d91433',
    redWall: '#de2444',
    redGlow: '#ff526e',
    slotDot: '#818cf8',
  },
};

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function CameraController({
  isShowcaseMode,
  cameraPreset,
  activeTurn,
  cameraResetNonce,
  cameraLocked,
  cameraZoomCommand,
  isSoftwareGl,
  containerRef,
}: {
  isShowcaseMode: boolean;
  cameraPreset: CameraPreset;
  activeTurn: Player;
  cameraResetNonce: number;
  cameraLocked: boolean;
  cameraZoomCommand?: { nonce: number; direction: 'in' | 'out' } | null;
  isSoftwareGl: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const transitionActive = useRef(!cameraLocked);
  const userInteracted = useRef(cameraLocked);
  const programmaticUpdate = useRef(false);
  const orbitAngle = useRef(0.32);
  const lockedSnapshotRef = useRef<CameraSnapshot | null>(null);
  const wasLockedRef = useRef(cameraLocked);
  const zoomGoalDistRef = useRef<number | null>(null);
  const lastZoomNonceRef = useRef<number>(cameraZoomCommand?.nonce ?? 0);
  const lastTelemetryRef = useRef<string>('');
  const prevTriggersRef = useRef<CameraTriggerState>({
    cameraPreset,
    activeTurn,
    cameraResetNonce,
    isShowcaseMode,
    width: size.width,
    height: size.height,
  });

  const syncCameraAttributes = useMemo(() => {
    return (locked: boolean, targetVec: THREE.Vector3) => {
      const el = containerRef.current;
      if (!el) return;
      const dist = camera.position.distanceTo(targetVec);
      const posStr = `${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)}`;
      const tgtStr = `${targetVec.x.toFixed(3)},${targetVec.y.toFixed(3)},${targetVec.z.toFixed(3)}`;
      const distStr = dist.toFixed(3);
      const sig = `${locked ? '1' : '0'}|${posStr}|${tgtStr}|${distStr}`;
      if (sig === lastTelemetryRef.current) return;
      lastTelemetryRef.current = sig;
      el.dataset.cameraLocked = locked ? 'true' : 'false';
      el.dataset.cameraPos = posStr;
      el.dataset.cameraTarget = tgtStr;
      el.dataset.cameraDistance = distStr;
    };
  }, [camera, containerRef]);

  // Compute exact frustum-fit distance so the entire 9x9 board + BOTH wall racks fit cleanly between HUD bars
  const computeTargetPos = useMemo(() => {
    const fovRad = THREE.MathUtils.degToRad(36);
    const halfFovV = Math.tan(fovRad / 2);

    return (aspect: number, preset: CameraPreset, turn: Player, showcase: boolean): THREE.Vector3 => {
      const halfFovH = halfFovV * Math.max(0.36, aspect);
      const boardHalfW = FRAME_OUTER_SPAN * 0.54; // ~6.5
      const boardHalfD = (FRAME_OUTER_SPAN + RACK_EXTENSION_Z * 2) * 0.56; // ~7.8

      if (showcase) {
        const fitW = (boardHalfW * 1.18) / halfFovH;
        const fitH = (boardHalfD * 1.52) / halfFovV;
        const dist = Math.max(fitW, fitH);
        return new THREE.Vector3(
          Math.sin(orbitAngle.current) * dist * 0.58,
          dist * 0.72,
          Math.cos(orbitAngle.current) * dist * 0.58,
        );
      }

      if (preset === 'top') {
        const fitW = (boardHalfW * 1.08) / halfFovH;
        const fitH = (boardHalfD * 1.38) / halfFovV;
        const dist = Math.max(fitW, fitH);
        return new THREE.Vector3(0, dist, 0.45);
      }

      // Isometric 3/4 view: guarantee horizontal fit on portrait phones AND vertical clearance for top/bottom HUD on desktop/landscape
      const fitW = (boardHalfW * (aspect < 0.75 ? 1.10 : 1.12)) / halfFovH;
      const fitH = (boardHalfD * (aspect < 0.75 ? 1.18 : aspect > 1.85 ? 1.62 : 1.46)) / halfFovV;
      const dist = Math.max(fitW, fitH);
      const pitchY = dist * 0.80;
      const pitchZ = dist * 0.62;

      if (preset === 'player' && turn === 'red') {
        return new THREE.Vector3(0, pitchY, -pitchZ);
      }
      return new THREE.Vector3(0, pitchY, pitchZ);
    };
  }, []);

  // Handle Camera Lock ON/OFF transitions while preserving exact position and zoom (no jump/reset)
  useEffect(() => {
    const controls = controlsRef.current;
    const currentTarget = controls ? controls.target : _vec3.set(0, -0.1, 0.52);

    if (cameraLocked && !wasLockedRef.current) {
      // Freeze exact current position, target, and distance immediately
      lockedSnapshotRef.current = createCameraSnapshot(camera.position, currentTarget);
      transitionActive.current = false;
      zoomGoalDistRef.current = null;
      userInteracted.current = true;
      if (controls) {
        programmaticUpdate.current = true;
        controls.enableDamping = false;
        controls.update();
        programmaticUpdate.current = false;
      }
      syncCameraAttributes(true, currentTarget);
      invalidate();
    } else if (!cameraLocked && wasLockedRef.current) {
      // Unlock cleanly WITHOUT resetting or jumping camera; absorb any triggers from while locked
      lockedSnapshotRef.current = null;
      transitionActive.current = false;
      zoomGoalDistRef.current = null;
      userInteracted.current = true;
      prevTriggersRef.current = {
        cameraPreset,
        activeTurn,
        cameraResetNonce,
        isShowcaseMode,
        width: size.width,
        height: size.height,
      };
      if (controls) {
        controls.enableDamping = !isSoftwareGl;
      }
      syncCameraAttributes(false, currentTarget);
      invalidate();
    }
    wasLockedRef.current = cameraLocked;
  }, [
    cameraLocked,
    camera,
    cameraPreset,
    activeTurn,
    cameraResetNonce,
    isShowcaseMode,
    size.width,
    size.height,
    isSoftwareGl,
    invalidate,
    syncCameraAttributes,
  ]);

  // Handle automatic transitions (preset, Follow Turn, viewport resize, explicit reset) — strictly suppressed when locked
  useEffect(() => {
    const nextTriggers: CameraTriggerState = {
      cameraPreset,
      activeTurn,
      cameraResetNonce,
      isShowcaseMode,
      width: size.width,
      height: size.height,
    };
    const shouldMove = shouldTriggerAutoTransition(prevTriggersRef.current, nextTriggers, cameraLocked);
    prevTriggersRef.current = nextTriggers;

    if (shouldMove) {
      zoomGoalDistRef.current = null;
      userInteracted.current = false;
      transitionActive.current = true;
      invalidate();
    }
  }, [cameraPreset, activeTurn, cameraResetNonce, isShowcaseMode, size.width, size.height, cameraLocked, invalidate]);

  // Handle discrete Zoom In / Zoom Out button commands smoothly (ignored while locked or in showcase)
  useEffect(() => {
    if (!cameraZoomCommand || cameraZoomCommand.nonce === lastZoomNonceRef.current) return;
    lastZoomNonceRef.current = cameraZoomCommand.nonce;
    if (cameraLocked || isShowcaseMode) return;

    const controls = controlsRef.current;
    const currentTarget = controls ? controls.target : _vec3.set(0, -0.1, 0.52);
    const currentDist =
      zoomGoalDistRef.current !== null
        ? zoomGoalDistRef.current
        : distanceBetween(camera.position, currentTarget);

    transitionActive.current = false;
    userInteracted.current = true;
    zoomGoalDistRef.current = computeZoomTargetDistance(
      currentDist,
      cameraZoomCommand.direction,
      cameraLocked,
    );
    invalidate();
  }, [cameraZoomCommand, cameraLocked, isShowcaseMode, camera, invalidate]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const aspect = size.width / Math.max(1, size.height);
    const controls = controlsRef.current;

    // HARD FREEZE when Camera Lock is ON: camera position, target, rotation & zoom never change
    if (cameraLocked) {
      if (!lockedSnapshotRef.current) {
        const initTarget = controls ? controls.target : _vec3.set(0, -0.1, 0.52);
        lockedSnapshotRef.current = createCameraSnapshot(camera.position, initTarget);
      }
      const snap = lockedSnapshotRef.current;
      const driftedPos =
        Math.abs(camera.position.x - snap.position.x) > 1e-5 ||
        Math.abs(camera.position.y - snap.position.y) > 1e-5 ||
        Math.abs(camera.position.z - snap.position.z) > 1e-5;
      const driftedTarget =
        controls !== null &&
        (Math.abs(controls.target.x - snap.target.x) > 1e-5 ||
          Math.abs(controls.target.y - snap.target.y) > 1e-5 ||
          Math.abs(controls.target.z - snap.target.z) > 1e-5);

      if (driftedPos || driftedTarget) {
        camera.position.set(snap.position.x, snap.position.y, snap.position.z);
        if (controls) {
          programmaticUpdate.current = true;
          controls.target.set(snap.target.x, snap.target.y, snap.target.z);
          controls.update();
          programmaticUpdate.current = false;
        } else {
          camera.lookAt(snap.target.x, snap.target.y, snap.target.z);
        }
      }
      syncCameraAttributes(true, controls ? controls.target : _vec3.set(snap.target.x, snap.target.y, snap.target.z));
      return;
    }

    if (isShowcaseMode) {
      orbitAngle.current += dt * (isSoftwareGl ? 0.06 : 0.14);
      const target = computeTargetPos(aspect, cameraPreset, activeTurn, true);
      if (isSoftwareGl) {
        camera.position.copy(target);
      } else {
        camera.position.lerp(target, 1 - Math.exp(-3.2 * dt));
      }
      if (controls) {
        programmaticUpdate.current = true;
        controls.target.set(0, -0.35, 0.25);
        controls.update();
        programmaticUpdate.current = false;
      } else {
        camera.lookAt(0, -0.35, 0.25);
      }
      syncCameraAttributes(false, controls ? controls.target : _vec3.set(0, -0.35, 0.25));
      return;
    }

    // Smooth button-driven zoom animation preserving current viewing direction & target
    if (zoomGoalDistRef.current !== null) {
      const targetVec = controls ? controls.target : _vec3.set(0, -0.1, 0.52);
      const currentDist = distanceBetween(camera.position, targetVec);
      const { distance: nextDist, settled } = stepSmoothDistance(
        currentDist,
        zoomGoalDistRef.current,
        dt,
        isSoftwareGl ? 12 : 10,
      );
      const nextPos = computePositionAtDistance(camera.position, targetVec, nextDist);
      camera.position.set(nextPos.x, nextPos.y, nextPos.z);
      if (controls) {
        programmaticUpdate.current = true;
        controls.update();
        programmaticUpdate.current = false;
      }
      if (settled) {
        zoomGoalDistRef.current = null;
      } else if (isSoftwareGl) {
        invalidate();
      }
      syncCameraAttributes(false, targetVec);
      return;
    }

    if (transitionActive.current && !userInteracted.current) {
      const target = computeTargetPos(aspect, cameraPreset, activeTurn, false);
      const lookZ = computeFollowTargetZ(aspect, cameraPreset, activeTurn);
      const alpha = isSoftwareGl ? 1.0 : 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(target, alpha);
      if (controls) {
        programmaticUpdate.current = true;
        controls.target.lerp(_vec3.set(0, -0.1, lookZ), alpha);
        controls.update();
        programmaticUpdate.current = false;
      }
      if (camera.position.distanceTo(target) < 0.04) {
        camera.position.copy(target);
        if (controls) {
          programmaticUpdate.current = true;
          controls.target.set(0, -0.1, lookZ);
          controls.update();
          programmaticUpdate.current = false;
        }
        transitionActive.current = false;
      }
    }

    syncCameraAttributes(false, controls ? controls.target : _vec3.set(0, -0.1, 0.52));
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!cameraLocked && !isShowcaseMode}
      enableDamping={!isSoftwareGl && !cameraLocked}
      dampingFactor={0.07}
      enablePan={false}
      enableRotate={!cameraLocked && !isShowcaseMode}
      enableZoom={!cameraLocked && !isShowcaseMode}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      minDistance={CAMERA_MIN_DISTANCE}
      maxDistance={CAMERA_MAX_DISTANCE}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI * 0.44}
      onStart={() => {
        if (cameraLocked) return;
        userInteracted.current = true;
        transitionActive.current = false;
        zoomGoalDistRef.current = null;
      }}
      onChange={() => {
        if (cameraLocked) return;
        if (isSoftwareGl && !programmaticUpdate.current) invalidate();
      }}
    />
  );
}

/**
 * Sculpted composite 3D pawn (8 parts: felt pad, brass base ring, LatheGeometry body,
 * brass collar, crown ring, enamel finial gem, contact shadow, and turn halo ring).
 */
const PawnMesh = React.memo(function PawnMesh({
  player,
  coord,
  isActiveTurn,
  isWinner,
  palette,
  shadowMap,
  isSoftwareGl,
}: {
  player: Player;
  coord: Coord;
  isActiveTurn: boolean;
  isWinner: boolean;
  palette: (typeof PALETTES)['walnut'];
  shadowMap: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const animRef = useRef({
    fromX: cellToWorld(coord.row, coord.col)[0],
    fromZ: cellToWorld(coord.row, coord.col)[1],
    toX: cellToWorld(coord.row, coord.col)[0],
    toZ: cellToWorld(coord.row, coord.col)[1],
    progress: 1,
    isJump: false,
    initialized: false,
  });

  const { invalidate } = useThree();

  const bodyGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(0.32, 0.08),
      new THREE.Vector2(0.31, 0.14),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.18, 0.42),
      new THREE.Vector2(0.145, 0.62),
      new THREE.Vector2(0.22, 0.72),
      new THREE.Vector2(0.17, 0.80),
      new THREE.Vector2(0.20, 0.88),
      new THREE.Vector2(0.12, 0.96),
      new THREE.Vector2(0.0, 0.98),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  useEffect(() => () => bodyGeom.dispose(), [bodyGeom]);

  useEffect(() => {
    const [tx, tz] = cellToWorld(coord.row, coord.col);
    const a = animRef.current;
    if (!a.initialized) {
      a.fromX = tx;
      a.fromZ = tz;
      a.toX = tx;
      a.toZ = tz;
      a.progress = 1;
      a.initialized = true;
      if (groupRef.current) {
        groupRef.current.position.set(tx, BOARD_TOP_Y, tz);
      }
      return;
    }
    if (Math.abs(a.toX - tx) > 0.01 || Math.abs(a.toZ - tz) > 0.01) {
      const curX = groupRef.current ? groupRef.current.position.x : a.toX;
      const curZ = groupRef.current ? groupRef.current.position.z : a.toZ;
      a.fromX = curX;
      a.fromZ = curZ;
      a.toX = tx;
      a.toZ = tz;
      const dist = Math.hypot(tx - curX, tz - curZ);
      a.isJump = dist > CELL_PITCH * 1.25;
      a.progress = 0;
      invalidate();
    }
  }, [coord.row, coord.col, invalidate]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const g = groupRef.current;
    if (!g) return;

    const a = animRef.current;
    if (a.progress < 1) {
      a.progress = Math.min(1, a.progress + dt * (a.isJump ? 3.0 : 3.6));
      const t = a.progress;
      // Smooth cubic ease-out
      const ease = 1 - Math.pow(1 - t, 3);
      const x = THREE.MathUtils.lerp(a.fromX, a.toX, ease);
      const z = THREE.MathUtils.lerp(a.fromZ, a.toZ, ease);
      const arcHeight = a.isJump ? 0.85 : 0.42;
      const y = Math.sin(t * Math.PI) * arcHeight;
      g.position.set(x, BOARD_TOP_Y + y, z);

      // Subtle squash/stretch on takeoff & landing
      const stretch = t < 0.5 ? 1 + Math.sin(t * Math.PI * 2) * 0.06 : 1 - Math.sin((t - 0.5) * Math.PI * 2) * 0.04;
      g.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));

      if (isSoftwareGl && a.progress < 1) invalidate();
    } else {
      const bob = isWinner
        ? Math.abs(Math.sin(state.clock.elapsedTime * 5)) * 0.28
        : isActiveTurn
          ? Math.sin(state.clock.elapsedTime * 2.6) * 0.025 + 0.025
          : 0;
      g.position.set(a.toX, BOARD_TOP_Y + bob, a.toZ);
      g.scale.set(1, 1, 1);
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.6;
      const scale = isActiveTurn ? 1 + Math.sin(state.clock.elapsedTime * 3.5) * 0.04 : 0.85;
      ringRef.current.scale.setScalar(scale);
    }
  });

  const mainColor = player === 'blue' ? palette.bluePawn : palette.redPawn;
  const emissiveColor = player === 'blue' ? palette.blueEmissive : palette.redEmissive;
  const glowColor = player === 'blue' ? palette.blueGlow : palette.redGlow;

  return (
    <group ref={groupRef} castShadow={!isSoftwareGl}>
      {/* Contact shadow disc */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshBasicMaterial map={shadowMap} transparent opacity={0.58} depthWrite={false} />
      </mesh>

      {/* Active turn subtle luminous halo */}
      {(isActiveTurn || isWinner) && (
        <mesh ref={ringRef} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.44, 32]} />
          <meshBasicMaterial color={glowColor} transparent opacity={isWinner ? 0.95 : 0.78} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 1. Velvet base felt pad */}
      <mesh position={[0, 0.022, 0]} receiveShadow={!isSoftwareGl}>
        <cylinderGeometry args={[0.34, 0.35, 0.044, 24]} />
        <meshStandardMaterial color="#181513" roughness={0.92} metalness={0.0} />
      </mesh>

      {/* 2. Brushed brass plinth ring */}
      <mesh position={[0, 0.064, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
        <cylinderGeometry args={[0.33, 0.35, 0.048, 28]} />
        <meshStandardMaterial color={palette.brass} metalness={0.92} roughness={palette.brassRough} />
      </mesh>

      {/* 3. Sculpted premium metallic enameled body (subtle emissive for high contrast in all 6 themes) */}
      <mesh geometry={bodyGeom} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
        <meshStandardMaterial
          color={mainColor}
          emissive={emissiveColor}
          emissiveIntensity={isWinner ? 0.36 : isActiveTurn ? 0.22 : 0.14}
          roughness={0.26}
          metalness={0.34}
        />
      </mesh>

      {/* 4. Waist brass collar */}
      <mesh position={[0, 0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.17, 0.022, 8, 20]} />
        <meshStandardMaterial color={palette.brass} metalness={0.92} roughness={palette.brassRough} />
      </mesh>

      {/* 5. Crown bezel */}
      <mesh position={[0, 0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.185, 0.018, 8, 20]} />
        <meshStandardMaterial color={palette.brass} metalness={0.92} roughness={palette.brassRough} />
      </mesh>

      {/* 6. Top monarch finial orb */}
      <mesh position={[0, 1.07, 0]} castShadow={!isSoftwareGl}>
        <sphereGeometry args={[0.115, 16, 12]} />
        <meshStandardMaterial
          color={mainColor}
          emissive={emissiveColor}
          emissiveIntensity={isWinner ? 0.72 : isActiveTurn ? 0.36 : 0.2}
          roughness={0.2}
          metalness={0.36}
        />
      </mesh>
    </group>
  );
});

/**
 * Placed composite wall barrier with animated drop-in transition into the groove slot.
 */
const PlacedWallMesh = React.memo(function PlacedWallMesh({
  wall,
  wallBodyGeom,
  wallCapGeom,
  bodyMat,
  trimMat,
  isSoftwareGl,
}: {
  wall: Wall;
  wallBodyGeom: THREE.BufferGeometry;
  wallCapGeom: THREE.BufferGeometry;
  bodyMat: THREE.Material;
  trimMat: THREE.Material;
  isSoftwareGl: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const progress = useRef(isSoftwareGl ? 1 : 0);
  const [wx, wz] = wallAnchorToWorld(wall.row, wall.col);
  const targetY = GROOVE_FLOOR_Y + WALL_HEIGHT / 2;

  useFrame((_, rawDelta) => {
    if (progress.current < 1 && groupRef.current) {
      progress.current = Math.min(1, progress.current + Math.min(rawDelta, 0.05) * 4.2);
      const t = progress.current;
      // Elastic drop settle
      const ease = 1 - Math.pow(1 - t, 3);
      const bounce = t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.06 : 0;
      groupRef.current.position.y = THREE.MathUtils.lerp(targetY + 1.45, targetY, ease) + bounce;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[wx, isSoftwareGl ? targetY : targetY + 1.45, wz]}
      rotation={[0, wallRotationY(wall.orientation), 0]}
    >
      <mesh
        geometry={wallBodyGeom}
        material={bodyMat}
        castShadow={!isSoftwareGl}
        receiveShadow={!isSoftwareGl}
      />
      <mesh
        geometry={wallCapGeom}
        material={trimMat}
        position={[0, WALL_HEIGHT / 2 - 0.015, 0]}
        castShadow={!isSoftwareGl}
      />
    </group>
  );
});

/**
 * 3D Confetti burst using InstancedMesh around the winning pawn.
 */
function VictoryConfetti({ winnerPos, visible }: { winnerPos: Coord; visible: boolean }) {
  const count = 72;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useRef<
    Array<{
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
      vrx: number;
      vry: number;
    }>
  >([]);

  useEffect(() => {
    if (!visible || !meshRef.current) return;
    const [wx, wz] = cellToWorld(winnerPos.row, winnerPos.col);
    const paletteHex = ['#fbbf24', '#60a5fa', '#f87171', '#f8fafc', '#34d399', '#a78bfa'];
    particles.current = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 1.6 + Math.random() * 3.4;
      particles.current.push({
        x: wx,
        y: 1.0,
        z: wz,
        vx: Math.cos(angle) * speed,
        vy: 3.4 + Math.random() * 3.2,
        vz: Math.sin(angle) * speed,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 9,
        vry: (Math.random() - 0.5) * 9,
      });
      _color.set(paletteHex[i % paletteHex.length]);
      meshRef.current.setColorAt(i, _color);
    }
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
  }, [visible, winnerPos.row, winnerPos.col]);

  useFrame((_, rawDelta) => {
    if (!visible || !meshRef.current || particles.current.length === 0) return;
    const dt = Math.min(rawDelta, 0.05);
    const arr = particles.current;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      p.vy -= 5.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      if (p.y < -0.5) {
        p.y = 4.5 + Math.random() * 1.5;
        p.vy = 0.2;
      }
      _euler.set(p.rx, p.ry, p.rz);
      _quat.setFromEuler(_euler);
      _vec3.set(p.x, p.y, p.z);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      meshRef.current.setMatrixAt(i, _mat4);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!visible) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.16, 0.03, 0.28]} />
      <meshStandardMaterial roughness={0.35} metalness={0.55} />
    </instancedMesh>
  );
}

/**
 * Software WebGL paced invalidator for showcase animation so headless Chromium stays snappy.
 */
function SoftwareRenderPacer({
  isSoftwareGl,
  active,
}: {
  isSoftwareGl: boolean;
  active: boolean;
}) {
  const { invalidate } = useThree();
  useEffect(() => {
    if (!isSoftwareGl || !active) return;
    // Render one settled frame cleanly on demand without saturating software rasterizers
    const timer = window.setTimeout(() => invalidate(), 100);
    return () => window.clearTimeout(timer);
  }, [isSoftwareGl, active, invalidate]);
  return null;
}

function MazeBoardScene({
  gameState,
  isShowcaseMode,
  interactive,
  inputMode,
  theme,
  cameraPreset,
  showLegalMoves,
  showPathHint,
  smartHint,
  pendingWall,
  cameraResetNonce,
  cameraLocked = false,
  cameraZoomCommand,
  onCellClick,
  onWallPlace,
  onPreviewWall,
  onInvalidWallAttempt,
  isSoftwareGl,
  isLowPower,
  containerRef,
}: GameBoard3DProps & {
  isSoftwareGl: boolean;
  isLowPower: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { gl, invalidate } = useThree();
  const palette = PALETTES[theme];

  const [hoveredWall, setHoveredWall] = useState<{ row: number; col: number } | null>(null);
  const [hoveredCell, setHoveredCell] = useState<Coord | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const tilePointerDownRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const lastWallPlaceTimeRef = useRef(0);
  const lastPawnMoveTimeRef = useRef(0);

  const textures: ProceduralTexturePack = useMemo(() => {
    const maxAniso = gl.capabilities?.getMaxAnisotropy?.() ?? 4;
    const cap = isSoftwareGl ? 1 : isLowPower ? 4 : 8;
    return createProceduralTexturePack(Math.min(maxAniso, cap));
  }, [gl, isSoftwareGl, isLowPower]);

  useEffect(() => () => textures.dispose(), [textures]);

  const tileGeom = useMemo(() => new RoundedBoxGeometry(CELL_SIZE, 0.16, CELL_SIZE, 1, 0.032), []);
  const wallBodyGeom = useMemo(
    () => new RoundedBoxGeometry(WALL_LENGTH, WALL_HEIGHT, WALL_THICKNESS, 1, 0.024),
    [],
  );
  const wallCapGeom = useMemo(
    () => new RoundedBoxGeometry(WALL_LENGTH - 0.06, 0.045, WALL_THICKNESS + 0.015, 1, 0.01),
    [],
  );
  const reserveWallGeom = useMemo(
    () => new RoundedBoxGeometry(WALL_THICKNESS, WALL_HEIGHT * 0.72, 0.62, 1, 0.018),
    [],
  );
  const studGeom = useMemo(() => new THREE.CylinderGeometry(0.11, 0.13, 0.12, 16), []);
  const legalRingGeom = useMemo(() => new THREE.RingGeometry(0.24, 0.36, 28), []);
  const legalDiscGeom = useMemo(() => new THREE.CircleGeometry(0.14, 24), []);
  const legalDiscHoverGeom = useMemo(() => new THREE.CircleGeometry(0.23, 24), []);

  useEffect(
    () => () => {
      tileGeom.dispose();
      wallBodyGeom.dispose();
      wallCapGeom.dispose();
      reserveWallGeom.dispose();
      studGeom.dispose();
      legalRingGeom.dispose();
      legalDiscGeom.dispose();
      legalDiscHoverGeom.dispose();
    },
    [
      tileGeom,
      wallBodyGeom,
      wallCapGeom,
      reserveWallGeom,
      studGeom,
      legalRingGeom,
      legalDiscGeom,
      legalDiscHoverGeom,
    ],
  );

  // Shared memoized materials (compiled once instead of 180+ times for fast mobile & software WebGL)
  const sharedMats = useMemo(() => {
    const isWalnut = theme === 'walnut';
    const frameMap =
      theme === 'walnut'
        ? textures.walnutMap
        : theme === 'obsidian'
          ? textures.obsidianMap
          : theme === 'jungle'
            ? textures.jungleFrameMap
            : theme === 'ice'
              ? textures.iceFrameMap
              : theme === 'lava'
                ? textures.lavaFrameMap
                : textures.galaxyFrameMap;
    const frame = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: frameMap,
      ...(isWalnut && !isSoftwareGl ? { bumpMap: textures.walnutBump, bumpScale: 0.03 } : {}),
      roughness: isWalnut ? 0.54 : theme === 'ice' ? 0.24 : 0.36,
      metalness: theme === 'obsidian' || theme === 'galaxy' ? 0.42 : theme === 'ice' ? 0.28 : 0.08,
    });
    const brass = new THREE.MeshStandardMaterial({
      color: palette.brass,
      metalness: 0.9,
      roughness: palette.brassRough,
    });
    const tileLightMap = isWalnut
      ? textures.tileLightMap
      : theme === 'obsidian'
        ? textures.obsidianTileMap
        : textures.themedTileMap;
    const tileDarkMap = isWalnut
      ? textures.tileDarkMap
      : theme === 'obsidian'
        ? textures.obsidianTileMap
        : textures.themedTileMap;
    const tileLight = new THREE.MeshStandardMaterial({
      color: palette.tileLight,
      map: tileLightMap,
      ...(!isSoftwareGl ? { bumpMap: textures.tileBump, bumpScale: 0.012 } : {}),
      roughness: theme === 'ice' ? 0.22 : isWalnut ? 0.58 : 0.44,
      metalness: theme === 'galaxy' ? 0.32 : theme === 'ice' ? 0.16 : 0.06,
    });
    const tileDark = new THREE.MeshStandardMaterial({
      color: palette.tileDark,
      map: tileDarkMap,
      ...(!isSoftwareGl ? { bumpMap: textures.tileBump, bumpScale: 0.012 } : {}),
      roughness: theme === 'ice' ? 0.28 : isWalnut ? 0.64 : 0.48,
      metalness: theme === 'galaxy' ? 0.36 : theme === 'ice' ? 0.18 : 0.08,
    });
    const blueWall = new THREE.MeshStandardMaterial({
      color: palette.blueWall,
      roughness: 0.34,
      metalness: 0.18,
    });
    const redWall = new THREE.MeshStandardMaterial({
      color: palette.redWall,
      roughness: 0.34,
      metalness: 0.18,
    });
    const anchorIdle = new THREE.MeshBasicMaterial({
      color: palette.slotDot,
      transparent: true,
      opacity: 0.45,
    });
    const anchorWallMode = new THREE.MeshBasicMaterial({
      color: '#f5d27a',
      transparent: true,
      opacity: 0.68,
    });
    const wallTrim = new THREE.MeshStandardMaterial({
      color: palette.brass,
      metalness: 0.88,
      roughness: 0.22,
    });
    const wallTrimLatest = new THREE.MeshStandardMaterial({
      color: '#f5d27a',
      metalness: 0.88,
      roughness: 0.22,
      emissive: '#f59e0b',
      emissiveIntensity: 0.22,
    });
    const makeRingMat = (color: string, opacity: number) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide });
    const makeDiscMat = (color: string, opacity: number) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
    return {
      frame,
      brass,
      tileLight,
      tileDark,
      blueWall,
      redWall,
      wallTrim,
      wallTrimLatest,
      anchorIdle,
      anchorWallMode,
      legalRingBlue: makeRingMat(palette.blueGlow, 0.78),
      legalRingBlueHover: makeRingMat(palette.blueGlow, 0.98),
      legalRingRed: makeRingMat(palette.redGlow, 0.78),
      legalRingRedHover: makeRingMat(palette.redGlow, 0.98),
      legalRingJump: makeRingMat('#f59e0b', 0.78),
      legalRingJumpHover: makeRingMat('#f59e0b', 0.98),
      legalDiscBlue: makeDiscMat(palette.blueGlow, 0.32),
      legalDiscBlueHover: makeDiscMat(palette.blueGlow, 0.55),
      legalDiscRed: makeDiscMat(palette.redGlow, 0.32),
      legalDiscRedHover: makeDiscMat(palette.redGlow, 0.55),
      legalDiscJump: makeDiscMat('#fbbf24', 0.32),
      legalDiscJumpHover: makeDiscMat('#fbbf24', 0.55),
    };
  }, [theme, textures, palette, isSoftwareGl]);

  useEffect(
    () => () => {
      Object.values(sharedMats).forEach((m) => m.dispose());
    },
    [sharedMats],
  );

  const anchorGeom = useMemo(() => new THREE.CircleGeometry(0.065, 10), []);
  const pathPipGeom = useMemo(() => new THREE.CylinderGeometry(0.075, 0.09, 0.024, 14), []);
  const smartHintPipGeom = useMemo(() => new THREE.CylinderGeometry(0.09, 0.105, 0.028, 14), []);
  const smartHintPipMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#34d399',
        emissive: '#10b981',
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.8,
      }),
    [],
  );
  const pathPipBlueMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.blueGlow,
        emissive: palette.bluePawn,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.72,
      }),
    [palette.blueGlow, palette.bluePawn],
  );
  const pathPipRedMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.redGlow,
        emissive: palette.redPawn,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.72,
      }),
    [palette.redGlow, palette.redPawn],
  );

  useEffect(
    () => () => {
      anchorGeom.dispose();
      pathPipGeom.dispose();
      smartHintPipGeom.dispose();
      smartHintPipMat.dispose();
    },
    [anchorGeom, pathPipGeom, smartHintPipGeom, smartHintPipMat],
  );
  useEffect(
    () => () => {
      pathPipBlueMat.dispose();
      pathPipRedMat.dispose();
    },
    [pathPipBlueMat, pathPipRedMat],
  );

  const activeWalls = isShowcaseMode ? SHOWCASE_WALLS : gameState.walls;
  const activePositions = isShowcaseMode ? SHOWCASE_POS : gameState.positions;
  const blueReserve = isShowcaseMode ? 6 : gameState.wallsLeft.blue;
  const redReserve = isShowcaseMode ? 6 : gameState.wallsLeft.red;

  const legalMoves = useMemo(() => {
    if (isShowcaseMode || !interactive || !showLegalMoves || gameState.winner !== null) return [];
    if (inputMode !== 'move') return [];
    return getLegalMoves(gameState, gameState.turn);
  }, [gameState, isShowcaseMode, interactive, showLegalMoves, inputMode]);

  const legalKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const m of legalMoves) set.add(`${m.row},${m.col}`);
    return set;
  }, [legalMoves]);

  const legalJumpKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const m of legalMoves) {
      const kind = classifyPawnMove(gameState, gameState.turn, m);
      if (kind === 'jump' || kind === 'diagonal') {
        set.add(`${m.row},${m.col}`);
      }
    }
    return set;
  }, [legalMoves, gameState]);

  const shortestPath = useMemo(() => {
    if (isShowcaseMode || !showPathHint || gameState.winner !== null) return [];
    return getShortestPath(gameState.walls, gameState.positions[gameState.turn], gameState.turn);
  }, [gameState, isShowcaseMode, showPathHint]);

  const wallOrientation: Orientation = inputMode === 'wallV' ? 'V' : 'H';
  const activeWallsLeft = gameState.wallsLeft[gameState.turn];
  const isWallMode =
    interactive &&
    !isShowcaseMode &&
    activeWallsLeft > 0 &&
    (inputMode === 'wallH' || inputMode === 'wallV');

  const activeGhost = isWallMode
    ? pendingWall
      ? { row: pendingWall.row, col: pendingWall.col, orientation: pendingWall.orientation }
      : hoveredWall
        ? { row: hoveredWall.row, col: hoveredWall.col, orientation: wallOrientation }
        : null
    : null;

  const ghostValidation = useMemo(() => {
    if (!isWallMode || !activeGhost) return null;
    return validateWallPlacement(
      gameState,
      activeGhost.row,
      activeGhost.col,
      activeGhost.orientation,
      gameState.turn,
    );
  }, [isWallMode, activeGhost, gameState]);

  useEffect(() => {
    if (isWallMode) {
      invalidate();
    } else {
      setHoveredWall(null);
    }
  }, [isWallMode, inputMode, invalidate]);

  // Reliably reset hover & pointer cursor whenever turn, mode, interactivity, or unmount occurs
  useEffect(() => {
    setHoveredCell(null);
    tilePointerDownRef.current.active = false;
    document.body.style.cursor = 'default';
    return () => {
      document.body.style.cursor = 'default';
    };
  }, [gameState.turn, inputMode, interactive, isShowcaseMode]);

  const handleWallPlaneDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isWallMode) return;
    e.stopPropagation();
    pointerDownPosRef.current = {
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
      active: true,
    };
    // Update live preview immediately on touch start / pointer press
    const anchor = worldToWallAnchor(e.point.x, e.point.z);
    if (!hoveredWall || hoveredWall.row !== anchor.row || hoveredWall.col !== anchor.col) {
      setHoveredWall(anchor);
      invalidate();
    }
  };

  const handleWallPlaneMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isWallMode) return;
    e.stopPropagation();
    const anchor = worldToWallAnchor(e.point.x, e.point.z);
    if (!hoveredWall || hoveredWall.row !== anchor.row || hoveredWall.col !== anchor.col) {
      setHoveredWall(anchor);
      invalidate();
    }
  };

  const handleWallPlaneClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isWallMode) return;
    e.stopPropagation();

    // Prevent accidental drag placement (camera orbit)
    if (pointerDownPosRef.current.active) {
      const dist = Math.hypot(
        e.nativeEvent.clientX - pointerDownPosRef.current.x,
        e.nativeEvent.clientY - pointerDownPosRef.current.y,
      );
      pointerDownPosRef.current.active = false;
      if (dist > 10) {
        return;
      }
    }

    // Prevent accidental double placement from rapid duplicate events
    const now = performance.now();
    if (now - lastWallPlaceTimeRef.current < 320) {
      return;
    }

    const anchor = worldToWallAnchor(e.point.x, e.point.z);
    const val = validateWallPlacement(
      gameState,
      anchor.row,
      anchor.col,
      wallOrientation,
      gameState.turn,
    );

    if (val.valid) {
      lastWallPlaceTimeRef.current = now;
      onWallPlace(anchor.row, anchor.col, wallOrientation);
      setHoveredWall(null);
      onPreviewWall?.(null);
    } else {
      setHoveredWall(anchor);
      onPreviewWall?.({ row: anchor.row, col: anchor.col, orientation: wallOrientation });
      onInvalidWallAttempt(val.reason);
    }
    invalidate();
  };

  // Pre-build 9x9 tile coordinates
  const cells = useMemo(() => {
    const arr: Array<{ row: number; col: number; x: number; z: number; light: boolean }> = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const [x, z] = cellToWorld(r, c);
        arr.push({ row: r, col: c, x, z, light: (r + c) % 2 === 0 });
      }
    }
    return arr;
  }, []);

  // Pre-build 8x8 wall anchor pins
  const anchors = useMemo(() => {
    const arr: Array<{ row: number; col: number; x: number; z: number }> = [];
    for (let r = 0; r < WALL_GRID_SIZE; r++) {
      for (let c = 0; c < WALL_GRID_SIZE; c++) {
        const [x, z] = wallAnchorToWorld(r, c);
        arr.push({ row: r, col: c, x, z });
      }
    }
    return arr;
  }, []);

  const totalFrameZ = FRAME_OUTER_SPAN + RACK_EXTENSION_Z * 2;

  return (
    <>
      <color attach="background" args={[palette.bg]} />
      <fog attach="fog" args={[palette.fog, 26, 62]} />

      <StudioEnvironment />

      {/* Warm/Cool Studio 3-point Lighting Rig (single shadow caster) */}
      <hemisphereLight args={['#c8d8f0', '#3d2c20', 0.85]} />
      <directionalLight
        position={[11, 17, 10]}
        intensity={1.65}
        color="#fff1db"
        castShadow={!isSoftwareGl}
        shadow-mapSize={isLowPower ? [512, 512] : [1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={4}
        shadow-camera-far={42}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-10, 8, -11]} intensity={0.62} color="#9cc2f5" />

      <CameraController
        isShowcaseMode={isShowcaseMode}
        cameraPreset={cameraPreset}
        activeTurn={gameState.turn}
        cameraResetNonce={cameraResetNonce}
        cameraLocked={cameraLocked}
        cameraZoomCommand={cameraZoomCommand}
        isSoftwareGl={isSoftwareGl}
        containerRef={containerRef}
      />
      <SoftwareRenderPacer
        isSoftwareGl={isSoftwareGl}
        active={isShowcaseMode || gameState.winner !== null}
      />

      {/* Ambient tabletop studio plinth surface */}
      <mesh position={[0, -0.78, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!isSoftwareGl}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color={palette.table} roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Main Board Outer Body */}
      <group>
        {/* Solid plinth base seated BELOW the recessed groove floor so dark wall slots stay crisp */}
        <mesh
          position={[0, -0.47, 0]}
          receiveShadow={!isSoftwareGl}
          castShadow={!isSoftwareGl}
          material={sharedMats.frame}
        >
          <boxGeometry args={[FRAME_OUTER_SPAN, 0.68, totalFrameZ]} />
        </mesh>

        {/* Recessed dark groove floor beneath tiles */}
        <mesh position={[0, GROOVE_FLOOR_Y - 0.02, 0]} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[GRID_SPAN + 0.14, 0.04, GRID_SPAN + 0.14]} />
          <meshStandardMaterial color={palette.groove} roughness={0.88} metalness={0.08} />
        </mesh>

        {/* Raised frame border lips (4 sides) */}
        {[
          {
            pos: [0, -0.02, -(HALF_GRID + FRAME_MARGIN / 2)] as [number, number, number],
            args: [FRAME_OUTER_SPAN, 0.14, FRAME_MARGIN] as [number, number, number],
          },
          {
            pos: [0, -0.02, HALF_GRID + FRAME_MARGIN / 2] as [number, number, number],
            args: [FRAME_OUTER_SPAN, 0.14, FRAME_MARGIN] as [number, number, number],
          },
          {
            pos: [-(HALF_GRID + FRAME_MARGIN / 2), -0.02, 0] as [number, number, number],
            args: [FRAME_MARGIN, 0.14, GRID_SPAN] as [number, number, number],
          },
          {
            pos: [HALF_GRID + FRAME_MARGIN / 2, -0.02, 0] as [number, number, number],
            args: [FRAME_MARGIN, 0.14, GRID_SPAN] as [number, number, number],
          },
        ].map((side, idx) => (
          <mesh
            key={idx}
            position={side.pos}
            receiveShadow={!isSoftwareGl}
            material={sharedMats.frame}
          >
            <boxGeometry args={side.args} />
          </mesh>
        ))}

        {/* Brushed brass perimeter inlay strips framing the 9x9 grid */}
        {[
          { pos: [0, 0.056, -(HALF_GRID + 0.08)], args: [GRID_SPAN + 0.24, 0.015, 0.055] },
          { pos: [0, 0.056, HALF_GRID + 0.08], args: [GRID_SPAN + 0.24, 0.015, 0.055] },
          { pos: [-(HALF_GRID + 0.08), 0.056, 0], args: [0.055, 0.015, GRID_SPAN + 0.16] },
          { pos: [HALF_GRID + 0.08, 0.056, 0], args: [0.055, 0.015, GRID_SPAN + 0.16] },
        ].map((strip, idx) => (
          <mesh
            key={idx}
            position={strip.pos as [number, number, number]}
            material={sharedMats.brass}
          >
            <boxGeometry args={strip.args as [number, number, number]} />
          </mesh>
        ))}

        {/* Goal edge glowing strips: Row 0 = Blue's goal (far), Row 8 = Red's goal (near) */}
        <mesh position={[0, 0.062, -(HALF_GRID + 0.38)]}>
          <boxGeometry args={[GRID_SPAN - 0.8, 0.025, 0.14]} />
          <meshStandardMaterial
            color={palette.blueGlow}
            emissive={palette.bluePawn}
            emissiveIntensity={0.55}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 0.062, HALF_GRID + 0.38]}>
          <boxGeometry args={[GRID_SPAN - 0.8, 0.025, 0.14]} />
          <meshStandardMaterial
            color={palette.redGlow}
            emissive={palette.redPawn}
            emissiveIntensity={0.55}
            roughness={0.25}
          />
        </mesh>

        {/* Brass corner studs */}
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sz], i) => (
          <mesh
            key={i}
            position={[
              sx * (FRAME_OUTER_SPAN / 2 - 0.34),
              -0.02,
              sz * (totalFrameZ / 2 - 0.32),
            ]}
            geometry={studGeom}
            material={sharedMats.brass}
          />
        ))}

        {/* Reserve wall racks (Blue near +Z, Red far -Z) */}
        {Array.from({ length: blueReserve }).map((_, i) => (
          <mesh
            key={`res-b-${i}`}
            geometry={reserveWallGeom}
            material={sharedMats.blueWall}
            position={reserveWallSlotPosition('blue', i)}
            castShadow={!isSoftwareGl}
            receiveShadow={!isSoftwareGl}
          />
        ))}
        {Array.from({ length: redReserve }).map((_, i) => (
          <mesh
            key={`res-r-${i}`}
            geometry={reserveWallGeom}
            material={sharedMats.redWall}
            position={reserveWallSlotPosition('red', i)}
            castShadow={!isSoftwareGl}
            receiveShadow={!isSoftwareGl}
          />
        ))}

        {/* 9x9 Playable Grid Tiles */}
        {cells.map((cell) => {
          const key = `${cell.row},${cell.col}`;
          const isLegal = legalKeySet.has(key);
          const isHovered =
            hoveredCell !== null &&
            hoveredCell.row === cell.row &&
            hoveredCell.col === cell.col;
          const isJumpTarget = isLegal && legalJumpKeySet.has(key);

          return (
            <group key={`${cell.row}-${cell.col}`} position={[cell.x, -0.08, cell.z]}>
              <mesh
                geometry={tileGeom}
                material={cell.light ? sharedMats.tileLight : sharedMats.tileDark}
                receiveShadow={!isSoftwareGl}
                onPointerDown={
                  interactive && !isShowcaseMode && inputMode === 'move'
                    ? (e) => {
                        tilePointerDownRef.current = {
                          x: e.nativeEvent.clientX,
                          y: e.nativeEvent.clientY,
                          active: true,
                        };
                      }
                    : undefined
                }
                onPointerOver={
                  interactive && !isShowcaseMode && inputMode === 'move' && isLegal
                    ? (e) => {
                        e.stopPropagation();
                        setHoveredCell({ row: cell.row, col: cell.col });
                        document.body.style.cursor = 'pointer';
                        invalidate();
                      }
                    : undefined
                }
                onPointerOut={
                  interactive && !isShowcaseMode && inputMode === 'move' && isLegal
                    ? () => {
                        setHoveredCell(null);
                        document.body.style.cursor = 'default';
                        invalidate();
                      }
                    : undefined
                }
                onClick={
                  interactive && !isShowcaseMode && inputMode === 'move'
                    ? (e) => {
                        e.stopPropagation();
                        // Guard against camera orbit drags (>10px) triggering pawn moves
                        if (tilePointerDownRef.current.active) {
                          const dist = Math.hypot(
                            e.nativeEvent.clientX - tilePointerDownRef.current.x,
                            e.nativeEvent.clientY - tilePointerDownRef.current.y,
                          );
                          tilePointerDownRef.current.active = false;
                          if (dist > 10) {
                            return;
                          }
                        }
                        // Short duplicate-tap cooldown
                        const now = performance.now();
                        if (now - lastPawnMoveTimeRef.current < 260) {
                          return;
                        }
                        if (isLegal) {
                          lastPawnMoveTimeRef.current = now;
                          document.body.style.cursor = 'default';
                          setHoveredCell(null);
                        }
                        onCellClick({ row: cell.row, col: cell.col });
                      }
                    : undefined
                }
              />

              {/* Legal move luminous indicator (shared geometries & materials) */}
              {isLegal && (
                <group position={[0, 0.092, 0]}>
                  <mesh
                    rotation={[-Math.PI / 2, 0, 0]}
                    geometry={legalRingGeom}
                    material={
                      isJumpTarget
                        ? isHovered
                          ? sharedMats.legalRingJumpHover
                          : sharedMats.legalRingJump
                        : gameState.turn === 'blue'
                          ? isHovered
                            ? sharedMats.legalRingBlueHover
                            : sharedMats.legalRingBlue
                          : isHovered
                            ? sharedMats.legalRingRedHover
                            : sharedMats.legalRingRed
                    }
                  />
                  <mesh
                    rotation={[-Math.PI / 2, 0, 0]}
                    geometry={isHovered ? legalDiscHoverGeom : legalDiscGeom}
                    material={
                      isJumpTarget
                        ? isHovered
                          ? sharedMats.legalDiscJumpHover
                          : sharedMats.legalDiscJump
                        : gameState.turn === 'blue'
                          ? isHovered
                            ? sharedMats.legalDiscBlueHover
                            : sharedMats.legalDiscBlue
                          : isHovered
                            ? sharedMats.legalDiscRedHover
                            : sharedMats.legalDiscRed
                    }
                  />
                </group>
              )}
            </group>
          );
        })}

        {/* 8x8 Groove intersection wall-slot sockets */}
        {anchors.map((a) => {
          const isHovered =
            isWallMode &&
            activeGhost !== null &&
            activeGhost.row === a.row &&
            activeGhost.col === a.col;
          return (
            <mesh
              key={`anc-${a.row}-${a.col}`}
              geometry={anchorGeom}
              material={isWallMode ? sharedMats.anchorWallMode : sharedMats.anchorIdle}
              position={[a.x, GROOVE_FLOOR_Y + 0.015, a.z]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={isHovered ? 1.75 : isWallMode ? 1.15 : 0.68}
            />
          );
        })}

        {/* Shortest path hint pips */}
        {shortestPath.slice(1).map((step, i) => {
          const [sx, sz] = cellToWorld(step.row, step.col);
          return (
            <mesh
              key={`hint-${i}`}
              position={[sx, 0.025, sz]}
              geometry={pathPipGeom}
              material={gameState.turn === 'blue' ? pathPipBlueMat : pathPipRedMat}
            />
          );
        })}

        {/* Smart Hint visual suggestion (strictly read-only indicator) */}
        {smartHint && !isShowcaseMode && (
          <group>
            {smartHint.action.type === 'move' ? (() => {
              const [hx, hz] = cellToWorld(smartHint.action.to.row, smartHint.action.to.col);
              return (
                <group position={[hx, 0.032, hz]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.28, 0.43, 28]} />
                    <meshBasicMaterial
                      color="#10b981"
                      transparent
                      opacity={0.95}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh position={[0, 0.14, 0]}>
                    <octahedronGeometry args={[0.14, 0]} />
                    <meshStandardMaterial
                      color="#34d399"
                      emissive="#10b981"
                      emissiveIntensity={0.85}
                      roughness={0.2}
                    />
                  </mesh>
                </group>
              );
            })() : (() => {
              const [wx, wz] = wallAnchorToWorld(smartHint.action.wall.row, smartHint.action.wall.col);
              return (
                <mesh
                  geometry={wallBodyGeom}
                  position={[wx, GROOVE_FLOOR_Y + WALL_HEIGHT / 2 + 0.12, wz]}
                  rotation={[0, wallRotationY(smartHint.action.wall.orientation), 0]}
                >
                  <meshStandardMaterial
                    color="#34d399"
                    emissive="#10b981"
                    emissiveIntensity={0.8}
                    transparent
                    opacity={0.72}
                  />
                </mesh>
              );
            })()}
            {/* Suggested resulting route pips */}
            {smartHint.path.slice(1).map((step, i) => {
              const [px, pz] = cellToWorld(step.row, step.col);
              return (
                <mesh
                  key={`sh-path-${i}`}
                  position={[px, 0.03, pz]}
                  geometry={smartHintPipGeom}
                  material={smartHintPipMat}
                />
              );
            })}
          </group>
        )}

        {/* Invisible raycast plane for smooth direct wall placement */}
        {isWallMode && (
          <mesh
            position={[0, 0.04, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerDown={handleWallPlaneDown}
            onPointerMove={handleWallPlaneMove}
            onPointerLeave={() => {
              pointerDownPosRef.current.active = false;
              setHoveredWall(null);
              invalidate();
            }}
            onClick={handleWallPlaneClick}
          >
            <planeGeometry args={[GRID_SPAN + 0.2, GRID_SPAN + 0.2]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        )}

        {/* Placed 3D walls */}
        {activeWalls.map((wall, idx) => (
          <PlacedWallMesh
            key={`w-${wall.row}-${wall.col}-${wall.orientation}-${idx}`}
            wall={wall}
            wallBodyGeom={wallBodyGeom}
            wallCapGeom={wallCapGeom}
            bodyMat={wall.owner === 'blue' ? sharedMats.blueWall : sharedMats.redWall}
            trimMat={
              !isShowcaseMode && idx === activeWalls.length - 1
                ? sharedMats.wallTrimLatest
                : sharedMats.wallTrim
            }
            isSoftwareGl={isSoftwareGl}
          />
        ))}

        {/* Ghost wall placement preview */}
        {isWallMode && activeGhost && (() => {
          const [gx, gz] = wallAnchorToWorld(activeGhost.row, activeGhost.col);
          const isValid = ghostValidation?.valid ?? false;
          return (
            <mesh
              geometry={wallBodyGeom}
              position={[gx, GROOVE_FLOOR_Y + WALL_HEIGHT / 2 + 0.08, gz]}
              rotation={[0, wallRotationY(activeGhost.orientation), 0]}
            >
              <meshStandardMaterial
                color={isValid ? '#22c55e' : '#ef4444'}
                emissive={isValid ? '#16a34a' : '#dc2626'}
                emissiveIntensity={0.5}
                transparent
                opacity={0.62}
                roughness={0.3}
              />
            </mesh>
          );
        })()}

        {/* Sculpted Blue & Red Pawns */}
        <PawnMesh
          player="blue"
          coord={activePositions.blue}
          isActiveTurn={!isShowcaseMode && gameState.winner === null && gameState.turn === 'blue'}
          isWinner={!isShowcaseMode && gameState.winner === 'blue'}
          palette={palette}
          shadowMap={textures.shadowDiscMap}
          isSoftwareGl={isSoftwareGl}
        />
        <PawnMesh
          player="red"
          coord={activePositions.red}
          isActiveTurn={!isShowcaseMode && gameState.winner === null && gameState.turn === 'red'}
          isWinner={!isShowcaseMode && gameState.winner === 'red'}
          palette={palette}
          shadowMap={textures.shadowDiscMap}
          isSoftwareGl={isSoftwareGl}
        />

        {/* Victory celebration confetti */}
        {!isShowcaseMode && gameState.winner !== null && (
          <VictoryConfetti
            winnerPos={gameState.positions[gameState.winner]}
            visible={true}
          />
        )}
      </group>
    </>
  );
}

export const GameBoard3D: React.FC<GameBoard3DProps> = (props) => {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const isLowPower = useMemo(() => detectLowPowerDevice(), []);
  const [contextLost, setContextLost] = useState(false);
  const glCleanupRef = useRef<(() => void) | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (glCleanupRef.current) {
        glCleanupRef.current();
        glCleanupRef.current = null;
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#161210] text-[#f5efe6] p-6 text-center">
        <div>
          <p className="font-display text-xl font-semibold mb-2">3D display paused</p>
          <p className="text-sm text-[#c7baa9] mb-4">
            WebGL graphics context was interrupted. Tap below to restore the board.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="px-5 py-2.5 rounded-lg bg-[#d4a652] text-[#161210] font-semibold text-sm cursor-pointer"
          >
            Restore Board
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full absolute inset-0 touch-none"
      data-testid="game-canvas-container"
    >
      <Canvas
        camera={{ fov: 36, near: 0.5, far: 120, position: [0, 11.4, 9.9] }}
        dpr={isSoftwareGl ? 1 : isLowPower ? [1, 1.5] : [1, 2]}
        shadows={!isSoftwareGl}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          if (glCleanupRef.current) {
            glCleanupRef.current();
          }
          const dom = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const handleRestored = () => {
            setContextLost(false);
          };
          dom.addEventListener('webglcontextlost', handleLost);
          dom.addEventListener('webglcontextrestored', handleRestored);
          glCleanupRef.current = () => {
            dom.removeEventListener('webglcontextlost', handleLost);
            dom.removeEventListener('webglcontextrestored', handleRestored);
          };
        }}
      >
        <MazeBoardScene
          {...props}
          isSoftwareGl={isSoftwareGl}
          isLowPower={isLowPower}
          containerRef={containerRef}
        />
      </Canvas>
    </div>
  );
};
