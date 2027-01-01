/* Cửa cho bộ kiểm tra: gom những thứ trong game mà kịch bản cần sờ tới vào window.TG.
   Bản gốc là một script chung nên mở bằng tên; bản đã tách mô-đun thì tự đặt window.TG cùng hình dạng này (src/test-hook). */
window.TG ??= {
  get duel(){return typeof duel==='undefined'?null:duel}, game, fin, opts, hands, bag, view, perf, boot, KINDS, STANCES, FINISHERS, ACTIONS,
  L:0, glc, fxc, gl, tick, render, resize, isReady, hurry, unleash, setRage, requestPunch, act, pickStance,
  ready:()=>!boot.on&&!JOBS.length&&[...STANCE_LIST,...Object.values(FINISHERS)].every(isReady)&&(typeof duel==='undefined'||isReady(duel)),
  calm(){warmList=[];warmAt=1e15},
  clock(t){prev=t},
  du:typeof duel==='undefined'?null:{DU_MOVES,DU_HIT,duGo,duBeat,duGuard,duToggle,duBreak,duRig},
};
