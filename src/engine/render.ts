/* ───────── Vẽ ───────── */
// @ts-nocheck
import {REDUCED} from '../core/base.ts';
import {add,cross,dot,len,m3tv,m3v,mat,mix3,mul,norm,sub} from '../core/math.ts';
import {BR,CHAIN,DUST,HALF,SAND,SWIVEL,armMesh,bagMesh,bagP,ballMesh,bgP,bgVAO,burstTex,draw,gl,glc,linkMesh,objP,sandMesh,sandP,shardMesh,shardP,starP,stumpMesh} from './webgl.ts';
import {project,view} from './view.ts';
import {bag,dents,ko} from '../target/bag.ts';
import {hole,hurt} from '../target/damage.ts';
import {gloveScale,hands} from '../stances/hands.ts';
import {STANCE_LIST,stance} from '../stances/stance.ts';
import {duDraw} from '../bosses/wooden/body.ts';
import {game} from '../scenes/game.ts';
import {duDrawFx,duel} from '../bosses/wooden/duel.ts';
import {stars} from './fx.ts';
import {photo} from '../target/photo.ts';
import {fin} from '../late.ts';
const STAR_GOLD=[1,.878,.349],NO_CRUSH=new Float32Array(16);
export const linkAt=(p,dir,roll,k=1)=>{const z=norm(dir),r=norm(cross(Math.abs(z[1])>.9?[1,0,0]:[0,1,0],z)),y=cross(z,r),c=Math.cos(roll),s=Math.sin(roll);
  return mat(mul(add(mul(r,c),mul(y,s)),k),mul(add(mul(y,c),mul(r,-s)),k),mul(z,k),p)};
function chain(a,b,sag,out){const d=sub(b,a),n=Math.max(1,Math.round((len(d)+sag*1.5)/.068));
  const at=t=>add(mix3(a,b,t),[Math.sin(t*Math.PI)*sag,0,Math.sin(t*Math.PI*2)*sag*.5]);
  for(let i=0;i<n;i++){const t=(i+.5)/n;out.push(linkAt(at(t),sub(at(Math.min(1,t+.02)),at(Math.max(0,t-.02))),(i%2)*Math.PI/2+.4))}}
export function gloveMat(h,at=h.pose.pos){const f=h.pose.f,u=norm(sub(h.pose.u,mul(f,dot(h.pose.u,f)))),x=mul(cross(u,f),h.s),q=h.squash*.10,g=gloveScale(at[2]);
  return mat(mul(x,g*(1+q)),mul(u,g*(1+q)),mul(f,g*(1-q*1.2)),at)}
export function armTube(o,a,b,r){const d=sub(b,a),z=norm(d),x=norm(cross([0,1,.01],z)),y=cross(z,x);gl.uniformMatrix4fv(o.uM,false,mat(mul(x,r),mul(y,r),d,a));draw(armMesh)}
/* Nền phòng tập. late: vẽ sau bao và tay, ở độ sâu xa nhất, nên chỗ đã bị che thì khỏi tính màu (màn hình dọc bao và tay che tới 30%) */
function drawGym(late){
  const c=project([0,0,0]),sc=glc.width/view.W;gl.bindVertexArray(bgVAO);gl.useProgram(bgP.p);
  if(late){gl.depthRange(1,1);gl.depthFunc(gl.LEQUAL);gl.depthMask(false)}else gl.disable(gl.DEPTH_TEST);
  gl.uniform2f(bgP.u.uC,c[0]*sc,(view.H-c[1])*sc);gl.uniform2f(bgP.u.uRes,glc.width,glc.height);gl.uniform1f(bgP.u.uRot,game.rot);gl.uniform1f(bgP.u.uHit,REDUCED?0:game.flash);
  gl.uniform1f(bgP.u.uRage,game.heat);gl.uniform2f(bgP.u.uDark,duel.dark,duel.dark*duel.blink);gl.uniform1f(bgP.u.uWave,REDUCED?0:game.wave);gl.drawArrays(gl.TRIANGLES,0,3);
  if(late){gl.depthRange(0,1);gl.depthFunc(gl.LESS);gl.depthMask(true)}
}
export function render(){
  const F=fin.cur||{};let gym=!fin.cur&&!ko.on; // gym: còn nợ nền, phải vẽ trước lớp trong suốt đầu tiên. Diễn finisher hay bao nổ thì vẽ nền trước như thường
  gl.viewport(0,0,glc.width,glc.height);
  const gymNow=()=>{if(gym){gym=false;drawGym(true)}};
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(bgVAO);
  if(!gym&&!(F.covers&&F.covers()))drawGym(); // đòn tự vẽ nền kín cả màn hình thì khỏi vẽ nền phòng tập
  if(F.drawBack)F.drawBack();
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);

  const bm=mat(bag.M.slice(0,3),bag.M.slice(3,6),bag.M.slice(6,9),bag.pos);
  const useBag=(pr,m)=>{const u=pr.u;gl.useProgram(pr.p);gl.uniformMatrix4fv(u.uVP,false,view.VP);gl.uniformMatrix4fv(u.uM,false,m);gl.uniform3fv(u.uCam,view.cam);
    gl.uniform3fv(u.uGl,hands.flatMap(h=>add(h.pose.pos,mul(h.pose.f,.12))));
    gl.uniform1i(u.uGrain,0);gl.uniform1i(u.uDecal,1);gl.uniform1i(u.uMode,photo.uMode);gl.uniform4fv(u.uBox,photo.box);gl.uniform1i(u.uHurt,hurt.on?1:0);gl.uniform1i(u.uDmg,3);gl.uniform4fv(u.uEmb,hurt.ember.flat());gl.uniform4fv(u.uHo,[...hole.p,hole.r,...hole.d,hole.glow]);gl.uniform4fv(u.uLit,F.lit?F.lit():[0,0,0,0]);const l=F.lamp&&F.lamp();gl.uniform4fv(u.uOrb,l?l.at:[0,0,0,0]);if(l)gl.uniform3fv(u.uOrbC,l.c);return u};
  if(duel.on)duDraw(F);
  else if(ko.on){
    const u=useBag(shardP,bm);gl.uniform1i(u.uTorn,1);gl.uniform3fv(u.uHit,ko.hit);gl.uniform1f(u.uT,0);if(!bag.fly)draw(stumpMesh);
    gl.uniformMatrix4fv(u.uM,false,ko.M);gl.uniform1f(u.uT,ko.t+.02);draw(shardMesh);
    if(F.sand!==false){const d=sandP.u;gl.useProgram(sandP.p);gl.uniformMatrix4fv(d.uVP,false,view.VP);gl.uniformMatrix4fv(d.uM,false,ko.M);gl.uniform1f(d.uT,ko.t);gl.uniform3fv(d.uHit,ko.hit);
    gl.uniform1f(d.uPx,glc.height*view.k/(2*view.tan));gl.uniform1i(d.uDust,0);gl.bindVertexArray(sandMesh.vao);gl.drawArrays(gl.POINTS,0,SAND)}
  }else{
    const u=useBag(bagP,bm);gl.uniform1i(u.uTorn,0);gl.uniform4fv(u.uD,dents.flatMap(d=>[...d.p,d.a]));gl.uniform3fv(u.uDd,dents.flatMap(d=>d.d));
    const lb=m3tv(bag.M,[bag.bend[0],0,bag.bend[1]]);gl.uniform2f(u.uBend,lb[0],lb[2]);const cr=F.crush&&F.crush();gl.uniform4fv(u.uCr,cr?cr.v:NO_CRUSH);draw(cr?cr.mesh:bagMesh);if(hole.r){gl.uniform1i(u.uTorn,2);draw(hole.mesh)}
  }

  if(stars.length){gymNow(); // sao va chạm: đè lên bao nhưng nằm sau găng
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(starP.p);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,burstTex);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(starP.u.uTex,2);gl.bindVertexArray(bgVAO);
    for(const s of stars){const p=s.t/s.life,k=s.r*(.5+.5*Math.min(1,p*3.5));
      gl.uniform3fv(starP.u.uTint,s.tint||STAR_GOLD);gl.uniform4f(starP.u.uQ,s.x/view.W*2-1,1-s.y/view.H*2,k/view.W*2,k/view.H*2);gl.uniform4f(starP.u.uS,s.n,s.rot,s.rot>3.14?-1:1,p>.6?(1-p)/.4:1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
  }

  const o=objP.u;gl.useProgram(objP.p);gl.uniformMatrix4fv(o.uVP,false,view.VP);gl.uniform3fv(o.uCam,view.cam);gl.uniform1i(o.uGrain,0);gl.uniform1f(o.uAlpha,1);gl.uniform4f(o.uGlow,0,0,0,0);
  const ball=(p,r)=>{gl.uniformMatrix4fv(o.uM,false,mat([r,0,0],[0,r,0],[0,0,r],p));draw(ballMesh)};
  if(!duel.on){ // xích
  gl.uniform1i(o.uKind,2);const links=[],pv=[0,HALF+CHAIN+bag.lift,0],up=norm(sub(pv,bag.top)),sw=add(bag.top,add(mul(up,SWIVEL*.6),m3v(bag.T,[0,SWIVEL*.4,0]))),slack=Math.sqrt(bag.y)*.22;
  const fly=bag.fly,gone=fly&&ko.on;if(fly)sw.splice(0,3,...add(bag.pos,m3v(bag.M,[0,HALF+SWIVEL,0]))); // bao đứt xích: bốn dây ngắn bay theo bao, khúc xích trên còn treo lủng lẳng
  if(F.links&&fly)F.links(links,pv,sw,gone);else{if(!gone&&!(fly&&fly.far<.9))for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;chain(add(bag.pos,m3v(bag.M,[Math.sin(a)*(BR-.07),HALF,Math.cos(a)*(BR-.07)])),sw,slack*.4*Math.cos(a),links)}
  if(fly)chain(pv,add(pv,[.16*Math.sin(game.time*7),-.80,.30*Math.cos(game.time*6)]),0,links);else chain(sw,pv,slack,links)}chain(pv,[0,(fin.cur&&fin.cur.rope||4.6)+bag.lift,0],0,links);
  gl.bindVertexArray(linkMesh.vao);for(const m of links){gl.uniformMatrix4fv(o.uM,false,m);gl.drawElements(gl.TRIANGLES,linkMesh.n,gl.UNSIGNED_INT,0)}
  if(!gone)ball(sw,.034)}
  if(F.drawMid){F.drawMid();gl.useProgram(objP.p)}
  if(F.draw3D)F.draw3D(o);
  if(gym&&(hands.some(h=>h.smear||h.cmd&&h.cmd.K.cast)||STANCE_LIST.some(s=>s.busy&&s.busy()))){gymNow();gl.useProgram(objP.p)} // vệt nhoè và phép là lớp trong suốt
  for(const s of STANCE_LIST)if(s.drawFx&&s.busy()){s.drawFx();gl.useProgram(objP.p)} // phép đang bay: sau tay, trước bao
  if(F.hands!==false)for(const h of hands)stance.draw(o,h,ball); // tay, vẽ theo thế đang dùng
  gymNow();
  if(duel.on){duDrawFx()}
  else if(ko.on&&F.sand!==false){ // bụi mờ phủ lên sau cùng
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(sandP.p);gl.uniform1i(sandP.u.uDust,1);
    gl.bindVertexArray(sandMesh.vao);gl.drawArrays(gl.POINTS,SAND,DUST);gl.depthMask(true);gl.disable(gl.BLEND);
  }
  if(F.drawFront)F.drawFront();
}

