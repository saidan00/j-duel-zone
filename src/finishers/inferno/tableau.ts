/* ───── Infernal Arrow, the anime cutscene right before releasing the string: seen from the side, a silhouette drawing a bow of fire ─────
   Modeled on the cutscene of Punch Seriously (src/finishers/punch/punch.ts): a panel with torn edges drawn over the main scene. The figure is a 3D mesh built from a distance function, filled black with only a rim light on the fire side;
   the file must come after -stage (it uses IA_HEAT at load time); the arrow and fire string reuse the same two shaders as the main scene. The figure faces -x, the left arm (nearer the viewer) stretched straight, the right hand drawing the string back to beside the chin */
// @ts-nocheck
import {REDUCED,clamp,lerp} from '../../core/base.ts';
import {later} from '../../engine/bake.ts';
import {add,cross,dot,len,m4m,mat,mix3,mul,norm,sub} from '../../core/math.ts';
import {BG_VS,NOISE,draw,gl,glc,keptMesh,program} from '../../engine/webgl.ts';
import {handAt} from '../../stances/barehand.ts';
import {ease,fin,overlay} from '../finisher.ts';
import {osHash} from '../orbital/hash.bake.ts';
import {IA} from './sound.ts';
import {IA_HEAT,iaArrowP,iaRopeP} from './stage.ts';
import {IA_GN,IA_PIN,IA_TIP,iaMesh} from './inferno.ts';
const IA_CUT_LIB=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uBand; uniform float uT,uD; // uBand: center and half height of the panel (pixels); uT: seconds since the cut; uD: how long the scene lasts
${NOISE}
${IA_HEAT}
float sdOf(){return floor(uT*15.)*3.17+1.;}
vec2 bandP(){return (gl_FragCoord.xy-vec2(uRes.x*.5,uBand.x))/(uBand.y*2.);}
float opening(){return 1.-pow(1.-clamp(uT/.13,0.,1.),3.);}
float band(vec2 p){return abs(p.y-p.x*.055)-(.5*opening()+(vn(vec2(p.x*38.,sdOf()))-.5)*.020);} // <0 is inside the panel
`;
const IA_CUT_FS=IA_CUT_LIB+`
uniform highp int uPass; uniform vec4 uF,uH; uniform vec2 uE; uniform vec2 uX; uniform float uW; // uF: fire root then the sharp point; uH: the figure's head and the center of the fire halo, halo radius (all in units of frame size); uE: middle of the face; uX: direction toward the back of the head, as long as one unit of the figure; uW: white flash
float rays(vec2 q,float n,float r0,float l,float sd){ float a=(atan(q.y,q.x)/6.2831853+.5)*n,k=floor(a),f=abs(fract(a)-.5)*2.; return smoothstep(-.02,.02,length(q)-r0+l*h1(k+sd)*(1.-f)); } // ink spikes stabbing toward the center
void main(){
  vec2 p=bandP(); float sd=sdOf(),e=band(p),t=floor(uT*24.)/24.;
  if(uPass==0){ if(e>.004){o=vec4(0);return;}
    vec2 d=normalize(uF.zw-uF.xy),n=vec2(-d.y,d.x),q=p-uF.xy; float x=dot(q,d),y=dot(q,n),l=length(p-uH.xy);
    float f1=fb(vec2(x*1.7+t*3.4,y*4.6)+vec2(0.,fb(vec2(x*2.+t*2.,y*3.))*1.3)),f2=fb(vec2(x*4.2+t*7.,y*11.)+f1*2.);
    float I=.10+.10*exp(-2.1*abs(y))+.12*exp(-2.4*length(q))+(f1-.5)*.46+(f2-.5)*.20;
    float sun=smoothstep(.012,-.012,l-uH.z-(vn(vec2(atan(p.y-uH.y,p.x-uH.x)*5.,t*4.))-.5)*.07-.05*max(0.,p.y-uH.y)*f2); I=mix(I,.60+.22*(f1-.5)+.16*smoothstep(uH.z,0.,l),sun*.94); I+=.22*exp(-5.*abs(l-uH.z))*(1.-sun); // fire halo behind the back, so the silhouette stands out clearly
    vec3 c=burn(mix(I,floor(I*7.+.5)/7.,.72)); // posterize into color steps like a painting
    float r=floor(y*64.),h=h1(r+3.),lx=fract(h1(r+9.)-t*(1.6+2.2*h))*3.6-1.8; float ln=step(.72,h1(r+17.))*smoothstep(.75,.0,abs(x-lx))*smoothstep(.5,.22,abs(fract(y*64.)-.5)); c=mix(c,burn(1.05),ln*.55*smoothstep(.10,.30,abs(y))); // wind strokes blowing backward
    c*=mix(.05,1.,1.-.9*rays((p-mix(uF.xy,uH.xy,.45))*vec2(.50,1.),120.,.80,.42,sd)); // ink spikes around the rim
    o=vec4(c,1.); return; }
  vec3 c=vec3(0); float a=0.,sc=uRes.x/(uBand.y*2.);
  for(int i=0;i<15;i++){ float k=float(i),b=.55+.5*h1(k),x=uT/b+h1(k+40.)*5.,j=floor(x),g=x-j,s=(.007+.016*h1(k*3.+j))*(1.-g*.6); vec2 v=uF.xy+vec2((h1(k+j*7.)-.60)*.44+g*(.10+.34*h1(k+j*3.)),.05+h1(k*5.+j)*.20+g*(.14+.26*h1(k+j))),w=p-v; float an=.5+g*2.+k; w=mat2(cos(an*.4),sin(an*.4),-sin(an*.4),cos(an*.4))*w; float m=abs(w.x)/2.1+abs(w.y)-s,q=smoothstep(.0025,-.0025,m)*step(.02,g)*smoothstep(1.,.75,g); c=mix(c,burn(m<-s*.45?1.12:.62),q); a=max(a,q); } // diamond-shaped bits of flame breaking off the fire mass
  { float n=smoothstep(.40,.52,length(p-uE-uX*.22)/max(length(uX),.001)); a*=n; c*=n; } // embers crossing the face go out, so the face stays pure black
  float ins=smoothstep(.003,-.003,e),on=step(uT,uD); c*=ins*on; a*=ins*on; float edge=smoothstep(.013,.007,abs(e-.004))*on,out_=(1.-ins)*on*(.30+.70*opening());
  c=mix(c,vec3(.012,.004,.004),out_*(1.-a)); a=max(a,out_); c=mix(c,vec3(1.,.95,.86),edge); a=max(a,edge); c=mix(c,vec3(1.,.96,.88),uW); a=max(a,uW); o=vec4(c*(a>0.?1.:0.),a);
}`;
const IA_FIG_VS=`#version 300 es
precision highp float; in vec3 aP,aN; in float aA; uniform mat4 uVP,uM; uniform float uT,uWind; out vec3 vN,vW,vL; out float vA;
void main(){ vec3 p=aP; float k=uWind*smoothstep(.16,.75,p.x)*smoothstep(.25,.45,p.y); p.y+=k*.075*sin(p.x*7.-uT*17.); p.z+=k*.05*sin(p.x*5.-uT*13.+2.); vec4 w=uM*vec4(p,1.); vL=aP; vW=w.xyz; vN=mat3(uM)*aN; vA=aA; gl_Position=uVP*w; }`; // hair streaming in the wind
const IA_FIG_FS=IA_CUT_LIB+`
in vec3 vN,vW,vL; in float vA; uniform vec3 uEye,uFire; // uFire: flame on the left hand
void main(){
  if(band(bandP())>-.002)discard; float sd=sdOf(); vec3 n=normalize(vN),v=normalize(uEye-vW),L=uFire-vW; float d=length(L),nv=max(dot(n,v),0.),nl=dot(n,L/d),h=vn(vec2(vW.x*26.+sd,vW.y*26.));
  float rim=smoothstep(.50,.30,nv+(h-.5)*.16)*smoothstep(-.05,.40,nl),lit=smoothstep(.62,.80,nl+(h-.5)*.20)*smoothstep(1.7,.5,d),back=smoothstep(.26,.12,nv+(h-.5)*.10);
  float I=max(rim*(1.12-.30*d),max(lit*(.80-.35*d),back*.30))*smoothstep(.15,.6,vA); vec3 c=vec3(.016,.006,.010)+burn(I)*step(.10,I);
  o=vec4(c,1.);
}`;
export const iaCutP=program(BG_VS,IA_CUT_FS),iaFigP=program(IA_FIG_VS,IA_FIG_FS);

export const IA_FIG={head:null,torso:null,up:null,lo:null},iaFig=k=>IA_FIG[k]||(IA_FIG[k]=keptMesh('archer',[k]));
for(const k of['head','torso','up','lo'])later('inferno',()=>{iaFig(k)},2);

const IA_SH=[[-.02,-.13,.44],[.29,-.12,-.40]],IA_HS=1.18; // left shoulder, right shoulder; hands slightly larger than real so the finger shapes read clearly
function iaCutPose(q){ // q: seconds since the cut. Returns the two arms, the hands, the camera and the two ends of the arrow
  const D=IA.HUSH-IA.CUT,pull=1-Math.pow(1-clamp(q/(D*.50),0,1),2.6),W=glc.width,H=glc.height,tall=clamp((1.55-W/H)/.8,0,1),sh=REDUCED?0:.004+.012*pull,j=k=>(osHash(Math.floor(q*24)*3.1+k)-.5)*sh;
  const hand=(w,f,u,s,H0)=>{f=norm(f);u=norm(sub(u,mul(f,dot(u,f))));const x=mul(cross(u,f),s),k=IA_HS,M=mat(mul(x,k),mul(u,k),mul(f,k),w);const o=sub(w,sub(handAt(M,H0.w0),w));for(let i=0;i<3;i++)M[12+i]=o[i];return M}; // w: wrist position
  const wl=add(IA_SH[0],[-1.56+j(1),.09+j(2),.05]),wr=add(mix3([-.92,.035,.065],[.11,.205,-.31],pull),[j(3),j(4),0]);
  const ML=hand(wl,[-1,.02,.02],[.0,-.30,-.95],-1,iaMesh(0)),MR=hand(wr,[-1,-.10,.20],[.10,-.10,-.97],1,iaMesh(IA_GN+1));
  const ik=(a,b,l1,l2,pole)=>{const d=sub(b,a),l=Math.min(len(d),(l1+l2)*.995),n=norm(d),c=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-c*c)),p=norm(sub(pole,mul(n,dot(pole,n))));return add(a,add(mul(n,c),mul(p,h)))};
  const el=ik(IA_SH[0],wl,.815,.752,[0,-1,.3]),er=mix3([-.10,-.17,-.45],[.80,-.13,-.42],pull); // the right elbow reaches out behind the back, low, level with the shoulder: place it right where it needs to be seen, the part hidden by the body stretches to fit
  const base=add(handAt(ML,IA_TIP),[.02,0,0]),L=lerp(.9,lerp(1.80,1.45,tall),pull)*(1+.05*Math.sin(q*40)),tip=add(base,[-L,-.02,.02]),grip=handAt(MR,IA_PIN);
  const e=ease(q,0,D),yaw=lerp(.62,.24,1-Math.pow(1-e,2))+tall*.22,dist=lerp(3.0,3.55,1-Math.pow(1-e,2.2))*lerp(1,1.42,tall),pit=-.13,C=[lerp(-1.05,-1.30,e)-tall*.22,-.02-.10*tall,.1],roll=lerp(-.05,.02,e)-.42*tall;
  const Z=norm([-Math.sin(yaw),pit,Math.cos(yaw)]),X0=norm(cross([0,1,0],Z)),Y0=cross(Z,X0),cr=Math.cos(roll),sr=Math.sin(roll),X=add(mul(X0,cr),mul(Y0,sr)),Y=sub(mul(Y0,cr),mul(X0,sr)),eye=add(C,mul(Z,dist));
  const bh=2*Math.min(H*.37,W*.56),cy=H*.52,tan=.40,n=.1,f=12,P=new Float32Array(16);P[0]=bh/W/tan;P[5]=bh/H/tan;P[9]=-(2*.52-1);P[10]=(f+n)/(n-f);P[11]=-1;P[14]=2*f*n/(n-f);
  const VP=m4m(P,new Float32Array([X[0],Y[0],Z[0],0,X[1],Y[1],Z[1],0,X[2],Y[2],Z[2],0,-dot(X,eye),-dot(Y,eye),-dot(Z,eye),1])),px=p=>{const w=-dot(Z,sub(p,eye)),k=bh/2/tan/w;return[W/2+dot(X,sub(p,eye))*k,cy+dot(Y,sub(p,eye))*k,k]};
  return{D,pull,VP,px,eye,bh,cy,ML,MR,arms:[[IA_SH[0],el,wl],[IA_SH[1],er,wr]],base,tip,grip};
}
export function iaTableau(){ // drawn on top, from the cut until it returns; the white flash lingers a little after that
  const q=IA.dry?.7:fin.t-IA.CUT,D=IA.HUSH-IA.CUT;if(q<0||q>D+.16)return;const u=iaCutP.u,on=q<D,k=REDUCED?.35:1,wh=k*Math.max(on?Math.exp(-q*22):0,on?ease(q,D-.09,D):1-ease(q,D,D+.16));
  const S=iaCutPose(Math.min(q,D)),b=S.px(S.base),t=S.px(S.tip),h=S.px([.05,.40,-.3]),ey=S.px([-.222,.487,.095]),e0=S.px([0,.5,.1]),e1=S.px([.2,.5,.1]),W=glc.width,r=p=>[(p[0]-W/2)/S.bh,(p[1]-S.cy)/S.bh];
  const g=S.px(S.grip),gb=Math.hypot(b[0]-g[0],b[1]-g[1])||1,bt=Math.hypot(t[0]-b[0],t[1]-b[1]);t[0]=b[0]+(b[0]-g[0])/gb*bt;t[1]=b[1]+(b[1]-g[1])/gb*bt; // the arrow extends exactly along the fire string: right hand, left fingertips and the sharp point are collinear on screen
  const flat=p=>overlay(()=>{gl.useProgram(iaCutP.p);gl.uniform1i(u.uPass,p);gl.uniform2f(u.uRes,W,glc.height);gl.uniform2f(u.uBand,S.cy,S.bh/2);gl.uniform1f(u.uT,q);gl.uniform1f(u.uD,D);gl.uniform1f(u.uW,wh);gl.uniform2f(u.uE,...r(ey));gl.uniform2f(u.uX,(e1[0]-e0[0])*5/S.bh,(e1[1]-e0[1])*5/S.bh);gl.uniform4f(u.uF,...r(b),...r(t));gl.uniform4f(u.uH,...r(h),.62*h[2]/S.bh,0)});
  if(on){flat(0);
    const T=fin.t,fl=1+.07*Math.sin(T*37);
    gl.enable(gl.SCISSOR_TEST);gl.scissor(0,Math.max(0,S.cy-S.bh*.56|0),W,Math.ceil(S.bh*1.12));
    overlay(()=>{const v=iaRopeP.u;gl.useProgram(iaRopeP.p);gl.uniform1i(v.uN,4);gl.uniform3f(v.uA,g[0],g[1],.052*g[2]*fl);gl.uniform3f(v.uB,b[0],b[1],.060*b[2]*fl);gl.uniform1f(v.uCel,1);gl.uniform4f(v.uS,1.15,T,1,S.bh*1.1)});
    overlay(()=>{const v=iaArrowP.u;gl.useProgram(iaArrowP.p);gl.uniform1i(v.uN,4);gl.uniform3f(v.uA,b[0],b[1],Math.min(.40*b[2],Math.hypot(t[0]-b[0],t[1]-b[1])*.5));gl.uniform3f(v.uB,t[0],t[1],1);gl.uniform1f(v.uCel,1);gl.uniform4f(v.uS,1.1,T,1,(1-S.pull)*.5)});gl.disable(gl.SCISSOR_TEST);
    const c=iaFigP.u,I=mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]),part=(m,M)=>{gl.uniformMatrix4fv(c.uM,false,M);draw(m)},bone=(a,z,l)=>{const v=sub(z,a),d=norm(v),x=norm(cross([0,1,.02],d));return mat(x,cross(d,x),mul(v,1/l),a)};
    gl.useProgram(iaFigP.p);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(c.uVP,false,S.VP);gl.uniform3fv(c.uEye,S.eye);gl.uniform3fv(c.uFire,add(S.base,[-.25,.05,.10]));gl.uniform2f(c.uRes,W,glc.height);gl.uniform2f(c.uBand,S.cy,S.bh/2);gl.uniform1f(c.uT,q);
    gl.uniform1f(c.uWind,1);part(iaFig('head'),I);gl.uniform1f(c.uWind,0);part(iaFig('torso'),I);for(const[a,e,w]of S.arms){part(iaFig('up'),bone(a,e,.84));part(iaFig('lo'),bone(e,w,.76))}part(iaMesh(0).mesh,S.ML);part(iaMesh(IA_GN+1).mesh,S.MR)}
  flat(1);
}
