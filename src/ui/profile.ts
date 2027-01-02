/* ───── The profile screen ─────
   Name, picture and what has been achieved. Opened from the opening screen (ui/menu.ts). The account part below it belongs to ui/account.ts, which fills in `profile.account`.
   A picture is one of the finisher pictures or boss avatars already in the game: nothing can be uploaded, so there is nothing to check or to take down */
import {$,el,store} from '../core/base.ts';
import {tr} from '../core/lang.ts';
import {game as shared} from '../scenes/game.ts';
import {match} from '../scenes/match.ts';
import {ROSTER} from '../bosses/catalog.ts';
import {FACE} from '../bosses/faces.ts';
import {beaten} from '../bosses/progress.ts';
import {FIN_IMG} from './loadout.ts';
const game=shared as unknown as {best:number},SHOWN:Record<string,string>={...FIN_IMG,...Object.fromEntries(Object.entries(FACE).map(([k,v])=>['boss-'+k,v]))},PICS=Object.keys(SHOWN).filter(k=>k!=='none'),MAX=20; // the first one is what a new player gets
export const clock=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
/** The save can come from the cloud: take only what makes sense */
function read(){
  const p=store.get<{name?:unknown;pic?:unknown}|null>('profile',null);
  return{name:typeof p?.name==='string'?p.name.trim().slice(0,MAX):'',pic:typeof p?.pic==='string'&&PICS.includes(p.pic)?p.pic:PICS[0]!};
}
const image=(id:string)=>{const i=new Image();i.src=SHOWN[id]!;i.alt='';i.draggable=false;return i},name=$<HTMLInputElement>('#pfName');
export const profile={account(){}};
/** The player's side of the bars in a fight */
export const showMe=()=>{const p=read();$<HTMLImageElement>('#duMe').src=SHOWN[p.pic]!;$('#duMyName').textContent=p.name||tr('pfNone')};
export function renderProfile(){
  const p=read(),held=(document.activeElement as HTMLElement|null)?.dataset.pic;if(document.activeElement!==name)name.value=p.name;name.placeholder=tr('pfNone');
  $('#pfPic').replaceChildren(image(p.pic));
  $('#pfPics').replaceChildren(...PICS.map((id,i)=>{const b=el('button','',image(id)) as HTMLButtonElement;b.dataset.pic=id;b.setAttribute('aria-pressed',String(id===p.pic));b.setAttribute('aria-label',tr('pfPic')+' '+(i+1));b.onclick=()=>{store.set('profile',{...read(),pic:id});renderProfile()};return b}));
  if(held)document.querySelector<HTMLElement>(`[data-pic="${held}"]`)?.focus();
  const won=ROSTER.filter(b=>beaten(match.progress,b.key)),names=tr<Record<string,string[]>>('bosses');
  $('#pfList').replaceChildren(...won.map(b=>{const r=match.progress[b.key]!;return el('li','',...FACE[b.key]?[image('boss-'+b.key)]:[],el('span','',names[b.key]![0]!,el('small','',tr('mBest',clock(r.time??0),r.wins))),...r.rank?[el('i','rank r'+r.rank,r.rank)]:[])}),
    ...won.length?[]:[el('li','',el('span','',tr('pfEmpty')))],el('li','',el('span','',tr('pfCombo')),el('b','','×'+game.best)));
  profile.account();
}
name.maxLength=MAX;
name.onchange=()=>{store.set('profile',{...read(),name:name.value.trim().slice(0,MAX)});name.value=read().name};
name.onkeydown=e=>{if(e.key==='Enter')name.blur()};
