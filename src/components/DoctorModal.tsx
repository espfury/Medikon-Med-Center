import { CalendarClock, CalendarPlus, GraduationCap, Phone, ShieldCheck, Wallet } from 'lucide-react';
import { useApp, formatSom, specialtyName } from '../context/AppContext';
import type { Doctor } from '../types';
import { DoctorAvatar, Modal, StatusPill } from './ui';
import { buildSlots, formatTime, doctorWindow, UZ_WEEKDAY_LONG, doctorWorkDays } from '../utils/schedule';

/**
 * Doctor details. “Qabulga so‘rov qoldirish” is replaced by the smart
 * calendar booking modal (Part 16); unauthenticated visitors are asked to
 * sign in with Google first.
 */
export function DoctorModal({
  doctor,
  onClose,
  onBook,
}: {
  doctor: Doctor | null;
  onClose: () => void;
  onBook: (doctorId: string) => void;
}) {
  const { data } = useApp();
  const window = doctor ? doctorWindow(doctor) : { start: 540, end: 1020 };
  const slots = doctor ? buildSlots(doctor).length : 0;
  const workDays = doctor ? doctorWorkDays(doctor) : [];

  return (
    <Modal open={!!doctor} onClose={onClose}>
      {doctor && (
        <div className="max-h-[86vh] overflow-y-auto p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <DoctorAvatar photo={doctor.photo} name={doctor.name} size={72} />
            <div className="min-w-0 pr-10">
              <h3 className="text-[19px] font-extrabold leading-snug text-slate-900">{doctor.name}</h3>
              <div className="mt-0.5 text-[14px] font-semibold text-brand">
                {specialtyName(data.specialties, doctor.specialtyId)} · {doctor.experience} yillik tajriba
              </div>
              <div className="mt-2"><StatusPill status={doctor.status} size="md" /></div>
            </div>
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{doctor.bio}</p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div className="rounded-2xl border border-brand/10 bg-white/70 p-3 dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-400">
                <CalendarClock size={12} /> Ish jadvali
              </div>
              <div className="mt-1 text-[15px] font-semibold text-slate-800">{doctor.schedule}</div>
              <div className="num text-[13.5px] text-slate-500">
                {formatTime(window.start)} – {formatTime(window.end)} · {slots} ta vaqt oralig‘i
              </div>
            </div>
            <div className="rounded-2xl border border-teal/20 bg-teal/5 p-3">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-teal">
                <Wallet size={12} /> Konsultatsiya narxi
              </div>
              <div className="num mt-1 text-[17px] font-extrabold text-slate-900">{formatSom(doctor.price)}</div>
              <div className="text-[12.5px] text-slate-500">Birlamchi qabul</div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {UZ_WEEKDAY_LONG.map((day, index) => (
              <span
                key={day}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold ${
                  workDays.includes(index)
                    ? 'border-teal/25 bg-teal/5 text-teal'
                    : 'border-brand/10 bg-slate-500/[0.06] text-slate-400 dark:border-white/10 dark:bg-white/5'
                }`}
              >
                {day}
              </span>
            ))}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-brand/10 bg-white/60 p-3 text-[13.5px] text-slate-500 dark:border-white/10 dark:bg-white/5">
            <GraduationCap size={15} className="mt-0.5 shrink-0 text-brand" />
            <span>{doctor.education}</span>
          </div>

          <div className="mt-5 rounded-3xl border border-brand/10 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="text-[15px] font-extrabold text-slate-900">Qabulga yozilish</div>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
              Kalendardan kun va vaqtni tanlang. Bo‘sh vaqtlar shifokorning ish soatlari bo‘yicha
              ko‘rsatiladi, band vaqtlar «Band» deb belgilanadi.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={() => onBook(doctor.id)} className="btn-primary !py-2.5 !text-[15px]">
                <CalendarPlus size={16} /> Qabulga yozilish
              </button>
              <a
                href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-teal/25 bg-teal/5 px-4 py-2.5 text-[13.5px] font-bold text-teal"
              >
                <Phone size={14} /> Qo‘ng‘iroq qilish
              </a>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-slate-400">
              <ShieldCheck size={12} /> Kirish Google hisobi orqali — parol saqlanmaydi
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
