# Weekly Recipe Planner

A web app that learns my taste, recommends 3 recipes a week (mix of past favorites and new-but-achievable), and builds one grocery checklist I can use on my phone at the store. I'm the main user; friends and family may try it later.

Success test: used in 3 of the first 4 weeks, and at least 4 new recipes cooked in that month.

## Stack (decided)

- Next.js (App Router) + React + TypeScript (strict mode)
- Postgres on Neon, accessed through Prisma
- Hosting: Vercel (Hobby plan, personal use)
- Later, only when a milestone needs it: background worker for recipe extraction (Milestone 2), Zod validation at the scraping boundary, Docker/container host for the worker, caching, an embedding service

Check current official docs for setup commands and config. Prisma and Next.js have changed their setup recently, so do not rely on memory for install steps.

@AGENTS.md

## How to work with me (important)

I'm using this project to learn, with a career goal of strong full-stack/backend skills. Default to teaching mode:

- Explain the concept before writing code, and ask before generating whole files.
- Scaffolding, config, boilerplate UI and styling: you can just do these, then tell me what you did and why.
- Core pieces I want to write myself: the data model, pick selection and tag rules, and the first version of each new infrastructure layer (worker, caching, CI/CD). For these, give hints, review what I wrote, and explain errors. Do not hand me finished code unless I ask.
- Keep changes small. Commit often with clear messages, and show me diffs I can actually read.
- If I'm about to make a design mistake, say so plainly, with the reason.

## Architecture rules

- Keep real logic (pick selection, tag rules, ingredient merging) in plain TypeScript modules under `src/lib/`, separate from page and route code. Pages and server actions stay thin.
- Put Prisma queries in small named functions (for example `getRecipesForUser(userId)`), not scattered through components.
- Everything belongs to a user from the start (`userId`), even though there is one user in Milestone 1. Milestone 1 can skip login: seed me as the single user.
- Never commit secrets. `.env` stays out of git; provide `.env.example`.

## Data model decisions

The schema I wrote is in `docs/schema-draft.prisma` (models only; the datasource and generator blocks come from the Prisma setup in the current docs). Key choices:

- Recipes are per-user copies (`userId` on Recipe), not a shared catalog. Chosen for simplicity. Keep `source` and `sourceUrl` populated so recipes could be merged later.
- Tags: categories are a fixed enum (cuisine, protein, method, effort, stretch, reheats). Values are rows, unique per category and name.
- `ChecklistItem` is one line on the grocery list: one ingredient, from one recipe, in one weekly plan. It copies quantity and unit as a snapshot.
- Normalize `WeeklyPlan.weekStart` (always the Monday at midnight) so the unique constraint works.

## Milestone 1 (done)

Goal: about 10 hand-entered recipes, 3 picks, and a grocery checklist that works on my phone, with checks that survive a reload. Gate: I plan one real week and shop from it.

Steps:
1. Create the Next.js app (TypeScript, App Router), push to GitHub, deploy to Vercel. Verify the starter page loads on my phone.
2. Create the Neon database and connect Prisma. Store the connection string in Vercel env vars and local `.env`.
3. Take `docs/schema-draft.prisma` into the project, run `prisma validate`, then the first migration.
4. Seed script: one user plus about 10 recipes with ingredients and tags.
5. Picks page: show 3 recipes (random is fine for now).
6. Grocery checklist: combine the picks' ingredients grouped by recipe, with check-offs saved to the database.
7. Delete this week's plan (with a confirm step), so I can redo it on a different day.
8. Cycle picks before committing: hold the ones I like, refresh the rest (avoiding recipes already shown), then confirm. The draft lives only in the browser; nothing is saved until confirm, which reuses the existing plan creation.

Out of scope for now: scraping, taste learning, ratings, auth, nutrition sync, an in-app cooking view. Each recipe links out to the original page.

Milestone 1 gate passed: I plan real weeks with it.

## Milestone 1.5 (done)

Goal: small improvements before Milestone 2, in this order.

1. Password lock: one shared password (Vercel env var) checked in `proxy.ts`, so a stranger with the URL can't view or delete my plan. A stopgap, not user accounts.
2. Custom recipe form: add a recipe with ingredients and tags through a form instead of the seed script. Validate in the server action with Zod (first use of Zod; the same pattern is reused for scraped data in Milestone 2).
3. Search and hold: search my recipes from the picks page and hold one into the draft. Client-side filter over the recipes already loaded is fine at this size. The hold-from-search rule lives in `src/lib/picks.ts` next to `refreshPicks`. Layout: on wide screens search sits in a left column beside the picks; on the phone it's one column, picks first, search below.

## Milestone 2 (current)

Goal: paste a recipe URL, review the extracted recipe, save it. Gate: import about 10 real recipes from at least 5 sites; at least 8 need only light fixes on the review screen.

Steps:
1. Cooked + rating: mark each pick cooked with a quick 1–5 rating, stored per cook (on `PickedRecipe`). Data collection only, so Milestone 3 has history; nothing reads it yet and picks stay random.
2. Extractor and ingredient line parser in `src/lib/extract/` (pure TS, schema.org JSON-LD), with Zod at the boundary and Vitest tests on saved HTML fixtures. Fetching is hardened (http/https only, timeout, size cap, no private addresses).
3. Synchronous import: a server action runs the extractor and opens a review screen (the 1.5 recipe form, prefilled) that saves through the existing Zod action. Duplicate guard on `[userId, sourceUrl]`.
4. `ImportJob` table and a worker (claims jobs with `FOR UPDATE SKIP LOCKED`, limited retries), run locally first.
5. Dockerize and deploy the worker; the UI polls job status.

Out of scope: headless browsers, LLM extraction, sites without JSON-LD (fall back to the manual form), images, nutrition.

## Later milestones (proposed, not final)

- Milestone 3: taste learning. Rule-based scoring first (ratings, cooldowns, at least one new pick, keep stretch picks achievable), with a reason shown for each pick. Embeddings and caching only if rules aren't enough.
- Milestone 4: real user accounts before inviting friends and family. Replace `currentUser.ts` with real identity, and each user sees only their own data.
- Idea, not scheduled: browse a site's recipes. Read the site's sitemap, list recipe titles, tick a few, and import each through the normal review flow (reuses the extractor and import jobs). Not bulk import: picks should stay a curated shortlist, and fetching should stay light on small sites.
