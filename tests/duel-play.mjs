/* Trận đấu có chơi y hệt bản gốc không: node tests/duel-play.mjs [thư mục bản dựng --mode test]
   Cùng những robot, cùng hạt giống, đánh cả hai bản rồi so từng khung: máu, thế, nhịp, tư thế boss, lò xo máy quay, tia lửa, quay chậm, hai tay, số ngẫu nhiên đã dùng.
   Lỗi có sẵn của bản gốc cũng phải còn nguyên; sửa luật có chủ ý thì sửa cả bài này */
import {serve,open,freeze} from './lib.mjs';
const A='git:2ad4e69',B=process.argv[2]||'tests/.out/build',t0=Date.now();
const BOTS=[ // early: bấm đỡ trước lúc chạm bao nhiêu giây [từ, tới]; hit: xác suất đấm mỗi khung; hold: cứ giữ đỡ; fin: finisher kết liễu
  {name:'parry chuẩn',seed:1,secs:75,early:[0,.05],hit:.25,fin:'kame'},{name:'parry lúc được lúc không',seed:2,secs:75,early:[-.07,.24],hit:.20,fin:'none'},
  {name:'giữ đỡ suốt',seed:3,secs:60,hold:true,hit:.03,fin:'rush'},{name:'đấm bừa',seed:4,secs:60,hit:.35,fin:'blaze'},
  {name:'spam đỡ',seed:5,secs:50,spam:true,hit:.06,fin:'none'},{name:'máy giật',seed:6,secs:60,early:[-.03,.15],hit:.25,jitter:true,fin:'punch'}];
function play(c){
  let a=c.seed*2654435761|0;const R=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},U=(x,y)=>x+R()*(y-x);
  TT.reset(c.seed);TT.idle();const D=TG.duel,G=TG.game,r=TG.du.duRig,out=[],seen={};D.parries!==undefined&&!D.seen?0:D.seen={};
  TG.opts.fins[0]=c.fin;if(D.on){TG.du.duToggle();TT.idle()}TT.step(40);TT.reset(c.seed);D.wait=1;D.side=1;D.last='';D.quiet=0;D.clk=0;
  const M=Math.random;let n=0;Math.random=()=>{n++;return M()};
  TT.still();TG.du.duToggle();TT.still();D.clk=0;D.last='';D.side=1;D.quiet=0;D.spam=false;D.hold=0;D.bi=0;D.bt=0;D.wait=1;
  const ids=['jab','cross','hookL','hookR'];let key='',e=0,done=false,rel=-1,was='';
  for(let f=0,T=0;T<c.secs;f++){
    const d=c.jitter?U(6,40):1000/60;T+=d/1000;if(rel>=0&&rel--===0)TG.du.duGuard(false);
    if(D.state==='lose'){if(R()<.04)R()<.5?TG.du.duGuard(true):TG.act(TG.ACTIONS.find(x=>x.id==='jab'));rel=2}
    else if(D.state==='finish'){if(R()<.03)TG.unleash(0)}
    else if(!G.busy){
      if(D.state==='atk'&&c.early){const b=D.seq[D.bi],k=D.n+':'+D.bi;if(k!==key){key=k;e=U(...c.early);done=false}
        const left=b.wind+b.K.strike-D.bt;if(!done&&(e>=0?left<=e:D.hit&&D.clk-D.hit.at>=-e-.02)){TG.du.duGuard(true);done=true;rel=3+R()*8|0}}
      if(c.hold&&!D.guard)TG.du.duGuard(true);if(c.spam&&R()<.2){TG.du.duGuard(true);rel=2}
      if(R()<c.hit&&(D.state!=="atk"||R()<.3)){const id=ids[R()*4|0];TG.act(TG.ACTIONS.find(x=>x.id===id))}
    }
    TT.step(1,d);if(D.state!==was){was=D.state;seen[was]=(seen[was]||0)+1}
    out.push([D.state,D.t,D.wait,D.hp,D.post,D.my,D.st,D.hype,D.phase,D.round,D.n,D.stun,D.guard,D.hold,D.cz,D.czTo,D.cr,D.lines,D.white,D.crack,D.core,...D.fist,D.fx.length,...D.hot,...r.x,...r.v,G.slow,G.stop,G.quake,G.shake,G.flash,G.kz,G.kv,G.lean,G.hits,...TG.hands.flatMap(h=>[h.phase,...h.pose.pos,...h.pose.f]),n].map(v=>typeof v==='number'?+v.toPrecision(11):v).join());
  }
  Math.random=M;TG.du.duGuard(false);TT.step(90);for(let i=0;G.busy&&i<2000;i++)TT.step();G.slow=1;D.slow=0;TT.still();while(G.busy||D.on){TG.du.duToggle();TT.step()}return{out,seen};
}
const[sa,sb]=await Promise.all([serve(A),serve(B)]);let bad=0;const q=[...BOTS];
await Promise.all([0,1,2].map(async()=>{const errors=[],[x,y]=await Promise.all([open(sa.url,{w:200,h:120}),open(sb.url,{w:200,h:120,errors})]);await Promise.all([freeze(x.p),freeze(y.p)]);
  for(let c;c=q.shift();){const[a,b]=await Promise.all([x.p.evaluate(play,c),y.p.evaluate(play,c)]);let i=a.out.findIndex((v,i)=>v!==b.out[i]);const ok=i<0&&a.out.length===b.out.length;if(!ok)bad=1;
    console.log((ok?'đạt   ':'HỎNG  ')+c.name.padEnd(26)+a.out.length+' khung '+JSON.stringify(a.seen));
    if(!ok){const p=a.out[i].split(','),r=(b.out[i]||'').split(',');console.log('  khung '+i+': '+p.map((v,j)=>v===r[j]?0:'#'+j+' '+v+' / '+r[j]).filter(Boolean).slice(0,10).join(' | ')+'\n  trước đó '+(a.out[i-1]||'').split(',').slice(0,12))}}
  if(errors.length){bad=1;console.log('LỖI',errors.slice(0,4))}await x.close();await y.close()}));
sa.close();sb.close();console.log(bad?'CÓ LỖI':'tất cả đạt',((Date.now()-t0)/1000).toFixed(0)+' giây');process.exit(bad);
