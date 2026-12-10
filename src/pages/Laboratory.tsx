import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  FlaskConical,
  Info,
  Microscope,
  Route,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useApp, formatSom } from '../context/AppContext';
import { GlassCard, SectionHeading } from '../components/ui';
import type { LabTest } from '../types';
import { addLabHours, formatReady, toLocalInput } from '../utils/lab';

const FLOW_STEPS = [
  { title: 'Namuna topshirish', note: 'Qabulda ro‘yxatdan o‘tish', icon: FlaskConical },
  { title: 'Tekshiruv', note: 'Laboratoriya jarayoni', icon: Microscope },
  { title: 'Javob tayyor', note: 'SMS yoki qog‘oz xulosa', icon: CheckCircle2 },
] as const;

/** Three-step turnaround connector with a calm flowing pulse. */
function LabFlow() {
  const reduce = useReducedMotion();

  return (
    <GlassCard className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-teal">
          <Route size={13} /> Analiz yo‘li
        </div>
        <div className="text-[12.5px] font-semibold text-slate-400">3 qadam</div>
      </div>

      <div className="relative mt-4 grid grid-cols-3 gap-2">
        <div
          aria-hidden
          className="absolute left-[16.66%] right-[16.66%] top-[19px] h-[2px] rounded-full bg-gradient-to-r from-brand/20 via-teal/40 to-teal/30"
        />
        {!reduce && (
          <motion.span
            aria-hidden
            className="absolute top-[15px] -ml-[5px] z-10 h-2.5 w-2.5 rounded-full bg-teal shadow-[0_0_10px_rgba(0,156,119,0.75)]"
            animate={{ left: ['16.66%', '83.33%'] }}
            transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 1.1, ease: 'easeInOut' }}
          />
        )}

        {FLOW_STEPS.map((step, i) => (
          <div key={step.title} className="relative flex flex-col items-center text-center">
            <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-brand/10 bg-white text-brand shadow-[0_6px_18px_rgba(0,66,154,0.12)] dark:border-white/10 dark:bg-[#0F1A2B] dark:text-[#8FBCF5]">
              <step.icon size={17} />
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full border border-teal/50"
                  animate={{ scale: [1, 1.45], opacity: [0.5, 0] }}
                  transition={{ duration: 2.8, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }}
                />
              )}
            </span>
            <div className="mt-2 text-[13px] font-bold leading-snug text-slate-800">{step.title}</div>
            <div className="mt-0.5 text-[12px] leading-snug text-slate-500">{step.note}</div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

export default function Laboratory() {
  const { data } = useApp();
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [openPrep, setOpenPrep] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  const now = useMemo(() => new Date(), []);
  const [submitAt, setSubmitAt] = useState(toLocalInput(now));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.labTests.filter((t) => {
      if (cat !== 'all' && t.categoryId !== cat) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q);
    });
  }, [data.labTests, cat, query]);

  const chosen = data.labTests.filter((t) => selected.includes(t.id));
  const total = chosen.reduce((s, t) => s + t.price, 0);
  const maxHours = chosen.reduce((m, t) => Math.max(m, t.turnaroundHours), 0);
  const anyFasting = chosen.some((t) => t.fasting);
  const submitDate = useMemo(() => {
    const d = new Date(submitAt);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [submitAt]);
  const readyDate = addLabHours(submitDate, maxHours);

  const combinedPrep = useMemo(() => {
    const set = new Set<string>();
    chosen.forEach((t) => t.prep.forEach((p) => set.add(p)));
    return Array.from(set);
  }, [chosen]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const prepBlock = (t: LabTest, compact = false) => (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-bold ${
            t.fasting
              ? 'border-amber-300/60 bg-amber-50 text-amber-600'
              : 'border-teal/25 bg-teal/5 text-teal'
          }`}
        >
          {t.fasting ? <Utensils size={11} /> : <CheckCircle2 size={11} />}
          {t.fasting ? 'Och qoringa' : 'Cheklovsiz'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-brand/10 bg-white/70 px-2 py-0.5 text-[12px] font-bold text-brand">
          <Clock size={11} /> {t.turnaroundLabel}
        </span>
      </div>
      <ul className="space-y-1.5">
        {t.prep.map((p, i) => (
          <li key={i} className="flex gap-2 text-[13.5px] leading-relaxed text-slate-600">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/40" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="section-pad pb-28 pt-8 sm:pb-10 sm:pt-10">
      <SectionHeading
        eyebrow="Laboratoriya"
        title="Laboratoriya va analizlar"
        subtitle="Tahlilni tanlang — narx, tayyor bo‘lish vaqti va tayyorgarlik qoidalari darhol ko‘rinadi."
        right={
          <div className="flex items-center gap-2 rounded-full border border-brand/10 bg-white/70 px-3 py-1.5 text-[12.5px] font-semibold text-slate-500">
            <FlaskConical size={13} className="text-teal" /> {data.labTests.length} ta tahlil
          </div>
        }
      />

      <div className="mb-4">
        <LabFlow />
      </div>

      {/* SEARCH + CATEGORY */}
      <GlassCard className="p-3 sm:p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tahlil nomini qidiring (masalan: glyukoza, TSH, UTT)…"
            className="field !pl-10"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              <X size={15} />
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setCat('all')}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition ${
              cat === 'all' ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-600'
            }`}
          >
            Barchasi
          </button>
          {data.labCategories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition ${
                cat === c.id ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-600'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </GlassCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_0.9fr]">
        {/* LIST */}
        <div className="space-y-2.5">
          {filtered.map((t) => {
            const isSel = selected.includes(t.id);
            const isOpen = openPrep === t.id;
            return (
              <GlassCard key={t.id} className={`p-4 transition ${isSel ? 'ring-1 ring-teal/40' : ''}`}>
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggle(t.id)}
                    aria-label="Tahlilni tanlash"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                      isSel ? 'border-teal bg-teal text-white' : 'border-slate-300 bg-white text-transparent'
                    }`}
                  >
                    <CheckCircle2 size={14} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                      <div className="min-w-0">
                        <button onClick={() => toggle(t.id)} className="text-left text-[15.5px] font-extrabold leading-snug text-slate-900">
                          {t.name}
                        </button>
                        <div className="mt-1 text-[12.5px] font-semibold text-slate-400">
                          {data.labCategories.find((c) => c.id === t.categoryId)?.name}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="num text-[16px] font-extrabold text-teal">{formatSom(t.price)}</div>
                        <div className="text-[12px] text-slate-400">1 tahlil</div>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-brand/10 bg-white/70 px-2 py-0.5 text-[12px] font-bold text-brand">
                        <Clock size={11} /> {t.turnaroundLabel}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-bold ${
                          t.fasting
                            ? 'border-amber-300/60 bg-amber-50 text-amber-600'
                            : 'border-teal/25 bg-teal/5 text-teal'
                        }`}
                      >
                        {t.fasting ? <Utensils size={11} /> : <CheckCircle2 size={11} />}
                        {t.fasting ? 'Och qoringa' : 'Cheklovsiz'}
                      </span>
                    </div>

                    <button
                      onClick={() => setOpenPrep(isOpen ? null : t.id)}
                      className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-brand/10 bg-white/60 px-3 py-2 text-[12.5px] font-bold text-slate-600 transition hover:text-brand"
                    >
                      <span className="flex items-center gap-1.5">
                        <ClipboardList size={13} className="text-brand" /> Tayyorgarlik qoidalari
                      </span>
                      <ChevronDown size={14} className={`transition ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2 rounded-2xl border border-brand/10 bg-white/60 p-3">
                            {prepBlock(t)}
                            <div className="mt-2 flex items-start gap-1.5 border-t border-brand/10 pt-2 text-[12.5px] text-slate-500">
                              <Info size={12} className="mt-0.5 shrink-0 text-teal" />
                              {t.note}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </GlassCard>
            );
          })}

          {filtered.length === 0 && (
            <GlassCard className="p-10 text-center">
              <div className="text-[15px] font-bold text-slate-700">Tahlil topilmadi</div>
              <p className="mt-1 text-[14px] text-slate-500">Boshqa nom bilan qidirib ko‘ring.</p>
            </GlassCard>
          )}
        </div>

        {/* CALCULATOR */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <GlassCard className="p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand/5 text-brand">
                <Sparkles size={16} />
              </span>
              <div>
                <div className="text-[15.5px] font-extrabold text-slate-900">Aqlli kalkulyator</div>
                <div className="text-[12.5px] text-slate-500">Tayyor vaqt va tayyorgarlik</div>
              </div>
            </div>

            <div className="mt-4">
              <label className="label">Tahlil topshirish vaqti</label>
              <input
                type="datetime-local"
                value={submitAt}
                onChange={(e) => setSubmitAt(e.target.value)}
                className="field num !py-2.5 !text-[15px]"
              />
            </div>

            <div className="mt-3 rounded-2xl border border-brand/10 bg-white/70 p-3">
              <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-brand/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-teal transition-all duration-300"
                  style={{ width: `${Math.min(100, (chosen.length / Math.max(1, data.labTests.length)) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-slate-500">Tanlangan tahlillar</span>
                <span className="num font-extrabold text-slate-800">{chosen.length} ta</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[13.5px]">
                <span className="text-slate-500">Jami narx</span>
                <span className="num text-[16px] font-extrabold text-teal">{formatSom(total)}</span>
              </div>
              <div className="mt-2 border-t border-brand/10 pt-2">
                <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Natija tayyor bo‘ladi</div>
                <div className="mt-0.5 num text-[15px] font-extrabold text-brand">
                  {chosen.length ? formatReady(readyDate, submitDate) : '—'}
                </div>
              </div>
            </div>

            {chosen.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center justify-between">
                  <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                    Umumiy tayyorgarlik
                  </div>
                  {anyFasting && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2 py-0.5 text-[12px] font-bold text-amber-600">
                      <AlertTriangle size={10} /> Och qoringa
                    </span>
                  )}
                </div>
                <ul className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {combinedPrep.map((p, i) => (
                    <li key={i} className="flex gap-2 text-[12.5px] leading-relaxed text-slate-600">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal/50" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-3 space-y-2">
              {chosen.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-brand/10 bg-white/60 px-2.5 py-1.5">
                  <span className="min-w-0 truncate text-[12.5px] font-semibold text-slate-700">{t.name}</span>
                  <button onClick={() => toggle(t.id)} aria-label="Olib tashlash" className="shrink-0 text-slate-400 hover:text-red-500">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>

            {chosen.length === 0 && (
              <p className="mt-3 rounded-2xl border border-dashed border-brand/15 bg-white/50 p-3 text-[12.5px] leading-relaxed text-slate-500">
                Chapdagi tahlillarni belgilang — umumiy narx, tayyorgarlik ro‘yxati va natija vaqti shu yerda hisoblanadi.
              </p>
            )}
          </GlassCard>
        </div>
      </div>

      {/* FLOATING BAR (mobile-first) */}
      <AnimatePresence>
        {chosen.length > 0 && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            className="fixed inset-x-3 bottom-3 z-[60] lg:hidden"
          >
            <div className="glass-strong flex items-center justify-between gap-3 rounded-3xl p-3">
              <div className="min-w-0">
                <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                  {chosen.length} ta tahlil · {anyFasting ? 'och qoringa' : 'tayyorgarlik ok'}
                </div>
                <div className="num text-[16px] font-extrabold text-slate-900">{formatSom(total)}</div>
                <div className="num text-[12px] font-semibold text-brand">
                  {formatReady(readyDate, submitDate)}
                </div>
              </div>
              <button onClick={() => setShowSummary(true)} className="btn-teal shrink-0 !py-2.5 !text-[13.5px]">
                Batafsil
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showSummary && (
        <div className="fixed inset-0 z-[80] flex items-end bg-[#04162e]/25 backdrop-blur-sm lg:hidden" onClick={() => setShowSummary(false)}>
          <div className="glass-strong max-h-[80vh] w-full overflow-y-auto rounded-t-[28px] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="text-[16px] font-extrabold text-slate-900">Tahlillar xulosasi</div>
              <button onClick={() => setShowSummary(false)} className="rounded-full border border-brand/10 bg-white/80 p-2 text-slate-500">
                <X size={16} />
              </button>
            </div>
            <div className="mt-3 rounded-2xl border border-brand/10 bg-white/70 p-3 text-[13.5px]">
              <div className="flex justify-between"><span className="text-slate-500">Tahlillar</span><span className="num font-bold">{chosen.length} ta</span></div>
              <div className="mt-1 flex justify-between"><span className="text-slate-500">Jami narx</span><span className="num text-[16px] font-extrabold text-teal">{formatSom(total)}</span></div>
              <div className="mt-1 flex justify-between"><span className="text-slate-500">Tayyor</span><span className="num font-bold text-brand">{formatReady(readyDate, submitDate)}</span></div>
            </div>
            <div className="mt-3 text-[12px] font-bold uppercase tracking-wider text-slate-400">Tayyorgarlik</div>
            <ul className="mt-1.5 space-y-1.5">
              {combinedPrep.map((p, i) => (
                <li key={i} className="flex gap-2 text-[13.5px] leading-relaxed text-slate-600">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal/50" />
                  {p}
                </li>
              ))}
            </ul>
            <a href="tel:998712004545" className="btn-primary mt-4 w-full">Laboratoriyaga qo‘ng‘iroq</a>
          </div>
        </div>
      )}
    </div>
  );
}
