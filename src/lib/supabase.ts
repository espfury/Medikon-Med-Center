import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase client — Medikon Med Center cloud sync.
 *
 * Defaults are the pre-configured project values, so the app connects
 * immediately on localhost and on Vercel with no manual setup.
 * `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` env vars still override
 * them when present (e.g. a future staging project).
 */
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://htyuntanpedltbwulbna.supabase.co';

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_vDpyfORTVHdPDvC1vkRJxw_TqvZO_Hh';

export const SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Public media bucket for Admin-uploaded images (logo, photos, thumbnails). */
export const MEDIA_BUCKET = 'medikon-media';

/** Shared state row: public.clinic_state with id = 'main'. */
export const CLINIC_STATE_ID = 'main';

/** Last Supabase write error message (English, technical) for diagnostics. */
export let lastCloudError: string | null = null;

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Part 16: Google sign-in must survive a page reload / OAuth redirect.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'medikon:auth:v1',
  },
});

export interface ClinicStateRow {
  id: string;
  data: Record<string, unknown>;
  admin_pin: string | null;
  updated_at: string | null;
}

export type CloudStatus = 'checking' | 'connected' | 'local' | 'saving' | 'error';

/** Uzbek label for each cloud status — used in the Admin Portal badge/header. */
export const CLOUD_STATUS_LABEL: Record<CloudStatus, string> = {
  checking: 'Bulut baza tekshirilmoqda…',
  connected: "Supabase'ga saqlandi ✓",
  local: 'Mahalliy saqlash ishlayapti (bulut mavjud emas)',
  saving: 'Bulutga saqlanmoqda…',
  error: "Supabase'ga saqlanmadi — qayta urinib ko‘ring",
};

let statusListeners = new Set<(s: CloudStatus) => void>();
let currentStatus: CloudStatus = 'checking';

export function getCloudStatus(): CloudStatus {
  return currentStatus;
}

export function setCloudStatus(status: CloudStatus) {
  if (status === currentStatus) return;
  currentStatus = status;
  statusListeners.forEach((fn) => fn(status));
}

export function subscribeCloudStatus(fn: (s: CloudStatus) => void): () => void {
  statusListeners.add(fn);
  fn(currentStatus);
  return () => {
    statusListeners.delete(fn);
  };
}

/** Fetch the shared row. Returns null when the row/table is unreachable. */
export async function fetchClinicState(): Promise<ClinicStateRow | null> {
  const { data, error } = await supabase
    .from('clinic_state')
    .select('id, data, admin_pin, updated_at')
    .eq('id', CLINIC_STATE_ID)
    .maybeSingle();
  if (error || !data) {
    if (error) lastCloudError = error.message;
    return null;
  }
  lastCloudError = null;
  return data as ClinicStateRow;
}

/**
 * Write the exact next state to Supabase (upsert on id = 'main').
 *
 * Part 14: callers MUST pass the freshly computed nextState object — never
 * stale React state read back from a hook. Returns { ok, error } so the
 * Admin Portal can show the exact Uzbek error when Supabase rejects a
 * write instead of failing silently.
 */
export async function saveClinicStateToSupabase(
  nextState: Record<string, unknown>,
  currentPin: string,
): Promise<{ ok: boolean; error: string | null }> {
  const { data, error } = await supabase
    .from('clinic_state')
    .upsert(
      {
        id: CLINIC_STATE_ID,
        data: nextState,
        admin_pin: currentPin,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('id, data, updated_at');
  if (error) {
    lastCloudError = error.message;
    return { ok: false, error: error.message };
  }
  // Success only when the database sends the saved row back to us.
  const saved = (Array.isArray(data) ? data[0] : data) as
    | { data?: Record<string, unknown>; updated_at?: string }
    | null;
  if (!saved || !saved.data || Object.keys(saved.data).length === 0) {
    lastCloudError = 'Supabase yozuvni tasdiqlamadi (bo‘sh javob).';
    return { ok: false, error: lastCloudError };
  }
  lastCloudError = null;
  return { ok: true, error: null };
}

/** Back-compat boolean wrapper (used for the first-run seed). */
export async function saveClinicState(
  data: Record<string, unknown>,
  adminPin: string,
): Promise<boolean> {
  const result = await saveClinicStateToSupabase(data, adminPin);
  return result.ok;
}

/* ----------------------------------------------------------------
   Part 16 — patients (public.profiles) and appointments
-----------------------------------------------------------------*/

/** One registered patient (public.profiles row). */
export interface ProfileRow {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  address: string | null;
  profile_completed: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/** One appointment request (public.appointments row). */
export interface AppointmentRow {
  id: string;
  user_id: string | null;
  user_email: string | null;
  doctor_id: string | null;
  doctor_name: string | null;
  doctor_specialty: string | null;
  patient_name: string | null;
  patient_phone: string | null;
  patient_address: string | null;
  appointment_date: string | null;
  appointment_time: string | null;
  status: AppointmentStatus | null;
  note: string | null;
  created_at: string | null;
}

export type AppointmentStatus = 'new' | 'confirmed' | 'done' | 'cancelled';

/** Uzbek label for each appointment status badge. */
export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  new: 'Yangi',
  confirmed: 'Tasdiqlangan',
  done: 'Bajarilgan',
  cancelled: 'Bekor qilingan',
};

const PROFILE_COLUMNS =
  'id, email, first_name, last_name, phone, address, profile_completed, created_at';

const APPOINTMENT_COLUMNS =
  'id, user_id, user_email, doctor_id, doctor_name, doctor_specialty, patient_name, patient_phone, patient_address, appointment_date, appointment_time, status, note, created_at';

/** Reads the signed-in patient's profile row. Null when the row is absent. */
export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ProfileRow | null) ?? null;
}

/** Creates or updates the profile row of the signed-in patient. */
export async function upsertProfile(
  patch: Partial<ProfileRow> & { id: string },
): Promise<{ ok: boolean; error: string | null; profile: ProfileRow | null }> {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ ...patch, updated_at: new Date().toISOString() }, { onConflict: 'id' })
    .select(PROFILE_COLUMNS);
  if (error) return { ok: false, error: error.message, profile: null };
  const row = (Array.isArray(data) ? data[0] : data) as ProfileRow | null;
  if (!row) return { ok: false, error: 'Supabase yozuvni tasdiqlamadi.', profile: null };
  return { ok: true, error: null, profile: row };
}

/** Every registered patient — Admin Portal “Foydalanuvchilar” tab. */
export async function fetchAllProfiles(): Promise<ProfileRow[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: false, nullsFirst: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ProfileRow[];
}

/** Appointments of one patient (by user id, or by Gmail when id is empty). */
export async function fetchMyAppointments(
  userId: string,
  email: string | null,
): Promise<AppointmentRow[]> {
  const filter = email ? `user_id.eq.${userId},user_email.eq.${email}` : `user_id.eq.${userId}`;
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_COLUMNS)
    .or(filter)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AppointmentRow[];
}

/** Every appointment — Admin Portal “So‘rovlar” tab. */
export async function fetchAllAppointments(): Promise<AppointmentRow[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AppointmentRow[];
}

/** Time slots already taken for one doctor on one day (double-booking guard). */
export async function fetchBookedSlots(
  doctorId: string,
  date: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('appointment_time, status')
    .eq('doctor_id', doctorId)
    .eq('appointment_date', date);
  if (error) return [];
  return (data ?? [])
    .filter((row) => (row.status as string) !== 'cancelled')
    .map((row) => String(row.appointment_time ?? ''))
    .filter(Boolean);
}

/** Inserts one appointment request for the signed-in patient. */
export async function createAppointment(
  row: Omit<AppointmentRow, 'id' | 'created_at'>,
): Promise<{ ok: boolean; error: string | null }> {
  const { error } = await supabase.from('appointments').insert(row);
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}

/** Admin: change the status badge of one appointment. */
export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<{ ok: boolean; error: string | null }> {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}

/** Admin: delete one appointment. */
export async function deleteAppointment(id: string): Promise<{ ok: boolean; error: string | null }> {
  const { error } = await supabase.from('appointments').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}

/**
 * Upload an image file to the `medikon-media` public bucket and return its
 * permanent public HTTPS URL. Throws when the bucket is unreachable so the
 * caller can fall back to local base64 storage.
 */
export async function uploadMediaImage(file: File, folder = 'uploads'): Promise<string> {
  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const path = `${folder}/${Date.now()}-${safeName || 'image.png'}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
