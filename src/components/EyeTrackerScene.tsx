import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Maximize2,
  Monitor,
  MousePointer2,
  MoveHorizontal,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Video,
} from 'lucide-react';
import {
  createDeviceWaveloBadgeTexture,
  createDynamicMonitorDrawer,
  createNotebookPageTexture,
  createOakDeskTexture,
  createSoftContactShadowTexture,
  createWavelotMugTexture,
  MONITOR_MODES,
  MonitorContentMode,
  ResolvedMonitorMode,
} from './eyeTrackerTextures';
import { createRealisticOperator } from './realisticOperator';
import { EyeTrackingLoader } from './EyeTrackingLoader';

export type CameraPresetId =
  | 'behind_user'
  | 'camera_chase'
  | 'camera_closeup'
  | 'overhead';
export type SceneModeId = 'calibration' | 'sweep' | 'cursor' | 'exploded';
export type FinishThemeId = 'wave' | 'orange' | 'ash' | 'obsidian' | 'teal';
export type BackdropThemeId = 'dawn' | 'gallery' | 'lab' | 'warm';
export type ReticleStyleId =
  | 'optical_ring'
  | 'mouse_cursor'
  | 'precision_dot'
  | 'heatmap_pulse';

export interface EyeTrackerSceneCopy {
  badge: string;
  hint: string;
  hideControls: string;
  showControls: string;
  modeLabel: string;
  modeCalibration: string;
  modeSweep: string;
  modeCursor: string;
  modeExploded: string;
  pauseLabel: string;
  resumeLabel: string;
  beamsLabel: string;
  cameraLabel: string;
  camBehindUser: string;
  camCameraChase: string;
  camCameraMacro: string;
  camOverhead: string;
  finishLabel: string;
  finishWave: string;
  finishOrange: string;
  finishAsh: string;
  finishObsidian: string;
  finishTeal: string;
  backdropLabel: string;
  backdropDawn: string;
  backdropGallery: string;
  backdropLab: string;
  backdropWarm: string;
  reticleLabel: string;
  reticleOptical: string;
  reticleCursor: string;
  reticleDot: string;
  reticlePulse: string;
  monitorsLabel: string;
  monitorAllRandom: string;
  monitorLeft: string;
  monitorCenter: string;
  monitorRight: string;
  feedCode: string;
  feedMath: string;
  feedEyeScan: string;
  feedVideo: string;
  feedDiagram: string;
  feedRandom: string;
  resetView: string;
  telemetryRail: string;
  telemetryAim: string;
  fallbackTitle: string;
  fallbackBody: string;
}

export interface RequestedCameraView {
  preset: CameraPresetId;
  mode?: SceneModeId;
  nonce: number;
}

interface EyeTrackerSceneProps {
  copy: EyeTrackerSceneCopy;
  loaderCopy: {
    title: string;
    subtitle: string;
  };
  requestedView?: RequestedCameraView | null;
}

interface CameraPresetDef {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetDef> = {
  behind_user: {
    pos: new THREE.Vector3(0.46, 0.84, 1.56),
    target: new THREE.Vector3(0.0, 0.42, -0.16),
  },
  camera_chase: {
    pos: new THREE.Vector3(0.0, 0.94, -0.52),
    target: new THREE.Vector3(0.0, 0.44, 0.78),
  },
  camera_closeup: {
    pos: new THREE.Vector3(0.24, 0.88, 0.18),
    target: new THREE.Vector3(0.0, 0.78, -0.17),
  },
  overhead: {
    pos: new THREE.Vector3(0.0, 2.38, 1.32),
    target: new THREE.Vector3(0.0, 0.3, 0.14),
  },
};

const FINISH_COLORS: Record<FinishThemeId, { hex: number; metalness: number }> = {
  wave: { hex: 0x1d5b8c, metalness: 0.68 },
  orange: { hex: 0xea580c, metalness: 0.58 },
  ash: { hex: 0xd0d8e2, metalness: 0.28 },
  obsidian: { hex: 0x1e293b, metalness: 0.72 },
  teal: { hex: 0x0f766e, metalness: 0.64 },
};

const BACKDROP_THEMES: Record<
  BackdropThemeId,
  { hex: number; dark: boolean }
> = {
  dawn: { hex: 0xedf1f5, dark: false },
  gallery: { hex: 0xf8fafc, dark: false },
  lab: { hex: 0x0b1623, dark: true },
  warm: { hex: 0xe8e2d8, dark: false },
};

// Reusable module-scope math helpers (zero per-frame GC allocation)
const _gazeTargetWorld = new THREE.Vector3();
const _leftPupilWorld = new THREE.Vector3();
const _rightPupilWorld = new THREE.Vector3();
const _eyeCenterWorld = new THREE.Vector3();
const _lensWorld = new THREE.Vector3();
const _localCamTarget = new THREE.Vector3();
const _localMonitorHit = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3().copy(CAMERA_PRESETS.behind_user.pos);
const _camGoalTarget = new THREE.Vector3().copy(
  CAMERA_PRESETS.behind_user.target
);
const _dummy = new THREE.Object3D();
const _targetFinishColor = new THREE.Color(FINISH_COLORS.wave.hex);
const _targetBackdropColor = new THREE.Color(BACKDROP_THEMES.dawn.hex);

export const EyeTrackerScene: React.FC<EyeTrackerSceneProps> = ({
  copy,
  loaderCopy,
  requestedView,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [controlsCollapsed, setControlsCollapsed] = useState(true);
  const [mode, setMode] = useState<SceneModeId>('calibration');
  const [activePreset, setActivePreset] =
    useState<CameraPresetId>('behind_user');
  const [finish, setFinish] = useState<FinishThemeId>('wave');
  const [backdrop, setBackdrop] = useState<BackdropThemeId>('dawn');
  const [reticleStyle, setReticleStyle] =
    useState<ReticleStyleId>('optical_ring');
  const [leftMonitorMode, setLeftMonitorMode] =
    useState<MonitorContentMode>('code');
  const [centerMonitorMode, setCenterMonitorMode] =
    useState<MonitorContentMode>('math');
  const [rightMonitorMode, setRightMonitorMode] =
    useState<MonitorContentMode>('eye_scan');
  const [isPaused, setIsPaused] = useState(false);
  const [showBeams, setShowBeams] = useState(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [glbProgress, setGlbProgress] = useState(8);
  const [glbLoaded, setGlbLoaded] = useState(false);

  const modeRef = useRef<SceneModeId>(mode);
  const activePresetRef = useRef<CameraPresetId>(activePreset);
  const finishRef = useRef<FinishThemeId>(finish);
  const backdropRef = useRef<BackdropThemeId>(backdrop);
  const reticleStyleRef = useRef<ReticleStyleId>(reticleStyle);
  const monitorModesRef = useRef<{
    left: MonitorContentMode;
    center: MonitorContentMode;
    right: MonitorContentMode;
  }>({
    left: leftMonitorMode,
    center: centerMonitorMode,
    right: rightMonitorMode,
  });
  const monitorsDirtyRef = useRef<boolean>(true);
  const pausedRef = useRef<boolean>(isPaused);
  const showBeamsRef = useRef<boolean>(showBeams);
  const transitionActiveRef = useRef<boolean>(false);
  const followPresetRef = useRef<boolean>(true);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    activePresetRef.current = activePreset;
  }, [activePreset]);

  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  useEffect(() => {
    backdropRef.current = backdrop;
  }, [backdrop]);

  useEffect(() => {
    reticleStyleRef.current = reticleStyle;
  }, [reticleStyle]);

  useEffect(() => {
    monitorModesRef.current = {
      left: leftMonitorMode,
      center: centerMonitorMode,
      right: rightMonitorMode,
    };
    monitorsDirtyRef.current = true;
  }, [leftMonitorMode, centerMonitorMode, rightMonitorMode]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    showBeamsRef.current = showBeams;
  }, [showBeams]);

  const triggerPreset = (preset: CameraPresetId) => {
    const def = CAMERA_PRESETS[preset];
    _camGoalPos.copy(def.pos);
    _camGoalTarget.copy(def.target);
    transitionActiveRef.current = true;
    followPresetRef.current = true;
    activePresetRef.current = preset;
    setActivePreset(preset);
  };

  useEffect(() => {
    if (!requestedView) return;
    if (requestedView.mode) {
      setMode(requestedView.mode);
    }
    triggerPreset(requestedView.preset);
  }, [requestedView]);

  const handleResetView = () => {
    setMode('calibration');
    setIsPaused(false);
    setShowBeams(true);
    setFinish('wave');
    setBackdrop('dawn');
    setReticleStyle('optical_ring');
    setLeftMonitorMode('code');
    setCenterMonitorMode('math');
    setRightMonitorMode('eye_scan');
    triggerPreset('behind_user');
  };

  const handleRandomizeAllMonitors = () => {
    setLeftMonitorMode('random');
    setCenterMonitorMode('random');
    setRightMonitorMode('random');
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0xedf1f5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.036);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.04, 48);
    camera.position.copy(CAMERA_PRESETS.behind_user.pos);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xf3f7fb, 0xc3cdd8, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ee, 1.48);
    keyLight.position.set(2.8, 4.2, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      const d = 1.95;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.015;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9bc4e8, 0.72);
    rimLight.position.set(-2.8, 2.2, -2.4);
    scene.add(rimLight);

    // Gentle monitor-side studio fill light so the seated operator's face & eyes stay crisp
    const faceFillLight = new THREE.DirectionalLight(0xf6f9fc, 0.92);
    faceFillLight.position.set(1.1, 1.65, -2.6);
    scene.add(faceFillLight);

    // Procedural textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createSoftContactShadowTexture();
    const oakTex = createOakDeskTexture();
    oakTex.anisotropy = maxAniso;
    const mugTex = createWavelotMugTexture();
    mugTex.anisotropy = maxAniso;
    const notebookTex = createNotebookPageTexture();
    notebookTex.anisotropy = maxAniso;
    const waveloBadgeTex = createDeviceWaveloBadgeTexture();
    waveloBadgeTex.anisotropy = maxAniso;

    const leftMonitorDrawer = createDynamicMonitorDrawer('NODE L-01');
    leftMonitorDrawer.texture.anisotropy = maxAniso;
    const centerMonitorDrawer = createDynamicMonitorDrawer('NODE C-02');
    centerMonitorDrawer.texture.anisotropy = maxAniso;
    const rightMonitorDrawer = createDynamicMonitorDrawer('NODE R-03');
    rightMonitorDrawer.texture.anisotropy = maxAniso;

    const leftScreenTex = leftMonitorDrawer.texture;
    const centerScreenTex = centerMonitorDrawer.texture;
    const rightScreenTex = rightMonitorDrawer.texture;

    // Shared PBR Materials
    const waveAccentMat = new THREE.MeshStandardMaterial({
      color: 0x1d5b8c,
      roughness: 0.36,
      metalness: 0.68,
    });

    const brushedAlumMat = new THREE.MeshStandardMaterial({
      color: 0xd5dde6,
      roughness: 0.28,
      metalness: 0.84,
    });

    const darkAnodizedMat = new THREE.MeshStandardMaterial({
      color: 0x16212d,
      roughness: 0.42,
      metalness: 0.62,
    });

    const matteObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x1e2833,
      roughness: 0.72,
      metalness: 0.14,
    });

    const steelRollerMat = new THREE.MeshStandardMaterial({
      color: 0xe6ecf2,
      roughness: 0.18,
      metalness: 0.94,
    });

    const deskOakMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.04,
    });

    const dawnCeramicMat = new THREE.MeshStandardMaterial({
      color: 0xf5f7fa,
      roughness: 0.58,
      metalness: 0.06,
    });

    // Coated anti-reflective optical lens glass (avoids costly 2nd full-scene transmission pass)
    const opticalGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbfe0fa,
      roughness: 0.04,
      metalness: 0.14,
      transparent: true,
      opacity: 0.36,
      ior: 1.52,
      clearcoat: 1.0,
      depthWrite: false,
    });

    // =========================================================================
    // 1. CORPORATE TECH-COMPLEX STUDIO ARCHITECTURE & DESK (y = 0 tabletop)
    // =========================================================================
    const workspaceGroup = new THREE.Group();
    scene.add(workspaceGroup);

    const architecturalFloorMat = new THREE.MeshStandardMaterial({
      color: 0xd9dfe6,
      roughness: 0.78,
      metalness: 0.04,
    });
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 12),
      architecturalFloorMat
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.set(0, -0.743, 0.2);
    studioFloor.receiveShadow = !isSoftwareGl;
    workspaceGroup.add(studioFloor);

    // Woven architectural area rug anchored cleanly beneath desk & operator chair
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0x3b4856,
      roughness: 0.94,
      metalness: 0.02,
    });
    const studioRug = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.005, 3.25),
      carpetMat
    );
    studioRug.position.set(0, -0.739, 0.24);
    studioRug.receiveShadow = !isSoftwareGl;
    workspaceGroup.add(studioRug);

    const floorShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    });
    const floorShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 3.2),
      floorShadowMat
    );
    floorShadow.rotation.x = -Math.PI / 2;
    floorShadow.position.set(0, -0.735, 0.18);
    workspaceGroup.add(floorShadow);

    // Rear Architectural Concrete + Vertical Oak Slat Acoustic Wall (z = -2.25)
    const plasterWallMat = new THREE.MeshStandardMaterial({
      color: 0xe2e7ee,
      roughness: 0.86,
      metalness: 0.02,
    });
    const rearWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 3.4, 0.12),
      plasterWallMat
    );
    rearWall.position.set(0, 0.96, -2.31);
    rearWall.receiveShadow = !isSoftwareGl;
    workspaceGroup.add(rearWall);

    // Acoustic dark felt backing behind slats + Instanced Oak Slats
    const slatBackingMat = new THREE.MeshStandardMaterial({
      color: 0x1e2935,
      roughness: 0.9,
      metalness: 0.05,
    });
    const slatBacking = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 3.15),
      slatBackingMat
    );
    slatBacking.position.set(0, 0.86, -2.24);
    workspaceGroup.add(slatBacking);

    const slatCount = 44;
    const oakSlatGeo = new THREE.BoxGeometry(0.055, 3.12, 0.036);
    const oakSlats = new THREE.InstancedMesh(
      oakSlatGeo,
      deskOakMat,
      slatCount
    );
    for (let i = 0; i < slatCount; i++) {
      const sx = -2.95 + (i / (slatCount - 1)) * 5.9;
      _dummy.position.set(sx, 0.86, -2.215);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      oakSlats.setMatrixAt(i, _dummy.matrix);
    }
    oakSlats.computeBoundingSphere();
    workspaceGroup.add(oakSlats);

    // Architectural upper cove beam & subtle warm indirect light strip
    const soffitBeam = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.22, 0.56),
      darkAnodizedMat
    );
    soffitBeam.position.set(0, 2.55, -2.02);
    workspaceGroup.add(soffitBeam);

    const coveLightMat = new THREE.MeshStandardMaterial({
      color: 0xfff3de,
      emissive: new THREE.Color(0xffdca8),
      emissiveIntensity: 0.62,
      roughness: 0.3,
    });
    const coveStrip = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.018, 0.04),
      coveLightMat
    );
    coveStrip.position.set(0, 2.43, -2.14);
    workspaceGroup.add(coveStrip);

    // Acoustic diptych artwork frames mounted cleanly on slatted feature wall
    const frameArtworkData: Array<{ x: number; accent: number }> = [
      { x: -1.05, accent: 0x1d5b8c },
      { x: 1.05, accent: 0x2b71a8 },
    ];
    frameArtworkData.forEach(({ x, accent }) => {
      const artFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 1.06, 0.03),
        darkAnodizedMat
      );
      artFrame.position.set(x, 1.24, -2.18);
      workspaceGroup.add(artFrame);

      const artMat = new THREE.MeshStandardMaterial({
        color: 0xf4f7fa,
        roughness: 0.8,
      });
      const artMatte = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.96),
        artMat
      );
      artMatte.position.set(x, 1.24, -2.162);
      workspaceGroup.add(artMatte);

      const artColorMat = new THREE.MeshStandardMaterial({
        color: accent,
        roughness: 0.52,
        metalness: 0.12,
      });
      const artPlate = new THREE.Mesh(
        new THREE.CircleGeometry(0.22, 36),
        artColorMat
      );
      artPlate.position.set(x, 1.26, -2.159);
      workspaceGroup.add(artPlate);
    });

    // Left Corporate Glass Corridor Partition Wall (x = -3.35)
    const leftWallGroup = new THREE.Group();
    leftWallGroup.position.set(-3.35, 0, 0.15);
    workspaceGroup.add(leftWallGroup);

    const trackGeoH = new THREE.BoxGeometry(0.06, 0.055, 5.2);
    const floorTrack = new THREE.Mesh(trackGeoH, darkAnodizedMat);
    floorTrack.position.set(0, -0.715, 0);
    const topTrack = new THREE.Mesh(trackGeoH, darkAnodizedMat);
    topTrack.position.set(0, 2.48, 0);
    leftWallGroup.add(floorTrack, topTrack);

    const mullionGeo = new THREE.BoxGeometry(0.05, 3.2, 0.05);
    [-2.4, -0.8, 0.8, 2.4].forEach((mz) => {
      const post = new THREE.Mesh(mullionGeo, darkAnodizedMat);
      post.position.set(0, 0.88, mz);
      leftWallGroup.add(post);
    });

    const partitionGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbe0f2,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.24,
      ior: 1.5,
      clearcoat: 0.9,
      depthWrite: false,
    });
    const glassPartitionPane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 3.12),
      partitionGlassMat
    );
    glassPartitionPane.rotation.y = Math.PI / 2;
    glassPartitionPane.position.set(0, 0.88, 0);
    leftWallGroup.add(glassPartitionPane);

    // Subtle corridor depth beyond glass partition
    const corridorWall = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 3.4),
      plasterWallMat
    );
    corridorWall.rotation.y = Math.PI / 2;
    corridorWall.position.set(-1.15, 0.96, 0);
    leftWallGroup.add(corridorWall);

    // Low credenza cabinet on left side (-2.55, -0.74, -1.1)
    const credenza = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.62, 1.32),
      deskOakMat
    );
    credenza.position.set(-2.62, -0.43, -0.85);
    credenza.castShadow = !isSoftwareGl;
    credenza.receiveShadow = !isSoftwareGl;
    workspaceGroup.add(credenza);

    const credenzaTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.025, 1.34),
      matteObsidianMat
    );
    credenzaTop.position.set(-2.62, -0.108, -0.85);
    workspaceGroup.add(credenzaTop);

    // Right Corporate Library & Hardware Lab Shelving Unit (x = +3.12)
    const shelfUnitGroup = new THREE.Group();
    shelfUnitGroup.position.set(3.12, 0, -0.58);
    workspaceGroup.add(shelfUnitGroup);

    const rightBackWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 3.4, 5.4),
      plasterWallMat
    );
    rightBackWall.position.set(0.28, 0.96, 0.72);
    rightBackWall.receiveShadow = !isSoftwareGl;
    shelfUnitGroup.add(rightBackWall);

    // Shelving steel uprights & 4 oak planks
    [-1.12, 0, 1.12].forEach((sz) => {
      const uFront = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 2.38, 0.032),
        darkAnodizedMat
      );
      uFront.position.set(-0.2, 0.45, sz);
      const uRear = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 2.38, 0.032),
        darkAnodizedMat
      );
      uRear.position.set(0.18, 0.45, sz);
      shelfUnitGroup.add(uFront, uRear);
    });

    const shelfHeights = [-0.24, 0.34, 0.92, 1.5];
    shelfHeights.forEach((sy) => {
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.03, 2.32),
        deskOakMat
      );
      plank.position.set(0, sy, 0);
      plank.castShadow = !isSoftwareGl;
      plank.receiveShadow = !isSoftwareGl;
      shelfUnitGroup.add(plank);
    });

    // Instanced technical library books across shelves
    const bookGeo = new THREE.BoxGeometry(0.18, 0.24, 0.036);
    const bookMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.04,
    });
    const shelfBooks = new THREE.InstancedMesh(bookGeo, bookMat, 28);
    const bookPalette = [
      new THREE.Color(0x1d5b8c),
      new THREE.Color(0x2d3a49),
      new THREE.Color(0xcfd8e3),
      new THREE.Color(0x475569),
      new THREE.Color(0xd97706),
    ];
    let bIdx = 0;
    [0.34, 0.92].forEach((sy, rowIdx) => {
      for (let b = 0; b < 14; b++) {
        const zPos = -0.96 + b * 0.048 + rowIdx * 0.34;
        const hScale = 0.85 + ((b * 7) % 5) * 0.08;
        _dummy.position.set(-0.02, sy + 0.015 + 0.12 * hScale, zPos);
        _dummy.rotation.set(0, 0, b === 13 ? 0.14 : 0);
        _dummy.scale.set(1, hScale, 1);
        _dummy.updateMatrix();
        shelfBooks.setMatrixAt(bIdx, _dummy.matrix);
        shelfBooks.setColorAt(
          bIdx,
          bookPalette[(b + rowIdx * 2) % bookPalette.length]
        );
        bIdx++;
      }
    });
    shelfBooks.instanceMatrix.needsUpdate = true;
    if (shelfBooks.instanceColor) shelfBooks.instanceColor.needsUpdate = true;
    shelfBooks.computeBoundingSphere();
    shelfUnitGroup.add(shelfBooks);

    // Archive storage boxes & optic sample cylinders on bottom/top shelves
    [-0.24, 1.5].forEach((sy, rIdx) => {
      [-0.68, 0.45].forEach((bz, cIdx) => {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.21, 0.38),
          cIdx === 0 && rIdx === 1 ? waveAccentMat : matteObsidianMat
        );
        box.position.set(-0.01, sy + 0.12, bz);
        shelfUnitGroup.add(box);
      });
    });

    // Biophilic Corporate Indoor Planters (Grounded flush at floor y = -0.74)
    const ceramicPotMat = new THREE.MeshStandardMaterial({
      color: 0xeef2f6,
      roughness: 0.48,
      metalness: 0.04,
    });
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0x261d17,
      roughness: 0.96,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.54,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const potProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.14, 0),
      new THREE.Vector2(0.19, 0.36),
      new THREE.Vector2(0.18, 0.4),
      new THREE.Vector2(0.16, 0.4),
      new THREE.Vector2(0.15, 0.34),
      new THREE.Vector2(0, 0.34),
    ];
    const potGeo = new THREE.LatheGeometry(potProfile, 24);
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.09, 0.14, 0.055, 0.34);
    leafShape.quadraticCurveTo(0, 0.42, -0.055, 0.34);
    leafShape.quadraticCurveTo(-0.09, 0.14, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(leafShape);

    const buildFloorPlant = (px: number, pz: number, seedOffset: number) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(px, -0.74, pz);
      workspaceGroup.add(pGroup);

      const pot = new THREE.Mesh(potGeo, ceramicPotMat);
      pot.castShadow = !isSoftwareGl;
      pot.receiveShadow = !isSoftwareGl;
      pGroup.add(pot);

      const soil = new THREE.Mesh(new THREE.CircleGeometry(0.155, 20), soilMat);
      soil.rotation.x = -Math.PI / 2;
      soil.position.y = 0.345;
      pGroup.add(soil);

      const leafCount = 16;
      const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
      const leafTones = [
        new THREE.Color(0x2d6a4f),
        new THREE.Color(0x40916c),
        new THREE.Color(0x1b4332),
      ];
      for (let i = 0; i < leafCount; i++) {
        const theta = (i / leafCount) * Math.PI * 2 + seedOffset;
        const tilt = 0.38 + (i % 3) * 0.22;
        const sc = 0.85 + (i % 4) * 0.12;
        _dummy.position.set(
          Math.cos(theta) * 0.04,
          0.35 + (i % 3) * 0.09,
          Math.sin(theta) * 0.04
        );
        _dummy.rotation.set(tilt, -theta + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.08);
        _dummy.scale.set(sc, sc, sc);
        _dummy.updateMatrix();
        leaves.setMatrixAt(i, _dummy.matrix);
        leaves.setColorAt(i, leafTones[(i + seedOffset) % leafTones.length]);
      }
      leaves.instanceMatrix.needsUpdate = true;
      if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
      leaves.computeBoundingSphere();
      pGroup.add(leaves);
    };

    buildFloorPlant(-2.12, -1.25, 1);
    buildFloorPlant(2.08, -1.32, 3);

    // High Open Corporate Acoustic Ceiling Baffles behind overhead camera zone (z < -0.9, y = 2.65)
    const baffleGeo = new THREE.BoxGeometry(6.8, 0.16, 0.035);
    [-1.85, -1.45, -1.05].forEach((bz) => {
      const baffle = new THREE.Mesh(baffleGeo, deskOakMat);
      baffle.position.set(0, 2.62, bz);
      workspaceGroup.add(baffle);
    });

    // Desk tabletop (y = 0 is top surface)
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.96, 0.045, 1.18),
      deskOakMat
    );
    deskTop.position.set(0, -0.0225, 0.06);
    deskTop.receiveShadow = !isSoftwareGl;
    deskTop.castShadow = !isSoftwareGl;
    workspaceGroup.add(deskTop);

    // Desk steel frame legs reaching floor y = -0.74
    const legGeo = new THREE.BoxGeometry(0.05, 0.7, 0.05);
    (
      [
        [-1.36, -0.46],
        [1.36, -0.46],
        [-1.36, 0.56],
        [1.36, 0.56],
      ] as [number, number][]
    ).forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, dawnCeramicMat);
      leg.position.set(lx, -0.39, lz);
      leg.castShadow = !isSoftwareGl;
      workspaceGroup.add(leg);
    });

    // Architectural Articulated Desk Task Lamp on left rear corner (-1.22, 0, -0.08)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-1.22, 0, -0.08);
    lampGroup.rotation.y = 0.52;
    workspaceGroup.add(lampGroup);

    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.082, 0.014, 24),
      darkAnodizedMat
    );
    lampBase.position.y = 0.007;
    lampBase.castShadow = !isSoftwareGl;
    const lampStemLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.01, 0.28, 12),
      darkAnodizedMat
    );
    lampStemLower.position.set(-0.02, 0.145, 0);
    lampStemLower.rotation.z = 0.16;
    const lampStemUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.008, 0.26, 12),
      brushedAlumMat
    );
    lampStemUpper.position.set(0.03, 0.34, 0);
    lampStemUpper.rotation.z = -0.58;
    const lampShade = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.016, 0.048),
      darkAnodizedMat
    );
    lampShade.position.set(0.14, 0.415, 0);
    const lampDiffuser = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.036),
      coveLightMat
    );
    lampDiffuser.rotation.x = Math.PI / 2;
    lampDiffuser.position.set(0.14, 0.406, 0);
    lampGroup.add(lampBase, lampStemLower, lampStemUpper, lampShade, lampDiffuser);

    // Compact ceramic succulent planter on right rear desk corner (1.18, 0, -0.06)
    const deskPlanter = new THREE.Group();
    deskPlanter.position.set(1.18, 0, -0.06);
    workspaceGroup.add(deskPlanter);
    const smallPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.038, 0.072, 20),
      ceramicPotMat
    );
    smallPot.position.y = 0.036;
    smallPot.castShadow = !isSoftwareGl;
    const smallSoil = new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), soilMat);
    smallSoil.rotation.x = -Math.PI / 2;
    smallSoil.position.y = 0.073;
    const succulentMat = new THREE.MeshStandardMaterial({
      color: 0x3b7a57,
      roughness: 0.58,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(0.016, 0.056, 8),
        succulentMat
      );
      frond.position.set(Math.cos(a) * 0.018, 0.088, Math.sin(a) * 0.018);
      frond.rotation.z = -Math.cos(a) * 0.45;
      frond.rotation.x = Math.sin(a) * 0.45;
      deskPlanter.add(frond);
    }
    deskPlanter.add(smallPot, smallSoil);

    // Matte Workstation Tower under right side of desk (grounded at y = -0.74)
    const pcGroup = new THREE.Group();
    pcGroup.position.set(1.12, -0.74, -0.08);
    workspaceGroup.add(pcGroup);
    const pcChassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.46, 0.44),
      matteObsidianMat
    );
    pcChassis.position.y = 0.23;
    pcChassis.castShadow = !isSoftwareGl;
    pcChassis.receiveShadow = !isSoftwareGl;
    const pcFrontStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.36, 0.008),
      waveAccentMat
    );
    pcFrontStripe.position.set(-0.08, 0.23, 0.222);
    pcGroup.add(pcChassis, pcFrontStripe);

    // =========================================================================
    // 1B. REALISTIC DESK MAT, MECHANICAL KEYBOARD, SCULPTED MOUSE, WAVELOT MUG,
    //     HARDCOVER RESEARCH NOTEBOOK & MACHINED PEN
    // =========================================================================
    // Charcoal wool-felt desk mat under keyboard & mouse
    const feltMat = new THREE.MeshStandardMaterial({
      color: 0x202934,
      roughness: 0.92,
      metalness: 0.02,
    });
    const deskPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.003, 0.34),
      feltMat
    );
    deskPad.position.set(0.06, 0.0015, 0.43);
    deskPad.receiveShadow = !isSoftwareGl;
    workspaceGroup.add(deskPad);

    // 4K Mechanical Low-Profile Keyboard at (-0.09, 0.003, 0.43)
    const keyboardGroup = new THREE.Group();
    keyboardGroup.position.set(-0.09, 0.003, 0.43);
    workspaceGroup.add(keyboardGroup);

    // Angled anodized aluminum wedge chassis
    const kbSideProfile = new THREE.Shape();
    kbSideProfile.moveTo(-0.072, 0);
    kbSideProfile.lineTo(0.072, 0);
    kbSideProfile.lineTo(0.072, 0.011);
    kbSideProfile.lineTo(-0.064, 0.02);
    kbSideProfile.lineTo(-0.072, 0.017);
    kbSideProfile.closePath();

    const kbChassisGeo = new THREE.ExtrudeGeometry(kbSideProfile, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
    kbChassisGeo.rotateY(Math.PI / 2);
    kbChassisGeo.center();
    const kbChassis = new THREE.Mesh(kbChassisGeo, darkAnodizedMat);
    kbChassis.position.set(0, 0.01, 0);
    kbChassis.castShadow = !isSoftwareGl;
    kbChassis.receiveShadow = !isSoftwareGl;
    keyboardGroup.add(kbChassis);

    // Brushed aluminum keyboard switch plate
    const kbPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.365, 0.003, 0.128),
      brushedAlumMat
    );
    kbPlate.position.set(0, 0.016, 0);
    kbPlate.rotation.x = 0.06;
    keyboardGroup.add(kbPlate);

    // 60 Sculpted matte keycaps + Wave Blue Escape & Enter keys
    const keycapGeo = new THREE.BoxGeometry(0.0195, 0.007, 0.0195);
    const keycaps = new THREE.InstancedMesh(keycapGeo, dawnCeramicMat, 58);
    let keyIdx = 0;
    for (let row = 0; row < 5; row++) {
      const zOff = -0.046 + row * 0.023;
      const yOff = 0.022 - row * 0.0014;
      const cols = row === 4 ? 10 : 13;
      for (let col = 0; col < cols; col++) {
        // Leave center spacebar gap on bottom row & esc/enter slots
        if (row === 0 && col === 0) continue;
        if (row === 2 && col === 12) continue;
        if (row === 4 && col >= 3 && col <= 6) continue;
        if (keyIdx >= 58) break;
        const xOff = -0.162 + col * 0.0265 + (row === 1 ? 0.005 : 0);
        _dummy.position.set(xOff, yOff, zOff);
        _dummy.rotation.set(0.06, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        keycaps.setMatrixAt(keyIdx++, _dummy.matrix);
      }
    }
    keycaps.count = keyIdx;
    keycaps.instanceMatrix.needsUpdate = true;
    keycaps.computeBoundingSphere();
    keyboardGroup.add(keycaps);

    // Wave Blue Escape key, Enter key, and Spacebar
    const escKey = new THREE.Mesh(keycapGeo, waveAccentMat);
    escKey.position.set(-0.162, 0.022, -0.046);
    escKey.rotation.x = 0.06;
    keyboardGroup.add(escKey);

    const enterKey = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.007, 0.0195),
      waveAccentMat
    );
    enterKey.position.set(0.148, 0.0192, 0.0);
    enterKey.rotation.x = 0.06;
    keyboardGroup.add(enterKey);

    const spacebar = new THREE.Mesh(
      new THREE.BoxGeometry(0.118, 0.007, 0.02),
      dawnCeramicMat
    );
    spacebar.position.set(-0.014, 0.0165, 0.046);
    spacebar.rotation.x = 0.06;
    keyboardGroup.add(spacebar);

    // Braided USB-C keyboard cable routing cleanly toward rear
    const kbCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.012, -0.072),
      new THREE.Vector3(0, 0.006, -0.18),
      new THREE.Vector3(-0.05, 0.004, -0.34),
      new THREE.Vector3(-0.08, 0.003, -0.56),
    ]);
    const kbCable = new THREE.Mesh(
      new THREE.TubeGeometry(kbCableCurve, 20, 0.0026, 8, false),
      matteObsidianMat
    );
    keyboardGroup.add(kbCable);

    // 4K Sculpted Ergonomic Optical Mouse at (0.28, 0.003, 0.43)
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.28, 0.003, 0.43);
    workspaceGroup.add(mouseGroup);

    const mouseBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.034, 0.01, 28),
      matteObsidianMat
    );
    mouseBase.scale.set(0.92, 1, 1.62);
    mouseBase.position.set(0, 0.005, 0);
    mouseBase.castShadow = !isSoftwareGl;
    mouseGroup.add(mouseBase);

    const mouseShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.033, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
      darkAnodizedMat
    );
    mouseShell.scale.set(0.9, 0.78, 1.62);
    mouseShell.position.set(0, 0.009, 0.002);
    mouseShell.castShadow = !isSoftwareGl;
    mouseGroup.add(mouseShell);

    const mouseWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0065, 0.005, 18),
      steelRollerMat
    );
    mouseWheel.rotation.z = Math.PI / 2;
    mouseWheel.position.set(0, 0.029, -0.025);
    mouseGroup.add(mouseWheel);

    const mouseDpiStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.0035, 0.002, 0.014),
      waveAccentMat
    );
    mouseDpiStrip.position.set(0, 0.0335, -0.006);
    mouseGroup.add(mouseDpiStrip);

    // WaveloT / WaVELO Branded Glossy Ceramic Mug at (-0.56, 0, 0.41)
    const mugGroup = new THREE.Group();
    mugGroup.position.set(-0.56, 0, 0.41);
    mugGroup.rotation.y = 0.42;
    workspaceGroup.add(mugGroup);

    const mugProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.038, 0.0),
      new THREE.Vector2(0.041, 0.006),
      new THREE.Vector2(0.043, 0.095),
      new THREE.Vector2(0.0425, 0.101),
      new THREE.Vector2(0.038, 0.101),
      new THREE.Vector2(0.037, 0.012),
      new THREE.Vector2(0.0, 0.012),
    ];
    const mugBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xf5f7fa,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    });
    const mugVessel = new THREE.Mesh(
      new THREE.LatheGeometry(mugProfile, 48),
      mugBodyMat
    );
    mugVessel.castShadow = !isSoftwareGl;
    mugVessel.receiveShadow = !isSoftwareGl;
    mugGroup.add(mugVessel);

    // Cylindrical WaveloT branded artwork sleeve wrapped flush around outer mug wall
    const mugWrapMat = new THREE.MeshPhysicalMaterial({
      map: mugTex,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    });
    const mugSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0432, 0.0414, 0.088, 48, 1, true),
      mugWrapMat
    );
    mugSleeve.position.set(0, 0.052, 0);
    mugGroup.add(mugSleeve);

    // Sculpted C-handle
    const mugHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.041, 0.078, 0),
      new THREE.Vector3(-0.068, 0.075, 0),
      new THREE.Vector3(-0.071, 0.049, 0),
      new THREE.Vector3(-0.064, 0.024, 0),
      new THREE.Vector3(-0.04, 0.022, 0),
    ]);
    const mugHandle = new THREE.Mesh(
      new THREE.TubeGeometry(mugHandleCurve, 24, 0.0055, 14, false),
      mugBodyMat
    );
    mugHandle.castShadow = !isSoftwareGl;
    mugGroup.add(mugHandle);

    // Rich dark espresso/coffee surface inside mug
    const coffeeMat = new THREE.MeshPhysicalMaterial({
      color: 0x24150d,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
    });
    const coffeeTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.0368, 36),
      coffeeMat
    );
    coffeeTop.rotation.x = -Math.PI / 2;
    coffeeTop.position.set(0, 0.082, 0);
    mugGroup.add(coffeeTop);

    // Hardcover Research Notebook & Machined Pen at (0.56, 0, 0.44)
    const notebookGroup = new THREE.Group();
    notebookGroup.position.set(0.56, 0, 0.44);
    notebookGroup.rotation.y = -0.22;
    workspaceGroup.add(notebookGroup);

    const nbCover = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.005, 0.27),
      waveAccentMat
    );
    nbCover.position.set(0, 0.0025, 0);
    nbCover.castShadow = !isSoftwareGl;
    nbCover.receiveShadow = !isSoftwareGl;
    notebookGroup.add(nbCover);

    const nbSpine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.27, 16),
      darkAnodizedMat
    );
    nbSpine.rotation.x = Math.PI / 2;
    nbSpine.position.set(-0.098, 0.01, 0);
    notebookGroup.add(nbSpine);

    const nbPagesMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e6,
      roughness: 0.85,
      metalness: 0.0,
    });
    const nbPages = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.014, 0.258),
      nbPagesMat
    );
    nbPages.position.set(0.002, 0.012, 0);
    nbPages.castShadow = !isSoftwareGl;
    nbPages.receiveShadow = !isSoftwareGl;
    notebookGroup.add(nbPages);

    const nbTopPageMat = new THREE.MeshStandardMaterial({
      map: notebookTex,
      roughness: 0.82,
      metalness: 0.0,
    });
    const nbTopPage = new THREE.Mesh(
      new THREE.PlaneGeometry(0.188, 0.256),
      nbTopPageMat
    );
    nbTopPage.rotation.x = -Math.PI / 2;
    nbTopPage.position.set(0.002, 0.0193, 0);
    nbTopPage.receiveShadow = !isSoftwareGl;
    notebookGroup.add(nbTopPage);

    // Woven Wave Blue bookmark ribbon
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.001, 0.045),
      waveAccentMat
    );
    ribbon.position.set(0.036, 0.001, 0.145);
    ribbon.rotation.y = 0.16;
    notebookGroup.add(ribbon);

    // Precision machined pen resting diagonally across notebook
    const penGroup = new THREE.Group();
    penGroup.position.set(0.045, 0.025, -0.02);
    penGroup.rotation.set(0, 0.44, Math.PI / 2);
    notebookGroup.add(penGroup);

    const penProfile = [
      new THREE.Vector2(0.0, -0.072),
      new THREE.Vector2(0.0012, -0.07),
      new THREE.Vector2(0.0048, -0.052),
      new THREE.Vector2(0.0052, 0.056),
      new THREE.Vector2(0.0042, 0.068),
      new THREE.Vector2(0.0, 0.068),
    ];
    const penBarrel = new THREE.Mesh(
      new THREE.LatheGeometry(penProfile, 20),
      waveAccentMat
    );
    penBarrel.castShadow = !isSoftwareGl;
    penGroup.add(penBarrel);

    const penTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.0046, 0.018, 16),
      steelRollerMat
    );
    penTip.position.set(0, -0.062, 0);
    penTip.rotation.x = Math.PI;
    penGroup.add(penTip);

    const penClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.002, 0.04, 0.0025),
      steelRollerMat
    );
    penClip.position.set(0.006, 0.036, 0);
    penGroup.add(penClip);

    // =========================================================================
    // 2. TRIPLE-MONITOR ARRAY (Ergonomic arc, live synchronized gaze circle)
    // =========================================================================
    const monitorsGroup = new THREE.Group();
    workspaceGroup.add(monitorsGroup);

    const MONITOR_W = 0.84;
    const MONITOR_H = 0.47;
    const MONITOR_CENTER_Y = 0.37;

    const createMonitor = (
      x: number,
      z: number,
      rotY: number,
      screenTex: THREE.Texture
    ) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(x, 0, z);
      mGroup.rotation.y = rotY;

      const baseFoot = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.012, 0.18),
        darkAnodizedMat
      );
      baseFoot.position.set(0, 0.006, 0);
      baseFoot.receiveShadow = !isSoftwareGl;
      mGroup.add(baseFoot);

      const neck = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.32, 0.03),
        darkAnodizedMat
      );
      neck.position.set(0, 0.165, -0.045);
      mGroup.add(neck);

      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(MONITOR_W + 0.035, MONITOR_H + 0.035, 0.024),
        matteObsidianMat
      );
      chassis.position.set(0, MONITOR_CENTER_Y, 0);
      chassis.castShadow = !isSoftwareGl;
      mGroup.add(chassis);

      const screenMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.34,
        roughness: 0.24,
        metalness: 0.04,
      });
      const screenPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(MONITOR_W, MONITOR_H),
        screenMat
      );
      screenPlane.position.set(0, MONITOR_CENTER_Y, 0.014);
      mGroup.add(screenPlane);

      return { group: mGroup, screenMat };
    };

    const leftMonitorObj = createMonitor(-0.92, -0.22, 0.28, leftScreenTex);
    const centerMonitorObj = createMonitor(0.0, -0.35, 0.0, centerScreenTex);
    const rightMonitorObj = createMonitor(0.92, -0.22, -0.28, rightScreenTex);
    const leftMonitor = leftMonitorObj.group;
    const centerMonitor = centerMonitorObj.group;
    const rightMonitor = rightMonitorObj.group;
    monitorsGroup.add(leftMonitor, centerMonitor, rightMonitor);

    // Zero-overhead 60fps 3D Synchronized Gaze Reticle Overlay (4 selectable styles)
    const reticleGroup = new THREE.Group();
    scene.add(reticleGroup);

    // Style 1: Optical Ring + Crosshair (Default)
    const reticleOpticalGroup = new THREE.Group();
    reticleGroup.add(reticleOpticalGroup);

    const reticleHaloMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      color: 0x5bb0f0,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const reticleHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.11),
      reticleHaloMat
    );
    reticleHalo.position.z = -0.0005;
    reticleOpticalGroup.add(reticleHalo);

    const reticleOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.025, 0.029, 36),
      new THREE.MeshBasicMaterial({
        color: 0x6ec4ff,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      })
    );
    reticleOpticalGroup.add(reticleOuter);

    const reticleInner = new THREE.Mesh(
      new THREE.RingGeometry(0.011, 0.0135, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf6f7f9,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    reticleOpticalGroup.add(reticleInner);

    const reticleDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.0042, 20),
      new THREE.MeshBasicMaterial({
        color: 0x5bb0f0,
        depthWrite: false,
      })
    );
    reticleOpticalGroup.add(reticleDot);

    const crossMat = new THREE.MeshBasicMaterial({
      color: 0xf6f7f9,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const crossH = new THREE.Mesh(
      new THREE.PlaneGeometry(0.072, 0.0018),
      crossMat
    );
    const crossV = new THREE.Mesh(
      new THREE.PlaneGeometry(0.0018, 0.072),
      crossMat
    );
    reticleOpticalGroup.add(crossH, crossV);

    // Style 2: 3D Mouse Cursor Arrow Pointer
    const reticleCursorGroup = new THREE.Group();
    reticleCursorGroup.visible = false;
    reticleGroup.add(reticleCursorGroup);

    const cursorShape = new THREE.Shape();
    cursorShape.moveTo(0, 0);
    cursorShape.lineTo(0, -0.044);
    cursorShape.lineTo(0.0115, -0.032);
    cursorShape.lineTo(0.0195, -0.05);
    cursorShape.lineTo(0.0255, -0.047);
    cursorShape.lineTo(0.0175, -0.029);
    cursorShape.lineTo(0.032, -0.028);
    cursorShape.closePath();

    const cursorOutlineGeo = new THREE.ShapeGeometry(cursorShape);
    const cursorOutlineMesh = new THREE.Mesh(
      cursorOutlineGeo,
      new THREE.MeshBasicMaterial({
        color: 0x0f2338,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cursorOutlineMesh.scale.setScalar(1.16);
    cursorOutlineMesh.position.set(-0.002, 0.002, 0);
    reticleCursorGroup.add(cursorOutlineMesh);

    const cursorFillMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(cursorShape),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cursorFillMesh.position.set(0, 0, 0.0015);
    reticleCursorGroup.add(cursorFillMesh);

    const cursorTipHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.009, 0.013, 24),
      new THREE.MeshBasicMaterial({
        color: 0x6ec4ff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    cursorTipHalo.position.set(0, 0, -0.0005);
    reticleCursorGroup.add(cursorTipHalo);

    // Style 3: Minimal Laser Dot + Corner Brackets
    const reticleDotGroup = new THREE.Group();
    reticleDotGroup.visible = false;
    reticleGroup.add(reticleDotGroup);

    const laserCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.007, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316, depthWrite: false })
    );
    const laserGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.064, 0.064),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        color: 0xf97316,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    laserGlow.position.z = -0.0004;
    reticleDotGroup.add(laserCore, laserGlow);

    const bracketMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    [
      [-0.018, 0.018, 0.01, 0.0022],
      [-0.022, 0.014, 0.0022, 0.01],
      [0.018, 0.018, 0.01, 0.0022],
      [0.022, 0.014, 0.0022, 0.01],
      [-0.018, -0.018, 0.01, 0.0022],
      [-0.022, -0.014, 0.0022, 0.01],
      [0.018, -0.018, 0.01, 0.0022],
      [0.022, -0.014, 0.0022, 0.01],
    ].forEach(([bx, by, bw, bh]) => {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), bracketMat);
      bar.position.set(bx, by, 0.0005);
      reticleDotGroup.add(bar);
    });

    // Style 4: Animated IR Heatmap Pulse Rings
    const reticlePulseGroup = new THREE.Group();
    reticlePulseGroup.visible = false;
    reticleGroup.add(reticlePulseGroup);

    const pulseRingOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.032, 0.036, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const pulseRingMid = new THREE.Mesh(
      new THREE.RingGeometry(0.018, 0.021, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      })
    );
    const pulseRingCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.006, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, depthWrite: false })
    );
    reticlePulseGroup.add(pulseRingOuter, pulseRingMid, pulseRingCore);

    // =========================================================================
    // 3. FREE-GLIDING 2-DOF OPTICAL CAMERA UNIT (Zero Linear Rail Hardware)
    //    Glides smoothly directly above the triple-monitor horizon
    // =========================================================================
    const cameraRigGroup = new THREE.Group();
    cameraRigGroup.position.set(0, 0.71, -0.20);
    workspaceGroup.add(cameraRigGroup);

    const badgeMat = new THREE.MeshStandardMaterial({
      map: waveloBadgeTex,
      roughness: 0.28,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Compact rounded beveled base pod holding the 2-DOF gimbal turret
    const podShape = new THREE.Shape();
    const pw = 0.062;
    const ph = 0.015;
    const pr = 0.006;
    podShape.moveTo(-pw + pr, -ph);
    podShape.lineTo(pw - pr, -ph);
    podShape.quadraticCurveTo(pw, -ph, pw, -ph + pr);
    podShape.lineTo(pw, ph - pr);
    podShape.quadraticCurveTo(pw, ph, pw - pr, ph);
    podShape.lineTo(-pw + pr, ph);
    podShape.quadraticCurveTo(-pw, ph, -pw, ph - pr);
    podShape.lineTo(-pw, -ph + pr);
    podShape.quadraticCurveTo(-pw, -ph, -pw + pr, -ph);

    const podGeo = new THREE.ExtrudeGeometry(podShape, {
      depth: 0.066,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
    });
    podGeo.center();
    const podPlate = new THREE.Mesh(podGeo, waveAccentMat);
    podPlate.position.set(0, 0.008, 0.012);
    podPlate.castShadow = !isSoftwareGl;
    cameraRigGroup.add(podPlate);

    const podFrontBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.088, 0.022),
      badgeMat
    );
    podFrontBadge.position.set(0, 0.008, 0.05);
    cameraRigGroup.add(podFrontBadge);

    const podRearBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.088, 0.022),
      badgeMat
    );
    podRearBadge.position.set(0, 0.008, -0.026);
    podRearBadge.rotation.y = Math.PI;
    cameraRigGroup.add(podRearBadge);

    // DOF-2 Gimbal Yaw Turret + Upright U-Yoke (gliding cleanly above monitors)
    const gimbalYawGroup = new THREE.Group();
    gimbalYawGroup.position.set(0, 0.026, 0.012);
    cameraRigGroup.add(gimbalYawGroup);

    const yawCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.038, 0.02, 28),
      darkAnodizedMat
    );
    yawCollar.position.set(0, 0.01, 0);
    gimbalYawGroup.add(yawCollar);

    const yokeBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.114, 0.014, 0.038),
      brushedAlumMat
    );
    yokeBase.position.set(0, 0.025, 0);
    gimbalYawGroup.add(yokeBase);

    [-0.05, 0.05].forEach((yx) => {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.08, 0.034),
        brushedAlumMat
      );
      arm.position.set(yx, 0.064, 0);
      gimbalYawGroup.add(arm);
    });

    // Pitching Optical Camera Head (above rail, completely clear of monitor screens)
    const cameraPitchGroup = new THREE.Group();
    cameraPitchGroup.position.set(0, 0.088, 0);
    gimbalYawGroup.add(cameraPitchGroup);

    const camBodyShape = new THREE.Shape();
    const cw = 0.04;
    const ch = 0.036;
    const cr = 0.01;
    camBodyShape.moveTo(-cw + cr, -ch);
    camBodyShape.lineTo(cw - cr, -ch);
    camBodyShape.quadraticCurveTo(cw, -ch, cw, -ch + cr);
    camBodyShape.lineTo(cw, ch - cr);
    camBodyShape.quadraticCurveTo(cw, ch, cw - cr, ch);
    camBodyShape.lineTo(-cw + cr, ch);
    camBodyShape.quadraticCurveTo(-cw, ch, -cw, ch - cr);
    camBodyShape.lineTo(-cw, -ch + cr);
    camBodyShape.quadraticCurveTo(-cw, -ch, -cw + cr, -ch);

    const camBodyGeo = new THREE.ExtrudeGeometry(camBodyShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 3,
    });
    camBodyGeo.center();
    const camBody = new THREE.Mesh(camBodyGeo, darkAnodizedMat);
    camBody.castShadow = !isSoftwareGl;
    cameraPitchGroup.add(camBody);

    const camRearCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.064, 0.014),
      waveAccentMat
    );
    camRearCap.position.set(0, 0, -0.044);
    cameraPitchGroup.add(camRearCap);

    // WAVELO nameplate on camera top housing & rear cap
    const camTopBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068, 0.017),
      badgeMat
    );
    camTopBadge.position.set(0, 0.043, 0);
    camTopBadge.rotation.x = -Math.PI / 2;
    cameraPitchGroup.add(camTopBadge);

    const camRearBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.064, 0.016),
      badgeMat
    );
    camRearBadge.position.set(0, 0, -0.0525);
    camRearBadge.rotation.y = Math.PI;
    cameraPitchGroup.add(camRearBadge);

    const lensPoints = [
      new THREE.Vector2(0.018, 0.0),
      new THREE.Vector2(0.028, 0.0),
      new THREE.Vector2(0.028, 0.022),
      new THREE.Vector2(0.024, 0.026),
      new THREE.Vector2(0.024, 0.042),
      new THREE.Vector2(0.019, 0.042),
    ];
    const lensBarrelGeo = new THREE.LatheGeometry(lensPoints, 28);
    lensBarrelGeo.rotateX(Math.PI / 2);
    const lensBarrel = new THREE.Mesh(lensBarrelGeo, matteObsidianMat);
    lensBarrel.position.set(0, 0, 0.036);
    cameraPitchGroup.add(lensBarrel);

    const focusSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.02, 24),
      steelRollerMat
    );
    focusSleeve.rotation.x = Math.PI / 2;
    focusSleeve.position.set(0, 0, 0.07);
    cameraPitchGroup.add(focusSleeve);

    const lensDomeGeo = new THREE.SphereGeometry(
      0.0175,
      20,
      14,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.42
    );
    lensDomeGeo.rotateX(Math.PI / 2);
    const lensDome = new THREE.Mesh(lensDomeGeo, opticalGlassMat);
    lensDome.position.set(0, 0, 0.07);
    lensDome.renderOrder = 3;
    cameraPitchGroup.add(lensDome);

    const irLedGeo = new THREE.CylinderGeometry(0.0024, 0.0024, 0.004, 10);
    irLedGeo.rotateX(Math.PI / 2);
    const irLedMat = new THREE.MeshStandardMaterial({
      color: 0xaad4f5,
      emissive: new THREE.Color(0x2b71a8),
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    const irLeds = new THREE.InstancedMesh(irLedGeo, irLedMat, 12);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * 0.032, Math.sin(a) * 0.032, 0.042);
      _dummy.updateMatrix();
      irLeds.setMatrixAt(i, _dummy.matrix);
    }
    irLeds.computeBoundingSphere();
    cameraPitchGroup.add(irLeds);

    // =========================================================================
    // 5. FIXED REALISTIC SEATED OPERATOR (Downloaded GLB character rig)
    // =========================================================================
    const operator = createRealisticOperator(
      isSoftwareGl,
      (pct) => {
        if (!disposed) setGlbProgress(pct);
      },
      () => {
        if (!disposed) {
          setGlbProgress(100);
          window.setTimeout(() => {
            if (!disposed) setGlbLoaded(true);
          }, 180);
        }
      }
    );
    scene.add(operator.root);

    // Optical Pupil-Lock Vector Beam (Camera Lens -> Tracked Pupil)
    const lockBeamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.82, -0.11),
      new THREE.Vector3(0.034, 0.4, 0.48),
    ]);
    const lockBeamMat = new THREE.LineBasicMaterial({
      color: 0x2b71a8,
      transparent: true,
      opacity: 0.68,
    });
    const lockBeam = new THREE.Line(lockBeamGeo, lockBeamMat);
    scene.add(lockBeam);

    // Synchronized Gaze Sightline (Eyes -> Exact Circle Center on Active Monitor)
    const sightBeamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.44, 0.48),
      new THREE.Vector3(0, 0.37, -0.34),
    ]);
    const sightBeamMat = new THREE.LineBasicMaterial({
      color: 0x5bb0f0,
      transparent: true,
      opacity: 0.52,
    });
    const sightBeam = new THREE.Line(sightBeamGeo, sightBeamMat);
    scene.add(sightBeam);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(CAMERA_PRESETS.behind_user.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 0.24;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.49;

    controls.addEventListener('start', () => {
      transitionActiveRef.current = false;
      followPresetRef.current = false;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointerNdc = { x: 0, y: 0, active: false, lastMoveMs: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdc.active = true;
      pointerNdc.lastMoveMs = performance.now();
    };
    const handlePointerLeave = () => {
      pointerNdc.active = false;
    };
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation & Natural Human Gaze State (non-periodic fixations + saccades)
    const clock = new THREE.Clock();
    let animTime = 0;
    let frameId = 0;
    let disposed = false;
    let carriageX = 0;
    let gazeU = 0.04;
    let gazeV = 0.08;
    let fixationU = 0.04;
    let fixationV = 0.08;
    let nextSaccadeAt = 1.4;
    let prngSeed = 137;
    let explodeFactor = 0;
    let lastMonitorStepTime = -1;
    let monitorDrawTurn = 0;

    const resolveMonitorMode = (
      requested: MonitorContentMode,
      tSec: number,
      offsetSec: number
    ): ResolvedMonitorMode => {
      if (requested !== 'random') return requested;
      const idx =
        Math.floor((tSec + offsetSec) / 7.5) % MONITOR_MODES.length;
      return MONITOR_MODES[idx];
    };

    const nextPseudoRand = () => {
      prngSeed = (prngSeed * 1664525 + 1013904223) >>> 0;
      return prngSeed / 4294967296;
    };

    const pickNextNaturalFixation = (wideRange: boolean) => {
      // Natural gaze clusters across Center (45%), Left (28%), Right (27%) monitors
      const zoneRoll = nextPseudoRand();
      const spread = wideRange ? 1.0 : 0.55;
      let candidateU = 0;
      if (zoneRoll < 0.44) {
        candidateU = (nextPseudoRand() - 0.5) * 0.58 * spread;
      } else if (zoneRoll < 0.72) {
        candidateU = (-0.42 - nextPseudoRand() * 0.48) * spread;
      } else {
        candidateU = (0.42 + nextPseudoRand() * 0.48) * spread;
      }
      // Keep consecutive saccades varied (mix short reading hops and cross-screen glances)
      if (Math.abs(candidateU - fixationU) < 0.08) {
        candidateU = THREE.MathUtils.clamp(
          candidateU + (nextPseudoRand() > 0.5 ? 0.24 : -0.24),
          -0.9,
          0.9
        );
      }
      fixationU = candidateU;
      fixationV = (nextPseudoRand() - 0.5) * 0.68 * spread;
      // Irregular natural dwell times between 0.95s and 2.85s
      nextSaccadeAt = animTime + 0.95 + nextPseudoRand() * 1.9;
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      if (!pausedRef.current) {
        animTime += delta;
      }
      const elapsed = animTime;

      // Finish color interpolation (Wave Blue / Signal Orange / Dawn Ash / Obsidian / Nordic Teal)
      const finishDef = FINISH_COLORS[finishRef.current];
      _targetFinishColor.setHex(finishDef.hex);
      waveAccentMat.color.lerp(_targetFinishColor, 1 - Math.exp(-8 * delta));
      waveAccentMat.metalness = THREE.MathUtils.damp(
        waveAccentMat.metalness,
        finishDef.metalness,
        8,
        delta
      );

      // Studio backdrop & atmospheric fog live transition
      const backdropDef = BACKDROP_THEMES[backdropRef.current];
      _targetBackdropColor.setHex(backdropDef.hex);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_targetBackdropColor, 1 - Math.exp(-7 * delta));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_targetBackdropColor, 1 - Math.exp(-7 * delta));
      }
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        backdropDef.dark ? 0.65 : 0.92,
        6,
        delta
      );
      floorShadowMat.opacity = THREE.MathUtils.damp(
        floorShadowMat.opacity,
        backdropDef.dark ? 0.22 : 0.48,
        6,
        delta
      );

      // Exploded inspection damping (always responds even when motion paused)
      const targetExplode = modeRef.current === 'exploded' ? 1 : 0;
      explodeFactor = THREE.MathUtils.damp(explodeFactor, targetExplode, 7, delta);
      lensBarrel.position.z = 0.036 + explodeFactor * 0.045;
      focusSleeve.position.z = 0.07 + explodeFactor * 0.09;
      lensDome.position.z = 0.07 + explodeFactor * 0.125;
      camRearCap.position.z = -0.044 - explodeFactor * 0.045;

      // 1. Hybrid Gaze Control:
      //    - calibration (default): follows cursor when active, else natural fixations + saccades
      //    - sweep: follows cursor when active, else rhythmic L<->R sinusoidal sweep
      //    - cursor: cursor lock
      if (!pausedRef.current) {
        const nowMs = performance.now();
        const cursorRecentlyMoved =
          pointerNdc.active && nowMs - pointerNdc.lastMoveMs < 2400;
        const useCursorTarget =
          (modeRef.current === 'cursor' && pointerNdc.active) ||
          ((modeRef.current === 'calibration' ||
            modeRef.current === 'sweep') &&
            cursorRecentlyMoved);

        let targetU = 0;
        let targetV = 0;
        let gazeResponsiveness = 9.5;

        if (useCursorTarget) {
          targetU = THREE.MathUtils.clamp(pointerNdc.x, -1, 1);
          targetV = THREE.MathUtils.clamp(pointerNdc.y, -0.8, 0.8);
          gazeResponsiveness = 8.4;
        } else if (modeRef.current === 'sweep') {
          targetU = Math.sin(elapsed * 0.68) * 0.92;
          targetV = Math.sin(elapsed * 1.36) * 0.24;
          gazeResponsiveness = 9.5;
        } else {
          if (elapsed >= nextSaccadeAt) {
            pickNextNaturalFixation(modeRef.current !== 'exploded');
          }
          // Subtle human ocular micro-drift & natural reading scan while fixated
          const microDriftU =
            Math.sin(elapsed * 2.1) * 0.024 +
            Math.cos(elapsed * 4.7) * 0.008;
          const microDriftV =
            Math.sin(elapsed * 1.6) * 0.016 +
            Math.cos(elapsed * 3.9) * 0.006;

          targetU = THREE.MathUtils.clamp(fixationU + microDriftU, -0.94, 0.94);
          targetV = THREE.MathUtils.clamp(fixationV + microDriftV, -0.78, 0.78);
          gazeResponsiveness = 11.2;
        }

        gazeU = THREE.MathUtils.damp(gazeU, targetU, gazeResponsiveness, delta);
        gazeV = THREE.MathUtils.damp(gazeV, targetV, gazeResponsiveness, delta);
      }

      // Map (gazeU, gazeV) onto the exact Active Monitor and exact World Hit Point
      let activeScreen: 'left' | 'center' | 'right' = 'center';
      let screenU = 0.5;
      if (gazeU < -0.333) {
        activeScreen = 'left';
        screenU = THREE.MathUtils.clamp((gazeU + 1.0) / 0.667, 0.08, 0.92);
      } else if (gazeU <= 0.333) {
        activeScreen = 'center';
        screenU = THREE.MathUtils.clamp((gazeU + 0.333) / 0.666, 0.08, 0.92);
      } else {
        activeScreen = 'right';
        screenU = THREE.MathUtils.clamp((gazeU - 0.333) / 0.667, 0.08, 0.92);
      }
      const screenV = THREE.MathUtils.clamp(0.5 + gazeV * 0.4, 0.1, 0.9);

      const targetMon =
        activeScreen === 'left'
          ? leftMonitor
          : activeScreen === 'center'
            ? centerMonitor
            : rightMonitor;
      _localMonitorHit.set(
        (screenU - 0.5) * MONITOR_W,
        MONITOR_CENTER_Y + (screenV - 0.5) * MONITOR_H,
        0.017
      );
      _gazeTargetWorld.copy(_localMonitorHit);
      targetMon.localToWorld(_gazeTargetWorld);

      // Keep 3D reticle locked to active monitor plane and switch style cleanly
      reticleGroup.position.copy(_gazeTargetWorld);
      reticleGroup.quaternion.copy(targetMon.quaternion);

      const rStyle = reticleStyleRef.current;
      reticleOpticalGroup.visible = rStyle === 'optical_ring';
      reticleCursorGroup.visible = rStyle === 'mouse_cursor';
      reticleDotGroup.visible = rStyle === 'precision_dot';
      reticlePulseGroup.visible = rStyle === 'heatmap_pulse';

      if (rStyle === 'heatmap_pulse') {
        const pPhase = (elapsed * 1.55) % 1;
        pulseRingOuter.scale.setScalar(0.82 + pPhase * 0.58);
        (pulseRingOuter.material as THREE.MeshBasicMaterial).opacity =
          (1 - pPhase) * 0.88;
        pulseRingMid.scale.setScalar(0.9 + Math.sin(elapsed * 4.2) * 0.12);
      } else if (rStyle === 'mouse_cursor') {
        cursorTipHalo.scale.setScalar(0.9 + Math.sin(elapsed * 4.5) * 0.18);
      }

      leftMonitorObj.screenMat.emissiveIntensity =
        activeScreen === 'left' ? 0.42 : 0.28;
      centerMonitorObj.screenMat.emissiveIntensity =
        activeScreen === 'center' ? 0.42 : 0.28;
      rightMonitorObj.screenMat.emissiveIntensity =
        activeScreen === 'right' ? 0.42 : 0.28;

      // Staggered lightweight 640x360 animated monitor canvas redraws
      const monitorStepInterval = isSoftwareGl ? 0.14 : 0.032;
      if (monitorsDirtyRef.current) {
        monitorsDirtyRef.current = false;
        const modes = monitorModesRef.current;
        leftMonitorDrawer.draw(
          elapsed,
          resolveMonitorMode(modes.left, elapsed, 0),
          gazeU,
          gazeV
        );
        centerMonitorDrawer.draw(
          elapsed,
          resolveMonitorMode(modes.center, elapsed, 2.5),
          gazeU,
          gazeV
        );
        rightMonitorDrawer.draw(
          elapsed,
          resolveMonitorMode(modes.right, elapsed, 5.0),
          gazeU,
          gazeV
        );
        lastMonitorStepTime = clock.elapsedTime;
      } else if (
        !pausedRef.current &&
        clock.elapsedTime - lastMonitorStepTime >= monitorStepInterval
      ) {
        lastMonitorStepTime = clock.elapsedTime;
        const modes = monitorModesRef.current;
        if (monitorDrawTurn === 0) {
          leftMonitorDrawer.draw(
            elapsed,
            resolveMonitorMode(modes.left, elapsed, 0),
            gazeU,
            gazeV
          );
        } else if (monitorDrawTurn === 1) {
          centerMonitorDrawer.draw(
            elapsed,
            resolveMonitorMode(modes.center, elapsed, 2.5),
            gazeU,
            gazeV
          );
        } else {
          rightMonitorDrawer.draw(
            elapsed,
            resolveMonitorMode(modes.right, elapsed, 5.0),
            gazeU,
            gazeV
          );
        }
        monitorDrawTurn = (monitorDrawTurn + 1) % 3;
      }

      // 2. Seated Operator stays 100% FIXED on chair; ONLY Neck/Head & Eyes move!
      operator.updateGazeAndBlink(_gazeTargetWorld, elapsed, delta);
      operator.getEyeWorldPositions(
        _leftPupilWorld,
        _rightPupilWorld,
        _eyeCenterWorld
      );

      // 3. FREE-GLIDING OPTICAL CAMERA KINEMATICS OVER MONITORS
      if (!pausedRef.current) {
        const targetCarriageX = THREE.MathUtils.clamp(
          _gazeTargetWorld.x,
          -1.12,
          1.12
        );
        carriageX = THREE.MathUtils.damp(carriageX, targetCarriageX, 5.6, delta);
      }
      cameraRigGroup.position.x = carriageX;

      // DOF 2: Gimbal yaw + pitch aimed straight onto _eyeCenterWorld (between pupils)
      cameraRigGroup.updateMatrixWorld(true);
      _localCamTarget.copy(_eyeCenterWorld);
      cameraRigGroup.worldToLocal(_localCamTarget);

      const dx = _localCamTarget.x - gimbalYawGroup.position.x;
      const dy =
        _localCamTarget.y -
        (gimbalYawGroup.position.y + cameraPitchGroup.position.y);
      const dz = _localCamTarget.z - gimbalYawGroup.position.z;

      const targetYaw = Math.atan2(dx, dz);
      const horizDist = Math.max(Math.hypot(dx, dz), 0.001);
      const targetPitch = -Math.atan2(dy, horizDist);

      gimbalYawGroup.rotation.y = THREE.MathUtils.damp(
        gimbalYawGroup.rotation.y,
        targetYaw,
        9.5,
        delta
      );
      cameraPitchGroup.rotation.x = THREE.MathUtils.damp(
        cameraPitchGroup.rotation.x,
        targetPitch,
        9.5,
        delta
      );

      // Update & Toggle Optical Lock Beam + Gaze Sightline
      lockBeam.visible = showBeamsRef.current;
      sightBeam.visible = showBeamsRef.current;
      if (showBeamsRef.current) {
        lensDome.getWorldPosition(_lensWorld);
        const lockPos = lockBeamGeo.attributes.position as THREE.BufferAttribute;
        lockPos.setXYZ(0, _lensWorld.x, _lensWorld.y, _lensWorld.z);
        lockPos.setXYZ(
          1,
          _rightPupilWorld.x,
          _rightPupilWorld.y,
          _rightPupilWorld.z
        );
        lockPos.needsUpdate = true;

        const sightPos = sightBeamGeo.attributes.position as THREE.BufferAttribute;
        sightPos.setXYZ(
          0,
          _eyeCenterWorld.x,
          _eyeCenterWorld.y,
          _eyeCenterWorld.z
        );
        sightPos.setXYZ(
          1,
          _gazeTargetWorld.x,
          _gazeTargetWorld.y,
          _gazeTargetWorld.z
        );
        sightPos.needsUpdate = true;
      }

      // Dynamic Camera Viewpoint Rig & Preset Choreography (yields immediately on OrbitControls drag)
      if (followPresetRef.current) {
        const preset = activePresetRef.current;
        if (preset === 'behind_user') {
          // Gentle panoramic sweep behind operator's head pivoting toward active gaze & camera
          const shoulderOffset = 0.44 - _gazeTargetWorld.x * 0.24;
          _camGoalPos.set(shoulderOffset, 0.85, 1.56);
          _camGoalTarget.set(
            _gazeTargetWorld.x * 0.28,
            0.44,
            -0.16
          );
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-3.6 * delta));
          controls.target.lerp(_camGoalTarget, 1 - Math.exp(-4.2 * delta));
        } else if (preset === 'camera_chase') {
          // Angle 2: Moves left & right BEHIND the rail camera, looking straight into user's face & eyes!
          _camGoalPos.set(carriageX * 0.94, 0.95, -0.54);
          _camGoalTarget.set(
            _eyeCenterWorld.x * 0.65,
            0.45,
            0.78
          );
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-5.4 * delta));
          controls.target.lerp(_camGoalTarget, 1 - Math.exp(-5.4 * delta));
        } else if (preset === 'camera_closeup') {
          // Angle 3: Tight macro close-up riding smoothly beside the 2-DOF rail camera lens & IR ring
          _camGoalPos.set(carriageX + 0.24, 0.88, 0.2);
          _camGoalTarget.set(carriageX, 0.78, -0.17);
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-5.8 * delta));
          controls.target.lerp(_camGoalTarget, 1 - Math.exp(-5.8 * delta));
        } else if (transitionActiveRef.current) {
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-5.5 * delta));
          controls.target.lerp(_camGoalTarget, 1 - Math.exp(-5.5 * delta));
          if (
            camera.position.distanceTo(_camGoalPos) < 0.01 &&
            controls.target.distanceTo(_camGoalTarget) < 0.01
          ) {
            camera.position.copy(_camGoalPos);
            controls.target.copy(_camGoalTarget);
            transitionActiveRef.current = false;
          }
        }
      } else if (transitionActiveRef.current) {
        camera.position.lerp(_camGoalPos, 1 - Math.exp(-5.5 * delta));
        controls.target.lerp(_camGoalTarget, 1 - Math.exp(-5.5 * delta));
        if (
          camera.position.distanceTo(_camGoalPos) < 0.01 &&
          controls.target.distanceTo(_camGoalTarget) < 0.01
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          transitionActiveRef.current = false;
        }
      }

      controls.update();

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener(
        'pointerleave',
        handlePointerLeave
      );
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      controls.dispose();
      operator.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      shadowTex.dispose();
      oakTex.dispose();
      mugTex.dispose();
      notebookTex.dispose();
      waveloBadgeTex.dispose();
      leftMonitorDrawer.dispose();
      centerMonitorDrawer.dispose();
      rightMonitorDrawer.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const cameraPresets: {
    id: CameraPresetId;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'behind_user',
      label: copy.camBehindUser,
      icon: <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'camera_chase',
      label: copy.camCameraChase,
      icon: <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'camera_closeup',
      label: copy.camCameraMacro,
      icon: <Crosshair className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'overhead',
      label: copy.camOverhead,
      icon: <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  ];

  const finishOptions: {
    id: FinishThemeId;
    label: string;
    swatchClass: string;
  }[] = [
    { id: 'wave', label: copy.finishWave, swatchClass: 'bg-[#1D5B8C]' },
    { id: 'orange', label: copy.finishOrange, swatchClass: 'bg-[#EA580C]' },
    {
      id: 'ash',
      label: copy.finishAsh,
      swatchClass: 'bg-[#D0D8E2] border border-dawn-400',
    },
    { id: 'obsidian', label: copy.finishObsidian, swatchClass: 'bg-[#1E293B]' },
    { id: 'teal', label: copy.finishTeal, swatchClass: 'bg-[#0F766E]' },
  ];

  const backdropOptions: {
    id: BackdropThemeId;
    label: string;
    swatchClass: string;
  }[] = [
    {
      id: 'dawn',
      label: copy.backdropDawn,
      swatchClass: 'bg-[#EDF1F5] border border-dawn-300',
    },
    {
      id: 'gallery',
      label: copy.backdropGallery,
      swatchClass: 'bg-white border border-dawn-300',
    },
    { id: 'lab', label: copy.backdropLab, swatchClass: 'bg-[#0B1623]' },
    {
      id: 'warm',
      label: copy.backdropWarm,
      swatchClass: 'bg-[#E8E2D8] border border-dawn-400',
    },
  ];

  const reticleOptions: { id: ReticleStyleId; label: string }[] = [
    { id: 'optical_ring', label: copy.reticleOptical },
    { id: 'mouse_cursor', label: copy.reticleCursor },
    { id: 'precision_dot', label: copy.reticleDot },
    { id: 'heatmap_pulse', label: copy.reticlePulse },
  ];

  const monitorFeedOptions: { id: MonitorContentMode; label: string }[] = [
    { id: 'code', label: copy.feedCode },
    { id: 'math', label: copy.feedMath },
    { id: 'eye_scan', label: copy.feedEyeScan },
    { id: 'video', label: copy.feedVideo },
    { id: 'diagram', label: copy.feedDiagram },
    { id: 'random', label: copy.feedRandom },
  ];

  const perMonitorRows: {
    key: string;
    title: string;
    value: MonitorContentMode;
    onChange: (val: MonitorContentMode) => void;
  }[] = [
    {
      key: 'left',
      title: copy.monitorLeft,
      value: leftMonitorMode,
      onChange: setLeftMonitorMode,
    },
    {
      key: 'center',
      title: copy.monitorCenter,
      value: centerMonitorMode,
      onChange: setCenterMonitorMode,
    },
    {
      key: 'right',
      title: copy.monitorRight,
      value: rightMonitorMode,
      onChange: setRightMonitorMode,
    },
  ];

  const allMonitorsRandom =
    leftMonitorMode === 'random' &&
    centerMonitorMode === 'random' &&
    rightMonitorMode === 'random';

  return (
    <div className="w-full border-b border-dawn-300 bg-[#edf1f5] select-none">
      {/* External Top Quick Toggle Bar (No coordinates overlay on 3D stage) */}
      <div className="border-b border-dawn-200 bg-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-4 h-4 text-wave-700 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-medium text-dawn-900 truncate">
              {copy.badge}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dawn-300 bg-dawn-100 text-xs font-medium text-dawn-800 hover:border-wave-700 hover:text-wave-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wave-700"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.resumeLabel}</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.pauseLabel}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setControlsCollapsed((prev) => !prev)}
              aria-expanded={!controlsCollapsed}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dawn-300 bg-dawn-50 text-xs font-medium text-dawn-800 hover:border-wave-700 hover:text-wave-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wave-700"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {controlsCollapsed ? copy.showControls : copy.hideControls}
              </span>
              {controlsCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Full-Width / Full-Viewport Unobstructed 3D WebGL Stage */}
      <div className="relative w-full h-[calc(100svh-8rem)] min-h-[480px] sm:min-h-[560px] lg:h-[calc(100svh-4rem)] bg-dawn-200 overflow-hidden">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Optical Eye-Scan Loading Overlay while GLB Rig Initializes */}
        {!glbLoaded && !webglUnavailable && (
          <EyeTrackingLoader
            variant="viewport"
            progress={glbProgress}
            title={loaderCopy.title}
            subtitle={loaderCopy.subtitle}
          />
        )}

        {/* WebGL unavailable fallback */}
        {webglUnavailable && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-dawn-200 text-dawn-800">
            <p className="font-display text-lg font-semibold">
              {copy.fallbackTitle}
            </p>
            <p className="text-sm text-dawn-600 mt-1 max-w-sm">
              {copy.fallbackBody}
            </p>
          </div>
        )}
      </div>

      {/* External Collapsible Architectural Studio Control Deck (Hidden by default) */}
      {!controlsCollapsed && (
        <div className="border-t border-dawn-200 bg-dawn-50">
          <div className="mx-auto max-w-[1200px] p-4 sm:p-6 space-y-5">
          {/* Row 1: Camera Viewpoints + Rays / Reset */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-dawn-600">
                {copy.cameraLabel}
              </span>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {cameraPresets.map((preset) => {
                  const active = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => triggerPreset(preset.id)}
                      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wave-700 ${
                        active
                          ? 'bg-wave-700 text-white border-wave-700 shadow-xs'
                          : 'bg-white text-dawn-800 border-dawn-300 hover:border-wave-600 hover:text-wave-800'
                      }`}
                    >
                      {preset.icon}
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:self-end">
              <button
                type="button"
                onClick={() => setShowBeams((prev) => !prev)}
                aria-pressed={showBeams}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wave-700 ${
                  showBeams
                    ? 'bg-wave-50 text-wave-800 border-wave-200'
                    : 'bg-white text-dawn-600 border-dawn-300 hover:text-dawn-900'
                }`}
              >
                {showBeams ? (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copy.beamsLabel}</span>
              </button>

              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dawn-300 bg-white text-xs font-medium text-dawn-700 hover:border-wave-700 hover:text-wave-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wave-700"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.resetView}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Motion Mode + Monitor Pointer Style */}
          <div className="pt-4 border-t border-dawn-200 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Motion Mode */}
            <div className="lg:col-span-7 space-y-2">
              <span className="block text-xs font-medium text-dawn-600">
                {copy.modeLabel}
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-dawn-200 border border-dawn-300 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused(false);
                    setMode('calibration');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'calibration'
                      ? 'bg-white text-wave-800 shadow-xs'
                      : 'text-dawn-600 hover:text-dawn-900'
                  }`}
                >
                  {copy.modeCalibration}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused(false);
                    setMode('sweep');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'sweep'
                      ? 'bg-white text-wave-800 shadow-xs'
                      : 'text-dawn-600 hover:text-dawn-900'
                  }`}
                >
                  {copy.modeSweep}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused(false);
                    setMode('cursor');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'cursor'
                      ? 'bg-white text-wave-800 shadow-xs'
                      : 'text-dawn-600 hover:text-dawn-900'
                  }`}
                >
                  {copy.modeCursor}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('exploded')}
                  className={`inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'exploded'
                      ? 'bg-white text-wave-800 shadow-xs'
                      : 'text-dawn-600 hover:text-dawn-900'
                  }`}
                >
                  <MoveHorizontal className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.modeExploded}</span>
                </button>
              </div>
            </div>

            {/* Monitor Pointer Style */}
            <div className="lg:col-span-5 space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-dawn-600">
                <MousePointer2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.reticleLabel}</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {reticleOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setReticleStyle(item.id)}
                    aria-pressed={reticleStyle === item.id}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      reticleStyle === item.id
                        ? 'bg-wave-700 text-white border-wave-700 shadow-xs'
                        : 'bg-white text-dawn-700 border-dawn-300 hover:border-wave-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Hardware Finish (incl. Orange) & Studio Background */}
          <div className="pt-4 border-t border-dawn-200 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Hardware Finish Swatches */}
            <div className="md:col-span-7 space-y-2">
              <span className="block text-xs font-medium text-dawn-600">
                {copy.finishLabel}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {finishOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFinish(item.id)}
                    aria-pressed={finish === item.id}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      finish === item.id
                        ? 'bg-white text-wave-800 border-wave-700 shadow-xs'
                        : 'bg-white/70 text-dawn-700 border-dawn-300 hover:border-dawn-400'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-3 h-3 rounded-sm shrink-0 ${item.swatchClass}`}
                    />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Studio Background Color Swatches */}
            <div className="md:col-span-5 space-y-2">
              <span className="block text-xs font-medium text-dawn-600">
                {copy.backdropLabel}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {backdropOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBackdrop(item.id)}
                    aria-pressed={backdrop === item.id}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      backdrop === item.id
                        ? 'bg-white text-wave-800 border-wave-700 shadow-xs'
                        : 'bg-white/70 text-dawn-700 border-dawn-300 hover:border-dawn-400'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-3 h-3 rounded-full shrink-0 ${item.swatchClass}`}
                    />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 4: Per-Monitor Animated Live Feeds & All-Random */}
          <div className="pt-4 border-t border-dawn-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-dawn-700">
                <Monitor className="w-3.5 h-3.5 text-wave-700" aria-hidden="true" />
                <span>{copy.monitorsLabel}</span>
              </span>

              <button
                type="button"
                onClick={handleRandomizeAllMonitors}
                aria-pressed={allMonitorsRandom}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  allMonitorsRandom
                    ? 'bg-wave-700 text-white border-wave-700 shadow-xs'
                    : 'bg-white text-dawn-800 border-dawn-300 hover:border-wave-700 hover:text-wave-800'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.monitorAllRandom}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {perMonitorRows.map((mon) => (
                <div
                  key={mon.key}
                  className="rounded-lg border border-dawn-200 bg-white p-3 space-y-2"
                >
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-dawn-600">
                    {mon.title}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {monitorFeedOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => mon.onChange(opt.id)}
                        aria-pressed={mon.value === opt.id}
                        className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          mon.value === opt.id
                            ? 'bg-wave-700 text-white border-wave-700'
                            : 'bg-dawn-50 text-dawn-700 border-dawn-200 hover:border-wave-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-dawn-600 pt-1">{copy.hint}</p>
          </div>
        </div>
      )}
    </div>
  );
};
