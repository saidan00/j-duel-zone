/* Pre-renders the forest images of the Orbital Energy Sphere finisher. The forest is static, so the game no longer has this shader (Windows needs nearly 50 seconds to compile it); it only reads the four images in src/data.
   To rebuild (only when changing the forest), needs Chrome, a machine with a GPU and npm install done:
     node tools/bake-forest.mjs           writes forest-wide.webp, forest-wide-depth.png, forest-tall.webp, forest-tall-depth.png into tests/.out/forest/ for preview
     node tools/bake-forest.mjs --write   writes straight into src/data, then run node build.mjs
   The tool opens the game through Vite's dev server in headless Chrome, gets NOISE, OW, OW_TR and each image's frame (OW_IMG: rg, tw, w, h) by importing modules, then draws on its own canvas.
   The shader noise (fract(sin(x)*43758.5)) differs between GPUs: leaves, bark and ground patches change shape, the layout stays. The four images in src/data were rendered on an RTX 3060 and re-rendering on that card gives the exact same bytes,
   so Chrome is asked to use the discrete card (no effect on single-card machines). Check the GPU line the tool prints: on a different card, do not --write unless you mean to change the whole forest.
   Colour is lossy WebP; depth (log2(z)/7) must be lossless, so it is a grayscale PNG. */
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';

const ROOT=fileURLToPath(new URL('../',import.meta.url)),OUT=join(ROOT,process.argv.includes('--write')?'src/data':'tests/.out/forest');

// Runs in the page
async function bake(){
const{NOISE,BG_VS}=await import('/src/engine/webgl.ts'),{OW,OW_TR,OW_IMG}=await import('/src/finishers/orbital/forest.ts');
const glc=document.createElement('canvas'),gl=glc.getContext('webgl2'),files=[],log=[];
const OS_WOOD=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uRg; uniform highp int uAA; // uRg: half width covered by the image, bottom, top, screen half width
${NOISE}
const float G=${OW.G.toFixed(2)}; const vec2 VP=vec2(.040,.108); // VP: direction the bag flies, kept open to see deep into the forest
const vec3 HAZE=vec3(.47,.67,.63);
vec3 C; float Z,PX; // colour and depth being drawn, how wide one pixel is
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void lay(vec3 c,float a,float d){ C=mix(C,c,a); if(a>.5)Z=d; }
float cv(vec2 w,int k,float sd){ // how dense the foliage is at w (positive means leaves)
  float n=fb(w*.62+sd)*1.5+vn(w*1.7+sd*3.)*.5-1.;
  if(k==0)return n*1.75+(w.y-2.10)*.85+.55*pow(abs(w.x)/(uRg.w*7.6),2.)-.55*exp(-pow((w.x-.3)/1.6,2.))-.34; // near canopy: covers the top edge, dense in the corners, sparse in the middle
  if(k==1)return n*1.55+(w.y-2.35)*.85-.55*exp(-pow((w.x-.4)/1.7,2.));
  if(k==2)return (.42+.62*vn(vec2(w.x*.62+sd,3.))+.34*vn(vec2(w.x*1.9,sd))-.30*exp(-pow((w.x-.6)/2.2,2.))-(w.y+G))*1.7+n*.30; // undergrowth on the ground
  return (.62*exp(-pow((w.x-sd)/1.05,2.))+.30*exp(-pow((w.x-sd-1.2)/.7,2.))+.16*vn(w*2.3)-(w.y+G))*2.+n*.22-.12-.9*smoothstep(1.7,2.6,abs(w.x-sd-.4)); // a separate bush around x = sd
}
void leaves(vec2 w,float s,int k,float sd,vec3 dk,vec3 md,vec3 lt,float d,float fog){ // leaf by leaf, drawing only those growing where it is dense; the upper left of each clump catches the sun
  if(cv(w,k,sd)<-.55||k>1&&w.y<-G-.05)return; vec2 p=w*s,c=floor(p); float best=-1.; vec3 col=dk; float a=0.,D0=cv(w,k,sd)+.10*(vn(w*s*.55)-.5),in0=smoothstep(.10,.24,D0)*(k>1?smoothstep(-G-.02,-G+.03,w.y):1.);
  if(in0>0.)lay(mix(mix(dk*.80,mix(dk,md,.62),smoothstep(.30,.72,vn(w*s*.30+sd)*.55+vn(w*s*.8)*.45)),HAZE*.72,fog),in0,d); // solid leaf mass inside
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 q=c+vec2(i,j); float h=h2(q+sd*1.7),h3=h2(q+sd+4.7); if(h<best)continue; vec2 m=q+.5+.75*(vec2(h3,h2(q+sd+9.1))-.5),v=m/s; float D=cv(v,k,sd); if(D<.10*h3-.02||k>1&&v.y<-G+.02)continue;
    vec2 e=rot(h3*6.2831853+.6*sin(v.x*2.))*(p-m); float t=e.x/.82,r=.36*(1.-t*t),x=abs(e.y)-r; if(abs(t)>1.||x>0.)continue;
    best=h; a=max(a,smoothstep(0.,-PX*d*s*1.2,x)); float L=clamp((D-cv(v+vec2(-.22,.34),k,sd))*1.7+.36+.34*(h2(q+2.3)-.5)-.26*smoothstep(.4,1.6,D)+(k>1?.95:.55)*(vn(v*(k>1?1.9:1.15)+sd*2.)-.45),0.,1.);
    col=mix(mix(dk,md,smoothstep(.05,.50,L)),lt,smoothstep(.55,1.,L))*(.86+.24*step(0.,e.y)); }
  if(a>0.)lay(mix(col,HAZE*.72,fog),a,d);
}
void trunk(vec2 w,float xc,float r,float d,float sd,float fog){ // trunk: base flaring into roots, bark split lengthwise, dappled sunlight
  float y=w.y+G,bend=.035*sin(sd*7.)*y+r*.22*sin(y*.55+sd),R=r*(1.+.62*exp(-y/(r*1.25))+.42*exp(-y/(r*.42))-.10*smoothstep(1.,5.,y)),u=(w.x-xc-bend)/R; if(abs(u)>1.15)return;
  R*=1.+.05*(vn(vec2(y*2.2,sd+(u<0.?0.:9.)))-.5)+.22*exp(-y/(r*.5))*sin(u*6.+sd*3.); u=(w.x-xc-bend)/R; float foot=y+.05*r+.16*r*(abs(sin(u*4.2+sd))-.5)-.30*r*u*u*exp(-abs(y)/r),aw=PX*d;
  float a=smoothstep(aw,-aw,(abs(u)-1.)*R)*smoothstep(-aw,aw*2.,foot); if(a<=0.)return; float s=asin(clamp(u,-1.,1.));
  float n=fb(vec2(s*2.4+sd*5.,y*.42)),f=vn(vec2(s*11.+n*4.+sd*2.,y*1.0+n*2.)),g=vn(vec2(s*27.+n*7.,y*3.0+sd)),cr=smoothstep(.40,.18,f)*.75+smoothstep(.36,.14,g)*.40; // bark cracks
  float l=clamp(.60-.52*u-.26*u*u+(n-.5)*.42,0.,1.),dp=smoothstep(.54,.70,fb(vec2(u*.55+sd*3.,y*.60+sd)+vec2(0.,.2*u)))*smoothstep(.95,.2,abs(u+.18));
  vec3 c=mix(vec3(.085,.110,.115),vec3(.335,.365,.300),smoothstep(.05,.75,l)); c=mix(c,vec3(.74,.77,.60),dp*(.34+.58*l)); c*=1.-.62*min(cr,1.); c+=vec3(.10,.12,.09)*smoothstep(.62,.80,f)*l;
  c=mix(c,vec3(.17,.26,.11),.60*exp(-y/(r*2.2))*smoothstep(.35,.7,vn(vec2(s*3.+sd,y*3.)))); c*=mix(.52,1.,smoothstep(-.05,.55*r+.2,y))*mix(1.,.55,smoothstep(1.7,3.3,w.y)); // moss at the base, darkening up toward the canopy
  lay(mix(c,HAZE*.70,fog),a,d);
}
void limb(vec2 w,vec2 a,vec2 b,vec2 c,float r,float d,float fog){ // curved tapering branch
  float m=1e3,k=0.; vec2 p=a; for(int i=1;i<=7;i++){ float t=float(i)/7.; vec2 q=mix(mix(a,b,t),mix(b,c,t),t),e=q-p,g=w-p; float h=clamp(dot(g,e)/dot(e,e),0.,1.),x=length(g-e*h)-r*(1.-.86*(t-(1.-h)/7.)); if(x<m){m=x;k=g.y-e.y*h;} p=q; }
  float aw=PX*d; if(m>aw)return; lay(mix(mix(vec3(.08,.10,.10),vec3(.36,.39,.31),smoothstep(-r*.4,r*.8,k+.3*r*(vn(w*14.)-.5))),HAZE*.7,fog),smoothstep(aw,-aw,m),d);
}
void ground(vec2 a,float d){ // ground: bare earth mixed with grass, tree shadows in horizontal bands, patches of sun
  vec2 q=vec2(a.x*d,d); float gr=smoothstep(.40,.60,fb(q*vec2(.34,.30)+vec2(3.7,1.2))+.16*(abs(q.x-.3)/(1.5+.18*d)-.62)),sh=smoothstep(.36,.62,fb(q*vec2(.30,.46)+9.)+.10*vn(q*vec2(1.6,2.6))),fine=vn(q*vec2(17.,11.)),mid=vn(q*vec2(5.2,3.6)),near=smoothstep(12.,4.5,d);
  float bl=vn(vec2(a.x*230.+1.6*vn(q*3.),a.y*30.))*.65+vn(vec2(a.x*110.+1.2*vn(q*2.),a.y*18.))*.35; // grass blades
  vec3 e=mix(vec3(.225,.215,.150),vec3(.565,.490,.335),sh)*(.84+.22*mid+.20*(fine-.5)*near),g=mix(vec3(.085,.205,.095),vec3(.390,.600,.230),sh)*(.80+.30*mid+.42*(bl-.5)*near);
  gr=clamp(gr+(bl-.5)*.55*near*gr*(1.-gr)*4.,0.,1.); vec3 c=mix(e,g,gr); vec2 k=floor(q*vec2(6.,5.)),f=fract(q*vec2(6.,5.))-.5; float h=h2(k),pb=smoothstep(.20*fract(h*31.)+.05,.02,length((f-.4*(vec2(h2(k+3.),h2(k+8.))-.5))*vec2(1.,1.5)))*step(.80,h)*(1.-gr); c=mix(c,mix(vec3(.30,.28,.22),vec3(.66,.61,.48),sh),pb*.7*near); // pebbles
  c=mix(c,HAZE*.80,smoothstep(9.,24.,d)*.38); lay(c,1.,d);
}
const vec4 TR[5]=vec4[5](${OW_TR.map(v=>`vec4(${v.map(x=>x.toFixed(3))})`)});
void tree(vec2 a,int i,float K){ vec4 t=TR[i]; vec2 w=a*t.y; float x=t.x*uRg.w*t.y*(i==1||i==2?1.+1.1*(1.05-K):1.),r=t.z*K; vec2 g=(vec2(w.x-x-r*.15,(-w.y-G)*3.))/r; lay(vec3(.035,.060,.040),.62*exp(-dot(g,g)*.30)*step(w.y,-G+r*.4),Z); // shadow at the base
  if(i<3){ for(int j=0;j<4;j++){ float f=float(j),s=mod(f+float(i),2.)<.5?-1.:1.,h=h1(t.w+f*3.),y=1.05+.52*f+.3*h; vec2 p=vec2(x+s*r*.4,y),e=p+vec2(s*(1.1+1.1*h)*K,.75+.55*h); limb(w,p,vec2(mix(p.x,e.x,.62),p.y+.16),e,r*(.34-.05*f),t.y,.10); limb(w,mix(p,e,.52)+vec2(0,-.06),mix(p,e,.6)+vec2(s*.35,.05),mix(p,e,.6)+vec2(s*.95*K,.55*h-.05),r*.13,t.y,.10); } }
  trunk(w,x,r,t.y,t.w,i<3?.09:0.); }
void scene(vec2 a){
  float K=clamp(uRg.w/.62,.62,1.05),gl=exp(-pow(abs(a.x-VP.x)/.125,2.))*smoothstep(.34,.10,a.y)*smoothstep(-.20,.02,a.y),up=smoothstep(.05,.42,a.y); C=mix(mix(vec3(.255,.415,.405),vec3(.10,.200,.165),up),vec3(.62,.80,.74),gl*.80); Z=90.;
  C+=vec3(.10,.14,.12)*pow(vn(vec2(a.x*13.+a.y*4.5,1.7)),2.)*(1.-up); // slanted sun shafts in the mist
  const float D[6]=float[6](64.,50.,39.,31.,25.,20.);
  for(int i=0;i<6;i++){ float d=D[i],f=float(i),fg=mix(.80,.16,f/5.),s=1.75-.05*f; vec2 w=a*d; float k0=floor(w.x/s); // trunks receding into the mist, leaving a path in the middle
    for(int j=-1;j<2;j++){ float k=k0+float(j),h=h1(k*3.1+f*17.),x=(k+.5+.62*(h1(k*5.7+f*9.)-.5))*s; if(h<.20||abs(x-VP.x*d)<(i<2?.012*d:1.0+.046*d))continue; float r=.15+.17*h1(k+f*31.),y=w.y+G,u=(w.x-x-.05*sin(k)*y*.4)/(r*(1.+.5*exp(-y/.5))); if(abs(u)>1.2)continue;
      float n=vn(vec2(u*2.+k*7.,y*.5+f)); vec3 c=mix(vec3(.040,.085,.105),vec3(.150,.225,.215),clamp(.55-.55*u+(n-.5)*.9,0.,1.)); c*=mix(1.,.55,smoothstep(.10,.34,a.y)); lay(mix(c,mix(HAZE*.62,HAZE*1.12,gl),i<2?mix(fg,.90,gl):fg),smoothstep(PX*d/r,-PX*d/r,abs(u)-1.)*step(-.1,y),d); }
    float cn=fb(w*vec2(.17,.21)+f*7.)*1.3+vn(w*.75+f*3.)*.35+(a.y-.235-.012*f)*5.5-.62-.45*gl; vec3 lf=mix(vec3(.030,.085,.060),vec3(.110,.235,.115),smoothstep(.30,.75,vn(w*2.1+f)*.6+vn(w*4.7)*.4)); lay(mix(lf,HAZE*.55,fg*.72),smoothstep(-.06,.12,cn+.22*(vn(w*3.3+f*5.)-.5)),d); }
  if(a.y<0.){ float d=G/-a.y; if(d<30.){ float e=smoothstep(30.,20.,d); vec3 B=C; float z=Z; ground(a,d); C=mix(B,C,e); if(e<.5)Z=z; } }
  leaves(a*18.5,9.5,2,4.,vec3(.060,.150,.085),vec3(.110,.250,.115),vec3(.230,.400,.180),18.5,.30); leaves(a*16.5,11.,2,11.,vec3(.058,.160,.066),vec3(.120,.290,.100),vec3(.300,.485,.175),16.5,.15);
  leaves(a*10.8,13.,1,2.,vec3(.040,.125,.066),vec3(.110,.285,.108),vec3(.330,.530,.190),10.8,.10);
  tree(a,0,K); { float x=.79*uRg.w*9.8; leaves(a*9.8,16.,3,x,vec3(.050,.150,.055),vec3(.110,.295,.085),vec3(.340,.560,.180),9.8,.03); } tree(a,1,K); tree(a,2,K);
  leaves(a*8.4,14.,1,7.,vec3(.034,.112,.052),vec3(.115,.305,.095),vec3(.390,.610,.200),8.4,.02);
  tree(a,3,K); tree(a,4,K); leaves(a*6.2,15.,0,5.,vec3(.024,.084,.040),vec3(.085,.235,.075),vec3(.310,.520,.160),6.2,0.);
  C+=vec3(.95,1.,.80)*.075*pow(vn(vec2((a.x+a.y*.42)*7.5+2.,.5)),3.)*smoothstep(-.32,.30,a.y)*smoothstep(.75,.05,abs(a.x-.10)); // a few faint sun bands
}
void main(){
  vec3 c=vec3(0); float z=0.; PX=(uRg.z-uRg.y)/uRes.y; int N=uAA; for(int i=0;i<N;i++){ vec2 j=(vec2(i%2,i/2)+.5)/2.-.5; if(N==1)j=vec2(0); vec2 u=(gl_FragCoord.xy+j)/uRes; scene(vec2((u.x*2.-1.)*uRg.x,mix(uRg.y,uRg.z,u.y))); c+=C; if(i==0)z=Z; }
  o=vec4(c/float(N),clamp(log2(z)/7.,0.,1.));
}`;
const P=gl.createProgram();
for(const[t,s]of[[gl.VERTEX_SHADER,BG_VS],[gl.FRAGMENT_SHADER,OS_WOOD]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(P,h)}
gl.linkProgram(P); // compile and wait (about a minute)
if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error('shader: '+[...gl.getAttachedShaders(P).map(h=>gl.getShaderInfoLog(h)),gl.getProgramInfoLog(P)].filter(Boolean).join('\n'));
const U=n=>gl.getUniformLocation(P,n),b64=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.readAsDataURL(b)});
gl.useProgram(P);gl.bindVertexArray(gl.createVertexArray());
const crc=(()=>{const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});return d=>{let c=~0;for(const b of d)c=T[(c^b)&255]^c>>>8;return~c>>>0}})();
async function grayPng(w,h,g){ // 8-bit grayscale PNG, each row picks the filter with the smallest total difference
  const raw=new Uint8Array((w+1)*h),line=new Uint8Array(w),paeth=(a,b,c)=>{const p=a+b-c,x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);return x<=y&&x<=z?a:y<=z?b:c};
  for(let y=0;y<h;y++){let best=1e9;for(let f=0;f<5;f++){let s=0;for(let x=0;x<w;x++){const i=y*w+x,a=x?g[i-1]:0,b=y?g[i-w]:0,c=x&&y?g[i-w-1]:0,v=line[x]=g[i]-[0,a,b,a+b>>1,paeth(a,b,c)][f];s+=v<128?v:256-v}if(s<best){best=s;raw[y*(w+1)]=f;raw.set(line,y*(w+1)+1)}}}
  const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()),u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
  const chunk=(type,data)=>{const d=new Uint8Array(4+data.length);for(let i=0;i<4;i++)d[i]=type.charCodeAt(i);d.set(data,4);return[new Uint8Array(u32(data.length)),d,new Uint8Array(u32(crc(d)))]};
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),...chunk('IHDR',[...u32(w),...u32(h),8,0,0,0,0]),...chunk('IDAT',z),...chunk('IEND',[])],{type:'image/png'});
}
for(const[name,I]of Object.entries(OW_IMG)){
  const{w,h}=I,tex=gl.createTexture(),fb=gl.createFramebuffer(),D=new Uint8Array(w*h*4);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.viewport(0,0,w,h);
  gl.uniform2f(U('uRes'),w,h);gl.uniform4f(U('uRg'),...I.rg,I.tw);gl.uniform1i(U('uAA'),4);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,D);
  if(gl.isContextLost())throw new Error('WebGL context lost while drawing '+name);
  gl.deleteFramebuffer(fb);gl.deleteTexture(tex);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),img=x.createImageData(w,h),g=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let i=0;i<w;i++){const s=((h-1-y)*w+i)*4,d=(y*w+i)*4;img.data[d]=D[s];img.data[d+1]=D[s+1];img.data[d+2]=D[s+2];img.data[d+3]=255;g[y*w+i]=D[s+3]} // readPixels returns the bottom row first, image files store the top row first
  x.putImageData(img,0,0);
  const color=await new Promise(r=>c.toBlob(r,'image/webp',.82)),depth=await grayPng(w,h,g);
  const back=await createImageBitmap(depth,{colorSpaceConversion:'none',premultiplyAlpha:'none'});x.drawImage(back,0,0);const E=x.getImageData(0,0,w,h).data;let err=0;for(let i=0;i<g.length;i++)err=Math.max(err,Math.abs(E[i*4]-g[i]));
  log.push(`${name} ${w}x${h}: colour ${color.size} bytes, depth ${depth.size} bytes, largest depth error ${err}`);
  files.push([`forest-${name}.webp`,await b64(color)],[`forest-${name}-depth.png`,await b64(depth)]);
}
const info=gl.getExtension('WEBGL_debug_renderer_info');
return{files,log,gpu:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL)};
}

// OW_IMG is not exported from forest.ts: add an export to what the dev server sends, the game source stays as is
const expose={name:'bake-forest',transform:(code,id)=>id.endsWith('/finishers/orbital/forest.ts')?{code:code+'\nexport{OW_IMG};',map:null}:undefined};
const server=await createServer({root:ROOT,configFile:join(ROOT,'vite.config.ts'),logLevel:'error',plugins:[expose],server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-gpu-watchdog','--force_high_performance_gpu']});
  const page=await(await browser.newContext({serviceWorkers:'block'})).newPage();
  page.on('pageerror',e=>console.error(String(e.stack||e).slice(0,400)));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0}); // the game loop does not need to run
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(()=>document.querySelector('#load')===null,null,{timeout:180000,polling:100});
  const{files,log,gpu}=await page.evaluate(bake);
  await mkdir(OUT,{recursive:true});
  for(const[name,data]of files)await writeFile(join(OUT,name),Buffer.from(data,'base64'));
  console.log([...log,'GPU: '+gpu,'Written to '+OUT].join('\n'));
}finally{await browser?.close();await server.close()}
