# Finance Corporation Invoice Tracker

An invoice and revenue dashboard built with Next.js, TypeScript, Tailwind CSS, PostgreSQL, and Kinde authentication. It is a prototype based on the Next.js dashboard course, with invoice management and customer purchase-history features.

![Kinde login screen](./public/images/login-kinde.png)

## Features

- Kinde sign-in and sign-out
- Invoice creation, editing, deletion, search, and pagination
- Dashboard revenue summaries and charts
- Customer profile cards with invoice activity
- PostgreSQL access through `pg`, using Supabase as the hosted database
- Periodic Kinde user-status checks for signed-in users

## Requirements

- Node.js 20 LTS or later and npm
- A Supabase project with PostgreSQL enabled
- A Kinde application
- A Vercel account for deployment

## 1. Clone and install

```bash
git clone https://github.com/kingstondoesit/finco-invoice-tracker.git
cd finco-invoice-tracker
npm ci
```

Create a local environment file from the example. In PowerShell:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux:

```bash
cp .env.example .env.local
```

Fill in `.env.local` before starting the application. Do not commit `.env.local` or put secrets in `NEXT_PUBLIC_*` variables.

## 2. Configure Supabase

Create a Supabase project and copy its PostgreSQL connection URI from the project's **Connect** panel. Set it as `DATABASE_URL`; this application uses a PostgreSQL connection string, not Supabase's REST API URL, anon key, or service-role key.

For Vercel/serverless deployments, use Supabase's pooler connection URI when available (the transaction pooler is generally the appropriate choice). The shared `pg` pool is intentionally small, but every serverless instance can have its own pool. Keep the connection string password URL-encoded if it contains reserved characters.

The database must have the `users`, `customers`, `invoices`, and `revenue` tables before the dashboard can use it. This repository does not yet include a versioned production-migration system. The `/seed` endpoint creates those tables and inserts the course's demo records, but it is unauthenticated and is for disposable development databases only. Do not call or expose it as a production initialization mechanism.

## 3. Configure Kinde

Create a Kinde application for the environment and copy its issuer URL, client ID, and client secret into `.env.local`. The regular application client ID/secret are distinct from the Management API M2M credentials used by the user-status monitor.

Add these exact redirect URLs to the Kinde application's allowed callback and logout URL lists:

| Environment | Callback URL | Post-logout URL |
| --- | --- | --- |
| Local development | `http://localhost:3000/api/auth/kinde_callback` | `http://localhost:3000` |
| Vercel production | `https://<your-domain>/api/auth/kinde_callback` | `https://<your-domain>` |

Use the exact scheme, hostname, port, and path. Add both the Vercel production hostname and any custom domain you use. For previews, add the relevant preview URL(s) in Kinde as needed.

The user-status monitor calls Kinde's Management API. Configure either:

- A Kinde M2M client ID and secret with permission to read users; this is preferred.
- The legacy `KINDE_API_TOKEN`, if you already use one.

Without one of these, the user-status endpoint cannot verify account status. The optional `npm run sync-kinde-urls` helper can also update Kinde application URLs, but it is not part of the build and requires Management API permissions to update application authentication URLs.

## 4. Environment variables

See [`.env.example`](./.env.example) for a copyable local template.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase PostgreSQL connection URI |
| `KINDE_ISSUER_URL` | Yes | Kinde environment issuer URL, for example `https://<tenant>.kinde.com` |
| `KINDE_CLIENT_ID` | Yes | Kinde web application client ID |
| `KINDE_CLIENT_SECRET` | Yes | Kinde web application client secret |
| `KINDE_SITE_URL` | Recommended | Canonical production origin. Vercel previews always use their own `VERCEL_URL`. |
| `KINDE_POST_LOGIN_REDIRECT_URL` | Recommended | Where Kinde returns users after login; normally the dashboard URL. Previews use their own dashboard URL. |
| `KINDE_POST_LOGOUT_REDIRECT_URL` | Recommended | Where Kinde returns users after logout; normally the site origin. Previews use their own origin. |
| `KINDE_M2M_CLIENT_ID` and `KINDE_M2M_CLIENT_SECRET` | Required for status checks unless using the legacy token | Kinde Management API client credentials |
| `KINDE_API_TOKEN` | Legacy alternative | Static Management API token; prefer M2M credentials |

`VERCEL`, `VERCEL_URL`, and `VERCEL_PROJECT_PRODUCTION_URL` are supplied by Vercel and should not be added manually. `VERCEL_URL` is unique to a deployment; the app uses `VERCEL_PROJECT_PRODUCTION_URL` as the production fallback and always uses `VERCEL_URL` for previews, even if production Kinde URLs are also configured. This keeps production on its stable project domain and ensures a preview sign-in returns to the preview that initiated it.

## 5. Run locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in through Kinde and use the dashboard. To load the sample schema and records, point `DATABASE_URL` at a disposable development database, then request `http://localhost:3000/seed` once. The seed endpoint is unauthenticated; never use it against a production database.

Useful project commands:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm start
```

`npm start` serves the most recent production build.

## 6. Deploy to Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Keep the project root at the repository root and use the Next.js framework preset.
3. Add the required variables from `.env.example` in **Project Settings → Environment Variables**. Set production redirect URLs for Production only; preview deployments derive their own URLs automatically. Do not copy production secrets into untrusted previews.
4. Set `DATABASE_URL` to the Supabase PostgreSQL pooler URI. For the production domain `https://finco-tracker.vercel.app`, set:

   ```text
   KINDE_SITE_URL=https://finco-tracker.vercel.app
   KINDE_POST_LOGIN_REDIRECT_URL=https://finco-tracker.vercel.app/dashboard
   KINDE_POST_LOGOUT_REDIRECT_URL=https://finco-tracker.vercel.app
   ```

   Use your custom production domain instead if it is the canonical URL. Do not use the generated deployment hostname (for example, `dashboard-next-...vercel.app`) for production redirects. Preview deployments ignore these production URLs and use their own `VERCEL_URL`.
5. Add the matching production callback URL `https://finco-tracker.vercel.app/api/auth/kinde_callback` and logout URL `https://finco-tracker.vercel.app` to the Kinde application's allowlists. Also allow the preview callback URL(s) and origin(s) used by Vercel previews; Kinde must accept the preview callback domain for preview sign-in to complete.
6. Use the `npm run build` build command. The lockfile-based local install command is `npm ci`; keep the lockfile committed whenever dependencies change.
7. After deployment, test Kinde login/logout, dashboard queries, invoice changes, and customer history.

Kinde's state cookie is origin-bound. The domain where login starts must match the callback domain; otherwise Kinde can return `state-not-found-error`. Vercel environment changes are applied at build time, so redeploy after updating these values.

The build does not automatically call the Kinde Management API. To explicitly run the optional URL-sync helper in a Vercel environment, use `npm run sync-kinde-urls` with valid M2M credentials and the required application-management permission. For most deployments, configuring the allowlisted URLs directly in Kinde is simpler and avoids requiring management credentials during builds.

## Troubleshooting

- **Kinde `redirect_uri` or `state-not-found-error`:** Confirm the app's health-check `redirectURL`, `postLoginRedirectURL`, and `postLogoutRedirectURL` all use the intended origin. The callback URL in Kinde must exactly match that host and `/api/auth/kinde_callback`; redeploy after changing Vercel environment variables.
- **Kinde Management API `401`:** Verify the M2M client ID/secret belong to the same Kinde environment as `KINDE_ISSUER_URL` and have the required API permissions.
- **Database connection or pool-limit errors:** Verify `DATABASE_URL` is a PostgreSQL URI for the correct Supabase project; use the Supabase pooler for serverless deployments.
- **Dashboard reports missing tables:** The connected database has not been provisioned. Do not use the public `/seed` endpoint on production; provision schema through a controlled database migration process.
