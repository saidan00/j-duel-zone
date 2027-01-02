// Blueprints of the Fire Swordsman, one sheet for each phase (data-phase on the body). Redraw: node docs/bosses/swordsman/source/draw.mjs
import {add,cross,dot,frame,len,mat,mul,norm,plates,sub,type Item,type V} from '../../shared/plate.ts';import {HAT,PARTS} from './body.bake.ts';
const COLORS=`
#define COAT C(51.,44.,66.)
#define COAT2 C(84.,74.,104.)
#define DARK C(28.,24.,38.)
#define STRAW C(208.,184.,142.)
#define STRAW2 C(146.,121.,86.)
#define RUST C(150.,62.,30.)
#define STEEL C(163.,173.,200.)
#define STEEL2 C(92.,100.,128.)
#define IRON C(84.,66.,60.)
#define PI 3.14159265
float ln(float d,float w){return smoothstep(w,w*.45,abs(d));}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float tri(float v){return abs(fract(v)-.5)*2.;}
vec3 hot(float k){return uGlow==1?(k>.66?C(243.,238.,255.):k>.33?C(186.,164.,255.):C(132.,96.,255.)):(k>.66?C(255.,241.,214.):k>.33?C(255.,190.,108.):C(255.,128.,36.));}
float eye(vec2 q){float X=abs(q.x);float k=(X-.032)/.122;return k>0.&&k<1.&&q.y>.006+.030*k&&q.y<.018+.062*k&&q.y<.050+.9*(1.-k)*.12?1.:0.;}
float crack(vec2 p){float d=min(seg(p,vec2(0.,.60),vec2(-.05,.40)),seg(p,vec2(-.05,.40),vec2(.05,.24)));d=min(d,seg(p,vec2(.05,.24),vec2(-.03,.04)));d=min(d,seg(p,vec2(-.03,.04),vec2(.03,-.20)));
  d=min(d,min(seg(p,vec2(-.05,.40),vec2(-.20,.48)),seg(p,vec2(.05,.24),vec2(.20,.32))));return min(d,seg(p,vec2(-.03,.04),vec2(-.15,-.04)));}
// Fire on the skirt. g: angle around it, v: height above the hem. Each tongue: angle, height, half width, sway (its sign says which way the tip curls)
const vec4 TONGUE[17]=vec4[17](vec4(-3.00,.52,.085,1.),vec4(-2.62,.84,.105,-1.),vec4(-2.27,.40,.070,1.),vec4(-1.93,.62,.085,1.),vec4(-1.60,.92,.105,-1.),vec4(-1.25,.44,.070,-1.),vec4(-.93,.98,.110,1.),vec4(-.55,.56,.080,-1.),vec4(-.25,.36,.065,1.),vec4(.06,.62,.080,1.),vec4(.34,.42,.065,-1.),vec4(.68,1.04,.110,1.),vec4(1.07,.60,.085,-1.),vec4(1.40,.42,.070,-1.),vec4(1.74,.86,.105,1.),vec4(2.12,.48,.075,-1.),vec4(2.48,.68,.090,1.));
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float tongues(float g,float v,float s){float d=v-.20*s;for(int i=0;i<17;i++){vec4 T=TONGUE[i];float h=T.y*s,t=v/h,q=clamp(t,0.,1.),x=mod(g-T.x+PI,2.*PI)-PI;
  x=x*.64-T.w*(.060*sin(q*5.6-.6)*smoothstep(0.,.35,q)*(.4+h)+.055*pow(q,6.));float w=T.z*s*(1.25*exp(-q*6.)+.62*pow(1.-q,.62)*(.72+.28*sin(q*6.-.9)));
  d=sm(d,max(abs(x)-w,(v-h)*.5),.085*s);}return d;}
float lumps(float g,float v){float d=v-.045;for(int i=0;i<22;i++){float f=float(i),c=-PI+(f+.5+.28*sin(f*2.7))*.2856,h=.10+.075*sin(f*4.1+1.),r=.030+.010*sin(f*1.9),x=(mod(g-c+PI,2.*PI)-PI)*.66-.022*sin(v*17.+f*2.);d=sm(d,length(vec2(x,max(0.,v-h)))-r*(v>h?1.25:1.+.25*v/h),.035);}return d;}
vec3 paint(vec3 p,vec3 n,out float e){e=0.;vec3 a=COAT;float X=abs(p.x);bool two=uGlow==1;
  if(uPart==0){ // coat, sash
    if(p.z>.0){float u=p.x-mix(.11,-.15,(p.y+.30)/1.02),w=p.x-mix(-.11,.15,(p.y+.30)/1.02); // u: edge of the panel on top
      if(two){float h=.045+.16*smoothstep(-.30,.62,p.y)+.022*tri(p.y*6.+.2)-.016*tri(p.y*13.);a=X<h?DARK:COAT;if(abs(X-h-.02)<.02)a=COAT2;float k=crack(p.xy);if(X<h+.01&&k<.019){a=hot(k<.008?1.:0.);e=1.;}}
      else{a=u<0.?COAT2:w>0.?COAT:DARK;if(abs(u)<.030)a=STRAW;else if(u>0.&&abs(w)<.030)a=STRAW2;}
    }else{a=mix(a,COAT2,ln(p.x,.008));vec2 q=p.xy-vec2(0.,.30);float r=length(q);if(r<.150){a=r>.128?STRAW2:DARK; // flame badge on the back
      vec2 f=q-vec2(0.,-.085);for(int i=-1;i<=1;i++){float j=float(i),t=f.y/(i==0?.200:.125),c=f.x-j*(.030+.040*t)-.016*sin(t*5.);if(t>0.&&t<1.&&abs(c)<(i==0?.040:.030)*pow(sin(PI*pow(t*.95+.05,.5)),.9))a=two?COAT2:STRAW;}}
      if(two){float h=.040+.100*smoothstep(-.26,.10,p.y)*smoothstep(.56,.16,p.y)+.022*tri(p.y*7.)-.02*tri(p.y*11.+.3);h*=step(p.y,.60);if(X<h){a=DARK;float k=crack(vec2(p.x*1.7,p.y));if(k<.022){a=hot(k<.009?1.:0.);e=1.;}}else if(X<h+.020)a=COAT2;}}
    if(p.y<-.280){a=mix(two?COAT2:STRAW2,two?DARK:STRAW,ln(p.y+.37,.020));}
  }else if(uPart==1){ // skirt: pleats, hem that smoulders
    float g=atan(p.x,p.z/.86),an=g/PI*9.,v=p.y+2.60;a=tri(an/2.)>.5?COAT:COAT*.80;
    float d=tongues(g,v,1.),d2=tongues(g,v+.10,.66),k=lumps(g,v);
    if(d<0.){a=two?C(88.,58.,176.):C(178.,66.,30.);if(d>-.016){a=hot(0.);e=1.;}}if(d2<0.){a=hot(0.);e=1.;}if(k<0.){a=DARK;e=0.;}
    float t=clamp(-p.y/2.60,0.,1.),R=mix(.285,.70,pow(t,.86))+.034*(tri(an/2.)-.5)*clamp(-p.y*1.6,0.,1.);if(length(vec2(p.x,p.z/.86))<R-.025){a=DARK;e=0.;} // inside
  }else if(uPart==2){a=two?COAT2:STRAW;if(p.y<-.45){a=two?COAT:STRAW2;a=mix(a,two?COAT2:STRAW,ln(p.y+.90,.03));}
  }else if(uPart==3){a=DARK;if(p.z>.05&&eye(p.xy)>.5){e=1.;a=hot(abs(X-.09)<.03?1.:.5);}
  }else if(uPart==4){a=STRAW;float q=length(p.xz);if(p.y<-.215&&(p.z<.06||p.y<-.235))a=p.y<-.325?STRAW2:STRAW*.86;else if(p.z>0.)a=mix(a,STRAW2,max(ln(X-.02-.9*(p.y+.20),.008)*step(p.y,-.06),ln(p.y+.05+.25*X,.007)));
  }else if(uPart==5){ // straw hat
    float q=length(p.xz),an=atan(p.x,p.z),c=.45*(1.-q/.76)-.040*sin(PI*clamp(q/.76,0.,1.));bool under=p.y<c-.006&&q<.745;
    a=under?STRAW2*.62:STRAW;float rib=ln((fract(an/PI*8.)-.5)*q*.39,.0065)*step(.07,q),rg=max(max(ln(q-.24,.008),ln(q-.43,.008)),ln(q-.62,.008));a=mix(a,under?DARK:STRAW2,max(rib,rg));if(!under&&(q>.725||q<.055))a=STRAW2;
    float b=length((p-vec3(.63,.02,.40))*vec3(1.,.5,1.))-.185;if(b<.155)a=mix(a,STRAW2*.72,.85);if(b<.085)a=DARK;if(b<.030){e=1.;a=hot(b<.012?.5:0.);}
  }else if(uPart==6){a=STRAW;float t=p.x/1.12,cy=.085*sin(t*5.2)+.05*t,v=(p.y-cy)/(.095+.045*t);a=mix(a,STRAW2,ln(abs(v)-.55,.07));float k=1.12-.11*tri(v+.2)-p.x;if(k<.26)a=STRAW2*.7;if(k<.13)a=DARK;if(k<.045){e=1.;a=hot(0.);}
  }else if(uPart==7){e=1.;a=hot(n.z*1.02-.95*p.y-.06);
  }else if(uPart==8)a=COAT;
  else if(uPart==9){a=COAT2;if(p.z<.545){a=two?COAT2*1.3:STRAW;a=mix(a,two?COAT:STRAW2,ln(fract(p.z*13.+p.x*1.4)-.5,.16));}
  }else if(uPart==10){a=COAT*1.1;if(p.z>.345)a=two?COAT2*1.15:STRAW2;if(p.z>.385)a=COAT2;
  }else if(uPart==11){float c=.11*pow(clamp((p.y-.2)/1.85,0.,1.),2.); // blade: the cutting edge is -x
    if(p.y>.285){float u=p.x-c,nick=0.;for(int i=1;i<7;i+=2){float f=float(i),y=.46+.215*f+.07*sin(f*5.3);nick=max(nick,(1.-abs(p.y-y)/.030)*.030);}// old steel: three of the game's seven nicks, or the ink lines turn them into beads, dull patches, a few long scratches
      a=STEEL*.90;if(u>.012)a=STEEL2*.95;a*=1.-.10*smoothstep(.1,.5,sin(p.y*9.+u*40.)*sin(p.y*23.+1.));float w=p.y*1.3+u*3.;a*=1.-.13*step(abs(fract(w*3.)-.5),.022)*step(.35,fract(floor(w*3.)*.618));if(u<-.046+nick)a=STEEL2*.45;else if(u<-.026){e=1.;a=hot(0.);}}
    else if(p.y>.228)a=uGlow==1?IRON*.9:C(122.,84.,54.);else if(p.y>.18)a=IRON;else if(p.y<-.18)a=IRON;else a=mix(COAT*.9,uGlow==1?COAT2:STRAW2*.85,ln(tri(p.y*7.)-.25-.5*abs(sin(atan(p.x,p.z))),.16));
  }else if(uPart==12){a=DARK*1.25;if(p.y<.075||p.y>1.66)a=uGlow==1?C(58.,46.,44.):C(96.,70.,50.);if(abs(p.y-.16)<.034)a=two?COAT2:STRAW2;
  }else{a=DARK*1.15;if(p.y<-.040+.30*X&&p.z>.015&&.775*X-.632*p.y<.235&&p.y>-.275&&p.z>.16-.5*X)a=COAT2;if(length(p.xz)>.185&&p.y<-.14&&!(p.z>.05&&p.y>-.25))a=COAT;if(p.y>-.14||p.z>.05)if(p.z>.05&&p.y>-.045+.30*X&&eye(p.xy)>.5){e=1.;a=hot(abs(X-.09)<.03?1.:.5);}
    else if(p.z>0.&&p.y>.07&&min(seg(p.xy,vec2(.02,.25),vec2(.05,.16)),seg(p.xy,vec2(.05,.16),vec2(.015,.09)))<.009){e=1.;a=hot(.5);}}
  return a;}`;
const plate=plates(COLORS,PARTS),X:V=[1,0,0],Y:V=[0,1,0],Z:V=[0,0,1];
/* ── Standing as in the game (STAND in src/bosses/swordsman/body.ts), only upright: the sword across the body, the wrists stiff.
   The hat sits a little higher than there (.06): the player looks up at it, these views look straight ahead, and the rim must hide as much of the eyes in both ── */
const HEAD:V=[0,1.10,.03],HATY=1.180,roof=(q:number)=>HAT.H*(1-q/HAT.R)-.040*Math.sin(Math.PI*Math.min(1,q/HAT.R));
// a lock of fire at p, pointing along d, l long, w wide
const fire=(p:V,d:V,l:number,w:number,g:number,side:V=[1,0,0]):Item=>{const y=norm(d),x=norm(sub(side,mul(y,dot(side,y))));return['flame',mat(mul(x,w),mul(y,l),mul(cross(x,y),w),p),g]};
const rim=(a:number,q:number):V=>[Math.sin(a)*q,HATY+roof(q)-.01,.0+Math.cos(a)*q];
const HATPART:Item[]=[['hat',mat(X,Y,Z,[0,HATY,0])],fire(rim(.66,.66),[.34,1,-.1],.20,.23,0),fire(rim(1.00,.55),[.38,1,-.1],.26,.29,0),fire(rim(1.36,.68),[.46,1,-.1],.18,.21,0)];
const tailAt=(p:V,d:V,k:number):Item=>{const x=norm(d),y=norm(sub(Y,mul(x,dot(Y,x))));return['tail',mat(mul(x,k),mul(y,k),mul(cross(x,y),k),p)]};
const D1=norm([.80,.27,-.50]),D2=norm([.80,-.24,-.56]),P1:V=[.15,.81,-.14],P2:V=[.09,.75,-.18];
const SCARF:Item[]=[tailAt(P1,D1,1),tailAt(P2,D2,.80),fire(add(P1,add(mul(D1,.99),[0,-.04,0])),[.8,.50,-.3],.18,.24,0),fire(add(P2,add(mul(D2,.80),[0,-.05,0])),[.7,.35,-.5],.15,.20,0)];
const body=(g:number):Item[]=>{const o:Item[]=[['torso',mat(X,Y,Z,[0,0,0]),g],['skirt',mat(X,Y,Z,[0,-.42,0]),g],['knot',mat(X,Y,Z,[0,0,0]),g]];
  for(const s of[-1,1]){const L1=.56,L2=.66,Sh:V=[s*.43,.545,0],F:V=s<0?[-.44,-.20,.66]:[.52,-.10,.44],d=sub(F,Sh),l=Math.min(len(d),L1+L2-.01),z=norm(d),c=(L1*L1+l*l-L2*L2)/(2*L1*l);let po:V=[s*.75,-.75,-.60];po=norm(sub(po,mul(z,dot(po,z))));
    const E=add(Sh,add(mul(z,L1*c),mul(po,L1*Math.sqrt(1-c*c)))),U=frame(sub(E,Sh),[0,1,.01]),W=norm(sub(F,E)),S=frame(W,norm(sub(Y,mul(po,.30))));
    o.push(['up',mat(U[0]!,U[1]!,U[2]!,Sh)],['sleeve',mat(S[0]!,S[1]!,S[2]!,E),g]);
    if(s<0){let t:V=[.88,.50,.10];t=norm(sub(t,mul(W,dot(t,W))));const x=mul(t,-1),y=cross(x,W);o.push(['fore',mat(x,y,W,E),g]); // the mesh is a left hand: mirrored here. It only rolls around the forearm, so the blade stands square to it, edge over the knuckles
      const bx=mul(W,-1);o.push(['sword',mat(bx,t,cross(bx,t),add(E,add(mul(W,.715),mul(y,-.01)))),g]);}
    else{let x:V=[.15,.1,-1];x=norm(sub(x,mul(W,dot(x,W))));o.push(['fore',mat(x,cross(W,x),W,E),g]);}}
  const y=norm([.40,-.66,-.58]),x=norm(sub(mul(y,dot([0,1,0],y)),[0,1,0]));o.push(['sheath',mat(x,y,cross(x,y),[.279,-.261,.146]),g]); // the sheath bends toward its own +x: down
  return o};
const face:Item[]=[['head',mat(X,Y,Z,HEAD)],['wrap',mat(X,Y,Z,HEAD)]],ONE=[...body(0),...face,...HATPART,...SCARF];
// angle from straight up, length, width, how far it leans back, where on the head
const hair=([[0,.60,.52,.30,.05],[.42,.50,.46,.30,.03],[-.42,.48,.46,.30,.03],[.86,.38,.40,.35,0],[-.86,.40,.40,.35,0],[.16,.58,.50,.85,-.06],[.66,.46,.44,.80,-.07],[-.60,.48,.44,.80,-.07],[-.05,.50,.46,1.6,-.13],[.62,.40,.40,1.5,-.12],[-.62,.40,.40,1.5,-.12],[0,.36,.38,3.2,-.165]]as number[][]).map(([a,l,w,b,z]:any,i)=>{const r=Math.sqrt(1-z*z/.045);
  return fire([Math.sin(a)*.150*r,1.10+.030+Math.cos(a)*.185*r,.03+z],[Math.sin(a),Math.cos(a),-b],l,w,1,[i%2?-1:1,0,0])});
const COAL:Item[]=[['coal',mat(X,Y,Z,HEAD),1],...hair],TWO=[...body(1),...COAL],TOPY=1.87;
/* ── The sheet: 2400 x 1980, the four views at one scale and on one floor line, close-ups below ── */
const SECOND=document.body.dataset.phase==='2',K=214,W=2400,TOP=212,top=1.97,FLOOR=-3.02,Yp=(y:number)=>TOP+(top-y)*K,CW=620,CHh=Math.ceil((top-FLOOR)*K)+24,DPR=2;
const sheet=document.querySelector<HTMLElement>('#bp')!,svg=document.querySelector<SVGSVGElement>('#ink')!;let s='';
const T=(x:number,y:number,t:string,z=22,a='start',o='')=>{s+=`<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" ${o}>${t}</text>`},L=(x1:number,y1:number,x2:number,y2:number,o='')=>{s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${o}/>`};
const view=(x:number,y:number,w:number,h:number,yaw:number,k:number,cx:number,cy:number,l:Item[])=>{const c=document.createElement('canvas');c.width=w*DPR;c.height=h*DPR;c.style.cssText=`left:${x-w/2}px;top:${y}px;width:${w}px;height:${h}px`;sheet.insertBefore(c,svg);plate(c,yaw,k*DPR,cx,cy,l)};
const VIEWS=[{yaw:0,x:470,n:'FRONT',d:'what the player sees'},{yaw:Math.PI,x:1120,n:'BACK',d:SECOND?'coat split down the spine':'flame badge, knot of the sash'},{yaw:Math.PI/2,x:1620,n:'ITS LEFT SIDE',d:'the side of the sheath'},{yaw:-Math.PI/2,x:2100,n:'ITS RIGHT SIDE',d:'the side of the sword'}];
L(60,Yp(FLOOR),W-60,Yp(FLOOR),'class="floor"');
for(const[y,n]of[SECOND?[TOPY,'Hair']:[HATY+HAT.H+.04,'Hat'],[1.14,'Eyes'],[.66,'Shoulders'],[-.37,'Sash'],[FLOOR,'Floor']]as[number,string][]){if(y>FLOOR)L(216,Yp(y),W-60,Yp(y),'class="guide"');T(204,Yp(y)+(y===FLOOR?-10:7),n,20,'end')}
for(const v of VIEWS){view(v.x,TOP-12,CW,CHh,v.yaw,K,0,top+12/K-CHh/2/K,SECOND?TWO:ONE);L(v.x,TOP-30,v.x,Yp(FLOOR)+26,'class="axis"');T(v.x,Yp(FLOOR)+60,v.n,28,'middle','class="b"');T(v.x,Yp(FLOOR)+90,v.d,20,'middle','class="q"')}
{const A=Yp(SECOND?TOPY:HATY+HAT.H+.04),B=Yp(FLOOR);L(92,A,92,B,'class="dim" marker-start="url(#ar)" marker-end="url(#ar)"');s+=`<text transform="translate(83 ${(A+B)/2}) rotate(-90)" font-size="20" text-anchor="middle" class="halo">height ${((SECOND?TOPY:HATY+HAT.H+.04)-FLOOR).toFixed(2)}</text>`}
/* close-ups */
const y0=1436,bx=1800,by=y0+262,swatches=(l:[string,string][])=>{T(bx,y0+4,'COLORS AND MATERIALS',26,'start','class="b"');l.forEach(([c,t],i)=>{const x=bx+(i%2)*280,y=y0+28+(i>>1)*50;s+=`<rect x="${x}" y="${y}" width="36" height="36" rx="4" fill="${c}" stroke="#e8f1ff" stroke-width="1.5"/>`;T(x+48,y+25,t,18.5)})},
  list=(l:string[])=>l.forEach((t,i)=>{const y=y0+50+i*50;s+=`<circle cx="1100" cy="${y-7}" r="15" class="tag"/>`;T(1100,y,String(i+1),19,'middle','class="tagt"');T(1126,y,t,20)});
if(SECOND)second();else first();
function first(){const HK=236,HH=440,HW=520,HC=1.13,CL=[...face,...HATPART,...SCARF],HV=[{yaw:0,x:350,n:'Front'},{yaw:-.70,x:850,n:'Three quarters'}];
T(60,y0+4,'HAT AND FACE CLOTH',26,'start','class="b"');for(const v of HV){view(v.x,y0+14,HW,HH,v.yaw,HK,.26,HC,CL);T(v.x,y0+HH+40,v.n,20,'middle','class="q"')}
const num=(n:number,p:V,tx:number,ty:number,v=HV[0]!)=>{const x=v.x+(p[0]!*Math.cos(v.yaw)-p[2]!*Math.sin(v.yaw)-.26)*HK,y=y0+14+HH/2-(p[1]!-HC)*HK;s+=`<path d="M${x} ${y}L${tx} ${ty}" class="lead"/><circle cx="${x}" cy="${y}" r="4.5"/><circle cx="${tx}" cy="${ty}" r="15" class="tag"/>`;T(tx,ty+7,String(n),19,'middle','class="tagt"')};
num(1,[-.34,1.39,0],110,1560);num(2,[.62,1.26,0],575,1530);num(3,[-.09,1.135,0],110,1745);num(4,[-.06,.97,0],110,1800);num(5,[.56,.93,0],590,1840);
list(['Straw hat, rim hides the top of the eyes','Small steady fire, leaning in a light wind','Only the eyes show in the shade','Straw cloth over nose and mouth','Scarf ends show which way it moves']);
T(1560,y0+4,'PHASE 2',26,'start','class="b"');view(1635,y0+14,270,478,0,92,0,-.52,TWO);
T(1086,y0+330,'PHASE 2: the hat and the scarf burn away.',20,'start','class="b2"');T(1086,y0+362,'Under them: a head of coal, hair of',20);T(1086,y0+392,'lightning, the coat torn open.',20);
T(1086,y0+436,'THE SWORD: old steel, worn by many fights.',20,'start','class="b2"');T(1086,y0+468,'Nicks, scratches, guard of brown iron.',20);
swatches([['#332c42','Coat, skirt: woven'],['#544a68','Top panel, gloves'],['#d0b88e','Straw: hat, cloth'],['#927956','Straw, shaded'],['#a3adc8','Worn steel: blade'],['#1c1826','Coal; sheath: matte wood'],['#ff8024','Glow, fire'],['#8460ff','Glow, lightning']]);}
function second(){const HK=318,HH=440,HC=1.24,HV=[{yaw:0,x:250,w:380,n:'Front'},{yaw:-.70,x:610,w:340,n:'Three quarters'},{yaw:Math.PI/2,x:910,w:340,n:'Its left side'}];
T(60,y0+4,'HEAD OF COAL, HAIR OF LIGHTNING',26,'start','class="b"');for(const v of HV){view(v.x,y0+14,v.w,HH,v.yaw,HK,0,HC,COAL);T(v.x,y0+HH+40,v.n,20,'middle','class="q"')}
const num=(n:number,p:V,tx:number,ty:number,v=HV[0]!)=>{const x=v.x+(p[0]!*Math.cos(v.yaw)-p[2]!*Math.sin(v.yaw))*HK,y=y0+14+HH/2-(p[1]!-HC)*HK;s+=`<path d="M${x} ${y}L${tx} ${ty}" class="lead"/><circle cx="${x}" cy="${y}" r="4.5"/><circle cx="${tx}" cy="${ty}" r="15" class="tag"/>`;T(tx,ty+7,String(n),19,'middle','class="tagt"')};
num(1,[-.10,1.50,0],84,1540);num(2,[.03,1.28,0],425,1580);num(3,[-.10,1.14,0],84,1690);num(4,[.04,.98,0],425,1760);num(5,[-.20,.80,0],84,1800);
list(['Lightning, a moving effect in the game','Crack down the brow','Eyes, brighter than in phase 1','Smooth plate, narrows to the chin','What is left of the collar']);
T(1086,y0+330,'The coat is torn open, front and back.',20,'start','class="b2"');T(1086,y0+362,'Every orange light has turned violet.',20);T(1086,y0+392,'Sword and sheath stay the same.',20);
T(1560,y0+4,'PHASE 1',26,'start','class="b"');view(1635,y0+14,270,478,0,92,0,-.52,ONE);
swatches([['#332c42','Coat, skirt'],['#544a68','Torn edges, gloves'],['#1c1826','Coal; sheath: matte wood'],['#a3adc8','Worn steel: blade'],['#583ab0','Lightning, back layer'],['#8460ff','Glow, lightning'],['#baa4ff','Glow, middle'],['#f3eeff','Glow, core']]);}
s+=`<rect x="${bx}" y="${by}" width="${W-60-bx}" height="186" class="box"/><path d="M${bx} ${by+98}H${W-60}M${bx+290} ${by+98}V${by+186}" class="box"/>`;
T(bx+26,by+46,'FIRE SWORDSMAN',32,'start','class="b"');T(bx+26,by+80,SECOND?'Boss 3, phase 2: what was under the hat':'Boss 3, the wanderer in the hat',22);
([['Projection','Orthographic, game units'],['Status','Body built, no attacks']]as[string,string][]).forEach(([a,b],i)=>{const x=bx+22+i*290,y=by+130;T(x,y,a,18,'start','class="q"');T(x,y+32,b,20)});
svg.insertAdjacentHTML('beforeend',s);document.body.dataset.ready='1';
