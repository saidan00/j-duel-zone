/* Mọi loại đồ dựng sẵn: loại → hàm dựng. Thêm món mới: viết hàm dựng trong một tệp *.bake.ts rồi khai một dòng ở đây.
   Dòng nào cũng phải là `loại:tênHàm`, tên hàm nhập thẳng từ tệp dựng: tools/vite-game.ts đọc tệp này để tính dấu riêng cho từng loại (mã của tệp dựng và mọi tệp nó nhập).
   Hàm dựng chỉ được trả về mảng số có kiểu (Float32Array...), hoặc object/mảng chứa chúng */
import {duData} from '../bosses/wooden/body.bake.ts';
import {duSound} from '../bosses/wooden/sound.bake.ts';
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
};
