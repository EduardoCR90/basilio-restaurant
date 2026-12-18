export const allergens = {
  gluten: "Cereales con gluten",
  crustaceans: "Crustáceos",
  eggs: "Huevos",
  fish: "Pescado",
  peanuts: "Cacahuetes",
  soy: "Soja",
  milk: "Leche",
  nuts: "Frutos de cáscara",
  celery: "Apio",
  mustard: "Mostaza",
  sesame: "Sésamo",
  sulphites: "Dióxido de azufre y sulfitos",
  lupin: "Altramuces",
  molluscs: "Moluscos",
} as const;
export const allergenCodes = Object.keys(allergens) as (keyof typeof allergens)[];

export function dishAllergenLabels(
  codes: readonly (keyof typeof allergens)[] | undefined,
  details: readonly string[],
): string[] {
  return [...new Set([...(codes ?? []).map(code => allergens[code]), ...details])];
}
