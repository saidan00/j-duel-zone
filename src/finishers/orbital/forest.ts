/* ───── Orbital Energy Sphere, phần khu rừng: một trảng đất trống giữa rừng, thân cây cao, tán lá, bụi rậm, nắng lọt xuống nền đất ─────
   Rừng đứng yên nên được dựng sẵn thành ảnh (công cụ và shader vẽ rừng ở tools/bake-forest.mjs), kênh alpha giữ độ sâu. Mỗi khung hình chỉ đọc lại tấm này: rung máy thì gần xa lệch nhau đúng theo độ sâu, bụi luồn được trước sau thân cây, quả cầu và vụ nổ chiếu sáng được lên cây.
   Mặt đất nằm ở y = -OW.G. Mọi khoảng cách tính từ chỗ máy quay lúc đứng yên (0, 0, 5) */
// @ts-nocheck
import {BG_VS,bgVAO,gl,glc,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {OSK,OS_N3} from '../shared/targets.ts';
export const OW={G:1.6,tex:null,none:null,rg:[0,0,0,0],tw:0}; // rg: ảnh phủ tới đâu (nửa bề ngang, đáy, đỉnh, tính bằng độ dốc của tia nhìn) và nửa bề ngang màn hình; tw: cây trong ảnh được xếp cho nửa bề ngang nào
export const OW_TR=[[-.775,10.4,.50,2.3],[-.405,8.9,.30,4.1],[.500,9.1,.30,6.4],[-1.00,5.3,.40,1.2],[.915,6.7,.32,8.7]]; // cây gần: chỗ đứng theo bề ngang màn hình, cách máy quay bao xa, bán kính, hạt
const OW_IMG={ // ảnh ngang và ảnh dọc. rg, tw, w, h cũng là khung mà tools/bake-forest.mjs dựng theo
  wide:{rg:[.80,-.47,.47],tw:.654,w:2048,h:1203,color:'@url forest-wide.webp@',depth:'@url forest-wide-depth.png@'},
  tall:{rg:[.36,-1.28,.60],tw:.225,w:800,h:2089,color:'@url forest-tall.webp@',depth:'@url forest-tall-depth.png@'}
};
function owTex(filter,wrap){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,a,v);return t}
async function owDecode(url){ // giải mã ngoài luồng chính; trình duyệt không làm được kiểu đó thì dùng thẻ ảnh. Không đổi màu, không lật (ghép xong mới lật bằng shader)
  const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const blob=await r.blob(),tag=()=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(blob);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('không đọc được ảnh rừng'))};i.src=u});
  return window.createImageBitmap?createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'}).catch(tag):tag();
}
export const owMergeP=program(BG_VS,`#version 300 es
precision highp float; out vec4 o; uniform sampler2D uC,uZ;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); p.y=textureSize(uC,0).y-1-p.y; o=vec4(texelFetch(uC,p,0).rgb,texelFetch(uZ,p,0).r); }`);
function owMerge(I,color,depth){ // ghép ảnh màu và ảnh độ sâu thành một tấm RGBA trên GPU, chạy giữa hai khung hình nên trả lại trạng thái như cũ
  const keys=[gl.UNPACK_FLIP_Y_WEBGL,gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,gl.UNPACK_COLORSPACE_CONVERSION_WEBGL],old=keys.map(k=>gl.getParameter(k));[false,false,gl.NONE].forEach((v,i)=>gl.pixelStorei(keys[i],v));
  const src=[color,depth].map((m,i)=>{gl.activeTexture(gl.TEXTURE8+i);const t=owTex(gl.NEAREST,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);if(m.close)m.close();return t});keys.forEach((k,i)=>gl.pixelStorei(k,old[i]));
  gl.activeTexture(gl.TEXTURE7);const tex=owTex(gl.LINEAR,gl.MIRRORED_REPEAT),fb=gl.createFramebuffer();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,I.w,I.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.viewport(0,0,I.w,I.h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(owMergeP.p);gl.uniform1i(owMergeP.u.uC,8);gl.uniform1i(owMergeP.u.uZ,9);gl.bindVertexArray(bgVAO);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);gl.enable(gl.DEPTH_TEST);gl.deleteFramebuffer(fb);src.forEach(t=>gl.deleteTexture(t));gl.activeTexture(gl.TEXTURE0);return tex;
}
const owKey=()=>view.aR<1?'tall':'wide';
function owLoad(I){ // hỏng thì thử lại hai lần. Chỉ tải và giải mã tấm đang cần, mỗi tấm một lần
  if(I.tex||I.busy||I.fail||!owMergeP.ready)return;I.busy=true; // shader ghép dịch ở nền, chưa xong thì đợi lần hỏi sau
  Promise.all([owDecode(I.color),owDecode(I.depth)]).then(([c,d])=>{I.tex=owMerge(I,c,d)}).catch(e=>{console.warn(e);I.miss=(I.miss||0)+1;I.fail=I.miss>2;return new Promise(ok=>setTimeout(ok,1500))}).finally(()=>{I.busy=false});
}
export function osForestReady(){const I=OW_IMG[owKey()];owLoad(I);return!!(I.tex||I.fail)} // hỏng ảnh thì cũng cho chơi, rừng thay bằng màn sương
export function osForest(){ // chọn tấm rừng theo khung hình. Đang giải mã thì mượn tấm kia (vừa xoay máy), chưa có tấm nào thì một màu sương ở thật xa
  const want=OW_IMG[owKey()],other=want===OW_IMG.wide?OW_IMG.tall:OW_IMG.wide,I=want.tex||!other.tex?want:other;owLoad(want);
  if(!I.tex&&!OW.none){gl.activeTexture(gl.TEXTURE7);OW.none=owTex(gl.NEAREST,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([72,116,112,255]));gl.activeTexture(gl.TEXTURE0)}
  OW.tex=I.tex||OW.none;OW.rg=[...I.rg,view.tan*view.aR];OW.tw=I.tw;
}

/* Mỗi khung hình: đọc tấm rừng, lệch theo độ sâu khi máy rung, chiếu ánh quả cầu và vụ nổ lên cây, cào mặt đất dọc theo cú đánh, lá rung khi sóng quét qua */
const OS_LAND=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uRg,uB,uL,uE,uK,uF; uniform vec3 uO,uP,uD; uniform mat3 uAx; uniform sampler2D uN,uW; // uF: quả cầu (pixel), rừng đã hiện mấy phần, cỡ khung; uB: giây từ lúc trúng, từ lúc bao bay đi; uK: tối cỡ nào, hiện ra tới đâu, giờ, hạt; còn lại như OS_DUST
${OS_N3}
const float G=${OW.G.toFixed(2)};
vec4 at(vec2 a){return texture(uW,vec2(a.x/uRg.x*.5+.5,(a.y-uRg.y)/(uRg.z-uRg.y)));}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 dv=uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.); vec2 a=dv.xy/-dv.z,A=a; float dz=5.-uO.z,z=exp2(at(a).a*7.); A=(a*(z-dz)+uO.xy)/z; z=exp2(at(A).a*7.); A=(a*(z-dz)+uO.xy)/z;
  float L=z-5.,T=uB.x<0.?-1.:uB.x-max(L,0.)/230.; float Tq=uB.y-max(L,0.)/300.; if(Tq<0.)Tq=T; if(Tq>0.&&Tq<2.5){ float k=.013*exp(-Tq*2.2)*min(Tq*14.,1.)*smoothstep(-.02,.22,A.y); A+=k*(vec2(n3(vec3(A*24.,uK.z*8.)),n3(vec3(A*24.+40.,uK.z*8.)))-.5)*2.; } // tán lá rung bần bật rồi lặng
  vec4 s=at(A); vec3 c=s.rgb,p=vec3(A*z,5.-z); float gd=A.y<0.?1.-smoothstep(.02,.06,abs(z*-A.y/G-1.)):0.; if(gd>.5){z=G/-A.y;p=vec3(A*z,5.-z);}
  if(T>0.&&gd>0.){ float x=p.x-(uP.x+uD.x*(uP.z-p.z)/(-uD.z)),w=1.5*(1.-exp(-T*9.))+(uB.y<0.?0.:(2.6+.10*max(L,0.))*(1.-exp(-uB.y*6.))),f=x/(z*.30+1.2),n=n3(vec3(f*5.,z*.45,uK.w))*.40+n3(vec3(f*15.,z*1.1,uK.w+5.))*.30+n3(vec3(p.x*7.,z*5.,3.))*.30,m=gd*smoothstep(24.,11.,z)*smoothstep(1.1,.25,abs(x)/w+(n-.5)*1.3); // cỏ bị tróc, đất hằn vệt dọc hướng đánh
    c=mix(c,mix(vec3(.215,.165,.112),vec3(.420,.335,.225),smoothstep(.28,.72,n))*(.55+1.1*dot(c,vec3(.4))),m*.80); }
  c*=mix(vec3(1.),vec3(.42,.53,.66),uK.x); vec3 r=uL.xyz-p; float q=dot(r,r); c+=uL.w*(c*1.5+.030)*vec3(.12,.50,.98)*(2.4/(1.+q*.16)); // quả cầu soi lên thân cây và nền đất gần
  if(uE.w>0.){ float b=exp(-length(a-uD.xy/-uD.z)*2.0); c+=uE.w*(c*(.35+1.1*b)+.10*b*smoothstep(3.,40.,z))*vec3(.16,.62,.98); }
  float al=1.; if(uF.z<.999){ // năng lượng tụ tới đâu, rừng hiện ra tới đó: loang từ quả cầu ra ngoài, mới đầu chỉ là sương, rồi bóng cây xa, rồi mới rõ cây gần và màu lá
    vec2 v=(gl_FragCoord.xy-uF.xy)/uF.w; float l=length(v),n=n3(vec3(v*2.6,uK.z*.35+uK.w))*.6+n3(vec3(v*6.5+9.,uK.z*.5))*.4,q=clamp(.56*l+.08*smoothstep(26.,5.,z)+.56*(n-.42),0.,1.),k=clamp((uF.z*1.85-q)/.85,0.,1.); k=k*k*(3.-2.*k);
    vec3 fog=mix(vec3(.30,.47,.47),vec3(.50,.70,.68),smoothstep(-.35,.25,a.y)*exp(-abs(a.x-.04)*1.6))*mix(vec3(1.),vec3(.42,.53,.66),uK.x); c=mix(fog,c,smoothstep(.10,.95,k)); c+=vec3(.07,.34,.66)*k*(1.-k)*.55*uF.z; // mép loang ánh lên màu năng lượng
    al=smoothstep(0.,.60,k); float dk=.62*smoothstep(0.,.55,uF.z); c=c*al+(1.-al)*dk*vec3(.055,.085,.145); al+=(1.-al)*dk; } // chỗ rừng chưa tới thì nền cũ cũng tối dần
  o=vec4(c,al)*uK.y;
}`;
export const osLandP=program(BG_VS,OS_LAND);
export const osEye=u=>{gl.uniform4f(u.uV,view.tan*view.aR,view.tan/view.k,1-view.k,OSK.fr);gl.uniformMatrix3fv(u.uAx,false,view.axes.flat());gl.uniform3fv(u.uO,view.cam);gl.uniform4f(u.uRg,...OW.rg);gl.uniform1i(u.uN,4);gl.uniform1i(u.uW,7)}; // máy quay và hai tấm ảnh, dùng chung cho rừng và bụi
