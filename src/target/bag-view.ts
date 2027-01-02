/* ───── The punching bag as a target: bag body, breaking, chain, sand dust ───── */
import {add,len,m3tv,m3v,mat,mix3,mul,norm,sub} from '../core/math.ts';
import {BR,CHAIN,DUST,HALF,SAND,SWIVEL,bagMesh,bagP,draw,gl,glc,linkMesh,sandMesh,sandP,shardMesh,shardP,stumpMesh} from '../engine/webgl.ts';
import {view} from '../engine/view.ts';
import {linkAt} from '../engine/render.ts';
import {hands} from '../stances/hands.ts';
import {game} from '../scenes/game.ts';
import {fin} from '../finishers/finisher.ts';
import {bag,dents,holdBag,ko,pendulum,renewBag,swingPose,takeForce,weigh} from './bag.ts';
import {hole,hurt,hurtClear,scar,wound} from './damage.ts';
import {photo} from './photo.ts';
import {setTarget} from './target.ts';
import {addScene,scene} from '../scenes/scene.ts';
import type {Target} from './target.ts';
import type {Marked} from './damage.ts';
import type {DrawHooks,Hand,Program} from './types.ts';
const NO_CRUSH=new Float32Array(16);
function chain(a:number[],b:number[],sag:number,out:Float32Array[]){const d=sub(b,a),n=Math.max(1,Math.round((len(d)+sag*1.5)/.068));
  const at=(t:number)=>add(mix3(a,b,t),[Math.sin(t*Math.PI)*sag,0,Math.sin(t*Math.PI*2)*sag*.5]);
  for(let i=0;i<n;i++){const t=(i+.5)/n;out.push(linkAt(at(t),sub(at(Math.min(1,t+.02)),at(Math.max(0,t-.02))),(i%2)*Math.PI/2+.4))}}
function drawBag(F:DrawHooks){
  const bm=mat(bag.M.slice(0,3),bag.M.slice(3,6),bag.M.slice(6,9),bag.pos);
  const useBag=(pr:Program,m:Float32Array)=>{const u=pr.u;gl.useProgram(pr.p);gl.uniformMatrix4fv(u.uVP,false,view.VP);gl.uniformMatrix4fv(u.uM,false,m);gl.uniform3fv(u.uCam,view.cam);
    gl.uniform3fv(u.uGl,(hands as unknown as Hand[]).flatMap(h=>add(h.pose.pos,mul(h.pose.f,.12))));
    gl.uniform1i(u.uGrain,0);gl.uniform1i(u.uDecal,1);gl.uniform1i(u.uMode,photo.uMode);gl.uniform4fv(u.uBox,photo.box);gl.uniform1i(u.uHurt,hurt.on?1:0);gl.uniform1i(u.uDmg,3);gl.uniform4fv(u.uEmb,hurt.ember.flat());gl.uniform4fv(u.uHo,[...hole.p,hole.r,...hole.d,hole.glow]);gl.uniform4fv(u.uLit,F.lit?F.lit():[0,0,0,0]);const l=F.lamp&&F.lamp();gl.uniform4fv(u.uOrb,l?l.at:[0,0,0,0]);if(l)gl.uniform3fv(u.uOrbC,l.c);return u};
  if(ko.on){
    const u=useBag(shardP as unknown as Program,bm);gl.uniform1i(u.uTorn,1);gl.uniform3fv(u.uHit,ko.hit);gl.uniform1f(u.uT,0);if(!bag.fly)draw(stumpMesh);
    gl.uniformMatrix4fv(u.uM,false,ko.M);gl.uniform1f(u.uT,ko.t+.02);draw(shardMesh);
    if(F.sand!==false){const d=(sandP as unknown as Program).u;gl.useProgram(sandP.p);gl.uniformMatrix4fv(d.uVP,false,view.VP);gl.uniformMatrix4fv(d.uM,false,ko.M);gl.uniform1f(d.uT,ko.t);gl.uniform3fv(d.uHit,ko.hit);
    gl.uniform1f(d.uPx,(glc as HTMLCanvasElement).height*view.k/(2*view.tan));gl.uniform1i(d.uDust,0);gl.bindVertexArray(sandMesh.vao);gl.drawArrays(gl.POINTS,0,SAND)}
  }else{
    const u=useBag(bagP as unknown as Program,bm);gl.uniform1i(u.uTorn,0);gl.uniform4fv(u.uD,dents.flatMap(d=>[...d.p,d.a]));gl.uniform3fv(u.uDd,dents.flatMap(d=>d.d));
    const lb=m3tv(bag.M,[bag.bend[0],0,bag.bend[1]]);gl.uniform2f(u.uBend,lb[0],lb[2]);const cr=F.crush&&F.crush();gl.uniform4fv(u.uCr,cr?cr.v:NO_CRUSH);draw(cr?cr.mesh:bagMesh);if(hole.r){gl.uniform1i(u.uTorn,2);draw(hole.mesh)}
  }
}
function drawChain(o:Program['u'],F:DrawHooks,ball:(p:number[],r:number)=>void){
  gl.uniform1i(o.uKind,2);const links:Float32Array[]=[],pv=[0,HALF+CHAIN+bag.lift,0],up=norm(sub(pv,bag.top)),sw=add(bag.top,add(mul(up,SWIVEL*.6),m3v(bag.T,[0,SWIVEL*.4,0]))),slack=Math.sqrt(bag.y)*.22;
  const fly=bag.fly,gone=fly&&ko.on;if(fly)sw.splice(0,3,...add(bag.pos,m3v(bag.M,[0,HALF+SWIVEL,0]))); // bag off the chain: four short cords fly with the bag, the upper chain segment still dangles
  if(F.links&&fly)F.links(links,pv,sw,gone);else{if(!gone&&!(fly&&fly.far<.9))for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;chain(add(bag.pos,m3v(bag.M,[Math.sin(a)*(BR-.07),HALF,Math.cos(a)*(BR-.07)])),sw,slack*.4*Math.cos(a),links)}
  if(fly)chain(pv,add(pv,[.16*Math.sin(game.time*7),-.80,.30*Math.cos(game.time*6)]),0,links);else chain(sw,pv,slack,links)}chain(pv,[0,(fin.cur&&(fin.cur as DrawHooks).rope||4.6)+bag.lift,0],0,links);
  gl.bindVertexArray(linkMesh.vao);for(const m of links){gl.uniformMatrix4fv(o.uM,false,m);gl.drawElements(gl.TRIANGLES,linkMesh.n,gl.UNSIGNED_INT,0)}
  if(!gone)ball(sw,.034);
}
function drawDust(F:DrawHooks){ // faint dust laid over everything last
  if(ko.on&&F.sand!==false){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(sandP.p);gl.uniform1i((sandP as unknown as Program).u.uDust,1);
    gl.bindVertexArray(sandMesh.vao);gl.drawArrays(gl.POINTS,SAND,DUST);gl.depthMask(true);gl.disable(gl.BLEND);
  }
}
export const bagTarget:Target={...pendulum,id:'bag',training:true,foot:[0,-HALF,0],pose:swingPose,draw:drawBag,drawRig:drawChain,drawFx:drawDust,
  take(e){if(e.mark)scar(e as Marked);takeForce(e)},hold:by=>holdBag(by,wound),renew(){hurtClear();renewBag()},
  resolve:hit=>({...weigh(hit),result:'hit',damage:0,posture:0,kill:!!hit.final}), // the bag has no health, it only breaks on a closing blow
  heat:()=>Math.pow(game.rage/100,3)*.8};
setTarget(bagTarget);scene.now=addScene({id:'training',soft:true,target:()=>bagTarget});
