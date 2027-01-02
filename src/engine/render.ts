/* ───────── Drawing ───────── */
// @ts-nocheck
import {REDUCED} from '../core/base.ts';
import {add,cross,dot,len,m3tv,m3v,mat,mix3,mul,norm,sub} from '../core/math.ts';
import {BR,CHAIN,DUST,HALF,SAND,SWIVEL,armMesh,bagMesh,bagP,ballMesh,bgP,bgVAO,burstTex,setSun,draw,gl,glc,linkMesh,objP,sandMesh,sandP,shardMesh,shardP,starP,stumpMesh} from './webgl.ts';
import {project,view} from './view.ts';
import {bag,dents,ko} from '../target/bag.ts';
import {hole,hurt} from '../target/damage.ts';
import {gloveScale,hands} from '../stances/hands.ts';
import {STANCE_LIST,stance} from '../stances/stance.ts';
import {game} from '../scenes/game.ts';
import {stage,target} from '../target/target.ts';
import {stars} from './fx.ts';
import {photo} from '../target/photo.ts';
import {fin} from '../late.ts';
const STAR_GOLD=[1,.878,.349],NO_CRUSH=new Float32Array(16);
export const linkAt=(p,dir,roll,k=1)=>{const z=norm(dir),r=norm(cross(Math.abs(z[1])>.9?[1,0,0]:[0,1,0],z)),y=cross(z,r),c=Math.cos(roll),s=Math.sin(roll);
  return mat(mul(add(mul(r,c),mul(y,s)),k),mul(add(mul(y,c),mul(r,-s)),k),mul(z,k),p)};
export function gloveMat(h,at=h.pose.pos){const f=h.pose.f,u=norm(sub(h.pose.u,mul(f,dot(h.pose.u,f)))),x=mul(cross(u,f),h.s),q=h.squash*.10,g=gloveScale(at[2]);
  return mat(mul(x,g*(1+q)),mul(u,g*(1+q)),mul(f,g*(1-q*1.2)),at)}
export function armTube(o,a,b,r){const d=sub(b,a),z=norm(d),x=norm(cross([0,1,.01],z)),y=cross(z,x);gl.uniformMatrix4fv(o.uM,false,mat(mul(x,r),mul(y,r),d,a));draw(armMesh)}
/* Gym background, or the arena of the boss. late: drawn after the bag and hands, at the farthest depth, so covered areas skip shading (in portrait the bag and hands cover up to 30%) */
function drawGym(late){
  if(late){gl.depthRange(1,1);gl.depthFunc(gl.LEQUAL);gl.depthMask(false)}else gl.disable(gl.DEPTH_TEST);
  if(target.arena)target.arena();else gymRays();
  if(late){gl.depthRange(0,1);gl.depthFunc(gl.LESS);gl.depthMask(true)}
}
function gymRays(){ // far behind the target: when the player steps aside, its center follows most of the way
  const w=view.sway,c=project([w?w.x*.7:0,0,0]),sc=glc.width/view.W;gl.bindVertexArray(bgVAO);gl.useProgram(bgP.p);
  gl.uniform2f(bgP.u.uC,c[0]*sc,(view.H-c[1])*sc);gl.uniform2f(bgP.u.uRes,glc.width,glc.height);gl.uniform1f(bgP.u.uRot,w?game.rot+w.roll:game.rot);gl.uniform1f(bgP.u.uHit,REDUCED?0:game.flash);
  gl.uniform1f(bgP.u.uRage,game.heat);gl.uniform2f(bgP.u.uDark,stage.dark,stage.dark*stage.blink);gl.uniform1f(bgP.u.uWave,REDUCED?0:game.wave);gl.drawArrays(gl.TRIANGLES,0,3);
}
/* The arena's own light, and over it that of a finisher, which fades in and out with its k */
function sunNow(F){
  const a=F.sun&&F.sun(),b=target.sun&&target.sun();if(!b||!a)return a||b||null;
  const t=Math.max(0,Math.min(1,a.k));return{from:mix3(norm(b.from),norm(a.from),t),c:mix3(b.c,a.c,t),air:mix3(b.air,a.air,t),k:b.k+(1-b.k)*t,skin:(b.skin??.4)*(1-t)+(a.skin??.4)*t};
}
/* The light an arena throws on the hands from behind the boss, and how dark it is there. w: how far the player has stepped aside. Hands only, so it is taken back after them */
function lightHands(o,F,w){
  const l=target.handLight&&target.handLight();if(!l)return()=>{};
  const s=F.sun&&F.sun(),k=s?1-Math.max(0,Math.min(1,s.k)):1,d=l.dim*k,c=l.core;
  gl.uniform3fv(o.uBack,mul(l.back,k));gl.uniform3fv(o.uSide,mul(l.side,k));gl.uniform4f(o.uCore,c[0]-(w?w.x:0),c[1]-(w?w.y:0),c[2],c[3]*k);gl.uniform3fv(o.uCoreC,l.coreC);gl.uniform3f(o.uDim,d,d,d);
  return()=>{for(const u of[o.uBack,o.uSide,o.uDim])gl.uniform3f(u,0,0,0)};
}
export function render(){
  const F=fin.cur||{};let gym=!fin.cur&&!ko.on; // gym: the background is still owed, must be drawn before the first transparent layer. While a finisher plays or the bag explodes, draw the background first as usual
  setSun(sunNow(F));gl.viewport(0,0,glc.width,glc.height);
  const gymNow=()=>{if(gym){gym=false;drawGym(true)}};
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(bgVAO);
  if(!gym&&!(F.covers&&F.covers()))drawGym(); // if the move draws its own full-screen background, skip the gym background
  if(F.drawBack)F.drawBack();
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);

  target.draw(F);
  if(stars.length){gymNow(); // impact stars: over the bag but behind the gloves
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(starP.p);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,burstTex);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(starP.u.uTex,2);gl.bindVertexArray(bgVAO);
    for(const s of stars){const p=s.t/s.life,k=s.r*(.5+.5*Math.min(1,p*3.5));
      gl.uniform3fv(starP.u.uTint,s.tint||STAR_GOLD);gl.uniform4f(starP.u.uQ,s.x/view.W*2-1,1-s.y/view.H*2,k/view.W*2,k/view.H*2);gl.uniform4f(starP.u.uS,s.n,s.rot,s.rot>3.14?-1:1,p>.6?(1-p)/.4:1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
  }

  const o=objP.u;gl.useProgram(objP.p);gl.uniformMatrix4fv(o.uVP,false,view.VP);gl.uniform3fv(o.uCam,view.cam);gl.uniform1i(o.uGrain,0);gl.uniform1f(o.uAlpha,1);gl.uniform4f(o.uGlow,0,0,0,0);
  const ball=(p,r)=>{gl.uniformMatrix4fv(o.uM,false,mat([r,0,0],[0,r,0],[0,0,r],p));draw(ballMesh)};
  if(target.drawRig)target.drawRig(o,F,ball);
  if(F.drawMid){F.drawMid();gl.useProgram(objP.p)}
  if(F.draw3D)F.draw3D(o);
  if(gym&&(hands.some(h=>h.smear||h.cmd&&h.cmd.K.cast)||STANCE_LIST.some(s=>s.busy&&s.busy()))){gymNow();gl.useProgram(objP.p)} // smears and magic are transparent layers
  for(const s of STANCE_LIST)if(s.drawFx&&s.busy()){s.drawFx();gl.useProgram(objP.p)} // magic in flight: behind the hands, in front of the bag
  if(F.hands!==false&&stage.hands){ // hands, drawn by the current stance. They belong to the player's body, so they step aside together with the camera
    const w=view.sway;if(w){gl.uniformMatrix4fv(o.uVP,false,view.handVP);gl.uniform3fv(o.uCam,[view.cam[0]-w.x,view.cam[1]-w.y,view.cam[2]])}
    const undo=lightHands(o,F,w);for(const h of hands)stance.draw(o,h,ball);undo();
  }
  gymNow();
  if(target.drawFx)target.drawFx(F);
  if(F.drawFront)F.drawFront();
}

