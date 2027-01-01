// Proposed head of Woodclad: a samurai helmet closed over the whole face. Drawn on the blueprint only, not in the game yet.
// Every part is a distance function around the joint of the head (x screen right, y up, z toward the player). blueprint.ts paints by position, so move both together
import {clamp} from '../../../../src/core/num.bake.ts';
import {cap,ell,netData,smin} from '../../../../src/engine/mesh.bake.ts';
const both=(a:number,b:number,r:number)=>{a+=r;b+=r;return Math.min(Math.max(a,b),0)+Math.hypot(Math.max(a,0),Math.max(b,0))-r}; // where two shapes overlap, edge rounded by r
const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k);
const blade=(x:number,y:number,ax:number,ay:number,bx:number,by:number,r1:number,r2:number)=>{const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(x-ax-dx*t,y-ay-dy*t)-r1-(r2-r1)*t};
/* Ribbed bowl, band over its top, knob, rim, and the peak over the brow */
const bowl=(x:number,y:number,z:number)=>{const X=Math.abs(x),q=Math.hypot(x,z+.02),rib=.007*Math.pow(Math.max(0,Math.cos(Math.atan2(x,z+.02)*16)),6)*clamp((.33-y)*12,0,1),b=ell(x,y,z,0,.07,-.02,.262,.270,.285)-rib;
  let h=Math.max(b,.03-y);h=Math.min(h,both(Math.max(b-.016,.06-y),X-.040,.010));h=smin(h,cap(x,y,z,[0,.33,-.02],[0,.365,-.02],.036,.018),.01);
  h=smin(h,both(Math.abs(q-.272)-.020,Math.abs(y-.058)-.028,.010),.012);
  const f=y-.062-.10*X+.42*Math.max(0,q-.27);return smin(h,both(Math.max(Math.abs(f)-.014,.02-z),Math.max(q-.375+.10*X,.24-q),.012),.012)};
/* Neck guard: three flared plates, open in front where the face guard closes it, and the top one turned back at each side */
const neck=(x:number,y:number,z:number)=>{const X=Math.abs(x),q=Math.hypot(x,z+.02),t=clamp((.035-y)/.100,0,2.999),R=.272+.46*(.045-y)+.022*Math.min(t%1/.86,(1-t%1)/.14);
  const h=both((Math.abs(q-R)-.015)*.9,Math.max(y-.04,-.272-y,z-.105+.12*(.035-y)),.012),u=(X-.335)*.82-(z-.115)*.57,w=(X-.335)*.57+(z-.115)*.82;
  return Math.min(h,both(Math.abs(w)-.016,Math.max(Math.abs(u),Math.abs(y+.012))-.066,.014))};
/* Flat horns on an S curve, from the sun on the brow */
const HORN=Array.from({length:17},(_,i)=>{const t=i/16,u=1-t,b=(p:number,q:number,r:number,s:number)=>u*u*u*p+3*u*u*t*q+3*u*t*t*r+t*t*t*s;return[b(.03,.33,.20,.35),b(.125,.14,.44,.69),.030+.010*Math.sin(Math.min(1,t*1.6)*Math.PI/2)-.034*Math.pow(t,2.2)]});
const horns=(x:number,y:number,z:number)=>{const X=Math.abs(x);let d=9;for(let i=0;i<16;i++)d=Math.min(d,blade(X,y,HORN[i]![0]!,HORN[i]![1]!,HORN[i+1]![0]!,HORN[i+1]![1]!,HORN[i]![2]!,HORN[i+1]![2]!));
  return Math.min(both(d,Math.abs(z-.287+.24*(y-.10)+.55*X*X)-.016,.010),both(Math.hypot(x,y-.125)-.060,Math.abs(z-.285)-.032,.010))};
/* Face guard, two solid plates as wide as the bowl: the upper one carries on from the helmet and leaves only the eye slits,
   the lower one laps over it from ear to ear, smooth but for the breathing slots where a mouth would be */
export const lap=(X:number)=>-.100+.42*X; // top edge of the lower plate
const face=(x:number,y:number,z:number)=>{const X=Math.abs(x);let b=smin(ell(x,y,z,0,-.04,.01,.240,.235,.240),ell(x,y,z,0,-.20,.085,.120,.125,.130),.08)-.014*Math.exp(-x*x/.0016);
  b=smax(b,(X-.236)*.808-(y+.045)*.590,.045);b=smax(b,(-y-.335+.72*(.19-z))*.81,.05); // jaw: cut to a V from the front, and rising to the ear from the side
  b=smin(b,cap(x,y,z,[0,-.19,.160],[0,-.306,.196],.078,.024),.060); // pointed chin
  let m=smin(b,cap(x,y,z,[0,.030,.235],[0,-.078,.262],.014,.027),.030);m=smin(m,cap(X,y,z,[.022,-.002,.250],[.170,.058,.165],.017,.015),.015);
  m=Math.max(m,-cap(X,y,z,[.046,-.032,.268],[.142,.002,.186],.017,.024));
  const e=y-lap(X);m=Math.min(m,both(b-.018,e,.007),both(b-.029,Math.abs(e+.015)-.013,.006));
  const c=y+.168-2.6*x*x,k=Math.round(x/.031),slot=Math.max(Math.abs(x-clamp(k,-2,2)*.031)-.0085,Math.abs(c)-.036+.25*Math.abs(x),-(b+.006));m=Math.max(m,-slot);
  m=Math.max(m,-.02-z-.35*Math.max(0,y+.14));return m};
/* Throat guard: two plates hanging from the chin */
const throat=(x:number,y:number,z:number)=>{const q=Math.hypot(x,z-.03),d=-.262-y,t=clamp(d/.064,0,1.999),R=.140+.66*d+.016*Math.min(t%1/.86,(1-t%1)/.14);return both((Math.abs(q-R)-.012)*.85,Math.max(y+.262,-.388-y,-.07-z),.009)};
export const HEAD={bowl:()=>netData(bowl,[-.40,-.02,-.36],[.40,.42,.42],.0115),neck:()=>netData(neck,[-.48,-.30,-.50],[.48,.08,.20],.0115),horns:()=>netData(horns,[-.40,.03,.02],[.40,.73,.36],.0105),face:()=>netData(face,[-.29,-.36,-.26],[.29,.22,.34],.0088),throat:()=>netData(throat,[-.30,-.41,-.10],[.30,-.21,.32],.0095)};
