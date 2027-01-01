/* Run through: the hole, the core going out, the body slumping */
import {wrecked} from './state.ts';
import type {Layer} from './victim.ts';
export const pierce:Layer&{wound(w:{glow?:number;leak?:number}):void;slump():void}={
  wound(){},slump(){},reset(){wrecked.hole=null},step:()=>null,
};
