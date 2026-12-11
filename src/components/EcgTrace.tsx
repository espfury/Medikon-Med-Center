import { memo, useId } from 'react';
import { CARDIAC_PERIOD } from '../utils/heartbeat';

const TRACE =
  'M0 40 H90 L98 40 L104 30 L110 40 L116 40 L122 14 L128 62 L134 40 L142 40 L148 34 L154 40 ' +
  'H240 L248 40 L254 30 L260 40 L266 40 L272 14 L278 62 L284 40 L292 40 L298 34 L304 40 ' +
  'H390 L398 40 L404 30 L410 40 L416 40 L422 14 L428 62 L434 40 L442 40 L448 34 L454 40 H600';

/** A calm ECG trace. The bright stroke sweeps in from the left, rests, then
 *  repeats. Under `prefers-reduced-motion` the line stays static and visible. */
export function EcgTraceBase({ delay = 0, className = '' }: { delay?: number; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `ecg-grad-${uid}`;
  const clipId = `ecg-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 600 72"
      aria-hidden
      preserveAspectRatio="none"
      className={`h-12 w-full sm:h-14 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#00429A" />
          <stop offset="55%" stopColor="#009C77" />
          <stop offset="100%" stopColor="#4ADCB6" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="600" height="72" />
        </clipPath>
      </defs>

      <path
        d={TRACE}
        fill="none"
        stroke="#00429A"
        strokeOpacity="0.16"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="dark:hidden"
      />
      <path
        d={TRACE}
        fill="none"
        stroke="#8FBCF5"
        strokeOpacity="0.2"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="hidden dark:block"
      />

      <g clipPath={`url(#${clipId})`}>
        <path
          d={TRACE}
          pathLength={1}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2.1"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="ecg-beat"
          style={{
            animationDelay: `${delay}s`,
            animationDuration: `${CARDIAC_PERIOD}s`,
            filter: 'drop-shadow(0 0 5px rgba(0, 156, 119, 0.55))',
          }}
        />
      </g>
    </svg>
  );
}

export const EcgTrace = memo(EcgTraceBase);
