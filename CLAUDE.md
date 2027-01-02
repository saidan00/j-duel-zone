# j Duel Zone

A first-person boss-fighting game in the browser: WebGL2, TypeScript, no runtime libraries. The documents in `docs/` are written for agents. **Open only what the table names for your task,** then the source files they point to. `README.md` is for people, you do not need it.

## What to read

| Task | Read |
|---|---|
| Finisher | [core](docs/code/core.md), [finisher](docs/code/finisher.md), [effects](docs/code/effects.md), its entry in [finishers](docs/skills/finishers.md); [performance](docs/code/performance.md) before choosing a new look |
| Stance, punch or spell | [core](docs/code/core.md), [stance](docs/code/stance.md), [effects](docs/code/effects.md), [stances](docs/skills/stances.md) |
| Boss | [core](docs/code/core.md), [boss](docs/code/boss.md), [combat](docs/rules/combat.md), its design in [bosses](docs/bosses/README.md); [effects](docs/code/effects.md) for its looks, [finishers](docs/skills/finishers.md) for how it takes them |
| Rules of a fight, balance, ranking | [combat](docs/rules/combat.md) |
| Menu, Settings, button, text | [ui](docs/code/ui.md), [game](docs/rules/game.md) for screens, [controls](docs/rules/controls.md) for buttons |
| Anything seen, read or heard, and every picture | [design](docs/design.md) as well |
| Slow frames, loading, a new effect, mesh or sound | [performance](docs/code/performance.md) |
| What is saved, signing in | [cloud](docs/code/cloud.md) |
| Build, tests, a frozen frame | [testing](docs/code/testing.md) |
| New content, "does this exist yet" | [plan](docs/plan.md): only what is **not** built. Story lines: [story](docs/story.md) |

## Rules

- **The code is right** when a document disagrees with it. Fix the document in the same change.
- **★ in a document is the project owner's decision.** Do not change it, and do not offer again what is listed as turned down, without asking.
- Edit `src/`, never `index.html`. Run `node build.mjs` and commit both together (Node, plus `npm install` once).
- `src/` is ES modules. Core files load in the order of `src/late.ts`. Each finisher, stance and boss is its own package, listed in its folder's `catalog.ts` and never imported by the core. `npm run check` checks the links between files.
- **English only, except the game's own language text.** Docs, code comments, commit messages, workflow names, and tool and test output are in English. Vietnamese belongs only in what the player reads in the game (`LANG` in `src/core/lang.ts` and the loading screen in `src/index.html`). Older Vietnamese comments are still being converted: when you touch one, translate it.

## One session, one worktree

★ Several sessions work on this project at the same time. **Every session that changes files works in its own worktree on its own branch,** never in the main folder or in the worktree of another session, so nobody's half-finished code ends up in someone else's tests, build or commit.

- **Before the first edit:** `git worktree list`. If you are in the main folder, or another session works in this one, make your own: `git fetch origin`, then `git worktree add --no-track -b <topic> .claude/worktrees/<topic> origin/main`, then `npm ci` in it. One topic, one branch, for example `boss-3`.
- ★ **Always start from the newest `main`:** fetch first and branch off `origin/main`, because the local `main` may be behind. Start from another branch only when you need code that is not merged yet, and say so.
- Found out too late? Move your own changes to a new worktree, check that they arrived, then take only those out of the old one.
- Leave the files, branches, stashes and servers of other sessions alone. Never a bare `git stash`: all worktrees share one stack. A dev server gets a port of its own.
- When branches meet, `index.html` is never merged by hand: merge `src/`, then run `node build.mjs`.

## Writing documents

- **One fact, one place.** Elsewhere link to it. A new pattern, shared part or hook goes into the document of its area.
- **Built or planned, never mixed.** `docs/plan.md` holds only what is not built. When it is built, move its rules to `docs/rules/`, `docs/skills/` or the boss's document and delete them from the plan. No lists of finished work: git has them.
- **Name numbers, do not copy them** (`TUNING.regen`), and write down why they are so. Measured numbers keep their date.
- Start with "Read when" and "Code". Tables and short lines, at most about 7,000 tokens a file. `npm run check` fails on a broken link, a source path that does not exist, a file that is too long, or one this page does not lead to.

## Testing

★ **Run tests and checks only when the project owner asks for it** (2027-01-02), `npm run check` included. ★ The one exception is the type check: **always run `npx tsc -p .`** (seconds, opens nothing) before you build or hand over a version to play. Otherwise only build, and say that it was not tested. When asked, run only the checks of the part you changed, not every suite, and `npm run check` (seconds). Most browser suites need a fresh test build first: `npx vite build --mode test --outDir tests/.out/build --emptyOutDir --logLevel error`.

| You changed | Run |
|---|---|
| Menus, Settings, texts, layout (`src/ui`, `src/index.html`, `src/style.css`) | `tests/menu.mjs`; also `tests/input.mjs` for keys, touch or controller |
| One finisher or stance | `node tests/compare.mjs fin-<id>` or `stance-<id>`; `tests/sounds.mjs` if its sound or timing changed |
| How punches follow each other (`src/stances/beat.ts`, `src/stances/turn.ts`) | `npm run test:unit`, `tests/beat.mjs` |
| A boss or the duel rules | `npm run test:unit`, `tests/duel-play.mjs` (`--who=guardian` for boss 2), `node tests/compare.mjs duel` |
| Bag, damage, `src/target` | `tests/targets.mjs` |
| Scene switching | `tests/scene-leak.mjs`, `tests/menu.mjs` |
| Packages, service worker, build tools | `tests/packs.mjs` (also needs `npx vite build`) |
| Something every move uses (shared shaders, hands, camera, loop) | `sh tests/all.sh tests/.out/build`, plus the rows it touches |

## Sub agents

The user has asked for this: spawn Sonnet sub agents (`model: "sonnet"`) without asking again. The main agent makes the decisions; sub agents carry them out.

- **Give to a sub agent:** work that only follows a clear instruction (mechanical conversions, running and measuring, wide searches, writing tests to a given spec), and independent pieces that can run at the same time. Start independent ones together.
- **Keep in the main agent:** architecture, trade-offs, rules and feel of the game, unclear bugs, merging, and the final check. Also anything a few tool calls settle: a new agent has to read everything from the start.
- **Brief:** goal, files it may touch, decisions already made, what done looks like, which checks to run. Tell it to stop and report when it meets a choice the brief does not cover.
- **No overlap:** two agents never edit the same file. Agents that edit at the same time each get their own worktree and leave `index.html` alone; the main agent builds it once after merging.
- **Browser tests:** at most two running at a time across all agents, or Chrome pages crash and timings are wrong. Measure speed with nothing else running.
- **Check the result:** read the diff and rerun the checks yourself before merging or reporting it done.
