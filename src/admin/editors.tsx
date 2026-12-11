import { useEffect, useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/ui';
import type {
  ClinicInfo,
  Doctor,
  Infographic,
  InfographicTemplate,
  InstagramVideo,
  LabCategory,
  LabTest,
  Specialty,
  Ward,
} from '../types';
import { Field, ImageUpload, NumberInput, PriceInput, SwitchRow, TextArea, TextInput } from './fields';

const emptyDoctor: Doctor = {
  id: '',
  name: '',
  specialtyId: 'lor',
  experience: 5,
  schedule: 'Dushanba – Juma',
  hours: '09:00 – 17:00',
  workStart: '09:00',
  workEnd: '17:00',
  workDays: [1, 2, 3, 4, 5],
  price: 150000,
  photo: '',
  status: 'available',
  bio: '',
  education: '',
};

/** Monday-first day labels for the working-days selector (0 = Yakshanba). */
const DAY_CHOICES: { value: number; label: string }[] = [
  { value: 1, label: 'Du' },
  { value: 2, label: 'Se' },
  { value: 3, label: 'Ch' },
  { value: 4, label: 'Pa' },
  { value: 5, label: 'Ju' },
  { value: 6, label: 'Sh' },
  { value: 0, label: 'Ya' },
];

export function DoctorEditor({ open, doctor, onClose }: { open: boolean; doctor: Doctor | null; onClose: () => void }) {
  const { data, saveDoctor, deleteDoctor } = useApp();
  const [form, setForm] = useState<Doctor>(doctor ?? { ...emptyDoctor, id: `doc-${Date.now()}` });

  useEffect(() => {
    if (open) setForm(doctor ?? { ...emptyDoctor, id: `doc-${Date.now()}` });
  }, [open, doctor]);

  const set = <K extends keyof Doctor>(key: K, value: Doctor[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = () => {
    if (!form.name.trim()) return alert('Shifokor ismini kiriting.');
    saveDoctor(form);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-2xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">
          {doctor ? 'Shifokorni tahrirlash' : 'Yangi shifokor qo‘shish'}
        </h3>

        <div className="mt-4 space-y-3">
          <ImageUpload label="Shifokor surati" value={form.photo} onChange={(v) => set('photo', v)} />

          <Field label="Ism va familiya">
            <TextInput value={form.name} onChange={(v) => set('name', v)} placeholder="Karimov Aziz Rahimovich" />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Mutaxassislik">
              <select
                value={form.specialtyId}
                onChange={(e) => set('specialtyId', e.target.value)}
                className="field !py-2.5 !text-[15px]"
              >
                {data.specialties.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Tajriba (yil)">
              <NumberInput value={form.experience} onChange={(v) => set('experience', v)} />
            </Field>
          </div>

          <Field label="Ish kunlari (matn)">
            <TextInput value={form.schedule} onChange={(v) => set('schedule', v)} placeholder="Dushanba – Juma" />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Ish boshlanishi" hint="Qabul kalendari shu vaqtdan boshlanadi.">
              <input
                type="time"
                value={form.workStart ?? '09:00'}
                onChange={(e) => {
                  const start = e.target.value || '09:00';
                  setForm((f) => ({
                    ...f,
                    workStart: start,
                    hours: `${start} – ${f.workEnd ?? '17:00'}`,
                  }));
                }}
                className="field num !py-2.5 !text-[15px]"
              />
            </Field>
            <Field label="Ish tugashi" hint="Oxirgi 30 daqiqalik oraliq shu vaqtdan oldin tugaydi.">
              <input
                type="time"
                value={form.workEnd ?? '17:00'}
                onChange={(e) => {
                  const end = e.target.value || '17:00';
                  setForm((f) => ({
                    ...f,
                    workEnd: end,
                    hours: `${f.workStart ?? '09:00'} – ${end}`,
                  }));
                }}
                className="field num !py-2.5 !text-[15px]"
              />
            </Field>
          </div>

          <Field label="Qabul kunlari" hint="Belgilanmagan kun — dam olish kuni (Dam olish kuni deb ko‘rinadi).">
            <div className="flex flex-wrap gap-1.5">
              {DAY_CHOICES.map((day) => {
                const active = (form.workDays ?? []).includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => {
                      const current = form.workDays ?? [];
                      const next = active
                        ? current.filter((d) => d !== day.value)
                        : [...current, day.value].sort((a, b) => a - b);
                      setForm((f) => ({ ...f, workDays: next }));
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-[13px] font-bold transition ${
                      active
                        ? 'border-teal bg-teal text-white'
                        : 'border-brand/15 bg-white/70 text-slate-500'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </Field>

          <div className="rounded-2xl border border-brand/10 bg-white/60 px-3 py-2 text-[12.5px] text-slate-500">
            Saytda ko‘rinadigan ish vaqti: <span className="num font-bold text-slate-700">{form.hours}</span>
          </div>

          <Field label="Qabul narxi (so‘m)">
            <NumberInput value={form.price} onChange={(v) => set('price', v)} step={10000} />
          </Field>

          <Field label="Qisqa ma’lumot">
            <TextArea value={form.bio} onChange={(v) => set('bio', v)} rows={3} />
          </Field>

          <Field label="Ta’lim va malaka">
            <TextArea value={form.education} onChange={(v) => set('education', v)} rows={2} />
          </Field>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {doctor ? (
            <button
              onClick={() => {
                if (confirm(`${doctor.name} o‘chirilsinmi?`)) {
                  deleteDoctor(doctor.id);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
            >
              <Trash2 size={14} /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
            <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]">
              <Save size={14} /> Saqlash
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

const emptyLab: LabTest = {
  id: '',
  name: '',
  uzHint: '',
  categoryId: 'kk',
  price: 50000,
  turnaroundLabel: '2–3 soat ichida',
  turnaroundHours: 3,
  fasting: false,
  prep: [],
  note: '',
};

export function LabEditor({
  open,
  test,
  categoryId,
  onClose,
}: {
  open: boolean;
  test: LabTest | null;
  /** Category preselected when adding a sub-test from a category card. */
  categoryId?: string;
  onClose: () => void;
}) {
  const { data, saveLabTest, deleteLabTest } = useApp();
  const [form, setForm] = useState<LabTest>(test ?? { ...emptyLab, id: `lab-${Date.now()}` });
  const [prepText, setPrepText] = useState('');

  useEffect(() => {
    const fallbackCategory = categoryId || data.labCategories[0]?.id || 'kk';
    const base = test ?? {
      ...emptyLab,
      id: `lab-${Date.now()}`,
      categoryId: fallbackCategory,
    };
    setForm(base);
    setPrepText(base.prep.join('\n'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, test, categoryId]);

  const set = <K extends keyof LabTest>(key: K, value: LabTest[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = () => {
    if (!form.name.trim()) return alert('Tahlil nomini kiriting.');
    saveLabTest({ ...form, prep: prepText.split('\n').map((s) => s.trim()).filter(Boolean) });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-2xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">
          {test ? 'Tahlilni tahrirlash' : 'Yangi tahlil qo‘shish'}
        </h3>

        <div className="mt-4 space-y-3">
          <Field label="Tahlil nomi (ruscha, praysdan)">
            <TextInput value={form.name} onChange={(v) => set('name', v)} placeholder="Глюкоза" />
          </Field>

          <Field label="Uzbekcha izoh (majburiy emas)" hint="Qidiruvda ham ishlaydi: masalan Qand yoki TSH.">
            <TextInput value={form.uzHint ?? ''} onChange={(v) => set('uzHint', v)} placeholder="Qand darajasi" />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Kategoriya">
              <select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)} className="field !py-2.5 !text-[15px]">
                {data.labCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Narxi (so‘m)" hint="Bo‘sh qoldirsangiz saytda “Narxni aniqlang” chiqadi.">
              <PriceInput value={form.price} onChange={(v) => set('price', v)} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tayyor bo‘lish vaqti (matn)">
              <TextInput value={form.turnaroundLabel} onChange={(v) => set('turnaroundLabel', v)} />
            </Field>
            <Field label="Tayyor bo‘lish (soat)" hint="Hisob-kitob uchun: 3 = 3 soat, 24 = ertasi kuni, 48 = 2 ish kuni">
              <NumberInput value={form.turnaroundHours} onChange={(v) => set('turnaroundHours', v)} step={0.5} />
            </Field>
          </div>

          <SwitchRow label="Och qoringa topshiriladi" checked={form.fasting} onChange={(v) => set('fasting', v)} />

          <Field label="Tayyorgarlik qoidalari" hint="Har bir qoida yangi qatorda yoziladi.">
            <TextArea value={prepText} onChange={setPrepText} rows={5} />
          </Field>

          <Field label="Qo‘shimcha izoh">
            <TextArea value={form.note} onChange={(v) => set('note', v)} rows={2} />
          </Field>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {test ? (
            <button
              onClick={() => {
                if (confirm(`${test.name} o‘chirilsinmi?`)) {
                  deleteLabTest(test.id);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
            >
              <Trash2 size={14} /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
            <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]"><Save size={14} /> Saqlash</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function LabCategoryEditor({
  open,
  category,
  onClose,
}: {
  open: boolean;
  category: LabCategory | null;
  onClose: () => void;
}) {
  const { data, saveLabCategory, deleteLabCategory } = useApp();
  const [form, setForm] = useState<LabCategory>(
    category ?? { id: '', name: '', uzHint: '' },
  );

  useEffect(() => {
    setForm(category ?? { id: '', name: '', uzHint: '' });
  }, [open, category]);

  const save = () => {
    if (!form.name.trim()) return alert('Kategoriya nomini kiriting.');
    saveLabCategory({
      ...form,
      name: form.name.trim(),
      uzHint: (form.uzHint ?? '').trim(),
      id: form.id || `lab-cat-${Date.now()}`,
    });
    onClose();
  };

  const testCount = category ? data.labTests.filter((t) => t.categoryId === category.id).length : 0;

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-lg">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">
          {category ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'}
        </h3>

        <div className="mt-4 space-y-3">
          <Field label="Kategoriya nomi (ruscha, praysdan)">
            <TextInput
              value={form.name}
              onChange={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="ОБЩИЙ АНАЛИЗ КРОВИ"
            />
          </Field>
          <Field label="Uzbekcha nom (filtr tugmasida ko‘rinadi)">
            <TextInput
              value={form.uzHint ?? ''}
              onChange={(v) => setForm((f) => ({ ...f, uzHint: v }))}
              placeholder="Umumiy qon tahlili"
            />
          </Field>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {category ? (
            <button
              onClick={() => {
                const msg = `“${category.name}” kategoriyasi va uning ${testCount} ta tahlili o‘chirilsinmi?`;
                if (confirm(msg)) {
                  deleteLabCategory(category.id);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
            >
              <Trash2 size={14} /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
            <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]">
              <Save size={14} /> Saqlash
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function SpecialtyEditor({
  open,
  specialty,
  onClose,
}: {
  open: boolean;
  specialty: Specialty | null;
  onClose: () => void;
}) {
  const { data, saveSpecialty, deleteSpecialty } = useApp();
  const [form, setForm] = useState<Specialty>(
    specialty ?? { id: '', name: '', short: '' },
  );

  useEffect(() => {
    setForm(specialty ?? { id: '', name: '', short: '' });
  }, [open, specialty]);

  const save = () => {
    if (!form.name.trim()) return alert('Kategoriya (yo‘nalish) nomini kiriting.');
    saveSpecialty({
      ...form,
      name: form.name.trim(),
      short: (form.short || form.name.trim().slice(0, 10)).trim(),
      id: form.id || `spec-${Date.now()}`,
    });
    onClose();
  };

  const doctorCount = specialty ? data.doctors.filter((d) => d.specialtyId === specialty.id).length : 0;

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-lg">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">
          {specialty ? 'Yo‘nalishni tahrirlash' : 'Yangi yo‘nalish (kategoriya)'}
        </h3>

        <div className="mt-4 space-y-3">
          <Field label="Nomi (Uzbekcha)">
            <TextInput
              value={form.name}
              onChange={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="Kardiologiya"
            />
          </Field>
          <Field label="Qisqartma (filtr tugmasida)" hint="Bo‘sh qolsa nomdan olinadi.">
            <TextInput
              value={form.short}
              onChange={(v) => setForm((f) => ({ ...f, short: v }))}
              placeholder="Kardio"
            />
          </Field>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {specialty ? (
            <button
              onClick={() => {
                const msg =
                  doctorCount > 0
                    ? `“${specialty.name}” yo‘nalishi o‘chiriladi. ${doctorCount} ta shifokor boshqa yo‘nalishga o‘tkaziladi. Davom etasizmi?`
                    : `“${specialty.name}” yo‘nalishi o‘chirilsinmi?`;
                if (confirm(msg)) {
                  deleteSpecialty(specialty.id);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
            >
              <Trash2 size={14} /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
            <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]">
              <Save size={14} /> Saqlash
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function WardEditor({ open, ward, onClose }: { open: boolean; ward: Ward | null; onClose: () => void }) {
  const { saveWard } = useApp();
  const [form, setForm] = useState<Ward | null>(ward);
  const [incText, setIncText] = useState('');
  const [excText, setExcText] = useState('');
  const [photosText, setPhotosText] = useState('');

  useEffect(() => {
    setForm(ward);
    setIncText(ward?.included.join('\n') ?? '');
    setExcText(ward?.excluded.join('\n') ?? '');
    setPhotosText(ward?.photos.join('\n') ?? '');
  }, [open, ward]);

  if (!form) return null;

  const save = () => {
    saveWard({
      ...form,
      included: incText.split('\n').map((s) => s.trim()).filter(Boolean),
      excluded: excText.split('\n').map((s) => s.trim()).filter(Boolean),
      photos: photosText.split('\n').map((s) => s.trim()).filter(Boolean),
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-2xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">{form.name} — tahrirlash</h3>

        <div className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Palata nomi">
              <TextInput value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
            </Field>
            <Field label="1 kecha-kunduz narxi (so‘m)">
              <NumberInput value={form.price} onChange={(v) => setForm({ ...form, price: v })} step={10000} />
            </Field>
          </div>
          <Field label="Qisqa tavsif">
            <TextInput value={form.tagline} onChange={(v) => setForm({ ...form, tagline: v })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Maydoni">
              <TextInput value={form.area} onChange={(v) => setForm({ ...form, area: v })} />
            </Field>
            <Field label="Sig‘imi">
              <TextInput value={form.capacity} onChange={(v) => setForm({ ...form, capacity: v })} />
            </Field>
          </div>

          <Field label="To‘lov ichiga kiradi" hint="Har bir band yangi qatorda.">
            <TextArea value={incText} onChange={setIncText} rows={5} />
          </Field>
          <Field label="To‘lov ichiga kirmaydi" hint="Har bir band yangi qatorda.">
            <TextArea value={excText} onChange={setExcText} rows={4} />
          </Field>
          <Field label="Foto galereya" hint="Har bir surat havolasi yangi qatorda (URL).">
            <TextArea value={photosText} onChange={setPhotosText} rows={3} />
          </Field>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
          <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]"><Save size={14} /> Saqlash</button>
        </div>
      </div>
    </Modal>
  );
}

const emptyVideo: InstagramVideo = {
  id: '',
  title: '',
  caption: '',
  thumbnail: '',
  instagramUrl: 'https://www.instagram.com/medikon_medcenter/',
};

export function VideoEditor({
  open,
  video,
  onClose,
}: {
  open: boolean;
  video: InstagramVideo | null;
  onClose: () => void;
}) {
  const { saveVideo, deleteVideo } = useApp();
  const [form, setForm] = useState<InstagramVideo>(video ?? { ...emptyVideo, id: `reel-${Date.now()}` });

  useEffect(() => {
    if (open) setForm(video ?? { ...emptyVideo, id: `reel-${Date.now()}` });
  }, [open, video]);

  const set = <K extends keyof InstagramVideo>(key: K, value: InstagramVideo[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = () => {
    if (!form.title.trim()) return alert('Video sarlavhasini kiriting.');
    saveVideo({ ...form, instagramUrl: form.instagramUrl.trim() || emptyVideo.instagramUrl });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-2xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">
          {video ? 'Videoni tahrirlash' : 'Yangi video qo‘shish'}
        </h3>

        <div className="mt-4 space-y-3">
          <ImageUpload
            label="Muqova surati (9:16)"
            value={form.thumbnail}
            onChange={(v) => set('thumbnail', v)}
            aspect="portrait"
            note="Vertikal surat eng yaxshi ko‘rinadi. Fayl yoki havola (URL) qo‘yish mumkin."
          />
          <Field label="Sarlavha">
            <TextInput
              value={form.title}
              onChange={(v) => set('title', v)}
              placeholder="Burun bitishi qachon jiddiy?"
            />
          </Field>
          <Field label="Qisqa izoh">
            <TextInput
              value={form.caption}
              onChange={(v) => set('caption', v)}
              placeholder="LOR shifokori 40 soniyada tushuntiradi"
            />
          </Field>
          <Field
            label="Instagram video havolasi"
            hint="Muayyan video havolasi. Bo‘sh qoldirilsa, klinika profiliga olib boradi."
          >
            <TextInput
              value={form.instagramUrl}
              onChange={(v) => set('instagramUrl', v)}
              placeholder="https://www.instagram.com/reel/…"
            />
          </Field>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {video ? (
            <button
              onClick={() => {
                if (confirm(`${video.title} o‘chirilsinmi?`)) {
                  deleteVideo(video.id);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
            >
              <Trash2 size={14} /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
            <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]">
              <Save size={14} /> Saqlash
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export const INFOGRAPHIC_TEMPLATES: { id: InfographicTemplate; label: string }[] = [
  { id: 'lab-prep', label: 'Tahlilga tayyorgarlik (chizma)' },
  { id: 'symptom-guide', label: 'Belgi → mutaxassis (chizma)' },
  { id: 'ward-compare', label: 'Lux / Super Lux taqqoslash (chizma)' },
  { id: 'image', label: 'O‘z rasmim (yuklangan surat)' },
];

const emptyInfographic: Infographic = {
  id: '',
  title: '',
  description: '',
  template: 'lab-prep',
  image: '',
};

export function InfographicEditor({
  open,
  item,
  onClose,
}: {
  open: boolean;
  item: Infographic | null;
  onClose: () => void;
}) {
  const { saveInfographic, deleteInfographic } = useApp();
  const [form, setForm] = useState<Infographic>(item ?? { ...emptyInfographic, id: `info-${Date.now()}` });

  useEffect(() => {
    if (open) setForm(item ?? { ...emptyInfographic, id: `info-${Date.now()}` });
  }, [open, item]);

  const set = <K extends keyof Infographic>(key: K, value: Infographic[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = () => {
    if (!form.title.trim()) return alert('Infografika sarlavhasini kiriting.');
    if (form.template === 'image' && !form.image) return alert('Rasm yuklang yoki chizma shablonini tanlang.');
    saveInfographic(form);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-2xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">
          {item ? 'Infografikani tahrirlash' : 'Yangi infografika qo‘shish'}
        </h3>

        <div className="mt-4 space-y-3">
          <Field label="Sarlavha">
            <TextInput
              value={form.title}
              onChange={(v) => set('title', v)}
              placeholder="Tahlilga tayyorgarlik: vaqt chizig‘i"
            />
          </Field>
          <Field label="Qisqa izoh">
            <TextArea value={form.description} onChange={(v) => set('description', v)} rows={3} />
          </Field>
          <Field label="Ko‘rinish (shablon)">
            <select
              value={form.template}
              onChange={(e) => set('template', e.target.value as InfographicTemplate)}
              className="field !py-2.5 !text-[15px]"
            >
              {INFOGRAPHIC_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </Field>
          {form.template === 'image' ? (
            <ImageUpload
              label="Infografika rasmi"
              value={form.image}
              onChange={(v) => set('image', v)}
              aspect="wide"
              note="Tayyor grafikani yuklang. 1.4 MB dan kichik bo‘lsin."
            />
          ) : (
            <div className="rounded-2xl border border-teal/20 bg-teal/5 px-3.5 py-3 text-[13px] leading-relaxed text-teal">
              Chizma shablon tanlandi — saytda tayyor SVG infografika ko‘rinadi.
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {item ? (
            <button
              onClick={() => {
                if (confirm(`${item.title} o‘chirilsinmi?`)) {
                  deleteInfographic(item.id);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] font-bold text-red-500"
            >
              <Trash2 size={14} /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
            <button onClick={save} className="btn-primary !py-2.5 !text-[13.5px]">
              <Save size={14} /> Saqlash
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function ClinicEditor({
  open,
  onClose,
  value,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  value: ClinicInfo;
  onSave: (patch: Partial<ClinicInfo>) => void;
}) {
  const [form, setForm] = useState<ClinicInfo>(value);

  useEffect(() => {
    if (open) setForm(value);
  }, [open, value]);

  const set = <K extends keyof ClinicInfo>(key: K, v: ClinicInfo[K]) => setForm((f) => ({ ...f, [key]: v }));

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-2xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <h3 className="pr-10 text-[17px] font-extrabold text-slate-900">Klinika ma’lumotlari</h3>

        <div className="mt-4 space-y-3">
          <ImageUpload label="Klinika logotipi" value={form.logo} onChange={(v) => set('logo', v)} aspect="wide" note="Bo‘sh qoldirilsa, standart SVG logo ko‘rinadi." />
          <Field label="Klinika nomi">
            <TextInput value={form.name} onChange={(v) => set('name', v)} />
          </Field>
          <Field label="Shior / tavsif">
            <TextArea value={form.tagline} onChange={(v) => set('tagline', v)} rows={2} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Qabulxona telefoni">
              <TextInput value={form.phone} onChange={(v) => set('phone', v)} />
            </Field>
            <Field label="Qo‘shimcha telefon">
              <TextInput value={form.phone2} onChange={(v) => set('phone2', v)} />
            </Field>
          </div>
          <Field label="Tez yordam raqami">
            <TextInput value={form.emergency} onChange={(v) => set('emergency', v)} />
          </Field>
          <Field label="Manzil">
            <TextInput value={form.address} onChange={(v) => set('address', v)} />
          </Field>
          <Field label="Mo‘ljal">
            <TextInput value={form.landmark} onChange={(v) => set('landmark', v)} />
          </Field>
          <Field label="Ish vaqti">
            <TextInput value={form.hours} onChange={(v) => set('hours', v)} />
          </Field>
          <Field label="Instagram profil havolasi" hint="Instagram bo‘limi tugmasi shu manzilga olib boradi.">
            <TextInput
              value={form.instagram}
              onChange={(v) => set('instagram', v)}
              placeholder="https://www.instagram.com/medikon_medcenter/"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Xarita koordinatalari">
              <TextInput value={form.mapCoords} onChange={(v) => set('mapCoords', v)} />
            </Field>
            <Field label="Yandex Maps havolasi">
              <TextInput value={form.mapUrl} onChange={(v) => set('mapUrl', v)} />
            </Field>
          </div>
          <Field label="Xarita widget (embed) havolasi">
            <TextInput value={form.mapEmbed} onChange={(v) => set('mapEmbed', v)} />
          </Field>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="btn-ghost !py-2.5 !text-[13.5px]">Bekor qilish</button>
          <button
            onClick={() => {
              onSave(form);
              onClose();
            }}
            className="btn-primary !py-2.5 !text-[13.5px]"
          >
            <Save size={14} /> Saqlash
          </button>
        </div>
      </div>
    </Modal>
  );
}
