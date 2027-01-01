// Head of Woodclad: a samurai helmet closed over the whole face. Pure code, also runs in the worker.
// Every part is a distance function around the joint of the head (x screen right, y up, z toward the player). Two places paint by position, so move them along with a shape:
// the shader in body.ts, and the blueprint in docs/bosses/wooden/source/blueprint.ts, which draws these same parts
import {clamp} from '../../core/num.bake.ts';
import {cap,ell,netData,packMesh,root,smin} from '../../engine/mesh.bake.ts';
export const both=(a:number,b:number,r:number)=>{a+=r;b+=r;return Math.min(Math.max(a,b),0)+root(Math.max(a,0),Math.max(b,0))-r}; // where two shapes overlap, edge rounded by r
const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k);
const blade=(x:number,y:number,ax:number,ay:number,bx:number,by:number,r1:number,r2:number)=>{const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);return root(x-ax-dx*t,y-ay-dy*t)-r1-(r2-r1)*t};
/* Bowl, band over its top, knob, rim, and the peak over the brow */
const bowl=(x:number,y:number,z:number)=>{const X=Math.abs(x),q=root(x,z+.02),b=ell(x,y,z,0,.07,-.02,.262,.270,.285);
  let h=Math.max(b,.03-y);h=Math.min(h,both(Math.max(b-.016,.06-y),X-.040,.010));h=smin(h,cap(x,y,z,[0,.33,-.02],[0,.365,-.02],.036,.018),.01);
  h=smin(h,both(Math.abs(q-.272)-.020,Math.abs(y-.058)-.028,.010),.012);
  const f=y-.062-.10*X+.42*Math.max(0,q-.27);return smin(h,both(Math.max(Math.abs(f)-.014,.02-z),Math.max(q-.375+.10*X,.24-q),.012),.012)};
/* Neck guard: three flared plates, open in front where the face guard closes it, and the top one turned back at each side */
const neck=(x:number,y:number,z:number)=>{const X=Math.abs(x),q=root(x,z+.02),t=clamp((.035-y)/.100,0,2.999),R=.272+.46*(.045-y)+.020*Math.min(t%1/.72,(1-t%1)/.28);
  const h=both((Math.abs(q-R)-.015)*.9,Math.max(y-.04,-.272-y,z-.105+.12*(.035-y)),.012),u=(X-.335)*.82-(z-.115)*.57,w=(X-.335)*.57+(z-.115)*.82;
  return Math.min(h,both(Math.abs(w)-.016,Math.max(Math.abs(u),Math.abs(y+.012))-.066,.014))};
/* Flat horns on an S curve, from the sun on the brow */
const HORN=Array.from({length:17},(_,i)=>{const t=i/16,u=1-t,b=(p:number,q:number,r:number,s:number)=>u*u*u*p+3*u*u*t*q+3*u*t*t*r+t*t*t*s;return[b(.03,.33,.20,.35),b(.125,.14,.44,.69),.030+.010*Math.sin(Math.min(1,t*1.6)*Math.PI/2)-.034*Math.pow(t,2.2)]});
const horns=(x:number,y:number,z:number)=>{const X=Math.abs(x);let d=9;for(let i=0;i<16;i++)d=Math.min(d,blade(X,y,HORN[i]![0]!,HORN[i]![1]!,HORN[i+1]![0]!,HORN[i+1]![1]!,HORN[i]![2]!,HORN[i+1]![2]!));
  return Math.min(both(d,Math.abs(z-.287+.24*(y-.10)+.55*X*X)-.016,.010),both(root(x,y-.125)-.060,Math.abs(z-.285)-.032,.010))};
/* Face guard. A dark upper plate carries on from the helmet and holds the eye slits. Below it one smooth plate shaped like a shield covers nose and mouth,
   with a keel down the middle; a rolled band along its top edge dips under each eye. An upright bar covers each cheek and a band runs around the chin */
const edge=(X:number)=>{const t=clamp(X/.095,0,1);return-.018-.042*t*t*(3-2*t)+3.5*Math.max(0,X-.11)**2}; // top edge of the shield
const shield=(X:number,y:number)=>{const a=X/.184,t=Math.max(0,-.05-y)/.262;return(a**2.2+t**1.48-1)/root(11.96*a**1.2,5.65*t**.48,3)}; // distance to its outline, below zero inside
const face=(x:number,y:number,z:number)=>{const X=Math.abs(x),e=y-edge(X),s=shield(X,y);
  let u=ell(x,y,z,0,-.03,.0,.238,.30,.236);u=smin(u,cap(X,y,z,[.022,.004,.246],[.170,.062,.165],.018,.015),.018);u=Math.max(u,-cap(X,y,z,[.046,-.030,.262],[.142,.004,.182],.016,.023),-.075-y); // upper plate, brow, eye slits
  const b=ell(x,y,z,0,-.06,.0,.252,.46,.236),keel=b-.034*Math.max(0,1-X/.15),jaw=(-y-.368+.75*(.19-z))*.8;
  let m=both(b-.006,Math.max(s-.046,jaw),.008); // cheek bars, and the chin band below them
  m=Math.min(m,both(keel-.012,Math.max(s,e),.005),both(keel-.024,Math.max(Math.abs(e+.011)-.011,s-.003),.006)); // shield, rolled top edge
  return Math.max(Math.min(u,m),-.06-z)};
/* Parts in the order the shader knows them, with their box and the finest cell worth drawing */
type V3=[number,number,number];
const PARTS:[string,(x:number,y:number,z:number)=>number,V3,V3,number][]=[['bowl',bowl,[-.40,-.02,-.36],[.40,.42,.42],.0115],['neck',neck,[-.48,-.30,-.50],[.48,.08,.20],.0115],['horns',horns,[-.40,.03,.02],[.40,.73,.36],.0105],
  ['face',face,[-.29,-.38,-.10],[.29,.22,.34],.0064]];
export const HEAD_PARTS=PARTS.map(p=>p[0]);
export const headPart=(name:string,coarse=1)=>{const[,f,a,b,c]=PARTS.find(p=>p[0]===name)!;return netData(f,a,b,c*coarse,.006)};
/* All parts in one mesh, so the head stays one block for the game. Crevice shading (0 to 1) carries the part as well: part * 2 + shading */
export const headData=()=>{const P:number[]=[],N:number[]=[],I:number[]=[],A:number[]=[];
  HEAD_PARTS.forEach((n,i)=>{const d=headPart(n,n==='face'?1.4:n==='horns'?1:1.25),o=P.length/3;for(const v of d.P)P.push(v);for(const v of d.N)N.push(v);for(const v of d.A)A.push(i*2+v);for(const v of d.I)I.push(v+o)});return packMesh(P,N,I,A)};
