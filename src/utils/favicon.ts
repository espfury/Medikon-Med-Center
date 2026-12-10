/** Keeps the browser tab icon and title in sync with the clinic logo. */

const BASE_TITLE = 'Medikon Med Center';

/** Browser tab title per route, always keeping "Medikon Med Center" visible. */
const ROUTE_TITLES: Record<string, string> = {
  '/': `${BASE_TITLE} — Xususiy klinika`,
  '/shifokorlar': `Shifokorlar — ${BASE_TITLE}`,
  '/laboratoriya': `Laboratoriya — ${BASE_TITLE}`,
  '/statsionar': `Statsionar — ${BASE_TITLE}`,
  '/admin': `Admin portal — ${BASE_TITLE}`,
};

export function titleForRoute(pathname: string): string {
  return ROUTE_TITLES[pathname] ?? `${BASE_TITLE} — Xususiy klinika`;
}

function upsertLink(rel: string, attrs: Record<string, string>): HTMLLinkElement {
  // index.html declares two rel="icon" links (32x32 and 16x16); update
  // every match so a new Admin Portal logo replaces all of them.
  const existing = document.head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`);
  let link: HTMLLinkElement;
  if (existing.length) {
    existing.forEach((el) => {
      const keepSizes = el.getAttribute('sizes');
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      if (keepSizes) el.setAttribute('sizes', keepSizes);
    });
    link = existing[0];
  } else {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    for (const [key, value] of Object.entries(attrs)) link.setAttribute(key, value);
    document.head.appendChild(link);
  }
  return link;
}

/** The stock rectangular logo file is replaced by the crisp square favicon
 *  for the tab; any Admin Portal upload (URL or data URL) is used as-is. */
export function resolveTabLogo(logo: string): string {
  const clean = logo.trim();
  if (!clean || clean === '/medikon-logo.png') return '/favicon-32x32.png';
  return clean;
}

export interface FaviconInput {
  /** Clinic logo URL (may be a data URL from the Admin Portal). */
  logo: string;
  /** Current route path, for the tab title. */
  pathname?: string;
  /** Force a cache-busting suffix (e.g. when only the data URL changes). */
  bust?: string;
}

export function syncBrandTab({ logo, pathname, bust }: FaviconInput): void {
  // Title ---------------------------------------------------------------
  document.title = titleForRoute(pathname ?? (window.location.pathname || '/'));

  const src = logo.trim();
  if (!src) return;
  const bustPart = bust ?? String(src.length);
  const href = src.startsWith('data:') || /^https?:\/\//i.test(src) || src.startsWith('/')
    ? src
    : `/${src}`;
  const withBust = src.startsWith('data:') || href.includes('?') ? href : `${href}?v=${encodeURIComponent(bustPart)}`;

  // Tab icons -----------------------------------------------------------
  upsertLink('icon', { type: 'image/png', sizes: '32x32', href: withBust });
  // Keep one fallback icon link without sizes so older browsers still resolve.
  upsertLink('shortcut icon', { type: 'image/png', href: withBust });

  // Apple touch icon ----------------------------------------------------
  upsertLink('apple-touch-icon', { sizes: '180x180', href: withBust });

  // Manifest theme follows the brand blue; background stays white.
  const themeMeta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', '#00429A');
}
