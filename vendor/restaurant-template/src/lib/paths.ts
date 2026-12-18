/** Rutas internas y recursos locales bajo la base configurada en Astro. */
export function pathFor(path: string, configuredBase = import.meta.env?.BASE_URL || '/'): string {
  const base = configuredBase.replace(/\/$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}

export function localizedPath(path: string, context: unknown) {
  const values = context as { locale?: string; localizedPaths?: Set<string> };
  if (!values.locale || values.locale === 'es' || !path.startsWith('/') || path.startsWith('//')) return pathFor(path);
  const local = '/' + path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '') + '/';
  if (!values.localizedPaths?.has(local === '//' ? '/' : local)) return pathFor(path);
  return pathFor('/' + values.locale + path);
}

/** Resolve links against the routes generated from the same published snapshot. */
export function editorialHref(href: string, context: unknown, site?: URL): string | undefined {
  const values = context as { locale?: string; localizedPaths?: Set<string>; primaryPaths?: Set<string> };
  let target = href;
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
  if (!href.startsWith('/')) {
    if (!site || !URL.canParse(href)) return href;
    const url = new URL(href);
    if (url.origin !== site.origin || (base && !url.pathname.startsWith(base + '/'))) return href;
    target = url.pathname.slice(base.length) + url.search + url.hash;
  }
  if (target.startsWith('//')) return undefined;
  const path = '/' + target.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '') + '/';
  const route = path === '//' ? '/' : path;
  const localePrefix = /^\/(?:es|en|de|fr|it|pt)(?=\/|$)/.exec(route)?.[0];
  const logical = localePrefix ? route.slice(localePrefix.length) || '/' : route;
  if (/\.[a-z0-9]+$/i.test(logical.replace(/\/$/, ''))) return pathFor(target);
  if (values.localizedPaths && !values.localizedPaths.has(logical) && !values.primaryPaths?.has(logical)) return undefined;
  return localePrefix ? pathFor(target) : localizedPath(target, context);
}
