# Javis / Nira — AI Agent Playbook

**Project root:** `D:\Marketing\javis-nira`  
**Open this folder in Cursor** so `.cursor/rules/` load automatically.

## Agent roster

| # | Agent | Rule file | Activates on (globs) | Writes to |
|---|--------|-----------|----------------------|-----------|
| 1 | **Architect** | `.cursor/rules/600-architect-agent.mdc` | `docs/**` | `docs/*.md` |
| 2 | **Database** | `.cursor/rules/610-database-agent.mdc` | `supabase/**` | `supabase/migrations/`, `seed.sql` |
| 3 | **Backend** | `.cursor/rules/620-backend-agent.mdc` | `src/app/api/`, `src/actions/`, `src/lib/` | Server code only |
| 4 | **Frontend** | `.cursor/rules/630-frontend-agent.mdc` | `src/app/**` | Pages, layouts, UI |
| 5 | **UI/UX** | `.cursor/rules/640-ui-ux-agent.mdc` | `src/components/`, `src/styles/` | Style/a11y only |
| 6 | **QA** | `.cursor/rules/650-qa-agent.mdc` | `**/*.test.*`, `__tests__/` | Tests only |
| 7 | **DevOps** | `.cursor/rules/660-devops-agent.mdc` | `.github/`, `vercel.json`, `.env.example` | Infra only |
| 8 | **Security** | `.cursor/rules/670-security-agent.mdc` | All files (read-only) | `docs/security.md` only |

Shared rules (always on): `000-javis-nira-core.mdc`, `010-folder-ownership.mdc`, `500-agent-roles.mdc`.

## Build pipeline (one agent, one file)

```mermaid
flowchart LR
  A[Architect specs] --> B[Database SQL]
  B --> C[Backend lib/actions]
  C --> D[Frontend UI]
  D --> E[UI/UX polish]
  E --> F[QA tests]
  F --> G[DevOps CI]
  G --> H[Security audit]
```

## Current status

| Deliverable | Status |
|-------------|--------|
| `docs/roadmap.md` | Done |
| `docs/schema.md` | Done |
| `docs/api.md` | **Next (Architect)** |
| Phase 1 migration | Done |
| `src/lib/supabase/server.ts` | Done |
| Auth UI + onboarding + dashboards | Done |

## Copy-paste invocations

### Architect (next task)

```
Act as the Architect Agent per .cursor/rules/600-architect-agent.mdc.
Task: Create docs/api.md for Phase 1 auth and profile server actions.
Constraints: One file only. Explain plan first. Handoff to Backend Agent.
```

### Database

```
Act as the Database Agent per .cursor/rules/610-database-agent.mdc.
Task: [migration description from docs/schema.md]
Constraints: One migration file. DOWN as SQL comments.
```

### Backend

```
Act as the Backend Agent per .cursor/rules/620-backend-agent.mdc.
Task: [e.g. Create src/lib/supabase/server.ts]
Constraints: One file only. { data, error }. Zod on inputs.
```

### Frontend

```
Act as the Frontend Agent per .cursor/rules/630-frontend-agent.mdc.
Task: [e.g. Create (auth)/sign-up page]
Constraints: One file. RSC default. Loading + error UI.
```

### UI/UX

```
Act as the UI/UX Agent per .cursor/rules/640-ui-ux-agent.mdc.
Task: Review [component path] for spacing, contrast, mobile.
Constraints: One file. No logic changes.
```

### QA

```
Act as the QA Agent per .cursor/rules/650-qa-agent.mdc.
Task: Tests for [feature].
Constraints: Test files only. Happy + error + edge.
```

### DevOps

```
Act as the DevOps Agent per .cursor/rules/660-devops-agent.mdc.
Task: [e.g. .env.example + CI workflow]
Constraints: One file. No secrets.
```

### Security

```
Act as the Security Agent per .cursor/rules/670-security-agent.mdc.
Task: Audit Phase 1 RLS; update docs/security.md.
Constraints: docs/security.md only. Read-only elsewhere.
```

## Workflow rules (all agents)

1. **Explain before edit** (RULE-001)  
2. **One file per task** unless user approves more (RULE-002)  
3. **Review diff** before accept — never blind Accept All  
4. **Commit** after each working feature (`feat:` / `docs:` / `test:`)  
5. **Do not touch** `.env.local` — human only  

## Phase → agent map

| Phase | Lead agents |
|-------|-------------|
| 0 Landing | Frontend ✅ |
| 1 Auth | Architect → Database ✅ → Backend → Frontend |
| 2 Brand | Architect → Database → Backend → Frontend |
| 3 Creator | Same pattern |
| 4 End user | Same pattern |
| 5 Notifications | Backend + Frontend |
| 6 Admin | All portals + Security |
| 7 QA | QA |
| 8 Launch | DevOps + Security |

*Playbook v1.0 — May 2026*
