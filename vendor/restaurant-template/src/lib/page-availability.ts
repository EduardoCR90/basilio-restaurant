import { z } from "zod";
import { legalRoutes } from "../types/legal";

export const protectedPageSlugs = new Set(["inicio", "carta", "blog", ...Object.keys(legalRoutes)]);
export const configurableRoutes = new Set(["restaurante", "reservas", "galeria"]);

export const pageAvailabilitySchema = z.object({
  disabled: z.array(z.string().regex(/^(?:route:(?:restaurante|reservas|galeria)|page:[A-Za-z0-9._-]{1,200})$/)).max(1000).default([]),
  galleryEnabled: z.boolean().default(false),
});

type PageIdentity = { slug: string; documentId?: string };

export function pageDisabled(page: PageIdentity, availability: z.infer<typeof pageAvailabilitySchema>) {
  if (protectedPageSlugs.has(page.slug)) return false;
  const key = configurableRoutes.has(page.slug) ? "route:" + page.slug : "page:" + page.documentId;
  return availability.disabled.includes(key);
}
