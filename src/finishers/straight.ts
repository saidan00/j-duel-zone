/* ───── Straight Punch: no cutscene, only slow motion during the wind-up ───── */
// @ts-nocheck
import {game} from '../scenes/game.ts';
import {addFinisher,endFinisher,finalPunch} from './finisher.ts';
addFinisher({id:'none',start(){finalPunch();game.slow=.34;endFinisher()}});

