import { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { Modal } from './ui';
import { useAccount } from '../context/AccountContext';

/** Official four-colour Google “G” — the OAuth button brand mark. */
export function GoogleMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/**
 * Login / registration gate for booking.
 * A clean Liquid Glass card with one prominent Google button.
 */
export function AuthModal() {
  const { authOpen, closeAuth, signInWithGoogle } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Google orqali kirishda xatolik yuz berdi.');
      setBusy(false);
    }
  };

  return (
    <Modal open={authOpen} onClose={closeAuth} maxWidth="max-w-md">
      <div className="p-6 sm:p-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
          <ShieldCheck size={22} />
        </div>
        <h3 className="mt-4 pr-8 text-[21px] font-extrabold leading-snug text-slate-900">
          Qabulga yozilish uchun kirish kerak
        </h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-slate-500">
          Shifokor qabuliga yozilish uchun Google hisobingiz bilan kiring. Ma’lumotlaringiz
          shifokor ismi bilan bog‘lanadi va profilingizda saqlanadi.
        </p>

        <ul className="mt-4 space-y-2">
          {[
            'Qabul so‘rovingizni bir joyda kuzatib borasiz',
            'Keyingi qabulda ism va telefon avtomatik to‘ldiriladi',
            'So‘rov holati o‘zgarganda darhol ko‘rasiz',
          ].map((line) => (
            <li key={line} className="flex items-start gap-2 text-[13.5px] text-slate-600">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-teal" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => void start()}
          disabled={busy}
          className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-brand/15 bg-white px-5 py-3.5 text-[15px] font-bold text-slate-800 shadow-[0_8px_24px_rgba(0,66,154,0.10)] transition hover:bg-brand/5 active:scale-[0.99] disabled:opacity-60 dark:border-white/15 dark:bg-white/10 dark:text-white"
        >
          {busy ? <Loader2 size={17} className="animate-spin" /> : <GoogleMark size={18} />}
          {busy ? 'Google sahifasiga o‘tilmoqda…' : 'Google orqali kirish (Kirish / Ro‘yxatdan o‘tish)'}
        </button>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-500">
            {error}
          </div>
        )}

        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-brand/10 bg-brand/[0.03] px-3 py-2.5 text-[12.5px] leading-relaxed text-slate-500">
          <CalendarCheck2 size={14} className="mt-0.5 shrink-0 text-brand" />
          <span>
            Hisobingiz yo‘q bo‘lsa, xuddi shu tugma bilan bir zumda ro‘yxatdan o‘tasiz — alohida
            parol kerak emas.
          </span>
        </div>
      </div>
    </Modal>
  );
}
