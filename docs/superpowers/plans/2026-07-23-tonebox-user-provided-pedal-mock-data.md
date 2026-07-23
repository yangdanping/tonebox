# ToneBox User-Provided Pedal Mock Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the two user-provided pedal PNGs into ToneBox and add Walrus Audio Voyager and BOSS TU-3 as fully classified catalog mock records.

**Architecture:** The frontend continues serving product media from `public/images/pedals`, while the PostgreSQL seed remains the single source of catalog records and pedal types. The existing Hono repository/API contract and React media components require no schema changes; the implementation only expands seeded data, integration coverage, static assets, and attribution.

**Tech Stack:** PostgreSQL, Hono, React 19, TypeScript 6, Vitest, pnpm

## Global Constraints

- Add two new catalog records; do not replace or modify the seven existing records.
- Classify Walrus Audio Voyager as `drive`.
- Add a `tuner` type and classify BOSS TU-3 as `tuner`.
- Preserve each PNG byte-for-byte, including its original size and alpha channel.
- Treat both images as user-provided FavPNG Editorial Use mock assets, not as production- or commercial-use media.
- Keep the FavPNG source page, terms link, original dimensions, and SHA-256 in the repository attribution document.
- Do not scrape or download any additional FavPNG content.

---

### Task 1: Define the two seeded catalog records with an integration test

**Files:**

- Modify: `../tonebox_server/src/features/pedals/pedals.repo.integration.test.ts`
- Modify: `../tonebox_server/src/db/seed.ts`

**Interfaces:**

- Consumes: existing `Pedal`, `PedalType`, `reference_photo`, and PostgreSQL seed contracts.
- Produces: seeded slugs `walrus-audio-voyager` and `boss-tu-3-chromatic-tuner`, plus pedal type slug `tuner`.

- [ ] **Step 1: Write the failing seeded-record integration test**

Add this test after the existing seeded-media mapping test:

```ts
it('includes the user-provided Voyager and TU-3 mock records', async () => {
  const pedals = await repository.listPedals({})
  const voyager = pedals.find((pedal) => pedal.slug === 'walrus-audio-voyager')
  const tuner = pedals.find((pedal) => pedal.slug === 'boss-tu-3-chromatic-tuner')
  const pedalTypes = await repository.listPedalTypes()

  expect(pedals).toHaveLength(9)
  expect(voyager).toMatchObject({
    brand: 'Walrus Audio',
    model: 'Voyager',
    assetSource: 'reference_photo',
    imageUrl: '/images/pedals/walrus-audio-voyager.png',
    imageCredit: 'FAVPNG contributor',
    imageLicense: 'Editorial Use — mock only',
    imageLicenseUrl: 'https://favpng.com/txt_terms',
    imageSourceUrl:
      'https://favpng.com/png_view/voyager-effects-processors-pedals-distortion-preamplifier-sound-delay-png/xC50Q9d1',
    type: expect.objectContaining({ slug: 'drive' }),
  })
  expect(tuner).toMatchObject({
    brand: 'Boss',
    model: 'TU-3 Chromatic Tuner',
    assetSource: 'reference_photo',
    imageUrl: '/images/pedals/boss-tu-3-chromatic-tuner.png',
    imageCredit: 'FAVPNG contributor',
    imageLicense: 'Editorial Use — mock only',
    imageLicenseUrl: 'https://favpng.com/txt_terms',
    imageSourceUrl:
      'https://favpng.com/png_view/guitar-electronic-tuner-effects-processors-pedals-boss-tu-3-chromatic-tuner-boss-corporation-pedalboard-png/fdkdNU3y',
    type: expect.objectContaining({ slug: 'tuner' }),
  })
  expect(pedalTypes).toEqual(
    expect.arrayContaining([expect.objectContaining({ slug: 'tuner', name: 'Tuner' })])
  )
})
```

- [ ] **Step 2: Run the integration test and verify the new assertion fails**

Run:

```bash
cd ../tonebox_server
RUN_DB_INTEGRATION=true pnpm vitest run src/features/pedals/pedals.repo.integration.test.ts
```

Expected: FAIL because the database contains 7 pedals and neither new slug exists.

- [ ] **Step 3: Add the tuner type and both seed records**

Add this type after `fuzz` in `pedalTypes`:

```ts
{ slug: 'tuner', name: 'Tuner', sortOrder: 60 },
```

Add these entries to `pedals` without changing existing entries:

```ts
{
  slug: 'walrus-audio-voyager',
  typeSlug: 'drive',
  brand: 'Walrus Audio',
  model: 'Voyager',
  description: 'A low-gain preamp and overdrive for touch-sensitive boost, edge-of-breakup rhythm, and warm lead focus.',
  dailyRate: '34.00',
  depositAmount: '420.00',
  stockCount: 2,
  imageAlt: 'Walrus Audio Voyager preamp and overdrive pedal',
  imageUrl: '/images/pedals/walrus-audio-voyager.png',
  assetSource: 'reference_photo',
  imageCredit: 'FAVPNG contributor',
  imageLicense: 'Editorial Use — mock only',
  imageLicenseUrl: 'https://favpng.com/txt_terms',
  imageSourceUrl:
    'https://favpng.com/png_view/voyager-effects-processors-pedals-distortion-preamplifier-sound-delay-png/xC50Q9d1',
  audioPreset: { family: 'drive', drive: 0.46, tone: 0.54, output: 0.72 },
  visualConfig: { accentColor: '#b8e6ba', mediaFit: 'contain', mediaPosition: 'center' },
  toneTagSlugs: ['warm', 'bright', 'punchy'],
},
{
  slug: 'boss-tu-3-chromatic-tuner',
  typeSlug: 'tuner',
  brand: 'Boss',
  model: 'TU-3 Chromatic Tuner',
  description: 'A buffered chromatic pedal tuner with a high-brightness meter and guitar or bass tuning modes.',
  dailyRate: '18.00',
  depositAmount: '220.00',
  stockCount: 3,
  imageAlt: 'Boss TU-3 Chromatic Tuner pedal',
  imageUrl: '/images/pedals/boss-tu-3-chromatic-tuner.png',
  assetSource: 'reference_photo',
  imageCredit: 'FAVPNG contributor',
  imageLicense: 'Editorial Use — mock only',
  imageLicenseUrl: 'https://favpng.com/txt_terms',
  imageSourceUrl:
    'https://favpng.com/png_view/guitar-electronic-tuner-effects-processors-pedals-boss-tu-3-chromatic-tuner-boss-corporation-pedalboard-png/fdkdNU3y',
  audioPreset: { family: 'utility', mode: 'chromatic', referencePitchHz: 440, bypass: 'buffered' },
  visualConfig: { accentColor: '#f04b32', mediaFit: 'contain', mediaPosition: 'center' },
  toneTagSlugs: [],
},
```

- [ ] **Step 4: Seed twice and verify idempotent database state**

Run:

```bash
cd ../tonebox_server
pnpm db:seed
pnpm db:seed
```

Expected: both commands print `Seeded ToneBox catalog data`.

Run the focused integration test again:

```bash
RUN_DB_INTEGRATION=true pnpm vitest run src/features/pedals/pedals.repo.integration.test.ts
```

Expected: PASS, including an exact catalog length of 9 and the `tuner` type assertion.

- [ ] **Step 5: Commit the backend data contract**

```bash
git add src/db/seed.ts src/features/pedals/pedals.repo.integration.test.ts
git commit -m "feat(catalog): add Voyager and TU-3 mock pedals"
```

### Task 2: Move the provided PNGs and record their provenance

**Files:**

- Move: `/Users/yangdanping/Downloads/Effects Processors & Pedals Distortion Preamplifier Sound Delay PNG.png`
- Create: `public/images/pedals/walrus-audio-voyager.png`
- Move: `/Users/yangdanping/Downloads/Electronic Tuner Effects Processors & Pedals BOSS TU-3 Chromatic Tuner Boss Corporation Pedalboard.png`
- Create: `public/images/pedals/boss-tu-3-chromatic-tuner.png`
- Modify: `docs/product-media-attribution.md`

**Interfaces:**

- Consumes: exact image URLs authored in Task 1 and the two user-provided files.
- Produces: two decodable static PNGs and repository-level provenance records.

- [ ] **Step 1: Reconfirm source files before moving**

Run:

```bash
sips -g pixelWidth -g pixelHeight -g format -g hasAlpha \
  "/Users/yangdanping/Downloads/Effects Processors & Pedals Distortion Preamplifier Sound Delay PNG.png" \
  "/Users/yangdanping/Downloads/Electronic Tuner Effects Processors & Pedals BOSS TU-3 Chromatic Tuner Boss Corporation Pedalboard.png"
shasum -a 256 \
  "/Users/yangdanping/Downloads/Effects Processors & Pedals Distortion Preamplifier Sound Delay PNG.png" \
  "/Users/yangdanping/Downloads/Electronic Tuner Effects Processors & Pedals BOSS TU-3 Chromatic Tuner Boss Corporation Pedalboard.png"
```

Expected:

- Voyager: PNG, 1000 × 1000, alpha present, SHA-256 `79ba90a4547d40e5fbeea589cdbc2a3bf788d4986c7627610279e854b34d4e62`
- TU-3: PNG, 1080 × 1080, alpha present, SHA-256 `faa688166f0a2f632784d91d3b1594308a2c46933a2d0800589eeddab7a472fa`

- [ ] **Step 2: Move the exact files into the static asset directory**

Run:

```bash
mv "/Users/yangdanping/Downloads/Effects Processors & Pedals Distortion Preamplifier Sound Delay PNG.png" \
  "public/images/pedals/walrus-audio-voyager.png"
mv "/Users/yangdanping/Downloads/Electronic Tuner Effects Processors & Pedals BOSS TU-3 Chromatic Tuner Boss Corporation Pedalboard.png" \
  "public/images/pedals/boss-tu-3-chromatic-tuner.png"
```

Expected: both destination files exist and both original Downloads paths no longer exist.

- [ ] **Step 3: Add explicit mock-only attribution sections**

Append these sections before `## 维护规则` in `docs/product-media-attribution.md`:

```md
## Walrus Audio Voyager（用户提供 Mock 素材）

- 本地文件：`public/images/pedals/walrus-audio-voyager.png`
- 来源：[FAVPNG 图片详情页](https://favpng.com/png_view/voyager-effects-processors-pedals-distortion-preamplifier-sound-delay-png/xC50Q9d1)
- 署名：FAVPNG contributor（详情页未提供可独立核验的原作者信息）
- 使用标记：[Editorial Use — mock only](https://favpng.com/txt_terms)
- 本地版本：用户提供的 1000 × 1000 PNG，保留透明通道，未做修改
- SHA-256：`79ba90a4547d40e5fbeea589cdbc2a3bf788d4986c7627610279e854b34d4e62`
- 限制：仅用于本地 mock；公开部署或商业使用前必须替换为权利链明确且允许相应用途的素材

## BOSS TU-3 Chromatic Tuner（用户提供 Mock 素材）

- 本地文件：`public/images/pedals/boss-tu-3-chromatic-tuner.png`
- 来源：[FAVPNG 图片详情页](https://favpng.com/png_view/guitar-electronic-tuner-effects-processors-pedals-boss-tu-3-chromatic-tuner-boss-corporation-pedalboard-png/fdkdNU3y)
- 署名：FAVPNG contributor（详情页未提供可独立核验的原作者信息）
- 使用标记：[Editorial Use — mock only](https://favpng.com/txt_terms)
- 本地版本：用户提供的 1080 × 1080 PNG，保留透明通道，未做修改
- SHA-256：`faa688166f0a2f632784d91d3b1594308a2c46933a2d0800589eeddab7a472fa`
- 限制：仅用于本地 mock；公开部署或商业使用前必须替换为权利链明确且允许相应用途的素材
```

Change the opening statement that currently implies every listed file is freely licensed so it distinguishes the three Wikimedia reference photos from the two user-provided mock-only assets.

- [ ] **Step 4: Verify the moved files are unchanged**

Run:

```bash
sips -g pixelWidth -g pixelHeight -g format -g hasAlpha \
  public/images/pedals/walrus-audio-voyager.png \
  public/images/pedals/boss-tu-3-chromatic-tuner.png
shasum -a 256 \
  public/images/pedals/walrus-audio-voyager.png \
  public/images/pedals/boss-tu-3-chromatic-tuner.png
test ! -e "/Users/yangdanping/Downloads/Effects Processors & Pedals Distortion Preamplifier Sound Delay PNG.png"
test ! -e "/Users/yangdanping/Downloads/Electronic Tuner Effects Processors & Pedals BOSS TU-3 Chromatic Tuner Boss Corporation Pedalboard.png"
```

Expected: dimensions, alpha flags, and hashes exactly match Step 1; both final `test` commands exit 0.

- [ ] **Step 5: Commit the frontend assets and attribution**

```bash
git add \
  public/images/pedals/walrus-audio-voyager.png \
  public/images/pedals/boss-tu-3-chromatic-tuner.png \
  docs/product-media-attribution.md
git commit -m "feat(catalog): add user-provided pedal mock media"
```

### Task 3: Run the complete verification and inspect the catalog

**Files:**

- Verify only: frontend and backend worktrees

**Interfaces:**

- Consumes: seeded records from Task 1 and static media from Task 2.
- Produces: test, build, database, and browser evidence that both products work through the existing end-to-end catalog flow.

- [ ] **Step 1: Run the backend verification suite**

Run:

```bash
cd ../tonebox_server
pnpm test
pnpm test:integration
pnpm build
git diff --check
```

Expected: all unit and integration tests pass, TypeScript build passes, and `git diff --check` emits no errors.

- [ ] **Step 2: Run the frontend verification suite**

Run:

```bash
cd ../tonebox
pnpm test
pnpm lint
pnpm typecheck
pnpm build
git diff --check
```

Expected: all tests, lint, typecheck, and production build pass; `git diff --check` emits no errors.

- [ ] **Step 3: Verify the browser catalog and detail pages**

Start the existing frontend and backend development servers. In the browser, verify:

- the catalog reports 9 pedals;
- the type filter includes `Tuner`;
- Walrus Audio Voyager appears under `Drive`;
- BOSS TU-3 appears under `Tuner`;
- both images are fully visible without clipping;
- each detail page shows the expected model name, reference-photo label, mock attribution, and source link;
- a narrow mobile viewport has no horizontal overflow.

- [ ] **Step 4: Check final repository scope**

Run:

```bash
git -C ../tonebox_server status --short
git -C ../tonebox status --short
git -C ../tonebox_server log -2 --oneline
git -C ../tonebox log -3 --oneline
```

Expected: only pre-existing user-owned untracked files remain; the backend and frontend commits contain only the planned data, tests, assets, documentation, and plan/spec files.
