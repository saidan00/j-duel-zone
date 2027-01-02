# Core: architecture, files, conventions

**Read when:** you change any code. Every other file in `docs/code/` assumes this one.
**Next:** [finisher.md](finisher.md), [stance.md](stance.md), [boss.md](boss.md), [ui.md](ui.md), [effects.md](effects.md) for anything seen or heard, [testing.md](testing.md) to build and check.

## Ground rules

1. Start from this document, not from a fresh survey of the code. Open a source file when a detail matters: names are greppable, line numbers are left out because they rot.
2. Reuse the shared parts below. Do not write a second helper, loop, audio graph, particle renderer or hand rig.
3. The code is right when a document disagrees with it. Fix the document in the same change.
4. **[measured]** means seen by running the game on a fake 60 fps clock. Everything else was read from the code. Most numbers are from commit `bdfb9a1` (2026-12-31).

## Architecture

- Single-page browser game: WebGL2 for the scene, a 2D canvas for text and dots, Web Audio for sound. No framework, no runtime libraries. Vite, TypeScript and Playwright are dev tools only (`package.json`).
- **Every file in `src/` is an ES module.** There are two kinds, and they follow different rules:
  - **Core**: everything listed in `src/late.ts` with `export * from`, **in load order**, plus what those files import. It holds the engine, the bag, Boxing, Straight Punch and the menus, and is always loaded.
  - **Packages**: each finisher, each stance except Boxing, and each boss. They are declared in a `catalog.ts` (`src/finishers/`, `src/stances/`, `src/bosses/`) and loaded with `import()` when needed. They are **not** in `late.ts`.
- **Packages** (`src/engine/packs.ts`). From the first moment `FINISHERS[id]` and `STANCES[id]` exist as cards holding what the catalog says (id, name, icon). When the package arrives, its `addFinisher({...})` or `addStance({...})` pours the rest **into the same object**, so references stay valid. `card.pack` is `null` once loaded.
  - The loading screen waits only for the chosen stance and the three assigned finishers. The rest load one at a time after the game starts, while the player rests, boss first. With the browser's data saver on they load only when chosen.
  - `isReady(x)` is false while the package is missing, and `hurry(x)` fetches it, so code that asks `isReady` first needs nothing more. Never read a hook or `moves` of a card without `isReady`.
  - A failed load is retried. If the chosen stance cannot load, the game starts with Boxing, keeps the setting, and switches when the package arrives.
  - A package imports core modules, `shared/` and `*.bake.ts` files directly. It may not be imported by the core, or its code lands in the core download. `rush` importing `kame` is the one cross-package import: it reuses the glow.
- **Rules for core files:**
  - A new core file must get its line in `src/late.ts`, or be imported by a file that is there.
  - Import directly from modules listed **above** yours. A direct import of a module listed below would pull it forward and change the load order.
  - A name from a module listed below comes from `late.ts` (`import {x} from '../late.ts'`) and may be used **only inside functions**, never at load.
  - `tools/check.mjs` (part of `npm run check`) counts the names imported from `late.ts` and fails above `LATE_MAX`. Do not add any. If you remove some, lower `LATE_MAX`.
  - Exported names must be unique across the core, because `late.ts` re-exports them all. Packages keep the same prefixes (see [Conventions](#conventions)), so names stay greppable.
- **Types.** `src/core/`, `src/combat/`, `src/target/` and `src/bosses/` are checked strictly; `npm run check` rejects `// @ts-nocheck` there. Most other files still start with `// @ts-nocheck`: Vite does not report a missing import there (it fails only when the line runs), `npm run check` does.
- One syntax error in the core stops the game from loading. A shader error is thrown later, when the program finishes compiling (see [performance.md](performance.md#how-it-works)): in a core program the loading screen never ends, in a package that one stays "loading" for ever.

- Finishers and stances are plain objects registered with `addFinisher({...})` and `addStance({...})`. The menus, buttons, random pick, preview and skip read the registries, so they need no edits.
- **Any finisher works with any stance.** [measured] `npm run test:targets` and the picture scenes cover it.
- Target platform: the web, a hand-written WebGL2 renderer. No React Native, no Three.js, no entity component system (★ decided by the project owner).

Main loop, `tick(now)` in `src/scenes/loop.ts`, in this exact order:

```
raw = real seconds since last frame, max .05        dt = raw*game.slow   (raw*.05 while game.stop>0)
 1 stepFinisher(raw)      fin.t += raw, then fin.cur.step(raw)
 2 game.script            timed callbacks (raw clock)
 3 stepBag (1/240 s substeps, dt) → stepLift → stepHurt → poseBag → ko.t += dt
 4 decay quake, shake, flash, lean, heat, camera spring
 5 view.cam / roll / pitch are RESET, shake added, then fin.cur.cam()
 6 updateView → stepSwap → stance.step(dt,raw) → stepHand for both hands
 7 render()               WebGL, effects.md
 8 drawFx(raw)            2D canvas, ends with fin.cur.draw2D()
```

So inside `step()`, `surface()`, `bag.pos`, `project()` and `view.VP` still hold the **previous** frame's values.

## How a hit travels

```
move or finisher ──Hit──▶ target.resolve ──HitResolved──▶ battle queue ─▶ body, score, camera, audio, vfx, target, finish
```

Shared code never asks whether a boss fight is on. It talks to `target` (`src/target/target.ts`): the bag (`bagTarget`) or a boss (made by `fighter()` in `src/bosses/shared/duel/fight.ts`). A new opponent is one object that follows `Target`, selected with `setTarget()` (done by `goTo`).

**Finishers and stances do not know what stands in front of them.** They read `target.body` and `surface(ang,y)`, and act only through `strike`, `defeat` and `hold`. `npm run check` rejects an import of `target/bag.ts`, `target/damage.ts` or `bosses/` there, and `tests/targets.mjs` plays every attack against a dummy target and against the boss.

`strike(hit)` in `src/scenes/battle.ts` is the only way a player hit lands. `target.resolve(hit)` answers with a `HitResolved` (computes only, changes nothing), and `battle` delivers `'hit-resolved'` in the same frame, in `PRIORITY` order: body (`target.take`: force, dent, mark), score, camera, audio, vfx, target (`target.react`, skipped while a finisher plays), finish (`struck()` or `knockOut()`). To react to hits, add `battle.on('hit-resolved', fn, PRIORITY.…)`.

| `Hit` field | Meaning |
|---|---|
| `effect` | How it hits: `blunt`, `slash`, `pierce`, `burn`, `freeze`, `shock`, `crush`. **Targets choose their reaction by this tag, never by move name** (`DU_REACT` in `duel.ts`; missing tags fall back to `blunt`) |
| `spot`, `dent`, `push` | Where on the body, how deep, how hard. Without `push` the target works it out from `speed` and its own momentum. `push:0`: no force and no dent |
| `mark` | Lasting mark; only targets that can show it do (the bag shows all, the wooden boss only `hole`) |
| `solo` | The attack does its own sound, VFX and camera |
| `tap` | One jolt of a series: pushes, does not score |
| `fatal` | The blow that decides a finisher whose target only breaks later: run through, launched, swept up. `strike` then sends **`'last-blow'`**, as it does for a `final` hit, and `defeat()` sends it in any case. From there on the body is lifeless. It can come twice, so only switch something off with it |

The ideas behind it, which every change keeps:

1. **A move is data plus a timeline.** It says what it hits with, never what happens next.
2. **Rules live in one place only,** `src/combat/`. Moves and targets do not compute them.
3. **Reactions are chosen by tag, not by move name.** So a new move needs no edit in any boss, and a new boss none in any move.
4. **Finishers borrow control** of the body with `hold()` and give it back by themselves.
5. **Events are handled in the same frame, in a fixed order.** Use them for one-off happenings; read what changes continuously, like a position, directly.
6. **Compose, do not inherit.** A boss is a body, a move set, a reaction table and an element.

## Scenes and the save

- **Modes are scenes.** `addScene({id,target,soft,dark,ready,enter,exit})`, then `goTo(id)`. Two `soft` scenes (the menus and training) share the bag, so switching between them is instant. `goTo` clears everything shared (slow motion, shake, rage, `game.script`, hands, marks, hold); `enter`/`exit` handle only what the scene owns. It refuses while `game.busy` and returns the name of the message to show.
- **Saving:** `store.set(key,value)` writes into the versioned object. Adding a key needs nothing else. Changing the meaning or shape of an existing one: raise `SAVE_VERSION`, append a function to `STEPS`, add a test. Never edit an old step.

## Files

Files of one area are listed in that area's document: [ui.md](ui.md), [cloud.md](cloud.md), [boss.md](boss.md), [stance.md](stance.md).

| Path | Role |
|---|---|
| `build.mjs` | `node build.mjs` writes the one-page `index.html`; `node build.mjs --check` only compares |
| `package.json` | `dev`, `build` (= `node build.mjs`), `build:dist` (to `dist/`), `preview` (serves `dist/`), `check`, `test:*` ([testing.md](testing.md)) |
| `vite.config.ts`, `tools/vite-game.ts` | Both build shapes and the dev server ([testing.md](testing.md#builds)) |
| `tools/sw-dist.js`, `.github/workflows/pages.yml` | Service worker of `dist/`; checks and publishes the site |
| `tools/check.mjs` | Missing or wrong names in every file, the `late.ts` count, strict folders, and the import rules of `src/combat/`, `*.bake.ts`, `src/finishers/` and `src/stances/` |
| `tests/` | `compare.mjs` (frame-by-frame comparison), `scenes.mjs` (scenarios), `all.sh`, `targets.mjs`, `duel-play.mjs`, `scene-leak.mjs`, `sounds.mjs`, `input.mjs` (keys, taps, a pretend controller, button layout), `menu.mjs`, `bakes.mjs`, `worker-fail.mjs`, `packs.mjs` (packages and offline), `load.mjs` (load time and size), `lab.mjs` (every finisher on every opponent), `looks.mjs` (pictures of a boss's body), `lib.mjs`, `hook.js`. What each one covers: [testing.md](testing.md#tests) |
| `src/main.ts`, `src/late.ts` | Entry point; load order of the core |
| `src/lab/` | The Test Lab mode, **only on the dev server**, which starts from `src/lab/main.ts` instead of `src/main.ts`. No build includes it and `npm run check` refuses an import of it from the game. Lists `CATALOG` and the bosses of `ROSTER` that have a `scene`; puts a boss in the right state with the target's `beaten()`, and shows a target's `looks` as buttons, the first of each row pressed. `drafts.ts` lists bosses still being built, which only the lab can open |
| `src/engine/packs.ts`, `src/finishers/catalog.ts`, `src/stances/catalog.ts`, `src/bosses/catalog.ts` | Packages: loading and retry; the list of every finisher, stance and boss |
| `src/test-hook.ts` | Same, plus `window.TG` for tests and the console |
| `src/index.html`, `src/style.css` | Page shell, the logo (`#logo`, drawn as shapes), loading screen and the small boot script (paints it, opens the store, then runs the game code), settings dialog, HUD styles |
| `src/core/base.ts` | `$`, `clamp`, `lerp`, `rnd`, `REDUCED`, `store.get/set`. `store.read()` is the whole save as it is now, `store.write()` replaces it, `store.onset` is called after every change, `store.closed` stops all writing before a reload that changes the player |
| `src/core/save.ts` | Player save: one versioned object in localStorage (`punchbag.save`), `upgrade()` and its `STEPS`. The photo stays in its own key |
| `src/core/lang.ts` | `LANG` (vi, en), `tr()`, `applyLang()` |
| `src/engine/bake.ts` | Build once, keep in IndexedDB: `kept`; Web Workers that build (`crew`); startup job queue: `later`, `bgJobs`; `boot.on` (loading screen is up) |
| `src/engine/bakes.ts`, `src/engine/bake-worker.ts`, `*.bake.ts` | Table of every baked kind and its builder (loaded on the page only if workers fail); worker entry; the pure builders themselves |
| `src/core/math.ts` | Vectors as arrays, 3x3 and 4x4 matrices |
| `src/engine/webgl.ts` | GL context, bag/hand/background shaders, `program`, `mesh`, `grid`, `keptMesh`, `netData`, SDF helpers |
| `src/engine/view.ts` | Camera (`view`), `project`, `pxPerUnit`, `spPx` |
| `src/engine/lines.ts` | Stroke shader and its helpers: `osLineP`, `osSeg`, `osLines`, `osThrow` |
| `src/target/target.ts` | What attacks may know about the opponent: `target`, `target.body`, `surface`, `hold` (types `Target`, `Body`, `Hold`) |
| `src/target/bag.ts` | Pendulum body shared by the bag and the wooden boss (`pendulum`, `weigh`, `holdBag`), `bag`, `ko`, `dents`. Never import it from a finisher or stance |
| `src/target/damage.ts` | Persistent marks on the bag (`MARK`, `hurtBag`), pierced hole (`punchHole`) |
| `src/scenes/battle.ts` | `battle` event queue, `strike(hit)`, `defeat({late,mute,pierce})` |
| `src/scenes/game.ts` | `game` state, rage, `unleash`, who listens to hits, K.O. schedule (`knockOut`, `koEnd`), `press`, `release`, `punchAt` |
| `src/engine/fx.ts` | 2D dots, hit words, K.O text, `bigText` |
| `src/engine/audio.ts`, `src/target/ko-sound.ts`, `src/stances/weaving/sound.ts` | Audio graph, synth helpers, sound building blocks |
| `src/engine/render.ts` | `render()`, `linkAt`, `gloveMat`, `armTube` |
| `src/scenes/scene.ts` | `addScene`, `goTo(id)`, `scene.now`: switching between the menus, training and the bosses |
| `src/target/bag-view.ts` | The bag as a `Target`: body, shatter, chain, dust |
| `src/finishers/finisher.ts` | `addFinisher`, `fin`, shared finisher helpers. **Header comment documents every finisher hook** |
| `src/finishers/` | Finishers ([list](../skills/finishers.md)), one package each; large ones have their own folder |
| `src/finishers/shared/` | What several finishers use: `targets.ts` (`spTarget`, `osTarget`, `osGrab`, `OS_N3`, `SKY`), `post.ts` (`osPostP`), `bag-mesh.ts` (`osBagMesh`), `play.ts` (`playTake`), `hud.ts` (`JP`, `rushSpot`) |
| `src/scenes/loop.ts` | `tick`, `warmCore`/`warmOne`/`warmNext`, adaptive resolution, startup (`loadStep`, `enterGame`) |
| `src/data/` | `fin-*.jpg` thumbnails, `forest-*` scenery, `*.adpcm` audio, `*.mesh` baked hands |
| `tools/share.mjs` | Draws `share.jpg`, the picture under a shared link, from a real frame of boss 1 and the logo. The tags that name it are at the top of `src/index.html`; they hold the public address in full, so change them if the site moves |
| `tools/hands.mjs` | Bakes `src/data/fist.mesh` and `src/data/spear.mesh` |
| `tools/bake-forest.mjs` | Renders `src/data/forest-*` again ([performance.md](performance.md#how-it-works)) |

## Shared parts

Use these; do not write another version.

| Area | Identifiers | File |
|---|---|---|
| Numbers | `clamp lerp rnd ease` | `src/core/base.ts`, `src/finishers/finisher.ts` |
| Vectors, matrices | `add sub mul dot cross len norm mix3 m3v m3tv m3m mat rotAxis tilt` | `src/core/math.ts` |
| GL | `program mesh draw grid keptMesh netData overlay bgVAO ballMesh armMesh` | `src/engine/webgl.ts`, `src/finishers/finisher.ts` |
| SDF | `smin ell cap root` | `src/engine/webgl.ts` |
| Projection | `project pxPerUnit spPx surface handAt` | `src/engine/view.ts`, `src/target/target.ts`, `src/stances/barehand.ts` |
| Hands | `makeHand drawHand bareArm bareFist gloveMat clonePose blendPose idlePose bez` | `src/stances/barehand.ts`, `src/stances/bare-fist.ts`, `src/stances/hands.ts`, `src/engine/render.ts` |
| Strokes | `osLineP osSeg osLines osThrow` | `src/engine/lines.ts` |
| Half-resolution target, frame copy, post effect | `spTarget osTarget osGrab osPostP` | `src/finishers/shared/targets.ts`, `src/finishers/shared/post.ts` |
| Pre-rendered sound | `playTake(k,at,K,id)` | `src/finishers/shared/play.ts` |
| Finisher control | `takeHands freeHands finalHit finalPunch soloHit tapHit endFinisher`, `hold`, `defeat` | `src/finishers/finisher.ts`, `src/target/target.ts`, `src/scenes/battle.ts` |
| Impact | `strike moveHit quake chainSound` | `src/scenes/battle.ts`, `src/stances/hands.ts`, `src/scenes/game.ts`, `src/engine/audio.ts` |
| Chain | `linkAt chain osTaut` | `src/engine/render.ts`, `src/target/bag-view.ts`, `src/finishers/orbital/orbital.ts` |
| Text | `bigText hpKanji JP pmGlyph` | `src/engine/fx.ts`, `src/finishers/shared/hud.ts` for `JP`; `hpKanji` and `pmGlyph` still live in `purple.ts` and `palms.ts`: move one to `shared/` before a second finisher uses it |

`game` fields a finisher may write: `slow` (time scale), `stop` (hit-stop seconds), `kzTo`, `kv`, `kz`, `quake`, `shake`, `flash`. For `quake`, `shake`, `flash` and `stop` prefer `Math.max(current, value)`, as existing code does. Leave `busy`, `rage`, `keep` and `script` to `src/scenes/game.ts`.

Near-copies already in the code, tied to their own state; do not add a third: `osMix`/`pmMix`, `spTarget`/`osTarget`, `wsShape`/`shape`. To blend nested arrays use `mixN` from `src/core/base.ts`.

## Conventions

| Thing | Convention |
|---|---|
| File | The entry file is named after the id: `src/finishers/<id>.ts`, or `src/finishers/<id>/<id>.ts` with `<part>.ts` beside it. Stances `src/stances/<id>.ts` or a folder, bosses `src/bosses/<name>/<id>.ts` |
| Order | Menu order is the order in `catalog.ts`. Load order matters only in the core: `src/late.ts` |
| Prefix | Two or three letters: `OS_*` constants, `OS` state object, `osThing` functions. Taken: `SP SPL KI HP BC TS PM OS OSL OSK OW OC WV WS KN CUT AQ AQF AD IA IAF IC` |
| Language | English everywhere: docs, comments, commit messages, tool and test output, finisher and stance names. Vietnamese only in the game's own text (`LANG`, loading screen). Older Vietnamese comments and docs are being converted; translate what you touch. Editing a comment in a `*.bake.ts` file changes its hash, so players rebuild those items once |
| Style | Dense lines, no trailing formatter. Match the neighbouring files |

### Configured versus hard-coded

| Configure | Where |
|---|---|
| Timeline marks, contact height, speeds | Constants in the finisher's state object (`OS`, `TS`, `PM`) |
| Player-facing text | `LANG` in `src/core/lang.ts`, both `vi` and `en` |
| On/off choices such as voice lines | `opts` default in `src/ui/actions.ts`, checkbox in `src/index.html`, entry in the toggle list of `src/ui/input.ts`, `options` in `src/finishers/catalog.ts`, `LANG` text (see `line`, the voice and text of `punch`) |
| Hand proportions | `PALM`, `WRIST_R`, `armShape` in `src/stances/barehand.ts`. **Global**: changes every `makeHand` hand and every bare forearm |

Hard-coded on purpose: visual tuning inside shaders, and the K.O. schedule in `koEnd()`.

### Assets

| Asset | Format | Steps |
|---|---|---|
| Thumbnail | `src/data/fin-<id>.jpg`, 320x180 JPEG, about 16 to 27 KB, taken from the scene | Add `<id>:'@url fin-<id>.jpg@'` to `FIN_IMG` |
| Baked hand | `*.mesh`, about 150 KB each | Add a shape in `tools/hands.mjs`, run it, load with `bakedHand('@b64 x.mesh@')` |
| Voice or sample | `*.adpcm` | Embed with `'@b64 x.adpcm@'` |

`@b64` and `@url` names may only contain letters, digits, `_`, `.` and `-`. `@b64` data is part of the package that uses it, so the player downloads it only with that package. Everything also ends up in the one-page `index.html`.

## Pitfalls

| Mistake | Result |
|---|---|
| Two exports with one name in the core | `late.ts` cannot re-export it; `npm run check` fails (`tsc`) |
| A shader error | The loading screen never ends, or that finisher, stance or boss stays "loading" (see [Architecture](#architecture)) |
| New core file not listed in `src/late.ts`, new package not listed in its `catalog.ts` | Never loaded |
| A core file importing a package | It works, but the whole package moves into the first download. Check the sizes printed by `npm run build:dist` |
| `name`, `icon`, `random` or `options` in the package instead of the catalog | Menus do not see it until the package is loaded; spreading `STANCES.boxing` without the catalog copies Boxing's name |
| Reading hooks or `moves` of a card that is not loaded | `undefined`. Ask `isReady(x)` first |
| Entry file not named after its id | Works, but is not preloaded, so the first load is slower |
| Load-time use of a name from a module listed later | `ReferenceError` at load. Move the use into a function, or move your line down in `late.ts` |
| Direct import of a module listed later | Load order silently changes |
| Missing import in a `// @ts-nocheck` file | Builds fine, `ReferenceError` when the line runs. `npm run check` finds it |
| Editing `index.html` | Overwritten by the next build |
| Changing `PALM`, `BAG_FS`, `OBJ_FS`, `koEnd` or `knockOut` for one feature | Affects every stance and finisher. Prefer a hook or a new option |

## Not known

- The encoder that produced the `*.adpcm` files is not in the repository. The format is described above `STEP` in `src/engine/audio.ts`.
- How the original thumbnails were captured is not recorded beyond the comment on `FIN_IMG`.
