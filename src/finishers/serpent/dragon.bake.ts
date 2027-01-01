// Dragon head mesh. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {cap,ell,netData,packMesh,smin} from '../../engine/mesh.bake.ts';
/* ── Dragon head ── x symmetric, y up, z toward the snout, head about 1 unit long */
export const AD_EYE=[.188,.150,.115];
const adCone=(x,y,z,...p)=>{let d=9;for(let i=0;i<p.length-1;i++)d=Math.min(d,cap(x,y,z,p[i],p[i+1],p[i][3],p[i+1][3]));return d};
const AD_TOP=(X,y,z)=>{const x=Math.abs(X);
  let d=smin(ell(x,y,z,0,.10,-.14,.245,.205,.33),ell(x,y,z,0,.055,.30,.150,.105,.42),.14);d=smin(d,ell(x,y,z,.045,.075,.60,.105,.085,.115),.06); // skull, snout, nose tip
  d=smin(d,ell(x,y,z,.185,-.005,-.12,.115,.125,.20),.08); // cheekbones
  d=smin(d,cap(x,y,z,[.135,-.030,.02],[.090,-.030,.60],.052,.040),.05); // upper lip
  d=smin(d,adCone(x,y,z,[.085,.175,.30,.030],[.165,.245,.12,.052],[.265,.300,-.12,.040],[.330,.355,-.30,.008]),.035); // brow ridge swept back
  d=smin(d,adCone(x,y,z,[.0,.150,.42,.022],[.0,.215,.12,.034],[.0,.300,-.22,.034]),.05); // nose bridge up to the forehead
  d=smin(d,ell(x,y,z,.088,.128,.625,.040,.034,.052),.03);d=Math.max(d,-ell(x,y,z,.104,.124,.672,.024,.020,.030)); // nostrils
  d=smin(d,-smin(-d,ell(x,y,z,...AD_EYE,.085,.066,.085),.03),.001); // eye sockets
  d=Math.max(d,-ell(x,y,z,0,-.105,.30,.088,.082,.36)); // roof of the mouth
  d=smin(d,adCone(x,y,z,[.120,.270,-.18,.062],[.205,.455,-.44,.046],[.245,.560,-.78,.030],[.225,.690,-1.06,.005]),.04);d=smin(d,adCone(x,y,z,[.205,.455,-.44,.036],[.330,.585,-.60,.022],[.375,.735,-.72,.004]),.02); // horns, branched
  for(const[a,b,r]of[[[.255,.080,-.20],[.560,.200,-.60],.050],[[.265,-.030,-.20],[.620,-.040,-.52],.050],[[.235,-.120,-.16],[.520,-.270,-.42],.044]])d=smin(d,adCone(x,y,z,[...a,r],[(a[0]+b[0])*.52,(a[1]+b[1])*.5+.01,(a[2]+b[2])*.46,r*.8],[...b,.004]),.045); // cheek fins
  let t=adCone(x,y,z,[.098,-.055,.545,.027],[.104,-.150,.565,.017],[.100,-.215,.535,.002]);for(const[zz,l]of[[.42,.085],[.32,.075],[.22,.068],[.13,.060]])t=Math.min(t,adCone(x,y,z,[.116+.09*(.42-zz)*.3,-.055,zz,.019],[.118+.09*(.42-zz)*.3,-.055-l,zz-.008,.002]));return Math.min(d,smin(d,t,.012));
};
const AD_LOW=(X,y,z)=>{const x=Math.abs(X);
  let d=smin(ell(x,y,z,0,-.035,.24,.105,.040,.36),cap(x,y,z,[.150,-.010,-.10],[.078,-.022,.52],.058,.038),.05);d=smin(d,ell(x,y,z,0,-.040,.52,.095,.050,.075),.05);d=Math.max(d,-ell(x,y,z,0,.055,.26,.072,.062,.33)); // lower jaw: two bars of bone, chin, trough
  d=smin(d,ell(x,y,z,.165,-.01,-.13,.075,.085,.12),.05);d=smin(d,adCone(x,y,z,[0,-.065,.50,.040],[0,-.190,.44,.022],[0,-.330,.30,.003]),.03);d=smin(d,adCone(x,y,z,[.075,-.055,.36,.030],[.115,-.165,.24,.016],[.140,-.270,.06,.003]),.03);d=smin(d,adCone(x,y,z,[.130,-.045,.12,.030],[.200,-.135,-.03,.016],[.260,-.215,-.22,.003]),.03); // spiky beard tuft under the chin
  d=smin(d,smin(ell(x,y,z,0,.012,.18,.050,.022,.26),ell(x,y,z,0,.030,.42,.040,.016,.08),.05),.02); // tongue
  let t=adCone(x,y,z,[.078,.010,.515,.022],[.080,.100,.530,.013],[.074,.150,.510,.002]);for(const[zz,l]of[[.40,.066],[.30,.060],[.20,.054]])t=Math.min(t,adCone(x,y,z,[.088+.12*(.4-zz)*.5,.012,zz,.016],[.088+.12*(.4-zz)*.5,.012+l,zz,.002]));return Math.min(d,smin(d,t,.012));
};
function adHalf(sdf,mn,mx,c,e){ // dragon head is symmetric, so only build the right half then mirror it, saving half the time
  const d=netData(sdf,[-2*c,mn[1],mn[2]],mx,c,e),n=d.P.length/3,P=[...d.P],N=[...d.N],I=[...d.I];for(let i=0;i<n;i++){P.push(-d.P[i*3],d.P[i*3+1],d.P[i*3+2]);N.push(-d.N[i*3],d.N[i*3+1],d.N[i*3+2])}for(const v of d.I)I.push(v+n);return packMesh(P,N,I,[...d.A,...d.A]);
}
export const adPart=i=>{if(i===4)return adHalf(AD_LOW,[-.32,-.37,-.28],[.32,.19,.64],.0145,.006);const c=.0165,[q,k]=[[0,38],[36,20],[54,20],[72,41]][i];return adHalf(AD_TOP,[-.66,-.32,-1.10+q*c],[.66,.78,-1.10+(q+k)*c],c,.007)};
