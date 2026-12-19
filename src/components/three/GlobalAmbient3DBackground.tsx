import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface GlobalAmbient3DBackgroundProps {
  activePage: string;
  isDark: boolean;
}

interface PageScenePreset {
  camPos: [number, number, number];
  lookAt: [number, number, number];
  archOpacity: number;
  wireOpacity: number;
  archScale: number;
  archOffsetX: number;
  ecosystemOpacity: number;
  ecoScale: number;
  uiPanelsOpacity: number;
  particleOpacity: number;
  scrimLight: number; // subtle readability veil strength in light theme
  scrimDark: number; // subtle readability veil strength in dark theme
  fogDensity: number;
}

const DEFAULT_PRESET: PageScenePreset = {
  camPos: [10.5, 5.2, 16.5],
  lookAt: [0, 1.8, 0],
  archOpacity: 0.44,
  wireOpacity: 0.36,
  archScale: 1.0,
  archOffsetX: 2.2,
  ecosystemOpacity: 0.56,
  ecoScale: 1.0,
  uiPanelsOpacity: 0.0,
  particleOpacity: 0.62,
  scrimLight: 0.36,
  scrimDark: 0.32,
  fogDensity: 0.026,
};

const PAGE_PRESETS: Record<string, PageScenePreset> = {
  // Cinematic flagship healthcare centre + ecosystem
  home: {
    camPos: [9.8, 4.9, 15.8],
    lookAt: [0, 2.0, 0],
    archOpacity: 0.58,
    wireOpacity: 0.4,
    archScale: 1.06,
    archOffsetX: 1.8,
    ecosystemOpacity: 0.64,
    ecoScale: 1.02,
    uiPanelsOpacity: 0.14,
    particleOpacity: 0.72,
    scrimLight: 0.34,
    scrimDark: 0.28,
    fogDensity: 0.024,
  },
  // Visionary architectural elevation + connected network
  about: {
    camPos: [-10.2, 6.2, 16.2],
    lookAt: [0.5, 2.1, 0],
    archOpacity: 0.46,
    wireOpacity: 0.48,
    archScale: 0.96,
    archOffsetX: -2.0,
    ecosystemOpacity: 0.62,
    ecoScale: 1.08,
    uiPanelsOpacity: 0.1,
    particleOpacity: 0.66,
    scrimLight: 0.44,
    scrimDark: 0.38,
    fogDensity: 0.027,
  },
  // Floating decorative software dashboard planes + clinical grid
  services: {
    camPos: [8.4, 4.4, 15.0],
    lookAt: [0, 1.8, 0],
    archOpacity: 0.32,
    wireOpacity: 0.34,
    archScale: 0.9,
    archOffsetX: 2.8,
    ecosystemOpacity: 0.48,
    ecoScale: 0.95,
    uiPanelsOpacity: 0.78,
    particleOpacity: 0.64,
    scrimLight: 0.44,
    scrimDark: 0.36,
    fogDensity: 0.027,
  },
  // High-definition architectural wireframe & digital network
  technology: {
    camPos: [6.5, 5.6, 13.8],
    lookAt: [0, 2.0, 0],
    archOpacity: 0.28,
    wireOpacity: 0.85,
    archScale: 1.05,
    archOffsetX: 0.6,
    ecosystemOpacity: 0.76,
    ecoScale: 1.12,
    uiPanelsOpacity: 0.28,
    particleOpacity: 0.78,
    scrimLight: 0.4,
    scrimDark: 0.34,
    fogDensity: 0.024,
  },
  // Six-stakeholder ecosystem prominent as visual anchor
  ecosystem: {
    camPos: [0.6, 5.8, 14.8],
    lookAt: [0, 1.5, 0],
    archOpacity: 0.22,
    wireOpacity: 0.28,
    archScale: 0.82,
    archOffsetX: 0,
    ecosystemOpacity: 0.92,
    ecoScale: 1.26,
    uiPanelsOpacity: 0.16,
    particleOpacity: 0.75,
    scrimLight: 0.4,
    scrimDark: 0.3,
    fogDensity: 0.025,
  },
  // Projects / case studies / developments: crisp construction wireframes
  cases: {
    camPos: [-8.6, 5.1, 15.2],
    lookAt: [0, 2.0, 0],
    archOpacity: 0.26,
    wireOpacity: 0.78,
    archScale: 1.02,
    archOffsetX: 2.0,
    ecosystemOpacity: 0.42,
    ecoScale: 0.96,
    uiPanelsOpacity: 0.24,
    particleOpacity: 0.56,
    scrimLight: 0.48,
    scrimDark: 0.42,
    fogDensity: 0.028,
  },
  clients: {
    camPos: [9.0, 5.4, 16.0],
    lookAt: [0, 1.8, 0],
    archOpacity: 0.42,
    wireOpacity: 0.46,
    archScale: 0.98,
    archOffsetX: 2.6,
    ecosystemOpacity: 0.55,
    ecoScale: 1.05,
    uiPanelsOpacity: 0.1,
    particleOpacity: 0.56,
    scrimLight: 0.46,
    scrimDark: 0.4,
    fogDensity: 0.028,
  },
  communities: {
    camPos: [-7.2, 6.4, 15.8],
    lookAt: [0, 1.4, 0],
    archOpacity: 0.26,
    wireOpacity: 0.3,
    archScale: 0.85,
    archOffsetX: -2.4,
    ecosystemOpacity: 0.78,
    ecoScale: 1.18,
    uiPanelsOpacity: 0.06,
    particleOpacity: 0.65,
    scrimLight: 0.46,
    scrimDark: 0.38,
    fogDensity: 0.027,
  },
  care: {
    camPos: [7.8, 4.6, 16.2],
    lookAt: [0, 1.8, 0],
    archOpacity: 0.36,
    wireOpacity: 0.32,
    archScale: 0.94,
    archOffsetX: 2.5,
    ecosystemOpacity: 0.58,
    ecoScale: 1.02,
    uiPanelsOpacity: 0.12,
    particleOpacity: 0.55,
    scrimLight: 0.48,
    scrimDark: 0.42,
    fogDensity: 0.028,
  },
  licensing: {
    camPos: [8.8, 4.8, 16.6],
    lookAt: [0, 1.8, 0],
    archOpacity: 0.28,
    wireOpacity: 0.34,
    archScale: 0.9,
    archOffsetX: 2.2,
    ecosystemOpacity: 0.44,
    ecoScale: 0.96,
    uiPanelsOpacity: 0.48,
    particleOpacity: 0.5,
    scrimLight: 0.52,
    scrimDark: 0.44,
    fogDensity: 0.03,
  },
  // Restrained, serene reading environments
  insights: {
    camPos: [-6.5, 6.0, 18.0],
    lookAt: [0, 1.6, 0],
    archOpacity: 0.14,
    wireOpacity: 0.2,
    archScale: 0.88,
    archOffsetX: 3.0,
    ecosystemOpacity: 0.38,
    ecoScale: 1.02,
    uiPanelsOpacity: 0.0,
    particleOpacity: 0.48,
    scrimLight: 0.58,
    scrimDark: 0.5,
    fogDensity: 0.034,
  },
  faqs: {
    camPos: [6.0, 5.8, 18.2],
    lookAt: [0, 1.6, 0],
    archOpacity: 0.14,
    wireOpacity: 0.18,
    archScale: 0.86,
    archOffsetX: -2.8,
    ecosystemOpacity: 0.34,
    ecoScale: 0.98,
    uiPanelsOpacity: 0.0,
    particleOpacity: 0.45,
    scrimLight: 0.58,
    scrimDark: 0.5,
    fogDensity: 0.034,
  },
  trust: {
    camPos: [-7.5, 5.2, 16.8],
    lookAt: [0, 1.8, 0],
    archOpacity: 0.22,
    wireOpacity: 0.4,
    archScale: 0.92,
    archOffsetX: 2.5,
    ecosystemOpacity: 0.46,
    ecoScale: 1.0,
    uiPanelsOpacity: 0.16,
    particleOpacity: 0.5,
    scrimLight: 0.52,
    scrimDark: 0.44,
    fogDensity: 0.03,
  },
  testimonials: {
    camPos: [7.2, 5.5, 17.5],
    lookAt: [0, 1.8, 0],
    archOpacity: 0.22,
    wireOpacity: 0.24,
    archScale: 0.9,
    archOffsetX: -2.6,
    ecosystemOpacity: 0.48,
    ecoScale: 1.06,
    uiPanelsOpacity: 0.08,
    particleOpacity: 0.52,
    scrimLight: 0.54,
    scrimDark: 0.46,
    fogDensity: 0.032,
  },
  // Calm, crisp contact backdrop keeping forms effortlessly readable
  contact: {
    camPos: [8.0, 4.9, 18.6],
    lookAt: [0, 1.7, 0],
    archOpacity: 0.18,
    wireOpacity: 0.24,
    archScale: 0.88,
    archOffsetX: 3.4,
    ecosystemOpacity: 0.4,
    ecoScale: 0.95,
    uiPanelsOpacity: 0.0,
    particleOpacity: 0.42,
    scrimLight: 0.6,
    scrimDark: 0.5,
    fogDensity: 0.035,
  },
};

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software|warp|subzero/i.test(renderer);
  } catch {
    return false;
  }
}

function createDashboardPlaneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(7, 36, 25, 0.78)';
  ctx.fillRect(0, 0, 512, 320);

  // Outer glowing border
  ctx.strokeStyle = 'rgba(110, 231, 168, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 312);

  // Header bar dots
  ctx.fillStyle = 'rgba(110, 231, 168, 0.7)';
  [26, 46, 66].forEach((x) => {
    ctx.beginPath();
    ctx.arc(x, 26, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(209, 250, 229, 0.25)';
  ctx.fillRect(98, 20, 140, 12);

  // 3 soft metric blocks
  [24, 184, 344].forEach((x) => {
    ctx.fillStyle = 'rgba(16, 86, 56, 0.55)';
    ctx.fillRect(x, 56, 144, 62);
    ctx.strokeStyle = 'rgba(110, 231, 168, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 56, 144, 62);
    ctx.fillStyle = 'rgba(110, 231, 168, 0.5)';
    ctx.fillRect(x + 14, 72, 68, 8);
    ctx.fillStyle = 'rgba(236, 253, 245, 0.45)';
    ctx.fillRect(x + 14, 92, 92, 12);
  });

  // Minimal decorative trend wave
  ctx.strokeStyle = '#6EE7A8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(32, 248);
  ctx.bezierCurveTo(110, 210, 175, 255, 255, 195);
  ctx.bezierCurveTo(335, 140, 410, 205, 480, 152);
  ctx.stroke();

  // Horizontal subtle grid lines
  ctx.strokeStyle = 'rgba(110, 231, 168, 0.14)';
  ctx.lineWidth = 1.5;
  [160, 205, 250, 286].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(488, y);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _lerpGoal = new THREE.Vector3();
const _scratchBead = new THREE.Vector3();
const _bgLight = new THREE.Color('#EEF5F0');
const _bgDark = new THREE.Color('#060D0A');
const _gridLight = new THREE.Color('#1B6A45');
const _gridDark = new THREE.Color('#34D399');

/**
 * Single persistent global 3D background rendering engine for the entire NVA public website.
 * Smoothly transitions camera, futuristic healthcare architecture, 6-stakeholder ecosystem
 * orbital network, floating UI concept planes, and ambient particles across page navigation
 * without tearing down or recreating the WebGL context.
 */
export const GlobalAmbient3DBackground: React.FC<GlobalAmbient3DBackgroundProps> = ({
  activePage,
  isDark,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const presetRef = useRef<PageScenePreset>(PAGE_PRESETS[activePage] ?? DEFAULT_PRESET);
  presetRef.current = PAGE_PRESETS[activePage] ?? DEFAULT_PRESET;

  const isDarkRef = useRef<boolean>(isDark);
  isDarkRef.current = isDark;

  const scrollNormRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const renderOnceRef = useRef<(() => void) | null>(null);

  const currentPreset = PAGE_PRESETS[activePage] ?? DEFAULT_PRESET;
  const scrimOpacity = isDark ? currentPreset.scrimDark : currentPreset.scrimLight;

  // Trigger a crisp redraw whenever page or theme shifts under reduced-motion
  useEffect(() => {
    renderOnceRef.current?.();
  }, [activePage, isDark]);

  // Passive scroll & pointer parallax stored purely in refs (zero React re-renders!)
  useEffect(() => {
    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        scrollNormRef.current = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      pointerRef.current.x = (e.clientX / w) * 2 - 1;
      pointerRef.current.y = (e.clientY / h) * 2 - 1;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const isTablet = typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1100;

    const width = Math.max(container.clientWidth || window.innerWidth || 1280, 1);
    const height = Math.max(container.clientHeight || window.innerHeight || 720, 1);

    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.25 : isTablet ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = isDarkRef.current ? _bgDark.clone() : _bgLight.clone();
    scene.background = initialBg;
    const fog = new THREE.FogExp2(initialBg.getHex(), presetRef.current.fogDensity);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 120);
    camera.position.set(...presetRef.current.camPos);
    const lookTarget = new THREE.Vector3(...presetRef.current.lookAt);
    camera.lookAt(lookTarget);

    // Subtle balanced studio lighting
    const hemi = new THREE.HemisphereLight('#d9f7e7', '#082519', 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#ecfdf5', 1.45);
    key.position.set(12, 18, 12);
    scene.add(key);

    const rim = new THREE.DirectionalLight('#34d399', 0.9);
    rim.position.set(-14, 7, -10);
    scene.add(rim);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // ─── Subtle Perspective Architectural Floor Grid ───────────────────────
    const gridMat = track(
      new THREE.LineBasicMaterial({
        color: isDarkRef.current ? _gridDark.getHex() : _gridLight.getHex(),
        transparent: true,
        opacity: isDarkRef.current ? 0.14 : 0.12,
      }),
    );
    const gridLinesPts: THREE.Vector3[] = [];
    const gridSize = 46;
    const gridStep = 2.5;
    for (let i = -gridSize; i <= gridSize; i += gridStep) {
      gridLinesPts.push(new THREE.Vector3(i, -0.05, -gridSize), new THREE.Vector3(i, -0.05, gridSize));
      gridLinesPts.push(new THREE.Vector3(-gridSize, -0.05, i), new THREE.Vector3(gridSize, -0.05, i));
    }
    const gridGeo = track(new THREE.BufferGeometry().setFromPoints(gridLinesPts));
    scene.add(new THREE.LineSegments(gridGeo, gridMat));

    // ─── LAYER A: Futuristic 3D Healthcare Architectural Facility ────────────
    const archGroup = new THREE.Group();
    scene.add(archGroup);

    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: isDarkRef.current ? '#124f38' : '#2B7A54',
        emissive: isDarkRef.current ? '#0B3A27' : '#123F30',
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.35,
        transparent: true,
        opacity: presetRef.current.archOpacity,
        depthWrite: false,
      }),
    );

    const accentMat = track(
      new THREE.MeshBasicMaterial({
        color: '#6EE7A8',
        transparent: true,
        opacity: presetRef.current.archOpacity * 0.72,
      }),
    );

    const wireMat = track(
      new THREE.LineBasicMaterial({
        color: isDarkRef.current ? '#6EE7A8' : '#1B6A45',
        transparent: true,
        opacity: presetRef.current.wireOpacity,
      }),
    );

    const addBuildingBlock = (
      bw: number,
      bh: number,
      bd: number,
      px: number,
      py: number,
      pz: number,
    ) => {
      const boxGeo = track(new THREE.BoxGeometry(bw, bh, bd));
      const mesh = new THREE.Mesh(boxGeo, glassMat);
      mesh.position.set(px, py + bh / 2, pz);
      archGroup.add(mesh);

      const edgesGeo = track(new THREE.EdgesGeometry(boxGeo));
      const wire = new THREE.LineSegments(edgesGeo, wireMat);
      wire.position.copy(mesh.position);
      archGroup.add(wire);
    };

    // Main medical centre stepped massing (podium, clinical tower, east/west wings, crown, canopy)
    addBuildingBlock(8.4, 1.3, 5.2, 0, 0, 0); // Podium
    addBuildingBlock(5.4, 5.2, 3.6, 0, 1.3, -0.3); // Main multi-storey tower
    addBuildingBlock(3.2, 2.8, 3.0, -4.6, 0, 0.2); // West wing (Emergency/Diagnostics)
    addBuildingBlock(3.0, 2.4, 2.8, 4.4, 0, 0.3); // East wing (Outpatient/Pharmacy)
    addBuildingBlock(2.4, 1.1, 2.0, 0, 6.5, -0.3); // Solar penthouse crown
    addBuildingBlock(3.4, 0.22, 1.8, 0, 1.15, 3.0); // Entrance canopy

    // Illuminated horizontal floor slab accents along tower
    for (let fl = 1; fl <= 4; fl++) {
      const slabGeo = track(new THREE.BoxGeometry(5.52, 0.06, 3.72));
      const slab = new THREE.Mesh(slabGeo, accentMat);
      slab.position.set(0, 1.3 + fl * 1.15, -0.3);
      archGroup.add(slab);
    }

    // Minimalist rooftop medical cross emblem
    const crossHGeo = track(new THREE.BoxGeometry(0.9, 0.24, 0.14));
    const crossVGeo = track(new THREE.BoxGeometry(0.24, 0.9, 0.14));
    const crossH = new THREE.Mesh(crossHGeo, accentMat);
    const crossV = new THREE.Mesh(crossVGeo, accentMat);
    crossH.position.set(0, 7.15, 0.78);
    crossV.position.set(0, 7.15, 0.78);
    archGroup.add(crossH, crossV);

    // ─── LAYER B: 6-Stakeholder NVA Ecosystem Orbital Network ──────────────
    const ecosystemGroup = new THREE.Group();
    ecosystemGroup.position.set(0, 2.6, 0);
    scene.add(ecosystemGroup);

    const ecoRingMat = track(
      new THREE.MeshBasicMaterial({
        color: isDarkRef.current ? '#6EE7A8' : '#1B7A4C',
        transparent: true,
        opacity: presetRef.current.ecosystemOpacity * 0.42,
      }),
    );
    const ecoLineMat = track(
      new THREE.LineBasicMaterial({
        color: isDarkRef.current ? '#34D399' : '#12643D',
        transparent: true,
        opacity: presetRef.current.ecosystemOpacity * 0.58,
      }),
    );
    const ecoNodeMat = track(
      new THREE.MeshBasicMaterial({
        color: isDarkRef.current ? '#A7F3D0' : '#0E6B42',
        transparent: true,
        opacity: presetRef.current.ecosystemOpacity,
      }),
    );

    const ecoOrbitRing = new THREE.Mesh(track(new THREE.TorusGeometry(6.8, 0.035, 10, 96)), ecoRingMat);
    ecoOrbitRing.rotation.x = Math.PI * 0.46;
    ecosystemGroup.add(ecoOrbitRing);

    const ecoInnerRing = new THREE.Mesh(track(new THREE.TorusGeometry(3.4, 0.025, 10, 72)), ecoRingMat);
    ecoInnerRing.rotation.x = Math.PI * 0.52;
    ecoInnerRing.rotation.y = Math.PI * 0.14;
    ecosystemGroup.add(ecoInnerRing);

    const ecoNodeGeo = track(new THREE.OctahedronGeometry(0.32, 0));
    const ecoBeadGeo = track(new THREE.SphereGeometry(0.11, 8, 8));
    const ecoPaths: { curve: THREE.QuadraticBezierCurve3; bead: THREE.Mesh; speed: number; offset: number }[] = [];

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const r = 6.8;
      const nx = Math.cos(ang) * r;
      const ny = Math.sin(ang * 2) * 1.15 + 0.6;
      const nz = Math.sin(ang) * r;

      const node = new THREE.Mesh(ecoNodeGeo, ecoNodeMat);
      node.position.set(nx, ny, nz);
      ecosystemGroup.add(node);

      const mid = new THREE.Vector3(nx * 0.45, ny + 1.4, nz * 0.45);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.2, 0), mid, node.position.clone());
      const pathGeo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)));
      ecosystemGroup.add(new THREE.Line(pathGeo, ecoLineMat));

      const bead = new THREE.Mesh(ecoBeadGeo, ecoNodeMat);
      ecosystemGroup.add(bead);
      ecoPaths.push({
        curve,
        bead,
        speed: 0.14 + (i % 3) * 0.035,
        offset: i / 6,
      });
    }

    // ─── LAYER C: Floating Decorative Software Interface Planes ────────────
    const uiPanelsGroup = new THREE.Group();
    scene.add(uiPanelsGroup);
    const uiTex = track(createDashboardPlaneTexture());
    const uiPlaneGeo = track(new THREE.PlaneGeometry(3.2, 2.0));
    const uiPlaneMat = track(
      new THREE.MeshBasicMaterial({
        map: uiTex,
        transparent: true,
        opacity: presetRef.current.uiPanelsOpacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );

    const uiPanelAnchors: { mesh: THREE.Mesh; baseY: number; phase: number; speed: number }[] = [
      { pos: [-5.8, 4.4, 2.8], rotY: 0.42 },
      { pos: [6.2, 3.8, 2.2], rotY: -0.45 },
      { pos: [-4.2, 1.9, 5.2], rotY: 0.3 },
      { pos: [4.8, 5.4, -1.6], rotY: -0.25 },
      { pos: [0.4, 6.2, 3.2], rotY: 0.08 },
    ].map((cfg, idx) => {
      const m = new THREE.Mesh(uiPlaneGeo, uiPlaneMat);
      m.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      m.rotation.y = cfg.rotY;
      uiPanelsGroup.add(m);
      return { mesh: m, baseY: cfg.pos[1], phase: idx * 1.1, speed: 0.65 + (idx % 3) * 0.15 };
    });

    // ─── LAYER D: Atmospheric Digital Particles ────────────────────────────
    const particleCount = isSoftwareGl || isMobile ? 48 : isTablet ? 90 : 155;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 34;
      pPositions[i * 3 + 1] = Math.random() * 14 - 0.5;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = track(
      new THREE.PointsMaterial({
        color: isDarkRef.current ? '#6EE7A8' : '#1B7A4C',
        size: isMobile ? 0.1 : 0.12,
        transparent: true,
        opacity: presetRef.current.particleOpacity,
        depthWrite: false,
      }),
    );
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // ─── Visibility-based pause (saves battery & GPU when tab is hidden) ───
    let tabHidden = typeof document !== 'undefined' && document.hidden;
    const onVisibility = () => {
      tabHidden = document.hidden;
      if (!tabHidden && !disposed && !prefersReducedMotion) {
        clock.getDelta();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // ─── ResizeObserver (rAF-deferred + deduped + updateStyle=false) ────────
    let resizeRafId = 0;
    let lastW = width;
    let lastH = height;
    const ro = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!container || disposed) return;
        const w = Math.max(container.clientWidth || window.innerWidth || 1, 1);
        const h = Math.max(container.clientHeight || window.innerHeight || 1, 1);
        if (w === lastW && h === lastH) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (prefersReducedMotion) drawFrame(0.016, true);
      });
    });
    ro.observe(container);

    // ─── Main Animation Loop with smooth page/theme interpolation ──────────
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    const clock = new THREE.Clock();

    const damp = (cur: number, target: number, lambda: number, dt: number) =>
      cur + (target - cur) * (1 - Math.exp(-lambda * dt));

    const drawFrame = (dt: number, instant = false) => {
      const p = presetRef.current;
      const dark = isDarkRef.current;
      const t = clock.elapsedTime;
      const scroll = scrollNormRef.current;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const k = instant ? 999 : 2.8;

      // Theme palette smooth cross-fade
      const targetBg = dark ? _bgDark : _bgLight;
      initialBg.lerp(targetBg, instant ? 1 : Math.min(1, dt * 4.5));
      fog.color.copy(initialBg);
      fog.density = damp(fog.density, p.fogDensity, k, dt);

      gridMat.color.lerp(dark ? _gridDark : _gridLight, instant ? 1 : Math.min(1, dt * 4.5));
      gridMat.opacity = damp(gridMat.opacity, dark ? 0.14 : 0.11, k, dt);

      glassMat.color.set(dark ? '#124f38' : '#2B7A54');
      glassMat.opacity = damp(glassMat.opacity, p.archOpacity * (dark ? 0.92 : 0.56), k, dt);
      wireMat.color.set(dark ? '#6EE7A8' : '#145C39');
      wireMat.opacity = damp(wireMat.opacity, p.wireOpacity * (dark ? 0.85 : 0.58), k, dt);
      accentMat.opacity = damp(accentMat.opacity, p.archOpacity * (dark ? 0.72 : 0.45), k, dt);

      ecoRingMat.color.set(dark ? '#6EE7A8' : '#1B7A4C');
      ecoRingMat.opacity = damp(ecoRingMat.opacity, p.ecosystemOpacity * (dark ? 0.44 : 0.32), k, dt);
      ecoLineMat.color.set(dark ? '#34D399' : '#12643D');
      ecoLineMat.opacity = damp(ecoLineMat.opacity, p.ecosystemOpacity * (dark ? 0.62 : 0.42), k, dt);
      ecoNodeMat.color.set(dark ? '#A7F3D0' : '#0E6B42');
      ecoNodeMat.opacity = damp(ecoNodeMat.opacity, p.ecosystemOpacity * (dark ? 0.92 : 0.66), k, dt);

      uiPlaneMat.opacity = damp(uiPlaneMat.opacity, p.uiPanelsOpacity * (dark ? 0.85 : 0.55), k, dt);
      uiPanelsGroup.visible = uiPlaneMat.opacity > 0.02;

      pMat.color.set(dark ? '#6EE7A8' : '#1B7A4C');
      pMat.opacity = damp(pMat.opacity, p.particleOpacity * (dark ? 0.72 : 0.48), k, dt);

      // Smooth architectural scale & lateral offset
      const sArch = damp(archGroup.scale.x, p.archScale, k, dt);
      archGroup.scale.setScalar(sArch);
      archGroup.position.x = damp(archGroup.position.x, p.archOffsetX, k, dt);

      const sEco = damp(ecosystemGroup.scale.x, p.ecoScale, k, dt);
      ecosystemGroup.scale.setScalar(sEco);

      // Restrained continuous motion + scroll parallax + pointer micro-parallax
      if (!prefersReducedMotion) {
        archGroup.rotation.y = Math.sin(t * 0.14) * 0.09 + scroll * 0.28;
        ecosystemGroup.rotation.y = t * 0.09 + scroll * 0.36;
        particles.rotation.y = t * 0.022 + scroll * 0.15;

        for (let i = 0; i < ecoPaths.length; i++) {
          const ep = ecoPaths[i];
          const progress = (t * ep.speed + ep.offset) % 1;
          ep.curve.getPoint(progress, _scratchBead);
          ep.bead.position.copy(_scratchBead);
        }

        if (uiPanelsGroup.visible) {
          for (let i = 0; i < uiPanelAnchors.length; i++) {
            const u = uiPanelAnchors[i];
            u.mesh.position.y = u.baseY + Math.sin(t * u.speed + u.phase) * 0.24;
          }
        }
      }

      // Smooth camera position blending + restrained scroll & pointer parallax
      const scrollLift = scroll * 1.45;
      _lerpGoal.set(
        p.camPos[0] + px * (isMobile ? 0 : 0.65) + Math.sin(scroll * Math.PI) * 1.1,
        p.camPos[1] - py * (isMobile ? 0 : 0.42) + scrollLift,
        p.camPos[2] - scroll * 1.2,
      );
      if (instant) {
        camera.position.copy(_lerpGoal);
        lookTarget.set(...p.lookAt);
      } else {
        camera.position.x = damp(camera.position.x, _lerpGoal.x, 2.2, dt);
        camera.position.y = damp(camera.position.y, _lerpGoal.y, 2.2, dt);
        camera.position.z = damp(camera.position.z, _lerpGoal.z, 2.2, dt);
        lookTarget.x = damp(lookTarget.x, p.lookAt[0], 2.2, dt);
        lookTarget.y = damp(lookTarget.y, p.lookAt[1], 2.2, dt);
        lookTarget.z = damp(lookTarget.z, p.lookAt[2], 2.2, dt);
      }
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    const scheduleNext = () => {
      if (disposed || tabHidden || prefersReducedMotion) return;
      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          if (!disposed && !tabHidden) rafId = window.requestAnimationFrame(tick);
        }, 48);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed || tabHidden) return;
      const dt = Math.min(clock.getDelta(), 0.06);
      drawFrame(dt, false);
      scheduleNext();
    };

    // Draw initial frame immediately
    drawFrame(0.016, true);
    if (!prefersReducedMotion) {
      scheduleNext();
    }

    renderOnceRef.current = () => {
      if (!disposed && prefersReducedMotion) {
        drawFrame(0.016, true);
      }
    };

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onVisibility);
      ro.disconnect();
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore disposal errors
        }
      });
      renderer.dispose();
    };
  }, []);

  // Graceful non-WebGL architectural fallback using exact NVA emerald brand palette
  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#EEF5F0] via-[#E4F0E9] to-[#D4E6DC] dark:from-[#060D0A] dark:via-[#081711] dark:to-[#0A2018]"
      >
        <div className="absolute inset-0 opacity-25 dark:opacity-20 bg-[radial-gradient(circle_at_70%_25%,rgba(57,134,83,0.4),transparent_52%),radial-gradient(circle_at_20%_75%,rgba(18,63,48,0.35),transparent_50%)]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#123F30_1px,transparent_1px),linear-gradient(to_bottom,#123F30_1px,transparent_1px)] bg-[size:56px_56px]" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden bg-[#EEF5F0] dark:bg-[#060D0A]"
    >
      {/* Persistent full-viewport WebGL canvas */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Readability gradient veil adapting cleanly per page & theme */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700 bg-[radial-gradient(circle_at_50%_40%,transparent_0%,rgba(243,247,244,0.85)_100%)] dark:bg-[radial-gradient(circle_at_50%_40%,transparent_0%,rgba(6,13,10,0.82)_100%)]"
        style={{ opacity: scrimOpacity + 0.25 }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700 bg-[#F3F7F4] dark:bg-[#060D0A]"
        style={{ opacity: scrimOpacity * 0.6 }}
      />
    </div>
  );
};
