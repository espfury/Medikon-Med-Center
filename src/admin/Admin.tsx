import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Boxes,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Image as ImageIcon,
  Instagram,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp, formatSom, specialtyName } from '../context/AppContext';
import { DoctorAvatar, GlassCard, StatusPill } from '../components/ui';
import { ThemeToggle } from '../components/Navbar';
import { STATUS_META } from '../data/defaultData';
import type { Doctor, DoctorStatus, Infographic, InstagramVideo, LabTest, Ward } from '../types';
import {
  ClinicEditor,
  DoctorEditor,
  InfographicEditor,
  INFOGRAPHIC_TEMPLATES,
  LabEditor,
  VideoEditor,
  WardEditor,
} from './editors';
import { Field, ImageUpload, TextInput } from './fields';
import { applyCustomFont, clearCustomFont, readFontFile, saveCustomFont } from '../utils/font';
import { DEFAULT_BODY_MODEL_URL, PROCEDURAL_MODEL } from '../utils/modelSource';
import { CLOUD_STATUS_LABEL, SUPABASE_CONFIGURED } from '../lib/supabase';

const SESSION_KEY = 'medikon:admin:auth';

type Tab =
  | 'shifokorlar'
  | 'laboratoriya'
  | 'statsionar'
  | 'instagram'
  | 'infografika'
  | 'klinika'
  | 'media'
  | 'sorovlar'
  | 'sozlamalar';

const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'shifokorlar', label: 'Shifokorlar', icon: <Stethoscope size={15} /> },
  { id: 'laboratoriya', label: 'Laboratoriya', icon: <FlaskConical size={15} /> },
  { id: 'statsionar', label: 'Statsionar', icon: <BedDouble size={15} /> },
  { id: 'instagram', label: 'Instagram', icon: <Instagram size={15} /> },
  { id: 'infografika', label: 'Infografika', icon: <ImageIcon size={15} /> },
  { id: 'klinika', label: 'Klinika', icon: <Building2 size={15} /> },
  { id: 'media', label: 'Media va 3D', icon: <Boxes size={15} /> },
  { id: 'sorovlar', label: "So'rovlar", icon: <Inbox size={15} /> },
  { id: 'sozlamalar', label: 'Sozlamalar', icon: <KeyRound size={15} /> },
];

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const { data } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === data.settings.adminPin) {
      sessionStorage.setItem(SESSION_KEY, '1');
      onUnlock();
    } else {
      setError('PIN kod noto‘g‘ri. Qayta urinib ko‘ring.');
      setPin('');
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-10">
      <GlassCard className="w-full max-w-sm p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
          <LockKeyhole size={22} />
        </div>
        <h1 className="mt-4 text-[21px] font-extrabold text-slate-900">Boshqaruv paneli</h1>
        <p className="mt-1 text-[14px] leading-relaxed text-slate-500">
          Kirish uchun maxfiy PIN kodni kiriting.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError('');
            }}
            placeholder="••••"
            className="field num text-center !text-2xl !tracking-[0.5em]"
            maxLength={12}
          />
          {error && <div className="text-[12.5px] font-semibold text-red-500">{error}</div>}
          <button type="submit" className="btn-primary w-full">
            <ShieldCheck size={16} /> Kirish
          </button>
        </form>

        {data.settings.adminPin === '1234' && (
          <div className="mt-3 rounded-xl border border-teal/20 bg-teal/5 px-3 py-2 text-[12.5px] text-teal">
            Standart PIN: <span className="font-extrabold">1234</span>. Sozlamalarda o‘zgartirish mumkin.
          </div>
        )}

        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-400 hover:text-brand">
          <ArrowLeft size={13} /> Saytga qaytish
        </Link>
      </GlassCard>
    </div>
  );
}

function DoctorsTab() {
  const { data, setDoctorStatus, deleteDoctor } = useApp();
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const list = data.doctors.filter((d) =>
    (d.name + specialtyName(data.specialties, d.specialtyId)).toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="relative max-w-xs flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Shifokor qidirish…"
            className="field !py-2 !pl-9 !text-[14px]"
          />
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="btn-primary !py-2.5 !text-[13.5px]"
        >
          <Plus size={14} /> Yangi shifokor
        </button>
      </div>

      <div className="space-y-2">
        {list.map((d) => (
          <GlassCard key={d.id} className="p-3">
            <div className="flex flex-wrap items-start gap-3">
              <DoctorAvatar photo={d.photo} name={d.name} size={44} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-extrabold text-slate-900">{d.name}</div>
                <div className="text-[12.5px] text-slate-500">
                  {specialtyName(data.specialties, d.specialtyId)} · {d.experience} yil ·{' '}
                  <span className="num font-semibold text-teal">{formatSom(d.price)}</span>
                </div>
                <div className="mt-1.5"><StatusPill status={d.status} /></div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setEditing(d);
                    setOpen(true);
                  }}
                  className="rounded-xl border border-brand/10 bg-white p-2 text-brand"
                  aria-label="Tahrirlash"
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => confirm(`${d.name} o‘chirilsinmi?`) && deleteDoctor(d.id)}
                  className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-400"
                  aria-label="O‘chirish"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-brand/10 pt-2.5">
              <span className="mr-1 self-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Holat:
              </span>
              {(Object.keys(STATUS_META) as DoctorStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setDoctorStatus(d.id, s)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[12px] font-bold transition ${
                    d.status === s ? 'text-white' : 'bg-white/70 text-slate-500'
                  }`}
                  style={
                    d.status === s
                      ? { background: STATUS_META[s].color, borderColor: STATUS_META[s].color }
                      : { borderColor: 'rgba(0,66,154,0.12)' }
                  }
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: d.status === s ? '#fff' : STATUS_META[s].color }}
                  />
                  {STATUS_META[s].short}
                  {d.status === s && <Check size={10} />}
                </button>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>

      <DoctorEditor open={open} doctor={editing} onClose={() => setOpen(false)} />
    </div>
  );
}

function LabTab() {
  const { data, deleteLabTest } = useApp();
  const [editing, setEditing] = useState<LabTest | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[13.5px] font-semibold text-slate-400">{data.labTests.length} ta tahlil</div>
        <button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="btn-primary !py-2.5 !text-[13.5px]"
        >
          <Plus size={14} /> Yangi tahlil
        </button>
      </div>

      <div className="space-y-2">
        {data.labTests.map((t) => (
          <GlassCard key={t.id} className="flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-bold text-slate-900">{t.name}</div>
              <div className="text-[12.5px] text-slate-500">
                {data.labCategories.find((c) => c.id === t.categoryId)?.name} ·{' '}
                <span className="num font-semibold text-teal">{formatSom(t.price)}</span> · {t.turnaroundLabel}
              </div>
            </div>
            <button
              onClick={() => {
                setEditing(t);
                setOpen(true);
              }}
              className="rounded-xl border border-brand/10 bg-white p-2 text-brand"
              aria-label="Tahrirlash"
            >
              <Pencil size={13} />
            </button>
            <button
              onClick={() => confirm(`${t.name} o‘chirilsinmi?`) && deleteLabTest(t.id)}
              className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-400"
              aria-label="O‘chirish"
            >
              <Trash2 size={13} />
            </button>
          </GlassCard>
        ))}
      </div>

      <LabEditor open={open} test={editing} onClose={() => setOpen(false)} />
    </div>
  );
}

function WardsTab() {
  const [editing, setEditing] = useState<Ward | null>(null);
  const { data } = useApp();

  return (
    <div className="space-y-2">
      {data.wards.map((w) => (
        <GlassCard key={w.id} className="flex items-center gap-3 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal/10 text-teal">
            <BedDouble size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-extrabold text-slate-900">{w.name}</div>
            <div className="text-[12.5px] text-slate-500">
              <span className="num font-semibold text-teal">{formatSom(w.price)}</span> / kecha · {w.area}
            </div>
          </div>
          <button
            onClick={() => setEditing(w)}
            className="rounded-xl border border-brand/10 bg-white p-2 text-brand"
            aria-label="Tahrirlash"
          >
            <Pencil size={13} />
          </button>
        </GlassCard>
      ))}
      <WardEditor open={!!editing} ward={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function InstagramTab() {
  const { data, deleteVideo, moveVideo } = useApp();
  const [editing, setEditing] = useState<InstagramVideo | null>(null);
  const [open, setOpen] = useState(false);

  const start = (video: InstagramVideo | null) => {
    setEditing(video);
    setOpen(true);
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13.5px] font-semibold text-slate-400">
          {data.videos.length} ta video · tartib saytda shu kabi ko‘rinadi
        </div>
        <button onClick={() => start(null)} className="btn-primary !py-2.5 !text-[13.5px]">
          <Plus size={14} /> Yangi video
        </button>
      </div>

      <div className="space-y-2">
        {data.videos.map((v, i) => (
          <GlassCard key={v.id} className="p-3">
            <div className="flex items-start gap-3">
              <div className="h-20 w-[46px] shrink-0 overflow-hidden rounded-xl border border-brand/10 bg-surface">
                {v.thumbnail ? (
                  <img src={v.thumbnail} alt={v.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-300">
                    <Instagram size={16} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-extrabold leading-snug text-slate-900">{v.title}</div>
                <div className="mt-0.5 text-[12.5px] text-slate-500">{v.caption}</div>
                <div className="mt-1 truncate text-[12px] text-slate-400">{v.instagramUrl}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  onClick={() => moveVideo(v.id, -1)}
                  disabled={i === 0}
                  className="rounded-xl border border-brand/10 bg-white p-2 text-brand disabled:opacity-30"
                  aria-label="Yuqoriga surish"
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  onClick={() => moveVideo(v.id, 1)}
                  disabled={i === data.videos.length - 1}
                  className="rounded-xl border border-brand/10 bg-white p-2 text-brand disabled:opacity-30"
                  aria-label="Pastga surish"
                >
                  <ChevronDown size={13} />
                </button>
                <button
                  onClick={() => start(v)}
                  className="rounded-xl border border-brand/10 bg-white p-2 text-brand"
                  aria-label="Tahrirlash"
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => confirm(`${v.title} o‘chirilsinmi?`) && deleteVideo(v.id)}
                  className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-400"
                  aria-label="O‘chirish"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </GlassCard>
        ))}
        {data.videos.length === 0 && (
          <GlassCard className="p-6 text-center text-[13.5px] text-slate-500">
            Hozircha video yo‘q. «Yangi video» tugmasi bilan qo‘shing.
          </GlassCard>
        )}
      </div>

      <VideoEditor open={open} video={editing} onClose={() => setOpen(false)} />
    </div>
  );
}

function InfographicsTab() {
  const { data, deleteInfographic } = useApp();
  const [editing, setEditing] = useState<Infographic | null>(null);
  const [open, setOpen] = useState(false);

  const start = (item: Infographic | null) => {
    setEditing(item);
    setOpen(true);
  };

  const templateLabel = (id: string) =>
    INFOGRAPHIC_TEMPLATES.find((t) => t.id === id)?.label ?? 'Chizma';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13.5px] font-semibold text-slate-400">{data.infographics.length} ta infografika</div>
        <button onClick={() => start(null)} className="btn-primary !py-2.5 !text-[13.5px]">
          <Plus size={14} /> Yangi infografika
        </button>
      </div>

      <div className="space-y-2">
        {data.infographics.map((item) => (
          <GlassCard key={item.id} className="flex items-center gap-3 p-3">
            <div className="flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand/10 bg-surface">
              {item.image ? (
                <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
              ) : (
                <ImageIcon size={15} className="text-brand" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-bold text-slate-900">{item.title}</div>
              <div className="truncate text-[12.5px] text-slate-500">{templateLabel(item.template)}</div>
            </div>
            <button
              onClick={() => start(item)}
              className="rounded-xl border border-brand/10 bg-white p-2 text-brand"
              aria-label="Tahrirlash"
            >
              <Pencil size={13} />
            </button>
            <button
              onClick={() => confirm(`${item.title} o‘chirilsinmi?`) && deleteInfographic(item.id)}
              className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-400"
              aria-label="O‘chirish"
            >
              <Trash2 size={13} />
            </button>
          </GlassCard>
        ))}
        {data.infographics.length === 0 && (
          <GlassCard className="p-6 text-center text-[13.5px] text-slate-500">
            Hozircha infografika yo‘q. «Yangi infografika» tugmasi bilan qo‘shing.
          </GlassCard>
        )}
      </div>

      <InfographicEditor open={open} item={editing} onClose={() => setOpen(false)} />
    </div>
  );
}

function ClinicTab() {
  const { data, updateClinic } = useApp();
  const [open, setOpen] = useState(false);

  const rows: [string, string][] = [
    ['Klinika nomi', data.clinic.name],
    ['Telefon', data.clinic.phone],
    ['Tez yordam', data.clinic.emergency],
    ['Manzil', data.clinic.address],
    ['Ish vaqti', data.clinic.hours],
    ['Instagram', data.clinic.instagram],
    ['Xarita', data.clinic.mapCoords],
  ];

  return (
    <div>
      <GlassCard className="p-4">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-extrabold text-slate-900">Klinika ma’lumotlari</div>
          <button onClick={() => setOpen(true)} className="btn-ghost !py-2 !text-[13.5px]">
            <Pencil size={13} /> Tahrirlash
          </button>
        </div>
        <dl className="mt-3 divide-y divide-brand/10">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-3 py-2">
              <dt className="text-[12.5px] font-semibold text-slate-400">{k}</dt>
              <dd className="max-w-[60%] text-right text-[13.5px] font-semibold text-slate-700">{v}</dd>
            </div>
          ))}
        </dl>
      </GlassCard>
      <ClinicEditor open={open} onClose={() => setOpen(false)} value={data.clinic} onSave={updateClinic} />
    </div>
  );
}

function MediaTab() {
  const { data, updateAssets, updateClinic } = useApp();
  const fontInput = useRef<HTMLInputElement>(null);
  const bodyInput = useRef<HTMLInputElement>(null);
  const [fontMsg, setFontMsg] = useState('');
  const [fontName, setFontName] = useState('');
  const [bodyMsg, setBodyMsg] = useState('');

  /** Uploads a small .glb/.gltf as a data URL so it survives a reload. */
  const pickBodyModel = (file: File | undefined) => {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setBodyMsg('Faqat .glb yoki .gltf fayl yuklanadi.');
      return;
    }
    if (file.size > 3_500_000) {
      setBodyMsg('Fayl juda katta. Uni public/models papkasiga joylang va havolasini kiriting.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateAssets({ bodyModelUrl: String(reader.result) });
      setBodyMsg(`${file.name} yuklandi va 3D ko‘rinishga qo‘llanildi.`);
    };
    reader.onerror = () => setBodyMsg('Faylni o‘qib bo‘lmadi. Qayta urinib ko‘ring.');
    reader.readAsDataURL(file);
  };

  const pickFont = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await readFontFile(file);
      await applyCustomFont(dataUrl);
      saveCustomFont(dataUrl);
      setFontName(file.name);
      setFontMsg('Shrift yuklandi va butun saytga qo‘llanildi.');
    } catch (error) {
      setFontMsg(error instanceof Error ? error.message : 'Shriftni yuklab bo‘lmadi.');
    }
  };

  return (
    <div className="space-y-3">
      <GlassCard className="p-4">
        <div className="text-[15px] font-extrabold text-slate-900">Logotip</div>
        <div className="mt-3">
          <ImageUpload
            label="Klinika logotipi"
            value={data.clinic.logo}
            onChange={(v) => updateClinic({ logo: v })}
            aspect="wide"
            fit="contain"
            note="Standart holatda rasmiy Medikon logotipi ishlatiladi."
          />
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="text-[15px] font-extrabold text-slate-900">Brend shrifti (.ttf)</div>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
          Klinikaning o‘z .ttf shriftini yuklang — sarlavhalar, matn, kartalar va tugmalar shu shriftda
          ko‘rinadi. Fayl brauzerda saqlanadi, qayta yuklash shart emas.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fontInput.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand/15 bg-white px-3 py-2 text-[13px] font-bold text-brand"
          >
            <Upload size={13} /> Shrift yuklash (.ttf)
          </button>
          <button
            type="button"
            onClick={() => {
              clearCustomFont();
              setFontName('');
              setFontMsg('Shrift olib tashlandi. Standart shrift ishlatiladi.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand/10 bg-white/70 px-3 py-2 text-[13px] font-semibold text-slate-500"
          >
            <RefreshCw size={13} /> Standart shrift
          </button>
          {fontName && <span className="text-[13px] font-semibold text-slate-500">{fontName}</span>}
        </div>
        {fontMsg && <div className="mt-2 text-[13px] font-semibold text-teal">{fontMsg}</div>}
        <div className="mt-2 text-[12.5px] text-slate-400">
          Muqobil yo‘l: faylni loyihadagi public/fonts/custom-font.ttf manziliga joylashtiring.
        </div>
        <input
          ref={fontInput}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          className="hidden"
          onChange={(e) => void pickFont(e.target.files?.[0])}
        />
      </GlassCard>

      <GlassCard className="p-4">
        <div className="text-[15px] font-extrabold text-slate-900">3D modellar (.glb havolasi)</div>
        {/* 3D fayl havolasi: model yuklanganda avtomatik o‘lchanadi va markazga joylashadi. */}
        <p className="mt-0.5 text-[12.5px] text-slate-500">
          Inson tanasi uchun galereya havolasi yoki to‘g‘ridan-to‘g‘ri .glb manzili ishlatiladi. Galereya
          havolasi brauzerda o‘qilmasa, sayt avtomatik anatomik 3D modelni ko‘rsatadi.
        </p>
        <div className="mt-3 space-y-3">
          <Field label="Inson tanasi — 3D manba havolasi">
            <TextInput
              value={data.assets.bodyModelUrl}
              onChange={(v) => updateAssets({ bodyModelUrl: v })}
              placeholder={DEFAULT_BODY_MODEL_URL}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => bodyInput.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/15 bg-white px-3 py-2 text-[13px] font-bold text-brand"
            >
              <Upload size={13} /> .glb yuklash
            </button>
            <button
              type="button"
              onClick={() => {
                updateAssets({ bodyModelUrl: DEFAULT_BODY_MODEL_URL });
                setBodyMsg('Standart v2fun havolasi tiklandi.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/10 bg-white/70 px-3 py-2 text-[13px] font-semibold text-slate-500"
            >
              <RefreshCw size={13} /> Standart havola
            </button>
            <button
              type="button"
              onClick={() => {
                updateAssets({ bodyModelUrl: PROCEDURAL_MODEL });
                setBodyMsg('Anatomik model tanlandi.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/10 bg-white/70 px-3 py-2 text-[13px] font-semibold text-slate-500"
            >
              <Boxes size={13} /> Anatomik model
            </button>
          </div>
          {bodyMsg && <div className="text-[13px] font-semibold text-teal">{bodyMsg}</div>}
          <div className="text-[12.5px] text-slate-400">
            Katta fayl uchun: public/models/body.glb manziliga joylang va «/models/body.glb» deb yozing.
          </div>
          <input
            ref={bodyInput}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              pickBodyModel(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Field label="Lux palata modeli">
            <TextInput value={data.assets.luxModelUrl} onChange={(v) => updateAssets({ luxModelUrl: v })} placeholder="https://…/lux.glb" />
          </Field>
          <Field label="Super Lux palata modeli">
            <TextInput value={data.assets.superLuxModelUrl} onChange={(v) => updateAssets({ superLuxModelUrl: v })} placeholder="https://…/superlux.glb" />
          </Field>
        </div>
      </GlassCard>
    </div>
  );
}

function RequestsTab() {
  const { data, updateRequestStatus, deleteRequest } = useApp();

  if (data.requests.length === 0) {
    return (
      <GlassCard className="p-10 text-center">
        <Inbox size={26} className="mx-auto text-slate-300" />
        <div className="mt-2 text-[15px] font-bold text-slate-700">Hozircha so‘rov yo‘q</div>
        <p className="mt-1 text-[12.5px] text-slate-500">Shifokor modalidagi forma orqali so‘rovlar shu yerda to‘planadi.</p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-2">
      {data.requests.map((r) => (
        <GlassCard key={r.id} className="p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-[15px] font-extrabold text-slate-900">{r.patientName}</div>
              <div className="num text-[12.5px] text-slate-500">{r.phone} · {r.preferredTime}</div>
              <div className="mt-0.5 text-[12.5px] text-slate-400">{r.doctorName}</div>
            </div>
            <button onClick={() => deleteRequest(r.id)} className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-400" aria-label="O‘chirish">
              <Trash2 size={13} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-brand/10 pt-2">
            {(['new', 'confirmed', 'done'] as const).map((s) => (
              <button
                key={s}
                onClick={() => updateRequestStatus(r.id, s)}
                className={`rounded-full border px-2.5 py-1 text-[12px] font-bold ${
                  r.status === s ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-500'
                }`}
              >
                {s === 'new' ? 'Yangi' : s === 'confirmed' ? 'Tasdiqlangan' : 'Bajarilgan'}
              </button>
            ))}
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

function SettingsTab() {
  const { data, saveSettings, resetAll, cloudStatus, cloudError, forceSync } = useApp();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [syncing, setSyncing] = useState(false);

  const savePin = () => {
    if (current !== data.settings.adminPin) return setMsg('Joriy PIN noto‘g‘ri.');
    if (next.length < 4) return setMsg('Yangi PIN kamida 4 belgidan iborat bo‘lsin.');
    saveSettings({ adminPin: next });
    setCurrent('');
    setNext('');
    setMsg('PIN kod yangilandi va barcha qurilmalarga yuborildi.');
  };

  const connected = cloudStatus === 'connected' || cloudStatus === 'saving';

  const forceSave = async () => {
    setSyncing(true);
    setMsg('');
    const ok = await forceSync();
    setSyncing(false);
    setMsg(
      ok
        ? "Supabase'ga saqlandi ✓ Barcha o‘zgarishlar barcha qurilmalarda yangilandi."
        : 'Saqlash muvaffaqiyatsiz tugadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.',
    );
  };

  return (
    <div className="space-y-3">
      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[15px] font-extrabold text-slate-900">Bulut sinxronizatsiyasi</div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-bold"
            style={{
              color: connected ? '#009C77' : '#64748B',
              borderColor: connected ? 'rgba(0,156,119,0.35)' : 'rgba(0,66,154,0.15)',
              background: connected ? 'rgba(0,156,119,0.08)' : 'rgba(255,255,255,0.7)',
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: connected ? '#009C77' : '#94A3B8' }}
            />
            {CLOUD_STATUS_LABEL[cloudStatus]}
          </span>
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">
          Barcha o‘zgarishlar (shifokor holatlari, narxlar, tahlillar, palatalar, rasmlar va PIN kod)
          Supabase bulut bazasiga saqlanadi va barcha qurilmalarda avtomatik yangilanadi.
          {SUPABASE_CONFIGURED ? '' : ' Hozircha mahalliy saqlash ishlayapti.'}
        </p>
        {cloudError && (
          <div className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-500">
            {cloudError}
          </div>
        )}
        <button
          onClick={() => void forceSave()}
          disabled={syncing || cloudStatus === 'saving'}
          className="btn-primary mt-3 !py-2.5 !text-[13.5px] disabled:opacity-60"
        >
          <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />{' '}
          {syncing ? 'Bulutga saqlanmoqda…' : 'Barcha o‘zgarishlarni bulutga saqlash'}
        </button>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="text-[15px] font-extrabold text-slate-900">Maxfiy PIN kodni o‘zgartirish</div>
        <div className="mt-3 space-y-3">
          <Field label="Joriy PIN">
            <TextInput value={current} onChange={setCurrent} type="password" />
          </Field>
          <Field label="Yangi PIN" hint="Kamida 4 belgi (raqam yoki harf).">
            <TextInput value={next} onChange={setNext} type="password" />
          </Field>
          {msg && <div className="text-[12.5px] font-semibold text-teal">{msg}</div>}
          <button onClick={savePin} className="btn-primary !py-2.5 !text-[13.5px]">
            <KeyRound size={14} /> Saqlash
          </button>
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="text-[15px] font-extrabold text-slate-900">Ma’lumotlarni tiklash</div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
          Barcha o‘zgarishlar o‘chiriladi va boshlang‘ich holatga qaytadi. Bu amalni ortga qaytarib bo‘lmaydi.
        </p>
        <button
          onClick={() => confirm('Barcha ma’lumotlar tiklanadi. Davom etasizmi?') && resetAll()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
        >
          <RefreshCw size={14} /> Boshlang‘ich holatga qaytarish
        </button>
      </GlassCard>
    </div>
  );
}

export default function Admin() {
  const [auth, setAuth] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1');
  const [tab, setTab] = useState<Tab>('shifokorlar');
  const { data, cloudStatus, cloudError, forceSync } = useApp();
  const [headerSyncing, setHeaderSyncing] = useState(false);

  const headerForceSave = async () => {
    setHeaderSyncing(true);
    await forceSync();
    setHeaderSyncing(false);
  };

  if (!auth) return <PinGate onUnlock={() => setAuth(true)} />;

  return (
    <div className="section-pad py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand/10 bg-white/70 px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider text-brand">
              <LayoutDashboard size={11} /> No-code boshqaruv
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold"
              style={{
                color: cloudStatus === 'connected' || cloudStatus === 'saving' ? '#009C77' : '#64748B',
                borderColor:
                  cloudStatus === 'connected' || cloudStatus === 'saving'
                    ? 'rgba(0,156,119,0.35)'
                    : 'rgba(0,66,154,0.15)',
                background:
                  cloudStatus === 'connected' || cloudStatus === 'saving'
                    ? 'rgba(0,156,119,0.08)'
                    : 'rgba(255,255,255,0.7)',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  background:
                    cloudStatus === 'connected' || cloudStatus === 'saving' ? '#009C77' : '#94A3B8',
                }}
              />
              {CLOUD_STATUS_LABEL[cloudStatus]}
            </span>
            <button
              onClick={() => void headerForceSave()}
              disabled={headerSyncing || cloudStatus === 'saving'}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-white/70 px-2.5 py-1 text-[12px] font-bold text-brand disabled:opacity-60"
            >
              <RefreshCw size={11} className={headerSyncing ? 'animate-spin' : ''} />{' '}
              {headerSyncing ? 'Bulutga saqlanmoqda…' : 'Bulutga saqlash'}
            </button>
          </div>
          {cloudError && (
            <div className="mt-1.5 text-[12.5px] font-semibold text-red-500">{cloudError}</div>
          )}
          <h1 className="mt-2 text-[26px] font-extrabold tracking-tight text-slate-900">Boshqaruv paneli</h1>
          <p className="text-[12.5px] text-slate-500">
            O‘zgarishlar darhol saqlanadi va saytda ko‘rinadi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/" className="btn-ghost !py-2 !text-[13.5px]">
            <ArrowLeft size={13} /> Saytga qaytish
          </Link>
          <button
            onClick={() => {
              sessionStorage.removeItem(SESSION_KEY);
              setAuth(false);
            }}
            className="rounded-2xl border border-brand/15 bg-white/70 px-3 py-2 text-[13.5px] font-semibold text-slate-500"
          >
            <LockKeyhole size={13} className="mr-1 inline" /> Chiqish
          </button>
        </div>
      </div>

      <div className="mb-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[13.5px] font-semibold transition ${
              tab === t.id ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-600'
            }`}
          >
            {t.icon} {t.label}
            {t.id === 'sorovlar' && data.requests.length > 0 && (
              <span className={`num rounded-full px-1.5 text-[12px] ${tab === t.id ? 'bg-white/20' : 'bg-teal/10 text-teal'}`}>
                {data.requests.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div>
        {tab === 'shifokorlar' && <DoctorsTab />}
        {tab === 'laboratoriya' && <LabTab />}
        {tab === 'statsionar' && <WardsTab />}
        {tab === 'instagram' && <InstagramTab />}
        {tab === 'infografika' && <InfographicsTab />}
        {tab === 'klinika' && <ClinicTab />}
        {tab === 'media' && <MediaTab />}
        {tab === 'sorovlar' && <RequestsTab />}
        {tab === 'sozlamalar' && <SettingsTab />}
      </div>
    </div>
  );
}
