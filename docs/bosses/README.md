# Boss designs

One folder per boss: what it looks like, how it fights, what it teaches, and what the project owner has decided. The documents here say **what** to build. How to build it in code is in section 13b of [AI_IMPLEMENTATION_GUIDE.md](../../AI_IMPLEMENTATION_GUIDE.md), and the order of work is in [DEVELOPMENT_TASKS.md](../../DEVELOPMENT_TASKS.md).

| # | Boss | In the game (Vietnamese) | Element, fears | Teaches | Status |
|---|---|---|---|---|---|
| 1 | [Woodclad](wooden/README.md) | Mộc Giáp Võ Sĩ | None | Watch the tell, parry | In the game |
| 2 | [Thunder-armored Guardian](guardian/README.md) | Lôi Giáp Vệ Binh | Lightning, fears Wind | Read the guard, break it with heavy attacks | Design approved, not in code yet |
| 3 | Fire Swordsman | Kiếm khách lửa | Fire, fears Water; phase 2 Lightning, fears Wind | Switch stance mid-fight, feints | Only an idea, see "Three bosses" in [DEVELOPMENT_PLAN.md](../../DEVELOPMENT_PLAN.md) |

The folder name is the boss's key in `ROSTER` (`src/bosses/catalog.ts`).

## Rules every boss follows

- **Three attack colors, the same on every boss:** blue is quick, red is heavy, yellow is a grab. Only these flash. An element shows in the body, the arena and the sparks, and glows steadily.
- **Heavy** attacks need a perfect parry. A **grab** can only be dodged, and grays the screen.
- **The face stays free:** no bar, hint, word, fist or glow may cover it. The player reads its eyes and hands.
- **Left and right are the boss's own.** Its left hand is on the right of the screen.
- **A boss must be told apart at a glance** and by ear: its own outline, material and hit sound.
- **Two phases.** The second starts at half health and changes the body, the arena and the music, not only the speed.
- A finisher comes only when its health is gone.

## Adding a design

1. Choose the feeling it stands for and write its lines, see [STORY.md](../STORY.md).
2. Make `docs/bosses/<key>/README.md` with these sections: idea, look, attacks, guard, phase 2, rewards and numbers, decided, still open.
3. Add a picture of the body from the front, back, left and right, and one of every wind-up. Keep the source beside them so they can be drawn again.
   Add a square avatar too, drawn flat in the same style, clear at 40 pixels inside a circle.
4. Add a line to the table above.
5. Once the boss is in the game, the code is right: correct the document when they disagree.
