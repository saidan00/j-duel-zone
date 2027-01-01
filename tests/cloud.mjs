/* The account in the real game, against a pretend Supabase inside this process: node tests/cloud.mjs [--mode test build folder] [--look folder]
   No request ever leaves the machine. Signing in, a second device, a fight, no network, signing out */
import {mkdirSync} from 'node:fs';import {join} from 'node:path';import {serve,open} from './lib.mjs';import {createHash} from 'node:crypto';import {GOOGLE,URL_} from '../src/cloud/cloud.ts';
const at=process.argv.indexOf('--look'),LOOK=at>0&&process.argv[at+1],dir=process.argv[2]&&at!==2?process.argv[2]:'tests/.out/build';if(LOOK)mkdirSync(LOOK,{recursive:true});
const s=await serve(dir);let bad=0;const say=(ok,n,x='')=>{if(!ok)bad=1;console.log((ok?'ok    ':'FAIL  ')+n+(ok?'':' '+JSON.stringify(x)))};
const calls=[];let row=null,down=false,n=0,nonce='',gone=0; // one player, one row
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
async function supabase(r){
  const q=r.request(),u=new URL(q.url()),json=(status,b)=>r.fulfill({status,headers:CORS,contentType:'application/json',body:JSON.stringify(b)});if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:CORS});
  calls.push(q.method()+' '+u.pathname);if(down)return r.abort();
  if(u.searchParams.get('grant_type')==='id_token'&&createHash('sha256').update(q.postDataJSON().nonce).digest('hex')!==nonce)return json(400,{error:'invalid request'});
  if(u.pathname==='/auth/v1/token')return json(200,{access_token:'access-'+ ++n,refresh_token:'refresh-'+n,expires_in:3600,user:{id:'u1',email:'player@example.invalid'}});
  if(u.pathname==='/rest/v1/rpc/delete_account'){row=null;gone++;return r.fulfill({status:204,headers:CORS})}
  if(u.pathname==='/auth/v1/logout')return r.fulfill({status:204,headers:CORS});
  if(q.method()==='GET')return json(200,row?[row]:[]);const b=q.postDataJSON();
  if(q.method()==='POST'){if(row)return json(409,{code:'23505'});row={data:b.data,rev:1};return json(201,[{rev:1}])}
  if('eq.'+row?.rev!==u.searchParams.get('rev'))return json(200,[]);row={data:b.data,rev:row.rev+1};return json(200,[{rev:row.rev}]);
}
const google=r=>{const q=new URL(r.request().url()).searchParams;nonce=q.get('nonce');return r.fulfill({contentType:'text/html',body:`<script>location.replace(${JSON.stringify(q.get('redirect_uri')+'?menu#state='+q.get('state')+'&id_token=t'+ ++n+'&authuser=0')})</script>`})}; // ?menu only for the test build
const READY=()=>document.querySelector('#load')===null&&!!window.TG&&!TG.boot.on;
async function start(size={}){const errors=[],g=await open(s.url+'?menu',{w:900,h:600,errors,only:true,...size});await g.p.route(URL_+'/**',supabase);await g.p.route(GOOGLE+'**',google);
  const E=(f,a)=>g.p.evaluate(f,a),until=(f,a,ms=12000)=>g.p.waitForFunction(f,a,{timeout:ms,polling:50}).then(()=>true,()=>false);
  return{...g,errors,E,until,note:()=>E(()=>document.querySelector('#acctNote').textContent),settings:()=>E(()=>{document.querySelector('#goProfile').click();return{shown:!document.querySelector('#acct').hidden,who:document.querySelector('#acctWho').textContent,note:document.querySelector('#acctNote').textContent,in:!document.querySelector('#acctIn').hidden,out:!document.querySelector('#acctOut').hidden,del:!document.querySelector('#acctDel').hidden}}),
    close2:()=>E(()=>document.querySelector('#mProfile [data-back]').click()),async in(){await E(()=>{if(document.querySelector('#mProfile').hidden)document.querySelector('#goProfile').click();document.querySelector('#acctIn').click()});await g.p.waitForURL(/\?menu$/,{timeout:30000}).catch(()=>{});await until(READY,null,60000);return until(()=>/"base":\{/.test(localStorage.getItem('punchbag.save')))}}}
const look=async(g,name)=>{if(LOOK)await g.p.screenshot({path:join(LOOK,name+'.png')})};

const a=await start();let r=await a.settings();say(r.shown&&r.in&&!r.out&&!r.del&&r.note,'a guest finds the account on the profile screen',r);await look(a,'guest');
await a.E(()=>{TG.match.progress={wooden:{wins:2,rank:'A',time:55}};TG.store.set('progress',TG.match.progress);Object.assign(TG.opts,{lang:'en',stance:'weaving',shake:false,fins:['rush','kame','punch'],aa:true});TG.store.set('opts',TG.opts);TG.binds.guard='KeyP';TG.store.set('binds',TG.binds)});
await new Promise(f=>setTimeout(f,3500));say(!calls.length,'as a guest nothing is sent',calls);
say(await a.in(),'signed in, and the save is in the cloud');r=await a.E(()=>({url:location.search+location.hash,toast:document.querySelector('#toast').textContent,w:TG.match.progress.wooden?.wins}));
say(r.url==='?menu'&&r.toast==='Signed in, your progress is saved online'&&r.w===2&&row.data.progress.wooden.wins===2&&row.data.opts.lang==='en'&&!('aa' in row.data.opts),'the token is gone from the address, guest progress came along',{r,row});
r=await a.settings();say(r.who==='player@example.invalid'&&r.note==='Saved online'&&r.out&&!r.in&&r.del,'the profile says who is signed in',r);await look(a,'signed-in');await a.close2();

const b=await start({w:375,h:667});await b.E(()=>{TG.match.progress={wooden:{wins:1,rank:'S',time:90}};TG.store.set('progress',TG.match.progress)});await b.settings();await look(b,'phone-guest');
say(await b.in()&&await b.until(()=>TG.stance.id==='weaving'),'a second device signs in and holds the stance of the first');
r=await b.E(()=>({w:TG.match.progress.wooden,lang:document.documentElement.lang,menu:document.querySelector('#goBoss b').textContent,shake:document.querySelector('#optShake').checked,fins:TG.opts.fins.join(),key:TG.binds.guard,aa:TG.opts.aa,st:TG.store.get('opts').stance}));
say(r.w.wins===3&&r.w.rank==='S'&&r.w.time===55&&r.lang==='en'&&!r.shake&&r.fins==='rush,kame,punch'&&r.key==='KeyP'&&r.aa===false&&r.st==='weaving','progress is merged, settings and keys are there without a reload, smooth edges stay its own',r);
await b.settings();await look(b,'phone-signed-in');r=await b.E(()=>{const d=document.querySelector('#mProfile');return d.scrollWidth<=d.clientWidth&&[...document.querySelectorAll('#acct *')].every(e=>e.getBoundingClientRect().right<=d.getBoundingClientRect().right)});say(r,'it fits on a phone');await b.close2();

// not while playing
await b.E(()=>document.querySelector('#goTrain').click());let c=calls.length;await b.E(()=>{TG.opts.words=false;TG.store.set('opts',TG.opts)});await new Promise(f=>setTimeout(f,4500));say(calls.length===c,'nothing is sent in training',calls.slice(c));
await b.E(()=>{document.querySelector('#btnHome').click();TG.tick(performance.now()+50);TG.tick(performance.now()+100)});for(let i=0;i<60&&row.data.opts.words!==false;i++)await new Promise(f=>setTimeout(f,100));say(row.data.opts.words===false,'back in the menu it is',row.data.opts);
// no network
down=true;await b.E(()=>{TG.opts.words=true;TG.store.set('opts',TG.opts)});say(await b.until(()=>/No connection/.test(document.querySelector('#acctNote').textContent)),'no network: the profile says so',await b.note());
await b.E(()=>document.querySelector('#goTrain').click());say(await b.E(()=>TG.scene.now.id==='training'),'and the game goes on');
await b.E(()=>{document.querySelector('#btnHome').click();TG.tick(performance.now()+50);TG.tick(performance.now()+100)});down=false;await b.E(()=>dispatchEvent(new Event('online')));for(let i=0;i<60&&row.data.opts.words!==true;i++)await new Promise(f=>setTimeout(f,100));say(row.data.opts.words===true,'back online: sent by itself',row.data.opts);
// signing out
await b.E(()=>{TG.game.best=77;document.querySelector('#goProfile').click();document.querySelector('#acctOut').click()});await b.until(()=>!/"link"/.test(localStorage.getItem('punchbag.save')));await b.p.waitForFunction(READY,null,{timeout:60000,polling:100});
r=await b.E(()=>({save:localStorage.getItem('punchbag.save'),ses:localStorage.getItem('punchbag.session'),w:TG.match.progress.wooden,best:TG.game.best,key:TG.binds.guard,lang:TG.opts.lang}));
say(!/progress|77|KeyP/.test(r.save)&&!r.ses&&!r.w&&r.best===0&&r.key==='KeyS'&&r.lang==='en'&&row.data.best===77&&calls.includes('POST /auth/v1/logout'),'signed out: an empty guest save, everything is in the cloud',{r,best:row.data.best});
await b.p.goto(s.url+'?menu#error=access_denied&state=x');await b.p.reload();await b.until(READY,null,60000);say(await b.until(()=>document.querySelector('#toast').textContent==='Sign-in canceled')&&await b.E(()=>location.search+location.hash==='?menu'),'canceled at Google: a short note',await b.E(()=>location.href));
// the name goes along; deleting the account from the first device
r=await a.settings();await a.p.fill('#pfName','  Nguyễn <b>Văn</b> A tên rất dài ');await a.p.press('#pfName','Enter');await a.E(()=>document.querySelector('[data-pic=kame]').click());for(let i=0;i<60&&row.data.profile?.pic!=='kame';i++)await new Promise(f=>setTimeout(f,100));
say(row.data.profile?.name==='Nguyễn <b>Văn</b> A'&&row.data.profile.pic==='kame','name and picture are saved online',row.data.profile);await look(a,'profile');
down=true;await a.E(()=>document.querySelector('#acctDel').click());await look(a,'delete');r=await a.E(()=>document.activeElement.id);await a.E(()=>document.querySelector('#goneYes').click());say(r==='goneNo'&&await a.until(()=>/Could not delete/.test(document.querySelector('#toast').textContent))&&!gone&&await a.E(()=>!!localStorage.getItem('punchbag.session')),'deleting without a network says so, nothing is half done',r);down=false;
await a.E(()=>{document.querySelector('#acctDel').click();document.querySelector('#goneNo').click()});await a.E(()=>{document.querySelector('#acctDel').click();document.querySelector('#goneYes').click()});await a.until(()=>document.querySelector('#toast').textContent==='Account deleted');
r=await a.E(()=>({ses:localStorage.getItem('punchbag.session'),link:/"link"/.test(localStorage.getItem('punchbag.save')),w:TG.store.get('progress').wooden.wins,in:!document.querySelector('#acctIn').hidden,del:document.querySelector('#acctDel').hidden}));say(gone===1&&!row&&!r.ses&&!r.link&&r.w===2&&r.in&&r.del,'account deleted, the device keeps its progress',r);
const c0=calls.length;await new Promise(f=>setTimeout(f,3500));say(calls.length===c0,'and nothing is sent any more',calls.slice(c0));
r=await a.E(async()=>{const l=document.querySelector('#acctPriv').href,t=await(await fetch(l)).text();return[l.split('/').pop(),/id="en"/.test(t)&&/id="vi"/.test(t)]});say(r[0]==='privacy.html#en'&&r[1],'the privacy page is there',r);
say(!a.errors.filter(e=>!/ERR_FAILED|cloud save/.test(e)).length,'first device: no page errors',a.errors);say(!b.errors.filter(e=>!/ERR_FAILED|cloud save/.test(e)).length,'second device: no page errors',b.errors);
await a.close();await b.close();s.close();console.log(bad?'SOME FAILED':'cloud: all passed');process.exit(bad);
