export const categoryIndex = 'categorias';
export const fullMenu = 'toda-la-carta';

export function categoryAnchor(category: { _id: string; name: string }) {
  const title = category.name.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
  // The immutable ID preserves shared links when the editable heading is renamed.
  return `${title || 'categoria'}--${category._id}`;
}

export const menuHash = (anchor: string) => '#' + encodeURIComponent(anchor);
type CategoryAnchor = { id: string; anchor: string; legacy?: string };
type MenuView = { view: 'categories' | 'all' } | { view: 'category'; id: string };

export function menuDestination(hash: string, categories: readonly CategoryAnchor[]): MenuView | undefined {
  let key: string;
  try { key = decodeURIComponent(hash.replace(/^#/, '')); }
  catch { return undefined; }
  if (!key || key === categoryIndex) return { view: 'categories' };
  if (key === fullMenu) return { view: 'all' };
  const separator = key.indexOf('--');
  const persistedId = separator < 0 ? undefined : key.slice(separator + 2);
  const category = categories.find(({ id, anchor, legacy }) =>
    key === anchor || key === legacy || key === 'categoria-' + id || id === persistedId,
  );
  return category ? { view: 'category', id: category.id } : undefined;
}
