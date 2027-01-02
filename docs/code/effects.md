# Effects: hands, drawing, sound, camera

**Read when:** you draw, animate or sound anything in a finisher, a stance or a boss.
**First:** the cost, in [performance.md](performance.md). How it should look and sound: [design.md](../design.md).

## Hands and movement

### Hand states (`stepHand` in `src/stances/hands.ts`)

| `h.phase` | Meaning | Leaves when |
|---|---|---|
| `idle` | `stance.idle` every frame | A punch, swap or finisher starts |
| `wind` | Final punch wind-up | `WIND` elapsed and `fin.hold` is false |
| `out` | Travelling (`path`) or casting (`cast`) | `K.out/speed` elapsed → `land()` or `release()` |
| `hold` | Contact, .04 s | → `back` |
| `back` | Returning to idle; may launch `h.queue` after 22% | → `idle` |
| `swap` | Changing stance | Hands are back up |
| `fin` | Owned by the finisher's `pose(h)` | `freeHands()` |

A pose is `{pos, f, u}`: position, forward (finger/knuckle) direction, up (back of the hand). `h.s` is -1 for left, 1 for right. `gloveMat(h)` turns it into a matrix and mirrors the left hand.

### Clocks

| Clock | Advances with | Used by |
|---|---|---|
| `fin.t`, `game.script`, `FX`, `stars` | `raw` (real time) | Finisher timelines, K.O. schedule, 2D effects |
| `h.t`, bag physics, `ko.t`, `stepHurt`, weaving spells | `dt` (slowed by `game.slow`, almost frozen by `game.stop`) | Everything in the "world" |

**Drive finishers from `fin.t` only.** Hit-stop and slow motion do not affect it, so picture and sound stay aligned.

### Poses are pure functions of time

`osArm(t)`, `osOrb(t)`, `pmHand(s,t)`, `hpPose(s)` and `tsPose()` compute the whole pose from the time. This gives free motion trails (`pmHand` at earlier `t`), safe skipping, and no drift on slow devices. Only simulate when you must (`osRope` for the snapped chain).

### Easing and placing

- `ease(x,a,b)`: clamped smoothstep. Cross-fades are products of eases. Attacks use `Math.pow(clamp(..),1.6..2.3)`; settles use `1-Math.exp(-t/tau)`.
- Standard entry: stance hands sink over .20 s in `pose(h)`, your hands rise from about .04 to .36 s.
- Place hands relative to the screen so they fit every aspect ratio: `d` = distance from the camera, `hh=view.tan*d`, `hw=hh*view.aR`, `pos=[Math.min(max, hw*k), hh*k, 5-d]`. Bare-hand scenes use `d` around 2 to 2.5.
- To clear the frame, move below the real lower edge as `osArm` does: `lo=(2-view.k)*view.tan/view.k`, `y=-lo*d-.85`.

### Bare hands: which method

| Method | Use for | Reference |
|---|---|---|
| Stance hands via `pose(h)` | The player's own gloves or fists act | `src/finishers/blaze.ts` |
| `makeHand(F,T,close,S,arm)` | **Default** for open hands and signs; build several variants and swap between them | `hpHands`, `osHands`, `pmHands`, `WV_SIGNS` |
| `aqDrawHands(o,H,glow,…)` with `AQ_SEALS`-style poses | Fingers that must **move continuously**, two hands touching or interlocking | `src/finishers/serpent/hands.ts` |
| `bakedHand(...)` from `tools/hands.mjs` | Shapes with fingers pressed together that `makeHand` cannot model | `bareFist`, `tsHand` |

- Hand space: x = thumb side, y = back of the hand, z = finger direction. `F` = 3 bend angles in degrees for each of 4 fingers, `T` = 3 thumb joints, `S` = finger spread.
- `arm=[wrist bend in radians, length]` models a bent wrist and returns `w0`; attach the forearm there (`osHands`, `pmHands`), or at `w1` to keep a strongly bent wrist out of the sleeve (`kiHand`). Without it attach at `WRIST`.
- Always draw the forearm with `bareArm()` and the hand with `drawHand()`. Skin and sleeves then match everywhere.
- A `makeHand` mesh cannot morph: several pre-built meshes are switched by time (`PM_SET`, the `grip1..3` steps of `WV_SIGNS`). For continuous motion use the `serpent` rig: one mesh, bones from `aqBones(pose)`, and a vertex shader that pulls the skin back onto the hand's SDF. Interpolate the pose (`F`, `S`, `T`), not the mesh. The hand shape exists twice, in `aqSDF` (JS) and `palm`/`skinD` (GLSL): change both.
- The poses in `AQ_SEALS` were solved offline for contact and no interpenetration; hand-edited values will clip through the other hand.
- `makeHand` took 44 to 80 ms per mesh on a desktop **[measured]**. Build during idle time ([performance.md](performance.md#how-it-works)).

### Moving the target

A finisher never touches the body directly. It borrows control: `grip=hold('id')` in `start()` (or `struck()`), then calls it from `step()`. `endFinisher()` gives it back, and a released hold does nothing.

- Nudge: `tapHit(ang,y,dent,dir,push,{effect})`. Scored hit without the stock sound and VFX: `soloHit(...)`, same arguments.
- Hold still before a hit: `grip.still({swing:k,angle:k,spin:k,twist:k})` each frame, `k=Math.exp(-raw*5)`. Small drift: `grip.sway(top,foot)`.
- Lift and spin: `grip.raise(y,spin)`. Fold around the impact: `grip.bend(z)`.
- Launch: `grip.fly({p,R,k,far})` **every frame**; physics then stops posing the body.
- The camera's far plane is 30 units. Past about 22 units, pull the bag closer and shrink it by the same factor (`osPlace`, `spNear`). For short flights, `pmFly` skips this.

## Drawing

### Render order (`render()` in `src/engine/render.ts`)

```
sunburst background (skipped while `covers()` is true) → drawBack → [clear depth] → bag or shards+sand → impact stars → chain
→ drawMid → draw3D(o) → stance drawFx → stance hands (unless hands is false) → K.O. dust → drawFront
2D canvas on top: FX dots, words, K.O. → draw2D
```

Outside finishers and K.O. the sunburst is drawn late (`drawGym(true)`, at the far depth) so pixels hidden by the bag and hands are skipped. It must be painted before the first blended layer: `render()` calls `gymNow()` before the impact stars, smears, spells (`K.cast`, `busy()`) or else after the hands. If you add a blended pass there, call `gymNow()` first.

### GL state contract **[measured for every finisher]**

Leave each draw hook with: depth test on, blending off, texture unit 0 active, default framebuffer bound, full viewport. After `drawMid` the renderer restores `objP`; after `draw3D` it does **not**, so if you switch programs there, end with `gl.useProgram(objP.p)`.

- Blending is premultiplied everywhere: `gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)`. Shaders output `vec4(rgb*a, a)`; output `a` below the colour for glow. Set `blendFunc` every time you enable blending.
- **Light the target like the scene.** The lit shaders carry fixed gym lamps (front, upper left). A finisher with its own background returns `sun()`: `from` points from the target toward the brightest thing in the picture (negative z is behind, which gives a bright edge and a dark front), `c` its color, `air` the color of the surroundings (around .05 to .3), and `k` must follow the same fade in and out as the background, or the target jumps back to gym light. `skin` is how much bare hands follow (default .4, because `uGlow` already colors them; `inferno` uses .85). Add `lamp()` for a source that sits close to the target, such as an orb in a hand. `render()` passes it to `setSun()` in `src/engine/webgl.ts`; `k` 0 is pixel for pixel the gym. Check it on the bag and on the boss.
- Reset `o.uGlow` to zero at the end of `draw3D`, unless the stance's hands should keep the light (as `blaze` does on purpose).

### Building blocks

| Need | Use | Example |
|---|---|---|
| Full-screen pass | `overlay(()=>{gl.useProgram(p.p); set uniforms})` + `program(BG_VS, FS)` | `kiPass`, `hpPass`; one shader with a `uPass` switch for back/mid/front |
| Screen-space quad | `STAR_VS` (`uQ`) or `QUAD_VS` (oriented) | `osBall`, `wvQuad` |
| Many streaks, sparks, droplets, arcs | `osLines(()=>osSeg(a,b,w0,w1,color,alpha,core,soft))`, up to 3200 instanced strokes per call | `osGather`, `osBlast`, `osEmbers` |
| Ribbon trails | `pmRibs(()=>pmRibbon(points,width,alpha))` (green), `wvStrand` | `palms`, Wire |
| World point → GL pixels | `spPx(p)` returns `[x, y, pixels per unit]`, y up | All newer finishers |
| World point → CSS pixels | `project(p)`, y down; `pxPerUnit(z)` | 2D text and dots |
| Noise in GLSL | `NOISE` (`h1 h2 vn fb`); `OS_N3` (`n3`, `bil`) with the 3D noise texture on unit 4 | |
| Environment | Half-resolution target, then composite | `osTarget`+`osScene`, `spTarget`+`spSky` |
| Refraction, radial blur | Copy the frame with `osGrab()` (unit 6), redraw distorted. `osGrab([x,y,w,h])` copies only that box: never sample outside it, the rest is an old frame | `osBendAir` + `OS_POST`, `aqPost` |
| Liquid: jets, droplets, ropes | `aqTarget()` once per frame, then `aqFluid(()=>aqBlob(a,b,r0,r1,foam),alpha,light,z)`; blobs that touch merge | `aqStreams`, `aqSpray` |
| Water explosion, mist | `aqBurst(at,R,seconds,seed,{…})`; `aqPuffs(()=>aqPuff(p,r,alpha,white,seed))` | `drawFront`, `aqMist` in `src/finishers/serpent/serpent.ts` |
| Fire on arms, objects, debris | Each frame declare emitters: `iaSrc(a,b,r0,r1,strength,rise)` between two world points, `iaWrap(a,b,r0,r1,strength,turns,speed,to)` for flames coiling round a limb. One pass draws all of them (limits: 12 and 3), scissored to their box. Lower `rise` = taller tongues | `iaFlames`, `IA_FIRE` in `src/finishers/inferno/inferno.ts` |
| Fireball, rolling smoke | `IA_BLAST`: ridged noise makes the lobes; lobes cool to smoke first, the cracks stay red | `iaFire` |
| Flame shaped like an arrowhead | Pass base and tip from `spPx`. The outline is drawn in screen space, in units of its half-width, so it keeps its shape when the axis points away from the camera. `iaShaft` runs in `drawMid`, so the hands cover it. `iaRope` draws the thick flame band pulled out of it, in front of the hands | `iaShaft`, `IA_ARROW`, `iaRope` |
| Anime cut-in shot | A band with torn edges in `drawFront`: background pass, then flames, then a 3D figure drawn with its own matrix after `gl.clear(DEPTH_BUFFER_BIT)`, then a pass with the frame, embers and white flash. The figure is `keptMesh` parts baked from an SDF plus the finisher's own hand meshes, painted black with a rim light. `uCel` 1 on `IA_ARROW` and `IA_ROPE` turns the same flames into flat cel colours. While the shot covers the screen (`iaCovered`), skip the scene below | `iaTableau` in `src/finishers/inferno/tableau.ts`, `src/finishers/punch/punch.ts` |
| Put a full-screen layer at a depth | `aqLayer(z,fn)`: nearer objects hide it | `aqFluid`, `aqBurst` |
| Long body along a path | `adCurve(points).on(distance)`, spine table on unit 7 | `adPose`, `adDraw` |
| Impact star, dots, sand | `stars.push`, `FX.push`, `hurtSand` | `src/engine/fx.ts`, `src/finishers/spear.ts` |
| Light on skin | `o.uGlow` (position, strength), `o.uGlowC`. Negative red cools skin instead of whitening it (`TS_SKIN`, `PM_SKIN`) | |
| Darken hands for a night scene | `uDim` in `OBJ_FS`, 0 by default; **reset it to 0** after drawing | `draw3D` in `src/finishers/serpent/serpent.ts` |

Particles: compute position from `fin.t` and an index hash (`osHash`) instead of storing them. No arrays to clean up, and skip works.

### Texture units

| Unit | Content | Rule |
|---|---|---|
| 0, 1, 3 | Leather grain, photo decal, damage map | Bound once. **Never bind anything else here** |
| 2 | Impact star atlas, `palms` seal | Rebound before each use |
| 4 | 3D noise `SP.tex` | Call `spTarget()` first; it creates and binds it |
| 5 | Half-resolution scene (`SP.map`, `OSK.map` or `AQF.map`) | Rebound each frame |
| 6, 7 | Frame copy; forest image or dragon spine table | Rebound before use |
| 8 | Lac bird on the Guardian's drum (`birdOn`) | Bound each time its body is drawn |
| 9 to 12 | Pictures and noise of the Guardian's arena (`drawArena`) | Bound each time it is drawn |
| 13 to 15 | Free (WebGL2 guarantees at least 16) | |

### Accessibility

- `REDUCED` (system "reduce motion") must disable inverted flash frames, camera sway and radial blur. `purple`, `blaze`, `spear`, `palms` and `orbital` do this. Existing gap, do not copy: the ink frame of `punch` (`SP_FS`, first .10 s after contact) is not gated.
- `opts.shake` must gate every write to `game.quake`. All existing finishers do.

## Sound

Graph, `audioOn()` in `src/engine/audio.ts`:

```
tone(), burst() ─→ bus() ─→ cue gain | master
master → compressor → half → soft clip → output        master → hall (6%)
pre-rendered sounds → hits → half (bypasses the compressor)    + sends to room (short) or hall (long)
```

1. Guard with `if(live())`. With sound off, `ac` is `null` and `tone`/`burst` throw **[measured]**.
2. Route pre-rendered sounds to `hits` plus a reverb send. Copy `playTake` or `pmSlap`.
3. Everything that may be cut off must be stoppable: wrap live synthesis in `cueSound(fn)` and keep the result in a `cues` array; it returns `{fade(seconds)}`.
4. Argument order differs: `burst(type,f0,f1,q,volume,attack,decay,pan,delay)` but `tone(type,f0,f1,attack,volume,decay)`.
5. Call the sound from the same event that changes the picture, and put the transient in the **first sample** of the buffer (see the header of `src/finishers/orbital/sound.ts`).

### Two approaches

| | Live synthesis | Pre-rendered buffers |
|---|---|---|
| How | `tone`/`burst` inside `cueSound` | `x:build` in `bakes.ts`, `build(k)` returns `Float32Array`s + `laterSounds(id,['x:name'])` + `takes('x:name')` |
| Used by | `kame`, `purple`, `blaze`, `spear`, accents in `palms` | `orbital`, `palms` seal and slaps, `punch` launch, weaving, K.O. slam |
| Prefer for | Small accents, quick work | **Any main or layered sound**: filters, stereo, Doppler, exact sync |

Building blocks: `noiseArr`, `filt`, `filtBy` (moving filter), `boom`, `decay`, `pitch`, `mixIn`, `finish`, `wsAir`, `wsMix`, `hump`, `swell`, `flutter`, `bubbles` (water), `crackle` (embers), `gust`, `osPing`, `osWave`. Water sounds already exist as `water0..2` in `WS_MAKE`.

Registration, from `src/finishers/orbital/sound.ts`:

```js
// src/engine/bakes.ts:  orb:osPair,   'orb:charge' → osPair('charge') → [left, right], in a worker
EARS.orb=k=>[k];                                                 // stereo pair; the function gives the arguments for osPair
laterSounds('orbital',['charge','hit','fly','boom'].map(k=>'orb:'+k),10); // played as 'orb:charge0' and 'orb:charge1'
```

- `takes()` builds the sound **synchronously** if the job queue has not reached it. One `orbital` channel took 56 ms **[measured]**, so always queue ahead.
- If left and right share layers, build both in one bake that returns `[left,right]` and register the kit in `EARS`. Repeat a name in `laterSounds` to get several takes.
- Long clips need no slicing, they are built in a worker. Sounds tied to a dense run of beats must scale with the gap between beats (`gap` in `aqMake`), otherwise tails pile up.
- `osPlay(k,at,K,id)` plays any clip set that has `LEN`, `GAIN` and `HALL` (`AQ_SND`).
- Stereo is two mono buffers panned left and right (`osPlay`) or one array holding both halves (`spLaunch`, `pmAwake`).
- `fin.t` can fall behind audio on slow frames, because `raw` is capped at .05. Long charge sounds should resync: `osPlay` returns `lag(fin.t)`, and `orbital` restarts the clip when it drifts more than .07 s.
- Derive sound from the same tables as the picture: `osTurn`, `OS.PULSE` and `OS.GRIND` feed both.
- Voices are 4-bit ADPCM in `src/data/`, decoded with `unpack` (and `up2x` for 22 kHz files), then `toBuf`. AAC/MP3 is avoided on purpose; the reason is in the comment above `STEP`.
- Haptics (`src/ui/device.ts`, all obey the vibration setting): `vibrate(pattern)` on the phone; `rumble(level,ms)` on a controller, level 1 a hit, 2 a parry, 3 a perfect parry or getting hit, 4 posture break, 5 finisher; `buzz(level,...pattern)` both. `quake()` already rumbles the controller, so a finisher only needs `vibrate`.

## Camera

World units: the bag hangs at the origin, radius `BR` .42, height `BH` 2.5, front surface at z = +.42. The camera sits at `[0,0,5]` looking down -z. y is up. `surface(ang,y)` gives a point on the bag; `ang` 0 faces the player.

- The view is **always first person**. No finisher orbits, leaves the player's head, or shows the player's body. The only cut-ins are the two full-screen shots of `punch` and the archer silhouette of `inferno`, both drawn over the scene in a torn-paper band. Add one only when the user asks for it.
- `view.cam`, `view.roll` and `view.pitch` are rebuilt every frame. In `cam()` **add** offsets; nothing accumulates.
- `view.pitch` > 0 looks down. `view.cam[2]` smaller means closer to the bag.
- For kicks use the shared springs, not `cam()`: `game.kzTo` (target push, negative = toward the bag), `game.kv` (impulse), `game.quake`, `quake(v,px)` (also shakes the HUD), `game.flash`. All but the flash are ignored when `opts.shake` is off.
- If the camera moves, hands must be placed relative to it (`pmCam` + `pmPoseAt`), or they drift out of view.

A background with parallax or a horizon must use the live camera: pass `view.axes`, `view.tan*view.aR`, `view.tan/view.k` and `1-view.k` (`osEye`, `spSky`). `view.k` and `view.inset` shift the image up when a panel covers the bottom (the tutorial card, Settings on an upright phone); touch buttons never do. What each finisher does with the camera is in [finishers.md](../skills/finishers.md).

## Pitfalls

| Mistake | Result |
|---|---|
| `tone`/`burst` without `live()` | `TypeError` when sound is off **[measured]** |
| Binding a texture to unit 0, 1 or 3 | Bag loses its grain, photo or damage |
| Leaving blending on or a framebuffer bound | Later passes and the next frame break |
| Bag farther than 30 units | Clipped. Scale it as in `osPlace` |
| A colour channel of exactly `1.` in shader constants used with `mix()` | On Metal one shader lost its blue channel; `OS_FX` uses .97 to .99 instead (see its comment) |
| Subject placed behind the bag | In portrait the bag covers about 40% of the width. Put the subject above the bag and pull the camera back (`aqPull`) |
| Fixed x positions for hands | Off screen on portrait phones. Use `hw`/`hh` |
| Building meshes or sounds on the first frame | Visible hitch. Queue with `later` and call the builder in `start()` as fallback |

Known limits: `makeHand` meshes cannot morph (change pose by building a few in-between meshes and swapping them while the hand moves: `iaHandR`, `pmHands`). The bag's damage map is 1024x1024 and shared by all stances.
