import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORY_GROUPS, COMMON_ALLERGENS, KOSHER_AGENCIES, searchCategories } from "./reference";
import { DEFAULT_PROFILE } from "./profile";

describe("My restrictions lists", () => {
  it("shows every category exactly once (common allergens, More, or its group)", () => {
    const shown = [
      ...CATEGORIES.filter((c) => c.group === "allergen" && COMMON_ALLERGENS.includes(c.id)),
      ...CATEGORIES.filter((c) => c.group === "allergen" && !COMMON_ALLERGENS.includes(c.id)),
      ...CATEGORY_GROUPS.filter((g) => g.id !== "allergen").flatMap((g) => CATEGORIES.filter((c) => c.group === g.id)),
    ].map((c) => c.id);
    expect(shown.sort()).toEqual(CATEGORIES.map((c) => c.id).sort());
  });

  it("every common allergen exists in the knowledge base", () => {
    const ids = new Set(CATEGORIES.map((c) => c.id));
    expect(COMMON_ALLERGENS.filter((id) => !ids.has(id))).toEqual([]);
  });

  it("search finds a category by a word on the label", () => {
    expect(searchCategories("tomato").map((c) => c.id)).toContain("nightshade");
    expect(searchCategories("Corn").map((c) => c.id)).toContain("corn");
    expect(searchCategories("   ")).toEqual([]);
  });

  it("a new profile accepts every kosher certifier, including London, Canada and Montreal", () => {
    expect(DEFAULT_PROFILE.kosher.accepted).toEqual(expect.arrayContaining(["klbd", "cor", "mk"]));
    expect(KOSHER_AGENCIES).toHaveLength(9);
  });
});
