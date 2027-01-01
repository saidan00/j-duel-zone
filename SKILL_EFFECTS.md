# What every skill does to its target

For whoever builds the next boss or target. It says what arrives, when, and what sells each move, so the finishers' code does not have to be read. If this and the code disagree, the code is right.

## The contract

1. A hit is `strike(hit)`: `resolve` computes, then `take(e)` gets force, spot, effect and mark, in the same frame.
2. `react(e)` follows `take`, but not while `game.busy`. The whole finisher, lead punches included, is busy, so react from `take` there.
3. `tap:true` is one jolt of a series: it scores nothing. `push:0` means no force and no dent: the finisher uses `crush()` instead.
4. `hold(name)` lends the body: `still`, `sway`, `raise`, `bend`, `smooth`, `fly`, `wound`, `shards`, `release`. `none`, `rush`, `kame` and `purple` never take it.
5. `draw(F)` gets the finisher as `F`. The target reads `F.crush()` (squeeze) and `F.lamp()` (colored lamp). `F.sun()` reaches every shader by itself. `F.lit()` is light from below.
6. `shatter()` breaks it, `slump()` is called instead for a piercing kill (it returns how much lower the K.O. text must sit), then `leave()` and `renew()`. `renew` must end with `game.busy=false`.
7. `fin.t` is real seconds. Body physics and layers run on scene time, which slow motion and hit-stop slow down.
8. Pressing the button again skips ahead: hits and calls in between may never arrive. No reaction may depend on having seen them.
9. Finishers aim with `surface(ang,y)` and `target.body`, often every frame. Moving the torso moves the hands and effects with it.
10. Finishers and stances never know who is in front. React to `effect`, `push`, `spot`, `dir` and the hold calls, never to a name.

Fields of a hit: `spot` is `{ang, y}` (angle 0 faces the player, `y` from mid body), `dir` is the force direction (x right, y up, z toward the player), `dent` is depth, `push` is force, `side` is -1 left hand or 1 right hand (absent for energy).

### The hold on a posed body

The bag turns these calls into pendulum physics. A posed body only gets what its own code does with them: on the wooden boss the pendulum's angles and twist never show, `victim.ts` answers each call instead.

| Call | Bag | A body with a pose should |
|---|---|---|
| `still({swing,angle,spin,twist})` every frame, factors below 1 | damps the swing | settle, drop old jolts, stand firm |
| `sway(top, foot)` | small swing | lean or shudder with it |
| `raise(y, spin)` | lifts and spins | leave the floor, limbs trailing, turn around the vertical axis |
| `bend(z)`, `bend(null, v)` | folds around the hit | fold at the hit: torso over it, head and arms after |
| `smooth()` | removes all dents | remove its own dents |
| `fly({p,R,k,far}, flat)` every frame | leaves the chain | follow `p` and `R` exactly (`R` already includes the distance shrink) |
| `wound({glow, leak})` | glow and sand at the hole | glow at the hole mouth, leak something |
| `shards(k)` just before `defeat` | fragment size | use the same scale for its pieces |

## How a kill ends

`defeat()` calls `shatter()` (or `slump()` with `pierce`). Seconds after it, each plus the finisher's `late`:

| Second | What |
|---|---|
| 0 | break; slow motion (not for `pierce`) |
| .88 | K.O. text |
| 1.82 | `leave()`: what is left is pulled up |
| 2.42 | `renew()`: the next one drops in |

A `pierce` kill has `late` .52, puts the text low so the hole stays visible, and leaves the body whole. A body that is flying when `defeat` runs (`body.flying`) must break where it is.

## Overview

Lead: stance punches thrown before `fin.t=0` (ordinary hits, about .1 s apart).

| Finisher (id) | Lead | What happens to the target | Channels | Ends |
|---|---|---|---|---|
| Straight Punch (`none`) | 10 | one wound-up punch | one blow | shatters in place |
| Punch Seriously (`punch`) | 10 | cut-in, one punch, launched into the sky | one blow, bend, fly | shatters far away |
| Hyperblast (`kame`) | 10 | beam pours into the chest | taps, one blow | shatters in place |
| Godspeed Barrage (`rush`) | 4 | dozens of fists, then one punch | many blows, one blow | shatters in place |
| Hollow Purple (`purple`) | 10 | an orb swallows it | taps, one blow | shatters in place |
| Blazing Cyclone (`blaze`) | 10 | swept up and spun in fire | blow, raise, taps | shatters in the air |
| Thunder Spear (`spear`) | 10 | hand runs it through and pulls out | pierce, hole, taps | stays whole with a hole |
| Sixty-Four Strikes (`palms`) | 0 | 63 palm strikes, a 64th, launched | many blows, bend, fly | shatters far away |
| Orbital Energy Sphere (`orbital`) | 10 | sphere grinds in, then launches it | crush, fly | shatters very far away |
| Aqua Serpent (`serpent`) | 0 | water dragon rams it away | crush, fly | vanishes far away |
| Infernal Arrow (`inferno`) | 10 | fire arrow, explosion | one blow | shatters in place |

## The finishers

Times are seconds of `fin.t` unless said otherwise. "Visible" notes come from looking at the screen in landscape.

### Straight Punch (`none`)

- 0: the final punch winds up in slow motion; the finisher ends at once and holds nothing.
- The punch lands about .3 s later: `straight`, blunt, `final`, dent .19, middle of the chest (angle 0, y .30). `knockOut` follows in the same frame.

React: one huge blunt blow. Almost all of the reaction is the breaking itself.

### Punch Seriously (`punch`)

| Time | What |
|---|---|
| 0 | final punch held in its wind-up |
| 0 to cut | eyes, then a fist rushing at the lens. The eye shot lasts 3.0 with the voice line, 2.3 with text only, .64 with no line; the fist shot .80 |
| contact | right after the cut (about 3.2 with text only): final punch calls `struck()`, `hold`, `bend(-.30)` |
| contact + .23 | `fly` every frame: straight away and slightly up, spinning backward fast, shrinking with distance |
| contact + 1.60 | `shards`, then `defeat({late:.55})` |
| contact + 4.40 | finisher ends |

Light: `sun` (sky).

React: the frozen .23 s sells it. Fold around the fist: torso over, head snaps forward, both arms thrown out. In flight the arms and legs trail toward the player. Visible: nothing during the cut-in, so do nothing there. After launch the body is soon a few pixels: only its silhouette matters.

### Hyperblast (`kame`)

| Time | What |
|---|---|
| 0 to 1.72 | gathering beside the hip; no hits |
| 1.72 | beam fires |
| 1.77 to 2.52 | taps every .055: burn, around (0, .20), dent .13, push .16, driving back |
| 2.52 | final hit: burn at (0, .20), push 2.2. Shatters |
| 2.88 | finisher ends |

Light: `sun` and `lamp`, blue, from the ball. No hold.

React: sustained pressure, not separate blows. Lean back and stay there, shake fast, head thrown back, forearms crossing against the beam, feet giving ground. Visible: the hands and beam cover chest and belly; head, shoulders, arms and lower body show the reaction.

### Godspeed Barrage (`rush`)

- 0 to 1.55: fists arrive at random spots (angle ±.95, y -.72 to .80), 20 to 46 a second, about 50 in all. Each is blunt, scored, with `side`, dent .10, push .13, back and inward from the side it came from.
- After the last: finisher ends and the final punch lands, as in `none`.
- No hold, no light.

React: one small jolt per hit, on the side it lands. Head left and right, shoulders one after the other, armor plates rattling, a slow lean back that builds. Cap the total so 50 hits never fling a limb. Visible: fists and arms cover the middle; head, shoulders and hips read best.

### Hollow Purple (`purple`)

| Time | What |
|---|---|
| 0 to 3.12 | two orbs, merged at 1.48, purple at 2.08, resting on the palm in front of the chest |
| 3.12 | flick |
| 3.24 to 3.90 | taps every .06: crush, around the middle, dent .12, push .15 |
| 3.90 | final hit: crush at (0, .05). Shatters |
| 4.32 | finisher ends |

Light: `sun` and `lamp`, blue and red, then purple. No hold.

React: before 3.12 the body may flinch from the light or brace (nothing is sent; only `lamp` shows it). Visible: from about 3.3 the orb covers the whole target, and it still does when it shatters. Spend nothing there.

### Blazing Cyclone (`blaze`)

| Time | What |
|---|---|
| 0 | `hold` |
| .47 | uppercut: burn at (0, -.66), dent .19, push 1.5, mostly upward. Hit-stop |
| .47 to 1.95 | every frame `raise(y, 15)`, y from .10 to .72 (top at 1.71), and `still({swing:.90})` |
| .78 to 1.71 | taps every .11: burn, random spot (angle ±.4, y ±.5), push .12 |
| 1.95 | final hit: burn at (0, .20). Shatters where it was lifted |
| 2.40 | finisher ends |

Light: `sun` red, `lamp` on the burning glove.

React: the low hit folds the hips and throws head and arms down, then the whole body leaves the floor. Spinning: arms flung out, skirt and shoulder armor spread, legs trailing. A scorch or ember glow that grows. Visible: flame bands and the right glove cover much of the middle; the outline (arms, horns, skirt) carries the spin.

### Thunder Spear (`spear`)

| Time | What |
|---|---|
| 0 to 1.64 | `still` on swing, angle, spin and twist: it settles |
| 1.64 | pierce at (0, .20), dent .11, push .42, straight back, with `mark:{kind:'hole', r:.25, dir:[0,0,-1]}`. Hit-stop |
| 1.64 to 3.41 | `wound({glow:1.4})` every frame |
| 1.64 to 3.66 | `still` on swing and spin only |
| 1.64 to 2.42 | shock taps every .07 at the hole: push .10, sideways jerks |
| 2.42 | `wound({leak:3.84})`, the hand starts pulling out in jerks |
| 2.42 to 3.66 | shock taps every .11: push .09, toward the player |
| 3.66 | `defeat({pierce:true})`: `slump()`, no shatter |
| 4.02 | finisher ends |

Light: `sun` and `lamp`, electric blue.

React: must not move while the hand is inside (1.64 to about 3.5). The drawn hand runs on a fixed line through the hole: **do not turn, bow or shift the torso off that axis**, or the arm cuts through the armor. Sell the shock with what is off the axis: head thrown back then twitching, fingers and arms stiff and trembling, shoulder armor chattering, sparks at the hole rim. The few small taps toward the player may drag it forward a little, along the axis only. After the hand leaves: the core goes dark, head drops, arms hang, body sinks, the hole stays visible. Visible: the hand and sleeve cover the lower middle; the hole is only fully seen after the pull.

### Sixty-Four Strikes (`palms`)

| Time | What |
|---|---|
| 0 | `hold` |
| 1.18 to 5.03 | 63 hits, hands alternating, gaps shrinking from about .15 to .02. Blunt, scored, with `side`. Palm: dent .085 to .125. Finger: .045 to .065. Push falls from .37 to .17 (palm) and .24 to .11 (finger); strikes 2, 4, 8, 16 and 32 hit 1.5 times harder |
| until 5.74 | `still`: swing and spin, then angle too after 5.03 |
| 5.03 to 5.65 | energy drawn back into the right palm |
| 5.74 | 64th: blunt at (0, .10), dent .19, push 1.2, straight back, `bend(-.26)`. Hit-stop |
| 5.87 | `bend(null,-3)`, then `fly` every frame: up and far back, tumbling |
| 6.79 | `defeat()` in mid air |
| 7.84 | finisher ends |

Light: `sun` green from the floor, `lit` green.

React: the flurry is a build-up. Every hit jolts its own spot and side; the jolts must stay readable at 40 a second, so add a growing stagger: guard breaking open, head lolling, dents or cracks collecting. At 5.03 to 5.74, hang there, dazed. The 64th is the payoff: deep fold, limbs flung forward, then the tumble. Visible: hands and text cover the sides and middle; the head shows above.

### Orbital Energy Sphere (`orbital`)

| Time | What |
|---|---|
| 0 to 2.95 | `hold`, `still` on everything; late in the charge, `sway` from the sucking wind (not with reduced motion) |
| 2.95 | one hit: crush at (0, .12), dent 0, push 0; then `smooth()` |
| 2.95 to 5.49 | `crush()`: a deep round cave-in at the hit, folding, ripples, then twist. Grinding beats at +.30, +.56, +.78, +.95, +1.07 after contact |
| 2.95 to 4.10 | `fly` every frame (`flat`): pinned on the sphere, pushed back from .13 to .63, trembling |
| 4.10 | launched away, spinning, stretched along the flight |
| 5.49 | `shards`, `defeat({late:.60})` |
| 8.54 | finisher ends |

Light: `sun` forest daylight, `lamp` blue. Bag only: its own chain, no sand.

React: the crush is the move. All of it comes from `crush()`: **a target that ignores `crush()` does nothing at all** here, since push and dent are 0. A body with a head and arms adds: torso folding over the sphere, head down, arms and legs drawn toward the hit, then whipped out at 4.10. Visible: sphere, rings and hand cover the chest center; head, arms and lower body show. After about 4.4 the body is a dot.

### Aqua Serpent (`serpent`)

| Time | What |
|---|---|
| 0 to 3.49 | thirty hand seals |
| 3.49 to 11.08 | water gathers, dives (5.84), the dragon rises (6.18), roars, passes overhead (9.32), returns (10.20). `still` throughout, a slow `sway`, no hits |
| 11.08 | one hit: crush at (0, .12), dent 0, push 0; `smooth()` |
| 11.08 to 11.68 | `crush()`, fading; `fly` every frame: short shove, then away, tumbling |
| 11.70 | shrunk to nothing: `shards(.0001)`, `defeat({late:.70})` |
| 14.96 | finisher ends |

Light: `sun` moonlight, `lamp` water blue. The lake covers the gym.

React: the long build-up is the only readable part: the body may look up, turn its head after the dragon, brace as it returns. Visible: the camera stands back while the dragon is up, so the target is small, and the dragon passes in front of it. From 11.08 water hides almost everything: give the impact only the cheap `crush()` and nothing more.

### Infernal Arrow (`inferno`)

| Time | What |
|---|---|
| 0 to 4.83 | `hold`, `still` on everything; fire gathers on the hands |
| 3.25 to 4.15 | a silhouette cut-in covers the whole screen |
| 4.37 | arrow released |
| 4.83 | burn at (0, .22), dent .19, push 2.2, and `defeat({late:2.15})` in the same step |
| 9.54 | finisher ends |

Light: `sun` and `lamp` orange; only the fire lights the scene.

React: the body breaks on the hit, so there is no hit reaction to show, only the pieces. Before it, a body may brace or recoil from the fire between 4.15 and 4.83 (no call announces it). Visible: a flash and a fireball cover the target from 4.83.

## The stances' moves

Every stance hit is one scored `take` with `side`, and `react` when not busy. `push` comes from hand speed and the body's own motion. The last punch of any finisher is a Boxing `straight`.

| Move | Effect, type | Mark | How a target should react |
|---|---|---|---|
| Boxing `straight` | blunt, fast | none | head and chest back |
| Boxing `hook` | blunt, heavy | none | twist hard away from the hand, head turns |
| Boxing `upper` | blunt, heavy | none | chin up, lifted a little |
| Boxing `body` | blunt, fast | none | fold over the hit, head down |
| Bare Knuckle | same four moves | none | same |
| Wind (`wind`) | slash, fast | `slash`: three cuts | small turn, chips off |
| Water (`water`) | slash, fast, spins more | `blade`: one wet cut | twist along the blade, drips |
| Fire (`fire`) | burn, heavy | `burn`: scorch, embers | knocked back and up, embers |
| Wire (`wire`) | crush, heavy, pulls | `coil`: three rings | yanked toward the player, arms pinned |

## Defaults by `effect` for a new target

| Effect | Used by | Default reaction |
|---|---|---|
| `blunt` | punches, rush, palms | move away along `dir` at `spot`; twist by `side`; dent. Also the fallback |
| `slash` | Wind, Water | less travel, more twist; cut mark; chips |
| `pierce` | Thunder Spear | hole along `mark.dir`, hold the axis still, stiffen |
| `burn` | Fire, kame, blaze, inferno | recoil, embers, scorch or glow; no dent needed |
| `freeze` | no move yet | stiffen, slow the springs, frost |
| `shock` | spear taps | fast small jitter, no travel, sparks |
| `crush` | Wire, purple, orbital, serpent | cave in or squeeze around `spot`; follow `crush()` when present; `push` may be 0 |

## Building a new boss or target

Section 13b of [AI_IMPLEMENTATION_GUIDE.md](AI_IMPLEMENTATION_GUIDE.md) has the file template. The interface is [src/target/target.ts](src/target/target.ts). In this order:

1. `body`, `surface`, `pose`: where it is. A shape that hangs like the bag spreads `pendulum`. Keep the chest near where the bag is: Infernal Arrow aims at a fixed point, (0, .22) at the bag's front.
2. `resolve`, `draw`, `heat`: it can be punched and seen. `draw(F)` reads `F.crush()`, `F.lamp()` and `F.lit()`.
3. `react`: by `effect`, outside finishers.
4. `take` while `game.busy`: jolts for every finisher hit.
5. `hold`: start from `holdBag` and add to its calls, as the wooden boss does in [victim.ts](src/bosses/wooden/hurt/victim.ts). Every call must stop working after `release`.
6. `shatter`, `slump`, `leave`, `renew`: both kills, then a clean new one. `renew` clears every hole, dent and pose.

### What to reuse

| File | For |
|---|---|
| [src/bosses/shared/crush.ts](src/bosses/shared/crush.ts) | vertex shader code for a body of rigid blocks: with the finisher's `crush()` numbers the chest caves in and buckles, winds around the hit (`uSw`), and head and hips tip as solid pieces |
| [src/bosses/shared/hole.ts](src/bosses/shared/hole.ts) | fragment shader code that cuts a hole through a torso, burns its rim and shades its splintered wall; `holeMesh(sdf, hole)` builds the wall from the torso's distance function. `holeWall` guesses where the skins are from the wooden boss's shape: give another torso its own numbers |
| [src/bosses/shared/recoil.ts](src/bosses/shared/recoil.ts) | pure math: a hit (point, direction, push) becomes velocity for the pose springs, with a cap, and a pain level that fades in half a second |

The wooden boss splits a finisher's damage into four layers in `src/bosses/wooden/hurt/`. Each hears hits, runs every frame and may ask for a pose; if several do, the first of pierce, fling, crush, recoil wins.

| Layer | Purpose |
|---|---|
| `recoil.ts` | every hit jolts the body where it lands; `still` and `sway`. While hits keep coming it reels. Silent once the body is run through |
| `pierce.ts` | the hole, the core going out, the body slumping; `wound` and `slump`. The torso stays on the axis while the hand is inside |
| `crush.ts` | squeezed by `crush()`, folded by `bend`; stays doubled over in flight |
| `fling.ts` | swept up, whirled or thrown, limbs trailing; `raise` and `fly` |

### Testing

Build the test bundle, then run [tests/targets.mjs](tests/targets.mjs):

```
npx vite build --mode test --outDir tests/.out/build --emptyOutDir --logLevel error
node tests/targets.mjs
```

It plays every finisher and stance move against a dummy that stands off-center, and every finisher against the wooden boss. Add a new boss to it. It checks that moves end and hits arrive, not that the reaction looks right: look at screenshots at the times in the tables above.
