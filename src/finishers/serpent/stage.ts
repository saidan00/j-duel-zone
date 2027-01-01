/* ───── Aqua Serpent, lake and water part: a stormy night lake with the moon behind clouds, liquid (spouts, drops, foam), the exploding water mass, and the layer of water splashed onto the eye ─────
   Shares the noise image SKY.tex and the n3() view with Orbital Energy Sphere. The lake surface is at y = -AQ_G. Units are scene units */
// @ts-nocheck
import {handheld} from '../../ui/device.ts';
import {clamp,lerp} from '../../core/base.ts';
import {dot,sub} from '../../core/math.ts';
import {BG_VS,bgVAO,gl,glc,program} from '../../engine/webgl.ts';
import {spPx,view} from '../../engine/view.ts';
import {fin} from '../finisher.ts';
import {OS_N3,osFrameSize,osGrab} from '../shared/targets.ts';
import {AQ_COL,AQ_G,AQ_MOON} from './dragon.ts';
import {AQ} from './timing.bake.ts';
const AQ_LAKE=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uK,uE,uB,uRp[4],uDg[10],uSh; uniform vec3 uO; uniform mat3 uAx; uniform sampler2D uN;
// uV: horizontal, vertical view angle, frame offset; uK: time, energy 0..1, rain falling back into the lake, remaining; uE: where the dragon rises (x, z), underwater light, foam; uB: bag (center, still there or gone)
// uRp: ripple rings on the lake (x, z, radius, height); uDg: a few points on the dragon body (center, radius) to cast shadows on the water; uSh: scene reveal center (pixels), how much has appeared, lightning flash
${OS_N3}
${AQ_COL}
const float G=${AQ_G.toFixed(2)}; const vec3 M=vec3(${AQ_MOON.map(v=>v.toFixed(4))});
float fb3(vec3 p){return n3(p)*.54+n3(p*2.13+3.7)*.29+n3(p*4.41+9.1)*.17;}
vec3 sky(vec3 d,float full){
  float h=max(d.y,0.),m=length(d-M),g=exp(-m*3.0),g2=exp(-m*9.),P=uK.y; vec3 c=mix(vec3(.040,.120,.180),vec3(.006,.018,.046),smoothstep(0.,.42,h))+vec3(.12,.34,.44)*g*.75;
  vec2 q=d.xz/(h+.16)*vec2(1.,1.); vec2 e=q-vec2(.25,-3.4); float r=length(e),a=(1.6*P+.10*uK.x*(.3+P))*exp(-r*.34); float ca=cos(a),sa=sin(a); q=vec2(ca*e.x-sa*e.y,sa*e.x+ca*e.y); // clouds are pulled into a vortex above the bag, the more energy the more swirl
  float n=fb3(vec3(q*.62,uK.x*.05)),n2=full>.5?fb3(vec3(q*1.7+n*1.4,uK.x*.08+4.)):n; float cl=smoothstep(.34,.72,n*.68+n2*.36),ed=smoothstep(.30,.50,n*.6+n2*.4)*(1.-smoothstep(.50,.70,n*.6+n2*.4));
  c=mix(c,vec3(.010,.026,.048)+vec3(.10,.24,.31)*g*(1.-cl*.6),cl*.88); c+=vec3(.42,.72,.80)*ed*(g*.55+g2*1.2); c+=vec3(.80,.95,.98)*exp(-m*26.)*(1.-cl)*1.2+vec3(.55,.80,.88)*g2*.35;
  return c+vec3(.10,.22,.30)*uSh.w*(1.-cl*.5)*(.4+g*2.);
}
float ridge(float x,float s){return n3(vec3(x*2.1+s,s,0.))*.58+n3(vec3(x*5.3+s,s,2.))*.28+n3(vec3(x*13.+s,s,5.))*.14;}
vec3 back(vec3 d){ // sky, then far and near mountains sunk in mist
  float x=d.x/max(-d.z,.2),y=d.y/max(-d.z,.2),mist=exp(-max(y,0.)*26.),g=exp(-abs(x-.16)*2.2),ka=0.,kb=0.,sa=smoothstep(.0,.5,abs(x-.12)+.10),sb=smoothstep(.10,.62,abs(x-.08)); // ka, kb: how much the far and near mountains cover
  if(y<.1825&&y>.0275)ka=smoothstep(.0025,-.0025,y-(.030+.150*ridge(x,3.)*sa)); else if(y<=.0275)ka=1.; // far mountain height .030 to .180: below that it is certainly covered, above it certainly not, so no noise lookup is needed
  if(y<-.0035+.130*sb)kb=smoothstep(.0025,-.0025,y-(-.006+.130*ridge(x*1.3,9.)*sb));
  vec3 c=vec3(0); if(ka<1.&&kb<1.)c=sky(d,1.); // if the mountain covers it completely there is no need to compute the sky (the whole horizon mist band on the water is the same)
  c=mix(c,mix(vec3(.020,.055,.080),vec3(.075,.180,.220),mist*.8)*(.7+g),ka); c=mix(c,mix(vec3(.007,.022,.036),vec3(.050,.130,.165),mist),kb);
  return c+vec3(.10,.24,.29)*mist*(.22+.7*g);
}
float wave(vec2 p,float t,float k3){ float s=t*(.7+.6*uK.y); return n3(vec3(p*.75+vec2(.2,.5)*s,s*.35))*.62+n3(vec3(p*1.9-vec2(.5,-.3)*s,s*.6))*.26+(k3>0.?mix(.5,n3(vec3(p*4.6+vec2(.8,.6)*s,s)),k3):.5)*.10; } // k3: how much of the smallest ripples remains; far away they are smaller than a pixel, so replace them with the average
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 d=normalize(uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.)); vec3 c;
  float al=1.,dk=0.; if(uSh.z<.999){ vec2 v=(gl_FragCoord.xy-uSh.xy)/min(uRes.y,uRes.x*1.5); float n=n3(vec3(v*3.1,uK.x*.4))*.6+n3(vec3(v*7.7+5.,uK.x*.6))*.4,k=clamp((uSh.z*1.9-.62*length(v)-.55*(n-.4))/.85,0.,1.); al=k*k*(3.-2.*k); dk=.72*smoothstep(0.,.5,uSh.z); // the lake scene spreads out from where the hands are, following the energy
    if(al<=0.){o=vec4(dk*vec3(.030,.060,.100),dk)*uK.w;return;} } // where the lake has not spread yet: just a dark screen, no need to compute the scene
  if(d.y>-.0012)c=back(vec3(d.x,max(d.y,0.),d.z)); else{
    float t=(uO.y+G)/-d.y; vec3 p=uO+d*t; float T=uK.x,P=uK.y,far=1./(1.+t*t*.010),e=.03+.010*t; vec2 w=p.xz; float k3=1.-smoothstep(18.,30.,t),am=(.30+.62*P)*far,h=wave(w,T,k3); vec2 gr=vec2(wave(w+vec2(e,0.),T,k3)-h,wave(w+vec2(0.,e),T,k3)-h)/e*am; float foam=smoothstep(.62,.74,h+.16*P)*.10*P*far;
    float fn=-1.; for(int i=0;i<4;i++){ vec4 r=uRp[i]; if(r.w<=0.)continue; vec2 q=w-r.xy; float l=length(q),x=l-r.z,k=exp(-x*x*(x>0.?3.2:.55)); k=max(k-.003,0.); if(k<=0.)continue; if(fn<0.)fn=n3(vec3(w*3.1,T*1.5)); gr+=q/max(l,.05)*r.w*k*cos(x*4.6)*2.2; foam+=r.w*k*smoothstep(.40,.72,fn+.25*cos(x*4.6))*1.1; } // spreading ripple rings; the foam of the four rings shares one noise pattern
    if(uK.z>0.)for(int i=0;i<2;i++){ float sc=i==0?1.5:2.6; vec2 q=w*sc+float(i)*7.3,k=floor(q); float r1=n3(vec3(k*7.7,1.5)),ph=fract(T*(1.5+r1)+r1*17.); vec2 f=fract(q)-.5-.5*(fract(r1*vec2(61.7,113.3))-.5); float l=length(f),x=(l-ph*.42)*26.; gr+=f/max(l,.02)*exp(-x*x*.35)*cos(x*1.4)*(1.-ph)*uK.z*1.1*far; } // rain of water falling back, each drop one ripple
    vec3 n=normalize(vec3(-gr.x,1.,-gr.y)),r=reflect(d,n); r.y=abs(r.y)+.004; r=normalize(r); float f=.025+.975*pow(1.-max(dot(n,-d),0.),5.); vec3 rf=sky(r,0.); rf+=vec3(.75,.94,.98)*(pow(max(dot(r,M),0.),260.)*3.+pow(max(dot(r,M),0.),40.)*.35);
    if(uB.w>0.){ vec2 q=uB.xy-w; float s=max(dot(vec2(q.x,uB.z-w.y),r.xz),0.)/max(dot(r.xz,r.xz),1e-4); vec3 z=p+r*s; float x=length(z.xz-uB.xz),y=abs(z.y-uB.y); rf=mix(rf,vec3(.012,.014,.022),smoothstep(.47,.36,x)*smoothstep(1.36,1.20,y)*uB.w); } // bag shadow under water
    for(int i=0;i<10;i++){ vec4 g=uDg[i]; if(g.w<=0.)continue; vec3 q=g.xyz-p; float s=max(dot(q,r),0.),x=length(q-r*s)/g.w; rf+=mix(BLU,CYA,.4)*exp(-x*x*.9)*.34; }
    vec2 q=w-uE.xy; float l=length(q); c=vec3(.004,.022,.036)+NAVY*.18*(h-.3)+(BLU*1.1+CYA*.8*exp(-l*l*.9))*uE.z*exp(-l*l*.16)*(.55+.9*h); // light welling up from the lake bed
    c=mix(c,rf,min(f*1.25+.05,1.)); if(uE.w>0.){ float a=n3(vec3(w*2.1,T*1.1)),b=n3(vec3(w*7.3+a*2.,T*2.)),k=1.-abs(2.*n3(vec3(w*4.4-a,T*1.4))-1.); foam+=uE.w*smoothstep(.50,.78,k*.42+b*.34+a*.16+.34*exp(-l*l*.12))*exp(-l*.17)*1.15; } c=mix(c,vec3(.52,.76,.84)*(.55+.45*h),clamp(foam,0.,.92));
    vec3 z=back(normalize(vec3(d.x,.002,d.z))); c=mix(c,z,1.-exp(-t*.020)); }
  c*=1.-.32*dot(u*vec2(.72,.80),u*vec2(.72,.80)); if(uSh.z<.999){ c+=vec3(.05,.26,.36)*al*(1.-al)*1.2; c=c*al+(1.-al)*dk*vec3(.030,.060,.100); al+=(1.-al)*dk; }
  o=vec4(max(c,0.),al)*uK.w;
}`;
export const aqLakeP=program(BG_VS,AQ_LAKE);
export const aqEye=u=>{gl.uniform4f(u.uV,view.tan*view.aR,view.tan/view.k,1-view.k,0);gl.uniformMatrix3fv(u.uAx,false,view.axes.flat());gl.uniform3fv(u.uO,view.cam);gl.uniform1i(u.uN,4)};

/* ── Liquid: each drop, each piece of water spout is a capsule, thickness accumulated into one half-resolution image. Shapes that touch merge into one by themselves like real water, and only then are the surface normal, refraction and foam computed for the whole image ── */
const AQF={N:2600,n:0,d:null,vao:gl.createVertexArray(),buf:gl.createBuffer(),map:null,fb:null,w:0,h:0,k:.5};AQF.d=new Float32Array(AQF.N*8);
gl.bindVertexArray(AQF.vao);gl.bindBuffer(gl.ARRAY_BUFFER,AQF.buf);gl.bufferData(gl.ARRAY_BUFFER,AQF.d.byteLength,gl.DYNAMIC_DRAW);[1,3].forEach((l,i)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(l,1)});gl.bindVertexArray(null);
export const aqBlobP=program(`#version 300 es
in vec4 aN,aC; uniform vec2 uRes; out vec2 vL; out vec4 vW; // aC: tail, head (pixels); aN: radius at tail, at head, white foam, density
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1),d=aC.zw-aC.xy; float L=length(d),m=max(aN.x,aN.y); d=L>.01?d/L:vec2(1,0); vL=vec2(mix(-m,L+m,c.x),mix(-m,m,c.y)); vW=vec4(L,aN.x,aN.y,aN.z+min(aN.w,.99)); gl_Position=vec4((aC.xy+d*vL.x+vec2(-d.y,d.x)*vL.y)/uRes*2.-1.,0,1); }`,`#version 300 es
precision highp float; in vec2 vL; in vec4 vW; out vec4 o;
void main(){ float k=clamp(vL.x/max(vW.x,.01),0.,1.),r=max(mix(vW.y,vW.z,k),.6),x=length(vec2(vL.x-k*vW.x,vL.y))/r; if(x>=1.)discard; float a=(1.-x*x),p=a*sqrt(a)*fract(vW.w); o=vec4(p*r*.03,p*floor(vW.w)/8.,0.,p); }`);
const AQ_LV=`#version 300 es
uniform float uZ; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,uZ,1);}`; // like BG_VS but can place the whole layer at a depth
function aqLayer(z,fn){ // a layer covering the whole screen. z: where this layer stands in the scene, nearer things (bag, hands, dragon body) will cover it; null draws over everything
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(bgVAO);gl.depthMask(false);if(z==null)gl.disable(gl.DEPTH_TEST);else gl.enable(gl.DEPTH_TEST);fn(z==null?0:(m=>(m[10]*z+m[14])/(m[11]*z+m[15]))(view.VP));gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
}
export const aqWetP=program(AQ_LV,`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uT; uniform float uTm,uS,uA; uniform vec4 uLt; uniform sampler2D uF,uSc,uN; // uF: thickness image; uSc: the frame behind; uT: one pixel of uF; uS: frame size; uLt: light (pixels), brightness
${OS_N3}
${AQ_COL}
void main(){
  vec2 u=gl_FragCoord.xy/uRes; vec4 f=texture(uF,u); if(f.a<.05)discard; vec4 a=texture(uF,u+vec2(uT.x,0.)),b=texture(uF,u-vec2(uT.x,0.)),c=texture(uF,u+vec2(0.,uT.y)),d=texture(uF,u-vec2(0.,uT.y));
  vec2 g=vec2(a.r-b.r,c.r-d.r)/.03/2.*.92,P=gl_FragCoord.xy/uS; float w=smoothstep(.10,.24,f.a),foam=clamp(f.g/max(f.a,.02),0.,1.); float r1=n3(vec3(P*17.,uTm*1.7)),r2=n3(vec3(P*39.,uTm*2.6)); g+=(vec2(r1,r2)-.5)*.30*smoothstep(.2,1.,f.a); vec3 n=normalize(vec3(-g,1.05));
  float th=min(f.r/.03/uS*9.,2.2),e=1.-n.z; vec3 bg=texture(uSc,u-n.xy*(.020+.030*min(th,1.))*vec2(uS/uRes.x,uS/uRes.y)).rgb; vec3 col=bg*exp(-th*vec3(2.0,.62,.34))+NAVY*(1.-exp(-th*1.7))*.62+BLU*(1.-exp(-th*1.1))*.34;
  vec2 l=uLt.xy-gl_FragCoord.xy; float ld=length(l)/uS; col+=(BLU*.55+CYA*.35*max(dot(normalize(l+1e-3),n.xy),0.))*uLt.z*exp(-ld*3.2);
  float fr=.03+.97*pow(e,2.2); col=mix(col,mix(BLU*.7,vec3(.50,.78,.88),smoothstep(-.35,.8,n.y)),min(fr,1.)*.85); col=mix(col,NAVY*.5,smoothstep(.34,.12,f.a)*.45); // thin dark edge like a drawn line
  float s1=smoothstep(.930,.965,dot(n,normalize(vec3(-.42,.62,.72)))),s2=smoothstep(.955,.985,dot(n,normalize(vec3(.55,.30,.80)))); col+=vec3(.92,.98,.985)*(s1*.85+s2*.35);
  float fm=smoothstep(1.02,.70,foam*.0+1.-foam+.55*(r2-.5)); col=mix(col,vec3(.80,.94,.97)*(.72+.35*n.y+.12*r1),fm*foam); o=vec4(col,1.)*w*uA;
}`);
export function aqTarget(){ // thickness image; machines that can render to float get a smoother water surface
  const k=Math.min(.5,(handheld()?560:960)*view.q/Math.max(glc.width,glc.height)),w=Math.max(2,glc.width*k|0),h=Math.max(2,glc.height*k|0);gl.activeTexture(gl.TEXTURE5);if(!AQF.map){AQF.map=gl.createTexture();AQF.fb=gl.createFramebuffer();AQF.hf=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float')}
  gl.bindTexture(gl.TEXTURE_2D,AQF.map);if(w!==AQF.w||h!==AQF.h){AQF.w=w;AQF.h=h;const tx=hf=>hf?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);tx(AQF.hf);
    for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    gl.bindFramebuffer(gl.FRAMEBUFFER,AQF.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,AQF.map,0);if(AQF.hf&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){AQF.hf=false;tx(false)}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  AQF.k=w/glc.width;gl.activeTexture(gl.TEXTURE0);
}
export const aqBlob=(a,b,r0,r1,foam=0,den=1)=>{ // a, b: two points already converted to pixels (spPx); r0, r1: radius in scene units; foam: 0 clear, 1 white foam
  if(AQF.n>=AQF.N)return;const i=AQF.n++*8,d=AQF.d,k=AQF.k;d[i]=r0*a[2]*k;d[i+1]=r1*b[2]*k;d[i+2]=Math.round(clamp(foam,0,1)*8);d[i+3]=Math.min(den,.98);d[i+4]=a[0]*k;d[i+5]=a[1]*k;d[i+6]=b[0]*k;d[i+7]=b[1]*k};
/* Only fill the rectangle that has water (gl.scissor), outside it the result is empty anyway. B: [x0,y0,x1,y1] in AQF pixels */
const aqRect=(x0,y0,x1,y1,W,H)=>{x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(W,Math.ceil(x1));y1=Math.min(H,Math.ceil(y1));return x1>x0&&y1>y0?[x0,y0,x1-x0,y1-y0]:null}; // rectangle [x,y,width,height] clipped to the W×H frame, null if empty
const aqOnMap=(B,m)=>aqRect(B[0]-m,B[1]-m,B[2]+m,B[3]+m,AQF.w,AQF.h); // rectangle to clear and draw in AQF, with margin m so the next pass can read neighbors
const aqOnScreen=(B,m)=>{const x=glc.width/AQF.w,y=glc.height/AQF.h;return aqRect((B[0]-m)*x-1,(B[1]-m)*y-1,(B[2]+m)*x+1,(B[3]+m)*y+1,glc.width,glc.height)}; // the corresponding rectangle on screen
function aqBounds(){ // rectangle containing all capsules just collected: any filled point is no farther than max(r0, r1, .6) from the axis
  const d=AQF.d,B=[1e9,1e9,-1e9,-1e9];for(let i=0;i<AQF.n*8;i+=8){const r=Math.max(d[i],d[i+1],.6);for(let j=i+4;j<i+8;j+=2){const x=d[j],y=d[j+1];if(x-r<B[0])B[0]=x-r;if(y-r<B[1])B[1]=y-r;if(x+r>B[2])B[2]=x+r;if(y+r>B[3])B[3]=y+r}}return B}
export function aqFluid(fn,alpha=1,lt=[0,0,0],z=null){ // fn calls aqBlob for each shape; the frame currently on screen is refracted through this water layer
  AQF.n=0;fn();if(!AQF.n)return;const B=aqBounds(),S=aqOnScreen(B,.5);if(!S)return;const g=Math.ceil(.05*osFrameSize())+2; // refraction reads the frame offset by at most .05 of the frame size
  osGrab(aqRect(S[0]-g,S[1]-g,S[0]+S[2]+g,S[1]+S[3]+g,glc.width,glc.height));gl.enable(gl.SCISSOR_TEST);gl.scissor(...aqOnMap(B,3));gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,AQF.fb);gl.viewport(0,0,AQF.w,AQF.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(aqBlobP.p);gl.uniform2f(aqBlobP.u.uRes,AQF.w,AQF.h);
  gl.bindVertexArray(AQF.vao);gl.bindBuffer(gl.ARRAY_BUFFER,AQF.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,AQF.d.subarray(0,AQF.n*8));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,AQF.n);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);
  gl.scissor(...S);aqLayer(z,d=>{const u=aqWetP.u;gl.useProgram(aqWetP.p);gl.uniform1f(u.uZ,d);gl.uniform1i(u.uF,5);gl.uniform1i(u.uSc,6);gl.uniform1i(u.uN,4);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform2f(u.uT,1/AQF.w,1/AQF.h);gl.uniform1f(u.uTm,fin.t);gl.uniform1f(u.uS,osFrameSize());gl.uniform1f(u.uA,alpha);gl.uniform4f(u.uLt,lt[0],lt[1],lt[2],0)});gl.disable(gl.SCISSOR_TEST);
}

/* ── Water mist: soft puffs of vapor, brighter on top, spreading and dissolving by noise ── */
export const aqPuffP=program(`#version 300 es
in vec4 aN,aC; uniform vec2 uRes; out vec2 vP; out vec4 vK; // aC: center (pixels), radius, density; aN: depth, seed, whiteness, rotation
void main(){ vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vK=vec4(aC.w,aN.yzw); gl_Position=vec4((aC.xy+vP*aC.z)/uRes*2.-1.,aN.x,1); }`,`#version 300 es
precision highp float; in vec2 vP; in vec4 vK; out vec4 o; uniform float uTm; uniform sampler2D uN;
${OS_N3}
void main(){ float l=length(vP); if(l>1.)discard; float c=cos(vK.w),s=sin(vK.w); vec2 q=mat2(c,s,-s,c)*vP; float n=n3(vec3(q*1.7+vK.y,uTm*.7+vK.y))*.60+n3(vec3(q*4.1-vK.y,uTm*1.2))*.28+n3(vec3(q*9.+vK.y,uTm*1.9))*.12,a=smoothstep(.0,.62,(1.-l)*1.25+n*1.15-1.02)*vK.x; o=vec4(mix(vec3(.085,.175,.205),vec3(.66,.80,.83),clamp(vK.z*(.35+.45*vP.y+.75*n),0.,1.))*a,a); }`);
export function aqPuffs(fn){AQF.n=0;fn();if(!AQF.n)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);const u=aqPuffP.u;gl.useProgram(aqPuffP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1f(u.uTm,fin.t);gl.uniform1i(u.uN,4);
  gl.bindVertexArray(AQF.vao);gl.bindBuffer(gl.ARRAY_BUFFER,AQF.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,AQF.d.subarray(0,AQF.n*8));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,AQF.n);gl.depthMask(true);gl.disable(gl.BLEND)}
export function aqPuff(p,r,al,white,seed){ // one puff of mist at p in the scene, radius r
  if(AQF.n>=AQF.N||al<.01||p[2]>view.cam[2]-.45)return;const c=spPx(p),m=view.VP,i=AQF.n++*8,d=AQF.d;d[i]=(m[10]*p[2]+m[14])/(m[11]*p[2]+m[15]);d[i+1]=seed;d[i+2]=white;d[i+3]=seed*7;d[i+4]=c[0];d[i+5]=c[1];d[i+6]=Math.min(r*c[2],glc.height*.7);d[i+7]=al;
}

/* ── Ray-marched exploding water mass: water rays burst out, break into sheets of foam, then droop under gravity ── */
const AQ_BURST=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uC,uK,uW; uniform vec3 uO,uAx3; uniform mat3 uAx; uniform float uHo,uSt; uniform sampler2D uN; // uC: center, radius when fully burst; uK: seconds since the explosion, seed, remaining, burst speed; uSt: step count; uW: vertical stretch, flattening along the strike direction, water surface clipping below, thickness; uAx3: strike direction; uHo: leave the core hollow along the strike direction so the bag can still be seen flying off
${OS_N3}
${AQ_COL}
const mat3 TILT=mat3(.72,.53,-.45,-.30,.82,.49,.63,-.22,.75);
float gF,gS; // the two fine noise layers of the main sample, reused by the light-direction sample
float dens(vec3 p,float n){ // n=1: main sample; n=0: light-direction sample
  float b=uK.x,R=uC.w*(1.-exp(-b*uK.w))+.05,fall=smoothstep(.25,1.6,b); vec3 q=p; q.y+=1.9*b*b*(.35+.65*smoothstep(0.,R,length(p.xz)))-.4*b; q.y/=uW.x; float al=dot(q,uAx3); q-=uAx3*al*(1.-1./uW.y); // falls gradually under gravity, the farthest splashes fall first
  float l=length(q); vec3 e=q/max(l,.02); float jet=n3(e*3.1+uK.y)*.62+n3(e*7.3-uK.y)*.38; if(n>.5)gF=n3(e*15.+uK.y*3.); float lob=.40+1.05*jet*jet+.18*gF;
  float f=(lob-l/R)*1.25-.05-smoothstep(.10,.9,b)*.42*smoothstep(.9,.2,l/R)-b*b*.17-max(b-.55,0.)*.42-max(uW.z-p.y,0.)*6.; if(uHo>0.){ vec3 a=p-uAx3*dot(p,uAx3); f-=uHo*2.6*exp(-dot(a,a)*3.2/(uHo*uHo)); }
  if(f<-1.5)return f+.6; // the two remaining noise layers add at most 1.5: this spot is certainly empty, skip computing
  if(n>.5){ vec3 s=TILT*(e*(5.2+3.*n)+vec3(0.,0.,l/R*1.1-b*1.8))+uK.y; gS=n3(s)*.55+n3(s*2.3+5.)*.45; } f+=(gS-.5)*1.5; if(f<-.75)return f+.3; // gS: water grain running along the rays
  vec3 v=TILT*(q*(1.9/uC.w*2.2)+vec3(0.,b*.8*fall,-b*.4)); v.y*=mix(1.,.45,fall); float lump=n3(v*1.4+uK.y)*.5+n3(v*3.3+2.)*.3+(n>.5?n3(v*7.4+7.)*.2:.1);
  return f+(lump-.5)*1.5;
}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 d=normalize(uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.)),c=uC.xyz-uO; float R=uC.w*1.55*max(1.,uW.x*.8),tm=dot(c,d),q=dot(c,c)-tm*tm; if(q>R*R)discard; float s=sqrt(R*R-q),t0=max(tm-s,.25),t1=tm+s,h=(t1-t0)/30.; if(t1<=t0)discard;
  h*=30./uSt; float t=t0+h*fract(52.9829189*fract(dot(gl_FragCoord.xy+uV.w*5.588,vec2(.06711056,.00583715)))),T=1.; vec3 C=vec3(0),L=normalize(vec3(-.30,.86,.18));
  float b=uK.x,rq=2.4*(uC.w*(1.-exp(-b*uK.w))+.05),rz=rq*max(1.,uW.y); // bounding box of where there can be water right now: small at the start of the explosion, later it falls, no lower than the water surface
  vec3 o0=uO-uC.xyz,lo=vec3(-rq,max(-rq*uW.x-1.9*b*b+.4*b,uW.z-.45),-rz),hi=vec3(rq,rq*uW.x-.665*b*b+.4*b,rz); if(lo.y>=hi.y)discard; vec3 ia=(lo-o0)/d,ib=(hi-o0)/d,mn=min(ia,ib),mx=max(ia,ib); float ta=max(max(mn.x,mn.y),max(mn.z,t0)),tb=min(min(mx.x,mx.y),min(mx.z,t1)); if(tb<=ta)discard;
  if(ta>t)t+=floor((ta-t)/h)*h; // jump to the box in exact step increments, so samples land in the same places as before
  float l=-1.,k=.5; for(int i=0;i<30;i++){ if(t>tb)break; vec3 p=uO+d*t-uC.xyz; float f=dens(p,1.),dt=h; if(f>0.){ dt=T<.35?h*1.6:h; float al=1.-exp(-smoothstep(0.,.55,f)*dt*uW.w/uC.w); // when nearly opaque, take longer steps
      if(l<0.||T*al>.03){ l=clamp(.55+(f-dens(p+L*uC.w*.13,0.))*1.5,0.,1.); k=n3(TILT*p*6.5+uK.y); } // when the remaining contribution is very small, keep the previous step's brightness
      vec3 a=mix(mix(NAVY*.75,BLU*.80,smoothstep(.0,.40,l)),mix(vec3(.50,.80,.90),vec3(.93,.985,.99),l),smoothstep(.26,.66,l+.34*(k-.5))); a+=CYA*.30*exp(-uK.x*5.)*(1.-l*.5); C+=T*al*a; T*=1.-al; if(T<.06){ C/=1.-T; T=0.; break; } }
    t+=f>0.?dt:max(h*.7,min(-f*.16*uC.w,h*2.5)); }
  o=vec4(C,1.-T)*uK.z;
}`;
export const aqBurstP=program(BG_VS,AQ_BURST);
function aqBall(at,R){ // rectangle in AQF containing the sphere's projection (center at, radius R). If the sphere touches the camera plane, take the whole image
  const c=sub(at,view.cam),[X,Y,Z]=view.axes,z=-dot(c,Z),q=z*z-R*R;if(z<=R)return[0,0,AQF.w,AQF.h];
  const ends=p=>{const s=R*Math.sqrt(p*p+q);return[(p*z-s)/q,(p*z+s)/q]},x=ends(dot(c,X)).map(a=>(a/(view.tan*view.aR)+1)/2*AQF.w),y=ends(dot(c,Y)).map(a=>(a*view.k/view.tan+2-view.k)/2*AQF.h);return[x[0],y[0],x[1],y[1]]}
export function aqBurst(at,R,b,seed,o={}){ // explosion mass at at, radius R, b seconds since the explosion. Rendered into AQF's half-resolution image then laid over
  const u=aqBurstP.u,fade=o.fade??1,see=fade*(1-(o.cover||0)); // see: how much is still visible (cover: the part covered by white mist)
  if(fade<.02)return;const q=lerp(.65,1,see),w=Math.max(2,AQF.w*q|0),h=Math.max(2,AQF.h*q|0),B=aqBall(at,R*1.55*Math.max(1,(o.tall||1)*.8)),S=aqOnScreen(B,3);if(!S)return;gl.enable(gl.SCISSOR_TEST);gl.scissor(...aqOnMap(B.map((v,i)=>v*(i%2?h/AQF.h:w/AQF.w)),5));gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,AQF.fb);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(aqBurstP.p);gl.bindVertexArray(bgVAO);aqEye(u);gl.uniform4f(u.uV,view.tan*view.aR,view.tan/view.k,1-view.k,(fin.t*60|0)%64);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uSt,Math.round(lerp(18,30,see)));
  gl.uniform4f(u.uC,...at,R);gl.uniform4f(u.uK,b,seed,1,o.speed||4);gl.uniform4f(u.uW,o.tall||1,o.flat||1,(o.floor??-99)-at[1],o.thick||26);gl.uniform3fv(u.uAx3,o.dir||[0,0,-1]);gl.uniform1f(u.uHo,o.hole||0);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);
  gl.scissor(...S);aqLayer(o.z??null,d=>{const u=aqLayP.u;gl.useProgram(aqLayP.p);gl.uniform1f(u.uZ,d);gl.uniform1i(u.uF,5);gl.uniform2f(u.uRes,glc.width*AQF.w/w,glc.height*AQF.h/h);gl.uniform2f(u.uT,1/AQF.w,1/AQF.h);gl.uniform1f(u.uA,fade)});gl.disable(gl.SCISSOR_TEST);
}
export const aqLayP=program(AQ_LV,`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uT; uniform float uA; uniform sampler2D uF;
void main(){ vec2 u=gl_FragCoord.xy/uRes,z=uT*.75; o=(texture(uF,u)*2.+texture(uF,u+z*vec2(1,.5))+texture(uF,u+z*vec2(-.5,1))+texture(uF,u+z*vec2(-1,-.5))+texture(uF,u+z*vec2(.5,-1)))/6.*uA; }`);

/* ── On top: pressure wave bending the frame, blur along the charge direction, water splashed onto the eye then running down, white mist sweeping over ── */
export const aqPostP=program(BG_VS,`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uR1,uR2,uBl,uL; uniform float uT,uSd; uniform sampler2D uSc,uN; // uR1, uR2: wave rings (center, radius, strength); uBl: blur center, strength, frame size; uL: drops on the eye, mist sweep, white flash, remaining
${OS_N3}
vec2 lens(vec4 R,float w,vec2 P){ vec2 q=P-R.xy; float l=length(q),x=(l-R.z)/w; return -q/max(l,1.)*R.w*exp(-x*x)*(.35-x*.9); }
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uSd)*43758.5453);}
float drop(vec2 p,float am){ // thickness of the water layer on the eye: big drops run down leaving trails, small drops stay put
  float s=0.; for(int i=0;i<2;i++){ float z=i==0?4.2:7.4; vec2 q=p*vec2(z,z*.42); float cx=floor(q.x),r=h1(vec2(cx,float(i)*9.)); q.y+=uT*(.30+.75*r)*(i==0?1.:.7)+r*9.; vec2 c=vec2(cx,floor(q.y)),f=fract(q)-.5; float a=h1(c+float(i)*31.); if(a>am*.85)continue; f.x-=(h1(c+3.1)-.5)*.5+.07*sin(q.y*9.+a*20.); f.y-=(h1(c+7.7)-.5)*.3; float R=.10+.15*fract(a*37.); vec2 e=f*vec2(1.,2.38); float d=length(e)/R; s=max(s,sqrt(max(1.-d*d,0.))*R*3.2); float tr=smoothstep(R*.55,0.,abs(e.x))*step(0.,e.y)*smoothstep(1.1,.0,e.y); s=max(s,tr*R*.9); }
  vec2 q=p*15.,c=floor(q),f=fract(q)-.5-.5*(vec2(h1(c+1.7),h1(c+5.3))-.5); float a=h1(c+11.),R=.10+.22*fract(a*53.),d=length(f)/R; if(a<am*.75)s=max(s,sqrt(max(1.-d*d,0.))*R*.9); return s; }
void main(){
  vec2 P=gl_FragCoord.xy,d=vec2(0); float S=uBl.w; if(uR1.w!=0.)d+=lens(uR1,S*.08,P); if(uR2.w!=0.)d+=lens(uR2,S*.055,P); vec3 add=vec3(0);
  if(uL.x>.01){ vec2 p=P/S; float e=.0035,a=drop(p,uL.x),b=drop(p+vec2(e,0.),uL.x),c=drop(p+vec2(0.,e),uL.x); vec2 g=vec2(b-a,c-a)/e; float m=smoothstep(0.,.05,a); d-=clamp(g,-8.,8.)*S*.0085*m; add+=vec3(.75,.93,.97)*smoothstep(3.2,5.5,g.x*.35-g.y)*m*.30*uL.x-m*.05*smoothstep(1.5,5.,g.y); }
  vec2 v=P-uBl.xy,U=(P+d)/uRes; float s=uBl.z*smoothstep(.03,.75,length(v)/S); vec3 c=vec3(0); if(s>.0005){ float j=fract(52.9829189*fract(dot(P,vec2(.06711056,.00583715)))); for(int i=0;i<14;i++)c+=texture(uSc,U-v*s*(float(i)+j)/14./uRes).rgb; c/=14.; } else c=texture(uSc,U).rgb;
  float z=clamp(length(d)/S*22.,0.,1.); if(z>.03){ vec2 e=d*.10/uRes; c.r=mix(c.r,texture(uSc,U+e).r,z); c.b=mix(c.b,texture(uSc,U-e).b,z); } c+=add;
  if(uL.y>0.){ vec2 q=(P-uBl.xy)/S; float l=length(q); float n=0.; for(int i=0;i<3;i++){ float k=float(i),ph=fract(uT*2.1+k/3.),z=mix(5.2,.9,ph); vec2 g=q*z+k*3.7; n+=(1.-cos(ph*6.2831853))/3.*(n3(vec3(g,k*7.+uSd))*.58+n3(vec3(g*2.7,k*5.+uT*2.))*.42); } float m=smoothstep(.66-uL.y*.62,.96-uL.y*.56,n+.10*l); c=mix(c,mix(vec3(.50,.78,.87),vec3(.92,.98,.985),n),m*min(uL.y*1.3,.96)); } // mist and foam flying back toward the viewer
  c=mix(c,vec3(.93,.985,.99),uL.z); o=vec4(c,1.);
}`);
export function aqPost(q){ // q: {r1, r2, blur: [x, y, strength], lens: [drops, mist, flash]}
  osGrab();const u=aqPostP.u;gl.disable(gl.DEPTH_TEST);gl.useProgram(aqPostP.p);gl.bindVertexArray(bgVAO);gl.uniform1i(u.uSc,6);gl.uniform1i(u.uN,4);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1f(u.uT,fin.t);gl.uniform1f(u.uSd,AQ.seed);gl.uniform4f(u.uR1,...q.r1||[0,0,0,0]);gl.uniform4f(u.uR2,...q.r2||[0,0,0,0]);gl.uniform4f(u.uBl,...q.blur,osFrameSize());gl.uniform4f(u.uL,...q.lens,1);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
}
