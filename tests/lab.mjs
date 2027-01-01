/* A place to try every finisher on the boss or the bag without fighting: npm run lab, then open http://localhost:5182
   The boss stands there already beaten, waiting for the last blow, and is ready again after every one. Nothing here ships with the game.
   Takes a test build folder (default tests/.out/build). Options: --port=5182 */
import {serve} from './lib.mjs';
const argv=process.argv.slice(2),opt=(k,d)=>argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;

/* Runs in the page, before the game: slows the game's clock down, freezes it or moves it one frame */
function clock(){
  const raf=requestAnimationFrame.bind(window),now=performance.now.bind(performance);let last=now(),t=last,hop=0;
  const lab=window.LAB={speed:1,hop(){hop=1}};
  const run=()=>{const n=now(),d=Math.min(n-last,100);last=n;t+=hop?1000/60:d*lab.speed;const go=hop||lab.speed>0;hop=0;return go};
  performance.now=()=>t;window.requestAnimationFrame=f=>raf(function again(){if(run())f(t);else raf(again)});
}
/* Runs in the page, after the game */
function panel(){
  const E=(tag,o={},...kids)=>{const e=Object.assign(document.createElement(tag),o);e.append(...kids);return e};
  const css=E('style',{textContent:`#lab{position:fixed;left:8px;top:8px;z-index:9999;width:176px;padding:8px;border-radius:10px;background:#10131dd9;color:#dfe5f5;font:13px/1.2 system-ui;touch-action:manipulation;user-select:none}
#lab>div{display:flex;gap:4px;margin-top:6px}#lab .fins{flex-direction:column}#lab.shut>:not(.head){display:none}#lab.shut{width:auto}#lab .head{margin:0;align-items:center;justify-content:space-between}
#lab button{flex:1;min-height:28px;padding:4px 8px;border:0;border-radius:6px;background:#2b3247;color:inherit;font:inherit;text-align:left;cursor:pointer}#lab .row button{text-align:center;padding:4px}
#lab button:hover{background:#3c4664}#lab button[aria-pressed=true]{background:#4f7cff;color:#fff}#lab button:disabled{opacity:.4;cursor:default}`});
  let boss=true,want=null,shown='';
  const tell=E('b',{textContent:'Loading...'}),fins=Object.values(TG.FINISHERS).map(f=>E('button',{textContent:f.name||f.id,onclick(){want=f.id}}));
  const pick=(list,set)=>list.map(([label,v],i)=>{const b=E('button',{textContent:label,onclick(){set(v);for(const o of b.parentNode.children)o.setAttribute('aria-pressed',o===b)}});b.setAttribute('aria-pressed',!i);return b});
  const box=E('div',{id:'lab'},E('div',{className:'head'},tell,E('button',{textContent:'–',title:'Fold',style:'flex:none',onclick(){box.classList.toggle('shut')}})),
    E('div',{className:'row'},...pick([['Boss',true],['Bag',false]],v=>{boss=v;want=null})),E('div',{className:'fins'},...fins),
    E('div',{className:'row'},...pick([['1x',1],['½',.5],['¼',.25],['⏸',0]],v=>{LAB.speed=v}),),E('div',{className:'row'},E('button',{textContent:'Next frame (while paused)',onclick(){LAB.hop()}})));
  for(const t of['pointerdown','pointerup','click'])box.addEventListener(t,e=>e.stopPropagation()); // not a punch
  box.addEventListener('click',()=>document.activeElement?.blur()); // or Space would press the button again instead of punching
  document.head.append(css);document.body.append(box);
  /* One step at a time, a few times a second: go to the right scene, beat the boss down the way a real fight does, then play what was asked for */
  const beat=()=>{
    if(!TG.ready())return'Loading...';
    const there=TG.scene.now.id==='duel',D=TG.duel;if(TG.game.busy||TG.fin.cur)return'Playing';
    if(there!==boss){TG.du.duToggle();return'Loading...'}
    if(!boss)TG.setRage(100);
    else if(D.state!=='finish'){if(D.state==='drop')return'Coming';if(D.state!=='stag'){TG.du.duGo('stag');D.wait=1e9}D.phase=2;D.hp=.5;D.stun=0;TG.requestPunch(0,'straight');return'Coming'}
    if(!want)return'Ready';
    const keep=TG.opts.fins[0];TG.opts.fins[0]=want;if(TG.unleash(0))want=null;TG.opts.fins[0]=keep;return'Playing';
  };
  setInterval(()=>{const s=beat();if(s!==shown){shown=s;tell.textContent=s}for(const b of fins)b.disabled=s==='Loading...'},120);
}
const script=f=>`<script>(${f})()</script>`;
const wait=`<script>{const i=setInterval(()=>{if(!document.querySelector('#load')&&window.TG){clearInterval(i);(${panel})()}},200)}</script>`;
const s=await serve(argv.find(a=>!a.startsWith('--'))||'tests/.out/build',{port:+opt('port',5182),page:h=>h.replace(/<head[^>]*>/i,m=>m+script(clock)).replace(/<\/body>/i,m=>wait+m)});
console.log('Finisher lab: '+s.url.replace('127.0.0.1','localhost'));
