import { useState } from 'react';
import { CalendarClock, CheckCircle2, GraduationCap, Phone, Wallet } from 'lucide-react';
import { useApp, formatSom, specialtyName } from '../context/AppContext';
import type { Doctor } from '../types';
import { DoctorAvatar, Modal, StatusPill } from './ui';

export function DoctorModal({ doctor, onClose }: { doctor: Doctor | null; onClose: () => void }) {
  const { data, addRequest } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [time, setTime] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    onClose();
    setTimeout(() => {
      setName('');
      setPhone('+998 ');
      setTime('');
      setSent(false);
      setError('');
    }, 200);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor) return;
    if (name.trim().length < 3) return setError('Ism va familiyani to‘liq yozing.');
    if (phone.replace(/\D/g, '').length < 12) return setError('Telefon raqamni to‘liq kiriting.');
    if (!time) return setError('Qulay vaqtni tanlang.');
    setError('');
    addRequest({
      doctorId: doctor.id,
      doctorName: doctor.name,
      patientName: name.trim(),
      phone: phone.trim(),
      preferredTime: time,
    });
    setSent(true);
  };

  return (
    <Modal open={!!doctor} onClose={close}>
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
            <div className="rounded-2xl border border-brand/10 bg-white/70 p-3">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-400">
                <CalendarClock size={12} /> Ish jadvali
              </div>
              <div className="mt-1 text-[15px] font-semibold text-slate-800">{doctor.schedule}</div>
              <div className="num text-[13.5px] text-slate-500">{doctor.hours}</div>
            </div>
            <div className="rounded-2xl border border-teal/20 bg-teal/5 p-3">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-teal">
                <Wallet size={12} /> Konsultatsiya narxi
              </div>
              <div className="num mt-1 text-[17px] font-extrabold text-slate-900">{formatSom(doctor.price)}</div>
              <div className="text-[12.5px] text-slate-500">Birlamchi qabul</div>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-brand/10 bg-white/60 p-3 text-[13.5px] text-slate-500">
            <GraduationCap size={15} className="mt-0.5 shrink-0 text-brand" />
            <span>{doctor.education}</span>
          </div>

          <div className="mt-5 rounded-3xl border border-brand/10 bg-white/80 p-4">
            <div className="text-[15px] font-extrabold text-slate-900">Qabulga so‘rov qoldirish</div>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Administrator siz bilan tez orada bog‘lanadi.
            </p>

            {sent ? (
              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-teal/25 bg-teal/5 p-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-teal" />
                <div>
                  <div className="text-[15px] font-bold text-teal">So‘rov qabul qilindi</div>
                  <div className="mt-0.5 text-[13.5px] text-slate-600">
                    {name}, {doctor.name} qabuliga so‘rovingiz saqlandi. Telefon: {phone}.
                  </div>
                  <button onClick={close} className="mt-2 text-[13.5px] font-bold text-brand hover:underline">
                    Yopish
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-3 space-y-2.5">
                <div>
                  <label className="label">Ism va familiya</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder="Masalan: Ali Valiyev" />
                </div>
                <div>
                  <label className="label">Telefon</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="field num" inputMode="tel" />
                </div>
                <div>
                  <label className="label">Qulay vaqt</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['Bugun 09:00', 'Bugun 12:00', 'Bugun 15:00', 'Bugun 18:00', 'Ertaga 09:00', 'Ertaga 12:00'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setTime(t);
                          setError('');
                        }}
                        className={`rounded-xl border px-2 py-2 text-[12.5px] font-semibold transition ${
                          time === t
                            ? 'border-teal bg-teal text-white'
                            : 'border-brand/10 bg-white/70 text-slate-600 hover:border-teal/40'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                {error && <div className="text-[12.5px] font-semibold text-red-500">{error}</div>}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button type="submit" className="btn-primary !py-2.5 !text-[15px]">
                    So‘rov yuborish
                  </button>
                  <a
                    href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-teal/25 bg-teal/5 px-4 py-2.5 text-[13.5px] font-bold text-teal"
                  >
                    <Phone size={14} /> Qo‘ng‘iroq qilish
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
