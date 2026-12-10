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

/** Uzbek label for each cloud status — used in the Admin Portal badge. */
export const CLOUD_STATUS_LABEL: Record<CloudStatus, string> = {
  checking: 'Bulut baza tekshirilmoqda…',
  connected: 'Supabase bulut bazasi ulangan',
  local: 'Mahalliy saqlash ishlayapti (bulut mavjud emas)',
  saving: 'Bulutga saqlanmoqda…',
  error: 'Bulut aloqasi vaqtincha uzildi',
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
  if (error || !data) return null;
  return data as ClinicStateRow;
}

/** Write the full shared state (data + synced admin PIN) to the cloud. */
export async function saveClinicState(
  data: Record<string, unknown>,
  adminPin: string,
): Promise<boolean> {
  const { error } = await supabase.from('clinic_state').upsert(
    {
      id: CLINIC_STATE_ID,
      data,
      admin_pin: adminPin,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  return !error;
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
