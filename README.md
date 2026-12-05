# Nexaura

MVP of Nexaura, an all-in-one chat, music, games and learning app (formerly the Neon Horizons prototype). See [ARCHITECTURE.md](ARCHITECTURE.md) for the product and technical plan.

React + TypeScript + Vite frontend on Supabase. This repo implements the chat vertical slice from the plan; Music, Games and Learn are placeholders.

## Run it
1. Create a Supabase project (use separate ones for staging and production).
2. `npm ci`
3. `cp .env.example .env.local` and fill in the project URL and anon key.
4. Apply the schema: `supabase link --project-ref <ref>` then `supabase db push`.
5. `npm run dev`. Create two accounts (use two browsers) to try chat.

Checks: `npm run typecheck`, `npm test`, `npm run build`.

## Built
Email sign-up/in, protected routes, accessible responsive shell, direct chat with optimistic send, retry without duplicates, cursor pagination, realtime updates, block, and RLS on every table.

## Not built yet
Account deletion (needs an Edge Function with the service role), report UI (`reportUser` service exists), RLS tests, Playwright flows, music, game, lessons, moderation console, rate limiting, and reconnect catch-up for missed realtime events.

Keep every Supabase call inside `src/services`, and never put a service-role key in the frontend.
