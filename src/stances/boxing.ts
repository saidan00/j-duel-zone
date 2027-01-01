/* ───── Boxing: đeo găng, bốn kiểu đấm cho mỗi tay ───── */
// @ts-nocheck
import {tr} from '../core/lang.ts';
import {add,mul,norm,sub} from '../core/math.ts';
import {draw,gl,gloveMesh} from '../engine/webgl.ts';
import {view} from '../engine/view.ts';
import {gloveScale} from './hands.ts';
import {addStance} from './stance.ts';
import {armTube,gloveMat} from '../late.ts';
addStance({id:'boxing',name:'Boxing',icon:'M8 20h8.5v-3.4c2.2-1.3 3.5-3.5 3.5-6.3C20 6.5 17.3 4 13.5 4 9.9 4 7.7 5.7 7.3 8.6 5.2 8.5 4 9.7 4 11.4c0 2.2 1.7 3.5 4 3.9zM8 16.6h8.5M7.3 8.6c.2 1.9 1.5 2.9 3.7 2.9',label:a=>tr(a.id),
  kinds:{
    straight:{often:true,out:.10,back:.20,V:3.5,ang:.12,y:.42,tone:1,glyph:'M12 20V5M6 11l6-6 6 6',
      contact:s=>({f:[-s*.22,.44,-.87],u:[s*.18,.88,.42]}),path:(s,a,b,power)=>[add(a,[s*.05,.02,.22*power]),add(b,[s*.08,-.12,.9])]},
    hook:{twist:1,out:.145,back:.25,V:4.7,ang:1.08,y:.38,tone:.86,glyph:'M5 20C3 10 9 5 19 8M14 3l5 5-6 4',
      contact:s=>({f:[-s*.88,.04,-.46],u:[0,1,0]}),path:(s,a,b)=>[[s*.95,-.35,2.5],[b[0]+s*.75,b[1]-.05,1.0]]},
    upper:{out:.16,back:.27,V:4.8,ang:.10,y:.0,tone:.78,glyph:'M4 8v4a6 6 0 0 0 12 0V4M11 9l5-5 5 5',
      contact:s=>({f:[-s*.10,.80,-.60],u:[s*.05,-.6,-.8]}),path:(s,a,b)=>[[s*.42,-1.25,2.7],[s*.16,b[1]-.85,1.0]]},
    body:{out:.125,back:.22,V:4.2,ang:.5,y:-.62,tone:.7,glyph:'M5 5c8 0 12 4 12 14M11 14l6 5 4-7',
      contact:s=>({f:[-s*.52,.06,-.85],u:[s*.45,.85,.1]}),path:(s,a,b)=>[[s*.62,-.85,2.75],add(b,[s*.40,-.05,.75])]}
  },
  moves:{jab:['straight','Jab'],cross:['straight','Cross'],hookL:['hook','Hook'],hookR:['hook','Hook'],upL:['upper','Uppercut'],upR:['upper','Uppercut'],bodyL:['body','Body'],bodyR:['body','Body']},
  aim:(ang,y)=>Math.abs(ang)>.85?{kind:'hook',ang:Math.sign(ang)*1.08}:{kind:y<-.45?'body':'straight',ang},
  lead:['straight','straight','hook','hook','body','body','straight','straight','upper','upper'],
  idle(h,t){
    const d=2.25,hh=view.tan*d,hw=hh*view.aR,b=Math.sin(t*2.1+h.i*.8);
    return{pos:[h.s*Math.min(.44,hw*.66),-.70*hh+b*.012,5-d+Math.cos(t*2.1+h.i)*.012],f:norm([-h.s*.34,.60,-.74]),u:norm([h.s*.42,.70,.52])};
  },
  fist(o,h,at){gl.uniform1i(o.uKind,0);gl.uniformMatrix4fv(o.uM,false,gloveMat(h,at));draw(gloveMesh)},
  arm(o,h){const f=h.pose.f,z=gloveScale(h.pose.pos[2]),w=sub(h.pose.pos,mul(f,.30*z));gl.uniform1i(o.uKind,1);armTube(o,w,sub(w,mul(f,3.2)),.082*z)},
  draw(o,h,ball){ // tay áo, găng, và vệt nhoè của cú kết
    const f=h.pose.f,g=gloveScale(h.pose.pos[2]),w=sub(h.pose.pos,mul(f,.30*g)),el=add(sub(w,mul(f,.62)),[0,-.10,0]),sh=[h.s*.62,-1.75,3.7],ar=.082*g;
    gl.uniform1i(o.uKind,1);armTube(o,w,el,ar);ball(el,ar*1.01);armTube(o,el,sh,ar);
    this.fist(o,h);
    if(h.smear){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      h.smear.pts.forEach((q,i)=>{gl.uniform1f(o.uAlpha,h.smear.a*(.42-.07*i));this.fist(o,h,q)});
      gl.disable(gl.BLEND);gl.uniform1f(o.uAlpha,1)}
  }
});
