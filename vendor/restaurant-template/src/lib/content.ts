import { pageAvailabilitySchema, pageDisabled } from "./page-availability";
import { measurementIdPattern, validAnalyticsEndpoint } from "./analytics";
import {
  contentSchema,
  type Content,
  type ContentResult,
} from "../types/content";
import { additionalLanguages, localizedDocument, type AdditionalLanguage, type Language } from "../types/localization";
import { localizedDefaults } from "./i18n";
import { resolveVisualTheme } from "../types/visual";
import { inherit, originalDefaults } from "./editorial";
import { resolvePublishedContent } from "./published-content";
import { createContentClient } from "./sanity.server";
import { restaurantQuery } from "./queries";
import {
  resolveConfiguration,
  environmentFlag,
  type BuildEnvironment,
  type RestaurantConfig,
  type RestaurantConfigInput,
} from "./config";
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
export function preparePresentation(
  content: Content,
  config: RestaurantConfig,
  raw: unknown = content,
  locale: Language = "es",
): Content {
  const defaults = {
    composition: inherit(
      localizedDefaults(originalDefaults.composition, locale),
      config.editorial.composition,
    ),
    editorial: inherit(localizedDefaults(originalDefaults.editorial, locale), config.editorial.site),
  };
  const rawTheme = record(record(record(raw).settings).theme);
  const theme = resolveVisualTheme(rawTheme, config.theme);
  return {
    ...content,
    ...(locale === "es" ? {} : { locale }),
    settings: {
      ...content.settings,
      theme,
      editorial: inherit(defaults.editorial, content.settings.editorial),
    },
    pages: content.pages.map((p) => ({
      ...p,
      composition: {
        ...inherit(defaults.composition, p.composition),
        sections: {
          ...config.editorial.composition?.sections,
          ...p.composition?.sections,
        },
      },
      blocks: p.blocks?.map((b) => {
        const block = record(b);
        const component = (
          {
            hero: "hero",
            menuSection: "menu",
            galleryBlock: "gallery",
            cards: "featured",
            cta: "cta",
          } as Record<string, "hero" | "menu" | "gallery" | "featured" | "cta">
        )[String(block._type)];
        const variant =
          config.variants[block._type as keyof typeof config.variants] ||
          (component ? theme[component] : undefined);
        return variant && block.variant == null ? { ...block, variant } : b;
      }),
    })),
  };
}
async function localizedSnapshot(raw: Record<string,unknown>, locale: AdditionalLanguage) {
  let complete = true;
  const availability = pageAvailabilitySchema.parse(raw.availability ?? {});
  async function localize(value: unknown, kind: string) {
    if (!value) return value;
    const result = await localizedDocument(record(value),kind,locale);
    if (!result.complete && kind === "legal") return null;
    // Shared sections still render their translated text or the original where needed.
    const optionalShared = kind === "story" && availability.disabled.includes("route:restaurante")
      || kind === "gallery" && availability.disabled.includes("route:galeria");
    if (!result.complete && !optionalShared) complete = false;
    return result.document;
  }
  const items = Object.entries({pages:"page",posts:"post",categories:"category",dishes:"dish"});
  const [settings,story,legal,gallery,...lists] = await Promise.all([
    localize(raw.settings,"settings"),localize(raw.story,"story"),localize(raw.legal,"legal"),
    localize({images:raw.gallery,translations:raw.galleryTranslations},"gallery"),
    ...items.map(async ([name,kind])=>{
      const list = raw[name];
      if (!Array.isArray(list)) return list;
      return Promise.all(list.map((item)=>{
        if ((name === "pages" && item && pageDisabled(item, availability)) || (item?.status==="hidden" && !["inicio","carta"].includes(item.slug)) || item?.visible===false) return item;
        return localize(item,kind);
      }));
    }),
  ]);
  if (!complete) return null;
  return {...raw,settings,story,legal,gallery:record(gallery).images,
    ...Object.fromEntries(items.map(([name],index)=>[name,lists[index]]))};
}
export function createContentLoader(options: {
  configuration: RestaurantConfigInput;
  environment?: BuildEnvironment;
  mockContent?: Content;
  fetchPublished?: (query: string) => Promise<unknown>;
  onSnapshot?: (
    project: string,
    dataset: string,
    raw: unknown,
  ) => Promise<void>;
}) {
  const env = options.environment || {};
  const config = resolveConfiguration(options.configuration, env);
  let snapshot: Promise<ContentResult> | undefined;
  function demo(status: "disabled" | "error"): ContentResult {
    if (!options.mockContent)
      throw new Error(
        "Demo content must be explicitly supplied by the instance",
      );
    return {
      content: contentSchema.parse(options.mockContent),
      source: "demo",
      cmsStatus: status,
      ...(status === "error"
        ? { warning: "Se muestra contenido de demostración temporalmente." }
        : {}),
    };
  }
  function present(result: ContentResult, raw: unknown, locale: Language = "es"): ContentResult {
    return {
      ...result,
      content: preparePresentation(
        result.content,
        config,
        result.source === "demo" && result.cmsStatus !== "partial" ? { settings: { theme: {} } } : raw,
        locale,
      ),
      presentation: config.assets,
      tenantKey: config.restaurantKey,
      analyticsEndpoint: result.source === "sanity" && typeof record(raw).analyticsEndpoint === "string" && validAnalyticsEndpoint(record(raw).analyticsEndpoint as string) ? record(raw).analyticsEndpoint as string : undefined,
      analyticsId: result.source === "sanity" && typeof record(raw).analyticsId === "string" &&
        measurementIdPattern.test(record(raw).analyticsId as string)
        ? record(raw).analyticsId as string : undefined,
    };
  }
  async function load(): Promise<ContentResult> {
    if (environmentFlag(env.SANITY_USE_MOCK)) {
      const result = demo("disabled");
      return present(result, options.mockContent);
    }
    let localizedBuild = false;
    try {
      if (!config.sanity.projectId)
        throw new Error("Configure a Sanity project for CMS mode");
      const raw = await (options.fetchPublished
        ? options.fetchPublished(restaurantQuery)
        : createContentClient({
            projectId: config.sanity.projectId,
            dataset: config.sanity.dataset,
            token: env.SANITY_API_READ_TOKEN,
          }).fetch<unknown>(restaurantQuery));
      const content = record(raw);
      const enabled = Array.isArray(content.enabledLanguages) ? content.enabledLanguages : [];
      const available = additionalLanguages.filter((locale) => enabled.includes(locale));
      localizedBuild = available.length > 0;
      await options.onSnapshot?.(
        config.sanity.projectId,
        config.sanity.dataset,
        raw,
      );
      const resolutionOptions = {
        fallback: options.mockContent,
        requiredSlugs: config.requiredSlugs,
        allowSupplementalPages: environmentFlag(env.SANITY_ALLOW_DEMO_FALLBACK),
      };
      const primary = present(resolvePublishedContent(raw, resolutionOptions), raw);
      if (!available.length) return primary;
      if (primary.source !== "sanity" || primary.content.pages.some(page =>
        page.status === "published" && available.some(locale => locale === page.slug)))
        throw new Error("Cannot publish incomplete or conflicting localized content");
      const variants = await Promise.all(available.map(async (locale) => {
        const localized = await localizedSnapshot(content, locale);
        if (!localized) throw new Error("Cannot publish incomplete localized content");
        return [locale,present(resolvePublishedContent(localized,resolutionOptions),localized,locale)] as const;
      }));
      return {...primary,localizations:Object.fromEntries(variants)};

    } catch {
      if (localizedBuild) throw new Error("No se pudo validar la versión multilingüe. Se conserva el último despliegue.");
      if (environmentFlag(env.SANITY_ALLOW_DEMO_FALLBACK)) {
        const result = demo("error");
        return present(result, options.mockContent);
      }
      throw new Error(
        "No se pudo validar Sanity. Revisa conexión, permisos y contenido publicado completo. Se conserva el último despliegue. No se reintenta ni se mezcla contenido demo.",
      );
    }
  }
  return { configuration: config, getContent: () => (snapshot ??= load()) };
}
