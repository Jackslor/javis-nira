# Javis / Nira — Database Schema Specification

**Version:** 1.0  
**Status:** Active (spec only — no migrations in this document)  
**Source of truth:** `.cursor/docs/javis-nira-mvp-prd.md`, `docs/roadmap.md`  
**Last updated:** May 2026  
**Owner:** Architect Agent

Database Agent implements this spec as SQL migrations in `supabase/migrations/`. **Do not edit existing migration files** — add new timestamped migrations per phase.

---

## Design decisions (resolved)

| Question | Decision | Rationale |
|----------|----------|-----------|
| Role storage | `profiles.role` enum + 1:1 extension tables | Clear RLS per portal; avoids JSON profile blobs |
| Extension tables | `brands`, `creators`, `end_user_profiles` | PRD fields differ by role; FK to `profiles.id` |
| Deals vs campaigns | Deal fields on `campaigns` | Published campaigns surface to End User feed (PRD §4.4); no duplicate `deals` table for MVP |
| Points | `end_user_profiles.points_balance` + `points_ledger` | Balance for UI; ledger for audit and idempotent earning rules |
| Rewards | `reward_status` on `campaign_applications` | PRD manual tracking; no payments table in MVP |
| Primary keys | `uuid` default `gen_random_uuid()` | Supabase standard |
| Auth link | `profiles.id` = `auth.users.id` | Single user identity |

---

## Conventions (all tables)

Every application table **must** include:

| Column | Type | Notes |
|--------|------|--------|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `created_at` | `timestamptz` | NOT NULL, default `now()` |
| `updated_at` | `timestamptz` | NOT NULL, default `now()`; trigger `set_updated_at()` |

- Naming: `snake_case` for tables and columns  
- Timestamps: UTC (`timestamptz`)  
- Soft delete: **not** used in MVP (hard delete or status enums only)  
- RLS: **enabled on every table** — no exceptions  

---

## Enums

```sql
-- user_role: stored on profiles.role
CREATE TYPE user_role AS ENUM ('brand', 'creator', 'end_user', 'admin');

-- campaign_status (Phase 2)
CREATE TYPE campaign_status AS ENUM ('draft', 'active', 'completed');

-- application_status (Phase 3)
CREATE TYPE application_status AS ENUM ('pending', 'accepted', 'rejected');

-- reward_status on applications (Phase 2/3)
CREATE TYPE reward_status AS ENUM ('pending', 'approved', 'paid');

-- reward_type on campaigns (Phase 2)
CREATE TYPE reward_type AS ENUM ('cash', 'product', 'voucher');

-- claim_type for end-user deal CTA (Phase 2/4)
CREATE TYPE claim_type AS ENUM ('promo_code', 'external_link');

-- points_ledger.action (Phase 4)
CREATE TYPE points_action AS ENUM ('signup', 'save_deal', 'visit_deal');
```

`content_category` on creators: use `text` with check constraint or seed table later; MVP uses `text` (e.g. `beauty`, `tech`, `lifestyle`).

---

## Entity relationship (MVP)

```mermaid
erDiagram
  auth_users ||--|| profiles : "id"
  profiles ||--o| brands : "brand role"
  profiles ||--o| creators : "creator role"
  profiles ||--o| end_user_profiles : "end_user role"
  brands ||--o{ campaigns : owns
  campaigns ||--o{ campaign_applications : receives
  creators ||--o{ campaign_applications : submits
  profiles ||--o{ saved_deals : saves
  campaigns ||--o{ saved_deals : referenced
  profiles ||--o{ points_ledger : earns
```

---

# Phase 1 — Auth & profiles (implement first)

**Roadmap:** Phase 1 · **PRD:** §4.1  
**Migration target:** `supabase/migrations/YYYYMMDDHHMMSS_phase1_profiles.sql`

## Table: `profiles`

Core identity row; created on sign-up (trigger or server action).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK; FK → `auth.users(id)` ON DELETE CASCADE |
| `role` | `user_role` | NO | Set once at sign-up (`brand`, `creator`, `end_user`; `admin` seed-only) |
| `full_name` | `text` | YES | Display name |
| `email` | `text` | NO | Mirror from auth; unique |
| `avatar_url` | `text` | YES | Storage URL |
| `onboarding_completed_at` | `timestamptz` | YES | NULL until role profile complete |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Indexes:** `unique (email)`, `index (role)`

**Constraints:**

- `role` immutable after insert except by `admin` (enforce in app + optional DB trigger)
- One row per `auth.users` id

### RLS — `profiles`

| Operation | Who |
|-----------|-----|
| SELECT | Own row (`auth.uid() = id`); `admin` all rows |
| INSERT | Own row only (`auth.uid() = id`) — typically via service role or signed-up user |
| UPDATE | Own row; `admin` all |
| DELETE | Denied for MVP (use Supabase Auth delete flow + cascade) |

---

## Table: `brands`

1:1 with `profiles` where `role = 'brand'`.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `profile_id` | `uuid` | NO | FK → `profiles(id)` UNIQUE ON DELETE CASCADE |
| `company_name` | `text` | NO | |
| `industry` | `text` | YES | |
| `website` | `text` | YES | URL validation in app |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Indexes:** `unique (profile_id)`

### RLS — `brands`

| Operation | Who |
|-----------|-----|
| SELECT | Own brand (`profile_id = auth.uid()`); creators read **limited** fields via join when viewing campaigns (Phase 2 policy); `admin` all |
| INSERT | Own profile only, and `profiles.role = 'brand'` |
| UPDATE | Own brand only |
| DELETE | Denied MVP |

---

## Table: `creators`

1:1 with `profiles` where `role = 'creator'`.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `profile_id` | `uuid` | NO | FK → `profiles(id)` UNIQUE ON DELETE CASCADE |
| `bio` | `text` | YES | Max length enforced in app (e.g. 500) |
| `content_category` | `text` | NO | For filtering |
| `social_handles` | `jsonb` | YES | e.g. `{ "instagram": "@x", "tiktok": "@y" }` |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

### RLS — `creators`

| Operation | Who |
|-----------|-----|
| SELECT | Own creator; brands read creators who applied to **their** campaigns (Phase 3 policy); public read **optional** limited fields for discovery (Phase 2 search); `admin` all |
| INSERT | Own profile, `role = 'creator'` |
| UPDATE | Own creator only |
| DELETE | Denied MVP |

---

## Table: `end_user_profiles`

1:1 with `profiles` where `role = 'end_user'`.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `profile_id` | `uuid` | NO | FK → `profiles(id)` UNIQUE ON DELETE CASCADE |
| `location` | `text` | YES | Optional city/region |
| `points_balance` | `integer` | NO | Default `0`; updated via ledger trigger |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

### RLS — `end_user_profiles`

| Operation | Who |
|-----------|-----|
| SELECT | Own profile only; `admin` all |
| INSERT | Own profile, `role = 'end_user'` |
| UPDATE | Own row for `location` only; `points_balance` updated by **security definer** function / trigger only |
| DELETE | Denied MVP |

---

## Phase 1 — Database triggers & functions (intent)

| Name | Purpose |
|------|---------|
| `handle_new_user()` | After `auth.users` insert → create `profiles` row (role from metadata or pending) |
| `set_updated_at()` | Before UPDATE on all tables |
| `enforce_profile_role_match()` | Prevent inserting `brands` row unless `profiles.role = 'brand'` (same for creators / end_user) |

Sign-up flow: set `raw_user_meta_data.role` in Supabase Auth, then trigger creates profile + empty extension row or onboarding creates extension.

---

## Phase 1 — migration order

1. Extensions: `pgcrypto` if needed  
2. Enums: `user_role` only (other enums in later migrations)  
3. `profiles` + RLS  
4. `brands`, `creators`, `end_user_profiles` + RLS  
5. Triggers: `updated_at`, `handle_new_user`, role enforcement  
6. Seed (optional): one `admin` profile for Phase 6 prep  

---

# Phase 2 — Brand campaigns (spec only)

**Roadmap:** Phase 2 · **PRD:** §4.2  
**Migration target:** `*_phase2_campaigns.sql` (after Phase 1 deployed)

## Table: `campaigns`

Owned by a brand; includes deal-surfacing fields for Phase 4.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `brand_id` | `uuid` | NO | FK → `brands(id)` ON DELETE CASCADE |
| `name` | `text` | NO | Campaign title |
| `description` | `text` | NO | Brief |
| `objective` | `text` | YES | |
| `content_type_required` | `text` | NO | e.g. video, post, story |
| `reward_type` | `reward_type` | NO | cash / product / voucher |
| `reward_amount` | `numeric(12,2)` | YES | Cash amount; nullable for product/voucher |
| `reward_description` | `text` | YES | Non-cash reward detail |
| `starts_at` | `timestamptz` | NO | |
| `ends_at` | `timestamptz` | NO | |
| `max_creators` | `integer` | NO | Cap on accepted creators |
| `status` | `campaign_status` | NO | default `draft` |
| `published_at` | `timestamptz` | YES | Set when moving to `active` |
| `deal_title` | `text` | YES | End-user facing (required when published) |
| `deal_description` | `text` | YES | |
| `claim_type` | `claim_type` | YES | promo_code or external_link |
| `promo_code` | `text` | YES | |
| `claim_url` | `text` | YES | |
| `deal_expires_at` | `timestamptz` | YES | For expiry notifications (Phase 5) |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Indexes:** `(brand_id)`, `(status)`, `(status, ends_at)` for active feed

**Business rules (app + check constraints):**

- `ends_at > starts_at`
- `published_at` required when `status = 'active'`
- Deal fields required when `status = 'active'` (for End User feed)

### RLS — `campaigns`

| Operation | Who |
|-----------|-----|
| SELECT | Brand owner (`brand_id` matches auth user's brand); creators see `status = 'active'` only; end users see `active` campaigns with deal fields; `admin` all |
| INSERT | Brand owner only |
| UPDATE | Brand owner only |
| DELETE | Denied MVP (use `status = completed` or draft delete in app) |

---

# Phase 3 — Creator participation (spec only)

**Roadmap:** Phase 3 · **PRD:** §4.3  
**Migration target:** `*_phase3_applications.sql`

## Table: `campaign_applications`

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `campaign_id` | `uuid` | NO | FK → `campaigns(id)` ON DELETE CASCADE |
| `creator_id` | `uuid` | NO | FK → `creators(id)` ON DELETE CASCADE |
| `status` | `application_status` | NO | default `pending` |
| `pitch` | `text` | YES | Max 300 chars in app |
| `submission_url` | `text` | YES | Social post URL |
| `submission_storage_path` | `text` | YES | Supabase Storage path |
| `submitted_at` | `timestamptz` | YES | |
| `reward_status` | `reward_status` | YES | NULL until accepted; then pending → approved → paid |
| `reviewed_at` | `timestamptz` | YES | Brand accept/reject timestamp |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Indexes:** `unique (campaign_id, creator_id)` — one application per creator per campaign

### RLS — `campaign_applications`

| Operation | Who |
|-----------|-----|
| SELECT | Applicant creator; campaign's brand owner; `admin` all |
| INSERT | Creator own row; campaign must be `active` |
| UPDATE | Creator: `pitch` while `pending`; submission fields when `accepted`; Brand: `status`, `reward_status`, `reviewed_at` |
| DELETE | Denied MVP |

---

## Storage bucket: `submissions` (Phase 3)

| Setting | Value |
|---------|--------|
| Bucket | `submissions` (private) |
| Path pattern | `{creator_id}/{campaign_id}/{filename}` |
| Max size | Enforce in app (e.g. 10MB) |

### Storage RLS (intent)

- Creator with `accepted` application can upload to own path prefix  
- Brand owner of campaign can read objects for that campaign  
- `admin` read all  

---

# Phase 4 — End-user deals & points (spec only)

**Roadmap:** Phase 4 · **PRD:** §4.4  
**Migration target:** `*_phase4_deals_points.sql`

## Table: `saved_deals`

Bookmarks linking end user to a campaign (deal).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `profile_id` | `uuid` | NO | FK → `profiles(id)` — end_user only |
| `campaign_id` | `uuid` | NO | FK → `campaigns(id)` ON DELETE CASCADE |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Indexes:** `unique (profile_id, campaign_id)`

### RLS — `saved_deals`

| Operation | Who |
|-----------|-----|
| SELECT | Own rows only |
| INSERT | Own profile; campaign `active` with deal fields |
| DELETE | Own rows only |
| UPDATE | Denied (no fields to update) |

---

## Table: `points_ledger`

Append-only audit log; drives `end_user_profiles.points_balance`.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | `uuid` | NO | PK |
| `profile_id` | `uuid` | NO | FK → `profiles(id)` |
| `action` | `points_action` | NO | signup / save_deal / visit_deal |
| `points` | `integer` | NO | Positive delta (+50, +10, +5 per PRD) |
| `reference_id` | `uuid` | YES | `campaign_id` or `saved_deals.id` for idempotency |
| `created_at` | `timestamptz` | NO | |

**Indexes:** `unique (profile_id, action, reference_id)` where `reference_id` not null — prevent duplicate earn

### RLS — `points_ledger`

| Operation | Who |
|-----------|-----|
| SELECT | Own rows only |
| INSERT | **Security definer** function only (not direct client insert) |
| UPDATE / DELETE | Denied |

### Points function (intent)

`award_points(profile_id, action, reference_id)`:

- Validates `role = end_user`
- Inserts ledger row if not duplicate
- Increments `end_user_profiles.points_balance`

**PRD amounts:** signup `50`, save_deal `10`, visit_deal `5`

---

# Cross-phase migration order (full MVP data model)

| Order | Migration | Phase |
|-------|-----------|-------|
| 1 | Enums + `profiles` | 1 |
| 2 | `brands`, `creators`, `end_user_profiles` | 1 |
| 3 | Triggers + optional seed | 1 |
| 4 | Remaining enums + `campaigns` | 2 |
| 5 | `campaign_applications` + Storage policies | 3 |
| 6 | `saved_deals`, `points_ledger`, points functions | 4 |

Phases 5–6 add `notifications` and admin policies — spec in a future `schema.md` revision.

---

# RLS summary matrix

| Table | brand | creator | end_user | admin |
|-------|-------|---------|----------|-------|
| `profiles` | own | own | own | all |
| `brands` | own CRUD | read limited | — | all |
| `creators` | read applicants | own CRUD | — | all |
| `end_user_profiles` | — | — | own read/update location | all |
| `campaigns` | own CRUD | read active | read active deals | all |
| `campaign_applications` | review own campaigns | own apply/submit | — | all |
| `saved_deals` | — | — | own | all |
| `points_ledger` | — | — | read own | all |

---

# TypeScript types (Backend Agent)

After migrations, regenerate:

```bash
supabase gen types typescript --project-id <PROJECT_ID> > src/types/database.ts
```

Use generated `Database` type in server actions; never expose service role to client.

---

# Architect checklist (Database Agent gate)

- [x] Table list with `id`, `created_at`, `updated_at` on each table  
- [x] `snake_case` names; foreign keys documented  
- [x] RLS intent per table (SELECT/INSERT/UPDATE/DELETE)  
- [x] Enum for roles: `brand`, `creator`, `end_user`, `admin`  
- [x] Migration order (dependencies first)  

---

## Revision history

| Version | Date | Change |
|---------|------|--------|
| 1.0 | May 2026 | Phase 1 full spec; Phases 2–4 tables documented |

---

*Next: Database Agent → `supabase/migrations/*_phase1_profiles.sql`*
