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
/* Face guard, after the iron half masks (menpo) in the Metropolitan Museum: 32025, 32027, 32039, and the full masks 22520 and 24176.
   A dark upper plate carries on from the helmet and holds the eye slits. The mask itself starts below the eyes: its top edge sags under each eye, climbs the bridge of the nose
   and sweeps up to the ears; strong nose, cheeks creased from the nostrils to the jaw, a grim mouth with a lip around it, and a jaw that narrows to a small blunt chin */
const edge=(X:number)=>-.070+5.2*Math.max(0,X-.10)**2+.068*Math.exp(-X*X/.0013); // top edge of the mask
const lipY=(X:number)=>-.180-3.2*X*X,mouth=(X:number,y:number)=>X>.070?Math.hypot(X-.070,y-lipY(X)):Math.abs(y-lipY(X))-.015*Math.sqrt(1-(X/.070)**4);
const crease=(X:number,y:number,p:number[][])=>{let d=9;for(let i=0;i<p.length-1;i++)d=Math.min(d,blade(X,y,p[i]![0]!,p[i]![1]!,p[i+1]![0]!,p[i+1]![1]!,0,0));return d},gs=(d:number,w:number)=>Math.exp(-d*d/w/w);
const C1=[[.046,-.088],[.082,-.100],[.104,-.130],[.110,-.172],[.094,-.222]],C2=[[.118,-.080],[.148,-.106],[.156,-.144],[.142,-.190]];
const face=(x:number,y:number,z:number)=>{const X=Math.abs(x),e=y-edge(X),m2=mouth(X,y);
  let u=ell(x,y,z,0,-.03,.0,.238,.30,.236);u=smin(u,cap(X,y,z,[.022,.004,.246],[.170,.062,.165],.018,.015),.018);u=Math.max(u,-cap(X,y,z,[.046,-.030,.262],[.142,.004,.182],.016,.023)); // upper plate, brow, eye slits
  let b=ell(x,y,z,0,-.05,.0,.250,.36,.240);b=smax(b,(X-.238)*.836-(y+.050)*.549,.022); // mask: sides narrow from the ears to the chin
  b=smin(b,ell(X,y,z,.118,-.088,.165,.060,.040,.058),.040);b=smin(b,ell(x,y,z,0,-.272,.165,.050,.054,.078),.035); // cheekbones, chin
  b=smax(b,(-y-.326+.62*(.19-z))*.85,.030); // underside of the jaw, rising toward the ears
  b+=.011*gs(crease(X,y,C1),.017)+.008*gs(crease(X,y,C2),.014)+.007*gs(y+.228,.015)*clamp((.07-X)*25,0,1);
  b=smin(b,cap(x,y,z,[0,-.004,.226],[0,-.098,.278],.013,.027),.022);b=smin(b,ell(X,y,z,.033,-.104,.246,.021,.018,.027),.012); // nose and nostrils
  let m=both(b,e,.006);m=Math.min(m,both(b-.009,Math.abs(e+.008)-.008,.005)); // rolled top edge
  m=Math.min(m,both(b-.008,Math.abs(m2-.006)-.006,.005));m=Math.max(m,-Math.max(m2,-(b+.040))); // lip, open mouth
  return Math.max(Math.min(u,m),-.06-z)};
/* Throat guard: three plates hanging under the chin in U curves */
const throat=(x:number,y0:number,z:number)=>{const y=y0-1.1*x*x,q=Math.hypot(x,z-.03),d=-.272-y,t=clamp(d/.056,0,2.999),R=.122+.72*d+.014*Math.min(t%1/.86,(1-t%1)/.14);return both((Math.abs(q-R)-.011)*.8,Math.max(y+.272,-.440-y,-.07-z),.008)};
export const HEAD={bowl:()=>netData(bowl,[-.40,-.02,-.36],[.40,.42,.42],.0115),neck:()=>netData(neck,[-.48,-.30,-.50],[.48,.08,.20],.0115),horns:()=>netData(horns,[-.40,.03,.02],[.40,.73,.36],.0105),face:()=>netData(face,[-.29,-.36,-.27],[.29,.22,.34],.0074),throat:()=>netData(throat,[-.34,-.45,-.10],[.34,-.10,.34],.0095)};
