/* ───────── Ngôn ngữ ─────────
   Mọi chữ trong game nằm ở đây. Thêm tiếng mới: chép nguyên khối en, đổi mã, name và dịch, chỗ chọn ngôn ngữ trong Cài đặt tự nhận.
   Trong HTML: data-t="khoá" là chữ, data-ta="khoá" là nhãn cho trình đọc màn hình. Trong JS: tr('khoá', ...), {0} {1} là chỗ điền số liệu.
   Tên finisher không nằm ở đây: luôn là tiếng Anh, đặt ngay trong addFinisher */
import {$} from './base.ts';
import {opts} from '../ui/actions.ts';
import {applyInput,renderFins,renderKeys,renderPads,saveOpts,showBest,syncPhoto} from '../late.ts';
const LANG={
  vi:{
    title:'j Punching Bag',name:'Tiếng Việt',lang:'Ngôn ngữ',close:'Đóng',
    noGl:'Trình duyệt này chưa hỗ trợ WebGL2. Mở bằng Chrome, Edge, Firefox hoặc Safari bản mới nhé.',
    bag:'Bao cát. Bấm vào bao để đấm',punches:'cú đấm',best:'Kỷ lục ×{0}',rageLow:'Đấm thêm cho đầy thanh nộ đã ({0}%)',
    pow:{straight:['BỐP!','BỤP!','CHÁT!'],hook:['BỐP!','BINH!','HỰ!'],upper:['HỰ!','BÙM!','BỐP!'],body:['BỤP!','HỰ!','BINH!'],wind:['VÙ!','XOẸT!','PHẬP!'],water:['ÀO!','TOÉ!','XOÀ!'],fire:['BÙNG!','ẦM!','PHỪNG!'],wire:['PHỰT!','GIẬT!','TÁCH!']},
    // đòn đấm và phím
    hookL:'Hook trái',upL:'Uppercut trái',bodyL:'Đấm bụng trái',jab:'Jab (thẳng trái)',upR:'Uppercut phải',hookR:'Hook phải',cross:'Cross (thẳng phải)',bodyR:'Đấm bụng phải',rage:'Kết liễu 1',rage2:'Kết liễu 2',rage3:'Kết liễu 3',stance:'Đổi thế đánh',guard:'Đỡ',
    duel:'Đấu thử (parry)',duName:'Võ sĩ giáp gỗ',duRound:'HIỆP {0}',duParry:'PARRY!',duPerfect:'CHUẨN!',duBreak:'PHÁ THẾ!',duTired:'HẾT SỨC',duPhase:'NỔI GIẬN!',duLose:'GỤC NGÃ',duAgain:'Bấm Đỡ hoặc đấm để đánh lại',duBusy:'Đợi xong đòn này đã nhé',duLoading:'Đấu thử đang tải, đợi chút nhé',duNoFin:'Đánh cạn máu đối thủ rồi mới kết liễu được',
    duTipKeys:'Thấy chớp sáng thì bấm {0} (hoặc chuột phải) đúng lúc chạm để parry, giữ để đỡ',duTipTouch:'Thấy chớp sáng thì bấm Đỡ đúng lúc chạm để parry, giữ để đỡ',duFinKeys:'KẾT LIỄU: {0}',duFinTouch:'KẾT LIỄU!',handL:'{0} trái',handR:'{0} phải',
    keysTitle:'Gán phím',resetKeys:'Về phím mặc định',keyNone:'Chưa gán',keyWait:'Bấm phím…',keyChange:'Đổi phím {0}',keyBad:'Phím này không gán được, chọn phím khác nhé',keySwap:'Đã đổi chỗ với {0}',shiftL:'Shift trái',shiftR:'Shift phải',
    // thế đánh
    stances:'Chọn thế đánh',stanceNow:'Thế đánh: {0}',stanceBusy:'Đợi finisher xong đã nhé',stanceLoading:'Thế này đang tải, đợi chút nhé',stanceAbout:{boxing:'Đeo găng, bốn kiểu đấm',knuckle:'Nắm đấm trần, đòn như Boxing',weaving:'Tay trần kết ấn: gió, nước, lửa, tơ'},
    // ảnh trên bao
    photoAdd:'Tải ảnh lên',photoEdit:'Chỉnh ảnh',photoTitle:'Ảnh trên bao cát',pick:'Chọn ảnh',paste:'Dán ảnh',modes:'Kiểu dán',modeFull:'Nguyên ảnh',modeCircle:'Tròn',modeWrap:'Bọc bao',size:'Cỡ',dragHint:'Kéo ngay trên bao để chỉnh vị trí.',clear:'Gỡ ảnh',drop:'Thả ảnh vào bao',
    noteTouch:'Ảnh chỉ nằm trong máy bạn, không gửi đi đâu.',noteKeys:'Hoặc kéo thả ảnh vào đây, hoặc bấm {0}V. Ảnh chỉ nằm trong máy bạn.',
    notImage:'File này không phải ảnh',badImage:'Không đọc được ảnh này, thử JPG hoặc PNG nhé',photoOk:'Lên bao rồi, đấm thôi!',photoBig:'Lên bao rồi. Ảnh nặng quá nên lần sau mở lại phải chọn lại.',
    pasteTouch:'Trình duyệt không cho dán ở đây, bấm Chọn ảnh nhé',pasteKeys:'Bấm {0}V để dán ảnh nhé',pasteNone:'Clipboard chưa có ảnh nào',dropBad:'Kéo một file ảnh vào đây nhé',
    // cài đặt
    settings:'Cài đặt',finTitle:'Finisher khi kết liễu',finHint:'Chọn nút, rồi chọn finisher cho nút đó.',finSlots:'Ba nút kết liễu',punchOpt:'Punch Seriously: chữ và tiếng',finRandom:'Ngẫu nhiên',finTry:'Xem thử',finBusy:'Đợi bao mới xuống đã nhé',finLoading:'Finisher đang tải, đợi chút nhé',
    pads:'Kiểu nút',padsAuto:'Tự động',padsShow:'Cảm ứng',padsHide:'Bàn phím',showPads:'Hiện nút đánh',showUlt:'Hiện nút finisher',ultTouch:'Khi tắt: đầy nộ thì giữ ngón tay trên bao để ra ngẫu nhiên một trong ba finisher.',ultKeys:'Khi tắt: đầy nộ thì bấm phím {0}.',ultNone:'Khi tắt: cần gán phím kết liễu mới ra được finisher.',sound:'Âm thanh',kit:'Bộ âm thanh',kitRefined:'Refined style',kitFirst:'Nhẹ (bản đầu)',shake:'Rung màn hình khi đấm',words:'Chữ BỐP, BINH, HỰ',aa:'Khử răng cưa',aaNote:'Tắt thì game nhẹ hơn, viền hơi răng cưa. Đổi xong, đóng Cài đặt là game tự tải lại.',
    // hướng dẫn và giới thiệu dự án, xếp chỗ ở src/ui/guide.ts
    guide:'Hướng dẫn',guideTabs:['Cách chơi','Điều khiển','Cài đặt','Về dự án'],
    guideIntro:'Một bao cát ảo để xả stress vài phút: đấm thoả thích, đổi thế, dán ảnh lên bao rồi tung đòn kết liễu. Có nhiều thế đánh và nhiều finisher có cảnh diễn. Chơi ngay trên trình duyệt, không cần cài hay đăng nhập.',
    guideSteps:[['Đấm','Bấm hoặc chạm thẳng vào bao, trúng đúng chỗ đó. Dùng phím hay nút trên màn hình cũng được.'],['Làm đầy thanh nộ','Mỗi cú trúng làm dài thêm vạch đỏ dưới ba nút finisher. Đấm liền tay thành combo thì đầy nhanh hơn.'],['Kết liễu','Khi ba nút finisher lên đủ màu, bấm nút nào cũng được. Bấm lần nữa để bỏ qua cảnh diễn.'],['Đấm tiếp','Sau K.O, bao mới tự thả xuống.']],
    guideTips:'Mẹo nhỏ',guideTipList:['Với Spirit Weaving, vết cháy, vết cắt trên bao cộng dồn cho tới khi bao nổ.','Muốn chơi lúc mất mạng: mở game một lần rồi thêm vào màn hình chính.','Cài đặt, ảnh và kỷ lục chỉ lưu trong trình duyệt này.','Finisher có chớp sáng nhanh. Nếu thấy khó chịu, hãy chọn Straight Punch (không có cảnh diễn) và tắt rung màn hình.'],
    guideMoves:'Đòn của {0}',guideLeft:'Tay trái',guideRight:'Tay phải',guideFins:'Ba nút finisher',guideTouch:'Hai cụm nút hai bên màn hình là tay trái và tay phải. Ba nút có hình là finisher.',guideRebind:'Đổi phím trong Cài đặt.',
    guideZones:'Bấm thẳng vào bao',guideZone:['Ở giữa','Hai bên','Trên cao','Dưới thấp'],guideStances:'Ba nút góc trên',guideStanceList:'Các thế đánh',guideStanceBtn:'Mỗi thế một bộ đòn riêng, finisher nào cũng dùng được.',guideSetBtn:'Finisher, phím, âm thanh, ảnh trên bao.',guideBtn:'Mở lại bảng này bất cứ lúc nào.',
    guideSet:[[['lang'],'Tiếng Việt hoặc tiếng Anh.'],[['sound','kit'],'Bật tắt tiếng và chọn một trong hai bộ tiếng đấm.'],[['photoTitle'],'Dán ảnh của bạn lên bao, kéo trên bao để chỉnh vị trí. Ảnh không gửi đi đâu.'],[['finTitle'],'Chọn nút 1, 2 hoặc 3 rồi chọn đòn cho nút đó. Bấm Xem thử để xem ngay, không cần đầy nộ. Punch Seriously tắt được chữ và tiếng.'],[['keysTitle'],'Bấm vào một phím rồi bấm phím mới. Bấm Esc để huỷ.'],[['pads'],'Nút to để chạm, hoặc nút nhỏ có ghi phím. Tự động thì game tự nhận.'],[['showPads','showUlt'],'Tắt cho màn hình trống. Phím và bấm vào bao vẫn dùng như thường.'],[['shake','words'],'Hiệu ứng lúc đấm trúng, tắt nếu muốn nhẹ mắt.'],[['aa'],'Làm mịn viền tay, bao và dây xích. Máy yếu bị giật thì tắt đi cho nhẹ.']],
    aboutText:'j Punching Bag là dự án phi thương mại, làm ra để học hỏi, thử nghiệm và giải trí.',aboutBy:'Người làm',aboutClaude:'Trợ lý AI của Anthropic',aboutCode:'Xem mã nguồn trên GitHub',aboutNote:'Đây là dự án cá nhân, độc lập. Dự án không liên kết với, cũng không được tài trợ hay bảo chứng bởi công ty, thương hiệu hay tác phẩm nào, kể cả Anthropic.'
  },
  en:{
    title:'j Punching Bag',name:'English',lang:'Language',close:'Close',
    noGl:'This browser does not support WebGL2. Please open the game in a recent Chrome, Edge, Firefox or Safari.',
    bag:'Punching bag. Click the bag to punch it',punches:'punches',best:'Best ×{0}',rageLow:'Keep punching to fill the rage bar ({0}%)',
    pow:{straight:['POW!','BAP!','SMACK!'],hook:['POW!','WHAM!','OOF!'],upper:['OOF!','BOOM!','POW!'],body:['THUD!','OOF!','BAM!'],wind:['WHOOSH!','SLASH!','ZIP!'],water:['SPLASH!','SWOOSH!','CRASH!'],fire:['BOOM!','FWOOM!','BLAZE!'],wire:['SNAP!','YANK!','TWANG!']},
    // punches and keys
    hookL:'Left hook',upL:'Left uppercut',bodyL:'Left body shot',jab:'Jab (left)',upR:'Right uppercut',hookR:'Right hook',cross:'Cross (right)',bodyR:'Right body shot',rage:'Unleash 1',rage2:'Unleash 2',rage3:'Unleash 3',stance:'Switch stance',guard:'Guard',
    duel:'Trial duel (parry)',duName:'Woodclad',duRound:'ROUND {0}',duParry:'PARRY!',duPerfect:'PERFECT!',duBreak:'BROKEN!',duTired:'WINDED',duPhase:'ENRAGED!',duLose:'DEFEATED',duAgain:'Guard or punch to try again',duBusy:'Wait for this move to end',duLoading:'The duel is still loading, try again in a moment',duNoFin:'Drain its health first, then finish it',
    duTipKeys:'When you see the glint, press {0} (or right click) as it lands to parry, hold to block',duTipTouch:'When you see the glint, tap Guard as it lands to parry, hold to block',duFinKeys:'FINISH IT: {0}',duFinTouch:'FINISH IT!',handL:'Left {0}',handR:'Right {0}',
    keysTitle:'Key bindings',resetKeys:'Reset to default keys',keyNone:'Not set',keyWait:'Press a key…',keyChange:'Change key for {0}',keyBad:'That key can’t be used, pick another one',keySwap:'Swapped with {0}',shiftL:'Left Shift',shiftR:'Right Shift',
    // stances
    stances:'Choose a stance',stanceNow:'Stance: {0}',stanceBusy:'Wait for the finisher to end',stanceLoading:'This stance is still loading, try again in a moment',stanceAbout:{boxing:'Gloves on, four kinds of punches',knuckle:'Bare fists, same punches as Boxing',weaving:'Bare-hand seals: wind, water, fire, wire'},
    // photo on the bag
    photoAdd:'Upload photo',photoEdit:'Edit photo',photoTitle:'Photo on the bag',pick:'Choose photo',paste:'Paste photo',modes:'Photo style',modeFull:'Full photo',modeCircle:'Circle',modeWrap:'Wrap',size:'Size',dragHint:'Drag on the bag to move the photo.',clear:'Remove',drop:'Drop the photo on the bag',
    noteTouch:'Your photo stays on this device and is never uploaded.',noteKeys:'You can also drop a photo here or press {0}V. It stays on this device.',
    notImage:'That file is not an image',badImage:'Can’t read this image, try a JPG or PNG',photoOk:'It’s on the bag. Start punching!',photoBig:'It’s on the bag, but it’s too large to save. You’ll need to choose it again next time.',
    pasteTouch:'This browser blocks pasting here, use Choose photo instead',pasteKeys:'Press {0}V to paste a photo',pasteNone:'There is no image on the clipboard',dropBad:'Drop an image file here',
    // settings
    settings:'Settings',finTitle:'Finisher when you unleash',finHint:'Pick a button, then choose its finisher.',finSlots:'The three unleash buttons',punchOpt:'Punch Seriously: text and voice',finRandom:'Random',finTry:'Preview',finBusy:'Wait for the new bag to drop',finLoading:'This finisher is still loading, try again in a moment',
    pads:'Button style',padsAuto:'Auto',padsShow:'Touch',padsHide:'Keyboard',showPads:'Show attack buttons',showUlt:'Show finisher buttons',ultTouch:'When off: once rage is full, hold the bag to unleash one of your three finishers at random.',ultKeys:'When off: once rage is full, press {0}.',ultNone:'When off: you need an unleash key to use a finisher.',sound:'Sound',kit:'Sound set',kitRefined:'Refined style',kitFirst:'Light (original)',shake:'Screen shake on hit',words:'POW, BAM, OOF pop-ups',aa:'Smooth edges',aaNote:'Turning it off makes the game run lighter, with slightly jagged edges. The game reloads when you close Settings.',
    // guide and project notice, laid out in src/ui/guide.ts
    guide:'Guide',guideTabs:['How to play','Controls','Settings','About'],
    guideIntro:'A virtual punching bag for a quick stress break: punch away, switch stances, put a photo on the bag, then finish it in style. There are many stances and animated finishers to choose from. Play right in your browser, with nothing to install and no sign-up.',
    guideSteps:[['Punch','Click or tap the bag and you hit that exact spot. Keys and on-screen buttons work too.'],['Fill the rage bar','Every hit extends the red bar under the three finisher buttons. Chain hits into a combo to fill it faster.'],['Unleash','When the finisher buttons light up in full color, press any of them. Press again to skip the scene.'],['Go again','After the K.O., a new bag drops in by itself.']],
    guideTips:'Tips',guideTipList:['In Spirit Weaving, burns and cuts build up on the bag until it bursts.','To play offline, open the game once, then add it to your home screen.','Your settings, photo and best combo are saved in this browser only.','Finishers contain fast flashes. If they bother you, choose Straight Punch (no scene) and turn off screen shake.'],
    guideMoves:'{0} moves',guideLeft:'Left hand',guideRight:'Right hand',guideFins:'Three finishers',guideTouch:'The button groups on each side are your left and right hands. The three picture buttons are finishers.',guideRebind:'You can change keys in Settings.',
    guideZones:'Clicking the bag',guideZone:['Middle','Sides','High','Low'],guideStances:'The three buttons at the top',guideStanceList:'Stances',guideStanceBtn:'Each stance has its own moves. Every finisher works with all of them.',guideSetBtn:'Finishers, keys, sound and the photo on the bag.',guideBtn:'Opens this panel again at any time.',
    guideSet:[[['lang'],'Vietnamese or English.'],[['sound','kit'],'Turn sound on or off and pick one of two punch sound sets.'],[['photoTitle'],'Put your own photo on the bag and drag it into place. It is never uploaded.'],[['finTitle'],'Pick button 1, 2 or 3, then choose its finisher. Preview plays it right away, no rage needed. Punch Seriously can run without text and voice.'],[['keysTitle'],'Click a key, then press the new one. Esc cancels.'],[['pads'],'Large touch buttons, or small ones with key labels. Auto picks for you.'],[['showPads','showUlt'],'Turn off for a clean screen. Keys and clicking the bag still work.'],[['shake','words'],'Hit effects. Turn them off for a calmer view.'],[['aa'],'Smooths the edges of the hands, bag and chain. Turn it off if the game stutters.']],
    aboutText:'j Punching Bag is a non-commercial project made for learning, experimentation and entertainment.',aboutBy:'Created by',aboutClaude:'AI assistant by Anthropic',aboutCode:'View the source on GitHub',aboutNote:'This is an independent personal project. It is not affiliated with, sponsored by or endorsed by any company, brand or work, including Anthropic.'
  }
};
if(!(LANG as Record<string,unknown>)[opts.lang as string])opts.lang='vi';
export const tr=<T=string>(k:string,...a:unknown[]):T=>{const v=(LANG as Record<string,Record<string,unknown>>)[opts.lang as string][k]??(LANG.vi as Record<string,unknown>)[k];return(typeof v==='string'?v.replace(/\{(\d)\}/g,(_,i)=>a[i as unknown as number] as string):v) as T};
export function applyLang(){ // điền chữ cố định, rồi vẽ lại những chỗ chữ thay đổi theo trạng thái
  document.documentElement.lang=opts.lang;document.title=tr('title');
  for(const e of document.querySelectorAll<HTMLElement>('[data-t]'))e.textContent=tr(e.dataset.t!);
  for(const e of document.querySelectorAll<HTMLElement>('[data-ta]'))e.setAttribute('aria-label',tr(e.dataset.ta!));
  for(const e of $('#langs').children as HTMLCollectionOf<HTMLElement>)e.setAttribute('aria-pressed',(e.dataset.l===opts.lang) as unknown as string);
  renderPads();renderKeys();renderFins();showBest();applyInput();syncPhoto();
}
$('#langs').append(...Object.keys(LANG).map(l=>{const b=document.createElement('button');b.dataset.l=b.lang=l;b.textContent=(LANG as Record<string,{name:string}>)[l].name;b.onclick=()=>{opts.lang=l;saveOpts();$('#toast').classList.remove('on');applyLang()};return b}));

