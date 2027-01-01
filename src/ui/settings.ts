/* ───── Settings ─────
   Three tabs over one scrolling part. Each setting is wired where it belongs: most in input.ts, keys there too, controller buttons in gamepad.ts, the pause buttons above the tabs in menu.ts */
import {$} from '../core/base.ts';
const tabs=[...$('#setTabs').children] as HTMLElement[],pages=[...document.querySelectorAll<HTMLElement>('#setBody>div')];
function show(n:number){tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===n)));pages.forEach((p,i)=>{p.hidden=i!==n});$('#setBody').scrollTop=0}
tabs.forEach((t,i)=>{t.onclick=()=>show(i)});show(0);
