import { memo, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Activity, Clock3, FlaskConical, Heart, Stethoscope } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useCardiacBeat } from '../utils/heartbeat';
import { EcgTrace } from './EcgTrace';

type Callout = {
  id: string;
  text: string;
  icon: React.ReactNode;
  tone: 'brand' | 'teal';
  className: string;
  delay: number;
};

const callouts: Callout[] = [
  {
    id: 'experts',
    text: 'Tajribali mutaxassislar',
    icon: <Stethoscope size={14} />,
    tone: 'brand',
    className: 'left-0 top-[16%]',
    delay: 0,
  },
  {
    id: 'open',
    text: 'Qabul davom etmoqda',
    icon: <Clock3 size={14} />,
    tone: 'teal',
    className: 'right-0 top-[10%]',
    delay: 0.8,
  },
  {
    id: 'lab',
    text: 'O‘z laboratoriyamiz',
    icon: <FlaskConical size={14} />,
    tone: 'teal',
    className: 'bottom-[16%] left-[2%]',
    delay: 1.6,
  },
  {
    id: 'diag',
    text: '3D diagnostika',
    icon: <Activity size={14} />,
    tone: 'brand',
    className: 'bottom-[10%] right-[2%]',
    delay: 2.4,
  },
];

/** Central heart emblem with orbital rings and floating glass callouts. */
export function HeroHeartBase() {
  const { data } = useApp();
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const ringRotate = useTransform(scrollY, [0, 900], [0, reduce ? 0 : 85]);
  const counterRotate = useTransform(scrollY, [0, 900], [0, reduce ? 0 : -55]);
  const drift = useTransform(scrollY, [0, 700], [0, reduce ? 0 : -26]);

  // Ultra-smooth cardiac pulse: lub–dub systole, then a calm diastole rest.
  const core = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const ringA = useRef<HTMLSpanElement>(null);
  const ringB = useRef<HTMLSpanElement>(null);
  useCardiacBeat({ core, glow, rings: [ringA, ringB] });

  const logo = data.clinic.logo || '/medikon-logo-icon.png';

  return (
    <div className="relative mx-auto flex h-[380px] w-full max-w-[430px] items-center justify-center sm:h-[420px]">
      {/* orbital rings */}
      <motion.div style={{ rotate: ringRotate }} className="absolute inset-0 grid place-items-center">
        <div className="orbit-ring absolute h-[300px] w-[300px] rounded-full border border-dashed border-brand/20 dark:border-[#8FBCF5]/25" />
        <span className="absolute left-[calc(50%-150px)] top-1/2 h-2.5 w-2.5 rounded-full bg-brand/60 shadow-[0_0_12px_rgba(0,66,154,0.6)] dark:bg-[#8FBCF5]" />
      </motion.div>

      <motion.div
        style={{ rotate: counterRotate }}
        className="absolute inset-0 grid place-items-center"
      >
        <div className="orbit-ring-reverse absolute h-[370px] w-[370px] rounded-full border border-teal/20 dark:border-teal/25" />
        <span className="absolute left-[calc(50%+185px)] top-[36%] h-2 w-2 rounded-full bg-teal shadow-[0_0_12px_rgba(0,156,119,0.7)]" />
      </motion.div>

      {/* soft aura */}
      <div className="pointer-events-none absolute h-[260px] w-[260px] rounded-full bg-[radial-gradient(circle,rgba(0,66,154,0.16)_0%,rgba(0,156,119,0.12)_45%,transparent_70%)] blur-xl dark:bg-[radial-gradient(circle,rgba(0,66,154,0.55)_0%,rgba(0,156,119,0.3)_45%,transparent_72%)]" />

      {/* pulse rings behind heart — expand once per beat, driven by the same curve */}
      <span
        ref={ringA}
        className="heart-ring pointer-events-none absolute h-[150px] w-[150px] rounded-full border border-teal/40"
        style={{ opacity: 0.25 }}
      />
      <span
        ref={ringB}
        className="heart-ring pointer-events-none absolute h-[150px] w-[150px] rounded-full border border-brand/35"
        style={{ opacity: 0.2 }}
      />

      {/* heart emblem */}
      <motion.div style={{ y: drift }} className="relative z-10">
        <div
          ref={glow}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(0,66,154,0.34)_0%,rgba(0,156,119,0.26)_48%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(74,220,182,0.4)_0%,rgba(0,66,154,0.42)_48%,transparent_74%)]"
          style={{ opacity: 0.34, willChange: 'transform, opacity' }}
        />
        <div
          ref={core}
          className="heart-core relative flex h-[150px] w-[150px] flex-col items-center justify-center rounded-[38px] border border-brand/15 bg-white/92 shadow-[0_20px_60px_rgba(0,66,154,0.22)] dark:border-white/15 dark:bg-[#0F172A]/92"
        >
          <img src={logo} alt={data.clinic.name} className="h-16 w-16 object-contain" />
          <div className="mt-2 flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.18em] text-teal">
            <Heart size={12} className="fill-teal" /> Med Center
          </div>
          <span className="pointer-events-none absolute inset-0 rounded-[38px] ring-1 ring-inset ring-white/60 dark:ring-white/10" />
        </div>
      </motion.div>

      {/* floating glass callouts */}
      {callouts.map((c) => (
        <motion.div
          key={c.id}
          className={`absolute z-20 ${c.className}`}
          animate={
            reduce
              ? undefined
              : {
                  y: [0, -8, 0],
                  rotate: [0, c.tone === 'teal' ? -1.4 : 1.4, 0],
                }
          }
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: c.delay }}
        >
          <div
            className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12.5px] font-semibold shadow-[0_10px_30px_rgba(0,66,154,0.14)] ${
              c.tone === 'teal'
                ? 'border-teal/25 bg-white/85 text-teal dark:border-teal/30 dark:bg-[#0E1A2C]/85'
                : 'border-brand/15 bg-white/85 text-brand dark:border-white/15 dark:bg-[#0E1A2C]/85 dark:text-[#8FBCF5]'
            }`}
          >
            <span className={c.tone === 'teal' ? 'text-teal' : 'text-brand dark:text-[#8FBCF5]'}>
              {c.icon}
            </span>
            {c.text}
            {c.id === 'open' && <span className="live-dot live-dot-breathe bg-teal text-teal" />}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export const HeroHeart = memo(HeroHeartBase);