/* If the worker breaks, the game must still load and punch: node tests/worker-fail.mjs [--mode test build folder] */
import {serve,open} from './lib.mjs';
const s=await serve(process.argv[2]||'tests/.out/build');let bad=0;
const CASES={
  'cannot be created':()=>{window.Worker=function(){throw new Error('blocked')}},
  'dies while running':()=>{const W=window.Worker;window.Worker=class extends W{constructor(){super(URL.createObjectURL(new Blob(["onmessage=()=>{throw new Error('died')}"])))}}},
};
await Promise.all(Object.entries(CASES).map(async([n,init])=>{const errors=[],g=await open(s.url,{init,errors});
  const r=await g.p.evaluate(()=>{const a=TG.game.hits;let t=performance.now();TG.requestPunch(1,'straight');for(let i=0;i<60;i++)TG.tick(t+=16.7);return TG.game.hits-a});await g.close();
  const ok=r===1&&!errors.length;if(!ok)bad=1;console.log((ok?'ok ':'FAIL ')+n+': loaded in '+(g.loaded/1000).toFixed(1)+' s, '+r+' hit, errors '+JSON.stringify(errors))}));
s.close();process.exit(bad);
