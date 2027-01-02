# Boss 3: Fire Swordsman (Kiếm khách lửa)

**Status:** the direction was chosen by the project owner on 2027-01-02, from three sketches: the wanderer in the straw hat. The blueprint waits for approval. Attacks are not designed yet, nothing is in code.

**Idea:** it hides its face and pretends to be calm, but the edge of its hat is already on fire. Boss 1 teaches how to answer an attack, boss 2 which attack to use, this one teaches **not to believe the first flash**.

**Story:** it is anger, and under the anger is the pressure from the fight before. In phase 2 the hat burns away at the line "Dưới cơn giận còn có thứ khác." All lines are in [STORY.md](../../STORY.md).

## Look

![Blueprint: front, back, left and right, and phase 2](blueprint.webp)

- **Wide flat hat, thin body, long sword.** Nobody else has this outline: boss 1 is broad with horns, boss 2 is bulky with a crest and a shield.
- The rim of the hat sits just above the eyes. Only the eyes show in its shade; a straw-colored cloth covers nose and mouth and narrows to the chin.
- **The fire is small and steady:** a bite out of the rim on its left, the two scarf ends, the foot of the skirt, the cutting edge of the sword.
- **Fire on the skirt is wild** (chosen by the project owner over a tidier version): thin curling tongues of uneven height, one layer over another, with hooked tips, lumps burned black at the foot and a wavy hem. Orange, never red, because red is the tell of a heavy attack.
- **Fire on the hat and the scarf ends is only a symbol in the blueprint** (decided by the project owner). In the game it is a real burning effect: moving flames, sparks and a little smoke. Do not copy the drawn shapes.
- The two scarf ends stream behind it and show which way it is moving.
- **Sword in its right hand**, on the left of the screen. It must be a real right hand: thumb on the inner side, toward the body, fingers closing from the outside. The fist mesh is a left hand, so mirror it. The left hand is free for a grab. The sheath hangs at its left hip.
- On the back: a flame badge and the knot of the sash.
- 4.75 tall with the hat, about the same as boss 1.

| Color | Used for |
|---|---|
| `#332c42` plum black | Coat, sleeves, skirt |
| `#544a68` lighter plum | Top panel of the coat, gloves |
| `#d0b88e` straw | Hat, cloth, scarf, edges of the coat |
| `#927956` shaded straw | Rim, sash, folds |
| `#a3adc8` steel | Blade |
| `#1c1826` coal | Face in the shade, sheath, body in phase 2 |
| `#ff8024` orange | Fire, phase 1 |
| `#b2421e` dark orange | Back layer of the fire on the skirt; the front layer and the rims are `#ff8024` |
| `#8460ff` violet | Lightning, phase 2 |

## Phase 2, at half health

![Blueprint of phase 2: front, back, left and right](blueprint-phase-2.webp)

- The hat and the scarf burn away. Under them: **a head of coal with hair of lightning**, and a coat torn open over a chest full of bright cracks.
- The hair sweeps back over the whole head. Like the fire on the hat, it is only a symbol in the drawing: in the game it is a moving lightning effect.
- The face is a smooth plate that narrows to the chin, with brighter eyes and one crack down the brow. A torn collar is left around the neck.
- The back splits open along the spine, through the flame badge.
- Wrist wraps, sash and trims are charred, so nothing straw-colored is left. Sword, sheath and the shape of the skirt fire stay the same.
- 4.89 tall with the hair.
- Element changes from Fire (fears Water) to Lightning (fears Wind). Every orange part turns violet; arena color and music change with it.

## Decided before

- It teaches switching stance mid-fight, quick strings and feints between the three tell colors. See "Three bosses" in [DEVELOPMENT_PLAN.md](../../../DEVELOPMENT_PLAN.md).

## Watch out when building

- **Burning effect on the hat rim and both scarf ends,** not solid flame shapes, see "Look". It follows the hat and the scarf as they move, stays clear of the eyes, flares up and ends when they burn away in phase 2, and must stay light enough for weak machines.
- **Orange lies between the red and the yellow tell.** The fire burns evenly and never flashes, and the glow of the blade goes dark just before a tell, so that only the tell is bright.
- **Straw is close to the yellow of a grab.** Dull it while the screen is gray, as with the bronze of boss 2. The gloves are plum for the same reason.
- **The hat must not hide the eyes.** The player looks slightly up at it: tilt the hat back in every wind-up, and check the eyes from the player's own height.
- **Dark body on a dark arena.** Light its outline.
- The sleeves end before the wrists and the sword never crosses the face.
- The shapes in `source/body.bake.ts` were made for drawing: same axes and mesh helpers as the game, but too many triangles for it.

## Still open

- Attacks, feints and guard, with a picture of every wind-up
- Arena, music and hit sounds
- Health and other numbers
- What it gives (Earth is suggested)

## Drawing it again

`node docs/bosses/swordsman/source/draw.mjs` redraws both blueprints from `source/` (needs Chrome). The drawing engine is [shared/plate.ts](../shared/plate.ts), ready for the next bosses.
