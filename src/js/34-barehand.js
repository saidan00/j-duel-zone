/* ───────── Bàn tay trần ─────────
   x = phía ngón cái, y = mu bàn tay, z = hướng ngón tay. Dùng chung cho Hyperblast, Hollow Purple, Thunder Spear, Sixty-Four Strikes, Spirit Weaving và Bare Knuckle */
const PALM=[[.088,.112,.42,.225,.0325],[.030,.128,.13,.255,.0335],[-.030,.120,-.15,.235,.0315],[-.084,.096,-.46,.180,.0275]]; // [gốc x, gốc z, độ xoè, dài, bán kính] từ ngón trỏ tới ngón út
/* Bàn tay trần nắn được từng ngón: F = độ gập ba đốt của bốn ngón (độ), T = ba khớp ngón cái, close = ngón cái gập trước lòng bàn tay tới đâu (0 móng quay ra ngoài, 1 móng quay ra trước), S = độ xoè của từng ngón (0 là khép thẳng), soft = khớp liền mạch, không gờ, arm = [cổ tay ngửa ra sau bao nhiêu radian, cẳng tay dài bao nhiêu] (không có thì cổ tay thẳng, ngắn), fist = nắm đấm: khớp gốc ngón gồ lên, lòng bàn tay đầy tới đầu ngón, không vẽ móng bốn ngón đã gập vào trong. Trả về lưới cùng vị trí móng và nếp gập để shader vẽ */
function makeHand(F,T,close=0,S=[1,1,1,1],soft=false,arm=null,fist=false){
  const N={p:[],d:[],n:[]},J={p:[],d:[]},B=PALM.map(([x,z,s,l,r],i)=>{
    let a=0,p=[x,.006,z],d,n;const h=norm([s*S[i]*.68,0,1]),P=[p];
    [.44,.32,.23].forEach((k,q)=>{const a0=a;a+=F[i][q]*Math.PI/180;const m=(a0+a)/2;J.p.push(...p,r);J.d.push(h[0]*Math.cos(m),-Math.sin(m),h[2]*Math.cos(m));
      d=[h[0]*Math.cos(a),-Math.sin(a),h[2]*Math.cos(a)];n=[h[0]*Math.sin(a),Math.cos(a),h[2]*Math.sin(a)];p=add(p,mul(d,l*k));P.push(p)});
    N.p.push(...add(p,mul(d,.004)));N.d.push(...d);N.n.push(...n);return{P,r}});
  const[a,b,c]=T,td=norm(sub(c,b)),tw=mix3([.6,.3,.7],[.2,-.9,.5],close);N.p.push(...c);N.d.push(...td);N.n.push(...norm(sub(tw,mul(td,dot(tw,td)))));
  const w0=[0,-.002,-.12],w1=arm?add(w0,[0,Math.sin(arm[0])*arm[1],-Math.cos(arm[0])*arm[1]]):null; // cổ tay và đầu kia của cẳng tay
  const sdf=(x,y,z)=>{
    let h=smin(ell(x,y,z,0,.002,arm?.022:.015,arm?.118:.124,.047,arm?.140:.135),ell(x,y,z,arm?.004:.012,-.004,-.085,arm?.078:.088,.052,.095),.05),f=9;
    h=arm?smin(h,ell(x,y,z,.062,-.020,-.045,.046,.044,.080),.03):smin(h,ell(x,y,z,.078,-.020,-.040,.052,.044,.082),.03);h=arm?smin(h,ell(x,y,z,-.070,-.018,-.035,.036,.040,.088),.03):smin(h,ell(x,y,z,-.082,-.018,-.030,.040,.040,.090),.03); // có cẳng tay (arm) thì bàn tay thon về phía cổ tay, rộng nhất ở khớp gốc ngón
    if(soft)for(const{P,r}of B)f=Math.min(f,cap(x,y,z,P[0],P[1],r*1.06,r),cap(x,y,z,P[1],P[2],r,r*.94),cap(x,y,z,P[2],P[3],r*.94,r*.84)); // bán kính hai đốt khớp nhau tại khớp nên da liền
    else for(const{P,r}of B){let g=cap(x,y,z,P[0],P[1],r*1.06,r);f=Math.min(f,g);g=smin(cap(x,y,z,P[1],P[2],r*1.02,r*.95),cap(x,y,z,P[2],P[3],r*.96,r*.84),.010);f=smin(f,g,.010)}
    if(fist){for(const{P,r}of B)f=smin(f,root(x-P[0][0],y-.020,z-P[0][2]-.004)-r*.92,.016);h=smin(h,ell(x,y,z,-.006,-.050,.030,.088,.034,.052),.03)}
    h=smin(h,f,soft?.034:.022);const t0=cap(x,y,z,a,b,.041,.035),t1=cap(x,y,z,b,c,.035,.029);h=smin(h,t0,.022);h=smin(h,t1,.008);
    if(arm)return smin(h,cap(x,y,z,w0,w1,.053,.074),.055);
    return smin(h,cap(x,y,z,[0,-.002,-.13],[0,-.002,-.30],.058,.056),.04);
  };
  if(fist)N.p.fill(9,0,12);
  return{mesh:netMesh(sdf,arm?[-.24,-.30,Math.min(-.20,w1[2]-.09)]:[-.24,-.30,-.38],arm?[.29,Math.max(.12,w1[1]+.09),.42]:[.29,.12,.42],.0115,arm?.006:soft?.016:.003),N,J,w0,w1};
}
function drawHand(o,H,M,kind=4){gl.uniform1i(o.uKind,kind);gl.uniform3fv(o.uNp,H.N.p);gl.uniform3fv(o.uNd,H.N.d);gl.uniform3fv(o.uNn,H.N.n);gl.uniform4fv(o.uJp,H.J.p);gl.uniform3fv(o.uJd,H.J.d);gl.uniformMatrix4fv(o.uM,false,M);draw(H.mesh)}

