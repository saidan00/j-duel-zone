/* ───────── 2D effects ───────── */
// @ts-nocheck
import {clamp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {tr} from '../core/lang.ts';
import {BR,BURSTS} from './webgl.ts';
import {fx,fxc,project,pxPerUnit,view} from './view.ts';
import {game} from '../scenes/game.ts';
import {fin} from '../late.ts';
export const FX=[],stars=[];let lastWord='';
let lastBurst=0;export const burstNo=()=>lastBurst=(lastBurst+1+(Math.random()*(BURSTS.length-1)|0))%BURSTS.length; // do not repeat the pattern just used
export function spawnFx(w,p,c,gp){
  const at=project(w),u=pxPerUnit(BR),ga=project(gp);
  stars.push({x:ga[0],y:ga[1],r:u*(.64+.14*p),rot:rnd(0,6.28),n:burstNo(),t:0,life:c.final?.4:.2,tint:c.K.tint});
  for(let i=0,n=Math.round(4+p*4);i<n;i++){const a=rnd(0,6.28),v=u*rnd(.7,2)*Math.sqrt(p),q=u*.26;FX.push({k:'dot',x:ga[0]+Math.cos(a)*q,y:ga[1]+Math.sin(a)*q,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*.4,r:u*rnd(.014,.03),t:0,life:rnd(.25,.5),fill:c.K.dot})}
  if(!c.final&&opts.words&&!game.busy&&(!c.K.often||Math.random()<.5)){
    let s='';while(!s||s===lastWord)s=tr('pow')[c.kind][Math.random()*3|0];lastWord=s;
    const dir=(at[0]<view.W/2?-1:1)*(Math.random()<.8?1:-1);
    const size=Math.min(u*(.20+.05*p),view.W*.13),m=Math.max(80,size*.52*s.length); // m: margin so long text is not cut off
    FX.push({k:'word',s,x:clamp(at[0]+dir*u*rnd(.5,.8),m,view.W-m),y:Math.max(120,at[1]-u*rnd(.45,.75)),size,rot:rnd(-.22,.22),t:0,life:.5,fill:(c.K.fill||['#fff','#ffe15a','#ff5a4d'])[Math.random()*3|0]});
  }
  if(FX.length>140)FX.splice(0,FX.length-140);
}
let fxDirty=false;fxc.lang='ja';
export function drawFx(dt){
  if(!FX.length&&!fxDirty&&!fin.cur)return;
  fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,fxc.width,fxc.height);fxDirty=FX.length>0||!!fin.cur;
  for(let i=FX.length-1;i>=0;i--)if((FX[i].t+=dt)>FX[i].life)FX.splice(i,1);
  const ink='#1b1730';
  for(const f of FX){
    const p=f.t/f.life;fx.setTransform(view.dpr,0,0,view.dpr,0,0);
    if(f.k==='dot'){f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;fx.globalAlpha=1-p*p;fx.beginPath();fx.arc(f.x,f.y,f.r*(1-p*.5),0,7);if(!f.sand){fx.lineWidth=f.r*.9;fx.strokeStyle=ink;fx.stroke()}fx.fillStyle=f.fill||'#fff';fx.fill();continue}
    const ko=f.k==='ko';fx.translate(f.x,f.y-(ko?0:p*18));fx.rotate(f.rot);
    const s=ko?(f.t<.12?2.8-1.95*(f.t/.12):f.t<.22?.85+.15*((f.t-.12)/.10):p>.92?Math.max(.01,(1-p)/.08):1+.04*(f.t-.22)):p<.12?.5+.75*(p/.12):p<.22?1.25-.25*((p-.12)/.1):1;fx.scale(s,s);fx.transform(1,0,-.14,1,0,0);
    fx.globalAlpha=!ko&&p>.75?(1-p)/.25:1;fx.font=`900 ${f.size}px ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI Black","Segoe UI",Roboto,sans-serif`;
    if('letterSpacing'in fx)fx.letterSpacing=ko?f.size*.07+'px':'0px';
    fx.textAlign='center';fx.textBaseline='middle';fx.lineJoin='round';fx.strokeStyle=ink;fx.lineWidth=f.size*(ko?.30:.24);fx.strokeText(f.s,0,0);
    if(ko){fx.strokeStyle='#fff';fx.lineWidth=f.size*.13;fx.strokeText(f.s,0,0);f.fill='#e3202e'}
    fx.fillStyle=f.fill;fx.fillText(f.s,0,0);
  }
  fx.globalAlpha=1;if(fin.cur&&fin.cur.draw2D)fin.cur.draw2D();
}
export function bigText(s,at,k,rot,fill){
  fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(at.x,at.y);fx.rotate(rot);fx.scale(k,k);fx.transform(1,0,-.14,1,0,0);fx.globalAlpha=1;fx.font=`900 ${at.size}px ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI Black","Segoe UI",Roboto,sans-serif`;
  if('letterSpacing'in fx)fx.letterSpacing='0px';fx.textAlign='center';fx.textBaseline='middle';fx.lineJoin='round';fx.strokeStyle='#1b1730';fx.lineWidth=at.size*.24;fx.strokeText(s,0,0);fx.fillStyle=fill;fx.fillText(s,0,0);
}

