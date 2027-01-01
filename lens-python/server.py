"""Local Lật Trang OCR bridge. Never accepts a URL, path or Gemini key."""
import asyncio
import io
import json
import os
import secrets
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from PIL import Image
from chrome_lens_py import LensAPI

TOKEN = os.environ.get("LENS_TOKEN") or secrets.token_urlsafe(18)
ORIGIN = os.environ.get("READER_ORIGIN", "").rstrip("/")
SLOTS = threading.BoundedSemaphore(2)
LIMIT = 4200000

async def recognize(jpeg):
    async with LensAPI() as api:
        data = await asyncio.wait_for(api.process_image(jpeg, output_format="blocks"), timeout=50)
        regions = []
        for block in data.get("text_blocks") or []:
            text = (block.get("text") or "").strip()
            if not text:
                continue
            box = block["geometry"]
            x,y,w,h = (box[k] for k in ("center_x","center_y","width","height"))
            regions.append({"original":text,"box":[round(1000*v) for v in (y-h/2,x-w/2,y+h/2,x+w/2)]})
        return "\n".join(i["original"] for i in regions),regions

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(65)

    def reply(self, status, **data):
        body = json.dumps(data, ensure_ascii=False).encode() if data else b""
        self.send_response(status)
        origin = self.headers.get("Origin")
        if origin and (not ORIGIN or origin == ORIGIN):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Lens-Token")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Vary","Origin")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def do_OPTIONS(self):
        self.reply(204)

    def do_POST(self):
        if self.path != "/ocr":
            return self.reply(404,error="Sai đường dẫn OCR.")
        if ORIGIN and self.headers.get("Origin")!=ORIGIN:
            return self.reply(403,error="Tên miền Lật Trang chưa được phép.")
        if not secrets.compare_digest(self.headers.get("X-Lens-Token","").encode(),TOKEN.encode()):
            return self.reply(401,error="Sai mã kết nối. Sao chép mã trong cửa sổ Python đang chạy.")
        try:
            size=int(self.headers.get("Content-Length","0"))
        except ValueError:
            size=0
        if not 0<size<=LIMIT or self.headers.get_content_type()!="image/jpeg":
            return self.reply(400,error="Chỉ nhận JPEG dưới 4,2 MB.")
        if not SLOTS.acquire(False):
            return self.reply(429,error="Lens Python đang bận. Thử lại sau.")
        try:
            jpeg=self.rfile.read(size)
            try:
                with Image.open(io.BytesIO(jpeg),formats=["JPEG"]) as im:
                    if max(im.size)>2400:
                        raise ValueError()
                    im.load()
            except Exception:
                return self.reply(400,error="JPEG bị lỗi hoặc vượt 2400 px.")
            try:
                text,regions=asyncio.run(recognize(jpeg))
            except TimeoutError:
                return self.reply(504,error="Google Lens quá thời gian chờ.")
            except Exception as exc:
                print("OCR error:",type(exc).__name__,flush=True)
                return self.reply(502,error="Lens Python gặp lỗi "+type(exc).__name__+". Kiểm tra kết nối Google.")
            if not text:
                return self.reply(422,error="Google Lens không tìm thấy chữ trong ảnh.")
            return self.reply(200,result=text,regions=regions)
        finally:
            SLOTS.release()

if __name__=="__main__":
    host=os.environ.get("LENS_HOST","127.0.0.1")
    if host!="127.0.0.1" and (not ORIGIN.startswith("https://") or len(os.getenv("LENS_TOKEN",""))<24):
        raise SystemExit("Set READER_ORIGIN (HTTPS) and LENS_TOKEN (24+ ASCII characters).")
    with ThreadingHTTPServer((host,int(os.environ.get("PORT","8765"))),Handler) as server:
        if host=="127.0.0.1":
            print("Lens Python: http://127.0.0.1:8765")
            print("Ma ket noi / Connection code:",TOKEN,flush=True)
        print("Ready. Keep this window open. Ctrl+C to exit.",flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
