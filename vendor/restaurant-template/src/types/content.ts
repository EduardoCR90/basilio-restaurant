import { pageAvailabilitySchema } from '../lib/page-availability';
import { legalSchema } from "./legal";
import { allergens } from "./allergens";
import {resolveVisualTheme} from './visual';
import { z } from 'zod';
import {compositionSchema,siteEditorialSchema} from './editorial';
import { editorialImage, httpsUrl, richContent } from './blocks';
import { slugSchema } from './routes';
import { themeSchema, moduleSchema } from './restaurant';
export const safeUrl = httpsUrl;
export const imageSchema = editorialImage;
export const seoSchema = z.object({ title: z.string().min(1), description: z.string().min(1), image: imageSchema.nullish() });
export const pageSchema = z.object({
 slug: slugSchema, documentId:z.string().optional(),
 status: z.enum(['published','hidden']).default('published'), noindex:z.boolean().default(false),
 showInNavigation:z.boolean().default(true), navigationOrder:z.number().int().default(0), navigationLabel:z.string().nullish(),
 composition:compositionSchema.nullish(),
 blocks:z.array(z.unknown()).optional(),
 eyebrow: z.string().default(''), title: z.string().min(1), intro: z.string().default(''), image: imageSchema.nullish(), seo: seoSchema,
});
export const dishSchema = z.object({
 _id: z.string().min(1), name: z.string().min(1), description: z.string().min(1), price: z.number().nonnegative(),
 categoryId: z.string().min(1), allergenCodes:z.array(z.enum(Object.keys(allergens) as (keyof typeof allergens)[])).nullish().transform(value=>value ?? undefined), allergens: z.array(z.string().min(1)).default([]), available: z.boolean(),
 visible:z.boolean().default(true), order:z.number().int().default(0), tags:z.array(z.string().min(1)).default([]),
 featured: z.boolean().default(false), image: imageSchema.nullish(),
});
export const postSchema=z.object({
 slug:slugSchema,title:z.string().min(1),excerpt:z.string().min(1),publishedAt:z.iso.date(),
 image:imageSchema,body:richContent,seo:seoSchema,noindex:z.boolean().default(false),
});
export const contentSchema = z.object({
 legal: legalSchema.nullish(),
 availability: pageAvailabilitySchema.nullish(),
 blogEnabled:z.boolean().default(false),
 posts:z.array(postSchema).default([]),
 settings: z.object({
  editorial:siteEditorialSchema.nullish(), socialImage:imageSchema.nullish(),
  theme:z.preprocess(value=>resolveVisualTheme(value),themeSchema).default(() => themeSchema.parse({})), modules:z.array(moduleSchema).default([]), logo:imageSchema.nullish(),
  name: z.string().min(1), tagline: z.string().min(1), concept: z.string().min(1), address: z.string().nullish().transform(v=>v??""),
  email: z.union([z.email(),z.literal("")]).nullish().transform(v=>v??""), phone: z.string().nullish().transform(v=>v??""), isFictional: z.boolean(),
  reservationUrl: safeUrl.nullish(),
  categoryOrder: z.array(z.string().min(1)).nullish(),
  closures: z.object({ dates:z.array(z.iso.date()).max(366), message:z.string().nullish(),
    timeZone:z.string().refine(value=>{
      try { new Intl.DateTimeFormat('es',{timeZone:value}); return true; } catch { return false; }
    }),
  }).nullish(),
  hours: z.array(z.object({ days: z.string().min(1), time: z.string().min(1), weekdays:z.array(z.number().int().min(1).max(7)).nullish(), periods:z.array(z.object({start:z.string(),end:z.string()})).nullish() })),
 }),
 pages: z.array(pageSchema).min(1),
 categories: z.array(z.object({ _id: z.string().min(1), name: z.string().min(1), note: z.string().nullish(), visible:z.boolean().default(true), order:z.number().int().default(0) })),
 dishes: z.array(dishSchema),
 story: z.object({ title: z.string().min(1), body: z.string().min(1), philosophy: z.string().min(1), chefName: z.string().nullish().transform(v=>v??""), chefBio: z.string().nullish().transform(v=>v??""), image: imageSchema.nullish() }).nullable(),
 gallery: z.array(imageSchema),
});
export type Content = z.infer<typeof contentSchema> & { locale?: import('./localization').Language };
export type EditorialImage = z.infer<typeof imageSchema>;
export type Dish = z.infer<typeof dishSchema>;
export type ContentResult = { analyticsId?: string; analyticsEndpoint?: string; localizations?: Partial<Record<import('./localization').AdditionalLanguage,ContentResult>>; alternateRoutes?: Record<string,string>; menuAnchors?: Record<string,string>; primaryPaths?:string[]; tenantKey?:string; presentation?: import('../lib/config').PresentationAssets; content: Content; source: 'demo' | 'sanity'; warning?: string; cmsStatus?: 'disabled' | 'empty' | 'partial' | 'published' | 'error' };
