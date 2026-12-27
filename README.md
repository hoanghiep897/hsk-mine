# Nghe Nói Tiếng Trung

Web app luyện nghe và nói tiếng Trung cho người Việt mới bắt đầu. Thiết kế nằm ở [docs/thiet-ke.md](docs/thiet-ke.md).

## Chạy trên máy tính
Cần Node 22 trở lên.

```bash
npm install
```

```bash
npm run dev
```

Mở http://localhost:5173. Micro dùng được trên `localhost` mà không cần HTTPS.

## Mở trên điện thoại qua HTTPS
Trình duyệt trên điện thoại chỉ cho dùng micro khi địa chỉ là `https://`.
Mở bằng địa chỉ dạng `http://192.168.x.x` thì nghe được nhưng không ghi âm được.

### Cách 1: đường hầm tạm (nhanh, để thử)
Cần `cloudflared` (`brew install cloudflared`). Mở hai cửa sổ Terminal.

Cửa sổ 1, build và chạy app ở cổng 4173:

```bash
npm run phone
```

Cửa sổ 2, tạo địa chỉ HTTPS:

```bash
cloudflared tunnel --url http://localhost:4173
```

Mở địa chỉ `https://....trycloudflare.com` được in ra trên điện thoại, bằng Safari (iPhone) hoặc Chrome (Android).

- Ai có địa chỉ này cũng mở được app cho tới khi bạn tắt lệnh bằng Ctrl+C.
- Mỗi lần chạy có một địa chỉ mới. Tiến độ gắn với địa chỉ, nên hãy xuất file sao lưu trước khi tắt nếu muốn giữ.

### Cách 2: địa chỉ cố định (để học hằng ngày)
Chạy `npm run build` rồi đưa thư mục `dist` lên một dịch vụ web tĩnh có HTTPS, ví dụ Cloudflare Pages hoặc Netlify.
Sau đó thêm app vào màn hình chính:

- Cần iOS 16.4 trở lên, hoặc Chrome bản mới trên Android.
- iPhone: Safari, nút Chia sẻ, "Thêm vào MH chính". Nên cài trước khi học, vì app không tự thấy tiến độ trong Safari.
- Android: Chrome, menu ba chấm, "Thêm vào màn hình chính".

Phần nội dung chạy offline sau lần mở đầu tiên. Phần "Thử xem máy có nghe ra không" thường cần mạng.

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `npm test` | Test thuật toán ôn tập, dữ liệu, âm thanh, micro, lưu trữ và các luồng học |
| `npm run test:coverage` | Như trên, kèm độ phủ |
| `npm run validate` | Kiểm tra `content/`, liệt kê câu cần người bản xứ xem |
| `npm run build` | Kiểm tra dữ liệu, kiểu TypeScript, rồi build |

## Thêm giọng đọc

Cách dễ nhất là thu bằng trang thu âm trên máy tính. Trang hiện từng câu, thu xong tự lưu đúng tên vào `public/audio/`:

```bash
npm run thu-am
```

Mở http://localhost:5180 bằng Chrome hoặc Safari bản mới. Thu xong thì làm tiếp bước 3 ở dưới. Trang này chỉ chạy trên máy bạn, không nằm trong app.

Nếu đã có sẵn file thu ở nơi khác:

1. Thu theo [bảng thu âm](docs/danh-sach-thu-am-va-kiem-tra.xlsx), đặt tên đúng như cột "Tên file". Trang "Kiểm tra" và "Câu ghép" trong cùng file dành cho người bản xứ soát trước.
2. Chép vào `public/audio/`, giữ nguyên thư mục con, ví dụ `public/audio/l01/xin-chao.mp3`. File `.m4a` cũng được.
3. Chạy lệnh sau. Lệnh tự gắn file vào mọi câu dùng nó, báo file sai tên và số file còn thiếu. Thu tới đâu chạy tới đó được.

```bash
npm run audio
```

Muốn có bản chậm riêng thì đặt thêm file có đuôi `-cham`, ví dụ `xin-chao-cham.mp3`.
Danh sách tên file nằm ở `content/recordings.json`. Không có bản chậm thì app phát bản thường ở tốc độ 0,7. Câu chưa có file thì app dùng giọng máy.

## Thêm bài
1. Tạo file mới trong `content/lessons/`, theo mẫu `01-chao-hoi.json`. `id` của bài phải có trong `content/stages.json`.
2. Thêm một tập tương ứng vào `content/story.json`: chia các câu của bài thành 3 chặng, viết lời mở và lời kết.
3. Nên thêm vài tình huống cho các câu mới vào `content/situations.json`. Trong `alsoFits`, ghi mọi câu khác cũng hợp tình huống đó.
4. Thêm một đoạn nghe cho bài vào `content/overheard.json`. Muốn có thêm câu để ghép thì thêm khung vào `content/patterns.json`.
5. Thêm một tin nhắn thoại hoặc loa thông báo vào `content/messages.json`, và vài lượt hỏi đáp vào `content/replies.json`. Trong `wrong`, chỉ ghi câu không thể là câu trả lời.
6. Muốn có thêm chuyện rẽ nhánh cho mục Tự xoay xở thì thêm vào `content/missions.json`, chỉ dùng mã câu đã có. Cuộc gọi tới thì thêm vào `content/calls.json`, cũng vậy.
7. Thêm tên file thu âm của các câu mới vào `content/recordings.json`.
8. Chạy `npm run validate`. Script báo lỗi nếu có câu chưa nằm trong chặng nào.

Schema nằm ở `src/core/content/schema.ts`.
