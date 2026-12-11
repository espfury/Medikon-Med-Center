import { useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Upload } from 'lucide-react';
import { Toggle } from '../components/ui';
import { uploadMediaImage } from '../lib/supabase';

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <div className="mt-1 text-[12px] text-slate-400">{hint}</div>}
    </div>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="field num !py-2.5 !text-[15px]"
    />
  );
}

export function NumberInput({
  value,
  onChange,
  step = 1,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
}) {
  return (
    <input
      type="number"
      step={step}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => onChange(Number(e.target.value))}
      className="field num !py-2.5 !text-[15px]"
    />
  );
}

/**
 * Price in so'm. An empty field means “price on request” (null) —
 * the public catalog then shows “Narxni aniqlang”.
 */
export function PriceInput({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  return (
    <input
      type="number"
      min={0}
      step={1000}
      value={value ?? ''}
      placeholder="Bo‘sh = Kelishiladi"
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      className="field num !py-2.5 !text-[15px]"
    />
  );
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  hint,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <>
      <textarea
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        className="field !text-[15px]"
      />
      {hint && <div className="mt-1 text-[12px] text-slate-400">{hint}</div>}
    </>
  );
}

export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-brand/10 bg-white/70 px-3 py-2.5">
      <span className="text-[14px] font-semibold text-slate-700">{label}</span>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

/**
 * Image upload: local file → Supabase Storage `medikon-media` public URL
 * (graceful fallback: base64 data URL, max 1.4 MB, when the cloud bucket
 * is unreachable) or an external URL pasted by the admin.
 */
export function ImageUpload({
  label,
  value,
  onChange,
  aspect = 'square',
  note,
  fit = 'cover',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  aspect?: 'square' | 'wide' | 'portrait';
  note?: string;
  fit?: 'cover' | 'contain';
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [noteMsg, setNoteMsg] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setNoteMsg('');
    try {
      const url = await uploadMediaImage(file);
      onChange(url);
      setNoteMsg('Rasm bulutga yuklandi va barcha qurilmalarga sinxronlanadi.');
    } catch {
      // Graceful fallback: keep the image working locally as base64.
      if (file.size > 1_400_000) {
        setNoteMsg('Bulutga yuklab bo‘lmadi va fayl hajmi juda katta. Kichikroq rasm tanlang.');
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          onChange(String(reader.result));
          setNoteMsg('Bulut vaqtincha mavjud emas — rasm ushbu qurilmada saqlandi.');
        };
        reader.readAsDataURL(file);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2.5">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-brand/10 bg-surface ${
            aspect === 'square' ? 'h-16 w-16' : aspect === 'portrait' ? 'h-24 w-[54px]' : 'h-16 w-28'
          }`}
        >
          {value ? (
            <img src={value} alt={label} className={`h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`} />
          ) : (
            <ImagePlus size={18} className="text-slate-300" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand/15 bg-white px-2.5 py-1.5 text-[12.5px] font-bold text-brand"
          >
            {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
            {uploading ? 'Bulutga yuklanmoqda…' : 'Fayl yuklash'}
          </button>
          <div className="relative">
            <Link2 size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={value.startsWith('data:') ? '' : value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="yoki rasm havolasi (URL)"
              className="w-full rounded-xl border border-brand/10 bg-white/80 py-1.5 pl-7 pr-2 text-[12.5px] outline-none focus:border-brand/40"
            />
          </div>
        </div>
      </div>
      {noteMsg && <div className="mt-1 text-[12px] font-semibold text-teal">{noteMsg}</div>}
      {value.startsWith('data:') && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="mt-1 text-[12px] font-semibold text-red-500 hover:underline"
        >
          Yuklangan rasmni olib tashlash
        </button>
      )}
      {note && <div className="mt-1 text-[12px] text-slate-400">{note}</div>}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
