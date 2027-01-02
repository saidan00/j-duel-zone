# Code of a finisher

**Read when:** you add or change a finisher.
**Before:** [core.md](core.md), [performance.md](performance.md) before choosing the look. **With:** [effects.md](effects.md), and the entry of the move in [finishers.md](../skills/finishers.md).
**Code:** `src/finishers/`, hooks documented in the header of `src/finishers/finisher.ts`.

## From the button to the next bag

```
finisher button/key → press(id) → unleash(slot)          scenes/game.ts      needs rage 100, not busy, no stance swap
  game.busy = true; stance.lead punches queued on game.script, one every .1 s
  → startFinisher(f)                                     finishers/finisher.ts (.1*n + .12 s after the press)
     fin.cur=f, fin.t=0, body.cut if hud:false, f.start()
     (unleash() first refuses, with a toast and without spending rage, if the finisher is not isReady())
  → every frame: f.step(raw), f.cam(), draw hooks
  → impact: finalHit() | finalPunch() | soloHit() then defeat()
  → defeat() → knockOut(): target.shatter(), rage reset, koEnd() schedules K.O and the new bag
  → f.step() calls freeHands() + endFinisher()           finisher is over, the K.O. sequence continues
  → stepLift(): new bag lands → game.busy = false        ONLY place that unlocks the game
```

Schedule set by `defeat()` → `koEnd(late)`, in real seconds after `defeat()`; add `late` to each:

| Second | What happens |
|---|---|
| 0 | `ko.on=true`, `game.slow=.5`, blast sound (unless `mute`), camera kick |
| .66 | `game.slow=1` |
| .80 / .88 / 1.00 | K.O. slam sound / text appears / shake and flash |
| 1.82 | `target.leave()`: torn stump is pulled up |
| 2.42 | `target.renew()`: body, dents, marks and physics reset, the new one starts to drop |
| ≈ 2.97 | Bag lands, `game.busy=false` **[measured]** |

The game stays locked (`game.busy`) until the new bag lands: no punches, stance changes or other finishers. Rage is reset to `game.keep` by `defeat()`; the preview button sets `game.keep` so it costs no rage. `opts.fins` holds three ids or `'random'`; unknown ids fall back to `punch`, `kame`, `blaze`.

## Hooks

Contract of the object passed to `addFinisher`. Only `id` and `start` are always needed. `name`, `random:false` (keep out of the random pool) and `options` (id of an options block in `src/index.html`) belong in `src/finishers/catalog.ts`, because the menus need them before the package is loaded.

| Hook | Called from | Notes |
|---|---|---|
| `id` | registry, `FIN_IMG[id]`, file name | Same as in the catalog. The name there is always English and never translated |
| `lead` | `unleash` | Lead-in punches, default 10. `0` starts at once (`palms`), `4` (`rush`) |
| `hud:false` | `startFinisher` | Adds `body.cut`, which fades score, tools and pads (they stay clickable) |
| `hands` | `render` | `false` hides the stance's hands. Usual form: `get hands(){return fin.t<.20}` |
| `start()` | `startFinisher` | **Must reset all module state**, see pitfalls |
| `step(raw)` | `tick` | Logic, events, bag placement, ending |
| `skip()` | `act`, only when `fin.t>.2` | Player pressed a finisher button again |
| `pose(h)` | `stepHand`, only while `h.phase==='fin'` | Write `h.pose`. Runs after `step` and `cam` |
| `cam()` | `tick` | Adjust `view.cam`, `view.roll`, `view.pitch` for this frame only |
| `drawBack()` | `render` | Backgrounds, behind the bag |
| `drawMid()` | `render` | In front of the bag, behind the hands |
| `draw3D(o)` | `render` | Meshes with depth, `o` = `objP.u`. Own bare hands go here |
| `drawFront()` | `render` | On top of everything in WebGL |
| `draw2D()` | `drawFx` | Text on the `fx` 2D canvas |
| `sun()` | `render` | The scene's own light: `{from:[x,y,z] toward it, c:[r,g,b], air:[r,g,b], k:0..1, skin}`. Lights bag, boss, hands and chain. **Needed by every finisher that replaces the gym background**, see below |
| `lit()` | `render` | Light from below on the bag: `[r,g,b,strength]` (`palms`) |
| `lamp()` | `render` | Coloured lamp near the bag: `{at:[x,y,z,brightness], c:[r,g,b]}` or `null` (`orbital`) |
| `crush()` | `render` | Deforms the bag: `{v:16 numbers for uCr, mesh}` or `null` (`orbital`) |
| `links(out,pv,sw,gone)` | `render`, only while the body is flying | Custom chain (`orbital`) |
| `sand:false` | `render` | Bag bursts without sand and dust (`orbital`, `serpent`, `inferno`) |
| `covers()` | `render`, before `drawBack` | Return true when `drawBack` paints every pixel opaquely this frame: the gym background is then not drawn (`serpent`) |
| `struck()` | the `finish` listener in `scenes/game.ts` | `finalPunch()` has landed; the finisher takes over and calls `defeat()` itself (`punch`) |
| `rope` | `render`, chain above the hook | Height the chain reaches, 4.6 by default. Raise it while the camera looks up or stands far back, or the chain's end shows hanging in the air; `serpent` computes it from the view |
| `progs` | `isReady`, startup | Array of **every** program the finisher draws with, borrowed ones included (`serpent` lists `osLineP`). Required if it uses any |
| `ready()` | `isReady` | Optional: returns `false` while non-shader assets are still loading; calling it must start the load. Polled on the loading screen until `true`, and asked again at trigger time (it may turn `false` again, e.g. after a rotation; no second warm-up) |
| `warm()` | `warmOne`, once, on the loading screen (or while idle if the player skipped it) | Set state so a dry `render()` runs every shader. Return a function that puts back anything changed other than `fin.cur` and `fin.t` |

## Four ways to end the bag

★ **Say when the deciding blow lands.** Until then a boss keeps swaying, after it the body hangs still. `finalHit` and `finalPunch` say it by themselves. If the target breaks later than it is hit, give that hit `fatal:true`, as `spear`, `orbital`, `serpent`, `palms` and `blaze` do: see `fatal` in [core.md](core.md).

| Approach | Effect | Used by | Prefer when |
|---|---|---|---|
| `finalHit(ang,y,effect)` | Shatters in place, no hand contact. Runs `strike` → `knockOut` | `kame`, `purple`, `blaze` | Default for energy or ranged hits |
| `finalPunch()` | The stance's right hand winds up and lands the last punch | `none`, `rush`, `punch` (with `struck()`) | The player's own fist must connect |
| `defeat({late,mute})` | You did the impact yourself with `soloHit`; `hold().fly()` first if the target was launched | `palms`, `orbital`, `punch` | Target flies away, or fully custom impact |
| `defeat({pierce:true})` | Target stays whole with a hole (`mark:{kind:'hole',r,dir}` on the hit) | `spear` | Piercing attacks |

`defeat` options: `late` delays the K.O. text and new bag, `mute` skips the stock blast sound, `pierce` keeps the bag.

## Phases

Phases are plain constants compared with `fin.t`, not a state machine. `OS` in `src/finishers/orbital/orbital.ts` is the clearest example:

| Phase | `OS` marks (s) | Work done |
|---|---|---|
| Preparation | 0 → `IGN` .34 | Stance hands drop out, bare hand rises, background fades in |
| Charging | → `FULL` 1.62 → `GO` 2.84 | Energy grows, `PULSE` beats drive picture and sound together |
| Execution | `GO` → `HIT` 2.95 | Fast thrust, `game.slow=1` |
| Impact | `HIT` → `OFF` 4.10 | `crush()`, `GRIND` beats, then chain snaps and `OS.grip.fly()` takes over |
| Finish | `BOOM` 5.49 | `defeat({late:OS.LATE,mute:true})` |
| Recovery | `BOOM`+`OUT` (3.05) | Scene fades to the normal background, `freeHands()`, `endFinisher()` |

One-shot events live in a sorted table and fire exactly once, whatever the frame rate:

```js
const OS_EV=[[0,()=>osCue('charge',fin.t)], …, [OS.HIT,()=>{ /* impact */ }], …];   // [second, action]
while(OS.ev<OS_EV.length&&t>=OS_EV[OS.ev][0])OS_EV[OS.ev++][1]();                 // in step()
```

`purple`, `blaze`, `spear`, `palms`, `punch` and `orbital` all use this. **Prefer it** over the boolean flags in `kame` (`beam.shot`, `beam.ko`).

## Skipping

A finisher button pressed again calls `skip()` once `fin.t>.2`. Skip **jumps forward**, it never cancels. Fade the cues, move the event index past everything you are skipping, then set `fin.t` just before the strike:

```js
skip(){if(fin.t<TS.GO-.08){for(const c of TS.cues)c.fade(.05);TS.cues=[];TS.ev=TS_EV.findIndex(e=>e[0]===TS.GO);fin.t=TS.GO-.06}}
```

If you change `fin.t` without moving the event index, every skipped event fires in the next frame, sounds included. `orbital` also allows skipping the grind and the flight.

## Ending and cleanup

Seven finishers end with this line. Copy it as is:

```js
if(t>=END){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
```

It parks both hands below the frame so they rise back to idle. What you must guarantee:

- `defeat()` (or a final hit) runs exactly once on every path, including after `skip()`.
- `takeHands()` in `start()` is matched by `freeHands()` at the end.
- `endFinisher()` runs **before** the new bag lands: less than 2.97 + `late` seconds after `defeat()`.
- With `finalPunch()` and no `struck()`, call `endFinisher()` right away and let the punch cause the K.O., as `none` and `rush` do. No `takeHands()`/`freeHands()` in that case.
- With `sand:false`, or anything else that relies on your hooks while the bag is broken, `endFinisher()` runs **after** `ko.on` clears: at least 2.42 + `late`. `orbital` uses 3.05 with `late` .60 for this reason.
- Fade your background to transparent before ending, as `osFade` and `spFade` do, or the scene pops.
- Fade running sounds (`cue.fade(d)`) on skip and before the impact.

`target.renew()` already resets flight, dents, marks, the hole and body physics. Do not duplicate that.

## Adding a finisher

1. Pick a reference from the table in [finishers.md](../skills/finishers.md). For a cinematic with bare hands start from `purple` (simple) or `orbital` (full).
2. Add a line to `src/finishers/catalog.ts` (`{ id: 'demo', name: 'Demo Finisher', load: () => import('./demo.ts') }`), then create `src/finishers/<id>.ts` from the template below. Split shaders, sound or scenery into `src/finishers/<id>/<part>.ts` when large; the entry imports them. Nothing goes into `late.ts`.
3. Write the timeline constants first, then the `_EV` table, then pose functions of `t`, then drawing, then sound.
4. Add the thumbnail and its `FIN_IMG` line in `src/ui/loadout.ts`. A missing entry does not crash, the card is just blank.
5. Add one line to the finisher list in `README.md`.
6. Run `npm run check` and `node build.mjs`, validate with the [checklist](#checklist) and [testing.md](testing.md) (add the id to `FINS` in `tests/scenes.mjs`), and commit `src/` together with `index.html`.
7. Write its entry in [finishers.md](../skills/finishers.md), with measured times, and its cost in [performance.md](performance.md#budget). A new pattern goes into the document of its area.

Not needed: menu cards, random pool, skip key, preview button, Guide dialog, service worker. They pick it up automatically.

Working template, built and played on 2027-01-01. It is `src/finishers/demo.ts`:

```js
// @ts-nocheck
import {add,mul,norm,sub} from '../core/math.ts';
import {opts} from '../ui/actions.ts';
import {later} from '../engine/bake.ts';
import {BG_VS,BR,NOISE,gl,glc,program} from '../engine/webgl.ts';
import {spPx,view} from '../engine/view.ts';
import {surface} from '../target/target.ts';
import {WRIST,bareArm,drawHand,handAt,makeHand} from '../stances/barehand.ts';
import {clonePose,hands,idlePose} from '../stances/hands.ts';
import {game} from '../scenes/game.ts';
import {burst,cueSound,live} from '../engine/audio.ts';
import {gloveMat} from '../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,finalHit,freeHands,overlay,takeHands} from './finisher.ts';
/* ───── Demo Finisher: one bare hand rises and charges, then the bag bursts ───── */
const DM={HIT:1.20,OUT:.45,ev:0,cues:[],hand:null}; // seconds on fin.t; OUT counts from HIT
const DM_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec3 uC; uniform vec2 uS; // uC: centre (px), radius; uS: darkness, what is left
${NOISE}
void main(){ vec2 q=(gl_FragCoord.xy-uC.xy)/uC.z; float g=exp(-dot(q,q)*.5); o=vec4(vec3(.02,.05,.14)+vec3(.1,.5,.98)*g,1.)*uS.x*uS.y; }`;
const dmP=program(BG_VS,DM_FS);
const dmHand=()=>DM.hand||(DM.hand=makeHand([[8,22,13],[9,25,15],[11,27,17],[15,25,15]],[[.082,-.018,-.055],[.160,-.050,.012],[.196,-.098,.088]]));
later('demo',()=>{dmHand()},3); // sculpt on the loading screen, not on the first frame of the scene; 'demo' is the finisher id
const dmCue=fn=>{if(live())DM.cues.push(cueSound(fn))},dmHush=d=>{for(const c of DM.cues)c.fade(d);DM.cues=[]};
const DM_EV=[ // [second, action], sorted
  [0,()=>dmCue(()=>burst('bandpass',300,2600,1.2,.5,DM.HIT*.9,.08))],
  [DM.HIT,()=>{dmHush(.05);game.slow=1;finalHit(0,.10)}] // finalHit → strike → knockOut
];
addFinisher({id:'demo',hud:false,
  get hands(){return fin.t<.20}, // the stance's hands drop away, then we draw our own
  start(){dmHand();Object.assign(DM,{ev:0,cues:[]});game.slow=.35;game.kzTo=.12;takeHands()},
  skip(){if(fin.t<DM.HIT-.10){dmHush(.05);DM.ev=DM_EV.findIndex(e=>e[0]===DM.HIT);fin.t=DM.HIT-.08}},
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  step(raw){
    const t=fin.t;while(DM.ev<DM_EV.length&&t>=DM_EV[DM.ev][0])DM_EV[DM.ev++][1]();
    if(t<DM.HIT&&opts.shake)game.quake=Math.max(game.quake,.12*ease(t,.2,DM.HIT));
    if(t>=DM.HIT+DM.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  drawBack(){overlay(()=>{const u=dmP.u,c=spPx(surface(0,.10));gl.useProgram(dmP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform3f(u.uC,c[0],c[1],c[2]*BR);gl.uniform2f(u.uS,ease(fin.t,0,.24),1-ease(fin.t,DM.HIT+.1,DM.HIT+DM.OUT))})},
  draw3D(o){
    const hh=view.tan*2.2,hw=hh*view.aR,up=ease(fin.t,.08,.36)*(1-ease(fin.t,DM.HIT,DM.HIT+.3));
    const p={pos:[Math.min(.40,hw*.5),-.45*hh-(1-up)*1.7*hh,5-2.2],f:norm([-.20,.60,-.75]),u:norm([.20,.70,.50])},M=gloveMat({s:1,squash:0,pose:p}),w=handAt(M,WRIST),el=add(w,[.34,-.62,.62]);
    gl.uniform4f(o.uGlow,p.pos[0],p.pos[1]+.3,p.pos[2]-.2,.5*up);gl.uniform3f(o.uGlowC,.10,.50,1);
    bareArm(o,M,el,add(el,mul(norm(sub(el,w)),1.4)));drawHand(o,dmHand(),M);gl.uniform4f(o.uGlow,0,0,0,0);
  },
  progs:[dmP],
  warm(){fin.t=DM.HIT-.1}
});
```

To launch the target instead of bursting it in place, replace `finalHit` with this pattern from `orbital`: `OS.grip=hold('orbital')` in `start()`; at the impact `soloHit(...)` and store the start (`OS.from={p:[...target.body.pos],R:[...target.body.M],…}`); call `OS.grip.fly(...)` every frame; at the end `OS.grip.shards(k)` and `defeat({late})`.

## Pitfalls

| Mistake | Result |
|---|---|
| Finisher ends without `defeat()` or a final hit | `game.busy` stays true and the game is locked **[measured]** |
| Forgetting `freeHands()` | Hands stay frozen in phase `fin` |
| Ending later than 2.97 + `late` s after `defeat()` | The player can already punch while your finisher still owns the hands |
| Ending `sand:false` finishers before 2.42 + `late` s | Sand and dust suddenly appear, because `render()` falls back to the default |
| Not resetting state in `start()` | Values from the previous run leak in; `warm()` only runs once, and may run before or never for a given finisher |
| Pushing to `game.script` out of time order | Only the first entry is checked, so later ones are delayed. Use an `_EV` table |
| Using `dt` or `game.time` for a finisher timeline | Desync during slow motion and hit-stop |

`finPic('random')` shows four fixed thumbnails. `body.cut` hides the HUD but does not disable it.

## Checklist

- [ ] Ends at `game.busy===false` when skipped early and when skipped in each later phase (the full play is covered by its `fin-<id>` scene).
- [ ] Two runs in a row look the same (state reset).
- [ ] Works in every stance, and from Preview on the Skill screen, also when you go back in the middle of it: everything it changed must be undone by the time it calls `endFinisher()`.
- [ ] Hands fully enter and leave the frame; five clean fingers; no floating forearm.
- [ ] Checked in landscape, portrait 375x812, and with touch buttons visible.
- [ ] Sound on and off. Picture and sound align at charge, impact and explosion. Nothing keeps ringing after a skip.
- [ ] Reduced motion and "shake" off are respected.
- [ ] Inside the [budget](performance.md#budget), measured with `cost()` on an integrated GPU, antialiasing on. Numbers given to the user.
- [ ] No full-screen pass runs while its effect is invisible, and the scene still reads at `view.q` .47.
- [ ] Card and button show the thumbnail; name is English.
