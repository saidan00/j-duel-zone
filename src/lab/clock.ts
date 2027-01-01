/* The game's clock, which the Test Lab can slow down, stop, or move by one frame. Everything in the game reads performance.now() and the time requestAnimationFrame hands over, so nothing else has to know */
const raf=requestAnimationFrame.bind(window),now=performance.now.bind(performance);
export const clock={speed:1,hop:false}; // hop: move one frame while stopped
let last=now(),t=last;
performance.now=()=>t;
function run(){const n=now(),d=Math.min(n-last,100),hop=clock.hop;last=n;clock.hop=false;t+=hop?1000/60:d*clock.speed;return hop||clock.speed>0}
window.requestAnimationFrame=f=>{const again=()=>{if(run())f(t);else raf(again)};return raf(again)};
