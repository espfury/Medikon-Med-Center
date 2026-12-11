import { useEffect, useState } from 'react';
import { Loader2, UserRoundCheck } from 'lucide-react';
import { Modal } from './ui';
import { useAccount } from '../context/AccountContext';
import { formatUzPhone, isPhoneComplete } from '../utils/schedule';

/**
 * Mandatory first-time profile completion (profile_completed === false).
 * Ism, Familiya, Telefon → one row in public.profiles.
 */
export function OnboardingModal() {
  const { needsOnboarding, user, saveProfile } = useAccount();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /** Google usually sends the name in the account metadata: use it once. */
  useEffect(() => {
    if (!needsOnboarding) return;
    const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
    const given = typeof meta.given_name === 'string' ? meta.given_name : '';
    const family = typeof meta.family_name === 'string' ? meta.family_name : '';
    const full = typeof meta.full_name === 'string' ? meta.full_name : '';
    setFirstName((prev) => prev || given || (full ? full.split(' ')[0] : ''));
    setLastName((prev) => prev || family || (full ? full.split(' ').slice(1).join(' ') : ''));
  }, [needsOnboarding, user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (firstName.trim().length < 2) return setError('Ismingizni kiriting.');
    if (lastName.trim().length < 2) return setError('Familiyangizni kiriting.');
    if (!isPhoneComplete(phone)) return setError('Telefon raqamni to‘liq kiriting: +998 90 123 45 67.');
    setError('');
    setBusy(true);
    const result = await saveProfile({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: phone.trim(),
      profile_completed: true,
    });
    setBusy(false);
    if (!result.ok) {
      setError(`Saqlanmadi: ${result.error ?? 'qayta urinib ko‘ring.'}`);
    }
  };

  return (
    <Modal open={needsOnboarding} onClose={() => undefined} maxWidth="max-w-md">
      <div className="p-6 sm:p-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal text-white">
          <UserRoundCheck size={22} />
        </div>
        <h3 className="mt-4 text-[21px] font-extrabold leading-snug text-slate-900">
          Profilingizni to‘ldiring
        </h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-slate-500">
          Qabulga yozilish uchun ism, familiya va telefon raqam kerak. Bu ma’lumot faqat
          administratorga ko‘rinadi.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label className="label">Ism</label>
            <input
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                setError('');
              }}
              className="field"
              placeholder="Akbar"
              autoFocus
            />
          </div>
          <div>
            <label className="label">Familiya</label>
            <input
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                setError('');
              }}
              className="field"
              placeholder="Bekchanov"
            />
          </div>
          <div>
            <label className="label">Telefon raqam</label>
            <input
              value={phone}
              onChange={(e) => {
                setPhone(formatUzPhone(e.target.value));
                setError('');
              }}
              className="field num"
              inputMode="tel"
              placeholder="+998 90 123 45 67"
            />
          </div>

          <div className="rounded-2xl border border-brand/10 bg-brand/[0.03] px-3 py-2 text-[12.5px] text-slate-500">
            Gmail: <span className="font-semibold text-slate-700">{user?.email ?? '—'}</span>
          </div>

          {error && <div className="text-[12.5px] font-semibold text-red-500">{error}</div>}

          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <UserRoundCheck size={16} />}
            {busy ? 'Saqlanmoqda…' : 'Saqlash va davom etish'}
          </button>
        </form>
      </div>
    </Modal>
  );
}
