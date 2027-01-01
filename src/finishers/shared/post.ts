/* ───── Final pass shared by Orbital and Infernal Arrow: read back the frame just copied (osGrab), bend and blur it ───── */
// @ts-nocheck
import {BG_VS,NOISE,program} from '../../engine/webgl.ts';
const OS_POST=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uO,uR1,uR2,uBl; uniform float uT; uniform sampler2D uSc; // uO: sphere, radius, strength; uR1, uR2: wave rings (center, radius, strength); uBl: blur center, strength, frame size
${NOISE}
vec2 lens(vec4 R,float w,vec2 P){ vec2 q=P-R.xy; float l=length(q),x=(l-R.z)/w; return -q/max(l,1.)*R.w*exp(-x*x)*(.35-x*.9); }
void main(){
  vec2 P=gl_FragCoord.xy,q=P-uO.xy,d=vec2(0); float l=length(q)/max(uO.z,1.),S=uBl.w;
  if(uO.w>0.&&l<4.6){ float a=atan(q.y,q.x),m=smoothstep(.85,1.1,l)*exp(-max(l-1.,0.)*1.05)*smoothstep(4.6,3.,l)*uO.w; vec2 e=q/max(length(q),1.),c=vec2(cos(a-uT*9.+l*1.6),sin(a-uT*9.+l*1.6)); float n=vn(c*2.4+l*2.5)-.5,k=vn(c*4.6-l*4.+9.)-.5; d+=uO.z*m*(e*n*.20+vec2(-e.y,e.x)*k*.18); }
  if(uR1.w!=0.)d+=lens(uR1,S*.075,P); if(uR2.w!=0.)d+=lens(uR2,S*.06,P);
  vec2 v=(P-uBl.xy),U=(P+d)/uRes; float s=uBl.z*smoothstep(.04,.75,length(v)/S); vec3 c=vec3(0);
  if(s>.0005){ float j=h2(P)-.5; for(int i=0;i<12;i++){ float k=(float(i)+j)/11.; c+=texture(uSc,U-v*s*k/uRes).rgb; } c/=12.; } else c=texture(uSc,U).rgb;
  float z=clamp(length(d)/S*26.,0.,1.); if(z>.03){ vec2 e=d*.12/uRes; c.r=mix(c.r,texture(uSc,U+e).r,z); c.b=mix(c.b,texture(uSc,U-e).b,z); } // slight color separation at the wave edge
  o=vec4(c,1);
}`;
export const osPostP=program(BG_VS,OS_POST);
