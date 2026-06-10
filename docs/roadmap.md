# Javis / Nira — MVP Build Roadmap

**Version:** 1.0  
**Status:** Active  
**Source of truth:** `.cursor/docs/javis-nira-mvp-prd.md`  
**Last updated:** May 2026  
**Owner:** Architect Agent

This roadmap defines **phases 0–8** for the MVP. Each phase lists PRD alignment, owning agents, route groups, dependencies, and exit criteria. Implementation agents must not start a phase until its **dependencies** are met and prior phase **exit criteria** pass.

---

## How to use this document

1. Work **one phase at a time**, **one file at a time** (per project RULE-002).
2. **Architect** produces/updates specs (`docs/schema.md`, `docs/api.md`) **before** Database/Backend/Frontend code for that phase.
3. **Commit** after each working slice (`feat:` / `fix:`) with files listed in the commit body.
4. Update the **Phase status** table when a phase is complete.

---

## Phase status (summary)

| Phase | Name | Status | PRD reference |
|-------|------|--------|----------------|
| **0** | Public landing | **Done** | Marketing / pre-auth |
| **1** | Auth & profiles | **Done** | §4.1 |
| **2** | Brand campaigns | **Done** | §4.2 |
| **3** | Creator participation | **Done** | §4.3 |
| **4** | End-user deals & points | **Done** | §4.4 |
| **5** | Notifications & search | **Done** | §4.5 (partial) |
| **6** | Admin panel | **Done** | §4.5 |
| **7** | QA & hardening | **Done** | §7 quality bar |
| **8** | DevOps, security & launch | **In progress** | Deployment + §8 risks |

---

## Dependency graph

```mermaid
flowchart TD
  P0[Phase 0: Landing] --> P1[Phase 1: Auth]
  P1 --> P2[Phase 2: Brand]
  P1 --> P3[Phase 3: Creator]
  P1 --> P4[Phase 4: End User]
  P2 --> P3
  P2 --> P4
  P3 --> P5[Phase 5: Notifications]
  P4 --> P5
  P1 --> P6[Phase 6: Admin]
  P2 --> P6
  P5 --> P7[Phase 7: QA]
  P6 --> P7
  P7 --> P8[Phase 8: DevOps + Security]
```

**Critical path for one end-to-end campaign:**  
Phase 0 → 1 → 2 → 3 → (optional 4 for deals surfacing) → 5.

---

## Phase 0 — Public landing

**Status:** Done  
**PRD:** Pre-authentication marketing; supports activation funnel.

### Delivered

| Item | Location |
|------|----------|
| Hero, CTAs, features | `src/app/page.tsx` |

### Exit criteria

- [x] Mobile-first layout (375px+)
- [x] Server Component only on `/`
- [x] Placeholder CTAs until Phase 1 routes exist

### Next link-up (Phase 1)

Replace `href="#"` on landing CTAs with `/sign-up?role=brand` and `/sign-up?role=creator` once auth routes exist.

---

## Phase 1 — Authentication & onboarding

**Status:** Done  
**PRD:** §4.1 Authentication & Onboarding

### Scope

| Feature | Notes |
|---------|--------|
| Sign up / login | Email + password only for MVP (Google = post-MVP per PRD §6) |
| Role selection | `brand` \| `creator` \| `end_user` at sign-up |
| Basic profiles | Brand: company, industry, website; Creator: bio, category, social handles; End User: name, optional location |

### Spec prerequisites (Architect → before code)

| Document | Contents |
|----------|----------|
| `docs/schema.md` | `profiles`, role enum, role-specific extension tables or JSON columns, RLS |
| `docs/api.md` | Auth callbacks, sign-up/sign-in server actions, profile CRUD |
| `docs/architecture.md` (optional) | Route groups: `(auth)`, middleware session checks |

### Suggested route structure

```
src/app/(public)/          → landing (existing page may move here)
src/app/(auth)/sign-up/
src/app/(auth)/login/
src/app/(auth)/onboarding/  → role-specific profile steps
```

### Agent order

1. **Architect** — `docs/schema.md` (profiles + RLS intent)
2. **Database** — migrations + seed (optional test users)
3. **Backend** — `src/lib/supabase/`, `src/actions/auth.ts`, `src/actions/profile.ts`
4. **Frontend** — auth pages, onboarding forms (Zod + RHF)
5. **QA** — sign-up/login happy path, wrong password, role guard

### Exit criteria

- [ ] User can register with email/password and select role
- [ ] User completes minimal profile and lands on correct dashboard stub
- [ ] Session persisted via Supabase SSR cookies (no `localStorage` tokens)
- [ ] RLS prevents cross-user profile reads/writes
- [ ] `npm run build`, `npm run lint`, `npx tsc --noEmit` pass

### Out of scope (this phase)

- Google OAuth (PRD stretch / §6 excluded)
- Team/agency brand accounts

---

## Phase 2 — Brand dashboard & campaign management

**Status:** Done (campaigns CRUD + publish + application review)  
**PRD:** §4.2 Brand Dashboard — Campaign Management

### Scope

| Feature | PRD |
|---------|-----|
| Create campaign (brief, reward type/amount, dates, max creators) | §4.2 |
| Draft / publish / unpublish | §4.2 |
| View applications; accept/reject | §4.2 |
| Campaign status: Draft → Active → Completed | §4.2 |
| Reward status: Pending / Approved / Paid (manual, no payments) | §4.2 |
| Search/filter creator pool by category | §4.5 Basic Search |

### Spec prerequisites

| Document | Contents |
|----------|----------|
| `docs/schema.md` | `brands`, `campaigns`, `campaign_applications`, reward status fields |
| `docs/api.md` | Campaign CRUD, application review actions |

### Suggested route structure

```
src/app/(brand)/dashboard/
src/app/(brand)/campaigns/new/
src/app/(brand)/campaigns/[id]/
src/app/(brand)/creators/          → search pool
```

### Agent order

1. **Architect** — extend `docs/schema.md` + `docs/api.md` for campaigns
2. **Database** — migrations
3. **Backend** — server actions / API routes
4. **Frontend** — brand portal UI (mock → live data)
5. **QA** — create draft, publish, accept application

### Exit criteria

- [ ] Brand user can create, save draft, and publish a campaign
- [ ] Brand can accept/reject creator applications
- [ ] Brand can update reward status per accepted creator
- [ ] Campaign lifecycle states enforced in DB and UI
- [ ] Creator search/filter works for brand role only

### Dependencies

- Phase 1 complete (brand role + `brands` profile)

---

## Phase 3 — Creator dashboard & participation

**Status:** Done (feed, apply, submit, earnings, brand review)  
**PRD:** §4.3 Creator Dashboard

### Scope

| Feature | PRD |
|---------|-----|
| Campaign feed (paginated, filters) | §4.3 |
| Campaign detail | §4.3 |
| Apply with optional pitch (≤300 chars) | §4.3 |
| My campaigns + reward status | §4.3 |
| Submission upload (URL or file) | §4.3 |
| Earnings tracker (approved + paid, pending) | §4.3 |

### Spec prerequisites

- `docs/schema.md`: submissions table/storage bucket policy, application status enum
- `docs/api.md`: apply, submit deliverable, list my campaigns

### Suggested route structure

```
src/app/(creator)/feed/
src/app/(creator)/campaigns/[id]/
src/app/(creator)/my-campaigns/
src/app/(creator)/earnings/
```

### Agent order

Database → Backend → Frontend → QA (same pattern as Phase 2)

### Exit criteria

- [ ] Creator sees only **published** active campaigns in feed
- [ ] Creator can apply once per campaign; brand sees application in Phase 2 UI
- [ ] Accepted creator can submit deliverable; brand can view submission
- [ ] Earnings summary matches reward statuses from brand actions
- [ ] File upload uses Supabase Storage with RLS

### Dependencies

- Phase 1 (creator profile)
- Phase 2 (published campaigns + application review)

---

## Phase 4 — End-user deals & membership points

**Status:** Done (deals feed, save, claim, points)  
**PRD:** §4.4 End User — Deal Discovery

### Scope

| Feature | PRD |
|---------|-----|
| Deals feed from published campaigns | §4.4 |
| Deal detail + claim CTA | §4.4 |
| Save/bookmark deals | §4.4 |
| Points: sign-up 50, save 10, visit 5; profile balance | §4.4 |
| Search deals by keyword | §4.5 |

### Spec prerequisites

- `docs/schema.md`: `saved_deals`, `points_ledger` or `membership_points`, deal surfacing rules
- Clarify in schema: how campaigns expose “deal” fields (promo code, link, expiry)

### Suggested route structure

```
src/app/(member)/deals/
src/app/(member)/deals/[id]/
src/app/(member)/saved/
src/app/(member)/profile/
```

### Exit criteria

- [ ] End user can browse and search deals
- [ ] Save deal persists; appears on saved list
- [ ] Points accrue per PRD rules; balance visible on profile
- [ ] No points **redemption** (PRD §6 out of scope)

### Dependencies

- Phase 1 (end_user role)
- Phase 2 (published campaigns with deal metadata)

---

## Phase 5 — Notifications & cross-cutting search

**Status:** Done (in-app notifications + brand creator search)  
**PRD:** §4.5 Notifications; §4.5 Basic Search (remaining)

### Scope

| Notification | Recipient |
|--------------|-----------|
| New creator application | Brand |
| Application accepted/rejected | Creator |
| Saved deal expiring soon | End user |

| Search | Owner |
|--------|--------|
| Creator pool by category | Brand (if not fully done in Phase 2) |
| Deals by keyword | End user (if not fully done in Phase 4) |

### Spec prerequisites

- `docs/schema.md`: `notifications` table, read/unread, expiry job or query pattern
- `docs/api.md`: mark read, list for user

### Exit criteria

- [ ] In-app notification list per role
- [ ] Triggers fire on application, review, and deal expiry window
- [ ] No email/push required for MVP unless explicitly added later

### Dependencies

- Phases 2, 3, 4 functional

---

## Phase 6 — Admin panel (internal)

**Status:** Done (users, campaigns, applications, moderation)  
**PRD:** §4.5 Admin Panel

### Scope

- View all users, campaigns, applications (read-heavy)
- Manual content moderation flags (no automated moderation per PRD §6)
- `admin` role on `profiles` with strict RLS

### Suggested route structure

```
src/app/(admin)/users/
src/app/(admin)/campaigns/
src/app/(admin)/moderation/
```

### Exit criteria

- [ ] Only `admin` role can access `(admin)` routes
- [ ] Internal team can list users and campaigns for support
- [ ] Security Agent sign-off recorded in `docs/security.md`

### Dependencies

- Phase 1 (admin role + RLS)
- Phases 2–3 (data to moderate)

---

## Phase 7 — QA & hardening

**Status:** Done (Vitest suite + CI + test plan)  
**PRD:** §7 Success Metrics (quality bar for launch)

### Scope

| Area | Actions |
|------|---------|
| Tests | Happy/error paths per portal; auth guards |
| Responsive | 375px, 768px, 1280px |
| Loading/error UI | No blank screens on async routes |
| E2E (optional) | One full campaign cycle: publish → apply → accept → submit → approve reward |
| Performance | Basic Lighthouse pass on landing + dashboards |

### Agent order

**QA Agent** only (no production source changes except test files)

### Exit criteria

- [ ] Test suite runs in CI
- [ ] Critical user journeys documented in `docs/test-plan.md` (optional)
- [ ] Zero TypeScript errors; lint clean; build succeeds

### Dependencies

- Phases 1–6 feature-complete for MVP slice

---

## Phase 8 — DevOps, security & launch prep

**Status:** In progress (local prep done; Vercel/Supabase await user confirmation)  
**PRD:** §8 Assumptions & Risks; deployment readiness

### Scope

| Area | Deliverables |
|------|----------------|
| **DevOps** | `.env.example`, Vercel project, GitHub Actions (`lint`, `tsc`, `build`, `test`) |
| **Security** | Read-only audit; `docs/security.md` (RLS, auth, secrets) |
| **Docs** | `CHANGELOG.md` entry per shipped phase |
| **Launch** | Supabase prod project, env vars in Vercel, smoke test on production URL |

### Exit criteria

- [ ] `main` deploys to Vercel without errors
- [ ] All secrets in env vars (none in repo)
- [ ] Security Agent checklist complete
- [ ] Rollback plan documented for schema + deploy

### Dependencies

- Phase 7 complete

---

## PRD traceability matrix

| PRD section | Phase(s) |
|-------------|----------|
| §4.1 Auth & onboarding | 1 |
| §4.2 Brand campaigns | 2 |
| §4.3 Creator participation | 3 |
| §4.4 End-user deals & points | 4 |
| §4.5 Notifications | 5 |
| §4.5 Basic Search | 2, 4, 5 |
| §4.5 Admin panel | 6 |
| §6 Out of scope | Not scheduled in 0–8 |
| §7 Success metrics | Validated in 7–8 |

---

## Explicitly out of scope (all phases)

Do not schedule these in phases 0–8 (per PRD §6):

- In-platform payments / Stripe payouts  
- AI creator–brand matching  
- Analytics dashboards  
- Native mobile apps  
- i18n  
- Google/social login (MVP)  
- Points redemption  
- Public API  
- Automated content moderation  
- Reviews/ratings  

---

## Agent playbook (per phase)

| Step | Agent | Output |
|------|--------|--------|
| 1 | Architect | Update `docs/schema.md` / `docs/api.md` for the phase |
| 2 | Database | New migration(s) in `supabase/migrations/` |
| 3 | Backend | `src/lib/`, `src/actions/`, `src/app/api/` |
| 4 | Frontend | `src/app/(…)/`, `src/components/` |
| 5 | UI/UX | Review-only Tailwind/a11y pass |
| 6 | QA | Tests after feature works |
| 7 | DevOps / Security | Phase 8 or continuous env/docs |

---

## Open questions (user / product decisions)

| # | Question | Blocks |
|---|----------|--------|
| 1 | Route group name: `(member)` vs `(end-user)`? | Phase 4 folder structure |
| 2 | Single `profiles` table + JSON vs separate `brands`/`creators` tables? | Phase 1 `docs/schema.md` |
| 3 | How are “deals” derived from campaigns (same row vs child table)? | Phase 4 schema |
| 4 | Supabase project: local-only until Phase 8 or connect now? | Phase 1 Backend |

---

## Revision history

| Version | Date | Change |
|---------|------|--------|
| 1.0 | May 2026 | Initial roadmap phases 0–8 from MVP PRD |

---

*Next Architect task: `docs/schema.md` (Phase 1 tables + full entity model for phases 2–4).*
