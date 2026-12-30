/* ───────── Khung hình ───────── */
const fxc=$('#fx'),fx=fxc.getContext('2d');
const view={W:1,H:1,dpr:1,q:1,inset:0,insetTo:0,tan:.37,aR:1,k:1,cam:[0,0,5],roll:0,VP:null};
function resize(){
  view.W=innerWidth;view.H=innerHeight;view.dpr=Math.min(devicePixelRatio||1,2);
  glc.width=Math.round(view.W*view.dpr*view.q);glc.height=Math.round(view.H*view.dpr*view.q);
  fxc.width=Math.round(view.W*view.dpr);fxc.height=Math.round(view.H*view.dpr);
  measureInset();
}
function measureInset(){
  const portrait=view.H>view.W;let i=0;
  if(document.body.classList.contains('sheet-open')&&innerWidth<=640&&portrait)i=$('#sheet').offsetHeight;
  else if(document.body.dataset.input==='touch'&&portrait)i=view.H-($('.cluster').getBoundingClientRect().top)+2;
  view.insetTo=clamp(i,0,view.H*.55);
}
function updateView(dt){
  view.inset=lerp(view.inset,view.insetTo,1-Math.exp(-dt*9));
  const rh=view.H-view.inset;view.k=rh/view.H;view.aR=view.W/rh;
  view.tan=Math.max(1.84,1.12/view.aR)/5;
  const f=1/view.tan,n=.15,F=30,P=new Float32Array(16);
  P[0]=f/view.aR;P[5]=f*view.k;P[9]=-(1-view.k);P[10]=(F+n)/(n-F);P[11]=-1;P[14]=2*F*n/(n-F);
  const c=Math.cos(view.roll),s=Math.sin(view.roll),C=view.cam;
  const M=new Float32Array([c,-s,0,0,s,c,0,0,0,0,1,0,-(c*C[0]+s*C[1]),s*C[0]-c*C[1],-C[2],1]);
  view.VP=m4m(P,M);
}
function project(p){const m=view.VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];
  return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*view.W,(.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5)*view.H]}
const pxPerUnit=z=>(view.H-view.inset)/(2*view.tan*(5-z));

