/* Keys, taps and a pretend controller in the real game: node tests/input.mjs [--mode test build folder] [--look folder: also save pictures of the button layout]
   The rules behind them (whose turn it is, which button means what, moving old keys) have unit tests; this checks that the game listens to them */
import {mkdirSync} from 'node:fs';import {join} from 'node:path';import {serve,open,freeze} from './lib.mjs';
const at=process.argv.indexOf('--look'),LOOK=at>0&&process.argv[at+1],dir=process.argv[2]&&at!==2?process.argv[2]:'tests/.out/build';
const s=await serve(dir);let bad=0;const say=(ok,n,x='')=>{if(!ok)bad=1;console.log((ok?'ok    ':'FAIL  ')+n+(ok?'':' '+JSON.stringify(x)))};
if(LOOK)mkdirSync(LOOK,{recursive:true});
const PAD=`(()=>{const mk=()=>({pressed:false,value:0}),P=window.PAD={index:0,id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},mk),vibrationActuator:{playEffect(k,o){PAD.buzz.push(o);return Promise.resolve()}},buzz:[],
  plug(){navigator.getGamepads=()=>[P];const e=new Event('gamepadconnected');e.gamepad=P;dispatchEvent(e)},set(b,on){P.buttons[b]={pressed:on,value:+on}}}})()`;
async function play(){
  const errors=[],g=await open(s.url,{w:900,h:600,errors,init:PAD}),p=g.p;await freeze(p);const E=(f,a)=>p.evaluate(f,a),key=k=>p.keyboard.press(k);
  await E(()=>{window.hit=[];const r=TG.hands;window.out=()=>r.map(h=>h.phase==='out'||h.queue?1:0);window.tap=(b,n=3)=>{PAD.set(b,true);TT.step();PAD.set(b,false);TT.step(n)};
    window.thrown=()=>r.map(h=>h.cmd&&h.phase!=='idle'?h.cmd.kind:'')});
  // keys
  const seq=[];for(const k of['j','j','k']){await key(k);seq.push(await E(()=>{const o=TG.hands.map(h=>h.phase==='out'&&h.t===0?h.cmd.kind:'').join();TT.step(1);return o}))}
  say(seq[0]==='straight,'&&seq[1]===',straight','J J: left, then right',seq);
  say(await E(()=>TG.hands.some(h=>h.queue&&h.queue[0]==='hook')),'K while both hands are busy waits for its turn');await E(()=>TT.step(120));
  await key('i');say(await E(()=>thrown()[0]==='upper'),'after a rest the left hand starts again',await E(()=>thrown()));await E(()=>TT.step(120));
  // Esc: Settings, but first whatever small panel is open
  const isOpen=q=>E(q=>{const e=document.querySelector(q);return e.tagName==='DIALOG'?e.open:!e.hidden},q);
  await key('Escape');const e1=await isOpen('#settings');await E(()=>{document.querySelectorAll('#setTabs button')[1].click();document.querySelector('#keys button').click()});await key('Escape');const e2=await isOpen('#settings');await E(()=>{document.querySelector('#setBody').scrollTop=0});await key('Escape');say(e1&&e2&&!await isOpen('#settings'),'Esc opens Settings, cancels a key change, then closes Settings',[e1,e2]);
  await E(()=>document.querySelector('#btnStance').click());const e3=await isOpen('#stances');await key('Escape');say(e3&&!await isOpen('#stances')&&!await isOpen('#settings'),'Esc closes the stance menu without opening Settings');
  await p.keyboard.down('Escape');for(let i=0;i<4;i++)await p.keyboard.down('Escape');const e4=await isOpen('#settings');await p.keyboard.up('Escape');await key('Escape');say(e4&&!await isOpen('#settings'),'holding Esc opens Settings once');
  const still=await E(()=>{TG.du.duToggle();TT.idle();TT.step(30);return TG.duel.clk});await key('Escape');const e5=await E(()=>{const c=TG.duel.clk;TT.step(30);return TG.duel.clk-c});await key('Escape');const e6=await E(()=>{const c=TG.duel.clk;TT.step(30);const d=TG.duel.clk-c;TG.du.duToggle();TT.step(60);return d});say(still>0&&e5===0&&e6>0,'Esc pauses a fight, Esc again goes on',[still,e5,e6]);
  // placement: J K L in a row with I above K; with a controller, like its face buttons
  const spots=()=>E(()=>{const c=id=>{const r=[...document.querySelectorAll('#pads .right .pad')][['straight','hook','upper','body'].indexOf(id)].getBoundingClientRect();return[Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]};return Object.fromEntries(['straight','hook','upper','body'].map(id=>[id,c(id)]))});
  {const o=await spots();say(o.straight[1]===o.hook[1]&&o.hook[1]===o.body[1]&&o.straight[0]<o.hook[0]&&o.hook[0]<o.body[0]&&Math.abs(o.upper[0]-o.hook[0])<2&&o.upper[1]<o.hook[1],'buttons sit like J K L with I above K',o)}
  // taps
  const tapAt=async(dx)=>{const[x,y]=await E(()=>{const r=TG.glc.getBoundingClientRect();return[r.width/2,r.height*.45]});await p.mouse.click(x+dx,y);return E(()=>{const t=thrown();TT.step(120);return t.map(x=>x?1:0).join('')})};
  say(await tapAt(0)==='10'&&await tapAt(70)==='01'&&await tapAt(-70)==='10','taps: the middle starts left, the sides use their own hand');
  // controller
  await E(()=>{PAD.plug();TT.step()});await E(()=>tap(2,0));say(await E(()=>thrown()[0]==='straight'&&document.body.dataset.pad==='xbox'&&document.querySelector('#pads .left+.right .pad kbd').textContent==='X'),'X punches, the buttons now show X Y B A');
  {const o=await spots();say(o.straight[0]<o.hook[0]&&o.hook[0]<o.upper[0]&&o.hook[1]<o.straight[1]&&o.body[1]>=o.straight[1]&&Math.abs(o.body[0]-o.hook[0])<2,'with a controller they sit like its face buttons',o)}
  await E(()=>TT.step(120));await E(()=>{TG.opts.fins=['none','none','none'];TG.setRage(100);PAD.set(7,true);TT.step();tap(3)});say(await E(()=>TG.game.busy),'RT + Y plays a finisher');
  await E(()=>{PAD.set(7,false);TT.idle();TT.step(60)});say(await E(()=>PAD.buzz.length>1&&PAD.buzz.some(b=>b.strongMagnitude===1)),'the controller rumbles, hardest on the finisher',await E(()=>PAD.buzz));
  await E(()=>{PAD.buzz.length=0;TG.opts.rumble=false;tap(2,30)});say(await E(()=>!PAD.buzz.length),'rumble can be turned off');await E(()=>{TG.opts.rumble=true});
  // menus without a mouse
  const on=()=>E(()=>document.activeElement.id||document.activeElement.textContent.trim());
  await E(()=>tap(9));say(await E(()=>document.querySelector('#settings').open),'Menu opens Settings');
  const wantSound=await E(()=>{document.querySelector('#setTabs button').click();for(let i=0;i<40&&document.activeElement.id!=='optSound';i++)tap(13);const was=TG.opts.sound;if(document.activeElement.id!=='optSound')return 0;tap(0);return TG.opts.sound!==was?1:2});say(wantSound===1,'down to Sound, A switches it',[wantSound,await on()]);await E(()=>{TG.opts.sound=false});
  const walk=[];for(const tab of[0,1,2])walk.push(...await E(tab=>{document.querySelectorAll('#setTabs button')[tab].click();const seen=new Set;for(const b of[13,12])for(let i=0;i<60;i++){tap(b);seen.add(document.activeElement)}const all=[...document.querySelectorAll('#setBody button,#setBody input,#setBody select')].filter(e=>e.getClientRects().length&&!e.disabled),reach=new Set(seen);for(const e of seen)for(const b of[15,14]){e.focus();for(let i=0;i<6;i++){if(document.activeElement.matches('select'))break;tap(b);reach.add(document.activeElement)}}return all.filter(e=>!reach.has(e)).map(e=>e.id||e.textContent||e.value)},tab));say(!walk.length,'every setting can be reached with the D-pad',walk);
  await E(()=>{document.querySelectorAll('#setTabs button')[1].click();const b=document.querySelectorAll('#padKeys button')[0];b.focus();tap(0);tap(5)});say(await E(()=>TG.padBinds.straight===5&&document.querySelectorAll('#padKeys button')[0].textContent==='RB'&&TG.store.get('padBinds').straight===5),'a button can be changed from the controller');
  await E(()=>{document.querySelector('#resetPad').focus();tap(0);tap(1)});say(await E(()=>TG.padBinds.straight===2&&!document.querySelector('#settings').open&&document.activeElement===document.body),'reset, B closes, and the focus is let go');
  await E(()=>{tap(12)});say(await E(()=>!!document.activeElement.closest('.tools')),'the D-pad goes up to the corner buttons',await on());
  await E(()=>{for(let i=0;i<5&&document.activeElement.id!=='btnStance';i++)tap(15);tap(0);tap(13);tap(0)});say(await E(()=>{TT.step(60);return TG.stance.id==='knuckle'&&document.querySelector('#stances').hidden}),'pick a stance from the menu',await E(()=>TG.stance.id));
  await E(()=>{tap(6);TT.step(60)});say(await E(()=>TG.stance.id==='weaving'),'LT goes to the next stance');await E(()=>{TG.pickStance('boxing');TT.step(60)});
  await E(()=>{PAD.id='DualSense Wireless Controller';tap(8)});say(await E(()=>!document.querySelector('#guide').open&&document.body.dataset.pad==='ps'),'another controller changes the names, no Guide during play');await E(()=>document.querySelector('#goGuide').click());
  const names=await E(()=>{document.querySelectorAll('#guideTabs button')[1].click();return document.querySelector('#guideBody').textContent});say(/□/.test(names)&&/R2\+△/.test(names)&&/L1/.test(names),'the Guide shows this controller',names.slice(0,200));await E(()=>tap(1));
  // guard timing: a press seen now counts from the middle of the last frame
  const g1=await E(async()=>{TG.du.duToggle();TT.idle();TT.step(30);const c=TG.duel.clk;PAD.set(4,true);TT.step(1,40);const on=TG.duel.guard,d=TG.duel.press-c;PAD.set(4,false);TT.step();return{on,d,off:TG.duel.guard}});say(g1.on&&!g1.off&&Math.abs(g1.d-.02)<.002,'L1 guards, half a frame is given back',g1);
  const g2=await E(()=>{const fire=()=>{TG.duel.seq=[{k:'grab',wind:.5}];TG.duel.bi=0;TG.duel.my=100;TG.duel.st=100;TG.duel.dodge=-9;TG.du.duGo('atk');TG.du.duBeat();let n=0;while(TG.duel.bt<.64&&n++<99)TT.step()},end=()=>{let n=0;while(TG.duel.state==='atk'&&n++<60)TT.step()};
    fire();const gray=TG.duel.gray;tap(5);end();const a=TG.duel.my;TT.step(40);fire();PAD.set(4,true);TT.step();end();PAD.set(4,false);TT.step();return{gray,a,b:TG.duel.my}});say(g2.a===100&&g2.b<100&&g2.gray>.5,'R1 dodges a grab, L1 does not stop it',g2);
  const g3=await E(()=>{TT.step(150);TG.duel.seq=[{k:'grab',wind:.5}];TG.duel.bi=0;TG.duel.st=100;TG.duel.dodge=-9;TG.du.duGo('atk');TG.du.duBeat();let n=0;while(TG.duel.bt<.5&&n++<99)TT.step();tap(5);let cam=0,boss=0;for(let i=0;i<40;i++){TT.step();cam=Math.max(cam,Math.abs(TG.view.cam[0]));boss=Math.max(boss,Math.abs(TG.bag.pos[0]))}TT.step(40);return{cam,boss,rest:TG.view.sway,x:Math.abs(TG.view.cam[0])}});say(g3.cam>.8&&g3.boss<.06&&g3.rest===null&&g3.x<.01,'a dodge moves the player, not the boss, and comes back',g3);
  await E(()=>{TG.duel.hp=.5;TG.duel.phase=2;TG.du.duGo('stag');TG.duel.wait=9;tap(2,40)});say(await E(()=>TG.duel.state==='finish'&&document.body.classList.contains('finishing')&&/R2\+□/.test(document.querySelector('#duTip').textContent)),'the finish prompt names the buttons',await E(()=>[TG.duel.state,document.querySelector('#duTip').textContent]));
  await E(()=>{TG.du.duToggle();TT.step(30)});await key('a');await key('j');say(await E(()=>!document.body.dataset.pad&&!document.body.classList.contains('finishing')),'back to keys: key names again');
  say(!errors.length,'no page errors',errors.slice(0,3));await g.close();
}
/* Buttons must not overlap each other or leave the screen, and must be big enough for a thumb */
async function layout(){
  const errors=[],g=await open(s.url,{w:375,h:812,errors,opts:{pads:'touch'}}),p=g.p;await freeze(p);
  const SIZES=[[320,568],[375,812],[430,932],[768,1024],[568,320],[812,375],[932,430],[1024,768]];
  for(const mode of['touch','keys'])for(const[w,h]of mode==='touch'?SIZES:[[1280,720],[1000,700],[700,800]])for(const where of['train','fight','two','finish',...mode==='touch'?['four']:[]]){ // two: a fight with two stances to switch between, four: a fight with a stance that keeps its four buttons by touch
    await p.setViewportSize({width:w,height:h});
    const r=await p.evaluate(({mode,where})=>{document.querySelectorAll('#padMode button')[mode==='touch'?1:2].click();TG.pickStance(where==='four'?'weaving':'boxing');TT.step(60);TG.resize();if((TG.scene.now.id==='duel')!==(where!=='train')){TG.du.duToggle();TT.idle()}document.body.classList.toggle('finishing',where==='finish');document.querySelector('#btnStance').hidden=document.querySelector('.pad.swap').hidden=where==='fight'||where==='four';TT.step(20);TG.render();
      const l=[...document.querySelectorAll('#pads button,.tools>button'),...document.querySelectorAll('#duel .mine,#duel .foe,.score b')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return{n:(e.className+e.id).slice(0,14),x:r.x,y:r.y,r:r.right,b:r.bottom,o:getComputedStyle(e).borderRadius==='50%'}}),apart=(a,b)=>a.o&&b.o&&Math.hypot(a.x+a.r-b.x-b.r,a.y+a.b-b.y-b.b)>=a.r-a.x+b.r-b.x+6,out=[];
      for(const a of l){if(a.x<-.5||a.y<-.5||a.r>innerWidth+.5||a.b>innerHeight+.5)out.push(a.n+' off screen');if(mode==='touch'&&Math.min(a.r-a.x,a.b-a.y)<31&&!/mine|foe/.test(a.n))out.push(a.n+' small '+Math.min(a.r-a.x,a.b-a.y));for(const b of l)if(a!==b&&a.n<=b.n&&a.x<b.r-1&&b.x<a.r-1&&a.y<b.b-1&&b.y<a.b-1&&!apart(a,b))out.push(a.n+' over '+b.n)}
      const right=[...document.querySelectorAll('#pads .right .pad')].filter(e=>e.getClientRects().length).length,want=mode==='touch'&&where!=='four'?2:4;if(right!==want)out.push(right+' attack buttons, not '+want);
      if(mode==='touch'&&where!=='train'&&where!=='finish')for(const q of['.guard','.dodge']){const e=document.querySelector('.pad'+q),r=e.getBoundingClientRect(),i=e.querySelector('svg').getBoundingClientRect();if(Math.abs(r.height-r.width)>1||r.width<56)out.push(q+' wrong shape '+[r.width,r.height]);if(i.width<r.width*.55||e.querySelector('span').getClientRects().length||!e.getAttribute('aria-label'))out.push(q+' too small or with words '+[r.width,r.height,i.width])} // the same with one stance or two
      if(where==='fight'||where==='four'){ // bars and the longest hint leave the boss's face free
        const t=document.querySelector('#duTip'),old=[t.textContent,t.hidden];t.textContent='When it glints press Guard right at contact to parry, hold it to block';t.hidden=false;const m=TG.view.VP,b=TG.bag,y=k=>{const o=[0,1,2].map(i=>b.pos[i]+b.M[3+i]*k);return(.5-(m[1]*o[0]+m[5]*o[1]+m[9]*o[2]+m[13])/(m[3]*o[0]+m[7]*o[1]+m[11]*o[2]+m[15])*.5)*innerHeight};
        const top=y(1.18),chin=y(.85),mid=innerWidth/2,half=(chin-top)*.75,q=s=>document.querySelector(s).getBoundingClientRect(),tip=q('#duTip');for(const[n,r]of[['foe',q('#duel .foe')],['hint',tip]])if(r.bottom>top&&r.top<chin&&r.left<mid+half&&r.right>mid-half)out.push(n+' over the face');for(const e of[...document.querySelectorAll('#duel .mine,#duel .foe,#pads button,.tools>button')].filter(e=>e.getClientRects().length)){const r=e.getBoundingClientRect();if(r.left<tip.right-1&&tip.left<r.right-1&&r.top<tip.bottom-1&&tip.top<r.bottom-1)out.push('hint over '+(e.id||e.className))}
        const story=document.querySelector('#duLine'),was=story.textContent;story.textContent='Ngày nào cũng như ngày nào. Nó đứng đó lâu rồi.';const s=story.getBoundingClientRect();story.textContent=was;if(s.top<chin&&s.bottom>top||s.left<0||s.bottom>innerHeight)out.push('story line over the face or off screen');for(const e of[...document.querySelectorAll('#pads button,.tools>button')].filter(e=>e.getClientRects().length)){const r=e.getBoundingClientRect();if(r.left<s.right-1&&s.left<r.right-1&&r.top<s.bottom-1&&s.top<r.bottom-1)out.push('story line over '+(e.id||e.className))} // as long as a line may be, docs/story.md
        [t.textContent,t.hidden]=old}
      return{out,n:l.length}},{mode,where});
    say(!r.out.length,`${mode} ${w}x${h} ${where}, ${r.n} items`,r.out);if(LOOK)await p.screenshot({path:join(LOOK,`${mode}-${w}x${h}-${where}.png`)})}
  await p.evaluate(()=>document.body.classList.remove('finishing'));say(!errors.length,'no page errors',errors.slice(0,3));await g.close();
}
/* Touch: one button for quick moves, one for heavy ones */
async function thumbs(){
  const errors=[],g=await open(s.url,{w:375,h:812,errors,init:PAD,opts:{pads:'touch'}}),p=g.p;await freeze(p);const E=(f,a)=>p.evaluate(f,a);
  // real taps; n presses, each after the hands are back: which move and which hand
  const tap=async(sel,n,rest=25)=>{const l=[];for(let i=0;i<n;i++){await p.click(sel);l.push(await E(rest=>{const h=TG.hands.findIndex(h=>h.phase==='out'&&h.t===0),c=TG.hands[h]?.cmd.kind;TT.step(rest);return[c,h]},rest))}return l};
  const quick=await tap('.quick',24),heavy=await tap('.heavy',6),kinds=l=>[...new Set(l.map((x,i)=>i%2+x[0]))].sort().join();
  say(kinds(quick)==='0straight,1body','blue: Straight and Body in turn',quick);say(kinds(heavy)==='0hook,1upper','red: Hook and Uppercut in turn',heavy);
  const runs=quick.map(x=>x[1]).join('').match(/0+|1+/g);say(runs.length>5&&runs.every(r=>r.length<4)&&runs.some(r=>r.length>1),'one hand throws 1 to 3 in a row',runs);
  const fast=await tap('.quick',8,10);say(fast.every(x=>x[0]),'fast tapping does not wait for the same hand',fast);await E(()=>TT.step(120));
  say((await tap('.quick',1))[0][0]==='straight','after a rest it starts from the first move');await E(()=>TT.step(120));
  await p.click('.quick');say(await E(()=>document.querySelector('.quick').classList.contains('hit')),'the button that was pressed lights up');await E(()=>TT.step(120));
  const shown=()=>E(()=>[...document.querySelectorAll('#pads .right .pad')].filter(e=>e.getClientRects().length).map(e=>e.getAttribute('aria-label')).join());
  const two=await shown();await p.setViewportSize({width:812,height:375});const side=await shown();await p.setViewportSize({width:375,height:812});say(two.split(',').length===2&&side===two&&await shown()===two,'turned sideways: the same two buttons',[two,side]);
  await E(()=>{PAD.plug();TT.step();PAD.set(2,true);TT.step();PAD.set(2,false);TT.step(60)});const pad=await shown();await p.click('.pad.swap');await E(()=>TT.step(60));say(pad.split(',').length===4&&await E(()=>TG.stance.id)==='knuckle'&&await shown()===two,'a controller brings back all four, a touch the two; Bare Knuckle has them too',pad);
  await E(()=>document.querySelector('#goGuide').click());await p.click('#guideTabs button:nth-child(2)');const guide=()=>E(()=>document.querySelectorAll('.gthumb .grow').length);const g2=await guide();await p.click('#guideX');
  await E(()=>{TG.pickStance('weaving');TT.step(60)});const spells=[];for(const q of['q1','q2','h1','h2'])spells.push((await tap('.'+q,1,120))[0][0]);say(spells.join()==='wind,water,fire,wire','Spirit Weaving: each spell has its button',spells);
  await E(()=>document.querySelector('#goGuide').click());await p.click('#guideTabs button:nth-child(2)');const g4=await guide();if(LOOK)await p.screenshot({path:join(LOOK,'guide-four.png')});await p.click('#guideX');say(g2===2&&g4===4,'the Guide explains the buttons on screen',[g2,g4]);
  say(!errors.length,'no page errors',errors.slice(0,3));await g.close();
}
/* Training in portrait: one corner button, the others fan out around it */
async function fan(){
  const errors=[],g=await open(s.url,{w:375,h:812,errors,init:PAD,opts:{pads:'touch'}}),p=g.p;await freeze(p);const E=(f,a)=>p.evaluate(f,a);await p.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
  await E(()=>{window.tap=(b,n=3)=>{PAD.set(b,true);TT.step();PAD.set(b,false);TT.step(n)};window.seen=()=>[...document.querySelectorAll('.tools>.tool')].filter(e=>e.getClientRects().length).map(e=>e.id.slice(3)).join();TT.step(5)});
  const ALL='More,Home,Skill,Photo,Set';
  for(const[w,h]of[[320,568],[375,812],[768,1024]])for(const lang of['vi','en']){await p.setViewportSize({width:w,height:h});const shut=await E(l=>{document.querySelector(`#langs [data-l=${l}]`).click();TG.resize();return seen()},lang);await p.click('#btnMore');
    const r=await E(()=>{const l=[...document.querySelectorAll('.tools>.tool')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),c=e.querySelector('.cap')?.getBoundingClientRect();return{n:e.id,x:r.x,y:r.y,r:r.right,b:r.bottom,c}}),out=[];
      for(const a of l){if(a.x<0||a.y<0||a.r>innerWidth||a.b>innerHeight||a.c&&(a.c.x<0||a.c.right>innerWidth))out.push(a.n+' off screen');if(a.r-a.x<43||a.b-a.y<43)out.push(a.n+' small');for(const b of l)if(a!==b&&a.x<b.r-1&&b.x<a.r-1&&a.y<b.b-1&&b.y<a.b-1)out.push(a.n+' over '+b.n)}return{out,seen:seen()}});
    await p.click('#btnMore');say(shut==='More'&&r.seen===ALL&&!r.out.length&&await E(()=>seen())==='More',`${w}x${h} ${lang}: one button, opens into four and closes again`,{shut,...r})}
  await p.setViewportSize({width:375,height:812});await E(()=>{TG.resize();TT.step(60)});await p.click('#btnMore');await p.mouse.click(150,600);let a=await E(()=>{TT.step(2);return{s:seen(),busy:TG.hands.some(h=>h.cmd&&h.phase!=='idle'||h.queue)}});say(a.s==='More'&&!a.busy,'a tap beside it closes it and is not a punch',a);
  await p.click('#btnMore');await p.keyboard.press('Escape');a=await E(()=>({s:seen(),set:document.querySelector('#settings').open}));say(a.s==='More'&&!a.set,'Esc closes it without opening Settings',a);
  await p.click('#btnMore');await p.click('#btnSet');a=await E(()=>{const on=document.querySelector('#settings').open;document.querySelector('#settings').close();return{on,s:seen()}});say(a.on&&a.s==='More','choosing one opens it and closes the fan',a);
  await p.click('.pad.swap');a=await E(()=>{TT.step(60);return{st:TG.stance.id,s:seen()}});say(a.st==='knuckle'&&a.s==='More','the stance changes with the button beside the finishers',a);
  a=await E(()=>{const o=document.querySelector('#optShowPads');o.click();const r=[...document.querySelectorAll('#pads .pad')].filter(e=>e.getClientRects().length).map(e=>e.classList[1]).join();o.click();return r});say(a==='swap','that button stays when the attack buttons are turned off',a);
  a=await E(()=>{PAD.plug();TT.step();tap(12);const f=document.activeElement.id;tap(0);const on=seen(),got=new Set([document.activeElement]);for(const e of got)for(const b of[12,13,14,15]){e.focus();tap(b);got.add(document.activeElement)}tap(1);const off=seen();TT.step(5);tap(12);tap(0);document.querySelector('#btnSet').focus();tap(0);const g=document.querySelector('#settings').open;tap(1);return{f,on,n:got.size,off,g,s:seen()}});
  say(a.f==='btnMore'&&a.on===ALL&&a.n===5&&a.off==='More'&&a.g&&a.s==='More','controller: D-pad reaches all of them, A chooses, B closes',a);
  a=await E(()=>{document.querySelector('#btnMore').click();TG.du.duToggle();TT.idle();TT.step(5);return[seen(),!!document.querySelector('.pad.swap').getClientRects().length]});say(a[0]==='Pause'&&a[1],'a duel shows only the pause button in the corner, changing stance is at the thumb',a);await E(()=>{TG.du.duToggle();TT.idle();TT.step(30);if(document.querySelector('.tools.fan'))document.querySelector('#btnMore').click()});
  await p.click('#btnMore');await p.setViewportSize({width:812,height:375});await p.waitForTimeout(100);a=await E(()=>({s:seen(),fan:!!document.querySelector('.tools.fan')}));say(a.s==='Home,Skill,Stance,Photo,Set'&&!a.fan,'turned to landscape: all in view, as before',a);
  say(!errors.length,'no page errors',errors.slice(0,3));await g.close();
}
await Promise.all([play().then(fan).then(thumbs),layout()]);s.close();console.log(bad?'FAILED':'all passed');process.exit(bad);
