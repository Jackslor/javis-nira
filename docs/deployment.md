# Javis / Nira — Deployment Guide

**Phase:** 8 (DevOps & launch prep)  
**Last updated:** June 2026

This document separates what is **already prepared in the repo** from what **requires your confirmation** before any external platform is connected.

---

## What the agent does locally (no external accounts)

| Item | Status |
|------|--------|
| CI workflow (`.github/workflows/ci.yml`) | Done — lint, typecheck, test, build |
| `.env.example` with all variables documented | Done |
| `docs/test-plan.md` manual QA checklist | Done |
| `docs/security.md` pre-deploy review | Done |
| `CHANGELOG.md` | Done |
| This deployment guide + rollback steps | Done |

**Not done automatically** (needs your go-ahead):

- Creating or linking a **Vercel** project
- Creating or linking a **Supabase production** project
- Pushing to **GitHub** remote
- Setting production secrets in any dashboard
- Running `vercel deploy` or `supabase link`

---

## Platform plan (for your confirmation)

### Vercel — what we would use it for

| Purpose | Details |
|---------|---------|
| Host the Next.js app | Auto-build from `main` branch on GitHub |
| Environment variables | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (and optional server keys) |
| Preview deployments | One URL per PR (optional) |
| Production URL | e.g. `javis-nira.vercel.app` or your custom domain |

**What we would NOT do on Vercel:**

- Store `SUPABASE_SERVICE_ROLE_KEY` unless a server feature needs it (MVP uses anon + RLS)
- Enable `DEV_BYPASS_AUTH` in production (must stay unset or `false`)

**Typical steps when you approve** (you or agent with your login):

1. Import GitHub repo in [Vercel dashboard](https://vercel.com/new)
2. Root directory: `javis-nira` (if monorepo) or repo root if this is the only app
3. Framework: Next.js (auto-detected)
4. Add env vars (see below)
5. Deploy → verify build logs match local `npm run build`

No `vercel.json` is required for a standard Next.js 16 app; Vercel detects settings automatically.

---

### Supabase — what we would use it for

| Purpose | Details |
|---------|---------|
| PostgreSQL | All migrations in `supabase/migrations/` |
| Auth | Email/password sign-up, SSR cookies |
| Storage | `submissions` bucket (Phase 3) |
| RLS | Row-level security per table |

**Production setup when you approve:**

1. Create a **new** Supabase project (separate from dev is recommended)
2. Run migrations **in order** (SQL Editor or `supabase db push`):

   | # | File |
   |---|------|
   | 1 | `20260529100000_phase1_profiles.sql` |
   | 2 | `20260530100000_phase2_campaigns.sql` |
   | 3 | `20260531100000_phase3_applications.sql` |
   | 4 | `20260601100000_phase4_deals_points.sql` |
   | 5 | `20260602100000_phase5_notifications.sql` |
   | 6 | `20260603100000_phase6_moderation.sql` |

3. **Auth → URL configuration:**
   - Site URL: `https://your-production-domain.vercel.app`
   - Redirect URLs: `https://your-production-domain.vercel.app/auth/callback`

4. Copy **Project URL** and **anon key** into Vercel env vars

5. (Optional) Seed one `admin` user via SQL on `profiles.role`

**We will not** put service role keys in the browser or commit them to git.

---

### GitHub — what we would use it for

| Purpose | Details |
|---------|---------|
| Source of truth | `main` branch → Vercel production deploy |
| CI | `.github/workflows/ci.yml` runs on push/PR |

**When you approve:** push the repo (if not already) and connect Vercel to the GitHub repo. CI runs without Vercel.

---

## Environment variables

### Local (`.env.local` — never commit)

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Optional — server-only, only if needed later
# SUPABASE_SERVICE_ROLE_KEY=

# Local testing ONLY — never set on Vercel production
# DEV_BYPASS_AUTH=true
```

### Vercel production (minimum)

| Variable | Required | Notes |
|----------|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | From Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Safe for browser; RLS protects data |
| `DEV_BYPASS_AUTH` | **Must not be set** | Or explicitly `false` |

---

## Pre-deploy checklist (run locally)

```powershell
cd D:\Marketing\javis-nira
npm run lint
npm run typecheck
npm run test
npm run build
```

All must pass before connecting Vercel.

---

## Post-deploy smoke test (after you deploy)

1. `/` — landing loads
2. `/sign-up?role=brand` — registration (with real Supabase)
3. `/login` — sign in
4. Brand: create draft campaign → publish
5. Creator: feed → apply
6. **Confirm** `DEV_BYPASS_AUTH` is not enabled on production

---

## Rollback plan

### Application (Vercel)

1. Vercel dashboard → Deployments → select last green deployment → **Promote to Production**
2. Or revert Git commit on `main` and let CI/CD redeploy

### Database (Supabase)

- **Forward-only migrations** — do not edit old migration files
- To undo a migration, run the `DOWN` SQL comments at the bottom of that migration file **manually** in reverse order (last migration first)
- For serious issues: restore from Supabase **Point-in-Time Recovery** (paid plans) or project backup

### Secrets

- Rotate anon/service keys in Supabase if leaked; update Vercel env vars; redeploy

---

## Decision log

| Decision | Your call |
|----------|-----------|
| Deploy to Vercel now? | **Pending your confirmation** |
| Create Supabase prod project now? | **Pending your confirmation** |
| Custom domain? | Optional — add in Vercel after first deploy |
| Email confirmation on sign-up? | Recommend enable in production |

---

*When you are ready, say which step to run: e.g. “set up Supabase only” or “connect Vercel with these env vars”.*
