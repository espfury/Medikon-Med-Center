/** Default body source: the raw .glb that the v2fun.ai gallery page hosts.
 *  The share page itself cannot be read by a browser (no CORS headers), but
 *  this asset URL sends `access-control-allow-origin: *`, so GLTFLoader can
 *  fetch it directly. */
export const DEFAULT_BODY_MODEL_URL =
  'https://asset.v2fun.ai/models/426eb2f5-d7aa-4e6d-b60c-d30f177986f1.glb';

/** Older saves pointed at the share page, which never loaded. */
export const LEGACY_BODY_MODEL_URLS = [
  'https://v2fun.ai/gallery/discover/2130906959402078209?workId=2130906959469187074&share=1',
];

/** Swaps a legacy share-page link for the working direct .glb address. */
export function migrateBodyLink(url: string | undefined): string {
  const value = (url ?? '').trim();
  if (!value) return DEFAULT_BODY_MODEL_URL;
  return LEGACY_BODY_MODEL_URLS.includes(value) ? DEFAULT_BODY_MODEL_URL : value;
}

/** Special value that asks for the built-in anatomical figure. */
export const PROCEDURAL_MODEL = 'none';

export type BodySourceKind = 'direct' | 'share' | 'procedural' | 'invalid';

export function isDirectModelUrl(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  if (value.startsWith('data:model/') || value.startsWith('blob:')) return true;
  const path = value.split(/[?#]/)[0].toLowerCase();
  return path.endsWith('.glb') || path.endsWith('.gltf');
}

/** Classifies a configured link so the viewer knows how to load it safely. */
export function bodySourceKind(url: string | undefined): BodySourceKind {
  const value = (url ?? '').trim();
  if (!value || value === PROCEDURAL_MODEL) return 'procedural';
  if (isDirectModelUrl(value)) return 'direct';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return 'invalid';
    return 'share';
  } catch {
    return 'invalid';
  }
}

export type BodySourceStatus = {
  kind: BodySourceKind;
  tone: 'ok' | 'warn' | 'idle' | 'error';
  text: string;
  /** True when the link is a gallery share page, not a raw mesh file. */
  shareable: boolean;
};

export function bodySourceStatus(url: string | undefined, failed: boolean): BodySourceStatus {
  const kind = bodySourceKind(url);
  if (kind === 'direct' && failed) {
    return {
      kind,
      tone: 'error',
      text: 'Havoladan model yuklanmadi — anatomik 3D model faollashdi.',
      shareable: false,
    };
  }
  if (kind === 'direct') {
    return {
      kind,
      tone: 'ok',
      text: 'Manba: to‘g‘ridan-to‘g‘ri 3D fayl. Model avtomatik o‘lchanadi va markazga joylashadi.',
      shareable: false,
    };
  }
  if (kind === 'share') {
    return {
      kind,
      tone: 'warn',
      text: 'Galereya sahifasi brauzerda 3D faylni bermaydi. Manba sifatida .glb havolasini kiriting — hozir anatomik 3D model ko‘rsatilmoqda.',
      shareable: true,
    };
  }
  if (kind === 'invalid') {
    return {
      kind,
      tone: 'error',
      text: 'Havola noto‘g‘ri — anatomik 3D model faollashdi.',
      shareable: false,
    };
  }
  return {
    kind,
    tone: 'idle',
    text: 'Manba tanlanmagan — anatomik 3D model faollashdi.',
    shareable: false,
  };
}
