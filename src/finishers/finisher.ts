/* ═════════ FINISHER ═════════
   Each finisher is a self-contained block, usable in every stance, registered with addFinisher({...}). Each move is its own lazily loaded package (engine/packs.ts): declare id and name in catalog.ts, then copy an existing move's file and edit it;
   the selection card in Settings, random, skip and the Preview button pick it up by themselves, nothing else needs editing.
     id           same as the id in catalog.ts. The illustration comes from FIN_IMG[id] in ui/settings.ts
     lead         number of punches in the flurry before the move starts (default 10, 0 goes straight in)
     hud:false    hide score and buttons during the scene       hands:false  hide both of the player's hands
     start()      begin                                         step(raw)    every frame, fin.t is the seconds elapsed
     skip()       the player presses the finisher button again  pose(h)      place the hands yourself when h.phase==='fin'
     drawBack()   draw behind the bag    drawMid() before the bag, after the hands    draw3D(o) same layer as the hands    drawFront() topmost    draw2D() text
     covers()     (optional) true when drawBack() paints every pixel opaque this frame: the gym background underneath is then not drawn
     cam()        moves the camera for this frame (view.cam, view.roll, view.pitch)
     lit()        colored light cast on the bag from below, returns [red, green, blue, strength]
     sun()        where the scene's own light comes from, returns {from: direction toward it, c: color, air: color of the surroundings, k: 0..1 how much of it replaces the gym lamps}. Lights the bag, boss, hands and chain alike
     lamp()       colored lamp placed near the bag, returns {at: [x, y, z, brightness], c: color}
     crush()      the bag is being squashed: returns {v: 16 numbers for uCr in BAG_VS, mesh: fine bag mesh}, null when not squashed
     links(out,pv,sw,gone)  lays out the chain links itself once the bag has left its hanging point (target.body.flying): pv hanging point, sw joint on top of the bag, gone the bag has exploded
     rope         (optional) how high the chain reaches, default 4.6; make it longer if the camera tilts up
     sand:false   the bag bursts without throwing sand and dust
     struck()     the finalPunch() punch has just touched the bag: the move handles what follows (and calls defeat() itself), without it the bag bursts on the spot
     progs        every shader this move uses (array of programs). Until they are compiled the move cannot start, and the player sees a loading message
     ready()      (optional) whether its own images or data have loaded; while false the move cannot start and gets no dry run
     warm()       sets up state for one dry-run draw at an idle moment, to avoid a stutter; returns a restore function if it changed anything besides fin.cur, fin.t
   A move does not know whether a punching bag or a boss is in front of it, and never touches it directly (tools/check.mjs enforces this):
     strike({at,dir,spot,dent,push,effect,solo:true,...})  one hit (scenes/battle.ts, type Hit). For rapid repeated jolts add tap:true. Use tapHit() and soloHit() below for short
     target.body, surface(ang,y)   where it is, read only
     hold(name)                    take over to hold, lift or launch it (type Hold in target/target.ts); endFinisher() gives it back
   A move must end itself: call finalPunch() (right-hand punch) or finalHit() (burst the bag at once) or defeat() if it does the hit itself, and endFinisher(). */
// @ts-nocheck
import {Rt} from '../ui/actions.ts';
import {bgVAO,gl,isReady} from '../engine/webgl.ts';
import {fill,packed} from '../engine/packs.ts';
import {releaseHold,surface} from '../target/target.ts';
import {clonePose,hands,moveHit,throwPunch} from '../stances/hands.ts';
import {KINDS} from '../stances/stance.ts';
import {strike} from '../scenes/battle.ts';
import {CATALOG} from './catalog.ts';
export {ease} from '../core/num.bake.ts';
export const FINISHERS={},fin={cur:null,t:0,hold:false,last:''}; // hold: keep the final punch in its wind-up pose until the scene is over
for(const{load,...f}of CATALOG)FINISHERS[f.id]=load?packed(f,load):f;
export const addFinisher=f=>{fill(FINISHERS[f.id],f)}; // pour into the card already declared in catalog.ts
export function pickFinisher(id){
  if(id!=='random')return FINISHERS[id];
  const all=Object.values(FINISHERS).filter(f=>f.random!==false&&isReady(f)),l=all.filter(f=>f.id!==fin.last);return(l.length?l:all)[Math.random()*(l.length||all.length)|0]; // only among the moves already loaded, never the one just used
}
export function startFinisher(f){fin.cur=f;fin.t=0;fin.last=f.id;f.warmed=true;if(f.hud===false)document.body.classList.add('cut');f.start()}
export const keep=(o,...k)=>{const v=k.map(i=>o[i]);return()=>k.forEach((i,n)=>o[i]=v[n])}; // remember a few fields of o, calling the returned function restores them (used by warm)
export function stepFinisher(raw){if(fin.cur){fin.t+=raw;if(fin.cur.step)fin.cur.step(raw)}}
export function endFinisher(){fin.cur=null;fin.hold=false;releaseHold();document.body.classList.remove('cut')}
export function finalPunch(){throwPunch(Rt,'straight',{power:3.1,speed:1.75,force:true,final:true,aim:{ang:0,y:.30}})}
export function finalHit(ang,y,effect='blunt'){ // burst the bag without a hand touching it
  const c={kind:'straight',K:KINDS.straight,power:3,final:true,ang,y,dent:.19},w=surface(ang,y),f=[0,.12,-.99];strike({...moveHit(c,w,f),push:2.2,effect});
}
/* A hit where the move handles sound, visuals and camera itself. ang, y: where on the body it lands; dir: direction; push: force; at: contact point if already computed */
export const soloHit=(ang,y,dent,dir,push,o={})=>strike({move:fin.cur.id,by:'player',type:'heavy',effect:'blunt',at:o.at||surface(ang,y),dir,power:3,push,dent,spot:{ang,y},solo:true,...o});
export const tapHit=(ang,y,dent,dir,push,o={})=>soloHit(ang,y,dent,dir,push,{power:.3,tap:true,...o}); // only makes the body jolt, scores no points
export const takeHands=()=>{for(const h of hands){h.from=clonePose(h.pose);h.phase='fin';h.queue=h.smear=null}},freeHands=()=>{for(const h of hands){h.cmd??={kind:'straight',K:KINDS.straight,power:1,speed:1};h.from=clonePose(h.pose);h.phase='back';h.t=0}};
export const overlay=fn=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(bgVAO);fn();gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)}; // one draw pass covering the whole screen

