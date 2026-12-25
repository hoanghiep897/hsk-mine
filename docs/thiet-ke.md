# Thiết kế: Nghe Nói Tiếng Trung

Đã duyệt ngày 2026-12-25. Hiện có đủ 8 bài, dùng giọng máy. Còn chờ: mp3 và người bản xứ kiểm tra câu (`npm run validate` liệt kê).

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
- Mỗi câu có 2 thẻ: nghe rồi nhớ nghĩa; thấy tiếng Việt rồi nói tiếng Trung. Thẻ được tạo khi học xong phần "Học câu mới".
- "Bài hôm nay" là bài đầu tiên chưa xong. Không khóa bài nào.
- Ngày học được tính khi xong một phần của bài hoặc trả lời ít nhất một thẻ ôn.
- Pinyin ghi thanh gốc. Đường nét phía trên vẽ thanh đọc thật. Biến điệu được ghi chú riêng.
- Bản ghi âm chỉ nằm trong bộ nhớ tạm, không lưu và không gửi đi.
- `review.status` là `ok` nghĩa là người soạn chắc chắn, không có nghĩa là người bản xứ đã duyệt.

## Lộ trình 8 bài
Nền tảng: Chào hỏi; Cảm ơn, xin lỗi; Số đếm, giờ giấc, giá tiền.
Du lịch: Gọi món; Mua sắm, trả giá; Hỏi đường, taxi.
Cầu nối: Giới thiệu công việc, hẹn giờ. Công việc: Báo tiến độ, hỏi lại cho rõ.
