# Controls

**Read when:** you change what a button does, where it is, or how it looks.
**Code:** `src/ui/actions.ts` (`ACTIONS`), `src/ui/input.ts`, `src/stances/turn.ts`, `src/style.css`. How it is built: [ui.md](../code/ui.md#input).

Everything here is in the game. ★ marks a decision of the project owner.

Each stance has **four attack kinds, four buttons**. Pressing repeatedly, the hands alternate by themselves: left, right, left. If the hand whose turn it is happens to be busy, the other one attacks; after about a second of rest the turn goes back to the left hand. Every key and controller button can be changed in Settings.

| Action | Keyboard | Controller (Xbox / PlayStation) | Phone |
|---|---|---|---|
| Straight, Hook, Uppercut, Body; or Wind, Water, Fire, Wire | `J` `K` `I` `L` | X Y B A / □ △ ○ ✕ | Two buttons, right thumb: quick and heavy. Spirit Weaving four |
| Guard, parry | `S`, right click | LB / L1 | Left thumb, lowest and largest |
| Dodge | `A` | RB / R1 | Left thumb, above guard |
| Switch stance | `Q` | LT / L2 | Left thumb, small, at the top |
| Three finishers | `Space` `G` `H` | Hold RT / R2, then X, Y, B / □, △, ○ | Three pictures, in a fight only when it is time to finish |
| Pause in a fight, Settings elsewhere | `Esc` | Menu / Options | Top right corner |

- **Keyboard:** the left hand defends, the right hand attacks. On screen the moves lie like the keys, `I` above `K`; with a controller in use they follow its face buttons.
- **Clicking the bag or the boss** hits that spot: the middle alternates the hands, a side uses the hand of that side.
- **Controller:** recognized when a button is pressed, prompts change to its names, rumble follows the hype and can be turned off, every menu works without a mouse. Browsers report buttons once per frame, so the parry window is corrected by half a frame.
- **All devices end in the same list of actions.** The rules of a fight never know which one is used.

## Touch

★ A phone is played with two thumbs, upright and sideways alike, so touch has **two attack buttons**. ★ Spirit Weaving alone keeps four, because each spell will have its own element and the player must be able to pick it.

![The buttons, with Boxing and with Spirit Weaving](phone-buttons.svg)

| Button | Color | Boxing | Picture |
|---|---|---|---|
| Quick | Blue | Straight, Body | Speed lines |
| Heavy | Red | Hook, Uppercut | A burst |

- ★ **A picture and no words,** here and on guard and dodge. The name is there for screen readers.
- **Pressing again alternates** the two moves of that kind, and starts over after about a second of rest.
- ★ **The hands change at random:** the same hand throws one, two or three in a row, then the other takes over, so mashing looks like a real combination. A hand that is still busy passes to the other, so on the punching bag fast mashing never loses a punch. In a fight punches keep [a beat](combat.md#the-rhythm-of-punches). The random numbers come from outside, so tests repeat.
- **The four spells** lie along the sweep of the thumb: quick pair low with a blue rim, heavy pair high with a red one, so blue and red keep their places when the stance changes.
- ★ **The left thumb mirrors the right one** in a fight. The buttons stay in place when there is no second stance.
- ★ **Blue and red are for attacks only.** Guard is steel, dodge dark yellow, in every layout: a blue guard beside a blue attack button would be pressed by mistake.
- ★ **Touch buttons are see-through** and turn solid while pressed.
- The choice of the move is made in the button layer and ends in the same `press(id)`; a stance can ask to keep four buttons with `four:true`.

## Bars

- ★ **The two sides face each other at the top,** the player left, the boss right, each with picture, name, health, and stamina or posture. The player's picture and name come from the profile; without a name it says "Player".
- ★ **Equal room on both sides,** the pause button alone in the top right corner: a rounded square with an outlined picture. Upright, picture and name stand above the bars; sideways beside them.
- ★ **Hidden while the tutorial cards are open.**
