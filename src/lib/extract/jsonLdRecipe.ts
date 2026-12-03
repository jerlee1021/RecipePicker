import { z } from "zod";

// The boundary check for a Recipe node found in a site's JSON-LD (the `unknown`
// that findRecipeJsonLd returns). Only the fields the review form uses are
// listed; Zod drops everything else, so junk in fields we ignore (Food.com's
// "url": "true") can't reach us. The source URL comes from what the user pasted.

// Formatting cleanup only: trim and collapse runs of whitespace
// ("2   cups    flour" -> "2 cups flour"). Meaning is the line parser's job.
const cleanText = z.string().transform((s) => s.replace(/\s+/g, " ").trim());

export const JsonLdRecipe = z.object({
  // Required: a Recipe node without a name isn't usable, so the import falls
  // back to the manual form.
  name: cleanText.pipe(z.string().min(1).max(200)),

  // Forgiving: a missing or malformed list becomes [], and items that aren't
  // non-empty strings are dropped rather than failing the whole recipe.
  // The review form and RecipeInput enforce the real rules on save.
  recipeIngredient: z
    .array(z.unknown())
    .catch([])
    .transform((items) =>
      items
        .filter((item): item is string => typeof item === "string")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter((line) => line !== ""),
    ),
});

export type JsonLdRecipe = z.infer<typeof JsonLdRecipe>;
