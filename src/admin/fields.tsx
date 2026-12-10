import { useRef } from 'react';
import { ImagePlus, Link2, Upload } from 'lucide-react';
import { Toggle } from '../components/ui';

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

/** Image upload: local file → base64 (max 1.4 MB) or external URL. */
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

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1_400_000) {
      alert('Fayl hajmi juda katta. Iltimos, 1.4 MB dan kichik rasm tanlang.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.readAsDataURL(file);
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
            <Upload size={12} /> Fayl yuklash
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
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}
