/* ───── Aqua Serpent, dragon part: the body is a long water tube sliding along the flight path, the head is sculpted from SDF primitives, the lower jaw can open, the mane, whiskers and crest are ribbons of water ─────
   The whole dragon runs along a single curve (AD_WAY): wherever the head is on the path, the body lies behind it over exactly that distance, so rising, coiling and pouncing are all one continuous motion */
// @ts-nocheck
import {clamp,lerp} from '../../core/base.ts';
import {add,cross,dot,len,m3m,mat,mix3,mul,norm,sub} from '../../core/math.ts';
import {STAR_VS,bgVAO,draw,gl,glc,grid,keptMesh,program} from '../../engine/webgl.ts';
import {spPx,view} from '../../engine/view.ts';
import {handAt} from '../../stances/barehand.ts';
import {ease,fin} from '../finisher.ts';
import {OS_N3} from '../shared/targets.ts';
import {osHash} from '../orbital/hash.bake.ts';
import {AQ_Y} from './serpent.ts';
import {AD_EYE} from './dragon.bake.ts';
import {AQ,aqBack} from './timing.bake.ts';
/* Shared by the whole move, placed in the file loaded first: lake surface depth, moon direction, water palette */
export const AQ_G=1.62,AQ_MOON=norm([.16,.235,-1]);
export const AQ_COL=`const vec3 DEEP=vec3(.004,.030,.085),NAVY=vec3(.010,.120,.205),BLU=vec3(.022,.355,.530),CYA=vec3(.200,.760,.930),ICE=vec3(.780,.950,.985);`; // do not let any channel be exactly 1, see the note at OS_FX
export const AD={LEN:33,way:null,run:null,head:[],jaw:null,tex:null,N:150,rows:20,TUA:8,d:null};
const AD_WAY=[[1.5,-8.5,-6.4],[1.35,-4.6,-5.0],[1.2,-1.9,-4.3],[1.3,.7,-4.2],[.5,2.7,-4.0],[-1.5,3.3,-4.0],[-3.5,2.2,-4.4],[-3.9,.2,-5.2],[-2.0,-.85,-6.0],[1.0,-.6,-6.6],[3.7,.3,-6.2],[4.6,2.0,-5.2],[3.6,2.75,-3.9],[2.0,1.05,-2.3], // rise from the lake, make one large loop behind the bag, head reaching out to the right of the bag
  [1.35,1.30,.4],[.45,1.50,3.0],[0,1.75,5.6],[0,2.2,9],[0,3.2,18],[0,6,60]], // then fly straight toward the viewer, skimming just overhead and out behind. From [.45..] on these are for a camera that has not stepped back, adWay moves them
  AD_RUN=[[0,4.4,62],[0,2.9,40],[0,1.9,24],[-.25,1.45,16.5],[-.75,1.10,11],[-1.45,.62,8.6],[-.95,-.25,6.7],[.65,-.66,5.3],[2.15,-.22,3.9],[2.35,.72,2.3],[1.05,.66,1.25],[0,.13,.55],[.02,.10,-3.0],[.02,.4,-9]]; // from right behind the viewer (who stands at z=11, see aqBack), past the left shoulder, across the picture low over the lake so its side shows, up on the right and round into the bag
export const AD_BY=4,AD_HIT=11; // the points of AD_RUN at the viewer and at the bag
export const adX=()=>clamp(view.tan*view.aR*9/5.6,.40,1); // in portrait the loop narrows, the dragon head rears high above the bag
export function adCurve(K){ // connect the points with Catmull-Rom then divide into equal distances. mark: which distance each point is at
  const P=[],at=(i,t)=>{const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)];return[0,1,2].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t))};
  const S=[0],Q=[at(0,0)],mark=[0];for(let i=0;i<K.length-1;i++){for(let k=1;k<=24;k++){const p=at(i,k/24);S.push(S[S.length-1]+len(sub(p,Q[Q.length-1])));Q.push(p)}mark.push(S[S.length-1])}
  const L=S[S.length-1],n=Math.ceil(L/.05);for(let i=0,j=0;i<=n;i++){const s=L*i/n;while(j<S.length-2&&S[j+1]<s)j++;P.push(mix3(Q[j],Q[j+1],clamp((s-S[j])/(S[j+1]-S[j]||1),0,1)))}
  const T0=norm(sub(P[0],P[1]));return{L,mark,on:s=>{if(s<0)return add(P[0],mul(T0,-s));const x=clamp(s/L,0,1)*n,i=Math.min(n-1,x|0);return mix3(P[i],P[i+1],x-i)}};
}
export const adTall=()=>(1-adX())/.6; // 0: landscape, 1: phone held in portrait
export const adWay=()=>{const X=adX();if(!AD.way||Math.abs(AD.way.X-X)>.01){const v=adTall(),up=[[.85,3.0,-1.8],[.5,2.5,.6],[.18,1.9,3.0]];const b=aqBack(AQ.PASS);AD.way=adCurve(AD_WAY.map((p,i)=>{if(i>14)p=[p[0],p[1],p[2]+b*(i>15?1:.5)];const q=i>13?p:[p[0]*X,p[1]+(i>2?1.2*v:0),p[2]];return i>12&&i<16?mix3(q,add(up[i-13],[0,0,i>14?b*.5:0]),v):q}));AD.way.X=X}return AD.way},adOn=s=>adWay().on(s),adRun=(X=adX())=>{const k=X.toFixed(2);return(AD.run||(AD.run={}))[k]||(AD.run[k]=adCurve(AD_RUN.map((p,i)=>i>AD_BY&&i<AD_HIT?[p[0]*X,p[1],p[2]]:p)))};
const adRad=s=>s<0?.30:(.44+.38*ease(s,.2,7)-.20*ease(s,13,24)-.54*ease(s,23,AD.LEN))*(1+.05*Math.sin(s*1.9)); // girth along the body, from neck down to tail

export function adMeshes(i){ // built gradually: four slices of the upper head (overlapping by two grid cells), lower jaw, body tube
  for(const j of[0,1,2,3])if((i==null||i===j)&&!AD.head[j])AD.head[j]=keptMesh('dragon',[j]);if((i==null||i===4)&&!AD.jaw)AD.jaw=keptMesh('dragon',[4]);
  if((i==null||i===5)&&!AD.tube){AD.tube=grid(AD.N-1,30,(u,v)=>[[u,v,0],[0,0,1]]);AD.thin=grid(47,8,(u,v)=>[[u,v,0],[0,0,1]]);AD.fin=grid(AD.N*2-1,5,(u,v)=>[[u,v,1],[0,0,1]]);AD.veil=grid(AD.N-1,7,(u,v)=>[[u,v,2],[0,0,1]])}
}
const AD_VS=`#version 300 es
precision highp float; precision highp sampler2D; in vec3 aP,aN; in float aA; uniform mat4 uVP,uM; uniform sampler2D uW; uniform highp int uKind,uRow; uniform vec4 uL; uniform float uTm; // uW: spine table, one row per ribbon: (center, radius), (back side, distance along path); uL: segment count, tail taper, crest length, water curtain length
out vec3 vW,vN,vL; out vec4 vS; // vS: distance along the body, angle around the body, radius, crevice shadow
vec4 rd(float u,int k){ float x=u*(uL.x-1.),i=floor(x); ivec2 a=ivec2(int(i)*2+k,uRow),b=ivec2(int(min(i+1.,uL.x-1.))*2+k,uRow); return mix(texelFetch(uW,a,0),texelFetch(uW,b,0),x-i); }
void main(){
  if(uKind==0){ vec4 w=uM*vec4(aP,1); vW=w.xyz; vN=normalize(mat3(uM)*aN); vL=aP; vS=vec4(0,0,length(uM[0].xyz),aA); gl_Position=uVP*w; return; }
  float e=.5/(uL.x-1.); vec4 c=rd(aP.x,0),h=rd(aP.x,1); vec3 T=normalize(rd(min(aP.x+e,1.),0).xyz-rd(max(aP.x-e,0.),0).xyz),U=normalize(h.xyz-T*dot(h.xyz,T)),X=cross(U,T); float r=c.w,s=h.w; vec3 p,n;
  if(aP.z<.5){ float a=aP.y*6.2831853; n=X*cos(a)+U*sin(a); p=c.xyz+n*r*(1.+.05*sin(s*2.6-uTm*5.+a*2.)); vS=vec4(s,a,r,1.); }
  else if(aP.z<1.5){ float k=aP.y,tooth=abs(fract(s*1.15)-.5)*2.,ht=uL.z*(.30+.85*pow(1.-tooth,1.3))*smoothstep(0.,.10,r)*r; p=c.xyz+U*(r*.88+ht*k)+T*ht*k*k*1.05+X*sin(s*3.-uTm*7.+k*2.)*.10*ht*k; n=X; vS=vec4(s,k,r,tooth); }
  else{ float k=aP.y,ht=uL.w*(.45+.75*fract(sin(floor(s*1.7)*12.9)*43758.5)); p=c.xyz+vec3(0.,-r*.72-ht*k-ht*k*k*.6,0.)+X*sin(s*4.+k*2.-uTm*4.)*.10*r+T*k*k*ht*.35; n=normalize(X+T*.4*sin(s*7.+uTm*3.)); vS=vec4(s,k,r,ht); }
  vW=p; vN=n; vL=p; gl_Position=uVP*vec4(p,1);
}`;
const AD_FS=`#version 300 es
precision highp float; precision highp int; in vec3 vW,vN,vL; in vec4 vS; out vec4 o; uniform vec2 uRes; uniform vec3 uCam; uniform mat3 uAx; uniform highp int uKind; uniform float uTm,uA,uLit; uniform vec4 uCl; uniform sampler2D uN,uSc; // uA: how much has taken shape; uLit: glow from inside out; uCl: below this height it is submerged in the lake, the body section that has stabbed into the bag is gone, from which distance the tail is gone
${OS_N3}
${AQ_COL}
void main(){
  if(vW.y<uCl.x||uKind>0&&uKind<4&&vS.x<uCl.y)discard; vec3 d=vW-uCam,v=-normalize(d),n=normalize(vN); float dist=length(d); if(dot(n,v)<0.)n=-n; float T=uTm,s=vS.x,r=vS.z; vec3 c; float foam=0.,al=1.,ln=0.,wet=.6; vec3 g0=n;
  if(uKind==2||uKind==3){ // back crest and hanging water curtain: thin ribbons, edges torn along the grain
    float k=vS.y,st=uKind==2?n3(vec3(s*7.,k*2.2-T*3.,3.)):n3(vec3(s*9.,k*1.3-T*4.2,7.)),st2=uKind==2?n3(vec3(s*17.,k*4.-T*5.,1.)):n3(vec3(s*23.,k*3.-T*7.,2.)),m=st*.62+st2*.38; al=uKind==2?smoothstep(.0,.16,1.02-k-.55*m*k):smoothstep(.0,.42,m*1.15-.28-k*.55)*.72*smoothstep(0.,.12,k); if(al<.03)discard; foam=uKind==2?smoothstep(.52,.95,k+.35*(m-.5)):smoothstep(.42,.72,m+.25*k)*.9; n=normalize(n+uAx[1]*(st-.5)*1.2); }
  else if(uKind==0){ vec3 q=vL; vec2 w=normalize(q.xy-vec2(0.,.05)+1e-4); float z1=n3(vec3(w*2.6,q.z*2.6+T*2.4)),z2=n3(vec3(q.xy*13.,q.z*4.6+T*3.6)),z3=n3(vec3(q.xy*27.,q.z*8.+T*5.)); vec3 f=vec3(z1,z2,z3)-.5; n=normalize(n+f*vec3(.55,.55,.40)); wet=z2*.6+z3*.4; foam=smoothstep(.55,.70,z1*.30+z2*.42+z3*.28+.10*smoothstep(.1,-.7,q.z))*.95; foam=max(foam,smoothstep(-.62,-1.05,vL.z)*.7); }
  else{ // body: overlapping scales on both sides of the back, transverse segments on the belly, water grain flowing toward the tail
    float a=vS.y,up=sin(a),q=s+T*.0,w=clamp(r*3.,.3,1.); if(uKind==1){ vec2 k=vec2(s*3.1,a*13./6.2831853); k.x+=.5*mod(floor(k.y),2.); vec2 f=fract(k)-vec2(.5,.5); float e=length(vec2(f.x*.95+.18*(1.-4.*f.y*f.y)*.5,f.y)),sc=smoothstep(.40,.50,e)*smoothstep(-.55,-.10,up); ln=sc*.8*w; vec3 X=normalize(cross(n,uAx[1])); n=normalize(n+X*f.x*.55*smoothstep(-.55,-.10,up)*w+cross(X,n)*f.y*.40*smoothstep(-.55,-.10,up)*w); float pl=abs(fract(s*2.2)-.5)*2.; ln=max(ln,smoothstep(.80,.95,pl)*smoothstep(-.60,-.85,up)*.8); }
    float z1=n3(vec3(cos(a)*2.1,sin(a)*2.1,s*1.5+T*3.6)),z2=n3(vec3(cos(a)*5.,sin(a)*5.,s*3.1+T*6.2)),z3=n3(vec3(cos(a)*11.,sin(a)*11.,s*4.2+T*8.)); n=normalize(n+(vec3(z1,z2,z3)-.5)*.62); float z4=n3(vec3(cos(a)*7.,sin(a)*7.,s*.9+T*5.)); foam=smoothstep(.55,.72,z1*.32+z2*.26+z3*.18+z4*.24+(uKind==1?.09*abs(cos(a)):.12)); }
  float nv=max(dot(n,v),0.),th=(uKind==2||uKind==3?.16:nv*1.5)*min(r*(uKind==0?.55:1.),1.2)*1.6; vec2 nn=vec2(dot(n,uAx[0]),dot(n,uAx[1])),uv=gl_FragCoord.xy/uRes; vec3 bg=texture(uSc,uv-nn*(.018+.045*min(th,1.))*vec2(uRes.y/uRes.x,1.)*min(1.6,7./dist)).rgb;
  float bk=pow(max(dot(-v,vec3(${AQ_MOON.map(v=>v.toFixed(4))})),0.),5.),e=1.-nv,top=n.y*.5+.5; c=bg*exp(-th*vec3(1.75,.62,.52)); const vec3 TEAL=vec3(.050,.262,.325),LOW=vec3(.008,.050,.070),UP=vec3(.022,.135,.170); c+=mix(LOW,UP,.25+.45*top)*(1.-exp(-th*2.6))*.80+TEAL*(1.-exp(-th*1.3))*(.16+.75*bk+.42*top); // color taken from the lake water: darker where thick, clear and bright where the moon shines from behind
  const vec3 RIM=vec3(.300,.700,.800); c+=RIM*pow(e,3.0)*(.20+.45*bk); c=mix(c,vec3(.42,.72,.84),min(.03+.97*pow(e,4.5),1.)*smoothstep(-.3,.7,n.y)*.75); c*=1.-.30*ln; c+=RIM*ln*(.03+.16*e+.16*uLit)*top; c+=(TEAL*.7+RIM*.32)*uLit*(.18+pow(e,1.5)); if(uKind==0){ float ao=vS.w*vS.w; c*=mix(vec3(.10,.17,.26),vec3(1.),ao); c+=vec3(.55,.86,.92)*smoothstep(.55,.95,vS.w)*pow(top,3.)*(.10+.55*smoothstep(.45,.62,wet)); }
  c=mix(vec3(dot(c,vec3(.22,.60,.18))),c,uKind==0?.80:.88); // tone down the harshness to match the lake water
  float s1=smoothstep(.925,.960,dot(n,normalize(v+normalize(vec3(-.35,.85,.35))))),s2=pow(max(dot(n,normalize(v+vec3(${AQ_MOON.map(v=>v.toFixed(4))}))),0.),60.); c+=vec3(.90,.97,.985)*(s1*.80*smoothstep(.40,.58,wet)+s2*.9); c=mix(c,vec3(.72,.91,.96)*(.42+.62*top),foam*(uKind==2||uKind==3?.85:.74));
  c=mix(c,vec3(.018,.070,.125),(1.-exp(-max(dist-6.,0.)*.030))*.55); if(uA<1.){ float m=n3(vW*3.1+vec3(0.,-T*1.6,0.))*.6+n3(vW*8.3+vec3(0.,-T*3.,0.))*.4,k=uA*1.25-m; if(k<0.)discard; c=mix(c,vec3(.75,.94,.97),smoothstep(.14,.0,k)); } // while gathering it spreads in patches, edges foaming
  al*=smoothstep(.35,1.05,dist); if(uKind>0&&uKind<4)al*=smoothstep(uCl.z,uCl.z-5.,s); o=vec4(max(c,0.)*al,al);
}`;
export const adP=program(AD_VS,AD_FS);
/* Eyes: two glowing water masses, vertical pupils, a halo and a horizontal light streak */
export const adEyeP=program(STAR_VS.replace('uniform vec4 uQ;','uniform vec4 uQ; uniform float uZ;').replace('uQ.zw,0,1)','uQ.zw,uZ,1)'),`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uK; // brightness, time, core size, angle
void main(){ float l=length(vP),c=cos(uK.w),s=sin(uK.w); vec2 q=vec2(c*vP.x-s*vP.y,s*vP.x+c*vP.y); float core=exp(-pow(length(q*vec2(1.,1.35))/uK.z,2.)*1.4),slit=exp(-pow(q.x/(uK.z*.20),2.))*smoothstep(uK.z*1.05,uK.z*.4,abs(q.y)),g=exp(-l*7.5)*.42+exp(-abs(q.y)*34.)*exp(-abs(q.x)*3.4)*.5; vec3 k=mix(vec3(.16,.66,.82),vec3(.86,.985,.99),smoothstep(.25,.95,core))*core*1.35; k*=1.-.80*slit*smoothstep(.35,.8,core); o=vec4((k+vec3(.14,.52,.66)*g)*uK.x*smoothstep(1.,.75,l),core*uK.x*.9); }`);
function adRow(row,P,n){ // write one spine ribbon into the table: P(i) returns {p, r, u, s}
  const d=AD.d;for(let i=0;i<n;i++){const q=P(i),k=(row*AD.N*2+i*2)*4;d[k]=q.p[0];d[k+1]=q.p[1];d[k+2]=q.p[2];d[k+3]=q.r;d[k+4]=q.u[0];d[k+5]=q.u[1];d[k+6]=q.u[2];d[k+7]=q.s}
}
/* q: {s: where on the flight path the head is, t, jaw: how far open, look: how much it turns to face the camera, eye: eye glow, a: how much has taken shape, k: size, off: offset, way: its own path (the small dragon when freshly gathered), len, lit, cut, lake} */
export function adPose(q){ // compute the spine, the head position and direction
  const on=q.way||adOn,R=q.k||1,L=q.len||AD.LEN,t=q.t,N=AD.N,off=q.off||[0,0,0],wob=q.wob??1,at=s=>{const x=on(q.s-s*R);const a=on(q.s-s*R+.12),b=on(q.s-s*R-.12),T=norm(sub(a,b)),X=norm(cross([0,1,.02],T)),Y=cross(T,X),w=.17*wob*R*ease(s,.3,4)*(1-.3*ease(s,18,26));return add(add(x,off),add(mul(X,w*Math.sin(s*.85-t*4.2)),mul(Y,w*.7*Math.cos(s*.72-t*3.5))))};
  const h0=at(0),h1=at(.30*R/R),T=norm(sub(h0,at(.5))),to=norm(sub(q.aim||[view.cam[0]*.3,-.15,view.cam[2]],h0)),f=norm(mix3(T,to,q.look||0)),x0=norm(cross([.10*Math.sin(t*1.3)*wob,1,0],f)),u0=cross(f,x0),cr=Math.cos(q.roll||0),sr=Math.sin(q.roll||0),x=add(mul(x0,cr),mul(u0,sr)),u=sub(mul(u0,cr),mul(x0,sr)),k=1.72*R*(q.hk||1);
  const M=mat(mul(x,k),mul(u,k),mul(f,k),add(h0,mul(f,.10*k)));return{at,M,f,u,x,k,R,L,h:h0,q};
}
export function adDraw(D,back=false){ // draw the dragon computed in D. Call osGrab() first so there is a frame behind to refract
  adMeshes();const{q,at,M,f,u,x,k,R,L}=D,N=AD.N,t=q.t;if(!AD.d){AD.d=new Float32Array(N*2*AD.rows*4)}
  const p=AD.pts=Array.from({length:N},(_,i)=>at(L*Math.pow(i/(N-1),1.12)));let U=u;const hb=add(D.h,mul(f,-.20*k)); // nape joining to the body
  for(let i=0;i<6;i++){const e=1-ease(i,0,6);p[i]=mix3(p[i],add(hb,mul(f,-i*.16*R)),e)}
  adRow(0,i=>{const T=norm(sub(p[Math.max(0,i-1)],p[Math.min(N-1,i+1)]));let v=sub(U,mul(T,dot(U,T)));const cv=sub(add(p[Math.max(0,i-3)],p[Math.min(N-1,i+3)]),mul(p[i],2));v=add(v,add([0,.05,0],mul(cv,-1.1/R)));U=norm(sub(v,mul(T,dot(v,T))));const s=L*Math.pow(i/(N-1),1.12);return{p:p[i],r:adRad(s*AD.LEN/L)*R*(q.thin||1)*(i<3?.86+.05*i:1),u:U,s}},N);
  const root=v=>handAt(M,v),n=48; // long whiskers and mane: roots attached to the face, the rest drifting along the body
  const strand=(row,a,dir,Ln,r,w,ph)=>{const A=root(a),d0=norm(add(add(mul(x,dir[0]),mul(u,dir[1])),mul(f,dir[2])));adRow(row,i=>{const e=i/(n-1),s=e*Ln*k,b=at(s*.9/R),c=add(A,mul(d0,s*(1-.45*e))),m=ease(e,.05,1)*.62,z=add(mix3(c,add(b,add(mul(x,dir[0]*.55*k),mul(u,(dir[1]*.6+.1)*k))),m),add(mul(x,w*k*e*Math.sin(e*7-t*6+ph)),mul(u,w*k*e*Math.cos(e*6-t*5+ph*1.7))));return{p:z,r:r*k*Math.pow(1-e,.7)*Math.min(1,.55+e*4),u,s:s*2+ph}},n)};
  strand(1,[.075,.06,.66],[.62,-.18,-.35],1.75,.030,.14,0);strand(2,[-.075,.06,.66],[-.62,-.18,-.35],1.75,.030,.14,2.2);
  [[.16,.20,-.30,.45,.55],[-.16,.20,-.30,-.45,.55],[0,.27,-.30,0,.85],[.25,.02,-.28,.85,.12],[-.25,.02,-.28,-.85,.12],[.20,-.10,-.24,.62,-.40],[-.20,-.10,-.24,-.62,-.40]].forEach((m,i)=>strand(3+i,m.slice(0,3),[m[3],m[4],-1],(1.15+.25*Math.sin(i*2.1))*(q.mane||1),.105,.085,i*1.3));
  if(q.run)for(let j=0;j<AD.TUA;j++){const h=i=>osHash(j*7.3+i*17),a0=j/AD.TUA*6.283+h(0)*.5,rr=1.15+.75*h(1);adRow(12+j,i=>{const e=i/(n-1)*q.run,z=lerp(view.cam[2]-.1,.40,e),a=a0+e*3.4-t*2.6,r=rr*(1-.76*e**1.2);return{p:[Math.cos(a)*r,Math.sin(a)*r*.82+lerp(.08,AQ_Y,e),z],r:(.022+.050*h(2)**2)*(1-.45*e)*Math.min(1,(1-i/(n-1))*4+.02),u:[0,1,0],s:e*7-t*9}},n)} // twisting streams of water rush in from behind, skim around the viewer and all pour into the bag
  gl.activeTexture(gl.TEXTURE7);if(!AD.tex){AD.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,AD.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,N*2,AD.rows,0,gl.RGBA,gl.FLOAT,null);for(const a of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST)}
  gl.bindTexture(gl.TEXTURE_2D,AD.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N*2,AD.rows,gl.RGBA,gl.FLOAT,AD.d);gl.activeTexture(gl.TEXTURE0);
  const c=adP.u;gl.useProgram(adP.p);gl.enable(gl.DEPTH_TEST);gl.uniformMatrix4fv(c.uVP,false,view.VP);gl.uniform1i(c.uW,7);gl.uniform1i(c.uN,4);gl.uniform1i(c.uSc,6);gl.uniform2f(c.uRes,glc.width,glc.height);gl.uniform3fv(c.uCam,view.cam);gl.uniformMatrix3fv(c.uAx,false,view.axes.flat());gl.uniform1f(c.uTm,t);gl.uniform1f(c.uA,q.a??1);gl.uniform1f(c.uLit,q.lit||0);gl.uniform4f(c.uCl,q.lake??-99,q.cut||0,q.tail??99,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const kind=(n,row,l)=>{gl.uniform1i(c.uKind,n);gl.uniform1i(c.uRow,row);if(l)gl.uniform4f(c.uL,...l)};
  if(!q.headless){kind(0,0,[N,0,0,0]);gl.uniformMatrix4fv(c.uM,false,M);AD.head.forEach(draw);const a=-(q.jaw||0)*.72,cs=Math.cos(a),sn=Math.sin(a),J=[1,0,0,0,cs,-sn,0,sn,cs],MJ=m3m([...M.slice(0,3),...M.slice(4,7),...M.slice(8,11)],J);gl.uniformMatrix4fv(c.uM,false,mat(MJ.slice(0,3),MJ.slice(3,6),MJ.slice(6,9),handAt(M,[0,-.085,-.06])));draw(AD.jaw)}
  kind(1,0,[N,0,0,0]);draw(AD.tube);kind(4,0,[48,0,0,0]);for(let i=q.headless?12:1;i<(q.run?12+AD.TUA:10);i++)if(i<10||i>11){gl.uniform1i(c.uRow,i);draw(AD.thin)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);kind(2,0,[N,0,1.25,0]);draw(AD.fin);if(!q.dry){kind(3,0,[N,0,0,.95*R]);draw(AD.veil)}gl.depthMask(true);gl.disable(gl.BLEND);
}
export function adEyes(D,v){ // v: how bright
  if(v<=0)return;const{M,k,f}=D;gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(adEyeP.p);gl.bindVertexArray(bgVAO);
  for(const s of[-1,1]){const p=handAt(M,[s*AD_EYE[0],AD_EYE[1],AD_EYE[2]]),out=norm([0,1,2].map(i=>M[i]*s*.80+M[4+i]*.22+M[8+i]*.55)),to=norm(sub(view.cam,p)),vis=ease(dot(out,to),-.12,.28);if(vis<=0||p[2]>view.cam[2]-.3)continue;const c=spPx(p),r=.42*k*c[2]*(.7+.3*v),m=view.VP,z=Math.min(p[2]+.45*k,view.cam[2]-.2);gl.uniform1f(adEyeP.u.uZ,(m[10]*z+m[14])/(m[11]*z+m[15]));gl.uniform4f(adEyeP.u.uQ,c[0]/glc.width*2-1,c[1]/glc.height*2-1,r/glc.width*2,r/glc.height*2);gl.uniform4f(adEyeP.u.uK,v*vis,fin.t,.150,s*.35);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
}