// Blueprint of Woodclad: the body from the game's own shapes, with the proposed helmet of head.bake.ts. Redraw: node docs/bosses/wooden/source/draw.mjs
import {duData} from '../../../../src/bosses/wooden/body.bake.ts';import {HEAD} from './head.bake.ts';
type V=number[];const add=(a:V,b:V)=>a.map((v,i)=>v+b[i]),sub=(a:V,b:V)=>a.map((v,i)=>v-b[i]),mul=(a:V,k:number)=>a.map(v=>v*k),dot=(a:V,b:V)=>a.reduce((s,v,i)=>s+v*b[i],0),len=(a:V)=>Math.sqrt(dot(a,a)),norm=(a:V)=>mul(a,1/len(a)),cross=(a:V,b:V)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mat=(x:V,y:V,z:V,p:V)=>new Float32Array([...x,0,...y,0,...z,0,...p,1]),mm=(a:ArrayLike<number>,b:ArrayLike<number>)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const frame=(z:V,up:V)=>{z=norm(z);const x=norm(cross(up,z));return[x,cross(z,x),z]};
const VS=`#version 300 es
in vec3 aP,aN;in float aA;uniform mat4 uVP,uL;out vec3 vW,vN,vL,vLN,vH;out float vA;void main(){vec4 w=uL*vec4(aP,1);vL=aP;vLN=aN;vW=w.xyz;vN=mat3(uL)*aN;vA=aA;vH=vec3(0);gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;in vec3 vW,vN,vL,vLN,vH;in float vA;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform int uPart;uniform mat3 uR;
#define C(r,g,b) (vec3(r,g,b)/255.)
#define INK C(44.,50.,104.)
#define INK2 C(70.,79.,148.)
#define RED C(190.,30.,46.)
#define RED2 C(116.,22.,42.)
#define GOLD C(234.,182.,96.)
#define WOOD C(158.,98.,54.)
#define STEEL C(92.,97.,124.)
float ln(float d,float w){return smoothstep(w,w*.45,abs(d));}
float blade(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(r1,r2,t);}
float edge(float X){float k=max(0.,X-.10);return -.070+5.2*k*k+.068*exp(-X*X/.0013);}
float crease(vec2 q,vec2 a,vec2 b,vec2 c,vec2 d){return min(blade(q,a,b,0.,0.),min(blade(q,b,c,0.,0.),blade(q,c,d,0.,0.)));}
float lipY(float X){return -.180-3.2*X*X;}float mouth(float X,float y){float c=abs(y-lipY(X));return X>.070?length(vec2(X-.070,c)):c-.015*sqrt(1.-pow(X/.070,4.));}
vec3 paint(vec3 p,out float e){e=0.;vec3 a=INK;float X=abs(p.x),q=length(p.xz+vec2(0.,.02)),an=atan(p.x,p.z+.02);
  if(uPart==0){float k=length(p.xy-vec2(0.,.30));bool f=p.z>.1;
    if(p.y<.10){float r=fract((p.y+.72)/.15);a=mix(a,RED,ln(fract(atan(p.x,p.z)*3.342)-.5,.13)*step(r,.84)*step(.16,r));a=mix(a,GOLD,ln(r-.93,.07));}
    a=mix(a,GOLD,ln(p.y-.10,.020));if(p.y>.80)a=C(30.,30.,52.);
    if(f){a=mix(a,GOLD,smoothstep(.175,.165,k)*smoothstep(.112,.122,k));if(k<.120)e=1.;a=mix(a,GOLD,ln(X-.02,.010)*step(.50,p.y)*step(p.y,.78));}
  }else if(uPart==1){ // bowl, band, rim, peak
    if(p.y>.088){a=INK2;if(X<.043)a=RED;a=mix(a,GOLD,ln(X-.038,.007));if(p.y>.335)a=GOLD;}
    float f=p.y-.062-.10*X+.42*max(0.,q-.27);if(p.z>.02&&q>.28&&abs(f)<.03)a=mix(INK,GOLD,smoothstep(.030,.022,abs(q-.375+.10*X)));
    else if(p.y<.092)a=mix(INK,GOLD,ln(p.y-.084,.009));
  }else if(uPart==2){ // neck guard
    vec2 k=vec2((X-.335)*.82-(p.z-.115)*.57,p.y+.012);if(abs((X-.335)*.57+(p.z-.115)*.82)<.022&&max(abs(k.x),abs(k.y))<.072){float d=max(abs(k.x),abs(k.y));a=mix(INK2,GOLD,step(.053,d));a=mix(a,GOLD,ln(length(k)-.028,.007));a=mix(a,RED,step(length(k),.022));}
    else{float r=fract((.035-p.y)/.100);a=mix(a,RED,ln(fract(an*7.)-.5,.17)*step(.14,r)*step(r,.80));a=mix(a,GOLD,smoothstep(.84,.88,r)*step(p.y,.02));}
  }else if(uPart==3){a=GOLD;float s=length(p.xy-vec2(0.,.125));if(s<.064&&p.z>.235)a=s>.052?GOLD:s>.040?RED:GOLD;
  }else if(uPart==4){float l=p.y-edge(X),m=mouth(X,p.y); // face guard
    a=INK2;if(l<0.&&p.z>-.10){float k=min(min(blade(vec2(X,p.y),vec2(.046,-.088),vec2(.082,-.100),0.,0.),crease(vec2(X,p.y),vec2(.082,-.100),vec2(.104,-.130),vec2(.110,-.172),vec2(.094,-.222))),crease(vec2(X,p.y),vec2(.118,-.080),vec2(.148,-.106),vec2(.156,-.144),vec2(.142,-.190))+.003);a=mix(RED,RED2,.75*exp(-k*k/.00011)*step(.08,p.z));if(l>-.017)a=GOLD;
      if(p.z>.10){if(m<.0125)a=GOLD;if(m<.001)a=C(20.,12.,30.);}}
    else if(blade(vec2(X,p.y),vec2(.046,-.030),vec2(.142,.004),.0155,.0225)<0.&&p.z>.10)e=1.;
  }else if(uPart==5){float r=fract((-.272-p.y+1.1*p.x*p.x)/.056);a=mix(a,RED,ln(fract(atan(p.x,p.z-.03)*5.)-.5,.17)*step(.16,r)*step(r,.74));a=mix(a,GOLD,smoothstep(.78,.83,r));
  }else if(uPart==6){float r=fract((p.y+.63)/.13);a=mix(a,RED,ln(fract(atan(p.z,p.x+.12)*3.5)-.5,.15)*step(.2,r)*step(r,.78)*step(0.,p.x));a=mix(a,GOLD,ln(r-.90,.10)*step(0.,p.x+.08));
  }else if(uPart==7)a=abs(p.z-.50)<.040?STEEL:WOOD;
  else if(uPart==8){if(p.z>.735)a=STEEL;else{a=mix(a,RED,ln(fract(p.z*8.)-.5,.14)*step(p.y,-.02)*step(.2,p.z)*step(p.z,.58));a=mix(a,GOLD,max(ln(p.z-.66,.030),ln(p.z-.16,.022)));}}
  else{float s=cos(atan(p.x,p.z)*9.);a=mix(RED2,INK,smoothstep(-.10,.0,s));a=mix(a,GOLD,ln(fract(-p.y/.30)-.94,.03)*smoothstep(-.1,.2,s));}
  return a;}
void main(){float e;vec3 c=paint(vL,e);if(e>.5)c=C(255.,214.,96.);o=vec4(c,float(uPart+1)/16.);o1=vec4(normalize(vN)*uR,dot(vW,uR[2]));}`;
const BVS=`#version 300 es
in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0,1);}`,LFS=`#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uPx;uniform float uW;
void main(){vec2 t=uPx;vec4 a=texture(uA,vP),b=texture(uB,vP);float big=0.,mid=0.,thin=0.,det=0.;
  for(int i=0;i<16;i++){float g=float(i)*.3926991;vec2 d=vec2(cos(g),sin(g));vec4 A=texture(uA,vP+d*t*uW*2.3);if((A.a>0.)!=(a.a>0.))big=1.;}
  for(int i=0;i<8;i++){float g=float(i)*.3926991;vec2 d=vec2(cos(g),sin(g))*t*uW;vec4 A=texture(uA,vP+d*1.25),C=texture(uA,vP-d*1.25),B=texture(uB,vP+d*1.25),D=texture(uB,vP-d*1.25);
    if(a.a>0.&&A.a>0.&&C.a>0.){if(abs(B.w+D.w-2.*b.w)>.030)mid=1.;if(abs(A.a-C.a)>.02)thin=1.;if(dot(normalize(B.xyz),normalize(D.xyz))<.72)thin=1.;vec3 q=abs(texture(uA,vP+d*.7).rgb-texture(uA,vP-d*.7).rgb);if(max(q.r,max(q.g,q.b))>.11)det=1.;}}
  float l=max(max(big,mid*.95),max(thin*.72,det*.50));vec3 f=a.rgb;float vi=step(.99,f.r);f*=mix(.74+.26*max(dot(normalize(b.xyz+1e-5),normalize(vec3(-.45,.6,.65))),0.),1.,vi);
  vec3 c=mix(f,vec3(.93,.97,1.),l);float al=max(l,a.a>0.?.90:0.);o=vec4(c*al,al);}`;
const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})!;
const prog=(v:string,f:string)=>{const p=gl.createProgram()!;for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]as[number,string][]){const h=gl.createShader(t)!;gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)!);gl.attachShader(p,h)}['aP','aN','aA'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);return{p,u:(n:string)=>gl.getUniformLocation(p,n)}};
const P=prog(VS,FS),LP=prog(BVS,LFS),NAMES=['torso','bowl','neck','horns','face','throat','pad','up','fore','skirt'],mesh:Record<string,{v:WebGLVertexArrayObject,n:number}>={};
for(const k of NAMES){const r=k in HEAD?HEAD[k as keyof typeof HEAD]():duData(k),d={P:new Float32Array(r.P),N:new Float32Array(r.N),A:new Float32Array(r.A),I:new Uint32Array(r.I)},v=gl.createVertexArray()!;gl.bindVertexArray(v);([[d.P,3],[d.N,3],[d.A,1]]as[Float32Array,number][]).forEach(([a,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.I,gl.STATIC_DRAW);mesh[k]={v,n:d.I.length}}
const quad=gl.createVertexArray()!;gl.bindVertexArray(quad);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
/* Standing, arms low so they hide nothing. Same joints as duParts() in src/bosses/wooden/body.ts */
const X:V=[1,0,0],Y:V=[0,1,0],Z:V=[0,0,1],HEADS=['bowl','neck','horns','face','throat'],items:[string,Float32Array][]=[['torso',mat(X,Y,Z,[0,0,0])],...HEADS.map(k=>[k,mat(X,Y,Z,[0,1.10,.03])]as[string,Float32Array]),['skirt',mat(X,Y,Z,[0,-.62,0])]];
const L1=.66,L2=.92;for(const s of[-1,1]){const Sh=[s*.56,.63,-.02],F=[s*.74,-.62,.50],d=sub(F,Sh),l=len(d),z=norm(d),c=(L1*L1+l*l-L2*L2)/(2*L1*l);let po=[s*.80,-.75,-.25];po=norm(sub(po,mul(z,dot(po,z))));
  const E=add(Sh,add(mul(z,L1*c),mul(po,L1*Math.sqrt(1-c*c)))),U=frame(sub(E,Sh),[0,1,.01]),W=frame(sub(F,E),norm(sub(Y,mul(po,.55))));
  items.push(['up',mat(mul(U[0]!,s),U[1]!,U[2]!,Sh)],['fore',mat(mul(W[0]!,s),W[1]!,W[2]!,E)],['pad',mat([s,0,0],Y,Z,add(Sh,[s*.03,.06,0]))])}
gl.getExtension('EXT_color_buffer_float');
/* Orthographic view: px per unit k, screen centre (cx,cy) in units */
export function plate(to:HTMLCanvasElement,yaw:number,k:number,cx:number,cy:number,list=items){const S=2,w=to.width*S,h=to.height*S;cv.width=w;cv.height=h;
  const x=[Math.cos(yaw),0,-Math.sin(yaw)],y=[0,1,0],z=[Math.sin(yaw),0,Math.cos(yaw)],sx=2*k/to.width,sy=2*k/to.height,VP=new Float32Array([x[0]*sx,y[0]*sy,-z[0]/4,0,x[1]*sx,y[1]*sy,-z[1]/4,0,x[2]*sx,y[2]*sy,-z[2]/4,0,-cx*sx,-cy*sy,0,1]);
  const T=[gl.RGBA8,gl.RGBA16F].map(f=>{const t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t});
  const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);T.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(P.p);gl.uniformMatrix4fv(P.u('uVP'),false,VP);gl.uniformMatrix3fv(P.u('uR'),false,[...x,...y,...z]);
  for(const[n,m]of list){gl.uniform1i(P.u('uPart'),NAMES.indexOf(n));gl.uniformMatrix4fv(P.u('uL'),false,m);gl.bindVertexArray(mesh[n].v);gl.drawElements(gl.TRIANGLES,mesh[n].n,gl.UNSIGNED_INT,0)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(LP.p);T.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(LP.u('uA'),0);gl.uniform1i(LP.u('uB'),1);gl.uniform2f(LP.u('uPx'),1/w,1/h);gl.uniform1f(LP.u('uW'),S*.85);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3);
  const c=to.getContext('2d')!;c.imageSmoothingQuality='high';c.drawImage(cv,0,0,to.width,to.height);T.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(rb)}
/* ── The sheet: 2400 x 1980, the four views at one scale and on one floor line, the helmet larger below ── */
const K=222,W=2400,TOP=196,top=1.85,FLOOR=-3.02,Yp=(y:number)=>TOP+(top-y)*K,CW=600,CHh=Math.ceil((top-FLOOR)*K)+24,DPR=2;
const sheet=document.querySelector<HTMLElement>('#bp')!,svg=document.querySelector<SVGSVGElement>('#ink')!;let s='';
const T=(x:number,y:number,t:string,z=22,a='start',o='')=>{s+=`<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" ${o}>${t}</text>`},L=(x1:number,y1:number,x2:number,y2:number,o='')=>{s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${o}/>`};
const VIEWS=[{yaw:0,x:520,n:'FRONT',d:'what the player sees'},{yaw:Math.PI,x:1060,n:'BACK',d:'neck guard down to the shoulders'},{yaw:Math.PI/2,x:1590,n:'ITS LEFT SIDE',d:''},{yaw:-Math.PI/2,x:2080,n:'ITS RIGHT SIDE',d:''}];
const place=(c:HTMLCanvasElement,x:number,y:number,w:number,h:number)=>{c.width=w*DPR;c.height=h*DPR;c.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;sheet.insertBefore(c,svg)};
const hs:[number,string][]=[[1.80,'Horns'],[1.465,'Helmet'],[.79,'Chin'],[.69,'Shoulders'],[.30,'Core'],[.10,'Belly'],[-.62,'Skirt'],[FLOOR,'Floor']];
L(60,Yp(FLOOR),W-60,Yp(FLOOR),'class="floor"');
for(const[y,n]of hs){if(y>FLOOR)L(216,Yp(y),W-60,Yp(y),'class="guide"');T(204,Yp(y)+(y===FLOOR?-10:n==='Chin'?0:n==='Shoulders'?14:7),n,20,'end')}
for(const v of VIEWS){const c=document.createElement('canvas');place(c,v.x-CW/2,TOP-12,CW,CHh);plate(c,v.yaw,K*DPR,0,top+12/K-CHh/2/K);L(v.x,TOP-30,v.x,Yp(FLOOR)+26,'class="axis"');T(v.x,Yp(FLOOR)+60,v.n,28,'middle','class="b"');T(v.x,Yp(FLOOR)+90,v.d,20,'middle','class="q"')}
{const A=Yp(1.80),B=Yp(FLOOR);L(92,A,92,B,'class="dim" marker-start="url(#ar)" marker-end="url(#ar)"');s+=`<text transform="translate(83 ${(A+B)/2}) rotate(-90)" font-size="20" text-anchor="middle" class="halo">height 4.82</text>`}
/* callouts: a dot on the part, a line, the words */
const call=(x:number,y:number,tx:number,ty:number,t:string,a='start')=>{s+=`<path d="M${x} ${y}L${a==='start'?tx-8:tx+8} ${ty-7}" class="lead"/><circle cx="${x}" cy="${y}" r="4.5"/>`;T(tx,ty,t,21,a,'class="halo"')};
/* the helmet, three views */
const y0=1420,HK=370,HW=350,HH=474,HY=.155,heads=items.filter(i=>HEADS.includes(i[0])),HV=[{yaw:0,x:296,n:'Front'},{yaw:-.65,x:725,n:'Three quarters'},{yaw:Math.PI/2,x:1085,n:'Side'}];
T(60,y0+4,'HELMET, CLOSED OVER THE WHOLE FACE',26,'start','class="b"');
for(const v of HV){const c=document.createElement('canvas');place(c,v.x-HW/2,y0+12,HW,HH);plate(c,v.yaw,HK*DPR,0,1.10+HY,heads);T(v.x,y0+HH+28,v.n,20,'middle','class="q"')}
const num=(n:number,i:number,p:V,tx:number,ty:number)=>{const v=HV[i]!,x=v.x+(p[0]!*Math.cos(v.yaw)-(p[2]!+.03)*Math.sin(v.yaw))*HK,y=y0+12+HH/2-(p[1]!-HY)*HK;
  s+=`<path d="M${x} ${y}L${tx} ${ty}" class="lead"/><circle cx="${x}" cy="${y}" r="4.5"/><circle cx="${tx}" cy="${ty}" r="15" class="tag"/>`;T(tx,ty+7,String(n),19,'middle','class="tagt"')};
num(1,0,[.0,.012,0],500,1660);num(3,0,[.15,-.16,0],500,1790);num(2,0,[-.115,-.012,0],84,1660);num(4,0,[-.036,-.172,0],84,1790);num(5,0,[-.13,-.335,0],84,1850);num(6,2,[0,-.13,-.27],1262,1700);
const nx=1310;['After the iron masks of real armor','Upper plate runs on from the helmet','Glowing eye slits','War mask: edge sags under the eyes','Creased cheeks and a grim mouth','Throat guard, three curved plates','Neck guard, three laced plates'].forEach((t,i)=>{const y=y0+44+i*50;if(!i){T(nx-14,y,t,21,'start','class="b2"');return}s+=`<circle cx="${nx}" cy="${y-7}" r="15" class="tag"/>`;T(nx,y,String(i),19,'middle','class="tagt"');T(nx+26,y,t,20)});
/* colors */
const bx=1710;T(bx,y0+4,'COLORS AND MATERIALS',26,'start','class="b"');
([['#2c3268','Blue-black lacquer: armor'],['#464f94','Lighter lacquer: bowl, brow'],['#be1e2e','Red lacquer and cords'],['#eab660','Gold: horns, rims, edges'],['#9e6236','Bare wood: upper arms'],['#5c617c','Dark steel: fists, elbows'],['#ffd660','Glow: eyes, core']]as[string,string][]).forEach(([c,t],i)=>{const x=bx+(i%2)*335,y=y0+28+(i>>1)*50;s+=`<rect x="${x}" y="${y}" width="36" height="36" rx="4" fill="${c}" stroke="#e8f1ff" stroke-width="1.5"/>`;T(x+48,y+25,t,18.5)});
const by=y0+290;s+=`<rect x="${bx}" y="${by}" width="${W-60-bx}" height="186" class="box"/><path d="M${bx} ${by+98}H${W-60}M${bx+325} ${by+98}V${by+186}" class="box"/>`;
T(bx+26,by+46,'WOODCLAD',32,'start','class="b"');T(bx+26,by+80,'Boss 1, new helmet on the body of today',22);
([['Projection','Orthographic, game units'],['Status','Waiting for approval']]as[string,string][]).forEach(([a,b],i)=>{const x=bx+26+i*325,y=by+130;T(x,y,a,18,'start','class="q"');T(x,y+32,b,22)});
svg.insertAdjacentHTML('beforeend',s);document.body.dataset.ready='1';
