# Thiết kế: Nghe Nói Tiếng Trung

Đã duyệt ngày 2026-12-25. Hiện có 16 bài (160 câu), dùng giọng máy. Còn chờ: mp3 (thả vào `public/audio/` rồi chạy `npm run audio`) và người bản xứ kiểm tra câu (`npm run validate` liệt kê).

## Mục đích
Người Việt chưa biết tiếng Trung, học khoảng 45 phút mỗi ngày trên điện thoại, để đi du lịch và làm việc.
Chỉ luyện nghe và nói. Không dạy viết chữ Hán. Không chấm điểm phát âm.

## Cách làm đã chọn
- **Âm thanh:** ưu tiên mp3, không có thì dùng giọng zh-CN của máy. Bản đầu dùng giọng máy, chủ dự án cung cấp mp3 sau.
  Không bao giờ thay bằng giọng khác zh-CN.
- **Ôn tập:** thư viện `ts-fsrs` thay vì tự viết SM-2, vì đã được kiểm chứng.
- **Dữ liệu:** JSON trong `content/`, kiểm tra bằng zod và `npm run validate`.
- **Đóng gói sau này:** mọi thứ phụ thuộc thiết bị nằm trong `src/platform/`, tạo ở `src/app/services.ts`.
  Bản Capacitor chỉ thay phần đó.

## Quy ước
- Mỗi câu có 2 thẻ: nghe rồi nhớ nghĩa; thấy tiếng Việt rồi nói tiếng Trung. Thẻ được tạo khi học xong một chặng, hẹn ôn
  từ 4 giờ sáng hôm sau. Câu nào trả lời sai trong chặng thì tới hạn ngay.
- Thẻ hẹn từ một ngày trở lên thì ôn được từ 4 giờ sáng ngày đó, không phải đợi đúng giờ đã ôn lần trước.
  Số ngày giữa hai lần ôn đếm theo giờ địa phương (`ts-fsrs` vốn đếm theo UTC).
- "Bài hôm nay" là bài đầu tiên chưa xong. Không khóa bài nào.
- Tiến độ của bản cũ (đã xong học, nghe, nói) được tính là đã xong cả 3 chặng.
- Ngày học được tính khi xong một phần của bài, trả lời ít nhất một thẻ ôn, chơi hết một trò luyện tập,
  hoặc nghe liên tục đủ 10 câu.
- Pinyin ghi thanh gốc. Đường nét phía trên vẽ thanh đọc thật. Biến điệu được ghi chú riêng.
- Bản ghi âm chỉ nằm trong bộ nhớ tạm, không lưu và không gửi đi.
- `review.status` là `ok` nghĩa là người soạn chắc chắn, không có nghĩa là người bản xứ đã duyệt.

## Câu chuyện của Minh
Mỗi bài là một tập truyện. Người học là Minh, gặp Lan, người phục vụ, người bán hàng, tài xế,
quản lý Vương, lễ tân, dược sĩ, nhân viên sân bay.
Mỗi tập có 3 chặng ngắn, sau đó đóng vai Minh trong hội thoại. Trang chủ chỉ có một nút chính, dẫn tới việc kế tiếp.

- Một chặng trộn các bước: đoán nghĩa câu mới, nói theo, nghe chọn nghĩa, xếp câu, nghe thanh, nối cặp, tự nhớ rồi nói.
  Cách xếp bước nằm ở `src/core/practice/leg.ts`. Lời truyện nằm ở `content/story.json`.
- Trả lời sai thì gặp lại câu đó cuối chặng. Không trừ điểm, không bắt học lại từ đầu.
- "Không tiện nói" bỏ các bước nói trong phần còn lại của chặng.
- Chặng học dở được giữ trên máy 7 ngày (`localStorage`): tải lại trang hay tắt app thì vẫn học tiếp từ đúng bước. Trang chủ ghi còn mấy bước.
- Ôn tập: bấm nhầm mức nhớ thì có nút "Sửa lại" ở thẻ kế tiếp, hoặc ở màn kết quả nếu là thẻ cuối. Xong lượt thì hiện các câu vừa quên để nghe lại.
- Dùng máy tính thì có phím tắt: số để chọn, Enter để đi tiếp, N để nghe. Gợi ý phím chỉ hiện khi dùng chuột.
- Sao thưởng dựa trên số lần chọn sai, không phải điểm phát âm.
- Đóng vai dở cũng được giữ 7 ngày, mở lại thì có nút "Nói tiếp từ câu…".
- Hội thoại có hai cách: chọn câu trả lời, hoặc tự nói không gợi ý. Đóng xong một lần thì có thể đổi vai với người kia.
- Mục Sổ câu: gập theo chủ đề; tìm câu, gõ không dấu, sai thứ tự từ, hoặc gõ tên bài cũng được. Khi tìm thì có cả câu ghép từ khung.
  Chạm một câu thì nghe được bản chậm, và "Đưa họ xem" hiện chữ Hán thật to cho người đối diện đọc.
- Thử thách 60 giây và Bạn nói gì đây: chơi xong thì hiện các câu đã chọn sai để nghe lại.
- Hình vẽ bằng SVG trong mã, âm báo tạo bằng WebAudio, nên không cần tải thêm file và chạy được offline.

## Mục Luyện tập
- **Ôn thẻ:** mỗi lượt 20 thẻ, xen kẽ thẻ nghe và thẻ nói. Còn thẻ thì hỏi có ôn tiếp không, không bắt làm hết.
- **Bạn nói gì đây?** App kể một tình huống, người học nói rồi chọn câu khớp. Tình huống nằm ở `content/situations.json`.
  `alsoFits` ghi các câu khác cũng hợp, để không bao giờ đưa chúng ra làm đáp án sai.
- **Ghép câu mới:** lấy khung của câu đã học, thay một từ mới, người học tự nói rồi tự đánh giá. Khung nằm ở
  `content/patterns.json`, câu được ghép trong mã nên cũng luôn dùng giọng máy.
- **Nghe lén:** 16 đoạn hội thoại ngắn, không hiện chữ. Nghe cả đoạn, trả lời 2 hoặc 3 câu hỏi, rồi mới xem lời thoại.
  Nội dung nằm ở `content/overheard.json`, mỗi bài một đoạn, mở khi học hết câu của bài đó.
  Xem lời thoại xong thì có thể **Nói đuổi**: app đọc một câu, chừa một khoảng lặng dài hơn câu đó để người học nói lại, rồi tự sang câu sau. Không ghi âm, không chấm điểm.
- **Câu hay quên:** câu từng nhớ rồi quên khi ôn được đưa lên đầu Sổ câu và nghe liên tục riêng được.
- **Nghe số, giá, giờ:** số sinh ngẫu nhiên trong `src/core/practice/numbers.ts`, nên phần này luôn dùng giọng máy.
  "Nghe giá khó hơn" là giá ba chữ số, tránh những số mà cách đọc 一 không thống nhất.
- **Thử thách 60 giây**, **Nghe liên tục** (giữ màn hình sáng khi đang phát), **Luyện thanh**.

## Giữ thói quen mỗi ngày
- Thẻ "Hôm nay" có tối đa ba việc: học một chặng, ôn thẻ, chơi một trò (app chọn sẵn, đổi theo ngày).
  Chỉ hiện việc làm được. Đủ việc rồi thì gợi ý chặng kế tiếp và hai trò khác cho người còn thời gian.
- Nghỉ từ 5 ngày trở lên mà có thẻ tới hạn thì trang chủ mời ôn trước. Mốc "ngày liền" kế tiếp đếm từ chuỗi hiện tại,
  mốc đã đạt thì giữ mãi.
- Từ ngày học thứ hai, trang chủ mời thêm app vào màn hình chính (chỉ trên điện thoại, hoặc khi trình duyệt cho cài bằng nút).
  Cách cài luôn có trong Cài đặt.
- iPhone xuất file sao lưu bằng bảng chia sẻ, vì app trên màn hình chính không tải file xuống như thường được.
- Cứ 7 ngày học chưa sao lưu thì trang chủ nhắc xuất file, bấm "Để sau" thì 3 ngày học nữa nhắc lại.
- Danh sách tập gập theo từng phần, chỉ mở sẵn phần đang học. Đủ rồi thì app bảo nghỉ.
  Việc đã xong lưu ở `settings.today`, sang ngày mới thì tính lại, kể cả khi app vẫn mở từ hôm trước.
- Album: mỗi tập xong là một tấm bưu thiếp có màu. Cột mốc tính thẳng từ tiến độ, không lưu riêng.
  Vừa đạt mốc thì app báo ngay ở đầu màn hình.

## Lộ trình 16 bài
Nền tảng: Chào hỏi; Cảm ơn, xin lỗi; Số đếm, giờ giấc, giá tiền.
Du lịch: Gọi món; Mua sắm, trả giá; Hỏi đường, taxi.
Cầu nối: Giới thiệu công việc, hẹn giờ. Công việc: Báo tiến độ, hỏi lại cho rõ.
Đời sống: Khách sạn; Đau ốm, mua thuốc; Sở thích, kết bạn; Sân bay, chia tay.
Ở lại Thượng Hải: Gọi điện thoại; Thuê nhà; Đặt đồ, nhận hàng; Đến nhà bạn chơi.
