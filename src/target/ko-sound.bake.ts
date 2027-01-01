// Sound of the K.O text. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
import {rnd} from '../core/num.bake.ts';
import {KIT_SR,boom,decay,filt,finish,mixIn,noiseArr} from '../engine/sound.bake.ts';
export const KO_HIT=.20; // at which second of the sound the slam lands; before it is the gathering wind. koEnd() times it to match the text hitting the screen
export function makeSlam(){
  const S=KIT_SR,n=.95*S|0,H=KO_HIT,o=new Float32Array(n),W=H*S|0,w=noiseArr(W);
  // gathering wind: a rising screech, swelling very hard, then cut off abruptly by the slam
  const rush=filt(w,'band',420,1.1,5200,H),low=filt(noiseArr(W),'band',180,.8,700,H);for(let i=0;i<W;i++){const u=i/W,g=Math.pow(u,2.6)*Math.min(1,(W-i)/(.006*S));rush[i]*=g;low[i]*=g}mixIn(o,rush,1.9);mixIn(o,low,1.3);
  // bass: pitch drops very fast so it feels like a blow to the chest, dies early to stay tight
  const bass=new Float32Array(n);mixIn(bass,boom(n,250,52,.026,.12),1.5);mixIn(bass,boom(n,140,84,.03,.07),.9);for(let i=0;i<n;i++)bass[i]=Math.tanh(bass[i]*1.6);mixIn(o,bass,1.55,H);
  // clashing steel: several detuned partials like hammering an anvil, high ones die first, plus a crack at contact
  const m=new Float32Array(n);for(const[r,g,t]of[[1,.75,.150],[1.39,.9,.125],[1.93,1,.105],[2.47,.85,.085],[3.18,.8,.068],[3.91,.62,.052],[4.83,.5,.040],[6.07,.36,.030]])for(const d of[.9988,1.0012]){const f=2*Math.PI*1130*r*d/S,p=rnd(0,6),k=1/(t*S);for(let i=0;i<n;i++)m[i]+=.5*g*Math.sin(f*i+p)*Math.exp(-i*k)}
  for(let i=0;i<n;i++)m[i]*=Math.min(1,i/16);mixIn(o,m,.62,H);mixIn(o,filt(decay(noiseArr(n),.009),'high',3000,.8),2.0,H);
  // exploding gas: wide noise sweeping from high to low, full for a tenth of a second then cut off, exactly like a drum machine
  const b=filt(noiseArr(n),'low',7500,.8,420,.24),c=filt(noiseArr(n),'band',760,.6);for(let i=0;i<n;i++){const t=i/S,gate=t<.115?1:Math.exp(-(t-.115)/.030);b[i]*=Math.exp(-t/.075);c[i]*=gate*Math.min(1,t/.002)}mixIn(o,b,2.3,H);mixIn(o,c,2.4,H);
  mixIn(o,decay(filt(noiseArr(n),'band',260,.7),.11),1.0,H+.02); // a bit of low tail to give the slam weight
  finish(o,1.9,.97);const f=.15*S;for(let i=0;i<n;i++)o[i]*=Math.min(1,(n-i)/f);return o;
}
