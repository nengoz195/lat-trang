# Lật Trang Lite · Google Lens bằng Python

Bản cập nhật cho lat-trang-v2-lite.zip, dùng được dù đã cài bản vá OCR trước hay chưa. Thư viện [chrome-lens-py](https://github.com/bropines/chrome-lens-py) 4.1.0 gửi ảnh qua Internet tới Google Lens. Đây là giao thức không chính thức và có thể thay đổi. Chỉ quét ảnh bạn có quyền chia sẻ.

## Cập nhật web

Chép đè extra.ts, src/AI.tsx, src/tools.ts vào đúng vị trí trong repo Lật Trang rồi commit. Đợi Cloudflare triển khai. Giữ nguyên các file khác. Không chép thư mục lens-python vào public. Python chạy riêng, không thể chỉ upload file .py vào bản Worker TypeScript và mong nó tự chạy.

## Windows, đọc trên chính máy đó

1. Cài Python 3.12 nếu chưa có. Giải nén toàn bộ ZIP. Mở lens-python và chạy Chay-Lens.cmd. Lần đầu cần mạng để pip cài các gói vào .venv. Giữ cửa sổ mở. Mỗi lần khởi động, mã kết nối mới được in sau dòng Ma ket noi.
2. Mở chương ảnh trên Lật Trang bằng trình duyệt trên cùng máy Windows. Chọn Dịch AI → Lens Python. Giữ http://127.0.0.1:8765 và nhập mã kết nối vừa hiện. Nếu trình duyệt yêu cầu quyền mạng cục bộ, chỉ cấp cho trang của bạn nếu tin cậy.
3. Chọn Quét Lens để kiểm tra. Ảnh trang hiện tại được thu nhỏ tối đa 2400 px rồi gửi tới Python và Google Lens. Chữ hiện trong ô OCR theo thứ tự thư viện trả về, có thể cần chỉnh với manga dọc. Bấm Dịch chữ sang tiếng Việt sau khi sửa, hoặc Quét và dịch nếu muốn làm liên tiếp. Gemini API key do bạn nhập trên web, tách biệt với mã kết nối Python.
4. Không cần API key Gemini nếu chỉ quét Lens. Nút Quét ảnh bằng Gemini là lựa chọn riêng có xác nhận gửi ảnh. Khi tải lại trang, chọn lại Lens Python và nhập lại mã. Nhấn Ctrl+C trong cửa sổ Python để dừng.
5. Nếu máy có nhiều phiên bản Python, có thể mở Terminal ở thư mục lens-python và chạy lần lượt các lệnh sau.

    py -3.12 -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    .venv\Scripts\python.exe server.py

## Đọc trên điện thoại

Địa chỉ 127.0.0.1 trỏ về chính điện thoại. Để dùng từ điện thoại, chạy dịch vụ Python sau cổng HTTPS của bạn. Có thể dùng Dockerfile đi kèm trên máy chủ hỗ trợ Docker. Chỉ đưa thư mục lens-python lên máy chủ, không đưa .venv, mã kết nối hoặc API key lên GitHub.

- Chọn thư mục gốc của dịch vụ Docker là lens-python. Dịch vụ lắng nghe cổng do biến PORT cung cấp, mặc định 8765. Đặt sau reverse proxy HTTPS có giới hạn kích thước, tốc độ và thời gian chờ trên 60 giây. Không mở trực tiếp cổng HTTP ra Internet.
- Đặt READER_ORIGIN bằng địa chỉ gốc trang đọc của bạn, ví dụ https://lat-trang.example.com, không thêm đường dẫn.
- Đặt LENS_TOKEN bằng chuỗi ngẫu nhiên bí mật ít nhất 24 ký tự ASCII. Có thể tạo bằng lệnh python -c "import secrets; print(secrets.token_urlsafe(32))". Đây là mã kết nối riêng của bạn.
- Trên điện thoại, chọn Lens Python, nhập địa chỉ gốc HTTPS của dịch vụ Python (không thêm /ocr) và mã LENS_TOKEN. Chỉ dùng máy chủ tin cậy vì máy chủ nhận ảnh. Nếu đổi tên miền trang đọc, nhớ cập nhật READER_ORIGIN.
- Máy chủ này chỉ nhận POST /ocr dạng image/jpeg với X-Lens-Token và trả JSON result hoặc error. Không truyền Gemini API key cho dịch vụ này.

Đã thử bằng trình duyệt cỡ điện thoại trên cùng máy Linux với server Python và Google Lens thật, ảnh thử TEST OCR 123. Chưa thử trên Windows, điện thoại thật, máy chủ Docker công khai hoặc với khóa Gemini thật.
