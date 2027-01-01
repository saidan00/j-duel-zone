/* Every hit of a finisher jolts the body where it lands */
import type {Layer} from './victim.ts';
export const recoil:Layer&{calm(k:number):void;sway(top:[number,number],foot:[number,number]):void}={
  calm(){},sway(){},reset(){},step:()=>null,
};
