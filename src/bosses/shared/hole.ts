/* ───── A hole run through a boss's torso ─────
   HOLE_FS goes into the fragment shader of the torso; q is the position in the torso's frame. uHo: [point on the axis, radius (0: no hole)], [axis direction, how much electricity still glows at the rim] */
export const HOLE_FS=`uniform vec4 uHo[2];
float holeR(float a){return 1.+.10*sin(a*3.+1.)+.07*sin(a*7.+2.6)+.045*sin(a*13.+.4);} // jagged edge, same formula as holeR() below
float holeEdge(vec3 q,out float a){ // how far outside the edge, negative inside; a: angle around the axis
  a=0.; if(uHo[0].w<=0.)return 9.;
  vec3 D=uHo[1].xyz,X=normalize(cross(vec3(0,1,0),D)); q-=uHo[0].xyz; q-=D*dot(q,D); a=atan(dot(q,cross(D,X)),dot(q,X)); return length(q)-uHo[0].w*holeR(a);
}
vec3 holeBurn(vec3 c,float d,float a){return c;} // the armor around the hole, d outside the edge
vec3 holeWall(vec3 q,vec3 n,float a){return vec3(.3,.2,.1);} // the inside of the hole
`;
export interface Hole { r: number; p: number[]; d: number[]; glow: number }
