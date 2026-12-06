# Nexaura — Product & Technical Architecture

> **Working product name:** Nexa (this plan was written under an earlier working name, Nexaura; mentions of "Nexaura" below are historical).
>
> **Repository:** `JIMTGEE/Nexa-` (renamed from `neon-horizons`, then `Nexaura-`).
>
> **Status:** Architecture and phased delivery plan. The chat vertical slice, one lightweight game (Goal Rush), a small set of lessons, and the music catalog/player are implemented; see README.md for the current built/not-built list. This document does not otherwise claim that the features below are already implemented.

## 1. Product vision

Nexaura brings conversations, audio discovery, lightweight games, learning, and eventually voice/video calls into one mobile-first experience. The product should feel cohesive without trying to build every feature at full scale in its first release.

### Product principles

- Deliver a useful, safe core before expanding into many feature areas.
- Treat privacy, security, accessibility, and reliability as product requirements.
- Make user-generated content and social features opt-in and controllable.
- Use managed infrastructure early; introduce custom services only when real requirements justify them.
- Keep media licensing and third-party service costs visible in product decisions.

## 2. Scope and release phases

### Phase 0 — Foundation

- Confirm product name, target audience, launch region, supported platforms, and age policy.
- Create visual design tokens and accessible responsive components.
- Establish repository structure, CI, environments, code review, error reporting, and secrets management.
- Document data classification, retention, moderation, backup, and incident-response policies.

### Phase 1 — MVP

The MVP should validate whether users want a unified app for social interaction, lightweight entertainment, and learning. Keep the scope intentionally small:

1. **Accounts and profiles:** email-based sign-up/sign-in, sign-out, profile name/avatar, account deletion, and basic privacy settings.
2. **Direct messaging:** one-to-one conversations, text messages, timestamps, optimistic UI, delivery/error state, and real-time updates. Start with text only; no public rooms or file attachments.
3. **Music discovery:** curated catalog of licensed or explicitly authorized tracks, track detail, play/pause, seek, and a small set of curated playlists. Do not scrape or redistribute copyrighted content.
4. **One lightweight game:** a simple client-side game with score history stored for the signed-in user. Avoid competitive rankings until abuse prevention is designed.
5. **One learning flow:** a small set of lessons and per-user completion/resume state.
6. **Responsive app shell:** Home, Chats, Music, Games, Learn, and Settings navigation; loading, empty, offline, and error states.
7. **Safety basics:** block/report user, rate limits, input validation, and an operator path to review reports.

**Explicitly out of MVP:** real voice/video calls, public social feeds, user uploads, payments, creator monetization, large-scale recommendations, group chat, and unrestricted user-generated audio. These add substantial operational, safety, legal, and cost requirements.

### Phase 2 — Beta

- Conversation search, read state, typing indicators, and carefully scoped group conversations.
- Push notifications with user controls and quiet hours.
- More lessons and games; saved playlists and favorites.
- Moderation console, appeal workflow, spam/abuse detection, and stronger account recovery.
- Product analytics with consent and privacy review; feature flags and controlled rollout.
- Performance, accessibility, and security testing with a small invited cohort.

### Phase 3 — Complete multi-feature product

Add only when usage, staffing, compliance, and budget support them:

- Voice/video calls using a specialist WebRTC provider or a separately operated media stack.
- Media uploads and creator/artist tools, with rights verification, moderation, storage and transcoding pipelines.
- Group chat, communities, presence, richer notification preferences, and discovery.
- Recommendations and personalization with clear controls and privacy boundaries.
- Subscriptions or purchases through appropriate platform/payment integrations, including entitlement and refund handling.
- Localization, regional data requirements, disaster recovery, and a formal support operation.

“Complete” is an evolving product state, not a promise to ship every feature. Each expansion should have a user need, owner, launch criteria, and support plan.

## 3. Recommended MVP architecture

### Preferred first implementation: managed backend

For a small team and an early product, use **Supabase** as the initial managed platform:

- PostgreSQL for application data.
- Supabase Auth for identity and sessions.
- Row Level Security (RLS) for user-scoped access control.
- Realtime for messaging updates, subject to load and privacy testing.
- Supabase Storage only for approved profile assets in MVP.
- Edge Functions for trusted operations that cannot safely run in the browser.

The frontend should access data through a small typed data-access layer, not scatter provider SDK calls throughout UI components. Keep business rules and authorization in database policies and trusted server-side code. Never treat a hidden UI control as access control.

### Logical architecture

```text
Mobile browser / desktop browser
        |
        | HTTPS; authenticated requests
        v
Responsive web client
  - app shell and accessible UI
  - feature modules
  - typed API/data-access layer
  - local transient cache and offline/error states
        |
        +---- Auth provider
        +---- PostgreSQL + RLS
        +---- Realtime channel (chat events)
        +---- Object storage (approved assets)
        +---- Edge/server functions (trusted workflows)
        |
        +---- Optional external services (licensed music, email, analytics)
```

A single web application and managed backend are sufficient for MVP. Do not begin with microservices. Keep clean module boundaries so components can be separated later if scale or team ownership requires it.

### Suggested technology choices

- **Frontend:** TypeScript with React and a Vite-based app; use a routing library and a tested accessible component system. If SEO-first public pages become important, consider a framework with server rendering later.
- **Styling:** CSS Modules or a consistent utility/component approach, design tokens, responsive layout, and reduced-motion support.
- **Backend:** Supabase (PostgreSQL, Auth, RLS, Realtime, Storage, Edge Functions).
- **Validation:** shared schema validation at client boundaries and trusted server-side boundaries.
- **Testing:** unit/component tests, database/RLS tests, and Playwright end-to-end flows.
- **Hosting:** static frontend hosting with preview deployments; managed Supabase environments for development, staging, and production.

These are recommendations, not hard dependencies. Reassess after an MVP spike, especially if team skills, deployment region, compliance needs, or realtime limits point elsewhere.

## 4. Repository layout

```text
.
├── ARCHITECTURE.md
├── README.md
├── package.json
├── src/
│   ├── app/                 # router, providers, app shell
│   ├── components/          # shared accessible UI
│   ├── features/
│   │   ├── auth/
│   │   ├── chat/
│   │   ├── music/
│   │   ├── games/
│   │   ├── learning/
│   │   └── settings/
│   ├── lib/                 # config, validation, utilities
│   ├── services/            # typed backend/data-access adapters
│   ├── styles/              # tokens and global styles
│   └── test/                # test setup and fixtures
├── supabase/
│   ├── migrations/          # versioned SQL schema and RLS policies
│   ├── functions/           # trusted server-side operations
│   └── seed.sql             # non-sensitive local/demo data
├── e2e/                     # Playwright user journeys
└── .github/workflows/       # lint, typecheck, tests, build, security checks
```

Keep credentials out of the repository. Commit an `.env.example` containing variable names and safe placeholders only; use deployment secrets for actual values.

## 5. Initial data model

Use UUID primary keys, UTC timestamps, foreign keys, indexes for common access paths, and explicit deletion/retention rules. Names are illustrative and should be refined in migrations.

### Identity and profiles

- `profiles`: `id` (same UUID as auth user), `display_name`, `avatar_path`, `created_at`, `updated_at`.
- Keep private account/security fields in the identity provider or a restricted table, not a publicly readable profile row.

### Messaging

- `conversations`: `id`, `kind` (MVP: direct), `created_at`, `updated_at`.
- `conversation_members`: `conversation_id`, `user_id`, `joined_at`, `last_read_at`, `blocked_at` as appropriate; unique membership constraint.
- `messages`: `id`, `conversation_id`, `sender_id`, `body`, `created_at`, optional `edited_at` and `deleted_at`.
- Add indexes for member lookup and conversation message pagination, such as `(conversation_id, created_at, id)`.
- Use cursor pagination; do not load an entire conversation history at once.

### Music catalog

- `tracks`: `id`, `title`, `artist_name`, `artwork_path`, `playback_reference`, `rights_status`, `published_at`.
- `playlists`, `playlist_tracks`: curated playlist metadata and ordered track membership.
- Store provider/licensing references and allowed playback regions where applicable. Do not expose private storage paths or provider credentials.

### Games and learning

- `game_scores`: `id`, `user_id`, `game_id`, `score`, `created_at`; validate score submissions and rate-limit writes.
- `lessons`: `id`, `title`, `content_reference`, `published_at`, `version`.
- `lesson_progress`: `user_id`, `lesson_id`, `status`, `progress`, `updated_at`; unique `(user_id, lesson_id)`.

### Safety and operations

- `user_blocks`: `blocker_id`, `blocked_id`, `created_at`.
- `reports`: reporter, target reference, category, description, status, timestamps; highly restricted access.
- Audit important administrative actions without logging message contents or secrets unnecessarily.

## 6. API and event boundaries

For MVP, use the backend client for well-scoped database operations under RLS, and server/Edge Functions for trusted actions. Keep a stable application-facing service interface so the backend implementation can be changed without rewriting the UI.

Illustrative operations:

```text
Auth:         signUp, signIn, signOut, getCurrentProfile, deleteAccount
Chat:         listConversations, listMessages(cursor), sendMessage, markRead, subscribe
Music:        listCuratedPlaylists, listTracks, getPlaybackReference
Games:        submitScore, listMyScores
Learning:     listLessons, getProgress, updateProgress
Safety:       blockUser, reportUser
```

Rules:

- Validate and normalize all user input. Enforce message size and request limits.
- The backend derives the acting user from the verified session; never accept a client-supplied user ID as proof of identity.
- A message insert is allowed only if the authenticated sender is an active member of the conversation.
- A user can read only conversations to which they belong and only the permitted profile fields of other participants.
- Realtime subscriptions must apply the same authorization boundaries as reads.
- Use idempotency or duplicate protection for retried writes where needed.
- Return safe, actionable errors; do not expose stack traces, tokens, or database internals.

## 7. Security, privacy, and safety requirements

- Enable RLS on every user-accessible table and write deny-by-default policies.
- Test policies as anonymous, owner, conversation member, non-member, blocked user, and administrative roles.
- Keep service-role credentials exclusively in trusted server environments.
- Use TLS, secure session handling, least privilege, secret rotation, dependency updates, and environment separation.
- Rate-limit sign-in, message sending, report creation, and score submission; add abuse monitoring.
- Support account export/deletion and document data retention, backups, and deletion propagation.
- Minimize analytics data; avoid recording message contents, passwords, tokens, or sensitive identifiers in logs.
- Provide block/report tools and a defined moderation response process before opening social features broadly.
- Decide age rating and applicable privacy, consumer, copyright, and data-protection obligations before launch; obtain qualified legal advice where needed.
- Do not claim end-to-end encryption unless it is implemented, reviewed, and correctly communicated.

## 8. Realtime, media, and future calls

### Chat

Use realtime notifications to update conversations, but retain database-backed history as the source of truth. Reconnect by fetching messages after the last known cursor. Show sending, sent, and failed states. Handle duplicate events safely.

### Audio

Use a licensed catalog or content for which the project has explicit distribution rights. Prefer provider playback SDKs or approved streams. The frontend player should have one shared state owner, and UI controls should reflect actual media events. Lazy-load artwork/audio and avoid autoplay with sound.

### Calls (post-MVP)

Real calls require WebRTC media, signaling, permissions, call lifecycle, and often TURN relays. Prefer a managed provider for an initial implementation, with a privacy/security and cost review. Do not equate changing a status label with a real call. Add explicit incoming-call consent, mute/camera controls, connection failure recovery, and abuse reporting.

## 9. UX, responsiveness, and accessibility

- Design mobile-first; support narrow phones, landscape, tablet, desktop, zoom, and safe-area insets.
- Use semantic landmarks, clear heading order, keyboard navigation, visible focus, and accessible names for icon controls.
- Meet WCAG 2.2 AA as a target; verify color contrast, text resizing, reduced motion, and screen-reader behavior.
- Provide loading, empty, offline, permission-denied, and error states for each feature.
- Ensure fixed navigation never covers content or keyboard-focused controls.
- Use responsive typography/layout rather than fixing the entire document to a phone-width body.
- Avoid emoji as the sole meaning of a control; pair icons with text or accessible labels.

## 10. Performance and efficiency

- Load feature routes and heavy assets on demand.
- Paginate messages and catalog results; select only fields the UI needs.
- Add database indexes from observed query patterns and inspect query plans.
- Cache safe, mostly-static catalog data with clear invalidation; do not cache private data across users.
- Optimize images, use responsive formats, lazy-load below-the-fold media, and avoid unnecessary rerenders.
- Establish budgets for initial JavaScript, image payloads, and key interaction latency; measure on low-end mobile devices.
- Use a single audio player state and clean up subscriptions, timers, and listeners on route changes.

## 11. Environments, delivery, and observability

### Environments

- **Local:** local frontend and database/functions; seeded synthetic data.
- **Preview/staging:** isolated project and non-production accounts/data.
- **Production:** restricted access, backups, monitoring, and reviewed migrations.

Never use real user data in local fixtures. Apply schema changes through versioned migrations and test them before production.

### CI/CD checks

On every pull request: formatting, lint, type checking, unit/component tests, RLS/database tests, production build, dependency/security scan, and essential end-to-end flows. Deploy previews for review. Production deployment should require approved changes and successful checks.

### Observability

Track availability, API/database errors, realtime reconnects, message-send success, client crashes, and performance percentiles. Use privacy-conscious analytics for product questions. Define alert ownership, severity, and incident response before public launch.

## 12. Testing strategy and MVP acceptance criteria

### Test layers

- **Unit:** validation, formatting, message state, player state, game scoring, progress calculations.
- **Component:** keyboard behavior, responsive states, accessible labels, loading/error/empty states.
- **Database/security:** RLS policies for allowed and denied access; migration and constraint tests.
- **End-to-end:** register/login, create/open a conversation, send and receive a message, play an authorized track, save a score, resume a lesson, sign out, delete account.
- **Manual device checks:** iOS/Android browsers, desktop browsers, keyboard-only, and at least one screen reader.

### MVP is ready for a limited launch when

- Core journeys work on supported mobile and desktop browsers.
- No user can read or alter another user's private data by changing client parameters.
- RLS, account deletion, blocking, and reporting behavior have tests.
- There are no critical/high unresolved security issues.
- Errors, offline state, and retries do not lose or silently duplicate messages.
- Audio catalog rights are documented for every included track.
- Accessibility and performance checks meet agreed launch thresholds.
- Support/moderation ownership, backup recovery, and incident procedures are documented.

## 13. Delivery milestones

1. **Product decisions:** audience, MVP success metric, brand clearance, legal/music rights, supported devices.
2. **Foundation:** scaffold TypeScript app, design system, router, CI, local backend, staging/production separation.
3. **Identity:** authentication, profile, RLS baseline, account deletion.
4. **Chat vertical slice:** schema, policies, conversation UI, paginated history, realtime updates, block/report.
5. **Engagement slices:** curated music player, one game, one learning flow, saved progress.
6. **Hardening:** accessibility, performance, threat review, moderation workflow, monitoring, backups, beta feedback.
7. **Beta launch:** gradual rollout, measure activation/retention and core journey reliability; prioritize based on evidence.
8. **Expansion:** choose the next feature by user demand and operating readiness; calls are a separate project milestone.

## 14. Decisions still required

Before implementation, confirm:

- Whether **Nexaura** is the desired product name; check domain, app-store, and trademark availability before public branding.
- Target audience, age range, launch geography, and platform priorities.
- Whether music is curated external playback, licensed streaming, or creator-uploaded content.
- Authentication methods and account recovery expectations.
- Moderation/support ownership and acceptable response times.
- MVP success measures, budget, team size, and monthly infrastructure ceiling.
- Whether the first release should be a responsive web app or a native/mobile app.

---

**Naming note:** Nexa is the current working name; it is not a claim of trademark or domain availability — that check from section 14 is still open. The GitHub repository is `JIMTGEE/Nexa-`.
