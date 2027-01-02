/* ───── The Guardian's body ─────
   Armor with nothing inside but a storm. The skeleton, the axes and the numbers of a pose are explained in ../shared/rig.ts, the shapes are in body.bake.ts, colors and engraving in paint.ts.
   Phase 1: the drum is a shield on arm 0, its right arm. Phase 2: the drum has burst, each half is part of a forearm and the fists are held upright */
import {clamp,lerp} from '../../core/base.ts';
import {later} from '../../engine/bake.ts';
import {add,m3m,m3tv,m3v,mat,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {draw,gl,keptMesh,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {bag,ko} from '../../target/bag.ts';
import {stage} from '../../target/target.ts';
import {fin} from '../../finishers/finisher.ts';
import {game as shared} from '../../scenes/game.ts';
import {BODY_VS,ONE,burst,frame,makeRig,thrown} from '../shared/rig.ts';
import {SKIRT} from './body.bake.ts';
import {arenaEdges} from './arena.ts';
import {PAINT,PARTS,birdOn} from './paint.ts';
import type {DrawHooks,Mesh,Program} from '../../target/types.ts';
import type {Part,Pose14,Shard} from '../shared/rig.ts';
import type {HandLight} from '../../target/target.ts';
const game=shared as unknown as {heat:number};
const meshes={} as Record<string,Mesh>;for(const k of PARTS)later('guardian',()=>{meshes[k]=keptMesh('guardian',[k])});
export const bodyP=program(BODY_VS,PAINT);

/* The blueprint is drawn at size 1. Here it is a little larger and lower, so that the hem reaches the floor of boss 1 while the crest stays on the screen and the core sits near the middle, where fists and finishers aim.
   BACK: its chest is deeper than that of boss 1, so it steps back until both chests are equally far from the player, where a punch lands */
const SIZE=1.04,DROP=-.26,BACK=-.07;
/** What the body shows right now. two: 0 phase 1, 1 phase 2; storm: how bright the light inside is; white: flash of a hit */
export const look={two:0,twoTo:0,storm:1,white:0,clock:0};
/* Numbers 14 and 15: which way the shield faces, as x and y for a z of 1 */
export type Pose=Pose14&{shield?:number[]};
const REST=[0,0,0, 0,.05,0, .04,0, -.70,-.10,.50, .58,.10,.56, -.30,.06];
/** Both fists up, once the shield is gone */
export const REST2:Pose={L:[-.60,.10,.54],R:[.60,.10,.54]};
const bones=makeRig({rest:REST,w:9,hip:[0,-.50,0],shoulder:s=>[s*.60,.50,-.01],arm:[.56,.66],elbow:s=>[s*.85,-.60,-.45],pad:{follow:.60,back:.20,max:1.1,w:16,damp:1.1}});
export const rig=bones.rig,kick=bones.kick,placeBody=()=>bones.place(0,0);
/** Narrow screens: the shield and the halves come in toward the middle, or much of them would be cut off */
const narrow=()=>view.aR<.8,CLOSE:Pose[]=[{L:[-.44,-.22,.52]},{L:[-.45,.02,.50],R:[.45,.02,.50]}];
export function setPose(o:Pose){const two=look.twoTo>.5;bones.set({...narrow()?CLOSE[+two]:two?REST2:{},...o});const q=o.shield||(narrow()?[-.12,.06]:REST.slice(14));rig.to[14]=q[0]!;rig.to[15]=q[1]!}
/** own: time step of the pose, see ../shared/sway.ts */
export function stepBody(dt:number,raw:number,own:number){look.clock+=dt;look.white*=Math.exp(-raw*11);look.two+=clamp(look.twoTo-look.two,-dt*2.2,dt*2.2);look.storm=lerp(look.storm,1+.25*look.two,1-Math.exp(-dt*4));bones.spring(own)}
export function resetBody(){rig.x=[...REST];rig.v.fill(0);rig.pad.fill(0);rig.padV.fill(0);look.two=look.twoTo=look.white=0;look.storm=1;setPose({});for(let i=0;i<16;i++)rig.x[i]=rig.to[i]!}

/* Where things are fixed, measured in the guard pose of the blueprint. The shield is held by the cross behind it; each half of the drum moves with its forearm */
const Y=[0,1,0],rows=(m:number[][])=>m.flat(),lower=(E:number[],F:number[],po:number[])=>frame(sub(F,E),norm(sub(Y,mul(po,.45))));
const grip=m3tv(rows(frame([REST[14]!,REST[15]!,1],Y)),[-.07,-.02,.26]);
const halves=[0,1].map(i=>{const s=i?1:-1,F=i?REST2.R!:REST2.L!,{E,po}=bones.elbow(i,F),W=rows(lower(E,F,po)),Q=rows(frame([s*.42,.04,1],Y)),of=[0,3,6].map(j=>m3tv(W,Q.slice(j,j+3)));return{of,at:m3tv(W,sub(add(F,[s*.045,0,.225]),E))}});
const WAIST=-.36; // where the skirt hangs
/* Matrix of each block in the torso's frame, in the blueprint's size */
function blocks():Part[]{
  const x=rig.x,out:Part[]=[['torso',ONE,0],['inner',ONE,0]],two=look.two;
  const H=m3m(rotAxis([0,1,0],x[7]!),rotAxis([1,0,0],x[6]!)),neck=[0,.80,.03],h=mat(H.slice(0,3),H.slice(3,6),H.slice(6,9),add(neck,m3v(H,[0,.27,0])));out.push(['helm',h,0],['crest',h,0]);
  const un=(v:number[])=>fin.cur||bag.fly?v:m3tv(bag.M,v),k=mat(un([1,0,0]),un(Y),un([0,0,1]),[0,WAIST,0]);out.push(['skirt',k,0],['liner',k,0]); // the skirt hangs straight even when the body leans
  for(const i of[0,1]){const F=bones.fist(i),{s,S,E,po,k}=bones.elbow(i,F),U=frame(sub(E,S),[0,1,.01]),W=lower(E,F,po),a=two*Math.PI/2,c=Math.cos(a),q=Math.sin(a),arm=i+1;
    out.push(['up',mat(mul(U[0]!,s),U[1]!,mul(U[2]!,k),S),arm],['core',mat(U[0]!,U[1]!,mul(U[2]!,.56*k),S),arm],['ball',mat([1,0,0],Y,[0,0,1],E),arm],['core',mat(W[0]!,W[1]!,mul(W[2]!,.5*k),E),arm]);
    out.push(['fore',mat(sub(mul(W[0]!,s*c),mul(W[1]!,q)),add(mul(W[1]!,c),mul(W[0]!,s*q)),mul(W[2]!,k),E),arm]); // the fist turns from flat to upright
    const R=bones.padTurn(i),D=frame([s*.60,.64,.48],Y),T=(v:number[],m:number)=>m3v(R,mul(v,m));out.push(['pad',mat(T(D[0]!,s*.66),T(D[1]!,.66),T(D[2]!,.66),add(S,T([s*.02,.155,.01],1))),arm]);
    if(two>.5){const w=rows(W),{of,at}=halves[i]!;out.push([i?'halfR':'halfL',mat(m3v(w,of[0]!),m3v(w,of[1]!),m3v(w,of[2]!),add(E,m3v(w,at))),arm])}
    else if(!i){const Q=frame([x[14]!,x[15]!,1],Y);out.push(['shield',mat(Q[0]!,Q[1]!,Q[2]!,add(F,m3v(rows(Q),grip))),arm])}}
  return out}
const sized=(v:number[])=>add(mul(v,SIZE),[0,DROP,BACK]);
/** The middle of the hem */
export const FOOT=sized([0,WAIST-SKIRT,0]);
const parts=():Part[]=>blocks().map(([part,m,arm])=>{const r=(i:number)=>mul([m[i]!,m[i+1]!,m[i+2]!],SIZE);return[part,mat(r(0),r(4),r(8),sized([m[12]!,m[13]!,m[14]!])),arm]});
/** Where a fist is in the scene */
export const fistAt=(i:number)=>add(bag.pos,m3v(bag.M,sized(bones.fist(i))));
let debris:Shard[]|null=null;const FLAT=new Float32Array(16),squeeze=new Float32Array(16);
const coreAt=()=>add(bag.pos,m3v(bag.M,sized([0,.33,.62])));
/** The same lights from behind and the same core on the player's hands, and the dark of the yard while a finisher plays */
export function handLight():HandLight{
  const e=arenaEdges(look.two),c=coreAt(),d=stage.dark;
  return{back:mul(e.back,3.4*d),side:mul(e.side,2.2*d),core:[c[0]!,c[1]!,c[2]!,ko.on?0:(1.8*look.storm+.8*look.two)*d],coreC:[.25,.115,1],dim:.5*game.heat*d};
}
export function drawBody(F:DrawHooks){
  const u=(bodyP as unknown as Program).u,core=coreAt();gl.useProgram(bodyP.p);gl.uniformMatrix4fv(u.uVP!,false,view.VP);gl.uniform3fv(u.uCam!,view.cam);birdOn(u.uBird!);
  const c=!ko.on&&F.crush&&F.crush();if(c){squeeze.set(c.v);squeeze[3]*=.95;squeeze[7]*=1.35;squeeze[8]*=.9;squeeze[10]*=.8}gl.uniform4fv(u.uCr!,c?squeeze:FLAT);gl.uniform1f(u.uSw!,0); // the finisher's numbers are made for the bag
  const e=arenaEdges(look.two),s=F.sun&&F.sun(),left=stage.dark*(1-(s?clamp(s.k,0,1):0));gl.uniform3fv(u.uBack!,mul(e.back,left));gl.uniform3fv(u.uSide!,mul(e.side,left)); // a finisher with a light of its own puts these out
  gl.uniform4f(u.uK!,look.storm,look.white,look.two,look.clock);gl.uniform4f(u.uCore!,core[0],core[1],core[2],ko.on?0:.35*look.storm+.35*look.two);
  gl.uniform4fv(u.uLit!,F.lit?F.lit():[0,0,0,0]);const l=F.lamp&&F.lamp();gl.uniform4fv(u.uLamp!,l?l.at:[0,0,0,0]);gl.uniform3fv(u.uLampC!,l?l.c:[0,0,0]);
  const put=(part:string,m:Float32Array)=>{gl.uniform1i(u.uPart!,PARTS.indexOf(part as typeof PARTS[number]));gl.uniformMatrix4fv(u.uL!,false,m);draw(meshes[part])};
  gl.uniformMatrix4fv(u.uB!,false,ko.on?ONE:mat(bag.M.slice(0,3),bag.M.slice(3,6),bag.M.slice(6,9),bag.pos));
  if(ko.on){debris??=burst(parts(),ko.M!,ko.hit);for(const q of debris)if(!/core|ball|inner|liner/.test(q.part))put(q.part,thrown(q,ko.M!,ko.t));return} // the armor comes apart, the storm is gone
  debris=null;if(bag.move>0&&bag.lift>3.5)return;for(const[part,m]of parts())put(part,m)}
