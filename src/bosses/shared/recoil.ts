/* ───── A boss jolted by a hit ─────
   Pure math, shared by bosses built on springs. Torso frame: x screen right, y up, z toward the player; turn is [yaw, bow, lean], +bow tips the top toward the player, +head bow drops the chin.
   jolt() returns velocities to add to the pose springs, not positions */
export type V3=[number,number,number];
export interface Jolt { j:number; side:number; root:V3; turn:V3; head:[number,number]; L:V3; R:V3 }
/** The most velocity each spring may hold, so that rapid hits never add up to an explosion */
export const CAP={root:3.6,turn:5,head:8,arm:8};
export const capped=(v:number,max:number)=>v<-max?-max:v>max?max:v;
/** push (taps .1 to .5, real blows 1 to 3) to the strength of the jolt: a tap must still be seen, a huge blow must not throw the body away */
export const strength=(push:number)=>push>0?Math.min(1.5,.35+push*.55):0;
/** p, d: hit point and direction of the blow. hip: height of the hips. n: any counter, decides the side of a blow down the middle */
export function jolt(p:readonly number[],d:readonly number[],push:number,hip:number,n:number):Jolt{
  const j=strength(push),l=Math.hypot(d[0],d[1],d[2])||1,F=[d[0]/l*j,d[1]/l*j,d[2]/l*j];
  const x=capped(p[0],.8),y=capped(p[1],1.4),z=capped(p[2],.8),side=x>.12?1:x<-.12?-1:n&1?1:-1;
  const h=y-hip,fold=y-(hip+.7); // bending gives way above the belly: a blow below it folds the body forward, above it throws the body back
  const root:V3=[F[0]*2.2,F[1]*.8,F[2]*2.2];
  // torque r×F: bow, yaw, lean. A blow down the middle still twists, one side then the other
  const turn:V3=[(z*F[0]-x*F[2])*2.6+side*j*.9,(fold*F[2]-z*F[1]*.5)*(fold>0?2.4:3),(x*F[1]-h*F[0])*1.8-side*j*.5];
  const head:[number,number]=[(y>.75?-6:4.2)*j,side*j*2.6]; // hit in the head: thrown back; in the body: it snaps forward
  const arm=(s:number):V3=>{const k=j*(s===side?1.3:.8);return[s*3.4*k,1.6*k,3.6*k]}; // the arms lag behind: they fly out and toward the player
  return{j,side,root,turn,head,L:arm(-1),R:arm(1)};
}
/** How much it hurts, 0..1: every hit adds to it, and it is gone about half a second after the last one */
export const hurt=(pain:number,j:number)=>j>0?Math.min(1,pain+.3+.4*j):pain;
export const ease=(pain:number,dt:number)=>Math.max(0,pain-dt*2);
