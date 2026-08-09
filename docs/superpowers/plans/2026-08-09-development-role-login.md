# Development Role Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add safe one-click customer and operations logins in development while preserving the production credential form.

**Architecture:** The Hono auth routes validate a role and resolve it to an existing seed username before issuing the same database-backed session used by password login. The React login page uses a build-time development branch and a dedicated API function, with deterministic role destinations and a guest link.

**Tech Stack:** Hono, Zod, PostgreSQL-backed sessions, React 19, TanStack Query, Vite 8, Vitest, Testing Library.

## Global Constraints

- `POST /auth/dev-login` works only when the resolved server environment is exactly `development`; every other environment receives 404.
- No seed password is accepted by the endpoint or included in the frontend bundle.
- Missing seed users produce a retryable development error and are never created during login.
- Development destinations are `/orders` for `customer` and `/admin/orders` for `admin`.
- Production preserves the existing username/password form and safe `returnTo` behavior.
- Existing user processes and untracked `.agents/`, `.superpowers/`, and `.vscode/` remain untouched.

---

### Task 1: Development session endpoint

**Files:**

- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.schemas.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.routes.ts`
- Test: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.routes.test.ts`

**Interfaces:**

- Consumes: `{ role: "customer" | "admin" }`, existing `AuthRepository.findLoginUser`, session utilities, and `nodeEnv`.
- Produces: `POST /auth/dev-login` returning the safe `AuthUser` envelope and the ordinary `tonebox_session` cookie.

- [ ] **Step 1: Write failing route tests**

Add assertions that development role requests resolve `customer` to `neo` and `admin` to `ydp`, create a hashed session, omit `passwordHash`, reject invalid roles with `INVALID_DEV_LOGIN`, report `DEV_ACCOUNT_UNAVAILABLE` when the seed user is missing, and return 404 under `production` or an undefined environment.

- [ ] **Step 2: Run the focused backend tests and verify RED**

Run: `pnpm test src/features/auth/auth.routes.test.ts`

Expected: FAIL because `/auth/dev-login` is not implemented.

- [ ] **Step 3: Add schema and minimal route implementation**

Add `devLoginSchema = z.object({ role: z.enum(["customer", "admin"]) })`. Resolve `nodeEnv ?? process.env.NODE_ENV`, return `c.notFound()` unless it is `development`, map the role to its seed username, look up the account, create a standard session, strip `passwordHash`, and return the safe user.

- [ ] **Step 4: Run focused and full backend tests**

Run: `pnpm test src/features/auth/auth.routes.test.ts && pnpm test`

Expected: all route and backend tests pass.

### Task 2: Environment-specific login UI

**Files:**

- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/auth/auth.types.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/auth/api.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/auth/LoginPage.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/i18n/translation.ts`
- Test: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/auth/auth-components.test.tsx`

**Interfaces:**

- Consumes: `devLogin({ role })`, `import.meta.env.DEV`, existing auth query cache, and `onNavigate`.
- Produces: `LoginPage({ onNavigate, isDevelopment? })` with role buttons in development and the credential form in production.

- [ ] **Step 1: Write failing component tests**

Mock `devLogin` and assert the development view exposes “以租客身份进入”, “以运营人员身份进入”, and “先以游客身份浏览”; clicking each role caches the returned user and navigates to its deterministic destination. Assert the guest link calls `onNavigate("/")`, errors remain retryable, and `isDevelopment={false}` renders username/password without development controls.

- [ ] **Step 2: Run the focused frontend tests and verify RED**

Run: `pnpm test src/features/auth/auth-components.test.tsx`

Expected: FAIL because the role API and environment-specific view do not exist.

- [ ] **Step 3: Add the API types and minimal UI**

Add `DevLoginInput`, `devLogin`, localized role copy, a responsive two-column role grid, pending/error states, and the guest link. Keep the production form behavior unchanged and default `isDevelopment` to `import.meta.env.DEV`.

- [ ] **Step 4: Run focused and full frontend tests**

Run: `pnpm test src/features/auth/auth-components.test.tsx && pnpm test`

Expected: all auth component and frontend tests pass.

### Task 3: Verification and review

**Files:**

- Verify: both repositories and the development-role-login design.

**Interfaces:**

- Consumes: completed backend and frontend behavior.
- Produces: automated, browser, production-build, Git, process, and temporary-data evidence.

- [ ] **Step 1: Run static and automated verification**

Run in the backend: `pnpm test && pnpm test:integration && pnpm build && pnpm audit --prod`.

Run in the frontend: `pnpm test && pnpm typecheck && pnpm lint && pnpm build && pnpm audit --prod`.

Expected: every command exits 0 with no failing tests, diagnostics, or production dependency vulnerabilities.

- [ ] **Step 2: Run isolated browser acceptance**

Start development backend/frontend and production preview on unused ports with matching CORS/API settings. Verify development customer login reaches `/orders`, operations login reaches `/admin/orders`, guest returns to `/`, and production preview displays only the credential form.

- [ ] **Step 3: Review and clean up**

Review the scoped diff independently, fix Critical and Important findings, stop only self-started processes, verify named temporary data residue is zero, and run `git diff --check` plus `git status --short` in both repositories.
