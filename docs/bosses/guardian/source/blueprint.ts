import LAC from '../../../../src/data/lac-bird.svg?raw';import {bend} from './bend.mjs';
import {add,sub,mul,dot,len,norm,mat,frame,plate} from './figure.ts';import type {V,Item} from './figure.ts';
/* Guard pose: the shield on the arm at the left of the screen, as in the approved sketch */
const SECOND=document.body.dataset.phase==='2',X:V=[1,0,0],Y:V=[0,1,0],Z:V=[0,0,1],items:Item[]=[['torso',mat(X,Y,Z,[0,0,0])],['inner',mat(X,Y,Z,[0,0,0])],['helm',mat(X,Y,Z,[0,1.07,.03])],['crest',mat(X,Y,Z,[0,1.07,.03])],['skirt',mat(X,Y,Z,[0,-.36,0])],['liner',mat(X,Y,Z,[0,-.36,0])]];
const L1=.56,L2=.66;for(const s of[-1,1]){const Sh=[s*.60,.50,-.01],F=SECOND?[s*.60,.10,.54]:s<0?[-.70,-.10,.50]:[.58,.10,.56],d=sub(F,Sh),l=Math.min(len(d),(L1+L2)*.995),z=norm(d),c=(L1*L1+l*l-L2*L2)/(2*L1*l);let po=[s*.85,-.60,-.45];po=norm(sub(po,mul(z,dot(po,z))));
  const E=add(Sh,add(mul(z,L1*c),mul(po,L1*Math.sqrt(1-c*c)))),U=frame(sub(E,Sh),[0,1,.01]),W=frame(sub(F,E),norm(sub(Y,mul(po,.45))));
  items.push(['up',mat(mul(U[0],s),U[1],U[2],Sh)],['fore',SECOND?mat(mul(W[1],-1),mul(W[0],s),W[2],E):mat(mul(W[0],s),W[1],W[2],E)],['core',mat(U[0],U[1],mul(U[2],L1),Sh)],['core',mat(W[0],W[1],mul(W[2],.5),E)],['ball',mat(X,Y,Z,E)]);
  const D=frame([s*.60,.64,.48],Y),pk=.66;items.push(['pad',mat(mul(D[0],s*pk),mul(D[1],pk),mul(D[2],pk),[s*.620,.655,.0])]);
  if(SECOND){const Q=frame([s*.42,.04,1],Y);items.push([s<0?'halfL':'halfR',mat(Q[0],Q[1],Q[2],add(F,[s*.045,0,.225]))])} // as big as on the shield, its middle on the middle of the fist
  else if(s<0){const Q=frame([-.30,.06,1],Y);items.push(['shield',mat(Q[0],Q[1],Q[2],add(F,[-.07,-.02,.26]))])}}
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
for(const v of VIEWS){const c=document.createElement('canvas');place(c,v.x-CW/2,TOP-12,CW,CHh);plate(c,v.yaw,K*DPR,v.cx,top+12/K-CHh/2/K,items,{two:SECOND});L(v.x-v.cx*K,TOP-30,v.x-v.cx*K,Yp(-1.92)+26,'class="axis"');T(v.x,Yp(-1.92)+62,v.n,28,'middle','class="b"');T(v.x,Yp(-1.92)+92,v.d,20,'middle','class="q"')}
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
const y0=1232,sc=document.createElement('canvas');place(sc,SECOND?60:70,y0-14,SECOND?328:308,292);plate(sc,0,226*DPR,0,0,[[SECOND?'split':'shield',mat(X,Y,Z,[0,0,0])]],{two:SECOND});
T(396,y0+28,SECOND?'THE DRUM BURSTS IN TWO':'BRONZE DRUM SHIELD',26,'start','class="b"');(SECOND?['Same size as the shield: 1.28 tall.','Each half bends round the outer part','of a fist, as part of the arm armor.','Before a hit, fist and half flash together.','To guard, the fists punch together and','the halves shut into one drum.']:['Seen head on, 1.28 across','Star of 12 points, 6 Lac birds, comb ring','The two engraved rings light up when','it is hit with the shield raised']).forEach((t,i)=>T(396,y0+66+i*31,t,21));
if(!SECOND){s+=`<svg x="396" y="${y0+168}" width="248" height="107" viewBox="0 0 300 130"><g transform="rotate(180 150 65)">${['ink','cut'].map((id,i)=>`<path fill="${i?'#123a75':'#e6b05c'}" d="${bend(LAC.match(new RegExp('id="'+id+'"[^>]* d="([^"]+)"'))![1],31.9*300/30.6)}"/>`).join('')}</g></svg>`;T(650,y0+226,'Lac bird',21,'start','class="q"')}
T(900,y0+28,'COLORS AND MATERIALS','26','start','class="b"');
([['#323856','Blue-black steel: body, helmet'],['#485176','Lighter steel: chest, jaw'],['#ba7e34','Bronze: shoulders, fists, belt'],['#e6b05c','Bright bronze: edges, crest'],['#68441a','Dark bronze: grooves, mid plate'],['#469288','Patina: engraved lines'],['#8c68ff',SECOND?'Thunder: cracks, joints':'Thunder: eyes, core, joints'],...(SECOND?[['#e8dcff','Thunder, brightest: eyes, core']]:[])]as[string,string][]).forEach(([c,t],i)=>{const x=900+Math.floor(i/4)*352,y=y0+52+(i%4)*48;s+=`<rect x="${x}" y="${y}" width="36" height="36" rx="4" fill="${c}" stroke="#e8f1ff" stroke-width="1.5"/>`;T(x+50,y+26,t,21)});
const bx=1690;s+=`<rect x="${bx}" y="${y0-14}" width="${W-60-bx}" height="284" class="box"/><path d="M${bx} ${y0+92}H${W-60}M${bx} ${y0+181}H${W-60}M${bx+325} ${y0+92}V${y0+270}" class="box"/>`;
T(bx+26,y0+40,'THUNDER-ARMORED GUARDIAN',32,'start','class="b"');T(bx+26,y0+74,SECOND?'Boss 2, phase 2, from half health':'Boss 2, phase 1',22);
([['Projection','Orthographic, one scale'],['Sizes','Game units'],['Pose',SECOND?'Both fists up':'Guard, shield in its right hand'],['Status','Approved 2027-01-02']]as[string,string][]).forEach(([a,b],i)=>{const x=bx+26+(i%2)*325,y=y0+122+(i>>1)*89;T(x,y,a,18,'start','class="q"');T(x,y+30,b,22)});
svg.insertAdjacentHTML('beforeend',s);document.body.dataset.ready='1';
