# Javis / Nira — API & Server Actions Specification

**Version:** 1.0  
**Status:** Active (Phase 1)  
**Source of truth:** `docs/schema.md`, `docs/roadmap.md`, `.cursor/docs/javis-nira-mvp-prd.md`  
**Last updated:** May 2026  
**Owner:** Architect Agent

Backend Agent implements this spec in `src/lib/`, `src/actions/`, and `src/app/auth/`. Frontend Agent consumes server actions only — **no Supabase client in components**.

---

## Principles

| Rule | Detail |
|------|--------|
| Mutations | **Server Actions** in `src/actions/` (preferred for forms) |
| Session | Supabase SSR via `@supabase/ssr` — **httpOnly cookies**, never `localStorage` |
| Response shape | `{ data, error }` — `error` is a sanitized string for UI |
| Validation | **Zod** in `src/lib/validations/` — re-validate on server always |
| Auth on mutations | `getUser()` required; return `{ data: null, error: 'Unauthorized' }` if missing |
| Role guards | Compare `profiles.role` before portal-specific actions |
| Secrets | `SUPABASE_SERVICE_ROLE_KEY` server-only; never `NEXT_PUBLIC_*` |

---

## Environment variables

| Variable | Used by | Required Phase 1 |
|----------|---------|-------------------|
| `NEXT_PUBLIC_SUPABASE_URL` | server + browser clients | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | server + browser clients | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | optional admin scripts only | No for MVP auth |

---

## Auth architecture (Supabase SSR)

```mermaid
sequenceDiagram
  participant UI as Frontend form
  participant SA as Server Action
  participant SB as Supabase Auth
  participant DB as public.profiles

  UI->>SA: signUp(email, password, role)
  SA->>SB: auth.signUp + user_metadata.role
  SB->>DB: trigger handle_new_user
  SA-->>UI: redirect /onboarding

  UI->>SA: completeBrandProfile(...)
  SA->>DB: insert brands + set onboarding_completed_at
  SA-->>UI: redirect /brand/dashboard
```

### Profile creation

- `auth.users` insert fires `public.handle_new_user()` (migration `20260529100000_phase1_profiles.sql`).
- **Required metadata** on sign-up: `data: { role: 'brand' | 'creator' | 'end_user', full_name?: string }`.
- Extension row (`brands` / `creators` / `end_user_profiles`) is created during **onboarding**, not in the auth trigger.

### Email auth only (MVP)

- Sign-up / sign-in: `signUp` / `signInWithPassword`.
- Google OAuth: **post-MVP** — reserve `src/app/auth/callback/route.ts` for future use.

---

## File map (Backend Agent — implement in order)

| Order | File | Purpose |
|-------|------|---------|
| 1 | `src/lib/supabase/server.ts` | Server Component / Server Action client |
| 2 | `src/lib/supabase/client.ts` | Browser client (`'use client'` forms only if needed) |
| 3 | `src/lib/supabase/middleware.ts` | Session refresh helper |
| 4 | `src/middleware.ts` | Protect portal routes; redirect unauthenticated users |
| 5 | `src/lib/validations/auth.ts` | Zod schemas for auth |
| 6 | `src/lib/validations/profile.ts` | Zod schemas for onboarding |
| 7 | `src/actions/auth.ts` | signUp, signIn, signOut, getSession |
| 8 | `src/actions/profile.ts` | getProfile, onboarding completes, updateProfile |
| 9 | `src/app/auth/callback/route.ts` | OAuth / email confirm callback (stub OK for MVP) |

---

## Routes & redirects

### Public (no session)

| Path | Purpose |
|------|---------|
| `/` | Landing (`src/app/page.tsx`) |
| `/sign-up` | Registration + role selection |
| `/login` | Email login |

### Auth onboarding (session required, `onboarding_completed_at` null)

| Path | Role |
|------|------|
| `/onboarding/brand` | `brand` |
| `/onboarding/creator` | `creator` |
| `/onboarding/member` | `end_user` |

### Portal stubs (session + onboarding complete)

| Path | Role |
|------|------|
| `/brand/dashboard` | `brand` |
| `/creator/dashboard` | `creator` |
| `/member/dashboard` | `end_user` |

### Redirect rules

| Event | Redirect |
|-------|----------|
| Sign-up success | `/onboarding/{brand\|creator\|member}` from role |
| Login success, onboarding incomplete | `/onboarding/...` |
| Login success, onboarding complete | portal dashboard by `profiles.role` |
| Wrong portal route for role | dashboard for user’s role (403 optional message) |
| Unauthenticated hits protected route | `/login?redirectTo={pathname}` |
| Sign-out | `/` |

**Landing CTAs (Phase 0 link-up):**  
`/sign-up?role=brand` · `/sign-up?role=creator` — pre-select role on sign-up form.

---

## Middleware (`src/middleware.ts`)

**Matcher (example):**

```
/brand/:path*
/creator/:path*
/member/:path*
/onboarding/:path*
```

| Check | Action |
|-------|--------|
| No session | Redirect to `/login` |
| Session, no `onboarding_completed_at`, not on `/onboarding/*` | Redirect to role onboarding |
| Session on `/brand/*` but role ≠ `brand` | Redirect to correct dashboard |
| Same pattern for `/creator/*`, `/member/*` | |

Load `profiles` row (id, role, onboarding_completed_at) after `getUser()`.

---

## Zod schemas

### `src/lib/validations/auth.ts`

```typescript
import { z } from 'zod'

export const userRoleSchema = z.enum(['brand', 'creator', 'end_user'])

export const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: userRoleSchema,
  fullName: z.string().min(1).max(120).optional(),
})

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
```

### `src/lib/validations/profile.ts`

```typescript
import { z } from 'zod'

export const brandOnboardingSchema = z.object({
  companyName: z.string().min(1).max(200),
  industry: z.string().max(100).optional(),
  website: z.string().url().optional().or(z.literal('')),
})

export const creatorOnboardingSchema = z.object({
  bio: z.string().max(500).optional(),
  contentCategory: z.string().min(1).max(80),
  socialHandles: z
    .record(z.string().max(100))
    .optional(),
})

export const endUserOnboardingSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  location: z.string().max(120).optional(),
})

export const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  avatarUrl: z.string().url().optional(),
})
```

---

## Server actions — `src/actions/auth.ts`

All actions: `'use server'`, validate with Zod, use `createClient()` from `src/lib/supabase/server.ts`.

### `signUp(input: SignUpInput)`

| Step | Behavior |
|------|----------|
| Validate | `signUpSchema.parse(input)` |
| Auth | `supabase.auth.signUp({ email, password, options: { data: { role, full_name: fullName } } })` |
| Error | Map Supabase errors to generic messages (e.g. "Email already registered") |
| Success | `redirect('/onboarding/...')` based on role |

**Returns:** redirect (no body) or `{ data: null, error: string }` if not using redirect.

---

### `signIn(input: SignInInput)`

| Step | Behavior |
|------|----------|
| Validate | `signInSchema` |
| Auth | `signInWithPassword({ email, password })` |
| Profile | Select `profiles` where `id = user.id` |
| Redirect | Onboarding path or portal dashboard |

---

### `signOut()`

| Step | Behavior |
|------|----------|
| Auth | `supabase.auth.signOut()` |
| Redirect | `/` |

---

### `getSession()`

| Returns | Type |
|---------|------|
| `data` | `{ user: User, profile: ProfileRow } \| null` |
| `error` | `string \| null` |

Read-only; used by layouts and server pages.

---

## Server actions — `src/actions/profile.ts`

### `getProfile()`

**Auth:** required  

**Returns `data`:**

```typescript
type ProfilePayload = {
  profile: {
    id: string
    role: 'brand' | 'creator' | 'end_user' | 'admin'
    email: string
    fullName: string | null
    avatarUrl: string | null
    onboardingCompletedAt: string | null
  }
  brand?: { companyName: string; industry: string | null; website: string | null }
  creator?: { bio: string | null; contentCategory: string; socialHandles: Record<string, string> | null }
  endUser?: { location: string | null; pointsBalance: number }
}
```

Join extension table by `role`. Return `{ data: null, error: 'Unauthorized' }` if no session.

---

### `completeBrandOnboarding(input: BrandOnboardingInput)`

| Step | Behavior |
|------|----------|
| Guard | `profiles.role === 'brand'` |
| Upsert | `INSERT INTO brands (...)` — fail if row exists (one brand per profile) |
| Complete | `UPDATE profiles SET onboarding_completed_at = now(), full_name coalesce` |
| Redirect | `/brand/dashboard` |

---

### `completeCreatorOnboarding(input: CreatorOnboardingInput)`

Same pattern → `creators` insert → `onboarding_completed_at` → `/creator/dashboard`.

---

### `completeEndUserOnboarding(input: EndUserOnboardingInput)`

| Step | Behavior |
|------|----------|
| Insert | `end_user_profiles` (`points_balance` default 0) |
| Complete | `onboarding_completed_at` |
| Points | **Phase 4** — `award_points(signup)`; optional stub in Phase 1 |
| Redirect | `/member/dashboard` |

---

### `updateProfile(input: UpdateProfileInput)`

| Step | Behavior |
|------|----------|
| Allowed fields | `full_name`, `avatar_url` on `profiles` only |
| Extension tables | Use separate actions in later phases |

---

## Auth callback route

### `GET src/app/auth/callback/route.ts`

- Exchange code for session (`exchangeCodeForSession`) per Supabase SSR docs.
- Used for email confirmation links and future OAuth.
- On success: same redirect logic as `signIn` (onboarding vs dashboard).

---

## HTTP API routes (Phase 1)

**None required** for MVP auth — server actions cover sign-up/login/onboarding.

| Route | Phase | Notes |
|-------|-------|-------|
| `src/app/api/*` | 2+ | Campaigns, applications, etc. |

If a REST endpoint is added later, document it in this file with method, auth, Zod body, and status codes per `210-api-routes.mdc`.

---

## Error handling

| Situation | Client `error` message (examples) |
|-----------|-----------------------------------|
| Validation failed | First Zod issue message |
| Invalid credentials | `Invalid email or password` |
| Email taken | `An account with this email already exists` |
| Unauthorized | `You must be signed in` |
| Wrong role | `You do not have access to this area` |
| Onboarding already done | `Profile already completed` |
| DB / unknown | `Something went wrong. Please try again.` |

Log full errors server-side (`console.error`); never return Postgres or stack traces to the client.

---

## Type generation

After migrations applied:

```bash
supabase gen types typescript --project-id <PROJECT_ID> > src/types/database.ts
```

Use `Database['public']['Tables']['profiles']['Row']` etc. in actions.

---

## Phase 1 exit criteria (API layer)

- [x] `signUp` passes `role` in user metadata; `profiles` row exists after sign-up
- [x] Onboarding actions create correct extension table row
- [x] `onboarding_completed_at` set before portal access
- [x] Middleware blocks wrong portal by role
- [x] All actions return `{ data, error }` or `redirect()` — no thrown errors to client
- [x] Zod validates every action input

---

## Phase 2 — Brand campaigns (`src/actions/campaigns.ts`)

**Auth:** `profiles.role === 'brand'`; resolve `brands.id` via `profile_id = auth.uid()`.

| Action | Description |
|--------|-------------|
| `listBrandCampaigns()` | All campaigns for owning brand |
| `getCampaign(id)` | Single campaign if owned by brand |
| `createCampaign(input)` | Insert with `status = draft` |
| `updateCampaign(id, input)` | Edit draft (or active fields per rules) |
| `publishCampaign(id)` | `draft` → `active`; set `published_at`; require deal fields |
| `unpublishCampaign(id)` | `active` → `draft`; clear `published_at` |
| `completeCampaign(id)` | → `completed` |

**Routes (Frontend):**

| Path | Purpose |
|------|---------|
| `/brand/campaigns` | List |
| `/brand/campaigns/new` | Create draft |
| `/brand/campaigns/[id]` | View / edit / publish |

**Zod:** `src/lib/validations/campaign.ts` — `createCampaignSchema`, `updateCampaignSchema`, `publishCampaignSchema`.

---

## Phase 3 — Creator participation (`src/actions/applications.ts`)

**Auth:** Creator actions require `profiles.role === 'creator'`; brand review requires `brand`.

| Action | Description |
|--------|-------------|
| `listCampaignFeed(filters?)` | Paginated active campaigns (`status = active`) |
| `getCreatorCampaign(id)` | Campaign detail for creators (active only) |
| `applyToCampaign(campaignId, input)` | Insert application; one per creator per campaign |
| `listMyApplications()` | Creator's applications with campaign summary |
| `submitDeliverable(campaignId, input)` | URL submission when `status = accepted` |
| `getCreatorEarnings()` | Sum by `reward_status` on accepted applications |
| `listCampaignApplications(campaignId)` | Brand: applications for owned campaign |
| `reviewApplication(id, input)` | Brand: `accepted` \| `rejected`; sets `reward_status = pending` on accept |
| `updateApplicationRewardStatus(id, input)` | Brand: `pending` → `approved` → `paid` |

**Routes (Frontend):**

| Path | Purpose |
|------|---------|
| `/creator/feed` | Discover active campaigns |
| `/creator/campaigns/[id]` | Detail + apply |
| `/creator/my-campaigns` | Applications + submission |
| `/creator/earnings` | Reward tracker |
| `/brand/campaigns/[id]` | + application review panel |

**Zod:** `src/lib/validations/application.ts` — `applyToCampaignSchema`, `submitDeliverableSchema`, `reviewApplicationSchema`, `updateRewardStatusSchema`.

---

## Phase 4 — End-user deals & points (`src/actions/deals.ts`, `src/actions/points.ts`)

**Auth:** `profiles.role === 'end_user'`.

| Action | Description |
|--------|-------------|
| `listDeals(filters?)` | Active campaigns with deal fields; optional keyword search |
| `getDeal(campaignId)` | Deal detail; awards `visit_deal` (+5) once per campaign |
| `saveDeal(campaignId)` | Bookmark deal; awards `save_deal` (+10) once per save |
| `unsaveDeal(campaignId)` | Remove bookmark |
| `listSavedDeals()` | Saved deals for current member |
| `awardPoints(action, referenceId?)` | Server-only; signup / save / visit via DB function |

**Routes (Frontend):**

| Path | Purpose |
|------|---------|
| `/member/deals` | Browse + search deals |
| `/member/deals/[id]` | Detail + claim CTA |
| `/member/saved` | Bookmarked deals |
| `/member/profile` | Points balance + account summary |

**Zod:** `src/lib/validations/deal.ts` — `dealSearchSchema`.

**Points (PRD):** signup `50`, save_deal `10`, visit_deal `5` — idempotent per `reference_id`.

---

## Phase 5 — Notifications & search (`src/actions/notifications.ts`, `src/actions/creators.ts`)

| Action | Description |
|--------|-------------|
| `listNotifications()` | User inbox; syncs deal-expiry alerts for members |
| `getUnreadNotificationCount()` | Badge count for dashboards |
| `markNotificationRead(id)` | Mark single notification read |
| `markAllNotificationsRead()` | Clear unread state |
| `searchCreators(filters?)` | Brand: filter creator pool by category/keyword |

**Triggers (server):** apply → brand `application_received`; review → creator accepted/rejected; saved deal expiring within 7 days → member `deal_expiring`.

**Routes:** `/brand/notifications`, `/creator/notifications`, `/member/notifications`, `/brand/creators`

---

## Phase 6 — Admin panel (`src/actions/admin.ts`)

**Auth:** `profiles.role === 'admin'` only.

| Action | Description |
|--------|-------------|
| `listAdminUsers()` | All profiles (limit 100) |
| `listAdminCampaigns()` | All campaigns with brand name |
| `listAdminApplications()` | Recent applications |
| `listModerationFlags()` | Content moderation flags |
| `createModerationFlag(input)` | Manual flag for campaign/profile/application |
| `updateModerationFlag(id, input)` | Resolve or dismiss flag |

**Routes:** `/admin/users`, `/admin/campaigns`, `/admin/moderation`

**Zod:** `src/lib/validations/admin.ts`

---

## Future phases (stubs)

| Phase | Actions / routes |
|-------|------------------|
| 7 | QA test suite |

---

## Revision history

| Version | Date | Change |
|---------|------|--------|
| 1.0 | May 2026 | Phase 1 auth, profile, onboarding server actions |
| 1.1 | May 2026 | Phase 2 brand campaign server actions |
| 1.2 | Jun 2026 | Phase 3 creator applications and brand review actions |
| 1.3 | Jun 2026 | Phase 4 member deals, saved deals, and points actions |
| 1.4 | Jun 2026 | Phase 5 notifications and brand creator search |
| 1.5 | Jun 2026 | Phase 6 admin read APIs and moderation flags |

---

*Next: QA Agent → Phase 7 test suite*
