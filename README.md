# ADP Bóc Tách PM – bản đầy đủ (không giá)

Web bóc tách cửa nhôm kính của An Đức Phát, bản 0.14 (v65, 21/12/2026), chạy trên máy, không cần cài đặt ngoài Node.js. **Mọi đơn giá, lãi lỗ, giá nhôm/kg đã bỏ** ("[đã bỏ giá]").

## Gồm
| Phần | Nội dung |
|---|---|
| `index.html`, `style.css`, `js/`, `fonts/`, `img/` | Giao diện + phần tính |
| `data/du-an-data.js` | Toàn bộ dự án: Đấu thầu (NHÀ ANH HẬU, TEST, 105L HOUSE, NHÀ THÍM LỆ) + Sản xuất (các đợt SX, NHÀ MAI NAM) |
| `data/thu-vien-data.js`, `kho-data.js` | Thư viện, Kho |
| `data/adp-data.js`, `he93/he65/md65-data.js` | Quy tắc + công thức hệ nhôm (file tính anh Hậu) |
| `data/ncc-*.js`, `nut-ncc*.js`, `data/ncc-anh/` | Catalogue Việt Pháp, mặt cắt nút NCC, ảnh catalogue |
| `data/rev-gc-*-data.js` | Lịch sử REV dự án sản xuất |
| `cong-cu/` | Máy chủ chạy máy (`may_chu_local.js`), xuất PDF |
| `scripts/` | Sinh dữ liệu hệ 65 / 93 / mặt dựng |
| `.claude/skills/adp-pm/` | Skill `/adp-pm` cho Claude Code: SKILL.md, sổ ghi đầy đủ `SO_GHI_ADP_PM.md`, script |

## Chạy (Windows)
1. Cài Node.js LTS (nodejs.org) một lần.
2. Tải kho (Code → Download ZIP hoặc `git clone`), giải nén.
3. Bấm đúp `CHAY_WEB.bat` → trình duyệt mở http://127.0.0.1:8792. Sửa trên web tự ghi vào `data/` (bản cũ chép vào `data/_sao_luu/`).

Chi tiết: `HUONG_DAN.txt`. Dùng với Claude Code: mở thư mục này trong tab Code, gõ `/adp-pm`.

## Quy tắc
- Không sửa tay `engine.js`, `luoi.js`, `he.js`, `nhap.js`, `data/adp-data.js` (phần tính anh Hậu).
- Kho riêng tư – không chia sẻ ra ngoài khi chưa được phép.
