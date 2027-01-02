/* ═════════ STANCES ═════════
   Each stance is a self-contained block, registered with addStance({...}). Finishers do not belong to any stance, every stance can use all of them.
   A new stance is its own downloadable package: declare id, name and icon in catalog.ts, add a description line to stanceAbout in LANG. The picker, on-screen buttons and key table pick it up by themselves.
     id           matches the id in catalog.ts
     kinds        the stance's moves, see below. A move name must not clash with another stance's, unless it reuses that stance's move as is (src/stances/knuckle.ts)
     moves        which move each button slot plays and the button's text: {straight:['straight','Straight'],hook:...,upper:...,body:...}, one button per move, the hands take turns
     four         true: keeps its four buttons on an upright phone, where other stances get one for quick moves and one for heavy ones (KIND_BTN in src/ui/input.ts)
     label(a)     name of a slot in the key table, without it the text from moves is used
     aim(ang,y)   which move a tap right on the bag gives, returns {kind, ang}
     lead         chain of moves piled on before a finisher
     idle(h,t)    hand pose at rest                draw(o,h,ball)   draws one hand
     fist(o,h,at) draws just the fist at point at, finishers that punch with the hands use this one
     arm(o,h)     draws the arm stretched straight behind that fist, used together with fist()
     busy()       whether its own effects are still running. If so step(dt,raw) and drawFx() (behind the hands, in front of the bag) are called, even after switching to another stance
     progs        the stance's own shaders; it cannot be switched to until they are compiled
     warm()       sets up the effects for one dry run while idle, returns a cleanup function
   Each move in kinds:
     glyph, tint  drawing on the button, the move's own color (button, impact star), dot, fill: particle color and text color
     out, back    time to swing out and to pull back (seconds)    V  hand speed, decides the force    tone  pitch of the sound
     ang, y       contact point on the bag                    often  the move comes out continuously, the text shows only half the time
     effect       label for the way it hits (blunt, slash, burn, crush...), the target picks its reaction by this label. Default blunt
     mark         mark left on the bag: slash, blade, burn, coil (see src/target/damage.ts)
     twist, pull  spins the bag, pulls the bag toward you    rage   rage multiplier (slow moves get more than 1)
     go(h,power), hit(p,pan)   own sounds on throwing and on hitting, without them the punch sounds are used
   Moves that touch the bag with the hand:
     contact(s)   hand orientation at contact {f: pointing direction, u: back of the hand}, s is -1 left hand, 1 right hand
     path(s,a,b,power)  the two bend points of the hand's path from a to b
   Moves launched from range:
     cast(h,p,idle)     sets the hand (h.pose) itself while p runs from 0 to 1       release(h,c)  lets the spell go, calls strike(moveHit(...)) itself on hitting
     recoil(s)          where the hand jerks to while pulling back */
// @ts-nocheck
import {opts} from '../ui/actions.ts';
import {tr} from '../core/lang.ts';
import {add} from '../core/math.ts';
import {hurry,isReady} from '../engine/webgl.ts';
import {fill,packed} from '../engine/packs.ts';
import {stage} from '../target/target.ts';
import {clonePose,hands} from './hands.ts';
import {CATALOG} from './catalog.ts';
import {audioOn,burst,game,live,renderKeys,renderPads,saveOpts,syncStance,toast} from '../late.ts';
import {ease} from '../core/num.bake.ts';
export const KINDS={},STANCES={},STANCE_LIST=[];export let stance=null;export const setStance=s=>{stance=s};
for(const{load,...s}of CATALOG){STANCES[s.id]=load?packed(s,load):s;STANCE_LIST.push(s)}
export const addStance=s=>{const o=fill(STANCES[s.id],s);Object.assign(KINDS,o.kinds);stance??=o}; // fills in the card declared in catalog.ts

/* Switching stance: both hands go down, switch only once fully out of sight, then bring them up */
export const brought={ids:null}; // in a duel: the one or two stances brought (bring.ts), the button goes between them. null: all of them, as in training. Set by scenes/match.ts
const keep=id=>{if(!brought.ids&&opts.stance!==id){opts.stance=id;saveOpts()}}; // opts.stance is the one used in training
export const swap={to:null,t:0},SWAP_DOWN=.14,SWAP_UP=.24;
export function pickStance(id){
  if(!STANCES[id])return;
  if(id===(swap.to||stance.id)){keep(id);return} // this stance is held for the time being because the chosen one has not loaded: now it is a real choice
  if(brought.ids&&!brought.ids.includes(id))return;
  if(game.busy){toast(tr('stanceBusy'));return}
  if(!isReady(STANCES[id])){hurry(STANCES[id]);toast(tr('stanceLoading'));return}
  keep(id);audioOn();
  if(!stage.hands){stance=STANCES[id];renderPads();renderKeys();return} // in a menu: nobody sees the hands change
  if(!swap.to){swap.t=0;for(const h of hands){h.from=clonePose(h.pose);h.phase='swap';h.t=0;h.queue=h.smear=null}if(live())burst('bandpass',1500,420,1.1,.30,.03,.12)}
  swap.to=id;syncStance();
}
export const nextStance=()=>{const now=STANCES[swap.to]||stance,l=brought.ids?.map(id=>STANCES[id])??STANCE_LIST;pickStance(l[(l.indexOf(now)+1)%l.length].id)};
export function stepSwap(raw){
  if(!swap.to||(swap.t+=raw)<SWAP_DOWN)return;
  stance=STANCES[swap.to];swap.to=null;for(const h of hands)h.t=0;renderPads();renderKeys();
}
export function swapPose(h,idle){
  const e=swap.to?ease(swap.t,0,SWAP_DOWN):1-ease(h.t,0,SWAP_UP),from=swap.to?h.from:idle;
  h.pose=clonePose(from);h.pose.pos=add(from.pos,[0,-1.3*e,.1*e]);if(!swap.to&&e<=0)h.phase='idle';
}

