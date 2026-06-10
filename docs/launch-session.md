# Launch session — Full deploy (option 3)

Track progress here. **Pause after each step** until confirmed.

---

## Current environment snapshot

| Item | Status |
|------|--------|
| `.env.local` Supabase keys | Placeholders — **Step 1 required** |
| `DEV_BYPASS_AUTH` | `true` locally (OK for dev; **never on Vercel**) |
| Git remote | None configured |
| Vercel CLI | Not logged in (`vercel login` needed) |
| GitHub CLI (`gh`) | Not installed |
| Supabase CLI | v2.105.0 available |

---

## Step 1 — Supabase production project

**Owner: You (dashboard)**  
**Agent: Verifies migrations list & auth URL instructions**

- [ ] Create project at [supabase.com/dashboard](https://supabase.com/dashboard)
- [ ] Copy **Project URL** + **anon public** key → `D:\Marketing\javis-nira\.env.local`
- [ ] Comment out or remove `DEV_BYPASS_AUTH=true` when testing real auth locally
- [ ] Run all 6 migrations in **SQL Editor** (order below)
- [ ] Auth → URL configuration (temporary until Vercel URL known):
  - Site URL: `http://localhost:3000`
  - Redirect: `http://localhost:3000/auth/callback`
- [ ] (Optional) Disable email confirmation for first test: Auth → Providers → Email
- [ ] Reply: **"Step 1 done"** + project ref (e.g. `abcdefghijklmnop`)

### Migration order (run each file whole)

1. `supabase/migrations/20260529100000_phase1_profiles.sql`
2. `supabase/migrations/20260530100000_phase2_campaigns.sql`
3. `supabase/migrations/20260531100000_phase3_applications.sql`
4. `supabase/migrations/20260601100000_phase4_deals_points.sql`
5. `supabase/migrations/20260602100000_phase5_notifications.sql`
6. `supabase/migrations/20260603100000_phase6_moderation.sql`

### Local verify after Step 1

```powershell
cd D:\Marketing\javis-nira
# Edit .env.local — real keys, DEV_BYPASS_AUTH removed
npm run dev
# Test: /sign-up?role=brand
```

---

## Step 2 — GitHub

**Owner: You**  
**Agent: Can help with commands once repo URL exists**

- [ ] Create empty repo on GitHub (e.g. `javis-nira`)
- [ ] Commit & push `javis-nira` folder (agent can run if you ask)
- [ ] Reply: **"Step 2 done"** + repo URL

```powershell
cd D:\Marketing\javis-nira
git remote add origin https://github.com/YOUR_USER/javis-nira.git
git push -u origin master
```

---

## Step 3 — Vercel

**Owner: You (dashboard or CLI login)**  
**Agent: Documents env vars; does not deploy without OK**

- [ ] `npx vercel login` (browser) OR import repo in [vercel.com/new](https://vercel.com/new)
- [ ] Root directory: repository root (`javis-nira` contents at root)
- [ ] Environment variables (Production):

  | Name | Value |
  |------|--------|
  | `NEXT_PUBLIC_SUPABASE_URL` | From Supabase |
  | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | From Supabase |

  **Do not set** `DEV_BYPASS_AUTH`.

- [ ] Deploy → copy production URL (e.g. `https://javis-nira-xxx.vercel.app`)
- [ ] Reply: **"Step 3 done"** + production URL

---

## Step 4 — Wire Supabase auth to Vercel URL

**Owner: You (Supabase dashboard)**

- [ ] Authentication → URL configuration:
  - **Site URL:** `https://YOUR-VERCEL-URL.vercel.app`
  - **Redirect URLs:** `https://YOUR-VERCEL-URL.vercel.app/auth/callback`
- [ ] Reply: **"Step 4 done"**

---

## Step 5 — Smoke test (production)

- [ ] `/` loads
- [ ] Sign up as brand → onboarding → dashboard
- [ ] Create & publish campaign
- [ ] Sign up as creator → apply
- [ ] `/dev` returns 404 or bypass off (production has no dev bypass)

---

## Step 6 — Admin (optional)

```sql
-- Run in Supabase SQL Editor after first user exists
UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@email.com';
```

---

*Last updated: start of launch session (option 3).*
