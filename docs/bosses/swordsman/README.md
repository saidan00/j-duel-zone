# Boss 3: Fire Swordsman (Nộ Hỏa Kiếm Khách)

**Status:** the direction was chosen by the project owner on 2027-01-02, from three sketches: the wanderer in the straw hat. The body of both phases, built from the blueprint, was approved by the project owner on 2027-01-02. It is in `src/bosses/swordsman/` and can be looked at in the Test Lab (`npm run lab`, rows Phase, Side, Pose and View); it does not fight yet, and players cannot reach it. Attacks are not designed yet.

**Idea:** it hides its face and pretends to be calm, but the edge of its hat is already on fire. Boss 1 teaches how to answer an attack, boss 2 which attack to use, this one teaches **not to believe the first flash**.

**Story:** it is anger, and under the anger is the pressure from the fight before. In phase 2 the hat burns away at the line "Dưới cơn giận còn có thứ khác." All lines are in [story.md](../../story.md).

## Look

![Blueprint: front, back, left and right, and phase 2](blueprint.webp)

![The body in the game, phase 1: four sides and four test poses](model.webp)

*The body in the game. The poses are for checking the joints, they are not attacks.*

- **Wide flat hat, thin body, long sword.** Nobody else has this outline: boss 1 is broad with horns, boss 2 is bulky with a crest and a shield.
- ★ **The rim of the hat hides the forehead and the very top of the eyes.** The blueprint looks straight ahead, not up as the player does, so there the hat sits a little higher to hide as much. Only the eyes show in its shade; a straw-colored cloth covers nose and mouth and narrows to the chin.
- **The fire is small and steady:** a bite out of the rim on its left, the two scarf ends, the foot of the skirt, the cutting edge of the sword.
- **Fire on the skirt is wild** (chosen by the project owner over a tidier version): thin curling tongues of uneven height, one layer over another, with hooked tips, lumps burned black at the foot and a wavy hem. Orange, never red, because red is the tell of a heavy attack.
- **Fire on the hat and the scarf ends is only a symbol in the blueprint** (decided by the project owner). In the game it is a real burning effect: moving flames, sparks and a little smoke. Do not copy the drawn shapes. ★ The fire on the hat and the scarf ends is small (`SMALL` in `body.ts`); on the hat it leans a little to the right of the screen, in the same light breeze that carries the scarf (`WIND`).
- ★ **Its clothes are visibly woven,** not smooth. The threads get wider on a small screen (`uThread` in `paint.ts`), because threads as fine as a pixel ripple and shimmer.
- The two scarf ends stream behind it and show which way it is moving.
- **Sword in its right hand**, on the left of the screen. It must be a real right hand: thumb on the inner side, toward the body, fingers closing from the outside. The fist mesh is a left hand, so mirror it. ★ On both hands the thumb is short: it starts in the middle of the thumb side, not at the corner of the back of the hand, and its tip shows only a little past the fist on the palm side. ★ The blade lies along the hand: edge over the knuckles, back over the wrist. ★ **The wrists never bend:** a hand runs straight on from its forearm and only rolls around it. `bladeAt()` in `body.ts` keeps both true in every pose, so where the blade can point depends on the forearm: aim it by moving the arm. ★ **Only the thrust bends the wrist:** hand and sword turn as one until the thumb and the blade point forward, 10 degrees up, the grip unchanged (`knuckles` in a pose). ★ **It stands with the sword held across the body** (`STAND` in `body.ts`), steeper on narrow screens so that the tip stays in view. ★ **The blade is old steel that has seen many fights:** still bright and still mirroring what is around it, but blurred, with dull patches, a few long scratches and small nicks in the edge, never shiny like new. Guard, collar and pommel are just as old: dark iron gone brown, rubbed bare in a few spots (`iron()`), and the wrap of the grip is faded. A line of fire runs along the cutting edge. `steel()` and the blade's part of `paint()` in `paint.ts`. Only that line glows; any other orange on the blade is the fire mirrored. The left hand is free for a grab. ★ The sheath at its left hip curves down, as a katana is worn: edge up. ★ It is wood under flat dark paint, no metal and no shine, the ends bare wood. ★ The cord around it is close to its mouth and touches the sash, with no gap; for that the mouth, just above the sash, may sink a little into the coat. ★ In the game the sheath points a little further back than on the blueprint, so that it stays clear of the skirt, and the cord is a little further from the mouth (`sheathed` in `body.ts`).
- On the back: a flame badge and the knot of the sash.
- About 4.6 tall with the hat (4.69 on the blueprint), close to boss 1.
- **On a wide screen the hem is below the edge** during a fight, so the fire on the skirt is seen only as sparks rising and light from below. It shows when the boss is far away or thrown, and in the Test Lab with View, Whole body.

| Color | Used for |
|---|---|
| `#332c42` plum black | Coat, sleeves, skirt |
| `#544a68` lighter plum | Top panel of the coat, gloves |
| `#d0b88e` straw | Hat, cloth, scarf, edges of the coat |
| `#927956` shaded straw | Rim, sash, folds |
| `#a3adc8` steel | Blade |
| `#1c1826` coal | Face in the shade, paint of the sheath, body in phase 2 |
| `#ff8024` orange | Fire, phase 1 |
| `#b2421e` dark orange | Back layer of the fire on the skirt; the front layer and the rims are `#ff8024` |
| `#8460ff` violet | Lightning, phase 2 |

## Phase 2, at half health

![Blueprint of phase 2: front, back, left and right](blueprint-phase-2.webp)

![The body in the game, phase 2: four sides and four test poses](model-phase-2.webp)

- The hat and the scarf burn away. Under them: **a head of coal with hair of lightning**, and a coat torn open over a chest full of bright cracks.
- The hair sweeps back over the whole head. Like the fire on the hat, it is only a symbol in the drawing: in the game it is a moving lightning effect.
- The face is a smooth plate that narrows to the chin, with brighter eyes and one crack down the brow. A torn collar is left around the neck.
- The back splits open along the spine, through the flame badge.
- Wrist wraps, sash and trims are charred, so nothing straw-colored is left. Sword, sheath and the shape of the skirt fire stay the same.
- 4.89 tall with the hair.
- Element changes from Fire (fears Water) to Lightning (fears Wind). Every orange part turns violet; arena color and music change with it.

## Decided before

- It teaches switching stance mid-fight, quick strings and feints between the three tell colors. Steps and open questions: [plan.md](../../plan.md#boss-3-n6).

## Watch out when building

- **Fire on the hat rim and the scarf ends** (`fire.ts`) follows them as they move. Keep it clear of the eyes in every new pose.
- ★ **The fire belongs to the scene around it.** Under the light of a finisher its thin outer part takes on the color of that light, the hot core stays, and the darker the scene, the more it lights hat, scarf and shoulders. Anything new that burns uses `FIRELIGHT` in `paint.ts`, or it looks pasted on.
- **Orange lies between the red and the yellow tell.** The fire burns evenly and never flashes, and the glow of the blade goes dark just before a tell, so that only the tell is bright.
- **Straw is close to the yellow of a grab.** Dull it while the screen is gray, as with the bronze of boss 2. The gloves are plum for the same reason.
- **The hat must not hide more of the eyes than their top edge.** The player looks up at it, so how low the rim looks depends on the pose: `hatTip()` in `body.ts` works out the tilt for each one (`LID` is how far down it reaches). Look at the eyes in every new wind-up all the same.
- **Dark body on a dark arena.** Light its outline.
- The sleeves end before the wrists and the sword never crosses the face.
- The shapes in `source/body.bake.ts` were made for drawing: same axes and mesh helpers as the game, but too many triangles for it.

## Still open

- Attacks, feints and guard, with a picture of every wind-up
- Arena, music and hit sounds
- Health and other numbers
- What it gives (Earth is suggested)

## Drawing it again

`node docs/bosses/swordsman/source/draw.mjs` redraws both blueprints from `source/` (needs Chrome); add a folder to put a draft there instead. They show the body as it stands in the game: when `STAND` or a shape changes, change `blueprint.ts` too. `node tests/looks.mjs swordsman --docs` takes the pictures of the body in the game again. The drawing engine is [shared/plate.ts](../shared/plate.ts), ready for the next bosses.
