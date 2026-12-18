const genericIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="#172c30"/><path d="M7.5 8v5a4 4 0 0 0 8 0V8m-4 0v16m12 0V8c-3 1-4.5 3.8-4.5 8.5h4.5" fill="none" stroke="#fff9ee" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"/></svg>';
const fallback = { href: 'data:image/svg+xml,' + encodeURIComponent(genericIcon), type: 'image/svg+xml' };

export function restaurantLogoUrl(asset: string | undefined, width: number) {
  if (!asset) return undefined;
  try {
    const url = new URL(asset);
    if (
      url.origin !== 'https://cdn.sanity.io' ||
      url.username || url.password ||
      !/^\/images\/[a-z0-9]+\/[a-z0-9_-]+\/[a-z0-9]+-\d+x\d+\.(?:png|webp|jpe?g)$/.test(url.pathname)
    ) return undefined;
    url.search = new URLSearchParams({ w: String(width), h: String(width), fit: 'max', fm: 'png' }).toString();
    url.hash = '';
    return url.href;
  } catch {
    return undefined;
  }
}

const socialWidth = 1200;
const socialHeight = 630;

export function logoSocialImage(asset?: {url: string; alt: string} | null) {
  const logo = restaurantLogoUrl(asset?.url, 360);
  if (!logo) return undefined;
  const url = new URL(logo);
  // Sanity pads to the requested raster canvas without enlarging small marks or cropping.
  url.search = new URLSearchParams({
    w: String(socialWidth), h: String(socialHeight), fit: 'fillmax', bg: 'fffaf3', fm: 'png',
  }).toString();
  return { url: url.href, alt: asset?.alt, width: socialWidth, height: socialHeight, type: 'image/png' };
}

async function generate(asset: string, fetchImage: typeof fetch) {
  try {
    const response = await fetchImage(asset, { signal: AbortSignal.timeout(3000), redirect: 'error' });
    if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/png' || !response.body)
      return fallback;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > 96 * 1024) return fallback;
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => undefined);
    }
    const png = Buffer.concat(chunks);
    if (!png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return fallback;
    return { href: 'data:image/png;base64,' + png.toString('base64'), type: 'image/png' };
  } catch {
    return fallback;
  }
}

// Each static build resolves a single miniature per unique Sanity image.
const favicons = new Map<string, ReturnType<typeof generate>>();
export function restaurantFavicon(asset?: string, fetchImage: typeof fetch = fetch) {
  const logo = restaurantLogoUrl(asset, 64);
  if (!logo) return Promise.resolve(fallback);
  if (fetchImage !== fetch) return generate(logo, fetchImage);
  let favicon = favicons.get(logo);
  if (!favicon) {
    favicon = generate(logo, fetchImage);
    favicons.set(logo, favicon);
  }
  return favicon;
}
