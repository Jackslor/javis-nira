# Javis / Nira — MVP Test Plan

**Phase:** 7 (QA & hardening)  
**Last updated:** June 2026

---

## Automated suite

| Command | Purpose |
|---------|---------|
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit tests (`__tests__/`) |
| `npm run build` | Production build |

CI runs all four on every push/PR to `main` (see `.github/workflows/ci.yml`).

---

## Critical user journeys (manual / future E2E)

### 1. Brand campaign lifecycle

1. Sign in as brand (or `/dev` → Enter as Brand).
2. Create draft campaign at `/brand/campaigns/new`.
3. Publish with deal fields on campaign detail.
4. Verify campaign appears as **active**.

### 2. Creator participation

1. Enter as creator.
2. Open `/creator/feed` → apply to active campaign.
3. Switch to brand → accept application on `/brand/campaigns/[id]`.
4. Switch to creator → submit deliverable URL.
5. Brand approves reward → marks paid.
6. Creator checks `/creator/earnings`.

### 3. Member deals & points

1. Enter as member.
2. Browse `/member/deals` → open deal (+5 visit points).
3. Save deal (+10 points).
4. Confirm balance on `/member/profile`.

### 4. Notifications

1. After apply → brand sees notification.
2. After accept → creator sees notification.
3. Saved deal near expiry → member sees expiring alert.

### 5. Admin

1. Enter as admin.
2. List users and campaigns.
3. Create moderation flag → resolve or dismiss.

### 6. Auth guards

1. With dev bypass **off** and no session: `/brand/dashboard` redirects to login.
2. Wrong portal role redirects to correct dashboard.

---

## Responsive checklist

Test at **375px**, **768px**, **1280px**:

- [ ] `/` landing
- [ ] `/brand/campaigns`
- [ ] `/creator/feed`
- [ ] `/member/deals`
- [ ] `/admin/users`

---

## Error / loading states

- [ ] Invalid campaign ID → 404 or user-friendly error
- [ ] Form validation errors surface on auth and campaign forms
- [ ] No blank screens on dynamic dashboard routes

---

## Out of scope (MVP)

- Stripe / payments
- Email or push notifications
- E2E browser automation (optional post-launch; Playwright candidate)
