import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { NVA_HERO_URL } from '../ui/Primitives.tsx';

export type SceneFocusKey = 'core' | 'ehr' | 'pharmacy' | 'lab' | 'websites';

interface FocusChapter {
  key: SceneFocusKey;
  label: string;
  title: string;
  detail: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  orbitIndex: number | null;
}

const CHAPTERS: FocusChapter[] = [
  {
    key: 'core',
    label: 'Unified Core',
    title: 'Unified Digital Hospital & Clinic Core',
    detail: 'Private, dedicated clinical workflows connecting care teams, pharmacies, labs, and patient portals.',
    cameraPos: [0, 2.35, 7.1],
    lookAt: [0, 0.25, 0],
    orbitIndex: null,
  },
  {
    key: 'ehr',
    label: 'Signed EHR',
    title: 'Structured Encounters & Vitals Triage',
    detail: 'ICD diagnoses, allergies, and immutable clinician sign-off linked directly to orders.',
    cameraPos: [2.75, 2.05, 5.45],
    lookAt: [1.35, 0.55, 0.4],
    orbitIndex: 0,
  },
  {
    key: 'pharmacy',
    label: 'Pharmacy',
    title: 'Batch-Safe Dispensing & Stock Guard',
    detail: 'FEFO batch selection blocks expired stock and triggers automatic low-stock alerts.',
    cameraPos: [-2.65, 2.15, 5.55],
    lookAt: [-1.35, 0.45, 0.35],
    orbitIndex: 1,
  },
  {
    key: 'lab',
    label: 'Barcoded Lab',
    title: 'Specimen Tracking to Verified Release',
    detail: 'QC analyzer logs, barcode intake, and dual-step scientist verification.',
    cameraPos: [2.35, 2.55, -5.25],
    lookAt: [0.9, 0.4, -0.5],
    orbitIndex: 2,
  },
  {
    key: 'websites',
    label: 'Client Portals',
    title: 'Custom Subscribed Hospital Microsites',
    detail: 'Each active hospital publishes its own branded website and live booking intake.',
    cameraPos: [-2.45, 2.5, -5.15],
    lookAt: [-0.95, 0.45, -0.45],
    orbitIndex: 4,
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

export function NvaHealthcareScene({
  activeChapter,
  onSelectChapter,
}: {
  activeChapter?: SceneFocusKey;
  onSelectChapter?: (key: SceneFocusKey) => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [internalKey, setInternalKey] = useState<SceneFocusKey>('core');
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const selectedKey = activeChapter ?? internalKey;
  const selectedRef = useRef<SceneFocusKey>(selectedKey);
  selectedRef.current = selectedKey;

  const handleSelect = (key: SceneFocusKey) => {
    setInternalKey(key);
    onSelectChapter?.(key);
  };

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.('change', listener);
      return () => mq.removeEventListener?.('change', listener);
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Test WebGL2 availability up front without throwing uncaught runtime errors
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

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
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
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E2F23');
    scene.fog = new THREE.FogExp2('#0E2F23', 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 640) / (container.clientHeight || 420),
      0.1,
      60,
    );
    camera.position.set(0, 2.35, 7.1);

    // Three-point clinical studio lighting
    const hemi = new THREE.HemisphereLight('#DCE9E1', '#091E16', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF7E8', 2.0);
    keyLight.position.set(5, 8, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#6EE7B7', 1.25);
    rimLight.position.set(-5, 3.5, -5);
    scene.add(rimLight);

    const corePoint = new THREE.PointLight('#34D399', 1.6, 8);
    corePoint.position.set(0, 0.9, 0);
    scene.add(corePoint);

    // Reusable disposables tracking
    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // Architectural Root Group
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. Ground Plinth & Architectural Rings
    const plinthBaseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#103729',
        roughness: 0.38,
        metalness: 0.45,
      }),
    );
    const silverTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D4E0DA',
        roughness: 0.22,
        metalness: 0.88,
      }),
    );
    const emeraldMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#398653',
        roughness: 0.24,
        metalness: 0.65,
      }),
    );
    const mintGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#6EE7B7',
        emissive: '#10B981',
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.3,
      }),
    );
    const glassShellMat = trackMat(
      isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: '#A7F3D0',
            roughness: 0.15,
            metalness: 0.4,
            transparent: true,
            opacity: 0.28,
          })
        : new THREE.MeshPhysicalMaterial({
            color: '#D1FAE5',
            roughness: 0.08,
            metalness: 0.05,
            transmission: 0.72,
            thickness: 0.45,
            ior: 1.45,
            transparent: true,
            opacity: 0.85,
          }),
    );

    const plinthMain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.65, 2.85, 0.26, 64)), plinthBaseMat);
    plinthMain.position.y = -1.25;
    plinthMain.receiveShadow = true;
    worldGroup.add(plinthMain);

    const plinthRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.7, 0.035, 16, 72)), silverTrimMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = -1.11;
    worldGroup.add(plinthRing);

    const innerDisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 1.4, 0.18, 48)), silverTrimMat);
    innerDisk.position.y = -1.04;
    worldGroup.add(innerDisk);

    // 2. Central NVA Medical Core Sculpture (Composite Multi-Part Group)
    const coreGroup = new THREE.Group();
    coreGroup.position.y = 0.28;
    worldGroup.add(coreGroup);

    // Precision architectural crystal / pavilion core
    const crystalCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.68, 0)), mintGlowMat);
    crystalCore.scale.set(0.95, 1.35, 0.95);
    coreGroup.add(crystalCore);

    const glassEnclosure = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.92, 0.92, 1.85, 32)), glassShellMat);
    coreGroup.add(glassEnclosure);

    const capTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.96, 0.96, 0.1, 32)), silverTrimMat);
    capTop.position.y = 0.96;
    coreGroup.add(capTop);

    const capBottom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.96, 0.96, 0.1, 32)), silverTrimMat);
    capBottom.position.y = -0.96;
    coreGroup.add(capBottom);

    // Beveled 3D Medical Cross Crest floating above the glass enclosure
    const crossGroup = new THREE.Group();
    crossGroup.position.y = 1.48;
    const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.62, 0.16)), emeraldMetalMat);
    const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.22, 0.16)), emeraldMetalMat);
    const crossHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 24)), silverTrimMat);
    crossHub.rotation.x = Math.PI / 2;
    crossV.castShadow = true;
    crossH.castShadow = true;
    crossGroup.add(crossV, crossH, crossHub);
    coreGroup.add(crossGroup);

    // Dual Tilted Gyroscopic Data Rings
    const orbitTrackA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.15, 0.02, 12, 96)), silverTrimMat);
    orbitTrackA.rotation.x = Math.PI / 2.25;
    orbitTrackA.rotation.y = 0.22;
    worldGroup.add(orbitTrackA);

    const orbitTrackB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.55, 0.016, 12, 96)), emeraldMetalMat);
    orbitTrackB.rotation.x = Math.PI / 2.05;
    orbitTrackB.rotation.y = -0.35;
    worldGroup.add(orbitTrackB);

    // 3. Five Composite Orbiting Clinical Satellite Nodes
    const satelliteSpecs = [
      { angle: 0.35, radius: 2.25, yBase: 0.55, color: '#398653', emissive: '#10B981', kind: 'ehr' },
      { angle: 1.65, radius: 2.3, yBase: 0.4, color: '#10B981', emissive: '#059669', kind: 'pharmacy' },
      { angle: 2.85, radius: 2.15, yBase: 0.65, color: '#38BDF8', emissive: '#0284C7', kind: 'lab' },
      { angle: 4.1, radius: 2.35, yBase: 0.2, color: '#F59E0B', emissive: '#D97706', kind: 'billing' },
      { angle: 5.3, radius: 2.2, yBase: 0.5, color: '#A7F3D0', emissive: '#34D399', kind: 'websites' },
    ];

    const satellites: Array<{
      group: THREE.Group;
      baseAngle: number;
      radius: number;
      yBase: number;
      accentMat: THREE.MeshStandardMaterial;
    }> = [];

    satelliteSpecs.forEach((spec) => {
      const satGroup = new THREE.Group();
      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.emissive,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.6,
        }),
      );

      // Satellite outer ring + solid housing + central jewel
      const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.032, 12, 32)), silverTrimMat);
      bezel.rotation.x = Math.PI / 2;
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 24)), accentMat);
      const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), silverTrimMat);
      beacon.position.y = 0.22;

      body.castShadow = true;
      satGroup.add(bezel, body, beacon);

      satGroup.position.set(
        Math.cos(spec.angle) * spec.radius,
        spec.yBase,
        Math.sin(spec.angle) * spec.radius,
      );
      worldGroup.add(satGroup);
      satellites.push({
        group: satGroup,
        baseAngle: spec.angle,
        radius: spec.radius,
        yBase: spec.yBase,
        accentMat,
      });
    });

    // 4. Data Pulse Nodes travelling along orbital paths
    const pulseGroup = new THREE.Group();
    const pulses: Array<{ mesh: THREE.Mesh; speed: number; offset: number; radius: number }> = [];
    for (let i = 0; i < 8; i++) {
      const pMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 12)), mintGlowMat);
      pulseGroup.add(pMesh);
      pulses.push({
        mesh: pMesh,
        speed: 0.45 + (i % 3) * 0.14,
        offset: (i / 8) * Math.PI * 2,
        radius: i % 2 === 0 ? 2.15 : 2.55,
      });
    }
    worldGroup.add(pulseGroup);

    // Subtle Pointer Parallax & Drag-Rotate
    let targetYaw = 0;
    let targetPitch = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragYawOffset = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      targetYaw = nx * 0.25;
      targetPitch = ny * 0.1;
      if (isDragging) {
        dragYawOffset += (e.clientX - dragStartX) * 0.008;
        dragStartX = e.clientX;
      }
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp layout scaling (deferred via rAF with updateStyle=false)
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

    // Animation loop with smooth damping + software-GL cooperative yield
    let rafId = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3(0, 0.25, 0);
    const desiredCamPos = new THREE.Vector3(0, 2.35, 7.1);
    const desiredLook = new THREE.Vector3(0, 0.25, 0);

    const tick = () => {
      if (cancelled) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const chapter = CHAPTERS.find((c) => c.key === selectedRef.current) ?? CHAPTERS[0];
      desiredCamPos.set(...chapter.cameraPos);
      desiredLook.set(...chapter.lookAt);

      // Smooth damped camera transition
      const dampLambda = reducedMotion ? 10 : 4.2;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, dampLambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, dampLambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, dampLambda, dt);

      lookTarget.x = THREE.MathUtils.damp(lookTarget.x, desiredLook.x, dampLambda, dt);
      lookTarget.y = THREE.MathUtils.damp(lookTarget.y, desiredLook.y, dampLambda, dt);
      lookTarget.z = THREE.MathUtils.damp(lookTarget.z, desiredLook.z, dampLambda, dt);
      camera.lookAt(lookTarget);

      if (!reducedMotion) {
        worldGroup.rotation.y = THREE.MathUtils.damp(
          worldGroup.rotation.y,
          targetYaw + dragYawOffset + Math.sin(elapsed * 0.25) * 0.14,
          3.5,
          dt,
        );
        worldGroup.rotation.x = THREE.MathUtils.damp(worldGroup.rotation.x, targetPitch * 0.5, 3.5, dt);

        crystalCore.rotation.y = elapsed * 0.55;
        crossGroup.rotation.y = -elapsed * 0.4;
        crossGroup.position.y = 1.48 + Math.sin(elapsed * 1.8) * 0.06;
        orbitTrackA.rotation.z = elapsed * 0.16;
        orbitTrackB.rotation.z = -elapsed * 0.12;
      }

      // Orbit satellites & pulse highlight on active chapter
      satellites.forEach((sat, idx) => {
        const theta = reducedMotion ? sat.baseAngle : sat.baseAngle + elapsed * 0.18;
        sat.group.position.x = Math.cos(theta) * sat.radius;
        sat.group.position.z = Math.sin(theta) * sat.radius;
        sat.group.position.y =
          sat.yBase + (reducedMotion ? 0 : Math.sin(elapsed * 1.6 + idx) * 0.12);
        sat.group.rotation.y = -theta;

        const isFocused = chapter.orbitIndex === idx;
        const targetScale = isFocused ? 1.38 : chapter.orbitIndex === null ? 1.0 : 0.86;
        const s = THREE.MathUtils.damp(sat.group.scale.x, targetScale, 5.5, dt);
        sat.group.scale.setScalar(s);
        sat.accentMat.emissiveIntensity = THREE.MathUtils.damp(
          sat.accentMat.emissiveIntensity,
          isFocused ? 1.25 : 0.42,
          5.5,
          dt,
        );
      });

      pulses.forEach((p, idx) => {
        const a = reducedMotion ? p.offset : p.offset + elapsed * p.speed;
        const tilt = idx % 2 === 0 ? 0.34 : -0.24;
        p.mesh.position.set(
          Math.cos(a) * p.radius,
          Math.sin(a) * tilt + 0.15,
          Math.sin(a) * p.radius,
        );
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timeoutId = setTimeout(() => {
          if (!cancelled) rafId = requestAnimationFrame(tick);
        }, 40);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      if (timeoutId) clearTimeout(timeoutId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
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

  const activeDetails = CHAPTERS.find((c) => c.key === selectedKey) ?? CHAPTERS[0];

  return (
    <div className="relative w-full h-full min-h-[380px] sm:min-h-[450px] rounded-xl overflow-hidden border border-[#C7D0CC] bg-[#0E2F23]">
      {/* Isolated WebGL mount node (never contains React children) */}
      {!webglUnavailable ? (
        <div ref={mountRef} className="w-full h-full min-h-[380px] sm:min-h-[450px] cursor-grab active:cursor-grabbing" />
      ) : (
        <img
          src={NVA_HERO_URL}
          alt="NVA Digital Health clinical pavilion showcase"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      )}

      {/* Top semantic status caption (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-3">
        <div className="rounded-lg bg-[#092118]/92 border border-white/15 px-3.5 py-2.5 max-w-sm">
          <div className="text-[11px] font-medium text-[#6EE7B7]">
            Interactive 3D Architecture · Drag to Orbit
          </div>
          <div className="font-display text-sm font-semibold text-white mt-0.5">
            {activeDetails.title}
          </div>
          <p className="text-xs text-[#DCE9E1]/85 mt-0.5 leading-snug">
            {activeDetails.detail}
          </p>
        </div>
      </div>

      {/* Bottom Interactive Focus Dock (solid surface, no backdrop-filter over canvas) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-[#092118]/94 border border-white/15 p-1.5">
        {CHAPTERS.map((ch) => {
          const active = ch.key === selectedKey;
          return (
            <button
              key={ch.key}
              type="button"
              onClick={() => handleSelect(ch.key)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#398653] text-white'
                  : 'text-[#DCE9E1]/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              {ch.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
