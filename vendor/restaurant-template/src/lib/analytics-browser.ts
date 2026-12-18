import { analyticsEvents, contactEvent, measurementIdPattern, validAnalyticsEndpoint } from "./analytics";

const storageKey = "restaurant-analytics-session";
let active = false;
let lastPage = "";
let lastLanguage = "";
let session: Session | undefined;
type Channel = "organic" | "social" | "direct" | "referral";
type Session = { client: string; id: number; last: number; channel: Channel };

function removeAnalyticsCookies() {
  const paths = new Set(["/", ...location.pathname.split("/").map((_, i, parts) => parts.slice(0, i + 1).join("/") + "/")]);
  const parts = location.hostname.split(".");
  const domains = ["", ...parts.map((_, i) => parts.slice(i).join(".")).filter(host => host.includes("."))];
  for (const entry of document.cookie.split(";")) {
    const name=entry.trim().split("=")[0];
    if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
    for (const path of paths)
      for (const domain of domains)
        document.cookie = `${name}=; Max-Age=0; Path=${path}${domain ? "; Domain=" + domain : ""}; SameSite=Lax`;
  }
}
function source(): Channel {
  let hostname = "";
  try {
    const referrer = new URL(document.referrer);
    if (referrer.origin !== location.origin) hostname = referrer.hostname.toLowerCase();
  } catch { /* No external referrer. */ }
  if (!hostname) return "direct";
  if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(hostname)) return "organic";
  if (/(^|\.)(instagram\.com|facebook\.com|tiktok\.com|linkedin\.com|pinterest\.com|youtube\.com|x\.com|twitter\.com)$/.test(hostname)) return "social";
  return "referral";
}
function getSession(site: string) {
  const key = storageKey + ":" + site;
  if (!session) {
    try {
      const loaded = JSON.parse(localStorage.getItem(key) ?? "null");
      if (loaded && /^\d{1,10}\.\d{1,10}$/.test(loaded.client) && Number.isSafeInteger(loaded.id) &&
        Number.isSafeInteger(loaded.last) && ["organic","social","direct","referral"].includes(loaded.channel))
        session = loaded;
    } catch { /* Consent remains usable without local storage. */ }
  }
  const now = Date.now();
  if (!session || session.last > now || now-session.last > 30 * 60_000)
    session = { client: session?.client ?? [...crypto.getRandomValues(new Uint32Array(2))].join("."), id: Math.floor(now/1000), last: now, channel: source() };
  session.last = now;
  try { localStorage.setItem(key,JSON.stringify(session)); } catch { /* In-memory session. */ }
  return session;
}
function fields() {
  const { analyticsPage: page, analyticsId: site, analyticsEndpoint: endpoint } = document.documentElement.dataset;
  if (!page || !site || !measurementIdPattern.test(site) || !endpoint || !validAnalyticsEndpoint(endpoint)) return;
  if (!/^(inicio|carta|restaurante|reservas|blog|aviso-legal|privacidad|cookies|(?:pagina|articulo)\/[a-f0-9]{16})$/.test(page)) return;
  const language = document.documentElement.lang;
  if (!/^[a-z]{2}(?:-[a-z]{2})?$/.test(language)) return;
  return { page, site, endpoint, language };
}
function send(events: string[], context: NonNullable<ReturnType<typeof fields>>) {
  if (!active) return;
  const { page, site, endpoint, language } = context;
  const current = getSession(site);
  const agent = navigator.userAgent;
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(agent) ? "tablet" :
    /Mobile|iPhone|Android/i.test(agent) ? "mobile" : "desktop";
  void fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    keepalive: true,
    body: JSON.stringify({ site, page, language, events, client: current.client, session: current.id, channel: current.channel, device }),
  }).catch(() => undefined);
}
function pageView() {
  if (!active) return;
  const context = fields();
  if (!context) return;
  const page = context.language + ":" + context.page;
  if (page === lastPage) return;
  const events = ["page_view"];
  if (lastLanguage && lastLanguage !== context.language) events.push(analyticsEvents.language);
  if (context.page === "carta") events.push(analyticsEvents.menu);
  lastLanguage = context.language;
  lastPage = page;
  send(events,context);
}

export function applyAnalytics(consented: boolean) {
  active = consented && !!fields();
  if (!active) {
    const site = document.documentElement.dataset.analyticsId;
    if (site) {
      try { localStorage.removeItem(storageKey + ":" + site); } catch { /* No stored identity. */ }
    }
    removeAnalyticsCookies();
    session = undefined;
    lastPage = "";
    lastLanguage = "";
  } else pageView();
}
document.addEventListener("astro:page-load", pageView);
document.addEventListener("click", event => {
  if (!active || !(event.target instanceof Element) || event.defaultPrevented) return;
  const href = event.target.closest("a[href]")?.getAttribute("href");
  if (!href) return;
  const action = contactEvent(href, location.origin);
  const context = fields();
  if (action && context) send([action], context);
}, {capture:true});
