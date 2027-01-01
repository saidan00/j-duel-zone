# j Duel Zone

**Read [AI_IMPLEMENTATION_GUIDE.md](AI_IMPLEMENTATION_GUIDE.md) before you add or change a Finisher, a Stance, a boss, or anything they use** (hands, bag, camera, VFX, sound, input). It covers the architecture, shared helpers, working templates, pitfalls and the validation recipe, so you do not need to survey the codebase again.

- If the guide and the code disagree, the code is right. Fix the guide in the same change.
- Update the guide when you add a pattern, a shared system, a hook or a convention.
- Read [docs/DESIGN_GUIDELINE.md](docs/DESIGN_GUIDELINE.md) before you design or change how something looks, reads or sounds: a boss, a move, a screen, a picture. A ★ there is the project owner's decision.
- Edit `src/`, never `index.html`. Run `node build.mjs` and commit both together (Node, plus `npm install` once).
- `src/` is ES modules. Core files load in the order of `src/late.ts`. Each finisher, stance and boss is its own package, listed in its folder's `catalog.ts` and never imported by the core. Run `npm run check` before you finish.
- **English only, except the game's own language text.** Docs, code comments, commit messages, workflow names, and tool and test output are in English. Vietnamese belongs only in what the player reads in the game (`LANG` in `src/core/lang.ts` and the loading screen in `src/index.html`). Older Vietnamese comments and docs are still being converted: when you touch one, translate it.

## Testing

Run only the checks of the part you changed, not every suite. `npm run check` always (seconds). Most browser suites need a fresh test build first: `npx vite build --mode test --outDir tests/.out/build --emptyOutDir --logLevel error`.

| You changed | Run |
|---|---|
| Menus, Settings, texts, layout (`src/ui`, `src/index.html`, `src/style.css`) | `tests/menu.mjs`; also `tests/input.mjs` for keys, touch or controller |
| One finisher or stance | `node tests/compare.mjs fin-<id>` or `stance-<id>`; `tests/sounds.mjs` if its sound or timing changed |
| A boss or the duel rules | `npm run test:unit`, `tests/duel-play.mjs`, `node tests/compare.mjs duel` |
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
