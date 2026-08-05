# ToneBox Documentation Consolidation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace completed reviews, plans, specs, tutorials, and handoffs with a small set of current authoritative documents across the ToneBox frontend and backend repositories.

**Architecture:** The frontend repository becomes the canonical home for cross-repository product state, architecture, decisions, Agent methodology, and the dual-role case study. Each repository keeps a self-contained README; Git history replaces a checked-out archive of completed process documents.

**Tech Stack:** Markdown, Git, pnpm, Prettier, ripgrep.

## Global Constraints

- Preserve `.agents/`, `.superpowers/`, `.vscode/`, environment files, source code, tests, and assets.
- Preserve every media attribution entry and license/source URL.
- Do not retain an archive directory; deleted tracked documents remain recoverable through Git history.
- Extract the useful decision from the ignored frontend handoff before deleting it; its full text is not recoverable from Git.
- Keep frontend and backend commits separate.
- Do not claim historical test counts as current unless they are dated 2026-08-05.

---

### Task 1: Build the canonical frontend documentation set

**Files:**

- Replace: `README.md`
- Create: `docs/project-status.md`
- Create: `docs/architecture.md`
- Create: `docs/decisions.md`
- Create: `docs/case-studies/dual-role-rental-agent-workflow.md`
- Modify: `docs/agent-collaboration-methodology.md`
- Preserve: `docs/product-media-attribution.md`

**Interfaces:**

- Produces: a README navigation list containing every retained frontend document.
- Produces: exactly one source for current status, architecture, decisions, and the rental Agent case study.

- [ ] **Step 1: Replace the template README**

Write these sections with current commands from `package.json`: `ToneBox`, `Current milestone`, `Quick start`, `Repository relationship`, `Documentation`, `Verification`, and `Scope boundary`. The quick start must use `pnpm install`, `pnpm dev`, and `VITE_API_BASE_URL` without reading or embedding environment secrets.

- [ ] **Step 2: Create current project status**

Include the completed customer/admin flow, dated verification evidence, current branch names, known browser date-control limitation, explicit non-goals, and the recommended manual smoke test before the next feature.

- [ ] **Step 3: Create current architecture**

Document this request path:

```text
React page -> TanStack Query -> shared HTTP client -> Hono route
-> Zod/auth middleware -> PostgreSQL repository/transaction -> ApiResponse
```

List catalog, auth, customer order, and admin order endpoints; explain string BIGINT IDs, session-token hashing, price snapshots, inclusive dates, and serialized availability decisions.

- [ ] **Step 4: Create the decision record**

Preserve these decisions with context and consequences: real/reference/pending media semantics; rejection of generated blueprints and Tone Lab; lightweight route/repository modules; exact-origin credentialed CORS; pending orders do not reserve stock; confirmation-time row locking; payment/logistics deferred.

- [ ] **Step 5: Create the dual-role Agent case study**

Condense design, plan, commits, red/green tests, PostgreSQL concurrency, browser acceptance, the native date-input automation limitation, temporary-data cleanup, interview summary, and lessons into one case study without duplicating the full current status.

- [ ] **Step 6: Repair methodology links**

Replace links to deleted specs, plans, and checkpoints with links to `decisions.md`, `project-status.md`, and the case study. Add a 1.2 version entry explaining that working-tree documentation was reduced and Git history became the archive.

- [ ] **Step 7: Verify the canonical set before deletion**

Run:

```bash
pnpm exec prettier --check README.md docs/project-status.md docs/architecture.md docs/decisions.md docs/case-studies/dual-role-rental-agent-workflow.md docs/agent-collaboration-methodology.md docs/product-media-attribution.md
git diff --check
```

Expected: both commands exit 0 and all seven retained documents exist.

### Task 2: Make the backend repository self-documenting

**Files:**

- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/README.md`

**Interfaces:**

- Produces: a standalone backend quick start and current API reference.
- Consumes: current `package.json`, `src/config/env.ts`, `src/app.ts`, migrations, and seed policy.

- [ ] **Step 1: Write the backend README**

Include: purpose; prerequisites; ignored environment variables by name but not value; install/migrate/seed/dev commands; catalog/auth/customer/admin endpoints; response envelope; directory map; quick versus integration tests; seed and production safety; link text pointing to the sibling frontend repository as the canonical cross-repository documentation home.

- [ ] **Step 2: Verify backend instructions**

Run:

```bash
pnpm test
pnpm test:integration
pnpm build
pnpm audit --prod
git diff --check
```

Expected: 93 quick tests and 10 database integration tests pass, TypeScript exits 0, and the production audit reports no known vulnerabilities.

### Task 3: Remove superseded documents and handoffs

**Files:**

- Delete: `docs/review/`
- Delete: `docs/superpowers/specs/`
- Delete: `docs/superpowers/plans/`
- Delete untracked: `handoff-tonebox-pedal-visual-assets.md`
- Delete backend: `/Users/yangdanping/Desktop/personal_project/tonebox_server/handoff-tonebox-catalog-db-api.md`
- Delete backend: `/Users/yangdanping/Desktop/personal_project/tonebox_server/docs/hono-demo-to-tonebox.md`
- Delete backend: `/Users/yangdanping/Desktop/personal_project/tonebox_server/docs/superpowers/plans/2026-07-11-tonebox-quality-hardening.md`

**Interfaces:**

- Consumes: the canonical documents from Tasks 1 and 2.
- Produces: no duplicate historical source in either working tree.

- [ ] **Step 1: Delete tracked frontend history documents with `apply_patch`**

Remove every tracked file under `docs/review`, `docs/superpowers/specs`, and `docs/superpowers/plans` after confirming the canonical replacements are present.

- [ ] **Step 2: Delete the ignored frontend handoff with `apply_patch`**

Remove `handoff-tonebox-pedal-visual-assets.md`. Report that its full text was never tracked and is not recoverable from Git; its still-valid decision is preserved in `docs/decisions.md`.

- [ ] **Step 3: Delete backend legacy documents with `apply_patch`**

Remove the root handoff, Hono tutorial, and completed hardening plan. They remain recoverable from backend Git history.

- [ ] **Step 4: Prove there are no stale references**

Run in both repositories:

```bash
rg -n "docs/review|docs/superpowers|handoff-tonebox|hono-demo-to-tonebox" --glob '*.md' .
```

Expected: no matches in retained Markdown.

### Task 4: Final document and repository verification

**Files:**

- Verify: all retained frontend and backend Markdown.

**Interfaces:**

- Produces: two reviewable Git commits and a safe documentation checkpoint.

- [ ] **Step 1: Check the final document inventory and size**

Run `git ls-files '*.md'` in each repository and verify only the approved files remain after staged deletions. Compare `wc -l` with the pre-consolidation baseline of 6,188 frontend lines and 745 backend lines.

- [ ] **Step 2: Validate formatting, links, and placeholders**

Use Prettier on the frontend-retained set, `rg` for deleted paths, and `rg -n "TO[D]O|TB[D]|place[H]older|待[定]|以后[补]"` on all retained documents. Verify every relative Markdown link resolves to an existing file.

- [ ] **Step 3: Commit backend documentation separately**

```bash
git add README.md docs/hono-demo-to-tonebox.md docs/superpowers/plans/2026-07-11-tonebox-quality-hardening.md handoff-tonebox-catalog-db-api.md
git commit -m "docs: consolidate backend guidance"
```

Deleted paths are included only when tracked and present in the index.

- [ ] **Step 4: Commit frontend documentation consolidation**

```bash
git add README.md docs
git commit -m "docs: consolidate project knowledge"
```

The ignored handoff deletion is intentionally absent from the Git commit.

- [ ] **Step 5: Read final status**

Expected backend status: clean. Expected frontend status: only the pre-existing untracked `.agents/`, `.superpowers/`, and `.vscode/` directories remain.
