import {PARTS} from './body.bake.ts';import LAC from './lac-bird.svg?raw';import {bend} from './bend.mjs';
type V=number[];const add=(a:V,b:V)=>a.map((v,i)=>v+b[i]),sub=(a:V,b:V)=>a.map((v,i)=>v-b[i]),mul=(a:V,k:number)=>a.map(v=>v*k),dot=(a:V,b:V)=>a.reduce((s,v,i)=>s+v*b[i],0),len=(a:V)=>Math.sqrt(dot(a,a)),norm=(a:V)=>mul(a,1/len(a)),cross=(a:V,b:V)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mat=(x:V,y:V,z:V,p:V)=>new Float32Array([...x,0,...y,0,...z,0,...p,1]),mm=(a:ArrayLike<number>,b:ArrayLike<number>)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const frame=(z:V,up:V)=>{z=norm(z);const x=norm(cross(up,z));return[x,cross(z,x),z]};
const VS=`#version 300 es
in vec3 aP,aN;in float aA;uniform mat4 uVP,uL,uS;uniform mat3 uR;out vec3 vW,vN,vL,vLN,vH;out float vA;void main(){vec4 w=uL*vec4(aP,1);vL=aP;vLN=aN;vW=w.xyz;vN=mat3(uL)*aN;vA=aA;vec4 s=uS*w;vH=s.xyz*.5+.5;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 vW,vN,vL,vLN,vH;in float vA;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform vec3 uCam;uniform int uPart,uTwo;uniform mat4 uL;uniform sampler2DShadow uShadow;
vec3 S(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
#define IRON S(50.,56.,86.)
#define IRON2 S(72.,81.,118.)
#define BR S(186.,126.,52.)
#define BR2 S(230.,176.,92.)
#define BR3 S(104.,68.,26.)
#define PAT S(70.,146.,136.)
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float n3(vec3 p){return(vn(p.xy)+vn(p.yz+7.)+vn(p.zx+13.))/3.;}
float ln(float d,float w){return smoothstep(w,w*.45,abs(d));}
float seg(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(r1,r2,t);}
struct M{vec3 a;float r,m,e,h;}; // color, roughness, metal, glow, height of the relief
void tint(inout M s,vec3 c,float k,float h){s.a=mix(s.a,c,k);s.h+=h*k;}
float star(vec2 q,float n,float A,float B){float w=3.14159265/n,a=abs(mod(atan(q.x,q.y)+w,2.*w)-w),r=length(q);vec2 p=r*vec2(sin(a),cos(a)),u=vec2(0,A),v=B*vec2(sin(w),cos(w)),d=normalize(v-u);return dot(p-u,vec2(-d.y,d.x));}
float tri(float v){return abs(fract(v)-.5)*2.;}
float edge(float y){return -.055+.085*tri(y*2.3+.2)+.040*tri(y*6.1);}
void crack(inout M s,vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){float k=min(min(seg(p,a,b,.0,.0),seg(p,b,c,.0,.0)),seg(p,c,d,.0,.0));if(k<.019){s.e=max(s.e,k<.009?1.3:.5);s.h=0.;}}
uniform sampler2D uBird;float inBird=0.;
void drum(inout M s,vec2 q){float r=length(q),a=atan(q.x,q.y);s.a=BR;
  tint(s,BR3,smoothstep(51.,52.,r),0.);tint(s,BR2,smoothstep(41.5,40.5,r),.001);
  float k=fract(a/6.2831853*36.+r*.06)-.5;tint(s,BR3,ln(k,.20)*smoothstep(43.5,44.2,r)*smoothstep(51.,50.3,r),-.005);tint(s,PAT,ln(r-42.,1.1),-.006);
  tint(s,PAT,ln(r-24.,.9)+ln(r-39.5,.7),-.005);tint(s,BR3,ln(r-21.7,.7),-.005);
  float A=mod(a,1.04719755)-.5235988;vec2 p=vec2(A*31.9/30.6,(r-31.9)/11.6);if(abs(p.x)<.5&&abs(p.y)<.5){inBird=1.;tint(s,BR3,texture(uBird,p+.5).r,.006);} // six Lac birds along the ring, heads counterclockwise as on the Ngoc Lu drum; a little more alpha tells the line pass not to outline them
  tint(s,BR3,ln(fract(a/6.2831853*48.)-.5,.22)*ln(r-19.4,1.3),-.003);
  float t=star(q,12.,17.8,7.);tint(s,BR3,smoothstep(.35,-.35,-t)*step(r,18.2),.007);tint(s,BR2,smoothstep(6.6,6.,r),.004);}
void half2(inout M s,vec2 q,float w){float r=length(q);if(w>.02&&r<.575)drum(s,q*56./.60);else if(r>.55)s.a=BR;else if(abs(abs(q.y)-.20)<.047&&w<-.03)s.a=BR2;else s.a=IRON*.9;
  if(r<.56&&w>-.045){crack(s,q,vec2(.02,.10),vec2(.17,.17),vec2(.22,.30),vec2(.37,.34));crack(s,q,vec2(.03,-.12),vec2(.15,-.22),vec2(.14,-.34),vec2(.25,-.45));crack(s,q,vec2(-.03,.02),vec2(-.18,-.05),vec2(-.25,-.20),vec2(-.40,-.22));crack(s,q,vec2(-.02,.22),vec2(-.14,.28),vec2(-.16,.40),vec2(-.27,.46));}
  float k=abs(q.x-edge(q.y));if(k<.030&&r<.64)s.e=k<.014?1.3:.5;}
M mtl(vec3 p,vec3 n){ M s=M(IRON,.42,.55,0.,0.);float X=abs(p.x),q;
  if(uPart==0){ // torso
    float yb=p.y+.045+.05*exp(-p.x*p.x*9.),t=clamp((p.y+.12)/.72,0.,1.),pw=mix(.24,.37,t);
    if(p.z>.0&&X<pw+.005&&p.y>.03){s.a=IRON2;float edge=min(pw-X,.60+.06*cos(p.x*5.)-p.y);tint(s,BR2,ln(edge-.035,.010),.004);
      float k=length(p.xy-vec2(0,.33));tint(s,BR2,ln(k-.235,.010),.004);tint(s,PAT,ln(k-.212,.006),-.003);
      float c=max(abs(X-.205-.55*abs(p.y-.50)),0.);tint(s,BR2,ln(X-.235-.9*abs(abs(p.y-.33)-.17),.011)*step(.26,k)*step(k,.40)*step(.07,abs(p.y-.33)),.004);}
    else if(p.z<=0.){float kb=length(p.xy-vec2(0,.40));if(kb<.205){s.a=BR;vec2 u=p.xy-vec2(0,.40);tint(s,BR3,ln(kb-.185,.010),-.004);tint(s,PAT,ln(kb-.165,.006),-.003);tint(s,BR3,smoothstep(.003,-.003,-star(u,8.,.145,.055))*step(kb,.15),.006);tint(s,BR2,smoothstep(.045,.040,kb),.004);}
      else {if(X<.055&&p.y<.62)s.a=BR;for(int i=0;i<3;i++){float v=p.y-.03-float(i)*.065-.25*X;s.e=max(s.e,step(abs(v),.0125)*step(abs(X-.18),.084)*.8);}
        tint(s,BR2,ln(X-.36-.12*t,.009)*step(.04,p.y),.004);}}
    else tint(s,PAT,0.,0.);
    if(p.z>0.)tint(s,PAT,ln(X-.43-.10*t,.010)*step(.06,p.y),-.004);
    if(abs(yb)<.068&&length(n.xz)>.2){s.a=BR;s.h=0.;s.e=0.;tint(s,PAT,ln(yb,.011),-.006);tint(s,BR3,ln(abs(yb)-.048,.006),-.004);float a=atan(p.x,p.z);tint(s,BR3,ln(fract(a*7.)-.5,.14)*step(.016,abs(yb))*step(abs(yb),.042),-.003);}
    if(p.y>.60&&length(p.xz)<.315){s.a=BR;s.h=0.;s.e=0.;tint(s,PAT,ln(p.y-.685,.010),-.004);}
    float k=length(p.xy-vec2(0,.33));if(p.z>.3){if(abs(k-.152)<.036){s.a=BR2;s.h=0.;}if(k<.121){s.a=S(13.,11.,26.);s.h=0.;s.e=smoothstep(.085,.070,k-(uTwo==1?.018:0.))*1.25;tint(s,BR,ln(k-.100,.008),0.);}}
  }else if(uPart==1){float v=-.005+.22*X; // helmet
    bool jaw=p.z>.02&&p.y<v-.02;if(jaw)s.a=IRON2;
    if(p.y>v+.03||p.z<.02){if(X<.034&&(p.y>-.17)&&length(p.xz)+p.y*.2>.0)s.a=BR2;tint(s,PAT,ln(X-.14-.10*(p.y-.1),.008)*step(.10,p.y),-.004);tint(s,BR2,ln(p.y-v-.050,.011)*step(0.,p.z),.004);}
    if(jaw){tint(s,BR2,ln(p.y-v+.052,.008),.003);for(int i=-2;i<=2;i++)s.e=max(s.e,step(abs(p.x-float(i)*.062),.0125)*step(abs(p.y+.225-abs(float(i))*.012),.058)*.42);}
    if(p.z>.05&&abs(p.y-v)<.033&&X<.233)s.e=1.35;
    q=length(p.xz);if(p.z<.06&&p.y<-.10&&q>.29){s.a=IRON2;float r=fract((-.10-p.y)/.10);tint(s,BR,ln(p.y+.262,.010)+ln(p.y+.372,.010),.003);}
  }else if(uPart==2){s.a=BR;s.r=.36;vec2 c=vec2(p.x,p.y-.32);float a=atan(c.x,c.y),l=length(c);float i=clamp(floor(a/.49+.5),-2.,2.);float b=i*.49;vec2 u=vec2(l*sin(a-b),l*cos(a-b));
    if(abs(i)<.5)s.a=mix(BR,BR2,.8);tint(s,BR3,ln(fract(u.y*22.+abs(u.x)*14.)-.5,.16)*smoothstep(.012,.02,abs(u.x))*step(.10,u.y),-.004);tint(s,BR2,ln(u.x,.008),.003);
    float g=length(u-vec2(0,.325-abs(i)*.02));tint(s,BR3,smoothstep(.044,.040,g),.002);tint(s,PAT*1.15,smoothstep(.031,.028,g),.006);if(l<.09)s.a=BR;
  }else if(uPart==3){q=length(p.xy);s.a=BR;if(p.z<-.035){s.a=IRON;}else{tint(s,BR3,smoothstep(.292,.300,q)*step(q,.318),-.004);tint(s,BR2,ln(q-.215,.026),0.);tint(s,BR2,smoothstep(.318,.325,q),0.);
      float a=atan(p.x,p.y);tint(s,BR3,ln(fract(a/6.2831853*24.)-.5,.18)*step(.245,q)*step(q,.288),-.004);tint(s,PAT,ln(q-.172,.008),-.004);tint(s,BR3,ln(fract(a/6.2831853*12.)-.5,.14)*step(.09,q)*step(q,.158),-.003);tint(s,PAT*1.1,smoothstep(.070,.066,q),.002);}
  }else if(uPart==4){float z=p.z;if(z>.365)s.a=BR;tint(s,BR2,ln(z-.30,.009),.003);tint(s,PAT,ln(z-.275,.006),-.003);
  }else if(uPart==5){float z=p.z;s.a=IRON2;if(z>.545){s.a=BR;s.r=.40;tint(s,BR3,ln(p.y-.075,.007)*step(z,.70),-.004);tint(s,BR2,smoothstep(.055,.075,p.y)*smoothstep(.72,.76,z)*.7,0.);}
    else if(z>.455||z<.20||abs(z-.325)<.026){s.a=abs(z-.325)<.026?BR2:BR;}tint(s,PAT,ln(z-.395,.013),-.005);
  }else if(uPart==6){q=length(p.xy);if(q<.575&&p.z>.02)drum(s,p.xy*56./.60);else if(q>.55){s.a=BR;float a=atan(p.x,p.y);tint(s,BR3,ln(fract(a/6.2831853*60.)-.5,.17)*step(.57,q)*step(0.,p.z),-.004);}else{s.a=IRON*.9;if(min(abs(p.x),abs(p.y))<.036&&p.z<-.03)s.a=BR;if(abs(q-.50)<.022)s.a=BR;tint(s,PAT,ln(q-.30,.008),-.004);}
  }else if(uPart==7){float t=clamp(-p.y/1.56,0.,1.),a=atan(p.x,p.z/.84),A=abs(a),f=mix(.50,.36,t),c;bool mid=A<f||A>3.14159265-f;if(mid){c=(A<f?A:3.14159265-A)/f;s.a=BR3;tint(s,BR,smoothstep(.80,.84,c),.003);tint(s,PAT,ln(p.y+.42+.0*c,.013)+ln(p.y+.86,.013),-.005);
        float d=p.y+1.16;vec2 u=vec2(c*f*mix(.36,.74,t),d);tint(s,BR2,smoothstep(.003,-.003,star(u,8.,.125,.045)),.005);tint(s,BR,ln(length(u)-.155,.008),.003);tint(s,BR,ln(abs(u.x)+abs(p.y+.64)*.8-.11,.010),.003);}
      else{float w=(3.14159265-2.*f)/3.,r=(A-f)/w;c=abs(fract(r)-.5)*2.;tint(s,BR,smoothstep(.86,.90,c)*.0,0.);float hem=-p.y-1.56+.07+.13*c;tint(s,BR,smoothstep(-.055,-.050,hem),.003);tint(s,PAT,ln(hem+.085,.010),-.004);
        tint(s,BR,ln(p.y+.50-.05*c,.013)+ln(p.y+.94-.05*c,.013),.005);tint(s,PAT,(ln(p.y+.28,.012)+ln(p.y+.72,.012))*step(c,.55),-.005);}
  }else if(uPart==8){s.a=S(16.,13.,34.);s.r=.9;s.m=0.;s.e=.16;
  }else if(uPart>=12){s.a=BR;
  }else if(uPart>=9){s.a=S(30.,18.,70.);s.m=0.;s.r=.8;float z=0.;if(uPart==9){float a=atan(p.x,p.z);float w=.07*(abs(fract(a*1.9)-.5)*4.-1.)+.03*(vn(vec2(a*9.,3.))-.5);z=ln(p.y+.255+w,.030)*1.1+ln(p.y-.80+w*.5,.02);s.e=.30+z;}else s.e=.95;}
  if(uTwo==1){ // phase 2: thunder leaks through cracks
    if(uPart==0&&p.z>0.&&abs(p.y+.05)>.07){vec2 q=p.xy;crack(s,q,vec2(.14,.21),vec2(.25,.14),vec2(.21,.06),vec2(.30,.01));crack(s,q,vec2(-.13,.20),vec2(-.20,.13),vec2(-.15,.07),vec2(-.22,.02));crack(s,q,vec2(.17,.43),vec2(.28,.47),vec2(.27,.57),vec2(.40,.63));crack(s,q,vec2(-.18,.39),vec2(-.30,.45),vec2(-.36,.39),vec2(-.48,.47));}
    if(uPart==0&&p.z<-.05&&p.y>.03){vec2 q=p.xy;crack(s,q,vec2(-.12,.58),vec2(-.02,.45),vec2(.06,.44),vec2(.13,.25));crack(s,q,vec2(-.17,.47),vec2(-.28,.52),vec2(-.33,.43),vec2(-.47,.48));crack(s,q,vec2(.19,.36),vec2(.30,.40),vec2(.36,.30),vec2(.48,.33));crack(s,q,vec2(-.13,.26),vec2(-.10,.16),vec2(-.20,.10),vec2(-.16,.04));}
    if(uPart==1&&p.y>.05){if(p.z>0.)crack(s,p.xy,vec2(.07,.33),vec2(.05,.23),vec2(.14,.17),vec2(.10,.08));else crack(s,p.xy,vec2(-.06,.31),vec2(-.13,.20),vec2(-.06,.13),vec2(-.15,.06));}
    if(uPart==3&&p.z>0.&&length(p.xy)<.075)s.e=1.;
    if(uPart==7){float a=atan(p.x,p.z/.84);for(int i=0;i<6;i++){float f=float(i),c=i<3?.80+.77*f:-.82-.77*(f-3.),m=mod(f,2.)*2.-1.,o=.13*sin(f*2.3);vec2 q=vec2((a-c)*mix(.36,.72,-p.y/1.56)*m,p.y+o);crack(s,q,vec2(.02,-.28),vec2(-.06,-.52),vec2(.05,-.72),vec2(-.02,-.98));crack(s,q,vec2(-.02,-.98),vec2(.07,-1.14),vec2(.02,-1.28),vec2(.08,-1.36));}}
    if(uPart==9)s.e+=.22;
    if(uPart==12||uPart==13)half2(s,vec2(atan(p.x,p.z+.50)*.50,p.y),length(vec2(p.x,p.z+.50))-.50);
    if(uPart==14)half2(s,vec2(p.x-(p.x>edge(p.y)?.06:-.06),p.y),p.z);}
  float gr=n3(p*26.);s.h+=(gr-.5)*.0016*s.m*2.;s.r+=(n3(p*9.)-.5)*.16;
  return s;}
uniform mat3 uR;void main(){vec3 nl=normalize(vLN);M s=mtl(vL,nl);vec3 c=pow(s.a,vec3(1./2.2));c=mix(c,mix(vec3(.42,.28,.86),vec3(.88,.82,1.),smoothstep(.6,1.2,s.e)),smoothstep(.1,.4,s.e));o=vec4(c,float(uPart+1)/16.+inBird*2./255.);o1=vec4(normalize(vN)*uR,dot(vW,uR[2]));}`;
const BVS=`#version 300 es
in vec2 aP;out vec2 vP;void main(){vP=aP*.5+.5;gl_Position=vec4(aP,0,1);}`,LFS=`#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uPx;uniform float uW;
void main(){vec2 t=uPx;vec4 a=texture(uA,vP),b=texture(uB,vP);float big=0.,mid=0.,thin=0.,det=0.;
  for(int i=0;i<16;i++){float g=float(i)*.3926991;vec2 d=vec2(cos(g),sin(g));vec4 A=texture(uA,vP+d*t*uW*2.3);if((A.a>0.)!=(a.a>0.))big=1.;}
  for(int i=0;i<8;i++){float g=float(i)*.3926991;vec2 d=vec2(cos(g),sin(g))*t*uW;vec4 A=texture(uA,vP+d*1.25),C=texture(uA,vP-d*1.25),B=texture(uB,vP+d*1.25),D=texture(uB,vP-d*1.25);
    if(a.a>0.&&A.a>0.&&C.a>0.){if(abs(B.w+D.w-2.*b.w)>.030)mid=1.;if(abs(A.a-C.a)>.02)thin=1.;if(dot(normalize(B.xyz),normalize(D.xyz))<.72)thin=1.;vec3 q=abs(texture(uA,vP+d*.7).rgb-texture(uA,vP-d*.7).rgb);if(max(q.r,max(q.g,q.b))>.11&&abs(a.a*16.-floor(a.a*16.+.5))<.07)det=1.;}}
  float l=max(max(big,mid*.95),max(thin*.72,det*.50));vec3 f=a.rgb;float vi=step(.55,f.b)*step(f.r,f.b-.02)*step(f.g,f.b-.1);f*=mix(.74+.26*max(dot(normalize(b.xyz+1e-5),normalize(vec3(-.45,.6,.65))),0.),1.,vi);
  vec3 c=mix(f,vec3(.93,.97,1.),l);float al=max(l,a.a>0.?.90:0.);o=vec4(c*al,al);}`;
const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})!;
const prog=(v:string,f:string)=>{const p=gl.createProgram()!;for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]as[number,string][]){const h=gl.createShader(t)!;gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)!);gl.attachShader(p,h)}['aP','aN','aA'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);return{p,u:(n:string)=>gl.getUniformLocation(p,n)}};
const P=prog(VS,FS),LP=prog(BVS,LFS),NAMES=['torso','helm','crest','pad','up','fore','shield','skirt','liner','inner','core','ball','halfL','halfR','split'],mesh:Record<string,{v:WebGLVertexArrayObject,n:number}>={};
for(const k of NAMES){const d=PARTS[k](),v=gl.createVertexArray()!;gl.bindVertexArray(v);([[d.P,3],[d.N,3],[d.A,1]]as[Float32Array,number][]).forEach(([a,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.I,gl.STATIC_DRAW);mesh[k]={v,n:d.I.length}}
{const c=document.createElement('canvas');c.width=1200;c.height=440;const x=c.getContext('2d')!,d=(id:string)=>new Path2D(LAC.match(new RegExp('id="'+id+'"[^>]* d="([^"]+)"'))![1]);x.fillRect(0,0,1200,440);x.scale(4,4);x.fillStyle='#fff';x.fill(d('ink'));x.fillStyle='#000';x.fill(d('cut')); // the bird as a mask
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.activeTexture(gl.TEXTURE0);gl.useProgram(P.p);gl.uniform1i(P.u('uBird'),2)}
const quad=gl.createVertexArray()!;gl.bindVertexArray(quad);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
/* Guard pose: the shield on the arm at the left of the screen, as in the approved sketch */
const SECOND=document.body.dataset.phase==='2',X:V=[1,0,0],Y:V=[0,1,0],Z:V=[0,0,1],items:[string,Float32Array][]=[['torso',mat(X,Y,Z,[0,0,0])],['inner',mat(X,Y,Z,[0,0,0])],['helm',mat(X,Y,Z,[0,1.07,.03])],['crest',mat(X,Y,Z,[0,1.07,.03])],['skirt',mat(X,Y,Z,[0,-.36,0])],['liner',mat(X,Y,Z,[0,-.36,0])]];
const L1=.56,L2=.66;for(const s of[-1,1]){const Sh=[s*.60,.50,-.01],F=SECOND?[s*.60,.10,.54]:s<0?[-.70,-.10,.50]:[.58,.10,.56],d=sub(F,Sh),l=Math.min(len(d),(L1+L2)*.995),z=norm(d),c=(L1*L1+l*l-L2*L2)/(2*L1*l);let po=[s*.85,-.60,-.45];po=norm(sub(po,mul(z,dot(po,z))));
  const E=add(Sh,add(mul(z,L1*c),mul(po,L1*Math.sqrt(1-c*c)))),U=frame(sub(E,Sh),[0,1,.01]),W=frame(sub(F,E),norm(sub(Y,mul(po,.45))));
  items.push(['up',mat(mul(U[0],s),U[1],U[2],Sh)],['fore',SECOND?mat(mul(W[1],-1),mul(W[0],s),W[2],E):mat(mul(W[0],s),W[1],W[2],E)],['core',mat(U[0],U[1],mul(U[2],L1),Sh)],['core',mat(W[0],W[1],mul(W[2],.5),E)],['ball',mat(X,Y,Z,E)]);
  const D=frame([s*.60,.64,.48],Y),pk=.66;items.push(['pad',mat(mul(D[0],s*pk),mul(D[1],pk),mul(D[2],pk),[s*.620,.655,.0])]);
  if(SECOND){const Q=frame([s*.42,.04,1],Y),k=.84;items.push([s<0?'halfL':'halfR',mat(mul(Q[0],k),mul(Q[1],k),mul(Q[2],k),add(F,[s*.045,0,.225]))])}
  else if(s<0){const Q=frame([-.30,.06,1],Y);items.push(['shield',mat(Q[0],Q[1],Q[2],add(F,[-.07,-.02,.26]))])}}
gl.getExtension('EXT_color_buffer_float');
/* Orthographic view: px per unit k, screen centre (cx,cy) in units */
export function plate(to:HTMLCanvasElement,yaw:number,k:number,cx:number,cy:number,list=items){const S=2,w=to.width*S,h=to.height*S;cv.width=w;cv.height=h;
  const x=[Math.cos(yaw),0,-Math.sin(yaw)],y=[0,1,0],z=[Math.sin(yaw),0,Math.cos(yaw)],sx=2*k/to.width,sy=2*k/to.height,VP=new Float32Array([x[0]*sx,y[0]*sy,-z[0]/4,0,x[1]*sx,y[1]*sy,-z[1]/4,0,x[2]*sx,y[2]*sy,-z[2]/4,0,-cx*sx,-cy*sy,0,1]);
  const T=[gl.RGBA8,gl.RGBA16F].map(f=>{const t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t});
  const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);T.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(P.p);gl.uniformMatrix4fv(P.u('uVP'),false,VP);gl.uniformMatrix3fv(P.u('uR'),false,[...x,...y,...z]);gl.uniform1i(P.u('uTwo'),SECOND?1:0);
  for(const[n,m]of list){gl.uniform1i(P.u('uPart'),NAMES.indexOf(n));gl.uniformMatrix4fv(P.u('uL'),false,m);gl.bindVertexArray(mesh[n].v);gl.drawElements(gl.TRIANGLES,mesh[n].n,gl.UNSIGNED_INT,0)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(LP.p);T.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(LP.u('uA'),0);gl.uniform1i(LP.u('uB'),1);gl.uniform2f(LP.u('uPx'),1/w,1/h);gl.uniform1f(LP.u('uW'),S*.85);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3);
  const c=to.getContext('2d')!;c.imageSmoothingQuality='high';c.drawImage(cv,0,0,to.width,to.height);T.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(rb)}
/* ── The sheet: 2400 x 1620, every view at the same scale and on the same floor line ── */
const K=222,W=2400,H=1560,TOP=196,top=1.97,Yp=(y:number)=>TOP+(top-y)*K,CW=600,CHh=Math.ceil((top+1.97)*K)+24,DPR=2;
const sheet=document.querySelector<HTMLElement>('#bp')!,svg=document.querySelector<SVGSVGElement>('#ink')!;let s='';
const T=(x:number,y:number,t:string,z=22,a='start',o='')=>{s+=`<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" ${o}>${t}</text>`},L=(x1:number,y1:number,x2:number,y2:number,o='')=>{s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${o}/>`};
const VIEWS=SECOND?[{yaw:0,cx:0,x:510,n:'FRONT',d:'what the player sees'},{yaw:Math.PI,cx:0,x:1070,n:'BACK',d:'cracks run through the bronze sun'},{yaw:Math.PI/2,cx:-.18,x:1590,n:'ITS LEFT SIDE',d:'half of the drum on the arm'},{yaw:-Math.PI/2,cx:.18,x:2080,n:'ITS RIGHT SIDE',d:'the other half'}]:[{yaw:0,cx:-.17,x:506,n:'FRONT',d:'what the player sees'},{yaw:Math.PI,cx:.17,x:1050,n:'BACK',d:'back plate'},{yaw:Math.PI/2,cx:-.20,x:1562,n:'ITS LEFT SIDE',d:'punching arm'},{yaw:-Math.PI/2,cx:.20,x:2066,n:'ITS RIGHT SIDE',d:'shield arm'}];
const at=(v:typeof VIEWS[0],p:V)=>[v.x+(p[0]*Math.cos(v.yaw)-p[2]*Math.sin(v.yaw)-v.cx)*K,Yp(p[1])];
const place=(c:HTMLCanvasElement,x:number,y:number,w:number,h:number)=>{c.width=w*DPR;c.height=h*DPR;c.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;sheet.insertBefore(c,svg)};
const hs:[number,string][]=[[1.95,'Crest'],[1.46,'Helmet'],[.69,'Shoulders'],[.33,'Core'],[-.05,'Belt'],[-.36,'Skirt'],[-1.92,'Floor']];
L(60,Yp(-1.92),W-60,Yp(-1.92),'class="floor"');
for(const[y,n]of hs){if(y>-1.9)L(216,Yp(y),W-60,Yp(y),'class="guide"');T(204,Yp(y)+(y<-1.9?-10:7),n,20,'end')}
for(const v of VIEWS){const c=document.createElement('canvas');place(c,v.x-CW/2,TOP-12,CW,CHh);plate(c,v.yaw,K*DPR,v.cx,top+12/K-CHh/2/K);L(v.x-v.cx*K,TOP-30,v.x-v.cx*K,Yp(-1.92)+26,'class="axis"');T(v.x,Yp(-1.92)+62,v.n,28,'middle','class="b"');T(v.x,Yp(-1.92)+92,v.d,20,'middle','class="q"')}
/* dimensions */
const dimV=(x:number,a:number,b:number,t:string)=>{const A=Yp(a),B=Yp(b);L(x,A,x,B,'class="dim" marker-start="url(#ar)" marker-end="url(#ar)"');s+=`<text transform="translate(${x-9} ${(A+B)/2}) rotate(-90)" font-size="20" text-anchor="middle" class="halo">${t}</text>`};
const dimH=(v:typeof VIEWS[0],a:number,b:number,y:number,t:string)=>{const A=v.x+(a-v.cx)*K,B=v.x+(b-v.cx)*K,q=Yp(y);L(A,q,B,q,'class="dim" marker-start="url(#ar)" marker-end="url(#ar)"');T((A+B)/2,q-9,t,20,'middle','class="halo"')};
dimV(92,1.95,-1.92,'height 3.87');
/* callouts: a dot on the part, a line, the words */
const note=(i:number,p:V,tx:number,ty:number,t:string,a='start')=>{const[x,y]=at(VIEWS[i],p),e=a==='start'?tx-8:a==='end'?tx+8:tx;s+=`<path d="M${x} ${y}L${e} ${ty-7}" class="lead"/><circle cx="${x}" cy="${y}" r="4.5"/>`;T(tx,ty,t,21,a,'class="halo"')};
if(SECOND){note(0,[.10,1.30,0],VIEWS[0].x+168,300,'Cracked helmet');note(0,[-.06,.33,0],VIEWS[0].x-150,Yp(1.02),'Core grows and brightens','end');note(1,[-.33,.44,0],VIEWS[1].x+120,Yp(1.12),'Thunder leaks out');note(2,[0,-.25,0],VIEWS[2].x+112,Yp(-.42),'Waist flares up');note(3,[0,-1.06,0],VIEWS[3].x+96,Yp(-1.24),'Cracked skirt')}
else{note(0,[.22,1.72,0],VIEWS[0].x+150,212,'Feather crest');note(0,[.18,1.12,.3],VIEWS[0].x+168,318,'Visor');note(0,[.05,.33,.45],VIEWS[0].x+192,Yp(.33)-112,'');
note(1,[.20,.18,-.40],VIEWS[1].x-150,Yp(-.66),'Thunder vents','end');note(1,[.0,.46,-.45],VIEWS[1].x+128,Yp(1.22),'Bronze sun');
note(2,[.72,.74,.03],VIEWS[2].x+118,Yp(1.02),'Drum pauldron');note(2,[.3,-.25,0],VIEWS[2].x+112,Yp(-.20),'Open waist: thunder');
note(3,[-.9,-1.0,-.10],VIEWS[3].x+96,Yp(-1.24),'Skirt, 8 plates')}
s=s.replace(/<path[^>]*\/><circle[^>]*\/><text[^>]*><\/text>/g,'');
/* lower strip: face of the shield, colors, notes */
const y0=1232,sc=document.createElement('canvas');place(sc,70,y0-14,308,292);plate(sc,0,(SECOND?210:226)*DPR,0,0,[[SECOND?'split':'shield',mat(X,Y,Z,[0,0,0])]]);
T(396,y0+28,SECOND?'THE DRUM BURSTS IN TWO':'BRONZE DRUM SHIELD',26,'start','class="b"');(SECOND?['Broken edges glow. Each half bends round','the outside of a fist, held by two clamps.','It covers the outer part of the fist;','the rest shows, and flashes before a hit.','No shield any more: it guards by','crossing its arms, once or twice.']:['Seen head on, 1.28 across','Star of 12 points, 6 Lac birds, comb ring','The two engraved rings light up when','it is hit with the shield raised']).forEach((t,i)=>T(396,y0+66+i*31,t,21));
if(!SECOND){s+=`<svg x="396" y="${y0+168}" width="248" height="107" viewBox="0 0 300 130"><g transform="rotate(180 150 65)">${['ink','cut'].map((id,i)=>`<path fill="${i?'#123a75':'#e6b05c'}" d="${bend(LAC.match(new RegExp('id="'+id+'"[^>]* d="([^"]+)"'))![1],31.9*300/30.6)}"/>`).join('')}</g></svg>`;T(650,y0+226,'Lac bird',21,'start','class="q"')}
T(900,y0+28,'COLORS AND MATERIALS','26','start','class="b"');
([['#323856','Blue-black steel: body, helmet'],['#485176','Lighter steel: chest, jaw'],['#ba7e34','Bronze: shoulders, fists, belt'],['#e6b05c','Bright bronze: edges, crest'],['#68441a','Dark bronze: grooves, mid plate'],['#469288','Patina: engraved lines'],['#8c68ff',SECOND?'Thunder: cracks, joints':'Thunder: eyes, core, joints'],...(SECOND?[['#e8dcff','Thunder, brightest: eyes, core']]:[])]as[string,string][]).forEach(([c,t],i)=>{const x=900+Math.floor(i/4)*352,y=y0+52+(i%4)*48;s+=`<rect x="${x}" y="${y}" width="36" height="36" rx="4" fill="${c}" stroke="#e8f1ff" stroke-width="1.5"/>`;T(x+50,y+26,t,21)});
const bx=1690;s+=`<rect x="${bx}" y="${y0-14}" width="${W-60-bx}" height="284" class="box"/><path d="M${bx} ${y0+92}H${W-60}M${bx} ${y0+181}H${W-60}M${bx+325} ${y0+92}V${y0+270}" class="box"/>`;
T(bx+26,y0+40,'THUNDER-ARMORED GUARDIAN',32,'start','class="b"');T(bx+26,y0+74,SECOND?'Boss 2, phase 2, from half health':'Boss 2, phase 1',22);
([['Projection','Orthographic, one scale'],['Sizes','Game units'],['Pose',SECOND?'Both fists up':'Guard, shield in its right hand'],['Status',SECOND?'Draft, not in the game':'Approved 2027-01-02']]as[string,string][]).forEach(([a,b],i)=>{const x=bx+26+(i%2)*325,y=y0+122+(i>>1)*89;T(x,y,a,18,'start','class="q"');T(x,y+30,b,22)});
svg.insertAdjacentHTML('beforeend',s);document.body.dataset.ready='1';
