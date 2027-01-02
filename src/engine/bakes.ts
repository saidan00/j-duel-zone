/* Every kind of baked item: kind → bake function. To add a new item: write the bake function in a *.bake.ts file, then declare one line here.
   Every line must be `kind:functionName`, with the function name imported directly from the bake file: tools/vite-game.ts reads this file to compute a separate stamp per kind (the code of the bake file and every file it imports).
   Bake functions may only return typed arrays (Float32Array...), or objects/arrays containing them */
import {guardianData} from '../bosses/guardian/body.bake.ts';
import {guardSound} from '../bosses/guardian/sound.bake.ts';
import {swordsmanData} from '../bosses/swordsman/body.bake.ts';
import {duData} from '../bosses/wooden/body.bake.ts';
import {duSound} from '../bosses/shared/duel/sound.bake.ts';
import {iaFigData} from '../finishers/inferno/figure.bake.ts';
import {iaPair} from '../finishers/inferno/sound.bake.ts';
import {osPair} from '../finishers/orbital/sound.bake.ts';
import {palmSound} from '../finishers/palms.bake.ts';
import {fistData} from '../finishers/punch/fist.bake.ts';
import {makeLaunch} from '../finishers/punch/launch.bake.ts';
import {adPart} from '../finishers/serpent/dragon.bake.ts';
import {aqHandData} from '../finishers/serpent/hands.bake.ts';
import {aqPair} from '../finishers/serpent/sound.bake.ts';
import {tsBirds} from '../finishers/spear.bake.ts';
import {handData} from '../stances/hand.bake.ts';
import {weaveSound} from '../stances/weaving/sound.bake.ts';
import {makeSlam} from '../target/ko-sound.bake.ts';
import {gloveData} from './glove.bake.ts';
import {kitSound} from './kit.bake.ts';

export const BAKES={
  glove:gloveData,
  hand:handData,
  fist:fistData,
  dragon:adPart,
  serpenthand:aqHandData,
  archer:iaFigData,
  duel:duData,
  guardian:guardianData,
  swordsman:swordsmanData,
  refined:kitSound,
  ko:makeSlam,
  weave:weaveSound,
  launch:makeLaunch,
  palm:palmSound,
  birds:tsBirds,
  orb:osPair,
  aqua:aqPair,
  inferno:iaPair,
  duelsnd:duSound,
  guardiansnd:guardSound,
};
