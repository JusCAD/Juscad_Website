# JusCAD platform deployment

The application builds without service credentials, but authentication, forms, blog administration, retention cleanup, and Turnstile require the following production setup.

## 1. Supabase

1. Create a Supabase project and run `supabase/migrations/20260912000000_platform.sql` in the SQL editor or through the Supabase CLI.
2. In Authentication settings, set the site URL to `https://juscad.com` and add `https://juscad.com/auth/callback` plus the explicit local and Vercel preview callback URLs used by the team.
3. Enable email/password authentication with email confirmation.
4. Enable Google authentication and provide its OAuth client ID and secret. Register `https://juscad.com/auth/callback` in the Google OAuth configuration.
5. After the first administrator has signed up and verified their email, promote only that account:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'ADMIN_EMAIL_HERE');
```

Never expose the service-role key or allow role updates from account metadata.

## 2. Vercel environment

Copy the names from `.env.example` into Preview and Production project settings. Public keys may use the `NEXT_PUBLIC_` prefix; every other value must remain server-only.

Required for the complete production flow:

- `NEXT_PUBLIC_SITE_URL=https://juscad.com`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`
- `RATE_LIMIT_SALT` — generate a long random value
- `CRON_SECRET` — generate a separate long random value
- `RESEND_API_KEY`
- `JUSCAD_NOTIFICATION_EMAIL=enquire@juscad.com`
- `GOOGLE_SHEETS_SPREADSHEET_ID` and `GOOGLE_SHEETS_API_KEY` while dual-writing remains enabled

Enable Web Analytics and Speed Insights in the Vercel project dashboard. `vercel.json` invokes the retention endpoint daily; Vercel sends `CRON_SECRET` as its bearer credential.

## 3. Cloudflare Turnstile and email

Create a Turnstile widget for `juscad.com` and the preview hosts. The forms use managed, interaction-only presentation but always validate tokens on the server in production.

Verify `juscad.com` in Resend and ensure `noreply@juscad.com` can send. Google Sheets is a temporary secondary delivery; Supabase is the source of truth.

## 4. Release checks

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
npm audit --omit=dev
```

Review the Privacy Policy and Terms with qualified Indian counsel before the production release. After deployment, verify an email signup, Google signup, normal-user access, administrator blog publishing, all three forms, the retention cron, Analytics, and Speed Insights.

## 5. Redeploy in a new account (short)

The full procedure for the whole platform is in `docs/operations/redeploy-anywhere.md` in `JusCAD/juscad-v2` (on `main` once merged: https://github.com/JusCAD/juscad-v2/blob/main/docs/operations/redeploy-anywhere.md). This section covers the website only.

- Create the Vercel project from this repository. Set every variable below in Preview and Production. Server-only values must not use the `NEXT_PUBLIC_` prefix.
- Public: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_JUSCAD_API_URL`.
- Server-only: `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_SALT`, `CRON_SECRET`, `RESEND_API_KEY`, `JUSCAD_NOTIFICATION_EMAIL`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SHEETS_API_KEY`, `JUSCAD_API_URL`.
- `JUSCAD_API_URL` and `NEXT_PUBLIC_JUSCAD_API_URL` were missing from section 2 above; they are needed for the pricing and API keys pages. Use the new API address (default `https://api.juscad.com`).
- Supabase: run `supabase/migrations/20260912000000_platform.sql` in the new project, set the auth site URL and callbacks (section 1), and promote the first admin by SQL.
- Pricing and plans: the site shows only the free tier for now and says "Paid tier coming soon". Prices come from the API; do not add prices here.
- Checks before merge: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:e2e`, `npm audit --omit=dev`.
