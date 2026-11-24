import { describe, expect, test } from "vitest";
import { isRecipe } from "@/lib/extract/jsonld";

describe("isRecipe", () => {
  test("@type is the string Recipe", () => {
    expect(isRecipe({ "@type": "Recipe", name: "Waffles" })).toBe(true);
  });

  test("@type is an array that includes Recipe (Allrecipes does this)", () => {
    expect(isRecipe({ "@type": ["Recipe", "NewsArticle"] })).toBe(true);
  });

  test("@type is some other string", () => {
    expect(isRecipe({ "@type": "Article" })).toBe(false);
  });

  test("@type is an array without Recipe", () => {
    expect(isRecipe({ "@type": ["Article", "WebPage"] })).toBe(false);
  });

  test("an object with no @type at all", () => {
    expect(isRecipe({ name: "Waffles" })).toBe(false);
  });

  test("things that aren't objects", () => {
    expect(isRecipe(null)).toBe(false);
    expect(isRecipe("Recipe")).toBe(false);
    expect(isRecipe(42)).toBe(false);
  });
});
