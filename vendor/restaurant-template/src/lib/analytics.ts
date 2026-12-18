export const analyticsEvents = {
  menu: "view_menu",
  whatsapp: "click_whatsapp",
  phone: "click_phone",
  directions: "click_directions",
  email: "click_email",
  language: "language_change",
} as const;

export const measurementIdPattern = /^G-[A-Z0-9]{6,20}$/;
const fixedRoutes = new Set(["inicio", "carta", "restaurante", "reservas", "blog", "aviso-legal", "privacidad", "cookies"]);

// Editorial slugs are not telemetry. Keep a stable opaque route for dynamic pages.
export async function analyticsPage(slug: string) {
  if (fixedRoutes.has(slug)) return slug;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(slug));
  const key = [...new Uint8Array(digest).slice(0, 8)].map(byte => byte.toString(16).padStart(2, "0")).join("");
  return (slug.startsWith("blog/") ? "articulo/" : "pagina/") + key;
}

export function contactEvent(href: string, origin: string) {
  let target: URL;
  try { target = new URL(href, origin); } catch { return; }
  if (target.protocol === "tel:") return analyticsEvents.phone;
  if (target.protocol === "mailto:") return analyticsEvents.email;
  if (target.protocol !== "https:") return;
  if (["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(target.hostname)) return analyticsEvents.whatsapp;
  if (["maps.google.com", "maps.app.goo.gl", "maps.apple.com"].includes(target.hostname) ||
    (["google.com", "www.google.com"].includes(target.hostname) && target.pathname.startsWith("/maps/")) ||
    (target.hostname === "goo.gl" && target.pathname.startsWith("/maps/"))) return analyticsEvents.directions;
}

export function validAnalyticsEndpoint(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /^[a-z0-9]+\.supabase\.co$/.test(url.hostname) &&
      url.pathname === "/functions/v1/analytics-collect" && !url.search && !url.hash &&
      !url.port && !url.username && !url.password;
  } catch { return false; }
}
