/* The menus in the real game: node tests/menu.mjs [--mode test build folder] [--look folder: also save pictures]
   Opening screen → map → fight → results, with keys, a pretend controller and clicks; pausing, giving up, rewards, and the save. ?menu makes a test build start like the real one */
import {mkdirSync} from 'node:fs';import {join} from 'node:path';import {serve,open,freeze} from './lib.mjs';
const at=process.argv.indexOf('--look'),LOOK=at>0&&process.argv[at+1],dir=process.argv[2]&&at!==2?process.argv[2]:'tests/.out/build';
const s=await serve(dir);let bad=0;const say=(ok,n,x='')=>{if(!ok)bad=1;console.log((ok?'ok    ':'FAIL  ')+n+(ok?'':' '+JSON.stringify(x)))};if(LOOK)mkdirSync(LOOK,{recursive:true});
const PAD=`(()=>{const mk=()=>({pressed:false,value:0}),P=window.PAD={index:0,id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},mk),
  plug(){navigator.getGamepads=()=>[P];const e=new Event('gamepadconnected');e.gamepad=P;dispatchEvent(e)},set(b,on){P.buttons[b]={pressed:on,value:+on}}}})()`;
const tools=()=>{const $=q=>document.querySelector(q);Object.assign(window,{
  at:()=>({scene:TG.scene.now.id,page:['mHome','mMap','mEnd','mLost'].find(i=>!$('#'+i).hidden&&!$('#menu').hidden)||'',busy:TG.game.busy}),
  until:(f,n=900)=>{while(n-->0){if(f())return true;TT.step()}return false},
  tap:(b,n=3)=>{PAD.set(b,true);TT.step();PAD.set(b,false);TT.step(n)},
  fall:()=>{TG.duel.my=.1;TG.duel.press=-9;TG.du.duGo('atk');TG.duel.seq=[{k:'jab',wind:.1}];TG.duel.bi=0;TG.du.duBeat();return until(()=>TG.duel.state==='lose',200)},
  kill:()=>{TG.duel.hp=.5;TG.duel.phase=2;TG.du.duGo('stag');TG.duel.wait=9;TG.press('straight');until(()=>TG.duel.state==='finish',90);TG.opts.fins[0]='none';TG.unleash(0);return until(()=>TG.scene.now.id==='home')}})};
const start=async(o={})=>{const errors=[],g=await open(s.url+'?menu',{w:900,h:600,errors,init:PAD,...o});await freeze(g.p);await g.p.evaluate(tools);return{...g,errors,E:(f,a)=>g.p.evaluate(f,a),key:k=>g.p.keyboard.press(k)}};
const wait=(g,f)=>g.p.waitForFunction(f,null,{timeout:8000,polling:30}).then(()=>true,()=>false); // starting a fight retries on a real timer

async function keys(){ // one full loop on the keyboard, then again after reopening
  const g=await start({opts:{stance:'weaving'}}),{E,key}=g;
  let a=await E(()=>({...at(),pads:getComputedStyle(document.querySelector('#pads')).display,f:document.activeElement.id}));say(a.scene==='home'&&a.page==='mHome'&&a.pads==='none'&&a.f==='goBoss','opens on the opening screen, Duel selected',a);
  const hits=await E(()=>TG.game.hits);await key('j');await key('Space');a=await E(()=>({...at(),h:TG.game.hits}));say(a.h===hits&&a.page==='mMap','attack keys do nothing, Space selects',a);
  await key('Escape');await key('ArrowDown');a=await E(()=>document.activeElement.id);say(a==='goTrain'&&(await E(()=>at().page))==='mHome','Esc goes back, arrows move',a);
  await key('Enter');a=await E(()=>at());say(a.scene==='training'&&!a.busy&&!a.page,'training starts at once, no bag has to drop',a);
  await E(()=>TT.step(90));await key('j');a=await E(()=>{TT.step(3);return{c:TG.hands.map(h=>h.cmd?.kind),cam:TG.home.k,st:TG.stance.id}});say(a.cam===0&&a.st==='weaving'&&a.c.some(Boolean),'the camera is back in place and the keys punch',a);await E(()=>TT.step(120));
  await key('Escape');a=await E(()=>({on:document.querySelector('#settings').open,quit:!!document.querySelector('#playLeave').offsetWidth,go:!!document.querySelector('#playOn').offsetWidth}));say(a.on&&a.quit&&!a.go,'Esc in training: Settings with a way to the menu',a);
  await E(()=>{document.querySelector('#playLeave').click();TT.step(90)});a=await E(()=>at());say(a.scene==='home'&&a.page==='mHome','back to the opening screen',a);
  await key('Enter');a=await E(()=>[...document.querySelectorAll('.boss')].map(b=>b.disabled));say(a.join()==='false,true,true','map: only the first boss is open',a);
  a=await E(()=>['vi','en'].map(l=>{document.querySelector(`#langs [data-l=${l}]`).click();return document.querySelector('#bosses').textContent}).concat(document.querySelector('.boss:enabled').focus()||''));say(a[0]!==a[1]&&!/Vệ binh|Guardian|Kiếm|Swordsman|Blade/i.test(a[0]+a[1]),'map: the names of locked bosses are not given away',a);
  await key('Enter');const on=await wait(g,()=>TG.scene.now.id==='duel');a=await E(()=>{TT.idle();TT.step(30);return{st:TG.stance.id,want:TG.opts.stance,live:TG.match.live}});say(on&&a.st==='boxing'&&a.want==='weaving'&&a.live,'the fight starts; a stance not won yet is replaced by Boxing',a);
  await key('q');await E(()=>TT.step(40));a=await E(()=>TG.stance.id);await key('q');await E(()=>TT.step(40));const b=await E(()=>TG.stance.id);say(a==='knuckle'&&b==='boxing','Q skips the locked stance',[a,b]);await E(()=>{TG.opts.stance='weaving'});
  // pause
  await key('Escape');a=await E(()=>{const t=TG.match.tally.time,c=TG.duel.clk;TT.step(60);return{f:document.activeElement.id,dt:TG.match.tally.time-t,dc:TG.duel.clk-c}});say(a.f==='playOn'&&!a.dt&&!a.dc,'Esc pauses: Keep fighting selected, clock stopped',a);
  await key('Enter');a=await E(()=>{const t=TG.match.tally.time;TT.step(30);return{on:document.querySelector('#settings').open,dt:TG.match.tally.time-t}});say(!a.on&&a.dt>.3,'Enter goes on',a);
  await key('Escape');await E(()=>{document.querySelector('#playAgain').click();TT.step(2)});a=await E(()=>{const w=TG.duel.state;TT.idle();TT.step(5);return{w,t:TG.match.tally.time,s:TG.scene.now.id}});say(a.w==='drop'&&a.t<.2&&a.s==='duel','Fight again starts from zero',a);
  await key('Escape');await E(()=>{document.querySelector('#playLeave').click();TT.step(5)});a=await E(()=>({...at(),st:TG.stance.id,won:TG.match.progress}));say(a.page==='mMap'&&!a.busy&&a.st==='weaving'&&!a.won.wooden,'giving up: back to the map, own stance back, no win',a);
  // win
  await key('Enter');await wait(g,()=>TG.scene.now.id==='duel');a=await E(()=>{TT.idle();TT.step(30);TG.duel.press=-9;TG.du.duGo('atk');TG.duel.seq=[{k:'jab',wind:.1}];TG.duel.bi=0;TG.du.duBeat();TT.step(40);const hit=TG.match.tally.hit;return{hit,done:kill(),...at(),p:TG.match.progress}});
  say(a.hit===1&&a.done&&a.page==='mEnd'&&!a.busy&&a.p.wooden?.wins===1,'winning shows the results',a);
  a=await E(()=>({gift:!document.querySelector('#endGift').hidden,next:!document.querySelector('#endNext').hidden,f:document.activeElement.id,li:document.querySelector('#endList').textContent,r:document.querySelector('#endRank').textContent}));say(a.gift&&!a.next&&a.f==='endAgain'&&/0\/1/.test(a.li)&&/^[SABC]$/.test(a.r),'results: the reward, 0 of 1 parried, no next boss yet',a);
  await key('Enter');await wait(g,()=>TG.scene.now.id==='duel');a=await E(()=>{TT.idle();TT.step(30);const st=TG.stance.id;return{st,done:kill(),gift:!document.querySelector('#endGift').hidden,w:TG.match.progress.wooden.wins}});say(a.st==='weaving'&&a.done&&!a.gift&&a.w===2,'rematch with the stance just won, the reward comes once',a);
  await key('Escape');a=await E(()=>({...at(),rank:document.querySelector('.boss .rank')?.textContent,soon:document.querySelector('.boss.soon')?.textContent}));say(a.page==='mMap'&&a.rank&&a.soon,'the map shows the rank, the next boss has a name',a);
  // losing is not a win
  await E(()=>document.querySelector('.boss.open').click());await wait(g,()=>TG.scene.now.id==='duel');await E(()=>{TT.idle();TT.step(20);fall();TT.step(40)});for(const k of['j','s','Space','Enter'])await key(k);
  a=await E(()=>{TT.step(2);const early=TG.duel.state;TT.step(40);return{early,...at(),f:document.activeElement.id,set:document.querySelector('#settings').open}});say(a.early==='lose'&&a.page==='mLost'&&a.f==='lostAgain','losing shows two buttons, and mashing does not press one by accident',a);
  await key('j');await key('Enter');a=await E(()=>{const ok=until(()=>TG.duel.state==='idle',60);TT.step(5);return{ok,...at(),menu:document.body.classList.contains('at-menu'),t:TG.match.tally.time,hit:TG.match.tally.hit,my:TG.duel.my,slow:TG.game.slow,w:TG.match.progress.wooden.wins}});say(a.ok&&!a.page&&!a.menu&&a.t<1&&!a.hit&&a.my>50&&a.slow===1&&a.w===2,'Try again: up at once, health and count fresh',a);
  await E(()=>{fall();TT.step(80)});await key('Escape');a=await E(()=>{TT.step(5);return{...at(),st:TG.stance.id,dialog:document.querySelector('#settings').open,w:TG.match.progress.wooden.wins,lost:TG.match.lost}});say(a.page==='mMap'&&!a.busy&&!a.dialog&&!a.lost&&a.w===2,'Esc after losing goes back to the map, no win',a);
  // remembered
  await g.p.reload();await g.p.waitForFunction(()=>document.querySelector('#load')===null&&window.TG,null,{timeout:60000,polling:100});a=await E(()=>({w:TG.match.progress.wooden?.wins,rank:(document.querySelector('#goBoss').click(),document.querySelector('.boss .rank')?.textContent)}));say(a.w===2&&!!a.rank,'progress is remembered after reopening',a);
  say(!g.errors.length,'no page errors',g.errors.slice(0,3));await g.close();
}
async function pad(){ // the same loop on a controller only, then things that leave the menu by themselves
  const g=await start(),{E}=g;let a=await E(()=>{PAD.plug();TT.step();tap(13);const f=document.activeElement.id;tap(9);const set=document.querySelector('#settings').open;tap(1);return{f,set,off:!document.querySelector('#settings').open,...at()}});say(a.f==='goTrain'&&a.set&&a.off&&a.page==='mHome','controller: D-pad moves, Menu opens Settings, B closes it',a);
  a=await E(()=>{tap(1);const stay=at().page;tap(12);tap(0);const map=at().page;tap(1);const back=at().page;document.querySelector('#goBoss').focus();tap(0);return{stay,map,back,f:document.activeElement.dataset.boss}});say(a.stay==='mHome'&&a.map==='mMap'&&a.back==='mHome'&&a.f==='wooden','A selects, B goes back, the boss is selected',a);
  await E(()=>tap(0));const on=await wait(g,()=>TG.scene.now.id==='duel');a=await E(()=>{TT.idle();TT.step(20);tap(9);const p=document.querySelector('#settings').open,f=document.activeElement.id;tap(0);return{p,f,on:!document.querySelector('#settings').open}});say(on&&a.p&&a.f==='playOn'&&a.on,'Menu pauses the fight, A goes on',a);
  a=await E(()=>{const e=new Event('gamepaddisconnected');e.gamepad=PAD;dispatchEvent(e);const p=document.querySelector('#settings').open;document.querySelector('#settings').close();PAD.plug();TT.step(2);return{p}});say(a.p,'unplugging the controller pauses the fight',a);
  a=await E(()=>{fall();TT.step(30);tap(0);tap(2);const early=TG.duel.state;TT.step(50);const f=document.activeElement.id;tap(15);const g=document.activeElement.id;tap(14);tap(0);const up=until(()=>TG.duel.state==='idle',60);return{early,f,g,up,...at()}});say(a.early==='lose'&&a.f==='lostAgain'&&a.g==='lostBack'&&a.up&&!a.page,'controller: after losing, D-pad picks a button, A tries again',a);
  a=await E(()=>{const done=kill();TT.step(5);const f=document.activeElement.id;tap(1);const m=at().page;tap(1);return{done,f,m,h:at().page}});say(a.done&&a.f==='endAgain'&&a.m==='mMap'&&a.h==='mHome','results, B to the map, B to the opening screen',a);
  // finisher preview and photo panel, opened from Settings on the opening screen, need the bag
  a=await E(()=>{document.querySelector('#goSet').click();const row=document.querySelector('#playRow').hidden;document.querySelector('#btnPhoto').click();TT.step(60);const r={row,...at(),sheet:!document.querySelector('#sheet').hidden};document.querySelector('#sheetX').click();return r});say(a.row&&a.scene==='training'&&a.sheet&&!a.page,'the photo panel goes to the bag',a);
  // trying a finisher from the opening screen waits until the bag is down
  await E(()=>{TT.step(5);document.querySelector('#btnHome').click();TT.step(90);document.querySelector('#goSet').click();TG.opts.fins[0]='none';document.querySelector('#finTry').click()});
  a=[];for(let i=0;i<40&&!a[0];i++){await E(()=>TT.step(3));await g.p.waitForTimeout(40);a=await E(()=>[TG.game.busy||!!TG.fin.cur,TG.bag.lift,TG.scene.now.id])}say(a[0]&&a[1]<.02&&a[2]==='training','trying a finisher from the opening screen waits for the bag',a);await E(()=>until(()=>!TG.game.busy));
  // leaving during a finisher waits for it
  a=await E(()=>{TG.opts.fins[0]='none';TG.setRage(100);TG.unleash(0);TT.step(30);document.querySelector('#btnHome').click();TT.step(2);const now=TG.scene.now.id;const ok=until(()=>TG.scene.now.id==='home');TT.step(30);return{now,ok,...at(),ko:TG.target.body.broken}});say(a.now==='training'&&a.ok&&!a.ko&&a.page==='mHome','leaving in the middle of a finisher waits for the new bag',a);
  a=await E(()=>{document.querySelector('#goGuide').click();const t=document.querySelector('#guide').open;document.querySelector('#guide').close();for(let i=0;i<12;i++){document.querySelector('#goTrain').click();TT.step(i*3);document.querySelector('#btnHome').click();TT.step(i)}document.querySelector('#goTrain').click();TT.step(200);return{t,lift:TG.bag.lift,k:TG.home.k,hands:TG.hands.map(h=>h.phase).join(),...at()}});say(a.t&&!a.lift&&!a.k&&a.hands==='idle,idle'&&a.scene==='training','going back and forth quickly leaves nothing behind',a);
  a=await E(()=>{document.querySelector('#btnHome').click();TT.step(5);document.querySelector('#goBoss').click();TT.step(4);document.querySelector('#mMap [data-back]').click();document.querySelector('#goTrain').click();TT.step(150);return{lift:TG.bag.lift,dark:TG.stage.dark,hands:TG.stage.hands}});say(!a.lift&&!a.dark&&a.hands,'the bag comes back down after a glance at the map',a);
  say(!g.errors.length,'no page errors',g.errors.slice(0,3));await g.close();
}
async function layout(){ // nothing may be cut off or too small at any size, in both languages
  const g=await start({opts:{pads:'touch'}}),{p,E}=g;await E(()=>{TG.startFight({key:'wooden',scene:'duel',par:40,reward:{stance:'weaving'}})});await E(()=>{TT.idle();TT.step(10);kill();TT.step(40)});
  await p.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
  const sizes=[[320,568],[375,812],[430,932],[768,1024],[568,320],[667,375],[844,390],[1024,768],[1280,720],[1920,1080]];
  await E(()=>{TG.startFight({key:'wooden',scene:'duel',par:40,reward:{stance:'weaving'}});TT.idle();TT.step(10);fall();TT.step(90)});
  for(const[w,h]of sizes)for(const lang of['vi','en']){await p.setViewportSize({width:w,height:h});const r=await E(lang=>{TG.resize();document.querySelector(`#langs [data-l=${lang}]`).click();TT.step(30);const b=document.querySelector('#duEnd b').getBoundingClientRect(),l=[...document.querySelectorAll('#mLost button')].map(e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,x:r.x,right:r.right,cut:e.scrollWidth>e.clientWidth+1}}),m=document.querySelector('#menu');return{bad:l.some(r=>r.top<b.bottom+8||r.bottom>innerHeight-8||r.x<0||r.right>innerWidth||r.cut)||l[0].top!==l[1].top||m.scrollHeight>innerHeight+1,b:b.bottom,l}},lang);if(r.bad||LOOK)say(!r.bad,`${w}x${h} ${lang} mLost`,r);if(LOOK&&lang==='vi')await p.screenshot({path:join(LOOK,`mLost-${w}x${h}.png`)})}
  await E(()=>{document.querySelector('#lostBack').click();TT.step(20)});
  for(const[w,h]of sizes)for(const lang of['vi','en'])for(const page of['mEnd','mMap','mHome']){
    await p.setViewportSize({width:w,height:h});
    const r=await E(({lang,page})=>{TG.resize();document.querySelector(`#langs [data-l=${lang}]`).click();const $=q=>document.querySelector(q);if(page==='mEnd'){for(const q of['#mHome','#mMap'])$(q).hidden=true;$('#mEnd').hidden=false}else if(page==='mMap'){if(at().page!=='mMap'){if(at().page==='mEnd')$('#mEnd [data-back]').click();else $('#goBoss').click()}}else if(at().page!=='mHome')$('#mMap [data-back]').click();
      if(!$('#'+page).hidden===false)return{out:['page not shown '+at().page]};TT.step(60);const box=$('#menu'),out=[];if(box.scrollWidth>innerWidth+1)out.push('wider than the screen');if(box.scrollHeight>innerHeight+1&&!(page==='mMap'&&innerHeight<600))out.push('has to scroll '+box.scrollHeight);
      const l=[...$('#'+page).querySelectorAll('button,h1,h2,li')].filter(e=>e.getClientRects().length);for(const e of l){const r=e.getBoundingClientRect();if(r.x<-.5||r.right>innerWidth+.5)out.push((e.id||e.className||e.tagName)+' off screen');if(e.tagName==='BUTTON'&&Math.min(r.width,r.height)<40)out.push((e.id||e.className)+' small '+r.height);if(e.scrollWidth>e.clientWidth+1)out.push((e.id||e.className||e.tagName)+' text cut')}
      return{out}},{lang,page});
    if(r.out.length||LOOK)say(!r.out.length,`${w}x${h} ${lang} ${page}`,r.out);if(LOOK&&lang==='vi')await p.screenshot({path:join(LOOK,`${page}-${w}x${h}.png`)})}
  say(!g.errors.length,'layout at 10 screen sizes, no page errors',g.errors.slice(0,3));await g.close();
}
await Promise.all([keys(),pad()]);await layout();s.close();console.log(bad?'FAILED':'all passed');process.exit(bad);
