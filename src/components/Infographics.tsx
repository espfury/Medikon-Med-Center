import { memo, useEffect, useId, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import type { Infographic, InfographicTemplate } from '../types';
import { GlassCard, Modal, Reveal } from './ui';

const BRAND = '#00429A';
const TEAL = '#009C77';
const INK = '#0B1728';
const MUTED = '#5B7189';
const LINE = '#DCE7F5';

/** Crisp vector artwork for each infographic template (400 × 500). */
export function InfographicArt({
  template,
  title,
  image,
}: {
  template: InfographicTemplate;
  title: string;
  image: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `ig-grad-${uid}`;

  if (template === 'image') {
    if (!image) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(155deg,#EAF1FB_0%,#F7FBFF_55%,#E6F7F2_100%)] px-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand shadow-sm">
            <Maximize2 size={20} />
          </div>
          <div className="text-[14px] font-bold text-slate-700">{title}</div>
          <div className="text-[12px] text-slate-500">Rasm boshqaruv panelida yuklanadi.</div>
        </div>
      );
    }
    return <img src={image} alt={title} className="h-full w-full object-cover" loading="lazy" />;
  }

  return (
    <svg
      viewBox="0 0 400 500"
      role="img"
      aria-label={title}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={BRAND} />
          <stop offset="60%" stopColor="#0061AE" />
          <stop offset="100%" stopColor={TEAL} />
        </linearGradient>
      </defs>

      <rect width="400" height="500" fill="#F7FAFF" />
      <rect width="400" height="104" fill={`url(#${gradId})`} />
      <circle cx="352" cy="18" r="54" fill="#FFFFFF" opacity="0.10" />
      <circle cx="300" cy="96" r="34" fill="#FFFFFF" opacity="0.08" />

      {template === 'lab-prep' && (
        <g>
          <text x="24" y="48" fill="#FFFFFF" fontSize="20" fontWeight="800" fontFamily="inherit">
            Tahlilga tayyorgarlik
          </text>
          <text x="24" y="72" fill="#FFFFFF" opacity="0.82" fontSize="12.5" fontFamily="inherit">
            Laboratoriya yo‘riqnomasi · 4 qadam
          </text>

          <line x1="56" y1="132" x2="56" y2="430" stroke={LINE} strokeWidth="3" />
          {[
            ['1', '1 kun oldin', 'Yog‘liq va sho‘r ovqatni cheklang'],
            ['2', '08:00 — och qoringa', '8–12 soat ovqat yemasdan keling'],
            ['3', 'Faqat gazsiz suv', 'Choy, qahva va sharbat mumkin emas'],
            ['4', 'Natija 2–3 soatda', 'Xulosa laboratoriyada beriladi'],
          ].map(([num, head, sub], i) => {
            const y = 158 + i * 78;
            return (
              <g key={num}>
                <circle cx="56" cy={y} r="17" fill="#FFFFFF" stroke={BRAND} strokeWidth="3" />
                <text x="56" y={y + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill={BRAND} fontFamily="inherit">
                  {num}
                </text>
                <text x="88" y={y - 3} fontSize="14.5" fontWeight="800" fill={INK} fontFamily="inherit">
                  {head}
                </text>
                <text x="88" y={y + 17} fontSize="12.5" fill={MUTED} fontFamily="inherit">
                  {sub}
                </text>
              </g>
            );
          })}

          <rect x="24" y="448" width="352" height="34" rx="17" fill="#E6F7F2" />
          <text x="200" y="470" textAnchor="middle" fontSize="12" fontWeight="700" fill={TEAL} fontFamily="inherit">
            Medikon Med Center · Urganch
          </text>
        </g>
      )}

      {template === 'symptom-guide' && (
        <g>
          <text x="24" y="48" fill="#FFFFFF" fontSize="20" fontWeight="800" fontFamily="inherit">
            Belgi → mutaxassis
          </text>
          <text x="24" y="72" fill="#FFFFFF" opacity="0.82" fontSize="12.5" fontFamily="inherit">
            Qaysi shikoyat qaysi shifokorga
          </text>

          {[
            ['Bosh og‘rig‘i', 'Nevropatolog'],
            ['Yurak va bosim', 'Kardiolog'],
            ['Burun, tomoq', 'LOR'],
            ['Tish va milk', 'Stomatolog'],
            ['Qorin og‘rig‘i', 'Gastroenterolog'],
          ].map(([symptom, doctor], i) => {
            const y = 128 + i * 68;
            return (
              <g key={symptom}>
                <rect x="24" y={y} width="352" height="54" rx="14" fill="#FFFFFF" stroke={LINE} strokeWidth="1.5" />
                <circle cx="50" cy={y + 27} r="7" fill={i % 2 === 0 ? BRAND : TEAL} />
                <text x="70" y={y + 32} fontSize="13.5" fontWeight="700" fill={INK} fontFamily="inherit">
                  {symptom}
                </text>
                <ArrowRightGlyph x={236} y={y + 27} />
                <text x="356" y={y + 32} textAnchor="end" fontSize="12.5" fontWeight="800" fill={BRAND} fontFamily="inherit">
                  {doctor}
                </text>
              </g>
            );
          })}

          <text x="200" y="474" textAnchor="middle" fontSize="11.5" fill={MUTED} fontFamily="inherit">
            Shubha bo‘lsa, terapevt yo‘naltiradi
          </text>
        </g>
      )}

      {template === 'ward-compare' && (
        <g>
          <text x="24" y="48" fill="#FFFFFF" fontSize="20" fontWeight="800" fontFamily="inherit">
            Lux va Super Lux
          </text>
          <text x="24" y="72" fill="#FFFFFF" opacity="0.82" fontSize="12.5" fontFamily="inherit">
            Bir kecha-kunduz uchun taqqoslash
          </text>

          <rect x="20" y="124" width="360" height="30" rx="8" fill="#EAF1FB" />
          <text x="30" y="144" fontSize="11.5" fontWeight="800" fill={MUTED} fontFamily="inherit">
            Xususiyat
          </text>
          <text x="268" y="144" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={BRAND} fontFamily="inherit">
            Lux
          </text>
          <text x="348" y="144" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={TEAL} fontFamily="inherit">
            Super Lux
          </text>

          {[
            ['Maydoni', '18 m²', '32 m²'],
            ['Bemor', '1 kishi', '1 + hamroh'],
            ['Shifokor ko‘rigi', '2 marta', '3 marta'],
            ['Hamshira', '24/7', 'Shaxsiy'],
            ['Dam olish burchagi', '—', 'Bor'],
          ].map(([label, lux, superLux], i) => {
            const y = 164 + i * 44;
            return (
              <g key={label}>
                <rect x="20" y={y} width="360" height="44" fill={i % 2 === 0 ? '#FFFFFF' : '#F1F6FD'} />
                <text x="30" y={y + 27} fontSize="12" fill={MUTED} fontFamily="inherit">
                  {label}
                </text>
                <text x="268" y={y + 27} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK} fontFamily="inherit">
                  {lux}
                </text>
                <text x="348" y={y + 27} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK} fontFamily="inherit">
                  {superLux}
                </text>
              </g>
            );
          })}
          <line x1="20" y1="384" x2="380" y2="384" stroke={LINE} strokeWidth="1.5" />

          <text x="30" y="412" fontSize="12" fontWeight="800" fill={MUTED} fontFamily="inherit">
            Narx
          </text>
          <text x="268" y="414" textAnchor="middle" fontSize="14" fontWeight="800" fill={BRAND} fontFamily="inherit">
            450 000
          </text>
          <text x="348" y="414" textAnchor="middle" fontSize="14" fontWeight="800" fill={TEAL} fontFamily="inherit">
            780 000
          </text>
          <text x="200" y="444" textAnchor="middle" fontSize="11" fill={MUTED} fontFamily="inherit">
            so‘m / kecha-kunduz
          </text>

          <rect x="24" y="458" width="352" height="28" rx="14" fill="#E6F7F2" />
          <text x="200" y="476" textAnchor="middle" fontSize="11" fontWeight="700" fill={TEAL} fontFamily="inherit">
            Narxga ovqat va hamshira nazorati kiradi
          </text>
        </g>
      )}
    </svg>
  );
}

function ArrowRightGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#B9CBE3" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <line x1={x - 8} y1={y} x2={x + 12} y2={y} />
      <polyline points={`${x + 6},${y - 5} ${x + 12},${y} ${x + 6},${y + 5}`} />
    </g>
  );
}

function Lightbox({
  item,
  onClose,
}: {
  item: Infographic | null;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setZoom(1);
  }, [item]);

  return (
    <Modal open={!!item} onClose={onClose} maxWidth="max-w-3xl">
      {item && (
        <div className="max-h-[88vh] overflow-y-auto p-4 sm:p-6">
          <div className="pr-10">
            <div className="text-[12px] font-bold uppercase tracking-wider text-teal">Infografika</div>
            <h3 className="mt-1 text-[19px] font-extrabold leading-snug text-slate-900">{item.title}</h3>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">{item.description}</p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.35).toFixed(2)))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/15 bg-white px-3 py-2 text-[13px] font-bold text-brand"
            >
              <Plus size={13} /> Yaqinlashtirish
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.35).toFixed(2)))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/15 bg-white px-3 py-2 text-[13px] font-bold text-brand"
            >
              <Minus size={13} /> Uzoqlashtirish
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/10 bg-white/70 px-3 py-2 text-[13px] font-semibold text-slate-500"
            >
              <RotateCcw size={13} /> Asl o‘lcham
            </button>
            <span className="num text-[12.5px] font-semibold text-slate-400">{Math.round(zoom * 100)}%</span>
          </div>

          <div className="mt-3 max-h-[62vh] overflow-auto rounded-2xl border border-brand/10 bg-surface p-2">
            <div
              className="mx-auto overflow-hidden rounded-xl"
              style={{ width: `${zoom * 100}%`, transition: 'width 0.25s ease' }}
            >
              <InfographicArt template={item.template} title={item.title} image={item.image} />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function InfographicsShowcaseBase({ items }: { items: Infographic[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const active = items.find((x) => x.id === openId) ?? null;

  if (items.length === 0) return null;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <Reveal key={item.id} delay={i * 0.06}>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              aria-label={`${item.title} — kattalashtirib ko‘rish`}
              className="group w-full text-left"
            >
              <GlassCard hover className="h-full p-2">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] border border-brand/10 bg-white">
                  <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]">
                    <InfographicArt template={item.template} title={item.title} image={item.image} />
                  </div>
                  <span className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-white/75 text-brand opacity-0  transition-opacity duration-300 group-hover:opacity-100">
                    <Maximize2 size={14} />
                  </span>
                </div>
                <div className="px-2 pb-1 pt-3">
                  <div className="text-[16px] font-extrabold leading-snug text-slate-800">{item.title}</div>
                  <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </div>
              </GlassCard>
            </button>
          </Reveal>
        ))}
      </div>

      <Lightbox item={active} onClose={() => setOpenId(null)} />
    </div>
  );
}

export const InfographicsShowcase = memo(InfographicsShowcaseBase);
