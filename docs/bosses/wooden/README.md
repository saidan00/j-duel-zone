# Boss 1: Woodclad (Mộc Giáp Võ Sĩ)

**Status:** in the game, `src/bosses/wooden/`. Numbers below are from `TUNING` in `src/combat/rules.ts` on 2027-01-02; the code is right if they differ.

**Idea:** the first boss teaches one thing, to watch the color of the flash and press guard as the blow lands.

![Woodclad standing, winding up each attack, and guarding](moves.webp)

## Look

- A wooden samurai. Blue-black lacquer, red cords, gold edges, pale wooden horns, a red mask.
- Core in the chest and eyes glow gold; the armor cracks as its posture wears down.
- Hit sound: dry, hollow wood.

## New helmet (waiting for approval, not in the game)

![Blueprint of Woodclad: front, back, left, right, and the new helmet](blueprint.webp)

- One closed samurai helmet in place of a hat over a painted mask.
- A dark upper plate carries on from the helmet and holds the glowing eye slits.
- Below it a red war mask (menpo) shaped after real ones: the gold top edge sags under each eye, climbs the bridge of the nose and sweeps up to the ears; a strong nose; soft creases from the nostrils to the jaw; a small grim mouth with a gold lip; a jaw that narrows to a small chin standing forward.
- No whiskers, no fangs, no teeth, no breathing slots.
- Flat gold horns from the sun on the brow, a laced neck guard in three plates, and a throat guard of three curved plates hanging under the chin.
- Shapes studied, all in the Metropolitan Museum: half masks [32025](https://www.metmuseum.org/art/collection/search/32025), [32027](https://www.metmuseum.org/art/collection/search/32027), [32039](https://www.metmuseum.org/art/collection/search/32039); full masks [22080](https://www.metmuseum.org/art/collection/search/22080), [22520](https://www.metmuseum.org/art/collection/search/22520), [24176](https://www.metmuseum.org/art/collection/search/24176).
- The body is the one in the game, except that the red cords of the belly and shoulders run evenly all the way around.
- `source/head.bake.ts` holds the shapes of the helmet, `source/blueprint.ts` the sheet. Redraw: `node docs/bosses/wooden/source/draw.mjs`.
- Once approved: build it in `src/bosses/wooden/body.bake.ts` and `body.ts`, then redraw the avatar and the picture of the boss in the menu.

## Avatar

<img src="avatar.webp" width="256" alt="Avatar of Woodclad">

Shown beside its health bar, in the list of wins, and as a picture the player can choose in the profile. `avatar.svg` is the original, drawn by `source/avatar.mjs`; the game uses a 256x256 copy, `src/data/face-wooden.webp`. It has to read at 40 pixels inside a circle: big face, bright eyes, horns inside the circle.

## Attacks

| Attack | Type | Wind-up | Damage | Answer |
|---|---|---|---|---|
| Jab | Quick, blue | 0.52 s | 9 | Parry or guard |
| Hook | Heavy, red | 0.62 s | 14 | Perfect parry, or a quick hit late in the wind-up |
| Slam | Heavy, red | 0.98 s | 24 | The same |
| Grab | Grab, yellow, gray screen | 0.80 s | 22 | Dodge |

It strings them together: jab, jab, hook; in phase 2 also three jabs and a slam, a delayed slam, and a jab followed by a grab. The first grab comes only after three parries, or as phase 2 opens.

## Phase 2

At half health it roars, moves 14% faster and uses the longer strings. It guards only twice; breaking a guard is taught by [boss 2](../guardian/README.md).

## Rewards and numbers

- Health 420. A good player needs about 40 seconds.
- Gives the Spirit Weaving stance today. That moves to boss 2 when boss 2 is built.
- Tutorial cards: the colors, parry, grab, when not to dodge, posture break and finisher.

## Still open

- What it gives once Spirit Weaving has moved to boss 2. Planned: nothing until the Sword stance exists.
