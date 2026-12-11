import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { memo } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  Maximize2,
  RotateCcw,
  TriangleAlert,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Hotspot } from '../types';
import { useTheme } from '../context/ThemeContext';
import { usePrefersReducedMotion } from '../utils/motion';
import {
  DEFAULT_BODY_MODEL_URL,
  PROCEDURAL_MODEL,
  bodySourceKind,
  bodySourceStatus,
  isDirectModelUrl,
} from '../utils/modelSource';

const CLAY_LIGHT = '#E4EAF2';
const CLAY_DARK = '#2A3B55';

/** Reference box of the built-in sculptural body: red dots are stored in
 *  this space and mapped into any custom model's bounding box. */
const REF_BOX = { minX: -0.62, maxX: 0.62, minY: -1.36, maxY: 1.88 };
const BODY_HEIGHT = 3.05;

type Fit = {
  box: { minX: number; maxX: number; minY: number; maxY: number; maxZ: number };
};

function Clay({ dark }: { dark: boolean }) {
  return (
    <meshStandardMaterial
      color={dark ? CLAY_DARK : CLAY_LIGHT}
      roughness={0.58}
      metalness={0.06}
      envMapIntensity={0.5}
    />
  );
}

function BodyPart({
  position,
  scale,
  rotation,
  geometry,
  dark,
}: {
  position: [number, number, number];
  scale?: [number, number, number];
  rotation?: [number, number, number];
  geometry: React.ReactNode;
  dark: boolean;
}) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} castShadow receiveShadow>
      {geometry}
      <Clay dark={dark} />
    </mesh>
  );
}

function Body({ dark }: { dark: boolean }) {
  return (
    <group>
      {/* head */}
      <BodyPart dark={dark} position={[0, 1.56, 0]} scale={[0.9, 1.02, 0.95]} geometry={<sphereGeometry args={[0.3, 48, 48]} />} />
      {/* neck */}
      <BodyPart dark={dark} position={[0, 1.25, 0]} geometry={<cylinderGeometry args={[0.1, 0.12, 0.16, 32]} />} />
      {/* torso */}
      <BodyPart dark={dark} position={[0, 0.87, 0]} scale={[0.42, 0.48, 0.25]} geometry={<sphereGeometry args={[1, 48, 48]} />} />
      {/* pelvis */}
      <BodyPart dark={dark} position={[0, 0.36, 0]} scale={[0.33, 0.24, 0.23]} geometry={<sphereGeometry args={[1, 40, 40]} />} />
      {/* shoulders */}
      <BodyPart dark={dark} position={[-0.37, 1.03, 0]} geometry={<sphereGeometry args={[0.14, 32, 32]} />} />
      <BodyPart dark={dark} position={[0.37, 1.03, 0]} geometry={<sphereGeometry args={[0.14, 32, 32]} />} />
      {/* arms */}
      <BodyPart dark={dark} position={[-0.43, 0.55, 0]} rotation={[0, 0, 0.07]} geometry={<capsuleGeometry args={[0.085, 0.82, 20, 24]} />} />
      <BodyPart dark={dark} position={[0.43, 0.55, 0]} rotation={[0, 0, -0.07]} geometry={<capsuleGeometry args={[0.085, 0.82, 20, 24]} />} />
      {/* hands */}
      <BodyPart dark={dark} position={[-0.46, 0.04, 0]} scale={[0.9, 1.1, 0.8]} geometry={<sphereGeometry args={[0.085, 24, 24]} />} />
      <BodyPart dark={dark} position={[0.46, 0.04, 0]} scale={[0.9, 1.1, 0.8]} geometry={<sphereGeometry args={[0.085, 24, 24]} />} />
      {/* legs */}
      <BodyPart dark={dark} position={[-0.15, -0.55, 0]} geometry={<capsuleGeometry args={[0.115, 1.0, 20, 24]} />} />
      <BodyPart dark={dark} position={[0.15, -0.55, 0]} geometry={<capsuleGeometry args={[0.115, 1.0, 20, 24]} />} />
      {/* feet */}
      <BodyPart dark={dark} position={[-0.15, -1.24, 0.06]} scale={[1, 0.55, 1.7]} geometry={<sphereGeometry args={[0.12, 24, 24]} />} />
      <BodyPart dark={dark} position={[0.15, -1.24, 0.06]} scale={[1, 0.55, 1.7]} geometry={<sphereGeometry args={[0.12, 24, 24]} />} />
    </group>
  );
}

/** Loads a .glb/.gltf body, measures it and centers/scales it to the viewport. */
function CustomModel({ url, onFit }: { url: string; onFit: (fit: Fit) => void }) {
  const gltf = useGLTF(url);
  const fitted = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const scale = size.y > 0.0001 ? BODY_HEIGHT / size.y : 1;
    const half = {
      x: (size.x * scale) / 2,
      y: (size.y * scale) / 2,
      z: (size.z * scale) / 2,
    };
    return { scene, scale, center, half };
  }, [gltf.scene]);

  useEffect(() => {
    onFit({
      box: {
        minX: -fitted.half.x,
        maxX: fitted.half.x,
        minY: -fitted.half.y,
        maxY: fitted.half.y,
        maxZ: fitted.half.z,
      },
    });
  }, [fitted, onFit]);

  return (
    <primitive
      object={fitted.scene}
      scale={fitted.scale}
      position={[
        -fitted.center.x * fitted.scale,
        -fitted.center.y * fitted.scale,
        -fitted.center.z * fitted.scale,
      ]}
    />
  );
}

/** Keeps a broken .glb link from crashing the canvas: it reports the failure
 *  and renders the built-in anatomical figure instead. */
class ModelBoundary extends Component<
  { fallback: ReactNode; onFail: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function HotspotDot({
  position,
  active,
  dimmed,
  reduce,
  onSelect,
  label,
}: {
  position: [number, number, number];
  active: boolean;
  dimmed: boolean;
  reduce: boolean;
  onSelect: () => void;
  label: string;
}) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const { camera } = useThree();

  useFrame((state) => {
    if (document.hidden || !group.current) return;
    group.current.quaternion.copy(camera.quaternion);
    const t = state.clock.elapsedTime;
    const pulse = reduce ? 1 : 1 + Math.sin(t * 3 + position[1] * 2) * 0.16;
    group.current.scale.setScalar(active || hovered ? pulse * 1.45 : pulse);

    // Pulsing halo on the focused hotspot only.
    if (halo.current && haloMat.current) {
      halo.current.visible = active;
      if (active) {
        const phase = reduce ? 0.3 : (t * 0.5) % 1;
        halo.current.scale.setScalar(1 + phase * 1.7);
        haloMat.current.opacity = reduce ? 0.28 : 0.6 * (1 - phase);
      }
    }
  });

  const color = '#EF4444';

  return (
    <group position={position}>
      <mesh ref={halo} visible={false} raycast={() => null}>
        <ringGeometry args={[0.088, 0.104, 48]} />
        <meshBasicMaterial ref={haloMat} color={color} transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>
      <group ref={group}>
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          name={`hotspot-${label}`}
        >
          <circleGeometry args={[0.056, 32]} />
          <meshBasicMaterial color={color} toneMapped={false} transparent opacity={dimmed && !active ? 0.45 : 1} />
        </mesh>
        <mesh raycast={() => null}>
          <ringGeometry args={[0.08, 0.102, 40]} />
          <meshBasicMaterial color={color} transparent opacity={dimmed && !active ? 0.16 : 0.3} side={THREE.DoubleSide} />
        </mesh>
        <mesh raycast={() => null}>
          <circleGeometry args={[0.155, 32]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.2} />
        </mesh>
      </group>
    </group>
  );
}

type ControlsLike = {
  target: THREE.Vector3;
  update: () => void;
  reset: () => void;
};

/** One rig for both the zoom buttons and the smooth focus on a red dot. */
function CameraController({
  zoom,
  focus,
  controls,
}: {
  zoom: number;
  focus: [number, number, number] | null;
  controls: React.MutableRefObject<ControlsLike | null>;
}) {
  const { camera } = useThree();
  const settled = useRef(false);
  const key = `${zoom}:${focus ? focus.join(',') : 'none'}`;

  useEffect(() => {
    settled.current = false;
  }, [key]);

  useFrame((_, delta) => {
    if (document.hidden || settled.current) return;
    const c = controls.current;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.pow(0.002, dt);

    const distance = 6.6 / zoom;
    const home = new THREE.Vector3(0, 0.2, 0);
    const wantTarget = focus ? new THREE.Vector3(focus[0], focus[1] + 0.12, focus[2]) : home;
    const wantPos = focus
      ? wantTarget.clone().add(new THREE.Vector3(0, 0.3, Math.max(2.2, distance * 0.44)))
      : new THREE.Vector3(0.25, 0.35, distance);

    camera.position.lerp(wantPos, k);
    if (c) {
      c.target.lerp(wantTarget, k);
      c.update();
      settled.current =
        c.target.distanceTo(wantTarget) < 0.012 && camera.position.distanceTo(wantPos) < 0.03;
    } else {
      settled.current = camera.position.distanceTo(wantPos) < 0.03;
    }
  });

  return null;
}

/** Calm orbital ring around the body, harmonized with the aura colors. */
function OrbitRing({ dark, reduce }: { dark: boolean; reduce: boolean }) {
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (document.hidden || reduce || !group.current) return;
    group.current.rotation.y += Math.min(delta, 0.05) * 0.16;
  });

  return (
    <group ref={group} position={[0, -0.08, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[1.66, 0.006, 8, 128]} />
        <meshBasicMaterial color={dark ? '#4ADCB6' : '#009C77'} transparent opacity={dark ? 0.55 : 0.4} toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2.15, 0.22, 0.07]} raycast={() => null}>
        <torusGeometry args={[1.94, 0.0045, 8, 128]} />
        <meshBasicMaterial color={dark ? '#8FBCF5' : '#00429A'} transparent opacity={dark ? 0.34 : 0.22} toneMapped={false} />
      </mesh>
      <mesh position={[1.66, 0, 0]} raycast={() => null}>
        <sphereGeometry args={[0.026, 16, 16]} />
        <meshBasicMaterial color={dark ? '#4ADCB6' : '#009C77'} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Soft #00429A / #009C77 halo behind the silhouette. */
function Aura({ dark }: { dark: boolean }) {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(0,156,119,0.55)');
      grad.addColorStop(0.4, 'rgba(0,66,154,0.34)');
      grad.addColorStop(1, 'rgba(0,66,154,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <sprite position={[0, 0.1, -0.75]} scale={[4.6, 5.6, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        opacity={dark ? 0.85 : 0.6}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
}

const STATUS_TONE: Record<'ok' | 'warn' | 'idle' | 'error', { dot: string; icon: ReactNode }> = {
  ok: { dot: 'bg-teal', icon: <CheckCircle2 size={13} className="text-teal" /> },
  warn: { dot: 'bg-amber-500', icon: <TriangleAlert size={13} className="text-amber-500" /> },
  idle: { dot: 'bg-slate-400', icon: <Link2 size={13} className="text-slate-400" /> },
  error: { dot: 'bg-red-500', icon: <TriangleAlert size={13} className="text-red-500" /> },
};

export function HumanBody3DBase({
  hotspots,
  activeId,
  onSelect,
  modelUrl,
  onModelLinkChange,
}: {
  hotspots: Hotspot[];
  activeId: string | null;
  onSelect: (h: Hotspot | null) => void;
  modelUrl?: string;
  /** Persists a new share link or .glb address for the body model. */
  onModelLinkChange?: (url: string) => void;
}) {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const reduce = usePrefersReducedMotion();
  const controls = useRef<ControlsLike | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState<Fit | null>(null);
  const [focus, setFocus] = useState<[number, number, number] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [draft, setDraft] = useState(modelUrl ?? '');
  const [nearView, setNearView] = useState(false);
  const shell = useRef<HTMLDivElement>(null);

  const active = hotspots.find((h) => h.id === activeId) ?? null;
  const kind = bodySourceKind(modelUrl);
  const directUrl = isDirectModelUrl(modelUrl ?? '') ? modelUrl?.trim() : undefined;
  const status = bodySourceStatus(modelUrl, loadFailed);
  const tone = STATUS_TONE[status.tone];

  /** The body mesh can be tens of megabytes, so it loads only when the
   *  viewer comes near the screen. The anatomical figure shows meanwhile. */
  useEffect(() => {
    const el = shell.current;
    if (!el || nearView) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [nearView]);

  const loadUrl = nearView ? directUrl : undefined;

  /** Reference space → custom model bounding box (unchanged for the built-in body). */
  const points = useMemo(() => {
    return hotspots.map((h) => {
      if (!fit) return { hotspot: h, position: h.position };
      const { box } = fit;
      const u = (h.position[0] - REF_BOX.minX) / (REF_BOX.maxX - REF_BOX.minX);
      const v = (h.position[1] - REF_BOX.minY) / (REF_BOX.maxY - REF_BOX.minY);
      const position: [number, number, number] = [
        box.minX + Math.min(1, Math.max(0, u)) * (box.maxX - box.minX),
        box.minY + Math.min(1, Math.max(0, v)) * (box.maxY - box.minY),
        Math.min(box.maxZ, box.maxZ * 0.92 + 0.08),
      ];
      return { hotspot: h, position };
    });
  }, [hotspots, fit]);

  useEffect(() => {
    if (!activeId) setFocus(null);
  }, [activeId]);

  useEffect(() => {
    if (!active) return;
    const found = points.find((p) => p.hotspot.id === active.id);
    if (found) setFocus(found.position);
  }, [active, points]);

  useEffect(() => {
    setLoadFailed(false);
    setFit(null);
    setDraft(modelUrl ?? '');
  }, [modelUrl]);

  const reset = () => {
    setZoom(1);
    setFocus(null);
    onSelect(null);
  };

  const resetLink = () => {
    setLoadFailed(false);
    onModelLinkChange?.(DEFAULT_BODY_MODEL_URL);
    setDraft(DEFAULT_BODY_MODEL_URL);
  };

  const applyLink = (value: string) => {
    onModelLinkChange?.(value);
    setDraft(value === PROCEDURAL_MODEL ? '' : value);
    setLinkOpen(false);
  };

  return (
    <div ref={shell} className="relative overflow-hidden rounded-3xl">
      <div className="relative h-[470px] w-full sm:h-[590px]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,#FFFFFF_0%,#F8FAFC_55%,#EEF3F9_100%)] transition-colors duration-300 dark:bg-[radial-gradient(circle_at_50%_28%,#12203A_0%,#0B1626_55%,#070D19_100%)]" />
        <Canvas
          camera={{ position: [0.25, 0.35, 6.6], fov: 36 }}
          shadows
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          onPointerMissed={() => onSelect(null)}
        >
          <ambientLight intensity={dark ? 0.5 : 0.85} />
          <hemisphereLight args={['#ffffff', dark ? '#1e293b' : '#cbd5e1', dark ? 0.55 : 0.9]} />
          <pointLight position={[0, 1.2, 5]} intensity={0.35} color="#BFDCF5" />
          <directionalLight position={[3.2, 5, 4]} intensity={dark ? 1.1 : 1.5} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 2.4, 2]} intensity={0.7} />
          {/* rim lights that draw the brand aura around the silhouette */}
          <directionalLight position={[-2.6, 2.2, -3.8]} intensity={dark ? 1.5 : 0.9} color="#00429A" />
          <directionalLight position={[2.9, -0.6, -3.2]} intensity={dark ? 1.3 : 0.7} color="#009C77" />
          <pointLight position={[-2, -1, 3]} intensity={0.5} color="#E6F7F2" />
          <pointLight position={[2, 2.4, -3]} intensity={0.5} color="#D3E2F6" />

          <Aura dark={dark} />
          <OrbitRing dark={dark} reduce={reduce} />

          <Suspense fallback={<group position={[0, 0.12, 0]}><Body dark={dark} /></group>}>
            <group position={[0, 0.12, 0]}>
              {loadUrl ? (
                <ModelBoundary
                  key={loadUrl}
                  onFail={() => {
                    setLoadFailed(true);
                    setFit(null);
                  }}
                  fallback={<Body dark={dark} />}
                >
                  <CustomModel url={loadUrl} onFit={setFit} />
                </ModelBoundary>
              ) : (
                <Body dark={dark} />
              )}
              {points.map(({ hotspot, position }) => (
                <HotspotDot
                  key={hotspot.id}
                  label={hotspot.id}
                  position={position}
                  active={hotspot.id === activeId}
                  dimmed={!!activeId}
                  reduce={reduce}
                  onSelect={() => onSelect(hotspot)}
                />
              ))}
            </group>
            <ContactShadows position={[0, -1.36, 0]} opacity={dark ? 0.45 : 0.28} scale={7} blur={2.6} far={3} color={dark ? '#000000' : '#00429A'} />
          </Suspense>

          <CameraController zoom={zoom} focus={focus} controls={controls} />
          <OrbitControls
            ref={(r) => {
              controls.current = (r as unknown as ControlsLike | null) ?? null;
            }}
            target={[0, 0.2, 0]}
            enablePan={false}
            minDistance={3.2}
            maxDistance={9.5}
            minPolarAngle={Math.PI / 3.4}
            maxPolarAngle={Math.PI / 1.85}
            enableDamping
            dampingFactor={0.08}
            rotateSpeed={0.7}
          />
        </Canvas>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="pointer-events-auto rounded-full border border-brand/10 bg-white/85 px-3.5 py-1.5 text-[14px] font-semibold text-slate-500  dark:border-white/10 dark:bg-white/10 dark:text-slate-300">
            Aylantirish uchun bosing va torting
          </span>
          <div className="pointer-events-auto flex gap-1.5">
            {onModelLinkChange && (
              <button
                onClick={() => {
                  setDraft(modelUrl === PROCEDURAL_MODEL ? '' : modelUrl ?? '');
                  setLinkOpen((v) => !v);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/10 bg-white/85 text-brand  transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#8FBCF5]"
                aria-label="3D manba havolasini o‘zgartirish"
                title="3D manba havolasi"
              >
                <Link2 size={16} />
              </button>
            )}
            <button
              onClick={() => setZoom((z) => Math.min(1.7, +(z + 0.2).toFixed(2)))}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/10 bg-white/85 text-brand  transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#8FBCF5]"
              aria-label="Yaqinlashtirish"
            >
              <ZoomIn size={16} />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.2).toFixed(2)))}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/10 bg-white/85 text-brand  transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#8FBCF5]"
              aria-label="Uzoqlashtirish"
            >
              <ZoomOut size={16} />
            </button>
            <button
              onClick={reset}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/10 bg-white/85 text-brand  transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#8FBCF5]"
              aria-label="Umumiy ko‘rinishga qaytish"
              title="Umumiy ko‘rinishga qaytish"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        {active ? (
          <button
            onClick={reset}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-white/90 px-3.5 py-2 text-[14px] font-bold text-brand shadow-sm  transition hover:bg-white dark:border-white/15 dark:bg-[#0E1A2C]/90 dark:text-[#8FBCF5]"
          >
            <RotateCcw size={13} /> Umumiy ko‘rinishga qaytish
          </button>
        ) : (
          <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full border border-brand/10 bg-white/85 px-3.5 py-1.5 text-[14px] font-semibold text-slate-500  dark:border-white/10 dark:bg-white/10 dark:text-slate-300">
            <Maximize2 size={12} className="text-teal" /> Qizil nuqtani bosing
          </div>
        )}

        {linkOpen && onModelLinkChange && (
          <div className="absolute inset-x-3 bottom-3 z-20 rounded-2xl border border-brand/15 bg-white/95 p-3 shadow-[0_18px_50px_rgba(0,66,154,0.2)] backdrop-blur-xl dark:border-white/15 dark:bg-[#0E1A2C]/95">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-wider text-slate-500">
                3D manba havolasi
              </span>
              <button
                onClick={() => setLinkOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-brand"
                aria-label="Havola oynasini yopish"
              >
                <X size={14} />
              </button>
            </div>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyLink(draft.trim() || PROCEDURAL_MODEL);
              }}
              inputMode="url"
              spellCheck={false}
              placeholder={DEFAULT_BODY_MODEL_URL}
              aria-label="3D manba havolasi"
              className="mt-2 w-full rounded-xl border border-brand/15 bg-white/90 px-3 py-2 text-[13px] text-slate-700 outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10 dark:border-white/15 dark:bg-[#0A1322] dark:text-slate-100"
            />
            <p className="mt-1.5 text-[12px] leading-snug text-slate-500">
              To‘g‘ridan-to‘g‘ri .glb yoki .gltf manzili yuklanadi. Galereya sahifasi havolasi
              brauzerda o‘qilmaydi.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => applyLink(draft.trim() || PROCEDURAL_MODEL)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-[12.5px] font-bold text-white transition hover:bg-[#003A88]"
              >
                <CheckCircle2 size={13} /> Saqlash
              </button>
              <button
                onClick={() => {
                  resetLink();
                  setLinkOpen(false);
                }}
                className="rounded-xl border border-brand/15 bg-white/80 px-3 py-2 text-[12.5px] font-semibold text-brand dark:border-white/15 dark:bg-white/10 dark:text-[#8FBCF5]"
              >
                Standart havola
              </button>
              <button
                onClick={() => {
                  setDraft('');
                  applyLink(PROCEDURAL_MODEL);
                }}
                className="rounded-xl border border-brand/10 bg-white/70 px-3 py-2 text-[12.5px] font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5"
              >
                Anatomik model
              </button>
            </div>
          </div>
        )}
      </div>

      {/* source status — explains the link state without covering the model */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand/10 bg-white/85 px-3 py-2 dark:border-white/10 dark:bg-[#0B1524]/85">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 shrink-0">{tone.icon}</span>
          <span className="max-w-[64ch] text-[12.5px] font-medium leading-snug text-slate-500 dark:text-slate-400">
            {status.text}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {status.shareable && modelUrl && (
            <a
              href={modelUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 rounded-lg border border-brand/10 bg-white/80 px-2.5 py-1 text-[12px] font-semibold text-brand dark:border-white/10 dark:bg-white/10 dark:text-[#8FBCF5]"
            >
              Manbani ochish <ExternalLink size={11} />
            </a>
          )}
          {onModelLinkChange && (
            <button
              onClick={() => {
                setDraft(modelUrl === PROCEDURAL_MODEL ? '' : modelUrl ?? '');
                setLinkOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-brand/10 bg-white/80 px-2.5 py-1 text-[12px] font-semibold text-brand dark:border-white/10 dark:bg-white/10 dark:text-[#8FBCF5]"
            >
              <Link2 size={11} /> Havolani o‘zgartirish
            </button>
          )}
          {kind === 'direct' && loadFailed && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[12px] font-semibold text-red-500">
              <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} /> Xatolik
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export const HumanBody3D = memo(HumanBody3DBase);
