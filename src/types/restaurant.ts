import { z } from "zod";
import {paletteVariable, effectivePalette, contextualPalette, themeSchema, type PaletteKey} from './visual';
export {themeSchema} from './visual';
export const moduleSchema = z.object({
  key: z.enum(["reservations", "staff", "qrMenu", "events", "analytics"]),
  enabled: z.boolean().default(false),
  presentation: z.enum(["link", "section"]).default("link"),
});
export type Theme = z.infer<typeof themeSchema>;
export type ModuleEntitlement = {
  key: z.infer<typeof moduleSchema>["key"];
  authorized: boolean;
};
export function canUseModule(
  preference: z.infer<typeof moduleSchema>,
  entitlement?: ModuleEntitlement,
) {
  return (
    preference.enabled &&
    entitlement?.key === preference.key &&
    entitlement.authorized === true
  );
}
export function themeVariables(theme: Theme) {
  const sans = {
    system: "'Helvetica Neue',Arial,sans-serif",
    humanist: "Verdana,Geneva,sans-serif",
    mono: "monospace",
  }[theme.sansFont];
  const radius = { square: "0", soft: ".35rem", pill: "3rem" }[
    theme.buttonShape
  ];
  const palette = effectivePalette(theme);
  const contexts = contextualPalette(theme);
  const optionalBackgrounds = new Set(['secondaryButtonBackground', 'secondaryButtonBorder', 'secondaryButtonHoverBackground']);
  const overrides = Object.entries(palette)
    .filter(([key]) => !optionalBackgrounds.has(key) || theme.colors?.[key as PaletteKey])
    .map(
    ([key, value]) => `${paletteVariable(key as PaletteKey)}:${value};`,
  ).join("");
  const contextual = Object.entries(contexts).map(([key, value]) => `--color-${key.replace(/[A-Z]/g, character => "-" + character.toLowerCase())}:${value};`).join("");
  return `${overrides}${contextual}--theme-paper:${theme.paper};--theme-ink:${theme.ink};--theme-accent:${theme.accent};--theme-line:${theme.line};--paper:${theme.colors?.background ?? theme.paper};--ink:${theme.colors?.text ?? theme.ink};--rust:${theme.colors?.accent ?? theme.accent};--serif:${theme.font === "sans" ? "Arial,sans-serif" : "Georgia,'Times New Roman',serif"};--sans:${sans};--muted:${theme.colors?.mutedText ?? theme.muted};--line:${theme.colors?.separator ?? theme.line};--image-placeholder:${theme.imagePlaceholder};--surface:${theme.colors?.secondary ?? theme.surface};--on-dark-muted:${theme.onDarkMuted};--dark-line:${theme.darkLine};--gutter:clamp(${theme.gutterMin}rem,${theme.gutterVw}vw,${theme.gutterMax}rem);--space:clamp(${theme.spaceMin}rem,${theme.spaceVw}vw,${theme.spaceMax}rem);--content-max:${theme.contentMax}px;--reading-width:${theme.readingWidth}rem;--button-radius:${radius}`;
}
