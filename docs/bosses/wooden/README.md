# Boss 1: Woodclad (Mộc Giáp Võ Sĩ)

**Status:** in the game, `src/bosses/wooden/`. Numbers below are from `TUNING` in `src/combat/rules.ts` on 2027-01-02; the code is right if they differ.

**Idea:** the first boss teaches one thing, to watch the color of the flash and press guard as the blow lands.

![Woodclad standing, winding up each attack, and guarding](moves.webp)

## Look

- A wooden samurai. Blue-black lacquer, red cords, gold edges, pale wooden horns, a red mask.
- Core in the chest and eyes glow gold; the armor cracks as its posture wears down.
- Hit sound: dry, hollow wood.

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
