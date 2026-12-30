/* ───── Boxing: đeo găng, bốn kiểu đấm cho mỗi tay ───── */
addStance({id:'boxing',name:'Boxing',
  kinds:{
    straight:{out:.10,back:.20,V:3.5,ang:.12,y:.42,tone:1,glyph:'M12 20V5M6 11l6-6 6 6',
      contact:s=>({f:[-s*.22,.44,-.87],u:[s*.18,.88,.42]}),path:(s,a,b,power)=>[add(a,[s*.05,.02,.22*power]),add(b,[s*.08,-.12,.9])]},
    hook:{out:.145,back:.25,V:4.7,ang:1.08,y:.38,tone:.86,glyph:'M5 20C3 10 9 5 19 8M14 3l5 5-6 4',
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
  draw(o,h,ball){ // tay áo, găng, và vệt nhoè của cú kết
    const f=h.pose.f,g=gloveScale(h.pose.pos[2]),w=sub(h.pose.pos,mul(f,.30*g)),el=add(sub(w,mul(f,.62)),[0,-.10,0]),sh=[h.s*.62,-1.75,3.7],ar=.082*g;
    gl.uniform1i(o.uKind,1);armTube(o,w,el,ar);ball(el,ar*1.01);armTube(o,el,sh,ar);
    gl.uniform1i(o.uKind,0);gl.uniformMatrix4fv(o.uM,false,gloveMat(h));draw(gloveMesh);
    if(h.smear){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      h.smear.pts.forEach((q,i)=>{gl.uniform1f(o.uAlpha,h.smear.a*(.42-.07*i));gl.uniformMatrix4fv(o.uM,false,gloveMat(h,q));draw(gloveMesh)});
      gl.disable(gl.BLEND);gl.uniform1f(o.uAlpha,1)}
  }
});
