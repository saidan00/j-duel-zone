/* ───── The pictures the Guardian's arena is put together from ─────
   Painted once with canvas 2D when the boss is loaded, then only sampled by arena.ts. Everything that moves or changes color (sky, rain, mist, floor, light) is in the shader there.
   far: the temple, its wall and the trees, x -1000..1000 and y -90..410 in thousandths of the distance (0 is eye level). lights: the same view, only what glows, white on black.
   props: what stands in the yard, each in a column of its own, see PROPS */
type C=CanvasRenderingContext2D;type P=[number,number];
export const FAR={w:2560,h:640,y0:-90,y1:410};
/** x and w: the column in the picture; foot: where the ground is, from the top; k: pixels for one unit of the scene */
export const PROPS={size:[1408,1024] as const,drum:{x:0,w:768,foot:800,k:240},lantern:{x:768,w:320,foot:800,k:200},banner:{x:1088,w:320,foot:1020,k:128}};
const sheet=(w:number,h:number):C=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')!};
const dice=(a:number)=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; // the same picture every time
const fade=(g:C,a:P,b:P,...stops:string[])=>{const f=g.createLinearGradient(...a,...b);stops.forEach((s,i)=>f.addColorStop(i/(stops.length-1),s));return f};
const poly=(g:C,p:P[])=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath()};
const glow=(g:C,x:number,y:number,r:number,k:number)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,`rgba(255,255,255,${k})`);f.addColorStop(.35,`rgba(255,255,255,${k*.35})`);f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r)};

/* One tier of roof: a long low eave whose corners sweep up, concave slopes, rows of tiles */
function roof(g:C,w:number,y:number,tip:number,w2:number,y2:number){
  const H=y2-y,edge=()=>{g.moveTo(-w,y+tip);g.bezierCurveTo(-w*.93,y+tip*.35,-w*.82,y+1,-w*.62,y);g.lineTo(w*.62,y);g.bezierCurveTo(w*.82,y+1,w*.93,y+tip*.35,w,y+tip)};
  const eave=(x:number)=>{const k=Math.max(0,Math.abs(x)/w-.62)/.38;return y+tip*k*k*k},whole=()=>{g.beginPath();edge();g.quadraticCurveTo(w*.78,y+H*.42,w2,y2);g.lineTo(-w2,y2);g.quadraticCurveTo(-w*.78,y+H*.42,-w,y+tip);g.closePath()};
  g.save();whole();g.fillStyle=fade(g,[0,y2],[0,y],'#2f5566','#1c3a49','#142b38');g.fill();g.clip();
  const n=Math.round(w/5.5);for(let i=-n;i<=n;i++){const u=i/n,x0=u*w2,x1=u*w*1.02,y1=eave(x1)-1;
    g.beginPath();g.moveTo(x0,y2);g.quadraticCurveTo(x0+(x1-x0)*.34,y+H*.40,x1,y1);g.lineWidth=2.3;g.strokeStyle='rgba(8,20,30,.55)';g.stroke();g.translate(-1.1,0);g.lineWidth=.9;g.strokeStyle='rgba(140,196,205,.30)';g.stroke();g.translate(1.1,0)}
  for(let i=1;i<9;i++){g.beginPath();g.moveTo(-w,y+H*i/9+3);g.quadraticCurveTo(0,y+H*i/9-3,w,y+H*i/9+3);g.lineWidth=.8;g.strokeStyle='rgba(8,20,30,.32)';g.stroke()}
  g.restore();
  for(const s of[-1,1]){g.beginPath();g.moveTo(s*w2,y2);g.quadraticCurveTo(s*w*.78,y+H*.42,s*w,y+tip);g.lineWidth=6;g.lineCap='round';g.strokeStyle='#1a3644';g.stroke();g.lineWidth=1.6;g.strokeStyle='#6fa3ad';g.translate(0,2.4);g.stroke();g.translate(0,-2.4); // hip, and the curl at its end
    g.beginPath();g.moveTo(s*w*.985,y+tip*.9);g.bezierCurveTo(s*(w+12),y+tip+7,s*(w+13),y+tip+24,s*(w-1),y+tip+23);g.bezierCurveTo(s*(w-9),y+tip+22,s*(w-7),y+tip+12,s*(w-1),y+tip+14);g.lineWidth=4.2;g.strokeStyle='#1d3c4a';g.stroke();g.lineWidth=1.1;g.strokeStyle='#5f929d';g.stroke()}
  g.beginPath();edge();g.lineWidth=7;g.strokeStyle='#0c1c27';g.translate(0,-3);g.stroke();g.translate(0,3);g.lineWidth=2.2;g.strokeStyle='#5d8d98';g.stroke(); // eave: dark boards below, a wet bright edge
  for(let x=-w*.97;x<w*.97;x+=7.3){g.beginPath();g.arc(x,eave(x)-1.5,2,0,7);g.fillStyle='#37606d';g.fill()}
}
/* Two dragons turned to the sun between them, as on the ridge of a village temple */
function ridge(g:C,w:number,y:number){
  g.beginPath();g.moveTo(-w-10,y+13);g.quadraticCurveTo(-w,y-1,0,y-1);g.quadraticCurveTo(w,y-1,w+10,y+13);g.lineTo(w+4,y-7);g.lineTo(-w-4,y-7);g.closePath();g.fillStyle=fade(g,[0,y+6],[0,y-7],'#3a6472','#152d3a');g.fill();g.lineWidth=1.2;g.strokeStyle='#6fa3ad';g.stroke();
  g.fillStyle='#122936';for(let i=0;i<10;i++){const a=i/10*Math.PI*2;poly(g,[[Math.cos(a-.2)*8,y+15+Math.sin(a-.2)*8],[Math.cos(a)*17,y+15+Math.sin(a)*17],[Math.cos(a+.2)*8,y+15+Math.sin(a+.2)*8]]);g.fill()}g.beginPath();g.arc(0,y+15,9,0,7);g.fill();g.strokeStyle='#7fb3ba';g.stroke();
  for(const s of[-1,1]){const at=(t:number):P=>[s*(34+t*(w-46)),y+5+7*Math.abs(Math.sin(t*9.2+.9))*(1-.3*t)+(t>.86?(t-.86)*130:0)];
    for(let i=0;i<=46;i++){const t=i/46,[x,v]=at(t),r=4.6*(1-.72*t)+.8;g.beginPath();g.arc(x,v,r,0,7);g.fillStyle='#122936';g.fill();if(i%2&&t<.9){poly(g,[[x-2,v+r*.7],[x+s*2.5,v+r+4.5*(1-t)+1],[x+2,v+r*.7]]);g.fill()}}
    const[x,v]=at(0);poly(g,[[x+s*5,v+7],[x-s*3,v+8],[x-s*13,v+3],[x-s*12,v],[x-s*5,v-1],[x-s*11,v-4],[x+s*2,v-5]]);g.fill();poly(g,[[x,v+6],[x+s*11,v+16],[x+s*5,v+5]]);g.fill()}
}
function palm(g:C,r:()=>number,x:number,h:number,c:string){
  const lean=(r()-.5)*34,X=x+lean;g.strokeStyle=c;g.lineCap='round';g.lineWidth=4.4;g.beginPath();g.moveTo(x,-60);g.quadraticCurveTo(x,h*.5,X,h);g.stroke();
  for(let i=0;i<11;i++){const a=Math.PI*(-.12+1.24*i/10)+(r()-.5)*.2,L=46+r()*18,ex=X-10+Math.cos(a)*L,ey=h+Math.sin(a)*L*.62-L*.20,cx=X+Math.cos(a)*L*.5,cy=h+Math.sin(a)*L*.7+7; // the wind comes from the right
    for(let j=1;j<=11;j++){const t=j/11,q=1-t,px=q*q*X+2*q*t*cx+t*t*ex,py=q*q*h+2*q*t*cy+t*t*ey;g.lineWidth=1.5;g.beginPath();g.moveTo(px,py);g.lineTo(px-5+Math.cos(a)*6,py-15*Math.sin(Math.PI*Math.min(1,t*.8+.15)));g.stroke()}
    g.lineWidth=1.8;g.beginPath();g.moveTo(X,h);g.quadraticCurveTo(cx,cy,ex,ey);g.stroke()}
}
function crown(g:C,r:()=>number,x:number,y:number,w:number,h:number,dark:string,lit:string){ // a broad tree: a solid mass, then tufts of leaves, the upper side catches the sky
  const clumps=Array.from({length:26},()=>{const a=r()*6.283,q=.35+.65*Math.sqrt(r());return[x+Math.cos(a)*q*w*.86,y+Math.sin(a)*q*h*.82,(.16+r()*.16)*(w+h)*.62] as const}).sort((a,b)=>b[1]-a[1]);
  g.fillStyle=dark;g.beginPath();g.ellipse(x,y-h*.2,w*.86,h*.86,0,0,7);g.fill();g.fillRect(x-w*.5,-90,w,y+90);
  for(const[cx,cy,s]of clumps){g.fillStyle=dark;g.beginPath();g.ellipse(cx,cy,s,s*.66,0,0,7);g.fill();
    for(let k=0;k<110;k++){const a=r()*6.283,q=Math.sqrt(r())*1.14,up=Math.sin(a)*q;g.globalAlpha=q>.96?1:up>0?.25+.6*up:.5;g.fillStyle=up>0?lit:dark;g.beginPath();g.ellipse(cx+Math.cos(a)*q*s*1.06,cy+up*s*.72,2.2+r()*3.4,1.2+r()*1.5,-.5+r(),0,7);g.fill()}g.globalAlpha=1}
}
const BAYS=[0,76,142,206,268,328]; // middle of each opening between the columns, on the right
export function paintFar():[HTMLCanvasElement,HTMLCanvasElement]{
  const k=FAR.w/2000,g=sheet(FAR.w,FAR.h),l=sheet(FAR.w/2,FAR.h/2),r=dice(7);l.fillStyle='#000';l.fillRect(0,0,FAR.w,FAR.h);
  g.setTransform(k,0,0,-k,FAR.w/2,FAR.y1*k);l.setTransform(k/2,0,0,-k/2,FAR.w/4,FAR.y1*k/2);g.lineJoin='round';
  for(let i=0;i<2;i++){const c=i?'#193743':'#274b59';for(const[x,h]of i?[[-560,205],[-478,168],[610,222],[520,160],[700,180]]:[[-640,250],[-395,222],[420,236],[560,268],[790,240]])palm(g,r,x!,h!,c)}
  crown(g,r,-800,120,190,120,'#132b36','#1d3e4a');crown(g,r,905,110,170,105,'#132b36','#1d3e4a');crown(g,r,-560,40,120,46,'#122833','#1a3843');crown(g,r,640,36,140,44,'#122833','#1a3843');
  // wall around the yard
  g.fillStyle=fade(g,[0,30],[0,-70],'#213f4c','#152c38');g.fillRect(-1000,-90,2000,114);for(let x=-990;x<1000;x+=66){g.fillStyle='rgba(8,20,30,.35)';g.fillRect(x,-44,48,46);g.strokeStyle='rgba(120,170,180,.16)';g.lineWidth=1.2;g.strokeRect(x+4,-40,40,38)}
  g.fillStyle='#1b3744';poly(g,[[-1000,24],[1000,24],[1000,34],[-1000,34]]);g.fill();g.fillStyle='#4f7d89';g.fillRect(-1000,33,2000,1.6);for(let x=-1000;x<1000;x+=9){g.fillStyle='rgba(8,20,30,.4)';g.fillRect(x,22,2.4,11)}
  // the hall: openings, lattice doors, columns
  g.fillStyle='#0b1a25';g.fillRect(-362,-40,724,132);
  for(const b of BAYS)for(const s of b?[-1,1]:[1]){const x=s*b,w=b?24:30,lit=b===0?1:b<150?.80:b<210?.62:b<270?.42:.22;
    g.fillStyle='#1a2f38';g.fillRect(x-w,-38,2*w,104);l.fillStyle=fade(l,[0,66],[0,-38],`rgba(255,255,255,${.50*lit})`,`rgba(255,255,255,${.92*lit})`,`rgba(255,255,255,${.60*lit})`);l.fillRect(x-w+3,-10,2*w-6,70);
    const bars=(c:C,ink:string)=>{c.strokeStyle=ink;c.lineWidth=1.7;for(let i=1;i<8;i++){const q=x-w+i*w/4;c.beginPath();c.moveTo(q,-10);c.lineTo(q,60);c.stroke()}for(let i=0;i<6;i++){c.beginPath();c.moveTo(x-w,-8+i*13);c.lineTo(x+w,-8+i*13);c.stroke()}c.lineWidth=3.4;c.beginPath();c.moveTo(x,-38);c.lineTo(x,66);c.stroke()};bars(g,'#0b1a25');bars(l,'#000')}
  for(const b of[-1,1])for(const c of[42,109,174,237,298,352]){const x=b*c;g.fillStyle=fade(g,[x-7,0],[x+7,0],'#0e202c','#3b6170','#16303d');g.fillRect(x-6.5,-42,13,132);g.fillStyle='#2b4c5a';g.fillRect(x-9,-46,18,7);poly(g,[[x-7,70],[x-24,90],[x+24,90],[x+7,70]]);g.fillStyle='#142a36';g.fill();l.fillStyle='#000';l.fillRect(x-6.5,-42,13,132)}
  g.fillStyle='#1b3643';g.fillRect(-366,80,732,12);g.fillStyle='rgba(120,170,180,.25)';g.fillRect(-366,80,732,1.4);
  // platform and stairs
  for(let i=0;i<4;i++){g.fillStyle=['#2b4c59','#234250','#1d3947','#18313e'][i]!;g.fillRect(-384-i*9,-46-i*8,768+i*18,8);g.fillStyle='rgba(150,205,212,.35)';g.fillRect(-384-i*9,-39.4-i*8,768+i*18,1.3)}
  // roofs, lower one first, a band of windows between them
  roof(g,436,90,52,262,178);
  g.fillStyle='#10232f';g.fillRect(-236,172,472,36);for(let x=-222;x<=222;x+=37){g.fillStyle='#1d3541';g.fillRect(x-13,180,26,20);l.fillStyle='rgba(255,255,255,.34)';l.fillRect(x-11,182,22,16);l.fillStyle='#000';for(let i=-2;i<3;i++)l.fillRect(x+i*4.4-.7,182,1.4,16)}
  roof(g,300,206,50,168,304);ridge(g,160,308);
  l.fillStyle='#000';for(const[w,y,t,w2,y2]of[[436,90,52,262,178],[300,206,50,168,304]] as const){poly(l,[[-w,y+t],[-w*.62,y-5],[w*.62,y-5],[w,y+t],[w2,y2],[-w2,y2]]);l.fill()}
  // paper lanterns along the lower eave
  for(const s of[-1,1])for(const x0 of[76,142,206,268,330,388]){const x=s*x0,y=(x0>300?74+(x0-300)*.12:72);g.strokeStyle='#0c1c27';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y+18);g.lineTo(x,y);g.stroke();
    g.fillStyle='#274552';g.beginPath();g.ellipse(x,y-9,7.5,9.5,0,0,7);g.fill();glow(l,x,y-9,48,.34);l.fillStyle='rgba(255,255,255,.95)';l.beginPath();l.ellipse(x,y-9,7,9,0,0,7);l.fill();l.fillStyle='rgba(0,0,0,.45)';for(let i=-1;i<2;i++)l.fillRect(x-7,y-9+i*5-.5,14,1)}
  glow(l,0,10,250,.26);
  return[g.canvas,l.canvas];
}

/* A Đông Sơn drum from the side, on a stone block. a: half its width from the top (0) to the foot (1) */
const SIDE:P[]=[[0,.500],[.035,.505],[.05,.480],[.10,.520],[.22,.560],[.32,.545],[.42,.455],[.48,.415],[.60,.405],[.74,.415],[.80,.430],[.90,.490],[1,.560]];
const half=(v:number)=>{let i=1;while(i<SIDE.length-1&&SIDE[i]![0]<v)i++;const[a,b]=[SIDE[i-1]!,SIDE[i]!],t=Math.min(1,Math.max(0,(v-a[0])/(b[0]-a[0])));return a[1]+(b[1]-a[1])*t*t*(3-2*t)};
function drum(g:C){
  const{x,w,foot,k}=PROPS.drum,cx=x+w/2,R=2.05*k,top=foot-2.28*k,base=foot-.62*k,H=base-top,y=(v:number)=>top+v*H,r=dice(3);
  const block=(a:number,b:number,y0:number,y1:number)=>{g.fillStyle=fade(g,[cx-b,0],[cx+b,0],'#0e1f29','#2c4b57','#385b66','#152b36');poly(g,[[cx-a,y0],[cx+a,y0],[cx+b,y1],[cx-b,y1]]);g.fill();g.fillStyle='rgba(160,214,220,.55)';g.fillRect(cx-a,y0,2*a,3)};
  block(.60*R,.62*R,base-4,base+34);block(.55*R,.57*R,base+34,foot-34);block(.64*R,.68*R,foot-34,foot);
  g.strokeStyle='rgba(8,20,28,.55)';g.lineWidth=3;for(let i=-4;i<4;i++){const q=cx+(i+.5)*.125*R;g.beginPath();g.arc(q,base+74,.05*R,0,7);g.stroke();g.beginPath();g.arc(q,base+74,.018*R,0,7);g.stroke()}
  const shape=()=>{g.beginPath();for(let i=0;i<=80;i++)g.lineTo(cx-half(i/80)*R,y(i/80));for(let i=80;i>=0;i--)g.lineTo(cx+half(i/80)*R,y(i/80));g.closePath()};
  for(const s of[-1,1]){g.lineWidth=15;g.strokeStyle='#2b2f2e';g.beginPath();g.moveTo(cx+s*.53*R,y(.27));g.quadraticCurveTo(cx+s*.66*R,y(.40),cx+s*.42*R,y(.55));g.stroke();g.lineWidth=4;g.strokeStyle='#7a6a4e';g.stroke()} // handles
  g.save();shape();g.fillStyle=fade(g,[cx-.56*R,0],[cx+.56*R,0],'#171c22','#4c4a42','#9a7d55','#6a5f4a','#27302f','#151c22');g.fill();g.clip();
  const band=(v:number,c:string,t:number)=>{g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(cx-R,y(v));g.quadraticCurveTo(cx,y(v)+9,cx+R,y(v));g.stroke()}; // the eye is a little above it, so bands bow down
  const around=(n:number,v:number,draw:(x:number,y:number,c:number)=>void)=>{for(let i=0;i<=n;i++){const a=(i/n-.5)*Math.PI,c=Math.cos(a);if(c>.12)draw(cx+Math.sin(a)*half(v)*R,y(v)+4.5*c*c,c)}};
  const INK='rgba(10,24,24,.72)',LIT='rgba(170,205,170,.38)';
  for(const v of[.085,.125,.335,.375,.47,.50,.72,.75,.84,.875]){band(v,INK,4);band(v+.008,LIT,1.5)}
  g.strokeStyle=INK;g.lineWidth=3.4;around(64,.105,(a,b)=>{g.beginPath();g.moveTo(a,b-9);g.lineTo(a,b+9);g.stroke()});around(64,.355,(a,b)=>{g.beginPath();g.moveTo(a,b-9);g.lineTo(a,b+9);g.stroke()});around(60,.735,(a,b)=>{g.beginPath();g.moveTo(a-3,b-7);g.lineTo(a+3,b+7);g.stroke()});
  around(8,.235,(a,b,c)=>{g.lineWidth=7;g.beginPath();g.moveTo(a-44*c,b-10);g.quadraticCurveTo(a,b+34,a+44*c,b-10);g.stroke();g.lineWidth=5;for(let i=-2;i<3;i++){g.beginPath();g.moveTo(a+i*14*c,b+6);g.lineTo(a+i*14*c-3*c,b-20);g.lineTo(a+i*14*c+8*c,b-30);g.stroke()}}); // boats with feathered rowers
  around(10,.61,(a,b,c)=>{g.lineWidth=4;g.strokeRect(a-16*c,b-34,32*c,68);g.beginPath();g.moveTo(a-10*c,b+24);g.lineTo(a,b-22);g.lineTo(a+10*c,b+24);g.stroke()});
  for(let i=0;i<150;i++){const a=cx+(r()-.5)*1.1*R,v=r(),s=3+r()*15;g.fillStyle=r()<.6?'rgba(84,160,142,.20)':'rgba(8,20,20,.20)';g.beginPath();g.ellipse(a,y(v),s,s*.55,0,0,7);g.fill()} // old bronze, green in the rain
  for(let i=0;i<16;i++){const a=cx+(r()-.5)*.9*R,v=.05+r()*.6;g.fillStyle=fade(g,[0,y(v)],[0,y(v+.25)],'rgba(190,232,226,.32)','rgba(190,232,226,0)');g.fillRect(a,y(v),2.5,H*.25)} // water running down
  g.restore();shape();g.lineWidth=3;g.strokeStyle='rgba(150,210,205,.40)';g.stroke();
  g.fillStyle='#7d755a';g.beginPath();g.ellipse(cx,y(0),.50*R,5,0,0,7);g.fill();g.strokeStyle='#9cc3b2';g.lineWidth=2;g.stroke();
  for(const q of[-.43,-.16,.20,.44]){const a=cx+q*R,b=y(0)-1,s=q<0?1:-1;g.fillStyle='#3b3d36';g.beginPath();g.moveTo(a-24*s,b+3);g.quadraticCurveTo(a-25*s,b-15,a-6*s,b-22);g.quadraticCurveTo(a+4*s,b-33,a+15*s,b-27);g.quadraticCurveTo(a+28*s,b-20,a+17*s,b-13);g.lineTo(a+19*s,b+3);g.lineTo(a+9*s,b+3);g.lineTo(a+5*s,b-7);g.lineTo(a-4*s,b+3);g.closePath();g.fill();g.lineWidth=2;g.strokeStyle='rgba(165,210,185,.6)';g.stroke()} // toads sit on the rim and call the rain
}
/* A stone lantern with four posts and a curved roof; its window glows amber, which the shader turns violet in phase 2 */
function lantern(g:C){
  const{x,w,foot,k}=PROPS.lantern,cx=x+w/2,Y=(u:number)=>foot-u*k,stone=(a:number)=>fade(g,[cx-a,0],[cx+a,0],'#10232d','#2d4c58','#41646f','#182f3a');
  const slab=(a:number,b:number,y1:number,y0:number)=>{g.fillStyle=stone(Math.max(a,b)*k);poly(g,[[cx-a*k,Y(y1)],[cx+a*k,Y(y1)],[cx+b*k,Y(y0)],[cx-b*k,Y(y0)]]);g.fill();g.fillStyle='rgba(160,214,220,.5)';g.fillRect(cx-a*k,Y(y1),2*a*k,2.5)};
  slab(.46,.52,.20,0);slab(.36,.42,.36,.20);slab(.15,.20,1.42,.36);slab(.22,.17,1.56,1.42);slab(.44,.30,1.72,1.56);
  g.fillStyle='#0c1b24';g.fillRect(cx-.32*k,Y(2.36),.64*k,.64*k);g.fillStyle=fade(g,[0,Y(2.32)],[0,Y(1.74)],'#ffc768','#ffb347','#e07f22');g.fillRect(cx-.25*k,Y(2.32),.50*k,.58*k);
  g.fillStyle='#13262f';for(const q of[-.33,.27])g.fillRect(cx+q*k,Y(2.36),.06*k,.64*k);g.fillRect(cx-.012*k,Y(2.36),.024*k,.64*k);g.fillRect(cx-.3*k,Y(2.06),.6*k,.022*k);
  g.fillStyle=stone(.62*k);g.beginPath();g.moveTo(cx-.66*k,Y(2.52));g.quadraticCurveTo(cx-.44*k,Y(2.34),cx,Y(2.34));g.quadraticCurveTo(cx+.44*k,Y(2.34),cx+.66*k,Y(2.52));g.quadraticCurveTo(cx+.26*k,Y(2.56),cx+.09*k,Y(2.86));g.lineTo(cx-.09*k,Y(2.86));g.quadraticCurveTo(cx-.26*k,Y(2.56),cx-.66*k,Y(2.52));g.fill();g.lineWidth=2.5;g.strokeStyle='rgba(160,214,220,.45)';g.stroke();
  g.fillStyle='#3a5b66';g.beginPath();g.ellipse(cx,Y(2.96),.09*k,.13*k,0,0,7);g.fill();
}
/* A tall pole with a temple banner on the side toward the middle: a drum sun, waves, a frayed hem */
function banner(g:C){
  const{x,w,foot,k}=PROPS.banner,px=x+w-46,Y=(u:number)=>foot-u*k,a=x+52,b=px-16,m=(a+b)/2,top=Y(7.55),low=Y(3.15),W=b-a;
  g.fillStyle=fade(g,[px-7,0],[px+7,0],'#0c1b25','#37596a','#12242f');g.fillRect(px-6,Y(7.95),12,7.95*k);g.fillRect(a-10,top-9,px-a+14,8);g.beginPath();g.ellipse(px,Y(7.93),9,9,0,0,7);g.fill();
  const r=dice(11),cloth=()=>{g.beginPath();g.moveTo(a,top);g.lineTo(b,top);g.lineTo(b,low-20);for(let i=0;i<=12;i++){const u=1-i/12;g.lineTo(a+W*u,low+(i%2?24:-10)+r()*16+40*Math.sin(u*Math.PI))}g.closePath()};
  g.save();cloth();g.fillStyle=fade(g,[0,top],[0,low],'#1f4b55','#17383f','#102830');g.fill();g.clip();
  g.fillStyle='#2f6a66';for(const q of[a+5,b-11])g.fillRect(q,top,6,low-top+60);g.fillRect(a,top+10,W,6);
  const sun=top+118;g.translate(m,sun);g.fillStyle='#57a396';g.beginPath();for(let i=0;i<28;i++){const q=i/28*6.283,R=i%2?17:44;g.lineTo(Math.sin(q)*R,Math.cos(q)*R)}g.closePath();g.fill();g.strokeStyle='#57a396';for(const[R,t]of[[52,4],[61,2.5]] as P[]){g.lineWidth=t;g.beginPath();g.arc(0,0,R,0,7);g.stroke()}g.translate(-m,-sun);
  g.lineWidth=6;g.strokeStyle='#3d8379';for(let i=0;i<5;i++){const y=sun+112+i*44;g.beginPath();for(let j=0;j<=6;j++)g.lineTo(a+18+(W-36)*j/6,y+(j%2?-13:13));g.stroke()}
  for(let i=0;i<7;i++){const q=a+W*(i+.5)/7;g.fillStyle=fade(g,[q-W/14,0],[q+W/14,0],'rgba(6,16,22,.34)','rgba(150,215,210,.12)','rgba(6,16,22,.34)');g.fillRect(q-W/14,top,W/7,low-top+80)}
  g.restore();
}
export function paintProps():HTMLCanvasElement{const g=sheet(...PROPS.size);g.lineJoin='round';drum(g);lantern(g);banner(g);return g.canvas}
