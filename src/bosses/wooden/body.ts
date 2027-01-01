/* ───── Trial fight: the opponent's body ─────
   A wooden armored fighter assembled from rigid blocks, with no skinned skeleton: each joint is a matrix, each block a mesh built from a distance function.
   The torso sits exactly in the bag's coordinate frame (bag.pos, bag.M), so however fists and finishers aim at the bag, they aim at it the same way, with no need to fix each move.
   Axes: x screen right, y up, z toward the player. s: -1 the arm on the left of the screen, 1 on the right */
import {clamp,lerp} from '../../core/base.ts';
import {later} from '../../engine/bake.ts';
import {add,cross,dot,len,m3m,m3tv,m3v,mat,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {HALF,LIGHT,NOISE,STAR_VS,draw,gl,keptMesh,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {bag,ko} from '../../target/bag.ts';
import {duel} from './state.ts';
import {fin} from '../../finishers/finisher.ts';
import {CRUSH_VS} from '../shared/crush.ts';
import {HOLE_FS} from '../shared/hole.ts';
import {squeezeOf} from './hurt/crush.ts';
import {wrecked} from './hurt/state.ts';
import type {DrawHooks,Mesh,Program} from '../../target/types.ts';
export interface Pose14 { root?:number[]; turn?:number[]; head?:number[]; L?:number[]; R?:number[] }
interface Shard { part:string; m:Float32Array; arm:number; c:number[]; v:number[]; ax:number[]; w:number; k:number }

const DU_PARTS=['torso','head','pad','up','fore','skirt','gorget'],duMesh={} as Record<string,Mesh>;for(const k of DU_PARTS)later('duel',()=>{duMesh[k]=keptMesh('duel',[k])});

/* uB: the torso in the scene, uL: this block in the torso's frame. Squeezing happens between the two, so it runs across all blocks */
const DU_VS=`#version 300 es
precision highp float;
in vec3 aP,aN; in float aA; uniform mat4 uVP,uB,uL; out vec3 vW,vN,vL,vQ; out float vA,vK; // vQ: position in the torso's frame, before squeezing
${CRUSH_VS}
void main(){
  vec3 p=(uL*vec4(aP,1)).xyz,n=mat3(uL)*aN; vL=aP; vQ=p; vA=aA; vK=0.;
  if(uCr[1].w>0.){ n=normalize(n); vec3 t=cross(vec3(0,1,0),n); t=dot(t,t)<1e-4?vec3(1,0,0):normalize(t); vec3 b=cross(n,t),o=deform(p,n); vK=K; n=cross(deform(p+t*.012,n)-o,deform(p+b*.012,n)-o); p=o; }
  vec4 w=uB*vec4(p,1); vW=w.xyz; vN=mat3(uB)*n; gl_Position=uVP*w;
}`;
const DU_FS=LIGHT+NOISE+HOLE_FS+`
in vec3 vW,vN,vL,vQ; in float vA,vK; uniform vec3 uCam,uHot,uFist,uLampC; uniform int uPart; uniform vec4 uK,uLamp,uLit; // uK: how big the core and eyes glow, white flash on hit, cracks, heated fists; uLamp: the finisher's lamp
const vec3 INK=vec3(.030,.030,.082),INK2=vec3(.046,.050,.138),RED=vec3(.42,.012,.020),GOLD=vec3(.80,.44,.12);
float ln(float d,float w){return smoothstep(w,w*.35,abs(d));}
/* Outlines of the face guard, the same as in head.bake.ts */
float blade(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(r1,r2,t);}
float edge(float X){float k=max(0.,X-.11);return -.018-.042*smoothstep(0.,.095,X)+3.5*k*k;}
float shield(float X,float y){float a=max(X/.184,1e-4),t=max(1e-4,-.05-y)/.262;return(pow(a,2.2)+pow(t,1.48)-1.)/length(vec3(11.96*pow(a,1.2),5.65*pow(t,.48),3.));}
void main(){
  float ha,hd=9.; if(uPart==7){holeEdge(vQ,ha);o=vec4(tone(holeWall(vQ,normalize(vN),ha)),1.);return;} if(uPart==0||uPart==6){hd=holeEdge(vQ,ha);if(hd<0.)discard;}
  vec3 n=normalize(vN),v=normalize(uCam-vW),a=INK; float rough=.34,sp=.06,ao=mix(.30,1.,vA),hot=0.,g=0.; vec3 p=vL;
  if(uPart==0){ float k=length(p.xy-vec2(0.,.30)); bool f=p.z>.1;
    if(p.y<.10){ float r=fract((p.y+.72)/.15); g=ln(r-.93,.07); float c=ln(fract(p.x*9.)-.5,.16)*step(r,.84)*step(.16,r); a=mix(a,RED,c); ao*=.62+.38*smoothstep(0.,.22,r); }
    g=max(g,ln(p.y-.10,.020)); if(p.y>.80){a=vec3(.03);rough=.9;g=0.;}
    if(f){ g=max(g,smoothstep(.175,.165,k)*smoothstep(.112,.122,k)); if(k<.125){hot=1.;a=vec3(.02);g=0.;} g=max(g,ln(abs(p.x)-.02-.0*p.y,.010)*step(.50,p.y)*step(p.y,.78)); }
  }else if(uPart==1){ float h=floor(vA*.5),X=abs(p.x),q=length(p.xz+vec2(0.,.02)); ao=mix(.30,1.,vA-h*2.); // helmet: h is the part, in the order of head.bake.ts
    if(h<.5){ float f=p.y-.062-.10*X+.42*max(0.,q-.27); // bowl, band over its top, rim, peak
      if(p.z>.02&&q>.28&&abs(f)<.03)g=smoothstep(.030,.022,abs(q-.375+.10*X));
      else if(p.y>.088){ a=INK2; if(X<.043)a=RED; else ao*=1.-.6*ln(fract(atan(p.x,p.z+.02)*2.546479+.5)-.5,.075); g=max(ln(X-.038,.007),step(.335,p.y)); } else g=ln(p.y-.084,.009); }
    else if(h<1.5){ vec2 k=vec2((X-.335)*.82-(p.z-.115)*.57,p.y+.012); float d=max(abs(k.x),abs(k.y)); // neck guard, laced in red, its top plate turned back
      if(abs((X-.335)*.57+(p.z-.115)*.82)<.022&&d<.072){ a=mix(INK2,RED,step(length(k),.022)); g=max(smoothstep(.050,.054,d),ln(length(k)-.028,.007)); }
      else{ float r=fract((.035-p.y)/.100); a=mix(a,RED,ln(fract(atan(p.x,p.z+.02)*7.)-.5,.17)*step(.14,r)*step(r,.72)); g=smoothstep(.76,.80,r)*step(p.y,.02); } }
    else if(h<2.5){ float s=length(p.xy-vec2(0.,.125)); a=s<.052&&s>.040&&p.z>.235?RED:vec3(.86,.40,.060); rough=.32; sp=.40; } // horns, and the sun they spring from
    else if(h<3.5){ float l=p.y-edge(X),s=shield(X,p.y); a=INK2; // face guard
      if(l>0.&&s<0.){ float e=blade(vec2(X,p.y),vec2(.046,-.030),vec2(.142,.004),.0160,.0230); hot=smoothstep(.003,-.004,e)*step(.10,p.z); a=mix(a,vec3(.012),smoothstep(.014,.004,e)); }
      else if(s<-.0025&&p.z>.10){ a=mix(RED,RED*.25,ln(X,.006)); rough=.28; g=smoothstep(-.0240,-.0215,l); }
      else{ a=mix(a,INK*.8,smoothstep(.002,-.002,p.y+.165+.45*(.20-X))); g=smoothstep(.0125,.0105,s)*step(l,0.)*step(.06,p.z); } } }
  else if(uPart==2){ float r=fract((p.y+.63)/.13); g=ln(r-.90,.10)*step(0.,p.x+.08); a=mix(a,RED,ln(fract(p.z*9.)-.5,.18)*step(.2,r)*step(r,.78)*step(0.,p.x)); }
  else if(uPart==3){ if(abs(p.z-.50)<.040){a=vec3(.10,.10,.13);sp=.25;} else { float w=vn(vec2(p.z*3.,atan(p.y,p.x)*5.))*.6+vn(vec2(p.z*9.,atan(p.y,p.x)*19.))*.4; a=mix(vec3(.30,.13,.045),vec3(.62,.34,.15),w); rough=.62;sp=.03; } }
  else if(uPart==4){ if(p.z>.735){ a=vec3(.060,.058,.085); rough=.30; sp=.22; // dark steel: red is reserved for the heavy attack tell
      ao*=mix(.6,1.,smoothstep(.0,.35,vA)); hot=uK.w*smoothstep(.72,1.05,p.z); } else { g=max(ln(p.z-.66,.030),ln(p.z-.16,.022)); a=mix(a,RED,ln(fract(p.z*8.)-.5,.14)*step(p.y,-.02)*step(.2,p.z)*step(p.z,.58)); } }
  else if(uPart==6){ vec2 q=vec2(p.x*1.06,.93-p.y); float r=fract((length(q)-.14)/.064); a=mix(a,RED,ln(fract(atan(q.x,q.y)*4.)-.5,.17)*step(.16,r)*step(r,.68)); g=smoothstep(.74,.78,r); } // throat guard
  else { float s=cos(atan(p.x,p.z)*9.); a=mix(RED*.55,INK*1.3,smoothstep(-.35,.05,s)); rough=mix(.9,.45,smoothstep(-.35,.05,s)); float r=fract(-p.y/.30); g=ln(r-.94,.03)*smoothstep(-.1,.2,s); ao*=.55+.45*smoothstep(-.5,.4,s); }
  ao*=1.-.72*vK; a=mix(a,GOLD,g); rough=mix(rough,.30,g); sp=mix(sp,.45,g);
  float lit=hot; if(uPart==0)lit*=uK.x*(.75+.25*vn(p.xy*18.+uK.x)); else if(uPart==1)lit*=uK.x*1.1;
  vec3 c=shade(a,n,v,rough,sp,ao);
  if(uK.z>0.){ float q=abs(vn(p.xy*6.5+p.z*4.)-.5),w=ln(q,.030+.02*uK.z)*smoothstep(1.02-uK.z,1.25-uK.z,vn(p.yz*3.1+p.x*2.)+.25); c+=uHot*w*2.2*uK.z; } // armor cracks gradually as posture is about to break
  if(uLamp.w>0.){vec3 l=uLamp.xyz-vW; float d=length(l); c+=uLampC*uLamp.w*(.25+.75*max(dot(n,l/d),0.))*.5/(.35+2.*d*d);}
  float rim=1.-max(dot(n,v),0.); if(uLit.w>0.)c+=uLit.rgb*uLit.w*exp(-max(vW.y+1.25,-.4)*.95)*(.05+.60*rim*rim)*ao; // light bounced up from the floor, as on the bag
  c+=mix(vec3(.30,.38,.95),uHot,.35)*pow(rim,3.)*.55*ao*(1.-.9*uSun.w); // rim light to separate from the dark background
  if(uPart==4){c*=1.-.88*lit;c+=uFist*lit*(.85+1.3*rim);}else c+=uHot*lit*2.1+vec3(1.,.9,.75)*max(0.,lit-.9)*.7; c=mix(c,vec3(2.4),uK.y*(.08+.92*rim*rim));
  if(hd<.5)c=holeBurn(c,hd,ha);
  o=vec4(tone(c),1.); if(uGray>0.&&uPart==4)o.rgb=mix(o.rgb,film(c),clamp(lit*1.4,0.,1.)); // the glowing fists of a grab keep their color
}`;
/* A quad placed around a point: attack tell, shockwave ring, contact flash */
const DU_Q_FS=`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uS; uniform vec3 uC; // uS: type, age 0..1, angle, intensity
void main(){ float c=cos(uS.z),s=sin(uS.z),l=length(vP),a=0.,w=0.; vec2 p=mat2(c,s,-s,c)*vP; float k=1.-uS.y;
  if(uS.x<.5){ float e=exp(-l*9.),q=1.5+6.*uS.y,x=exp(-abs(p.x)*34.-abs(p.y)*q),y=exp(-abs(p.y)*34.-abs(p.x)*q); a=clamp(e*1.2+(x+y)*1.25,0.,1.)*min(1.,k*1.6); w=clamp(e*1.8+(x+y-.25)*.9,0.,1.); }
  else if(uS.x<1.5){ float R=.96*(1.-pow(k,3.)),t=.008+.050*k; a=smoothstep(t,0.,abs(l-R)-.004)*k; w=smoothstep(t*.5,0.,abs(l-R)); }
  else { a=exp(-l*l*5.)*k*k; w=exp(-l*l*12.); }
  a*=uS.w*smoothstep(1.,.86,l); o=vec4(mix(uC,vec3(1.),w)*a,a*.55); }`;
export const duP=program(DU_VS,DU_FS),duQuadP=program(STAR_VS,DU_Q_FS);

/* ── Pose ──
   14 numbers: root (x,y,z), rotation (turn, bow, lean), head (bow, look around), left and right fist in the torso frame. Each number is a spring chasing its target, so changing stance is always smooth and weighty;
   only while throwing an attack does the fist follow a preset path so that it lands on time */
export const DU_REST=[0,0,0, 0,.06,0, .05,0, -.27,.50,.60, .27,.56,.54];
export const duRig={x:[...DU_REST],v:new Array(14).fill(0),to:[...DU_REST],w:11,M:[1,0,0,0,1,0,0,0,1],pos:[0,0,0],pad:[0,0,0,0,0,0],padV:[0,0,0,0,0,0]}; // pad: how each shoulder armor is turned, left then right, as axis times angle
const DU_HIP=[0,-.90,0],duSh=(s:number)=>[s*.56,.63,-.02];
export const DU_STAND:Pose14={turn:[0,0,0],head:[.35,0],L:[-.56,-.30,.20],R:[.56,-.30,.20]}; // while a finisher plays
export function duSet(o:Pose14){ // o: {root, turn, head, L, R}: any part not mentioned returns to the guard pose
  const r=duRig.to;[o.root||[0,0,0],o.turn||[0,.06,0],o.head||[.05,0],o.L||DU_REST.slice(8,11),o.R||DU_REST.slice(11,14)].flat().forEach((v,i)=>r[i]=v)}
export function duSpring(dt:number,skip=-1){ // skip: the fist that is running its own path (0 left, 1 right, 2 both)
  for(let n=Math.max(1,Math.ceil(dt*240)),h=dt/n;n--;)for(let i=0;i<14;i++){if(skip>=0&&i>=8&&(skip===2||(i>10?1:0)===skip))continue;
    const w=duRig.w;duRig.v[i]+=((duRig.to[i]-duRig.x[i])*w*w-duRig.v[i]*w*1.5)*h;duRig.x[i]+=duRig.v[i]*h}
  duPads(dt)}
export const duKick=(i:number,...v:number[])=>v.forEach((k,j)=>duRig.v[i+j]+=k);
export function duPoseBag(){ // called in poseBag() when no finisher is placing the bag itself
  const x=duRig.x,M=m3m(rotAxis([0,1,0],x[3]),m3m(rotAxis([1,0,0],x[4]),rotAxis([0,0,1],x[5])));
  const y=(bag.move>0?-bag.lift:bag.lift+bag.y*.5)+wrecked.rise-wrecked.sink; // when run through it slumps down; a new opponent drops from above
  bag.T=M;bag.M=wrecked.spin?m3m(M,rotAxis([0,1,0],wrecked.spin)):M;bag.pos=add(add([x[0],x[1]+y,x[2]],DU_HIP),m3v(M,mul(DU_HIP,-1)));bag.top=add(bag.pos,m3v(M,[0,HALF,0]));
}
/* Matrix of each block in the torso frame. The arm bends in two segments, elbow pointing out and down */
const DU_L1=.66,DU_L2=.92;
const duFrame=(z:number[],up:number[])=>{z=norm(z);const x=norm(cross(up,z));return[x,cross(z,x),z]};
function duElbow(i:number,F:number[]){ // S shoulder, E elbow, po: where the elbow points, k: how much the arm is stretched
  const s=i?1:-1,S=duSh(s),d=sub(F,S),l=Math.max(len(d),.34),full=(DU_L1+DU_L2)*.995,k=Math.max(1,l/full),a=DU_L1*k,b=DU_L2*k; // when out of reach the arm stretches a little, too fast for the eye to notice
  const z=norm(d),cs=clamp((a*a+l*l-b*b)/(2*a*l),-1,1);let po=[s*.80,-.75,-.25];po=norm(sub(po,mul(z,dot(po,z))));
  return{s,S,E:add(S,add(mul(z,a*cs),mul(po,a*Math.sqrt(1-cs*cs)))),po,k};
}
/* The shoulder armor is tied to the upper arm: it turns the way the arm has turned from the guard pose, a little less, and being heavy it arrives late and swings past.
   back: follows less when the arm is pulled behind, or the open side of the armor would face the player */
const DU_PAD={follow:.72,back:.25,max:1.45,w:20,damp:1.05},duUpper=(i:number,F:number[])=>{const{S,E}=duElbow(i,F);return norm(sub(E,S))},duRestArm=[0,1].map(i=>duUpper(i,DU_REST.slice(8+i*3,11+i*3)));
function duPads(dt:number){
  const to=[0,1].flatMap(i=>{const A=duUpper(i,duRig.x.slice(8+i*3,11+i*3)),X=cross(duRestArm[i],A),l=len(X),f=lerp(DU_PAD.follow,DU_PAD.back,clamp((duRestArm[i][2]-A[2])*2.5,0,1));return l<1e-4?[0,0,0]:mul(X,Math.min(DU_PAD.max,Math.atan2(l,dot(duRestArm[i],A))*f)/l)}),{w,damp}=DU_PAD,{pad,padV}=duRig;
  for(let n=Math.max(1,Math.ceil(dt*240)),h=dt/n;n--;)for(let j=0;j<6;j++){padV[j]+=((to[j]-pad[j])*w*w-padV[j]*w*damp)*h;pad[j]+=padV[j]*h}
}
function duParts(){
  const x=duRig.x,T=duRig.M,out:[string,Float32Array,number][]=[['torso',mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]),0]];out.push(['gorget',out[0]![1],0]);
  const H=m3m(rotAxis([0,1,0],x[7]),rotAxis([1,0,0],x[6]));out.push(['head',mat(H.slice(0,3),H.slice(3,6),H.slice(6,9),[0,1.10,.03]),0]);
  const un=(v:number[])=>fin.cur||bag.fly?v:m3tv(bag.M,v);{const X=un([1,0,0]),Y=un([0,1,0]),Z=un([0,0,1]);const f=1+.35*wrecked.flare;out.push(['skirt',mat(mul(X,f),mul(Y,1-.10*wrecked.flare),mul(Z,f),[0,-.62,0]),0])} // the armor skirt hangs straight even when the body leans
  for(const i of[0,1]){const F=[x[8+i*3],x[9+i*3],x[10+i*3]],{s,S,E,po,k}=duElbow(i,F),U=duFrame(sub(E,S),[0,1,.01]),W=duFrame(sub(F,E),norm(sub([0,1,0],mul(po,.55)))),m=(f:number[][],p:number[],kz:number)=>mat(mul(f[0],s),f[1],mul(f[2],kz),p);
    out.push(['up',m(U,S,k),i+1],['fore',m(W,E,k),i+1]);
    const P=duRig.pad.slice(i*3,i*3+3),q=len(P),R=rotAxis(q<1e-4?[0,0,1]:mul(P,1/q),q);out.push(['pad',mat(mul(R.slice(0,3),s),R.slice(3,6),R.slice(6,9),add(S,[s*.03,.06,0])),i+1])}
  return out;
}
export const duFist=(i:number)=>add(bag.pos,m3v(bag.M,duRig.x.slice(8+i*3,11+i*3))); // where the fist is in the scene
/* Armor pieces flying off on the finishing blow: snapshot each block, then fly it along a throw path, storing nothing per frame */
let duDebris:Shard[]|null=null;export const duHash=(i:number)=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
function duBurst(){const k=len(ko.M!.slice(0,3)),hit=[ko.hit[0],clamp(ko.hit[1],-.6,.9),ko.hit[2]];duDebris=duParts().map(([part,m,arm],i)=>{const c=[m[12],m[13],m[14]],d=norm(add(sub(c,mul(hit,.7)),[(duHash(i)-.5)*.8,.35+duHash(i+9)*.5,-.25]));
  return{part,m,arm,c,v:mul(d,k*(2.6+2.6*duHash(i+20))),ax:norm([duHash(i+3)-.5,duHash(i+5)-.5,duHash(i+7)-.5]),w:5+9*duHash(i+13),k}})}
const ONE=mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]),NO_SQUEEZE=new Float32Array(16),NO_HOLE=new Float32Array(8),NO_LIGHT=[0,0,0,0];
export function duDraw(F:DrawHooks){
  const u=(duP as unknown as Program).u,B=mat(bag.M.slice(0,3),bag.M.slice(3,6),bag.M.slice(6,9),bag.pos);gl.useProgram(duP.p);gl.uniformMatrix4fv(u.uVP,false,view.VP);gl.uniform3fv(u.uCam,view.cam);
  const q=ko.on?null:squeezeOf(F),h=ko.on?null:wrecked.hole;gl.uniform4fv(u.uCr,q?q.v:NO_SQUEEZE);gl.uniform1f(u.uSw,q?q.swirl:0);gl.uniform4fv(u.uHo,h?[...h.p,h.r,...h.d,h.glow]:NO_HOLE);gl.uniform3fv(u.uHot,duel.hot);
  gl.uniform4fv(u.uLit,F.lit?F.lit():NO_LIGHT);const l=F.lamp&&F.lamp();gl.uniform4fv(u.uLamp,l?l.at:[0,0,0,0]);gl.uniform3fv(u.uLampC,l?l.c:[0,0,0]);
  const put=(part:string,m:Float32Array,arm:number)=>{gl.uniform1i(u.uPart,DU_PARTS.indexOf(part));if(arm)gl.uniform3fv(u.uFist,duel.glow[arm-1]);gl.uniform4f(u.uK,duel.core*wrecked.life,duel.white,duel.crack*wrecked.life,arm?duel.fist[arm-1]:0);gl.uniformMatrix4fv(u.uL,false,m);draw(duMesh[part])};
  gl.uniformMatrix4fv(u.uB,false,ko.on?ONE:B);
  if(ko.on){if(!duDebris)duBurst();const t=ko.t;for(const q of duDebris!){const R=rotAxis(q.ax,q.w*t),K=ko.M!,r=(i:number)=>[q.m[i],q.m[i+1],q.m[i+2]],g=(v:number[])=>m3v([K[0],K[1],K[2],K[4],K[5],K[6],K[8],K[9],K[10]],v),p=add(add([K[12],K[13],K[14]],g(q.c)),add(mul(q.v,t),[0,-4.9*t*t*q.k,0]));
      put(q.part,mat(g(m3v(R,r(0))),g(m3v(R,r(4))),g(m3v(R,r(8))),p),q.arm)}}
  else{duDebris=null;if(bag.move>0&&bag.lift>3.5)return;for(const[part,m,arm]of duParts())put(part,m,arm);if(h&&h.mesh){gl.uniform1i(u.uPart,7);gl.uniformMatrix4fv(u.uL,false,ONE);draw(h.mesh)}}
}
