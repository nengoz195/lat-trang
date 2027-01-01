# Lật Trang · Dịch lên bóng thoại

## Nâng cấp từ bản Drive Update, Lite hoặc Lens Python

Giải nén gói. Cập nhật extra.ts ở thư mục gốc GitHub và chép 5 file trong src vào đúng thư mục src hiện có. Giữ các file khác, bao gồm src/main.tsx. Giao diện này bỏ ảnh Tập 1 mẫu. Không cần đổi cấu hình Cloudflare. Đợi triển khai xong rồi tải lại trang khi đang có mạng.

Nếu dùng Lens Python, thay lens-python/server.py và khởi động lại hoặc triển khai lại dịch vụ Python để trả thêm tọa độ. Nếu cài Python lần đầu, xem HUONG-DAN.md. Python không cần thiết khi dịch trực tiếp bằng Gemini.

## Cách dùng

1. Mở chương ảnh. Bấm Dịch AI, dán khóa Gemini. Mọi thao tác dịch chỉ chạy trên ảnh đang chọn, không tự gửi cả chương.
2. Cách nhanh là bấm Dịch lên ảnh bằng Gemini và xác nhận gửi ảnh. Một yêu cầu vừa tìm vùng chữ vừa dịch sang tiếng Việt. Cần model Gemini hỗ trợ nhập ảnh và JSON. Có thể phát sinh phí.
3. Nếu chỉ muốn gửi văn bản cho Gemini, chọn Lens Python hoặc Lens Web rồi Quét và dịch. Ảnh được gửi đến Google Lens qua máy chủ bạn chọn. Khi Lens trả đủ tọa độ, bản dịch tự hiện trên ảnh. Khi không có tọa độ, ứng dụng trả chữ vào bảng để bạn đặt vùng thủ công. Lens có thể gộp hoặc tách câu sai. Quét ảnh bằng Gemini chỉ lấy chữ, khác với Dịch lên ảnh bằng Gemini.
4. Chạm vào ảnh để hiện thanh công cụ nếu đang ẩn. Dùng Ảnh gốc / Bản dịch để so sánh. Bấm Sửa thoại, chọn khung hoặc dùng nút Trước / Sau. Sửa câu, điều chỉnh thanh trượt vị trí và kích thước rồi bấm Áp dụng. Dùng Thêm vùng khi thiếu thoại. Xóa nội dung một vùng để khôi phục chữ gốc. Chỉnh thủ công không gọi Gemini.
5. Phần chữ được phủ bằng màu phổ biến bên trong khung, phù hợp nhất với nền trơn. Đây không phải công cụ phục dựng tranh. Chữ nghiêng, nền chuyển màu, nét vẽ hoặc vùng chồng lấn có thể cần chỉnh tay. Trên trang đôi có thoại cắt ngang giữa ảnh, trình đọc ưu tiên hiện nguyên ảnh.
6. Bản dịch nằm trong bộ nhớ của chương hiện tại, mất khi rời chương hoặc tải lại. Không sửa tệp gốc, không áp dụng cho PDF hoặc iframe Drive. Khi dịch lại cùng ảnh, lớp chữ mới thay lớp trước.
