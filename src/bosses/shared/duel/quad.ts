/* ───── A boss fight: the flashes ───── */
import {STAR_VS,program} from '../../../engine/webgl.ts';
/* A quad placed around a point: attack tell, shockwave ring, contact flash */
const DU_Q_FS=`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uS; uniform vec3 uC; // uS: type, age 0..1, angle, intensity
void main(){ float c=cos(uS.z),s=sin(uS.z),l=length(vP),a=0.,w=0.; vec2 p=mat2(c,s,-s,c)*vP; float k=1.-uS.y;
  if(uS.x<.5){ float e=exp(-l*9.),q=1.5+6.*uS.y,x=exp(-abs(p.x)*34.-abs(p.y)*q),y=exp(-abs(p.y)*34.-abs(p.x)*q); a=clamp(e*1.2+(x+y)*1.25,0.,1.)*min(1.,k*1.6); w=clamp(e*1.8+(x+y-.25)*.9,0.,1.); }
  else if(uS.x<1.5){ float R=.96*(1.-pow(k,3.)),t=.008+.050*k; a=smoothstep(t,0.,abs(l-R)-.004)*k; w=smoothstep(t*.5,0.,abs(l-R)); }
  else { a=exp(-l*l*5.)*k*k; w=exp(-l*l*12.); }
  a*=uS.w*smoothstep(1.,.86,l); o=vec4(mix(uC,vec3(1.),w)*a,a*.55); }`;
export const duQuadP=program(STAR_VS,DU_Q_FS);
