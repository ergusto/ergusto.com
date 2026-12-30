# Upstream

Forked from `toys-src/quizbuzz` and `toys-src/shared` in
[Jermolene/blog](https://github.com/Jermolene/blog) at commit
`49f7bb77fe684d8d4bd2a1acfe63b1140033da3b`, under the BSD 2-Clause licence in `LICENSE`.

Left out: the superseded and intermediate question drafts, the upstream working notes, and the unminified vendor libraries.

Changed: `quizbuzz/build-hook.mjs` no longer adds jermolene.com's service worker, manifest and toy meta tags, and no longer writes the artifact and standalone copies. The page is built by `build.mjs` in the repo root.
