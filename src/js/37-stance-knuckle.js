/* ───── Bare Knuckle: nắm đấm trần, không găng. Đòn, đường tay, lực, tiếng và ô bấm lấy nguyên của Boxing; tay và thế thủ lấy của Spirit Weaving, chỉ nắm lại ───── */
let knMesh=null;
const knFist=()=>knMesh||(knMesh=makeHand([[84,106,98],[84,106,98],[85,106,98],[86,106,98]],[[.082,-.016,-.055],[.116,-.100,.046],[.004,-.146,.086]],0,[.12,.1,.1,.12],true,null,true)); // bốn ngón cuộn kín vào lòng bàn tay, ngón cái khoá ngang bên ngoài
setTimeout(knFist,1800); // dựng lúc rảnh, sau các thế tay của Spirit Weaving, để lần đầu đổi thế không khựng
addStance({...STANCES.boxing,id:'knuckle',name:'Bare Knuckle',icon:'M5 12V7.5a1.75 1.75 0 0 1 3.5 0V11M8.5 7.5V6a1.75 1.75 0 0 1 3.5 0v5M12 6a1.75 1.75 0 0 1 3.5 0v5M15.5 7.5a1.75 1.75 0 0 1 3.5 0V13c0 2.4-.9 4-2.5 5.2v2.3M9.5 14.5H12a1.75 1.75 0 0 0 0-3.5H7a2 2 0 0 0-2 2v1c0 2 .9 3.4 2.5 4.4v2.1',
  idle:(h,t)=>STANCES.weaving.idle(h,t), // gọi lúc chạy, vì file này đứng trước Spirit Weaving để hiện thứ hai trong bảng chọn
  fist(o,h,at){drawHand(o,knFist(),wvFist(h,at),5)},
  draw(o,h,ball){ // lúc thủ cổ tay gập như Spirit Weaving, ra đòn thì cổ tay thẳng
    wvArm(o,h,ball,add(h.pose.pos,mul(h.pose.f,.13*gloveScale(h.pose.pos[2]))),wvSign(h)==='fist'?1:0);this.fist(o,h);wvSmear(o,h,this);
  }
});
