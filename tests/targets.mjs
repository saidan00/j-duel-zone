/* Đòn có thật sự không biết trước mặt là ai không: node tests/targets.mjs [thư mục bản dựng --mode test]
   1. Mục tiêu giả: thân đứng lệch, không dính gì tới bao cát. 11 finisher và mọi đòn của ba stance phải đánh được, tự kết thúc, trả quyền hold, và không làm bao cát nhúc nhích
   2. Boss gỗ: 11 finisher kết liễu được, rồi qua hiệp mới */
import {serve,open,freeze} from './lib.mjs';import {FINS} from './scenes.mjs';
const s=await serve(process.argv[2]||'tests/.out/build');let bad=0;
function dummy(){
  const I=[1,0,0,0,1,0,0,0,1],log={hits:0,taps:0,effects:{},holds:[],open:0,calls:{},kills:0,broken:false,after:0},home=[.12,.05,-.10];let pos=[...home],M=[...I],fly=false;
  const t={id:'dummy',training:true,body:{get pos(){return pos},get T(){return M},get M(){return M},tw:0,anchor:[0,2.4,0],get flying(){return fly},get broken(){return log.broken},moving:false},
    surface:(a,y)=>[pos[0]+.43*Math.sin(a),pos[1]+y,pos[2]+.43*Math.cos(a)],
    resolve:h=>({...h,result:'hit',damage:1,posture:0,kill:!!h.final}),
    take(e){if(![...e.at,...e.dir,e.power].every(Number.isFinite))throw Error('cú trúng có số hỏng '+JSON.stringify(e));e.tap?log.taps++:log.hits++;log.effects[e.effect]=1},
    hold(by){log.holds.push(by);log.open++;let on=true;return new Proxy({by},{get:(_,k)=>k==='by'?by:k==='release'?()=>{if(on)log.open--;on=false}:(...a)=>{if(!on){log.after++;return}log.calls[k]=(log.calls[k]||0)+1;if(k==='fly'){fly=true;pos=a[0].p;M=a[0].R;if(![...pos,...M].every(Number.isFinite))throw Error('fly có số hỏng')}}})},
    shatter(){log.broken=true;log.kills++},leave(){},renew(){log.broken=fly=false;pos=[...home];M=[...I];TG.game.busy=false},
    pose(){},draw(){},heat:()=>0};
  TG.setTarget(t);return log;
}
const run=({fins,stances})=>{
  const out=[],still=()=>{const b={...TG.bag};return JSON.stringify(b)},zero=()=>{for(const k of['a1','w1','a2','w2','bend','bv'])TG.bag[k]=[0,0];TG.bag.tw=TG.bag.twv=TG.bag.y=TG.bag.vy=0};
  const go=()=>{let n=0;while((TG.game.busy||TG.fin.cur)&&n++<1500)TT.step();return n<1500};
  for(const id of fins){
    TT.reset();zero();TT.step(2);zero();TT.step(1);const log=__dummy(),b0=still();TG.opts.fins[0]=id;TG.setRage(100);TG.unleash(0);const ended=go(),b1=still();TT.step(5);
    out.push({name:'giả  '+id,ok:ended&&!TG.fin.cur&&log.open===0&&log.hits>0&&b0===b1&&(log.kills===1||id==='spear'),log:{...log,bag:b0===b1,ended}});TG.setTarget(TG.bagTarget);TT.step(5);
    // boss: cho hết máu bằng một cú đấm rồi kết liễu
    TT.reset();TG.du.duToggle();TT.idle();TT.step(20);const D=TG.duel;TG.du.duGo('stag');D.wait=9;D.phase=2;D.hp=.5;TG.requestPunch(0,'straight');let g=0;while(D.state!=='finish'&&g++<90)TT.step();
    const ready=D.state==='finish',r=D.round;TG.opts.fins[0]=id;TG.unleash(0);const e2=go();TT.step(5);
    out.push({name:'boss '+id,ok:ready&&e2&&D.round===r+1&&!TG.bag.fly&&!TG.fin.cur,log:{ready,e2,round:[r,D.round],state:D.state}});TG.du.duToggle();TT.idle();TT.step(10);
  }
  for(const id of stances){
    TT.reset();TG.pickStance(id);TT.step(120);zero();TT.step(1);zero();TT.step(1);const log=__dummy(),b0=still();let n=0;
    for(const kind of new Set(Object.values(TG.STANCES[id].moves).map(m=>m[0])))for(const h of[0,1]){TG.requestPunch(h,kind);n++;TT.step(70)}
    out.push({name:'giả  stance '+id,ok:log.hits===n&&b0===still(),log:{...log,n}});TG.setTarget(TG.bagTarget);
  }
  const e=TG.gl.getError();if(e)out.push({name:'WebGL',ok:false,log:e});return out;
};
const L=[[],[],[]];['serpent','orbital','inferno','palms','spear','purple','punch','kame','blaze','rush','none'].forEach((f,i)=>L[[0,1,2,2,1,0][i%6]].push(f));if(L.flat().length!==FINS.length)throw Error('thiếu finisher');
const t=Date.now();
await Promise.all(L.map(async(fins,i)=>{const errors=[],g=await open(s.url,{w:480,h:270,errors});await freeze(g.p);await g.p.evaluate('window.__dummy='+dummy);
  const r=await g.p.evaluate(run,{fins,stances:[['boxing','knuckle','weaving'][i]]});await g.close();
  for(const x of r){if(!x.ok)bad=1;console.log((x.ok?'đạt   ':'HỎNG  ')+x.name.padEnd(20)+(x.ok&&x.log.effects?Object.keys(x.log.effects)+', '+x.log.hits+' cú, '+x.log.taps+' giật, mượn '+Object.entries(x.log.calls).map(c=>c.join('×')):x.ok?'hiệp '+x.log.round.join('→'):JSON.stringify(x.log)))}
  if(errors.length){bad=1;console.log('LỖI',errors.slice(0,5))}}));
s.close();console.log(bad?'CÓ LỖI':'tất cả đạt',((Date.now()-t)/1000).toFixed(0)+' giây');process.exit(bad);
