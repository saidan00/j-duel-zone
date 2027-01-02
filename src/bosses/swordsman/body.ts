/* ───── The Fire Swordsman's body ─────
   A wanderer in a straw hat with a burning rim. The skeleton, the axes and the numbers of a pose are explained in ../shared/rig.ts, the shapes are in body.bake.ts, colors in paint.ts, flames in fire.ts.
   Phase 1: hat, cloth over the face, scarf with two loose ends. Phase 2: they have burned away, the coat is torn open, and everything orange is violet. The sword is always on arm 0, its right arm */
import {clamp,lerp} from '../../core/base.ts';
import {later} from '../../engine/bake.ts';
import {add,cross,dot,len,m3m,m3tv,m3v,mat,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {draw,gl,keptMesh,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {bag,ko} from '../../target/bag.ts';
import {fin} from '../../finishers/finisher.ts';
import {ONE,bodyVS,burst,frame,makeRig,thrown} from '../shared/rig.ts';
import {HAT,bow,roof} from './body.bake.ts';
import {BITE,GROUPS,PARTS,paintOf} from './paint.ts';
import {KIND,burnAll,burnAt,fireP,glow,smoke,spark} from './fire.ts';
import type {DrawHooks,Mesh,Program} from '../../target/types.ts';
import type {Part,Pose14,Shard} from '../shared/rig.ts';
const meshes={} as Record<string,Mesh>;for(const k of PARTS)later('swordsman',()=>{meshes[k]=keptMesh('swordsman',[k])});

/* Cloth: the skirt swings from the waist, the ends of the sash with it, and each end of the scarf is a flat strip laid along a rope of seven knots */
const CLOTH_VS=`uniform float uMove; uniform vec4 uSwing; uniform vec3 uRope[7]; // uMove: 0 rigid, 1 skirt, 2 sash, 3 scarf; uSwing: how far the hem is off (x, z), clock, width of the scarf
`,BEND=`if(uMove>2.5){ float f=min(aP.x*6.,5.999),t=aP.x,v=aP.y; int i=int(f); f-=float(i); vec3 a=uRope[max(i-1,0)],b=uRope[i],c=uRope[i+1],d=uRope[min(i+2,6)];
    vec3 T=normalize((c-a)*(1.-f)+(d-b)*f),W=normalize(cross(vec3(.57,0,.82),T)),N=cross(T,W); float w=uSwing.w*(.055+.085*smoothstep(0.,.30,t)),g=v*2.6+t*7.5-uSwing.z*2.6,k=.030*smoothstep(0.,.5,t);
    p=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)))+W*v*w+N*(k*sin(g)-.03*v*v); n=normalize(N-W*(k*2.6*cos(g)-.06*v)/w*.6-T*k*7.5*cos(g)); }
  else if(uMove>1.5){ float k=clamp(-aP.y/.8,0.,1.); p.xz+=uSwing.xy*.10*k; p.z-=.030*k*k*(1.+sin(uSwing.z*1.7+sign(aP.x))); }
  else if(uMove>.5){ float k=clamp(-aP.y/2.6,0.,1.),g=atan(aP.x,aP.z); p.xz*=1.+.020*k*k*sin(g*3.+aP.y*2.6+uSwing.z*1.5); p.xz+=uSwing.xy*k*k; }
  `;
export const bodyPs=GROUPS.map(g=>program(bodyVS(CLOTH_VS,BEND),paintOf(g)));
const PROG=Object.fromEntries(GROUPS.flatMap((g,i)=>g.map(part=>[part,bodyPs[i] as unknown as Program])));
export {fireP};

/** What the body shows right now. two: 0 phase 1, 1 phase 2; fire: how bright everything that burns is; white: flash of a hit */
export const look={two:0,twoTo:0,fire:1,white:0,clock:0};
/* Numbers 14 to 16: where the blade would like to point, see bladeAt(), 17: how far the hat is tipped forward, 18 to 20: where the knuckles face when the wrist is bent, all 0 while it is stiff */
export type Pose=Pose14&{blade?:number[];hat?:number;knuckles?:number[]};
/** How it stands when it does nothing: the sword held across the body */
export const STAND={root:[0,-.04,-.04],turn:[.10,.06,0],head:[.06,-.08],L:[-.44,-.20,.66],R:[.52,-.10,.44],blade:[.88,.50,.10]} satisfies Pose;
const REST=[...STAND.root,...STAND.turn,...STAND.head,...STAND.L,...STAND.R,...STAND.blade,.03, 0,0,0];
const bones=makeRig({rest:REST,w:11,hip:[0,-.42,0],shoulder:s=>[s*.43,.545,0],arm:[.56,.66],elbow:s=>[s*.75,-.75,-.60],pad:{follow:0,back:0,max:0,w:16,damp:1.1}});
export const rig=bones.rig,kick=bones.kick,placeBody=()=>bones.place(0,0);
/** Narrow screens: hands and sword come in toward the middle, or they would be cut off */
const narrow=()=>view.aR<.8,CLOSE:Pose={L:[-.44,-.22,.62],R:[.50,-.14,.42],blade:[.48,.88,.10]};
export function setPose(o:Pose){const p={...narrow()?CLOSE:{},...o};bones.set(p);[...p.blade||STAND.blade,p.hat??hatTip(),...p.knuckles||[0,0,0]].forEach((v,i)=>rig.to[14+i]=v)}
/* The brim hides the forehead and the very top of the eyes, never more. How low it looks depends on how the body and the head lean, because the player looks up at it from below, so the tip of the hat is worked out from the pose: the front of the rim lies on the line from the player's eyes to the point LID of the face.
   LID: height on the face, above the joint of the head. SEAT: where the hat sits above that joint */
const LID=.046,SEAT=[0,.020,-.03];
function hatTip(){const t=rig.to,tilt=(v:number[],a:number)=>m3v(rotAxis([1,0,0],a),v),O=add([0,t[1]!,t[2]!],tilt(NECK,t[4]!)),a=t[4]!+t[6]!,E=add(O,tilt([0,LID,.20],a)),slope=E[1]!/(5-E[2]!);
  const gap=(h:number)=>{const R=add(O,tilt(add(SEAT,tilt([0,-.021,HAT.R],h)),a));return R[1]!-slope*(5-R[2]!)};let lo=-.25,hi=.40;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(gap(m)>0)lo=m;else hi=m}return lo}

/* ── Scarf ends and hem: what is loose lags behind ──
   Each rope hangs from the knot at the neck, in the scene. Wind blows from its front right, as in the blueprint, and turns with the body */
interface Rope { at:number[]; wind:number[]; L:number; w:number; x:number[][]; v:number[][] }
const WIND=[.92,.34,-.34]; // also blows the fire on the hat, see drawFire()
const KNOTS=7,rope=(at:number[],wind:number[],L:number,w:number):Rope=>({at,wind:norm(wind),L,w,x:Array.from({length:KNOTS},(_,i)=>add(at,mul(norm(wind),L*i/(KNOTS-1)))),v:Array.from({length:KNOTS},()=>[0,0,0])});
const ropes=[rope([.19,.80,-.15],WIND,1.12,1),rope([.12,.75,-.19],[.80,-.06,-.56],.90,.80)],hem={x:[0,0],v:[0,0],off:[0,0]};
const world=(p:number[])=>add(bag.pos,m3v(bag.M,p)),loose=()=>!!bag.M.length;
function stepCloth(dt:number){if(!loose())return;
  for(const r of ropes){const A=world(r.at),d=sub(A,r.x[0]!),D=m3v(bag.M,r.wind);if(len(d)>.5)for(const p of r.x)for(let j=0;j<3;j++)p[j]+=d[j]!; // it was moved, not swung
    for(let m=Math.max(1,Math.ceil(dt*120)),h=dt/m;m--;){r.x[0]=A;
      for(let i=1;i<KNOTS;i++){const p=r.x[i]!,v=r.v[i]!,t=look.clock*3.1-i*1.05+r.L*4,g=15*(1+.22*Math.sin(look.clock*1.3+i*.3)),q=p.slice(),o=r.x[i-1]!,k=Math.exp(-h*3.2);
        const f=[D[0]*g-D[2]*Math.sin(t)*1.9,D[1]*g-2.6+Math.sin(t*.83+1)*2.9,D[2]*g+D[0]*Math.sin(t)*1.9];for(let j=0;j<3;j++){v[j]=(v[j]!+f[j]!*h)*k;p[j]+=v[j]!*h}
        const s=sub(p,o),l=len(s)||1,seg=r.L/(KNOTS-1);for(let j=0;j<3;j++){p[j]=o[j]!+s[j]!*seg/l;v[j]=clamp((p[j]!-q[j]!)/h,-9,9)}}}}
  for(let i=0;i<2;i++){const c=rig.x[i*2]!;for(let m=Math.max(1,Math.ceil(dt*120)),h=dt/m;m--;){hem.v[i]+=((c-hem.x[i]!)*60-hem.v[i]!*7)*h;hem.x[i]+=hem.v[i]!*h}hem.off[i]=clamp(hem.x[i]!-c,-.22,.22)}}
/** own: time step of the pose, see ../shared/sway.ts */
export function stepBody(dt:number,raw:number,own:number){look.clock+=dt;look.white*=Math.exp(-raw*11);look.two+=clamp(look.twoTo-look.two,-dt*1.6,dt*.75);look.fire=lerp(look.fire,1,1-Math.exp(-dt*4));bones.spring(own);stepCloth(dt)}
export function resetBody(){rig.x=[...REST];rig.v.fill(0);look.two=look.twoTo=look.white=0;look.fire=1;setPose({});rig.to.forEach((v,i)=>rig.x[i]=v);hem.x=[0,0];hem.v=[0,0];for(const r of ropes){r.v.forEach(v=>v.fill(0));r.x[0]=[99,99,99]}}

const Y=[0,1,0],NECK=[0,1.10,.03],rows=(m:number[][])=>m.flat(),col=(m:number[],i:number)=>m.slice(i*3,i*3+3);
/** The head, and the hat on it, both as [3x3, place] in the torso's frame */
function headAt(){const x=rig.x,H=m3m(rotAxis([0,1,0],x[7]!),rotAxis([1,0,0],x[6]!)),T=m3m(H,rotAxis([1,0,0],x[17]!));return{H,T,at:add(NECK,m3v(H,SEAT))}}
/** Hips: they turn with the body but stay upright when it leans. Carried off by a finisher, they go along as they are */
function hips(){if(fin.cur||bag.fly||!loose())return[1,0,0,0,1,0,0,0,1];const y=m3tv(bag.M,Y),z=norm(sub([0,0,1],mul(y,y[2])));return[...cross(y,z),...y,...z]}
/** The sword in the torso's frame. t: where it points, e: its cutting edge, square to it, W: the forearm.
    The wrist is stiff: the hand runs straight on from the forearm and can only roll around it. So the blade always stands square to the forearm, its edge over the knuckles, and rolls to come as near as it can to where the pose wants it to point. To aim it anywhere else, move the arm.
    A pose with `knuckles` is the exception: there the hand turns at the wrist, sword and all, until the blade (and the thumb) points exactly along `blade` */
function bladeAt(){const F=bones.fist(0),W=norm(sub(F,bones.elbow(0,F).E)),off=(v:number[])=>sub(v,mul(W,dot(v,W))),r=off(norm(rig.x.slice(14,17)));const t=norm(len(r)<.02?off([0,1,0]):r),g=rig.x.slice(18,21),k=Math.min(len(g),1);
  if(k<.001)return{t,e:W,bend:0};const T=norm(add(mul(t,1-k),mul(norm(rig.x.slice(14,17)),k))),z=add(mul(W,1-k),g);return{t:T,e:norm(sub(z,mul(T,dot(z,T)))),bend:k}}
/* The sheath on the left hip. It bends toward its own +x, the back of the blade, and that side is down: a katana is worn edge up. The cord, .22 below its mouth, is pressed into the sash; for that the mouth may sink a little into the coat above it */
const sheathed=(()=>{const y=norm([.36,-.60,-.72]),x=norm(sub(mul(y,y[1]),Y));return[x,y,cross(x,y),[.243,.191,.208]]})();
/* Matrix of each block in the torso's frame */
function parts():Part[]{
  const out:Part[]=[['torso',ONE,0]],two=look.two,{H,T,at}=headAt(),m=(R:number[],p:number[])=>mat(col(R,0),col(R,1),col(R,2),p),Q=hips(),hip=[0,-.42,0],h=m(H,NECK);
  out.push(['skirt',m(Q,hip),0],['knot',m(Q,hip),0],['sheath',mat(m3v(Q,sheathed[0]!),m3v(Q,sheathed[1]!),m3v(Q,sheathed[2]!),add(hip,m3v(Q,sheathed[3]!))),0],['coal',h,0]);
  if(two<1){out.push(['mask',h,0],['scarf',mat([1,0,0],Y,[0,0,1],NECK),0],['hat',m(T,at),0]);if(!ko.on)out.push(['tail',ONE,0],['tail',ONE,0])}
  if(two>0)out.push(['chest',ONE,0]);if(two>.35)out.push(['collar',mat([1,0,0],Y,[0,0,1],NECK),0]);
  for(const i of[0,1]){const F=bones.fist(i),{s,S,E,po,k}=bones.elbow(i,F),U=frame(sub(E,S),[0,1,.01]),W=norm(sub(F,E)),V=frame(W,norm(sub(Y,mul(po,.30)))),a=i+1;
    let z=W,x:number[],q=0;if(i){x=[.15,.1,-1];x=norm(sub(x,mul(W,dot(x,W))))} // the empty hand: back of the hand outward
    else{const g=bladeAt();x=mul(g.t,-1);z=g.e;q=g.bend} // the hand with the sword rolls until the blade points the right way
    const y=mul(cross(z,x),i?1:-1),J=sub(F,add(mul(z,.12-.065*q),mul(W,.05*q))),R=sub(J,E),L=len(R),w=norm(R),B=frame(w,V[1]!); // the fist is a left hand: y is mirrored for the right one
    out.push(['up',mat(mul(U[0]!,s),U[1]!,mul(U[2]!,k),S),a],['sleeve',mat(mul(V[0]!,s),V[1]!,mul(V[2]!,k),E),a],['wrist',mat(B[0]!,B[1]!,mul(B[2]!,L/.50),E),a],['fist',mat(x,y,z,F),a]);
    if(!i){const{t,e}=bladeAt(),b=mul(e,-1),g=mat(b,t,cross(b,t),add(F,add(mul(z,.045),mul(y,-.010))));out.push(['blade',g,a],['hilt',g,a])}}
  return out}
/** Where a fist is in the scene, and a point on the blade, .2 at the guard to 2.05 at the tip */
export const fistAt=(i:number)=>world(bones.fist(i));
export const bladeTip=(y=2.05)=>{const{t,e}=bladeAt();return world(add(bones.fist(0),add(mul(t,y),mul(e,-bow(y)))))};

let debris:Shard[]|null=null;const FLAT=new Float32Array(16),squeeze=new Float32Array(16),line=new Float32Array(KNOTS*3);
export function drawBody(F:DrawHooks){
  const {T,at}=headAt(),two=look.two,src=world(two<.6?add(at,m3v(T,[BITE[0]*.95,.16,BITE[2]*.95])):add(NECK,[0,.36,-.02]));
  const c=!ko.on&&F.crush&&F.crush();if(c){squeeze.set(c.v);squeeze[3]*=.85;squeeze[7]*=1.05} // the finisher's numbers are made for the bag
  const lit=F.lit?F.lit():[0,0,0,0],l=F.lamp&&F.lamp(),B=ko.on?ONE:mat(col(bag.M,0),col(bag.M,1),col(bag.M,2),bag.pos),told=new Set<Program>();let now:Program|null=null,u:Program['u']={};
  const use=(P:Program)=>{if(P===now)return;now=P;u=P.u;gl.useProgram(P.p);if(told.has(P))return;told.add(P); // what all parts share is told to each shader once a frame
  gl.uniformMatrix4fv(u.uVP!,false,view.VP as unknown as Float32Array);gl.uniform3fv(u.uCam!,view.cam);gl.uniformMatrix4fv(u.uB!,false,B);gl.uniform4fv(u.uCr!,c?squeeze:FLAT);gl.uniform1f(u.uSw!,0);
  gl.uniform1f(u.uThread!,gl.drawingBufferHeight/(10*view.tan)/7); // a thread of the cloth is at least 7 pixels wide where the boss stands
  gl.uniform4f(u.uK!,look.fire,look.white,two,look.clock%600);gl.uniform4f(u.uCore!,src[0],src[1],src[2],ko.on?0:(.15+.03*Math.sin(look.clock*5.1)+.25*Math.sin(Math.PI*two)+.05*two)*look.fire);
  gl.uniform4fv(u.uLit!,lit);gl.uniform4fv(u.uLamp!,l?l.at:[0,0,0,0]);gl.uniform3fv(u.uLampC!,l?l.c:[0,0,0])};
  let end=0;const Q=hips(),off=m3tv(Q,m3tv(bag.M,[hem.off[0]!,0,hem.off[1]!]));
  const put=(part:string,m:Float32Array)=>{const move=part==='skirt'?1:part==='knot'?2:part==='tail'?3:0;use(PROG[part]!);gl.uniform1f(u.uMove!,move);
    if(move===3){const r=ropes[end++%2]!;r.x.forEach((p,i)=>line.set(i?m3tv(bag.M,sub(p,bag.pos)):r.at,i*3));gl.uniform3fv(u.uRope!,line);gl.uniform4f(u.uSwing!,0,0,look.clock%600,r.w)}else if(move)gl.uniform4f(u.uSwing!,ko.on?0:off[0],ko.on?0:off[2],look.clock%600,1);
    gl.uniform1i(u.uPart!,PARTS.indexOf(part as typeof PARTS[number]));gl.uniformMatrix4fv(u.uL!,false,m);draw(meshes[part]!)};
  if(ko.on){debris??=burst(parts(),ko.M!,ko.hit);for(const q of debris)put(q.part,thrown(q,ko.M!,ko.t));return}
  debris=null;if(bag.move>0&&bag.lift>3.5)return;for(const[part,m]of parts())put(part,m)}

/* ── Everything that burns, drawn after the solid parts ── */
/* Flames stand along the edge of the bite, longest in the middle: [place on the hat, length, half width] */
const SMALL=2/3; // the owner's choice: the fire on the hat and the scarf ends stays small
const TORCH=[-1.55,-1.12,-.72,-.34,0,.34,.72,1.12,1.55].map((d,i):[number[],number,number]=>{const a=Math.atan2(BITE[0],BITE[2])+Math.PI+d,r=BITE[3]+.005,x=BITE[0]+r*Math.sin(a),z=BITE[2]+r*Math.cos(a),q=Math.hypot(x,z),k=Math.cos(d*.8);return[[x,roof(Math.min(q,HAT.R))-.015,z],SMALL*(.20+.27*k+.06*Math.sin(i*2.4)),SMALL*(.095+.050*k)]});
/* Locks of lightning, swept back over the whole head: angle from straight up, length, width, how far it leans back, where on the head */
const HAIR=[[0,.62,.52,.35,.05],[.42,.50,.46,.32,.03],[-.42,.50,.46,.32,.03],[.86,.38,.40,.40,0],[-.86,.40,.40,.40,0],[.18,.60,.50,.85,-.06],[-.22,.56,.48,.95,-.06],[.66,.46,.44,.80,-.07],[-.62,.48,.44,.80,-.07],[-.05,.52,.46,1.6,-.13],[.62,.42,.40,1.5,-.12],[-.62,.42,.40,1.5,-.12],[.30,.40,.38,2.6,-.15],[-.30,.40,.38,2.6,-.15]];
const wild=(v:number,i:number)=>Math.sin(look.clock*v+i*2.1);
export function drawFire(){
  if(ko.on||!loose()||bag.move>0&&bag.lift>3.5)return;
  const t=look.clock,two=look.two,f=look.fire,{H,T,at}=headAt(),drag=[-clamp(rig.v[0]!*.10,-.25,.25),0,-clamp(rig.v[2]!*.10,-.25,.25)],up=(x:number,y:number,z:number)=>add([x,y,z],drag),turn=(v:number[])=>m3v(bag.M,v);
  const hot=f*clamp((1-two)*3,0,1),big=1+1.5*Math.sin(Math.PI*clamp(two*1.1,0,1)); // flares up while hat and scarf burn away
  const gust=1+.22*Math.sin(t*1.3)+.10*wild(3.7,1),blown=(i:number)=>add(mul(turn(WIND),.44*gust),up(.07*wild(1.7,i),.90,-.06)); // the same wind, and the same slow gusts, as the scarf's (stepCloth), but only a light breeze: the fire still rises first of all
  if(hot>0){const on=(p:number[])=>world(add(at,m3v(T,p)));
    TORCH.forEach(([p,L,w],i)=>{const d=blown(i),l=L*big*(1.02+.10*wild(2.3,i+4));burnAt(KIND.flame,on(p),mul(norm(d),l),w*(.7+.3*big),i*.113,hot,0)});
    if(two>0)for(let i=0;i<12;i++){const a=i*2.4,q=HAT.R*Math.sqrt((i+.5)/12);burnAt(KIND.flame,on([q*Math.sin(a),roof(q),q*Math.cos(a)]),mul(norm(blown(i)),.38+.14*wild(3,i)),.13,i*.07+.3,hot*clamp(two*4-.3*q,0,1))} // the whole hat catches fire
    const mid=on([BITE[0]*.92,.12,BITE[2]*.92]);glow(mid,.34*big,.55*hot);for(let i=0;i<7;i++)spark(i,t,mid,.10,.60*big,.018,hot,0,mul(turn(WIND),.40*big));for(let i=0;i<5;i++)smoke(i,5,t,add(mid,add(mul(turn(WIND),.10),[0,.12,0])),.14*big,.55*hot,mul(turn(WIND),.32));
    ropes.forEach((r,j)=>{const e=r.x[KNOTS-1]!,b=r.x[KNOTS-2]!,D=norm(sub(e,b)),W=norm(cross(turn([.57,0,.82]),D)),w=r.w*.125;
      for(let i=0;i<5;i++){const v=i/2-1,p=add(add(e,mul(D,-.05-.05*Math.abs(v)-.03*(i%2))),mul(W,v*w*.85));burnAt(KIND.flame,p,mul(norm(add(add(mul(D,.75),[0,.62,0]),[0,.18*wild(2.6,i+j*5),0])),r.w*big*SMALL*(.25+.07*(i%2)+.03*wild(3.1,i))),r.w*.085*SMALL,.2+i*.17+j*.4,hot)}
      glow(e,.19*r.w,.45*hot);for(let i=0;i<3;i++)spark(20+i+j*3,t,e,.07,.45,.015,hot)})}
  const cold=f*clamp(two*2.5-1.2,0,1);
  if(cold>0){const grow=cold*(1+.5*Math.sin(Math.PI*cold));
    const locks=HAIR.map(([a,l,w,b,z],i)=>{const r=Math.sqrt(1-z!*z!/.045),p=[Math.sin(a!)*.140*r,.030+Math.cos(a!)*.175*r,z!],d=norm([Math.sin(a!)+.10*wild(1.9,i),Math.cos(a!)+.06*wild(2.7,i+3),-b!]);return{i,at:world(add(NECK,m3v(H,p))),to:add(turn(m3v(H,mul(d,l!*grow))),mul(drag,.8)),w:w!*.34}});
    locks.sort((a,b)=>len(sub(b.at,view.cam))-len(sub(a.at,view.cam)));const top=world(add(NECK,m3v(H,[0,.36,-.06])));glow(top,.58,.42*cold,1);
    for(const q of locks)burnAt(KIND.lock,q.at,q.to,q.w,q.i*.137,cold,1);for(let i=0;i<7;i++)spark(i,t,top,.20,.50,.018,cold,1)}
  const g=hips(),foot=(a:number,q:number,y:number)=>world(add([0,-.42,0],m3v(g,[q*Math.sin(a),y,q*Math.cos(a)*.86])));
  for(let i=0;i<16;i++)spark(40+i,t*.8,foot(i*2.4,.66,-2.35+.5*(i%3)),.10,1.6,.022,f,two>.5?1:0); // sparks rise from the hem past the body: the hem itself is below the edge of a wide screen
  burnAll(t)}
