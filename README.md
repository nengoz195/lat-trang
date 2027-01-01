# Lật Trang 2.0

## Nâng cấp từ bản Drive

Dùng toàn bộ mã nguồn trong ZIP. Nếu đã có ảnh mẫu, giữ nguyên public/tap1. Tải lên GitHub các file worker.ts, extra.ts, drive.ts, package.json, package-lock.json, public/sw.js, thư mục src, README.md và LICENSE-VisionBox.txt. Giữ tên Worker đang dùng trong wrangler.jsonc. Chạy npm run build và npx wrangler deploy. Không cần cài app.

## Dịch AI

1. Trên trang chủ, bấm API key, dán khóa lấy từ https://aistudio.google.com/api-keys rồi chọn Xong. Bạn cũng có thể nhập ngay trong bảng Dịch AI. Không cần cài khóa Gemini hoặc mật khẩu ở Cloudflare. Nếu đã tạo hai Secret GEMINI_API_KEY và AI_PASSWORD cho bản cũ thì có thể gỡ chúng. DRIVE_API_KEY vẫn là tùy chọn riêng cho Drive.
2. Khóa được giữ trong bộ nhớ trang, dùng lại khi chuyển chương. Bấm Xóa, xóa lịch sử, tải lại hoặc đóng trang để bỏ khóa. Mỗi người dùng khóa riêng. Chỉ nhập khóa trên bản triển khai bạn tin cậy. Trình duyệt gọi trực tiếp Google Gemini qua HTTPS. Mã không ghi khóa vào URL, localStorage hoặc gửi khóa về Worker. Hạn chế quyền và hạn mức của khóa trong Google Cloud. Model mặc định gemini-3.5-flash, có thể đổi tại mục Model Gemini. Quét Lens riêng không cần khóa.
3. Mở chương ảnh, chọn Dịch AI. Quét Lens gửi ảnh hiện tại qua Worker đến Google Lens. Với trang đôi, cả hai nửa sẽ được gửi cùng nhau. Ảnh chuyển sang JPEG, cạnh dài tối đa 2400 px. Chọn Phải trước khi đọc manga. Kiểm tra thứ tự và sửa chữ OCR trước khi bấm Dịch chữ sang tiếng Việt. Nút Quét và dịch thực hiện cả hai bước liên tiếp.
4. Gemini chỉ nhận văn bản OCR và yêu cầu dịch. Bản dịch nằm trong bảng riêng và mất khi đóng bảng. Không tự tải ảnh lên khi mở truyện. Dịch cần Internet và có thể phát sinh phí. Chỉ gửi nội dung bạn có quyền chia sẻ.
5. Lens sử dụng giao diện web không chính thức, Google có thể thay đổi phản hồi, yêu cầu xác minh hoặc từ chối truy cập từ Worker. Khi đó hãy mở ảnh bằng Google Lens trên điện thoại, chọn và sao chép văn bản, dán vào ô OCR rồi bấm Dịch chữ. Không tự chuyển sang Gemini để quét ảnh. Không hỗ trợ quét bên trong khung PDF hoặc khung xem tệp của Drive.

## Đọc và lưu

- Thư viện tự lưu từng chương đã mở, bìa và số ảnh gần nhất trên trình duyệt hiện tại. Chọn mục trong thư viện để đọc tiếp, quay lại để xem danh sách chương.
- Drive quét các cấp thư mục theo thứ tự tên và số, tối đa 250 thư mục mỗi lần. Thư mục lớn có thể chậm. Nên chọn từng tập. Muốn cập nhật danh sách, dán lại link thư mục gốc.
- ZIP/CBZ được mở tại máy và lưu theo từng thư mục chương. Hỗ trợ JPG, PNG, GIF, BMP, WebP, AVIF. Giới hạn tệp 200 MB, sau giải nén 300 MB, 2.000 ảnh, mỗi ảnh tối đa 30 MB. Không dùng tệp nén không rõ nguồn gốc.
- Cuộn đến cuối chương để tự chuyển chương, hoặc dùng nút chuyển ở cuối. Có thể tắt trong Cách đọc. Trình đọc tải trước 3 ảnh tiếp theo. Nút tự chuyển cần có danh sách chương.
- Khi có Internet, mở trang qua HTTPS và chọn Cách đọc → Lưu ngoại tuyến cho từng chương ảnh. Chờ thông báo thành công. ZIP/CBZ tự lưu. Mở lại đúng địa chỉ trang chủ bằng cùng trình duyệt. Thiết bị có thể thu hồi dung lượng. Ảnh từ một số máy chủ ngoài có thể chặn tải hoặc OCR. Hãy giữ bản gốc.
- Xóa cache và lịch sử xóa toàn bộ thư viện và chương đã lưu, giữ giao diện và chế độ đọc.

Phần AI tham khảo cách tách bước và quy tắc dịch trong VisionBox của Maditor (xem LICENSE-VisionBox.txt). Phần Lens dùng kết quả web, tham khảo cấu trúc dữ liệu từ image-to-text-google-lens của dimden.dev.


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
- worker.ts lấy danh sách ảnh từ bài công khai dạng showthread.php?t=... hoặc showthread.php?p=...#post... trên TuThienBao. Mỗi lần đọc một trang diễn đàn. Bài cần đăng nhập, nguồn ảnh chặn nhúng hoặc ảnh bị xóa có thể không mở được.
- public/tap1 chứa ảnh tập mẫu để đọc khi nguồn gặp lỗi. Mở truyện khác bằng cách thay link trong ô nhập.
- GitHub Pages chỉ phục vụ tệp tĩnh. Chức năng lấy bài mới cần Worker.

## Đọc từ Google Drive

Nếu đã có bản Lật Trang trước, thay src/App.tsx và worker.ts, thêm drive.ts cạnh worker.ts rồi triển khai lại. Chỉ chia sẻ những nội dung bạn có quyền chia sẻ.

1. Với thư mục ảnh, chọn quyền Bất kỳ ai có đường liên kết – Người xem. Sao chép link dạng drive.google.com/drive/folders/... rồi dán vào ô đọc. Đặt tên ảnh theo số để giữ đúng thứ tự.
2. Nếu có các thư mục chương hoặc PDF, xem danh sách bên dưới ô nhập. Nếu có cả ảnh, quay lại sau khi đọc ảnh để chọn chương. Tệp riêng dạng drive.google.com/file/d/.../view dùng khung xem trước Drive. Tự tách trang và lưu vị trí chỉ áp dụng cho thư mục ảnh và truyện TuThienBao.
3. Khi chưa có API key, Worker thử đọc danh sách từ trang nhúng công khai của Drive. Google có thể thay đổi giao diện hoặc chỉ trả về một phần danh sách. Ảnh dùng bản xem trước của Drive, có thể bị giảm độ nét hoặc giới hạn lượt xem.
4. Nếu thiếu trang hoặc không liệt kê được thư mục, bật Google Drive API trong Google Cloud, tạo API key giới hạn cho Google Drive API. Trong Cloudflare Worker, thêm Secret tên DRIVE_API_KEY ở Settings → Variables and Secrets rồi triển khai lại. Không đưa key vào GitHub. Khi có key, Worker đọc danh sách qua API, tối đa 2.500 mục mỗi thư mục. API key không cấp quyền đọc thư mục riêng tư.
5. Link đã đọc được lưu trên trình duyệt. Dùng Xóa cache và lịch sử nếu dùng chung thiết bị.
