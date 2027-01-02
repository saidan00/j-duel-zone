/* ───── A boss fight: the player's hands while guarding ───── */
import {clamp} from '../../../core/base.ts';
import {add,mix3,mul,norm} from '../../../core/math.ts';
import {view} from '../../../engine/view.ts';
import {clonePose,hands} from '../../../stances/hands.ts';
import {KINDS} from '../../../stances/stance.ts';
import {duel} from './state.ts';
import type {Hand,Move} from '../../../target/types.ts';
export function duRaise(h:Hand){if(h.phase==='guard')return;h.phase='guard';h.queue=h.smear=null;h.gb=clonePose(h.pose);h.gk??=[0,0,0]}
export function duHandsBack(){for(const h of hands as unknown as Hand[])if(h.phase==='guard'){h.cmd={kind:'straight',K:(KINDS as Record<string,Move>).straight,power:1,speed:1};h.from=clonePose(h.pose);h.phase='back';h.t=0}}
export function duHand(h:Hand){ // called in stepHand(): the hand rises very fast to cover the face, bounces off when hit, then returns by itself
  const d=2.02,hh=view.tan*d,hw=hh*view.aR,s=h.s,raw=duel.raw,e=1-Math.exp(-raw*34),b=h.gb!,low=1-clamp(duel.st/40,0,1);
  b.pos=mix3(b.pos,[s*Math.min(.235,hw*.48),(-.30-.16*low-(view.aR<.8?.20:0))*hh,5-d],e);b.f=norm(mix3(b.f,[-s*.20,.93,-.30],e));b.u=norm(mix3(b.u,[s*.50,.32,.80],e));
  h.gk=mul(h.gk!,Math.exp(-raw*8.5));h.pose={pos:add(b.pos,h.gk),f:norm(add(b.f,[h.gk[0]*.9,0,-Math.abs(h.gk[1])*.6])),u:b.u};
}
export const duKnock=(s:number,v:number[])=>{for(const h of hands as unknown as Hand[])if(h.phase==='guard'){const k=s===0||h.s===s?1:.35;h.gk=add(h.gk!,mul([h.s*v[0],v[1],v[2]],k))}};
