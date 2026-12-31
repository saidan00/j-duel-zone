/* ───────── Ngôn ngữ ─────────
   Mọi chữ trong game nằm ở đây. Thêm tiếng mới: chép nguyên khối en, đổi mã, name và dịch, chỗ chọn ngôn ngữ trong Cài đặt tự nhận.
   Trong HTML: data-t="khoá" là chữ, data-ta="khoá" là nhãn cho trình đọc màn hình. Trong JS: tr('khoá', ...), {0} {1} là chỗ điền số liệu.
   Tên finisher không nằm ở đây: luôn là tiếng Anh, đặt ngay trong addFinisher */
const LANG={
  vi:{
    title:'j Punching Bag',name:'Tiếng Việt',lang:'Ngôn ngữ',close:'Đóng',
    noGl:'Trình duyệt này chưa hỗ trợ WebGL2. Mở bằng Chrome, Edge, Firefox hoặc Safari bản mới nhé.',
    bag:'Bao cát. Bấm vào bao để đấm',punches:'cú đấm',best:'Kỷ lục ×{0}',rageLow:'Đấm thêm cho đầy thanh nộ đã ({0}%)',
    pow:{straight:['BỐP!','BỤP!','CHÁT!'],hook:['BỐP!','BINH!','HỰ!'],upper:['HỰ!','BÙM!','BỐP!'],body:['BỤP!','HỰ!','BINH!'],wind:['VÙ!','XOẸT!','PHẬP!'],water:['ÀO!','TOÉ!','XOÀ!'],fire:['BÙNG!','ẦM!','PHỪNG!'],wire:['PHỰT!','GIẬT!','TÁCH!']},
    // đòn đấm và phím
    hookL:'Hook trái',upL:'Uppercut trái',bodyL:'Đấm bụng trái',jab:'Jab (thẳng trái)',upR:'Uppercut phải',hookR:'Hook phải',cross:'Cross (thẳng phải)',bodyR:'Đấm bụng phải',rage:'Kết liễu 1',rage2:'Kết liễu 2',rage3:'Kết liễu 3',stance:'Đổi thế đánh',handL:'{0} trái',handR:'{0} phải',
    keysTitle:'Gán phím',resetKeys:'Về phím mặc định',keyNone:'Chưa gán',keyWait:'Bấm phím…',keyChange:'Đổi phím {0}',keyBad:'Phím này không gán được, chọn phím khác nhé',keySwap:'Đã đổi chỗ với {0}',shiftL:'Shift trái',shiftR:'Shift phải',
    // thế đánh
    stances:'Chọn thế đánh',stanceNow:'Thế đánh: {0}',stanceBusy:'Đợi finisher xong đã nhé',stanceAbout:{boxing:'Đeo găng, bốn kiểu đấm',knuckle:'Nắm đấm trần, đòn như Boxing',weaving:'Tay trần kết ấn: gió, nước, lửa, tơ'},
    // ảnh trên bao
    photoAdd:'Tải ảnh lên',photoEdit:'Chỉnh ảnh',photoTitle:'Ảnh trên bao cát',pick:'Chọn ảnh',paste:'Dán ảnh',modes:'Kiểu dán',modeFull:'Nguyên ảnh',modeCircle:'Tròn',modeWrap:'Bọc bao',size:'Cỡ',dragHint:'Kéo ngay trên bao để chỉnh vị trí.',clear:'Gỡ ảnh',drop:'Thả ảnh vào bao',
    noteTouch:'Ảnh chỉ nằm trong máy bạn, không gửi đi đâu.',noteKeys:'Hoặc kéo thả ảnh vào đây, hoặc bấm {0}V. Ảnh chỉ nằm trong máy bạn.',
    notImage:'File này không phải ảnh',badImage:'Không đọc được ảnh này, thử JPG hoặc PNG nhé',photoOk:'Lên bao rồi, đấm thôi!',photoBig:'Lên bao rồi. Ảnh nặng quá nên lần sau mở lại phải chọn lại.',
    pasteTouch:'Trình duyệt không cho dán ở đây, bấm Chọn ảnh nhé',pasteKeys:'Bấm {0}V để dán ảnh nhé',pasteNone:'Clipboard chưa có ảnh nào',dropBad:'Kéo một file ảnh vào đây nhé',
    // cài đặt
    settings:'Cài đặt',finTitle:'Finisher khi kết liễu',finHint:'Chọn nút, rồi chọn finisher cho nút đó.',finSlots:'Ba nút kết liễu',punchOpt:'Punch Seriously: chữ và tiếng',blazeOpt:'Blazing Cyclone: chữ và tiếng',finRandom:'Ngẫu nhiên',finTry:'Xem thử',finBusy:'Đợi bao mới xuống đã nhé',
    pads:'Kiểu nút',padsAuto:'Tự động',padsShow:'Cảm ứng',padsHide:'Bàn phím',showPads:'Hiện nút đánh',showUlt:'Hiện nút finisher',ultTouch:'Khi tắt: đầy nộ thì giữ ngón tay trên bao để ra ngẫu nhiên một trong ba finisher.',ultKeys:'Khi tắt: đầy nộ thì bấm phím {0}.',ultNone:'Khi tắt: cần gán phím kết liễu mới ra được finisher.',sound:'Âm thanh',kit:'Bộ âm thanh',kitRefined:'Refined style',kitFirst:'Nhẹ (bản đầu)',shake:'Rung màn hình khi đấm',words:'Chữ BỐP, BINH, HỰ'
  },
  en:{
    title:'j Punching Bag',name:'English',lang:'Language',close:'Close',
    noGl:'This browser does not support WebGL2. Please open the game in a recent Chrome, Edge, Firefox or Safari.',
    bag:'Punching bag. Click the bag to punch it',punches:'punches',best:'Best ×{0}',rageLow:'Keep punching to fill the rage bar ({0}%)',
    pow:{straight:['POW!','BAP!','SMACK!'],hook:['POW!','WHAM!','OOF!'],upper:['OOF!','BOOM!','POW!'],body:['THUD!','OOF!','BAM!'],wind:['WHOOSH!','SLASH!','ZIP!'],water:['SPLASH!','SWOOSH!','CRASH!'],fire:['BOOM!','FWOOM!','BLAZE!'],wire:['SNAP!','YANK!','TWANG!']},
    // punches and keys
    hookL:'Left hook',upL:'Left uppercut',bodyL:'Left body shot',jab:'Jab (left)',upR:'Right uppercut',hookR:'Right hook',cross:'Cross (right)',bodyR:'Right body shot',rage:'Unleash 1',rage2:'Unleash 2',rage3:'Unleash 3',stance:'Switch stance',handL:'Left {0}',handR:'Right {0}',
    keysTitle:'Key bindings',resetKeys:'Reset to default keys',keyNone:'Not set',keyWait:'Press a key…',keyChange:'Change key for {0}',keyBad:'That key can’t be used, pick another one',keySwap:'Swapped with {0}',shiftL:'Left Shift',shiftR:'Right Shift',
    // stances
    stances:'Choose a stance',stanceNow:'Stance: {0}',stanceBusy:'Wait for the finisher to end',stanceAbout:{boxing:'Gloves on, four kinds of punches',knuckle:'Bare fists, same punches as Boxing',weaving:'Bare-hand seals: wind, water, fire, wire'},
    // photo on the bag
    photoAdd:'Upload photo',photoEdit:'Edit photo',photoTitle:'Photo on the bag',pick:'Choose photo',paste:'Paste photo',modes:'Photo style',modeFull:'Full photo',modeCircle:'Circle',modeWrap:'Wrap',size:'Size',dragHint:'Drag on the bag to move the photo.',clear:'Remove',drop:'Drop the photo on the bag',
    noteTouch:'Your photo stays on this device and is never uploaded.',noteKeys:'You can also drop a photo here or press {0}V. It stays on this device.',
    notImage:'That file is not an image',badImage:'Can’t read this image, try a JPG or PNG',photoOk:'It’s on the bag. Start punching!',photoBig:'It’s on the bag, but it’s too large to save. You’ll need to choose it again next time.',
    pasteTouch:'This browser blocks pasting here, use Choose photo instead',pasteKeys:'Press {0}V to paste a photo',pasteNone:'There is no image on the clipboard',dropBad:'Drop an image file here',
    // settings
    settings:'Settings',finTitle:'Finisher when you unleash',finHint:'Pick a button, then choose its finisher.',finSlots:'The three unleash buttons',punchOpt:'Punch Seriously: text and voice',blazeOpt:'Blazing Cyclone: text and voice',finRandom:'Random',finTry:'Preview',finBusy:'Wait for the new bag to drop',
    pads:'Button style',padsAuto:'Auto',padsShow:'Touch',padsHide:'Keyboard',showPads:'Show attack buttons',showUlt:'Show finisher buttons',ultTouch:'When off: once rage is full, hold the bag to unleash one of your three finishers at random.',ultKeys:'When off: once rage is full, press {0}.',ultNone:'When off: you need an unleash key to use a finisher.',sound:'Sound',kit:'Sound set',kitRefined:'Refined style',kitFirst:'Light (original)',shake:'Screen shake on hit',words:'POW, BAM, OOF pop-ups'
  }
};
if(!LANG[opts.lang])opts.lang='vi';
const tr=(k,...a)=>{const v=LANG[opts.lang][k]??LANG.vi[k];return typeof v==='string'?v.replace(/\{(\d)\}/g,(_,i)=>a[i]):v};
function applyLang(){ // điền chữ cố định, rồi vẽ lại những chỗ chữ thay đổi theo trạng thái
  document.documentElement.lang=opts.lang;document.title=tr('title');
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=tr(e.dataset.t);
  for(const e of document.querySelectorAll('[data-ta]'))e.setAttribute('aria-label',tr(e.dataset.ta));
  for(const e of $('#langs').children)e.setAttribute('aria-pressed',e.dataset.l===opts.lang);
  renderPads();renderKeys();renderFins();showBest();applyInput();syncPhoto();
}
$('#langs').append(...Object.keys(LANG).map(l=>{const b=document.createElement('button');b.dataset.l=b.lang=l;b.textContent=LANG[l].name;b.onclick=()=>{opts.lang=l;saveOpts();$('#toast').classList.remove('on');applyLang()};return b}));

