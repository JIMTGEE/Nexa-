# Nexa

MVP of Nexa, an all-in-one social, chat, music, games and learning app (formerly the Neon Horizons prototype). See [ARCHITECTURE.md](ARCHITECTURE.md) for the product and technical plan.

React + TypeScript + Vite frontend on Supabase.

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

Email sign-up/in with a branded split-screen auth screen (icon-accented inputs, password visibility toggle, sign-in/create-account switch) and protected routes. A social feed on Home: post composer with an optional photo, video, or audio attachment (mutually exclusive per post, uploaded to Supabase Storage buckets with own-folder-only write policies), or a poll (2-4 options, one vote per user), multi-reaction posts (❤️😂🔥👏💡 in place of a single like), inline comments, and public profile pages (`/profile/:id`) with follower/following counts, a "Follows you" badge, and follow/unfollow and Message buttons — posts, reactions, comments, polls and follows are visible to every signed-in user and RLS-enforced (own-row writes only, a 10-second rate limit on posting). A persistent notification bell (top-right, on every page) with an unread badge and realtime push for new notifications; the Notifications page lists reactions, comments, new followers, and new messages with a one-tap "Mark all read," each routed via a DB trigger (`SECURITY DEFINER`, direct RPC execute revoked) on the originating insert so the client can never forge a notification for someone else. A people directory on the Chats page: browse everyone on the platform or search by name, with an inline Follow/Following button and a one-tap Message action on every row. Direct chat with optimistic send, retry without duplicates, cursor pagination, realtime updates, block, report (with an on-screen form), app-wide online/away presence dots (next to names in the people directory, chat list, and conversation header) and a live "typing…" indicator per conversation (both ephemeral — Realtime presence/broadcast, nothing persisted). Messages can also carry a photo, video, or file attachment, or a recorded voice note, stored in a *private* Storage bucket (`message-media`) whose read/upload policies check conversation membership (not public like the post-media buckets) and are served as short-lived signed URLs. Profile editing (display name). Account deletion via a service-role Edge Function (`supabase/functions/delete-account`) that re-derives identity from the caller's own token — the client never gets to say whose account to delete; deleting cascades through posts, comments, likes and follows along with everything else. One game (Goal Rush: a 10-shot timing game, scores private per player, rate-limited server-side). Learn is organized into 22 full courses (66 lessons, 3 per course) — Languages, Coding basics, Math fundamentals, Business & money basics, Web development, SQL & databases, Cybersecurity, Artificial intelligence, Personal finance & investing, Public speaking, Time management, Digital marketing, Graphic design, Photography, Nutrition, Fitness, Spanish, Writing & grammar, Critical thinking, Entrepreneurship, Career & interview skills, and Environmental sustainability. Each course page (`/learn/:courseSlug`) lists its lessons with Back/Next navigation and resume-where-you-left-off progress, plus a final graded quiz (`/learn/:courseSlug/quiz`, 8 questions, 70% to pass); passing the quiz after completing every lesson in the course automatically awards an in-app certificate issued by Nexa, viewable at a shareable `/certificates/:code` page (name, course, date — readable by any signed-in user, like a public profile). Grading and certificate issuance happen entirely server-side (`submit_quiz_attempt`, `SECURITY DEFINER`): the client only ever submits raw answer indices, never a score or pass/fail flag, and the quiz's answer key never reaches the client at all — `quizzes` has no `SELECT` policy, and `get_quiz_for_course` rebuilds each question without its `correct_index` before returning it. Music catalog and operator-curated playlists, plus private user-owned playlists (create, rename, delete, add/remove tracks from the catalog), all played through one shared app-wide player (glass now-playing bar with a progress line, icon play/pause/seek/next/prev) so only one track can ever play at once — the catalog is seeded with placeholder demo audio, since nothing with undocumented rights is shown to the app at all (enforced by RLS, not just the UI). A shared design system (warm sunset gradient accent, elevated cards, glass nav/player bars, consistent icon page headers), tab bar icons, loading skeletons, and a wider layout on tablet/desktop.

## Not built yet

Realtime feed updates, reordering or collaborative editing of user playlists, real licensed music tracks (the catalog ships empty of anything but demo audio until someone sets `rights_status` on real rows), RLS tests, Playwright flows, a moderation console to act on reports, avatar upload, and reconnect catch-up for missed realtime events. Group chat (conversations are still strictly one-to-one), voice channels, an AI assistant (including an AI Tutor), Learn levels/badges, per-course learning communities (chat room/discussion board/challenges), live classes, payments/monetization, a mobile app, and an admin panel are deliberately out of scope for now — see ARCHITECTURE.md section 2.

Keep every Supabase call inside `src/services`, and never put a service-role key in the frontend.
