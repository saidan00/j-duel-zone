/* The sheets of its moves: for every attack the wind-up with its tell, and the moment before it lands, then its guard. One sheet for each phase.
   Everything is seen by the player: the camera, the skeleton and the numbers of a pose are those of the game (src/engine/view.ts, src/bosses/shared/rig.ts, src/bosses/guardian/body.ts), so a pose can be copied from here into the fight */
import {add,sub,mul,dot,len,norm,cross,mat,frame,shot,aim,FRONT,TAN} from './figure.ts';import type {V,Item} from './figure.ts';
import {clamp,lerp} from '../../../../src/core/num.bake.ts';import {m3m,m3tv,m3v,rotAxis} from '../../../../src/core/math.ts';
type Tell='fast'|'heavy'|'grab';
const TELL:Record<Tell,V>={fast:[.16,.52,1],heavy:[1,.10,.05],grab:[1,.80,.06]},css=(c:V,a=1)=>`rgba(${c.map(v=>Math.round(v*255))},${a})`;
/* L is its right arm (left of the picture), R its left. open: hands open, the palms facing each other, or only its right hand, its back turned to palm. cam: where the player has been moved, and what they look at. curl: that hand beckons. wave: strokes beside it, as it moves. hold: its right hand has the player: how far right, up and ahead of their eyes, palm up. elbow: where the elbows point, for its left arm. slide: how far the halves have slid toward the fists. flash: which hands flash. trail: the way each hand came, in the scene, up to where it is now. out: how far the armor has burst */
interface Pose{root?:V;turn?:V;head?:V;L?:V;R?:V;shield?:V;open?:boolean|'L';curl?:boolean;wave?:boolean;palm?:V;hold?:V;cam?:{at:V;look:V;roll?:number};elbow?:V;slide?:number;flash?:('L'|'R')[];rings?:number;gray?:boolean;speed?:boolean;trail?:{L?:V[];R?:V[]};knock?:V;halves?:'free';out?:number}
const Y:V=[0,1,0],rows=(m:V[])=>m.flat(),A1=.56,A2=.66,REST={L:[-.70,-.10,.50],R:[.58,.10,.56]},REST2={L:[-.60,.10,.54],R:[.60,.10,.54]},SIZE=1.04,DROP=-.26,BACK=-.07;
const sized=(v:V)=>add(mul(v,SIZE),[0,DROP,BACK]),shoulder=(s:number)=>[s*.60,.50,-.01];
function elbow(s:number,F:V,to:V=[.85,-.60,-.45]){const S=shoulder(s),d=sub(F,S),l=Math.max(len(d),.34),k=Math.max(1,l/((A1+A2)*.995)),a=A1*k,b=A2*k,z=norm(d),cs=clamp((a*a+l*l-b*b)/(2*a*l),-1,1);let po:V=[s*to[0],to[1],to[2]];po=norm(sub(po,mul(z,dot(po,z))));
  return{S,E:add(S,add(mul(z,a*cs),mul(po,a*Math.sqrt(1-cs*cs)))),po,k}}
const lower=(E:V,F:V,po:V)=>frame(sub(F,E),norm(sub(Y,mul(po,.45)))),grip=m3tv(rows(frame([-.30,.06,1],Y)),[-.07,-.02,.26]);
const halves=[-1,1].map(s=>{const F=s<0?REST2.L:REST2.R,{E,po}=elbow(s,F),W=rows(lower(E,F,po)),Q=rows(frame([s*.42,.04,1],Y));return{of:[0,3,6].map(j=>m3tv(W,Q.slice(j,j+3))),at:m3tv(W,sub(add(F,[s*.045,0,.225]),E))}});
const upper=(s:number,F:V,to?:V)=>{const{S,E}=elbow(s,F,to);return norm(sub(E,S))};
function padTurn(s:number,F:V,to?:V){const r=upper(s,s<0?REST.L:REST.R),a=upper(s,F,to),X=cross(r,a),l=len(X);if(l<1e-4)return[1,0,0,0,1,0,0,0,1];return rotAxis(mul(X,1/l) as [number,number,number],Math.min(1.1,Math.atan2(l,dot(r,a))*lerp(.60,.20,clamp((r[2]-a[2])*2.5,0,1))))}
/** The body in a pose, in the scene, and the two hands */
function body(o:Pose,two:boolean,tell?:V){
  const rest=two?REST2:REST,[yaw,bow,lean]=o.turn||[0,.05,0],M=m3m(rotAxis(Y as [number,number,number],yaw),m3m(rotAxis([1,0,0],bow),rotAxis([0,0,1],lean))),hip=[0,-.50,0],root=o.root||[0,0,0],pos=add(add(root,hip),m3v(M,mul(hip,-1)));
  const world=(v:V)=>add(pos,m3v(M,sized(v))),list:Item[]=[],free:Item[]=[],front:Item[][]=[[],[]];let arm=-1;const put=(n:string,x:V,y:V,z:V,p:V,c?:V)=>{const r=(v:V)=>mul(m3v(M,v),SIZE),t:Item=[n,mat(r(x),r(y),r(z),world(p)),c];list.push(t);if(arm>=0&&/fore|claw|curl|shield|half/.test(n))front[arm].push(t)};
  let palm=o.palm;if(o.hold){const[x,y,z]=cam.axes,[r,u,f]=o.hold,p=sub(m3tv(M,sub(add(cam.at,add(add(mul(x,r),mul(y,u)),mul(z,-f))),pos)),[0,DROP,BACK]);o={...o,L:mul(p,1/SIZE)};palm=m3tv(M,add(mul(y,-1),mul(z,-.35)))}
  const I=(n:string)=>put(n,[1,0,0],Y,[0,0,1],[0,0,0]);I('torso');I('inner');
  const[hx,hy]=o.head||[.04,0],H=m3m(rotAxis([0,1,0],hy),rotAxis([1,0,0],hx)),h=add([0,.80,.03],m3v(H,[0,.27,0]));for(const n of['helm','crest'])put(n,H.slice(0,3),H.slice(3,6),H.slice(6,9),h);
  const un=(v:V)=>m3tv(M,v);for(const n of['skirt','liner'])put(n,un([1,0,0]),un(Y),un([0,0,1]),[0,-.36,0]); // hangs straight
  const hands=[-1,1].map(s=>{const i=arm=s<0?0:1,F=(s<0?o.L:o.R)||(s<0?rest.L:rest.R),{S,E,po,k}=elbow(s,F,o.elbow),U=frame(sub(E,S),[0,1,.01]),c=tell&&o.flash?.includes(s<0?'L':'R')?tell:undefined,open=o.open===true||o.open==='L'&&s<0,hit=c&&!(s<0&&!two&&o.shield&&!open)?c:undefined;
    const W=open?frame(sub(F,E),palm||[s,0,-.25]):lower(E,F,po);
    put('up',mul(U[0],s),U[1],mul(U[2],k),S);put('core',U[0],U[1],mul(U[2],.56*k),S);put('ball',[1,0,0],Y,[0,0,1],E);put('core',W[0],W[1],mul(W[2],.5*k),E);
    if(open)put(o.curl?'curl':'claw',mul(W[0],s),W[1],mul(W[2],k),E,hit);else if(two)put('fore',mul(W[1],-1),mul(W[0],s),mul(W[2],k),E,hit);else put('fore',mul(W[0],s),W[1],mul(W[2],k),E,hit);
    const R=padTurn(s,F,o.elbow),D=frame([s*.60,.64,.48],Y),T=(v:V,m:number)=>m3v(R,mul(v,m));put('pad',T(D[0],s*.66),T(D[1],.66),T(D[2],.66),add(S,T([s*.02,.155,.01],1)));
    if(two&&o.halves!=='free'){const w=rows(lower(E,F,po)),{of,at}=halves[i];put(s<0?'halfL':'halfR',m3v(w,of[0]),m3v(w,of[1]),m3v(w,of[2]),add(add(E,m3v(w,at)),mul(W[2],o.slide||0)),c)}
    if(!two&&s<0){const Q=frame([...(o.shield||[-.30,.06]),1],Y);if(open){const q=frame([-1,.12,.16],Y);put('shield',q[0],q[1],q[2],add(add(E,mul(sub(F,E),.42)),[-.25,.0,.0]))} // strapped to the forearm while the hand is open
      else put('shield',Q[0],Q[1],Q[2],add(F,m3v(rows(Q),grip)),c)}
    return world(F)});
  if(o.halves==='free')for(const s of[-1,1]){const q=frame([s*.35,.25,1],[s*.55,1,0]);free.push([s<0?'halfL':'halfR',mat(q[0],q[1],q[2],[s*.62,.02,1.15])])}
  // it bursts; the torso drops, so that the storm shows
  if(o.out){const mid:V=[0,-.05,0];list.forEach((t,i)=>{const m=t[1],c:V=[m[12],m[13]-(/skirt/.test(t[0])?.75:0),m[14]],low=t[0]==='torso',d=norm(add(sub(c,mid),[0,.10,.25])),q=rotAxis(norm([Math.sin(i*3.1),Math.cos(i*1.7),Math.sin(i*5.3)]) as [number,number,number],.55),far=o.out!*(.8+.35*Math.sin(i*2.3)**2);
    for(const j of[0,4,8]){const v=m3v(q,[m[j],m[j+1],m[j+2]]);m[j]=v[0];m[j+1]=v[1];m[j+2]=v[2]}if(low){m[13]-=.62;m[14]-=.9}else{m[12]+=d[0]*far*.9;m[13]+=d[1]*far*(d[1]>0?.34:.85);m[14]+=d[2]*far*.3}});return{list:list.filter(t=>!/inner|core|ball|liner/.test(t[0])),hands,front}}
  return{list:[...list,...free],hands,front}}

/* ── One picture ── */
const PX=1100;let cam=FRONT;const at=(p:V)=>{const q=sub(p,cam.at),[x,y,z]=cam.axes,w=-TAN*dot(q,z);return[(dot(q,x)/w*.5+.5)*PX,(.5-dot(q,y)/w*.5)*PX,PX/2/w]};
const canvas=()=>{const c=document.createElement('canvas');c.width=c.height=PX;return c};
function yard(g:CanvasRenderingContext2D,two:boolean,gray?:boolean){ // a temple yard on a rainy night
  const c=gray?['#3a3b43','#26272d','#45464f','#1d1e23','#73747f']:two?['#3b2a78','#1c1240','#4a3592','#140c30','#9a86ee']:['#232a55','#12142b','#2f3768','#0c0d1e','#6f7bc4'],s=g.createLinearGradient(0,0,0,PX);s.addColorStop(0,c[0]);s.addColorStop(.72,c[1]);s.addColorStop(1,c[3]);g.fillStyle=s;g.fillRect(0,0,PX,PX);if(cam!==FRONT){const p=at([0,-2.26,-5]),k=p[2]*TAN*10/PX*2,[x,y]=cam.axes;g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(x[1],y[1]));g.scale(k,k);g.translate(-PX/2,-PX*.72)} // the wall stands behind the boss
  const far=cam===FRONT?0:PX*6;  const u=PX/100;g.fillStyle=c[2];g.globalAlpha=.55;g.beginPath();g.moveTo(-5*u,25*u);g.quadraticCurveTo(14*u,24*u,24*u,11*u);g.lineTo(76*u,11*u);g.quadraticCurveTo(86*u,24*u,105*u,25*u);g.lineTo(105*u,30*u);g.lineTo(-5*u,30*u);g.fill();for(const x of[4,20,76,92])g.fillRect(x*u,30*u,4.5*u,42*u);g.globalAlpha=.35;g.fillRect(0,30*u,PX,3*u);
  g.globalAlpha=1;g.fillStyle=c[3];g.fillRect(-far,72*u,PX+2*far,28*u+far);g.globalAlpha=.4;g.strokeStyle=c[2];g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-far,(73+i*i*1.5)*u);g.lineTo(PX+far,(73+i*i*1.5)*u);g.stroke()}if(far)g.restore();
  g.strokeStyle=c[4];g.lineWidth=2.4;g.globalAlpha=.34;for(let i=0;i<64;i++){const x=(i*379)%PX,y=(i*617)%PX;g.beginPath();g.moveTo(x,y);g.lineTo(x-14,y+44+(i%5)*8);g.stroke()}g.globalAlpha=1}
const glow=(g:CanvasRenderingContext2D,x:number,y:number,r:number,c:V,a:number)=>{const s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,css(c,a));s.addColorStop(.45,css(c,a*.38));s.addColorStop(1,css(c,0));g.fillStyle=s;g.fillRect(0,0,PX,PX)};
const flare=(g:CanvasRenderingContext2D,x:number,y:number,r:number,c:V)=>{for(const[k,f]of[[1,css(c)],[.62,'#fff']]as[number,string][]){g.fillStyle=f;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4+.12,q=i%2?r*.065*(k<1?.7:1):r*k*(i%4?.62:1);g.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}g.fill()}};
function burst(g:CanvasRenderingContext2D,x:number,y:number,r:number){for(const[k,c,n]of[[1,'#5b38c8',0],[.74,'#a98bff',.1],[.46,'#f1eaff',.2]]as[number,string,number][]){g.fillStyle=c;g.beginPath();for(let i=0;i<22;i++){const a=i*Math.PI/11+n,q=r*k*(i%2?.46:.82+.22*Math.sin(i*4.7));g.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}g.fill()}}
const bolt=(g:CanvasRenderingContext2D,x:number,y:number,a:number,r0:number,r1:number,w:number,seed:number)=>{const p=Array.from({length:7},(_,i)=>{const r=lerp(r0,r1,i/6),o=i%6?(i%2?1:-1)*(14+10*Math.sin(seed+i*2.1)):0;return[x+Math.sin(a)*r+Math.cos(a)*o,y-Math.cos(a)*r+Math.sin(a)*o]});for(const[k,c]of[[2.6,'#7a52e8'],[1,'#f1eaff']]as[number,string][]){g.strokeStyle=c;g.lineWidth=w*k;g.lineJoin='miter';g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]));g.stroke()}};
/** A tapered stroke along points of the scene, thick where the blow is now */
function trail(g:CanvasRenderingContext2D,pts:V[],c:V){const P=(t:number)=>{const n=pts.length-1;let q=pts;for(let k=n;k>0;k--)q=q.slice(0,k).map((v,i)=>add(mul(v,1-t),mul(q[i+1],t)));return at(q[0])},N=40,l:V[]=[],r:V[]=[];for(let i=0;i<=N;i++){const t=i/N,a=P(t),b=P(Math.min(1,t+.01)),d=P(Math.max(0,t-.01)),x=b[0]-d[0],y=b[1]-d[1],m=Math.hypot(x,y)||1,w=.15*a[2]*Math.pow(t,1.2);l.push([a[0]-y/m*w,a[1]+x/m*w]);r.unshift([a[0]+y/m*w,a[1]-x/m*w])}
  const a=P(0),b=P(1),s=g.createLinearGradient(a[0],a[1],b[0],b[1]);s.addColorStop(0,css(c,0));s.addColorStop(1,css(c,.62));g.fillStyle=s;g.beginPath();[...l,...r].forEach(q=>g.lineTo(q[0],q[1]));g.fill()}
function picture(o:Pose,two:boolean,type?:Tell){
  const c=canvas(),g=c.getContext('2d')!,col=type&&TELL[type],big=type==='heavy'?1.35:type==='grab'?1.1:1,cam0=cam=o.cam?aim(o.cam.at,o.cam.look,o.cam.roll):FRONT,{list,hands,front}=body(o,two,o.flash?col:undefined);yard(g,two,o.gray);
  const core=at([0,.08,.2]);if(two&&!o.gray)glow(g,core[0],core[1],PX*.6,[.48,.32,1],.38);
  const marks=(['L','R']as const).flatMap((k,i)=>o.flash?.includes(k)?[{p:at(k==='L'&&!two&&o.shield&&!o.open?add(hands[0],[-.10,.02,.3]):hands[i])}]:[]);
  if(o.speed){const f=at(hands[o.trail?.R?1:0]),mid=o.trail?.L&&o.trail.R||o.cam,x=mid?PX/2:f[0],y=o.cam?PX/2:f[1];g.fillStyle='rgba(235,232,255,.30)';for(let i=0;i<46;i++){const a=i*Math.PI/23+.05*Math.sin(i*7),r=PX*(.56+.10*Math.sin(i*5.1)),w=.010+.012*Math.sin(i*3.3)**2;g.beginPath();g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x+Math.cos(a-w)*PX*1.6,y+Math.sin(a-w)*PX*1.6);g.lineTo(x+Math.cos(a+w)*PX*1.6,y+Math.sin(a+w)*PX*1.6);g.fill()}}
  for(const m of marks)glow(g,m.p[0],m.p[1],m.p[2]*1.05*big,col!,type==='grab'?.5:.9);
  if(o.out||o.halves){if(o.out)core[1]-=PX*.07;burst(g,core[0],core[1],PX*(o.out?.46:.47));for(let i=0;i<9;i++)bolt(g,core[0],core[1],i*.698+.2,PX*.2,PX*(.5+.08*Math.sin(i*3)),5,i)}
  const paint=(list:Item[])=>{const fig=canvas(),lit=canvas(),look={two,rings:o.rings,gray:o.gray,near:!!o.hold};shot(fig,list,{...look,style:1},cam0);shot(lit,list,{...look,style:2},cam0);
    g.drawImage(fig,0,0);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=o.gray||o.hold?.3:o.flash||two?.5:.75;g.filter='blur(13px)';g.drawImage(lit,0,0);g.restore()};
  paint(list);if(o.trail)for(const[i,k]of(['L','R']as const).entries())if(o.trail[k]){trail(g,[...o.trail[k],hands[i]],[.93,.91,1]);paint(front[i])} // over the body, under the hand
  if(!o.speed)for(const m of marks)flare(g,m.p[0],m.p[1],m.p[2]*(type==='heavy'?.80:type==='grab'?.34:.58),col!);
  if(type==='grab'&&!o.speed){g.font='900 190px "Segoe UI",sans-serif';g.textAlign='center';g.lineJoin='round';g.lineWidth=26;g.strokeStyle='#14121f';g.fillStyle=css(col!);for(const f of['strokeText','fillText']as const)g[f]('!',PX*.5,PX*.93)}
  if(o.wave){const h=at(add(hands[0],[.06,.16,.1]));g.strokeStyle='#f6f1ff';g.lineCap='round';for(const[k,w,a]of[[.30,10,.50],[.40,7,.42]]){g.lineWidth=w;g.beginPath();g.arc(h[0],h[1],h[2]*k,-Math.PI/2-a,-Math.PI/2+a);g.stroke()}}
  if(o.knock){const k=at(o.knock);g.strokeStyle='#fff3d8';g.lineCap='round';for(let i=0;i<11;i++){const a=i*Math.PI*2/11,r=k[2]*(.16+.03*(i%2)),e=k[2]*(.34+.14*(i%2));g.lineWidth=i%2?11:7;g.beginPath();g.moveTo(k[0]+Math.cos(a)*r,k[1]+Math.sin(a)*r);g.lineTo(k[0]+Math.cos(a)*e,k[1]+Math.sin(a)*e);g.stroke()}}
  return c}

/* ── The sheets ── */
type Card={wide?:boolean;n:string;t?:Tell;a:string;p:[string,string,Pose][]};
const KIND:Record<Tell,string>={fast:'Quick',heavy:'Heavy',grab:'Grab'},PARRY='Parry',BREAK='Perfect parry, or a quick hit to interrupt';
const FISTS={R:[[1.55,.45,-.2],[1.5,.2,1.0]]},DOWN={R:[[.95,1.35,.1],[1.15,1.25,1.0]]},BOTH={L:[[-.95,1.35,.1],[-1.2,1.25,1.0]],R:DOWN.R},CLOSE={L:[[-1.7,.25,.2],[-1.6,.15,1.1]],R:[[1.7,.25,.2],[1.6,.15,1.1]]};
const ONE:Card[]=[
  {n:'Straight punch',t:'fast',a:PARRY,p:[
    ['Wind-up','Its left fist goes back beside the shoulder',{root:[.03,-.03,-.10],turn:[.34,0,.04],head:[.04,-.28],L:[-.80,-.16,.46],R:[1.00,.40,.24],flash:['R']}],
    ['Strike','Straight at the player, the shield stays low',{root:[0,-.10,.52],turn:[-.38,.14,0],head:[-.06,.32],L:[-.84,-.20,.30],R:[.50,.36,1.10],speed:true,trail:FISTS}]]},
  {n:'Shield sweep',t:'fast',a:PARRY,p:[
    ['Wind-up','The shield swings out to its right, edge first',{root:[-.03,0,-.08],turn:[-.34,0,-.05],head:[.04,.30],L:[-1.04,.22,.34],shield:[-1.5,.10],flash:['L']}],
    ['Strike','A flat sweep from its right to its left, the edge leads',{root:[-.05,-.10,.46],turn:[.26,.10,-.04],head:[-.04,-.20],L:[-.16,.16,1.02],R:[.84,.0,.30],shield:[-2.6,.25],speed:true,trail:{L:[[-2.1,.35,.1],[-1.7,-.05,1.5]]}}]]},
  {n:'Shield ram',t:'heavy',a:BREAK,p:[
    ['Wind-up','It crouches behind the shield and leans back',{root:[-.05,-.16,-.20],turn:[-.30,.24,-.06],head:[-.16,.26],L:[-.74,-.24,.34],R:[.56,.10,.50],shield:[-.20,.22],flash:['L']}],
    ['Strike','The whole body drives the shield forward',{root:[0,-.12,.66],turn:[.16,.20,0],head:[-.18,-.10],L:[-.20,.20,.76],R:[.76,-.02,.34],shield:[-.06,.10],speed:true}]]},
  {n:'Thunder hammer',t:'heavy',a:BREAK,p:[
    ['Wind-up, the longest','Its left fist rises above the shoulder',{root:[0,.02,-.14],turn:[.14,-.12,0],head:[-.02,-.12],L:[-.78,-.16,.44],R:[.80,1.10,.20],flash:['R']}],
    ['Strike','Down from above, with the weight of the body',{root:[0,-.14,.46],turn:[-.18,.28,0],head:[-.22,.14],L:[-.82,-.10,.32],R:[.44,.38,1.10],speed:true,trail:DOWN}]]},
  {n:'Grab',t:'grab',a:'Dodge only',p:[
    ['Wind-up, the screen turns gray','Both hands open wide, the shield hangs on the forearm',{root:[0,.02,-.12],turn:[0,-.06,0],head:[-.02,0],L:[-.98,.56,.40],R:[.98,.56,.40],open:true,flash:['L','R'],gray:true}],
    ['Strike','The hands close from both sides',{root:[0,-.10,.46],turn:[0,.14,0],head:[-.12,0],L:[-.62,.50,.96],R:[.62,.50,.96],open:true,flash:['L','R'],gray:true,speed:true,trail:CLOSE}]]},
  {n:'Shield guard',a:'Open it with a heavy hit',p:[
    ['Quick hits bounce off','Each lights a ring. At two rings it counters with a sweep',{root:[0,-.05,-.06],turn:[0,.10,0],head:[.10,0],L:[-.20,.27,.66],R:[.50,-.06,.44],shield:[.02,.04],rings:2}],
    ['A heavy hit opens it','The shield swings aside, the chest is bare',{root:[.06,-.04,-.16],turn:[-.24,-.14,.09],head:[-.10,.16],L:[-1.00,.34,.34],R:[.74,.10,.40],shield:[-.95,.25],knock:[-1.16,.10,.5]}]]},
];
const TWO:Card[]=[
  {n:'Straight punch',t:'fast',a:PARRY,p:[
    ['Wind-up','One fist goes back, fist and half flash together',{root:[.03,-.03,-.10],turn:[.32,0,.04],head:[.04,-.28],L:[-.70,.02,.50],R:[.98,.34,.28],flash:['R']}],
    ['Strike','Left, right, left: even, like a drum beat',{root:[0,-.10,.34],turn:[-.40,.10,0],head:[-.06,.34],L:[-.80,.02,.30],R:[.76,.46,1.04],speed:true,trail:FISTS}]]},
  {n:'Thunder hammer',t:'heavy',a:BREAK,p:[
    ['Wind-up, the longest','It comes later than the beat of the punches',{root:[0,.02,-.14],turn:[.14,-.12,0],head:[-.02,-.12],L:[-.68,.0,.50],R:[.86,1.00,.20],flash:['R']}],
    ['Strike','Down from above, with the weight of the body',{root:[0,-.14,.34],turn:[-.18,.26,0],head:[-.22,.14],L:[-.78,.0,.34],R:[.60,.22,1.00],speed:true,trail:DOWN}]]},
  {n:'Twin hammers',t:'heavy',a:BREAK,p:[
    ['Wind-up','Both fists rise beside the head, the eyes stay free',{root:[0,.0,-.18],turn:[0,-.10,0],head:[-.02,0],L:[-.86,1.00,.16],R:[.86,1.00,.16],flash:['L','R']}],
    ['Strike','Both halves come down, the hardest hit of the fight',{root:[0,-.14,.34],turn:[0,.30,0],head:[-.24,0],L:[-.46,.20,.98],R:[.46,.20,.98],speed:true,trail:BOTH}]]},
  {n:'Grab',t:'grab',a:'Dodge only',p:[
    ['Wind-up, the screen turns gray','Both hands open wide, the halves turn outward',{root:[0,.02,-.12],turn:[0,-.06,0],head:[-.02,0],L:[-.98,.50,.40],R:[.98,.50,.40],open:true,flash:['L','R'],gray:true}],
    ['Strike','The hands close from both sides',{root:[0,-.10,.36],turn:[0,.14,0],head:[-.12,0],L:[-.66,.40,.94],R:[.66,.40,.94],open:true,flash:['L','R'],gray:true,speed:true,trail:CLOSE}]]},
  {wide:true,n:'Grab, if it is not dodged',a:'The player is lifted and thrown',p:[
    ['Caught','Its right hand closes on the player, the color comes back',{root:[0,-.08,.40],turn:[.05,.20,0],head:[-.18,-.05],hold:[-.03,-.46,1.30],R:[.90,.30,.60],open:'L',cam:{at:[.22,.15,3.70],look:[.12,.30,0]}}],
    ['Lifted','Up off the floor, above its head',{root:[0,0,.05],turn:[.25,-.22,0],head:[-.50,-.20],hold:[-.12,-.42,1.00],R:[.70,-.10,.40],open:'L',cam:{at:[.15,2.20,1.95],look:[.05,.50,.15]}}],
    ['Swung back','Out past its right shoulder',{root:[0,0,-.05],turn:[-.60,-.05,-.08],head:[-.15,-.45],hold:[-.18,-.40,1.00],R:[.66,.10,.50],open:'L',cam:{at:[-2.20,1.45,1.10],look:[.10,.75,.05],roll:-.42}}],
    ['Thrown','Far across the yard, while the view turns over',{root:[0,-.10,.40],turn:[.28,.28,.06],head:[-.20,-.20],L:[-.66,.80,1.08],R:[.85,-.10,.10],open:'L',palm:[-.2,1,-.6],speed:true,cam:{at:[.90,.80,7.20],look:[0,-.25,0],roll:-.30}}]]},
  {wide:true,n:'After the throw',a:'It waits on its spot, the player runs back',p:[
    ['On the floor','The player lies far away, the view tilted',{turn:[.10,0,0],head:[.10,0],L:[-.72,-.10,.40],R:[.72,-.10,.40],cam:{at:[.90,-1.95,7.40],look:[0,-.10,0],roll:.50}}],
    ['"Come here"','Its right hand reaches out, palm toward itself',{turn:[.10,-.04,.03],head:[-.04,-.06],L:[-.88,.34,.95],R:[.84,-.42,.22],open:'L',palm:[-.70,-.60,.50],cam:{at:[.30,-.80,5.90],look:[-.12,-.05,0]}}],
    ['"Come here"','The fingers beckon while the player gets up',{turn:[.10,-.04,.03],head:[-.10,-.06],L:[-.88,.42,.84],R:[.84,-.42,.22],open:'L',curl:true,wave:true,palm:[-.70,-.60,.50],cam:{at:[.30,-.35,5.90],look:[-.12,-.02,0]}}],
    ['Running back','The player runs in, its fists come up again',{speed:true,cam:{at:[.24,-.06,5.40],look:[0,.02,0],roll:.07}}]]},
  {n:'Drum guard',a:'Open it with a heavy hit',p:[
    ['The fists punch together','The halves slam shut into one drum, once or twice only',{root:[0,-.06,-.10],turn:[0,.10,0],head:[.06,0],L:[-.175,.16,.63],R:[.175,.16,.63],elbow:[1,-.46,.10],slide:.092}],
    ['A heavy hit opens it','The arms fly apart, the chest is bare',{root:[0,-.02,-.18],turn:[.06,-.14,.04],head:[-.12,-.10],L:[-.98,.26,.36],R:[.98,.34,.36],knock:[0,.09,.62]}]]},
  {n:'How it starts and ends',a:'',p:[
    ['At half health the drum bursts','The halves fly to its fists',{root:[0,.0,-.10],turn:[0,-.10,0],head:[-.10,0],L:[-.98,.22,.36],R:[.98,.22,.36],halves:'free'}],
    ['Finish','The armor flies apart, the storm gets out',{out:.62}]]},
];
const two=document.body.dataset.phase==='2',$=(q:string)=>document.querySelector<HTMLElement>(q)!,only=document.body.dataset.only;
$('h1').textContent=`BOSS 2 MOVES, PHASE ${two?2:1}`;$('#sub').textContent=two?'Thunder-armored Guardian from half health, as the player sees it. Its left is on the right of the picture':'Thunder-armored Guardian, as the player sees it. Its left is on the right of the picture';
for(const c of two?TWO:ONE){if(only&&!c.n.startsWith(only))continue;const d=document.createElement('section');if(c.wide)d.className='wide';d.innerHTML=`<div class="head"><b>${c.n}</b>${c.t?`<span class="type"><i style="background:${css(TELL[c.t])}"></i>${KIND[c.t]}</span>`:''}<span class="ans">${c.a}</span></div><div class="pair"></div>`;
  for(const[n,t,o]of c.p){const f=document.createElement('figure');f.innerHTML=`<figcaption><b>${n}</b>${t}</figcaption>`;f.prepend(picture(o,two,c.t));d.querySelector('.pair')!.append(f)}$('#cards').append(d)}
document.body.dataset.ready='1';
