/* ───────── Photo stuck on the bag ───────── */
import {$,clamp,store} from '../core/base.ts';
import {tr} from '../core/lang.ts';
import {BH,BR,aniso,decalTex,gl} from '../engine/webgl.ts';
import {measureInset} from '../engine/view.ts';
import {scene} from '../scenes/scene.ts';
import {toast} from '../late.ts';
type Mode='full'|'circle'|'wrap';
interface Fit { x:number; y:number; z:number }
interface PhotoCfg { mode:Mode; full:Fit; circle:Fit; wrap:Fit }
export const photo={src:null as HTMLCanvasElement|null,alpha:false,cfg:{mode:'circle',full:null,circle:null,wrap:null} as unknown as PhotoCfg,dirty:false,uMode:0,box:[0,0,1,1]};
const CIRC=.40; // radius of the round sticker
const newCfg=(mode:Mode):PhotoCfg=>({mode,full:{x:0,y:0,z:1},circle:{x:0,y:0,z:1},wrap:{x:0,y:0,z:1}});
const ZR={full:[.45,1.9],circle:[1,4],wrap:[1,4]};
const zoomTo=(m:Mode,z:number)=>100*Math.log(z/ZR[m][0])/Math.log(ZR[m][1]/ZR[m][0]), zoomFrom=(m:Mode,s:number)=>ZR[m][0]*Math.pow(ZR[m][1]/ZR[m][0],s/100);
export function buildDecal(){
  photo.dirty=false;
  if(!photo.src){photo.uMode=0;return}
  const m=photo.cfg.mode,c=photo.cfg[m],iw=photo.src.width,ih=photo.src.height,cv=(buildDecal as {cv?:HTMLCanvasElement}).cv||((buildDecal as {cv?:HTMLCanvasElement}).cv=document.createElement('canvas')),g=cv.getContext('2d')!;
  // frame = size of the image area on the bag surface (world units)
  const cover=(w:number,h:number)=>{const s=Math.max(w/iw,h/ih)*c.z;c.x=clamp(c.x,-(iw*s-w)/2,(iw*s-w)/2);c.y=clamp(c.y,-(ih*s-h)/2,(ih*s-h)/2);return s};
  if(m==='wrap'){
    const w=2.5707963*BR,h=BH,k=1536/h,s=cover(w,h);cv.width=Math.round(w*k);cv.height=1536;
    g.drawImage(photo.src,(w/2-iw*s/2+c.x)*k,(h/2-ih*s/2-c.y)*k,iw*s*k,ih*s*k);photo.uMode=2;
  }else if(m==='circle'){
    const S=1024,k=S/(CIRC*2),bd=S*.035,s=cover(CIRC*2,CIRC*2);cv.width=cv.height=S;
    if(!photo.alpha){g.fillStyle='#fff';g.beginPath();g.arc(S/2,S/2,S/2-3,0,7);g.fill()}
    g.beginPath();g.arc(S/2,S/2,S/2-bd,0,7);g.clip();g.drawImage(photo.src,S/2+(c.x-iw*s/2)*k,S/2+(-c.y-ih*s/2)*k,iw*s*k,ih*s*k);
    photo.uMode=1;photo.box=[0,.36,CIRC,CIRC];
  }else{
    const s=Math.min(.76/iw,1.55/ih)*c.z,w=iw*s/2,h=ih*s/2,k=1024/Math.max(iw,ih),bd=photo.alpha?2:Math.max(iw,ih)*k*.022,pad=2;
    cv.width=Math.round(iw*k+(bd+pad)*2);cv.height=Math.round(ih*k+(bd+pad)*2);
    if(!photo.alpha){g.fillStyle='#fff';g.beginPath();const a=[pad,pad,cv.width-pad*2,cv.height-pad*2];g.roundRect?g.roundRect(...a as [number,number,number,number],bd*1.6):g.rect(...a as [number,number,number,number]);g.fill()}
    g.drawImage(photo.src,bd+pad,bd+pad,iw*k,ih*k);
    const base=Math.min(.36,.93-h);c.x=clamp(c.x,-.5,.5);c.y=clamp(c.y,-1.1-base,1.1-base);photo.uMode=1;photo.box=[c.x,base+c.y,w*cv.width/(iw*k),h*cv.height/(ih*k)];
  }
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,decalTex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
}
const readImage=(url:string)=>new Promise<HTMLImageElement>((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
async function setPhoto(blob:Blob|null|undefined){
  if(!blob||(blob.type&&!blob.type.startsWith('image/'))){toast(tr('notImage'));return}
  const url=URL.createObjectURL(blob);let img:HTMLImageElement;
  try{img=await readImage(url)}catch{toast(tr('badImage'));return}finally{URL.revokeObjectURL(url)}
  const iw=img.naturalWidth||512,ih=img.naturalHeight||512,k=Math.min(1,1280/Math.max(iw,ih)),cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(iw*k));cv.height=Math.max(1,Math.round(ih*k));cv.getContext('2d')!.drawImage(img,0,0,cv.width,cv.height);
  const t=document.createElement('canvas');t.width=t.height=48;const tg=t.getContext('2d',{willReadFrequently:true})!;tg.drawImage(cv,0,0,48,48);
  const px=tg.getImageData(0,0,48,48).data;let clear=0;for(let i=3;i<px.length;i+=4)if(px[i]<128)clear++;
  photo.src=cv;photo.alpha=clear>40;photo.cfg=newCfg(photo.alpha?'full':photo.cfg.mode);photo.dirty=true;syncPhoto();
  const saved=store.set('photo',{url:photo.alpha?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',.88),alpha:photo.alpha});
  savePhotoCfg();toast(tr(saved?'photoOk':'photoBig'));if(!saved)store.del('photo');
}
export const savePhotoCfg=()=>store.set('photoCfg',photo.cfg);
export async function restorePhoto(){
  const s=store.get<{url:string;alpha:boolean}|null>('photo',null);if(!s)return;
  try{const i=await readImage(s.url),cv=document.createElement('canvas');cv.width=i.naturalWidth;cv.height=i.naturalHeight;cv.getContext('2d')!.drawImage(i,0,0);
    if(photo.src)return;photo.src=cv;photo.alpha=s.alpha;photo.cfg=Object.assign(newCfg('circle'),store.get('photoCfg',{}));photo.dirty=true;syncPhoto()}catch{store.del('photo')}
}
export function syncPhoto(){
  const has=!!photo.src,m=photo.cfg.mode;$('#photoCtl').hidden=!has;$('#dropNote').hidden=has&&innerWidth<=640;
  if(has){document.querySelectorAll<HTMLElement>('#modes button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.m===m) as unknown as string));$<HTMLInputElement>('#zoom').value=zoomTo(m,photo.cfg[m].z) as unknown as string}
  measureInset();
}
export function toggleSheet(on:boolean){
  $('#sheet').hidden=!on;$('#btnPhoto').setAttribute('aria-expanded',String(on));document.body.classList.toggle('sheet-open',on);syncPhoto();
}
export const CTRL=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent)?'⌘':'Ctrl+';
$('#btnPhoto').onclick=()=>toggleSheet(!!$('#sheet').hidden); // only in training: the photo is dragged on the bag itself
const training=()=>(scene.now as unknown as {id:string}).id==='training'&&!document.body.classList.contains('at-menu');
$('#sheetX').onclick=()=>toggleSheet(false);
$('#pick').onclick=()=>$('#file').click();
$('#file').onchange=e=>{const f=(e.target as HTMLInputElement).files![0];(e.target as HTMLInputElement).value='';if(f)setPhoto(f)};
$('#paste').onclick=async()=>{
  const hint=document.body.dataset.input==='touch'?tr('pasteTouch'):tr('pasteKeys',CTRL);
  if(!navigator.clipboard||!navigator.clipboard.read){toast(hint);return}
  try{for(const it of await navigator.clipboard.read()){const t=it.types.find(t=>t.startsWith('image/'));if(t)return setPhoto(await it.getType(t))}toast(tr('pasteNone'))}catch{toast(hint)}
};
$('#clear').onclick=()=>{photo.src=null;photo.dirty=true;store.del('photo');store.del('photoCfg');syncPhoto()};
$('#modes').onclick=e=>{const m=(e.target as HTMLElement).dataset.m as Mode|undefined;if(m){photo.cfg.mode=m;photo.dirty=true;syncPhoto();savePhotoCfg()}};
$('#zoom').oninput=e=>{const m=photo.cfg.mode;photo.cfg[m].z=zoomFrom(m,+(e.target as HTMLInputElement).value);photo.dirty=true};
$('#zoom').onchange=savePhotoCfg;
addEventListener('paste',e=>{
  if(!training())return;const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));
  if(it){e.preventDefault();setPhoto(it.getAsFile())}else toast(tr('pasteNone'));
});
let dragN=0;const hasFiles=(e:DragEvent)=>[...(e.dataTransfer?.types||[])].includes('Files');
addEventListener('dragenter',e=>{if(hasFiles(e)){dragN++;document.body.classList.toggle('dropping',training())}});
addEventListener('dragleave',e=>{if(hasFiles(e)&&--dragN<=0){dragN=0;document.body.classList.remove('dropping')}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dragN=0;document.body.classList.remove('dropping');if(!training()){toast(tr('photoWhere'));return}const f=[...(e.dataTransfer?.files||[])].find(f=>f.type.startsWith('image/'));f?setPhoto(f):toast(tr('dropBad'))});

