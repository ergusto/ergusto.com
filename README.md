# ergusto.com

## Only in this fork

Quiz features that aren't in [Jermolene/blog](https://github.com/Jermolene/blog). They stay here: never include them, or this list, in a pull request to Jermolene/blog. Update the list with every change to the fork. The same list is in the READMEs of [ergusto/ergusto.com](https://github.com/ergusto/ergusto.com) and [ergusto/jermolene-blog](https://github.com/ergusto/jermolene-blog/tree/ergusto).

- **Subject label on phones:** the subject shows above every question.
- **Fewer question sets:** no Bluey & Duggee, Animals for Children, Modern Family or British Beers.
- **Toddler button switched off:** the code is still there.
- **Music: 60s to Now:** a 100-question subject pitched at people born in the early 1990s.
- **Early 90s retune (temporary):** 124 older-audience questions are swapped for ones that generation would know.

Offered upstream and waiting: the Titanic set about the 1997 film ([pull request 7](https://github.com/Jermolene/blog/pull/7)).

A static site on Cloudflare. `site/` holds the home page and 404. The quiz at `/quiz/` is built from a fork of [Jermolene/blog/toys-src/quizbuzz](https://github.com/Jermolene/blog/tree/master/toys-src/quizbuzz).

## Commands

| Command | What it does |
|---|---|
| `npm test` | Runs the build tests |
| `npm run preview` | Builds and serves the site at `http://localhost:8787` |
| `npm run deploy` | Builds and publishes to ergusto.com |
| `npm run quiz:pull` | Pulls the `ergusto` branch of the fork |
| `npm run quiz:push` | Pushes quiz commits to the fork |
| `npm run quiz:upstream` | Merges Jermolene/blog `master` into the quiz |
| `npm run quiz:setup` | Fetches the quiz after a fresh clone of this repo |

## The quiz

`blog/` is a git submodule: the `ergusto` branch of [ergusto/jermolene-blog](https://github.com/ergusto/jermolene-blog), with only `toys-src/quizbuzz` and `toys-src/shared` checked out. That branch is upstream plus this site's changes (fewer question sets, no toddler button).

To change the quiz:

1. Edit files under `blog/toys-src/quizbuzz/` and commit inside `blog/`.
2. `npm run quiz:push`
3. In this repo, `git add blog` and commit, so the site records which quiz version it builds.
4. `npm run deploy`

To send a change upstream, branch from `upstream/master` inside `blog/`, push the branch to the fork and open a pull request against Jermolene/blog. Keep changes on `ergusto` small and additive so upstream merges stay clean.

`build.mjs` builds the quiz into one page itself: it uses the fork's `build-hook.mjs` for the question bank and fonts, inlines the shared scripts, and adds this site's own head tags. The fork's published page under `static-assets/` is not used.

`site/quiz/og.png` is the share preview image, a screenshot of the studio. `licences/` holds a notice the fork carries only in an unminified file; every notice is published at `/quiz/LICENSE.txt`.
