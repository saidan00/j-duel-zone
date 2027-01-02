/* ───── Boss 2, the Thunder-armored Guardian ─────
   Only the body so far: it stands there, sways, and flinches when hit. No attacks, no health, no sound, so it is not in the catalog and no build for players contains it; the Test Lab opens it (src/lab/drafts.ts).
   Design: docs/bosses/guardian/README.md */
import {clamp} from '../../core/base.ts';
import {hurry,isReady} from '../../engine/webgl.ts';
import {pendulum,weigh} from '../../target/bag.ts';
import {steps} from '../../target/target.ts';
import {addScene} from '../../scenes/scene.ts';
import {game as shared} from '../../scenes/game.ts';
import {arenaP,arenaSun,drawArena} from './arena.ts';
import {FOOT,bodyP,drawBody,handLight,kick,look,placeBody,resetBody,rig,setPose,stepBody} from './body.ts';
import {makeSway} from '../shared/sway.ts';
import type {Target} from '../../target/target.ts';
import type {Pose} from './body.ts';
const game=shared as unknown as {busy:boolean};
const self={id:'guardian',progs:[bodyP,arenaP]};
/* Poses to look at the joints in, far apart on purpose: shoulder armor, elbows and drum must not sink into anything in any of them. They are not attacks */
const POSES:Record<string,Pose&{two?:Pose}|null>={ // two: what differs in phase 2
  'Stand':null,
  'Shield up':{root:[0,-.05,-.06],turn:[0,.10,0],head:[.10,0],L:[-.20,.27,.66],R:[.50,-.06,.44],shield:[.02,.04],two:{L:[-.20,.12,.66]}},
  'Arm up':{root:[0,.04,-.14],turn:[.14,-.18,0],head:[-.06,-.10],L:[-.68,-.16,.46],R:[.74,1.02,.16]},
  'Arm back':{root:[.03,-.03,-.10],turn:[.42,0,.04],head:[.04,-.34],L:[-.62,-.02,.56],R:[.98,.16,-.06]},
  'Arms wide':{root:[0,.04,-.16],turn:[0,-.14,0],head:[-.12,0],L:[-1.14,.44,.26],R:[1.14,.44,.26],shield:[-.95,.10]},
  'Arms up':{root:[0,.05,-.20],turn:[0,-.20,0],head:[-.08,0],L:[-.66,1.02,.20],R:[.66,1.02,.20],shield:[-.45,.40]},
};
let on=false,pose='Stand',yaw=0;const sway=makeSway(.8,1.9); // slow and heavy
const BRACED:Pose={turn:[0,0,0],head:[.20,0]}; // while a finisher plays, and while it drops in
const target:Target={...pendulum,id:'guardian',training:false,pose:placeBody,draw:drawBody,arena:()=>drawArena(look.clock,look.two),sun:()=>arenaSun(look.two),handLight,heat:()=>0,
  resolve(hit){return{...weigh(hit),result:'hit',damage:0,posture:0,kill:!!hit.final}},
  react({side:s=0,power:p}){look.white=Math.max(look.white,.25);kick(2,-1.1*p);kick(3,s*.7*p);kick(4,-.9*p,s*.4*p);kick(6,-1.2*p,-s*1.1*p)}, // heavy: it gives way less than boss 1
  foot:FOOT,
  looks:{
    Phase:{'1':()=>{look.twoTo=0},'2':()=>{look.twoTo=1}},
    Side:{Front:()=>{yaw=0},'Its left':()=>{yaw=-Math.PI/2},Back:()=>{yaw=Math.PI},'Its right':()=>{yaw=Math.PI/2}},
    Pose:Object.fromEntries(Object.keys(POSES).map(k=>[k,()=>{pose=k}])),
  }};
addScene({id:'guardian',target:()=>target,dark:1,ready(){if(isReady(self))return null;hurry(self);return'duLoading'},enter(){on=true;pose='Stand';yaw=0;resetBody();sway.reset()},exit(){on=false}});
steps.push((dt,raw)=>{if(!on||document.querySelector('dialog[open]'))return;
  const{own,s,b}=sway.step(clamp(dt,0,.05),raw),p=POSES[pose];
  if(p&&!game.busy){rig.w=9;const{two,...q}=p;setPose({...q,...look.twoTo>.5?two:{},turn:[p.turn![0]!+yaw,p.turn![1]!,p.turn![2]!]})}
  else{rig.w=7;setPose(game.busy?BRACED:{turn:[yaw,.05,0]}); // the sway is added to the pose, whichever it is
    const o=rig.to;o[0]+=s*.05;o[1]+=b*.014;o[3]+=s*.06;o[4]+=b*.010;o[5]-=s*.02;o[7]-=s*.06;o[9]+=b*.014;o[12]-=b*(look.twoTo>.5?-.014:.014)}
  stepBody(clamp(dt,0,.05),raw,own)});
