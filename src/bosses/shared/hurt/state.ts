/* ───── What the finisher playing right now has done to the body ─────
   Plain data, one for each boss: the layers beside this file write it, the body.ts of the boss reads it to draw. Each layer owns its own fields */
import type {Hole} from '../hole.ts';
import type {Squeeze} from '../crush.ts';
import type {DrawHooks} from '../../../target/types.ts';
import type {Mesh} from '../../../target/types.ts';
export const fresh=()=>({
  hole:null as (Hole&{mesh:Mesh|null})|null, // pierce.ts
  life:1,       // pierce.ts: how brightly the core, the eyes and the cracks still burn
  sink:0,       // pierce.ts: how far the body has slumped down
  spin:0,       // fling.ts: how far it has been whirled around the vertical axis. Drawn only, the player still aims at the front
  rise:0,       // fling.ts: how high it has been swept up
  flare:0,      // fling.ts: 0..1, the armor skirt spreads from spinning
});
/** squeeze: what the body is squeezed by this frame, set once by crush.ts */
export type Wrecked=ReturnType<typeof fresh>&{squeeze?(F:DrawHooks):Squeeze|null};
