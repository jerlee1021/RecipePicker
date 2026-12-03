import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { findRecipeJsonLd } from "@/lib/extract/jsonld";
import { JsonLdRecipe } from "@/lib/extract/jsonLdRecipe";

function fixtureRecipe(name: string): unknown {
  const html = readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
  return findRecipeJsonLd(html);
}

describe("JsonLdRecipe on real pages", () => {
  test("Food.com: runs of spaces are collapsed, junk fields are dropped", () => {
    const result = JsonLdRecipe.parse(fixtureRecipe("foodcom-belgian-waffles.html"));
    expect(result.name).toBe("The Best Belgian Waffles");
    expect(result.recipeIngredient).toHaveLength(8);
    expect(result.recipeIngredient[0]).toBe("2 cups flour");
    expect(result.recipeIngredient[4]).toBe("2 eggs");
    expect(result).not.toHaveProperty("url");
  });

  test("Allrecipes, Woks of Life, Tiffy Cooks all pass", () => {
    const counts = {
      "allrecipes-beef-stir-fry.html": 9,
      "woksoflife-kung-pao-chicken.html": 20,
      "tiffycooks-honey-ginger-shrimp.html": 11,
    };
    for (const [file, count] of Object.entries(counts)) {
      const result = JsonLdRecipe.safeParse(fixtureRecipe(file));
      expect(result.success).toBe(true);
      expect(result.data?.recipeIngredient).toHaveLength(count);
    }
  });
});

describe("JsonLdRecipe edge cases", () => {
  test("a missing name fails", () => {
    expect(JsonLdRecipe.safeParse({ recipeIngredient: ["1 egg"] }).success).toBe(false);
  });

  test("a blank name fails", () => {
    expect(JsonLdRecipe.safeParse({ name: "   ", recipeIngredient: [] }).success).toBe(false);
  });

  test("missing recipeIngredient becomes an empty list", () => {
    expect(JsonLdRecipe.parse({ name: "Toast" }).recipeIngredient).toEqual([]);
  });

  test("recipeIngredient that isn't a list becomes an empty list", () => {
    expect(JsonLdRecipe.parse({ name: "Toast", recipeIngredient: "oops" }).recipeIngredient).toEqual(
      [],
    );
  });

  test("non-string and blank items are dropped, the rest kept", () => {
    const result = JsonLdRecipe.parse({
      name: "Toast",
      recipeIngredient: ["1 slice bread", 42, "", "   ", null, " butter "],
    });
    expect(result.recipeIngredient).toEqual(["1 slice bread", "butter"]);
  });

  test("null (no Recipe found) fails", () => {
    expect(JsonLdRecipe.safeParse(null).success).toBe(false);
  });
});
