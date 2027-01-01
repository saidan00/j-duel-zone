/* ───── Aqua Serpent, hands part: very fast hand seals, every finger joint moving smoothly ─────
   Each hand is a single mesh (five fingers, built in the spread pose). Each frame computes the bones (aqBones), the shader moves every vertex along its bones then pulls it onto the exact surface of the hand in the new pose (tay() below, the same kind of primitives as makeHand),
   so however far it bends the skin stays round and full, does not flatten at the joints, and always has exactly five fingers. Crevice shadows also account for the other hand, so where the two hands interlock it darkens by itself.
   Hand axes as everywhere else: x toward the thumb, y back of the hand, z finger direction */
// @ts-nocheck
import {kept} from '../../engine/bake.ts';
import {add,cross,dot,mat,mix3,mul,norm,sub} from '../../core/math.ts';
import {OBJ_FS,draw,gl,mesh,objP,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {CUFF_MID,bareArm} from '../../stances/barehand.ts';
import {AQ_WR,aqBones} from './hands.bake.ts';
export {AQ_WR,aqBones} from './hands.bake.ts';
import {AQ_ELL,AQ_ELK} from './hands.bake.ts';
export const AQ_HAND={m:null,n:0};
export function aqHandMesh(){
  if(AQ_HAND.m)return AQ_HAND.m;const d=kept('serpenthand');
  const m=mesh(d.P,d.N,d.I,d.A),l=4; /* slot of aR, preassigned in compileProg */ gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d.W,gl.STATIC_DRAW);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d.R,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,0,0);AQ_HAND.n=d.P.length/3;return AQ_HAND.m=m;
}
export const aqHandP=program(`#version 300 es
precision highp float; precision highp int;
in vec3 aP,aN; in float aA; in vec4 aC,aR; // aP, aN: coordinates relative to the first and second bone; aR: the vertex position in the spread pose, how much it stays fixed relative to the palm; aA: which finger it belongs to (5 is the palm); aC: two bones, ratio, which segment of that finger
uniform mat4 uVP,uM,uTo; uniform vec4 uF[40]; uniform ivec2 uIt; uniform vec3 uBc,uBh; uniform vec3 uB[51],uW,uW2; // uF: this hand's joints then the other hand's joints, uIt: number of skin surface measurements, number of crevice shadow samples, uBc, uBh: the other hand's bounding box, uTo: from this hand's coordinates to the other's, uW: forearm direction
out vec3 vW,vN,vL,vLN; out float vA,vF; // vF: the wrist section fades into the forearm
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 c,vec3 r){p-=c;float a=length(p/r),b=length(p/(r*r));return b<1e-5?-min(r.x,min(r.y,r.z)):a*(a-1.)/b;}
float cap(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
float bent(vec3 p,int j){ vec4 a=uF[j],b=uF[j+1],c=uF[j+2]; float k=.022*(1.-dot(normalize(b.xyz-a.xyz),normalize(c.xyz-b.xyz)))+1e-4; return smin(cap(p,a,b),cap(p,b,c),min(k,.018)); } // two adjacent segments: smooth join when straight, the more bent the more flesh inside the joint pushes together
float palm(vec3 p,vec3 w){ float h=${AQ_ELL.map(e=>`ell(p,vec3(${e.slice(0,3).map(v=>v.toFixed(3))}),vec3(${e.slice(3).map(v=>v.toFixed(3))}))`).reduce((a,b,i)=>`smin(${a},${b},${AQ_ELK[i].toFixed(3)})`)};
  const vec3 o=vec3(${AQ_WR.o.map(v=>v.toFixed(3))}); return smin(h,cap(p,vec4(o,${AQ_WR.r[0]}),vec4(o+w*${AQ_WR.l},${AQ_WR.r[1]})),.055); }
int ID; float Q; // which finger, and which segment, the vertex under test belongs to
float skinD(vec3 p){ // the surface this vertex belongs to: its own finger in full, other fingers only count the base segment, and the farther from the palm the less it sticks to anything else
  float far=ID<4?smoothstep(.22,.75,Q)*.3:ID==4?smoothstep(1.2,1.8,Q)*.3:0.,h=9.,f=9.,k=9.;
  if(far<.29){ h=palm(p,uW); for(int i=0;i<4;i++){ vec4 a=uF[i*4]; f=min(f,cap(p,a,uF[i*4+1])+(i==ID?0.:far)); k=min(k,length(p-a.xyz-vec3(0.,.009,-.004))-a.w*1.03+(i==ID?0.:far)); } if(ID==4)f+=smoothstep(.85,1.25,Q)*.3; }
  if(ID<4){ int j=ID*4; f=min(f,min(bent(p,j),bent(p,j+1))); }
  if(far<.29){ f=smin(f,k,.02); h=smin(h+far,f,.034); if(ID>=4)h=smin(h,cap(p,uF[16],uF[17]),.030); else h=smin(h,cap(p,uF[16],uF[17])+far,.030); }else h=f;
  if(ID==4){ float t=bent(p,17); h=far<.29?smin(h,t,.016):min(t,cap(p,uF[16],uF[17])); }else if(ID==5)h=smin(h,cap(p,uF[17],uF[18]),.016);
  return h; }
float fullD(vec3 p,int o,vec3 w){ float d=palm(p,w); for(int i=o;i<o+20;i++)if((i&3)<3)d=min(d,cap(p,uF[i],uF[i+1])); return d; } // the whole hand (o=0: this hand, o=20: the other hand), for computing crevice shadows
const vec3 TET[4]=vec3[4](vec3(1,-1,-1),vec3(-1,-1,1),vec3(-1,1,-1),vec3(1,1,1));
void main(){
  ID=int(aA+.5); Q=aC.w; int a=int(aC.x+.5)*3,b=int(aC.y+.5)*3; const float e=.0035;
  vec3 p=mix(mix(uB[a]+cross(uB[a+2],uB[a+1])*aP.x+uB[a+2]*aP.y+uB[a+1]*aP.z,uB[b]+cross(uB[b+2],uB[b+1])*aN.x+uB[b+2]*aN.y+uB[b+1]*aN.z,aC.z),aR.xyz,aR.w),n;
  vec3 g=vec3(0); float sum=0.; for(int i=0;i<uIt.x;i++){ vec3 k=TET[i&3]; float d=skinD(p+k*e); g+=k*d; sum+=d; if((i&3)==3){ float l=max(length(g),1e-9); n=g/l; p-=n*clamp(sum*.25/clamp(l/(4.*e),.6,1.2),-.05,.05); g=vec3(0); sum=0.; } } // uIt is a uniform so the compiler does not unroll the loop: skinD is only copied out once. Divide by the slope so two iterations reach the surface
  float ao=0.,m=1.; for(int i=0;i<uIt.y;i++){ int o=i&1; float h=i<2?.025:.07; vec3 q=p+n*h; bool near=true; if(o==1){ q=(uTo*vec4(q,1)).xyz; vec3 d=abs(q-uBc)-uBh; near=max(d.x,max(d.y,d.z))<h+.02; } // the other hand: when q is far from its bounding box it cannot occlude anything
    if(near){ float d=fullD(q,o*20,o==1?uW2:uW); m=o==1?min(m,d):d; } if(o==1)ao+=clamp(m/h,0.,1.)*.5; }
  ao=mix(ao,1.,smoothstep(-.02,.10,dot(p-vec3(0.,0.,-.12),uW))); // wrist: as bright as the forearm joining it
  vec4 w=uM*vec4(p,1); vW=w.xyz; vN=mat3(uM)*n; vL=p; vLN=n; vA=ao; float wr=dot(p-vec3(0.,0.,-.12),uW); if(ID<5)wr=-1.; vF=1.-smoothstep(.05,.15,wr); gl_Position=uVP*w; gl_Position.z-=.0012*smoothstep(-.01,.04,wr)*gl_Position.w;
}`,OBJ_FS.replace('in float vA;','in float vA,vF;').replace('o=vec4(tone(c)*uAlpha,uAlpha)','if(vF<.004)discard; o=vec4(tone(c),1)*uAlpha*vF').replace('float pm=','float pm=smoothstep(-.090,-.076,vL.y)*').replace('nail*.85','nail*.6'),true); // palm lines appear only on the palm, not printed onto bent fingers
const aqMat=(s,p,k)=>{const f=norm(p.f),u=norm(sub(p.u,mul(f,dot(p.u,f)))),x=mul(cross(u,f),s);return mat(mul(x,k),mul(u,k),mul(f,k),p.p)}; // p: placement, f: finger direction, u: back-of-hand side
function aqTo(A,B){ // from hand A coordinates to hand B coordinates (two orthogonal matrices, uniform scale)
  const kb=dot([B[0],B[1],B[2]],[B[0],B[1],B[2]]),R=[0,1,2].map(i=>[B[i*4],B[i*4+1],B[i*4+2]]),d=[A[12]-B[12],A[13]-B[13],A[14]-B[14]],o=new Float32Array(16);
  for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*4+r]=dot([A[c*4],A[c*4+1],A[c*4+2]],R[r])/kb;for(let r=0;r<3;r++)o[12+r]=dot(d,R[r])/kb;o[15]=1;return o;
}
function aqBox(P,w){ // bounding box of one hand in its own coordinates: [center, half size]
  const lo=[-.12,-.075,-.20],hi=[.12,.07,.17],put=(p,r)=>{for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]-r);hi[k]=Math.max(hi[k],p[k]+r)}}; // already present: the palm primitives
  for(const p of P)put(p,p[3]*1.05);put(AQ_WR.o,AQ_WR.r[0]);put(add(AQ_WR.o,mul(w,AQ_WR.l)),AQ_WR.r[1]);return[mix3(lo,hi,.5),mul(sub(hi,lo),.5)];
}
export function aqDrawHands(o,H,glow,gc,cloth){ // H: two hands [{s, M, p: pose, el: elbow, sh: shoulder}]. o: where objP's locations come in, for drawing forearms and sleeves
  const m=aqHandMesh(),B=H.map(h=>aqBones(h.p)),u=aqHandP.u,w=H.map(h=>norm(h.p.w));
  gl.useProgram(objP.p);gl.uniform4f(o.uGlow,...glow);for(const h of H)bareArm(o,h.M,h.el,h.sh,gc,cloth||gc,AQ_WR.o,CUFF_MID,AQ_WR.arm);gl.uniform4f(o.uGlow,0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); // the forearm is drawn first, the hand's fading wrist section lies over it so the seam does not show
  gl.useProgram(aqHandP.p);gl.uniformMatrix4fv(u.uVP,false,view.VP);gl.uniform3fv(u.uCam,view.cam);gl.uniform1i(u.uGrain,0);gl.uniform1f(u.uAlpha,1);gl.uniform1i(u.uKind,5);gl.uniform4f(u.uGlow,...glow);gl.uniform3fv(u.uGlowC,gc);gl.uniform1fv(u.uNw,[.0150,.0155,.0148,.0126,.0180]);
  H.forEach((h,i)=>{const b=B[i],c=B[1-i],N=[[],[],[]],J=[[],[]];
    for(let f=0;f<5;f++){const k=(f*3+2)*3,tip=b.P[f*4+3],d=b.B[k+1];N[0].push(...add(tip,mul(d,.006)));N[1].push(...d);N[2].push(...(f<4?b.B[k+2]:b.nail))}
    for(let f=0;f<4;f++)for(let q=0;q<3;q++){const d=b.B[(f*3+q)*3+1],e=q?b.B[(f*3+q-1)*3+1]:[0,0,1];J[0].push(...b.P[f*4+q]);J[1].push(...norm(add(d,e)))}
    gl.uniform3fv(u.uNp,N[0]);gl.uniform3fv(u.uNd,N[1]);gl.uniform3fv(u.uNn,N[2]);gl.uniform4fv(u.uJp,J[0]);gl.uniform3fv(u.uJd,J[1]);
    gl.uniformMatrix4fv(u.uM,false,h.M);gl.uniformMatrix4fv(u.uTo,false,aqTo(h.M,H[1-i].M));{const x=aqBox(c.P,w[1-i]);gl.uniform4fv(u.uF,[...b.P,...c.P].flat());gl.uniform2i(u.uIt,8,4);gl.uniform3fv(u.uBc,x[0]);gl.uniform3fv(u.uBh,x[1])}gl.uniform3fv(u.uB,b.B.flat());gl.uniform3fv(u.uW,w[i]);gl.uniform3fv(u.uW2,w[1-i]);draw(m)});gl.disable(gl.BLEND);gl.useProgram(objP.p);
}
/* Twelve seals after the twelve zodiac animals, seen from the player's side, precomputed so that fingertips touch the right spots, fingers interlock without passing through each other, and every joint stays within a real hand's range of bend. Coordinates are around where the two hands meet, in units of hand size.
   p: placement, f: finger direction, u: back-of-hand side, F, S, T, c as in aqBones; g: tilt, rotate, flip of the whole seal; e: right elbow. Without L the left hand is the mirror image of the right */
export const AQ_SEALS={
  rat:{g:[-.2,-.15,0],e:[.6,-.84,.62],R:{p:[.046,.165,-.066],f:[-.863,.502,-.052],u:[.099,.067,-.993],F:[[56,80,46],[63,89,51],[63,87,52],[65,88,52]],S:[.1,.1,.1,.1],T:[[.62,-.3,.72],[.45,-.45,.77],[.1,-.62,.78]],c:.8},
    L:{p:[-.06,-.143,.052],f:[.209,.975,-.073],u:[-.706,.098,-.702],F:[[-4,4,2],[13,4,3],[75,98,58],[80,93,57]],S:[.25,.01,.3,.29],T:[[.46,-.51,.73],[.05,-.71,.71],[-.76,-.46,.46]],c:1}}, // Rat: left hand raises index and middle, right hand wraps around those two fingers
  ox:{g:[-.12,.3,0],e:[.66,-.8,.6],R:{p:[.227,-.007,-.007],f:[-.88,.45,-.155],u:[.33,.341,-.88],F:[[-9,4,3],[17,6,4],[23,12,5],[-14,3,3]],S:[0,.5,1.12,1.62],T:[[.62,-.3,.72],[.42,-.42,.8],[.2,-.45,.87]],c:.3},
    L:{p:[-.089,-.165,-.048],f:[-.039,.997,-.065],u:[-.999,-.039,.004],F:[[2,3,2],[8,3,2],[70,99,58],[80,93,56]],S:[1.5,-1.05,.29,.29],T:[[.46,-.51,.73],[.05,-.71,.71],[-.76,-.46,.46]],c:1}}, // Ox: right hand horizontal, woven through two upright left fingers
  tiger:{g:[.42,.3,0],e:[.54,-1.05,.45],R:{p:[.054,.016,-.006],f:[.128,.91,-.395],u:[.982,-.061,.178],F:[[20,13,5],[40,97,46],[31,68,44],[42,107,50]],S:[.05,1.17,1.33,1.51],T:[[.44,-.26,.86],[.08,-.14,.99],[-.07,-.1,.99]],c:0},
    L:{p:[-.118,-.002,-.062],f:[-.131,.921,-.366],u:[-.991,-.108,.083],F:[[16,13,6],[52,88,46],[75,106,47],[62,90,46]],S:[.28,.82,1.04,1.5],T:[[.41,-.22,.89],[.14,-.12,.98],[.06,-.07,1]],c:0}}, // Tiger: two index fingers upright with tips together, the other three interlocked
  hare:{g:[-.1,-.18,0],e:[.66,-.78,.6],R:{p:[.089,.121,-.035],f:[-.942,.336,-.01],u:[.122,.314,-.941],F:[[80,97,59],[83,97,58],[72,98,58],[10,3,2]],S:[.19,.2,.2,.8],T:[[.56,-.5,.66],[.11,-.68,.73],[-.9,-.37,.21]],c:1},
    L:{p:[-.108,-.111,.014],f:[.942,.328,-.071],u:[-.171,.288,-.942],F:[[10,3,2],[72,98,58],[83,96,58],[80,93,56]],S:[.4,.2,.2,.18],T:[[.81,-.1,.58],[.94,0,.34],[.99,.05,.1]],c:0}}, // Rabbit: right little finger stretched sideways, left index finger below, left thumb up
  dragon:{g:[.1,.3,0],e:[.8,-.34,.62],R:{p:[.114,-.018,.007],f:[-.037,-.321,-.947],u:[.965,-.257,.05],F:[[62,90,46],[56,91,46],[68,90,46],[7,2,1]],S:[1.3,.92,1,1.75],T:[[.62,-.57,.54],[.79,-.55,.28],[.85,-.51,.13]],c:0},
    L:{p:[-.13,-.068,-.057],f:[.168,-.377,-.911],u:[-.957,-.284,-.059],F:[[42,68,37],[45,108,49],[34,77,43],[17,13,7]],S:[1.37,.89,1,1.73],T:[[.72,-.62,.31],[.82,-.57,.08],[.84,-.52,-.14]],c:0}}, // Dragon: fingers interlocked, both thumbs together on top, both little fingers together below
  serpent:{g:[.62,.28,0],e:[.54,-1.1,.35],R:{p:[.077,.056,.012],f:[.216,.869,-.445],u:[.964,-.118,.237],F:[[47,77,42],[45,75,41],[49,105,50],[62,95,49]],S:[1.32,.9,1.02,1.47],T:[[.69,-.09,.72],[.43,-.24,.87],[.04,-.48,.87]],c:.5},
    L:{p:[-.1,-.01,-.006],f:[-.16,.932,-.326],u:[-.985,-.131,.109],F:[[67,93,46],[70,90,46],[65,100,46],[62,90,46]],S:[1.26,.91,1.02,1.5],T:[[.58,-.05,.82],[.32,-.23,.92],[.02,-.43,.9]],c:.5}}, // Snake: ten fingers interlocked, clenched
  horse:{g:[-.1,0,0],e:[.72,-.66,.58],R:{p:[.224,-.034,-.006],f:[-.901,.432,.028],u:[.011,.088,-.996],F:[[-1,3,2],[37,39,18],[43,41,19],[32,34,16]],S:[1.42,.49,.81,1.1],T:[[.8,-.3,.52],[.6,-.48,.64],[.05,-.55,.83]],c:.6},
    L:{p:[-.239,-.034,.006],f:[.87,.492,-.041],u:[-.007,-.07,-.998],F:[[4,6,4],[34,36,17],[35,36,17],[32,34,16]],S:[1.29,.52,.76,1.1],T:[[.8,-.3,.52],[.6,-.48,.64],[.05,-.55,.83]],c:.6}}, // Horse: two index fingers meeting like a roof, the other fingers touching at the knuckles
  ram:{g:[-.05,-.5,0],e:[.54,-.89,.7],R:{p:[.067,-.033,.01],f:[.148,.967,-.207],u:[.985,-.124,.123],F:[[15,11,4],[15,8,3],[77,100,58],[80,92,57]],S:[-.05,-.08,.31,.29],T:[[.57,-.25,.78],[.29,-.28,.91],[.05,-.15,.99]],c:.3},
    L:{p:[-.082,.037,-.035],f:[.138,.959,-.246],u:[-.987,.154,.045],F:[[5,5,2],[9,6,2],[48,72,38],[50,72,38]],S:[.31,-.01,.6,1],T:[[.38,-.22,.9],[.14,-.1,.99],[.01,.01,1]],c:0}}, // Goat: index and middle of both hands upright against each other, the other two bent
  monkey:{g:[.62,0,0],e:[.72,-.58,.62],R:{p:[.085,.092,-.007],f:[-.949,-.023,-.314],u:[.125,.887,-.444],F:[[16,26,14],[6,16,12],[4,16,12],[26,28,16]],S:[.61,.2,.19,.81],T:[[.59,-.54,.59],[.3,-.75,.58],[.05,-.81,.59]],c:.8},
    L:{p:[-.09,-.096,.025],f:[.913,-.104,-.396],u:[.009,-.962,.272],F:[[16,26,14],[14,20,12],[4,15,12],[24,30,17]],S:[.6,.2,.2,.97],T:[[.59,-.55,.58],[.31,-.74,.6],[.05,-.81,.59]],c:.8}}, // Monkey: two palms pressed together, horizontal, pointing opposite ways
  bird:{g:[-.1,.22,0],e:[.54,-.89,.7],R:{p:[.183,.003,.004],f:[-.323,.937,-.131],u:[.943,.305,-.135],F:[[9,13,10],[3,8,8],[65,92,50],[15,15,8]],S:[.73,.5,.6,1.39],T:[[.78,-.37,.5],[.46,-.59,.66],[.06,-.66,.75]],c:.5}}, // Rooster: index, middle, little and thumb tips together, ring fingers bent
  dog:{g:[.34,.1,0],e:[.68,-.7,.6],R:{p:[.033,-.051,.006],f:[-.974,-.065,-.218],u:[.066,.836,-.545],F:[[81,96,64],[82,97,65],[80,97,65],[77,94,63]],S:[.08,.1,.1,.07],T:[[.57,-.5,.65],[.11,-.68,.72],[-.9,-.38,.2]],c:1},
    L:{p:[-.025,.087,.006],f:[.988,-.074,-.136],u:[.023,.938,-.346],F:[[8,8,5],[8,8,5],[8,8,5],[8,8,5]],S:[-.05,0,-.15,-.1],T:[[.55,-.12,.82],[.25,0,.97],[.12,.05,.99]],c:0}}, // Dog: left hand spread, laid over the right fist
  boar:{g:[.1,0,0],e:[.8,-.02,.7],R:{p:[.176,-.025,-.027],f:[-.341,-.775,-.532],u:[.07,.543,-.837],F:[[32,62,30],[20,56,30],[28,56,30],[30,54,30]],S:[-.5,-.04,-.1,-.1],T:[[.51,-.21,.83],[.1,-.14,.99],[-.22,-.06,.97]],c:.6}} // Boar: both wrists bent, ten fingers pointing down, index fingers side by side
};
