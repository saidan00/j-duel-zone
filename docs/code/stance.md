# Code of a stance

**Read when:** you add or change a stance, a punch or a spell.
**Before:** [core.md](core.md). **With:** [effects.md](effects.md), and what each move does in [stances.md](../skills/stances.md).
**Code:** `src/stances/`, fields documented in the header of `src/stances/stance.ts`.

A stance maps the 4 fixed move slots to moves (`KINDS`) and draws the player's hands. Buttons belong to the slots, so switching stance never rebinds anything. There is one button per move: `nextHand()` picks the hand (`src/stances/turn.ts`), so every move must work with both.

| Stance | File | Pattern |
|---|---|---|
| `boxing` | `src/stances/boxing.ts` | Contact punches, glove mesh. Registered first, so it is the default |
| `knuckle` | `src/stances/knuckle.ts` | `{...STANCES.boxing, …}`: Boxing's moves with other hands. **Best start for a contact stance** |
| `weaving` | `src/stances/weaving/weaving.ts` | Projectiles: `cast` → `release` → own `step()` → `strike({...moveHit(c,w,f),side,mark})`. **Best start for a ranged stance** |

| Path | Role |
|---|---|
| `src/stances/turn.ts` | Pure, unit tested: which hand throws the next punch (`takeHand`, with random runs for the two touch buttons) and which move of a shared button comes now (`takeMove`) |
| `src/stances/beat.ts` | Pure, unit tested: when the next punch may start in a fight ([why](../rules/combat.md#the-rhythm-of-punches)). Used by `press()` and `punchAt()` in `src/scenes/game.ts` |
| `src/stances/barehand.ts` | Bare-hand rig: `makeHand`, `drawHand`, `bakedHand`, `bareArm` |
| `src/stances/bare-fist.ts` | The bare fist (`bareFist`, `wvFist`, `wvArm`, `wvReach`, `wvSmear`), shared by Bare Knuckle, Spirit Weaving and the duel |
| `src/stances/hands.ts` | Hand state machine, `throwPunch`, `land` |
| `src/stances/stance.ts` | `addStance`, `KINDS`, `STANCES`, switching. **Header comment documents the stance and move fields** |
| `src/stances/boxing.ts`, `src/stances/knuckle.ts`, `src/stances/weaving/weaving.ts` | The three stances |
| `src/stances/bring.ts` | Pure, unit tested: the one or two stances taken into a duel. Cleans what the save says, fills the slots. A card with `look` in `catalog.ts` (Bare Knuckle) is another look of a stance, not a stance of its own |

## Stance fields

| Field | Required | Used by |
|---|---|---|
| `id`, `name`, `icon` | yes | Menu, Guide. `icon` is a 24x24 SVG path, `name` is English |
| `kinds` | yes | Merged into the global `KINDS`. Names are global: a clash overwrites the other stance's move |
| `moves` | yes, **all 4 slots** | `{straight:['straight','Straight'],…}` for `straight hook upper body`: `[kind, name]` |
| `aim(ang,y)` | yes | Direct clicks on the bag; returns `{kind,ang}`. Also called by the Guide |
| `lead` | yes | 10 kinds, played before a finisher with the last `f.lead` of them |
| `idle(h,t)` | yes | Rest pose `{pos,f,u}`; also the target when a finisher ends |
| `fist(o,h,at)`, `arm(o,h)` | yes | Used by `rush` and by smear trails, so every stance needs them |
| `draw(o,h,ball)` | yes | Draws one arm and hand, including `h.smear` |
| `label(a)` | no | Slot name on buttons and in the key list, when it must be translated (Boxing). Without it: the name from `moves` |
| `step(dt,raw)`, `drawFx()`, `busy()` | no | Own effects. `busy()` is mandatory if either of the others exists |
| `progs` | if it has own shaders | Switching to the stance is refused with a toast until they are compiled |
| `warm()` | no | Dry run while idle; returns a function that cleans up |

## Move (`kinds`) fields

| Field | Meaning |
|---|---|
| `glyph` | SVG path on the button. Required |
| `out`, `back` | Seconds (game time) to extend and return |
| `V` | Hand speed; sets the impulse in `weigh()` (the target knows its own momentum) |
| `ang`, `y` | Default contact point on the bag |
| `tone` | Pitch of the swing sound |
| `contact(s)`, `path(s,a,b,power)` | Contact punches: hand direction at impact, two Bézier control points |
| `cast(h,p,idle)`, `release(h,c)`, `recoil(s)` | Ranged moves instead of `contact`/`path` |
| `go(h,power)`, `hit(p,pan)` | Own sounds. **`hit` is required unless the kind name exists in `MIXES`** |
| `rage`, `twist`, `pull`, `often` | Rage multiplier, spin, pull toward the player, fewer hit words |
| `tint`, `dot`, `fill` | Impact star, particle and word colours |
| `mark` | Weaving only: read by `wvHit()`, sent as `mark` on the hit. Contact punches ignore it |

`type:'heavy'` makes a move heavy, without it the move is quick. `effect` is how the target reacts, `four:true` on the stance keeps four attack buttons by touch.

## Switching

- Startup: `src/ui/input.ts` sets `stance=STANCES[opts.stance]||stance`.
- Two saved choices: `opts.stance` is the one held in training, `opts.bring` the one or two taken into a duel (first one in hand at the start and after every retry). In a duel `brought.ids` limits `nextStance()` and the corner menu to those, hides the button when there is only one, and nothing is saved to `opts.stance`. It is `null` everywhere else. `startFight()` waits until the stances brought are loaded.
- `pickStance(id)` or `nextStance()` saves `opts.stance`, sets `swap.to`, and both hands go to phase `swap`. Refused with a toast while `game.busy`.
- `stepSwap()`: after `SWAP_DOWN` (.14 s) with the hands off screen, `stance` changes and buttons redraw; hands rise over `SWAP_UP` (.24 s). Punches and finishers are ignored during the swap down.
- **There is no enter/exit hook.** Effects of the old stance keep running through its `step()`/`drawFx()` while `busy()` is true. Make effects finish on their own.
- Bag marks are not tied to the stance. They last until `hurtClear()` when the bag breaks.

## Adding a stance

1. Contact stance: spread `STANCES.boxing`, as `src/stances/knuckle.ts` does (the card then keeps its own id; `name` and `icon` live only in the catalog). Ranged stance: follow `src/stances/weaving/weaving.ts`.
2. Add a line to `src/stances/catalog.ts` with `id`, `name`, `icon` (24x24 path) and `load: () => import('./demo.ts')`, then create `src/stances/<id>.ts`. Boxing stays first and stays in the core: it is what the player holds until the chosen stance has loaded.
3. Give every new move a unique `kinds` name, a `glyph`, and a `hit()` sound (or a `MIXES` entry).
4. In `src/core/lang.ts`, for **both** `vi` and `en`: add `pow.<kind>` with **exactly three** different words, and `stanceAbout.<id>`.
5. Fill all 4 `moves` slots, and make `aim()` return only kinds that appear in `moves`.
6. Describe it in [stances.md](../skills/stances.md), add one line to the stance list in `README.md`, run `npm run check`, build, and validate with the [checklist](#checklist) and [testing.md](testing.md) (add the id to the stance list in `tests/scenes.mjs`). Run at least `rush`, `punch` and `blaze`: they use the stance's own hands.

Not needed: menu entry, key bindings, buttons, Guide page. They read `STANCE_LIST`.

Working template, built and played on 2027-01-01. It reuses Boxing's moves and adds one. It is `src/stances/demo.ts`:

```js
// @ts-nocheck
import {add} from '../core/math.ts';
import {hitSound} from '../engine/audio.ts';
import {FIST_WRIST_R,drawHand} from './barehand.ts';
import {bareFist,wvArm,wvFist,wvReach,wvSmear} from './bare-fist.ts';
import {STANCES,addStance} from './stance.ts';
/* ───── Demo Stance: Boxing's punches with bare fists, plus one new move, Palm ───── */
addStance({...STANCES.boxing,id:'demo',
  kinds:{ // only NEW kinds: Boxing's are already in KINDS
    palm:{out:.12,back:.24,V:4.0,ang:.10,y:.10,tone:.9,rage:1.1,glyph:'M12 20V6M7 11l5-5 5 5',
      contact:s=>({f:[-s*.20,.30,-.93],u:[s*.18,.90,.38]}),path:(s,a,b,power)=>[add(a,[s*.05,.02,.22*power]),add(b,[s*.08,-.12,.9])],
      hit(p,pan){hitSound('body',p,pan)}} // borrow Boxing's body-punch sound
  },
  moves:{...STANCES.boxing.moves,body:['palm','Palm']},
  label:null, // Boxing translates its slot names; null uses the names in moves
  aim:(ang,y)=>Math.abs(ang)>.85?{kind:'hook',ang:Math.sign(ang)*1.08}:{kind:y<-.45?'palm':'straight',ang},
  fist(o,h,at){drawHand(o,bareFist(),wvFist(h,at))},arm:(o,h)=>wvReach(o,h),
  draw(o,h,ball){wvArm(o,h,wvFist(h),1,FIST_WRIST_R);this.fist(o,h);wvSmear(o,h,this)}
});
```

A new persistent bag mark needs three edits: an id in `MARK`, a branch in the `hurtP` shader (both in `src/target/damage.ts`), and, if it needs a new look, `BAG_FS` in `src/engine/webgl.ts`.

## Bare hands

One builder serves every stance and finisher: `makeHand` in `src/stances/barehand.ts` shapes the hand, `bareArm` adds a muscled forearm and sleeve (`CUFF`: how far the sleeve reaches). `PALM`, `WRIST_R` and `armShape` change the bulk **everywhere**. The fist and the Thunder Spear hand are baked meshes: edit the shape in `tools/hands.mjs`, run it, then build. Skin light is `skin` in `src/engine/webgl.ts`; the guard of Bare Knuckle is `KN_IDLE`.

## Pitfalls

| Mistake | Result |
|---|---|
| New kind without `LANG.*.pow.<kind>` | `TypeError` in `spawnFx` on hit **[measured]** |
| `pow` words all identical | Endless loop: `spawnFx` retries until the word differs from the last one |
| New kind without `hit()` and not in `MIXES` | `TypeError` in `makeMix` with sound on **[measured]** |
| `moves` missing a slot | Key list and Guide throw **[measured for the key list]** |

A stance has no enter or exit hook.

## Checklist

- [ ] The `stance-<id>` scene passes (every move, both hands). All 4 slots by key, button and click zone, with both hands; combos queue; no console errors with hit words on.
- [ ] Switching in, out and quickly back; refused during a finisher.
- [ ] Guide dialog and key list open in both languages.
- [ ] `rush`, `punch` and `blaze` look right with its hands.
