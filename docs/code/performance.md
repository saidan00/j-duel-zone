# Performance: budget, cost, loading

**Read when:** you add a visual effect, a mesh, a sound or anything slow to compute. Read it **before choosing the look**.
**Code:** `src/scenes/loop.ts` (loading, `adapt`), `src/engine/bake.ts`, `src/engine/bakes.ts`, `src/engine/packs.ts`.

Players use weak laptops and phones. Two finishers once made the game unplayable for them: one shader added 46 s to the first load, and one dust cloud took half of every frame. Both were design choices, and repairing them cost far more than choosing differently would have. Decide the cost **before** you write the effect. How each mechanism works is under [How it works](#how-it-works).

## Budget

Reference machine: AMD integrated GPU, canvas 1904x985, `view.q` 1, antialiasing on. 60 fps leaves 16.7 ms a frame, and above 18 ms `adapt()` lowers the resolution.

| Target for new work | Limit |
|---|---|
| Average over the whole finisher | 12 ms |
| Slowest 5% of frames | 20 ms |
| First load with the finisher assigned, empty shader cache | about 1 s longer at most |
| Size of its own package, compressed (`npm run build:dist` lists them; 1 to 135 KB today) | 100 KB; ask the user before going above |

Measured on that machine at build `7526745`, whole finisher, milliseconds per frame:

| Finisher | Average | Slowest 5% from | Average with antialiasing off |
|---|---|---|---|
| `none` (bag, hands, background, K.O.) | 5.6 | 7 | 2.6 |
| `kame` | 7.0 | 11 | 4.3 |
| `blaze` | 7.0 | 10 | 4.0 |
| `rush` | 7.3 | 10 | 3.1 |
| **`inferno`** | **8.1** | **14** | **6.1** |
| `spear` | 8.2 | 19 | 6.4 |
| `purple` | 8.9 | 13 | 6.2 |
| `palms` | 11.6 | 16 | 9.4 |
| `punch` | 12.9 | 23 | 10.0 |
| `serpent` | 15.3 | 25 | 10.3 |
| `orbital` | 17.1 | 27 | 13.4 |

`inferno` is the proof that a rich scene fits: fire on both arms, a fireball with smoke, a cut-in shot with a 3D figure, half the cost of `orbital`. Take it as the model for cost. It clips every flame pass to its box, uses `covers()`, and skips the main scene while the cut-in covers it (`iaCovered`).

`orbital`, `serpent` and `punch` are references for technique, **not for cost**: they are above the budget, and new work must not be.

## What costs what

Numbers in this section were measured on the reference machine. Almost all the time goes to the GPU, per pixel; the JavaScript of the heaviest finisher takes about 1 ms. So the question for every idea is: *how many pixels does it cover, how many times, and how much work is each?*

| You want | Do | Avoid, and why |
|---|---|---|
| Dust, smoke, fire, explosion | Billboards or strokes; if it must be ray-marched, a small half-resolution box for a short time | A ray-marched volume over the whole screen: the `orbital` dust takes 8 of 19 ms |
| A feeling of density | More strokes and small billboards (`osLines`, `aqPuffs`, `FX`): nearly free | Another full-screen layer. Merging liquid (`aqFluid`) is not a cheap particle: it costs by the size of its box |
| Scenery | A picture baked offline with its depth, or one drawn once into a texture | A procedural scene shader: the forest took 46 to 49 s to compile, and still 24 s without its leaves |
| Several screen effects (tint, vignette, flash, blur, distortion) | One pass that does them all | One pass each: three such passes cost 3.6 ms in `orbital` |
| Distortion, refraction | `osGrab(box)` around the effect, once per frame | `osGrab()` of the whole frame several times: with antialiasing each copy must first resolve 4 samples per pixel |
| Detailed bare hands | `makeHand` or `bakedHand` meshes | A vertex or pixel shader that searches the hand's SDF: `serpent` hands take 4 ms and compile for about 4 s. Only when the fingers must morph |
| A close-up | Keep it short, and drop other layers meanwhile | Heavy material plus heavy background plus full-screen effect in the same second. The peak is what the player feels |

## Rules for each frame

1. **Never paint what is hidden.** If `drawBack` covers every pixel, implement `covers()` (saves about 2.5 ms, as in `serpent` and `inferno`). If the effect covers a part, clip to its box with `gl.scissor`. If an intensity is 0, skip the draw call instead of drawing it transparent.
2. **Anything soft goes to a half-resolution target** (`osTarget`, `aqTarget`, `spTarget`), capped in pixels, lower on touch, multiplied by `view.q`. Keep thin lines and text at full resolution. Compare first: the `serpent` lake at low resolution gained 1 ms and lost its rain ripples, so it stayed full.
3. **Ray marching:** intersect the bounds first and `discard` outside; stop at the scene's depth and when almost opaque; take long steps through empty space; start each ray at a jittered offset so fewer steps suffice; compute the lighting every second step. `OS_DUST` and `OS_BOOM` in `src/finishers/orbital/dust.ts` show these.
4. **Spread the peaks.** Stagger explosion, distortion and camera move by a few tenths of a second, and end one layer before the next starts.
5. **Use a real `return`, not a fade to zero,** when a layer is over, so the recovery phase costs nothing.
6. **No per-frame allocation of big arrays, textures or framebuffers.** Create once, reuse, `bufferSubData`. No `readPixels`, `getUniformLocation` or `getError` in the game loop: they make the CPU wait for the GPU.
7. **Portrait is the harder case.** The scene is drawn about 1.7 times larger, bag and hands cover 30% of the pixels instead of 11%, and most finishers cost 22 to 45% more. Do not add a layer only for portrait.
8. **It must still read at `view.q` .47,** the lowest step: no detail thinner than about 2 pixels may carry meaning.
9. **Offer no quality setting.** The user decided on automatic resolution plus the antialiasing switch only. Make the one version cheap enough.

## Rules for loading

1. **Compile time is a design limit.** What makes a shader slow to compile is noise or an SDF called many times inside nested loops, because Windows unrolls and inlines all of it. Prefer a noise texture (`n3`) to computed noise, one SDF call in one loop, and uniforms to several near-identical programs. The exception is one shader that paints many parts through a long `if` chain: build time grows much faster than length, so give each group of parts its own (`GROUPS`, `paintOf()` in `src/bosses/swordsman/paint.ts`, which has the numbers). Reuse existing programs (`osLineP`, `starP`, `aqFluid`) before writing one.
2. Everything slow in JavaScript is a bake (a `*.bake.ts` builder, read with `kept`) queued with `later`, with the finisher's id. Never build on the first frame of a scene, and never leave it to the player's first press.
3. Keep `*.bake.ts` files small and free of game state, so that a later tuning change does not rebuild the player's whole store.
4. List every program in `progs` and make `warm()` reach every shader, or the first use stutters.
5. Prefer code to files: a sound is synthesised, a texture generated once. Ship a file only when computing it is slow, and compress it (lossy WebP for colour, lossless for depth).
6. **A finisher, stance or boss loads on its own** ([core.md](core.md#architecture)). Keep it that way: never import one from the core, and move anything two of them need into `src/finishers/shared/`, `src/engine/` or `src/stances/`.

## Working order

1. Write down the layers per phase, with the share of the screen each covers. If any moment has more than two full-screen passes besides the background, redesign.
2. Look for an existing building block ([effects.md](effects.md#building-blocks)) for each layer.
3. Build the timeline with the cheapest version of each layer. **Measure**, then spend what is left of the budget on the layer the player looks at.
4. Over budget: find the expensive layer by switching layers off one at a time, not by guessing. Cut area first, then passes, then steps, and particle count last.
5. After an optimisation compare the picture with the old one at the same `fin.t`, in motion too, and drop it if the gain is under about 1 ms, which is the noise of the measurement.
6. Report the numbers to the user: average, slowest 5%, machine, and what was not tested.

## Measuring

In the `npm run dev` page, paste the setup part of the deterministic run ([testing.md](testing.md#deterministic-run), down to `var run=`), wait until `TG.ready()` is `true`, then paste this. The slowdown is in the GPU, so `tick()` alone tells nothing: `readPixels` makes the page wait until the frame is really finished.

```js
view.q=1;perf.skip=1e9;resize();                       // full resolution, automatic step-down off
var px=new Uint8Array(4),cost=id=>{let a;
  for(let i=0;i<2;i++){a=[];opts.fins[0]=id;setRage(100);unleash(0);   // the first run only warms up
    while(game.busy){const s=performance.now();tick(clk+=50);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push([performance.now()-s,fin.cur?fin.t:-1])}
    run(20)}
  a.sort((x,y)=>y[0]-x[0]);const ms=v=>+v.toFixed(1);
  return{id,avg:ms(a.reduce((s,x)=>s+x[0],0)/a.length),p95:ms(a[a.length*.05|0][0]),worst:a.slice(0,4).map(x=>ms(x[0])+' ms at '+x[1].toFixed(2)).join(', ')}};
cost('orbital')                                        // milliseconds per frame; -1 = after the finisher ended
```

- To price a layer, replace its hook and measure again: `var f=FINISHERS.orbital,old=f.drawFront;f.drawFront=()=>{};cost('orbital');f.drawFront=old`.
- Check which GPU draws: `gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)`. On a gaming GPU every finisher looks fast; on a laptop with two GPUs start Chrome on the integrated one with `--use-adapter-luid=<high>,<low>` (listed in `chrome://gpu`). "Basic Render Driver" or "SwiftShader" means hardware acceleration is off: then everything is slow (106 ms a frame for `punch`), and that is the player's browser setting, not your code.
- One frame of about 40 ms at `-1` shows up in every finisher, `none` included. It is not yours; its cause is not known.
- One measurement at a time, no other tab or test running. Repeat it; differences under 1 ms mean nothing.
- Real play is capped by the screen: fps counters show 60 whether a frame takes 5 or 15 ms. Compare milliseconds.
- For compile time use a fresh browser profile: Chrome keeps compiled shaders between visits and hides the problem.

## How it works

- **Shaders compile in the background.** `program(vs,fs)` only records the source and returns a handle `{p,u,ready}`; `p` is `null` and `u` is empty until `ready`. Never call `gl.getUniformLocation`, `getAttribLocation` or `LINK_STATUS` on a handle at load: attribute slots are fixed by name (`aP aN aA aC aR` = 0 to 4). On the loading screen `queueProgs` sends `core` (in `src/scenes/loop.ts`; add to it any new shader drawn outside finishers), then those of the three assigned finishers. All others are compiled one at a time in the background afterwards. Without `KHR_parallel_shader_compile` every compile blocks the page, so then all of them are done on the loading screen.
- **Loading screen.** It waits only for what the player can use at once (`need`): the current stance and the three assigned finishers, i.e. their packages, shaders, `later` jobs and `warm()` dry-run. `plan()` in `loop.ts` recomputes that list whenever a package arrives. Everything else goes on after `enterGame` (`bgJobs`, `pumpProgs`, `warmNext`); a finisher that is not ready yet says so when triggered and jumps the queue (`hurry`). 4 s after the screen appears a "Play now" button shows, as soon as `core`, the gloves and the meshes of the current stance are ready. `boot.on` is true while the screen is up: no `tick`, no keys. The bar and the bag move with CSS `transform` only, so they keep moving while the page is busy. A dry-run can cost one long frame, so in the game `warmNext` waits for an open dialog or 2.5 s without a punch.
- **Shader cache.** Chrome keeps some compiled shaders between visits, not reliably the slow ones. Send everything `need` wants in one batch: sending `core` alone first delayed entry by about 1.4 s **[measured]**. The slowest program (`aqHandP`) is declared with `program(vs,fs,true)` and goes last. Do not call `validateProgram` while loading: it blocks every other GPU query, and with it the button.
- **[measured]** Entry on an AMD integrated GPU, default finishers: first visit about 3 s (was 10 s), repeat about 2 s; with the CPU slowed 4 times 3 to 4 s (was 37 s). With Spirit Weaving and the three heaviest finishers assigned, CPU slowed 4 times: 14 s, button at 4 s.
- `isReady(x)` (all `progs` ready and `ready()` true) gates `unleash`, the random pick, the preview button and stance switching. A program missing from `progs` can still be uncompiled when the finisher runs, and then draws nothing.
- `osTarget()` leaves its new framebuffer bound on the frame where it (re)creates the target. Bind your own or `null` before any early `return`, or the next draw fails with a feedback loop. Test by changing `view.q` between two runs and reading `gl.getError()`.
- Heavy ray-marching renders at half resolution or less: longest side capped at 760 (`spTarget`), 800 (`osTarget`) or 960 (`aqTarget`), 520, 520 and 560 on touch. Multiply every cap by `view.q`, so the target shrinks with the canvas.
- **Do not shade pixels that cannot show anything.** `aqFluid` and `aqBurst` compute the screen box of their content and draw inside `gl.scissor`; outside it `AQF.map` is stale. Always disable `SCISSOR_TEST` afterwards. `aqBurst` also takes `cover` (0 to 1, how much the white mist hides it) and then uses a smaller part of the target and fewer steps.
- **Antialiasing is the player's choice** (`opts.aa`, on by default; Settings reloads the page when it changes because WebGL fixes it at context creation). With 4x MSAA every full-screen pass and every `osGrab` costs much more on an integrated GPU, so keep the number of full-screen passes low and test both states.
- The far-ridge shortcuts in `back()` of `AQ_LAKE` rely on the ridge heights (.030 to .180 far, below .124 near). Change `ridge()` or those numbers and you must change the thresholds too.
- Static scenery is drawn once into a texture (`pmSeal`), then only sampled. A static scene whose shader is expensive to compile is baked offline instead: the Orbital forest ships as two images per orientation in `src/data/forest-*` (lossy WebP colour, lossless grey PNG depth), decoded on demand by `osForestReady()` and merged on the GPU into one RGBA texture (alpha = `log2(z)/7`, units 8 and 9 used briefly). `node tools/bake-forest.mjs` renders them again into `tests/.out/forest/`, and with `--write` into `src/data/`. **The result depends on the GPU:** on an RTX 3060 it is byte-identical to the shipped files, on an AMD integrated chip leaves and bark differ. Use `--write` only when a new forest is intended.
- Build meshes, textures and sounds with **`later(id,fn,w)`** (`src/engine/bake.ts`), one item per call; never with your own `setTimeout`. `id` is the finisher or stance that needs it (`''` = shared): it cannot be used until its jobs are done. `w` is its weight in the progress bar. For sounds use `laterSounds(id,['kit:name'],w)`.
- **Anything slow and computed is a bake**: a pure function that returns typed arrays (or objects/arrays of them), built in a Web Worker and kept in IndexedDB.
  1. Put the builder in a `*.bake.ts` file next to its feature. Such a file may import only other `*.bake.ts` files or `src/core/math.ts` (`npm run check` enforces it): no DOM, WebGL, audio context or game state.
  2. Declare it with one line in `src/engine/bakes.ts`: `kind:myData`, the function imported by name directly from its file.
  3. Get it with `kept('kind',args,n)`, or `keptMesh('kind',args)` for a mesh, inside a `later` job. `makeHand` and `laterSounds` already do this.
  - Shared builders: `src/core/num.bake.ts` (`clamp`, `lerp`, `rnd`, `ease`), `src/engine/mesh.bake.ts` (SDF helpers, `netData`), `src/stances/hand.bake.ts` (hands), `src/engine/sound.bake.ts` (filters, mixing), `src/engine/sample.bake.ts` (ADPCM, `PACK` samples), `src/stances/weaving/air.bake.ts` (air, `hump`, `bubbles`), `src/finishers/punch/wind.bake.ts` and `src/finishers/orbital/wave.bake.ts` (wind, pings), `src/finishers/orbital/hash.bake.ts` (hash).
  - The worker is bundled on its own from `src/engine/bake-worker.ts`: a separate file in `dist/`, embedded as text in the one-page build. If workers are blocked or crash, `bakes.ts` is loaded and everything is built on the main thread; `tests/worker-fail.mjs` covers both.
  - The key is a hash, computed at build time, of the builder's file and every file it imports, plus the function name and `args`. Changing one of those files rebuilds what uses it; changing anything else in the game rebuilds nothing. So game state (screen size, camera, flight path) must come in through `args` (`aqRushPath`), never be read inside. A comment in such a file counts as a change too. `tests/bakes.mjs` compares every item bit by bit with an earlier version.
  - If the item is not kept yet, `kept` stops the job (it throws `WAIT`) and the job runs again from the top later: call `kept` before changing any state, and do not wrap it in `try`. Outside a job it builds on the spot.
  - Without workers or storage everything is computed on the page, and the loading screen waits for all of it.
- Also call the builder in `start()` as a fallback, for a player who triggers it early (`osHands`, `pmHands` in their `start()`).
- `adapt()` lowers `view.q` on slow devices (1, .78, .61, .47), so never cache pixel sizes; read `glc.width` each frame.
- `adapt()` (`src/scenes/loop.ts`) gets the uncapped frame time; the simulation keeps the .05 s cap. It compares like with like: idle windows of 50 frames, and each whole `game.busy` run keyed by its finisher, judged when it ends, so quality never changes mid-finisher. A step that does not help is followed by one more (vsync rounds frame times up, so one step can be too small); if neither helps, the original quality is restored and measured again. If the time is unchanged the browser is throttling, and that time is remembered in `perf.lock`. The scene that forced a step can raise it again after a long smooth stretch, with the wait multiplied by eight each time that fails.
- A step down is considered above `SLOW` (18 ms); below `SMOOTH` (17.5 ms) counts as smooth. Portrait costs more than landscape (the bag and hands cover about 30% of the pixels instead of 11%), so `turnPerf()` keeps `view.q` and its measurements per orientation and swaps them on rotation.
- After a one-off stall (compiling, mesh building), set `perf.skip=Math.max(perf.skip,5)` so those frames are not measured.
- `warm()` must put `fin.t` and flags where every shader runs. If one frame cannot cover all of them, pick a time where most do and give the rest dummy data (`palms`), or draw the missing part under a flag set only by `warm()` (`IA.dry`). It runs in the middle of a live game, right before the real `render()` overwrites the canvas, so it must undo its changes (`keep(obj,'a','b')` returns the undo function) and must not replace meshes that are already built (`serpent`).

The budget is a target derived from one integrated GPU in a laptop. Real phones were never profiled, and the caps above are what the code does, not a tested limit.
