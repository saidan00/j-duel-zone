/* A door for the tests: gathers what the scenarios need to touch into window.TG.
   The original is one shared script, so names can be read directly; the module version sets window.TG itself, same shape (src/test-hook.ts).
   act(id): one of the original eight punch buttons (jab, cross, hookL...), guard or stance */
window.TG ??= {
  get duel(){return typeof duel==='undefined'?null:duel}, game, fin, opts, hands, bag, view, perf, boot, KINDS, STANCES, FINISHERS, ACTIONS,
  L:0, glc, fxc, gl, tick, render, resize, isReady, hurry, unleash, setRage, requestPunch, pickStance, act:id=>act(ACTIONS.find(a=>a.id===id)),
  ready:()=>!boot.on&&!JOBS.length&&[...STANCE_LIST,...Object.values(FINISHERS)].every(isReady)&&(typeof duel==='undefined'||isReady(duel)),
  calm(){warmList=[];warmAt=1e15},
  clock(t){prev=t},
  du:typeof duel==='undefined'?null:{DU_MOVES,DU_HIT,duGo,duBeat,duGuard,duToggle,duBreak,duRig},
};
