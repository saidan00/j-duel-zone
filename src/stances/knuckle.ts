/* ───── Bare Knuckle: bare fists, no gloves. Moves, hand paths, force, sound and button slots are taken as is from Boxing; the arm comes from Spirit Weaving, the fist is sculpted separately (tools/hands.mjs) ───── */
// @ts-nocheck
import {norm} from '../core/math.ts';
import {view} from '../engine/view.ts';
import {FIST_WRIST_R,drawHand} from './barehand.ts';
import {STANCES,addStance} from './stance.ts';
import {bareFist,wvArm,wvFist,wvReach,wvSign,wvSmear} from './bare-fist.ts';
const KN_IDLE=[ // left hand, right hand: x, max x relative to screen width, y relative to height, z, punch direction, back of the hand, how far the elbow is from the wrist. Positive x points outward
  [.501,.681,-.624,2.828,[-.263,.699,-.665],[.483,.523,.702],[.232,-.491,.266]],
  [.489,.674,-.514,2.772,[-.249,.766,-.593],[.564,.517,.644],[.173,-.423,.244]]
];
const{id,name,icon,...boxing}=STANCES.boxing;
addStance({...boxing,id:'knuckle',
  idle(h,t){ // position, fist and wrist direction measured from a reference picture; breathing rhythm like Spirit Weaving
    const hh=view.tan*2.25,hw=hh*view.aR,b=Math.sin(t*1.5+h.i*1.9),c=Math.cos(t*1.05+h.i*2.3),k=Math.sin(t*.7+h.i*3.1),[x,kx,y,z,f,u]=KN_IDLE[h.i];
    return{pos:[h.s*Math.min(x,hw*kx)+k*.006,y*hh+b*.015,z+c*.012],f:norm([h.s*f[0]+.02*k,f[1]+.02*c,f[2]+.03*b]),u:norm([h.s*u[0]+.03*k,u[1],u[2]])};
  },
  fist(o,h,at){drawHand(o,bareFist(),wvFist(h,at))},
  arm:(o,h)=>wvReach(o,h),
  draw(o,h,ball){ // on guard the wrist is bent like in Spirit Weaving, when throwing a move it is straight
    wvArm(o,h,wvFist(h),wvSign(h)==='fist'?1:0,FIST_WRIST_R,KN_IDLE[h.i][6].map((v,i)=>i?v:h.s*v));this.fist(o,h);wvSmear(o,h,this);
  }
});
