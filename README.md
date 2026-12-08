# Nexa

MVP of Nexa, an all-in-one social, chat, music, games and learning app (formerly the Neon Horizons prototype). See [ARCHITECTURE.md](ARCHITECTURE.md) for the product and technical plan.

React + TypeScript + Vite frontend on Supabase. This repo implements the chat, games and learning vertical slices from the plan; Music is still a placeholder.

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

Email sign-up/in with a branded split-screen auth screen (icon-accented inputs, password visibility toggle, sign-in/create-account switch) and protected routes. A social feed on Home: post composer, likes, inline comments, and public profile pages (`/profile/:id`) with follower/following counts and a follow/unfollow button — posts, likes, comments and follows are visible to every signed-in user and RLS-enforced (own-row writes only, a 10-second rate limit on posting). Direct chat with optimistic send, retry without duplicates, cursor pagination, realtime updates, block, report (with an on-screen form), and a "View profile" link from search results and conversation headers. Profile editing (display name). Account deletion via a service-role Edge Function (`supabase/functions/delete-account`) that re-derives identity from the caller's own token — the client never gets to say whose account to delete; deleting cascades through posts, comments, likes and follows along with everything else. One game (Goal Rush: a 10-shot timing game, scores private per player, rate-limited server-side). Two lessons (Twi greetings, French basics) with Back/Next navigation and resume-where-you-left-off progress. Music catalog and playlists, played through one shared app-wide player (glass now-playing bar with a progress line, icon play/pause/seek/next/prev) so only one track can ever play at once — seeded with placeholder demo audio, since nothing with undocumented rights is shown to the app at all (enforced by RLS, not just the UI). A shared design system (gradient accent, elevated cards, glass nav/player bars, consistent icon page headers), tab bar icons, loading skeletons, and a wider layout on tablet/desktop.

## Not built yet

A dedicated discover/explore page for finding people to follow beyond the existing name search, notifications, photo attachments on posts (posts are text-only for now), realtime feed updates, real licensed music tracks (the catalog ships empty of anything but demo audio until someone sets `rights_status` on real rows), RLS tests, Playwright flows, a moderation console to act on reports, avatar upload, and reconnect catch-up for missed realtime events. Calls and payments are out of scope for the MVP — see ARCHITECTURE.md section 2.

Keep every Supabase call inside `src/services`, and never put a service-role key in the frontend.
