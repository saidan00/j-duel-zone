/* The player's rhythm in the real game: node tests/beat.mjs [--mode test build folder]
   Hammers a button on every frame. In a fight the punches must keep the beat of TUNING.punch.beat, a guard must drop a punch that is waiting, and the punching bag must still take them as fast as they come. Every stance. About 15 seconds */
import {serve,open,freeze} from './lib.mjs';
import {TUNING} from '../src/combat/rules.ts';
const s=await serve(process.argv[2]??'tests/.out/build'),errors=[],g=await open(s.url,{w:200,h:120,errors}),B=TUNING.punch.beat;let bad=0;await freeze(g.p);
const say=(ok,name,d)=>{if(!ok)bad=1;console.log((ok?'ok    ':'FAIL  ')+name,d??'')};
const hammer=(stance,type,fight)=>g.p.evaluate(([stance,type,fight])=>{
  TT.reset(1);TT.idle();TG.pickStance(stance);TT.step(60);if(fight!==TG.duel.on){TG.du.duToggle('duel');TT.idle()}TT.step(60);
  const id=Object.entries(TG.stance.moves).find(([,[k]])=>(TG.KINDS[k].type||'fast')===type)[0],at=[],was=[null,null];let t=0;
  for(let f=0;f<150;f++){const t0=TG.game.time;if(fight)TG.duel.s={...TG.duel.s,status:'open',t:0,wait:9,hp:300,post:0,stun:0,st:100}; // the boss stays open, the stamina full, so nothing but the beat holds a punch back
    TG.press(id);TT.step(1);t+=TG.game.time-t0;TG.hands.forEach((h,i)=>{if(h.cmd!==was[i]&&h.phase==='out')at.push(t);was[i]=h.cmd})}
  return at.slice(1).map((x,i)=>x-at[i]);
},[stance,type,fight]);
for(const stance of['boxing','knuckle','weaving'])for(const type of['fast','heavy']){
  const avg=l=>l.reduce((a,b)=>a+b,0)/l.length,d=await hammer(stance,type,true),lo=Math.min(...d),hi=Math.max(...d),bag=await hammer(stance,type,false),mean=avg(bag);
  say(d.length>3&&stance==='weaving'&&type==='heavy'?lo>B.gap-.04&&avg(d)>mean-.01&&avg(d)<B.gap+.06:Math.abs(avg(d)-B.gap)<.015&&lo>B.gap-.04&&hi<B.gap+.06, // casting a heavy spell takes a hand longer than two beats, so there the hands set the pace, in a fight and on the bag
   `fight, ${stance} ${type}`,`${d.length+1} punches, ${lo.toFixed(2)} to ${hi.toFixed(2)} s apart`);
  say(mean<B.gap+(stance==='weaving'&&type==='heavy'?.03:0),`bag, ${stance} ${type}`,`${mean.toFixed(2)} s apart`);
}
const kept=await g.p.evaluate(()=>{
  TT.reset(1);TT.idle();TG.pickStance('boxing');TT.step(60);if(!TG.duel.on){TG.du.duToggle('duel');TT.idle()}
  const run=guard=>{const open=()=>{TG.duel.s={...TG.duel.s,status:'open',t:0,wait:9,hp:300,post:0,stun:0}},seen=new Set();TT.step(60);open();
    const note=()=>{for(const h of TG.hands)if(h.phase==='out')seen.add(h.cmd)};
    TG.press('straight');for(let i=0;i<8;i++){open();TT.step(1);note()}TG.press('straight');if(guard){TG.press('guard');TG.release('guard')}for(let i=0;i<30;i++){open();TT.step(1);note()}return seen.size};
  return[run(false),run(true)];
});
say(kept[0]===2&&kept[1]===1,'a press a little early is kept, and a guard drops it',kept.join(' and '));
say(!errors.length,'no errors',errors.slice(0,3));await g.close();s.close();console.log(bad?'FAILED':'all passed');process.exit(bad);
