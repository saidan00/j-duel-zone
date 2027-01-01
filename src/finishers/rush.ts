/* ───── Godspeed Barrage: hàng chục nắm đấm trút xuống, đếm số cú, rồi chốt bằng cú đấm thật ───── */
// @ts-nocheck
import {clamp,lerp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {mix3,mul,norm,sub} from '../core/math.ts';
import {BR,gl} from '../engine/webgl.ts';
import {project,pxPerUnit,view} from '../engine/view.ts';
import {surface,target} from '../target/target.ts';
import {REACH} from '../stances/hands.ts';
import {stance} from '../stances/stance.ts';
import {game} from '../scenes/game.ts';
import {FX,bigText,burstNo,stars} from '../engine/fx.ts';
import {burst,live,tapSound} from '../engine/audio.ts';
import {addFinisher,ease,endFinisher,fin,finalPunch,keep,soloHit} from './finisher.ts';
import {kiP,kiPass} from './kame.ts';
const RUSH=1.55,rush={g:[],next:0,n:0,m:0,pop:0}; // giây; g: các nắm đấm đang bay
function rushHit(g){
  const w=surface(g.ang,g.y);rush.n++;rush.pop=1;soloHit(g.ang,g.y,.10,[g.f[0]*.9,.02,g.f[2]*.42],.13,{at:w,side:g.s,power:.5});
  game.shake=Math.min(.9,game.shake+.20);game.flash=Math.min(.45,game.flash+.12);if(opts.shake)game.quake=Math.max(game.quake,.10);
  const p=project(w),u=pxPerUnit(BR);stars.push({x:p[0],y:p[1],r:u*rnd(.42,.66),rot:rnd(0,6.28),n:burstNo(),t:0,life:.12});
  if(rush.n%3===0)tapSound(g.kind,clamp(w[0]*1.4,-.8,.8));
}
addFinisher({id:'rush',name:'Godspeed Barrage',lead:4,hands:false,
  start(){Object.assign(rush,{g:[],next:0,n:0,m:0,pop:0});game.slow=.9;game.kzTo=-.10;if(live())burst('bandpass',300,1600,1.2,.6,RUSH*.9,.1)},
  skip(){fin.t=Math.max(fin.t,RUSH)},
  step(raw){
    const t=fin.t,k=clamp(t/RUSH,0,1),hh=view.tan*2.1,hw=hh*view.aR;
    for(;t<RUSH&&rush.next<=t;rush.next+=1/(20+26*k)){
      const s=(rush.m^=1)?1:-1,ang=rnd(-.95,.95),y=rnd(-.72,.80);
      rush.g.push({s,ang,y,t:0,out:lerp(.15,.10,k),hit:false,kind:['straight','hook','body','upper'][Math.random()*4|0],a:[s*Math.max(.40,rnd(.45,1)*Math.min(hw,1.15)),rnd(-1,.55)*hh,5-2.1+rnd(-.2,.25)],f:[0,0,-1],u:norm([s*rnd(-.2,.7),1,rnd(-.2,.4)])});
    }
    for(const g of rush.g){g.t+=raw;if(!g.hit&&g.t>=g.out){g.hit=true;rushHit(g)}}
    rush.g=rush.g.filter(g=>g.t<g.out+.055);rush.pop*=Math.exp(-raw*13);
    if(t>=RUSH&&!rush.g.length){endFinisher();finalPunch();game.slow=.34;
      FX.push({k:'word',s:'×'+rush.n,...rushSpot(),rot:-.10,t:0,life:.9,fill:'#ffe15a'})}
  },
  drawBack(){kiPass(3,ease(fin.t,0,.12),0,1)},
  draw3D(o){
    for(const g of rush.g){
      const w=surface(g.ang,g.y),e=Math.pow(clamp(g.t/g.out,0,1),1.5);g.f=norm(sub(w,g.a));const b=sub(w,mul(g.f,REACH-.09)),at=k=>mix3(g.a,b,k),h={s:g.s,squash:g.hit?1-(g.t-g.out)/.055:0,pose:{pos:at(e),f:g.f,u:g.u}};
      stance.arm(o,h);stance.fist(o,h);
      if(!g.hit){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);[.16,.32,.48].forEach((q,i)=>{gl.uniform1f(o.uAlpha,.36-.10*i);stance.fist(o,h,at(Math.max(0,e-q)))});gl.disable(gl.BLEND);gl.uniform1f(o.uAlpha,1)}
    }
  },
  draw2D(){if(rush.n)bigText('×'+rush.n,rushSpot(),1+.30*rush.pop,-.10,['#fff','#ffe15a','#ff7a3d','#ff4438'][Math.min(3,rush.n/14|0)])},
  progs:[kiP], // quầng sáng mượn của Hyperblast
  warm(){const a=keep(rush,'g');fin.t=.2;rush.g=[];return a}
});
export function rushSpot(){const u=pxPerUnit(BR),c=project(target.body.pos),wide=view.W>view.H*.9;return{x:wide?c[0]+u*1.12:view.W*.76,y:wide?c[1]-u*.62:Math.max(150,c[1]-u*1.02),size:Math.min(u*.40,view.W*.19)}}

