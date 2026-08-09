# Login ASCII Banner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a responsive login page with an animated ASCII image banner, foreground mobile form, and development-only account hint.

**Architecture:** A focused `LoginBanner` component owns the presentation of the existing `AsciiImage` renderer and its overlay layers. `LoginPage` owns the responsive page shell and unchanged authentication behavior. CSS keyframes move the completed canvas surface instead of triggering continuous React renders or canvas redraws.

**Tech Stack:** React 19, TypeScript, Tailwind CSS 4, Vitest, Testing Library, existing `AsciiImage` renderer.

## Global Constraints

- Desktop uses an equal-width split; mobile keeps the form in the first viewport over a full-screen background.
- The source image is `/Users/yangdanping/Downloads/240_F_78535428_T9yFWT9s0RXbdOpeG9gnO005Adtocm0v.jpg`.
- Motion must preserve the ASCII surface and stop for `prefers-reduced-motion: reduce`.
- The seed-account hint is only rendered in Vite development mode.
- Existing authentication, safe-return, loading, and error behavior must remain unchanged.

---

### Task 1: Lock the responsive login contract with tests

**Files:**

- Modify: `src/features/auth/auth-components.test.tsx`
- Test: `src/features/auth/auth-components.test.tsx`

**Interfaces:**

- Consumes: `LoginPage({ onNavigate })`.
- Produces: assertions for `data-testid="login-banner"`, `/images/auth/login-pedal.jpg`, `login-banner-motion`, removed marketing copy, one ToneBox heading, and the development hint trigger.

- [ ] **Step 1: Write the failing test**

```tsx
it("renders the ASCII login banner without pushing a separate marketing panel", () => {
  renderWithClient(<LoginPage onNavigate={vi.fn()} />)
  const banner = screen.getByTestId("login-banner")
  expect(banner).toHaveClass("absolute", "lg:relative")
  expect(screen.getByTestId("ascii-image-source")).toHaveAttribute(
    "src",
    "/images/auth/login-pedal.jpg"
  )
  expect(banner.querySelector("figure")).toHaveClass("login-banner-motion")
  expect(
    screen.queryByText("继续你的 ToneBox 租赁流程")
  ).not.toBeInTheDocument()
  expect(screen.getAllByRole("heading", { name: "ToneBox" })).toHaveLength(1)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/features/auth/auth-components.test.tsx`

Expected: FAIL because the banner and its test id do not exist yet.

- [ ] **Step 3: Add the development hint test**

```tsx
it("exposes the seed-account hint from a development-only trigger", () => {
  renderWithClient(<LoginPage onNavigate={vi.fn()} />)
  const trigger = screen.getByRole("button", { name: "查看开发账号提示" })
  expect(trigger).toHaveAttribute("aria-describedby", "seed-account-hint")
  expect(screen.getByRole("tooltip")).toHaveTextContent("开发种子账号")
})
```

- [ ] **Step 4: Re-run test to confirm both failures describe missing UI**

Run: `pnpm test src/features/auth/auth-components.test.tsx`

Expected: FAIL on the missing banner and development hint trigger.

### Task 2: Add the asset, banner component, and motion

**Files:**

- Create: `public/images/auth/login-pedal.jpg`
- Create: `src/features/auth/LoginBanner.tsx`
- Modify: `src/index.css`

**Interfaces:**

- Consumes: `AsciiImageProps`, `useI18n()` and `/images/auth/login-pedal.jpg`.
- Produces: `LoginBanner()` with `data-testid="login-banner"` and the `login-banner-motion` figure class.

- [ ] **Step 1: Copy the user-provided binary asset to the public auth directory**

Run: `mkdir -p public/images/auth && cp /Users/yangdanping/Downloads/240_F_78535428_T9yFWT9s0RXbdOpeG9gnO005Adtocm0v.jpg public/images/auth/login-pedal.jpg`

Expected: the copied file is a readable JPEG at the public URL path.

- [ ] **Step 2: Implement the focused banner component**

```tsx
export function LoginBanner() {
  const { t } = useI18n()
  return (
    <div
      className="absolute inset-0 overflow-hidden bg-black lg:relative"
      data-testid="login-banner"
    >
      <AsciiImage
        alt={t("auth.loginBannerAlt")}
        className="login-banner-motion aspect-auto h-full w-[112%] max-w-none"
        loading="eager"
        fetchPriority="high"
        src="/images/auth/login-pedal.jpg"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/60 lg:bg-black/15"
      />
    </div>
  )
}
```

- [ ] **Step 3: Add the animation and reduced-motion override**

```css
@keyframes login-banner-pan {
  0%,
  8% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
  76% {
    opacity: 1;
    transform: translate3d(-10.714%, 0, 0);
  }
  86% {
    opacity: 0;
    transform: translate3d(-10.714%, 0, 0);
  }
  87% {
    opacity: 0;
    transform: translate3d(0, 0, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

.login-banner-motion {
  animation: login-banner-pan 30s linear infinite;
  will-change: opacity, transform;
}

@media (prefers-reduced-motion: reduce) {
  .login-banner-motion {
    animation: none;
    transform: translate3d(-5.357%, 0, 0);
  }
}
```

- [ ] **Step 4: Run the auth tests**

Run: `pnpm test src/features/auth/auth-components.test.tsx`

Expected: banner assertions pass; development hint assertion still fails.

### Task 3: Restructure the page and add the development hint

**Files:**

- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/i18n/translation.ts`
- Test: `src/features/auth/auth-components.test.tsx`

**Interfaces:**

- Consumes: `LoginBanner`, `ToneBoxBrand`, `Info`, and existing auth translations.
- Produces: a single-brand responsive shell and accessible hint trigger with `aria-describedby="seed-account-hint"`.

- [ ] **Step 1: Replace the marketing column with the responsive shell**

```tsx
<main className="relative grid min-h-svh overflow-hidden bg-black lg:grid-cols-2">
  <LoginBanner />
  <div className="absolute top-6 left-6 z-20 text-white lg:top-8 lg:left-8">
    <ToneBoxBrand appearance="overlay" />
  </div>
  <section className="relative z-10 flex min-h-svh items-center justify-center px-4 py-24 lg:bg-background">
    <form className="w-full max-w-md border border-border bg-card p-6 text-card-foreground shadow-2xl sm:p-8 lg:shadow-none">
      {/* existing login fields, errors and submit behavior */}
    </form>
  </section>
</main>
```

- [ ] **Step 2: Replace the static seed hint with the development-only tooltip**

```tsx
{
  import.meta.env.DEV ? (
    <div className="group relative">
      <button
        aria-describedby="seed-account-hint"
        aria-label={t("auth.showSeedAccountHint")}
        type="button"
      >
        <Info aria-hidden="true" />
      </button>
      <span id="seed-account-hint" role="tooltip">
        {t("auth.seedAccountHint")}
      </span>
    </div>
  ) : null
}
```

- [ ] **Step 3: Add Chinese and English banner/hint translations**

```ts
"auth.loginBannerAlt": "连接吉他与绿色效果器的演奏场景",
"auth.showSeedAccountHint": "查看开发账号提示",
```

```ts
"auth.loginBannerAlt": "A player connecting a guitar to a green effects pedal",
"auth.showSeedAccountHint": "Show development account hint",
```

- [ ] **Step 4: Run the focused tests until green**

Run: `pnpm test src/features/auth/auth-components.test.tsx`

Expected: all auth component tests pass.

### Task 4: Verify behavior and presentation

**Files:**

- Verify: all changed source, test, CSS, docs, and asset files.

**Interfaces:**

- Consumes: complete implementation.
- Produces: fresh automated and visual evidence.

- [ ] **Step 1: Run the full automated verification suite**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`

Expected: all commands exit with status 0 and no failing tests or diagnostics.

- [ ] **Step 2: Inspect desktop and mobile layouts in a browser**

Run the Vite development server and inspect `/login` at desktop and narrow mobile viewport widths.

Expected: desktop is an equal split; mobile form remains centered in the first viewport over the dimmed ASCII image; one Logo is visible; tooltip works with hover and focus; canvas pans and fades without losing the ASCII surface.

- [ ] **Step 3: Review the final diff**

Run: `git diff --check && git status --short`

Expected: no whitespace errors and only scoped files are changed.
