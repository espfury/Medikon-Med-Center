import { Component, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { memo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { BedDouble, Expand, Sofa as SofaIcon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

type ControlsLike = { target: THREE.Vector3; update: () => void };

export type RoomPreset = 'overview' | 'bed' | 'lounge';

const PRESETS: Record<RoomPreset, { label: string; position: [number, number, number]; target: [number, number, number]; icon: React.ReactNode }> = {
  overview: {
    label: 'Umumiy ko‘rinish',
    position: [5.2, 3.4, 6.4],
    target: [0, 0.8, 0],
    icon: <Expand size={14} />,
  },
  bed: {
    label: 'Yotoq zonasi',
    position: [1.1, 1.9, 4.2],
    target: [-1.1, 0.85, 0.6],
    icon: <BedDouble size={14} />,
  },
  lounge: {
    label: 'Dam olish burchagi',
    position: [-3.6, 2.2, 3.4],
    target: [2.1, 0.8, -1.1],
    icon: <SofaIcon size={14} />,
  },
};

function Material({ color, roughness = 0.85, metalness = 0.02 }: { color: string; roughness?: number; metalness?: number }) {
  return <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />;
}

function Bed({ accent }: { accent: string }) {
  return (
    <group position={[-1.15, 0, 0.55]}>
      {/* headboard */}
      <mesh position={[0, 0.62, -1.06]} castShadow>
        <boxGeometry args={[1.85, 1.1, 0.1]} />
        <Material color="#F1F5F9" />
      </mesh>
      {/* frame */}
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.32, 2.15]} />
        <Material color="#E2E8F0" />
      </mesh>
      {/* mattress */}
      <mesh position={[0, 0.5, 0.02]} castShadow>
        <boxGeometry args={[1.7, 0.22, 2.0]} />
        <Material color="#FFFFFF" roughness={0.95} />
      </mesh>
      {/* pillows */}
      <mesh position={[-0.42, 0.63, -0.75]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.66, 0.14, 0.38]} />
        <Material color="#F8FAFC" roughness={0.95} />
      </mesh>
      <mesh position={[0.42, 0.63, -0.75]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.66, 0.14, 0.38]} />
        <Material color="#F8FAFC" roughness={0.95} />
      </mesh>
      {/* blanket */}
      <mesh position={[0, 0.63, 0.42]} castShadow>
        <boxGeometry args={[1.74, 0.1, 1.2]} />
        <Material color={accent} roughness={0.9} />
      </mesh>
      {/* legs */}
      {[-0.75, 0.75].map((x) =>
        [-0.9, 0.9].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.06, z]}>
            <cylinderGeometry args={[0.045, 0.045, 0.14, 14]} />
            <Material color="#CBD5E1" metalness={0.5} roughness={0.4} />
          </mesh>
        )),
      )}
    </group>
  );
}

function Sofa({ accent }: { accent: string }) {
  return (
    <group position={[2.15, 0, -1.15]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.34, 0.85]} />
        <Material color={accent} />
      </mesh>
      <mesh position={[0, 0.62, -0.34]} castShadow>
        <boxGeometry args={[1.7, 0.62, 0.18]} />
        <Material color={accent} />
      </mesh>
      {[-0.79, 0.79].map((x) => (
        <mesh key={x} position={[x, 0.52, 0]} castShadow>
          <boxGeometry args={[0.16, 0.46, 0.85]} />
          <Material color={accent} />
        </mesh>
      ))}
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.5, 0.04]} castShadow>
          <boxGeometry args={[0.7, 0.14, 0.72]} />
          <Material color="#FFFFFF" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Table({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.06, 32]} />
        <Material color="#F1F5F9" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 0.36, 16]} />
        <Material color="#CBD5E1" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Plant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.11, 0.28, 20]} />
        <Material color="#E2E8F0" />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial color="#009C77" roughness={0.8} />
      </mesh>
      <mesh position={[0.1, 0.66, 0.04]} castShadow>
        <sphereGeometry args={[0.15, 20, 20]} />
        <meshStandardMaterial color="#0BAF88" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Lamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.84, 10]} />
        <Material color="#CBD5E1" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.86, 0]}>
        <cylinderGeometry args={[0.13, 0.17, 0.16, 24, 1, true]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFF6D8" emissiveIntensity={1.1} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 0.82, 0]} intensity={0.7} distance={3.2} color="#FFF4DC" />
    </group>
  );
}

function Room({ variant, dark }: { variant: 'lux' | 'superlux'; dark: boolean }) {
  const isSuper = variant === 'superlux';
  const accent = dark ? (isSuper ? '#1F6E5B' : '#24405F') : isSuper ? '#BFE6DA' : '#D5E6E0';

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color={dark ? '#13213A' : isSuper ? '#E6EEF6' : '#EAF1F8'} roughness={0.3} metalness={0.08} />
      </mesh>
      {/* floor accent rug */}
      <mesh position={[0.9, 0.006, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.4, 48]} />
        <meshStandardMaterial color={accent} roughness={0.95} />
      </mesh>

      {/* back wall */}
      <mesh position={[0, 1.6, -2.4]} receiveShadow>
        <planeGeometry args={[8, 3.2]} />
        <Material color={dark ? '#16253C' : '#F7FAFD'} roughness={0.92} />
      </mesh>
      {/* left wall */}
      <mesh position={[-4, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8, 3.2]} />
        <Material color={dark ? '#11203A' : '#EDF4FA'} roughness={0.92} />
      </mesh>
      {/* skirting */}
      <mesh position={[0, 0.05, -2.38]}>
        <boxGeometry args={[8, 0.1, 0.04]} />
        <Material color="#DCE5EF" />
      </mesh>

      {/* window on back wall */}
      <mesh position={[1.1, 1.65, -2.38]}>
        <planeGeometry args={[2.28, 1.42]} />
        <Material color="#FFFFFF" roughness={0.8} />
      </mesh>
      <mesh position={[1.1, 1.65, -2.37]}>
        <planeGeometry args={[2.08, 1.22]} />
        <meshStandardMaterial color="#BEDCF4" emissive="#CFE6F8" emissiveIntensity={0.45} roughness={0.12} metalness={0.2} />
      </mesh>
      <mesh position={[1.1, 1.65, -2.36]}>
        <boxGeometry args={[0.05, 1.22, 0.02]} />
        <Material color="#FFFFFF" roughness={0.8} />
      </mesh>
      <mesh position={[1.1, 1.65, -2.36]}>
        <boxGeometry args={[2.08, 0.05, 0.02]} />
        <Material color="#FFFFFF" roughness={0.8} />
      </mesh>

      {/* TV */}
      <mesh position={[-2.0, 1.75, -2.34]}>
        <boxGeometry args={[1.3, 0.75, 0.05]} />
        <meshStandardMaterial color="#0B1728" roughness={0.4} />
      </mesh>
      <mesh position={[-2.0, 1.75, -2.31]}>
        <planeGeometry args={[1.22, 0.67]} />
        <meshStandardMaterial color="#7FA9D4" emissive="#3F6EA8" emissiveIntensity={0.35} />
      </mesh>

      <Bed accent={accent} />
      <Sofa accent={accent} />
      <Table position={[0.95, 0, 0.95]} />
      <Lamp position={[0.28, 0, -1.62]} />
      <Plant position={[3.4, 0, -1.9]} />
      <Plant position={[-3.5, 0, 1.7]} />

      {/* bedside cabinet + water */}
      <group position={[-0.28, 0, -0.85]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.5, 0.56, 0.42]} />
          <Material color="#FFFFFF" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.045, 0.05, 0.16, 16]} />
          <meshStandardMaterial color="#D6E9FA" transparent opacity={0.75} roughness={0.1} />
        </mesh>
      </group>

      {isSuper && (
        <>
          {/* bathroom frosted partition */}
          <mesh position={[3.3, 1.2, 0.4]} rotation={[0, -0.15, 0]}>
            <boxGeometry args={[0.06, 2.4, 2.6]} />
            <meshStandardMaterial color="#E8F2FB" transparent opacity={0.42} roughness={0.1} metalness={0.15} />
          </mesh>
          <mesh position={[3.3, 0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.3, 2.6]} />
            <meshStandardMaterial color="#E3EDF7" roughness={0.25} />
          </mesh>
          {/* lounge armchair */}
          <group position={[1.0, 0, -1.7]} rotation={[0, 0.5, 0]}>
            <mesh position={[0, 0.32, 0]} castShadow>
              <boxGeometry args={[0.8, 0.36, 0.75]} />
              <Material color={accent} />
            </mesh>
            <mesh position={[0, 0.66, -0.3]} castShadow>
              <boxGeometry args={[0.8, 0.6, 0.16]} />
              <Material color={accent} />
            </mesh>
          </group>
          {/* ceiling light strip */}
          <mesh position={[0, 3.15, -0.6]}>
            <boxGeometry args={[2.4, 0.04, 0.16]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFBEE" emissiveIntensity={1.4} />
          </mesh>
        </>
      )}
    </group>
  );
}

function CameraRig({ preset }: { preset: RoomPreset }) {
  const { camera } = useThree();
  const controls = useRef<ControlsLike | null>(null);
  const target = useRef(new THREE.Vector3(...PRESETS[preset].target));
  const pos = useRef(new THREE.Vector3(...PRESETS[preset].position));
  const animating = useRef(true);

  useEffect(() => {
    target.current.set(...PRESETS[preset].target);
    pos.current.set(...PRESETS[preset].position);
    animating.current = true;
  }, [preset]);

  useFrame(() => {
    if (document.hidden || !animating.current) return;
    camera.position.lerp(pos.current, 0.06);
    if (controls.current) {
      controls.current.target.lerp(target.current, 0.08);
      controls.current.update();
    }
    if (camera.position.distanceTo(pos.current) < 0.02) animating.current = false;
  });

  return (
    <OrbitControls
      ref={(r) => {
        controls.current = r as unknown as ControlsLike | null;
      }}
      enablePan={false}
      enableZoom
      minDistance={2.4}
      maxDistance={12}
      maxPolarAngle={Math.PI / 2.15}
      minPolarAngle={0.25}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.6}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

class RoomModelBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GlbRoom({ url }: { url: string }) {
  try {
    const { scene } = useGLTF(url);
    return <primitive object={scene} />;
  } catch {
    return null;
  }
}

export function Room3DBase({
  variant,
  embedded = false,
  modelUrl,
}: {
  variant: 'lux' | 'superlux';
  embedded?: boolean;
  modelUrl?: string;
}) {
  const [preset, setPreset] = useState<RoomPreset>('overview');
  const [resetKey, setResetKey] = useState(0);
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const shell = useRef<HTMLDivElement>(null);
  const [nearView, setNearView] = useState(false);

  useEffect(() => {
    const el = shell.current;
    if (!el || nearView) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNearView(true);
          obs.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [nearView]);

  return (
    <div
      ref={shell}
      className={`relative overflow-hidden rounded-3xl border border-brand/10 bg-surface transition-colors duration-300 dark:border-white/10 ${embedded ? 'h-[340px]' : 'h-[420px] sm:h-[480px]'}`}
    >
      {!nearView ? (
        <div className="flex h-full w-full items-center justify-center text-[13px] font-semibold text-slate-500">
          3D ko‘rinish yuklanmoqda…
        </div>
      ) : (
      <Canvas
        key={resetKey}
        camera={{ position: PRESETS.overview.position, fov: 42 }}
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <color attach="background" args={[dark ? '#0B1626' : '#F4F8FC']} />
        <ambientLight intensity={dark ? 0.35 : 0.5} />
        <hemisphereLight args={[dark ? '#cfe0f5' : '#ffffff', dark ? '#0a1424' : '#cfdde9', dark ? 0.5 : 0.6]} />
        <directionalLight
          position={[4.5, 6.5, 4]}
          intensity={1.5}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        <pointLight position={[1, 1.2, -1.6]} intensity={0.8} color="#FFEFD0" />
        <pointLight position={[2.6, 1.4, 1.8]} intensity={0.5} color="#DCEBFA" />

        <Suspense fallback={null}>
          {modelUrl && /^https?:\/\//.test(modelUrl) ? (
            <RoomModelBoundary fallback={<Room variant={variant} dark={dark} />}>
              <GlbRoom url={modelUrl} />
            </RoomModelBoundary>
          ) : (
            <Room variant={variant} dark={dark} />
          )}
          <ContactShadows position={[0, 0.002, 0]} opacity={dark ? 0.4 : 0.25} scale={9} blur={2.4} far={4} color={dark ? '#000000' : '#00429A'} />
        </Suspense>

        <CameraRig preset={preset} />
      </Canvas>
      )}

      {nearView && (
      <>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-1.5 p-3">
        {(Object.keys(PRESETS) as RoomPreset[]).map((key) => (
          <button
            key={key}
            onClick={() => {
              if (key === preset) setResetKey((k) => k + 1);
              else setPreset(key);
            }}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12.5px] font-semibold  transition ${
              preset === key
                ? 'bg-brand text-white shadow-[0_6px_18px_rgba(0,66,154,0.25)]'
                : 'border border-brand/10 bg-white/85 text-slate-600 hover:text-brand'
            }`}
          >
            {PRESETS[key].icon}
            {PRESETS[key].label}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-brand/10 bg-white/85 px-3 py-1 text-[12px] font-semibold uppercase tracking-wider text-slate-500 ">
        {variant === 'superlux' ? 'Super Lux · 3D' : 'Lux · 3D'} ko‘rinish
      </div>
      </>
      )}
    </div>
  );
}

export const Room3D = memo(Room3DBase);
