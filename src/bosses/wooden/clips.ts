/* ───── Boss 1: the clips of its tutorial cards, played by src/bosses/shared/duel/lesson.ts ───── */
import {TUNING} from '../../combat/rules.ts';
import type {Run} from '../shared/duel/types.ts';
export const CLIPS:Record<string,Run[]>={
  tells:[{beats:[['jab',.62]],answer:['guard']},{beats:[['slam',.98]],answer:['guard']},{beats:[['grab',.80]],answer:['dodge']}],
  parry:[{beats:[['jab',.62]],answer:['guard']},{beats:[['slam',.98]],answer:['early'],rest:1.1},{beats:[['slam',.98]],answer:['guard'],rest:1.1}],
  grab:[{beats:[['grab',.80]],answer:['hold'],rest:1.1},{beats:[['grab',.80]],answer:['dodge'],rest:1.3}],
  dodge:[{beats:[['slam',.98]],answer:['dodge'],rest:1.1},{beats:[['jab',.62],['jab',.25]],answer:['dodge',''],rest:1.1},{beats:[['jab',.62],['jab',.25]],answer:['guard','guard']}],
  finish:[{beats:[['slam',.98]],answer:['guard'],set:{post:72},rest:1.5},{set:{status:'finish',hp:0,phase:2,hype:TUNING.finishHype},rest:2}],
};
