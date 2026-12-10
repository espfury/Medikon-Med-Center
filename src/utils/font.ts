/**
 * Runtime loader for the clinic's own .ttf font.
 * The file can come from /public/fonts/custom-font.ttf or from an
 * admin upload (base64 data URL). Both paths use the FontFace API and
 * the "MedikonCustomFont" family that src/index.css declares, so every
 * component picks the face up at once.
 */
const STORAGE_KEY = 'medikon:font:v1';
const FAMILY = 'MedikonCustomFont';
const BUNDLED_URL = '/fonts/custom-font.ttf';
const MAX_UPLOAD_BYTES = 1_400_000;

let applied: string | null = null;

export async function applyCustomFont(src: string): Promise<void> {
  if (applied === src) return;
  const face = new FontFace(FAMILY, `url(${src})`, { weight: '100 900', display: 'swap' });
  await face.load();
  document.fonts.add(face);
  applied = src;
}

/** True for TrueType, OpenType, WOFF and WOFF2 headers. Guards against a
 *  server that answers a missing file with an HTML page. */
function looksLikeFont(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const tag = new DataView(buffer).getUint32(0);
  return (
    tag === 0x00010000 || // TrueType
    tag === 0x74727565 || // 'true'
    tag === 0x4f54544f || // 'OTTO'
    tag === 0x774f4646 || // 'wOFF'
    tag === 0x774f4632 // 'wOF2'
  );
}

async function loadBundledFont(): Promise<void> {
  try {
    const response = await fetch(BUNDLED_URL);
    if (!response.ok) return;
    const buffer = await response.arrayBuffer();
    if (!looksLikeFont(buffer)) return;
    const url = URL.createObjectURL(new Blob([buffer], { type: 'font/ttf' }));
    await applyCustomFont(url);
  } catch {
    /* No bundled file — the fallback stack stays. */
  }
}

export function loadSavedFont(): void {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      void applyCustomFont(saved).catch(() => undefined);
      return;
    }
  } catch {
    /* storage blocked */
  }
  void loadBundledFont();
}

export function saveCustomFont(dataUrl: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, dataUrl);
  } catch {
    /* storage full — the font still applies for this session */
  }
}

export function clearCustomFont(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  applied = null;
}

export function readFontFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) {
      reject(new Error('Faqat .ttf, .otf yoki .woff fayl yuklash mumkin.'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error('Fayl hajmi 1.4 MB dan kichik bo‘lsin.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi.'));
    reader.readAsDataURL(file);
  });
}
