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
  auth: { persistSession: false, autoRefreshToken: false },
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
