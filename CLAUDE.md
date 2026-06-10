# Javis / Nira — Project Context for AI Agents

## What This App Is

A SaaS marketplace platform that connects brands, creators, and end users.

- Brands can create campaigns and find creators
- Creators can apply to campaigns and earn rewards
- End users discover deals and earn membership benefits

## Current Development Phase

_Update weekly._

| Field | Value |
|-------|--------|
| Week | _[NUMBER]_ |
| Working | _[LIST WHAT WORKS]_ |
| In Progress | _[CURRENT FEATURE]_ |
| Blocked | _[ANY BLOCKERS]_ |

## DO NOT TOUCH

- `supabase/migrations/` — Database Agent only
- `.env.local` — humans only, never agents
- `src/lib/supabase/server.ts` — Backend Agent only

## Active Database Tables

_Update as tables are added._

- `profiles` (users)
- `brands`
- `creators`
- `campaigns`
- `campaign_applications`
- `rewards`
- `memberships`

## Key Technical Decisions

- **Auth:** Supabase Auth — email/password + Google OAuth
- **Sessions:** Supabase SSR cookies (not JWT in `localStorage`)
- **State:** React Server Components first; `useState` only when needed
- **Forms:** React Hook Form + Zod
- **UI:** shadcn/ui + Tailwind customization

## Example Git Workflow

```bash
# Start a new feature
git checkout main
git pull origin main
git checkout -b feat/campaign-creation-form

# After a working change
git add src/components/brand/CampaignForm.tsx
git commit -m "feat: add campaign creation form with Zod validation

- CampaignForm with title, budget, deadline fields
- Zod schema for input validation
- Loading and error states included
- Mobile responsive layout"

# Before opening PR
npm run build
npx tsc --noEmit
npm run lint

git push origin feat/campaign-creation-form
# Open PR on GitHub → merge to main → Vercel deploys
```

## Cursor Rules

Project rules live in `.cursor/rules/` as `.mdc` files. Core behavior (RULE-001–008), folder ownership, and agent roles are always applied.
@AGENTS.md
