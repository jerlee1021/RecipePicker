import { describe, expect, test } from "vitest";
import { collectNodes, isRecipe, parseJsonSafely } from "@/lib/extract/jsonld";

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

describe("collectNodes", () => {
  test("a single object becomes a list of one (Food.com)", () => {
    const recipe = { "@type": "Recipe", name: "Waffles" };
    expect(collectNodes(recipe)).toEqual([recipe]);
  });

  test("a top-level array is returned as the list (Allrecipes)", () => {
    const data = [{ "@type": ["Recipe", "NewsArticle"] }, { "@type": "Person" }];
    expect(collectNodes(data)).toEqual(data);
  });

  test("an object with an @graph array returns the @graph nodes", () => {
    const data = { "@context": "https://schema.org",
  "@graph": [ { "@type": "Article" }, { "@type": "Person" }, { "@type": "Recipe" } ] }
    expect(collectNodes(data)).toEqual(data["@graph"]);
  });

  test("things that aren't objects give an empty list", () => {
    expect(collectNodes(null)).toEqual([]);
    expect(collectNodes("Recipe")).toEqual([]);
    expect(collectNodes(42)).toEqual([]);
  });
});

describe("parseJsonSafely", () => {
  test("valid JSON object is parsed", () => {
    expect(parseJsonSafely('{"@type": "Recipe", "name": "Waffles"}')).toEqual({
      "@type": "Recipe",
      name: "Waffles",
    });
  });

  // In a JS string "\\" is one real backslash, so the text parsed here is
  // https:\/\/schema.org, exactly as Woks of Life writes it.
  test("escaped slashes are fine (Woks of Life writes https:\\/\\/)", () => {
    expect(parseJsonSafely('{"url": "https:\\/\\/schema.org"}')).toEqual({
      url: "https://schema.org",
    });
  });

  test("broken JSON (a trailing comma) gives undefined", () => {
    expect(parseJsonSafely('{"@type": "Recipe", "name": "Waffles",}')).toBe(undefined);
  });

  test("an empty string gives undefined", () => {
    expect(parseJsonSafely("")).toBe(undefined);
  });
});
