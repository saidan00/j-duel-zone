# Task list

Broken down from [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). The reasons and design are in the plan; this file is only for following along and ticking off. Work from top to bottom; a task marked *needs* must wait for that task to finish. Every major step ends with a **Milestone check** line: do not move to the next step until it passes.

## Done

- [x] Parry prototype: opponent, guard, parry, posture, five hype tiers, finishing with a finisher
- [x] Blue tell for quick attacks, red for heavy attacks

## Part 1. Refactor

### R0. Safety net
- [x] R0.1 Install Node.js LTS, create the `refactor` branch from `thu/parry`
- [x] R0.2 Move the test suite from the temporary folder into `tests/`, runnable with one command
- [x] R0.3 Fix randomness and the clock during tests, so two runs produce the same picture
- [x] R0.4 Baseline: 11 finishers, 3 stances, the duel, landscape and portrait screens. No stored images; instead run the original at commit `2ad4e69` side by side with the new version
- [x] R0.5 Baseline numbers (your machine, Chrome): first game load 2.7 seconds, second 0.8 seconds, page 2.1 MB. Re-measure with `tests/load.mjs`. Frame time: not re-measured, the old figure on an AMD card is 4.2 ms on average during the duel
- [x] **Milestone check:** two consecutive runs give identical images

### R1. Vite
- [x] R1.1 Create `package.json`, `tsconfig.json`, Vite config
- [x] R1.2 Concatenate files and embed `@b64` data exactly like `build.mjs`
- [x] R1.3 Dev server reloads by itself when code changes
- [ ] **Milestone check:** images match the baseline

### R2. Split into modules
- [x] R2.1 Write a tool listing the shared names and which file uses which
- [x] R2.2 Gather variables assigned from other files into objects
- [x] R2.3 Remove places where two files need each other at load time
- [x] R2.4 Generate `import`/`export`, rename to `.ts`, arrange into the new folder structure
- [ ] **Milestone check:** no global variables left, no missing names, images match the baseline

### R3. Worker
- [x] R3.1 Turn the `//@dung` blocks into modules the worker loads itself
- [x] R3.2 Storage keyed by a version number per item, cleaning up old items by itself
- [x] R3.3 Keep a fallback for browsers that do not allow the worker to run
- [x] **Milestone check:** the second visit is no slower than the baseline

### R4. Separate moves and targets
- [x] R4.1 `Hit` and `HitResolved` types and the event queue, with an ordering test
- [x] R4.2 `Target` interface, reaction table by tag; the bag follows it first
- [x] R4.3 Regular moves of the three stances emit `Hit` instead of pushing the bag themselves
- [x] R4.4 Sound, visuals, camera, score, combo switch to listening for `HitResolved`
- [x] R4.5 `hold()`: borrows the right to set position, returns it by itself when the move ends or is cancelled
- [x] R4.6 Convert each finisher to `Hit` and `hold()`, one commit per move
- [x] R4.7 Woodclad follows `Target`, with its own reaction table
- [x] R4.8 Dummy target in the test suite: every move can hit it without any move being edited
- [x] **Milestone check:** finishers and stances no longer touch `bag` or `duel`; 11 finishers work with both bag and boss; visuals match the baseline

### R5. Duel rules and scene switching
- [x] R5.1 Extract the rules into `combat/`, independent of drawing and sound, with tests
- [x] R5.2 Scene switcher: enter, leave, clean up state
- [x] R5.3 Save with a version number, migrating old settings by itself
- [x] **Milestone check:** switching between the two modes 20 times leaks no state

### R6. Strict types, on-demand loading, docs
- [x] R6.1 Turn on strict type checking for `core`, `combat`, `target`, `bosses`
- [x] R6.2 Split each finisher, stance and boss into its own download chunk
- [x] R6.3 Fix `sw.js` so offline play works with multiple files
- [x] R6.4 New publishing: `.github/workflows/pages.yml` builds and deploys the multi-file version on every push to `main`
- [x] R6.6 Fix `tools/bake-forest.js` (the forest image build tool)
- [x] R6.5 Rewrite `AI_IMPLEMENTATION_GUIDE.md` and `README.md`
- [x] R6.7 Convert the remaining Vietnamese comments, docs, tool and test output to English (rule in `CLAUDE.md`). Do all `*.bake.ts` comments in one release: they change the hash, so players rebuild their kept items once
- [x] **Milestone check, you play-test:** the game is unchanged, the first visit downloads less than 2.1 MB

## Part 2. Content

### N0. Buttons and game controller
- [x] N0.1 A common action layer for keys, mouse, touch, controller
- [x] N0.2 Four attack buttons, hands alternating
- [x] N0.3 Rearrange phone buttons, portrait and landscape (the cell beside guard is kept for dodge, N2)
- [x] N0.4 Controller: detection, rumble, button mapping, parry timing compensation (`Esc` and Menu / Options open Settings)
- [x] N0.5 Migrate players' old keys, update the key table and guide
- [ ] **Milestone check:** training is fully playable with keys, touch and a real controller

### N1. Menu *(needs N0)*
- [x] N1.1 Opening screen and mode selection
- [x] N1.2 Boss map, locking and unlocking
- [x] N1.3 Results screen, ranking, rewards (the element part of a reward comes with N3)
- [x] N1.4 Pause, save progress, navigate menus with a controller (the pause screen is Settings with a row of fight buttons on top)
- [ ] **Milestone check:** complete a full loop; progress is remembered after closing and reopening

### N2. Attack types and dodge *(needs N0)*
- [x] N2.1 Assign Quick, Heavy to all player moves
- [x] N2.2 Interrupt heavy attacks with quick attacks
- [x] N2.3 The boss can guard: guard break, deflect and counterattack (boss 1 guards only once or twice, in phase 2; the card that teaches it comes with boss 2)
- [x] N2.4 Dodge button, perfect dodge, the cost of dodging
- [x] N2.5 Grab attack: pose, yellow tell, sound, slightly gray screen
- [x] N2.6 Illustrated tutorial screen, boss 1's five cards, replayable
- [x] N2.7 Test bots (`src/combat/bots.test.ts`, `tests/duel-play.mjs`): parry spam loses, dodge spam loses, playing correctly wins
- [ ] **Milestone check, you play-test:** are counters and dodging fun. If not, fix the rules first

### N2b. Skill menu and a smaller Settings *(needs N2)*
- [x] N2b.1 Skill menu: stance cards, three finisher slots, preview that returns to the menu; opened from the opening screen and from Training
- [x] N2b.2 Photo on the bag: a corner button in Training only, gone from Settings
- [x] N2b.3 Settings in three tabs: General, Controls, Display; the pause buttons stay above the tabs
- [x] N2b.4 Guide texts, README, tests (old saves, controller walk, 10 screen sizes)

### N3. Elements and stance switching *(needs N2b)*
- [x] N3.1 One-file element table, with tests (`src/combat/elements.ts`, not yet wired into the duel)
- [x] N3.2 Preparation screen, built from the Skill menu's cards: 1 or 2 stances (Bare Knuckle is a look of Boxing), 3 finishers, element slots shown locked
- [ ] N3.2b Together with boss 2: element slots that open (can be left empty, locked against boss 1), the boss's element and what it fears, elements counting in the fight, Spirit Weaving as the reward of boss 2
- [x] N3.3 In a duel, the switch button (already there: `Q`, LT / L2, the corner button, the one above Guard on phones) goes between the two stances brought, instead of every unlocked one; hidden with one stance
- [ ] N3.4 Sparks, text, sound for the four elements, without any flash
- [ ] N3.5 Per-spell elements for Spirit Weaving
- [ ] **Milestone check:** reordering or adding a fake element needs only a table edit

### N4. Sword stance *(needs N2, runs in parallel with N5)*
- [ ] N4.1 Sword model, sword-holding hands, idle pose
- [ ] N4.2 Four attack kinds for both sides, slash paths, sound
- [ ] N4.3 Deflect with the blade
- [ ] N4.4 Sheathe the sword when a finisher needs bare hands
- [ ] **Milestone check:** 11 finishers work from this stance

### N5. Boss 2, Thunder-armored Guardian *(needs N2)*
Design: [docs/bosses/guardian/](docs/bosses/guardian/README.md), approved on 2027-01-02. No code yet.

- [ ] N5.1 Extract a shared body framework from boss 1
- [ ] N5.2 Body, shield, move set
- [ ] N5.3 Phase 2, arena, music
- [ ] N5.4 Guard break tutorial card
- [ ] **Milestone check, you play-test:** are the two bosses really different

### N6. Boss 3, Fire Swordsman *(needs N3, N5)*
- [ ] N6.1 Body, sword, quick move set
- [ ] N6.2 Feints between the three tell colors
- [ ] N6.3 Phase 2 changes element, arena, music
- [ ] N6.4 Feint and element change tutorial card
- [ ] **Milestone check:** the final fight forces the use of both stances

### T. Two attack buttons by touch *(needs N2; see "Two attack buttons by touch" in the plan)*
- [x] T1 *You:* color of the guard button: steel, with its shield picture, decided on 2027-01-02
- [x] T1b *You:* layout in [docs/phone-buttons.svg](docs/phone-buttons.svg) approved, with a picture on the two buttons
- [x] T2 Choosing the move and the hand: quick and heavy each alternate between the stance's two moves of that kind and start over after a rest; the same hand throws 1 to 3 in a row at random, a busy hand passes to the other; pure, with unit tests, in `src/stances/turn.ts`
- [x] T3 The two buttons: touch in portrait only, blue and red, no words, bigger than today, in training and in a fight; swaps at once when the phone is turned or a controller is picked up
- [x] T3d The same round buttons in landscape: two attacks (four for Spirit Weaving), guard, dodge and stance along the left thumb
- [x] T3a Spirit Weaving keeps four round buttons along the sweep of the thumb: quick pair low, heavy pair high
- [x] T3b Guard button in steel instead of blue, in every layout, pressed state too
- [x] T3c Guard, dodge and stance switch along the sweep of the left thumb, larger pictures and no words; guard and dodge no longer shrink with a single stance
- [x] T4 Tutorial cards, Guide and hints show the blue or red button in this layout, in both languages
- [x] T5 `tests/input.mjs`: layout at every size, both buttons alternate, four buttons with keys and controller; `AI_IMPLEMENTATION_GUIDE.md`
- [ ] **Milestone check, you play-test:** on a real phone with two thumbs, a whole fight without hitting the wrong button, upright and sideways

### U. Bars and pause *(needs T; see "Bars and pause" in the plan)*
- [x] U1 *You:* layout and pause icon chosen from pictures
- [x] U2 Bars facing each other at the top with picture and name of both, every screen shape; hidden while the tutorial cards are open
- [x] U3 Pause button and pause menu with Settings inside, by keys, controller and touch; the Guide only on the opening screen
- [x] U4 `tests/menu.mjs`, `tests/input.mjs`, guide and design guideline

### D. Difficulty modes *(needs N2; asked for on 2027-01-02, see "Difficulty modes" in the plan. No code yet)*
- [ ] D1 Refactor: move the parry and dodge windows out of `TUNING` into a table with a row per mode, handed to a fight when it starts. Overpressure is today's numbers, nothing else changes; unit tests and `compare.mjs duel` show the same fight as before
- [x] D2 *You:* starting mode, rank and names in Vietnamese: decided on 2027-01-02, see the plan
- [ ] D3 Pure Leisure numbers, with unit tests for the limits in the plan, and the test bots run in both modes: right answers win, mashing loses
- [ ] D4 Choice in Settings, General tab, in both languages; saved and synced with the settings of the player (`PLAYER_OPTS`); counts from the next fight. New players start in Pure Leisure, existing players (a save from before this setting) get Overpressure; the result screen shows the mode
- [ ] D5 Guide text, `AI_IMPLEMENTATION_GUIDE.md`, menu and controller tests
- [ ] **Milestone check, you play-test:** Pure Leisure is easier to parry in, yet still feels like the same fight

### S. Story *(direction chosen 02/01/2027, see [docs/STORY.md](docs/STORY.md))*
- [ ] S1 *You:* review the lines
- [x] S1b Where and when the lines appear: agreed, see "Where the lines appear" in the story
- [ ] S2 Four lines per boss, in the hint line during the fight and on the result and defeat screens; boss 1 first, as the pattern for the others
- [ ] S3 Opening over the bag in the dark: once, about 6 seconds, one tap skips it
- [ ] S4 Lines of boss 2 and 3, together with their fights *(needs N5, N6)*
- [ ] S5 End of chapter 1 after the result screen of boss 3 *(needs N6)*
- [ ] **Milestone check, you play-test:** the lines are noticed but never in the way

### N7. Polish *(needs everything)*
- [ ] N7.1 Balance the difficulty of the three bosses, ranking thresholds
- [ ] N7.2 Test on real devices: Android, iPhone, Firefox, Safari, controller
- [ ] N7.3 Measure speed on an AMD card, loading on a slow network
- [ ] N7.4 Update docs, merge into `main`
- [ ] **Milestone check, you play-test:** approve the release

### L. Cloud save with Supabase *(plan agreed 02/01/2027, see "Cloud save" in the plan; not tied to N3 to N7)*
- [x] L0 Settle the data: profile, progress, settings of the player, settings of the device; sign-in with Google only
- [x] L1 Split the save into those groups, write the merge rules, unit tests (`src/cloud/merge.ts`). No network; the local save keeps its shape, so no upgrade step was needed
- [x] L2a SQL file for the table and its access rules, a check to run on the real project, setup guide (`supabase/`), test in a local Postgres (`tests/cloud-sql.mjs`)
- [x] L2b The project exists, the page can reach the table, Google accepts the client, visitors are refused
- [x] L3 Sign-in and sync from Settings; offline changes are sent later; tests against a pretend Supabase (`src/cloud/cloud.test.ts`, `tests/cloud.mjs`)
- [x] L3b *You:* signed in with a real Google account
- [x] L4 Profile screen: name, picture, achievements, sync state, sign out, delete the account; privacy page in both languages
- [x] L5 Two devices, no network, a real phone, deleting the account: tried by the project owner on the public page on 02/01/2027. A paused project and a second account on the same device are covered only by the tests against a pretend Supabase
- [x] **Milestone check:** play offline, go online, open on a second device: nothing is lost; with Supabase unreachable the game plays as today

## After the first release

- [ ] Earth element, an Earth boss, a Water boss
- [ ] Android version, PC version
- [ ] A fourth stance, daily challenges

## Needed from you

| What | When |
|---|---|
| Allow installing Node.js | Before R0.1 |
| Review section 7 of the plan: boss names, rewards, key layout | Before N0 |
| Ask the repository owner to change the Pages setting | Before R6.4 |
| Create the Supabase project and the Google OAuth client; hand over the project address and the publishable key, never a secret key. Steps: [supabase/README.md](supabase/README.md) | Done |
| Play-test at four milestones | After R6, N2, N5, N7 |
| A real phone and controller to test with | N0, N7 |
