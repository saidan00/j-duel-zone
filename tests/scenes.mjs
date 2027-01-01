// The scenarios: each runs in the page and calls TT.shot(name) at fixed points
export const FINS=['none','punch','kame','rush','purple','blaze','spear','palms','orbital','serpent','inferno'];
export const SCENES={
  ...Object.fromEntries(FINS.map(id=>['fin-'+id,{arg:id,run(id){
    TT.reset();TG.opts.fins[0]=id;TG.setRage(100);TT.step(20);TG.unleash(0);let n=0;const gl=[];
    while(TG.game.busy&&n<1400){TT.step();if(n++%30===12)TT.shot(id+'-'+String(n).padStart(4,'0'));if(n%60===0){const e=TG.gl.getError();if(e)gl.push(e)}}
    TT.step(30);TT.shot(id+'-end');return{frames:n,ended:!TG.game.busy,gl}}}])),
  ...Object.fromEntries(['boxing','knuckle','weaving'].map(id=>['stance-'+id,{arg:id,run(id){
    TT.reset();TG.pickStance(id);TT.step(120);TT.shot(id+'-idle');
    for(const kind of[...new Set(Object.values(TG.STANCES[id].moves).map(m=>m[0]))])for(const hand of[0,1]){TT.reset(3+hand);TG.requestPunch(hand,kind);for(const k of[6,8,10,16]){TT.step(k);TT.shot([id,kind,hand,k].join('-'))}TT.step(50)}
    return{frames:0,ended:true,gl:[TG.gl.getError()].filter(Boolean)}}}])),
  duel:{run(){
    if(!TG.du)return{skip:true};const D=TG.duel,{DU_MOVES,DU_HIT,duGo,duBeat,duGuard,duToggle}=TG.du,log=[];TT.reset();duToggle();TT.idle();TT.step(20);TT.shot('duel-idle');
    const force=m=>{duGo('atk');D.seq=DU_MOVES[m].map(b=>{const[k,w]=Array.isArray(b)?b:[b];return{k,K:DU_HIT[k],wind:w||DU_HIT[k].wind}});D.bi=0;D.side=1;duBeat()};
    for(const m of['jab','slam','combo']){TT.reset(11);TT.step(50);force(m);const b=D.seq[0],E=b.wind+b.K.strike;while(D.bt<E-.2)TT.step();TT.shot('duel-'+m+'-tell');while(D.bt<E-.03)TT.step();duGuard(true);TT.step(4);TT.shot('duel-'+m+'-parry');TT.step(10);TT.shot('duel-'+m+'-after');duGuard(false);let g=0;while(D.state==='atk'&&g++<300)TT.step();log.push([m,D.seen.parry,D.post|0,D.hype|0,D.state].join())}
    TT.step(60);force('slam');while(D.state==='atk')TT.step();TT.shot('duel-hurt');log.push('health '+D.my.toFixed(1));TT.step(60);force('jab');duGuard(true);while(D.state==='atk')TT.step();TT.shot('duel-block');log.push('block '+D.my.toFixed(1)+' '+D.st.toFixed(0));duGuard(false);
    D.hp=211;duGo('stag');D.wait=9;TG.requestPunch(1,'straight');let g=0;while(D.phase<2&&g++<60)TT.step();TT.step(80);TT.shot('duel-roar');TT.step(100);duGo('stag');D.wait=9;D.hp=.5;TG.requestPunch(0,'straight');g=0;while(D.state!=='finish'&&g++<60)TT.step();TT.step(50);TT.shot('duel-finish');
    TG.opts.fins[0]='kame';TG.unleash(0);g=0;while(TG.game.busy&&g++<1400){TT.step();if(g%60===0)TT.shot('duel-kill-'+g)}TT.step(30);TT.shot('duel-round2');log.push('round '+D.round+' '+D.state);duToggle();TT.idle();TT.still();TT.step(20);TT.shot('duel-back-to-bag');
    return{frames:g,ended:!TG.game.busy,gl:[TG.gl.getError()].filter(Boolean),log}}},
};
