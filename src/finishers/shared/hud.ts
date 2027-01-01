/* ───── Text in the cutscene, shared by a few finishers ───── */
// @ts-nocheck
import {BR} from '../../engine/webgl.ts';
import {project,pxPerUnit,view} from '../../engine/view.ts';
import {target} from '../../target/target.ts';
export const JP='900 $px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP","MS PMincho",serif';
export function rushSpot(){const u=pxPerUnit(BR),c=project(target.body.pos),wide=view.W>view.H*.9;return{x:wide?c[0]+u*1.12:view.W*.76,y:wide?c[1]-u*.62:Math.max(150,c[1]-u*1.02),size:Math.min(u*.40,view.W*.19)}} // where the punch count appears
