import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarClock, Search, SlidersHorizontal, Wallet, X } from 'lucide-react';
import { useApp, formatSom, specialtyName } from '../context/AppContext';
import { useAccount } from '../context/AccountContext';
import { DoctorAvatar, GlassCard, SectionHeading, StatusPill } from '../components/ui';
import { DoctorModal } from '../components/DoctorModal';
import { STATUS_META } from '../data/defaultData';
import type { Doctor, DoctorStatus } from '../types';

export default function Doctors() {
  const { data } = useApp();
  const { openBooking } = useAccount();
  const [params, setParams] = useSearchParams();
  const [spec, setSpec] = useState<string>(params.get('spec') ?? 'all');
  const [query, setQuery] = useState('');
  const [doctorId, setDoctorId] = useState<string | null>(params.get('doctor'));
  const [statusFilter, setStatusFilter] = useState<DoctorStatus | 'all'>('all');

  useEffect(() => {
    const d = params.get('doctor');
    const s = params.get('spec');
    if (d) setDoctorId(d);
    if (s) setSpec(s);
  }, [params]);

  const specialties = useMemo(
    () => data.specialties.filter((s) => data.doctors.some((d) => d.specialtyId === s.id)),
    [data.specialties, data.doctors],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.doctors.filter((d) => {
      if (spec !== 'all' && d.specialtyId !== spec) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      const specName = specialtyName(data.specialties, d.specialtyId).toLowerCase();
      return d.name.toLowerCase().includes(q) || specName.includes(q);
    });
  }, [data.doctors, data.specialties, spec, query, statusFilter]);

  const selected: Doctor | null = data.doctors.find((d) => d.id === doctorId) ?? null;

  const closeModal = () => {
    setDoctorId(null);
    if (params.get('doctor')) {
      params.delete('doctor');
      setParams(params, { replace: true });
    }
  };

  const availableCount = data.doctors.filter((d) => d.status === 'available').length;

  return (
    <div className="section-pad py-8 sm:py-10">
      <SectionHeading
        eyebrow="Shifokorlar"
        title="Shifokorlar va onlayn holat"
        subtitle="Mutaxassisni tanlang, ish jadvalini va qabul narxini ko‘ring. Holat real vaqtda yangilanadi."
        right={
          <div className="flex items-center gap-2 rounded-full border border-teal/20 bg-teal/5 px-3 py-1.5 text-[12.5px] font-bold text-teal">
            <span className="live-dot live-dot-breathe bg-teal text-teal" /> {availableCount} shifokor hozir qabulda
          </div>
        }
      />

      {/* FILTERS */}
      <GlassCard className="p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Shifokor ismi yoki mutaxassislik bo‘yicha qidirish…"
              className="field !pl-10"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <X size={15} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <SlidersHorizontal size={14} className="shrink-0 text-slate-400" />
            {(Object.keys(STATUS_META) as DoctorStatus[]).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(statusFilter === s ? 'all' : s)}
                className={`shrink-0 rounded-full border px-2.5 py-1.5 text-[12.5px] font-semibold transition ${
                  statusFilter === s ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-500'
                }`}
              >
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: STATUS_META[s].color }} />
                {STATUS_META[s].short}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setSpec('all')}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition ${
              spec === 'all' ? 'border-brand bg-brand text-white shadow-[0_6px_18px_rgba(0,66,154,0.22)]' : 'border-brand/10 bg-white/70 text-slate-600 hover:border-brand/30'
            }`}
          >
            Barchasi
          </button>
          {specialties.map((s) => (
            <button
              key={s.id}
              onClick={() => setSpec(s.id)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition ${
                spec === s.id ? 'border-brand bg-brand text-white shadow-[0_6px_18px_rgba(0,66,154,0.22)]' : 'border-brand/10 bg-white/70 text-slate-600 hover:border-brand/30'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </GlassCard>

      <div className="mt-3 text-[13.5px] font-medium text-slate-400">
        {filtered.length} ta shifokor topildi
      </div>

      {/* GRID */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((d, i) => (
          <motion.button
            key={d.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(i * 0.03, 0.25) }}
            onClick={() => setDoctorId(d.id)}
            className="group text-left"
          >
            <GlassCard hover className="h-full p-4">
              <div className="flex items-start gap-3">
                <DoctorAvatar photo={d.photo} name={d.name} size={58} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-extrabold text-slate-900">{d.name}</div>
                  <div className="mt-0.5 text-[12.5px] font-semibold text-brand">
                    {specialtyName(data.specialties, d.specialtyId)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full border border-brand/10 bg-brand/5 px-2 py-0.5 text-[12px] font-bold text-brand">
                      {d.experience}+ yil tajriba
                    </span>
                    {d.status === 'available' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-teal/20 bg-teal/5 px-2 py-0.5 text-[12px] font-bold text-teal">
                        <span className="live-dot live-dot-breathe h-1.5 w-1.5" /> Navbat bor
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <StatusPill status={d.status} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-brand/10 pt-3">
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <CalendarClock size={10} /> Jadval
                  </div>
                  <div className="mt-0.5 text-[12.5px] font-semibold text-slate-700">{d.schedule}</div>
                  <div className="num text-[12.5px] text-slate-500">{d.hours}</div>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <Wallet size={10} /> Qabul narxi
                  </div>
                  <div className="num mt-0.5 text-[15px] font-extrabold text-teal">{formatSom(d.price)}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-brand/10 bg-brand/[0.04] px-3 py-2 transition group-hover:border-brand/25 group-hover:bg-brand/10 dark:border-white/10">
                <span className="text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Batafsil ma’lumot</span>
                <span className="text-[12.5px] font-bold text-brand dark:text-[#8FB8EA]">
                  Qabulga yozilish →
                </span>
              </div>
            </GlassCard>
          </motion.button>
        ))}
      </div>

      {filtered.length === 0 && (
        <GlassCard className="mt-4 p-10 text-center">
          <div className="text-[15px] font-bold text-slate-700">Shifokor topilmadi</div>
          <p className="mt-1 text-[14px] text-slate-500">Qidiruv so‘zini yoki filtrni o‘zgartirib ko‘ring.</p>
          <button
            onClick={() => {
              setQuery('');
              setSpec('all');
              setStatusFilter('all');
            }}
            className="btn-ghost mt-4 !text-[13.5px]"
          >
            Filtrlarni tozalash
          </button>
        </GlassCard>
      )}

      <DoctorModal doctor={selected} onClose={closeModal} onBook={openBooking} />
    </div>
  );
}
