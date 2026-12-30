/* ═════════ THẾ ĐÁNH ═════════
   Mỗi thế là một khối độc lập, đăng ký bằng addStance({...}). Finisher không thuộc về thế nào, thế nào cũng dùng được hết.
     id, name     tên lưu trong máy và tên hiện trên nút
     kinds        các đòn của thế, xem bên dưới. Tên đòn không được trùng với thế khác
     moves        ô bấm nào ra đòn nào và chữ trên nút: {jab:['straight','Jab'], ...}
     aim(ang,y)   bấm thẳng vào bao thì ra đòn nào, trả về {kind, ang}
     lead         chuỗi đòn dồn trước khi vào finisher
     idle(h,t)    tư thế tay lúc nghỉ                draw(o,h,ball)   vẽ một tay
   Mỗi đòn trong kinds:
     glyph        nét vẽ trên nút
     out, back    thời gian vung ra và rút về (giây)    V  tốc độ tay, quyết định lực    tone  độ cao của tiếng
     ang, y       điểm chạm trên bao
     contact(s)   hướng tay lúc chạm {f: hướng tới, u: mu bàn tay}, s là -1 tay trái, 1 tay phải
     path(s,a,b,power)  hai điểm uốn của đường tay từ a tới b */
const KINDS={},STANCES={};let stance=null;
const addStance=s=>{STANCES[s.id]=s;Object.assign(KINDS,s.kinds);stance??=s};
