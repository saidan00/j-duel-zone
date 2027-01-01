# Danh sách việc

Chia nhỏ từ [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Lý do và thiết kế nằm ở kế hoạch, tệp này chỉ để làm theo và đánh dấu. Làm từ trên xuống; việc có ghi *cần* thì phải đợi việc đó xong. Mỗi bước lớn kết thúc bằng một dòng **Chốt**: chưa đạt thì chưa sang bước sau.

## Đã xong

- [x] Bản thử parry: đối thủ, đỡ, parry, thanh thế, năm bậc hype, kết liễu bằng finisher
- [x] Chớp báo xanh dương cho đòn nhanh, đỏ cho đòn nặng

## Phần 1. Refactor

### R0. Lưới an toàn
- [x] R0.1 Cài Node.js LTS, tạo nhánh `refactor` từ `thu/parry`
- [x] R0.2 Đưa bộ kiểm tra từ thư mục tạm vào `tests/`, chạy bằng một lệnh
- [x] R0.3 Cố định ngẫu nhiên và đồng hồ khi kiểm tra, để hai lần chạy ra cùng một hình
- [x] R0.4 Bộ gốc: 11 finisher, 3 stance, trận đấu, màn ngang và dọc. Không lưu ảnh mà chạy thẳng bản gốc ở commit `2ad4e69` cạnh bản mới
- [x] R0.5 Số đo gốc (máy bạn, Chrome): vào game lần đầu 2,7 giây, lần hai 0,8 giây, trang 2,1 MB. Đo lại bằng `tests/load.mjs`. Thời gian khung hình: chưa đo lại, số cũ trên card AMD là trung bình 4,2 ms lúc đấu
- [x] **Chốt:** chạy hai lần liên tiếp, ảnh trùng nhau

### R1. Vite
- [x] R1.1 Tạo `package.json`, `tsconfig.json`, cấu hình Vite
- [x] R1.2 Ghép tệp và nhúng dữ liệu `@b64` đúng như `build.mjs`
- [x] R1.3 Máy chủ thử tự nạp lại khi sửa mã
- [ ] **Chốt:** ảnh trùng bộ gốc

### R2. Tách mô-đun
- [x] R2.1 Viết công cụ liệt kê tên dùng chung và tệp nào dùng tên nào
- [x] R2.2 Gom các biến bị gán từ tệp khác vào đối tượng
- [x] R2.3 Gỡ các chỗ hai tệp cần lẫn nhau lúc nạp
- [x] R2.4 Sinh `import`/`export`, đổi đuôi `.ts`, xếp vào cấu trúc thư mục mới
- [ ] **Chốt:** không còn biến toàn cục, không thiếu tên, ảnh trùng bộ gốc

### R3. Luồng phụ
- [x] R3.1 Đổi các khối `//@dung` thành mô-đun mà luồng phụ tự nạp
- [x] R3.2 Kho lưu theo số phiên bản từng món, tự dọn món cũ
- [x] R3.3 Giữ đường dự phòng khi trình duyệt không cho chạy luồng phụ
- [x] **Chốt:** lần mở thứ hai không chậm hơn số đo gốc

### R4. Tách đòn và mục tiêu
- [x] R4.1 Kiểu `Hit`, `HitResolved` và hàng đợi sự kiện, kèm bài kiểm tra thứ tự
- [x] R4.2 Giao diện `Target`, bảng phản ứng theo nhãn; bao cát theo trước
- [x] R4.3 Đòn thường của ba stance phát `Hit` thay vì tự đẩy bao
- [x] R4.4 Tiếng, hình, máy quay, điểm, combo chuyển sang nghe `HitResolved`
- [x] R4.5 `hold()`: mượn quyền đặt vị trí, tự trả khi đòn xong hay bị huỷ
- [x] R4.6 Chuyển từng finisher sang `Hit` và `hold()`, mỗi đòn một commit
- [x] R4.7 Võ sĩ giáp gỗ theo `Target`, có bảng phản ứng riêng
- [x] R4.8 Mục tiêu giả trong bộ kiểm tra: mọi đòn đánh được mà không sửa đòn nào
- [x] **Chốt:** finisher và stance không còn đụng tới `bag` hay `duel`; 11 finisher chạy với cả bao và boss; hình trùng bộ gốc

### R5. Luật đấu và chuyển màn
- [x] R5.1 Tách luật ra `combat/`, không dính tới vẽ và tiếng, kèm bài kiểm tra
- [x] R5.2 Bộ chuyển màn: vào, ra, dọn sạch trạng thái
- [x] R5.3 Bản lưu có số phiên bản, tự chuyển cài đặt cũ sang
- [x] **Chốt:** đổi qua lại hai chế độ 20 lần không rò trạng thái

### R6. Khoá kiểu, tải theo nhu cầu, tài liệu
- [x] R6.1 Bật kiểm kiểu chặt cho `core`, `combat`, `target`, `bosses`
- [x] R6.2 Tách mỗi finisher, stance, boss thành gói tải riêng
- [x] R6.3 Sửa `sw.js` để chơi được khi mất mạng với nhiều tệp
- [ ] R6.4 New publishing: `.github/workflows/pages.yml` runs and deploys. Still open: the old branch-based deploy also runs and can overwrite it (**owner: Settings → Pages → Source: GitHub Actions**)
- [x] R6.6 Sửa `tools/bake-forest.js` (công cụ dựng ảnh rừng)
- [x] R6.5 Viết lại `AI_IMPLEMENTATION_GUIDE.md` và `README.md`
- [ ] R6.7 Convert the remaining Vietnamese comments, docs, tool and test output to English (rule in `CLAUDE.md`). Do all `*.bake.ts` comments in one release: they change the hash, so players rebuild their kept items once
- [x] **Chốt, bạn chơi thử:** game y như cũ, lần mở đầu tải ít hơn 2,1 MB

## Phần 2. Nội dung

### N0. Nút và tay cầm
- [ ] N0.1 Lớp hành động chung cho phím, chuột, chạm, tay cầm
- [ ] N0.2 Bốn nút đòn, hai tay luân phiên
- [ ] N0.3 Xếp lại nút trên điện thoại, màn dọc và ngang
- [ ] N0.4 Tay cầm: nhận máy, rung, gán nút, bù nhịp parry
- [ ] N0.5 Chuyển phím cũ của người chơi, sửa bảng phím và hướng dẫn
- [ ] **Chốt:** luyện tập chơi trọn bằng phím, chạm và tay cầm thật

### N1. Menu *(cần N0)*
- [ ] N1.1 Màn mở đầu và chọn chế độ
- [ ] N1.2 Bản đồ boss, khoá và mở khoá
- [ ] N1.3 Màn kết quả, chấm hạng, nhận thưởng
- [ ] N1.4 Tạm dừng, lưu tiến trình, đi menu bằng tay cầm
- [ ] **Chốt:** đi trọn một vòng, tắt mở lại vẫn nhớ

### N2. Loại đòn và né *(cần N0)*
- [ ] N2.1 Gán Nhanh, Nặng cho mọi đòn của người chơi
- [ ] N2.2 Ngắt đòn nặng bằng đòn nhanh
- [ ] N2.3 Boss biết thủ: phá thủ, bị bật và phản đòn
- [ ] N2.4 Nút né, né đẹp, giá của né
- [ ] N2.5 Đòn vồ: dáng, chớp vàng, tiếng, màn hình xám nhẹ
- [ ] N2.6 Màn hướng dẫn có hình, năm thẻ của boss 1, xem lại được
- [ ] N2.7 Robot kiểm tra: spam parry thua, spam né thua, chơi đúng thì thắng
- [ ] **Chốt, bạn chơi thử:** khắc chế và né có vui không. Chưa vui thì sửa luật trước

### N3. Hệ và đổi stance *(cần N1, N2)*
- [x] N3.1 Bảng hệ một tệp, kèm bài kiểm tra (`src/combat/elements.ts`, chưa nối vào trận)
- [ ] N3.2 Màn chuẩn bị: 2 stance, gắn hệ, 3 finisher, gợi ý boss sợ gì
- [ ] N3.3 Nút đổi stance trong trận
- [ ] N3.4 Tia lửa, chữ, tiếng cho bốn hệ
- [ ] N3.5 Hệ theo từng phép cho Spirit Weaving
- [ ] **Chốt:** đổi thứ tự hoặc thêm một hệ giả mà chỉ sửa bảng

### N4. Stance Kiếm *(cần N2, làm song song với N5)*
- [ ] N4.1 Mẫu kiếm, tay cầm kiếm, thế nghỉ
- [ ] N4.2 Bốn kiểu đòn cho hai phía, đường chém, tiếng
- [ ] N4.3 Gạt bằng lưỡi kiếm
- [ ] N4.4 Cất kiếm khi finisher cần tay trần
- [ ] **Chốt:** 11 finisher chạy từ stance này

### N5. Boss 2, Hộ vệ lôi giáp *(cần N2)*
- [ ] N5.1 Tách khung thân dùng chung từ boss 1
- [ ] N5.2 Thân, khiên, bộ đòn
- [ ] N5.3 Giai đoạn 2, sân đấu, nhạc
- [ ] N5.4 Thẻ hướng dẫn phá thủ
- [ ] **Chốt, bạn chơi thử:** hai boss có khác nhau thật không

### N6. Boss 3, Kiếm khách lửa *(cần N3, N5)*
- [ ] N6.1 Thân, kiếm, bộ đòn nhanh
- [ ] N6.2 Đòn nhử giữa ba màu chớp
- [ ] N6.3 Giai đoạn 2 đổi hệ, sân đấu, nhạc
- [ ] N6.4 Thẻ hướng dẫn đòn nhử, đổi hệ
- [ ] **Chốt:** trận cuối buộc dùng cả hai stance

### N7. Hoàn thiện *(cần tất cả)*
- [ ] N7.1 Cân độ khó ba boss, mốc chấm hạng
- [ ] N7.2 Thử máy thật: Android, iPhone, Firefox, Safari, tay cầm
- [ ] N7.3 Đo tốc độ trên card AMD, tải trên mạng chậm
- [ ] N7.4 Cập nhật tài liệu, gộp vào `main`
- [ ] **Chốt, bạn chơi thử:** đồng ý phát hành

## Để sau bản đầu

- [ ] Hệ Thổ, boss hệ Thổ, boss hệ Thuỷ
- [ ] Bản Android, bản PC
- [ ] Stance thứ tư, thử thách hằng ngày

## Cần bạn

| Việc | Lúc nào |
|---|---|
| Cho phép cài Node.js | Trước R0.1 |
| Duyệt mục 7 của kế hoạch: tên boss, phần thưởng, cách xếp phím | Trước N0 |
| Nhờ chủ kho mã đổi phần Pages | Trước R6.4 |
| Chơi thử ở bốn mốc | Sau R6, N2, N5, N7 |
| Điện thoại và tay cầm thật để thử | N0, N7 |
