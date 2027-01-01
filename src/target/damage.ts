/* ───────── Damage on the bag ─────────
   A map wrapped around the bag body; each spell that hits prints another mark: red = scorch, green = tearing, blue = scratches, alpha = wet (dries by itself over time).
   Marks accumulate: slashing the same spot a few times turns scratches into tears. BAG_FS reads this map to draw. When the bag explodes the fragments carry the marks, and the new bag is intact again. The hole through the bag (Thunder Spear) is done separately, see hole below.
   MARK: slash three diagonal cuts, blade horizontal cut with spreading water, burn scorch, coil three tightened rings of silk */
import {clamp,lerp,rnd} from '../core/base.ts';
import {add,cross,m3tv,m3v,mul,norm,sub} from '../core/math.ts';
import {BR,HALF,NOISE,bgVAO,gl,grid,program} from '../engine/webgl.ts';
import {project,pxPerUnit} from '../engine/view.ts';
import {bag,bagSurface as surface} from './bag.ts';
import {FX} from '../late.ts';
import type {Hit,Mark} from '../combat/events.ts';
import type {Dot,Mesh,Program} from './types.ts';
export type Marked={mark:Mark;spot:NonNullable<Hit['spot']>};
const MARK={slash:0,blade:1,burn:2,coil:3},DMG=1024;
export const hurt={on:false,dry:0,wet:0,ember:Array.from({length:4},()=>[0,0,1,0]),n:0,spot:{} as Record<string,number>}; // ember: spots still glowing [angle, height, radius, heat]; spot: how much each area has been hit
export const hurtP=program(`#version 300 es
uniform vec4 uAt; out vec2 vD; // angle, height, half width (radians), half height
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vD=c*uAt.zw; gl_Position=vec4((uAt.x+vD.x)/3.14159265,(uAt.y+vD.y)/${HALF},0,1); }`,`#version 300 es
precision highp float; in vec2 vD; out vec4 o; uniform highp int uK; uniform vec4 uS; // random seed, radius, strength, left or right hand
${NOISE}
void main(){
  vec4 m=vec4(0); vec2 p=vec2(vD.x*${BR},vD.y),q=p/uS.y; float l=length(q),R=uS.y;
  if(uK==4){ o=vec4(0,0,0,uS.x); return; } // drying
  if(uK==0){ // same formula as the three cuts in WV_FS, so the marks sit exactly where the wind blade passed
    for(int i=0;i<3;i++){ float fi=float(i),a=uS.x+fi*1.13; vec2 v=vec2(cos(a),sin(a)); float s=dot(q,v)/1.05,b=(dot(q,vec2(-v.y,v.x))-.16*(s*s-.35)-.10*(fi-1.))*R; if(abs(s)>1.)continue;
      b+=.010*(vn(vec2(s*16.,uS.x+fi*5.))-.5); float w=.017*(1.-s*s)*(.55+.9*vn(vec2(s*9.+fi*7.,uS.x)))+.001;
      m.g+=.50*(1.-smoothstep(w*.5,w,abs(b))); m.b=max(m.b,.95*(1.-smoothstep(w,w+.006,abs(b)))); float h=abs(abs(b)-w*2.6-.006); m.b=max(m.b,.55*(1.-smoothstep(.001,.0035,h))*step(.45,vn(vec2(s*22.,fi*9.+uS.x)))*(1.-s*s)); }
  }else if(uK==1){
    float s=q.x/1.15,b=p.y+R*(.20*q.x*q.x-.05)-uS.w*.20*p.x+.012*(vn(vec2(q.x*9.,uS.x))-.5),t=max(1.-s*s,0.),w=.015*t*(.5+vn(vec2(q.x*7.,uS.x+4.)))+.001;
    if(abs(s)<1.){ m.g=.46*(1.-smoothstep(w*.5,w,abs(b))); m.b=.85*(1.-smoothstep(w,w+.006,abs(b))); for(int i=1;i<4;i++){ float fi=float(i); m.b=max(m.b,.42*t*(1.-smoothstep(.001,.0035,abs(b+.020*fi)))*step(.42,vn(vec2(q.x*13.,fi*5.+uS.x)))); } }
    float c=vn(vec2(p.x*34.,uS.x)),d=c*c*1.5; m.a=max(1.-smoothstep(.55,.85,length(q*vec2(.80,1.5))+.5*(fb(q*3.+uS.x)-.5)),(1.-smoothstep(.0,.10,-q.y-d))*step(q.y,.05)*smoothstep(.35,.60,c)*(1.-smoothstep(.65,.90,abs(q.x)))); // spreads and runs in streams
  }else if(uK==2){
    float n=fb(q*2.6+uS.x*3.),k=fb(q*8.+uS.x),e=l*(.72+.75*n)+.18*(k-.5); m.r=.62*(1.-smoothstep(.34,.92,e)); m.g=.46*(1.-smoothstep(.12,.30,e+.10*(k-.5)));
    vec2 g=q*9.,j=floor(g); float z=h2(j+uS.x); m.r=max(m.r,.45*step(.80,z)*(1.-smoothstep(.10,.26*fract(z*37.)+.12,length(fract(g)-.5)))*(1.-smoothstep(.9,1.35,l))); // sparks splattered around
  }else{
    for(int i=0;i<3;i++){ float r=float(i),b=vD.y-(r-1.)*.21-.07*sin(vD.x*1.6+r*2.),n=vn(vec2(vD.x*11.,r*7.+uS.x)),f=1.-smoothstep(1.25,1.5,abs(vD.x)),w=.0085*(.6+.8*n);
      m.b=max(m.b,.80*f*(1.-smoothstep(w,w+.005,abs(b)))); m.g+=.55*f*smoothstep(.34,.56,n)*(1.-smoothstep(w*.5,w,abs(b))); float x=vn(vec2(vD.x*70.,r*3.+uS.x)); m.b=max(m.b,.38*f*step(.62,x)*(1.-smoothstep(.0,.020*x,abs(b)-w))); }
  }
  o=m*vec4(uS.z,uS.z,min(uS.z,1.),1.);
}`);
const hurtTex=gl.createTexture(),hurtFb=gl.createFramebuffer();
gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,hurtTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,DMG,DMG);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
gl.bindFramebuffer(gl.FRAMEBUFFER,hurtFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,hurtTex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
function hurtDraw(k:number,at:number[],s:[number,number,number,number]){
  gl.bindFramebuffer(gl.FRAMEBUFFER,hurtFb);gl.viewport(0,0,DMG,DMG);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(hurtP.p);gl.bindVertexArray(bgVAO);
  const u=(hurtP as unknown as Program).u;gl.uniform1i(u.uK,k);gl.uniform4f(u.uS,...s);
  for(const o of Math.abs(at[0])+at[2]>Math.PI?[0,-Math.sign(at[0])*2*Math.PI]:[0]){gl.uniform4f(u.uAt,at[0]+o,at[1],at[2],at[3]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)} // a mark straddling the edge of the map is printed on both sides
  gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
export function hurtBag(mark:keyof typeof MARK,ang:number,y:number,seed:number,r:number,power:number,s:number){ // print a mark where the hit just landed; the bag's twist must be subtracted from the angle
  let a=ang-bag.tw;a-=Math.round(a/2/Math.PI)*2*Math.PI;const k=MARK[mark];hurt.on=true;
  hurtDraw(k,k===3?[a,y,1.5,.36]:[a,y,r*1.4/BR,r*1.4],[seed,r,clamp(power,.45,1.3),s]);
  if(k===1)hurt.wet=9;if(k===2)hurt.ember[hurt.n++%4]=[a,y,r*.75,1];
  const id=Math.round(a*2)+','+Math.round(y*3),n=hurt.spot[id]=(hurt.spot[id]||0)+power;if(n>2.2)hurtSand(surface(ang,y),Math.min(10,2+n|0)); // an already torn spot spills sand
}
function hurtSand(w:number[],n:number){ // sand: sand grains have no ink outline
  const at=project(w),u=pxPerUnit(BR);for(let i=0;i<n;i++)(FX as Dot[]).push({k:'dot',sand:true,x:at[0]+rnd(-.12,.12)*u,y:at[1]+rnd(-.10,.10)*u,vx:rnd(-.7,.7)*u,vy:rnd(-.5,.2)*u,r:u*rnd(.010,.022),t:0,life:rnd(.35,.65),fill:['#e9c587','#cf9f5c','#f6dfae'][i%3]})}
/* Hole punched through from front to back, you can see through it. The bag shader cuts out what lies inside the hole; hole.mesh is the hole wall. Bag coordinates, so the hole swings with the bag */
export const hole={r:0,p:[0,0,0],d:[0,0,-1],glow:0,leak:0,tick:0,mesh:null as Mesh|null}; // glow: electricity still glowing around the hole mouth; leak: how many more seconds sand flows
const holeR=(a:number)=>1+.10*Math.sin(a*3+1)+.07*Math.sin(a*7+2.6)+.045*Math.sin(a*13+.4);
export function punchHole(ang:number,y:number,r:number,dir:ArrayLike<number>){ // dir: stab direction in the world
  const p=m3tv(bag.M,sub(surface(ang,y),bag.pos)),d=norm(m3tv(bag.M,dir)),X=norm(cross([0,1,0],d)),Y=cross(d,X),A=d[0]*d[0]+d[2]*d[2];if(hole.mesh)gl.deleteVertexArray(hole.mesh.vao);
  hole.mesh=grid(64,8,(u:number,v:number)=>{const a=u*2*Math.PI,n=add(mul(X,Math.cos(a)),mul(Y,Math.sin(a))),o=add(p,mul(n,r*1.015*holeR(a))),B=o[0]*d[0]+o[2]*d[2],D=Math.sqrt(Math.max(0,B*B-A*(o[0]*o[0]+o[2]*o[2]-BR*BR)));
    return[add(o,mul(d,(-B+lerp(-D,D,v))/A)),mul(n,-1)]}); // each vertical line of the hole wall runs from the bag's front face to its back face
  Object.assign(hole,{r,p,d,glow:1.4,leak:0,tick:0});
}
function stepHole(dt:number){ // electricity cools down, sand pours from the lower edge
  if(!hole.r)return;hole.glow*=Math.exp(-dt/.8);if(hole.leak<=0)return;hole.leak-=dt;hole.tick-=dt;
  while(hole.tick<0){hole.tick+=.006;const a=project(add(bag.pos,m3v(bag.M,add(hole.p,[rnd(-.5,.5)*hole.r,-hole.r*rnd(.78,.95),0])))),u=pxPerUnit(BR),k=Math.min(1,hole.leak);if(Math.random()<.35+.65*k)(FX as Dot[]).push({k:'dot',sand:true,x:a[0],y:a[1],vx:rnd(-.10,.10)*u,vy:rnd(0,.30)*u,r:u*rnd(.009,.018),t:0,life:rnd(.45,.75),fill:['#e9c587','#cf9f5c','#f6dfae'][Math.random()*3|0]})}
}
export function hurtClear(){hole.r=0;hurt.on=false;hurt.wet=0;hurt.spot={};for(const e of hurt.ember)e[3]=0;gl.bindFramebuffer(gl.FRAMEBUFFER,hurtFb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
export function stepHurt(dt:number){
  stepHole(dt);if(!hurt.on)return;for(const e of hurt.ember)e[3]*=Math.exp(-dt/1.5);
  if(hurt.wet>0&&(hurt.dry+=dt)>.1){hurt.dry=0;hurt.wet-=.1;gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);hurtDraw(4,[0,0,Math.PI,HALF],[3/255,1,1,0]);gl.blendEquation(gl.FUNC_ADD)}
}


export const scar=({mark:m,spot:s}:Marked)=>m.kind==='hole'?punchHole(s.ang,s.y,m.r,m.dir!):hurtBag(m.kind,m.ang??s.ang,s.y,m.seed!,m.r,m.power!,m.side!);
export function wound({glow,leak}:{glow?:number;leak?:number}){if(glow!=null)hole.glow=glow;if(leak!=null)hole.leak=leak}
