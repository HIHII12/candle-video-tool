# Skill "Weekly Recap" — Hướng dẫn cho người dùng

Gửi Claude thông tin tuần + ảnh tổng kết từng ngày → Claude tự làm video tổng kết tuần (MP4 dọc 1080x1920, ~35 giây) đúng phong cách Global Gold Insights.

## Cài 1 lần (khoảng 10 phút)

1. Cài **Node.js** bản LTS: https://nodejs.org (bấm Next đến hết).
2. Cài **Python 3** (nếu máy chưa có): https://www.python.org — khi cài nhớ tick "Add Python to PATH". Sau đó mở Terminal/CMD chạy: `pip install pillow`
3. Dùng **Claude Code** (app Claude desktop có mục Code, hoặc Claude Code trong terminal).
4. Giải nén thư mục `weekly-recap` vào thư mục skill của Claude:
   - Windows: `C:\Users\<tên-bạn>\.claude\skills\weekly-recap`
   - Mac: `~/.claude/skills/weekly-recap`
5. Mở Claude Code, gõ: **"Chạy thử skill weekly-recap với ví dụ có sẵn"**. Lần đầu Claude sẽ cài thư viện và tải trình render (cần mạng). Ra được video ví dụ là xong.

## Dùng hằng tuần

Trong Claude Code, gửi 1 tin nhắn gồm:
- **Bài tổng kết tuần** (dán nguyên văn, ví dụ "NET PROFIT: +5640 PIPS ... Monday: +1580 PIPS | 16 signals | 14 TP | 2 SL | 0 cancel ...")
- **Ảnh tổng kết từng ngày** của kênh (kéo thả ảnh vào)
- Câu: **"Làm video tổng kết tuần"**

Claude sẽ:
1. Đọc số liệu, **đếm lại trên từng ảnh** — nếu bài viết và ảnh lệch nhau, Claude theo ảnh và báo bạn chỗ lệch.
2. Cắt ảnh cho sạch (bỏ nền chat, bỏ thanh reaction che đầu tin).
3. Kiểm tra tổng: tổng pips các ngày phải bằng NET, mỗi ngày signals = TP + SL + cancel. Sai là dừng, không render.
4. Render video (5–8 phút) và gửi lại bạn file MP4 + gợi ý caption Telegram.

## Muốn đổi gì thì nói với Claude
- Đổi câu chốt / CTA: "đổi câu outside thành ..." , "nút CTA ghi JOIN VIP".
- Đổi tên kênh / logo: gửi logo và nói "dùng logo này, tên kênh là ...".
- Thiếu ảnh ngày nào: video vẫn làm được, ngày đó hiện bảng số liệu thay cho ảnh.

## Lưu ý
- Chữ trong video không dùng emoji (máy render không có font emoji). Emoji để ở caption khi đăng.
- Video chỉ dùng đúng số bạn gửi và số trên ảnh — không tự thêm tỉ lệ thắng hay cam kết.
