import { pageAvailabilitySchema, pageDisabled } from "./page-availability";
import { z } from "zod";
import {
  contentSchema,
  pageSchema,
  type Content,
  type ContentResult,
} from "../types/content";
const countSchema = z.object({
  publishedDocumentCount: z.number().int().nonnegative(),
});
const progressiveSchema = contentSchema.extend({
  settings: contentSchema.shape.settings.nullable(),
  story: contentSchema.shape.story.nullable(),
  pages: z.array(pageSchema),
});

function progressiveContent(
  raw: unknown,
  fallback: Content,
  requiredSlugs: string[],
): Content | null {
  const incoming = progressiveSchema.parse(raw);
  if (new Set(incoming.pages.map((page) => page.slug)).size !== incoming.pages.length)
    throw new Error("Los slugs de páginas deben ser únicos.");
  const slugs = new Set(incoming.pages.map((page) => page.slug));
  const missing = requiredSlugs.filter((slug) => !slugs.has(slug));
  if (!incoming.settings || (!incoming.story && !incoming.availability?.disabled.includes("route:restaurante")) || !slugs.has("inicio") || missing.length) {
    const base = contentSchema.parse(fallback);
    // Keep an entry point and any required routes until their CMS documents arrive.

    return contentSchema.parse({
      ...incoming,
      settings: incoming.settings ?? base.settings,
      story: incoming.story ?? base.story,
      pages: [...base.pages.filter((page) => !slugs.has(page.slug)), ...incoming.pages],
    });
  }
  return null;
}
export function resolvePublishedContent(
  raw: unknown,
  options: {
    fallback?: Content;
    requiredSlugs?: string[];
    allowSupplementalPages?: boolean;
  } = {},
): ContentResult {
  const { publishedDocumentCount } = countSchema.parse(raw);
  const input = raw as { pages?: unknown; availability?: unknown };
  const availability = pageAvailabilitySchema.parse(input.availability ?? {});
  const requiredSlugs = (options.requiredSlugs ?? []).filter((slug) => {
    const target = Array.isArray(input.pages) ? input.pages.find((page) => page?.slug === slug) : undefined;
    return !pageDisabled(target ?? {slug}, availability);
  });
  const retained = Array.isArray(input.pages) ? {
    ...input,
    // Apply availability before parsing the remaining pages. Keep the external snapshot untouched.
    ...(availability.disabled.includes("route:restaurante") && !contentSchema.shape.story.safeParse((input as {story?:unknown}).story).success ? {story:null} : {}),
    pages: input.pages.filter((page) => !page || !pageDisabled(page, availability)),
  } : raw;
  if (publishedDocumentCount === 0) {
    if (!options.fallback)
      throw new Error(
        "Empty dataset: configure explicit demo content or publish content",
      );
    return {
      content: contentSchema.parse(options.fallback),
      source: "demo",
      cmsStatus: "empty",
      warning:
        "Contenido de demostración · La propuesta definitiva está en preparación.",
    };
  }
  const partial = options.allowSupplementalPages && options.fallback
    ? progressiveContent(retained, options.fallback, requiredSlugs)
    : null;
  const content = partial ?? contentSchema.parse(retained);
  if (!content.story && !availability.disabled.includes("route:restaurante")) throw new Error("Falta historia publicada.");
  for (const slug of requiredSlugs)
    if (content.pages.filter((p) => p.slug === slug).length !== 1)
      throw new Error("Falta una página requerida por la instancia");
  if (new Set(content.pages.map((p) => p.slug)).size !== content.pages.length)
    throw new Error("Los slugs de páginas deben ser únicos.");
  if (
    content.dishes.some(
      (d) => !content.categories.some((c) => c._id === d.categoryId),
    )
  )
    throw new Error("Publica las categorías referenciadas por los platos.");
  if (partial) return {
    content, source: "demo", cmsStatus: "partial",
    warning: "Contenido de demostración · El contenido publicado en el CMS ya está disponible.",
  };
  return { content, source: "sanity", cmsStatus: "published" };
}
