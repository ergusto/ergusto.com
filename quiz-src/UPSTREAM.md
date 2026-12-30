# Upstream

Forked from `toys-src/quizbuzz` and `toys-src/shared` in
[Jermolene/blog](https://github.com/Jermolene/blog) at commit
`49f7bb77fe684d8d4bd2a1acfe63b1140033da3b`, under the BSD 2-Clause licence in `LICENSE`.

Left out: the superseded and intermediate question drafts, the upstream working notes (`CLAUDE.md`, `HANDOVER_1.md`), `.gitignore`, `shared/test/`, and the unminified vendor libraries.

Added: `shared/vendor/LICENSE-qrcode`, the MIT notice that upstream carried only in the unminified `qrcode.js`.

Changed: `quizbuzz/build-hook.mjs` no longer adds jermolene.com's service worker, manifest and toy meta tags, no longer writes the artifact and standalone copies, drops "for Christmas" from the page description, and adds the site favicon. The page is built by `build.mjs` in the repo root, which also publishes every licence notice as `/quiz/LICENSE.txt`.

Question sets: removed Bluey & Duggee, British Beers, Modern Family and Animals for Children. Added Titanic (`titanic`) and The Real Housewives (`rhw`), written for this fork and checked against sources (logs alongside).

Toddler button: switched off and its lobby setting, join button and `#toddler` page removed. The code behind it in `src/index.html` is still there, unreachable, to keep the fork close to upstream.

The scripts in `quizbuzz/tests/` expect upstream's `quizbuzz-standalone.html` and do not run here as they are.
