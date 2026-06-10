# Javis / Nira

Marketplace platform connecting **brands**, **creators**, and **members**.

**Stack:** Next.js 16 · React 19 · Supabase · Tailwind · TypeScript

---

## MVP status (phases 0–8)

| Phase | Feature | Routes (examples) |
|-------|---------|-------------------|
| 0 | Landing | `/` |
| 1 | Auth & onboarding | `/sign-up`, `/login`, `/onboarding/*` |
| 2 | Brand campaigns | `/brand/campaigns` |
| 3 | Creator participation | `/creator/feed`, `/creator/my-campaigns` |
| 4 | Member deals & points | `/member/deals`, `/member/saved` |
| 5 | Notifications & search | `/*/notifications`, `/brand/creators` |
| 6 | Admin panel | `/admin/users`, `/admin/moderation` |
| 7 | QA (Vitest + CI) | `npm run test` |
| 8 | Deploy prep | `docs/deployment.md` — **Vercel/Supabase connect on your approval** |

---

## Prerequisites

- Node.js 20+
- [Supabase](https://supabase.com) project (for real auth; optional with dev bypass)

---

## Local setup

### 1. Install

```powershell
cd D:\Marketing\javis-nira
npm install
```

### 2. Environment

```powershell
copy .env.example .env.local
```

**Option A — Real Supabase:** set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

**Option B — No Supabase yet:** add `DEV_BYPASS_AUTH=true` and use [http://localhost:3000/dev](http://localhost:3000/dev) to enter portals without sign-up.

### 3. Database migrations (real Supabase only)

Run all files in `supabase/migrations/` **in timestamp order** (see `docs/deployment.md` for the list).

### 4. Auth URLs (local)

Supabase → Authentication → URL configuration:

- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`

### 5. Run

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

```powershell
npm run dev          # Development server
npm run build        # Production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm run test         # Vitest unit tests
```

---

## Deployment (Vercel + Supabase)

**Not connected automatically.** Read [`docs/deployment.md`](docs/deployment.md) for:

- What Vercel is used for (hosting, env vars, previews)
- What Supabase is used for (DB, auth, RLS)
- Pre-deploy checklist and rollback plan
- Steps that require **your confirmation** before we run them

---

## Docs

| File | Purpose |
|------|---------|
| `docs/roadmap.md` | Build phases 0–8 |
| `docs/deployment.md` | Launch & platform plan |
| `docs/test-plan.md` | Manual QA journeys |
| `docs/security.md` | Security review log |
| `docs/schema.md` | Database spec |
| `docs/api.md` | Server actions |
| `CHANGELOG.md` | Shipped features by phase |
