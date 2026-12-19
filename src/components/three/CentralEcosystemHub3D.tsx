import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface HubDockAngle {
  id: string;
  angleRad: number;
}

// 6 symmetrical docking points around the circular hub face matching the radial infographic:
// left side: upper-left, mid-left, lower-left; right side: upper-right, mid-right, lower-right
export const HUB_DOCK_ANGLES: HubDockAngle[] = [
  { id: 'patients', angleRad: (146 * Math.PI) / 180 },
  { id: 'providers', angleRad: (180 * Math.PI) / 180 },
  { id: 'organisations', angleRad: (214 * Math.PI) / 180 },
  { id: 'partners', angleRad: (34 * Math.PI) / 180 },
  { id: 'researchers', angleRad: (0 * Math.PI) / 180 },
  { id: 'communities', angleRad: (-34 * Math.PI) / 180 },
];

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

/**
 * Generates a razor-sharp procedural canvas texture for the central NVA hub disc face,
 * matching the official leaf-and-person NVA emblem and typography from the brand identity.
 */
function createHubFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Deep glossy emerald radial gradient background
  const bg = ctx.createRadialGradient(cx - 80, cy - 120, 40, cx, cy, size * 0.52);
  bg.addColorStop(0, '#0E7C4B');
  bg.addColorStop(0.45, '#074B30');
  bg.addColorStop(0.84, '#052E1E');
  bg.addColorStop(1, '#021A11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric digital rings
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 456, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(134, 239, 172, 0.28)';
  ctx.lineWidth = 5;
  ctx.setLineDash([28, 18]);
  ctx.beginPath();
  ctx.arc(cx, cy, 424, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp subtle top specular sheen
  const sheen = ctx.createRadialGradient(cx - 100, cy - 260, 20, cx - 100, cy - 260, 320);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, 440, 0, Math.PI * 2);
  ctx.fill();

  // Official-inspired NVA Leaf & Person emblem mark
  ctx.save();
  ctx.translate(cx, cy - 190);

  // Left vibrant leaf wing
  const leafGrad = ctx.createLinearGradient(-115, -60, 10, 95);
  leafGrad.addColorStop(0, '#86EFAC');
  leafGrad.addColorStop(0.55, '#34D399');
  leafGrad.addColorStop(1, '#10B981');
  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(-6, 98);
  ctx.bezierCurveTo(-18, 28, -68, -22, -118, -56);
  ctx.bezierCurveTo(-50, -56, 8, -2, 8, 86);
  ctx.closePath();
  ctx.fill();

  // Right sweeping arc wing (white for crisp contrast)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(8, 92);
  ctx.bezierCurveTo(22, 18, 66, -42, 134, -84);
  ctx.bezierCurveTo(84, -34, 34, 24, 22, 92);
  ctx.closePath();
  ctx.fill();

  // Head sphere dot
  const headGrad = ctx.createRadialGradient(-4, -56, 4, 2, -46, 36);
  headGrad.addColorStop(0, '#FFFFFF');
  headGrad.addColorStop(0.65, '#D1FAE5');
  headGrad.addColorStop(1, '#6EE7A8');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(4, -46, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Primary Brand Title: "NVA"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 218px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText('NVA', cx, cy + 40);

  // Subtitle: "Digital Health" / "Solutions"
  ctx.fillStyle = '#ECFFF4';
  ctx.font = '700 72px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText('Digital Health', cx, cy + 178);
  ctx.font = '600 66px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#C9F7DE';
  ctx.fillText('Solutions', cx, cy + 256);

  // Inner bright rim ring
  ctx.strokeStyle = 'rgba(110, 231, 168, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 488, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy || 4);
  texture.needsUpdate = true;
  return texture;
}

interface CentralEcosystemHub3DProps {
  activeDomainId: string | null;
  revealProgress?: number; // 0..1 scroll or entrance progress
  onHubClick?: () => void;
  className?: string;
}

/**
 * Interactive 3D circular central hub representing NVA Digital Health Solutions.
 * Features glass-and-metallic bevel rings, official procedural emblem texture,
 * 6 illuminated docking points matching the 6 surrounding stakeholder domains,
 * subtle pointer parallax, and graceful WebGL fallback.
 */
export const CentralEcosystemHub3D: React.FC<CentralEcosystemHub3DProps> = ({
  activeDomainId,
  revealProgress = 1,
  onHubClick,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const activeDomainRef = useRef<string | null>(activeDomainId);
  activeDomainRef.current = activeDomainId;

  const revealRef = useRef<number>(revealProgress);
  revealRef.current = revealProgress;

  const pointerTiltRef = useRef({ x: 0, y: 0 });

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
    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0, 7.6);

    // 3-point studio lighting for crisp metallic & emerald glass depth
    const hemi = new THREE.HemisphereLight('#eafff3', '#072a1c', 1.2);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#ffffff', 2.0);
    key.position.set(4.5, 5.5, 7);
    scene.add(key);

    const rim = new THREE.DirectionalLight('#6ee7a8', 1.45);
    rim.position.set(-5.5, -2.5, 3.5);
    scene.add(rim);

    const frontGlow = new THREE.PointLight('#6ee7a8', 1.8, 12, 1.5);
    frontGlow.position.set(0, 0, 3.2);
    scene.add(frontGlow);

    const disposables: { dispose: () => void }[] = [envTarget, pmrem];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Main rotating tilt assembly
    const hubGroup = new THREE.Group();
    scene.add(hubGroup);

    // Outer metallic bevel ring
    const outerBevelGeo = track(new THREE.TorusGeometry(1.78, 0.13, 24, 96));
    const outerBevelMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#b7f0d2',
        emissive: '#1e6e46',
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.8,
        clearcoat: 1,
      }),
    );
    const outerBevel = new THREE.Mesh(outerBevelGeo, outerBevelMat);
    hubGroup.add(outerBevel);

    // Deep glossy cylinder body providing side thickness when gently tilted
    const bodyGeo = track(new THREE.CylinderGeometry(1.76, 1.76, 0.34, 72));
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#083a26',
        emissive: '#052418',
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.48,
        clearcoat: 0.9,
      }),
    );
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    hubGroup.add(bodyMesh);

    // Front emblem face disc with procedural NVA artwork
    const faceTex = track(createHubFaceTexture(renderer.capabilities.getMaxAnisotropy()));
    const faceGeo = track(new THREE.CircleGeometry(1.71, 72));
    const faceMat = track(
      new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.32,
        metalness: 0.22,
        emissive: '#0c3f28',
        emissiveMap: faceTex,
        emissiveIntensity: 0.38,
      }),
    );
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.z = 0.185;
    hubGroup.add(faceMesh);

    // Subtle glass dome sheen over face
    const domeGeo = track(new THREE.SphereGeometry(1.73, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.22));
    domeGeo.rotateX(Math.PI / 2);
    const domeMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#eafff3',
        transparent: true,
        opacity: 0.11,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1,
        depthWrite: false,
      }),
    );
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.position.z = -1.16;
    hubGroup.add(domeMesh);

    // Counter-rotating luminous orbital tech rings
    const orbitalAGeo = track(new THREE.TorusGeometry(2.04, 0.022, 12, 96));
    const orbitalAMat = track(
      new THREE.MeshBasicMaterial({
        color: '#6ee7a8',
        transparent: true,
        opacity: 0.55,
      }),
    );
    const orbitalA = new THREE.Mesh(orbitalAGeo, orbitalAMat);
    hubGroup.add(orbitalA);

    const orbitalBGeo = track(new THREE.TorusGeometry(2.19, 0.012, 10, 96));
    const orbitalBMat = track(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.32,
      }),
    );
    const orbitalB = new THREE.Mesh(orbitalBGeo, orbitalBMat);
    orbitalB.rotation.x = 0.18;
    hubGroup.add(orbitalB);

    // Back halo disc for soft emerald depth aura
    const haloGeo = track(new THREE.RingGeometry(1.86, 2.38, 72));
    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.z = -0.22;
    hubGroup.add(haloMesh);

    // 6 illuminated connection nodes placed symmetrically around the hub rim
    const dockNodes = new Map<
      string,
      { sphere: THREE.Mesh; mat: THREE.MeshStandardMaterial; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial }
    >();
    const nodeGeo = track(new THREE.SphereGeometry(0.11, 16, 16));
    const nodeRingGeo = track(new THREE.RingGeometry(0.14, 0.19, 24));

    HUB_DOCK_ANGLES.forEach(({ id, angleRad }) => {
      const r = 1.94;
      const x = Math.cos(angleRad) * r;
      const y = Math.sin(angleRad) * r;

      const mat = track(
        new THREE.MeshStandardMaterial({
          color: '#10b981',
          emissive: '#34d399',
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.5,
        }),
      );
      const sphere = new THREE.Mesh(nodeGeo, mat);
      sphere.position.set(x, y, 0.12);
      hubGroup.add(sphere);

      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: '#86efac',
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        }),
      );
      const ring = new THREE.Mesh(nodeRingGeo, ringMat);
      ring.position.set(x, y, 0.12);
      hubGroup.add(ring);

      dockNodes.set(id, { sphere, mat, ring, ringMat });
    });

    // Subtle floating atmospheric particles
    const pCount = isSoftwareGl ? 24 : 56;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const ang = (i / pCount) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 2.0 + Math.random() * 0.72;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = Math.sin(ang) * rad;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 0.85;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = track(
      new THREE.PointsMaterial({
        color: '#86efac',
        size: 0.055,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Resize observer (deferred via rAF with updateStyle=false to prevent ResizeObserver loop errors)
    let resizeRafId = 0;
    let lastW = width;
    let lastH = height;
    const handleResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!container || disposed) return;
        const w = Math.max(container.clientWidth || 300, 1);
        const h = Math.max(container.clientHeight || 300, 1);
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

    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();
      const rev = Math.max(0.2, Math.min(1, revealRef.current));
      const targetActive = activeDomainRef.current;

      // Subtle continuous breathing tilt + pointer parallax
      const autoRotY = prefersReducedMotion ? 0 : Math.sin(t * 0.55) * 0.14;
      const autoRotX = prefersReducedMotion ? 0 : Math.cos(t * 0.45) * 0.065;
      const goalY = autoRotY + pointerTiltRef.current.x * 0.24;
      const goalX = autoRotX + pointerTiltRef.current.y * 0.18;

      hubGroup.rotation.y += (goalY - hubGroup.rotation.y) * 0.08;
      hubGroup.rotation.x += (goalX - hubGroup.rotation.x) * 0.08;
      const targetScale = 0.82 + rev * 0.18;
      hubGroup.scale.setScalar(hubGroup.scale.x + (targetScale - hubGroup.scale.x) * 0.1);

      if (!prefersReducedMotion) {
        orbitalA.rotation.z = t * 0.24;
        orbitalB.rotation.z = -t * 0.17;
        orbitalB.rotation.y = Math.sin(t * 0.35) * 0.16;
        particles.rotation.z = t * 0.08;
      }

      haloMat.opacity = targetActive ? 0.25 : 0.14 + (prefersReducedMotion ? 0 : Math.sin(t * 1.4) * 0.04);

      dockNodes.forEach((node, id) => {
        const isSel = id === targetActive;
        const sc = isSel ? 1.55 : 0.92 + (prefersReducedMotion ? 0 : Math.sin(t * 2 + id.length) * 0.08);
        node.sphere.scale.setScalar(node.sphere.scale.x + (sc - node.sphere.scale.x) * 0.15);
        node.mat.emissiveIntensity = isSel ? 1.35 : 0.55;
        node.mat.color.set(isSel ? '#bbf7d0' : '#10b981');
        node.ring.scale.setScalar(isSel ? 1.75 : 1.0);
        node.ringMat.opacity = isSel ? 0.95 : 0.38;
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(animate);
        }, 42);
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      window.clearTimeout(timeoutId);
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    pointerTiltRef.current = { x: nx, y: ny };
  };

  const handlePointerLeave = () => {
    pointerTiltRef.current = { x: 0, y: 0 };
  };

  if (webglFailed) {
    return (
      <button
        type="button"
        onClick={onHubClick}
        className={`relative mx-auto flex aspect-square w-60 sm:w-64 md:w-72 items-center justify-center rounded-full border-4 border-[#86EFAC]/80 bg-gradient-to-br from-[#0E7C4B] via-[#074B30] to-[#032115] p-6 text-center text-white shadow-[0_0_55px_rgba(52,211,153,0.4)] transition-transform hover:scale-[1.02] cursor-pointer ${className}`}
        aria-label="NVA Digital Health Solutions central ecosystem hub"
      >
        <div className="space-y-1">
          <div className="mx-auto mb-2 h-12 w-12 rounded-full bg-white/15 flex items-center justify-center border border-[#86EFAC]/50">
            <span className="text-lg font-black text-[#86EFAC]">N</span>
          </div>
          <div className="font-display text-4xl font-extrabold tracking-tight text-white">NVA</div>
          <div className="text-sm font-semibold leading-tight text-[#D9FCE8]">
            Digital Health
            <br />
            Solutions
          </div>
        </div>
      </button>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onHubClick}
      role={onHubClick ? 'button' : undefined}
      tabIndex={onHubClick ? 0 : undefined}
      onKeyDown={
        onHubClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onHubClick();
              }
            }
          : undefined
      }
      aria-label="NVA Digital Health Solutions interactive 3D central ecosystem hub"
      className={`relative mx-auto aspect-square w-64 sm:w-72 xl:w-[310px] select-none cursor-pointer ${className}`}
    >
      {/* Ambient radial emerald glow behind transparent WebGL hub (no backdrop-blur over canvas) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.34)_0%,rgba(16,124,75,0.18)_48%,transparent_72%)]"
      />
      <div ref={mountRef} className="relative z-10 h-full w-full" />
    </div>
  );
};
