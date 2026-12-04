import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  collectNodes,
  findRecipeJsonLd,
  getJsonLdBlocks,
  isRecipe,
  parseJsonSafely,
} from "@/lib/extract/jsonld";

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

// Reads a saved page from __fixtures__ (next to this file).
function fixture(name: string): string {
  return readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
}

describe("getJsonLdBlocks", () => {
  test("finds the one JSON-LD block on a real page (Woks of Life)", () => {
    const blocks = getJsonLdBlocks(fixture("woksoflife-kung-pao-chicken.html"));
    expect(blocks).toHaveLength(1);
    expect(blocks[0].startsWith('{"@context":"https:\\/\\/schema.org"')).toBe(true);
  });

  test("a page with no JSON-LD gives an empty list", () => {
    expect(getJsonLdBlocks("<html><body><p>Just a blog post</p></body></html>")).toEqual([]);
  });

  test("ignores scripts that aren't JSON-LD", () => {
    const html = `
      <html><head>
        <script>console.log("hi")</script>
        <script type="application/ld+json">{"a": 1}</script>
      </head></html>
    `;
    expect(getJsonLdBlocks(html)).toEqual(['{"a": 1}']);
  });

  test("returns every JSON-LD block, in page order", () => {
    const html = `
      <html><head>
        <script type="application/ld+json">{"a": 1}</script>
        <script type="application/ld+json">{"b": 2}</script>
      </head></html>
    `;
    expect(getJsonLdBlocks(html)).toEqual(['{"a": 1}', '{"b": 2}']);
  });
});

describe("findRecipeJsonLd", () => {
  // One test per real site, one per JSON-LD shape.
  test("single object (Food.com)", () => {
    expect(findRecipeJsonLd(fixture("foodcom-belgian-waffles.html"))).toMatchObject({
      name: "The Best Belgian Waffles",
    });
  });

  test("top-level array, @type as an array (Allrecipes)", () => {
    expect(findRecipeJsonLd(fixture("allrecipes-beef-stir-fry.html"))).toMatchObject({
      name: "Quick Beef Stir-Fry",
    });
  });

  test("@graph with the Recipe last (Woks of Life)", () => {
    expect(findRecipeJsonLd(fixture("woksoflife-kung-pao-chicken.html"))).toMatchObject({
      name: "Kung Pao Chicken Recipe - Chinese Restaurant Quality",
    });
  });

  test("@graph with a HowTo before the Recipe (Tiffy Cooks)", () => {
    expect(findRecipeJsonLd(fixture("tiffycooks-honey-ginger-shrimp.html"))).toMatchObject({
      name: "Ginger Glazed Honey Shrimp",
    });
  });

  test("a page with no JSON-LD gives null", () => {
    expect(findRecipeJsonLd("<html><body><p>Just a blog post</p></body></html>")).toBe(null);
  });

  test("skips a broken block and finds the Recipe in the next one", () => {
    const html = `
      <html><head>
        <script type="application/ld+json">{"a": 1,}</script>
        <script type="application/ld+json">{"@type": "Recipe", "name": "Test Recipe"}</script>
      </head></html>
    `;
      expect(findRecipeJsonLd(html)).toMatchObject({ name: "Test Recipe" });
  });

  test("JSON-LD without any Recipe gives null", () => {
    const html = `
      <html><head>
        <script type="application/ld+json">{"@type": "Organization", "name": "Test Organization"}</script>
      </head></html>
    `;
    expect(findRecipeJsonLd(html)).toBe(null);
  });
});
