/* ───── What the Fire Swordsman is made of ─────
   Everything on it is painted here by position on each part: weave, bands, the flames on the skirt, the bite out of the hat, the cracks of phase 2. Measures follow the shapes in body.bake.ts.
   Fire that moves away from the body (hat, scarf, sparks, hair of lightning) is not here but in fire.ts */
import {LIGHT,NOISE} from '../../engine/webgl.ts';
/** In the order the shader knows them */
export const PARTS=['torso','skirt','knot','coal','mask','scarf','hat','tail','collar','chest','up','sleeve','wrist','fist','blade','hilt','sheath'] as const;
/** The bite the fire took out of the hat: its middle in the hat's own frame, and its radius */
export const BITE=[.63,.02,.40,.185] as const;
/** How its fire answers to the light of the scene (setSun() in webgl.ts), the same for the fire painted on the body and for the flames of fire.ts. In the gym both are exactly 1.
    inAir(): the color the scene lays over the fire, linear. The hottest part keeps its own color, see where it is used.
    flare(): how much more the fire lights the body when the lamps of the arena are out. What counts is how bright the side toward the player is, so a light from behind hardly does */
export const FIRELIGHT=`float lum(vec3 c){return dot(c,vec3(.30,.55,.15));}
vec3 inAir(){if(uSun.w<=0.)return vec3(1);vec3 l=uSunC*.45+uAir.rgb*1.6+.03;return mix(vec3(1),clamp(l/lum(l),.40,1.40),.70*uSun.w);}
float flare(){return mix(1.,clamp(1./(.05+.62*lum(uSunC)*(.35+.65*max(uSun.z,0.))+1.2*lum(uAir.rgb)),1.,3.2),uSun.w);}
`;
const PAINT=LIGHT+NOISE+FIRELIGHT+`
in vec3 vW,vN,vL,vQ; in float vA,vK; uniform vec3 uCam,uLampC; uniform mat4 uB,uL; uniform int uPart; uniform float uThread; uniform vec4 uK,uLamp,uLit,uCore; // uK: how bright the fire is, white flash on a hit, phase 2 (0 to 1), clock; uLamp: the finisher's lamp; uCore: the fire on the hat or the lightning in the hair, and how much light it throws on the body
#define S(r,g,b) pow(vec3(r,g,b)/255.,vec3(2.2))
#define PI 3.14159265
vec3 COAT,COAT2,DARK,STRAW,STRAW2,STEEL,HOT,DEEP,PALE; vec3 nl; float px=.004,wpx,two; // px: size of a pixel on the part, lines never get thinner. wpx: the same in the scene, for the scarf's ends, whose own measures are not lengths. nl: the normal in the part's own frame
float n3(vec3 p){return(vn(p.xy)+vn(p.yz+7.)+vn(p.zx+13.))/3.;}
float ln(float d,float w){return smoothstep(w+px,min(w*.45,w-px*.5),abs(d));}
float on(float d){return smoothstep(px,-px,d);} // inside where d is negative
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float tri(float v){return abs(fract(v)-.5)*2.;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
struct M{vec3 a;float r,m,e,h,c;}; // color, roughness, metal, glow, height of the relief, cloth (soft light along the edge)
void tint(inout M s,vec3 c,float k,float h){s.a=mix(s.a,c,k);s.h+=h*k;}
/* Woven cloth. f: threads per unit of length, never finer than the screen can show (uThread, set in body.ts): threads close to the size of a pixel make ripples and shimmer. They fade where the cloth turns away, for the same reason */
void weave(inout M s,vec2 q,float f){float F=min(f,uThread),k=smoothstep(.20,.11,(uPart==7?wpx:px)*F),c=sin(q.x*F*6.2832)*sin(q.y*F*6.2832);s.h+=.060/F*k*c;s.a*=(.88+.24*vn(q*vec2(f*.35,f*.05)))*(1.+k*(.52*c+.16*(vn(q*vec2(F,F*.12))+vn(q*vec2(F*.12,F))-1.)));}
void burn(inout M s,float b){float g=two-b;if(two<=0.)return;if(g>0.)discard;s.a=mix(s.a,DARK*.4,smoothstep(-.16,-.05,g));s.e=max(s.e,smoothstep(-.055,-.012,g)*1.25);} // burning away as phase 2 begins. b: when this spot goes
void tear(inout M s,vec3 p,float r){if(r<0.)discard;M w=M(COAT,.82,0.,0.,0.,1.);weave(w,abs(nl.x)>.72?p.zy:p.xy,70.);s.a=mix(s.a,w.a,two);s.h=mix(s.h,w.h,two);tint(s,COAT2*1.2,smoothstep(.022,.012,r),.004);if(two<1.)s.e=max(s.e,smoothstep(.035,.006,r)*.9*(1.-two));} // the coat torn open. r: how far from the edge of the hole
float crackle(vec2 p){float d=min(seg(p,vec2(0.,.60),vec2(-.05,.40)),seg(p,vec2(-.05,.40),vec2(.05,.24)));d=min(d,seg(p,vec2(.05,.24),vec2(-.03,.04)));d=min(d,seg(p,vec2(-.03,.04),vec2(.03,-.20)));
  d=min(d,min(seg(p,vec2(-.05,.40),vec2(-.20,.48)),seg(p,vec2(.05,.24),vec2(.20,.32))));return min(d,seg(p,vec2(-.03,.04),vec2(-.15,-.04)));}
void leak(inout M s,float k,float w,float y){s.e=max(s.e,smoothstep(w*1.9+px,w*.5,k)*(1.15+.18*sin(y*9.-uK.w*3.))+.26*exp(-k*26.));s.h*=smoothstep(w,w*2.,k);}
/* Flames on the skirt. g: angle around it, v: height above the hem. Each tongue: angle, height, half width, sway (its sign says which way the tip curls). The shape is the owner's choice; here it also wavers, slowly */
const vec4 TONGUE[17]=vec4[17](vec4(-3.00,.52,.085,1.),vec4(-2.62,.84,.105,-1.),vec4(-2.27,.40,.070,1.),vec4(-1.93,.62,.085,1.),vec4(-1.60,.92,.105,-1.),vec4(-1.25,.44,.070,-1.),vec4(-.93,.98,.110,1.),vec4(-.55,.56,.080,-1.),vec4(-.25,.36,.065,1.),vec4(.06,.62,.080,1.),vec4(.34,.42,.065,-1.),vec4(.68,1.04,.110,1.),vec4(1.07,.60,.085,-1.),vec4(1.40,.42,.070,-1.),vec4(1.74,.86,.105,1.),vec4(2.12,.48,.075,-1.),vec4(2.48,.68,.090,1.));
float round2(float x){return mod(x+PI,2.*PI)-PI;}
float tongues(float g,float v,float s){float d=v-.20*s;for(int i=0;i<17;i++){vec4 T=TONGUE[i];float f=float(i),h=T.y*s*(1.+.07*sin(uK.w*1.3+f*2.4)),t=v/h,q=clamp(t,0.,1.),x=round2(g-T.x);
  x=x*.64-T.w*((.060*sin(q*5.6-.6)+.020*sin(q*7.-uK.w*2.2+f))*smoothstep(0.,.35,q)*(.4+h)+.055*pow(q,6.));float w=T.z*s*(1.25*exp(-q*6.)+.62*pow(1.-q,.62)*(.72+.28*sin(q*6.-.9)));
  d=sm(d,max(abs(x)-w,(v-h)*.5),.085*s);}return d;}
float lumps(float g,float v){float d=v-.045;for(int i=0;i<22;i++){float f=float(i),c=-PI+(f+.5+.28*sin(f*2.7))*.2856,h=.10+.075*sin(f*4.1+1.),r=.030+.010*sin(f*1.9),x=round2(g-c)*.66-.022*sin(v*17.+f*2.);d=sm(d,length(vec2(x,max(0.,v-h)))-r*(v>h?1.25:1.+.25*v/h),.035);}return d;}
/* Fittings of the sword as old as its blade: rough dark iron, browned in the hollows, rubbed bare where hands and blows wear it (bare: 0 to 1) */
M iron(vec3 p,vec3 c,float bare){float a=n3(p*16.),b=n3(p*47.+5.),rust=smoothstep(.36,.60,a*.65+b*.35);bare*=smoothstep(.50,.66,n3(p*13.+8.)*.6+b*.4);M s=M(mix(c,S(104.,70.,50.)*.40,rust*.85),.62+.12*b,.8,0.,0.,0.);s.a*=.55+.75*b;s.a=mix(s.a,STEEL*.50,bare*.8);s.r-=.20*bare;s.h=.0030*b+.0025*a;return s;}
/* Scratches: short straight lines along q.x in rows of height 1/f, each row with its own start, length and depth. They fade before they get thinner than a pixel */
float scratch(vec2 q,float a,float f,float l,float much){q=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));float y=q.y*f,i=floor(y),x=q.x*l+h1(i)*9.,j=floor(x),k=h2(vec2(i,j));return step(1.-much,k)*smoothstep(.30,.08,abs(fract(y)-.5))*smoothstep(0.,.12,fract(x))*smoothstep(1.,.55,fract(x))*(.45+.55*fract(k*37.))*smoothstep(1.3,.5,px*f);}
M paint(vec3 p,vec3 n){M s=M(COAT,.82,0.,0.,0.,1.);float X=abs(p.x),q;vec3 trim=mix(STRAW2,COAT2*.8,two),trim2=mix(STRAW,COAT2,two); // two: everything straw-colored is charred by then
  if(uPart==0){ // coat and sash
    vec2 flat2=abs(nl.x)>.72?p.zy:p.xy;weave(s,flat2,70.);
    if(p.y<-.282){s=M(trim,.75,0.,0.,0.,1.);weave(s,flat2,95.);float y=(p.y+.455)/.057;tint(s,trim2,smoothstep(.95,.55,tri(y))*.75,0.);s.a*=.80+.20*vA;}
    else if(p.z>0.){float l=mix(.11,-.15,(p.y+.30)/1.02),u=p.x-l,w=p.x+l;
      if(u<.030)tint(s,COAT2,smoothstep(.0,.014,p.z),0.);else if(w<-.030)s.a=DARK;
      if(u>.030&&abs(w)<.031){s.a=STRAW2;s.h+=.002*ln(abs(w)-.022,.003);}if(abs(u)<.031){s.a=STRAW;tint(s,STRAW2,ln(abs(u)-.020,.0035),-.003);}
      if(two>0.)tear(s,p,X-(.045+.16*smoothstep(-.30,.62,p.y)+.022*tri(p.y*6.+.2)-.016*tri(p.y*13.)+.014*(vn(p.xy*40.)-.5))*smoothstep(0.,.85,two-.25*(1.-abs(p.y-.2)))+.03*(1.-two));}
    else{tint(s,COAT2,ln(p.x,.005)*.6,-.004);vec2 c=p.xy-vec2(0.,.30);float r=length(c);if(r<.150){s.a=r>.128?trim:DARK;if(r>.128)s.h+=.003; // flame badge on the back
      c.y+=.085;for(int i=-1;i<=1;i++){float j=float(i),t=c.y/(i==0?.200:.125),b=c.x-j*(.030+.040*t)-.016*sin(t*5.);if(t>0.&&t<1.)tint(s,trim2,on(abs(b)-(i==0?.040:.030)*pow(sin(PI*pow(t*.95+.05,.5)),.9)),.003);}}
      if(two>0.)tear(s,p,X-(.040+.100*smoothstep(-.26,.10,p.y)*smoothstep(.56,.16,p.y)+.022*tri(p.y*7.)-.02*tri(p.y*11.+.3)+.014*(vn(p.xy*40.)-.5))*step(p.y,.60)*two+.02*(1.-two));}
  }else if(uPart==1){ // skirt
    float g=atan(p.x,p.z/.86),v=p.y+2.60;s.a=mix(COAT*.90,COAT*1.10,smoothstep(.35,.65,tri(g/PI*4.5)));weave(s,vec2(g*.42,p.y),60.);s.r=.88;
    bool inside=vA<.05;if(inside)s.a=DARK*.8;if(v<.030+.045*vn(vec2(g*9.,1.)))discard;
    if(v<1.50&&!inside){float d=tongues(g,v,1.),d2=tongues(g,v+.10,.66),k=lumps(g,v);
      s.e=.07*exp(-max(d,0.)*16.)*smoothstep(1.50,1.10,v);s.e=mix(s.e,.17+.07*vn(vec2(g*5.,v*5.-uK.w)),on(d));s.e=mix(s.e,.66,ln(d+.008,.009));s.e=mix(s.e,.62+.16*smoothstep(0.,-.06,d2),on(d2));if(d<.006)s.a=DARK;
      if(k<.02){s.e*=1.-on(k);s.a=DARK*.7;s.r=.9;s.e=max(s.e,.7*ln(k-.004,.006));s.h+=.008*vn(vec2(g*30.,v*24.))*on(k);}}
  }else if(uPart==2){s.a=mix(trim,trim2*.92,smoothstep(-.10,-.02,p.y));weave(s,p.xy,95.);if(p.y<-.03){tint(s,trim2,ln(abs(fract(p.x*7.)-.5)-.3,.05)*.5,0.);tint(s,trim2,ln(p.y+.44,.012),.002);}
  }else if(uPart==3){s=M(DARK,.34,0.,0.,0.,0.);s.h=.006*n3(p*19.)*(1.-.6*two); // head of coal; of it phase 1 shows only the eyes in the shade
    bool pl=p.y<-.040+.30*X&&p.z>.015&&.775*X-.632*p.y<.240&&p.y>-.275&&p.z>.16-.5*X;if(pl&&two>.2){s.a=COAT2*1.1;s.r=.30;s.h=0.;tint(s,COAT,ln(p.x,.005),-.004);tint(s,COAT2*1.7,ln(p.y+.058-.30*X,.006),.002);}
    else if(p.z>.05&&!pl){float k=clamp((X-.030)/.126,0.,1.),lo=.006+.030*k,hi=min(.018+.062*k,.050+.108*(1.-k)),e=max(max(lo-p.y,p.y-hi),max(.032-X,X-.154));s.a*=1.-.7*smoothstep(.03,0.,e);
      s.e=max(s.e,on(e)*(1.12+.30*two)+.20*exp(-max(e,0.)*70.)*smoothstep(-.02,.02,p.y+.03));
      if(two>0.&&p.y>.07)leak(s,min(seg(p.xy,vec2(.02,.25),vec2(.05,.16)),seg(p.xy,vec2(.05,.16),vec2(.015,.09)))+.02*(1.-two),.006,p.y);}
  }else if(uPart==4){s.a=STRAW;weave(s,vec2(atan(p.x,p.z)*.19,p.y),85.);tint(s,STRAW2,max(ln(X-.02-.9*(p.y+.20),.005)*step(p.y,-.06)*step(0.,p.z),ln(p.y+.052+.16*X,.0045)),-.003);burn(s,.30+.45*n3(p*9.)-.6*p.y); // cloth over nose and mouth
  }else if(uPart==5){float a=atan(p.x,p.z);s.a=p.y<-.330-.16*p.x?STRAW2*1.15:STRAW*.92;weave(s,vec2(a*.22,p.y),80.);s.a*=.72+.28*vA;tint(s,STRAW2*.8,ln(fract(a*1.6+p.y*11.)-.5,.05)*.45,-.002);burn(s,.35+.50*n3(p*8.));
  }else if(uPart==6){q=length(p.xz);float a=atan(p.x,p.z),c=.45*(1.-q/.76)-.040*sin(PI*clamp(q/.76,0.,1.));bool under=p.y<c-.004&&q<.742; // straw hat
    s=M(under?STRAW2*.75:STRAW,.72,0.,0.,0.,.5);float w=a/PI*8.,rib=ln((fract(w)-.5)*q*.39,.0055)*step(.07,q),rg=max(max(ln(q-.24,.006),ln(q-.43,.006)),ln(q-.62,.006)),f=fract(q*46.),k=smoothstep(.5,.2,px*46.);
    float side=mod(floor(q*46.)+floor(w*12.),2.);s.h+=k*.0016*(side>.5?sin(f*PI):sin(fract(w*12.)*PI)); // plaited: strands over and under
    s.a*=.86+.22*vn(vec2(a*34.,q*9.))-.10*k*tri(f)*(1.-side)+.08*(side-.5)*k;s.a=mix(s.a,STRAW2,.35*smoothstep(.45,.75,fb(p.xz*5.)));tint(s,under?DARK:STRAW2*.8,max(rib,rg),.003);if(!under&&(q>.728||q<.058))s.a=mix(STRAW2,STRAW,.35*tri(a*9.+q*40.));
    if(q<.222&&p.y<c-.024){s=M(STRAW2*mix(.12,.34,ln(fract(p.y*26.)-.5,.35)),.9,0.,0.,0.,0.);burn(s,.25+.5*n3(p*11.));return s;} // the cloth cap inside
    vec3 o=(p-vec3(.63,.02,.40))*vec3(1.,.5,1.);float an=atan(o.x,o.z),b=length(o)-.185-.022*sin(an*6.)-.012*sin(an*11.+1.)-.03*(vn(p.xz*24.)-.5);if(b<0.)discard; // the bite
    s.a=mix(s.a,STRAW2*.45,smoothstep(.19,.10,b));s.a=mix(s.a,DARK*.6,smoothstep(.105,.060,b));float em=vn(p.xz*38.+vec2(0,uK.w*.7));s.e=smoothstep(.035,.004,b)*(.85+.3*em)+.55*smoothstep(.62,.85,em)*smoothstep(.09,.03,b);
    burn(s,.06+.62*length(p-vec3(.63,.02,.40))/1.45+.20*n3(p*11.));
  }else if(uPart==7){float t=p.x,v=p.y,k=1.-.085*tri(v*.9+.2)-.05*vn(vec2(v*5.,3.))-t;if(k<0.)discard;s.a=STRAW;weave(s,vec2(t*1.1,v*.12),85.);tint(s,STRAW2,ln(abs(v)-.72,.05),-.002);s.a*=.82+.18*sin(v*5.+t*9.); // end of the scarf
    s.a=mix(s.a,STRAW2*.5,smoothstep(.26,.18,k+.06*vn(vec2(t*20.,v*4.))));s.a=mix(s.a,DARK*.6,smoothstep(.14,.09,k));float em=vn(vec2(t*40.,v*6.)+vec2(uK.w*.8,0));s.e=smoothstep(.045,.008,k)*(.85+.3*em)+.5*smoothstep(.62,.85,em)*smoothstep(.12,.04,k);burn(s,.75-.55*t+.20*vn(vec2(t*9.,v*3.)));
  }else if(uPart==8){if(two<.35)discard;weave(s,p.xy,70.);tint(s,COAT2,smoothstep(.55,.25,vA),0.);s.a*=.6+.4*vA;
  }else if(uPart==9){if(two<=0.)discard;s=M(DARK*.9,.50,0.,0.,0.,0.);s.h+=.007*vn(p.xy*11.)+.0025*vn(p.xy*27.);leak(s,p.z>0.?crackle(p.xy):crackle(vec2(p.x*1.7,p.y)),p.z>0.?.010:.014,p.y); // the chest of coal under the torn coat
  }else if(uPart==10)weave(s,abs(nl.z)>.8?p.xy:vec2(atan(p.x,p.y)*.14,p.z),70.);
  else if(uPart==11){float a=atan(p.x,p.y+.055);s.a=COAT*1.08;weave(s,abs(nl.z)>.8?p.xy:vec2(a*.17,p.z),70.);float t=clamp((p.z+.08)/.48,0.,1.);bool in2=p.z>.06&&dot(nl.xy,vec2(p.x,p.y+.055*t))<-.02;
    if(in2)s.a=DARK*.8;else if(p.z>.348){s.a=trim;tint(s,trim2,ln(p.z-.372,.005),.002);s.h+=.003;}
  }else if(uPart==12){float z=p.z*15.+atan(p.x,p.y)*.35,f=fract(z);s.a=trim2;weave(s,vec2(atan(p.x,p.y)*.09,p.z),85.);tint(s,trim,smoothstep(.62,.95,f),0.);s.h+=.006*f;s.a*=.75+.25*smoothstep(0.,.25,f); // wrapped wrist
  }else if(uPart==13){s=M(COAT2,.55,0.,0.,0.,.4);s.a*=.55+.45*smoothstep(.15,.6,vA);s.h=.0016*n3(p*60.);if(p.z<-.075){tint(s,COAT,1.,0.);tint(s,trim,ln(p.z+.098,.006),.002);} // glove
  }else if(uPart==14){float c=.11*pow(clamp((p.y-.2)/1.85,0.,1.),2.),u=p.x-c,w=.046*clamp((2.05-p.y)/.16,.05,1.),m=.5*(.046-w),t=(u-m)/w; // blade. t: -1 cutting edge, 1 back
    float nick=0.;for(int i=0;i<7;i++){float f=float(i),y=.46+.215*f+.07*sin(f*5.3),d=abs(p.y-y)/(.010+.009*fract(f*.618));nick=max(nick,(1.-d)*(.16+.26*fract(f*.382+.2)));}if(t<-1.+nick)discard; // nicks in the cutting edge, from blocking other blades
    s=M(STEEL,.10,1.,0.,0.,0.);if(nl.x>0.)s.r=.06; // which side of the ridge: asked of the face, not of t, or pixels right on the ridge take the wrong side and glitter
    float wave=-.42+.10*sin(p.y*23.)+.06*sin(p.y*51.+1.);s.r+=.16*smoothstep(.06,-.06,t-wave); // along the hardened edge the polish is misty
    vec2 q=vec2(p.y,u);float old=fb(vec2(p.y*3.1,t*.9+4.)),spot=smoothstep(.52,.74,fb(vec2(p.y*9.,t*1.7)+9.)),cut=max(max(scratch(q,.06,52.,2.6,.26),scratch(q,-.38,34.,4.5,.13)),max(scratch(q,.62,26.,6.,.11),scratch(q,1.15,15.,8.,.10))); // an old blade: the polish worn off unevenly, stains, and scratches from many fights
    s.r+=.11+.14*old;s.a*=mix(1.,.54,smoothstep(.38,.64,old));s.a=mix(s.a,STEEL*vec3(.46,.40,.37),spot*.50);s.a*=1.-.52*cut;
    s.e=smoothstep(-.30,-.58,t)*.76*smoothstep(.26,.42,p.y)*(.92+.08*sin(p.y*7.-uK.w*2.6)); // the line of fire on the cutting edge, the owner's choice: only the line glows, the rest is bare steel
    if(p.y<.285){s=iron(p,mix(STRAW2*.62,STEEL*.26,two),smoothstep(.55,1.,abs(t))*.5);s.h+=.002*ln(p.y-.27,.005);}
  }else if(uPart==15){if(abs(p.y-.205)<.026){float r=length(p.xz/vec2(.118,.082));s=iron(p,STEEL*.15,smoothstep(.90,1.,r));tint(s,DARK*.7,ln(abs(fract(atan(p.x,p.z)/PI*4.)-.5)-.30,.10)*step(.45,r)*step(r,.78),-.004);}
    else if(p.y<-.180)s=iron(p,STEEL*.15,smoothstep(-.200,-.222,p.y)*.8);else{float a=atan(p.x,p.z),k=abs(sin(a+p.y*34.))*abs(sin(a-p.y*34.));s=M(mix(mix(STRAW2*.9,COAT2,two),COAT*1.3,smoothstep(.10,.22,k)),.82,0.,0.,.002*k,.7);float d=n3(p*21.);s.a*=.50+.55*d;s.a=mix(s.a,DARK,.55*smoothstep(.55,.75,n3(p*9.+3.)));s.h+=.0012*n3(p*70.);} // the wrap of the grip: faded, darkened by sweat
  }else if(uPart==16){float c=.11*pow(clamp(p.y/1.85,0.,1.),2.),g=(vn(vec2((p.x-c)*120.,p.y*5.))+vn(vec2(p.z*160.,p.y*5.+9.)))*.5,worn=smoothstep(.56,.74,g*.5+n3(p*vec3(14.,5.,14.))*.5); // sheath: wood under flat dark paint, the grain shows through, worn to the wood in places. No metal and no shine, the owner's choice
    vec3 wood=S(120.,88.,60.)*.45;s=M(mix(DARK*.8,wood,.20+.50*worn*(1.-two*.6)),.95,0.,0.,0.,.1);s.a*=.20+.80*g;s.h=.0030*g;
    if(p.y<.072||p.y>1.665){s.a=wood*(.55+.5*g)*(1.-.5*two);s.h+=.001;}if(p.y<.004)s.h=0.;
    if(abs(p.y-.22)<.031){s=M(trim,.7,0.,0.,0.,1.);s.h+=.003*abs(sin(p.y*260.));}} // sheath
  s.r+=(n3(p*9.)-.5)*.14;return s;}
/* Steel shows only what is around it, the more blurred the rougher it is (r): the lamps, the beams of the arena (not where a scene brings its own sky) and, where they really stand, the fire on the hat, the burning hem and the lamp of a finisher.
   Flat steel would mirror one single spot, so the blade is ground slightly round: across (t, -1 the cutting edge, 1 the back) and, very slowly, along its length. That is what makes the lights run along it when it moves */
vec3 steel(vec3 n,vec3 v,float r,float ao){vec3 f0=mix(vec3(.60,.61,.65),vec3(.56,.55,.68),two);float gr=0.;
  if(uPart==14){mat3 B=mat3(uB)*mat3(uL);float c=.11*pow(clamp((vL.y-.2)/1.85,0.,1.),2.),t=clamp((vL.x-c)/.046,-1.,1.);gr=smoothstep(.5,.1,px*260.)*(vn(vec2(vL.x*260.,vL.y*3.))-.5)*.5;
    n=normalize(n+normalize(B[0])*(nl.x>0.?.26*(t-.62):.34*(t+.35))+normalize(B[1])*(.120*sin(vL.y*3.7+.9)+.022*sin(vL.y*9.))+normalize(B[0])*gr*.05);}
  vec3 d=reflect(-v,n),c=env(d,r);float fr=pow(1.-max(dot(n,v),0.),5.);
  if(uSun.w<1.){float w=.012+r*.16,k=dot(d,normalize(vec3(-.35,.72,.6))),b=dot(d,normalize(vec3(.62,.30,.72))); // a dark arena with its beams, and two lamps in it: only the lamps are bright
    vec3 a=mix(vec3(.030,.026,.065),vec3(.26,.27,.40),smoothstep(-.3,.95,d.y))+vec3(.13,.115,.36)*smoothstep(-.25,.55,sin(atan(d.x,d.z)*13.))*smoothstep(-.9,-.1,d.y);
    a+=vec3(3.1,3.1,3.2)*mix(1.,.42,smoothstep(.1,.4,r))*smoothstep(.955-w*1.6,.955+w*.8,k)+vec3(.30,.31,.40)*smoothstep(.74,.96,k)+vec3(1.5,1.55,1.9)*smoothstep(.965-w,.965+w,b);c=mix(a,c,uSun.w);}
  if(uCore.w>0.){vec3 l=uCore.xyz-vW;float q=length(l);c+=mix(HOT,PALE,.25)*uCore.w*(8.*exp((dot(d,l/q)-1.)*26.)+.7*exp((dot(d,l/q)-1.)*4.))/(.35+q);}
  c+=HOT*uK.x*.55*exp(-max(vW.y+2.75,0.)*.55)*smoothstep(-.30,-.95,d.y);
  if(uLamp.w>0.){vec3 l=uLamp.xyz-vW;float q=length(l);c+=uLampC*uLamp.w*3.*exp((dot(d,l/q)-1.)*12.)/(.35+q*q);}
  c*=mix(1.,.42,smoothstep(.42,.60,r));return c*mix(f0,vec3(1.),fr*(1.-r))*(1.+gr*.16)*ao;}
void main(){
  two=uK.z;COAT=S(51.,44.,66.)*.74;COAT2=S(84.,74.,104.)*.66;DARK=S(28.,24.,38.)*.60;STRAW=S(208.,184.,142.)*.50;STRAW2=S(146.,121.,86.)*.52;STEEL=S(163.,173.,200.)*.80; // the blueprint's colors, darker because the lamps here are stronger than its paper
  HOT=mix(vec3(1.,.185,.012),vec3(.25,.115,.98),two);PALE=mix(vec3(1.,.60,.26),vec3(.80,.70,.98),two);
  vec3 n=normalize(vN),v=normalize(uCam-vW),dx=dFdx(vW),dy=dFdy(vW); if(uPart==7&&dot(n,v)<0.)n=-n; px=clamp(length(fwidth(vL))*.45,.0008,.02); wpx=length(fwidth(vW))*.45; nl=normalize(n*mat3(uB)*mat3(uL)); M s=paint(vL,n);
  vec3 r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(s.h)*r1+dFdy(s.h)*r2); g*=min(1.,.5*abs(det)/(length(g)+1e-9)); n=normalize(abs(det)*n-g); // the relief, as slopes
  float ao=mix(.24,1.,vA)*(1.-.72*vK),rim=1.-max(dot(n,v),0.),fr=.045+.955*pow(rim,5.)*(1.-s.r*.75);
  vec3 c=s.a*(diffuse(n)+ambient(n))*ao*(1.-.5*s.m)+env(reflect(-v,n),s.r)*mix(vec3(fr)*(1.-.75*s.c),s.a*1.1+fr*.4,s.m)*ao+sunRim(n,v,s.r)*ao;
  if((uPart==14||uPart==15)&&s.m>.7){c=steel(n,v,s.r,ao)*(uPart==14&&vL.y>.285?s.a/STEEL*.82:s.a/.48);if(uPart==14&&vL.y>.285)c+=s.a*(diffuse(n)+.3)*.26*smoothstep(.12,.34,s.r)*ao;else c+=s.a*(diffuse(n)+ambient(n))*.9*smoothstep(.40,.55,s.r)*ao;s.a*=.12;rim*=uPart==15?.50:.8;c*=1.-min(s.e*1.25,.95);} // metal takes no soft light of its own from here on
  c+=s.a*s.c*pow(rim,2.5)*.55*ambient(n)*ao; // fuzz of the cloth
  float fl=flare(),big=1.+(fl-1.)*(1.+1.6*two);if(uCore.w>0.&&s.e<.6){vec3 l=uCore.xyz-vW;float d=length(l);c+=HOT*(s.a*1.6+.012)*uCore.w*big*max(dot(n,l/d)*.8+.2,0.)*ao/(.06+2.4*d*d);}
  if(uPart==7)c+=HOT*s.a*uK.x*.55*(fl-1.)*exp((vL.x-1.)*5.)*(1.-two)*ao; // the burning end lights its own cloth, seen only once the lamps are out
  c+=HOT*(s.a*1.5+.05*rim*rim)*uK.x*.85*fl*exp(-max(vW.y+2.75,0.)*1.05)*max(.45-.55*n.y,0.)*ao; // the burning hem lights it from below
  if(uLamp.w>0.){vec3 l=uLamp.xyz-vW;float d=length(l);c+=uLampC*uLamp.w*(.25+.75*max(dot(n,l/d),0.))*.5/(.35+2.*d*d);}
  if(uLit.w>0.)c+=uLit.rgb*uLit.w*exp(-max(vW.y+1.25,-.4)*.95)*(.05+.60*rim*rim)*ao;
  c+=vec3(.36,.34,.92)*pow(rim,3.)*(uPart==7?.15:.50)*ao*(1.-.9*uSun.w); // a cold edge, so the dark body stands out from a dark arena
  if(uPart==16&&vL.y<.004)c*=mix(.05,1.,smoothstep(.70,.76,length(vL.xz/vec2(.066,.045)))); // the slot for the blade: a hole, no light comes back
  float e=s.e*uK.x; vec3 air=inAir(); c=mix(c,HOT*air*.16,min(e*1.3,1.)*.85)+HOT*air*e*1.15+PALE*pow(max(e-.80,0.),1.3)*2.4;
  c=mix(c,vec3(2.4),uK.y*(.08+.92*rim*rim)); o=vec4(tone(c),1.);
}`;
/** Parts that share a shader. One shader for all of them took 28 to 36 s to build on Windows, these six together about 3 s **[measured 2027-01-02]**: the time grows much faster than the length. Every part must be in exactly one group */
export const GROUPS:(typeof PARTS[number])[][]=[['torso','knot','collar','chest'],['skirt'],['coal','mask','scarf','hat','tail'],['up','sleeve','wrist','fist'],['blade'],['hilt','sheath']];
/** The shader for one group: the questions about all other parts become false, so the compiler drops what they paint. Ask for a part only as uPart==number */
export const paintOf=(group:readonly string[])=>PAINT.replace(/uPart==(\d+)/g,(ask,i)=>group.includes(PARTS[+i]!)?ask:'false');
