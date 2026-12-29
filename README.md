# j Punching Bag

Mở `index.html` bằng Chrome, Edge, Firefox hoặc Safari là chơi, không cần mạng, không cần cài gì. Cả game nằm trong đúng một file này.

## Phím mặc định

| Đòn | Tay trái | Tay phải |
|---|---|---|
| Đấm thẳng | `F` (Jab) | `J` (Cross) |
| Hook | `D` | `K` |
| Uppercut | `R` | `U` |
| Đấm bụng | `V` | `N` |

`Space`: bung hết sức, dùng được khi thanh nộ đầy, kết thúc bằng một finisher rồi K.O làm bao nổ tung và có bao mới thả xuống. Bấm `Space` lần nữa để bỏ qua cảnh diễn. Đổi phím ở nút Cài đặt góc trên bên phải.
Bấm chuột hoặc chạm thẳng vào bao thì đấm đúng chỗ đó. Trên điện thoại có sẵn nút cảm ứng.

## Finisher

Chọn trong Cài đặt, bấm **Xem thử** để xem ngay mà không cần đầy thanh nộ:

- **Punch Seriously**: ánh mắt anime cắt ngang rồi nắm đấm lao vào màn hình. Đòn này có thêm tuỳ chọn chữ và câu nói 「お前はもう死んでいる」 (tắt thì nhanh hơn, hoặc đổi bằng file tiếng của bạn).
- **Hyperblast**: hai tay gom năng lượng bên hông rồi chưởng thẳng vào bao, có tiếng hô khớp với chữ.
- **Godspeed Barrage**: hàng chục nắm đấm trút xuống, có đếm số cú.
- **Hollow Purple**: hai tay trần nâng cầu xanh 蒼 và cầu đỏ 赫, cuộn vào nhau thành cầu tím 茈, rồi búng ngón tay phóng đi. Có câu hô tiếng Nhật, giọng dựng bằng máy.
- **Blazing Cyclone**: thu người lấy đà, găng phải bốc cháy rồi móc ngược, cuốn bao bay lên giữa lốc lửa xoáy và nổ tung trên đỉnh. Có câu hô 「火龍昇天拳」 (Karyū shōten-ken), chữ cuối ngân dài và dâng lực, giọng dựng bằng máy. Tắt được giọng hô trong Cài đặt, chữ vẫn hiện.
- **Straight Punch**: không có cảnh diễn.
- **Ngẫu nhiên**: mỗi lần một trong năm đòn có cảnh diễn, không lặp đòn vừa ra.

Tên finisher luôn là tiếng Anh, dù đang chọn ngôn ngữ nào.

Muốn thêm đòn mới: trong `index.html`, tìm mục `FINISHER`, viết thêm một khối `addFinisher({...})` theo mẫu và thêm ảnh vào `FIN_IMG`.

## Ngôn ngữ

Bấm nút **VI EN** ở góc trên bên phải để đổi giữa tiếng Việt (mặc định) và tiếng Anh, game nhớ lựa chọn cho lần sau.

Muốn thêm tiếng khác: trong `index.html`, tìm mục `Ngôn ngữ`, chép khối `en` trong `LANG`, đổi mã và dịch lại. Nút đổi ngôn ngữ tự có thêm tiếng đó.

## Âm thanh
Trong Cài đặt có hai bộ âm thanh: Refined style (mặc định), hoặc nhẹ như bản đầu.

## Ảnh trên bao

Bấm **Tải ảnh lên**, kéo thả file vào trang, hoặc copy ảnh rồi `⌘V` / `Ctrl+V`. Ảnh lưu ngay trong trình duyệt, không gửi đi đâu.

## Chơi trên điện thoại

Mở https://saidan00.github.io/j-punching-bag/ là chơi. Muốn mất mạng vẫn chơi được thì mở một lần rồi chọn "Thêm vào màn hình chính" (nhờ `sw.js`).

## File

- `index.html`: toàn bộ game (WebGL2, âm thanh tổng hợp bằng Web Audio, không dùng thư viện)
- `sw.js`, `manifest.webmanifest`, `icon-*.png`: chỉ dùng khi cài lên điện thoại
- `icon.svg`: bản gốc của logo. Đổi logo thì xuất lại ba cỡ PNG và tăng số `?v=` trong `manifest.webmanifest` và `index.html`, để máy đã cài nhận icon mới

## Nguồn âm thanh

Bộ "Refined style" trộn từ ba tiếng đấm trên Pixabay, dùng theo [Pixabay Content License](https://pixabay.com/service/license-summary/): [Punch](https://pixabay.com/sound-effects/punch-416719/) của soraatwod, [Hard Punch SFX](https://pixabay.com/sound-effects/film-special-effects-hard-punch-sfx-515251/) của DRAGON-STUDIO, [Power Punch](https://pixabay.com/sound-effects/film-special-effects-power-punch-192118/) của Universfield. Bộ nhẹ do game tự tổng hợp.

Tiếng nhúng trong `index.html` được nén ADPCM và game tự giải nén (hàm `unpack`), không nhờ bộ giải mã AAC/MP3 của trình duyệt, vì có máy chạy Edge thiếu bộ giải mã AAC.
