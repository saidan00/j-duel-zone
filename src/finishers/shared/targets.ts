/* ───── Intermediate images shared by a few finishers: noise image (slot 4), clouds or dust rendered at half resolution (slot 5), copy of the frame (slot 6) ───── */
// @ts-nocheck
import {gl,glc} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
export const OS_N3=`float n3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 r=textureLod(uN,(p.xy+vec2(37.,17.)*p.z+f.xy+.5)/256.,0.).yx;return mix(r.x,r.y,f.z);}
float bil(vec3 q){return abs(n3(q)*2.-1.);}`;
export const SKY={tex:null,fb:null,map:null,w:0,h:0},OSK={map:null,fb:null,w:0,h:0,fr:0},GRAB={tex:null,w:0,h:0}; // SKY: noise and clouds; OSK: dust, smoke, explosion; GRAB: the frame just copied
export function spTarget(){ // cloud image rendered at half resolution, at most 760 pixels per side (phones 520); two-channel noise image to make 3D cloud lookup cheaper
  if(!SKY.tex){const n=256,v=new Uint8Array(n*n),D=new Uint8Array(n*n*4);for(let i=0;i<v.length;i++)v[i]=Math.random()*256;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;D[i]=v[y*n+x];D[i+1]=v[((y-17+n)%n)*n+(x-37+n)%n];D[i+3]=255}
    SKY.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,SKY.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,D);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    SKY.map=gl.createTexture();SKY.fb=gl.createFramebuffer()}
  const k=Math.min(.5,(document.body.dataset.input==='touch'?520:760)*view.q/Math.max(glc.width,glc.height)),w=Math.max(2,glc.width*k|0),h=Math.max(2,glc.height*k|0);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,SKY.map);
  if(w!==SKY.w||h!==SKY.h){SKY.w=w;SKY.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    gl.bindFramebuffer(gl.FRAMEBUFFER,SKY.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,SKY.map,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,SKY.tex);gl.activeTexture(gl.TEXTURE0);
}
export function osTarget(){ // dust and explosion image rendered at half resolution, with an alpha channel
  spTarget();if(!OSK.map){OSK.map=gl.createTexture();OSK.fb=gl.createFramebuffer()}
  const k=Math.min(.5,(document.body.dataset.input==='touch'?520:800)*view.q/Math.max(glc.width,glc.height)),w=Math.max(2,glc.width*k|0),h=Math.max(2,glc.height*k|0);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,OSK.map);
  if(w!==OSK.w||h!==OSK.h){OSK.w=w;OSK.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    gl.bindFramebuffer(gl.FRAMEBUFFER,OSK.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,OSK.map,0)}
  gl.activeTexture(gl.TEXTURE0);
}
export function osGrab(r){ // copy the frame currently on screen into image GRAB.tex, bound at slot 6. r=[x,y,width,height]: copy only this rectangle; outside it the image is still old, so later passes must not read outside it
  const w=glc.width,h=glc.height;gl.activeTexture(gl.TEXTURE6);if(!GRAB.tex)GRAB.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,GRAB.tex);if(GRAB.w!==w||GRAB.h!==h){GRAB.w=w;GRAB.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
  const[x,y,cw,ch]=r||[0,0,w,h];gl.copyTexSubImage2D(gl.TEXTURE_2D,0,x,y,x,y,cw,ch);gl.activeTexture(gl.TEXTURE0);
}
export const osFrameSize=()=>Math.min(glc.height,glc.width*1.5);
