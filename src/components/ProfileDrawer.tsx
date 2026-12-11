import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarPlus,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useAccount } from '../context/AccountContext';
import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from '../lib/supabase';
import { formatDateUz, formatUzPhone, isPhoneComplete } from '../utils/schedule';
import { toast } from '../context/AppContext';

const STATUS_STYLE: Record<AppointmentStatus, { color: string; bg: string; border: string }> = {
  new: { color: '#00429A', bg: 'rgba(0,66,154,0.08)', border: 'rgba(0,66,154,0.25)' },
  confirmed: { color: '#009C77', bg: 'rgba(0,156,119,0.10)', border: 'rgba(0,156,119,0.28)' },
  done: { color: '#475569', bg: 'rgba(71,85,105,0.10)', border: 'rgba(71,85,105,0.22)' },
  cancelled: { color: '#EF4444', bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.28)' },
};

function statusOf(value: string | null): AppointmentStatus {
  return value === 'confirmed' || value === 'done' || value === 'cancelled' ? value : 'new';
}

/**
 * “Mening profilim” — patient cabinet drawer.
 * Personal data + live appointment list with Uzbek status badges + sign out.
 */
export function ProfileDrawer() {
  const {
    profileOpen,
    closeProfile,
    user,
    profile,
    appointments,
    appointmentsLoading,
    saveProfile,
    signOut,
    openBooking,
    displayName,
    initials,
  } = useAccount();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profileOpen) return;
    setFirstName(profile?.first_name ?? '');
    setLastName(profile?.last_name ?? '');
    setPhone(profile?.phone ? formatUzPhone(profile.phone) : '+998 ');
    setAddress(profile?.address ?? '');
    setError('');
  }, [profileOpen, profile]);

  useEffect(() => {
    if (!profileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [profileOpen]);

  const save = async () => {
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError('Ism va familiyani to‘liq kiriting.');
      return;
    }
    if (!isPhoneComplete(phone)) {
      setError('Telefon raqamni to‘liq kiriting.');
      return;
    }
    setError('');
    setBusy(true);
    const result = await saveProfile({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      profile_completed: true,
    });
    setBusy(false);
    if (!result.ok) setError(`Saqlanmadi: ${result.error ?? 'qayta urinib ko‘ring.'}`);
    else toast('Profil ma’lumotlari saqlandi ✓');
  };

  return (
    <AnimatePresence>
      {profileOpen && (
        <motion.div
          className="fixed inset-0 z-[85] flex justify-end bg-[#04162e]/30 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeProfile}
        >
          <motion.aside
            className="glass-strong flex h-full w-full max-w-md flex-col overflow-y-auto rounded-l-[28px] sm:rounded-l-[32px]"
            initial={{ x: 60, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-brand/10 bg-white/85 px-5 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#0C1526]/90">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-[15px] font-extrabold text-white">
                  {initials}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-extrabold text-slate-900">{displayName}</div>
                  <div className="truncate text-[12px] text-slate-500">{user?.email ?? '—'}</div>
                </div>
              </div>
              <button
                onClick={closeProfile}
                aria-label="Yopish"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand/10 bg-white/80 text-slate-500 dark:border-white/10 dark:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Personal data */}
              <section>
                <div className="mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-teal">
                  <UserRound size={13} /> Shaxsiy ma’lumotlar
                </div>
                <div className="space-y-2.5 rounded-3xl border border-brand/10 bg-white/70 p-3.5 dark:border-white/10 dark:bg-white/5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label !text-[11px]">Ism</label>
                      <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="field !py-2 !text-[14px]" />
                    </div>
                    <div>
                      <label className="label !text-[11px]">Familiya</label>
                      <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="field !py-2 !text-[14px]" />
                    </div>
                  </div>

                  <div>
                    <label className="label !text-[11px] flex items-center gap-1">
                      <Mail size={11} /> Google Gmail manzili
                    </label>
                    <div className="field num flex items-center gap-2 !bg-slate-500/[0.06] !py-2 !text-[13.5px] text-slate-500 dark:!bg-white/5">
                      <span className="truncate">{user?.email ?? '—'}</span>
                      <span className="ml-auto shrink-0 rounded-full bg-teal/10 px-2 py-0.5 text-[10.5px] font-bold uppercase text-teal">
                        O‘zgartirilmaydi
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="label !text-[11px] flex items-center gap-1">
                      <Phone size={11} /> Telefon raqam
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                      className="field num !py-2 !text-[14px]"
                      inputMode="tel"
                    />
                  </div>

                  <div>
                    <label className="label !text-[11px] flex items-center gap-1">
                      <MapPin size={11} /> Manzil
                    </label>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Tuman, ko‘cha, uy"
                      className="field !py-2 !text-[14px]"
                    />
                  </div>

                  {error && <div className="text-[12px] font-semibold text-red-500">{error}</div>}

                  <button
                    onClick={() => void save()}
                    disabled={busy}
                    className="btn-primary w-full !py-2.5 !text-[14px] disabled:opacity-60"
                  >
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    {busy ? 'Saqlanmoqda…' : 'Saqlash'}
                  </button>
                </div>
              </section>

              {/* Appointments */}
              <section>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-brand">
                    <CheckCircle2 size={13} /> Mening qabul so‘rovlarim
                  </div>
                  <span className="num rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
                    {appointments.length} ta
                  </span>
                </div>

                {appointmentsLoading && appointments.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-brand/10 bg-white/60 px-3 py-3 text-[13px] text-slate-500">
                    <Loader2 size={14} className="animate-spin" /> Yuklanmoqda…
                  </div>
                ) : appointments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-brand/15 px-3 py-4 text-center text-[13px] text-slate-500">
                    Hozircha so‘rov yo‘q. «Yangi qabul» tugmasi bilan yoziling.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {appointments.map((a) => {
                      const status = statusOf(a.status);
                      const meta = STATUS_STYLE[status];
                      return (
                        <li
                          key={a.id}
                          className="rounded-2xl border border-brand/10 bg-white/70 p-3 dark:border-white/10 dark:bg-white/5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-[14px] font-extrabold text-slate-900">
                                {a.doctor_name ?? 'Shifokor'}
                              </div>
                              <div className="truncate text-[12px] font-semibold text-brand">
                                {a.doctor_specialty ?? 'Mutaxassis'}
                              </div>
                            </div>
                            <span
                              className="shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold"
                              style={{ color: meta.color, background: meta.bg, borderColor: meta.border }}
                            >
                              {APPOINTMENT_STATUS_LABEL[status]}
                            </span>
                          </div>
                          <div className="num mt-1.5 text-[12.5px] font-semibold text-slate-600">
                            {formatDateUz(a.appointment_date)} · {a.appointment_time ?? '—'}
                          </div>
                          <div className="mt-1 text-[12px] text-slate-500">Bemor: {a.patient_name ?? '—'}</div>
                          {a.patient_address && (
                            <div className="mt-0.5 text-[12px] text-slate-500">Manzil: {a.patient_address}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <div className="flex flex-col gap-2 border-t border-brand/10 pt-3 dark:border-white/10">
                <button
                  onClick={() => {
                    closeProfile();
                    openBooking();
                  }}
                  className="btn-teal w-full !py-2.5 !text-[14px]"
                >
                  <CalendarPlus size={15} /> Yangi qabulga yozilish
                </button>
                <button
                  onClick={() => void signOut()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3 py-2.5 text-[13.5px] font-bold text-red-500"
                >
                  <LogOut size={14} /> Chiqish
                </button>
                <div className="flex items-center justify-center gap-1.5 pt-1 text-[11.5px] text-slate-400">
                  <ShieldCheck size={12} /> Ma’lumotlar Supabase bulutida xavfsiz saqlanadi
                </div>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
