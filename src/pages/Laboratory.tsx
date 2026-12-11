import { memo, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Info,
  Microscope,
  Phone,
  Search,
  Send,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useApp, formatSom, toast } from '../context/AppContext';
import { GlassCard, SectionHeading } from '../components/ui';
import { labCounts } from '../data/labCatalog';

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
          <FlaskConical size={13} /> Analiz yo‘li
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

function Laboratory() {
  const { data, addRequest } = useApp();
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [showSummary, setShowSummary] = useState(false);
  const [inquiry, setInquiry] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', note: '' });
  const [error, setError] = useState('');

  const counts = useMemo(() => labCounts(data.labTests), [data.labTests]);
  const totalTests = data.labTests.length;
  const q = query.trim().toLowerCase();

  const categoryMatches = useMemo(() => {
    const map = new Map<string, boolean>();
    data.labCategories.forEach((c) => {
      if (!q) {
        map.set(c.id, true);
        return;
      }
      map.set(
        c.id,
        `${c.name} ${c.uzHint ?? ''}`.toLowerCase().includes(q),
      );
    });
    return map;
  }, [data.labCategories, q]);

  const groups = useMemo(
    () =>
      data.labCategories
        .filter((c) => cat === 'all' || c.id === cat)
        .map((c) => {
          const tests = data.labTests.filter((t) => {
            if (t.categoryId !== c.id) return false;
            if (!q) return true;
            if (categoryMatches.get(c.id)) return true;
            return `${t.name} ${t.uzHint ?? ''}`.toLowerCase().includes(q);
          });
          return { category: c, tests };
        })
        .filter((g) => g.tests.length > 0),
    [data.labCategories, data.labTests, cat, q, categoryMatches],
  );

  const shownCount = groups.reduce((s, g) => s + g.tests.length, 0);
  const chosen = data.labTests.filter((t) => selected.includes(t.id));
  const total = chosen.reduce((s, t) => s + (t.price ?? 0), 0);
  const onRequest = chosen.filter((t) => t.price == null).length;
  const anyFasting = chosen.some((t) => t.fasting);
  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleCat = (id: string) =>
    setClosed((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const openInquiry = () => {
    setShowSummary(false);
    setError('');
    setInquiry(true);
  };

  const sendInquiry = () => {
    const name = form.name.trim();
    const phone = form.phone.trim();
    if (name.length < 2) {
      setError('Ism-familiyani kiriting.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setError('To‘g‘ri telefon raqam kiriting.');
      return;
    }
    if (chosen.length === 0) {
      setError('Kamida bitta tahlilni tanlang.');
      return;
    }
    const names = chosen.map((t) => t.name).join('; ');
    addRequest({
      doctorId: 'laboratoriya',
      doctorName: 'Laboratoriya',
      patientName: name,
      phone,
      preferredTime: `${chosen.length} ta tahlil: ${names}`.slice(0, 480),
    });
    toast('So‘rovingiz yuborildi — laboratoriya siz bilan bog‘lanadi');
    setSelected([]);
    setForm({ name: '', phone: '', note: '' });
    setInquiry(false);
  };

  return (
    <div className="section-pad pb-28 pt-8 sm:pb-10 sm:pt-10">
      <SectionHeading
        eyebrow="Laboratoriya"
        title="Laboratoriya va analizlar"
        subtitle="13 ta analiz turi, 62 ta tahlil va aniq narxlar. Tahlilni tanlang — narx darhol hisoblanadi va so‘rov yuboriladi."
        right={
          <div className="flex items-center gap-2 rounded-full border border-brand/10 bg-white/70 px-3 py-1.5 text-[12.5px] font-semibold text-slate-500">
            <FlaskConical size={13} className="text-teal" /> {data.labCategories.length} tur · {totalTests} tahlil
          </div>
        }
      />

      <div className="mb-4">
        <LabFlow />
      </div>

      {/* SEARCH + CATEGORY FILTERS */}
      <GlassCard className="p-3 sm:p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tahlil yoki analiz turini qidiring... (masalan: ТТГ, Глюкоза, Ig M, СОЭ)"
            className="field !pl-10"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Qidiruvni tozalash"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setCat('all')}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-semibold transition ${
              cat === 'all' ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-600'
            }`}
          >
            Barchasi ({data.labCategories.length})
          </button>
          {data.labCategories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              title={c.name}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-semibold transition ${
                cat === c.id ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-600'
              }`}
            >
              {c.uzHint || c.name} ({counts[c.id] ?? 0})
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between text-[12.5px] font-semibold text-slate-400">
          <span>
            {shownCount} ta tahlil ko‘rsatildi
            {cat !== 'all' && ' · tanlangan tur bo‘yicha'}
          </span>
          {chosen.length > 0 && (
            <button onClick={() => setSelected([])} className="text-teal hover:underline">
              Tanlovni tozalash
            </button>
          )}
        </div>
      </GlassCard>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.55fr_0.85fr]">
        {/* CATALOG */}
        <div className="space-y-3">
          {groups.map(({ category, tests }) => {
            const isClosed = closed.includes(category.id) && !q;
            return (
              <GlassCard key={category.id} className="overflow-hidden">
                <button
                  onClick={() => toggleCat(category.id)}
                  aria-expanded={!isClosed}
                  className="flex w-full items-center gap-3 p-4 text-left"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand/5 text-brand">
                    <FlaskConical size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-extrabold uppercase leading-snug tracking-wide text-slate-900">
                      {category.name}
                    </span>
                    {category.uzHint && (
                      <span className="mt-0.5 block text-[12.5px] font-semibold text-slate-500">
                        {category.uzHint}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 rounded-full border border-teal/25 bg-teal/5 px-2.5 py-1 text-[12px] font-bold text-teal">
                    {counts[category.id] ?? tests.length} ta tahlil
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 text-slate-400 transition ${isClosed ? '' : 'rotate-180'}`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {!isClosed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <ul className="divide-y divide-brand/5 border-t border-brand/10">
                        {tests.map((t) => {
                          const isSel = selected.includes(t.id);
                          return (
                            <li key={t.id}>
                              <div
                                className={`flex items-center gap-3 px-4 py-3 transition ${
                                  isSel ? 'bg-teal/[0.06]' : ''
                                }`}
                              >
                                <button
                                  onClick={() => toggle(t.id)}
                                  aria-label={`${t.name} — tanlash`}
                                  aria-pressed={isSel}
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                                    isSel
                                      ? 'border-teal bg-teal text-white'
                                      : 'border-slate-300 bg-white text-transparent'
                                  }`}
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <button onClick={() => toggle(t.id)} className="min-w-0 flex-1 text-left">
                                  <span className="block text-[14px] font-bold leading-snug text-slate-900">
                                    {t.name}
                                  </span>
                                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                    {t.uzHint && (
                                      <span className="text-[12px] text-slate-500">{t.uzHint}</span>
                                    )}
                                    {t.fasting && (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-600">
                                        <Utensils size={10} /> Och qoringa
                                      </span>
                                    )}
                                  </span>
                                </button>
                                <span
                                  className={`num shrink-0 whitespace-nowrap text-[14.5px] font-extrabold ${
                                    t.price == null ? 'text-amber-600' : 'text-teal'
                                  }`}
                                >
                                  {formatSom(t.price)}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </GlassCard>
            );
          })}

          {groups.length === 0 && (
            <GlassCard className="p-10 text-center">
              <div className="text-[15px] font-bold text-slate-700">Tahlil topilmadi</div>
              <p className="mt-1 text-[14px] text-slate-500">
                Boshqa nom bilan qidirib ko‘ring yoki “Barchasi” filtrini tanlang.
              </p>
            </GlassCard>
          )}
        </div>

        {/* SELECTION SUMMARY */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <GlassCard className="p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand/5 text-brand">
                <Sparkles size={16} />
              </span>
              <div>
                <div className="text-[15.5px] font-extrabold text-slate-900">Tanlangan tahlillar</div>
                <div className="text-[12.5px] text-slate-500">Narx va so‘rov shu yerda</div>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-brand/10 bg-white/70 p-3">
              <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-brand/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-teal transition-all duration-300"
                  style={{ width: `${Math.min(100, (chosen.length / Math.max(1, totalTests)) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-slate-500">Tahlillar soni</span>
                <span className="num font-extrabold text-slate-800">{chosen.length} ta</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[13.5px]">
                <span className="text-slate-500">Jami narx</span>
                <span className="num text-[16px] font-extrabold text-teal">{formatSom(total)}</span>
              </div>
              {onRequest > 0 && (
                <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-amber-300/60 bg-amber-50 px-2 py-1.5 text-[12px] font-semibold text-amber-700">
                  <Info size={12} className="mt-0.5 shrink-0" />
                  {onRequest} ta tahlil narxi kelishiladi — laboratoriya aniq narxni aytadi.
                </div>
              )}
              {anyFasting && chosen.length > 0 && (
                <div className="mt-2 text-[12px] font-semibold text-amber-600">
                  Ba’zi tahlillar och qoringa topshiriladi.
                </div>
              )}
            </div>

            {chosen.length > 0 && (
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                {chosen.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-brand/10 bg-white/60 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold leading-snug text-slate-700">{t.name}</div>
                      <div className={`num text-[12px] font-bold ${t.price == null ? 'text-amber-600' : 'text-teal'}`}>
                        {formatSom(t.price)}
                      </div>
                    </div>
                    <button
                      onClick={() => toggle(t.id)}
                      aria-label="Olib tashlash"
                      className="shrink-0 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {chosen.length === 0 && (
              <p className="mt-3 rounded-2xl border border-dashed border-brand/15 bg-white/50 p-3 text-[12.5px] leading-relaxed text-slate-500">
                Tahlillarni belgilang — umumiy narx shu yerda hisoblanadi va so‘rov yuborishingiz mumkin.
              </p>
            )}

            <button
              onClick={openInquiry}
              disabled={chosen.length === 0}
              className="btn-teal mt-3 w-full !py-2.5 !text-[13.5px] disabled:opacity-50"
            >
              <Send size={14} /> So‘rov yuborish
            </button>
            <a
              href="tel:998712004545"
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-brand/15 bg-white/70 px-3 py-2.5 text-[13.5px] font-bold text-brand"
            >
              <Phone size={14} /> Laboratoriyaga qo‘ng‘iroq
            </a>
          </GlassCard>
        </div>
      </div>

      {/* FLOATING BAR (mobile) */}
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
                  {chosen.length} ta tahlil
                </div>
                <div className="num text-[16px] font-extrabold text-slate-900">{formatSom(total)}</div>
              </div>
              <button
                onClick={() => setShowSummary(true)}
                className="btn-teal shrink-0 !py-2.5 !text-[13.5px]"
              >
                Batafsil
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showSummary && (
        <div
          className="fixed inset-0 z-[80] flex items-end bg-[#04162e]/25 backdrop-blur-sm lg:hidden"
          onClick={() => setShowSummary(false)}
        >
          <div
            className="glass-strong max-h-[80vh] w-full overflow-y-auto rounded-t-[28px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-[16px] font-extrabold text-slate-900">Tahlillar xulosasi</div>
              <button
                onClick={() => setShowSummary(false)}
                aria-label="Yopish"
                className="rounded-full border border-brand/10 bg-white/80 p-2 text-slate-500"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-3 rounded-2xl border border-brand/10 bg-white/70 p-3 text-[13.5px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Tahlillar</span>
                <span className="num font-bold">{chosen.length} ta</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-slate-500">Jami narx</span>
                <span className="num text-[16px] font-extrabold text-teal">{formatSom(total)}</span>
              </div>
            </div>
            <div className="mt-3 text-[12px] font-bold uppercase tracking-wider text-slate-400">Tahlillar</div>
            <ul className="mt-1.5 space-y-1.5">
              {chosen.map((t) => (
                <li key={t.id} className="flex justify-between gap-2 text-[13px] text-slate-600">
                  <span className="min-w-0 leading-snug">{t.name}</span>
                  <span className={`num shrink-0 font-bold ${t.price == null ? 'text-amber-600' : 'text-teal'}`}>
                    {formatSom(t.price)}
                  </span>
                </li>
              ))}
            </ul>
            <button onClick={openInquiry} className="btn-primary mt-4 w-full">
              <Send size={15} /> So‘rov yuborish
            </button>
          </div>
        </div>
      )}

      {/* INQUIRY FORM */}
      <AnimatePresence>
        {inquiry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-end justify-center bg-[#04162e]/35 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setInquiry(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px]"
            >
              <div className="flex items-center justify-between">
                <div className="text-[16px] font-extrabold text-slate-900">Lab so‘rovi</div>
                <button
                  onClick={() => setInquiry(false)}
                  aria-label="Yopish"
                  className="rounded-full border border-brand/10 bg-white/80 p-2 text-slate-500"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                {chosen.length} ta tahlil · jami {formatSom(total)}. Telefon raqamingizni qoldiring — administrator
                vaqtni kelishadi.
              </p>

              <div className="mt-3 max-h-40 overflow-y-auto rounded-2xl border border-brand/10 bg-white/60 p-2.5">
                {chosen.map((t) => (
                  <div key={t.id} className="flex justify-between gap-2 py-0.5 text-[12.5px]">
                    <span className="min-w-0 leading-snug text-slate-600">{t.name}</span>
                    <span className={`num shrink-0 font-bold ${t.price == null ? 'text-amber-600' : 'text-teal'}`}>
                      {formatSom(t.price)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-3">
                <div>
                  <label className="label">Ism-familiya</label>
                  <input
                    value={form.name}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, name: e.target.value }));
                      setError('');
                    }}
                    placeholder="Masalan: Aziza Karimova"
                    className="field !py-2.5 !text-[15px]"
                  />
                </div>
                <div>
                  <label className="label">Telefon raqam</label>
                  <input
                    value={form.phone}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, phone: e.target.value }));
                      setError('');
                    }}
                    inputMode="tel"
                    placeholder="+998 90 123 45 67"
                    className="field num !py-2.5 !text-[15px]"
                  />
                </div>
                <div>
                  <label className="label">Izoh (majburiy emas)</label>
                  <textarea
                    value={form.note}
                    onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                    rows={2}
                    placeholder="Qulay kun yoki vaqt"
                    className="field !text-[15px]"
                  />
                </div>
              </div>

              {error && <div className="mt-2 text-[12.5px] font-semibold text-red-500">{error}</div>}

              <button onClick={sendInquiry} className="btn-primary mt-4 w-full">
                <Send size={15} /> Yuborish
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default memo(Laboratory);
