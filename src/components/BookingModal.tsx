import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MapPin,
  Phone,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { Modal } from './ui';
import { useApp, specialtyName } from '../context/AppContext';
import { useAccount } from '../context/AccountContext';
import { createAppointment, fetchBookedSlots } from '../lib/supabase';
import {
  UZ_MONTHS,
  UZ_WEEKDAYS,
  buildSlots,
  doctorWindow,
  formatDateUz,
  formatTime,
  formatUzPhone,
  fromDateKey,
  isPastDay,
  isPhoneComplete,
  isRestDay,
  monthGrid,
  toDateKey,
} from '../utils/schedule';

/**
 * Liquid Glass booking flow (Part 16).
 *
 * Doctor → real monthly calendar (rest days and past days blocked) →
 * 30-minute slots inside the doctor's working hours (taken slots = Band) →
 * pre-filled patient details → insert into public.appointments.
 */
export function BookingModal() {
  const { data } = useApp();
  const { bookingOpen, bookingDoctorId, closeBooking, user, profile, saveProfile, refreshAppointments } =
    useAccount();

  const [doctorId, setDoctorId] = useState('');
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [address, setAddress] = useState('');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [slotLoading, setSlotLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<null | { doctor: string; date: string; time: string }>(null);

  const doctor = useMemo(
    () => data.doctors.find((d) => d.id === doctorId) ?? null,
    [data.doctors, doctorId],
  );

  /** Reset the whole form each time the modal opens. */
  useEffect(() => {
    if (!bookingOpen) return;
    const preset =
      bookingDoctorId && data.doctors.some((d) => d.id === bookingDoctorId)
        ? bookingDoctorId
        : data.doctors[0]?.id ?? '';
    const now = new Date();
    setDoctorId(preset);
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDate(null);
    setSelectedSlot('');
    setPatientName(
      [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim() || '',
    );
    setPhone(profile?.phone ? formatUzPhone(profile.phone) : '+998 ');
    setAddress(profile?.address ?? '');
    setError('');
    setDone(null);
    setBookedSlots([]);
  }, [bookingOpen, bookingDoctorId, data.doctors, profile]);

  const loadBooked = useCallback(async (docId: string, date: string) => {
    if (!docId || !date) return;
    setSlotLoading(true);
    const rows = await fetchBookedSlots(docId, date);
    setBookedSlots(rows);
    setSlotLoading(false);
  }, []);

  useEffect(() => {
    if (!bookingOpen || !doctorId || !selectedDate) return;
    void loadBooked(doctorId, selectedDate);
  }, [bookingOpen, doctorId, selectedDate, loadBooked]);

  const slots = useMemo(() => (doctor ? buildSlots(doctor) : []), [doctor]);
  const window = doctor ? doctorWindow(doctor) : { start: 540, end: 1020 };

  /** Slots of today that already passed are not offered. */
  const passedToday = useMemo(() => {
    if (!selectedDate) return new Set<string>();
    const today = new Date();
    if (selectedDate !== toDateKey(today)) return new Set<string>();
    const nowMinutes = today.getHours() * 60 + today.getMinutes();
    return new Set(slots.filter((s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)) <= nowMinutes));
  }, [selectedDate, slots]);

  const monthCells = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor]);

  const monthCanGoBack = useMemo(() => {
    const now = new Date();
    return cursor.year > now.getFullYear() || (cursor.year === now.getFullYear() && cursor.month > now.getMonth());
  }, [cursor]);

  const shiftMonth = (delta: number) => {
    setCursor((c) => {
      const next = new Date(c.year, c.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
    setSelectedDate(null);
    setSelectedSlot('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor) return setError('Shifokorni tanlang.');
    if (!selectedDate) return setError('Kalendardan kunni tanlang.');
    if (!selectedSlot) return setError('Vaqt oralig‘ini tanlang.');
    if (patientName.trim().length < 3) return setError('Bemorning ismi va familiyasini kiriting.');
    if (!isPhoneComplete(phone)) return setError('Telefon raqamni to‘liq kiriting.');
    if (address.trim().length < 5) return setError('Manzilni kiriting.');

    setError('');
    setSubmitting(true);
    const result = await createAppointment({
      user_id: user?.id ?? null,
      user_email: user?.email ?? null,
      doctor_id: doctor.id,
      doctor_name: doctor.name,
      doctor_specialty: specialtyName(data.specialties, doctor.specialtyId),
      patient_name: patientName.trim(),
      patient_phone: phone.trim(),
      patient_address: address.trim(),
      appointment_date: selectedDate,
      appointment_time: selectedSlot,
      status: 'new',
      note: '',
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(`So‘rov saqlanmadi: ${result.error ?? 'qayta urinib ko‘ring.'}`);
      return;
    }

    // Keep the address for the next booking (profiles.address).
    if (address.trim() && address.trim() !== (profile?.address ?? '')) {
      void saveProfile({ address: address.trim() });
    }
    void refreshAppointments();
    setBookedSlots((prev) => [...prev, selectedSlot]);
    setDone({
      doctor: doctor.name,
      date: formatDateUz(selectedDate),
      time: selectedSlot,
    });
  };

  return (
    <Modal open={bookingOpen} onClose={closeBooking} maxWidth="max-w-2xl">
      <div className="max-h-[88vh] overflow-y-auto p-5 sm:p-7">
        <div className="pr-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal/25 bg-teal/5 px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider text-teal">
            <CalendarDays size={12} /> Qabulga yozilish
          </div>
          <h3 className="mt-2 text-[21px] font-extrabold leading-snug text-slate-900">
            {done ? 'So‘rov qabul qilindi' : 'Qulay kun va vaqtni tanlang'}
          </h3>
        </div>

        {done ? (
          <div className="mt-4">
            <div className="rounded-3xl border border-teal/25 bg-teal/5 p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-teal" />
                <div>
                  <div className="text-[15.5px] font-extrabold text-teal">
                    So‘rovingiz administratorga yuborildi
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">
                    {done.doctor} · {done.date}, soat {done.time}. Holat o‘zgarganda «Mening
                    profilim» bo‘limida ko‘rasiz.
                  </p>
                </div>
              </div>
              <dl className="mt-3 grid gap-2 border-t border-teal/20 pt-3 text-[13px] sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bemor</dt>
                  <dd className="font-semibold text-slate-700">{patientName}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Telefon</dt>
                  <dd className="num font-semibold text-slate-700">{phone}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Manzil</dt>
                  <dd className="font-semibold text-slate-700">{address}</dd>
                </div>
              </dl>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={closeBooking} className="btn-primary !py-2.5 !text-[14px]">
                Yopish
              </button>
              <a
                href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-teal/25 bg-teal/5 px-4 py-2.5 text-[13.5px] font-bold text-teal"
              >
                <Phone size={14} /> Qo‘ng‘iroq qilish
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            {/* 1. Doctor */}
            <div>
              <label className="label">1 · Shifokor tanlash</label>
              <div className="relative">
                <Stethoscope size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={doctorId}
                  onChange={(e) => {
                    setDoctorId(e.target.value);
                    setSelectedDate(null);
                    setSelectedSlot('');
                    setError('');
                  }}
                  className="field !py-3 !pl-10 !text-[14.5px]"
                >
                  {data.doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {specialtyName(data.specialties, d.specialtyId)}
                    </option>
                  ))}
                </select>
              </div>
              {doctor && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12.5px] font-semibold text-slate-500">
                  <span className="chip">
                    <Clock3 size={12} /> {formatTime(window.start)} – {formatTime(window.end)}
                  </span>
                  <span className="chip">{doctor.schedule}</span>
                  <span className="chip">{specialtyName(data.specialties, doctor.specialtyId)}</span>
                </div>
              )}
            </div>

            {/* 2. Calendar */}
            <div>
              <label className="label">2 · Kalendar</label>
              <div className="rounded-3xl border border-brand/10 bg-white/70 p-3 dark:border-white/10 dark:bg-white/5">
                <div className="mb-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    disabled={!monthCanGoBack}
                    aria-label="Oldingi oy"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-brand/10 bg-white text-brand disabled:opacity-30 dark:border-white/10 dark:bg-white/10 dark:text-[#8FB8EA]"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <div className="num text-[14.5px] font-extrabold text-slate-800">
                    {UZ_MONTHS[cursor.month]} {cursor.year}
                  </div>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Keyingi oy"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-brand/10 bg-white text-brand dark:border-white/10 dark:bg-white/10 dark:text-[#8FB8EA]"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {UZ_WEEKDAYS.map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {monthCells.map((date, i) => {
                    if (!date) return <div key={`empty-${i}`} />;
                    const key = toDateKey(date);
                    const past = isPastDay(date);
                    const rest = doctor ? isRestDay(doctor, date) : false;
                    const disabled = past || rest || !doctor;
                    const active = key === selectedDate;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedDate(key);
                          setSelectedSlot('');
                          setError('');
                        }}
                        title={rest ? 'Dam olish kuni' : past ? 'O‘tgan kun' : undefined}
                        className={`num relative flex h-10 items-center justify-center rounded-xl border text-[13.5px] font-bold transition ${
                          active
                            ? 'border-brand bg-brand text-white shadow-[0_6px_16px_rgba(0,66,154,0.28)]'
                            : disabled
                              ? 'border-transparent bg-slate-500/[0.06] text-slate-300 dark:bg-white/5 dark:text-slate-600'
                              : 'border-brand/10 bg-white text-slate-700 hover:border-brand/35 hover:text-brand dark:border-white/10 dark:bg-white/10 dark:text-slate-200'
                        }`}
                      >
                        {date.getDate()}
                        {rest && !past && (
                          <span className="absolute bottom-1 h-1 w-1 rounded-full bg-slate-300" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-brand" /> Tanlangan kun
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-slate-300" /> Dam olish kuni
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-teal" /> Bo‘sh vaqt
                  </span>
                </div>
              </div>
              {selectedDate && doctor && isRestDay(doctor, fromDateKey(selectedDate)) && (
                <div className="mt-1.5 text-[12.5px] font-semibold text-amber-600">
                  Bu kunda shifokor dam oladi. Boshqa kunni tanlang.
                </div>
              )}
            </div>

            {/* 3. Slots */}
            <div>
              <label className="label">3 · Vaqt oralig‘i</label>
              {!selectedDate ? (
                <div className="rounded-2xl border border-dashed border-brand/15 px-3 py-4 text-center text-[13px] text-slate-500">
                  Avval kalendardan kunni tanlang — vaqtlar shifokorning ish soatlari bo‘yicha
                  ko‘rsatiladi.
                </div>
              ) : slotLoading ? (
                <div className="flex items-center gap-2 rounded-2xl border border-brand/10 bg-white/60 px-3 py-3 text-[13px] text-slate-500">
                  <Loader2 size={14} className="animate-spin" /> Band vaqtlar tekshirilmoqda…
                </div>
              ) : slots.length === 0 ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-[13px] font-semibold text-amber-600">
                  Bu shifokor uchun ish soatlari kiritilmagan. Administrator bilan bog‘laning.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const taken = bookedSlots.includes(slot);
                    const passed = passedToday.has(slot);
                    const active = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={taken || passed}
                        onClick={() => {
                          setSelectedSlot(slot);
                          setError('');
                        }}
                        className={`num rounded-xl border px-2 py-2 text-[13px] font-bold transition ${
                          active
                            ? 'border-teal bg-teal text-white shadow-[0_6px_16px_rgba(0,156,119,0.28)]'
                            : taken || passed
                              ? 'cursor-not-allowed border-transparent bg-slate-500/[0.06] text-slate-300 line-through dark:bg-white/5 dark:text-slate-600'
                              : 'border-brand/10 bg-white text-slate-700 hover:border-teal/45 hover:text-teal dark:border-white/10 dark:bg-white/10 dark:text-slate-200'
                        }`}
                      >
                        {slot}
                        {taken && <span className="ml-1 text-[10px] font-bold uppercase">Band</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Patient data */}
            <div>
              <label className="label">4 · Bemor ma’lumotlari</label>
              <div className="space-y-2.5">
                <div className="relative">
                  <UserRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={patientName}
                    onChange={(e) => {
                      setPatientName(e.target.value);
                      setError('');
                    }}
                    className="field !pl-10"
                    placeholder="Bemorning ismi va familiyasi"
                  />
                </div>
                <div className="relative">
                  <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={phone}
                    onChange={(e) => {
                      setPhone(formatUzPhone(e.target.value));
                      setError('');
                    }}
                    className="field num !pl-10"
                    inputMode="tel"
                    placeholder="+998 90 123 45 67"
                  />
                </div>
                <div className="relative">
                  <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      setError('');
                    }}
                    className="field !pl-10"
                    placeholder="Manzil: tuman, ko‘cha, uy"
                  />
                </div>
                <div className="text-[12px] text-slate-400">
                  Keyingi safar ism, telefon va manzil avtomatik to‘ldiriladi.
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2.5 text-[12.5px] font-semibold text-red-500">
                <AlertCircle size={14} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              {submitting ? 'Yuborilmoqda…' : 'Qabulga yozilish'}
            </button>
            <div className="text-center text-[12px] text-slate-400">
              So‘rov yuborilgach administrator tasdiqlaydi va holat profilingizda yangilanadi.
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
