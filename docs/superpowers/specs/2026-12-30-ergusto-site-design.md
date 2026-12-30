# ergusto.com design

## Intent

A personal site at ergusto.com for things ergusto has made for the web. It starts with a home page and one section, Quiz. It borrows the look and menu of fergusruston.com and carries none of its CV content.

## Goals

- Home page with the "ERGUSTO" wordmark, the line "Things I've made for the web." and a ruled list of sections (Quiz only for now).
- Top bar with the menu on the right, as on fergusruston.com. Menu: Quiz.
- `/quiz/` serves a fork of Quizbuzz with gameplay, questions and its own 1960s look unchanged.
- A 404 page in the site's style.
- Hosted on Cloudflare static assets at `ergusto.com`.

## Non-goals

- No `www` host, no GitHub repo, no CV or contact pages.
- No changes to Quizbuzz's rules, questions or appearance.

## Constraints

- Quizbuzz is BSD 2-Clause (Jeremy Ruston). The copy keeps the licence and copyright notice and records the upstream commit (`49f7bb7`).
- Phone join QR codes are built from the page's own address, so the quiz must be served from its final URL.

## Approaches

Site: plain HTML and CSS (picked: one page and a 404 do not need a framework) or a copy of the fergusruston.com TanStack/React stack (rejected: heavy for one page).

Quizbuzz: copy the quizbuzz folder and the shared build files it needs into `quiz-src/` (picked: self-contained and freely editable) or a GitHub fork of the whole blog repo (rejected: brings the entire blog, and its build expects that site's layout).

## Design language carried over

- Cobalt `#1e3a9e` background, white text, Archivo Variable with the width axis.
- Display type: weight 900, stretch 125%, uppercase, tight leading, sized to its container.
- Thick rules, section links that invert on hover, menu links that invert on hover and when current.
- Page wipe between pages (cross-document view transitions), off under reduced motion.

## Left to the builder

- Build script shape: `npm run build` builds the quiz and assembles `dist/`.
- Which jermolene.com-specific hooks to strip from the quiz build (`../pwa.js`, manifest, toy meta tags).
- Favicon.
