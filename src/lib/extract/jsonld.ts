// Finds the schema.org Recipe inside a page's JSON-LD.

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
