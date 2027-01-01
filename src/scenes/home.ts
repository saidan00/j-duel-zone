/* ───── The scene behind the menus ─────
   Only the background: no hands, and the bag of the training waits pulled up out of sight. Going from here to training is instant: nothing is replaced, the bag just comes down.
   What is written on top is in ui/menu.ts. A test build starts in training unless the address has ?menu */
import {addScene} from './scene.ts';
import {bagTarget} from '../target/bag-view.ts';
import {stage,steps} from '../target/target.ts';
import {LIFT,bag} from '../target/bag.ts';
import {game as shared} from './game.ts';
import {view} from '../engine/view.ts';
import {REDUCED} from '../core/base.ts';
import type {Target} from '../target/target.ts';
const game=shared as unknown as {busy:boolean};
export const home={
  on:false,skip:false,
  dark:false,          // the boss map and the results sit in the dark arena
  k:0,                 // how far the camera has moved to the menu's view, 0 to 1
  up:0,                // how far the bag is pulled up, 0 to 1
  show(_on:boolean){}, // ui/menu.ts
};
const target:Target={...bagTarget,id:'home'};
addScene({id:'home',target:()=>target,soft:true,get dark(){return home.dark},enter(){home.on=true;stage.hands=false;if(home.dark)home.up=1;home.show(true)},exit(){home.on=false;stage.hands=true;home.show(false)}});
steps.push((_dt:number,raw:number)=>{
  if(!home.on&&!home.k&&!home.up)return;
  if(home.on&&bag.move){bag.move=bag.lv=0;game.busy=false} // coming from a fight: the new bag waits up there instead of dropping in
  home.up+=((home.on?1:0)-home.up)*(REDUCED?1:1-Math.exp(-raw*8));if(!home.on&&home.up<.002)home.up=0;if(!bag.move)bag.lift=LIFT*home.up
  home.k+=((home.on?1:0)-home.k)*(REDUCED?1:1-Math.exp(-raw*7));if(!home.on&&home.k<.002)home.k=0;
});
/** Called by the loop after the target's own camera. The middle of the light rays goes up, behind the logo */
export function homeCam(){
  const k=home.k;if(!k)return;view.cam[1]-=k*view.tan*5*(view.aR>1?.3:.42)
}
