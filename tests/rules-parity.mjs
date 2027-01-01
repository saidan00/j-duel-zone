// Compares the pure rules in src/combat/rules.ts with the original trial duel: runs the original, records each frame's input, replays it through reduce() and compares state
// Run: node tests/rules-parity.mjs
import {serve,open,freeze} from './lib.mjs';
import {reduce,createDuel,canPunch,finisherGate} from '../src/combat/rules.ts';

const REF='git:2ad4e69',EPS=1e-9;

/* ── Part that runs in the page: wraps the original's functions to record, without changing how they run ── */
const PAGE=`
render=()=>{};drawFx=()=>{}; // no drawing: the rules read nothing from rendering
window.P={log:null,rnd:[],cap:false,marks:[],thrown:0};
{
  const R=Math.random;Math.random=()=>{const v=R();if(P.cap)P.rnd.push(v);return v}; // keep only the numbers the rules use
  P.snap=()=>{const D=duel;return{status:D.state,t:D.t,wait:D.wait,clk:D.clk,phase:D.phase,round:D.round,hp:D.hp,post:D.post,my:D.my,st:D.st,hype:D.hype,
    seq:D.seq.map((b,i)=>({move:b.k,wind:b.wind,side:i<=D.bi?b.s:null})),bi:D.bi,bt:D.bt,side:D.side,n:D.n,last:D.last,told:D.told,swung:!!D.from,roared:!!D.roared,
    hit:D.hit?{move:D.hit.b.k,side:D.hit.b.s,at:D.hit.at}:null,press:D.press,used:D.used,spam:D.spam,guard:D.guard,hold:D.hold,stun:D.stun,quiet:D.quiet,parries:D.seen.parry||0}};
  P.rec=a=>{if(!P.log)return;P.log.push({a,rnd:P.rnd.splice(0),marks:P.marks.splice(0),s:P.snap()})};
  const mark=(name,f,m)=>(...x)=>{P.marks.push(m?m(...x):name);return f(...x)};
  duBlock=mark('blocked',duBlock);duHurt=mark('hit',duHurt);duParry=mark('',duParry,(b,i,p)=>p?'perfect':'parried');duBreak=mark('break',duBreak);
  duPhase=mark('phase',duPhase);duFinish=mark('finish',duFinish);duLose=mark('lose',duLose);duRoar=mark('roar',duRoar);
  const beat=duBeat,atk=duAttack,step=duStep,guard=duGuard,hit=duelHit,land=duLand,req=requestPunch;
  duBeat=()=>{const c=P.cap;P.cap=false;P.marks.push('beat');beat();P.cap=c};
  duAttack=()=>{P.cap=true;atk();P.cap=false};
  duStep=(dt,raw)=>{if(!duel.on||document.querySelector('dialog[open]'))return step(dt,raw);
    const busy=game.busy;P.cap=!busy&&duel.state==='open';step(dt,raw);P.cap=false;P.rec({type:'tick',dt,raw,busy})};
  duGuard=on=>{if(!duel.on)return guard(on);
    const offset=clamp((performance.now()-prev)/1000,0,.05)*duel.rate,busy=!!(game.busy||swap.to);guard(on);P.rec({type:'guard',down:!!on,offset,busy})};
  duelHit=(w,p,c,h)=>{const busy=game.busy;hit(w,p,c,h);P.rec({type:'player-hit',hit:{move:c.kind||'straight',by:'player',type:'fast',at:[0,0,0],dir:[0,0,-1],power:p,effect:'blunt'},speed:c.K.V,busy})};
  duLand=()=>{if(!duel.on)return land();land();P.rec({type:'land'})};
  requestPunch=(...x)=>{P.thrown++;return req(...x)};
}
/* Set up situations: edit the state directly, the replay makes the same edit */
P.poke=o=>{const m={status:'state'};for(const k in o)duel[m[k]||k]=o[k];P.rec({type:'poke',set:o})};
P.run=cfg=>{
  let a=cfg.seed*2654435761|0;const R=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},U=(x,y)=>x+R()*(y-x),pick=l=>l[R()*l.length|0];
  TT.reset(cfg.seed);TT.idle();if(duel.on){duToggle();TT.idle()}
  TG.opts.fins[0]='punch';const parries0=duel.seen.parry||0;P.rnd=[];P.marks=[];
  duToggle();if(!duel.on||duel.state!=='drop')throw new Error('could not enter the trial duel');const init=P.snap();P.log=[];
  const press=(ms=0)=>{const now=performance.now,t=now()+ms;performance.now=()=>t;duGuard(true);performance.now=now};
  const punch=()=>{if(game.busy||swap.to)return;const n=P.thrown,st=duel.state,blocked=st==='finish'||duel.stun>0||st==='lose';
    const before=P.snap(),id=pick(['jab','cross','hookL','hookR']);act(ACTIONS.find(x=>x.id===id));
    P.rec({type:'punch-pressed',gate:{thrown:P.thrown>n}})};
  const finish=()=>{if(game.busy||swap.to)return;const rage=game.rage,started=unleash(0)===true;P.rec({type:'finisher',rage,started})};
  let sim=0,key='',plan=null,rel=-1,finT=0,lastBeat='';
  for(let f=0;sim<cfg.secs&&f<200000;f++){
    const d=cfg.jitter?U(5,40):cfg.dt?pick(cfg.dt):1000/60,D=duel,dts=d/1000*game.slow;
    if(rel>=0&&rel--===0){duGuard(false);rel=-1}
    if(D.state==='lose'){if(cfg.retry&&R()<.03){R()<.5?press():punch();rel=3}}
    else if(D.state==='finish'){finT+=d/1000;if(cfg.punch&&R()<.05)punch();if(finT>cfg.finDelay){finish();finT=0}}
    else if(!game.busy){
      if(cfg.early&&D.state==='atk'){const b=D.seq[D.bi],k=D.n+':'+D.bi;if(k!==key){key=k;plan={e:cfg.early(U),done:false}}
        if(!plan.done){const remain=(b.wind+b.K.strike-D.bt)/duSpeed();
          if(plan.e>=0){if(!D.hit&&remain-dts<=plan.e){press(clamp(remain-plan.e,0,.05)/(D.rate||1)*1000);plan.done=true;rel=cfg.rel??(2+R()*12|0)}}
          else if(D.hit&&D.clk-D.hit.at+dts>=-plan.e){press(clamp(-plan.e-(D.clk-D.hit.at),0,.05)/(D.rate||1)*1000);plan.done=true;rel=cfg.rel??(2+R()*12|0)}}}
      // edge probing: press exactly at contact-minus-e, e measured to tenths of a millisecond
      if(cfg.probe&&D.state==='atk'){const b=D.seq[D.bi],k=D.n+':'+D.bi;if(k!==key){key=k;plan={es:cfg.probe(U)}}
        const e=plan.es[0];if(e!==undefined){const dts2=d/1000*game.slow,at=D.hit?D.hit.at:D.clk+Math.max(1,Math.ceil((b.wind+b.K.strike-D.bt)/duSpeed()/dts2-1e-9))*dts2,off=at-e-D.clk;
          if(off<dts2&&(e>=0?!D.hit:!!D.hit)){plan.es.shift();if(off>=0){press(off/(D.rate||1)*1000);rel=1}}}}
      if(cfg.hold&&!D.guard&&R()<cfg.hold){press(R()*d);rel=-1}
      if(cfg.release&&D.guard&&R()<cfg.release){duGuard(false);rel=-1}
      if(cfg.spam&&R()<cfg.spam){press(R()*d);rel=R()*6|0}
      if(cfg.punch&&R()<cfg.punch)punch();
      if(R()<.003)finish(); // press a finisher when not allowed
      // set up situations
      if(cfg.breakNatural&&D.state==='atk'&&!D.hit){const b=D.seq[D.bi],k=D.n+'/'+D.bi;if(k!==lastBeat&&(b.wind+b.K.strike-D.bt)/duSpeed()<=U(.05,.13)){lastBeat=k;P.poke({post:99.5});punch()}} // real punch, the hand really flies
      if(cfg.breakPending&&D.state==='atk'&&D.hit&&D.hit!==lastBeat){lastBeat=D.hit;P.poke({post:99.5});duelHit([0,0,1.3],1,{kind:'straight',K:{V:3.5}},{s:1})}
      if(cfg.nearHalf&&D.phase===1&&D.hp>213&&R()<.002)P.poke({hp:212});
      if(cfg.nearDead&&D.phase===2&&D.hp>4&&R()<.002)P.poke({hp:3});
      if(cfg.highHype&&D.state==='idle'&&R()<.02)P.poke({hype:90});
    }else if(cfg.spam&&R()<.05){press();rel=2}
    TT.step(1,d);sim+=Math.min(d/1000,.05);
  }
  duGuard(false);const log=P.log;P.log=null;duel.seen.parry=parries0;
  return{init,log,sim};
};
`;

/* ── Replay in Node ── */
const marksOf=events=>events.flatMap(e=>{switch(e.type){
  case'beat-start':return['beat'];case'posture-break':return['break'];case'phase-change':return['phase'];case'finish-ready':return['finish'];case'lose':return['lose'];case'roar':return['roar'];
  case'hit-resolved':return e.data.by!=='boss'?[]:[e.data.result==='parried'?(e.data.perfect?'perfect':'parried'):e.data.result];default:return[]}});
function diff(a,b,path=''){
  if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<=EPS?null:`${path}: original ${a} / rules ${b}`;
  if(a&&b&&typeof a==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[k],b[k],path?path+'.'+k:k);if(d)return d}return null}
  return a===b?null:`${path}: original ${JSON.stringify(a)} / rules ${JSON.stringify(b)}`;
}
// side of a beat not reached yet: the original has not assigned it, do not compare
const norm=(s,ref)=>({...s,seq:s.seq.map((b,i)=>({move:b.move,wind:b.wind,side:ref.seq[i]?.side==null?null:b.side}))});
const fromSnap=s=>({...createDuel(),...s,seq:s.seq.map(b=>({...b,side:b.side??1}))});
function replay({init,log},cov){
  let st=fromSnap(init);const n=k=>cov[k]=(cov[k]||0)+1;
  for(let i=0;i<log.length;i++){
    const r=log[i],a=r.a;let events=[],used=0,why=null;const before=st;
    if(a.type==='poke'){st={...st,...a.set};n('poke')}
    else if(a.type==='finisher'){const gate=finisherGate(a.rage,st);n('finisher-'+gate);if(a.started!==(gate==='ok'))why=`finisherGate: original ${a.started} / rules ${gate}`}
    else if(a.type==='punch-pressed'){
      // punch gate: whether the original throws must match canPunch
      if(a.gate.thrown!==canPunch(st))why=`canPunch: original ${a.gate.thrown} / rules ${canPunch(st)}`;
      ({state:st,events}=reduce(st,{type:'punch-pressed'},()=>0));
    }else{
      const rng=()=>{if(used>=r.rnd.length){why='rules drew more random numbers than the original';return 0}return r.rnd[used++]};
      ({state:st,events}=reduce(st,a,rng));
      if(!why&&used!==r.rnd.length)why=`random numbers: original ${r.rnd.length} / rules ${used}`;
    }
    why||=diff(r.s.seq.length?norm(r.s,r.s):r.s,norm(st,r.s))||(a.type==='poke'||a.type==='finisher'?null:diff(r.marks.filter(m=>a.type!=='punch-pressed'||m),marksOf(events),'events'));
    if(why)return{i,why,ctx:log.slice(Math.max(0,i-4),i+1).map((q,j,l)=>`  #${i-l.length+1+j} ${JSON.stringify(q.a.type==='punch-pressed'?{type:q.a.type}:q.a)} -> original ${q.s.status} t=${q.s.t.toFixed(3)} hp=${q.s.hp.toFixed(2)} my=${q.s.my.toFixed(2)} post=${q.s.post.toFixed(2)} hype=${q.s.hype.toFixed(2)} st=${q.s.st.toFixed(2)} ${q.marks}`).join('\n')};
    // count coverage
    for(const e of events){if(e.type==='hit-resolved'&&e.data.by==='boss'){n(e.data.result==='parried'&&e.data.perfect?'perfect':e.data.result);if(before.status!=='atk')n('hit-resolved-outside-atk')}else if(e.type!=='hit-resolved')n(e.type)}
    if(a.type==='guard'&&a.down&&before.status==='lose'&&st.status==='idle')n('retry-guard');
    if(a.type==='punch-pressed'&&before.status==='lose'&&st.status==='idle')n('retry-punch');
    // window edges: d = contact time - press time, measured when the hit is resolved
    if(events.some(e=>e.type==='hit-resolved'&&e.data.by==='boss')&&!before.spam){const d=(before.hit?.at??st.clk)-st.press;for(const[k,edge]of[['early',.17],['late',-.055],['perfect',.085]])if(Math.abs(d-edge)<.012)n('edge-'+k+(d>edge?'>':'<'))}
    if(a.type==='guard'&&a.down&&!before.hit&&before.status==='atk')n('press-before-contact');
    if(a.type==='player-hit'&&before.hype>70&&before.status!=='stag'&&st.hype===70)n('bug2-hype-cut');
    if(st.round>before.round)n('next-round');
  }
  return null;
}

/* ── Suspected bugs: take evidence from the original's log ── */
function bugs({init,log},ev,name){
  let prev=init,lastPunch=-9,brk=null;
  for(let i=0;i<log.length;i++){
    const{a,s,marks}=log[i],where=`${name} #${i} clk=${s.clk.toFixed(3)}`;
    if(a.type==='player-hit'){
      if(marks.includes('break')&&s.hit&&!brk){brk={at:s.hit.at,where};ev.b1a??=`${where}: a punch broke posture, status=${s.status}, hit still pending ${JSON.stringify(s.hit)}`}
      if(name==='break-natural'&&brk&&brk.where===where)ev.b1n??=ev.b1a&&`${where}: real punch (requestPunch), status=${s.status}, hit still pending ${JSON.stringify(s.hit)}`;
      if(prev.hype>70&&prev.status!=='stag'&&s.hype===70&&(!ev.b2||name==='mash'))ev.b2??=`${where}: status=${prev.status}, hype ${prev.hype.toFixed(2)} -> ${s.hype} after one punch`;
      lastPunch=s.clk;
    }
    if(brk&&prev.hit&&prev.hit.at===brk.at&&!s.hit&&marks.some(m=>['perfect','parried','blocked','hit'].includes(m)))
      {if(prev.status==='stag')ev.b1d??=`${where}: pending hit still resolved during stag (${a.type}): ${marks}`;if(a.type==='guard')ev.b1c??=`${where}: guard pressed at status=${prev.status} still resolved the hit pending since ${brk.at.toFixed(3)}: ${marks}`;ev.b1b??=`${where}: hit pending since ${brk.at.toFixed(3)} only resolved at ${s.clk.toFixed(3)} (previous status ${prev.status}, by ${a.type}): ${marks}, my health ${prev.my.toFixed(2)} -> ${s.my.toFixed(2)}`;brk=null}
    if(brk&&!s.hit)brk=null;
    if(a.type==='tick'&&s.clk-lastPunch<.25&&s.quiet>2.5&&s.status!=='stag'&&s.status!=='finish'&&s.hype<prev.hype&&s.post<prev.post&&!ev.b3)
      ev.b3=`${where}: punched ${(s.clk-lastPunch).toFixed(2)}s earlier, quiet=${s.quiet.toFixed(2)}, hype ${prev.hype.toFixed(3)} -> ${s.hype.toFixed(3)}, post ${prev.post.toFixed(3)} -> ${s.post.toFixed(3)} in one frame`;
    prev=s;
  }
}

/* ── Scenarios ── */
const base={retry:true,finDelay:.6};
const parry=e=>({...base,early:e});
const SC=[
  ['parry-on-time',{...parry(U=>U(.0,.05)),punch:.08,secs:90}],
  ['parry-early-edge',{...parry(U=>U(.155,.185)),punch:.03,secs:60}],
  ['parry-late-edge',{...parry(U=>U(-.07,-.04)),punch:.03,secs:60}],
  ['perfect-edges',{...parry(U=>U(0,1)<.5?U(.075,.095):U(-.05,-.005)),punch:.05,secs:60,dt:[1000/144,1000/120]}],
  ['hold-guard',{...base,hold:1,punch:.01,secs:60}],
  ['spam-guard',{...base,spam:.25,early:U=>U(-.02,.12),punch:.03,secs:60}],
  ['mash',{...base,punch:.5,highHype:true,secs:60}],
  ['mash-parry-finish',{...parry(U=>U(0,.08)),punch:.35,nearHalf:true,nearDead:true,secs:90}],
  ['idle-lose-retry',{...base,secs:60}],
  ['break-pending',{...base,breakPending:true,secs:45}],
  ['break-pending-parry',{...parry(U=>U(-.05,-.02)),breakPending:true,secs:45}],
  ['break-pending-spam',{...base,breakPending:true,spam:.3,secs:45}],
  ['break-natural',{...base,breakNatural:true,secs:45}],
  ['phase-finish-rounds',{...parry(U=>U(0,.05)),punch:.25,nearHalf:true,nearDead:true,finDelay:.2,secs:90}],
  ...Array.from({length:24},(_,i)=>['mixed-'+i,{...base,early:U=>U(-.09,.24),punch:[.02,.1,.3][i%3],spam:i%4?.01:.08,hold:i%5?.004:.05,release:.03,
    nearHalf:i%2>0,nearDead:i%3>0,highHype:i%4===1,dt:i%2?[1000/60,1000/30,1000/144,60]:null,secs:30}]),
  // each window edge: ±.4 ms around the mark
  ['probe-early',{...base,probe:U=>[.17+U(-.0004,.0004)],punch:.02,secs:60}],
  ['probe-late',{...base,probe:U=>[-.055+U(-.0004,.0004)],jitter:true,punch:.02,secs:90}],
  ['probe-perfect',{...base,probe:U=>[.085+U(-.0004,.0004)],punch:.02,secs:60}],
  ['probe-spam',{...base,probe:U=>{const e=U(.005,.03);return[e+.26+U(-.0004,.0004),e]},punch:.02,secs:90}],
  ['no-press-jitter',{...base,jitter:true,punch:.02,secs:60}],
];

const t0=Date.now(),srv=await serve(REF),errors=[],g=await open(srv.url,{errors});
let fail=0,sim=0,frames=0;const cov={},ev={};
try{
  await freeze(g.p);await g.p.addScriptTag({content:PAGE});
  for(let k=0;k<SC.length;k++){
    const[name,c]=SC[k];
    // functions cannot be sent to the page: send the source of early
    const out=await g.p.evaluate(([c,src,probe])=>{const cfg={...c,early:src&&eval(src),probe:probe&&eval(probe)};return P.run(cfg)},[{...c,early:undefined,probe:undefined,seed:k+1},c.early?.toString(),c.probe?.toString()]);
    sim+=out.sim;frames+=out.log.length;
    const d=replay(out,cov);bugs(out,ev,name);
    if(d){fail++;console.log(`MISMATCH ${name} step ${d.i}: ${d.why}\n${d.ctx}`)}
    else console.log(`match ${name.padEnd(20)} ${out.log.length} steps, ${out.sim.toFixed(0)}s`);
  }
}finally{await g.close();srv.close()}
console.log('\ncoverage:',Object.entries(cov).sort().map(([k,v])=>k+'='+v).join(' '));
console.log('bug 1a:',ev.b1a||'not seen');console.log('bug 1b:',ev.b1b||'not seen');console.log('bug 1c:',ev.b1c||'not seen');console.log('bug 1d:',ev.b1d||'not seen');console.log('bug 1 (real punch):',ev.b1n||'not seen');console.log('bug 2 :',ev.b2||'not seen');console.log('bug 3 :',ev.b3||'not seen');
if(errors.length){console.log('page errors:',errors.slice(0,5));fail++}
console.log(`\n${fail?'FAIL':'ok'}: ${SC.length} scenarios, ${fail} mismatches, ${(sim/60).toFixed(1)} simulated minutes, ${frames} steps, ${((Date.now()-t0)/1000).toFixed(0)}s real`);
process.exitCode=fail?1:0;
