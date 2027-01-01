/* Squeezed: dented, wrung and folded around the hit */
import type {DrawHooks} from '../../../target/types.ts';
import type {Squeeze} from '../../shared/crush.ts';
import type {Layer} from './victim.ts';
/** Called while drawing. F: the finisher playing */
export function squeezeOf(F:DrawHooks):Squeeze|null{const c=F.crush&&F.crush();return c?{v:c.v,swirl:0}:null}
export const crush:Layer&{bend(z:number|null,v?:number):void}={
  bend(){},reset(){},step:()=>null,
};
