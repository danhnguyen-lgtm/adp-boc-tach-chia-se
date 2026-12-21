# Lớp giao diện "Than chì" cho ADP Bóc Tách – cách lắp vào mã mới

Bản dựng 18/12/2026 từ web https://adp-boctach.anducphatwindows.workers.dev/ (bản gốc chỉ đọc: `../01_BAN_GOC/`).
Chạy thử: `.claude/launch.json` → cấu hình `adp-boctach-moi` (http://localhost:8790, chế độ thử, không có máy chủ).

## File của lớp giao diện
| File | Vai trò |
|---|---|
| `index.html` | Khung: menu trái 3 nhóm (đầu vào / kết quả / đầu ra) đánh số 01–10, thanh đầu (tab · tên dự án · Ctrl+K · ◐), dải số tổng `#g-kpi`, bảng lệnh `#cmdk` |
| `style.css` | Token /kieuchu (than chì) + nền sáng, mọi lớp `.card .btn .pill .msg .kpi .tw` của mã cũ, bộ lọc bảng, in luôn nền trắng |
| `js/giao-dien.js` | Dải số tổng, tiêu đề 2 màu, Ctrl+K (tab, lệnh, bộ cửa, mã nhôm – gõ không dấu), Alt+1…0, đổi nền, menu điện thoại |
| `fonts/` | Be Vietnam Pro + JetBrains Mono (chép từ skill kieuchu) |

## Tông nền (anh chọn 18/12/2026)
**Tông 2 – Than chì sâu**: nền `#19191B`, thẻ `#242427`, ô phụ `#2C2C30`, viền `#333338`, ô nhập `#141416`, menu trái `#121214` (gốc /kieuchu: #1E1E20 / #28292C / #38393E). Chiều sâu "sang": nền có ánh tím rất nhẹ góc trên (`--nen`), thẻ phủ sáng mảnh + bóng mềm (`--the`, `--the-bd`, `--the-sh`). Màu khối (đỏ trầm, xanh ngọc, cy, or, gr) giữ đúng /kieuchu. 8 tông đã đưa anh chọn: 1 gốc, 2 Than chì sâu, 3 Chì xanh #1A1D22, 4 Xanh than #151A23, 5 Chì xanh ngọc #182020, 6 Chì ấm #1F1E1C, 7 Đá phiến #24272C, 8 Đen nhung #121214.

**Cập nhật cùng ngày – khối xanh "Footprint"** (anh gửi ảnh bảng Volume Footprint, cột xanh): thẻ / bảng / ô dùng 3 sắc đo từ ảnh – đậm `#406965` (thẻ, `--x1`), vừa `#5D867E` / `#588580` (viền, ô phụ, nút, `--x2`), nhạt `#86A39F` chữ `#0E1A19` (thay ô trắng nổi bật: thẻ KIỂM TRA, bước đang làm, menu đang chọn, nút chính, hàng TỔNG, `--x3`). **Không dùng** ô trắng `#FFFFFF` và xanh gần đen `#2E4242` (anh gạch). Nền trang + menu trái giữ than chì sâu. Biểu đồ nhiệt BOM: 3 bậc x1 → x2 → x3 (ít → nhiều). Đỏ trầm / cam / cy giữ /kieuchu.

**Chốt cuối cùng ngày – cách A "dễ nhìn, khoa học"** (anh chọn ô màu `#86A39F` = ô "67.981 K" trong ảnh): **thẻ / bảng / khung = `#86A39F` chữ tối `#0E1A19`** (nhãn `#2F4D49`, tương phản ≈ 7:1); tiêu đề bảng `#779590`; viền `#6F928D`; ô nhập `#B5C9C6`; dòng bảng `#9BB4B0`; nút `#A3BBB7`. **Ô nổi bật = xanh đậm `#406965` chữ sáng** (thẻ KIỂM TRA, bước đang làm, nút chính, hàng TỔNG, viên ĐẠT). Nền trang, menu trái, thanh đầu: than chì sâu. Màu mang nghĩa trên nền sáng dùng sắc đậm: lỗi `--red2 #7E343B`, cảnh báo chữ `#7A3E12`; điểm Kiểm tra số tối + chấm màu (xanh lá / cam / đỏ). Biểu đồ nhiệt nằm trên nền than chì, 3 bậc `#406965 → #5D867E → #86A39F`.

## Thang chữ + vai trò màu (rà soát 18/12/2026)
| Bậc | Cỡ | Phông / đậm | Dùng cho |
|---|---|---|---|
| Nhãn | 11 | JBM 700 HOA, giãn 1.4px | nhãn ô, tiêu đề cột, nhãn thẻ, pill, menu nhóm |
| Phụ | 12 | BVP 400/500 | dòng phụ thẻ số, chú thích, ô biểu đồ nhiệt |
| Bảng | 13 | BVP; số JBM | ô bảng, nút, thông báo |
| Nội dung | 14 | BVP 400/500 | đoạn văn, ô nhập, menu |
| Tên mục | 15 | BVP 700 | tên bước |
| Số thẻ | 24 | JBM 700, giãn −1px | KPI, đếm ĐẠT / CẢNH BÁO / LỖI |
| Tiêu đề trang | 28 | BVP 800 | h1 (duy nhất dùng 800) |
| Số lớn | 48 | JBM 700 | điểm sẵn sàng |
Kết quả quét 8 tab: trước 15 cỡ / 28 tổ hợp / 11 mức giãn / nhãn 9,5–10 px / 11 câu tiếng Việt dùng mono → sau 8 cỡ chữ (+ biểu tượng ☰ ◐) / 0 chữ < 11 px / 0 câu tiếng Việt dùng mono / giãn chữ: 1.4px nhãn, 0.6px pill, −1px số. Vạch thẻ số: trung tính `#6F928D`, đỏ / cam chỉ khi lỗi / cảnh báo / thiếu đơn giá.

## Hình bộ cửa – chữ mã trên thanh + hướng nhìn (anh chốt 21/12/2026, sổ ghi v45h–v45i)
- **Hướng nhìn:** mọi hình và bản in là NHÌN TỪ NGOÀI VÀO, ghi "Nhìn từ NGOÀI (Exterior view)". Nút ⇄ chỉ để xem tạm nhìn trong. Đường cắt 2-2 kéo hết bề ngang. Mặt cắt 2-2 xếp đúng trái / phải như trên màn hình, đường dóng không bắt chéo.
- **Chữ mã trên thanh** (`ve-opera.js`):
  - Một cỡ chung cho mọi thanh khung / cánh / đố. Thanh chỉ lộ dải hẹp vẫn giữ cỡ chung; chữ đặt sát mép trong, có viền trắng.
  - Thanh ngắn: bỏ chữ "SHAL" trước. Chỉ khi vẫn dài hơn thanh mới thu nhỏ.
  - Tự né để không đè nhau; chữ vẽ trên cùng, không bị thanh khác che.
  - Kiểm trước khi giao: đo hộp chữ, phải ra 0 cặp chồng nhau.
- **Kích thước cụm mặt cắt** (`ve-bo.js` `ktCumChung`): cùng bộ mã thì ghi cùng một kích thước ở 1-1 / 2-2 và ở mọi bộ cửa. Chiều sâu lấy số catalogue NCC (hệ 55 = 54,8; có C3323 = 57,2; có C3300 = 55). Chiều mặt đo từ nét, làm tròn mm.
- **Chân cửa đi:** C3304 vẽ đủ mặt catalogue 138 mm. Ốp chân là dải mỏng ở mép dưới, đúng cao catalogue (C3329 21,6 / C3295 23,5), cùng tông nhôm. Bấm dải để đổi PA.
- **Bộ hệ 93 lùa (`loai: 'L93'`):** hình chia 3 ô fix trên / lùa / fix dưới. Form riêng (`formL93`), 6 mẫu trong thư viện kiểu cửa. Lớp tính `js/he93.js`.
- **Công thức gọn + liên kết** (`js/cong-thuc-gon.js`): bảng công thức của bộ hiện thêm dòng xanh "Gọn" (rút hằng số) và "Liên kết" (theo thanh gốc, vd nẹp = [R:cánh] − 152). Chỉ hiển thị, sửa thật qua ƒ Hệ.
- **Hệ 65 ADAMAS C65:** chọn ở ô Hệ nhôm của mọi bộ cửa sổ quay / cửa đi quay / lưới; form thêm nhóm "Hệ 65" (ngưỡng, dày kính, cao tim tay nắm); thanh nối lưới chỉ ADM6513.
- **Bộ hệ 63 xếp trượt** (`form63`): số cánh 2–5, kiểu xếp nhìn từ ngoài, hướng mở, PK KINLONG / DRAHO; mẫu XT63_3 / 4 / 5.
- **Bộ hệ 93T / 93F** (`form93TF`): lùa treo 1 cánh (ray / D1548 vào tường hay thép hộp, khoá, tay khoá) và lùa có 2 cánh biên cố định (D1 / D2, khoá từng cánh); mẫu LT93_1, CF93_4, CF93_6.
- **Bộ mặt dựng 65** (`formMD65`, `js/md65.js`): lộ đố / dấu đố, chia cột – chia ô đứng – ô cửa sổ hất, lõi thép, âm nền, cao độ nối, mã đố từ DM MẶT DỰNG; mẫu MDL3, MDL3H, MDD3 (nhóm Mặt dựng, hệ MD65).
- **Menu trái tông xanh ngọc sáng (mẫu A, 21/12/2026):** khối cuối `style.css`; phần nội dung vẫn lớp Than chì.
- **Thư viện kiểu cửa theo hệ:** chọn hệ ở ô Hệ nhôm của thư viện → chỉ hiện kiểu hệ đó dựng được, xếp Cửa sổ → Cửa đi → Vách · ghép, theo số cánh.
- **BOM GỐC:** pill + huy hiệu đỏ ở đầu bảng BOM SX; bấm xem các dòng khác gốc (chip SỬA / THÊM / BỎ, gốc gạch ngang), "↺ Về gốc".
- **Bộ hệ 120 LUXURY** (`form120`): cửa đi lùa CMECH, chọn bộ PK, kiểu móc, cánh nhỏ / cánh lớn fix; mẫu LS120_2 / LS120_4.
- **BOM SX cạnh hình** (`bomGoc`): cột trái khung hình, mặc định thu gọn thành nút dọc. Mở ra: bấm dòng sáng thanh trên hình; bấm lần nữa sửa mã / dài / góc / SL (✔ Xong · Hủy · ↺ Gốc); dòng đã sửa ✎ cam, dòng vừa đổi ● cam. Chỉ trên màn hình.
- **Nút đảo vị trí lắp trên hình:** ⇅ cạnh trái thanh nối ngang, ⇄ dưới thanh nối đứng. Chỉ hiện trên màn hình, không in.
- **Tên gọi bộ cửa:** sinh từ mã mẫu (`ADPMaMau.ten`), ghi đúng hệ và vị trí trên / dưới, trái / phải.

## Mã tính giữ nguyên (so mã băm = bản gốc)
`data/adp-data.js`, `js/engine.js`, `luoi.js`, `he.js`, `nhap.js`, `xlsx.js`, `export.js`, `loc-bang.js`, `api.js`, `may-chu.js`.

## `js/app.js` – chỗ đã sửa (phần vẽ màn hình)
1. `recalc()` phát `adp:tinh` (detail = TONG) và vẽ lại 4 bước `#da-buoc`.
2. `show(t)` phát `adp:tab`; tab Dự án vẽ lại khi mở.
3. `ADPApp.TONG` thêm getter.
4. Tab Dự án: thẻ 4 bước quy trình (`buocHtml`).
5. BOM: biểu đồ nhiệt mét nhôm bộ cửa × 12 mã (`nhietBom`).
6. Báo giá: hàng TỔNG CỘNG lớp `tong` (nền nổi bật).
7. Kiểm tra: điểm sẵn sàng + thanh HIT + danh sách từng bộ (lỗi lên đầu).
8. Hướng dẫn: thêm mục giao diện mới.

## Lắp vào mã bóc tách mới
- Giữ id: `#nav` (nút `data-tab`), `section#tab-<mã>.tab`, `#stat`, `#ver`, `#toast`, `#g-kpi`, `#g-tab`, `#g-da`, `#cmdk*`.
- Mã mới chỉ cần phát 2 sự kiện: `window.dispatchEvent(new CustomEvent('adp:tinh',{detail:TONG}))` sau mỗi lần tính, `'adp:tab'` khi đổi tab; và đặt `window.ADPApp = {P, ME, TONG, show}`.
- Nếu cấu trúc TONG khác (`nhom/kinh/vt` là Map, `loi/canh_bao` mảng, `cua[{door,r}]`), sửa hàm `kpi()` và `nguon()` trong `giao-dien.js`.

## Đã biết (chưa sửa – thuộc phần tính / dữ liệu)
- `adp-data.js` đang phát có 2.113 dòng DM GIÁ nhưng 0 dòng có đơn giá → kính, phụ kiện `null`, tổng báo giá = 0 (bản gốc cũng vậy). Thẻ GIÁ hiện "—".
