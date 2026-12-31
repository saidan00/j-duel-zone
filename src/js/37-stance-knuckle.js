/* ───── Bare Knuckle: nắm đấm trần, không găng. Đòn, đường tay, lực, tiếng và ô bấm lấy nguyên của Boxing; tay và thế thủ lấy của Spirit Weaving, chỉ nắm lại ───── */
addStance({...STANCES.boxing,id:'knuckle',name:'Bare Knuckle',icon:'M5 12V7.5a1.75 1.75 0 0 1 3.5 0V11M8.5 7.5V6a1.75 1.75 0 0 1 3.5 0v5M12 6a1.75 1.75 0 0 1 3.5 0v5M15.5 7.5a1.75 1.75 0 0 1 3.5 0V13c0 2.4-.9 4-2.5 5.2v2.3M9.5 14.5H12a1.75 1.75 0 0 0 0-3.5H7a2 2 0 0 0-2 2v1c0 2 .9 3.4 2.5 4.4v2.1',
  idle:(h,t)=>STANCES.weaving.idle(h,t), // gọi lúc chạy, vì file này đứng trước Spirit Weaving để hiện thứ hai trong bảng chọn
  fist(o,h,at){drawHand(o,bareFist(),wvFist(h,at),5)},
  arm:(o,h)=>wvReach(o,h),
  draw(o,h,ball){ // lúc thủ cổ tay gập như Spirit Weaving, ra đòn thì cổ tay thẳng
    wvArm(o,h,wvFist(h),wvSign(h)==='fist'?1:0);this.fist(o,h);wvSmear(o,h,this);
  }
});
