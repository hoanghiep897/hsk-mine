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

- iPhone: Safari, nút Chia sẻ, "Thêm vào MH chính".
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
1. Đặt file vào `public/audio/`, ví dụ `public/audio/l01/xin-chao.mp3`.
2. Trong `content/`, sửa `audio` của câu đó:

```json
"audio": { "normal": "audio/l01/xin-chao.mp3", "slow": null }
```

3. Chạy `npm run validate`. Thiếu file thì script báo lỗi.

Không có bản `slow` thì app phát bản thường ở tốc độ 0,7. Không có `normal` thì app dùng giọng máy.

## Thêm bài
Tạo file mới trong `content/lessons/`, theo mẫu `01-chao-hoi.json`. `id` của bài phải có trong `content/stages.json`.
Schema nằm ở `src/core/content/schema.ts`.
