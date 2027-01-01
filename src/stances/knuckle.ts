/* ───── Bare Knuckle: nắm đấm trần, không găng. Đòn, đường tay, lực, tiếng và ô bấm lấy nguyên của Boxing; cánh tay lấy của Spirit Weaving, nắm đấm tạc riêng (tools/hands.mjs) ───── */
// @ts-nocheck
import {norm} from '../core/math.ts';
import {view} from '../engine/view.ts';
import {FIST_WRIST_R,bareFist,drawHand} from './barehand.ts';
import {STANCES,addStance} from './stance.ts';
import {wvArm,wvFist,wvReach,wvSign,wvSmear} from '../late.ts';
const KN_IDLE=[ // tay trái, tay phải: x, x tối đa theo bề ngang màn hình, y theo bề cao, z, hướng đấm, mu bàn tay, khuỷu cách cổ tay bao xa. Hướng x dương là ra phía ngoài
  [.501,.681,-.624,2.828,[-.263,.699,-.665],[.483,.523,.702],[.232,-.491,.266]],
  [.489,.674,-.514,2.772,[-.249,.766,-.593],[.564,.517,.644],[.173,-.423,.244]]
];
addStance({...STANCES.boxing,id:'knuckle',name:'Bare Knuckle',icon:'M5 12V7.5a1.75 1.75 0 0 1 3.5 0V11M8.5 7.5V6a1.75 1.75 0 0 1 3.5 0v5M12 6a1.75 1.75 0 0 1 3.5 0v5M15.5 7.5a1.75 1.75 0 0 1 3.5 0V13c0 2.4-.9 4-2.5 5.2v2.3M9.5 14.5H12a1.75 1.75 0 0 0 0-3.5H7a2 2 0 0 0-2 2v1c0 2 .9 3.4 2.5 4.4v2.1',
  idle(h,t){ // vị trí, hướng nắm đấm và cổ tay đo theo ảnh mẫu; nhịp thở như Spirit Weaving
    const hh=view.tan*2.25,hw=hh*view.aR,b=Math.sin(t*1.5+h.i*1.9),c=Math.cos(t*1.05+h.i*2.3),k=Math.sin(t*.7+h.i*3.1),[x,kx,y,z,f,u]=KN_IDLE[h.i];
    return{pos:[h.s*Math.min(x,hw*kx)+k*.006,y*hh+b*.015,z+c*.012],f:norm([h.s*f[0]+.02*k,f[1]+.02*c,f[2]+.03*b]),u:norm([h.s*u[0]+.03*k,u[1],u[2]])};
  },
  fist(o,h,at){drawHand(o,bareFist(),wvFist(h,at))},
  arm:(o,h)=>wvReach(o,h),
  draw(o,h,ball){ // lúc thủ cổ tay gập như Spirit Weaving, ra đòn thì cổ tay thẳng
    wvArm(o,h,wvFist(h),wvSign(h)==='fist'?1:0,FIST_WRIST_R,KN_IDLE[h.i][6].map((v,i)=>i?v:h.s*v));this.fist(o,h);wvSmear(o,h,this);
  }
});
