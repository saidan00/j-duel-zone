// Draws the avatar of boss 1: node docs/bosses/wooden/source/avatar.mjs docs/bosses/wooden/avatar.svg. The game uses src/data/face-wooden.webp, the same picture at 256x256
import {writeFileSync} from 'fs';
const INK='#0d0b1a',L0='#1d2047',L1='#2d3266',L2='#454c8c',L3='#7f88cf',R0='#6f0f20',R1='#b81c2c',R2='#e2404a',G0='#a86f2c',G1='#e9b964',G2='#ffe7b0',I0='#c29f6e',I1='#f0dcb6',I2='#fffaf0';
const p=(d,f,w=7,x='')=>`<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" ${x}/>`,f=(d,c,o=1)=>`<path d="${d}" fill="${c}"${o<1?` opacity="${o}"`:''}/>`,s=(d,c,w,o=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o<1?` opacity="${o}"`:''}/>`;
const both=x=>x+`<g transform="matrix(-1 0 0 1 512 0)">${x}</g>`;
const rays=Array.from({length:20},(_,i)=>{const a=i*Math.PI/10+.08,b=a+Math.PI/20,q=t=>`${(256+Math.cos(t)*420).toFixed(1)} ${(250+Math.sin(t)*420).toFixed(1)}`;return`M256 250L${q(a)}L${q(b)}Z`}).join('');
// shoulder armor, drawn on the left and mirrored
const lame=(y,i)=>`M${166-i*2} ${y}C${120-i*8} ${y-20} ${60-i*12} ${y-8} ${18-i*20} ${y+34-i*2}`;
const pad=()=>{const shape='M170 372C166 346 140 334 108 338C50 344 14 384 -6 440C-18 474 -28 520 -30 570L160 570Z';
  const cords=[[366,0],[410,1],[456,2],[502,3]].flatMap(([y,i])=>[0,1,2,3].map(k=>{const x=146-k*31-i*3,yy=y+6+k*(3+k*1.9);return s(`M${x} ${yy}L${x-3-k*2} ${yy+22}`,k%2?R1:R2,9)})).join('');
  return p(shape,L1,8)+`<clipPath id="pc"><path d="${shape}"/></clipPath><g clip-path="url(#pc)">${f('M-40 570L-10 420C6 392 30 372 52 362C34 400 20 480 20 570Z',L0)}${f('M84 348C112 340 140 344 156 360C130 356 104 358 78 368Z',L3,.75)}${cords}${[[398,0],[444,1],[490,2]].map(([y,i])=>s(lame(y,i),INK,17)+s(lame(y,i),G1,8)+s(lame(y-2,i),G2,2.5)).join('')}${s('M170 372L160 570',INK,20,.35)}</g>`+p(shape,'none',8)};
const torso=p('M96 400C140 366 186 352 214 346H298C326 352 372 366 416 400L440 570H72Z',L1,8)
 +f('M110 410C150 376 190 362 224 358C196 392 176 440 180 520L176 570H84Z',L2,.55)+f('M402 410C372 384 340 370 318 364C352 410 356 470 340 570H430Z',L0)
 +f('M136 428C156 402 186 386 212 382C186 404 170 430 164 462C148 458 138 446 136 428Z',L3,.5)
 +both(s('M246 364V414',INK,13)+s('M246 364V414',G1,6))+both(s('M132 480C140 430 176 398 222 400',INK,5,.55));
const neck=p('M206 318H306L318 356C296 378 216 378 194 356Z','#16152b',7)+f('M206 318H306L312 338C290 352 222 352 200 338Z','#000',.35);
const core=`<circle cx="256" cy="446" r="57" fill="${G0}" stroke="${INK}" stroke-width="8"/><circle cx="256" cy="446" r="49" fill="${G1}"/><path d="M212 428A48 48 0 0 1 292 414" fill="none" stroke="${G2}" stroke-width="6"/><circle cx="256" cy="446" r="37" fill="url(#eye)" stroke="${INK}" stroke-width="6"/>`;
// helmet
const horn=`M222 176L194 142C168 132 140 122 130 100C124 82 132 62 126 44C150 54 162 70 166 86C174 98 200 106 224 118L246 150Z`;
const horns=both(p(horn,I1,8)+f('M126 44C150 54 162 70 166 86C174 98 200 106 224 118L216 127C190 116 164 108 156 92C152 74 144 58 126 44Z',I0)+s('M138 78C137 94 142 106 156 114',I2,5)+p('M232 190L190 140L214 112L262 158Z',L1,8)+s('M191 141L215 112',INK,20)+s('M192 140L214 113',G1,10));
const dome='M256 118C190 118 152 166 150 236H362C360 166 322 118 256 118Z';
const helm=p(dome,L1,8)+`<clipPath id="dc"><path d="${dome}"/></clipPath><g clip-path="url(#dc)">${f('M150 240C152 168 190 118 250 118C214 140 196 190 196 240Z',L2)}${f('M364 240C360 170 326 122 276 118C316 150 322 200 318 240Z',L0)}${f('M178 190C186 162 206 142 228 134C212 156 202 182 200 206C190 208 180 204 178 190Z',L3,.85)}${both(s('M240 116C214 146 206 190 206 240M228 118C186 140 174 190 172 240',INK,5))}${s('M256 116V240',INK,15)+s('M256 116V240',G1,7)}</g>`+p(dome,'none',8);
const wing=p('M152 218C134 246 98 272 56 290L70 322C122 314 168 300 200 274Z',L1,8)+f('M152 224C134 250 100 276 66 292L70 302C118 288 160 266 184 244Z',L2)+s('M64 312C116 304 160 292 192 270',INK,15)+s('M66 311C116 303 158 291 190 270',G1,7);
const mask='M158 232C160 276 178 306 208 322C210 350 230 368 256 368C282 368 302 350 304 322C334 306 352 276 354 232Z';
const face=p(mask,R1,8)+`<clipPath id="mc"><path d="${mask}"/></clipPath><g clip-path="url(#mc)">${f('M360 228V372H262C296 352 314 310 318 228Z',R0)}${f('M166 236C172 272 188 298 214 312C210 290 200 262 196 236Z',R2,.8)}${f('M222 318C226 346 240 358 256 360C240 344 236 330 238 312Z',R2)}${f('M150 226H362V244C330 236 296 246 256 268C216 246 182 236 150 244Z',INK,.55)}</g>`
 +both(s('M184 284C202 296 220 300 236 298',INK,12)+s('M184 284C202 296 220 300 236 298',G1,5.5))+p('M220 328C240 322 272 322 292 328C288 342 224 342 220 328Z','#12070d',5)+both(f('M228 327L238 326L235 337Z',I1));
const brow=p('M146 214C188 210 226 224 256 246C286 224 324 210 366 214L364 234C326 234 288 248 256 272C224 248 186 234 148 234Z',L1,8)+s('M152 229C190 229 226 243 256 266C286 243 322 229 360 229',G1,6.5)+f('M156 217C190 216 222 228 250 246L246 250C220 234 188 224 156 223Z',L3,.7);
const eyeShape='M174 246C204 244 236 258 248 282C220 290 184 280 174 246Z',eye=p(eyeShape,'url(#eye)',7)+s('M188 254C208 256 224 264 234 274','#fffbe6',5);
const glow=both(`<path d="${eyeShape}" fill="#ffb52e" opacity=".75" filter="url(#b)"/>`)+`<circle cx="256" cy="446" r="60" fill="#ffb52e" opacity=".35" filter="url(#b)"/>`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" stroke-linejoin="round" stroke-linecap="round"><title>Woodclad</title><defs><radialGradient id="bg" cx=".5" cy=".46" r=".72"><stop offset="0" stop-color="#4a43a8"/><stop offset=".55" stop-color="#2a2668"/><stop offset="1" stop-color="#15133a"/></radialGradient><radialGradient id="eye" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffd24a"/><stop offset="1" stop-color="#f29a1f"/></radialGradient><filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter></defs>
<rect width="512" height="512" fill="url(#bg)"/><path d="${rays}" fill="#0f0d2e" opacity=".42"/>
<g transform="translate(256 234) scale(1.12) translate(-256 -206)"><g opacity=".9">${''}</g>${torso}${both(pad())}${neck}${core}${both(wing)}${horns}${face}${helm}${brow}${glow}${both(eye)}</g></svg>`.replace('<g opacity=".9"></g>','');
writeFileSync(process.argv[2],svg);
