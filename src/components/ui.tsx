import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_META } from '../data/defaultData';
import type { DoctorStatus } from '../types';

/** Official Medikon mark. A raster logo sits on a white pill so the
 *  #00429A blue and #009C77 cross stay legible in Tungi rejim too. */
export function Logo({ compact = false }: { compact?: boolean }) {
  const { data } = useApp();
  const logo = data.clinic.logo || '/medikon-logo-icon.png';
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-[0_6px_18px_rgba(0,66,154,0.16)] ring-1 ring-brand/10 transition-shadow duration-300 dark:ring-white/20 dark:shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
        <img
          src={logo}
          alt={data.clinic.name}
          className="h-full w-full object-contain"
          loading="eager"
          decoding="async"
        />
      </span>
      {!compact && (
        <div className="leading-none">
          <div className="display text-[17px] uppercase text-brand dark:text-[#F1F6FD]">
            Medikon
          </div>
          <div className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.32em] text-teal">
            Med Center
          </div>
        </div>
      )}
    </div>
  );
}

/** Full wordmark (emblem + “medikon”). Used where there is room: footer, hero. */
export function LogoWordmark({ className = '' }: { className?: string }) {
  const { data } = useApp();
  const src = data.clinic.logo || '/medikon-logo.png';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-2xl bg-white px-3 py-2 shadow-[0_8px_26px_rgba(0,66,154,0.14)] ring-1 ring-brand/10 dark:ring-white/15 ${className}`}
    >
      <img
        src={src}
        alt={data.clinic.name}
        className="h-10 w-auto max-w-[180px] object-contain"
        decoding="async"
      />
    </span>
  );
}

/** Scroll reveal used for sections and cards (runs once, reduced-motion safe). */
export function Reveal({
  children,
  delay = 0,
  className = '',
  y = 20,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function GlassCard({
  children,
  className = '',
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  /** Each card starts its slow sheen at a different point of the cycle. */
  const sheenDelay = useMemo(() => -Math.round(Math.random() * 35) / 10, []);

  /** Continuous full-surface tilt. Pointer coordinates are normalized to
   *  -1 … +1 across the whole card, so every spot responds smoothly. */
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const hoverOk = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hoverOk || reduce) return;

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
      el.style.setProperty('--tilt-x', (nx * 8).toFixed(2));
      el.style.setProperty('--tilt-y', (-ny * 8).toFixed(2));
    };
    const onLeave = () => {
      el.style.setProperty('--tilt-x', '0');
      el.style.setProperty('--tilt-y', '0');
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`glass relative rounded-3xl tilt-card ${
        hover
          ? 'transition-[box-shadow,border-color] duration-300 hover:border-brand/20 hover:shadow-[0_22px_70px_rgba(0,66,154,0.14)] dark:hover:shadow-[0_22px_70px_rgba(0,0,0,0.6)]'
          : ''
      } ${className}`}
      style={{ ['--tilt-x' as string]: '0', ['--tilt-y' as string]: '0' }}
    >
      <span aria-hidden className="glass-depth pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]" />
      <span aria-hidden className="glass-sheen pointer-events-none absolute inset-0 z-[1] overflow-hidden">
        <span className="glass-sheen-bar" style={{ animationDelay: `${sheenDelay}s` }} />
      </span>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/5 px-3.5 py-1.5 text-[12.5px] font-bold uppercase tracking-wider text-teal">
            {eyebrow}
          </div>
        )}
        <h2 className="display text-[26px] uppercase leading-tight text-slate-900 sm:text-[32px] dark:text-[#F1F6FD]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-500">{subtitle}</p>
        )}
      </div>
      {right}
    </Reveal>
  );
}

export function StatusPill({ status, size = 'sm' }: { status: DoctorStatus; size?: 'sm' | 'md' }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border font-semibold ${
        size === 'sm' ? 'px-2.5 py-1 text-[12.5px]' : 'px-3 py-1.5 text-[13.5px]'
      }`}
      style={{ background: meta.bg, borderColor: meta.border, color: meta.color }}
    >
      <span
        className={`live-dot ${status === 'available' ? 'live-dot-breathe' : ''}`}
        style={{ background: meta.color, color: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export function DoctorAvatar({
  photo,
  name,
  size = 64,
  className = '',
}: {
  photo: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
  return photo ? (
    <img
      src={photo}
      alt={name}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-2xl border border-brand/10 object-cover ${className}`}
    />
  ) : (
    <div
      style={{ width: size, height: size }}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-brand/10 bg-gradient-to-br from-[#EAF1FB] to-[#E6F7F2] text-brand dark:from-[#14243A] dark:to-[#102E28] dark:text-[#8FB8EA] ${className}`}
    >
      <span className="text-lg font-extrabold tracking-tight" style={{ fontSize: size * 0.3 }}>
        {initials}
      </span>
      <span className="absolute -bottom-3 -right-3 h-8 w-8 rounded-full bg-teal/15" />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto bg-[#04162e]/25 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={`glass-strong relative my-auto w-full ${maxWidth} rounded-t-[28px] sm:rounded-[28px]`}
            initial={{ y: 40, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.98, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              aria-label="Yopish"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-brand/10 bg-white/80 text-slate-500 transition hover:text-brand"
            >
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CopyButton({ value, label = 'Nusxalash' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full border border-brand/10 bg-white/80 px-3 py-1.5 text-[12.5px] font-semibold text-brand transition hover:bg-brand/5"
      title={label}
    >
      {copied ? <Check size={13} className="text-teal" /> : <Copy size={13} />}
      {copied ? 'Nusxalandi' : label}
    </button>
  );
}

export function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition ${
        checked ? 'bg-teal' : 'bg-slate-300'
      }`}
      aria-pressed={checked}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}
