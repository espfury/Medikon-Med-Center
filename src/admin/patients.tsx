import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Inbox,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Stethoscope,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react';
import { GlassCard } from '../components/ui';
import {
  APPOINTMENT_STATUS_LABEL,
  deleteAppointment,
  fetchAllAppointments,
  fetchAllProfiles,
  supabase,
  updateAppointmentStatus,
  type AppointmentRow,
  type AppointmentStatus,
  type ProfileRow,
} from '../lib/supabase';
import { formatDateUz } from '../utils/schedule';

const STATUS_LIST: AppointmentStatus[] = ['new', 'confirmed', 'done', 'cancelled'];

const STATUS_COLOR: Record<AppointmentStatus, string> = {
  new: '#00429A',
  confirmed: '#009C77',
  done: '#475569',
  cancelled: '#EF4444',
};

function statusOf(value: string | null): AppointmentStatus {
  return value === 'confirmed' || value === 'done' || value === 'cancelled' ? value : 'new';
}

/**
 * Live appointment feed shared by the Admin tab badge and the “So‘rovlar”
 * section: one initial read, Realtime events, and a 15 s poll as backup.
 */
export function useAdminAppointments() {
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const rows = await fetchAllAppointments();
      setAppointments(rows);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'So‘rovlarni yuklab bo‘lmadi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    const channel = supabase
      .channel('medikon-admin-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => {
        void reload();
      })
      .subscribe();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void reload();
    }, 15000);
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [reload]);

  return { appointments, loading, error, reload };
}

/** “So‘rovlar” — every appointment request with status control + delete. */
export function RequestsTab({ feed }: { feed: ReturnType<typeof useAdminAppointments> }) {
  const { appointments, loading, error, reload } = feed;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [filter, setFilter] = useState<AppointmentStatus | 'all'>('all');

  const newCount = appointments.filter((a) => statusOf(a.status) === 'new').length;
  const visible = filter === 'all' ? appointments : appointments.filter((a) => statusOf(a.status) === filter);

  const changeStatus = async (id: string, status: AppointmentStatus) => {
    setBusyId(id);
    setActionError('');
    const result = await updateAppointmentStatus(id, status);
    setBusyId(null);
    if (!result.ok) setActionError(`Holatni o‘zgartirib bo‘lmadi: ${result.error ?? 'qayta urinib ko‘ring.'}`);
    else void reload();
  };

  const remove = async (row: AppointmentRow) => {
    if (!confirm(`${row.patient_name ?? 'So‘rov'} so‘rovi o‘chirilsinmi?`)) return;
    setBusyId(row.id);
    setActionError('');
    const result = await deleteAppointment(row.id);
    setBusyId(null);
    if (!result.ok) setActionError(`O‘chirib bo‘lmadi: ${result.error ?? 'qayta urinib ko‘ring.'}`);
    else void reload();
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-brand/5 px-3 py-1.5 text-[12.5px] font-bold text-brand">
          <Inbox size={13} /> Jami: <span className="num">{appointments.length}</span> ta
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/25 bg-teal/5 px-3 py-1.5 text-[12.5px] font-bold text-teal">
          <span className="live-dot live-dot-breathe bg-teal text-teal" /> Yangi:{' '}
          <span className="num">{newCount}</span> ta
        </span>
        <button
          onClick={() => void reload()}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-white/70 px-3 py-1.5 text-[12.5px] font-bold text-brand"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Yangilash
        </button>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilter('all')}
            className={`rounded-full border px-2.5 py-1 text-[12px] font-bold ${
              filter === 'all' ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-500'
            }`}
          >
            Barchasi
          </button>
          {STATUS_LIST.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-full border px-2.5 py-1 text-[12px] font-bold ${
                filter === s ? 'border-brand bg-brand text-white' : 'border-brand/10 bg-white/70 text-slate-500'
              }`}
            >
              {APPOINTMENT_STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {(error || actionError) && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-500">
          {actionError || `So‘rovlarni yuklab bo‘lmadi: ${error}`}
        </div>
      )}

      {loading && appointments.length === 0 ? (
        <GlassCard className="flex items-center gap-2 p-6 text-[13.5px] text-slate-500">
          <Loader2 size={15} className="animate-spin" /> So‘rovlar yuklanmoqda…
        </GlassCard>
      ) : visible.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <Inbox size={26} className="mx-auto text-slate-300" />
          <div className="mt-2 text-[15px] font-bold text-slate-700">Hozircha so‘rov yo‘q</div>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Bemor «Qabulga yozilish» tugmasi orqali yozilsa, so‘rov shu yerda ko‘rinadi.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-2">
          {visible.map((r) => {
            const status = statusOf(r.status);
            return (
              <GlassCard key={r.id} className="p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-[15px] font-extrabold text-slate-900">
                        {r.patient_name ?? 'Bemor'}
                      </div>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                        style={{ background: STATUS_COLOR[status] }}
                      >
                        {APPOINTMENT_STATUS_LABEL[status]}
                      </span>
                    </div>
                    <div className="mt-1 grid gap-1 text-[12.5px] text-slate-500 sm:grid-cols-2">
                      <span className="flex items-center gap-1.5">
                        <Phone size={12} className="shrink-0 text-teal" />
                        <span className="num">{r.patient_phone ?? '—'}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Mail size={12} className="shrink-0 text-brand" />
                        <span className="truncate">{r.user_email ?? '—'}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Stethoscope size={12} className="shrink-0 text-brand" />
                        <span className="truncate">
                          {r.doctor_name ?? '—'}
                          {r.doctor_specialty ? ` · ${r.doctor_specialty}` : ''}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={12} className="shrink-0 text-teal" />
                        <span className="num">
                          {formatDateUz(r.appointment_date)} · {r.appointment_time ?? '—'}
                        </span>
                      </span>
                      {r.patient_address && (
                        <span className="flex items-start gap-1.5 sm:col-span-2">
                          <MapPin size={12} className="mt-0.5 shrink-0 text-slate-400" />
                          <span>{r.patient_address}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => void remove(r)}
                    disabled={busyId === r.id}
                    className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-400 disabled:opacity-50"
                    aria-label="O‘chirish"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-brand/10 pt-2">
                  {STATUS_LIST.map((s) => (
                    <button
                      key={s}
                      onClick={() => void changeStatus(r.id, s)}
                      disabled={busyId === r.id}
                      className={`rounded-full border px-2.5 py-1 text-[12px] font-bold transition disabled:opacity-50 ${
                        status === s
                          ? 'border-brand bg-brand text-white'
                          : 'border-brand/10 bg-white/70 text-slate-500'
                      }`}
                    >
                      {APPOINTMENT_STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** “Foydalanuvchilar” — registered patients + their appointment history. */
export function UsersTab() {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const reload = useCallback(async () => {
    try {
      const [rows, appts] = await Promise.all([
        fetchAllProfiles(),
        fetchAllAppointments().catch(() => [] as AppointmentRow[]),
      ]);
      setProfiles(rows);
      setAppointments(appts);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Foydalanuvchilarni yuklab bo‘lmadi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    const channel = supabase
      .channel('medikon-admin-profiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        void reload();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => {
        void reload();
      })
      .subscribe();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void reload();
    }, 20000);
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [reload]);

  const byUser = useMemo(() => {
    const map = new Map<string, AppointmentRow[]>();
    appointments.forEach((a) => {
      const key = a.user_id ?? a.user_email ?? '—';
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    });
    return map;
  }, [appointments]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) =>
      [p.first_name, p.last_name, p.email, p.phone, p.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [profiles, query]);

  return (
    <div>
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <GlassCard className="p-4">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-teal">
            <Users size={12} /> Ro‘yxatdan o‘tgan
          </div>
          <div className="num mt-1 text-[30px] font-extrabold leading-none text-slate-900">
            {profiles.length}
          </div>
          <div className="mt-1 text-[12px] text-slate-500">Jami ro‘yxatdan o‘tgan foydalanuvchilar</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-brand">
            <CalendarDays size={12} /> Qabul so‘rovlari
          </div>
          <div className="num mt-1 text-[30px] font-extrabold leading-none text-slate-900">
            {appointments.length}
          </div>
          <div className="mt-1 text-[12px] text-slate-500">Barcha yozilishlar</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-brand">
            <Inbox size={12} /> Yangi
          </div>
          <div className="num mt-1 text-[30px] font-extrabold leading-none text-teal">
            {appointments.filter((a) => statusOf(a.status) === 'new').length}
          </div>
          <div className="mt-1 text-[12px] text-slate-500">Tasdiqlanmagan so‘rovlar</div>
        </GlassCard>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ism, Gmail, telefon bo‘yicha qidirish…"
          className="field !py-2 !text-[14px] sm:max-w-xs"
        />
        <button
          onClick={() => void reload()}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-white/70 px-3 py-1.5 text-[12.5px] font-bold text-brand"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Yangilash
        </button>
      </div>

      {error && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-500">
          Foydalanuvchilarni yuklab bo‘lmadi: {error}
        </div>
      )}

      {loading && profiles.length === 0 ? (
        <GlassCard className="flex items-center gap-2 p-6 text-[13.5px] text-slate-500">
          <Loader2 size={15} className="animate-spin" /> Yuklanmoqda…
        </GlassCard>
      ) : visible.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <UserRound size={26} className="mx-auto text-slate-300" />
          <div className="mt-2 text-[15px] font-bold text-slate-700">Hozircha foydalanuvchi yo‘q</div>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Bemor Google orqali ro‘yxatdan o‘tgach, shu yerda paydo bo‘ladi.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-2">
          {visible.map((p) => {
            const history = byUser.get(p.id) ?? [];
            const fullName = [p.first_name, p.last_name].filter(Boolean).join(' ').trim() || 'Ismsiz';
            const initials = fullName
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join('')
              .toUpperCase();
            return (
              <GlassCard key={p.id} className="p-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-[13px] font-extrabold text-brand">
                    {initials || 'M'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-extrabold text-slate-900">{fullName}</div>
                    <div className="mt-1 grid gap-1 text-[12.5px] text-slate-500 sm:grid-cols-2">
                      <span className="flex items-center gap-1.5">
                        <Mail size={12} className="shrink-0 text-brand" />
                        <span className="truncate">{p.email ?? '—'}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Phone size={12} className="shrink-0 text-teal" />
                        <span className="num">{p.phone || '—'}</span>
                      </span>
                      <span className="flex items-start gap-1.5 sm:col-span-2">
                        <MapPin size={12} className="mt-0.5 shrink-0 text-slate-400" />
                        <span>{p.address || 'Manzil kiritilmagan'}</span>
                      </span>
                      <span className="flex items-center gap-1.5 sm:col-span-2">
                        <CalendarDays size={12} className="shrink-0 text-brand" />
                        <span>
                          Ro‘yxatdan o‘tgan sana:{' '}
                          <span className="num font-semibold text-slate-700">
                            {p.created_at ? formatDateUz(p.created_at.slice(0, 10)) : '—'}
                          </span>
                        </span>
                      </span>
                    </div>

                    <div className="mt-2 rounded-2xl border border-brand/10 bg-white/60 px-2.5 py-2 dark:border-white/10 dark:bg-white/5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Qaysi shifokorlarga va qachon yozilgan
                      </div>
                      {history.length === 0 ? (
                        <div className="mt-1 text-[12.5px] text-slate-500">Hozircha yozilmagan.</div>
                      ) : (
                        <ul className="mt-1 space-y-1">
                          {history.map((a) => {
                            const status = statusOf(a.status);
                            return (
                              <li key={a.id} className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                                <Stethoscope size={11} className="text-brand" />
                                <span className="font-semibold text-slate-700">
                                  {a.doctor_name ?? 'Shifokor'}
                                </span>
                                <span className="num text-slate-500">
                                  {formatDateUz(a.appointment_date)} · {a.appointment_time ?? '—'}
                                </span>
                                <span
                                  className="rounded-full px-1.5 py-0.5 text-[10.5px] font-bold text-white"
                                  style={{ background: STATUS_COLOR[status] }}
                                >
                                  {APPOINTMENT_STATUS_LABEL[status]}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
