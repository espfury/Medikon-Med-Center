import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BedDouble,
  Check,
  Columns2,
  Image as ImageIcon,
  Moon,
  Phone,
  Ruler,
  Users,
  X,
} from 'lucide-react';
import { useApp, formatSom } from '../context/AppContext';
import { GlassCard, SectionHeading } from '../components/ui';
import { Room3D } from '../three/RoomScene';
import type { Ward } from '../types';

function Gallery({ ward }: { ward: Ward }) {
  const shots = ward.photos.filter(Boolean);
  if (shots.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-dashed border-brand/15 bg-white/50 p-3 text-[12.5px] text-slate-500">
        <ImageIcon size={14} className="text-brand" />
        Fotogalereya hozircha bo‘sh. Suratlar boshqaruv panelida yuklanadi.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {shots.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={`${ward.name} surati ${i + 1}`}
          className="h-20 w-full rounded-xl border border-brand/10 object-cover"
        />
      ))}
    </div>
  );
}

function WardBlock({ ward }: { ward: Ward }) {
  const { data } = useApp();
  const isSuper = ward.id === 'superlux';
  const modelUrl = isSuper ? data.assets.superLuxModelUrl : data.assets.luxModelUrl;
  return (
    <GlassCard className="overflow-hidden p-0">
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className={`flex h-9 w-9 items-center justify-center rounded-2xl ${isSuper ? 'bg-teal/10 text-teal' : 'bg-brand/10 text-brand'}`}>
                <BedDouble size={17} />
              </span>
              <div>
                <h3 className="text-[18px] font-extrabold leading-tight text-slate-900">{ward.name}</h3>
                <div className="text-[12.5px] text-slate-500">{ward.tagline}</div>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="chip"><Ruler size={11} /> {ward.area}</span>
              <span className="chip"><Users size={11} /> {ward.capacity}</span>
              <span className="chip"><Moon size={11} /> 24/7 hamshira</span>
            </div>
          </div>
          <div className="rounded-2xl border border-teal/20 bg-teal/5 px-3 py-2 text-right">
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal">1 kecha-kunduz</div>
            <div className="num text-[18px] font-extrabold leading-tight text-slate-900">{formatSom(ward.price)}</div>
            <a
              href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
              className="mt-1 inline-flex items-center gap-1 text-[12px] font-bold text-brand dark:text-[#8FB8EA]"
            >
              <Phone size={10} /> Bron qilish
            </a>
          </div>
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 no-scrollbar">
        {ward.included.slice(0, 4).map((item) => (
          <span
            key={item}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand/10 bg-white/60 px-2.5 py-1 text-[12px] font-semibold text-slate-600 dark:border-white/10"
          >
            <Check size={10} className="text-teal" /> {item}
          </span>
        ))}
      </div>

      <div className="px-3 sm:px-4">
        <Room3D variant={isSuper ? 'superlux' : 'lux'} embedded={false} modelUrl={modelUrl || undefined} />
      </div>

      <div className="p-4 sm:p-5">
        <Gallery ward={ward} />

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-2xl border border-teal/20 bg-teal/[0.04] p-3">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-teal">
              <Check size={12} /> To‘lov ichiga kiradi
            </div>
            <ul className="mt-2 space-y-1.5">
              {ward.included.map((item, i) => (
                <li key={i} className="flex gap-1.5 text-[13.5px] leading-relaxed text-slate-700">
                  <Check size={13} className="mt-0.5 shrink-0 text-teal" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/60 p-3">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-500">
              <X size={12} /> To‘lov ichiga kirmaydi
            </div>
            <ul className="mt-2 space-y-1.5">
              {ward.excluded.map((item, i) => (
                <li key={i} className="flex gap-1.5 text-[13.5px] leading-relaxed text-slate-600">
                  <X size={13} className="mt-0.5 shrink-0 text-slate-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function Wards() {
  const { data } = useApp();
  const [mode, setMode] = useState<'tabs' | 'compare'>('tabs');
  const [activeId, setActiveId] = useState(data.wards[0]?.id ?? 'lux');

  const active = data.wards.find((w) => w.id === activeId) ?? data.wards[0];

  return (
    <div className="section-pad py-8 sm:py-10">
      <SectionHeading
        eyebrow="Statsionar"
        title="Statsionar: Lux va Super Lux"
        subtitle="Ikki darajadagi palatalar. 3D ko‘rinishda xonani aylantirib, sharoitni oldindan ko‘ring."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-2xl border border-brand/10 bg-white/70 p-1">
          <button
            onClick={() => setMode('tabs')}
            className={`rounded-xl px-3.5 py-2 text-[13.5px] font-semibold transition ${
              mode === 'tabs' ? 'bg-brand text-white' : 'text-slate-600'
            }`}
          >
            <BedDouble size={13} className="mr-1.5 inline" /> Alohida ko‘rish
          </button>
          <button
            onClick={() => setMode('compare')}
            className={`rounded-xl px-3.5 py-2 text-[13.5px] font-semibold transition ${
              mode === 'compare' ? 'bg-brand text-white' : 'text-slate-600'
            }`}
          >
            <Columns2 size={13} className="mr-1.5 inline" /> Taqqoslash
          </button>
        </div>

        {mode === 'tabs' && (
          <div className="flex gap-1.5">
            {data.wards.map((w) => (
              <button
                key={w.id}
                onClick={() => setActiveId(w.id)}
                className={`rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition ${
                  active?.id === w.id
                    ? 'border-teal bg-teal text-white shadow-[0_6px_18px_rgba(0,156,119,0.22)]'
                    : 'border-brand/10 bg-white/70 text-slate-600'
                }`}
              >
                {w.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {mode === 'tabs' ? (
        active && (
          <motion.div key={active.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <WardBlock ward={active} />
          </motion.div>
        )
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {data.wards.map((w) => (
            <GlassCard key={w.id} className="overflow-hidden">
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] font-extrabold text-slate-900">{w.name}</h3>
                  <div className="num text-[15px] font-extrabold text-teal">{formatSom(w.price)}</div>
                </div>
                <div className="text-[12.5px] text-slate-500">{w.area} · {w.capacity}</div>
              </div>
              <div className="px-2">
                <Room3D
                  variant={w.id === 'superlux' ? 'superlux' : 'lux'}
                  embedded
                  modelUrl={(w.id === 'superlux' ? data.assets.superLuxModelUrl : data.assets.luxModelUrl) || undefined}
                />
              </div>
              <div className="grid gap-2 p-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-teal">Kiradi</div>
                  <ul className="space-y-1">
                    {w.included.map((i, k) => (
                      <li key={k} className="flex gap-1.5 text-[12.5px] leading-relaxed text-slate-600">
                        <Check size={11} className="mt-0.5 shrink-0 text-teal" /> {i}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Kirmaydi</div>
                  <ul className="space-y-1">
                    {w.excluded.map((i, k) => (
                      <li key={k} className="flex gap-1.5 text-[12.5px] leading-relaxed text-slate-500">
                        <X size={11} className="mt-0.5 shrink-0 text-slate-400" /> {i}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassCard className="mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-[14px] text-slate-600">
          Palata bandligi va joylashuv bo‘yicha ma’lumot olish uchun qabulxonaga qo‘ng‘iroq qiling.
        </div>
        <a href={`tel:${data.clinic.phone.replace(/\s/g, '')}`} className="btn-teal !py-2.5 !text-[14px]">
          <Phone size={14} /> {data.clinic.phone}
        </a>
      </GlassCard>
    </div>
  );
}

export default memo(Wards);
