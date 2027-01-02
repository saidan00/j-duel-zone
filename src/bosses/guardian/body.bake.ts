// Meshes of the Guardian. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// Hollow bronze and steel armor around a storm, after the blueprint in docs/bosses/guardian/. Every part is a distance function around its own joint (x screen right, y up, z toward the player), except the skirt, whose plates are laid out directly so their edges stay sharp.
// paint.ts paints by position: move the paint along with a shape
import {clamp,lerp} from '../../core/num.bake.ts';
import {cap,ell,netData,packMesh,root,smin} from '../../engine/mesh.bake.ts';
type V3=[number,number,number];
const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k),ease=(t:number)=>t*t*(3-2*t);
const ring=(x:number,z:number,w:number,d:number)=>{const a=root(x/w,z/d),b=root(x/w/w,z/d/d);return b<1e-5?-Math.min(w,d):a*(a-1)/b}; // distance to an oval, seen from above
const tube=(x:number,y:number,z:number,a:number,b:number,r1:number,r2:number)=>smax(root(x,y)-lerp(r1,r2,clamp((z-a)/(b-a),0,1)),Math.abs(z-(a+b)/2)-(b-a)/2,.025);

const torso=(x:number,y:number,z:number)=>{const X=Math.abs(x),t=clamp((y+.12)/.72,0,1),sh=ring(x,z,lerp(.40,.60,ease(t)),lerp(.30,.41,Math.sin(t*2.2)));
  let b=smax(smax(sh,y-(.70-.30*x*x),.10),-.12-y,.03);
  const pw=lerp(.24,.37,t);b=Math.min(b,smax(smax(smax(smax(sh-.045,X-pw,.03),y-.60-.06*Math.cos(x*5),.03),.05-y-.10*(X/pw-1),.03),-z,.03)); // chest plate
  const yb=y+.045+.05*Math.exp(-x*x*9);b=Math.min(b,smax(Math.max(sh-.055,-.20-sh),Math.abs(yb)-.066,.03)); // belt
  b=Math.min(b,smax(Math.abs(ring(x,z+.01,.27,.25))-.030,Math.abs(y-.68)-.075,.03)); // collar
  const k=root(x,y-.33);b=smin(b,smax(Math.abs(k-.152)-.032,Math.abs(z-.43)-.065,.02),.02);b=Math.max(b,-Math.max(k-.122,.415-z)); // socket of the core
  b=smin(b,smax(smax(sh-.055,X-.045,.02),Math.max(z,y-.62,-y),.03),.02); // spine
  return Math.min(b,smax(smax(sh-.085,root(x,y-.40)-.20,.03),z,.02))}; // bronze sun on the back
const helm=(x:number,y:number,z:number)=>{const X=Math.abs(x),v=-.005+.22*X; // v: height of the visor
  let h=smin(ell(x,y,z,0,.07,-.01,.275,.32,.305),ell(x,y,z,0,-.13,.02,.255,.28,.285),.06);h=smax(h,-.33-y-.05*clamp(z*3,0,1),.03);const bowl=h;
  h=Math.min(h,smax(smax(smax(ell(x,y,z,0,-.10,.02,.285,.33,.335)+.04*X*clamp(z,0,1),y-(v-.036),.015),.03-z,.03),-.36-y,.03)); // jaw plate
  h=Math.max(h,-Math.max(Math.abs(y-v)-.034,X-.235,.02-z,-(bowl+.06))); // visor
  h=Math.min(h,smax(smax(bowl-.040,X-.030,.02),z>0?v+.045-y:-.16-y,.02)); // ridge over the top
  const q=root(x,z);for(let i=0;i<2;i++)h=Math.min(h,Math.max((Math.abs(q-(.275+i*.045+.40*(-.10-i*.10-y)))-.017)*.9,y+.10+i*.10,-.27-i*.11-y,z-.06+.1*i)); // neck guard, two plates
  return h};
const FEATHERS=[[0,.56,0],[.50,.52,1],[-.50,.52,1],[.98,.46,2],[-.98,.46,2]];
const crest=(x:number,y:number,z:number)=>{let d=ell(x,y,z,0,.36,-.03,.15,.06,.09);
  for(const[a,l,i]of FEATHERS){const c=Math.cos(a!),s=Math.sin(a!),yy=y-.32,u=(x*s+yy*c)/l!,v=Math.abs(x*c-yy*s),t=clamp(u,0,1),w=.098*Math.pow(Math.sin(Math.PI*Math.pow(t,.80)),.75)+.004,z0=-.03-.16*t*t-.028*i!;
    d=Math.min(d,Math.max((v-w)*.8,Math.abs(z-z0+v*.25)-.020-.014*clamp(1-v*30,0,1),(u-1)*l!,-u*l!))}return d};
const pad=(x:number,y:number,z:number)=>{const q=root(x,y); // a small drum, z is its axis
  let d=smax(ell(x,y,z,0,0,-.10,.37,.36,.25),-.03-z,.02);d=Math.min(d,root(q-.335,z+.005)-.036,root(q-.215,z-.095)-.020,ell(x,y,z,0,0,.145,.075,.075,.045));
  return Math.min(d,smax(ell(x,y,z,0,0,-.06,.30,.30,.25),z,.02))};
const up=(x:number,y:number,z:number)=>Math.min(tube(x,y,z,-.02,.43,.125,.110),tube(x,y,z,.37,.45,.128,.128));
const fore=(x:number,y:number,z:number)=>{ // elbow at z 0, middle of the fist at z .66
  const d=Math.min(tube(x,y,z,.15,.52,.105,.135),tube(x,y,z,.14,.20,.122,.122),tube(x,y,z,.30,.35,.140,.143),tube(x,y,z,.46,.54,.150,.158));
  let f=smax(smax(Math.abs(x)-.150,Math.abs(y)-.125,.07),Math.abs(z-.66)-.105,.07);for(let i=0;i<4;i++){const a=-.114+i*.076;f=smin(f,cap(x,y,z,[a,.085,.745],[a,-.060,.790],.047,.043),.014)}
  return Math.min(d,smin(f,cap(x,y,z,[-.145,-.01,.63],[-.05,-.125,.775],.050,.043),.018))};
// The open hand of a grab, on the same forearm: the palm faces down (-y), the thumb is where the one of the fist is. From docs/bosses/guardian/source/body.bake.ts
const claw=(x:number,y:number,z:number)=>{const d=Math.min(tube(x,y,z,.15,.52,.105,.135),tube(x,y,z,.14,.20,.122,.122),tube(x,y,z,.30,.35,.140,.143),tube(x,y,z,.46,.54,.150,.158));
  let f=smax(smax(Math.abs(x)-.150,Math.abs(y)-.070,.06),Math.abs(z-.65)-.115,.06);const finger=(a:number[],b:number[],c:number[],r:number)=>{f=smin(f,Math.min(cap(x,y,z,a,b,r,r*.94),cap(x,y,z,b,c,r*.94,r*.66)),.022)};
  for(let i=0;i<4;i++){const u=-.114+i*.076,l=i===0||i===3?-.03:0;finger([u,.005,.74],[u*1.75,.015,.93+l],[u*2.15,-.075,1.07+l],.046)}
  finger([-.12,-.02,.60],[-.25,-.035,.72],[-.285,-.095,.84],.050);return Math.min(d,f)};
const shield=(x:number,y:number,z:number)=>{const q=root(x,y);let d=smax(smax(q-.60,z-.055-.075*(1-q*q*2.6),.02),-.035-z,.02);
  d=smax(d,-smax(q-.50,z+.005,.02),.01);d=Math.min(d,root(q-.600,z)-.042,smax(Math.abs(q-.50)-.018,Math.abs(z+.05)-.05,.01)); // hollow behind, rim, wall of the drum
  d=smin(d,ell(x,y,z,0,0,.128,.075,.075,.035),.01);return Math.min(d,cap(x,y,z,[-.50,0,-.045],[.50,0,-.045],.035,.035),cap(x,y,z,[0,-.48,-.03],[0,.48,-.03],.030,.030))}; // boss of the drum, cross to hold it by
/* Phase 2: the drum bursts along this line, and each half bends round the outside of a fist, BEND is how tightly. Both are repeated in paint.ts */
const BEND=.50,crack=(y:number)=>{const t=(v:number)=>Math.abs(v-Math.floor(v)-.5)*2;return -.055+.085*t(y*2.3+.2)+.040*t(y*6.1)};
const half=(s:number)=>(x:number,y:number,z:number)=>{const u=Math.atan2(x,z+BEND)*BEND,w=root(x,z+BEND)-BEND;return Math.max(shield(u,y,w),(crack(y)-u)*s*.8)*.9};

/* Skirt: eight plates in a ring, the front and back ones broad and on top, over a dark lining. t runs from the waist (0) to the hem (1) */
export const SKIRT=1.70;
const round=(t:number)=>lerp(.36,.77,Math.pow(Math.max(t,0),.88)),broad=(t:number)=>lerp(.50,.36,t); // radius, and half the angle of the front plate
function skirt(){
  const P:number[]=[],N:number[]=[],I:number[]=[],A:number[]=[],U=10,V=22,T=.030,GAP=.012;
  for(let i=0;i<8;i++){const mid=i%4===0,lift=mid?.035:i%4===2?.018:0;
    const at=(u:number,v:number,out:number):V3=>{const y=-v*(SKIRT-(mid?0:.07)-.13*Math.abs(u)),t=-y/SKIRT,f=broad(t),w=(Math.PI-2*f)/3,q=round(t)+lift+.02*(1-u*u)+out;
      const side=i<4?i:i-4,a=(mid?0:f+w*(side-.5))+(i<4?0:Math.PI)+u*((mid?f:w/2)-GAP/q);return[q*Math.sin(a),y,q*Math.cos(a)*.84]};
    const sheet=(rows:number,cols:number,fn:(r:number,c:number)=>V3,shade:(r:number,c:number)=>number,flip:number)=>{const o=P.length/3; // a patch with its own normals, so it meets its neighbors in a sharp edge
      for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const a=r/rows,b=c/cols,e=.01,p=fn(a,b),d=(f:(h:number)=>V3)=>{const m=f(e),n=f(-e);return[m[0]-n[0],m[1]-n[1],m[2]-n[2]]},x=d(h=>fn(a,b+h)),y=d(h=>fn(a+h,b));
        const n=[y[1]!*x[2]!-y[2]!*x[1]!,y[2]!*x[0]!-y[0]!*x[2]!,y[0]!*x[1]!-y[1]!*x[0]!],l=root(n[0]!,n[1]!,n[2]!)*flip||1;P.push(...p);N.push(n[0]!/l,n[1]!/l,n[2]!/l);A.push(shade(a,b))}
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=o+r*(cols+1)+c,b=a+cols+1;I.push(a,b,a+1,b,b+1,a+1)}};
    const under=(b:number)=>mid?1:lerp(.35,1,clamp((1-Math.abs(b*2-1))*5,0,1)); // the lower plates lie in the shadow of the upper ones
    sheet(V,U,(r,c)=>at(c*2-1,r,T),(r,c)=>under(c)*lerp(.55,1,clamp(r*9,0,1)),1);sheet(V,U,(r,c)=>at(c*2-1,r,0),()=>.15,-1);
    for(const s of[-1,1])sheet(V,1,(r,c)=>at(s,r,T*c),()=>.6,-s);sheet(1,U,(r,c)=>at(c*2-1,1,T*(1-r)),()=>.6,1);sheet(1,U,(r,c)=>at(c*2-1,0,T*r),()=>.6,1)}
  return packMesh(P,N,I,A)}
const liner=(x:number,y:number,z:number)=>Math.max((root(x,z/.84)-round(clamp(-y/SKIRT,0,1))+.06)*.8,y+.05,-y-SKIRT+.20);
const inner=(x:number,y:number,z:number)=>Math.min(smax(ring(x,z,.275,.215),Math.abs(y+.25)-.22,.03),smax(root(x,z)-.17,Math.abs(y-.70)-.16,.03)); // the storm seen at the waist and the neck

/* Box of each part, and the size of a cell: the finest one that still shows in the game */
const NETS:Record<string,[(x:number,y:number,z:number)=>number,V3,V3,number]>={
  torso:[torso,[-.72,-.24,-.54],[.72,.80,.56],.0160],helm:[helm,[-.42,-.48,-.50],[.42,.48,.42],.0145],crest:[crest,[-.60,.22,-.36],[.60,.92,.14],.0130],pad:[pad,[-.40,-.40,-.34],[.40,.40,.22],.0200],
  up:[up,[-.16,-.16,-.06],[.16,.16,.50],.0190],fore:[fore,[-.23,-.21,.10],[.23,.17,.86],.0145],claw:[claw,[-.40,-.22,.10],[.36,.17,1.16],.0145],shield:[shield,[-.67,-.67,-.14],[.67,.67,.19],.0180],
  halfL:[half(-1),[-.56,-.67,-.52],[.24,.67,.19],.0180],halfR:[half(1),[-.24,-.67,-.52],[.56,.67,.19],.0180],
  liner:[liner,[-.92,-SKIRT,-.80],[.92,.06,.80],.045],inner:[inner,[-.32,-.52,-.28],[.32,.90,.28],.030],
  core:[(x,y,z)=>cap(x,y,z,[0,0,0],[0,0,1],.066,.066),[-.1,-.1,-.1],[.1,.1,1.1],.025],ball:[(x,y,z)=>ell(x,y,z,0,0,0,.080,.080,.080),[-.12,-.12,-.12],[.12,.12,.12],.020]};
export const guardianData=(k:string)=>{if(k==='skirt')return skirt();const[f,a,b,c]=NETS[k]!;return netData(f,a,b,c,.006)};
