/* ───────── Ngôn ngữ ─────────
   Mọi chữ trong game nằm ở đây. Thêm tiếng mới: chép nguyên khối en, đổi mã và dịch, nút đổi ngôn ngữ tự nhận.
   Trong HTML: data-t="khoá" là chữ, data-ta="khoá" là nhãn cho trình đọc màn hình. Trong JS: tr('khoá', ...), {0} {1} là chỗ điền số liệu.
   Tên finisher không nằm ở đây: luôn là tiếng Anh, đặt ngay trong addFinisher */
const LANG={
  vi:{
    title:'j Punching Bag',lang:'Đổi ngôn ngữ, đang dùng tiếng Việt',close:'Đóng',
    noGl:'Trình duyệt này chưa hỗ trợ WebGL2. Mở bằng Chrome, Edge, Firefox hoặc Safari bản mới nhé.',
    bag:'Bao cát. Bấm vào bao để đấm',punches:'cú đấm',best:'Kỷ lục ×{0}',unleash:'Kết liễu',rageLow:'Đấm thêm cho đầy thanh nộ đã ({0}%)',
    pow:{straight:['BỐP!','BỤP!','CHÁT!'],hook:['BỐP!','BINH!','HỰ!'],upper:['HỰ!','BÙM!','BỐP!'],body:['BỤP!','HỰ!','BINH!']},
    // đòn đấm và phím
    hookL:'Hook trái',upL:'Uppercut trái',bodyL:'Đấm bụng trái',jab:'Jab (thẳng trái)',upR:'Uppercut phải',hookR:'Hook phải',cross:'Cross (thẳng phải)',bodyR:'Đấm bụng phải',rage:'Kết liễu',
    keysTitle:'Gán phím',resetKeys:'Về phím mặc định',keyNone:'Chưa gán',keyWait:'Bấm phím…',keyChange:'Đổi phím {0}',keyBad:'Phím này không gán được, chọn phím khác nhé',keySwap:'Đã đổi chỗ với {0}',shiftL:'Shift trái',shiftR:'Shift phải',
    // ảnh trên bao
    photoAdd:'Tải ảnh lên',photoTitle:'Ảnh trên bao',pick:'Chọn ảnh',paste:'Dán ảnh',modes:'Kiểu dán',modeFull:'Nguyên ảnh',modeCircle:'Tròn',modeWrap:'Bọc bao',size:'Cỡ',dragHint:'Kéo ngay trên bao để chỉnh vị trí.',clear:'Gỡ ảnh',drop:'Thả ảnh vào bao',
    noteTouch:'Ảnh chỉ nằm trong máy bạn, không gửi đi đâu.',noteKeys:'Hoặc kéo thả ảnh vào đây, hoặc bấm {0}V. Ảnh chỉ nằm trong máy bạn.',
    notImage:'File này không phải ảnh',badImage:'Không đọc được ảnh này, thử JPG hoặc PNG nhé',photoOk:'Lên bao rồi, đấm thôi!',photoBig:'Lên bao rồi. Ảnh nặng quá nên lần sau mở lại phải chọn lại.',
    pasteTouch:'Trình duyệt không cho dán ở đây, bấm Chọn ảnh nhé',pasteKeys:'Bấm {0}V để dán ảnh nhé',pasteNone:'Clipboard chưa có ảnh nào',dropBad:'Kéo một file ảnh vào đây nhé',
    // cài đặt
    settings:'Cài đặt',finTitle:'Finisher khi kết liễu',punchOpt:'Punch Seriously: chữ và tiếng',blazeOpt:'Blazing Cyclone: chữ và tiếng',finRandom:'Ngẫu nhiên',finTry:'Xem thử',finBusy:'Đợi bao mới xuống đã nhé',
    pads:'Nút cảm ứng',padsAuto:'Tự động',padsShow:'Hiện',padsHide:'Ẩn',sound:'Âm thanh',soundOff:'Đang tắt âm thanh, bật lại ở góc trên bên phải nhé',kitRefined:'Refined style',kitFirst:'Nhẹ (bản đầu)',shake:'Rung màn hình khi đấm',words:'Chữ BỐP, BINH, HỰ'
  },
  en:{
    title:'j Punching Bag',lang:'Change language, currently English',close:'Close',
    noGl:'This browser does not support WebGL2. Please open the game in a recent Chrome, Edge, Firefox or Safari.',
    bag:'Punching bag. Click the bag to punch it',punches:'punches',best:'Best ×{0}',unleash:'Unleash',rageLow:'Keep punching to fill the rage bar ({0}%)',
    pow:{straight:['POW!','BAP!','SMACK!'],hook:['POW!','WHAM!','OOF!'],upper:['OOF!','BOOM!','POW!'],body:['THUD!','OOF!','BAM!']},
    // punches and keys
    hookL:'Left hook',upL:'Left uppercut',bodyL:'Left body shot',jab:'Jab (left)',upR:'Right uppercut',hookR:'Right hook',cross:'Cross (right)',bodyR:'Right body shot',rage:'Unleash',
    keysTitle:'Key bindings',resetKeys:'Reset to default keys',keyNone:'Not set',keyWait:'Press a key…',keyChange:'Change key for {0}',keyBad:'That key can’t be used, pick another one',keySwap:'Swapped with {0}',shiftL:'Left Shift',shiftR:'Right Shift',
    // photo on the bag
    photoAdd:'Upload photo',photoTitle:'Photo on the bag',pick:'Choose photo',paste:'Paste photo',modes:'Photo style',modeFull:'Full photo',modeCircle:'Circle',modeWrap:'Wrap',size:'Size',dragHint:'Drag on the bag to move the photo.',clear:'Remove',drop:'Drop the photo on the bag',
    noteTouch:'Your photo stays on this device and is never uploaded.',noteKeys:'You can also drop a photo here or press {0}V. It stays on this device.',
    notImage:'That file is not an image',badImage:'Can’t read this image, try a JPG or PNG',photoOk:'It’s on the bag. Start punching!',photoBig:'It’s on the bag, but it’s too large to save. You’ll need to choose it again next time.',
    pasteTouch:'This browser blocks pasting here, use Choose photo instead',pasteKeys:'Press {0}V to paste a photo',pasteNone:'There is no image on the clipboard',dropBad:'Drop an image file here',
    // settings
    settings:'Settings',finTitle:'Finisher when you unleash',punchOpt:'Punch Seriously: text and voice',blazeOpt:'Blazing Cyclone: text and voice',finRandom:'Random',finTry:'Preview',finBusy:'Wait for the new bag to drop',
    pads:'Touch buttons',padsAuto:'Auto',padsShow:'Show',padsHide:'Hide',sound:'Sound',soundOff:'Sound is off. Turn it on at the top right.',kitRefined:'Refined style',kitFirst:'Light (original)',shake:'Screen shake on hit',words:'POW, BAM, OOF pop-ups'
  }
};
if(!LANG[opts.lang])opts.lang='vi';
const tr=(k,...a)=>{const v=LANG[opts.lang][k]??LANG.vi[k];return typeof v==='string'?v.replace(/\{(\d)\}/g,(_,i)=>a[i]):v};
function applyLang(){ // điền chữ cố định, rồi vẽ lại những chỗ chữ thay đổi theo trạng thái
  document.documentElement.lang=opts.lang;document.title=tr('title');
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=tr(e.dataset.t);
  for(const e of document.querySelectorAll('[data-ta]'))e.setAttribute('aria-label',tr(e.dataset.ta));
  for(const e of $('#btnLang').children)e.classList.toggle('on',e.dataset.l===opts.lang);
  renderKeys();showBest();applyInput();
}
$('#btnLang').append(...Object.keys(LANG).map(l=>{const s=document.createElement('span');s.dataset.l=l;s.textContent=l.toUpperCase();return s}));
$('#btnLang').onclick=()=>{const l=Object.keys(LANG);opts.lang=l[(l.indexOf(opts.lang)+1)%l.length];saveOpts();$('#toast').classList.remove('on');applyLang()};

