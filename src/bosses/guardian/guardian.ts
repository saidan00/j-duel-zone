/* ───── Boss 2, the Thunder-armored Guardian ─────
   What it brings to a fight: body, poses, sounds, arena. The fight itself is the same for every boss, see ../shared/duel/fight.ts; its numbers and the rules of its shield are in src/combat/foes.ts.
   Phase 1 only so far, so it is not in the catalog and no build for players contains it; the Test Lab opens it (src/lab/drafts.ts).
   Design: docs/bosses/guardian/README.md */
import {FOES} from '../../combat/foes.ts';
import {tr} from '../../core/lang.ts';
import {laterSounds,live} from '../../engine/audio.ts';
import {bag,pendulum} from '../../target/bag.ts';
import {duel,fighter} from '../shared/duel/fight.ts';
import {duSparks} from '../shared/duel/show.ts';
import {duPlay} from '../shared/duel/sound.ts';
import {arenaP,arenaSun,drawArena} from './arena.ts';
import {FOOT,bodyP,breakShield,drawBody,fistAt,handLight,kick,look,mendShield,placeBody,resetBody,rig,setPose,shieldFace,spring,stepBody,toRig} from './body.ts';
import {victim} from './hurt.ts';
import {dress,looks,shown,undress} from './looks.ts';
import {POSE,SWING,idle,slipped,windUp} from './poses.ts';
import {reach} from './reach.ts';
import {GUARD_LEN} from './sound.bake.ts';
import type {Attack} from './poses.ts';
import type {Song} from '../shared/duel/types.ts';
(laterSounds as (id:string,l:string[],w?:number)=>void)('guardian',Object.keys(GUARD_LEN).map(k=>'guardiansnd:'+k));
/* Nearly only drums: slow and heavy, where boss 1 is quick */
const SONG:Song={bpm:104,vol:.15,bass:[1,1,.891,1],drums:{
  low:{gain:1.1,on:['x.......x.......','x.......x.x.....','x..x....x.x.....','x..x..x.x.x.x...']},
  'guardiansnd:skin':{gain:.80,on:['....x.......x...','....x..x....x.x.','..x.x..x..x.x.x.','x.xxx.xxx.xxx.xx']},
  'guardiansnd:edge':{gain:.26,on:['................','x...x...x...x...','x.x.x.x.x.x.x.x.','x.xxx.xxx.xxx.xx']},
  'guardiansnd:gong':{gain:.30,note:true,on:['................','................','x...............','x...............']}}};
const SHIELD=['sweep','ram'];
let lit=0; // how long the rings of the drum stay lit after the last punch that bounced off
fighter({id:'guardian',progs:[bodyP,arenaP]},{
  foe:FOES.guardian,name:()=>(tr('bosses') as unknown as Record<string,string[]>).guardian![0]!,
  body:{rig,kick,set:setPose,spring,fist:fistAt,local:toRig,fresh(){resetBody();lit=0},flash:(i,k)=>SHIELD.includes(k)?shieldFace():fistAt(i)}, // the whole shield is the tell
  pose:{...POSE,idle,slipped,windUp:k=>windUp(k as Attack),swing:k=>SWING[k as Attack]},
  heft:{punch:13,sweep:11.5,ram:10.5,hammer:8,grab:12},big:['hammer','ram'],reach,
  wind(k,s){if(SHIELD.includes(k))duPlay('guardiansnd:clank',.45,s*.4,k==='ram'?.72:1);else duPlay(k==='hammer'?'heave':'creak',k==='hammer'?.8:.35,s*.4,k==='hammer'?.9:.8)},
  whoosh:k=>({punch:[.75,1],sweep:[.95,.80],ram:[1,.64],hammer:[1,.72],grab:[1,.80]} as Record<string,[number,number]>)[k]!,
  react:{blunt:{back:.7,twist:.7},slash:{back:.5,twist:1.05,chip:[1,.74,.38]},burn:{back:.75,twist:.5,chip:[1,.45,.10]},crush:{back:-.4,twist:.55}}, // heavy: it gives way less than boss 1
  bounce(at,s){lit=.9;kick(10,-3.2);kick(14,s*1.1,.5);duSparks(at,9,2.3,[1,.74,.36],s);if(live())duPlay('clink',.95,s*.2,duel.s.poked?1.12:1)}, // the drum booms, higher the second time
  struck(at,s,{power,shut,open}){if(!shut&&live())duPlay('guardiansnd:bell',Math.min(.75,.20+.20*power)*(open?1.2:1),s*.3,open?.84:1);if(!shut&&power>1)duSparks(at,5,1.8,[1,.74,.38],s)},
  cue:{clink:'guardiansnd:gong',opened:'guardiansnd:gongopen',down:'guardiansnd:gongburst'},song:SONG,
  hot:[[.45,.25,1],[.45,.25,1]],heat:()=>0, // the arena keeps its own colors
  step(dt,raw){const S=duel.state,whole=S==='finish'?shown():S!=='fin'||bag.move<0;if(whole&&!look.whole)mendShield();else if(!whole)breakShield(); // gone before any finisher, so it is never in the way of one. The next one drops in with a new shield
    if(!shown()){lit-=raw;if(S==='guard')look.ringsTo=duel.s.t<(FOES.guardian.guard.deflect??0)?2:duel.s.poked; // both rings lit: hit it now and it strikes back, when it goes up as well as after two quick hits
    else if(lit<=0)look.ringsTo=0;else if(duel.s.poked)look.ringsTo=Math.max(look.ringsTo,duel.s.poked)}
    stepBody(dt,raw)},
  dress,undress,victim,
  target:{id:'guardian',foot:FOOT,pose:placeBody,draw:drawBody,arena:()=>drawArena(look.clock,look.two),sun:()=>arenaSun(look.two),handLight,looks,
    surface(ang,y){const p=pendulum.surface(ang,y);if(duel.state!=='guard')return p;const f=shieldFace(),r=Math.hypot(p[0]!-f[0]!,p[1]!-f[1]!);return r<.64?[p[0]!,p[1]!,Math.max(p[2]!,f[2]!-.04)]:p}}, // punches stop at the raised shield
});
