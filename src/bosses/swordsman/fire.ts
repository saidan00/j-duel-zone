/* ───── Fire and lightning that leave the body ─────
   The burning rim of the hat, the scarf ends, sparks, a little smoke, and in phase 2 the hair of lightning. Each is a quad that turns toward the camera around its own axis, all drawn in one call, hidden by whatever stands in front.
   Nothing is stored from frame to frame: a flame is a place, a direction and a seed, a spark is worked out from the clock. It burns evenly, because only the three tells of an attack may flash */
import {add,mul} from '../../core/math.ts';
import {LIGHT,NOISE,gl,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {FIRELIGHT} from './paint.ts';
import type {Program} from '../../target/types.ts';
export const fireP=program(`#version 300 es
in vec4 aP,aN,aC; uniform mat4 uVP; uniform vec3 uCam; out vec2 vP; flat out vec4 vC; flat out float vS; // aP: foot of the flame, half its width; aN: where its tip is from there, seed; aC: kind, strength, phase 2 (0 to 1), life (0 to 1)
void main(){ vP=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1)); vec3 d=aN.xyz,v=normalize(uCam-aP.xyz-d*.5),s=cross(d,v); s*=aP.w/max(length(s),1e-4);
  vC=aC; vS=aN.w; gl_Position=uVP*vec4(aP.xyz+s*vP.x+d*vP.y,1); }`,LIGHT+NOISE+FIRELIGHT+`
in vec2 vP; flat in vec4 vC; flat in float vS; uniform float uT;
float tri(float v){return abs(fract(v)-.5)*2.;}
float jag(float y,float s){float t=uT*9.+s*5.,i=floor(t);return mix(vn(vec2(y*7.+s*13.,i*3.7)),vn(vec2(y*7.+s*13.,i*3.7+3.7)),smoothstep(.2,.8,t-i))-.5;} // a bolt that keeps changing its path, never its brightness
void main(){ vec2 q=vP; float y=q.y,a=0.,add=.75; vec3 c=vec3(0);
  vec3 deep=mix(vec3(.80,.20,.03),vec3(.36,.22,.86),vC.z),hot=mix(vec3(.99,.42,.08),vec3(.53,.38,.98),vC.z),pale=mix(vec3(.99,.66,.30),vec3(.75,.66,.98),vC.z),core=mix(vec3(.99,.88,.66),vec3(.96,.94,.99),vC.z);
  if(vC.x<.5){ // flame
    float t=uT*1.5+vS*17.,w=vn(vec2(q.x*1.1+vS*9.,y*2.0-t*1.6))-.5,w2=vn(vec2(q.x*3.2+vS*31.,y*4.6-t*2.7))-.5;
    q.x+=w*1.15*y+w2*.45*y+.16*sin(t*1.7+y*3.4)*y;
    float r=.60*pow(sin(3.14159*pow(clamp(y*.94+.06,0.,1.),.52)),.9)*(1.-.25*y),d=(r-abs(q.x))/.60-.55*max(w2+.12,0.)*y,k=d*1.25-y*.62+.06;
    a=smoothstep(0.,.10,d)*smoothstep(0.,.10,y)*smoothstep(1.,.90,y);c=mix(deep,hot,smoothstep(-.10,.16,k));c=mix(c,pale,smoothstep(.40,.56,k));c=mix(c,core,smoothstep(.78,.95,k));add=.85;
  }else if(vC.x<1.5){ // a lock of lightning. Under the light of a scene it covers more, or a bright sky shines through and bleaches it
    float j=jag(y,vS)*.55*y,r=.56*pow(max(1.-y,0.),.75)*(.55+.45*smoothstep(0.,.22,y))*(.82+.30*tri(y*3.+vS*3.-uT*.9)),x=q.x+j,d=(r-abs(x))/.56,k=d*1.35-y*.42;
    a=smoothstep(0.,.05,d)*.88;c=mix(hot*.86,hot,smoothstep(0.,.10,d));c=mix(c,pale,smoothstep(.26,.34,k));c=mix(c,core,smoothstep(.60,.70,k));
    float b=abs(q.x+jag(y*1.3,vS+3.)*1.1*y),bolt=smoothstep(.060,.018,b)*smoothstep(1.,.80,y)*smoothstep(.02,.12,y),halo=.30*exp(-b*9.)*smoothstep(1.,.6,y);c=mix(c,core,bolt);a=max(a,max(bolt,halo));add=.50+.24*uSun.w;
  }else if(vC.x<2.5){ float l=length(vec2(q.x,y*2.-1.)),k=exp(-l*l*6.); a=k*smoothstep(1.,.7,l)*(1.-vC.w*vC.w); c=mix(hot,core,smoothstep(.55,.95,k)*(1.-vC.w)); add=.25; } // spark
  else if(vC.x<3.5){ vec2 u=vec2(q.x,y*2.-1.);float l=length(u),k=fb(u*1.6+vS*19.+vec2(0,-uT*.35)); a=smoothstep(1.,.15,l+.9*(k-.5))*sin(3.14159*vC.w)*.30; c=vec3(.20,.17,.20); if(uSun.w>0.)c=mix(c,film(.16*(uSunC*.5+uAir.rgb*1.6)+.10*vec3(1.,.185,.012)*(1.-vC.w)),uSun.w); add=1.; } // smoke
  else { float l=length(vec2(q.x,y*2.-1.)); a=exp(-l*l*3.6)*smoothstep(1.,.6,l)*.34; c=hot; add=0.; } // glow in the air around a fire
  if(uSun.w>0.&&(vC.x<2.5||vC.x>3.5))c*=mix(pow(inAir(),vec3(1./2.2)),vec3(1),smoothstep(.50,.92,lum(c))); // the scene's light lies over the thin outer flame, the core outshines it
  a*=vC.y; if(a<.004)discard; if(uGray>0.)c=mix(c,vec3(dot(c,vec3(.30,.55,.15))*.80),uGray); o=vec4(c*a,a*add); }`);
const MAX=160,F=12,data=new Float32Array(MAX*F);let n=0,vao:WebGLVertexArrayObject|null=null,buf:WebGLBuffer|null=null;
export const KIND={flame:0,lock:1,spark:2,smoke:3,glow:4};
/** One quad. at: its foot, to: from there to its tip, w: half its width, seed: 0 to 1, k: strength, two: 0 fire to 1 lightning, life: 0 to 1 for sparks and smoke */
export function burnAt(kind:number,at:number[],to:number[],w:number,seed:number,k:number,two=0,life=0){if(n>=MAX||k<=.01)return;data.set([at[0]!,at[1]!,at[2]!,w,to[0]!,to[1]!,to[2]!,seed,kind,k,two,life],n++*F)}
const STILL=[0,0,0],fr=(v:number)=>v-Math.floor(v),H=(i:number)=>fr(Math.sin(i*127.1+11.7)*43758.5453);
/** i: which spark, t: clock. Flies up from at and dies, carried along by drift; every life starts somewhere else within spread */
export function spark(i:number,t:number,at:number[],spread:number,rise:number,size:number,k:number,two=0,drift=STILL){
  const T=1.1+1.1*H(i),u=t/T+H(i+50),c=Math.floor(u),l=u-c,a=i*7.3+c*3.1,p=add(at,[(H(a)-.5)*spread*2+.10*Math.sin(l*7+a)*l,(H(a+1)-.5)*spread*.6+rise*l*(1.2-.3*l),(H(a+2)-.5)*spread*2].map((v,j)=>v+drift[j]!*l)),s=size*(1-.5*l);burnAt(KIND.spark,add(p,[0,-s,0]),[0,s*2,0],s,H(a+3),k*Math.min(1,l*8),two,l)}
export function smoke(i:number,of:number,t:number,at:number[],size:number,k:number,drift=STILL){const u=t/2.6+i/of,c=Math.floor(u),l=u-c,a=i*3.7+c*5.3,s=size*(.45+1.1*l),p=add(at,[(H(a)-.5)*.14+.16*l,.10+.75*l,-.05-.20*l+(H(a+1)-.5)*.1].map((v,j)=>v+drift[j]!*l));burnAt(KIND.smoke,add(p,[0,-s,0]),[0,s*2,0],s,H(a+2),k,0,l)}
export const glow=(at:number[],r:number,k:number,two=0)=>burnAt(KIND.glow,add(at,[0,-r,0]),mul([0,1,0],r*2),r,0,k,two);
/** Draws everything asked for since the last time */
export function burnAll(t:number){
  const P=fireP as unknown as Program;if(!n||!P.ready){n=0;return}
  if(!vao){vao=gl.createVertexArray();buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);[0,1,3].forEach((l,i)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,F*4,i*16);gl.vertexAttribDivisor(l,1)})}
  gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP!,false,view.VP as unknown as Float32Array);gl.uniform3fv(P.u.uCam!,view.cam);gl.uniform1f(P.u.uT!,t%600);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,n*F));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);n=0}
