/* Swept up and whirled, or flung away: the arms and legs trail behind */
import type {Layer} from './victim.ts';
export const fling:Layer&{raise(y:number,spin:number):void}={
  raise(){},reset(){},step:()=>null,
};
