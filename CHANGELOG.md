# Changelog

All notable changes to Javis / Nira MVP.

## [Unreleased]

### Phase 8 — DevOps & launch prep (June 2026)

- Added `docs/deployment.md` (Vercel/Supabase plan — no auto-connect)
- Expanded `.env.example` and README for production readiness
- Phase 8 security pre-deploy notes in `docs/security.md`
- CI: lint, typecheck, test, build on GitHub Actions

### Phase 7 — QA & hardening (June 2026)

- Vitest suite (`__tests__/`) — 19 unit tests
- `npm run test`, `npm run typecheck`
- `.github/workflows/ci.yml`
- `docs/test-plan.md`

### Phase 6 — Admin panel (June 2026)

- `/admin/users`, `/admin/campaigns`, `/admin/moderation`
- `content_moderation_flags` migration
- `src/actions/admin.ts`, dev admin portal entry
- `docs/security.md` Phase 6 sign-off

### Phase 5 — Notifications & search (June 2026)

- In-app notifications (brand, creator, member)
- Brand creator search `/brand/creators`
- `notifications` migration + `create_notification` RPC

### Phase 4 — End-user deals & points (June 2026)

- `/member/deals`, saved deals, profile points
- `saved_deals`, `points_ledger`, `award_points` migration

### Phase 3 — Creator participation (June 2026)

- Creator feed, apply, submit, earnings
- Brand application review
- `campaign_applications` migration

### Phase 2 — Brand campaigns (June 2026)

- Campaign CRUD, publish, unpublish, complete
- `campaigns` migration

### Phase 1 — Auth & profiles (May 2026)

- Sign up, login, onboarding, portals
- `profiles` + extension tables migration

### Phase 0 — Landing (May 2026)

- Public marketing page at `/`
