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
// throat guard: three U-shaped plates, the widest first
const gorget=[2,1,0].map(j=>{const a=196-j*21,b=316+j*21,y=406+j*30,u=`M${a} 340C${a+4} ${y} ${b-4} ${y} ${b} 340`;
  return s(u,INK,50)+s(u,L1,36)+[...Array(7)].map((_,i)=>{const t=(i+1)/8,m=1-t,X=m*m*m*a+3*m*m*t*(a+4)+3*m*t*t*(b-4)+t*t*t*b,Y=(m*m*m+t*t*t)*340+3*m*t*y,n=(X-256)/90;return s(`M${(X-n*9).toFixed(1)} ${(Y-9).toFixed(1)}L${(X+n*5).toFixed(1)} ${(Y+5).toFixed(1)}`,i%2?R1:R2,8)}).join('')+s(`M${a-14} 340C${a-10} ${y+20} ${b+10} ${y+20} ${b+14} 340`,G1,7)}).join('');
// the helmet, same parts as in src/bosses/wooden/head.bake.ts, with the eyes larger so they read at 40 pixels
const hornD='M252 218C196 218 148 190 140 142C134 104 152 76 144 38C172 64 180 98 178 130C182 166 214 186 252 188Z';
const horns=both(p(hornD,G1,8)+f('M252 214C198 213 152 186 145 142C142 122 145 104 148 88C152 108 152 128 158 146C170 184 210 204 252 206Z',G0,.75)+s('M159 72C168 96 167 116 167 132C172 164 196 184 222 192',G2,5));
const sun=`<circle cx="256" cy="200" r="29" fill="${G1}" stroke="${INK}" stroke-width="8"/><circle cx="256" cy="200" r="18" fill="${R1}" stroke="${INK}" stroke-width="5"/><path d="M246 195A12 12 0 0 1 260 189" fill="none" stroke="${R2}" stroke-width="4"/>`;
const dome='M256 98C188 98 148 146 146 226H366C364 146 324 98 256 98Z';
const helm=p('M246 104C246 92 250 84 256 78C262 84 266 92 266 104Z',G1,7)+p(dome,L2,8)+`<clipPath id="dc"><path d="${dome}"/></clipPath><g clip-path="url(#dc)">${f('M368 230C366 150 330 98 282 98C316 126 326 176 324 230Z',L1)}${f('M168 184C172 154 190 130 212 120C198 140 190 164 188 188C180 190 172 190 168 184Z',L3,.85)}${both(s('M226 98C204 132 196 176 196 228M206 104C174 134 168 184 168 228',INK,4.5))}${p('M237 92H275V230H237Z',R1,6)}${f('M241 92H250V230H241Z',R2,.8)}${both(s('M237 92V230',INK,11)+s('M237 92V230',G1,5))}</g>`+p(dome,'none',8);
// neck guard: three flared plates a side, laced in red, and the top one turned back beside the face
const plates=[2,1,0].map(i=>{const y=238+i*40,x=150-i*18,q=`M190 ${y}H${x}L${x-22} ${y+44}H190Z`;return p(q,L1,8)+[0,1,2,3].map(k=>{const X=x+4+k*17;return s(`M${X} ${y+10}L${X-8} ${y+27}`,k%2?R1:R2,7)}).join('')+s(`M190 ${y+38}H${x-17}`,G1,8)}).join('');
const ear=p('M98 222H140Q148 222 148 230V272Q148 280 140 280H98Q90 280 90 272V230Q90 222 98 222Z',G1,8)+p('M102 234H136V268H102Z',L1,4)+`<circle cx="119" cy="251" r="9.5" fill="${R2}"/>`;
// face guard: cheek bars and chin band, and (cover) the shield over nose and mouth with its keel. The eyes lie between the two, so the shield hides their lower edge
const head='M160 222V288C162 340 200 402 256 402C312 402 350 340 352 288V222Z';
const shield='M256 268C240 270 234 288 212 289C200 289 190 284 181 279C181 326 206 372 256 385C306 372 331 326 331 279C322 284 312 289 300 289C278 288 272 270 256 268Z';
const face=p(head,L2,8)+`<clipPath id="mc"><path d="${head}"/></clipPath><g clip-path="url(#mc)">${f('M150 318L188 334C206 372 230 388 256 390C282 388 306 372 324 334L362 318V410H150Z',L0)}${f('M328 222H360V330L330 340Z',L1)}${f('M150 216H362V262C330 250 290 256 256 274C222 256 182 250 150 262Z',INK,.62)}</g>`+p(head,'none',8);
const cover=s(shield,INK,17)+s(shield,G1,9)+p(shield,R1,5)+`<clipPath id="sc"><path d="${shield}"/></clipPath><g clip-path="url(#sc)">${f('M256 260H340V390H256Z',R0,.72)}${f('M188 292C190 322 202 346 222 362C212 340 208 318 208 296Z',R2,.85)}${s('M256 262V392',INK,6)}${s('M250 292V372',R2,3.5,.8)}</g>`
 +both(s('M181 279C190 284 200 289 212 289C234 288 240 270 256 268',INK,20))+both(s('M181 279C190 284 200 289 212 289C234 288 240 270 256 268',G1,10))+both(s('M190 281C198 285 206 286 214 285C232 282 240 268 252 265',G2,2.5));
const brim='M122 234L148 208C184 200 224 204 256 216C288 204 328 200 364 208L390 234C342 228 296 234 256 250C216 234 170 228 122 234Z';
const brow=p(brim,L1,8)+f('M150 212C186 204 222 208 250 218L248 224C218 214 184 212 146 218Z',L3,.7)+s('M128 232C174 225 216 231 256 246C296 231 338 225 384 232',INK,15)+s('M130 231C174 225 216 231 256 246C296 231 338 225 382 231',G1,8);
const eyeShape='M180 246C206 246 234 256 246 272C224 282 188 274 180 246Z',eye=p(eyeShape,'url(#eye)',6)+s('M192 253C210 255 224 260 234 268','#fffbe6',4.5);
const glow=both(`<path d="${eyeShape}" fill="#ffb52e" opacity=".75" filter="url(#b)"/>`);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" stroke-linejoin="round" stroke-linecap="round"><title>Woodclad</title><defs><radialGradient id="bg" cx=".5" cy=".46" r=".72"><stop offset="0" stop-color="#4a43a8"/><stop offset=".55" stop-color="#2a2668"/><stop offset="1" stop-color="#15133a"/></radialGradient><radialGradient id="eye" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffd24a"/><stop offset="1" stop-color="#f29a1f"/></radialGradient><filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter></defs>
<rect width="512" height="512" fill="url(#bg)"/><path d="${rays}" fill="#0f0d2e" opacity=".42"/>
<g transform="translate(256 234) scale(1.12) translate(-256 -206)"><g opacity=".9">${''}</g>${torso}${both(pad())}${neck}${gorget}${both(plates)}${helm}${face}${glow}${both(eye)}${cover}${both(ear)}${brow}${horns}${sun}</g></svg>`.replace('<g opacity=".9"></g>','');
writeFileSync(process.argv[2],svg);
