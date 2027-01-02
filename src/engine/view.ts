/* ───────── Frame ───────── */
// @ts-nocheck
import {$,clamp,lerp} from '../core/base.ts';
import {dot,m4m} from '../core/math.ts';
import {glc} from './webgl.ts';
export const fxc=$('#fx'),fx=fxc.getContext('2d');
export const view={W:1,H:1,dpr:1,q:1,inset:0,side:0,sideTo:0,insetTo:0,cover:0,tan:.37,aR:1,k:1,cam:[0,0,5],roll:0,pitch:0,axes:null,VP:null,handVP:null,sway:null as null|{x:number;y:number;roll:number;yaw:number;lag:number}}; // cover: how much of the bottom a panel or the touch buttons hide, in pixels. inset: how far the picture makes room for it. sway {x,y,roll,yaw,lag}: the player steps aside. The target's camera() has already added x, y and roll to cam and roll; updateView() turns the camera by yaw and keeps the hands with the body. null: standing still. pitch: how many radians the head is bowed; axes: the camera's three axes (right, up, back)
export function resize(){
  view.W=innerWidth;view.H=innerHeight;view.dpr=Math.min(devicePixelRatio||1,2);
  glc.width=Math.round(view.W*view.dpr*view.q);glc.height=Math.round(view.H*view.dpr*view.q);
  fxc.width=Math.round(view.W*view.dpr);fxc.height=Math.round(view.H*view.dpr);
  measureInset();
}
export function measureInset(){
  const portrait=view.H>view.W;let i=0,pads=0;
  if(document.body.classList.contains('learning'))i=portrait?$('#mLearn').offsetHeight+24:0;
  else if(document.body.classList.contains('at-menu'))i=0; // the buttons are hidden, see homeCam()
  else if(document.body.classList.contains('sheet-open')&&innerWidth<=640&&portrait)i=$('#sheet').offsetHeight;
  else if(document.body.dataset.input==='touch'&&portrait)pads=view.H-($('#pads').getBoundingClientRect().top)+2; // see-through, so the picture stays where it is with keys
  const w=!portrait&&document.body.classList.contains('learning')?$('#mLearn').getBoundingClientRect().right:0;view.sideTo=w/view.W; // the tutorial panel takes the left side: move the boss to the middle of what is left
  view.insetTo=clamp(i,0,view.H*.55);view.cover=clamp(i+pads,0,view.H*.55);
}
export function updateView(dt){
  view.inset=lerp(view.inset,view.insetTo,1-Math.exp(-dt*9));
  view.side=Math.abs(view.sideTo-view.side)<.001?view.sideTo:lerp(view.side,view.sideTo,1-Math.exp(-dt*9));
  const rh=view.H-view.inset;view.k=rh/view.H;view.aR=view.W/rh;
  view.tan=Math.max(1.84,1.12/view.aR)/5;
  const f=1/view.tan,n=.15,F=30,P=new Float32Array(16);
  P[0]=f/view.aR;P[5]=f*view.k;P[8]=-view.side;P[9]=-(1-view.k);P[10]=(F+n)/(n-F);P[11]=-1;P[14]=2*F*n/(n-F);
  const look=(C,roll,yaw)=>{
    const c=Math.cos(roll),s=Math.sin(roll),q=Math.cos(view.pitch),j=Math.sin(view.pitch);let A=[[c,s*q,-s*j],[-s,c*q,-c*j],[0,j,q]];
    if(yaw){const a=Math.cos(yaw),b=Math.sin(yaw);A=A.map(v=>[v[0]*a+v[2]*b,v[1],v[2]*a-v[0]*b])}
    const[X,Y,Z]=view.axes=A;return m4m(P,new Float32Array([X[0],Y[0],Z[0],0,X[1],Y[1],Z[1],0,X[2],Y[2],Z[2],0,-dot(X,C),-dot(Y,C),-dot(Z,C),1]))};
  const w=view.sway,C=view.cam;view.handVP=w&&look([C[0]-w.x+w.lag,C[1]-w.y,C[2]],view.roll-w.roll,0);view.VP=look(C,view.roll,w?w.yaw:0);
}
export function project(p){const m=view.VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];
  return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*view.W,(.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5)*view.H]}
export const pxPerUnit=z=>(view.H-view.inset)/(2*view.tan*(5-z));
export const spPx=p=>{const m=view.VP,w=Math.max(.2,m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]);return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*glc.width,((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5)*glc.height,glc.height*view.k/(2*view.tan*w)]}; // pixels on the WebGL canvas, and how many pixels one unit is long there
