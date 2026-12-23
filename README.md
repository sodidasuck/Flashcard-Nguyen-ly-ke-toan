# Flashcard Nguyên lý Kế toán - FIA 1321

> 🎓 Ứng dụng ôn tập trắc nghiệm **360 câu hỏi** môn Nguyên lý Kế toán (FIA 1321) - Học viện Công nghệ Bưu chính Viễn thông

## ✨ Tính năng

- 📚 **360 câu hỏi** trích xuất từ đề cương thi chính thức (8 chương)
- 🔄 **2 chế độ học**: Flashcard (lật thẻ) + Trắc nghiệm (chọn A/B/C/D)
- 🌙 **Dark/Light Mode** - bảo vệ mắt khi ôn đêm
- 📊 **Thống kê real-time**: Đúng/Sai/Độ chính xác/Thanh tiến độ
- 💾 **Lưu tiến độ offline** (localStorage) - đóng tab vẫn nhớ
- ⌨️ **Phím tắt** đầy đủ cho desktop
- 📱 **Responsive** - chạy tốt trên mobile/desktop
- 🚀 **Static site** - deploy lên GitHub Pages, Vercel, Netlify...

## 📖 Nội dung 8 chương (360 câu)

| Chương | Tên | Số câu |
|--------|-----|--------|
| 1 | Cơ sở lý luận kế toán | 40 |
| 2 | Chứng từ & Kiểm kê | 18 |
| 3 | Tài sản & Giá thành | 44 |
| 4 | Hệ thống tài khoản & Sổ sách | 92 |
| 5 | Hạch toán nghiệp vụ KT | 22 |
| 6 | Chi phí & Báo cáo tài chính | 100 |
| 7 | Sổ kế toán & Báo cáo | 22 |
| 8 | Tổ chức bộ máy kế toán | 22 |
| **Tổng** | | **360** |

## 🎮 Hướng dẫn sử dụng

### Chế độ Flashcard
- Click thẻ hoặc `Space` → Lật xem đáp án
- `1` = Sai, `2` = Đúng (sau khi lật)
- `←` `→` = Chuyển câu trước/sau

### Chế độ Trắc nghiệm
- Click tab **"Trắc nghiệm"** trên header
- `1` `2` `3` `4` = Chọn A/B/C/D
- `→` = Câu tiếp (sau khi chọn)

### Phím tắt chung
| Phím | Chức năng |
|------|-----------|
| `T` | Toggle Dark/Light Mode |
| `S` | Xáo trộn ngẫu nhiên |
| `R` | Reset tiến độ chương hiện tại |

## 🚀 Chạy local

```bash
# Cách 1: Mở trực tiếp
open index.html          # macOS
start index.html         # Windows
xdg-open index.html      # Linux

# Cách 2: Local server (khuyên dùng)
npx serve .
# hoặc
python3 -m http.server 8000
# Mở http://localhost:8000
```

## 🌐 Deploy

### GitHub Pages (Miễn phí)
1. Push repo này lên GitHub
2. Settings → Pages → Source: `main` branch
3. Truy cập: `https://<username>.github.io/<repo-name>/`

### Vercel / Netlify
- Kéo thả folder vào [vercel.com](https://vercel.com) hoặc [netlify.com](https://netlify.com)
- Hoặc: `npx vercel` / `netlify deploy`

## 📁 Cấu trúc project

```
flashcards-ketoan/
├── index.html           # Entry point (flashcards.html renamed)
├── flashcard_data.js    # 360 câu hỏi + logic data
├── vercel.json          # Config Vercel (SPA rewrite, headers)
├── .gitignore           # Git ignore rules
└── README.md            # This file
```

## 📊 Dữ liệu câu hỏi

Nguồn: **Phiếu biên soạn câu hỏi thi trắc nghiệm - 30/09/2023**
- Mã học phần: FIA 1321
- Giảng viên biên soạn: Nguyễn Văn Hậu, Nguyễn Thị Chinh Lam
- 360 câu từ câu 01 đến 360, 6 mức độ tư duy (Mức 1-3)

## 📤 Export dữ liệu (có sẵn trong `/outputs`)

| File | Mô tả |
|------|-------|
| `flashcards_anki.csv` | Import vào Anki (File → Import) |
| `flashcards_quizlet.csv` | Import vào Quizlet (Create → Import) |
| `flashcards_data.json` | Dữ liệu gốc đầy đủ |
| `ke_hoach_on_tap.md` | Kế hoạch ôn tập 14 ngày |

## 🤝 Contributing

1. Fork repo
2. Tạo branch: `git checkout -b feature/amazing-feature`
3. Commit: `git commit -m 'Add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Tạo Pull Request

## 📄 License

MIT License - Tự do sử dụng cho mục đích học tập/giảng dạy.

## 👨‍🎓 Tác giả

Học viên Học viện Công nghệ Bưu chính Viễn thông  
Môn: Nguyên lý Kế toán (FIA 1321)

---

⭐ **Star repo nếu hữu ích cho ôn tập!**
