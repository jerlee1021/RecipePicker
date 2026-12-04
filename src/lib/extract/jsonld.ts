// Finds the schema.org Recipe inside a page's JSON-LD.
import { parse } from "node-html-parser";

// True if `node` is an object whose "@type" is "Recipe",
// or an array of types that includes "Recipe".

export function isRecipe(node: unknown): boolean {
  if(typeof node === "object" && node !== null) {
    if("@type" in node) {
      const type = node["@type"];
      return type === "Recipe" || (Array.isArray(type) && type.includes("Recipe"));
    }
  }
  return false;
}

// Flattens the three JSON-LD shapes into one list of nodes to search:
// a single object, a top-level array, or an object with an "@graph" array.
// Anything else (string, number, null) gives an empty list.
export function collectNodes(data: unknown): unknown[] {
  if (Array.isArray(data)) {
    return data;
  }
  
  if(data !== null && typeof data === "object") {
    if("@graph" in data && Array.isArray(data["@graph"])) {
      return data["@graph"];
    }
    return [data];
  }
  return [];
}

// JSON.parse that never throws: broken JSON gives undefined, which valid JSON
// can't produce (JSON has no undefined), so it can only mean "couldn't parse".
export function parseJsonSafely(text: string): unknown {
  try{
    return JSON.parse(text);
  } catch{
    return undefined;
  }
}

// The text inside every <script type="application/ld+json"> tag on the page,
// as-is (rawText, not text: browsers don't decode &amp; etc. inside scripts).
export function getJsonLdBlocks(html: string): string[] {
  const tree = parse(html);
  const jsonLdScripts = tree.querySelectorAll('script[type="application/ld+json"]');
  return jsonLdScripts.map(script => script.rawText);
}

// The first schema.org Recipe object on the page, or null if there isn't one.
// Still `unknown`: it's whatever the site wrote, until Zod checks it (step 2c).
export function findRecipeJsonLd(html: string): unknown | null {
  const jsonLdBlocks = getJsonLdBlocks(html);
  for (const block of jsonLdBlocks) {
    const data = parseJsonSafely(block);
    const nodes = collectNodes(data);
    for (const node of nodes) {
      if (isRecipe(node)) {
        return node;
      }
    }
  }
  return null;
}
