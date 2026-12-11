import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useSnow } from '../context/SnowContext';

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  opacity: number;
  depth: number;
}

const MAX_DPR = 2;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function flakeCount(width: number): number {
  if (width < 768) return 22;
  return 38;
}

export function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flakesRef = useRef<Flake[]>([]);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const themeRef = useRef<'light' | 'dark'>('light');
  const [reduced, setReduced] = useState<boolean>(prefersReducedMotion());

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  const { theme } = useTheme();
  const { snowEnabled } = useSnow();

  // Keep refs in sync without restarting the loop.
  themeRef.current = theme;

  // Init / resize flakes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const initFlakes = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const count = flakeCount(w);
      const flakes: Flake[] = [];
      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.5 + Math.random() * 3,
          speed: 0.3 + Math.random() * 0.7,
          drift: 0.4 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
          opacity: 0.4 + Math.random() * 0.5,
          depth: Math.random(),
        });
      }
      flakesRef.current = flakes;
    };

    initFlakes();

    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(initFlakes, 200);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
        if (resizeTimer) window.clearTimeout(resizeTimer);
    };
  }, []);

  // Main animation loop, controlled by snowEnabled.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stop = () => {
      runningRef.current = false;
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      // Clear canvas.
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    if (!snowEnabled || reduced) {
      stop();
      return;
    }

    const setupCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setupCanvas();

    runningRef.current = true;
    let last = performance.now();

    const loop = (now: number) => {
      if (!runningRef.current) return;
      if (document.hidden) {
        rafRef.current = window.requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(32, now - last);
      last = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const dark = themeRef.current === 'dark';
      const flakes = flakesRef.current;
      const time = now * 0.001;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * (0.5 + f.depth * 0.5) * (dt / 16);
        f.x += Math.sin(f.phase + time * 0.6) * 0.15 * f.drift;
        f.phase += 0.002 * (dt / 16);

        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }
        if (f.x < -8) f.x = w + 8;
        if (f.x > w + 8) f.x = -8;

        const alpha = f.opacity * (dark ? 1 : 0.95);
        if (dark) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.72 * alpha})`;
          ctx.shadowColor = 'rgba(143, 188, 245, 0.25)';
          ctx.shadowBlur = 3;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.88 * alpha})`;
          ctx.shadowColor = 'rgba(0, 66, 154, 0.22)';
          ctx.shadowBlur = 4;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    const onResizeCanvas = () => setupCanvas();
    window.addEventListener('resize', onResizeCanvas);

    const onVisibilityChange = () => {
      if (document.hidden) {
        // pause: keep raf but skip drawing (handled in loop)
      } else {
        last = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      runningRef.current = false;
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('resize', onResizeCanvas);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [snowEnabled, reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: 20 }}
    />
  );
}
