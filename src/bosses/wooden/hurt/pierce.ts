/* Run through: the hole, the core going out, the body slumping */
import {REDUCED,clamp,rnd} from '../../../core/base.ts';
import {add,m3tv,m3v,mul,norm,sub,dot} from '../../../core/math.ts';
import {live} from '../../../engine/audio.ts';
import {FX} from '../../../engine/fx.ts';
import {project,pxPerUnit} from '../../../engine/view.ts';
import {BR,gl} from '../../../engine/webgl.ts';
import {game} from '../../../scenes/game.ts';
import {bag} from '../../../target/bag.ts';
import {opts} from '../../../ui/actions.ts';
import {holeMesh} from '../../shared/hole.ts';
import {hash as duHash} from '../../shared/rig.ts';
import {duKick} from '../body.ts';
import {duTorsoSDF} from '../body.bake.ts';
import {duPlay} from '../../shared/duel/sound.ts';
import {wrecked} from './state.ts';
import type {Layer} from './victim.ts';
import type {Dot,Mesh} from '../../../target/types.ts';
/* Seconds. JOLT: the arms stay flung open after the stab; DIE: the core goes out; after the hand has left, STILL: nothing moves, LAND: the knees hit the floor, BOUNCE: how long the rebound lasts. SINK: how far it drops */
const K={JOLT:.28,DIE:.6,STILL:.25,LAND:.75,BOUNCE:.22,SINK:.66};
let mesh:Mesh|null=null,state=0,t=0,n=0,leak=0,tick=0,landed=false; // state: 0 unharmed, 1 held up on the arm, 2 slumping. mesh is kept here too: wrecked is already cleared when reset() runs
const free=()=>{if(mesh)gl.deleteVertexArray(mesh.vao);mesh=null};
export const pierce:Layer&{wound(w:{glow?:number;leak?:number}):void;slump():void}={
  take(e){
    if(e.mark?.kind==='hole'){
      const d=norm(m3tv(bag.M,e.mark.dir!)),q=m3tv(bag.M,sub(e.at,bag.pos)),h={r:e.mark.r,p:sub(q,mul(d,dot(q,d))),d,glow:1.4}; // p: the point of the axis nearest the middle of the torso
      free();mesh=holeMesh(duTorsoSDF,h);wrecked.hole={...h,mesh};state=1;t=0;n=0;leak=0;
      // thrown back, the head snaps forward, the arms fly open. The torso itself barely moves: the hand goes through on a fixed line and the hole has to stay on it
      duKick(2,-.9);duKick(4,-.9);duKick(6,11,2.5);duKick(8,-6,5,7);duKick(11,6,4,7);
    }else if(state===1&&e.effect==='shock'){ // the current makes it twitch
      const a=duHash(++n)-.5,b=duHash(n+40)-.5,s=n&1?1:-1;duKick(6,2.5*b,5*a);duKick(8,3*a,3.5*Math.abs(b),2*s);duKick(11,3*b,3.5*Math.abs(a),-2*s);duKick(3,.5*a*s);
    }
  },
  wound({glow,leak:s}){if(glow!=null&&wrecked.hole)wrecked.hole.glow=glow;if(s!=null)leak=s},
  slump(){if(state===1){state=2;t=0;landed=false}},
  step(dt){
    if(!state)return null;t+=dt;const h=wrecked.hole!;h.glow*=Math.exp(-dt/.8);
    if(leak>0){leak-=dt;tick-=dt; // splinters and embers fall from the lower edge. sand: drawn without an ink outline
      while(tick<0){tick+=.008;if(Math.random()>.25+.6*Math.min(1,leak))continue;const a=project(add(bag.pos,m3v(bag.M,add(h.p,[rnd(-.6,.6)*h.r,-h.r*rnd(.75,.95),.34])))),u=pxPerUnit(BR);
        (FX as Dot[]).push({k:'dot',sand:true,x:a[0],y:a[1],vx:rnd(-.25,.25)*u,vy:rnd(0,.35)*u,r:u*rnd(.008,.019),t:0,life:rnd(.40,.80),fill:['#c98d4b','#8a5526','#e0b57a','#5a3416','#c98d4b','#8a5526','#2a1a10','#e0b57a','#ff9a2e','#6cc4ff'][Math.random()*10|0]})}}
    if(state===1){
      const k=clamp(t/K.DIE,0,1);wrecked.life=(1-k)*(duHash(Math.floor(t*28))>.45?1.5:.15);
      if(t<K.JOLT)return{head:[-.15,0],L:[-1.12,.34,.72],R:[1.12,.30,.72],turn:[0,-.04,0],stiff:13};
      return{root:[0,.035,0],turn:[0,.03,.02],head:[.70,.18],L:[-.68,-.90,.12],R:[.68,-.90,.12],stiff:8};
    }
    wrecked.life=0;
    const fall=clamp((t-K.STILL)/(K.LAND-K.STILL),0,1),b=clamp((t-K.LAND)/K.BOUNCE,0,1);
    wrecked.sink=K.SINK*(fall*fall-(REDUCED?0:.09*Math.sin(Math.PI*b)));
    if(!landed&&t>=K.LAND){landed=true;duKick(4,1.1);duKick(6,6);duKick(8,-1.5,-4,1);duKick(11,1.5,-4,1);if(opts.shake)game.quake=Math.max(game.quake,.45);if(live())duPlay('fall',1,0,1.05)}
    if(t<K.STILL)return{head:[.70,.18],turn:[0,.03,.02],L:[-.68,-.90,.12],R:[.68,-.90,.12]};
    if(!landed)return{root:[-.04,0,0],turn:[0,-.04,.07],head:[.45,.25],L:[-.82,-.48,.22],R:[.74,-.56,.22],stiff:8}; // the arms trail behind the falling body
    return{root:[-.03,0,.02],turn:[0,.20,.05],head:[.95,.22],L:[-.74,-.74,.36],R:[.70,-.76,.40],stiff:8};
  },
  reset(){free();state=0;t=0;leak=0;tick=0;wrecked.hole=null},
};
