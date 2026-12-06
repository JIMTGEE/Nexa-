# Deployment guide

This repository deploys the Vite/React frontend as a Render Static Site and uses Supabase for authentication, PostgreSQL, and Realtime. Render hosts the frontend; Supabase hosts the backend. Deployment requires access to the Render and Supabase dashboards and is not completed just by committing these files.

## 1. Create/configure Supabase

1. Create a Supabase project for the target environment. Use separate projects for staging and production.
2. Install the Supabase CLI using the official installation instructions: https://supabase.com/docs/guides/cli
3. From the repository root, authenticate and link the project:

   ```sh
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

4. Review the SQL migration in `supabase/migrations/` before applying it, then push migrations:

   ```sh
   supabase db push
   ```

5. In Supabase Project Settings, copy the project URL and the **anon/public** client key. Never use the `service_role` key in this frontend or in Render's public build environment.
6. Deploy the `delete-account` Edge Function, which account deletion in Settings depends on:

   ```sh
   supabase functions deploy delete-account
   ```

   No extra secrets to set — `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided to every Edge Function automatically. Leave JWT verification on its default (enabled); the function relies on the platform rejecting an unauthenticated request before its own code runs.
7. Configure Supabase Auth URL settings after Render provides the deployed URL:
   - Site URL: the production Render URL.
   - Redirect URLs: include the production URL and any explicitly used staging/preview URLs.
   - Keep local development URLs only as needed.

Do not run schema changes against production until they have been reviewed and tested in a separate project. Keep migrations committed and use the same migration history across environments.

## 2. Deploy the frontend to Render

The root `.render.yaml` defines a static site named `nexa`, runs `npm ci && npm run build`, publishes `dist`, and rewrites client-side routes to `index.html` for React Router.

1. Push this repository to GitHub and make sure the intended branch contains the deployment files.
2. In Render, choose **New → Blueprint**, connect `JIMTGEE/Nexa-`, and select the branch to deploy. Alternatively, create a Static Site manually using the same build command and publish directory.
3. Set these site environment variables in Render before/at the first build:

   | Variable | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase project URL, e.g. `https://PROJECT_REF.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key for that project |

   These `VITE_` values are included in browser-delivered assets. The anon key is intended for client use only when database access is protected by correct RLS policies. Never add a service-role key, database password, or other secret to a `VITE_` variable.
4. Deploy and wait for the Render build to complete. Open the Render URL and test sign-up/sign-in and chat using separate accounts/browsers.
5. Add the final Render URL to Supabase Auth redirect allowlists. Re-test confirmation and password-reset links if enabled.

The Blueprint declares the two environment variables with `sync: false`, so provide their values in Render's dashboard. Vite reads them at build time; changing them requires a new build/deploy.

## 3. Local validation

```sh
npm ci
npm run typecheck
npm test
npm run build
```

For local Supabase development, start the local stack with the Supabase CLI and populate `.env.local` from `.env.example`. Never commit `.env.local` or real credentials.

## 4. Post-deploy checklist

- Confirm the migration has been applied to the intended Supabase project.
- Confirm RLS is enabled and policies restrict each user's data; test as a non-member as well as a conversation member.
- Verify Supabase Auth site/redirect URLs match the deployed environment.
- Confirm Render has only the project URL and anon/public key, not privileged credentials.
- Test direct navigation/reload on a nested app route, authentication, chat, realtime reconnect, and sign-out.
- Test reporting a user from a conversation, and — on a throwaway test account — deleting the account; confirm its row disappears from `profiles` and the `delete-account` function is reachable before relying on it.
- Review Render build logs and Supabase logs for errors; do not share logs containing credentials or personal data.
- Configure a custom domain and update Supabase Auth URLs only after DNS/HTTPS is working.

## Responsibilities and limitations

This repository setup prepares deployment configuration; it does not create cloud projects, enter credentials, apply migrations, or publish the app. Those steps require signing in to Render and Supabase. Do not treat successful deployment as a security review: review and test RLS policies, auth settings, backups, and abuse controls before inviting real users.
