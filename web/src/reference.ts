/**
 * Reference lists the website shows in "My restrictions".
 *
 * Categories come straight from the backend's knowledge base, so the website always offers
 * exactly the categories the API can detect. Add a category there and it appears here.
 */
import categoriesJson from "../../backend/data/categories.json";

export type CategoryGroup = "allergen" | "medical" | "diet" | "religious";

export interface Category {
  id: string;
  label: string;
  group?: CategoryGroup;
  /** Label words that belong to the category, for the profile search ("tomato" finds Nightshades). */
  keywords?: string[];
}

type CategoryJson = { id: string; label: string; group?: CategoryGroup; terms?: string[]; possibleTerms?: string[] };

export const CATEGORIES: Category[] = (categoriesJson as CategoryJson[]).map(({ id, label, group, terms, possibleTerms }) => ({
  id,
  label,
  group,
  keywords: [...(terms ?? []), ...(possibleTerms ?? [])].map((t) => t.toLowerCase()),
}));

/** Shown first in "My restrictions": the major allergens (US top 9, gluten, and the EU 14). The rest sit under "More". */
export const COMMON_ALLERGENS = [
  "dairy", "egg", "peanut", "tree_nut", "soy", "wheat", "gluten", "fish", "shellfish", "sesame",
  "mustard", "celery", "lupin", "sulfites",
];

/** Categories whose label or label words contain the search text. */
export function searchCategories(query: string): Category[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return CATEGORIES.filter((c) => c.label.toLowerCase().includes(q) || c.keywords?.some((k) => k.includes(q)));
}

/** Section headings for the "Avoid" chips, in display order. */
export const CATEGORY_GROUPS: Array<{ id: CategoryGroup; label: string }> = [
  { id: "allergen", label: "Allergens" },
  { id: "medical", label: "Medical" },
  { id: "diet", label: "Diet" },
  { id: "religious", label: "Religious" },
];

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id.replace(/_/g, " ");
}

/** Agencies the API recognises (backend/src/enrich/fromSource.ts). Keep the ids in sync. */
export const KOSHER_AGENCIES: Category[] = [
  { id: "ou", label: "OU" },
  { id: "ok", label: "OK" },
  { id: "star-k", label: "Star-K" },
  { id: "kof-k", label: "Kof-K" },
  { id: "crc", label: "cRc" },
  { id: "klbd", label: "KLBD" },
  { id: "cor", label: "COR" },
  { id: "mk", label: "MK" },
  { id: "mbd", label: "Manchester Beth Din" },
];

export const HALAL_AGENCIES: Category[] = [{ id: "ifanca", label: "IFANCA" }];
