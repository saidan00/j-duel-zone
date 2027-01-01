// Sounds of the four Spirit Weaving spells. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {rnd} from '../../core/num.bake.ts';
import {KIT_SR,boom,decay,filt,noiseArr,pitch} from '../../engine/sound.bake.ts';
import {PACK} from '../../engine/sample.bake.ts';
import {bubbles,crackle,flutter,hump,swell,wsAir,wsLen,wsMix,wsShape} from './air.bake.ts';
export const WS_MAKE={
  wind0:()=>wsMix(.26,1.1,[wsAir(.26,'band',650,2700,1.1,.2,swell(.17,.022),flutter(30,.35)),1],[wsAir(.26,'band',1500,3500,16,.2,swell(.17,.02)),2.6]), // inhale
  wind1:()=>wsMix(.36,1.3,[wsAir(.36,'band',5800,760,1.2,.2,hump(.010,.075),flutter(40,.45)),1.2],[wsAir(.36,'band',4300,1450,13,.18,hump(.014,.06)),2.4],[wsAir(.36,'high',6000,6000,.7,0,hump(.004,.03)),.45]), // whoosh, with the thin whistle of the wind blade
  wind2:()=>wsMix(.46,1.6,...[0,.032,.066].map((at,i)=>[wsAir(.14,'band',8400*rnd(.9,1.1),1500,1,.05,hump(.0012,.021)),[2.3,1.9,2.1][i],at]), // three cuts in quick succession, matching the three scratches
    [wsAir(.2,'high',2600,2600,.7,0,hump(.002,.045),flutter(420,.92)),1.1,.004],[wsAir(.46,'band',1500,420,.9,.25,hump(.03,.09),flutter(26,.4)),.45],[pitch(PACK.a,1.22),.75],[boom(wsLen(.3),190,80,.02,.045),.35]),
  water0:()=>wsMix(.34,1.1,[wsAir(.3,'band',420,1300,1,.2,swell(.18,.03)),.30],[o=>bubbles(o,20,()=>.22*Math.random()**.7,320,1500,.34),1]), // water welling up with a gurgle
  water1:()=>wsMix(.44,1.2,[wsAir(.44,'band',650,2700,.8,.16,hump(.045,.10),flutter(55,.5)),1],[wsAir(.44,'high',4200,4200,.7,0,hump(.06,.08),flutter(160,.8)),.35],[o=>bubbles(o,40,()=>rnd(0,.28),700,3600,.22),1]), // fan of water
  water2:()=>wsMix(1.05,1.6,[wsAir(.3,'low',7600,560,.8,.10,hump(.001,.034)),1.7],[wsAir(1.05,'band',1700,850,.5,.45,hump(.012,.15),flutter(90,.65)),1.9],[wsAir(1.05,'high',3800,3000,.7,.6,hump(.03,.18),flutter(210,.85)),.50], // splat, splash, then dripping
    [o=>bubbles(o,130,()=>.012+.55*Math.random()**1.7,360,3000,.30),1],[o=>bubbles(o,24,()=>rnd(.20,.92),1400,4600,.16),1],[boom(wsLen(.5),160,68,.04,.08),.60],[pitch(PACK.b,.92),.50]),
  fire0:()=>wsMix(.5,1.4,[wsAir(.5,'low',230,900,.8,.3,swell(.30,.06),flutter(17,.55)),2.2],[boom(wsLen(.3),120,66,.05,.06),.26,.02],[wsAir(.5,'band',2500,2900,.6,.3,swell(.30,.04),flutter(60,.5)),.22],[o=>crackle(o,34,()=>.36*Math.random()**.6,.8),1]), // flaring up in the hand
  fire1:()=>wsMix(.56,1.7,[wsAir(.56,'low',2700,280,.8,.35,hump(.018,.13),flutter(24,.5)),1.6],[wsAir(.56,'band',420,1400,.9,.2,hump(.03,.10),flutter(31,.5)),1],[wsAir(.3,'high',3500,3500,.7,0,hump(.008,.045)),.28],[o=>crackle(o,18,()=>rnd(0,.4),.7),1]), // fireball in flight
  fire2:()=>wsMix(1.55,2.3,[decay(noiseArr(wsLen(.1)),.004),2],[boom(wsLen(.9),180,50,.06,.17),1.9],[boom(wsLen(.9),96,58,.15,.16),.7],[wsAir(1.5,'low',9000,160,.7,.7,hump(.002,.15)),2.2], // explosion, roar, then crackling embers
    [wsAir(1.55,'band',640,250,.7,1,hump(.05,.30),flutter(19,.6)),3.4],[o=>crackle(o,130,()=>.05+1.2*Math.random()**1.6,2.2),1],[pitch(PACK.b,.74),1.5],[pitch(PACK.a,.72),.9]),
  wire0:()=>wsMix(.30,1.1,...[0,1,2,3,4].map(i=>[wsAir(.06,'high',5200+500*i,6500,.8,.03,hump(.002,.009)),.8,i*.028]),[wsAir(.3,'band',1300,4200,1.6,.18,swell(.16,.025),flutter(70,.5)),.9]), // five threads drawn out of the fingertips: soft swishing
  wire1:()=>wsMix(.34,1.3,...[0,1,2,3,4].map(i=>[wsAir(.12,'band',2100*rnd(.9,1.1),6800,2.2,.05,hump(.010,.016)),1.2,i*.012]),[wsAir(.3,'band',900,4800,1.1,.08,hump(.03,.032)),1]), // five threads shooting out
  wire2:()=>{const T=.045,creak=new Float32Array(wsLen(.26));let ph=0;for(let i=0;i<creak.length;i++){const t=i/KIT_SR;ph+=(60+110*Math.min(1,t/.10))*rnd(.55,1.45)/KIT_SR;if(ph>=1){ph-=1;creak[i]=rnd(.4,1)}} // thread tightening into leather: very short jerks, uneven rhythm, so it sounds like creaking rather than a note
    return wsMix(.5,1.8,[wsShape(filt(creak,'band',950,1.6),hump(.03,.075)),7],[wsAir(.3,'band',1500,520,.9,.18,hump(.02,.07),flutter(130,.85)),1.1], // leather being squeezed, rustling
      [wsAir(.1,'band',5600,1700,1,.025,hump(.0008,.012)),2.4,T],[wsAir(.2,'high',3000,3000,.7,0,hump(.001,.025),flutter(300,.8)),.8,T],[pitch(PACK.a,.84),1.2,T],[boom(wsLen(.3),150,74,.025,.06),.7,T])} // hard yank: a snap, then the bag resounds
};
export const weaveSound=k=>WS_MAKE[k]();
