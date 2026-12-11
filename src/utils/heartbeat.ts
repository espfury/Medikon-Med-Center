import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { usePrefersReducedMotion } from './motion';

/** One full cardiac cycle: systole (lub–dub) + a calm diastole rest. */
export const CARDIAC_PERIOD = 1.24;

/** Smooth cosine bump. Zero at both edges, so the loop joins seamlessly. */
function bump(phase: number, center: number, width: number): number {
  const d = (phase - center) / width;
  if (Math.abs(d) >= 1) return 0;
  return 0.5 * (1 + Math.cos(Math.PI * d));
}

/** Physiological pulse curve in the 0…1 range for a time in seconds.
 *  The first bump is the strong ventricular contraction, the second is the
 *  softer closing of the valves; the rest of the cycle is diastole. */
export function cardiacAmplitude(time: number, period = CARDIAC_PERIOD): number {
  const phase = (((time % period) + period) % period) / period;
  const lub = bump(phase, 0.062, 0.062);
  const dub = 0.58 * bump(phase, 0.205, 0.062);
  return Math.min(1, lub + dub);
}

type BeatTargets = {
  /** Element that scales and tilts with each beat. */
  core?: RefObject<HTMLElement | null>;
  /** Glow halo whose strength follows the same curve. */
  glow?: RefObject<HTMLElement | null>;
  /** Rings that expand outward once per beat. */
  rings?: RefObject<HTMLElement | null>[];
};

/** Drives a realistic cardiac pulse on plain DOM nodes with requestAnimationFrame.
 *  Only `transform` and `opacity` change, so the work stays on the compositor.
 *  Under `prefers-reduced-motion` the elements rest at their calm base state. */
export function useCardiacBeat(targets: BeatTargets): void {
  const reduce = usePrefersReducedMotion();
  const latest = useRef(targets);
  latest.current = targets;
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    let running = !document.hidden;

    const frame = (now: number) => {
      if (document.hidden) {
        running = false;
        raf = 0;
        return;
      }
      const elapsed = (now - start) / 1000;
      const calm = reduceRef.current;
      const amp = calm ? 0 : cardiacAmplitude(elapsed);
      const breathe = calm ? 0 : Math.sin(elapsed * 0.72) * 0.5 + 0.5;
      const { core, glow, rings } = latest.current;

      if (core?.current) {
        const scale = 1 + amp * 0.055;
        const tilt = amp * 0.85 + breathe * 0.3;
        core.current.style.transform = `scale(${scale.toFixed(4)}) rotate(${tilt.toFixed(3)}deg)`;
      }

      if (glow?.current) {
        glow.current.style.opacity = (0.3 + amp * 0.6 + breathe * 0.06).toFixed(3);
        glow.current.style.transform = `scale(${(1 + amp * 0.09).toFixed(4)})`;
      }

      rings?.forEach((ring, index) => {
        const el = ring?.current;
        if (!el) return;
        if (calm) {
          el.style.opacity = '0.16';
          el.style.transform = 'scale(1.35)';
          return;
        }
        const shifted = (elapsed + index * (CARDIAC_PERIOD / 2)) % CARDIAC_PERIOD;
        const progress = Math.min(1, shifted / (CARDIAC_PERIOD * 0.62));
        el.style.transform = `scale(${(1 + progress * 0.95).toFixed(4)})`;
        el.style.opacity = (0.5 * (1 - progress) ** 1.6 + 0.04).toFixed(3);
      });

      if (running) raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else {
        if (!raf) {
          running = true;
          raf = requestAnimationFrame(frame);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    if (!document.hidden) raf = requestAnimationFrame(frame);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}
