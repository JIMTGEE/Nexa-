# Nexaura

MVP of Nexaura, an all-in-one chat, music, games and learning app (formerly the Neon Horizons prototype). See [ARCHITECTURE.md](ARCHITECTURE.md) for the product and technical plan.

React + TypeScript + Vite frontend on Supabase. This repo implements the chat vertical slice; Music, Games and Learn are placeholders.

## Run locally

1. Create a Supabase project (use separate projects for staging and production).
2. `npm ci`
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon/public key.
4. Install the Supabase CLI, then run `supabase link --project-ref <ref>` and `supabase db push` to apply migrations to the linked project.
5. Run `npm run dev`. Create two accounts (use two browsers) to try chat.

## Checks

```sh
npm run typecheck
npm test
npm run build
```

## Deploy

Deployment configuration for Render Static Sites and Supabase is in [DEPLOYMENT.md](DEPLOYMENT.md). The root `.render.yaml` provides a Render Blueprint, and `supabase/config.toml` configures the Supabase CLI project. You must connect the repository and supply the Supabase URL and anon/public key in Render; this repository cannot deploy cloud resources or apply migrations on your behalf.

## Built

Email sign-up/in, protected routes, accessible responsive shell, direct chat with optimistic send, retry without duplicates, cursor pagination, realtime updates, block, and RLS on every table.

## Not built yet

Account deletion (needs an Edge Function with the service role), report UI (`reportUser` service exists), RLS tests, Playwright flows, music, game, lessons, moderation console, rate limiting, and additional production hardening.

Keep every Supabase call inside `src/services`, and never put a service-role key in the frontend.
