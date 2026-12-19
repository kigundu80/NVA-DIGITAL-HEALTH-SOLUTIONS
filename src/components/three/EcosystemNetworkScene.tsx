import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  RotateCcw,
  Pause,
  Play,
  ChevronDown,
  ChevronUp,
  Layers,
  AlertCircle,
} from 'lucide-react';

export interface EcosystemNodeSpec {
  id: string;
  label: string;
  shortLabel: string;
  ring: 'clinical' | 'operations';
  angleDeg: number;
  elevation: number;
  color: string;
  summary: string;
  capabilities: string[];
  targetPage: string;
}

export const ECOSYSTEM_NODES: EcosystemNodeSpec[] = [
  {
    id: 'hospital-mgmt',
    label: 'Hospital Management',
    shortLabel: 'Hospital Core',
    ring: 'clinical',
    angleDeg: 0,
    elevation: 0.55,
    color: '#398653',
    summary:
      'Coordinates departments, wards, duty rosters, bed occupancy workflows, and daily operational governance in one unified workspace.',
    capabilities: ['Department routing', 'Bed & ward coordination', 'Shift roster visibility'],
    targetPage: 'services',
  },
  {
    id: 'signed-ehr',
    label: 'Signed EHR',
    shortLabel: 'Signed EHR',
    ring: 'clinical',
    angleDeg: 60,
    elevation: -0.25,
    color: '#6EE7A8',
    summary:
      'Structured electronic health records with clinician attribution, chronological clinical timelines, and tamper-evident sign-off.',
    capabilities: ['Chronological charts', 'Clinician sign-off', 'Audit-ready history'],
    targetPage: 'services',
  },
  {
    id: 'registration',
    label: 'Patient Registration',
    shortLabel: 'Registration',
    ring: 'clinical',
    angleDeg: 120,
    elevation: 0.4,
    color: '#2B7A4B',
    summary:
      'Captures accurate demographics, next-of-kin contacts, visit identifiers, and triage intake from front desk to consultation.',
    capabilities: ['Unique patient IDs', 'Guided front-desk intake', 'Instant visit handoff'],
    targetPage: 'services',
  },
  {
    id: 'appointments',
    label: 'Appointments',
    shortLabel: 'Scheduling',
    ring: 'clinical',
    angleDeg: 180,
    elevation: -0.35,
    color: '#52B788',
    summary:
      'Manages outpatient clinic schedules, clinician calendars, walk-in queues, and patient booking requests from branded portals.',
    capabilities: ['Clinician slot calendars', 'Walk-in queue tracking', 'Online booking sync'],
    targetPage: 'services',
  },
  {
    id: 'clinical-notes',
    label: 'Clinical Notes',
    shortLabel: 'Notes & Orders',
    ring: 'clinical',
    angleDeg: 240,
    elevation: 0.5,
    color: '#40916C',
    summary:
      'Supports structured SOAP documentation, vitals trending, diagnoses, prescriptions, and direct lab or imaging orders.',
    capabilities: ['SOAP & vitals templates', 'Direct diagnostic orders', 'Prescription handoff'],
    targetPage: 'services',
  },
  {
    id: 'lims',
    label: 'Laboratory (LIMS)',
    shortLabel: 'Lab (LIMS)',
    ring: 'clinical',
    angleDeg: 300,
    elevation: -0.2,
    color: '#74C69D',
    summary:
      'Tracks specimens from collection and barcode labeling through bench processing, quality checks, and clinician result release.',
    capabilities: ['Specimen barcoding', 'QC review step', 'Signed result release'],
    targetPage: 'technology',
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy & Batch Safety',
    shortLabel: 'Pharmacy',
    ring: 'operations',
    angleDeg: 30,
    elevation: 0.9,
    color: '#52B788',
    summary:
      'Links prescriber orders directly to dispensing counters with batch traceability, FEFO expiry awareness, and safety checks.',
    capabilities: ['FEFO expiry alerts', 'Batch-level dispensing', 'Prescription verification'],
    targetPage: 'technology',
  },
  {
    id: 'billing',
    label: 'UGX Billing & Insurance',
    shortLabel: 'Billing & UGX',
    ring: 'operations',
    angleDeg: 90,
    elevation: -0.75,
    color: '#6EE7A8',
    summary:
      'Consolidates service charges, UGX receipts, cashier reconciliation, and institutional or insurance claim documentation.',
    capabilities: ['UGX ledger & receipts', 'Itemized service bills', 'Claim readiness tracking'],
    targetPage: 'services',
  },
  {
    id: 'inventory',
    label: 'Inventory Control',
    shortLabel: 'Inventory',
    ring: 'operations',
    angleDeg: 150,
    elevation: 0.85,
    color: '#398653',
    summary:
      'Monitors medical consumables, pharmaceuticals, reagents, and store requisitions across central and satellite facility stores.',
    capabilities: ['Multi-store stock counts', 'Reorder threshold alerts', 'Supplier receiving logs'],
    targetPage: 'services',
  },
  {
    id: 'reporting',
    label: 'Reporting & Analytics',
    shortLabel: 'Analytics',
    ring: 'operations',
    angleDeg: 210,
    elevation: -0.8,
    color: '#74C69D',
    summary:
      'Turns day-to-day operational and clinical records into clear facility summaries for leadership reviews and resource planning.',
    capabilities: ['Departmental summaries', 'Revenue & volume views', 'Exportable reports'],
    targetPage: 'services',
  },
  {
    id: 'admin',
    label: 'Facility Administration',
    shortLabel: 'Administration',
    ring: 'operations',
    angleDeg: 270,
    elevation: 0.95,
    color: '#2D6A4F',
    summary:
      'Governs user roles, granular permissions, clinic service catalogs, multi-branch settings, and immutable activity logs.',
    capabilities: ['Role-based access', 'Service catalog setup', 'Activity audit trail'],
    targetPage: 'trust',
  },
  {
    id: 'portal-websites',
    label: 'Patient Portal & Websites',
    shortLabel: 'Portal & Web',
    ring: 'operations',
    angleDeg: 330,
    elevation: -0.65,
    color: '#95D5B2',
    summary:
      'Connects each healthcare institution with a branded public website, department directory, and self-service patient access.',
    capabilities: ['Branded hospital sites', 'Appointment requests', 'Patient access layer'],
    targetPage: 'ecosystem',
  },
];

interface EcosystemNetworkSceneProps {
  selectedNodeId?: string;
  onSelectNode?: (nodeId: string) => void;
  heightClass?: string;
  className?: string;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 6.2, 13.8);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

function getNodePosition(spec: EcosystemNodeSpec, out: THREE.Vector3): THREE.Vector3 {
  const radius = spec.ring === 'clinical' ? 3.55 : 6.15;
  const rad = (spec.angleDeg * Math.PI) / 180;
  return out.set(Math.cos(rad) * radius, spec.elevation, Math.sin(rad) * radius);
}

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

export const EcosystemNetworkScene: React.FC<EcosystemNetworkSceneProps> = ({
  selectedNodeId,
  onSelectNode,
  heightClass = 'h-[420px] sm:h-[500px]',
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [internalSelectedId, setInternalSelectedId] = useState<string>(
    selectedNodeId || ECOSYSTEM_NODES[0].id
  );
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockOpen, setDockOpen] = useState(false);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const activeId = selectedNodeId ?? internalSelectedId;
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const onSelectNodeRef = useRef(onSelectNode);
  onSelectNodeRef.current = onSelectNode;

  const resetCameraRef = useRef<(() => void) | null>(null);

  const handlePickNode = useCallback(
    (id: string) => {
      setInternalSelectedId(id);
      if (onSelectNodeRef.current) onSelectNodeRef.current(id);
    },
    []
  );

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
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#061510');
    scene.fog = new THREE.FogExp2('#061510', 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 640) / (container.clientHeight || 480),
      0.1,
      100
    );
    camera.position.copy(DEFAULT_CAMERA_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 6.5;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.autoRotate = !prefersReducedMotion && autoRotateRef.current;
    controls.autoRotateSpeed = 0.42;

    resetCameraRef.current = () => {
      camera.position.copy(DEFAULT_CAMERA_POS);
      controls.target.copy(DEFAULT_TARGET);
      controls.update();
    };

    // Lighting — 3-point emerald enterprise studio
    const hemiLight = new THREE.HemisphereLight('#d9f5e6', '#062016', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ecfdf5', 1.8);
    keyLight.position.set(10, 14, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#6ee7a8', 1.0);
    rimLight.position.set(-10, 6, -9);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight('#6ee7a8', 2.4, 16, 1.5);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    const disposables: { dispose: () => void }[] = [envTarget, pmrem];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // Subtle polar base grid
    const gridGroup = new THREE.Group();
    gridGroup.position.y = -2.2;
    scene.add(gridGroup);

    const floorGeo = trackGeo(new THREE.CircleGeometry(10.5, 64));
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#071c15',
        roughness: 0.92,
        metalness: 0.12,
        transparent: true,
        opacity: 0.88,
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    gridGroup.add(floor);

    [3.55, 6.15, 8.8].forEach((r, idx) => {
      const ringGeo = trackGeo(new THREE.RingGeometry(r - 0.025, r + 0.025, 96));
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: idx === 0 ? '#6ee7a8' : '#398653',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: idx === 0 ? 0.35 : 0.22,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      gridGroup.add(ring);
    });

    // Central NVA Digital Core
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const innerCoreGeo = trackGeo(new THREE.IcosahedronGeometry(1.05, 1));
    const innerCoreMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#1b6d47',
        emissive: '#11422c',
        emissiveIntensity: 0.75,
        roughness: 0.22,
        metalness: 0.45,
        clearcoat: 0.8,
      })
    );
    const innerCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    coreGroup.add(innerCore);

    const wireCoreGeo = trackGeo(new THREE.IcosahedronGeometry(1.32, 1));
    const wireCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#6ee7a8',
        wireframe: true,
        transparent: true,
        opacity: 0.34,
      })
    );
    const wireCore = new THREE.Mesh(wireCoreGeo, wireCoreMat);
    coreGroup.add(wireCore);

    const orbitRingAGeo = trackGeo(new THREE.TorusGeometry(1.85, 0.032, 14, 72));
    const orbitRingAMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#6ee7a8',
        emissive: '#398653',
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.75,
      })
    );
    const orbitRingA = new THREE.Mesh(orbitRingAGeo, orbitRingAMat);
    orbitRingA.rotation.x = Math.PI * 0.34;
    coreGroup.add(orbitRingA);

    const orbitRingBGeo = trackGeo(new THREE.TorusGeometry(2.15, 0.02, 12, 72));
    const orbitRingBMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#95d5b2',
        transparent: true,
        opacity: 0.45,
      })
    );
    const orbitRingB = new THREE.Mesh(orbitRingBGeo, orbitRingBMat);
    orbitRingB.rotation.x = -Math.PI * 0.28;
    orbitRingB.rotation.y = Math.PI * 0.22;
    coreGroup.add(orbitRingB);

    // Module Nodes + Bezier Data Conduits + Signal Beads
    const raycastTargets: THREE.Mesh[] = [];
    const nodeMeshes = new Map<
      string,
      {
        group: THREE.Group;
        sphere: THREE.Mesh;
        mat: THREE.MeshStandardMaterial;
        halo: THREE.Mesh;
        haloMat: THREE.MeshBasicMaterial;
        basePos: THREE.Vector3;
        conduitMat: THREE.LineBasicMaterial;
        phase: number;
      }
    >();

    const signalBeads: {
      mesh: THREE.Mesh;
      curve: THREE.QuadraticBezierCurve3;
      speed: number;
      offset: number;
      nodeId: string;
    }[] = [];

    const beadGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 10));
    const beadMatBase = trackMat(
      new THREE.MeshBasicMaterial({ color: '#bbf7d0' })
    );

    const scratchPos = new THREE.Vector3();
    const clinicalPositions: THREE.Vector3[] = [];

    ECOSYSTEM_NODES.forEach((spec, index) => {
      const pos = getNodePosition(spec, new THREE.Vector3());
      if (spec.ring === 'clinical') clinicalPositions.push(pos.clone());

      const group = new THREE.Group();
      group.position.copy(pos);
      scene.add(group);

      const nodeGeo = trackGeo(
        spec.ring === 'clinical'
          ? new THREE.OctahedronGeometry(0.42, 1)
          : new THREE.SphereGeometry(0.36, 20, 16)
      );
      const nodeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.color,
          emissiveIntensity: 0.3,
          roughness: 0.28,
          metalness: 0.55,
        })
      );
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      mesh.userData = { nodeId: spec.id, label: spec.label };
      group.add(mesh);
      raycastTargets.push(mesh);

      const haloGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.025, 10, 36));
      const haloMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#6ee7a8',
          transparent: true,
          opacity: 0.28,
        })
      );
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      group.add(halo);

      // Vertical drop tether to floor plane for crisp depth grounding
      const tetherGeo = trackGeo(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, -2.2 - pos.y, 0),
        ])
      );
      const tetherMat = trackMat(
        new THREE.LineBasicMaterial({
          color: '#398653',
          transparent: true,
          opacity: 0.22,
        })
      );
      group.add(new THREE.Line(tetherGeo, tetherMat));

      // Curved data conduit to Central Core
      const mid = new THREE.Vector3(
        pos.x * 0.5,
        Math.max(pos.y, 0) + (spec.ring === 'clinical' ? 0.65 : 1.15),
        pos.z * 0.5
      );
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), mid, pos.clone());
      const pts = curve.getPoints(28);
      const conduitGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
      const conduitMat = trackMat(
        new THREE.LineBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: 0.36,
        })
      );
      scene.add(new THREE.Line(conduitGeo, conduitMat));

      const bead = new THREE.Mesh(beadGeo, beadMatBase);
      scene.add(bead);
      signalBeads.push({
        mesh: bead,
        curve,
        speed: 0.16 + (index % 4) * 0.035,
        offset: (index * 0.19) % 1,
        nodeId: spec.id,
      });

      nodeMeshes.set(spec.id, {
        group,
        sphere: mesh,
        mat: nodeMat,
        halo,
        haloMat,
        basePos: pos.clone(),
        conduitMat,
        phase: index * 0.72,
      });
    });

    // Subtle clinical inter-module links (connects adjacent inner clinical ring nodes)
    for (let i = 0; i < clinicalPositions.length; i++) {
      const a = clinicalPositions[i];
      const b = clinicalPositions[(i + 1) % clinicalPositions.length];
      const linkMid = a.clone().add(b).multiplyScalar(0.5);
      linkMid.y += 0.3;
      const linkCurve = new THREE.QuadraticBezierCurve3(a, linkMid, b);
      const linkGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(linkCurve.getPoints(16)));
      const linkMat = trackMat(
        new THREE.LineBasicMaterial({
          color: '#6ee7a8',
          transparent: true,
          opacity: 0.18,
        })
      );
      scene.add(new THREE.Line(linkGeo, linkMat));
    }

    // Gentle ambient particle field
    const particleCount = isSoftwareGl ? 60 : 140;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const r = 2.4 + Math.random() * 8.2;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = (Math.random() - 0.35) * 6.5;
      pPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = trackMat(
      new THREE.PointsMaterial({
        color: '#86efac',
        size: 0.065,
        transparent: true,
        opacity: 0.55,
      })
    );
    scene.add(new THREE.Points(pGeo, pMat));

    // Raycaster for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownX = ev.clientX;
      pointerDownY = ev.clientY;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const label = String(hits[0].object.userData?.label || '');
        renderer.domElement.style.cursor = 'pointer';
        setHoveredLabel(label || null);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredLabel(null);
      }
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownX;
      const dy = ev.clientY - pointerDownY;
      if (Math.hypot(dx, dy) > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const id = String(hits[0].object.userData?.nodeId || '');
        if (id) {
          setInternalSelectedId(id);
          if (onSelectNodeRef.current) onSelectNodeRef.current(id);
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Resize observer (deferred via rAF with updateStyle=false to prevent ResizeObserver loop errors)
    let resizeRafId = 0;
    let lastW = container.clientWidth || 640;
    let lastH = container.clientHeight || 480;
    const handleResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!container || disposed) return;
        const w = Math.max(container.clientWidth || 640, 1);
        const h = Math.max(container.clientHeight || 480, 1);
        if (w === lastW && h === lastH) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation loop with cooperative software-GL scheduling
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const animateFrame = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();

      controls.autoRotate = !prefersReducedMotion && autoRotateRef.current;
      controls.update();

      const selId = activeIdRef.current;

      if (!prefersReducedMotion) {
        innerCore.rotation.y = t * 0.25;
        innerCore.rotation.x = Math.sin(t * 0.2) * 0.14;
        wireCore.rotation.y = -t * 0.18;
        orbitRingA.rotation.z = t * 0.32;
        orbitRingB.rotation.z = -t * 0.24;
      }

      nodeMeshes.forEach((entry, id) => {
        const isSelected = id === selId;
        if (!prefersReducedMotion) {
          entry.group.position.y = entry.basePos.y + Math.sin(t * 1.15 + entry.phase) * 0.12;
          entry.sphere.rotation.y = t * 0.4 + entry.phase;
        }
        const targetScale = isSelected ? 1.38 : 1.0;
        const curScale = entry.sphere.scale.x;
        const nextScale = curScale + (targetScale - curScale) * 0.12;
        entry.sphere.scale.setScalar(nextScale);
        entry.halo.scale.setScalar(isSelected ? 1.32 : 0.96);
        entry.mat.emissiveIntensity = isSelected ? 0.9 : 0.28;
        entry.haloMat.opacity = isSelected ? 0.85 : 0.22;
        entry.conduitMat.opacity = isSelected ? 0.9 : 0.3;
      });

      for (let i = 0; i < signalBeads.length; i++) {
        const b = signalBeads[i];
        const progress = prefersReducedMotion ? b.offset : (t * b.speed + b.offset) % 1;
        b.curve.getPoint(progress, scratchPos);
        b.mesh.position.copy(scratchPos);
        b.mesh.scale.setScalar(b.nodeId === selId ? 1.55 : 0.95);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(animateFrame);
        }, 42);
      } else {
        rafId = window.requestAnimationFrame(animateFrame);
      }
    };

    animateFrame();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      window.clearTimeout(timeoutId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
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

  const selectedNode = ECOSYSTEM_NODES.find((n) => n.id === activeId) ?? ECOSYSTEM_NODES[0];

  if (webglFailed) {
    return (
      <div
        className={`relative w-full ${heightClass} rounded-2xl border border-[#2D6A4F]/40 bg-[#061510] p-6 text-[#ECFDF5] flex flex-col justify-between overflow-hidden ${className}`}
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#95D5B2]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Interactive 2D schematic view (3D hardware acceleration unavailable)</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 my-4 overflow-y-auto">
          {ECOSYSTEM_NODES.map((node) => (
            <button
              key={node.id}
              type="button"
              onClick={() => handlePickNode(node.id)}
              className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors ${
                node.id === activeId
                  ? 'border-[#6EE7A8] bg-[#123F30] text-white'
                  : 'border-[#2D6A4F]/40 bg-[#0C2119] text-[#CBE2D6] hover:border-[#6EE7A8]/60'
              }`}
            >
              <span className="font-semibold block truncate">{node.shortLabel}</span>
              <span className="text-[11px] text-[#95D5B2]/80 capitalize">{node.ring}</span>
            </button>
          ))}
        </div>
        <div className="text-xs text-[#CBE2D6]">
          <strong className="text-white">{selectedNode.label}:</strong> {selectedNode.summary}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl border border-[#123F30]/20 dark:border-[#6EE7A8]/20 bg-[#061510] overflow-hidden select-none shadow-2xl ${className}`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal top-left live hint (solid semi-opaque surface — NO backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#061812]/90 border border-[#6EE7A8]/25 text-[11px] font-medium text-[#D8F3E5]">
        <Layers className="w-3.5 h-3.5 text-[#6EE7A8]" />
        <span>{hoveredLabel ? `Inspect: ${hoveredLabel}` : 'Drag to orbit · Click any node'}</span>
      </div>

      {/* Collapsible bottom control dock (NO backdrop-blur over WebGL) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-2 pointer-events-none">
        {dockOpen && (
          <div className="pointer-events-auto rounded-xl bg-[#061812]/95 border border-[#6EE7A8]/25 p-2.5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto">
            {ECOSYSTEM_NODES.map((node) => {
              const isSelected = node.id === activeId;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => handlePickNode(node.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-left truncate border transition-colors ${
                    isSelected
                      ? 'bg-[#1B5E3E] border-[#6EE7A8] text-white'
                      : 'bg-[#0A2219] border-[#2D6A4F]/40 text-[#CBE2D6] hover:border-[#6EE7A8]/60 hover:text-white'
                  }`}
                >
                  {node.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#061812]/94 border border-[#6EE7A8]/25 text-[#ECFDF5]">
          <div className="min-w-0 flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: selectedNode.color }}
            />
            <span className="text-xs font-semibold truncate">{selectedNode.label}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0E2E22] hover:bg-[#164231] border border-[#6EE7A8]/25 text-[11px] font-medium text-[#D8F3E5] transition-colors"
              aria-label={autoRotate ? 'Pause rotation' : 'Resume rotation'}
            >
              {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span className="hidden sm:inline">{autoRotate ? 'Pause' : 'Orbit'}</span>
            </button>
            <button
              type="button"
              onClick={() => resetCameraRef.current?.()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0E2E22] hover:bg-[#164231] border border-[#6EE7A8]/25 text-[11px] font-medium text-[#D8F3E5] transition-colors"
              aria-label="Reset camera view"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#123F30] hover:bg-[#1B5E3E] border border-[#6EE7A8]/35 text-[11px] font-medium text-white transition-colors"
              aria-expanded={dockOpen}
            >
              <span>Modules</span>
              {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
