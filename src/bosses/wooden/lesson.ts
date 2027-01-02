/* ───── Trial fight: the tutorial cards ─────
   Each card is a short clip played over and over by the real boss: the real rules, poses and sounds, slowed down, holding still when the tell flashes and when the button is pressed.
   A clip is a list of runs, one combo each: the beats with their wind-ups, and what the player does about each one. The words are in LANG (lessons), the panel is in src/ui/menu.ts */
import {REDUCED} from '../../core/base.ts';
import {TUNING,attackOf,startBeat} from '../../combat/rules.ts';
import {duel} from './state.ts';
import type {AttackId,DuelState,Step} from '../../combat/rules.ts';
type Answer='guard'|'early'|'dodge'|'hold'|''; // early: guards too soon for a heavy attack. hold: the guard is up from the start. Empty: does nothing
interface Run { beats?:[AttackId,number][]; answer?:Answer[]; set?:Partial<DuelState>; rest?:number } // no beats: only set the state, for example ready to be finished. rest: real seconds before the next run
const CLIPS:Record<string,Run[]>={
  tells:[{beats:[['jab',.62]],answer:['guard']},{beats:[['slam',.98]],answer:['guard']},{beats:[['grab',.80]],answer:['dodge']}],
  parry:[{beats:[['jab',.62]],answer:['guard']},{beats:[['slam',.98]],answer:['early'],rest:1.1},{beats:[['slam',.98]],answer:['guard'],rest:1.1}],
  grab:[{beats:[['grab',.80]],answer:['hold'],rest:1.1},{beats:[['grab',.80]],answer:['dodge'],rest:1.3}],
  dodge:[{beats:[['slam',.98]],answer:['dodge'],rest:1.1},{beats:[['jab',.62],['jab',.25]],answer:['dodge',''],rest:1.1},{beats:[['jab',.62],['jab',.25]],answer:['guard','guard']}],
  finish:[{beats:[['slam',.98]],answer:['guard'],set:{post:72},rest:1.5},{set:{status:'finish',hp:0,phase:2,hype:TUNING.finishHype},rest:2}],
};
export const LESSONS=Object.keys(CLIPS);
const SPEED=.55,LEAD=.02,EARLY=.13; // how slow a clip runs, how long before contact the button is pressed
interface Api { commit(s:DuelState):void; play(events:Step['events']):void; press(id:'guard'|'dodge',down:boolean):void; slow(k:number):void; fresh():void }
export function lessonPlayer(api:Api){
  let clip:Run[]|null=null,at=0,wait=0,freeze=0,told=-1,done=-1,held=false,base:DuelState|null=null,slips=0;
  const end=()=>{const b=duel.s.seq[duel.s.bi];return b.wind+attackOf(duel.s,b.move).strike};
  const view={k:0,press:'' as Answer},run=()=>{
    view.k=0;view.press='';const r=clip![at]!,n=duel.s.n+1;if(held){held=false;api.press('guard',false)}told=done=-1;wait=r.rest??.8;
    const s:DuelState={...base!,status:'idle',t:0,wait:99,clk:duel.s.clk,n,phase:1,hp:base!.foe.hp,post:0,my:TUNING.my,st:TUNING.stMax,hype:0,stun:0,hit:null,guard:false,hold:0,press:-9,used:-9,spam:false,dodge:-9,punched:-9,...r.set};
    api.fresh();if(!r.beats){api.commit(s);api.play([{type:'finish-ready',data:{}}]);return}
    const{state,events}=startBeat({...s,status:'atk',side:at%2?-1:1,bi:0,seq:r.beats.map(([move,wind])=>({move,wind,side:1}))});api.commit(state);api.play(events);
  };
  return{
    /** 0 to 1 from the wind-up to the contact, and the button being pressed right now. For the panel */
    view,
    get on(){return!!clip},
    /** Play this card, or null to go back to the fight exactly where it was. Returns false when this is no moment for it */
    show(id:string|null):boolean{
      if(id===null){if(!clip)return true;clip=null;if(held){held=false;api.press('guard',false)}duel.slips=slips;api.slow(1);duel.slow=0;
        api.fresh();api.commit({...base!,status:'idle',t:0,wait:1.1,seq:[],hit:null,guard:false,hold:0,stun:0,press:-9,used:-9,dodge:-9,punched:-9,clk:duel.s.clk});return true}
      if(!CLIPS[id])return false;
      if(!clip){if(!/^(idle|atk|open|guard|stag)$/.test(duel.s.status))return false;base=duel.s;slips=duel.slips}
      clip=CLIPS[id]!;at=0;freeze=0;run();return true;
    },
    /** Every frame, before the rules */
    step(raw:number){
      if(!clip)return;const s=duel.s,r=clip[at]!,v=view;
      if(s.status==='atk'){
        const left=(end()-s.bt),what=r.answer?.[s.bi]??'';v.k=s.hit?1:Math.min(1,s.bt/end());
        if(what==='hold'&&!held){held=true;api.press('guard',true)}
        if(s.told&&told!==s.bi){told=s.bi;if(s.bi===0)freeze=REDUCED?1e9:.55}
        if((what==='guard'||what==='early'||what==='dodge')&&done!==s.bi&&left<=(what==='early'?EARLY:LEAD)&&freeze<=0){done=s.bi;const id=what==='dodge'?what:'guard';v.press=id;api.press(id,true);if(id==='guard')api.press('guard',false)}
        else if(what==='hold')v.press='hold';
      }else{
        if(s.wait!==99&&(s.status==='open'||s.status==='idle'||s.status==='stag'))api.commit({...s,wait:99}); // it must not go on with a fight of its own
        if((wait-=raw)<=0){at=(at+1)%clip.length;run()}
      }
      if(freeze>0)freeze-=raw;if(duel.slow<=0)api.slow(freeze>0?.02:SPEED);
    },
  };
}
