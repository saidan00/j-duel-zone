// Meshes of the Fire Swordsman. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// A thin wanderer in a wide straw hat, after the blueprint in docs/bosses/swordsman/. Axes: x screen right, y up, z toward the player, each part around its own joint.
// Cloth and limbs are distance functions. What needs a clean edge or is large and thin (hat, skirt, blade, sheath, scarf ends, wrist wraps) is laid out directly: far fewer triangles.
// paint.ts paints by position and repeats some of these measures: move the paint along with a shape
import {clamp,lerp} from '../../core/num.bake.ts';
import {cap,ell,netData,packMesh,root,smin} from '../../engine/mesh.bake.ts';
type V3=[number,number,number];
type Sdf=(x:number,y:number,z:number)=>number;
const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k),soft=(t:number)=>t*t*(3-2*t),tri=(v:number)=>Math.abs(v-Math.floor(v)-.5)*2;
const ring=(x:number,z:number,w:number,d:number)=>{const a=root(x/w,z/d),b=root(x/w/w,z/d/d);return b<1e-5?-Math.min(w,d):a*(a-1)/b}; // distance to an oval, seen from above
const tube=(x:number,y:number,z:number,a:number,b:number,r1:number,r2:number)=>smax(root(x,y)-lerp(r1,r2,clamp((z-a)/(b-a),0,1)),Math.abs(z-(a+b)/2)-(b-a)/2,.02);

/* ── Distance functions ── */
// The coat: the panel on its right lies on top, both edges are straw bands, the sash goes round in three turns
export const lapel=(y:number)=>lerp(.11,-.15,(y+.30)/1.02); // where the edge of the top panel runs
const torso:Sdf=(x,y,z)=>{const t=clamp((y+.45)/1.05,0,1),w=lerp(.265,.44,soft(t)),d=lerp(.205,.262,Math.sin(t*2.1)),a=Math.atan2(x,z);
  const fold=.011*Math.sin(a*8+Math.sin(y*9)*.9)*clamp(1-Math.abs(y+.10)/.26,0,1)+.006*Math.sin(x*16+y*20)*clamp((y-.1)*3,0,1)*clamp((Math.abs(x)-.16)*6,0,1); // gathered above the sash, pulled toward the armpits
  const sh=ring(x,z,w,d)-fold-.020*clamp((y+.28)*12,0,1)*clamp((.02-y)*4,0,1);let b=smax(smax(sh,y-.76+.95*x*x,.10),-.46-y,.02);
  if(z>0){const u=x-lapel(y),v=x+lapel(y),top=.95*x*x+y-.745,e=clamp(z*9,0,1);b=Math.min(b,smax(smax(sh-.016*e,u-.028,.008),top,.02),smax(smax(sh-.026*e,Math.abs(u)-.030,.010),top,.02),smax(smax(smax(sh-.012*e,Math.abs(v)-.030,.010),-u,.01),top,.02))} // panel on top, its band, the band under it
  const s=(y+.455)/.057;return Math.min(b,smax(Math.max(sh-.026-.012*Math.sqrt(Math.max(0,1-(2*(s-Math.floor(s))-1)**2)),-.20-sh),Math.abs(y+.37)-.088,.015))};
// What the torn coat of phase 2 shows: a body of coal, just inside it
const chest:Sdf=(x,y,z)=>{const t=clamp((y+.45)/1.05,0,1);return smax(smax(ring(x,z,lerp(.240,.415,soft(t)),lerp(.178,.235,Math.sin(t*2.1)))-.012*clamp(1-Math.abs(x)*9,0,1)*clamp(-y*3+.9,0,1),y-.735+.95*x*x,.10),-.42-y,.02)};
// The bow of the sash and its two ends, down the back over the skirt. y 0 is the top of the skirt
export const SKIRT=2.60,skirtR=(t:number)=>lerp(.285,.70,Math.pow(t,.86));
const knot:Sdf=(x,y,z)=>{let d=ell(x,y,z,0,.05,-.290,.070,.075,.060);for(const s of[-1,1]){d=smin(d,smax(ell(x,y,z,s*.125,.062,-.290,.105,.066,.045),-ell(x,y,z,s*.165,.062,-.290,.060,.034,.09),.015),.012);
  const t=clamp((.02-y)/2.6,0,1),cx=s*(.050+.10*(.02-y)),cz=-(skirtR(t)*.86+.045+.012*Math.sin(y*14+s));d=Math.min(d,Math.max(Math.abs(x-cx)-.050,Math.abs(z-cz)*.9-.014,y-.04,-(y+(s>0?.70:.58))+.5*s*(x-cx)))}return d};
// Head of coal. The smooth plate over nose and mouth has a keel and narrows to a V; phase 1 hides it under the cloth
const jaw=(X:number,y:number)=>.775*X-.632*y-.208;
const plate:Sdf=(x,y,z)=>{const X=Math.abs(x);return Math.max(smax(smax(ell(x,y,z,0,-.045,.020,.205,.245,.215),jaw(X,y),.035),z+.42*X-.225,.03),y+.045-.30*X,.02-z,-.262-y)};
const coal:Sdf=(x,y,z)=>{const X=Math.abs(x);let d=smax(ell(x,y,z,0,.030,-.01,.190,.230,.205),jaw(X,y),.05);
  d=smax(d,-cap(X,y,z,[.040,.008,.215],[.150,.046,.150],.014,.020),.018); // sockets of the eyes
  d=Math.min(d,plate(x,y,z));return Math.min(d,smax(root(x,z+.015)-lerp(.115,.175,clamp((-.22-y)/.2,0,1)),Math.abs(y+.30)-.13,.02))};
// Cloth over nose, mouth and chin, a little larger than the plate under it
const mask:Sdf=(x,y,z)=>{const X=Math.abs(x),f=.005*Math.sin((y+.85*X)*62)*clamp((X-.03)*14,0,1)*clamp((-.05-y)*12,0,1);let d=smin(ell(x,y,z,0,-.07,.012,.214,.204,.226),cap(x,y,z,[0,-.10,.108],[0,-.228,.130],.104,.056),.07)-f;
  d=smax(d,y+.026+.15*X,.014);return smax(d,-.30-y,.03)};
// Two turns of scarf around the neck. They rest on the shoulders, or they would sink into the chest when it nods
const scarf:Sdf=(x,y,z)=>{const q=root(x,(z+.02)*1.05),a=Math.atan2(x,z+.02),w=.0065*Math.sin(a*5+y*42)+.004*Math.sin(a*11-y*60);
  return Math.min(root(q-.190,(y+.285+.16*x)*.94)-.070-w,root(q-.222,(y+.378-.16*x)*.92)-.066-w,ell(x,y,z,.15,-.31,-.135,.085,.095,.075)-w)}; // the lump is the knot the two ends hang from
// Phase 2: what is left of the collar, open in front
const collar:Sdf=(x,y,z)=>{const q=root(x,z+.01),a=Math.atan2(x,z+.01),R=lerp(.262,.210,clamp((y+.42)/.25,0,1));return Math.max((Math.abs(q-R)-.016)*.9,-.44-y,(y+.155+.055*tri(a*2.1+.15)+.028*tri(a*5.3)+.05*clamp(1.5-Math.abs(a),0,1))*.7,(.52-Math.abs(a)+.9*(-.34-y))*.2)};
const up:Sdf=(x,y,z)=>{const a=Math.atan2(x,y),f=.007*Math.sin(z*34+Math.sin(a*2)*1.6)*clamp((z-.12)*5,0,1);return smin(ell(x,y,z,0,0,0,.158,.152,.152),tube(x,y,z,0,.52,.143,.138),.05)-f};
// A wide sleeve, hollow where the wrist comes out, deeper below
const sleeve:Sdf=(x,y,z)=>{const t=clamp((z+.08)/.48,0,1),c=y+.055*t,f=.008*Math.sin(Math.atan2(x,c)*5+z*9)*t,o=ell(x,c,0,0,0,0,lerp(.145,.188,t),lerp(.145,.248,t),9)-f;
  const d=smax(o,Math.abs(z-.16)-.24,.025);return smax(d,-Math.max(o+.029,.06-z),.012)};
// A gloved fist around its own middle: thumb on the -x side, back of the hand +y, fingers +z. This is its left hand; mirror it for the right one.
// The thumb is short: it crosses under the palm and only its tip shows past the fist
const fist:Sdf=(x,y,z)=>{const k=.86;x/=k;y/=k;z=z/k+.67;let f=smax(smax(Math.abs(x)-.150,Math.abs(y)-.125,.07),Math.abs(z-.66)-.105,.07);for(let i=0;i<4;i++){const a=-.114+i*.076;f=smin(f,cap(x,y,z,[a,.085,.745],[a,-.060,.790],.047,.043),.014)}
  f=smin(f,cap(x,y,z,[-.145,-.01,.63],[-.077,-.093,.734],.050,.043),.018);return Math.min(f,smax(root(x,y)-.104,Math.abs(z-.545)-.030,.015))*k}; // cuff
// Guard and grip, the middle of the fist at 0
const hilt:Sdf=(x,y,z)=>{const a=Math.atan2(x,z),g=root(x/.118,z/.082),d=Math.min(smax((g-1)*.082,Math.abs(y-.205)-.014,.01),smax(Math.abs((g-1)*.082+.006)-.012,Math.abs(y-.205)-.021,.008));
  return Math.min(d,smax(root(x,z*1.25)-.036-.004*Math.abs(Math.sin(a+y*34))*Math.abs(Math.sin(a-y*34)),Math.abs(y-.01)-.20,.01),smax(root(x,z*1.1)-.045,Math.abs(y+.205)-.024,.012))};

/* ── Laid out directly ── */
/** Collects patches into one mesh. A patch has normals of its own, so where two meet the edge is sharp. out: roughly which way is outside */
function sheets(){const P:number[]=[],N:number[]=[],I:number[]=[],A:number[]=[];
  return{patch(rows:number,cols:number,fn:(a:number,b:number)=>V3,out:(p:V3,a:number,b:number)=>V3,shade:(a:number,b:number)=>number=()=>1){const o=P.length/3,e=.004;
    for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const a=r/rows,b=c/cols,p=fn(a,b),d=(f:(h:number)=>V3)=>{const m=f(e),n=f(-e);return[m[0]-n[0],m[1]-n[1],m[2]-n[2]]},x=d(h=>fn(a,b+h)),y=d(h=>fn(clamp(a+h,0,1),b)),u=out(p,a,b);
      let n=[y[1]!*x[2]!-y[2]!*x[1]!,y[2]!*x[0]!-y[0]!*x[2]!,y[0]!*x[1]!-y[1]!*x[0]!],l=root(n[0]!,n[1]!,n[2]!);if(l<1e-12){n=u;l=root(u[0],u[1],u[2])||1}if(n[0]!*u[0]+n[1]!*u[1]+n[2]!*u[2]<0)l=-l;
      P.push(...p);N.push(n[0]!/l,n[1]!/l,n[2]!/l);A.push(shade(a,b))}
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=o+r*(cols+1)+c,b=a+cols+1;I.push(a,b,a+1,b,b+1,a+1)}},
    done:()=>packMesh(P,N,I,A)}}
/** Turned on a lathe: stations [height, radius] from the bottom up, a sharp edge at each. mid: how its axis bends, flat: how much thinner it is in z */
function lathe(st:[number,number][],cols:number,mid:(y:number)=>number=()=>0,flat=1,turn:(p:V3)=>V3=p=>p){const S=sheets();
  for(let i=0;i<st.length-1;i++){const[y0,r0]=st[i]!,[y1,r1]=st[i+1]!,rows=Math.max(1,Math.round(Math.abs(y1-y0)/.09));
    S.patch(rows,cols,(a,b)=>{const y=lerp(y0,y1,a),r=lerp(r0,r1,a),g=b*Math.PI*2;return turn([mid(y)+r*Math.sin(g),y,r*Math.cos(g)*flat])},(_,__,b)=>{const g=b*Math.PI*2,h=y1-y0;return turn([h*Math.sin(g),r0-r1,h*Math.cos(g)])})}
  return S.done()}
/* Straw hat: a low cone, a little hollow, with a rolled rim. The bite the fire has taken is cut in paint.ts */
export const HAT={R:.76,H:.45,T:.015};
export const roof=(q:number)=>HAT.H*(1-q/HAT.R)-.040*Math.sin(Math.PI*clamp(q/HAT.R,0,1));
function hat(){const S=sheets(),{R,T}=HAT,C=84,TAU=Math.PI*2,at=(q:number,y:number,b:number):V3=>[q*Math.sin(b*TAU),y,q*Math.cos(b*TAU)];
  S.patch(12,C,(a,b)=>{const q=R*(1-a*.96);return at(q,roof(q)+T,b)},()=>[0,1,0],a=>1-.25*a*a*a);
  S.patch(8,C,(a,b)=>{const q=R*(1-a*.96);return at(q,roof(q)-T,b)},()=>[0,-1,0],a=>lerp(.85,.22,Math.min(1,a*1.5)));
  S.patch(8,C,(a,b)=>{const g=a*TAU;return at(R+.021*Math.cos(g),roof(R)+.021*Math.sin(g),b)},(p,a,b)=>[Math.cos(a*TAU)*Math.sin(b*TAU),Math.sin(a*TAU),Math.cos(a*TAU)*Math.cos(b*TAU)]);
  S.patch(7,18,(a,b)=>at(.056*Math.sin(a*2.2),HAT.H-.020+.062*Math.cos(a*2.2),b),(p,a)=>[p[0],Math.cos(a*2.2)*.06,p[2]]); // knob
  S.patch(4,28,(a,b)=>at(.178+.036*a,lerp(.045,roof(.214)-.012,a),b),p=>[p[0],0,p[2]],a=>lerp(.7,.1,a)); // the cap inside, on the head
  return S.done()}
/* Skirt: nine deep pleats and a wavy hem. t runs from the waist (0) to the hem (1) */
export const pleat=(a:number)=>tri(a/Math.PI*4.5); // 0 in the valley, 1 on the ridge
function skirt(){const S=sheets(),hem=(a:number)=>SKIRT-.040-.040*Math.sin(a*11+Math.sin(a*3)),at=(t:number,b:number,drop:number):V3=>{const a=(b*2-1)*Math.PI,y=-t*hem(a),k=-y/SKIRT,f=clamp(k*3.2,0,1),R=skirtR(k)+.050*(soft(pleat(a))-.55)*f*(.55+.45*k)+.018*Math.sin(a*3+k*5)*k-drop;return[R*Math.sin(a),y,R*Math.cos(a)*.86]};
  S.patch(22,144,(a,b)=>at(a,b,0),p=>[p[0],.1,p[2]],(a,b)=>lerp(1,lerp(.34,1,pleat((b*2-1)*Math.PI)),clamp(a*3,0,1))*lerp(.5,1,clamp(a*14,0,1)));
  S.patch(8,72,(a,b)=>at(a,b,.022),p=>[-p[0],0,-p[2]],()=>0);return S.done()}
/* Blade: six flat faces, bent toward the back, the cutting edge on the -x side */
export const bow=(y:number)=>.11*Math.pow(clamp((y-.2)/1.85,0,1),2);
function blade(){const S=sheets(),y0=.20,y1=2.05,edge=(y:number):V3[]=>{const k=clamp((y1-y)/.16,.05,1),w=.046*k,m=bow(y)+.5*(.046-w),h=Math.min(1,k*1.6);return[[m-w,y,0],[m+w*.25,y,.0150*h],[m+w,y,.0095*h]]};
  const side=(i:number,j:number,s:number)=>S.patch(28,1,(a,b)=>{const E=edge(lerp(y0,y1,1-Math.pow(1-a,1.5))),p=E[i]!,q=E[j]!;return[lerp(p[0],q[0],b),p[1],lerp(p[2],q[2],b)*s]},()=>i?[.1,0,s]:[-.2,0,s]);
  for(const s of[-1,1]){side(0,1,s);side(1,2,s)}
  S.patch(28,1,(a,b)=>{const p=edge(lerp(y0,y1,1-Math.pow(1-a,1.5)))[2]!;return[p[0],p[1],p[2]*(b*2-1)]},()=>[1,0,0]);return S.done()}
/** One end of the scarf, flat: x is how far along (0 to 1), y how far across (-1 to 1). The vertex shader lays it along a rope (CLOTH_VS in body.ts) */
function tail(){const S=sheets();S.patch(34,8,(a,b)=>[a,b*2-1,0],()=>[0,0,1]);return S.done()}

/* Box of each part, and the size of a cell: the finest one that still shows in the game */
const NETS:Record<string,[Sdf,V3,V3,number]>={
  torso:[torso,[-.54,-.50,-.36],[.54,.82,.36],.0175],knot:[knot,[-.28,-.74,-.56],[.28,.16,-.20],.0130],coal:[coal,[-.24,-.46,-.25],[.24,.29,.27],.0130],mask:[mask,[-.25,-.33,-.25],[.25,.02,.27],.0115],
  scarf:[scarf,[-.33,-.48,-.34],[.33,-.17,.31],.0140],chest:[chest,[-.48,-.46,-.30],[.48,.78,.30],.0240],collar:[collar,[-.31,-.47,-.31],[.31,-.10,.30],.0150],up:[up,[-.20,-.20,-.20],[.20,.20,.56],.0170],sleeve:[sleeve,[-.24,-.36,-.14],[.24,.24,.44],.0140],
  fist:[fist,[-.19,-.19,-.16],[.19,.17,.19],.0115],hilt:[hilt,[-.14,-.25,-.10],[.14,.25,.10],.0090]};
export const swordsmanData=(k:string)=>{const n=NETS[k];if(n)return netData(n[0],n[1],n[2],n[3],.005);
  if(k==='hat')return hat();if(k==='skirt')return skirt();if(k==='blade')return blade();if(k==='tail')return tail();
  if(k==='sheath')return lathe([[0,0],[0,.066],[.07,.068],[.07,.057],[.19,.058],[.19,.066],[.25,.066],[.25,.058],[1.67,.058],[1.67,.068],[1.79,.066],[1.82,.050],[1.82,0]],20,y=>bow(y+.2),.68);
  return lathe([[.10,0],[.10,.088],[.53,.080],[.53,0]],18,()=>0,1,p=>[p[0],p[2],p[1]])}; // wrist: along z from the elbow
