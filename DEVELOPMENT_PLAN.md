# Development plan: boss mode and refactor

Drawn up on 01/01/2027, based on the `thu/parry` branch (`8de4c87`). This document says **what to do, in what order, and what done looks like**. The breakdown into tasks and their checkmarks are in [DEVELOPMENT_TASKS.md](DEVELOPMENT_TASKS.md). How to write each finisher and stance is still in [AI_IMPLEMENTATION_GUIDE.md](AI_IMPLEMENTATION_GUIDE.md).

## 1. What has been decided

| Item | Decision |
|---|---|
| Gameplay | 1 on 1, first-person view. The number one goal is the hype when attacking, parrying and unleashing a finisher |
| Modes | The main menu picks **Duel** (a boss fight) or **Training**, called **Mayhem** (Xả stress) in the game. Training is today's punching bag, kept as is, only the controls change to the new button set |
| Difficulty | Two modes, chosen in Settings: **Pure Leisure**, with wider parry and dodge windows, and **Overpressure**. Planned, not built; see "Difficulty modes" |
| Progression | Gradual unlocking: beating a boss unlocks the next. A beaten boss can be replayed freely and is ranked |
| Weapons | Called **stances**; the word "weapon" is not used. Bring up to 2 stances into a fight, one button switches between them. Bare Knuckle is a look of Boxing, not a stance of its own: whoever owns only Boxing brings one stance |
| Attack type counters | Quick → Heavy → Guard → Quick (the arrow means "beats") |
| Dodge | There is a separate dodge button. Some boss attacks cannot be blocked or parried, only dodged, so that parry spam cannot win |
| Attack buttons | Drop the left-hand and right-hand button pairs. One button per attack kind, the hands alternate by themselves. Touch gets only two, quick and heavy; see "Two attack buttons by touch" |
| Controller | Game controller support both in the duel and in menus |
| Element counters | Water → Fire → Wind → Lightning → Earth → Water. **Earth is not in the first release**, added later. Few elements, easy to remember; replacing or adding an element only edits one table |
| Attaching elements | Stances have no built-in element; the player attaches one before the fight. Spirit Weaving alone has an element per spell, in exchange for weaker attacks |
| Finishers | All 11 finishers work with every stance. In a boss fight they are only used to finish |
| Technology | Web, a hand-written WebGL2 renderer, TypeScript + Vite. No React Native, no Three.js |
| Saving | Local storage stays the main store, so the game always works offline. Profile, progress and the player's settings also sync to **Supabase** for players who sign in with Google. Done and tried on real devices, see "Cloud save" |
| Order | Refactor first, add content later. `main` is frozen during the refactor |
| First release | 3 bosses, 3 stances (Boxing, Spirit Weaving, Sword), released on the web. Packaging as an app comes later |

## 2. First release design

### Screens

```
Opening screen ─┬─ Duel ──────── Boss map ── Preparation ── Illustrated tutorial ── Duel ── Results ─┐
                │                   ▲                                               │ pause         │
                │                   └───────────────────────────────────────────────┴───────────────┘
                ├─ Training (the punching bag as it is today)
                ├─ Skill (stances, finishers; later elements)
                └─ Guide, Settings
```

- **Opening screen:** a live 3D scene behind it, openable while the rest is still loading.
- **Boss map:** each boss shows its name, element, best rank and reward. Bosses not yet unlocked show only a black silhouette.
- **Preparation** (details settled by the project owner and built on 01/01/2027, except the elements: their slots only show a lock until boss 2): pick up to 2 stances, attach an element to each, pick 3 finishers. It shows the boss's element and what element it fears.
  - Choosing a boss on the map opens it with Start already selected, so going in with the same things takes one more press. Try again after losing and Fight again after winning skip it.
  - Slot 1 is the stance in hand at the start. With one stance there is nothing to switch to, so the switch button is hidden in that fight.
  - The player is never told that a choice is wrong or weak: they work it out themselves.
  - An element is never required: each stance can have its element taken off, and a slot starts empty. Without one every hit is neutral, neither stronger nor weaker.
  - Against boss 1 the element slots are locked: that fight is only about attacking, guarding and dodging.
- **Illustrated tutorial:** appears by itself before the first fight against each boss, see "Pre-fight tutorial".
- **Duel:** adds a pause button and a stance switch button (key `Q` as today).
- **Results:** rank S, A, B, C based on parry rate, remaining health and time; collect the reward; replay or move on. Losing has no results screen, only two buttons: try again at once, or go back to the boss map.

### Skill menu and a smaller Settings

*Approved by the project owner and built on 01/01/2027.*

Settings has grown into a mix of three things: what you fight with, what belongs to the punching bag, and how the game runs. Each moves to where it is used.

| Today in Settings | Goes to |
|---|---|
| Three finishers, their preview, the text option of Punch Seriously | **Skill menu** |
| Photo on the bag | **Training only**: a button in the corner, next to the stance button. Not on the opening screen, not in a duel |
| Language, sound | Settings, **General** tab |
| Keys, controller buttons, button style, show attack buttons, show finisher buttons, vibration | Settings, **Controls** tab |
| Screen shake, hit words, smooth edges | Settings, **Display** tab |
| Keep fighting, Fight again, Settings, Give up | Their own pause menu in a fight, see "Bars and pause". In training, Main menu stays on top of Settings |
| Guide | Opening screen only, not in training or a fight |

**Skill menu.** A full page like the boss map, opened from the opening screen and from a corner button in Training. Two parts:

1. **Stance:** one card per stance with its icon, role, and its quick and heavy moves behind a blue and a red dot. Two slots above the cards hold the stances for a duel. A stance not won yet cannot go into a slot and says so; in Training it is still there through the quick stance menu.
2. **Finishers:** three numbered slots, the 11 finishers and Random below, and Preview on the selected one, which plays on the bag in Training and then returns to this menu.

- **One component, two places.** The Preparation screen of N3 shows the same cards with the boss and its element on top. What is picked in one shows in the other, since both edit the same saved choice; nothing is chosen twice. N3 then adds the second stance and the elements to this one component.
- **Not during a duel.** What you brought is what you fight with; the pause screen has no way to change it. This also keeps the rank honest.
- **The quick stance menu in Training stays** (`Q` and the corner button), since switching there is meant to be instant.
- **Saves keep their choices:** `opts.fins` and `opts.stance` as before, plus `opts.bring` for the two stances of a duel. In the cloud save all three follow the player.
- **Every screen** works with keyboard, controller and touch, portrait and landscape, like the other menus.

### Attack type counters

Player and boss follow the same rules, so learning once covers both sides.

| Situation | Result |
|---|---|
| You attack **quick** while the boss winds up a **heavy** attack | Interrupts its attack |
| You attack **heavy** while the boss is **guarding** | Guard break, posture rises sharply |
| You attack **quick** while the boss is **guarding** | Deflected, the boss counterattacks |
| You **guard** against a **quick** attack | Lose almost nothing |
| You **guard** against a **heavy** attack | Costs a lot of stamina, easy to get guard broken |
| You **parry** | Beats a quick attack if timed right, a **heavy** one only if timed perfectly (otherwise it is just a guard). Cannot parry a **grab** |
| You **dodge** | The only answer to a **grab**. Also works on a **quick** attack, but gains no posture on the boss. A **heavy** attack cannot be dodged: it follows the player |

**Tell colors:** quick attacks flash **blue**, heavy attacks flash **red**, and the boss's fists or weapon glow the same color from the wind-up. Grabs flash **yellow** with an exclamation mark. These three colors are reserved for attack types on every boss. Elements are shown only through body color, arena, sparks on hit and icons, never through a flash: the only things that flash are the three kinds of attacks, blue, red and yellow. An element may have any color as long as it does not flash, so that Water and Fire are not confused with quick and heavy. Heavy attacks also flash bigger and have a lower warning sound, so they stay readable even if you cannot tell the colors apart.

Parry sits outside the counter cycle because it is the most hyped moment: the reward for timing must always be greater than the reward for pressing the right button.

### How a fight is ranked

The numbers are `SCORE` in `src/combat/score.ts`. A win gives up to 100 points:

| Part | Points | How |
|---|---|---|
| Answers | 50 | The average over every boss attack that reached the player: perfect parry 1, parry 0.85, dodge 0.75 (perfect or not), block 0.35, hit 0. An attack the player interrupted is not counted |
| Health | 30 | The share of health left |
| Time | 20 | Full up to the boss's `par` (40 seconds for boss 1), then falls evenly to nothing at three times `par` |

**S** from 90 points, **A** from 70, **B** from 45, **C** below that.

Decided by the project owner on 2027-01-02:

- **Winning and ranking are two different things.** A strong parrier may win without ever dodging, so the grab of boss 1 stays at 22 damage. The rank is what asks for clean play. Measured with bots, 400 fights each: parrying well and dodging grabs gets S in 75% of the fights; never dodging gets no S at all, even with very precise timing.
- **No separate rule for perfect parries.** S needs only its 90 points. It can be reached without a perfect parry, but hardly: no damage, red attacks interrupted, and a fast win.

### Dodge and grab

The goal is that every tell has one right answer, and no button can be mashed to survive.

| Boss attack | Best answer | If you only parry | If you only dodge |
|---|---|---|---|
| Quick, blue | Parry | Win | Escape, but in a string you eat the next hit |
| Heavy, red | Perfect parry, or interrupt with a quick attack | Win only with perfect timing, otherwise lose a lot of stamina | Get hit: the fist follows you |
| Grab, yellow | Dodge | Get hit and your guard breaks | Win |

- **Grab:** spreads both arms wide then snatches, a pose very different from the other two. Warns longer (about 0.4 seconds instead of 0.27) because the player has to change buttons.
- **Slightly dimmed gray screen:** from the moment the boss spreads its arms, the scene loses some color and darkens a little, while the yellow tell and the two glowing yellow fists keep their color and so stand out sharply. A successful dodge brings color back at once, a perfect dodge brings it back more strongly; if you get hit, color returns slowly. Only the grab grays the screen, so seeing gray means you must dodge. The gray is moderate, the boss and health bars stay clearly visible. Done right in the background, boss and hand shaders, with no extra full-screen overlay pass, so slow machines do not get slower.
- **Dodge:** the body slips to the side and evades attacks for about the first 0.3 seconds. Right at the moment of contact is a **perfect dodge**: slow motion, and the boss stumbles, exposed for longer than usual.
- **A heavy attack cannot be dodged** (decided by the project owner on 2027-01-02). Red and yellow are opposites: red has to be guarded or parried, yellow has to be dodged, blue takes both. Without this, dodging everything won every fight. The fist goes to where the player leans, and a short line says "You can't dodge a red one, guard it!".
- **Stamina comes back slower** (same day): 25 a second instead of 30, and none for 0.8 seconds after a block or a dodge. Before, the bar was always full again between two attacks. Measured with bots, blocking every blue and red attack won 93% of the fights without ever running out; with these numbers about half, winded three times a fight. Playing well is unchanged, because parries give stamina.
- **Cost of dodging:** uses a little stamina, and during about the last 0.15 seconds of the motion you cannot block yet. So dodging the first hit of a quick string gets you hit by the next.
- **A failed block or parry against a grab** shows a short line "Can't block that, dodge!", so the player knows they pressed the wrong button, not that their timing was off. The full explanation is in the pre-fight tutorial.
- **Gradual teaching:** boss 1 only grabs after the player has parried a few times, or at the start of phase 2. It raises its guard only once or twice, in phase 2; guard break is taught properly by boss 2. Only phase 2 chains a grab after a quick punch. Boss 3 uses feints between the three colors.

### Difficulty modes

*Asked for by the project owner on 2027-01-02. Not in code yet; building it starts when the owner says so. Tasks: group D in [DEVELOPMENT_TASKS.md](DEVELOPMENT_TASKS.md).*

Two modes, chosen in Settings: **Pure Leisure**, where the parry and dodge windows are wider and parrying is easier, and **Overpressure**. Only the timing windows differ. Boss speed, health, damage and attack patterns stay the same, so both modes teach the same rhythm.

Window, from the earliest press before contact to the latest press after it, in milliseconds:

| | Overpressure (today's numbers) | Pure Leisure (first suggestion, to be tuned by playing) |
|---|---|---|
| Parry, quick attack | 170 + 55 = 225 | 220 + 80 = 300 |
| Perfect parry, quick attack | 85 + 55 = 140 | 120 + 80 = 200 |
| Perfect parry, heavy attack | 70 + 50 = 120 | 100 + 80 = 180 |
| Perfect dodge | 110 + 55 = 165 | 150 + 80 = 230 |
| Dodge | 300 + 55 = 355 | 300 + 80 = 380 |

**Today** the windows are constants mixed into `TUNING` in `src/combat/rules.ts`: `early`, `late`, `perfect`, `perfectAt`, `perfectHeavy`, `dodge.perfect`, `dodge.perfectAt`. Every boss shares them.

**The refactor**, which changes nothing for the player:

- The windows move out of `TUNING` into one table with a row per mode. Another mode is another row.
- A fight is given its row when it starts and keeps it until it ends. The rules stay pure: they never read Settings themselves.
- The lesson on the tutorial cards, the test bots and the unit tests get their row the same way.

**Limits for the numbers:**

- The early side stays shorter than the tell (270), so a parry is always an answer to the flash and never a guess before it. It also stays under the 260 that counts as mashing (`spam`).
- The late side is also how long the game waits before a hit hurts. Much above 80 and every hit taken feels late.
- The 300 of the dodge is how long the body is out of the way, so it belongs to the movement and is the same in both modes.
- In the fastest string hits are about 240 apart, less than the widest window. One press must still answer only one hit.
- Mashing parry or dodge must lose in Pure Leisure too.

**Setting:** in the General tab, saved with the settings of the player, so it follows them to another device. A change during a fight counts from the next fight.

**Decided by the project owner on 2027-01-02:**

- In the Vietnamese game the modes are called **Thư Thái** (Pure Leisure) and **Quá Tải** (Overpressure).
- A new player starts in Pure Leisure and can change it in Settings at any time.
- Existing players get Overpressure, so nothing changes under their hands.
- Both modes unlock the same bosses and rewards. Rank and best time are not kept apart; the result shows which mode the fight was won in.

### Pre-fight tutorial

Every rule worth knowing is taught with illustrated cards **before the fight**, not crammed as text during it. Each card has one picture, one main sentence, one secondary sentence.

| Before | Card | Illustration | Content |
|---|---|---|---|
| Boss 1 | Three tell colors | Three boss wind-ups side by side: blue, red, yellow | Blue is quick, red is heavy: guard. Yellow is grab: dodge |
| Boss 1 | Timing the parry | The boss punches, the tell flashes, a timeline points at the exact press moment, sparks fly | Press guard right at contact. Red needs perfect timing, a little off only blocks it and costs a lot of stamina |
| Boss 1 | Grab | The scene turns gray, the boss spreads its glowing yellow arms; on one side blocking gets caught, on the other dodging escapes | Blocking and parrying both fail, only dodging works. If you see a gray screen, dodge |
| Boss 1 | When not to dodge | A red attack that follows the dodge; then a string of two quick hits: dodge the first then eat the second, next to it parrying both | Red cannot be dodged. Dodging costs stamina, and at the end of the motion you cannot block right away. Parry strings |
| Boss 1 | Posture break and finishing | The posture bar fills, the armor cracks, then the finisher | Parrying fills the posture bar. When the boss runs out of health, unleash a finisher |
| Boss 2 | Guard break | A quick punch is deflected, a heavy attack shatters the guard | Quick beats heavy, heavy beats guard, guard beats quick |
| Boss 3 | Feints, element change | The boss changes its tell midway; the boss's body changes element color, your hands switch stance | Watch the last tell color. When the boss changes element, switch stance |

- **Pictures come from the game itself:** each card is a looping clip of a few seconds, performed with the real boss, moves and effects, slowed down and pausing at the key moment. This adds no image files, and changing a move automatically updates the picture. Players with reduced motion turned on see a still frame of that moment.
- **Buttons match the device** in hand: keys, controller buttons or touch buttons, even after keys have been rebound.
- **When it appears:** by itself the first time you fight each boss, flipping through cards, with a skip button. It does not appear again on rematches.
- **Replaying:** a book button on the boss map (opens the cards directly, not the whole Guide), later also on the preparation screen, and a section in the Guide panel (from the opening screen) collecting every unlocked card. Not in Settings: one place is enough.
- **Adding a boss adds cards:** each boss declares its own cards in data, consisting of the clip and two lines of text in Vietnamese and English.

### Controls

Each stance has **four attack kinds, four buttons**. Pressing repeatedly, the hands alternate by themselves: left, right, left. If the hand whose turn it is happens to be busy, the other one attacks; after about a second of rest the turn goes back to the left hand. The Sword stance uses the same rule: the next cut comes from the opposite side.

| Action | Keyboard | Controller (Xbox / PlayStation) | Phone |
|---|---|---|---|
| Straight, Hook, Uppercut, Body shot | `J` `K` `I` `L` | X Y B A / □ △ ○ ✕ | Two buttons on the right thumb side, quick and heavy; Spirit Weaving four |
| Guard, parry | `S`, right click | LB / L1 | Large button on the left thumb side |
| Dodge | `A` | RB / R1 | Next to the guard button |
| Switch stance | `Q` | LT / L2 | Small button above the guard button |
| Three finishers | `Space` `G` `H` | Hold RT / R2 then press X, Y, B / □, △, ○ | Three pictures, in boss fights shown only at finishing time |
| Pause: Keep fighting, Fight again, Settings, Give up | `Esc` | Start / Options | Top right corner |

- **Keyboard:** left hand defends, right hand attacks. Every key can still be changed in Settings.
- **On-screen placement:** the four moves are laid out like the keys: `J K L` in a row, `I` above `K`. While a controller is in use they follow its four face buttons.
- **Phone:** eight attack slots become four, so there is room for the guard, dodge and stance switch buttons in both portrait and landscape, with bigger buttons than today.
- **Clicking the bag or boss directly** still hits that exact spot: clicking the middle alternates, clicking either side uses the hand on that side.
- **Controller:** recognized as soon as it is plugged in, the on-screen button prompts change by themselves to match the type of the last controller pressed, rumble follows the hype tier, rumble can be turned off, buttons can be remapped, and all menus can be navigated without a mouse. Browsers only allow reading the controller frame by frame and do not report the moment of a press, so the parry window on a controller is compensated by half a frame.
- **Every device goes through one common layer:** keys, mouse, touch and controller are all turned into the same list of actions. The duel rules do not know what the player is holding, so adding a device later does not touch the duel.
- **Players' old keys:** for anyone who rebound keys, the left-hand key becomes the key for that attack kind, and the right-hand key is dropped.

#### Two attack buttons by touch

*Asked for and approved by the project owner on 2027-01-02, and built. Tasks: group T in [DEVELOPMENT_TASKS.md](DEVELOPMENT_TASKS.md).*

A phone is played with two thumbs only, and four attack buttons beside the others were too many for them. So with **touch** the four attack buttons become two (first only in portrait, since 2027-01-02 in landscape too, asked for by the project owner), in training and in a fight. **Spirit Weaving alone keeps its four** (decided by the project owner), because each spell has its own element and the player has to be able to pick it.

![The buttons today, with Boxing and with Spirit Weaving](docs/phone-buttons.svg)

| Button | Color | Boxing |
|---|---|---|
| Quick | Blue | Straight, Body |
| Heavy | Red | Hook, Uppercut |

- **A picture and no words:** speed lines for quick, a burst for heavy (asked for by the project owner). The color says the rest: the same blue and red as the two kinds of attacks everywhere else. Each keeps its place, so it can be found without telling the colors apart, and has a name for screen readers.
- **Pressing again and again alternates** between the two moves of that kind. After about a second of rest it starts from the first again, like the hands do.
- **The hands change at random** (decided by the project owner): the same hand throws one, two or three punches in a row, drawn at random, then the other hand takes over. Together with the alternating moves, mashing one button looks like a real combination instead of a machine. It costs nothing: one random number every few punches.
- **The four spells lie along the sweep of the right thumb:** the quick pair low with a blue rim, the heavy pair high with a red one, round buttons with the picture of the spell and no words. Blue low and red high is the same place as with Boxing, so changing stance in a fight does not move anything under the thumb.
- **The stance decides the moves:** the button takes the stance's moves of that kind from the table that exists (`type` in `KINDS`), so a new stance needs no extra work. A stance can ask to keep four buttons.
- **The space that is freed** goes to bigger buttons, not to new ones.
- **The left thumb mirrors the right one in a fight** (asked for by the project owner): guard low and largest, dodge above it, stance switch small at the top, where it is not hit by mistake. Pictures only, no words. They stay in place when there is no second stance to switch to. In training and when it is time to finish, the finisher pictures keep their square block.
- **Nothing else changes:** keyboard and controller keep four attacks, tapping the bag or the boss still works, picking up a controller swaps the buttons at once. The choice of move is made in the button layer and ends in the same `press(id)`, so the fight rules know nothing about it.

**Watch out when building:**

- **A hand needs time to come back:** about 0.18 seconds after a Straight, 0.26 after an Uppercut. When the drawn hand is still busy the other one punches, as `takeHand` does now, so fast mashing never gets slower or loses a punch; the run of the same hand is just cut short.
- **Random, but repeatable in tests:** the function that picks the hand gets its random numbers from outside, like the fight rules do.
- **The top button reaches higher than before,** about 215 instead of 146 pixels from the bottom edge. The hint moves up above it; the boss keeps its size.
- The tutorial cards, the Guide and the hints name single attack buttons. In this layout they must show the blue or the red button instead.

**The guard button turns steel-colored** and keeps its shield picture (decided by the project owner on 2027-01-02). It was blue, so there would have been two blue buttons: a blue flash of the boss means "parry", and a player in a hurry might hit the blue attack button instead. Blue and red are for attacks only. The button looks the same in every layout, so it is one button to learn.

#### Bars and pause

*Asked for and approved by the project owner from pictures, and built. Tasks: group U.*

- **The bars face each other at the top,** the player left and the boss right, as in a fighting game, so nothing lies over the hands and the boss. Each side has its picture, name, health, and stamina or posture. The player's come from the profile; without a name it says "Player".
- **Equal room on both sides,** the pause button alone in the top right corner: a rounded square, outlined like the other icons. Upright, picture and name stand above the bars so the bars stay long enough to read; sideways the picture stands beside them.
- **Hidden while the tutorial cards are open** (asked for by the project owner): only the boss and the card.
- **When the boss's posture breaks** its full bar runs out with the time left until the boss recovers, so the player sees how long it stays open.
- **Pause menu:** Keep fighting, Fight again, Settings, Give up. Settings opens over it and comes back to it.
- **No Guide while playing,** only on the opening screen.

### Element counters

The right element multiplies damage and posture by 1.5; being countered multiplies by 0.7; everything else is unchanged. The factors are that small so that a wrong element pick can still win with good parrying. Hitting with the right element must be visible at once: sparks change color, with their own text and sound, without a flash.

While there is no Earth, the ring has two gaps: **Water is not countered by any element yet**, and **Lightning does not counter any element yet**. So the first release has no Water boss, and Lightning is not temporarily linked to Water, so players do not have to relearn later.

**Keep it simple.** The whole system has one rule: every element beats exactly one element and loses to exactly one, namely its neighbors in the ring. No cross table, no two elements at once, no exceptions. The number of elements stops at five, six at most.

**Easy to replace, easy to add.** Everything lives in one file, `combat/elements.ts`:

```ts
/** The order is the rule: each element beats the one right after it, the last beats the first. */
export const RING = [
  { id: 'water',     ready: true,  color: '#2f9bff', icon: '…', sound: '…', spark: '…' },
  { id: 'fire',      ready: true,  /* … */ },
  { id: 'wind',      ready: true,  /* … */ },
  { id: 'lightning', ready: true,  /* … */ },
  { id: 'earth',     ready: false, /* … */ },   // slot reserved, not shown in the game yet
];
export const POWER = { strong: 1.5, weak: 0.7, neutral: 1 };
```

| To | Just |
|---|---|
| Change which element beats which | Reorder the lines |
| Add an element | Add a line at the right place in the ring |
| Open a reserved element | Change `ready` to `true` |
| Replace an element with another | Edit that line, keep the `id` so players' saves do not break |
| Change the strength of the counter | Edit `POWER` |

For that to work, the code must follow three rules:

1. Outside this file, nothing is written like "if it is the Fire element then…". Code only asks `matchup(a, b)` and takes color, sound and sparks from the table.
2. The preparation screen, icons, guide and the "what element the boss fears" hint are generated from the table.
3. Bosses, Spirit Weaving spells and rewards only record the element's `id`.

An automated test reports an error if, after editing the table, a reward points to an element that is not open. A boss whose counter the player cannot have yet is allowed: boss 2 is meant to be like that.

### Three stances

| Stance | Role | Quick | Heavy | Guard |
|---|---|---|---|---|
| Boxing | Balanced, easiest | Jab, Cross, Body | Hook, Uppercut | Gloves up, widest parry window |
| Spirit Weaving | Many elements, about 25% lower damage | Wind, Water | Fire, Wire | Forms a seal to raise a shield |
| Sword (new) | High damage and posture, harder | Horizontal cut, diagonal cut, thrust | Vertical chop, charged cut | Deflects with the blade, narrow parry window but big reward |

Bare Knuckle is a look of Boxing because the moves are identical, and nothing about them changes. In training mode it can still be selected as before.

### Three bosses

The full design of each boss, with drawings, is in [docs/bosses/](docs/bosses/README.md).

| | Woodclad | Thunder-armored Guardian | Fire Swordsman |
|---|---|---|---|
| Element, fears | None | Lightning, fears **Wind** | Fire, fears **Water**. Phase 2 switches to Lightning, fears **Wind** |
| Teaches the player | Watch the tell, parry | Read the guard, break it with heavy attacks | Switch stance mid-fight, quick strings, feints |
| Look | Already done | Big, slow, hollow armor with a storm inside, bronze drum shield | Slim, fast, long sword, a wanderer whose straw hat is on fire |
| Phase 2 | Faster, adds guarding | Shield breaks, strikes with both hands | Changes element, changes arena color and music |
| Reward for winning | To be settled | **Spirit Weaving** stance and **Lightning** element, the first of each that the player wins | To be settled with the boss, see below |

**Elements are earned the hard way** (decided by the project owner, 01/01/2027). The player starts with none and boss 1 gives none, so boss 2 has to be beaten without a counter. Only then comes the first element, Lightning. Element slots stay locked until the player owns one.

**Story** (direction chosen by the project owner, 02/01/2027): "The ring in your head". Each boss is a feeling the player has bottled up, told in one line at a time. These three are only the first chapter; more bosses follow after the first release. Lines, rules and ideas for later bosses: [docs/STORY.md](docs/STORY.md).

Still open, to settle before boss 2 and boss 3 are built:

- **What boss 1 gives,** and which boss gives the Sword. Spirit Weaving comes from boss 2 (decided by the project owner), so its Wind spell cannot be used to counter boss 2 the first time. The game still gives it for boss 1 (`reward` in `src/bosses/catalog.ts`): change that together with boss 2.
- **What Lightning is for.** It beats only Earth, which is not in the first release, and it is neutral against the planned boss 3 (Fire, then Lightning). Suggested: open Earth and give it to boss 3, so the element won from boss 2 pays off at once.
- **What boss 3 gives,** and where Fire, Wind and Water come from.

## 3. Refactor

### Why it must come before the second boss

- About 50 files share one namespace and run in file name order. Duplicate names or wrong order only show up at run time.
- 12 finisher files touch `game` directly about 190 times; 8 of them touch `bag` about 100 times.
- The parry prototype already had to squeeze about 30 `if(duel.on)` style spots into shared files. Every boss adding that kind of thing would get out of control.

### Target structure

```
src/
  core/        math, time, seeded randomness, events, language, storage
  engine/      webgl, sound, camera, effects, input, loading and baking in the worker
  combat/      pure rules: attack types, elements, parry, posture, stamina, hype. No drawing, no sound
  target/      whatever stands in front: bag or boss, one common interface
  bosses/      one folder per boss
  stances/     one folder per stance
  finishers/   one folder per finisher
  scenes/      opening, map, preparation, duel, results, training
  ui/          health bars, buttons, settings panel, guide
```

Dependency rules: `combat` does not know about `engine`; `finishers` and `stances` only know `target`, not whether it is a bag or a boss.

### The two most important interfaces

```ts
/** What the player is hitting. The bag and every boss follow this interface. */
interface Target {
  pose: Pose;                                  // position, orientation; moves aim by this, read only
  surface(angle: number, y: number): Vec3;     // point on the surface for the hand to touch
  react(e: HitResolved): void;                 // receives the hit event, picks its own reaction
  hold(by: string): Hold;                      // a finisher borrows the right to set position: lift, toss, drag
  draw(frame: Frame): void;
}

/** A boss is mostly data; only the body and special moves need code. */
interface BossDef {
  id: BossId; name: Text; element: Element; hp: number;
  body: BodyDef;                               // blocks, joints, colors, poses
  attacks: Record<string, AttackDef>;          // attack type, wind-up, tell, damage, path
  phases: PhaseDef[];                          // health threshold, element, speed, set of strings, music
  reward: Reward;
  lessons: Lesson[];                           // pre-fight tutorial cards: clip and text
}
```

### Separating moves and targets with events

Today a finisher pushes the bag itself, bursts the bag itself, counts score itself and plays sound itself. So adding a boss means editing every finisher. After the refactor, **a move only says "what I just hit with", and the target decides how to react**.

```
Move / Finisher ──Hit──▶ Duel rules ──HitResolved──▶ event queue ─┬─▶ Target: recoil, crack, burn, break
  (data)                (hit? blocked? parried?                  ├─▶ Visuals: sparks, marks on the body
                         counter? damage?)                       ├─▶ Sound, rumble
                                                                 ├─▶ Camera, slow motion
                                                                 └─▶ Score, combo, hype, health bar
```

```ts
/** What a move emits: only describes the blow, does not know whether the target is a bag or a boss. */
interface Hit {
  move: string; by: 'player' | 'boss';
  type: 'fast' | 'heavy' | 'grab'; element?: Element;
  at: Vec3; dir: Vec3; power: number;
  effect: 'blunt' | 'slash' | 'pierce' | 'burn' | 'freeze' | 'shock' | 'crush';
  final?: boolean;                             // the finishing blow of a finisher
}
/** The duel rules' answer. Every system listens only to this. */
interface HitResolved extends Hit {
  result: 'hit' | 'blocked' | 'parried' | 'dodged' | 'countered';
  damage: number; posture: number; kill: boolean;
}
```

Six rules, following how action games usually do it:

1. **A move is data plus a timeline.** Each move declares its marks (release, contact, final blow) and emits an event at each mark.
2. **Rules live in one place only.** Hit or miss, damage and counters are all computed in `combat/`. Moves and targets do not compute them.
3. **Reactions are chosen by tag, not by move name.** A target has an `effect` → reaction table and a default reaction. Adding a new move does not require editing bosses, adding a new boss does not require editing moves. If a move and boss pair needs its own scene, declare one overriding line.
4. **Finishers borrow control.** Lifting, tossing or dragging the target is continuous motion, events are not enough. A finisher requests `hold()`, sets position through it, and the right is returned by itself when the move ends or is cancelled.
5. **Events are processed within the same frame, in a fixed order.** A punch must not lag a frame, and a replay gives exactly the same result so it can be tested. Use them only for one-off happenings; things that change continuously, like position, are read directly.
6. **Objects are built by composing parts.** A boss is body, move set, reaction table and element, composed rather than inherited through many layers. No full ECS architecture: the game is only 1vs1, ECS suits hundreds of objects and here only adds clutter.

### Steps

Work on the `refactor` branch, split from `thu/parry`. After each step the game still runs fully and is committed separately.

| Step | Work | Done when |
|---|---|---|
| **R0. Safety net** | Install Node.js. Move the test suite in the temporary folder into `tests/`: run all 11 finishers, play the duel with a bot, capture frames at fixed points with a fixed seed, measure frame time | One command produces the baseline images and numbers for later comparison |
| **R1. Vite, no code changes** | Vite concatenates files exactly like `build.mjs`; a dev server that reloads by itself | The game is identical, images match the baseline |
| **R2. Split into modules** | Write a tool that finds shared names and generates `import`/`export`; rename to `.ts`, loose types. Variables assigned from other files are gathered into objects | No global variables left, the type checker reports no missing names |
| **R3. Worker** | The graphics and sound building code is currently cut out of the source text with `//@dung` markers. Turn it into real modules the worker `import`s itself. Storage uses a version number per item | The second visit is still as fast as today; editing one item only rebuilds that item |
| **R4. Separate moves and targets** | A typed event queue; moves emit `Hit`, rules return `HitResolved`; the bag and Woodclad both follow `Target` and react by themselves; sound, visuals, camera and score switch to listening for events | Finishers and stances no longer touch `bag`, `duel`, score or health bars; a dummy target can be added without editing any move; 11 finishers work with both bag and boss; visuals unchanged |
| **R5. Duel rules and screens** | Extract the rules into `combat/` with its own tests; build the scene switcher; gather options and progress into a versioned save | Switching between the two modes many times leaks no state; players' old settings are intact |
| **R6. Strict types, on-demand loading, docs** | Turn on strict type checking for `core`, `combat`, `target`, `bosses`. Each finisher, stance and boss is its own download chunk. Rewrite the AI docs | The first visit downloads less than today (2.1 MB in one file now); the docs have a template for adding a boss |

R2 and R4 are the two heaviest and riskiest steps. Finishers are **not rewritten**, only the way they call things changes; visuals and timing must stay exactly the same.

### Publishing after Vite

Today the public site serves `index.html` from `main` directly. With many chunks, GitHub Actions should build and publish. This needs **the repository owner to change one setting in Pages**. Until that can be done, keep committing the built version as today. `sw.js` must also be fixed so offline play works with multiple files.

## 4. Content, after the refactor

| Step | Work | Needs first | Done when |
|---|---|---|---|
| **N0. Buttons and controller** | Four attack buttons with alternating hands, a common action layer, controller, rearranged phone buttons, migrating old keys, updating the key table and guide | R5 | Training mode is fully playable with keyboard, controller and touch; moves, power and sound are unchanged |
| **N1. Menu** | Opening screen, map, results, pause, saving progress, fully usable with a game controller: stick or D-pad moves between items, one button selects, one goes back | N0 | Complete a full loop with boss 1; progress is remembered after closing and reopening |
| **N2. Attack types and dodge** | Assign Quick, Heavy to all moves; boss 1 can guard and grab; dodge button, perfect dodge; interrupt, guard break and deflect effects; illustrated tutorial screen and boss 1's five cards | N0 | A bot playing the right answers wins clearly faster than a random mashing bot; a parry-spam-only bot and a dodge-spam-only bot both lose |
| **N2b. Skill menu, Settings** | Skill menu with stances and finishers, photo button only in Training, Settings in three tabs, Guide texts updated | N2 | Old saves keep their finishers, stance and photo; every control can be reached without a mouse; the photo cannot be reached outside Training; layout fits at the 10 tested screen sizes |
| **N3. Elements, stance switching** | Preparation screen (reuses the Skill menu's cards), attaching elements, the existing stance switch button limited to the two stances brought, colors and sounds for each element | N2b | Smooth stance switching mid-fight, on phones too. Try reordering and adding a fake element to the table: the game runs correctly without editing any other code file |
| **N4. Sword stance** | Held sword, slash paths, deflect, sound; sheathing the sword when a finisher needs bare hands | N2 | All four attack kinds for both sides, 11 finishers work from this stance |
| **N5. Boss 2** | Guard break tutorial card, shared body framework extracted from boss 1, shield, guarding, its own arena and music | N2 | Beatable with heavy attacks, very hard with quick punches only |
| **N6. Boss 3** | Element change tutorial card, feints, quick strings, changing element mid-fight | N3, N5 | The final fight forces the use of both stances |
| **T. Two attack buttons** | Touch: one blue button for quick attacks, one red for heavy, each alternating between its two moves | N2 | Training and a whole fight are comfortable with two thumbs; keyboard and controller are unchanged |
| **D. Difficulty modes** | Timing windows out of `TUNING` into a table with a row per mode, then Pure Leisure and Overpressure in Settings | N2 | After the refactor the fight is identical; then right answers win in both modes, mashing loses in both, and Pure Leisure is clearly more forgiving |
| **N7. Polish** | Balance difficulty, ranking, test on real devices, Firefox, Safari, loading on a slow network | Everything | Meets the list in section 5, merged into `main` |

**Can run in parallel:** N1 with N2 (after N0); then N4 with N5. Each lives in its own folder so they rarely collide.

**Milestones to play-test before going on:**
1. After R6: the game must be unchanged.
2. After N2: are attack type counters fun. If not, fix the rules before making more bosses.
3. After N5: are the two bosses really different.
4. After N7: before release.

### Cloud save (Supabase)

*Plan agreed with the project owner on 02/01/2027. L1 to L5 are done: profile screen, signing in, syncing, deleting the account (`src/cloud/`, `src/ui/profile.ts`, `src/ui/account.ts`, `supabase/`, `privacy.html`).* Front end and Supabase only, no server of our own. Not tied to N3 to N7.

**Principles**

- **Local storage stays the main save.** The game reads and writes it exactly as today and never waits for the network. Without internet, or with Supabase down, nothing changes for the player.
- **Signing in is optional,** only for players who want their progress on another device.
- **Sync happens in the menus, never during a fight.** Changes made offline are sent once the connection is back.
- **Loaded after the game has started,** so the loading screen does not get longer. The single-file `index.html` opened from disk has no sign-in.

**What is saved**

| Group | Contents | When two devices differ |
|---|---|---|
| Profile | Name, picture chosen from the ones in the game. No uploads | The newest change |
| Progress | `progress` (per boss: wins, rank, best time), `best` (longest combo), `taught` (tutorials seen) | Merged: the better result wins, wins add up |
| Settings of the player | Language, sound, screen shake, hit words, text of Punch Seriously, stance, the two stances of a duel, three finishers, `binds`, `padBinds` | The newest change. Each setting on its own; a key layout is always taken whole |
| This device only | Smooth edges, button style, show attack and finisher buttons, vibration, photo on the bag with `photoCfg` | Never sent |

The photo stays on the device because the README promises it is not sent anywhere.

**How merging works.** The device remembers the copy it last synced. Comparing the local save and the cloud copy with it shows who changed what, so no clocks are needed and wins are never counted twice. Something changed on both sides since then takes the one synced last. Wins are counted per device inside the cloud copy (`won`), so sending the same win twice changes nothing. At the first sign-in there is nothing to compare with yet: settings the account already has win over those of the device, progress is merged. The cloud copy has the same version number as the local save, so the steps in `save.ts` upgrade both, and the local save did not need a new version; a copy from a newer game is never overwritten by an older one.

**Sign-in: Google only.** No mail server is needed.

- Email sign-up is left out: it needs confirmation and password letters, and the sender built into Supabase only sends 2 an hour, to members of the project.
- Anonymous accounts are left out: the session lives in the same browser storage as the save, so losing one loses both.
- The first sign-in on a device merges the progress made there as a guest into the account. Signing out brings back an empty guest save, so people sharing a device do not mix. It always works: what could not be sent stays parked on the device and is sent when the same player signs in there again.

**In Supabase**

- One table, `saves`, with one row per player and a size limit of 32 KB. Created by `supabase/setup.sql`. First planned as two tables; the profile now sits inside the save, so one write is either complete or did not happen. A public list of players would get its own table later.
- The row has a counter, `rev`. A write names the one it read, so a slower device never overwrites a faster one: it reads and merges again. The database itself refuses a save from an older game.
- **Row level security:** a player reads and writes only their own row. The publishable key inside the page is public, so these rules are the real protection. The secret key and the Google client secret never go into the repository, the page or a chat.
- Deleting the account also deletes the player's row. The save on the device stays, as the save of a guest.
- **Results come from the player's own browser and can be faked.** Fine for a personal save; a public leaderboard would need checks on a server.
- Supabase keeps the player's Google email. Say so at the sign-in button and in the README.

**Profile screen,** opened from the opening screen: name, picture, achievements, sync state, sign in or out, delete the account with its data.

| Step | Work | Needs the project owner | Done when |
|---|---|---|---|
| **L1** | Split the save into groups, write the merge rules. No network | | Unit tests cover two devices, offline changes, repeated syncs and old saves; existing players keep everything |
| **L2** | SQL file with tables and access rules, step-by-step setup guide | Create the Supabase project and the Google OAuth client; hand over the project address and the publishable key only | `supabase/check.sql` says ok on every line in the real project |
| **L3** | Sign-in and sync, as a package loaded late | | Works with the network cut at any moment; loading is not slower |
| **L4** | Profile screen in both languages, with keyboard, controller and touch; a short privacy page | Look at it | Layout fits at the tested screen sizes |
| **L5** | Two devices on one account, no network, Supabase paused, a real phone | Try it on a phone | All of the above hold on the public page |

**Good to know** (checked 02/01/2027, look again before L2)

- The free plan has 500 MB and 50,000 users a month. At an estimated 2 to 5 KB a player, the number of users runs out long before the space.
- The free plan pauses a project that is hardly used for a week, after a warning by email. The game goes on with the local save until the owner turns it back on. Paid plans start at 25 USD a month and do not pause.
- A new Google OAuth client is in testing. The limit of 100 listed people does not apply to an app that only asks for name, email and profile picture, like this one. Publishing before the release is free but needs a link to a home page and a privacy policy.
- Google's sign-in page shows the address the player returns to, until Google has verified the brand. So Google returns straight to the game's page with a signed token instead of going through `xxxx.supabase.co`. The name `j Duel Zone` appears only after a brand verification: free, but it needs a home page and a privacy policy on a domain of our own, and it is not clear that `github.io` counts.

### After the first release

In suggested order: the Earth element with an Earth boss (fears Lightning) and a Water boss (fears Earth) to close the five-element ring, Android packaging with Capacitor, a PC version with Electron, a fourth stance (hammer or spear), daily challenges. The first release has no online play, shop or skill tree.

## 5. Standards for every step

- **Speed:** no more than 12 ms on average, the slowest 5% of frames no more than 20 ms on an integrated AMD card. The duel currently averages 4.2 ms, so each boss has plenty of room for effects.
- **No stutter at key moments:** all shaders for a fight are pre-warmed before the fight starts. The prototype once stuttered 0.4 seconds at the first parry because this step was missing.
- **Parry readable at a glance:** every attack has a tell and a warning sound, even with sound off or reduced motion on.
- **Training mode unchanged:** screenshots and numbers compared with the baseline from R0.
- **Phones:** all buttons fit in portrait and landscape and do not cover the boss's tell.

## 6. Risks

| Risk | Mitigation |
|---|---|
| A finisher's visuals or timing drift without anyone noticing | Baseline images and numbers from R0, compared after every step |
| Storage breaks when the versioning scheme changes, and players have to rebuild everything | R3 is done on its own, measuring the first and second visits before moving on |
| `main` changes during the refactor | Freeze `main`. Urgent bugs get a small fix on `main`, then carried over to the `refactor` branch |
| Two layers of counters confuse newcomers | Boss 1 teaches only parry, boss 2 teaches attack types, only boss 3 needs elements too. Elements are locked against boss 1. The preparation screen shows what the boss fears |
| Too many buttons on a phone | Eight attack slots become four, finishers show only at finishing time, leaving room for Guard, Dodge and Switch stance |
| Cloud sync overwrites newer progress, or the data shape changes after the database exists | Standardize the data first; merge achievements instead of replacing them; local storage stays the main store |
| Existing players are used to the left and right button pairs | Keep move power and timing, announce the new button set once, carry over custom keys |
| Three kinds of tells get confusing | Each differs in color, wind-up pose and sound, and they are introduced one at a time, not all at once |

## 7. My own picks, change them if you don't like them

1. Names, elements, looks and rewards of bosses 2 and 3.
2. Spirit Weaving's Wire counts as the **Lightning** element, because the other three spells are already wind, water and fire. In the first release this spell does not counter any element yet, so it is made up for with the ability to pull the boss off balance.
3. The player starts with Boxing; the other two stances and the elements are rewards. Training mode still has everything open from the start.
4. Element counter factors 1.5 and 0.7, and a cap of six elements.
5. Finishers have nothing to do with elements, pick them by taste.
6. (Decided by the project owner) Bare Knuckle is a look of Boxing.
7. The key and controller button layout in the Controls section.
8. The name "grab" and the yellow color for attacks that cannot be parried.
