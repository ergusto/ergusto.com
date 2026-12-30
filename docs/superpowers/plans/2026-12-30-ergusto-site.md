# ergusto.com Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static site at ergusto.com with a home page in the fergusruston.com design language and a forked Quizbuzz at `/quiz/`.

**Architecture:** Hand-written HTML and CSS in `site/`. A vendored copy of Quizbuzz in `quiz-src/`. One Node script, `build.mjs`, builds the quiz into a single page and assembles everything into `dist/`, which wrangler uploads as Cloudflare static assets.

**Tech Stack:** Node 22+ (no runtime dependencies), `node --test`, `@fontsource-variable/archivo`, wrangler.

**Spec:** `docs/superpowers/specs/2026-12-30-ergusto-site-design.md`

## Global Constraints

- Colours: background `#1e3a9e`, text `#fff`. Font: Archivo Variable with the width axis, self-hosted.
- Wordmark text: `ERGUSTO`. Home line: `Things I've made for the web.` Quiz row detail: `A quiz show for the living room`.
- Menu: one item, `Quiz`, linking to `/quiz/`.
- Quizbuzz gameplay, questions and appearance are not changed.
- `quiz-src/LICENSE` keeps Jeremy Ruston's BSD 2-Clause notice; `quiz-src/UPSTREAM.md` records `Jermolene/blog@49f7bb77fe684d8d4bd2a1acfe63b1140033da3b`.
- Host is `ergusto.com` only. No `www`. No GitHub repo.
- Comment style: only comments that say something the code cannot. No section dividers.

## Review Focus

- `/quiz` without the trailing slash: reaches the quiz (Cloudflare's default `auto-trailing-slash` redirects).
- An unknown URL such as `/nope`: gets the styled 404 page with a 404 status.
- A 320px-wide phone: the wordmark fits on one line without horizontal scroll.
- Reduced motion: no page wipe.
- The quiz's phone join link: starts with the page's own origin and path, so it reads `https://ergusto.com/quiz/#QB4…` once deployed.

---

### Task 1: Fork Quizbuzz and build it

**Files:**
- Create: `quiz-src/quizbuzz/**` (upstream `toys-src/quizbuzz/` minus `questions/superseded-batch2-drafts`, `questions/checked-batch2`, `questions/samples`, `CLAUDE.md`, `HANDOVER_1.md`, `.gitignore`)
- Create: `quiz-src/shared/lan.js`, `quiz-src/shared/vendor/{qrcode.min.js,jsQR.min.js,LICENSE-jsqr}`
- Create: `quiz-src/LICENSE`, `quiz-src/UPSTREAM.md`
- Create: `build.mjs`, `package.json`, `.gitignore` (`dist/`, `node_modules/`, `.wrangler/`)
- Test: `test/build.test.mjs`

**Interfaces:**
- Produces: `npm run build` (runs `node build.mjs`) writes `dist/quiz/index.html`. `build.mjs` exports `buildQuiz(): Promise<string>` returning the full HTML document.

- [ ] **Step 1: Download the upstream files** at commit `49f7bb7` with `gh api` into the paths above.

- [ ] **Step 2: Write the failing test**

```js
test('quiz builds into one self-contained page', async () => {
  const html = await buildQuiz()
  assert.match(html, /^<!doctype html>/)
  assert.match(html, /<title>Quizbuzz<\/title>/)
  for (const leftover of ['__BANK__', '/*__FONTS__*/', 'data-inline', '../pwa.js', 'manifest.webmanifest', 'toy-category'])
    assert.ok(!html.includes(leftover), leftover)
})

test('question bank decodes', async () => {
  const questions = decodeBank(await bank(quizDir))
  assert.ok(questions.length > 1000)
  assert.ok(questions.every((q) => q.a.length === 4 && q.a[q.k] !== undefined))
})
```

`decodeBank` lives in the test: base64-decode, XOR with `quizbuzz`, `JSON.parse`.

- [ ] **Step 3: Run it.** `node --test` fails: `buildQuiz` is not exported.

- [ ] **Step 4: Implement `buildQuiz()` in `build.mjs`.** Reuse the fork's `build-hook.mjs` `before` for the bank and fonts, then inline each `<script data-inline src>` relative to `quiz-src/quizbuzz/src/`. Edit the fork's `build-hook.mjs` so `after` no longer writes the artifact and standalone copies, and its `META` keeps only the description and `theme-color`.

- [ ] **Step 5: Run tests.** `node --test` passes.

- [ ] **Step 6: Play one robot game** in a browser at 6x (`?speed=6`) from a local server and confirm it reaches the final scores with no console errors.

- [ ] **Step 7: Commit.**

### Task 2: Site pages

**Files:**
- Create: `site/index.html`, `site/404.html`, `site/styles.css`, `site/favicon.svg`, `site/robots.txt`
- Modify: `build.mjs`, `package.json` (add `@fontsource-variable/archivo`)
- Test: `test/build.test.mjs`

**Interfaces:**
- Consumes: `buildQuiz()` from Task 1.
- Produces: `npm run build` writes `dist/index.html`, `dist/404.html`, `dist/styles.css`, `dist/favicon.svg`, `dist/robots.txt`, `dist/fonts/archivo-latin-wdth-normal.woff2`, `dist/quiz/index.html`.

- [ ] **Step 1: Write the failing test**

```js
test('site is assembled', async () => {
  await build()
  for (const file of ['index.html', '404.html', 'styles.css', 'favicon.svg', 'fonts/archivo-latin-wdth-normal.woff2', 'quiz/index.html'])
    assert.ok(existsSync(join('dist', file)), file)
  const home = readFileSync('dist/index.html', 'utf8')
  assert.match(home, /<h1[^>]*>[\s\S]*Ergusto[\s\S]*<\/h1>/i)
  assert.match(home, /Things I've made for the web\./)
  assert.equal(home.match(/href="\/quiz\/"/g).length, 2)
  assert.ok(!/fergus|ruston/i.test(home))
})
```

- [ ] **Step 2: Run it.** Fails: `build` is not exported.

- [ ] **Step 3: Write `site/styles.css`** from fergusruston.com's `src/styles.css` as plain CSS: the tokens, `.display`, `.fit`, `.name`, `.rule`, the view transition keyframes with `@view-transition { navigation: auto; }`, and the nav, section-link and layout rules that Tailwind classes supplied there. Drop print, `.email`, `.page-title` and `.scroll-cue`. Size the wordmark so seven expanded capitals fill the container width.

- [ ] **Step 4: Write `site/index.html` and `site/404.html`.** Header: wordmark link on the left (hidden on the home page, as on the reference) and `<nav aria-label="Main">` with `Quiz` on the right. Home: `h1` wordmark, the home line, and a ruled `<nav aria-label="Sections">` with the Quiz row. 404: `h1` "Not found" and a link home.

- [ ] **Step 5: Implement `build()` in `build.mjs`**: clear `dist/`, copy `site/`, copy the Archivo woff2 from `node_modules`, write the quiz. Run it when the file is executed directly.

- [ ] **Step 6: Run tests.** `node --test` passes.

- [ ] **Step 7: Look at it** at 320px, 768px and 1440px wide next to fergusruston.com, and with reduced motion on. Fix what differs from the Review Focus list.

- [ ] **Step 8: Commit.**

### Task 3: Cloudflare

**Files:**
- Create: `wrangler.jsonc`
- Modify: `package.json` (add `wrangler`, scripts `preview` and `deploy`)

- [ ] **Step 1: Write `wrangler.jsonc`**: name `ergusto-com`, `compatibility_date` `2026-10-01`, `assets.directory` `./dist`, `assets.not_found_handling` `404-page`, route `{ "pattern": "ergusto.com", "custom_domain": true }`. No worker script.

- [ ] **Step 2: Check locally** with `npx wrangler dev`: `/` is 200, `/quiz` ends at `/quiz/` with 200, `/nope` is 404 with the styled page.

- [ ] **Step 3: Commit.**

- [ ] **Step 4: Deploy**, after the owner confirms and is logged in to wrangler: `npm run deploy`. Then check the same three URLs on `https://ergusto.com`.
