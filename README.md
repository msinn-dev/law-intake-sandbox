# Law Intake Sandbox

A practice-agnostic client intake webform, built to demo the concept: a JSON-schema-driven
questionnaire engine renders any intake form (fields, conditional logic, validation) from
data, not code. The included `general-intake` schema covers the fields relevant to any law
practice — matter details, basic demographics, contact info, consent — rather than one
specific practice area.

This is a sandbox: no real client data is stored. Use the **"Fill with sample client data"**
button on the intro screen to populate a realistic dummy client in one click, then submit to
see the client review screen.

## Structure

- `packages/engine` — schema types, conditional-expression evaluator, validation, and
  payload builder. Practice-agnostic; nothing here is specific to any one form.
- `apps/web` — React + Vite frontend that renders whatever schema is in
  `apps/web/public/schemas/manifest.json` (currently just `general-intake.json`).
- `apps/server` — Express API: session autosave (Postgres via Drizzle, degrades gracefully
  without `DATABASE_URL`) and a file upload endpoint (local disk in dev, S3/R2 in prod).

## Running locally

```bash
pnpm install
pnpm dev
```

The web app runs on http://localhost:5173 (proxying `/api` to the server on `:8787`). No
database is required for the sandbox demo — session-in-progress autosave silently no-ops
without `DATABASE_URL`.

## Auth

Registration/login is required to reach the intake form, backed by Supabase Auth. Create a
free project at [supabase.com](https://supabase.com), then from **Settings > API** set:

- `apps/web/.env` — `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (safe to expose, baked in at
  build time; the frontend throws at startup if either is missing)
- `apps/server/.env` — `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (secret, server-only — used
  to verify the bearer token on `/api/session` and `/api/upload`)

Supabase's project Postgres can also back `DATABASE_URL` (**Settings > Database**) instead of
a separate Neon project, so one free Supabase project covers both auth and session storage.

## Submission routing

On submit, the payload is POSTed to one of two Make.com webhooks chosen by the logged-in
user's email domain (`apps/web/src/submission/webhook.ts`): `landlawco.com.au` accounts go to
the Land Law webhook, everyone else goes to the default one.

## Adding another practice's schema

Add a new JSON file under `apps/web/public/schemas/`, list it in `manifest.json`, and
(optionally) add a matching entry to `SAMPLE_GENERATORS` in
`apps/web/src/data/sampleIntakeData.ts` for one-click demo data. No code changes needed for
new fields, pages, or conditional logic — that's the point of the engine.
