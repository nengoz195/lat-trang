# Lật Trang

Đọc ảnh truyện TuThienBao trên điện thoại bằng cách cuộn dọc. Trang tự chia ảnh ngang thành hai nửa, giữ ảnh dọc và lưu vị trí theo ảnh gốc trên trình duyệt.

## Đưa lên GitHub và Cloudflare Workers

1. Giải nén rồi tạo một repository GitHub. Nên chọn Private vì thư mục public/tap1 chứa 81 ảnh truyện. Chỉ chia sẻ nội dung khi bạn có quyền.
2. Chọn **Add file → Upload files**. Kéo toàn bộ nội dung đã giải nén vào, gồm cả thư mục src và public. Bấm **Commit changes**. File package.json và wrangler.jsonc phải ở ngay thư mục gốc.
3. Trong Cloudflare Workers & Pages, tạo Worker từ GitHub rồi chọn repository vừa tạo.
4. Đặt tên Worker là `lat-trang`. Nếu dùng tên khác, sửa trường name trong wrangler.jsonc cho trùng.
5. Đặt Build command là `npm run build`, Deploy command là `npx wrangler deploy`. Chọn thư mục gốc và Node.js 22.16 hoặc mới hơn. Không cần API key trong mã nguồn.
6. Sau khi triển khai, mở địa chỉ workers.dev trên điện thoại. Repository riêng tư không tự giới hạn người xem trang web. Dùng Cloudflare Access nếu cần giới hạn quyền xem.

## Chạy thử trên máy

Cài Node.js 22.16 hoặc mới hơn, mở Terminal tại thư mục vừa giải nén rồi chạy lần lượt

```sh
npm install
npm run dev
```

Mở địa chỉ Wrangler hiển thị. Khi sửa giao diện, dừng lệnh rồi chạy lại để tạo bản mới.

## Cấu trúc

- src/App.tsx chứa giao diện và logic tách trang.
- src/globals.css chứa kiểu hiển thị.
- worker.ts lấy danh sách ảnh từ bài công khai dạng showthread.php?t=... trên TuThienBao. Mỗi lần đọc một trang diễn đàn. Bài cần đăng nhập, nguồn ảnh chặn nhúng hoặc ảnh bị xóa có thể không mở được.
- public/tap1 chứa ảnh tập mẫu để đọc khi nguồn gặp lỗi. Mở truyện khác bằng cách thay link trong ô nhập.
- GitHub Pages chỉ phục vụ tệp tĩnh. Chức năng lấy bài mới cần Worker.
