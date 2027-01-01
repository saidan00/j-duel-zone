# Kế hoạch phát triển: chế độ boss và refactor

Lập ngày 01/01/2027, dựa trên nhánh `thu/parry` (`8de4c87`). Tài liệu này nói **làm gì, theo thứ tự nào, xong là thế nào**. Việc chia nhỏ để làm và đánh dấu nằm ở [DEVELOPMENT_TASKS.md](DEVELOPMENT_TASKS.md). Cách viết từng finisher và stance vẫn nằm ở [AI_IMPLEMENTATION_GUIDE.md](AI_IMPLEMENTATION_GUIDE.md).

## 1. Những điều đã chốt

| Mục | Quyết định |
|---|---|
| Lối chơi | 1 đấu 1, góc nhìn thứ nhất. Mục tiêu số một là độ hype khi đánh, khi parry, khi ra finisher |
| Chế độ | Menu chính chọn **Đấu boss** hoặc **Luyện tập**. Luyện tập là bao cát hiện nay, giữ nguyên, chỉ đổi cách bấm theo bộ nút mới |
| Tiến trình | Mở khoá dần: thắng boss này mới mở boss sau. Boss đã thắng thì đánh lại tự do và có chấm hạng |
| Vũ khí | Gọi là **stance**, không dùng từ "vũ khí". Mang 2 stance vào trận, một nút để đổi qua lại |
| Khắc chế loại đòn | Nhanh → Nặng → Thủ → Nhanh (mũi tên là "thắng") |
| Né | Có nút né riêng. Một số đòn của boss không đỡ và không parry được, chỉ né được, để spam parry không thắng nổi |
| Nút đánh | Bỏ cặp nút tay trái, tay phải. Mỗi kiểu đòn một nút, hai tay tự luân phiên |
| Tay cầm | Hỗ trợ tay cầm trong cả trận đấu lẫn menu |
| Khắc chế hệ | Thuỷ → Hoả → Phong → Lôi → Thổ → Thuỷ. **Thổ chưa có ở bản đầu**, thêm sau. Ít hệ, dễ nhớ; thay hoặc thêm hệ chỉ sửa một bảng |
| Gắn hệ | Stance không có hệ sẵn, người chơi gắn hệ trước trận. Riêng Spirit Weaving có hệ theo từng phép, đổi lại đòn yếu hơn |
| Finisher | Cả 11 finisher dùng được với mọi stance. Trong trận boss chỉ dùng để kết liễu |
| Công nghệ | Web, bộ vẽ WebGL2 tự viết, TypeScript + Vite. Không React Native, không Three.js |
| Thứ tự | Refactor trước, thêm nội dung sau. Tạm ngưng `main` trong lúc refactor |
| Bản đầu | 3 boss, 3 stance (Boxing, Spirit Weaving, Kiếm), phát hành trên web. Đóng gói app để sau |

## 2. Thiết kế bản đầu

### Các màn hình

```
Màn mở đầu ─┬─ Đấu boss ── Bản đồ boss ── Chuẩn bị ── Hướng dẫn có hình ── Trận đấu ── Kết quả ─┐
            │                  ▲                                              │ tạm dừng        │
            │                  └──────────────────────────────────────────────┴─────────────────┘
            ├─ Luyện tập (bao cát như hiện nay)
            └─ Hướng dẫn, Cài đặt
```

- **Màn mở đầu:** cảnh 3D sống phía sau, mở được ngay trong lúc phần còn lại tải tiếp.
- **Bản đồ boss:** mỗi boss hiện tên, hệ, hạng cao nhất và phần thưởng. Boss chưa mở chỉ hiện bóng đen.
- **Chuẩn bị:** chọn 2 stance, gắn hệ cho từng cái, chọn 3 finisher. Hiện rõ boss hệ gì và sợ hệ gì. Game nhớ lựa chọn lần trước nên đánh lại chỉ cần một lần bấm.
- **Hướng dẫn có hình:** tự hiện trước lần đầu đánh mỗi boss, xem phần "Hướng dẫn trước trận".
- **Trận đấu:** thêm nút tạm dừng và nút đổi stance (phím `Q` như hiện nay).
- **Kết quả:** hạng S, A, B, C theo tỉ lệ parry, máu còn lại và thời gian; nhận thưởng; đánh lại hoặc đi tiếp.

### Khắc chế loại đòn

Người chơi và boss theo cùng một luật, nên học một lần là hiểu cả hai phía.

| Tình huống | Kết quả |
|---|---|
| Mình đánh **nhanh** lúc boss lấy đà đòn **nặng** | Ngắt đòn của nó |
| Mình đánh **nặng** lúc boss đang **thủ** | Phá thủ, thanh thế tăng mạnh |
| Mình đánh **nhanh** lúc boss đang **thủ** | Bị bật ra, boss phản đòn |
| Mình **thủ** trước đòn **nhanh** | Gần như không mất gì |
| Mình **thủ** trước đòn **nặng** | Tốn nhiều thể lực, dễ bị phá thủ |
| Mình **parry** | Thắng cả đòn nhanh lẫn đòn nặng nếu đúng lúc, nhưng không parry được đòn **vồ** |
| Mình **né** | Đáp án duy nhất cho đòn **vồ**. Né được đòn khác nhưng không lấy được thế của boss |

**Màu chớp báo:** đòn nhanh loé **xanh dương**, đòn nặng loé **đỏ**, và nắm đấm hay vũ khí của boss nung cùng màu từ lúc lấy đà. Đòn vồ loé **vàng** kèm dấu chấm than. Ba màu này dành riêng cho loại đòn ở mọi boss. Hệ chỉ được thể hiện bằng màu thân, sân đấu, tia lửa lúc trúng và biểu tượng, không bao giờ bằng màu chớp, để Thuỷ và Hoả khỏi lẫn với nhanh và nặng. Đòn nặng còn loé to hơn và tiếng báo trầm hơn, nên không phân biệt được màu vẫn đọc được.

Parry đứng ngoài vòng khắc chế vì nó là khoảnh khắc hype nhất: phần thưởng cho canh giờ phải luôn lớn hơn phần thưởng cho chọn đúng nút.

### Né và đòn vồ

Mục đích là mỗi chớp báo có một đáp án đúng, không nút nào bấm bừa mà sống được.

| Boss ra đòn | Đáp án tốt nhất | Nếu cứ parry | Nếu cứ né |
|---|---|---|---|
| Nhanh, xanh dương | Parry | Thắng | Thoát, nhưng chuỗi đòn thì dính cú kế tiếp |
| Nặng, đỏ | Parry, hoặc ngắt bằng đòn nhanh | Thắng | Thoát, không được gì thêm |
| Vồ, vàng | Né | Dính đòn và vỡ thế đỡ | Thắng |

- **Đòn vồ:** dang rộng hai tay rồi chụp, dáng khác hẳn hai loại kia. Báo trước lâu hơn (khoảng 0,4 giây thay vì 0,27) vì người chơi phải đổi nút.
- **Màn hình xám tối nhẹ:** từ lúc boss dang tay, cảnh mất bớt màu và tối đi một chút, riêng chớp vàng và hai nắm đấm nung vàng giữ nguyên màu nên nổi bật hẳn lên. Né được thì màu bật trở lại ngay, né đẹp thì bật mạnh hơn; dính đòn thì màu về từ từ. Chỉ đòn vồ mới làm xám, để thấy xám là biết phải né. Mức xám vừa phải, vẫn nhìn rõ boss và thanh máu. Làm ngay trong shader của nền, boss và tay, không thêm lượt vẽ phủ cả màn hình, để máy yếu không chậm đi.
- **Né:** người lách sang bên, né được đòn trong khoảng 0,3 giây đầu. Đúng sát lúc chạm là **né đẹp**: quay chậm và boss hụt đà, hở sườn lâu hơn bình thường.
- **Giá của né:** tốn ít thể lực, và khoảng 0,15 giây cuối động tác chưa đỡ được. Vì vậy né cú đầu của một chuỗi nhanh sẽ dính cú sau.
- **Đỡ và parry hỏng trước đòn vồ** thì hiện một dòng chữ ngắn "Không đỡ được, phải né!", để người chơi biết mình sai nút chứ không phải sai nhịp. Giải thích đầy đủ nằm ở hướng dẫn trước trận.
- **Dạy dần:** boss 1 chỉ vồ sau khi người chơi đã parry được vài lần. Giai đoạn 2 mới ghép đòn vồ sau đấm nhanh. Boss 3 dùng đòn nhử giữa ba màu.

### Hướng dẫn trước trận

Mọi luật cần biết được dạy bằng thẻ có hình minh hoạ **trước khi vào trận**, không dồn chữ vào lúc đang đánh. Mỗi thẻ một hình, một câu chính, một câu phụ.

| Trước | Thẻ | Hình minh hoạ | Nội dung |
|---|---|---|---|
| Boss 1 | Ba màu chớp | Ba hình boss lấy đà cạnh nhau: xanh, đỏ, vàng | Xanh là nhanh, đỏ là nặng: parry. Vàng là vồ: né |
| Boss 1 | Canh parry | Boss đấm, chớp loé, vạch thời gian chỉ đúng lúc bấm, tia lửa bắn ra | Bấm đỡ ngay lúc chạm. Giữ thì đỡ được nhưng tốn thể lực |
| Boss 1 | Đòn vồ | Cảnh xám đi, boss dang tay nung vàng; một bên đỡ bị dính, một bên né thoát | Đỡ và parry đều hỏng, chỉ né được. Thấy màn hình xám là né |
| Boss 1 | Giá của né | Chuỗi hai cú nhanh: né cú đầu rồi dính cú sau, bên cạnh là parry cả hai | Né tốn thể lực, cuối động tác chưa đỡ được ngay. Gặp chuỗi đòn thì parry |
| Boss 1 | Phá thế và kết liễu | Thanh thế đầy, giáp nứt, rồi finisher | Parry làm đầy thanh thế. Boss cạn máu thì tung finisher |
| Boss 2 | Phá thủ | Đấm nhanh bị bật ra, đòn nặng làm vỡ thế thủ | Nhanh thắng nặng, nặng thắng thủ, thủ thắng nhanh |
| Boss 3 | Đòn nhử, đổi hệ | Boss đổi chớp giữa chừng; thân boss đổi màu hệ, tay đổi stance | Nhìn màu chớp cuối cùng. Boss đổi hệ thì đổi stance |

- **Hình lấy từ chính game:** mỗi thẻ là một đoạn vài giây lặp lại, diễn bằng đúng boss, đòn và hiệu ứng thật, chạy chậm lại và dừng ở khoảnh khắc quan trọng. Nhờ vậy không thêm tệp ảnh, và sửa đòn thì hình tự đúng theo. Ai bật giảm chuyển động thì thấy hình tĩnh ở khoảnh khắc đó.
- **Nút hiện đúng thiết bị** đang cầm: phím, nút tay cầm hoặc nút cảm ứng, kể cả khi đã đổi phím.
- **Lúc nào hiện:** tự hiện ở lần đầu đánh mỗi boss, lật từng thẻ, có nút bỏ qua. Đánh lại thì không hiện nữa.
- **Xem lại:** nút ở màn chuẩn bị và lúc tạm dừng, và một mục trong bảng Hướng dẫn gom đủ mọi thẻ đã mở.
- **Thêm boss là thêm thẻ:** mỗi boss tự khai thẻ của mình trong dữ liệu, gồm đoạn diễn và hai câu chữ tiếng Việt, tiếng Anh.

### Điều khiển

Mỗi stance có **bốn kiểu đòn, bốn nút**. Bấm liên tiếp thì hai tay tự luân phiên: trái, phải, trái. Nếu tay đến lượt đang bận thì tay kia ra đòn; nghỉ khoảng một giây thì lượt quay về tay trái. Stance Kiếm dùng cùng luật: nhát sau chém từ phía ngược lại.

| Việc | Bàn phím | Tay cầm (Xbox / PlayStation) | Điện thoại |
|---|---|---|---|
| Đấm thẳng, Hook, Uppercut, Đấm bụng | `J` `K` `I` `L` | X Y B A / □ △ ○ ✕ | Bốn nút bên ngón cái phải |
| Đỡ, parry | `S`, chuột phải | LB / L1 | Nút to bên ngón cái trái |
| Né | `A` | RB / R1 | Cạnh nút đỡ |
| Đổi stance | `Q` | LT / L2 | Nút nhỏ phía trên nút đỡ |
| Ba finisher | `Space` `G` `H` | Giữ RT / R2 rồi bấm X, Y, B / □, △, ○ | Ba ảnh, trong trận boss chỉ hiện lúc kết liễu |
| Tạm dừng | `Esc` | Start / Options | Góc trên |

- **Bàn phím:** tay trái phòng thủ, tay phải tấn công. Mọi phím vẫn đổi được trong Cài đặt.
- **Điện thoại:** tám ô đòn còn bốn nên đủ chỗ cho nút đỡ, né và đổi stance ở cả màn dọc lẫn ngang, nút to hơn hiện nay.
- **Bấm thẳng vào bao hoặc boss** vẫn ra đòn đúng chỗ đó: bấm giữa thì luân phiên, bấm hai bên thì dùng tay bên đó.
- **Tay cầm:** cắm vào là nhận, nút hiển thị trên màn hình tự đổi theo loại tay cầm vừa bấm, rung theo bậc hype, tắt rung được, gán lại nút được, và đi hết menu không cần chuột. Trình duyệt chỉ cho đọc tay cầm theo từng khung hình chứ không báo lúc bấm, nên cửa sổ parry trên tay cầm được bù nửa khung hình.
- **Mọi thiết bị đi qua một lớp chung:** phím, chuột, chạm và tay cầm đều đổi thành cùng một danh sách hành động. Luật đấu không biết người chơi đang cầm gì, nên thêm thiết bị sau này không đụng tới trận đấu.
- **Phím cũ của người chơi:** ai đã tự đổi phím thì phím của tay trái thành phím của kiểu đòn đó, phím tay phải được bỏ.

### Khắc chế hệ

Đúng hệ thì sát thương và thanh thế nhân 1,5; bị khắc thì nhân 0,7; còn lại giữ nguyên. Hệ số nhỏ vậy để chọn sai hệ vẫn thắng được nếu parry giỏi. Trúng đúng hệ phải thấy ngay: tia lửa đổi màu, chữ và tiếng riêng.

Khi chưa có Thổ, vòng còn hở hai chỗ: **Thuỷ chưa bị hệ nào khắc**, và **Lôi chưa khắc được hệ nào**. Vì vậy bản đầu không có boss hệ Thuỷ, và không nối tạm Lôi với Thuỷ để sau này người chơi khỏi phải học lại.

**Giữ cho đơn giản.** Cả hệ thống chỉ có một luật: mỗi hệ thắng đúng một hệ và thua đúng một hệ, tức hệ đứng kế nó trong vòng. Không có bảng chéo, không có hai hệ cùng lúc, không có ngoại lệ. Số hệ dừng ở năm, tối đa là sáu.

**Dễ thay, dễ thêm.** Toàn bộ nằm trong một tệp `combat/elements.ts`:

```ts
/** Thứ tự chính là luật: mỗi hệ thắng hệ đứng ngay sau, hệ cuối thắng hệ đầu. */
export const RING = [
  { id: 'water',     ready: true,  color: '#2f9bff', icon: '…', sound: '…', spark: '…' },
  { id: 'fire',      ready: true,  /* … */ },
  { id: 'wind',      ready: true,  /* … */ },
  { id: 'lightning', ready: true,  /* … */ },
  { id: 'earth',     ready: false, /* … */ },   // giữ sẵn chỗ, chưa hiện trong game
];
export const POWER = { strong: 1.5, weak: 0.7, neutral: 1 };
```

| Muốn | Chỉ cần |
|---|---|
| Đổi hệ nào thắng hệ nào | Đổi thứ tự dòng |
| Thêm hệ | Thêm một dòng vào đúng chỗ trong vòng |
| Mở hệ đã giữ chỗ | Đổi `ready` thành `true` |
| Thay một hệ bằng hệ khác | Sửa dòng đó, giữ `id` để bản lưu của người chơi không hỏng |
| Đổi độ mạnh của khắc chế | Sửa `POWER` |

Để được vậy, mã phải theo ba quy tắc:

1. Ngoài tệp này, không chỗ nào viết kiểu "nếu là hệ Hoả thì…". Mã chỉ hỏi `matchup(a, b)` và lấy màu, tiếng, tia lửa từ bảng.
2. Màn chuẩn bị, biểu tượng, hướng dẫn và gợi ý "boss sợ hệ gì" tự sinh từ bảng.
3. Boss, phép của Spirit Weaving và phần thưởng chỉ ghi `id` của hệ.

Bài kiểm tra tự động báo lỗi nếu sau khi sửa bảng có boss mà người chơi chưa thể có hệ khắc nó, hoặc có phần thưởng trỏ tới hệ chưa mở.

### Ba stance

| Stance | Vai trò | Nhanh | Nặng | Đỡ |
|---|---|---|---|---|
| Boxing | Cân bằng, dễ nhất | Jab, Cross, Body | Hook, Uppercut | Giơ găng, cửa sổ parry rộng nhất |
| Spirit Weaving | Nhiều hệ, sát thương thấp hơn khoảng 25% | Wind, Water | Fire, Wire | Kết ấn dựng khiên |
| Kiếm (mới) | Sát thương và thanh thế cao, khó hơn | Chém ngang, chém chéo, đâm | Bổ dọc, chém tụ lực | Gạt bằng lưỡi kiếm, cửa sổ parry hẹp nhưng thưởng lớn |

Bare Knuckle trở thành kiểu dáng của Boxing vì đòn giống hệt nhau. Ở chế độ luyện tập nó vẫn chọn được như cũ.

### Ba boss

| | Võ sĩ giáp gỗ | Hộ vệ lôi giáp | Kiếm khách lửa |
|---|---|---|---|
| Hệ, sợ hệ | Phong, sợ **Hoả** | Lôi, sợ **Phong** | Hoả, sợ **Thuỷ**. Giai đoạn 2 sang Lôi, sợ **Phong** |
| Dạy người chơi | Nhìn chớp báo, parry | Đọc thế thủ, dùng đòn nặng để phá | Đổi stance giữa trận, chuỗi đòn nhanh, đòn nhử |
| Dáng | Đã có | To, chậm, khiên lớn | Mảnh, nhanh, kiếm dài |
| Giai đoạn 2 | Nhanh hơn, thêm thế thủ | Khiên vỡ, đánh hai tay | Đổi hệ, đổi màu sân và nhạc |
| Thưởng khi thắng | Stance Spirit Weaving, hệ Phong | Stance Kiếm, hệ Thuỷ | Hệ Lôi (để dành cho boss hệ Thổ sau này), độ khó cao hơn |

Người chơi bắt đầu với Boxing và hệ Hoả. Chuỗi này luôn có lời giải: Hoả khắc boss 1; Phong nhận từ boss 1 khắc boss 2; Thuỷ nhận từ boss 2 khắc giai đoạn đầu của boss 3, rồi Phong khắc giai đoạn sau, nên boss cuối khuyến khích dùng cả hai stance.

## 3. Refactor

### Vì sao phải làm trước boss thứ hai

- Khoảng 50 tệp nằm chung một không gian tên, chạy theo thứ tự tên tệp. Trùng tên hoặc sai thứ tự chỉ lộ ra lúc chạy.
- 12 tệp finisher đụng thẳng vào `game` khoảng 190 lần; 8 trong số đó đụng vào `bag` khoảng 100 lần.
- Bản parry đã phải chen vào các tệp dùng chung khoảng 30 chỗ kiểu `if(duel.on)`. Mỗi boss thêm kiểu đó thì không kiểm soát nổi.

### Cấu trúc đích

```
src/
  core/        toán, thời gian, ngẫu nhiên có hạt giống, sự kiện, ngôn ngữ, lưu trữ
  engine/      webgl, âm thanh, máy quay, hiệu ứng, input, tải và dựng sẵn ở luồng phụ
  combat/      luật thuần: loại đòn, hệ, parry, thanh thế, thể lực, hype. Không vẽ, không phát tiếng
  target/      thứ đang đứng trước mặt: bao cát hoặc boss, chung một giao diện
  bosses/      mỗi boss một thư mục
  stances/     mỗi stance một thư mục
  finishers/   mỗi finisher một thư mục
  scenes/      mở đầu, bản đồ, chuẩn bị, trận đấu, kết quả, luyện tập
  ui/          thanh máu, nút, bảng cài đặt, hướng dẫn
```

Quy tắc phụ thuộc: `combat` không biết tới `engine`; `finishers` và `stances` chỉ biết `target`, không biết đó là bao hay boss.

### Hai giao diện quan trọng nhất

```ts
/** Thứ người chơi đang đánh. Bao cát và mọi boss đều theo giao diện này. */
interface Target {
  pose: Pose;                                  // vị trí, hướng; đòn nhắm theo đây, chỉ đọc
  surface(angle: number, y: number): Vec3;     // điểm trên bề mặt để tay chạm vào
  react(e: HitResolved): void;                 // nhận sự kiện trúng đòn, tự chọn phản ứng
  hold(by: string): Hold;                      // finisher mượn quyền đặt vị trí: nhấc, hất, kéo
  draw(frame: Frame): void;
}

/** Một boss chủ yếu là dữ liệu; chỉ thân hình và chiêu đặc biệt mới cần viết mã. */
interface BossDef {
  id: BossId; name: Text; element: Element; hp: number;
  body: BodyDef;                               // các khối, khớp, màu, tư thế
  attacks: Record<string, AttackDef>;          // loại đòn, lấy đà, chớp báo, sát thương, đường đi
  phases: PhaseDef[];                          // ngưỡng máu, hệ, tốc độ, tập chuỗi đòn, nhạc
  reward: Reward;
  lessons: Lesson[];                           // thẻ hướng dẫn trước trận: đoạn diễn và chữ
}
```

### Tách đòn và mục tiêu bằng sự kiện

Hiện nay finisher tự đẩy bao, tự gọi bao vỡ, tự đếm điểm, tự phát tiếng. Vì vậy thêm một boss là phải sửa từng finisher. Sau refactor, **đòn chỉ nói "tui vừa đánh gì", mục tiêu tự quyết phản ứng thế nào**.

```
Đòn / Finisher ──Hit──▶ Luật đấu ──HitResolved──▶ hàng đợi sự kiện ─┬─▶ Mục tiêu: lùi, nứt, cháy, vỡ
  (dữ liệu)           (trúng? đỡ? parry?                            ├─▶ Hình: tia lửa, vết trên thân
                       khắc chế? sát thương?)                       ├─▶ Tiếng, rung
                                                                    ├─▶ Máy quay, quay chậm
                                                                    └─▶ Điểm, combo, hype, thanh máu
```

```ts
/** Đòn phát ra: chỉ mô tả cú đánh, không biết mục tiêu là bao hay boss. */
interface Hit {
  move: string; by: 'player' | 'boss';
  type: 'fast' | 'heavy' | 'grab'; element?: Element;
  at: Vec3; dir: Vec3; power: number;
  effect: 'blunt' | 'slash' | 'pierce' | 'burn' | 'freeze' | 'shock' | 'crush';
  final?: boolean;                             // cú chốt của finisher
}
/** Luật đấu trả lời. Mọi hệ thống chỉ nghe cái này. */
interface HitResolved extends Hit {
  result: 'hit' | 'blocked' | 'parried' | 'dodged' | 'countered';
  damage: number; posture: number; kill: boolean;
}
```

Sáu quy tắc, theo cách các game hành động thường làm:

1. **Đòn là dữ liệu cộng dòng thời gian.** Mỗi đòn khai các mốc (ra tay, trúng, chốt), tới mốc thì phát sự kiện.
2. **Luật chỉ ở một chỗ.** Trúng hay hụt, sát thương, khắc chế đều tính trong `combat/`. Đòn và mục tiêu không tự tính.
3. **Phản ứng chọn theo nhãn, không theo tên đòn.** Mục tiêu có bảng `effect` → phản ứng và một phản ứng mặc định. Thêm đòn mới không phải sửa boss, thêm boss mới không phải sửa đòn. Cần cảnh riêng cho một cặp đòn và boss thì khai thêm một dòng đè lên.
4. **Finisher mượn quyền điều khiển.** Nhấc, hất hay kéo mục tiêu là chuyển động liên tục, sự kiện không đủ. Finisher xin `hold()`, đặt vị trí qua đó, và quyền tự trả lại khi đòn xong hay bị huỷ.
5. **Sự kiện xử lý ngay trong khung hình đó, theo thứ tự cố định.** Cú đấm không được trễ một khung, và chạy lại thì ra y hệt để kiểm tra được. Chỉ dùng cho việc xảy ra một lần; thứ thay đổi liên tục như vị trí thì đọc thẳng.
6. **Dựng đối tượng bằng ghép phần.** Boss gồm thân, bộ đòn, bảng phản ứng, hệ, ghép lại chứ không kế thừa nhiều tầng. Không dùng hẳn kiến trúc ECS: game chỉ có 1vs1, ECS hợp với hàng trăm vật thể và ở đây chỉ thêm rườm rà.

### Các bước

Làm trên nhánh `refactor`, tách từ `thu/parry`. Sau mỗi bước game vẫn chạy đủ và được commit riêng.

| Bước | Việc | Xong khi |
|---|---|---|
| **R0. Lưới an toàn** | Cài Node.js. Đưa bộ kiểm tra đang nằm ở thư mục tạm vào `tests/`: chạy đủ 11 finisher, chạy trận đấu bằng robot, chụp hình ở mốc cố định với hạt giống cố định, đo thời gian khung hình | Một lệnh cho ra bộ ảnh và số đo gốc để so về sau |
| **R1. Vite, chưa đổi mã** | Vite ghép tệp đúng như `build.mjs`; có máy chủ thử tự nạp lại | Game giống hệt, ảnh trùng bộ gốc |
| **R2. Tách mô-đun** | Viết công cụ tự tìm tên dùng chung rồi sinh `import`/`export`; đổi đuôi `.ts`, kiểu để lỏng. Biến bị gán từ tệp khác thì gom vào đối tượng | Không còn biến toàn cục, trình kiểm kiểu không báo thiếu tên |
| **R3. Luồng phụ** | Mã dựng hình và tiếng hiện được cắt ra từ chữ trong mã nguồn bằng dấu `//@dung`. Đổi thành mô-đun thật mà luồng phụ tự `import`. Kho lưu dùng số phiên bản cho từng món | Lần mở thứ hai vẫn nhanh như hiện nay; sửa một món chỉ dựng lại món đó |
| **R4. Tách đòn và mục tiêu** | Hàng đợi sự kiện có kiểu; đòn phát `Hit`, luật trả `HitResolved`; bao cát và võ sĩ giáp gỗ cùng theo `Target` và tự phản ứng; tiếng, hình, máy quay, điểm chuyển sang nghe sự kiện | Finisher và stance không còn đụng tới `bag`, `duel`, điểm hay thanh máu; thêm một mục tiêu giả mà không sửa đòn nào; 11 finisher chạy với cả bao và boss; hình y như cũ |
| **R5. Luật đấu và màn hình** | Tách luật ra `combat/` có bài kiểm tra riêng; làm bộ chuyển màn; gom tuỳ chọn và tiến trình lưu có số phiên bản | Đổi qua lại hai chế độ nhiều lần không rò trạng thái; cài đặt cũ của người chơi còn nguyên |
| **R6. Khoá kiểu, tải theo nhu cầu, tài liệu** | Bật kiểm kiểu chặt cho `core`, `combat`, `target`, `bosses`. Mỗi finisher, stance, boss là một gói tải riêng. Viết lại tài liệu cho AI | Lần mở đầu tải ít hơn hiện nay (đang là 2,1 MB trong một tệp); tài liệu có mẫu thêm boss |

R2 và R4 là hai bước nặng và rủi ro nhất. Các finisher **không viết lại**, chỉ đổi cách gọi; hình và nhịp phải y nguyên.

### Phát hành sau khi có Vite

Hiện trang công khai lấy thẳng `index.html` trong `main`. Khi có nhiều gói, nên để GitHub Actions tự build rồi đăng. Việc này cần **chủ kho mã đổi một mục trong phần Pages**. Nếu chưa đổi được thì vẫn commit bản build như hiện nay. `sw.js` cũng phải sửa để chơi được khi mất mạng với nhiều tệp.

## 4. Nội dung, sau refactor

| Bước | Việc | Cần trước | Xong khi |
|---|---|---|---|
| **N0. Nút và tay cầm** | Bốn nút đòn với hai tay luân phiên, lớp hành động chung, tay cầm, xếp lại nút trên điện thoại, chuyển phím cũ sang, sửa bảng phím và hướng dẫn | R5 | Chế độ luyện tập chơi trọn bằng bàn phím, tay cầm và chạm; đòn, lực và tiếng vẫn như cũ |
| **N1. Menu** | Màn mở đầu, bản đồ, kết quả, tạm dừng, lưu tiến trình, fully usable with a game controller: stick or D-pad moves between items, one button selects, one goes back | N0 | Đi trọn vòng với boss 1, tắt mở lại vẫn nhớ |
| **N2. Loại đòn và né** | Gán Nhanh, Nặng cho mọi đòn; boss 1 biết thủ và vồ; nút né, né đẹp; hiệu ứng ngắt đòn, phá thủ, bị bật; màn hướng dẫn có hình và năm thẻ của boss 1 | N0 | Robot chơi đúng đáp án thắng nhanh hơn rõ robot đấm bừa; robot chỉ spam parry và robot chỉ spam né đều thua |
| **N3. Hệ, đổi stance** | Màn chuẩn bị, gắn hệ, nút đổi stance trong trận, màu và tiếng của từng hệ | N1, N2 | Đổi stance mượt giữa trận, kể cả trên điện thoại. Thử đổi thứ tự và thêm một hệ giả vào bảng: game chạy đúng mà không sửa tệp mã nào khác |
| **N4. Stance Kiếm** | Kiếm cầm tay, đường chém, gạt, tiếng; cất kiếm khi finisher cần tay trần | N2 | Đủ bốn kiểu đòn cho hai phía, 11 finisher chạy từ stance này |
| **N5. Boss 2** | Thẻ hướng dẫn phá thủ, khung thân dùng chung tách từ boss 1, khiên, thế thủ, sân và nhạc riêng | N2 | Thắng được bằng đòn nặng, rất khó nếu chỉ đấm nhanh |
| **N6. Boss 3** | Thẻ hướng dẫn đổi hệ, đòn nhử, chuỗi nhanh, đổi hệ giữa trận | N3, N5 | Trận cuối buộc dùng cả hai stance |
| **N7. Hoàn thiện** | Cân độ khó, chấm hạng, thử máy thật, Firefox, Safari, tải trên mạng chậm | Tất cả | Đạt danh sách ở mục 5, gộp vào `main` |

**Làm song song được:** N1 với N2 (sau N0); sau đó N4 với N5. Mỗi việc nằm trong thư mục riêng nên ít đụng nhau.

**Mốc nên chơi thử rồi mới đi tiếp:**
1. Sau R6: game phải y như cũ.
2. Sau N2: khắc chế loại đòn có vui không. Nếu không thì sửa luật trước khi làm thêm boss.
3. Sau N5: hai boss có khác nhau thật không.
4. Sau N7: trước khi phát hành.

### Sau bản đầu

Theo thứ tự gợi ý: hệ Thổ cùng một boss hệ Thổ (sợ Lôi) và một boss hệ Thuỷ (sợ Thổ) để khép kín vòng năm hệ, đóng gói Android bằng Capacitor, bản PC bằng Electron, stance thứ tư (búa hoặc thương), thử thách hằng ngày. Bản đầu không làm chơi mạng, cửa hàng hay cây kỹ năng.

## 5. Tiêu chuẩn cho mọi bước

- **Tốc độ:** trung bình không quá 12 ms, 5% khung chậm nhất không quá 20 ms trên card AMD tích hợp. Trận đấu hiện trung bình 4,2 ms, nên mỗi boss còn nhiều chỗ cho hiệu ứng.
- **Không khựng lúc quan trọng:** mọi shader của trận được vẽ mồi trước khi trận bắt đầu. Bản thử từng khựng 0,4 giây ở cú parry đầu tiên vì thiếu bước này.
- **Parry nhìn là hiểu:** mọi đòn có chớp báo và tiếng báo, kể cả khi tắt tiếng hoặc bật giảm chuyển động.
- **Chế độ luyện tập không đổi:** ảnh chụp và số đo so với bộ gốc ở R0.
- **Điện thoại:** đủ nút ở màn dọc và ngang, không che chớp báo của boss.

## 6. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Finisher lệch hình hoặc nhịp mà không ai để ý | Bộ ảnh và số đo gốc ở R0, so sau từng bước |
| Kho lưu hỏng khi đổi cách đánh phiên bản, người chơi phải dựng lại hết | R3 làm riêng, đo lần mở thứ nhất và thứ hai trước khi đi tiếp |
| `main` có thay đổi trong lúc refactor | Tạm ngưng `main`. Lỗi gấp thì sửa nhỏ ở `main` rồi đưa sang nhánh `refactor` |
| Hai lớp khắc chế làm người mới rối | Boss 1 chỉ dạy parry, boss 2 dạy loại đòn, boss 3 mới cần cả hệ. Màn chuẩn bị nói thẳng nên dùng hệ nào |
| Điện thoại quá nhiều nút | Tám ô đòn còn bốn, finisher chỉ hiện lúc kết liễu, chừa chỗ cho Đỡ, Né và Đổi stance |
| Người chơi cũ quen cặp nút trái, phải | Giữ nguyên lực và nhịp đòn, báo một lần về bộ nút mới, phím tự gán được chuyển sang |
| Ba loại chớp báo làm rối | Mỗi loại khác cả màu, dáng lấy đà lẫn tiếng, và mở ra lần lượt chứ không cùng lúc |

## 7. Tui tự chọn, bạn sửa nếu không ưng

1. Tên, hệ, dáng và phần thưởng của boss 2 và 3.
2. Wire của Spirit Weaving tính là hệ **Lôi**, vì ba phép kia đã là gió, nước, lửa. Ở bản đầu phép này chưa khắc hệ nào, nên bù bằng khả năng kéo boss mất thế.
3. Người chơi bắt đầu với Boxing và hệ Hoả, hai stance kia là phần thưởng. Chế độ luyện tập vẫn mở hết từ đầu.
4. Hệ số khắc chế hệ 1,5 và 0,7, và trần sáu hệ.
5. Finisher không dính tới hệ, chọn theo sở thích.
6. Bare Knuckle thành kiểu dáng của Boxing trong chế độ boss.
7. Cách xếp phím và nút tay cầm ở phần Điều khiển.
8. Tên "đòn vồ" và màu vàng cho đòn không parry được.
