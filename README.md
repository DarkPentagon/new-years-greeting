# New Year Wishes 2027

A personal New Year greeting experience built with React, TypeScript, Vite, Supabase Edge Functions, and Netlify.

## Modular project structure

- `src/app`: application composition.
- `src/components`: shared UI components (reserved for cross-feature components).
- `src/config`: typed public environment configuration.
- `src/features/personal-greetings`: greeting UI, hooks, services, and types.
- `src/lib`: shared clients and integrations.
- `src/styles`: global styles and design tokens.
- `supabase/functions/personal-new-year-greeting-preview`: modular Preview Edge Function source.

## Local setup

1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set the Supabase project URL, publishable/anon key, and Preview function URL.
5. Run `npm run dev`.

## Environment variables

- `VITE_SUPABASE_URL`: public Supabase project URL.
- `VITE_SUPABASE_ANON_KEY`: publishable/anon key only.
- `VITE_NEW_YEAR_GREETING_FUNCTION_URL`: Preview Edge Function URL.

Never put a Supabase service-role key in a Vite variable or browser bundle. Keep privileged keys in Supabase Edge Function secrets.

## Netlify

Build command: `npm run build`
Publish directory: `dist`
Node version: 20

Connect this repository to Netlify and configure the environment variables in Netlify site settings. Use branch/Deploy Previews for review.

## Supabase

The frontend calls the Preview-only `personal-new-year-greeting-preview` Edge Function, which reads from `preview_new_year_greetings`. Do not point this application at the Christmas greeting function or alter Christmas data/functions.

The function source is stored separately under `supabase/functions`. Review and deploy it intentionally; a Git commit does not deploy Supabase changes automatically.

## Release policy

Production is not approved by this setup. Build and test a Netlify Deploy Preview first, verify all five greeting tones, mobile layout, copy/share behavior, and backend responses, then request explicit Production approval.
