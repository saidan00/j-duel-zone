/* ───── Boss 3, the Fire Swordsman ─────
   Only the body so far: it stands there, sways, and flinches when hit. No attacks, no health, no sound, so it is not in the catalog and no build for players contains it; the Test Lab opens it (src/lab/drafts.ts).
   Design: docs/bosses/swordsman/README.md */
import {clamp} from '../../core/base.ts';
import {hurry,isReady} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {pendulum,weigh} from '../../target/bag.ts';
import {steps} from '../../target/target.ts';
import {addScene} from '../../scenes/scene.ts';
import {game as shared} from '../../scenes/game.ts';
import {STAND,bodyPs,drawBody,drawFire,fireP,kick,look,placeBody,resetBody,rig,setPose,stepBody} from './body.ts';
import {makeSway} from '../shared/sway.ts';
import type {Target} from '../../target/target.ts';
import type {Pose} from './body.ts';
const game=shared as unknown as {busy:boolean};
const self={id:'swordsman',progs:[...bodyPs,fireP]};
/* Poses to look at the joints in, far apart on purpose: sleeves, hat and sword must not sink into anything in any of them, and the eyes stay free. They are not attacks */
const POSES:Record<string,Pose|null>={
  'Stand':null,
  'Sword high':{root:[0,.03,-.12],turn:[-.16,-.14,0],head:[-.02,.12],L:[-.62,1.02,.20],R:[.52,.06,.50],blade:[-.62,.66,-.62]},
  'Sword back':{root:[.03,-.04,-.10],turn:[-.44,.04,-.04],head:[.02,.38],L:[-.92,.10,-.02],R:[.50,.10,.52],blade:[-.80,.10,-.62]},
  'Thrust':{root:[0,-.05,-.10],turn:[-.30,.04,0],head:[.02,.26],L:[-.62,.26,.30],R:[.46,.14,.62],blade:[.20,.215,.956],knuckles:[0,-1,0]},
  'Left hand out':{root:[0,-.03,0],turn:[-.28,.10,0],head:[-.02,.22],L:[-.78,-.34,.14],R:[.40,.20,.98],blade:[-.62,-.72,-.20]},
};
let on=false,pose='Stand',yaw=0,whole=false;const sway=makeSway(.9,2.2); // light on its feet
const BRACED={root:STAND.root,turn:[0,0,0],head:[.16,0]}; // while a finisher plays, and while it drops in
const target:Target={...pendulum,id:'swordsman',training:false,foot:[0,-3.02,0],pose:placeBody,draw:drawBody,drawFx:drawFire,heat:()=>0,
  camera(){if(whole){view.cam[1]-=.62;view.cam[2]+=2.35}},
  resolve(hit){return{...weigh(hit),result:'hit',damage:0,posture:0,kill:!!hit.final}},
  react({side:s=0,power:p}){look.white=Math.max(look.white,.25);kick(2,-1.5*p);kick(3,s*1.1*p);kick(4,-1.3*p,s*.7*p);kick(6,-1.7*p,-s*1.5*p)}, // light: it gives way more than the others
  looks:{
    Phase:{'1':()=>{look.twoTo=0},'2':()=>{look.twoTo=1}},
    Side:{Front:()=>{yaw=0},'Its left':()=>{yaw=-Math.PI/2},Back:()=>{yaw=Math.PI},'Its right':()=>{yaw=Math.PI/2}},
    Pose:Object.fromEntries(Object.keys(POSES).map(k=>[k,()=>{pose=k}])),
    View:{'In a fight':()=>{whole=false},'Whole body':()=>{whole=true}},
  }};
addScene({id:'swordsman',target:()=>target,dark:1,ready(){if(isReady(self))return null;hurry(self);return'duLoading'},enter(){on=true;pose='Stand';yaw=0;whole=false;resetBody();sway.reset()},exit(){on=false}});
steps.push((dt,raw)=>{if(!on||document.querySelector('dialog[open]'))return;
  const{own,s,b}=sway.step(clamp(dt,0,.05),raw),p=POSES[pose];
  if(p&&!game.busy){rig.w=11;setPose({...p,turn:[p.turn![0]!+yaw,p.turn![1]!,p.turn![2]!]})}
  else{rig.w=8;const{root:o,turn:r,head:h}=game.busy?BRACED:STAND; // the sway is added to the pose, whichever it is
    setPose({root:[o[0]!+s*.05,o[1]!+b*.012,o[2]!],turn:[r[0]!+s*.07+(game.busy?0:yaw),r[1]!+b*.010,r[2]!-s*.02],head:[h[0]!,h[1]!-s*.07]});rig.to[9]+=b*.012;rig.to[12]-=b*.012;rig.to[14]+=s*.02}
  stepBody(clamp(dt,0,.05),raw,own)});
