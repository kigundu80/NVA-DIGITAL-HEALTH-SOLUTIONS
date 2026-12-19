import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { NVA_HERO_URL } from '../ui/Primitives.tsx';

export interface ConstructionStageSpec {
  id: number;
  label: string;
  title: string;
  description: string;
  progress: number;
}

export const CONSTRUCTION_STAGES: ConstructionStageSpec[] = [
  {
    id: 1,
    label: 'Site',
    title: 'Stage 1 · Development Site Preparation',
    description:
      'Cleared medical campus plot with surveyed perimeter, access road geometry, and landscaped boundary.',
    progress: 0.04,
  },
  {
    id: 2,
    label: 'Foundation',
    title: 'Stage 2 · Foundation & Substructure',
    description:
      'Reinforced foundation slab, structural pier footings, and subterranean utility corridors emerge.',
    progress: 0.2,
  },
  {
    id: 3,
    label: 'Structure',
    title: 'Stage 3 · Multi-Storey Structural Frame',
    description:
      'Vertical columns, central atrium core, and four concrete floor plates rise into position.',
    progress: 0.38,
  },
  {
    id: 4,
    label: 'Envelope',
    title: 'Stage 4 · Glass Facades & Architectural Envelope',
    description:
      'Curtain-wall glazing, vertical shading louvers, perimeter walls, and roof canopy enclose the facility.',
    progress: 0.56,
  },
  {
    id: 5,
    label: 'Facility',
    title: 'Stage 5 · Completed Healthcare Centre',
    description:
      'Grand reception entrance, ambulance bay, solar skylight crown, parking bays, and campus greenery.',
    progress: 0.72,
  },
  {
    id: 6,
    label: 'Digital',
    title: 'Stage 6 · Digital Healthcare Transformation',
    description:
      'Holographic clinical nodes, connected data conduits, and real-time department links activate.',
    progress: 0.87,
  },
  {
    id: 7,
    label: 'Ecosystem',
    title: 'Stage 7 · Connected NVA Digital Hospital',
    description:
      'Full modern medical centre unified by NVA electronic records, diagnostics, pharmacy, and billing.',
    progress: 1.0,
  },
];

export interface HospitalDepartmentMarker {
  key: string;
  label: string;
  floor: string;
  module: string;
  summary: string;
  capabilities: string[];
  position: [number, number, number];
  cameraPos: [number, number, number];
  target: [number, number, number];
}

export const HOSPITAL_DEPARTMENTS: HospitalDepartmentMarker[] = [
  {
    key: 'reception',
    label: 'Reception & Intake',
    floor: 'Ground Floor · East Atrium',
    module: 'Patient Registration & Appointments',
    summary:
      'Welcoming patient entrance linked to online appointment requests, visit check-in, and queue routing.',
    capabilities: [
      'Patient demographic & MRN registration',
      'Public hospital website booking intake',
      'Outpatient queue & clinic scheduling',
    ],
    position: [0, 0.9, 3.3],
    cameraPos: [5.5, 3.2, 11.5],
    target: [0, 1.0, 2.2],
  },
  {
    key: 'emergency',
    label: 'Emergency & Triage',
    floor: 'Ground Floor · West Bay',
    module: 'Triage Vitals & Clinical Intake',
    summary:
      'Dedicated ambulance canopy connected directly to rapid triage observations and clinician handoff.',
    capabilities: [
      'Structured vital signs recording',
      'Allergy flagging before prescribing',
      'Direct escalation to consultation rooms',
    ],
    position: [-3.9, 0.95, 1.5],
    cameraPos: [-11.5, 3.8, 7.5],
    target: [-3.2, 1.0, 1.2],
  },
  {
    key: 'pharmacy',
    label: 'Pharmacy Wing',
    floor: 'Level 1 · East Wing',
    module: 'Pharmacy & Batch Safety',
    summary:
      'Batch-tracked dispensary with earliest-expiry selection and automated expired-stock safeguards.',
    capabilities: [
      'Prescription verification against EHR',
      'FEFO batch stock management',
      'Low-stock & near-expiry operational alerts',
    ],
    position: [3.6, 2.1, 1.4],
    cameraPos: [11.2, 4.4, 8.2],
    target: [2.8, 2.0, 1.0],
  },
  {
    key: 'consultations',
    label: 'Consultation Rooms',
    floor: 'Level 1 · Central Atrium',
    module: 'Electronic Health Records',
    summary:
      'Clinician consultation suites supported by structured visit notes, diagnoses, and signed clinical records.',
    capabilities: [
      'Longitudinal patient chart review',
      'Signed SOAP encounter assessments',
      'Direct lab & prescription ordering',
    ],
    position: [0, 2.25, 0.3],
    cameraPos: [6.8, 5.2, 9.8],
    target: [0, 2.1, 0],
  },
  {
    key: 'laboratory',
    label: 'Laboratory Services',
    floor: 'Level 2 · West Diagnostic Wing',
    module: 'Laboratory Information Management',
    summary:
      'Barcoded specimen tracking from phlebotomy collection through analyzer QC and senior scientist release.',
    capabilities: [
      'Unique barcode specimen chain-of-custody',
      'Daily analyzer QC pass/fail logs',
      'Dual-step verified result release',
    ],
    position: [-3.2, 3.45, 0.2],
    cameraPos: [-11.2, 6.2, 8.2],
    target: [-2.4, 3.2, 0],
  },
  {
    key: 'diagnostics',
    label: 'Diagnostic Imaging',
    floor: 'Level 2 · East Diagnostic Wing',
    module: 'Imaging Requests & Reporting',
    summary:
      'Coordinated imaging request workflows linking ordering clinicians to radiology reporting desks.',
    capabilities: [
      'Structured imaging order queue',
      'Clinical indication tracking',
      'Linked patient diagnostic history',
    ],
    position: [3.0, 3.45, -0.5],
    cameraPos: [10.8, 6.2, -7.8],
    target: [2.2, 3.2, -0.4],
  },
  {
    key: 'wards',
    label: 'Patient Wards',
    floor: 'Level 3 · Upper Clinical Floor',
    module: 'Inpatient Ward & Bed Management',
    summary:
      'Peaceful upper-level inpatient rooms supporting ward occupancy tracking, admissions, and care notes.',
    capabilities: [
      'Real-time ward & bed availability',
      'Admission to discharge tracking',
      'Coordinated billing on discharge',
    ],
    position: [-1.4, 4.75, 0.4],
    cameraPos: [-8.5, 8.2, 9.5],
    target: [0, 4.3, 0],
  },
  {
    key: 'admin',
    label: 'Administration & Finance',
    floor: 'Level 3 · North Executive Wing',
    module: 'Billing, Inventory & Analytics',
    summary:
      'Central operational oversight covering UGX invoicing, insurance claims, stock ledgers, and analytics.',
    capabilities: [
      'Itemized UGX billing & reconciliation',
      'Corporate insurance claim tracking',
      'Role-based facility administration',
    ],
    position: [2.2, 4.75, -1.6],
    cameraPos: [9.5, 7.6, -9.8],
    target: [1.5, 4.2, -1.2],
  },
];

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function segmentProgress(global: number, start: number, end: number): number {
  return easeOutCubic((global - start) / Math.max(0.001, end - start));
}

function createFacadeCanvasTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isDark ? '#0f2d23' : '#1f5341';
    ctx.fillRect(0, 0, 512, 512);
    // Horizontal spandrel bands + subtle vertical glass bays
    for (let row = 0; row < 4; row++) {
      const y = row * 128;
      // Glass pane gradient
      const grad = ctx.createLinearGradient(0, y, 0, y + 102);
      grad.addColorStop(0, isDark ? '#1e5c47' : '#8fd3b8');
      grad.addColorStop(0.55, isDark ? '#144435' : '#4fa380');
      grad.addColorStop(1, isDark ? '#0c2a20' : '#2a6f54');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y + 8, 512, 96);

      // Subtle interior warm room illumination variation
      for (let col = 0; col < 8; col++) {
        const lit = (row * 5 + col * 3) % 7 === 0 || (row + col) % 4 === 0;
        if (lit) {
          ctx.fillStyle = isDark ? 'rgba(110, 231, 168, 0.22)' : 'rgba(235, 252, 244, 0.35)';
          ctx.fillRect(col * 64 + 8, y + 18, 48, 76);
        }
        // Vertical mullion
        ctx.fillStyle = isDark ? '#0a1f18' : '#123F30';
        ctx.fillRect(col * 64, y, 5, 128);
      }

      // Horizontal floor slab spandrel
      ctx.fillStyle = isDark ? '#1b362c' : '#dce9e1';
      ctx.fillRect(0, y + 104, 512, 24);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRoadCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#26322d';
    ctx.fillRect(0, 0, 512, 128);
    // Subtle asphalt grain
    for (let i = 0; i < 600; i++) {
      const gx = (i * 73) % 512;
      const gy = (i * 41) % 128;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(gx, gy, 3, 2);
    }
    // Edge markings
    ctx.fillStyle = 'rgba(220,233,225,0.55)';
    ctx.fillRect(0, 8, 512, 4);
    ctx.fillRect(0, 116, 512, 4);
    // Dashed center line
    ctx.fillStyle = 'rgba(242,251,246,0.68)';
    for (let x = 16; x < 512; x += 64) {
      ctx.fillRect(x, 62, 34, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createParkingCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#283630';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(220,233,225,0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 6; i++) {
      const x = 16 + i * 80;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 232);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.lineTo(496, 24);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d2e23';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#6ee7a8';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = '#6ee7a8';
    ctx.fillRect(36, 40, 14, 48);
    ctx.fillRect(19, 57, 48, 14);

    ctx.fillStyle = '#f2fbf6';
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NVA MEDICAL CENTRE', 90, 66);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '500 18px "DM Sans", sans-serif';
    ctx.fillText('DIGITAL HEALTHCARE CAMPUS', 92, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reusable scratch vectors to eliminate GC in tick()
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

export function HospitalConstructionScene({
  mode = 'construction',
  externalProgress,
  selectedDepartment,
  onSelectDepartment,
  onProgressChange,
  heightClass = 'min-h-[420px] sm:min-h-[500px] lg:min-h-[560px]',
}: {
  mode?: 'construction' | 'explorer';
  externalProgress?: number;
  selectedDepartment?: string | null;
  onSelectDepartment?: (deptKey: string) => void;
  onProgressChange?: (progress: number) => void;
  heightClass?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [autoPlay, setAutoPlay] = useState(mode === 'construction');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [localProgress, setLocalProgress] = useState(mode === 'explorer' ? 1 : 0.72);
  const [activeDeptKey, setActiveDeptKey] = useState<string | null>(selectedDepartment ?? null);

  const progressRef = useRef(mode === 'explorer' ? 1 : 0.72);
  const targetProgressRef = useRef(mode === 'explorer' ? 1 : 0.72);
  const autoPlayRef = useRef(mode === 'construction');
  const modeRef = useRef(mode);
  const selectedDeptRef = useRef<string | null>(selectedDepartment ?? null);
  const externalProgressRef = useRef<number | undefined>(externalProgress);
  const userInteractingRef = useRef(false);
  const cameraGoalActiveRef = useRef(false);
  const onProgressChangeRef = useRef(onProgressChange);
  const onSelectDepartmentRef = useRef(onSelectDepartment);

  onProgressChangeRef.current = onProgressChange;
  onSelectDepartmentRef.current = onSelectDepartment;
  modeRef.current = mode;
  autoPlayRef.current = autoPlay;

  useEffect(() => {
    if (selectedDepartment !== undefined) {
      setActiveDeptKey(selectedDepartment);
      selectedDeptRef.current = selectedDepartment;
      cameraGoalActiveRef.current = Boolean(selectedDepartment);
    }
  }, [selectedDepartment]);

  useEffect(() => {
    externalProgressRef.current = externalProgress;
    if (typeof externalProgress === 'number' && Number.isFinite(externalProgress)) {
      const clamped = Math.max(0, Math.min(1, externalProgress));
      targetProgressRef.current = clamped;
      setLocalProgress(clamped);
    }
  }, [externalProgress]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setAutoPlay(false);
        autoPlayRef.current = false;
      }
      const listener = (e: MediaQueryListEvent) => {
        setReducedMotion(e.matches);
        if (e.matches) {
          setAutoPlay(false);
          autoPlayRef.current = false;
        }
      };
      mq.addEventListener?.('change', listener);
      return () => mq.removeEventListener?.('change', listener);
    }
  }, []);

  const currentProgress = typeof externalProgress === 'number' ? externalProgress : localProgress;
  const activeStage =
    [...CONSTRUCTION_STAGES].reverse().find((s) => currentProgress + 0.03 >= s.progress) ??
    CONSTRUCTION_STAGES[0];
  const currentDept =
    HOSPITAL_DEPARTMENTS.find((d) => d.key === (selectedDepartment ?? activeDeptKey)) ?? null;

  const jumpToStage = (stage: ConstructionStageSpec) => {
    setAutoPlay(false);
    autoPlayRef.current = false;
    targetProgressRef.current = stage.progress;
    setLocalProgress(stage.progress);
    onProgressChangeRef.current?.(stage.progress);
    cameraGoalActiveRef.current = false;
  };

  const resetCamera = () => {
    setActiveDeptKey(null);
    selectedDeptRef.current = null;
    cameraGoalActiveRef.current = true;
    onSelectDepartmentRef.current?.('');
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!probeGl) {
      setWebglUnavailable(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl(probeGl as WebGLRenderingContext);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const initW = container.clientWidth || 720;
    const initH = container.clientHeight || 480;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => setWebglUnavailable(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#0b241b');
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2('#0b241b', 0.021);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 140);
    camera.position.set(12.8, 7.6, 14.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 6.5;
    controls.maxDistance = 30;
    controls.enablePan = false;
    controls.target.set(0, 2.0, 0);
    controls.update();

    const onControlStart = () => {
      userInteractingRef.current = true;
      cameraGoalActiveRef.current = false;
    };
    const onControlEnd = () => {
      userInteractingRef.current = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // 3-point warm/cool architectural lighting rig
    const hemi = new THREE.HemisphereLight('#d6efe2', '#0a1f18', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e4', 2.15);
    keyLight.position.set(15, 22, 13);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 55;
      const d = 18;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#6ee7a8', 1.2);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    const atriumGlow = new THREE.PointLight('#34d399', 2.6, 16);
    atriumGlow.position.set(0, 2.5, 2.8);
    scene.add(atriumGlow);

    // Disposable tracking
    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      disposables.push(t);
      return t;
    };

    const facadeTex = trackTex(createFacadeCanvasTexture(true));
    const roadTex = trackTex(createRoadCanvasTexture());
    const parkingTex = trackTex(createParkingCanvasTexture());
    const signTex = trackTex(createSignCanvasTexture());

    // Materials (varied roughness >= 0.25 and metalness between adjacent parts)
    const groundMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#0f281f', roughness: 0.92, metalness: 0.04 }),
    );
    const lawnMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b4735', roughness: 0.88, metalness: 0.02 }),
    );
    const roadMat = trackMat(
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.86, metalness: 0.05 }),
    );
    const parkingMat = trackMat(
      new THREE.MeshStandardMaterial({ map: parkingTex, roughness: 0.88, metalness: 0.04 }),
    );
    const concreteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#c8d6cf', roughness: 0.72, metalness: 0.08 }),
    );
    const concreteDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#455951', roughness: 0.78, metalness: 0.12 }),
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#b7c9c0', roughness: 0.28, metalness: 0.84 }),
    );
    const emeraldMetalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#398653', roughness: 0.26, metalness: 0.68 }),
    );
    const forestAccentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#123f30', roughness: 0.34, metalness: 0.55 }),
    );
    const glassCurtainMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: facadeTex,
        roughness: 0.16,
        metalness: 0.52,
        emissive: '#0e402f',
        emissiveIntensity: 0.26,
      }),
    );
    const atriumGlassMat = trackMat(
      isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: '#a7f3d0',
            roughness: 0.12,
            metalness: 0.35,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          })
        : new THREE.MeshPhysicalMaterial({
            color: '#a7f3d0',
            roughness: 0.08,
            metalness: 0.06,
            transmission: 0.68,
            thickness: 0.5,
            ior: 1.48,
            transparent: true,
            opacity: 0.82,
            depthWrite: false,
          }),
    );
    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#6ee7a8',
        emissive: '#10b981',
        emissiveIntensity: 1.15,
        roughness: 0.18,
        metalness: 0.25,
      }),
    );
    const signMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: '#123f30',
        emissiveMap: signTex,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.2,
      }),
    );

    // ─── STAGE 1: Outdoor Campus Terrain, Roads, Survey Grid ───────────────────
    const groundPlane = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(65, 64)), groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.02;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    const campusGrid = new THREE.GridHelper(28, 28, '#2ea861', '#1a3f30');
    campusGrid.position.y = 0.01;
    (campusGrid.material as THREE.Material).opacity = 0.35;
    (campusGrid.material as THREE.Material).transparent = true;
    scene.add(campusGrid);

    // External access road & loop apron (offset in Y to prevent Z-fighting)
    const mainRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(36, 3.2)), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.02, 7.6);
    mainRoad.receiveShadow = true;
    scene.add(mainRoad);

    const dropOffDrive = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.5, 2.5)), roadMat);
    dropOffDrive.rotation.x = -Math.PI / 2;
    dropOffDrive.position.set(0, 0.025, 4.9);
    dropOffDrive.receiveShadow = true;
    scene.add(dropOffDrive);

    // Parking infrastructure lot
    const parkingLot = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.6, 3.8)), parkingMat);
    parkingLot.rotation.x = -Math.PI / 2;
    parkingLot.position.set(8.2, 0.026, 4.2);
    parkingLot.receiveShadow = true;
    scene.add(parkingLot);

    // Landscaped turf pads
    const lawnFrontLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 0.08, 3.6)), lawnMat);
    lawnFrontLeft.position.set(-8.1, 0.04, 4.2);
    lawnFrontLeft.receiveShadow = true;
    scene.add(lawnFrontLeft);

    const lawnRear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 0.08, 4.2)), lawnMat);
    lawnRear.position.set(0, 0.04, -5.2);
    lawnRear.receiveShadow = true;
    scene.add(lawnRear);

    // ─── STAGE 2: Foundation Slab & Footings ───────────────────────────────────
    const foundationGroup = new THREE.Group();
    scene.add(foundationGroup);

    const mainSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.28, 6.2)), concreteDarkMat);
    mainSlab.position.y = 0.14;
    mainSlab.receiveShadow = true;
    mainSlab.castShadow = true;
    foundationGroup.add(mainSlab);

    const entranceApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.16, 1.8)), concreteMat);
    entranceApron.position.set(0, 0.08, 3.65);
    entranceApron.receiveShadow = true;
    foundationGroup.add(entranceApron);

    // Footing pads along grid
    const footingGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.34, 0.65));
    const colXs = [-4.6, -2.3, 0, 2.3, 4.6];
    const colZs = [-2.4, 0, 2.4];
    for (const x of colXs) {
      for (const z of colZs) {
        const footing = new THREE.Mesh(footingGeo, concreteMat);
        footing.position.set(x, 0.17, z);
        foundationGroup.add(footing);
      }
    }

    // ─── STAGE 3: Structural Frame (Columns + 4 Floor Plates + Atrium Core) ────
    const frameGroup = new THREE.Group();
    scene.add(frameGroup);

    const columnMeshes: THREE.Mesh[] = [];
    const columnGeo = trackGeo(new THREE.BoxGeometry(0.24, 5.2, 0.24));
    for (const x of colXs) {
      for (const z of colZs) {
        const col = new THREE.Mesh(columnGeo, steelMat);
        col.position.set(x, 2.86, z);
        col.castShadow = true;
        frameGroup.add(col);
        columnMeshes.push(col);
      }
    }

    // Central elevator / stair core shaft
    const coreShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 5.5, 2.2)), concreteDarkMat);
    coreShaft.position.set(0, 3.0, -0.8);
    coreShaft.castShadow = true;
    frameGroup.add(coreShaft);

    // 4 progressive floor slabs (Ground ceiling / L1 / L2 / L3 / Roof deck)
    const floorPlates: THREE.Mesh[] = [];
    const plateSpecs = [
      { w: 10.6, d: 5.9, y: 1.5, x: 0 },
      { w: 10.6, d: 5.9, y: 2.8, x: 0 },
      { w: 9.8, d: 5.4, y: 4.1, x: 0 },
      { w: 8.6, d: 4.9, y: 5.35, x: 0 },
    ];
    plateSpecs.forEach((ps) => {
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ps.w, 0.2, ps.d)), concreteMat);
      slab.position.set(ps.x, ps.y, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      frameGroup.add(slab);
      floorPlates.push(slab);
    });

    // ─── STAGE 4: Glass Facades, Exterior Fins & Architectural Envelope ────────
    const envelopeGroup = new THREE.Group();
    scene.add(envelopeGroup);

    const floorVolumes: THREE.Mesh[] = [];
    const volumeSpecs = [
      { w: 10.1, h: 1.16, d: 5.4, y: 0.85 },
      { w: 10.1, h: 1.16, d: 5.4, y: 2.15 },
      { w: 9.3, h: 1.16, d: 4.9, y: 3.45 },
      { w: 8.1, h: 1.1, d: 4.4, y: 4.7 },
    ];
    volumeSpecs.forEach((vs) => {
      const vol = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(vs.w, vs.h, vs.d)), glassCurtainMat);
      vol.position.y = vs.y;
      vol.castShadow = true;
      envelopeGroup.add(vol);
      floorVolumes.push(vol);
    });

    // Architectural emerald vertical louver fins along front facade
    const louverGeo = trackGeo(new THREE.BoxGeometry(0.11, 3.85, 0.34));
    for (let i = -4; i <= 4; i++) {
      if (Math.abs(i) < 1) continue;
      const fin = new THREE.Mesh(louverGeo, emeraldMetalMat);
      fin.position.set(i * 1.1, 2.75, 2.8);
      fin.castShadow = true;
      envelopeGroup.add(fin);
    }

    // Double-height transparent glass atrium bay front
    const atriumBay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 5.1, 1.05)), atriumGlassMat);
    atriumBay.position.set(0, 2.85, 2.55);
    atriumBay.renderOrder = 2;
    envelopeGroup.add(atriumBay);

    // ─── STAGE 5: Completed Medical Centre Details, Canopy, Roof Crest, Cars, Trees
    const completionGroup = new THREE.Group();
    scene.add(completionGroup);

    // Grand Reception Canopy
    const canopyTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.18, 2.1)), forestAccentMat);
    canopyTop.position.set(0, 1.55, 3.6);
    canopyTop.castShadow = true;
    completionGroup.add(canopyTop);

    const canopyStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.06, 0.08)), glowMat);
    canopyStrip.position.set(0, 1.47, 4.62);
    completionGroup.add(canopyStrip);

    const canopyPillarL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 1.45, 16)), steelMat);
    canopyPillarL.position.set(-2.0, 0.78, 4.3);
    const canopyPillarR = canopyPillarL.clone();
    canopyPillarR.position.x = 2.0;
    completionGroup.add(canopyPillarL, canopyPillarR);

    // Glowing entrance signage fascia
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.72, 0.14)), signMat);
    signBoard.position.set(0, 2.05, 3.12);
    completionGroup.add(signBoard);

    // Emergency Ambulance Bay Wing Canopy (West)
    const ambCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.16, 2.5)), emeraldMetalMat);
    ambCanopy.position.set(-6.1, 1.52, 1.3);
    ambCanopy.castShadow = true;
    completionGroup.add(ambCanopy);

    const ambPillarA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.45, 12)), steelMat);
    ambPillarA.position.set(-7.1, 0.76, 2.3);
    const ambPillarB = ambPillarA.clone();
    ambPillarB.position.z = 0.3;
    completionGroup.add(ambPillarA, ambPillarB);

    // Rooftop Crown, Helipad / Solar Penthouse & Illuminated Medical Cross
    const penthouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.75, 2.8)), forestAccentMat);
    penthouse.position.set(0, 5.82, -0.4);
    penthouse.castShadow = true;
    completionGroup.add(penthouse);

    const solarPanelGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.06, 1.8));
    const solarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#173847', roughness: 0.2, metalness: 0.85 }),
    );
    for (let i = -1; i <= 1; i += 2) {
      const sp = new THREE.Mesh(solarPanelGeo, solarMat);
      sp.position.set(i * 3.0, 5.54, 0.2);
      sp.rotation.x = 0.18;
      completionGroup.add(sp);
    }

    const roofCrossGroup = new THREE.Group();
    roofCrossGroup.position.set(0, 6.75, 1.1);
    const rcV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.88, 0.18)), glowMat);
    const rcH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.28, 0.18)), glowMat);
    roofCrossGroup.add(rcV, rcH);
    completionGroup.add(roofCrossGroup);

    // Grounded Instanced Composite Trees around campus perimeter
    const treePositions: Array<[number, number, number]> = [
      [-10.4, 0, 3.8], [-8.8, 0, 4.9], [-6.5, 0, 3.6], [-9.2, 0, -4.6], [-5.2, 0, -5.6],
      [-1.8, 0, -5.4], [2.4, 0, -5.7], [6.2, 0, -5.1], [9.4, 0, -4.2], [11.2, 0, -1.5],
      [11.6, 0, 2.5], [-11.5, 0, -1.2], [-10.8, 0, -5.2], [10.6, 0, -6.2],
      [-14.5, 0, 5.2], [14.2, 0, 5.4], [-15.8, 0, -4.5], [15.2, 0, -5.2],
      [-7.5, 0, -9.2], [0.5, 0, -10.5], [8.5, 0, -9.4], [-12.2, 0, -8.8], [12.5, 0, -8.6],
    ];
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.0, 8));
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#473628', roughness: 0.92 }));
    const foliageGeo = trackGeo(new THREE.IcosahedronGeometry(0.68, 1));
    const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 }));
    const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crownsInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
    treePositions.forEach(([tx, ty, tz], idx) => {
      const s = 0.85 + ((idx * 37) % 30) / 100;
      _pos.set(tx, ty + 0.5 * s, tz);
      _scale.set(s, s, s);
      _mat4.compose(_pos, _quat, _scale);
      trunksInst.setMatrixAt(idx, _mat4);

      _pos.set(tx, ty + 1.25 * s, tz);
      _scale.set(s * 1.15, s * 1.25, s * 1.15);
      _mat4.compose(_pos, _quat, _scale);
      crownsInst.setMatrixAt(idx, _mat4);

      _color.set(idx % 3 === 0 ? '#2b6f4e' : idx % 3 === 1 ? '#398653' : '#1f573d');
      crownsInst.setColorAt(idx, _color);
    });
    trunksInst.computeBoundingSphere();
    crownsInst.computeBoundingSphere();
    completionGroup.add(trunksInst, crownsInst);

    // Subtle parked minimalist vehicles + ambulance in bay
    const makeVehicle = (colorHex: string, x: number, z: number, rotY = 0, isAmbulance = false) => {
      const g = new THREE.Group();
      const bodyMat = trackMat(
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 }),
      );
      const cabinMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#1b2b25', roughness: 0.15, metalness: 0.65 }),
      );
      const len = isAmbulance ? 2.15 : 1.55;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.38, len)), bodyMat);
      body.position.y = 0.3;
      const cabin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, isAmbulance ? 0.52 : 0.3, isAmbulance ? 1.5 : 0.85)),
        isAmbulance ? bodyMat : cabinMat,
      );
      cabin.position.set(0, isAmbulance ? 0.66 : 0.58, isAmbulance ? -0.2 : -0.05);
      g.add(body, cabin);
      if (isAmbulance) {
        const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.1, 1.4)), glowMat);
        stripe.position.set(0, 0.56, -0.2);
        g.add(stripe);
      }
      g.position.set(x, 0.03, z);
      g.rotation.y = rotY;
      return g;
    };
    completionGroup.add(
      makeVehicle('#e2ece7', -6.1, 1.6, Math.PI / 2, true),
      makeVehicle('#dce9e1', 5.4, 4.2, 0),
      makeVehicle('#398653', 7.4, 4.2, 0),
      makeVehicle('#94a89e', 9.4, 4.2, 0),
      makeVehicle('#123f30', -2.6, 7.2, Math.PI / 2),
    );

    // ─── STAGE 6 & 7: Digital Healthcare Transformation Holographic Layer ──────
    const digitalGroup = new THREE.Group();
    scene.add(digitalGroup);

    const holoRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#6ee7a8',
        transparent: true,
        opacity: 0.45,
      }),
    );
    const orbitRingOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(8.6, 0.035, 12, 128)), holoRingMat);
    orbitRingOuter.rotation.x = Math.PI / 2;
    orbitRingOuter.position.y = 0.25;
    digitalGroup.add(orbitRingOuter);

    const orbitRingSky = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(7.2, 0.025, 12, 128)), holoRingMat);
    orbitRingSky.rotation.x = Math.PI / 2.2;
    orbitRingSky.position.y = 3.2;
    digitalGroup.add(orbitRingSky);

    // Interactive department markers + pulsing network arcs
    const markerMeshes: Array<{
      key: string;
      group: THREE.Group;
      core: THREE.Mesh;
      ring: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
    }> = [];

    const pulseArcs: Array<{ curve: THREE.QuadraticBezierCurve3; bead: THREE.Mesh; speed: number; offset: number }> = [];
    const hubCenter = new THREE.Vector3(0, 6.75, 1.1);

    HOSPITAL_DEPARTMENTS.forEach((dept, idx) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(...dept.position);

      const mMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#6ee7a8',
          emissive: '#10b981',
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.4,
        }),
      );
      const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), mMat);
      core.userData = { deptKey: dept.key };
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.028, 12, 32)), holoRingMat);
      ring.rotation.x = Math.PI / 2;
      mGroup.add(core, ring);
      digitalGroup.add(mGroup);

      markerMeshes.push({ key: dept.key, group: mGroup, core, ring, mat: mMat });

      // Curved data conduit linking department node to rooftop digital hub
      const pStart = new THREE.Vector3(...dept.position);
      const pMid = pStart.clone().lerp(hubCenter, 0.5);
      pMid.y += 1.4 + (idx % 2) * 0.45;
      const curve = new THREE.QuadraticBezierCurve3(pStart, pMid, hubCenter);
      const arcPoints = curve.getPoints(28);
      const arcGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(arcPoints));
      const arcLine = new THREE.Line(
        arcGeo,
        trackMat(
          new THREE.LineBasicMaterial({
            color: '#6ee7a8',
            transparent: true,
            opacity: 0.45,
          }),
        ),
      );
      digitalGroup.add(arcLine);

      const bead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 10)), glowMat);
      digitalGroup.add(bead);
      pulseArcs.push({ curve, bead, speed: 0.26 + (idx % 3) * 0.07, offset: idx / HOSPITAL_DEPARTMENTS.length });
    });

    // Click raycasting onto department markers
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // drag, not click
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(markerMeshes.map((m) => m.core), false);
      if (hits.length > 0) {
        const key = hits[0].object.userData.deptKey as string;
        if (key) {
          setActiveDeptKey(key);
          selectedDeptRef.current = key;
          cameraGoalActiveRef.current = true;
          onSelectDepartmentRef.current?.(key);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver (deferred via rAF with updateStyle=false to prevent ResizeObserver loop errors)
    let resizeRafId = 0;
    let lastW = container.clientWidth || 0;
    let lastH = container.clientHeight || 0;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 280);
      const h = Math.max(Math.round(entry.contentRect.height), 260);
      if (w === lastW && h === lastH) return;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (cancelled) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    });
    ro.observe(container);

    // Apply construction stage visibility / transforms smoothly
    const applyConstructionProgress = (p: number) => {
      const sFoundation = segmentProgress(p, 0.08, 0.24);
      const sFrame = segmentProgress(p, 0.22, 0.44);
      const sEnvelope = segmentProgress(p, 0.4, 0.62);
      const sComplete = segmentProgress(p, 0.58, 0.78);
      const sDigital = segmentProgress(p, 0.74, 0.96);

      foundationGroup.visible = sFoundation > 0.001;
      foundationGroup.scale.set(1, Math.max(0.01, sFoundation), 1);

      frameGroup.visible = sFrame > 0.001;
      coreShaft.scale.set(1, Math.max(0.01, sFrame), 1);
      coreShaft.position.y = 0.28 + 2.72 * Math.max(0.01, sFrame);
      columnMeshes.forEach((col, i) => {
        const local = segmentProgress(sFrame, (i % 5) * 0.06, 0.72 + (i % 5) * 0.05);
        col.scale.y = Math.max(0.01, local);
        col.position.y = 0.26 + 2.6 * Math.max(0.01, local);
      });
      floorPlates.forEach((slab, idx) => {
        const start = idx * 0.14;
        const local = segmentProgress(sFrame, start, start + 0.45);
        slab.visible = local > 0.01;
        slab.scale.set(Math.max(0.01, local), 1, Math.max(0.01, local));
      });

      envelopeGroup.visible = sEnvelope > 0.001;
      floorVolumes.forEach((vol, idx) => {
        const start = idx * 0.15;
        const local = segmentProgress(sEnvelope, start, start + 0.5);
        vol.visible = local > 0.01;
        vol.scale.set(1, Math.max(0.01, local), 1);
      });
      atriumBay.scale.set(1, Math.max(0.01, sEnvelope), 1);

      completionGroup.visible = sComplete > 0.001;
      completionGroup.scale.setScalar(0.86 + 0.14 * sComplete);
      completionGroup.position.y = (1 - sComplete) * -0.5;

      digitalGroup.visible = sDigital > 0.001;
      orbitRingOuter.scale.setScalar(0.65 + 0.35 * sDigital);
      orbitRingSky.scale.setScalar(0.65 + 0.35 * sDigital);
      holoRingMat.opacity = 0.45 * sDigital;
      markerMeshes.forEach((m) => {
        m.group.scale.setScalar(Math.max(0.01, sDigital));
      });
      atriumGlow.intensity = 1.1 + 1.8 * sDigital;
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let cancelled = false;
    let lastEmit = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (cancelled) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (cancelled) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (modeRef.current === 'construction' && autoPlayRef.current && externalProgressRef.current === undefined) {
        targetProgressRef.current += dt * 0.085;
        if (targetProgressRef.current > 1.08) {
          targetProgressRef.current = 0.02;
        }
        const clampedDisplay = Math.min(1, targetProgressRef.current);
        if (elapsed - lastEmit > 0.14) {
          lastEmit = elapsed;
          setLocalProgress(clampedDisplay);
        }
      }

      const desiredP = Math.min(1, Math.max(0, targetProgressRef.current));
      progressRef.current = THREE.MathUtils.damp(progressRef.current, desiredP, 6.0, dt);
      applyConstructionProgress(progressRef.current);

      // Gentle ambient rotation & digital pulse motion
      if (!reducedMotion) {
        roofCrossGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.28;
        orbitRingSky.rotation.z = elapsed * 0.12;
        orbitRingOuter.rotation.z = -elapsed * 0.08;

        markerMeshes.forEach((m, idx) => {
          const isSelected = selectedDeptRef.current === m.key;
          m.core.rotation.y = elapsed * 1.1 + idx;
          m.ring.rotation.z = -elapsed * 0.9;
          const baseScale = isSelected ? 1.5 : 1.0;
          const s = THREE.MathUtils.damp(m.core.scale.x, baseScale, 6, dt);
          m.core.scale.setScalar(s);
          m.mat.emissiveIntensity = THREE.MathUtils.damp(
            m.mat.emissiveIntensity,
            isSelected ? 2.1 : 0.85,
            6,
            dt,
          );
        });

        pulseArcs.forEach((arc) => {
          const t = (elapsed * arc.speed + arc.offset) % 1;
          arc.curve.getPointAt(t, arc.bead.position);
        });
      }

      // Smooth damped camera focus on selected department or gentle cinematic drift
      if (cameraGoalActiveRef.current && !userInteractingRef.current) {
        const dept = HOSPITAL_DEPARTMENTS.find((d) => d.key === selectedDeptRef.current);
        if (dept) {
          _camGoal.set(...dept.cameraPos);
          _targetGoal.set(...dept.target);
        } else {
          _camGoal.set(12.8, 7.6, 14.5);
          _targetGoal.set(0, 2.0, 0);
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 3.8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 3.8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 3.8, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 3.8, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 3.8, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 3.8, dt);
        if (camera.position.distanceTo(_camGoal) < 0.08 && controls.target.distanceTo(_targetGoal) < 0.08) {
          cameraGoalActiveRef.current = false;
        }
      } else if (!userInteractingRef.current && !reducedMotion && !isSoftwareGl && modeRef.current === 'construction') {
        const angle = elapsed * 0.09 + 0.72;
        const radius = 17.5 - progressRef.current * 2.1;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, Math.sin(angle) * radius, 1.4, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, Math.cos(angle) * radius, 1.4, dt);
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          5.8 + progressRef.current * 2.4,
          1.4,
          dt,
        );
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  return (
    <div
      className={`relative w-full h-full ${heightClass} rounded-2xl overflow-hidden border border-[#26463A] bg-[#0B241B] shadow-[0_18px_48px_-18px_rgba(9,33,24,0.6)]`}
    >
      {/* Isolated WebGL mount container */}
      {!webglUnavailable ? (
        <div
          ref={mountRef}
          className={`w-full h-full ${heightClass} cursor-grab active:cursor-grabbing`}
        />
      ) : (
        <img
          src={NVA_HERO_URL}
          alt="NVA Digital Health modern healthcare centre visual"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      )}

      {/* Minimal Top-Left Stage Badge (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 max-w-[min(360px,calc(100%-1.75rem))] rounded-xl bg-[#071a13]/92 border border-white/12 px-3.5 py-2.5">
        <div className="text-[11px] font-medium text-[#6EE7A8]">
          {mode === 'explorer'
            ? 'Interactive 3D Facility Explorer · Click Nodes or Drag'
            : `${Math.round(currentProgress * 100)}% Built · Drag to Orbit`}
        </div>
        <div className="font-display text-sm font-semibold text-white mt-0.5 leading-snug">
          {mode === 'explorer' && currentDept ? currentDept.label : activeStage.title}
        </div>
        <p className="text-[11px] text-[#DCE9E1]/85 mt-0.5 leading-snug">
          {mode === 'explorer' && currentDept
            ? `${currentDept.floor} — ${currentDept.summary}`
            : activeStage.description}
        </p>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,820px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((v) => !v)}
          className="inline-flex items-center gap-1 rounded-t-lg bg-[#071a13]/94 border border-b-0 border-white/15 px-3 py-1 text-[11px] font-medium text-[#DCE9E1] hover:text-white cursor-pointer"
          aria-expanded={!hudCollapsed}
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Show Controls
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-xl bg-[#071a13]/95 border border-white/15 p-2.5 space-y-2">
            {mode === 'construction' ? (
              <>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-[#398653] hover:bg-[#2EA861] text-white shrink-0 cursor-pointer"
                    aria-label={autoPlay ? 'Pause construction sequence' : 'Play construction sequence'}
                  >
                    {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(currentProgress * 100)}
                    onChange={(e) => {
                      const nextP = Number(e.target.value) / 100;
                      setAutoPlay(false);
                      autoPlayRef.current = false;
                      targetProgressRef.current = nextP;
                      setLocalProgress(nextP);
                      onProgressChangeRef.current?.(nextP);
                    }}
                    aria-label="Healthcare centre construction progress"
                    className="flex-1 accent-[#34D399] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={resetCamera}
                    className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-white/15 text-[#DCE9E1] hover:bg-white/10 shrink-0 cursor-pointer"
                    title="Reset Camera Angle"
                    aria-label="Reset camera angle"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {CONSTRUCTION_STAGES.map((stage) => {
                    const isActive = activeStage.id === stage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => jumpToStage(stage)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#398653] text-white'
                            : 'text-[#DCE9E1]/80 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span>{stage.id}.</span>
                        <span>{stage.label}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={resetCamera}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    !activeDeptKey
                      ? 'bg-[#398653] text-white'
                      : 'text-[#DCE9E1]/85 hover:bg-white/10'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Full Campus
                </button>
                {HOSPITAL_DEPARTMENTS.map((dept) => {
                  const isActive = (selectedDepartment ?? activeDeptKey) === dept.key;
                  return (
                    <button
                      key={dept.key}
                      type="button"
                      onClick={() => {
                        setActiveDeptKey(dept.key);
                        selectedDeptRef.current = dept.key;
                        cameraGoalActiveRef.current = true;
                        onSelectDepartmentRef.current?.(dept.key);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#398653] text-white'
                          : 'text-[#DCE9E1]/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Building2 className="h-3 w-3" />
                      {dept.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    targetProgressRef.current = targetProgressRef.current > 0.85 ? 0.38 : 1;
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 text-[#6EE7A8] border border-[#6EE7A8]/30 hover:bg-[#398653]/25 cursor-pointer"
                  title="Toggle structural cutaway view"
                >
                  <Layers className="h-3 w-3" />
                  Frame View
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
