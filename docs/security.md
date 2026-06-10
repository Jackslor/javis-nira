# Javis / Nira — Security Review Log

**Last updated:** June 2026  
**Reviewer:** Security Agent (Phase 6 sign-off)

---

## Phase 6 — Admin panel review

| Check | Status | Notes |
|-------|--------|-------|
| Admin route guard (middleware) | Pass | `/admin/*` requires `profiles.role = admin`; non-admins redirected |
| Admin server actions | Pass | `requireAdmin()` on all `src/actions/admin.ts` exports |
| RLS `content_moderation_flags` | Pass | `FOR ALL` policy uses `public.is_admin()` only |
| Cross-portal isolation | Pass | Admin users redirected away from brand/creator/member routes |
| Secrets in repo | Pass | No service role or `.env.local` in source |
| Dev bypass | Warn | `DEV_BYPASS_AUTH=true` grants portal access without Supabase — **local only**, never production |

### Admin provisioning

- `admin` role is **seed-only** (not available at sign-up).
- Production: create admin via Supabase SQL or dashboard on `profiles.role`.
- Dev: use `/dev` → **Enter as Admin** when `DEV_BYPASS_AUTH=true`.

### Recommendations (post-MVP)

- [ ] Audit log for admin reads (who viewed which user record)
- [ ] Rate-limit `createModerationFlag` per admin
- [ ] CI job: `supabase db lint` + RLS policy tests

---

## Ongoing checklist (all phases)

| Area | Status |
|------|--------|
| RLS enabled on all tables | Documented per migration |
| Auth via Supabase SSR cookies | Yes — no `localStorage` tokens |
| `service_role` server-only | Not exposed to client |
| Input validation (Zod) | Server actions |
| Parameterized DB access | Supabase client only |

---

---

## Phase 8 — Pre-production deploy checklist

| Check | Status | Action before Vercel |
|-------|--------|----------------------|
| `DEV_BYPASS_AUTH` unset on production | Required | Verify Vercel env vars |
| All migrations applied to prod Supabase | Required | See `docs/deployment.md` |
| Auth redirect URLs match production domain | Required | Supabase → Authentication → URLs |
| RLS enabled on all tables | Pass | Migrations include `ENABLE ROW LEVEL SECURITY` |
| No secrets in git | Pass | `.env.local` gitignored |
| CI green on `main` | Required | lint + typecheck + test + build |
| Admin user seeded intentionally | Required | SQL update `profiles.role = admin` |
| Email confirmation policy decided | User choice | Enable for production recommended |

### Production warnings

- Do **not** import `SUPABASE_SERVICE_ROLE_KEY` in client components.
- Do **not** disable RLS on any table for convenience.
- Rotate keys immediately if `.env.local` or Vercel env vars are exposed.

---

*Next review: after first production deploy smoke test (see `docs/deployment.md`).*
