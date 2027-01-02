# Lật Trang

Khi cập nhật, thay toàn bộ mã nguồn và triển khai lại. Mặc định hiển thị nguyên ảnh. Để tách ảnh ngang, vào Cách đọc và chọn Trái trước hoặc Phải trước.
Thư mục ảnh Google Drive mặc định dùng Cuộn liền. Ảnh nối sát nhau và giữ nguyên tỷ lệ. Chế độ đọc Drive được lưu riêng.

## Đọc và lưu

- Thư viện tự lưu từng chương đã mở, bìa và số ảnh gần nhất trên trình duyệt hiện tại. Chọn mục trong thư viện để đọc tiếp, quay lại để xem danh sách chương.
- Drive quét các cấp thư mục theo thứ tự tên và số, tối đa 250 thư mục mỗi lần. Thư mục lớn có thể chậm. Nên chọn từng tập. Muốn cập nhật danh sách, dán lại link thư mục gốc.
- ZIP/CBZ được mở tại máy và lưu theo từng thư mục chương. Hỗ trợ JPG, PNG, GIF, BMP, WebP, AVIF. Giới hạn tệp 200 MB, sau giải nén 300 MB, 2.000 ảnh, mỗi ảnh tối đa 30 MB. Không dùng tệp nén không rõ nguồn gốc.
- Cuộn đến cuối chương để tự chuyển chương, hoặc dùng nút chuyển ở cuối. Có thể tắt trong Cách đọc. Trình đọc tải trước 3 ảnh tiếp theo. Nút tự chuyển cần có danh sách chương.
- Khi có Internet, mở trang qua HTTPS và chọn Cách đọc → Lưu ngoại tuyến cho từng chương ảnh. Chờ thông báo thành công. ZIP/CBZ tự lưu. Mở lại đúng địa chỉ trang chủ bằng cùng trình duyệt. Thiết bị có thể thu hồi dung lượng. Ảnh từ một số máy chủ ngoài có thể chặn tải. Hãy giữ bản gốc.
- Xóa cache và lịch sử xóa toàn bộ thư viện và chương đã lưu, giữ giao diện và chế độ đọc.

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
- worker.ts lấy danh sách ảnh từ bài công khai dạng showthread.php?t=... hoặc showthread.php?p=...#post... trên TuThienBao. Mỗi lần đọc một trang diễn đàn. Bài cần đăng nhập, nguồn ảnh chặn nhúng hoặc ảnh bị xóa có thể không mở được.
- public/tap1 chứa ảnh tập mẫu để đọc khi nguồn gặp lỗi. Mở truyện khác bằng cách thay link trong ô nhập.
- GitHub Pages chỉ phục vụ tệp tĩnh. Chức năng lấy bài mới cần Worker.

## Đọc từ Google Drive

Chỉ chia sẻ những nội dung bạn có quyền chia sẻ.

1. Với thư mục ảnh, chọn quyền Bất kỳ ai có đường liên kết – Người xem. Sao chép link dạng drive.google.com/drive/folders/... rồi dán vào ô đọc. Đặt tên ảnh theo số để giữ đúng thứ tự.
2. Nếu có các thư mục chương hoặc PDF, xem danh sách bên dưới ô nhập. Nếu có cả ảnh, quay lại sau khi đọc ảnh để chọn chương. Tệp riêng dạng drive.google.com/file/d/.../view dùng khung xem trước Drive. Tự tách trang và lưu vị trí chỉ áp dụng cho thư mục ảnh và truyện TuThienBao.
3. Khi chưa có API key, Worker thử đọc danh sách từ trang nhúng công khai của Drive. Google có thể thay đổi giao diện hoặc chỉ trả về một phần danh sách. Ảnh dùng bản xem trước của Drive, có thể bị giảm độ nét hoặc giới hạn lượt xem.
4. Nếu thiếu trang hoặc không liệt kê được thư mục, bật Google Drive API trong Google Cloud, tạo API key giới hạn cho Google Drive API. Trong Cloudflare Worker, thêm Secret tên DRIVE_API_KEY ở Settings → Variables and Secrets rồi triển khai lại. Không đưa key vào GitHub. Khi có key, Worker đọc danh sách qua API, tối đa 2.500 mục mỗi thư mục. API key không cấp quyền đọc thư mục riêng tư.
5. Link đã đọc được lưu trên trình duyệt. Dùng Xóa cache và lịch sử nếu dùng chung thiết bị.
