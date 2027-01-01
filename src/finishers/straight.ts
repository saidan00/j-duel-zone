/* ───── Straight Punch: không cảnh diễn, chỉ quay chậm lúc lấy đà ───── */
// @ts-nocheck
import {game} from '../scenes/game.ts';
import {addFinisher,endFinisher,finalPunch} from './finisher.ts';
addFinisher({id:'none',start(){finalPunch();game.slow=.34;endFinisher()}});

