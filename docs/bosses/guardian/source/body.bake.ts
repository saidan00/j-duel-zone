// Boss 2 meshes. Same axes as boss 1: x screen right, y up, z toward the player; s -1 is the arm on the left of the screen
import {clamp,lerp} from '../../../../src/core/num.bake.ts';
import {cap,ell,netData,smin} from '../../../../src/engine/mesh.bake.ts';
const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k),sm=(t:number)=>t*t*(3-2*t);
const ring=(x:number,z:number,w:number,d:number)=>{const a=Math.sqrt(x*x/w/w+z*z/d/d),b=Math.sqrt(x*x/w**4+z*z/d**4);return b<1e-5?-Math.min(w,d):a*(a-1)/b};
export const visor=(X:number)=>-.005+.22*X;
const torso=(x:number,y:number,z:number)=>{const X=Math.abs(x),t=clamp((y+.12)/.72,0,1),w=lerp(.40,.60,sm(t)),d=lerp(.30,.41,Math.sin(t*2.2)),sh=ring(x,z,w,d);
  let b=smax(smax(sh,y-(.70-.30*x*x),.10),-.12-y,.03);
  const pw=lerp(.24,.37,t);b=Math.min(b,smax(smax(smax(smax(sh-.045,X-pw,.03),y-.60-.06*Math.cos(x*5),.03),.05-y-.10*(X/pw-1),.03),-z,.03)); // chest plate
  const yb=y+.045+.05*Math.exp(-x*x*9);b=Math.min(b,smax(Math.max(sh-.055,-.20-sh),Math.abs(yb)-.066,.03)); // belt
  b=Math.min(b,smax(Math.abs(ring(x,z+.01,.27,.25))-.030,Math.abs(y-.68)-.075,.03)); // collar
  const k=Math.hypot(x,y-.33);b=smin(b,smax(Math.abs(k-.152)-.032,Math.abs(z-.43)-.065,.02),.02);b=Math.max(b,-Math.max(k-.122,.415-z)); // socket of the core
  b=smin(b,smax(smax(sh-.055,X-.045,.02),Math.max(z,y-.62,.0-y),.03),.02); // spine
  const kb=Math.hypot(x,y-.40);b=Math.min(b,smax(smax(sh-.085,kb-.20,.03),z,.02)); // sun on the back
  for(let i=0;i<0;i++){const v=y-.03-i*.065-.25*X;if(z<0)b=Math.max(b,-Math.max(Math.abs(v)-.013,Math.abs(X-.18+.0*i)-.085,-(sh+.04)))} // vents
  return b;
};
const helm=(x:number,y:number,z:number)=>{const X=Math.abs(x),v=visor(X);
  let h=smin(ell(x,y,z,0,.07,-.01,.275,.32,.305),ell(x,y,z,0,-.13,.02,.255,.28,.285),.06);h=smax(h,-.33-y-.05*clamp(z*3,0,1),.03);const h0=h;
  const face=smax(smax(ell(x,y,z,0,-.10,.02,.285,.33,.335)+.10*X*clamp(z,0,1)*.4,y-(v-.036),.015),.03-z,.03);h=Math.min(h,smax(face,-.36-y,.03)); // jaw plate
  h=Math.max(h,-Math.max(Math.abs(y-v)-.034,X-.235,.02-z,-(h0+.06))); // visor
  for(let i=-2;i<=-3;i++)h=Math.max(h,-Math.max(Math.abs(x-i*.062)-.014,Math.abs(y+.225+Math.abs(i)*-.012)-.060,.05-z,-(face+.05)));
  h=Math.min(h,smax(smax(h0-.040,X-.030,.02),z>0?v+.045-y:-.16-y,.02)); // ridge over the top
  const q=Math.hypot(x,z);for(let i=0;i<2;i++){const f=Math.abs(q-(.275+i*.045+.40*(-.10-i*.10-y)))-.017;h=Math.min(h,Math.max(f*.9,y+.10+i*.10,-.27-i*.11-y,z-.06+.1*i))} // neck guard, two lames
  return h;
};
const crest=(x:number,y:number,z:number)=>{let d=ell(x,y,z,0,.36,-.03,.15,.06,.09);
  [[0,.56,0],[.50,.52,1],[-.50,.52,1],[.98,.46,2],[-.98,.46,2]].forEach(([a,l,i])=>{const c=Math.cos(a),s=Math.sin(a),yy=y-.32,u=(x*s+yy*c)/l,v=x*c-yy*s,t=clamp(u,0,1),w=.098*Math.pow(Math.sin(Math.PI*Math.pow(t,.80)),.75)+.004,z0=-.03-.16*t*t-.028*i;
    d=Math.min(d,Math.max((Math.abs(v)-w)*.8,Math.abs(z-z0+Math.abs(v)*.25)-.020-.014*clamp(1-Math.abs(v)*30,0,1),(u-1)*l,-u*l))});return d};
const pad=(x:number,y:number,z:number)=>{const q=Math.hypot(x,y); // z is the axis of the dome
  let d=smax(ell(x,y,z,0,0,-.10,.37,.36,.25),-.03-z,.02);d=Math.min(d,Math.hypot(q-.335,z+.005)-.036,Math.hypot(q-.215,z-.095)-.020);d=Math.min(d,ell(x,y,z,0,0,.145,.075,.075,.045));
  return Math.min(d,smax(ell(x,y,z,0,0,-.06,.30,.30,.25),z,.02))};
const tube=(x:number,y:number,z:number,a:number,b:number,r1:number,r2:number)=>smax(Math.hypot(x,y)-lerp(r1,r2,clamp((z-a)/(b-a),0,1)),Math.abs(z-(a+b)/2)-(b-a)/2,.025);
const up=(x:number,y:number,z:number)=>Math.min(tube(x,y,z,-.02,.43,.125,.110),tube(x,y,z,.37,.45,.128,.128));
const fore=(x:number,y:number,z:number)=>{let d=tube(x,y,z,.15,.52,.105,.135);d=Math.min(d,tube(x,y,z,.14,.20,.122,.122),tube(x,y,z,.30,.35,.140,.143),tube(x,y,z,.46,.54,.150,.158));
  let f=smax(smax(Math.abs(x)-.150,Math.abs(y)-.125,.07),Math.abs(z-.66)-.105,.07);for(let i=0;i<4;i++){const a=-.114+i*.076;f=smin(f,cap(x,y,z,[a,.085,.745],[a,-.060,.790],.047,.043),.014)}f=smin(f,cap(x,y,z,[-.145,-.01,.63],[-.05,-.125,.775],.050,.043),.018);return Math.min(d,f)};
// An open hand on the same forearm, for the grab; with curl the fingers beckon. The palm faces down (-y), the thumb is where the one of the fist is
const open=(curl:boolean)=>(x:number,y:number,z:number)=>{let d=tube(x,y,z,.15,.52,.105,.135);d=Math.min(d,tube(x,y,z,.14,.20,.122,.122),tube(x,y,z,.30,.35,.140,.143),tube(x,y,z,.46,.54,.150,.158));
  let f=smax(smax(Math.abs(x)-.150,Math.abs(y)-.070,.06),Math.abs(z-.65)-.115,.06);const finger=(a:number[],b:number[],c:number[],r:number)=>{f=smin(f,Math.min(cap(x,y,z,a,b,r,r*.94),cap(x,y,z,b,c,r*.94,r*.66)),.022)};
  for(let i=0;i<4;i++){const u=-.114+i*.076,l=i===0||i===3?-.03:0;if(curl)finger([u,.005,.74],[u*1.25,-.035,.90+l],[u*1.30,-.185,.875+l],.046);else finger([u,.005,.74],[u*1.75,.015,.93+l],[u*2.15,-.075,1.07+l],.046)}finger([-.12,-.02,.60],[-.25,-.035,.72],[-.285,-.095,.84],.050);return Math.min(d,f)};
const shield=(x:number,y:number,z:number)=>{const q=Math.hypot(x,y);let d=smax(smax(q-.60,z-.055-.075*(1-q*q*2.6),.02),-.035-z,.02);
  d=smax(d,-smax(q-.50,z+.005,.02),.01);d=Math.min(d,Math.hypot(q-.600,z)-.042);d=Math.min(d,smax(Math.abs(q-.50)-.018,Math.abs(z+.05)-.05,.01)); // drum wall behind the face
  d=smin(d,ell(x,y,z,0,0,.128,.075,.075,.035),.01);return Math.min(d,cap(x,y,z,[-.50,.0,-.045],[.50,.0,-.045],.035,.035),cap(x,y,z,[0,-.48,-.03],[0,.48,-.03],.030,.030))};
// Phase 2: the drum bursts along this line, and each half bends round the outside of a fist
export const BEND=.50,edge=(y:number)=>{const t=(v:number)=>Math.abs(v-Math.floor(v)-.5)*2;return -.055+.085*t(y*2.3+.2)+.040*t(y*6.1)};
const half=(s:number)=>(x:number,y:number,z:number)=>{const u=Math.atan2(x,z+BEND)*BEND,w=Math.hypot(x,z+BEND)-BEND;return Math.max(shield(u,y,w),(edge(y)-u)*s*.8)*.9};
const split=(x:number,y:number,z:number)=>Math.min(Math.max(shield(x-.06,y,z),(edge(y)-x+.06)*.8),Math.max(shield(x+.06,y,z),(x+.06-edge(y))*.8));
export const PANEL=(a:number,t:number)=>{const A=Math.abs(a),f=lerp(.50,.36,t),w=(Math.PI-2*f)/3;if(A<f)return[0,A/f,(f-A)];if(A>Math.PI-f)return[4,(Math.PI-A)/f,A-Math.PI+f];const k=Math.floor((A-f)/w),r=(A-f)-k*w;return[1+k,Math.abs(r/w-.5)*2,Math.min(r,w-r)]};
const SK=1.56;
const skirt=(x:number,y:number,z:number)=>{const zz=z/.84,q=Math.hypot(x,zz),t=clamp(-y/SK,0,1),a=Math.atan2(x,zz),[i,c,e]=PANEL(a,t),R=lerp(.36,.74,Math.pow(t,.88))+(i%4===0?.035:i===2?.018:0)+.02*(1-c*c);
  return Math.max((Math.abs(q-R)-.026)*.8,y,-y-SK+(i%4===0?.0:.07)+.13*c,-(e*q-.014))};
const liner=(x:number,y:number,z:number)=>{const t=clamp(-y/SK,0,1);return Math.max((Math.hypot(x,z/.84)-lerp(.31,.66,Math.pow(t,.88)))*.8,y,-y-SK+.16)};
const inner=(x:number,y:number,z:number)=>Math.min(smax(ring(x,z,.275,.215),Math.abs(y+.25)-.22,.03),smax(Math.hypot(x,z)-.17,Math.abs(y-.70)-.16,.03));
export const PARTS:Record<string,()=>ReturnType<typeof netData>>={
  halfL:()=>netData(half(-1),[-.56,-.67,-.52],[.24,.67,.19],.0125),halfR:()=>netData(half(1),[-.24,-.67,-.52],[.56,.67,.19],.0125),split:()=>netData(split,[-.73,-.67,-.14],[.73,.67,.19],.0125),
  torso:()=>netData(torso,[-.72,-.24,-.54],[.72,.80,.56],.0115),helm:()=>netData(helm,[-.42,-.48,-.50],[.42,.48,.42],.0095),crest:()=>netData(crest,[-.60,.22,-.36],[.60,.92,.14],.0115),
  pad:()=>netData(pad,[-.40,-.40,-.34],[.40,.40,.22],.014),up:()=>netData(up,[-.16,-.16,-.06],[.16,.16,.50],.013),fore:()=>netData(fore,[-.23,-.21,.10],[.23,.17,.86],.0115),
  claw:()=>netData(open(false),[-.40,-.22,.10],[.36,.17,1.16],.0115),curl:()=>netData(open(true),[-.40,-.27,.10],[.36,.17,1.06],.0115),shield:()=>netData(shield,[-.67,-.67,-.14],[.67,.67,.19],.0125),skirt:()=>netData(skirt,[-.92,-1.62,-.78],[.92,.04,.78],.0125),liner:()=>netData(liner,[-.75,-1.6,-.64],[.75,.05,.64],.05),inner:()=>netData(inner,[-.32,-.52,-.28],[.32,.90,.28],.025),
  core:()=>netData((x,y,z)=>cap(x,y,z,[0,0,0],[0,0,1],.066,.066),[-.1,-.1,-.1],[.1,.1,1.1],.02),ball:()=>netData((x,y,z)=>ell(x,y,z,0,0,0,.080,.080,.080),[-.12,-.12,-.12],[.12,.12,.12],.018)};
