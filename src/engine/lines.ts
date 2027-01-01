/* ── Light streaks: each particle, each lightning segment, each wind segment is a stroke tapering from tail to head, thousands drawn in one pass. The tail is where the particle just was, so motion blur comes for free ── */
// @ts-nocheck
import {gl,glc,program} from './webgl.ts';
import {spPx,view} from './view.ts';
export const osLineP=program(`#version 300 es
in vec4 aP,aN,aC; uniform vec2 uRes; out vec2 vL; out vec4 vC,vW; out float vS; // color and intensity; half width at tail, at head, white core (negative is opaque dust), softness; tail and head in pixels
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1),d=aC.zw-aC.xy; float L=length(d),m=max(aN.x,aN.y)*(1.2+1.6*aN.w)+1.5; d=L>.01?d/L:vec2(1,0); vL=vec2(mix(-m,L+m,c.x),mix(-m,m,c.y)); vC=aP; vW=vec4(L,aN.xyz); vS=aN.w; gl_Position=vec4((aC.xy+d*vL.x+vec2(-d.y,d.x)*vL.y)/uRes*2.-1.,0,1); }`,`#version 300 es
precision highp float; in vec2 vL; in vec4 vC,vW; in float vS; out vec4 o;
void main(){ float k=vW.x>.5?clamp(vL.x/vW.x,0.,1.):1.,r=mix(vW.y,vW.z,k)+.4,e=length(vec2(vL.x-k*vW.x,vL.y))/r,a=mix(1.-smoothstep(.72,1.12,e),exp(-e*e*1.5),vS)*vC.a*mix(clamp(vW.y/max(vW.z,.01),.10,1.),1.,k); vec3 c=mix(vC.rgb,vec3(1.),max(vW.w,0.)*(1.-smoothstep(.20,.70,e))); o=vec4(c*a,a*(vW.w<0.?1.:.55)); }`);
const OSL={N:3200,n:0,d:null,vao:gl.createVertexArray(),buf:gl.createBuffer()};OSL.d=new Float32Array(OSL.N*12);
gl.bindVertexArray(OSL.vao);gl.bindBuffer(gl.ARRAY_BUFFER,OSL.buf);gl.bufferData(gl.ARRAY_BUFFER,OSL.d.byteLength,gl.DYNAMIC_DRAW);[0,1,3].forEach((l,i)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(l,1)});gl.bindVertexArray(null);
export const osSeg=(a,b,w0,w1,c,al,core=0,soft=0)=>{ // a, b: two points already converted to pixels (spPx); w0, w1: half width in scene units
  if(OSL.n>=OSL.N||al<=.004)return;const i=OSL.n++*12,d=OSL.d;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=al;d[i+4]=w0*a[2];d[i+5]=w1*b[2];d[i+6]=core;d[i+7]=soft;d[i+8]=a[0];d[i+9]=a[1];d[i+10]=b[0];d[i+11]=b[1]};
export function osLines(fn){
  OSL.n=0;fn();if(!OSL.n)return;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(osLineP.p);gl.uniform2f(osLineP.u.uRes,glc.width,glc.height);gl.bindVertexArray(OSL.vao);gl.bindBuffer(gl.ARRAY_BUFFER,OSL.buf);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,OSL.d.subarray(0,OSL.n*12));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,OSL.n);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}
export const OC={blu:[.05,.40,1],cya:[.22,.80,1],ice:[.78,.95,1],air:[.74,.84,1],dust:[.66,.55,.39],smoke:[.30,.36,.62]};
export const osThrow=(o,i,q,v,drag,grav,near=.30)=>{const at=x=>{const u=(1-Math.exp(-drag*x))/drag;return[o[0]+v[0]*u,o[1]+v[1]*u-grav*x*x,o[2]+v[2]*u]},b=at(q),a=at(Math.max(0,q-i));return b[2]>view.cam[2]-near||a[2]>view.cam[2]-near?null:[spPx(a),spPx(b)]}; // a thrown particle with drag; i: tail length in seconds
