# HƯỚNG DẪN: Tạo vách kính cố định hệ 55 Việt Pháp, kính cường lực 8 mm trên web ADP Bóc Tách PM → BOM sản xuất + Hồ sơ gia công

Ví dụ xuyên suốt: **VK01 – 1200 × 3000 mm, 1 ô (không chia), 1 bộ** (làm ngày 18/12/2026).
Kết quả mẫu: `01_NHOM_KINH/05_BOC_TACH_BOM_THVT_BOMSX/07_BOM_VIET_PHAP/01_VACH_KINH_CO_DINH_H55/`.

> Công cụ đang thử nghiệm – chưa dùng cho báo giá chính thức. Điểm ghi CHỜ XÁC NHẬN chưa được anh Hậu chốt.

---

## Bước 0 – Mở web
- Web công ty: https://adp-boctach.anducphatwindows.workers.dev/ → đăng nhập email công ty + mật khẩu.
- Hoặc bản Than chì trên máy: http://localhost:8790 (Claude bật bằng `adp-boctach-moi`).
- Menu trái chia 3 nhóm: **01 Đầu vào** (Dự án, Nhập & bản vẽ, Bộ cửa, Hệ nhôm) · **02 Kết quả** (BOM, Báo giá, Hồ sơ gia công) · **03 Đầu ra** (Xuất Excel, Kiểm tra, Hướng dẫn). Phím tắt: **Ctrl+K** tìm lệnh, **Alt+1…0** nhảy tab.

## Bước 1 – Tab **Dự án**: thông số chung
| Ô | Nhập |
|---|---|
| Tên công trình | Vách kính cố định hệ 55 (tên công trình thật) |
| Hệ nhôm mặc định | **55 – Việt Pháp SHAL hệ 55** |
| Độ dày nhôm (mm) | **1.4** |
| Hãng phụ kiện | KINLONG (hoặc DRAHO / CMECH) |
| Loại kính mặc định | **kính trắng cường lực 8mm** |
| Màu sơn, người lập, địa chỉ | theo hồ sơ |
Dữ liệu tự lưu. Thẻ **BƯỚC 01** chuyển ✓ XONG khi có tên công trình.

## Bước 2 – Tab **Bộ cửa**: thêm vách
1. Bấm **+ Lưới nhiều ô (ghép cửa / vách)**.
2. Web tạo mặc định 2 cột (F1 vách + D1 cửa đi) → bấm **− Cột** 1 lần để còn **1 ô F1**.
3. Nhập:
| Ô | Giá trị |
|---|---|
| Ký hiệu | **VK01** |
| Số lượng bộ | **1** |
| Rộng W tổng (mm) | **1200** |
| Cao H tổng (mm) | **3000** |
| Độ dày nhôm / Hãng PK / Hệ nhôm / Loại kính | lấy theo Bước 1 (kiểm lại) |
4. Bảng **Khối**: dòng **F1** chọn **Vách fix**.
   - Không chia: để trống 2 ô chia.
   - Có chia: ô "chia cột" gõ `=2` (2 cột đều) hoặc `600;500` (rộng từng cột); ô "chia ô đứng" gõ `=3` hoặc `800` (cao từng ô). Đố dùng C3203.
5. Cột **Trạng thái** phải là **OK**. Có lỗi / cảnh báo thì đọc dòng đỏ / cam dưới form.

## Bước 3 – Tab **Kiểm tra**
- Điểm sẵn sàng **100/100**, VK01 **ĐẠT**, 0 lỗi chặn. Có lỗi thì quay lại Bước 2 sửa.

## Bước 4 – Tab **BOM vật tư**: soát số
Kết quả VK01 1200 × 3000 (1 bộ):
| Mã | Tên | Dài (mm) | SL | Ghi chú cắt |
|---|---|---|---|---|
| C3209 | Đứng khung vách | 3000 | 2 | cắt 45° 2 đầu |
| C3295 | Nẹp đứng | 2938 | 2 | = lọt lòng + 19×2 (= H − 31×2) |
| C3209 | Ngang khung vách | 1200 | 2 | cắt 45° 2 đầu |
| C3295 | Nẹp ngang | 1100 | 2 | = lọt lòng (= W − 50×2) |
- Kính: **1 tấm 1130 × 2928**, CL 8 mm, ≈ 3,31 m² (nằm trong khổ 2134 × 3058).
- Phụ kiện xưởng: ke ép góc 4, ke inox tăng cứng 4.
- Vật tư công trường: vít M8x80 + tắc kê 24 (@450), A500 khung bao 2 × 0,98 chai, A500 kính 2 × 0,68 chai, đệm kính 2.
- Cây 6000: C3209 2 cây, C3295 2 cây (≈ 12,9 kg).

## Bước 5 – Tab **Xuất Excel**
- **⬇ Xuất BOM sản xuất (.xlsx)** → 6 sheet: COVER, TONG HOP NHOM (kèm tối ưu cắt cây 6000, mạch cưa 5), PHIEU XUAT KHO NHOM, DN KINH, DN XK PHU KIEN, VT CONG TRUONG.
- **⬇ Xuất Hồ sơ gia công (HSGC) (.xlsx)** → COVER + 1 sheet phiếu gia công mỗi bộ (nhôm cắt, kính, phụ kiện xưởng, vật tư lắp đặt, ký tên).
- File web xuất ra là **giá trị**; bản giao (Claude làm với /adp-pm) thêm công thức sống: tổng chiều dài, m², SL tổng, dòng TỔNG.

## Bước 6 – In HSGC
- Nhanh trên web: tab **Hồ sơ gia công** → **🖨 In phiếu gia công / lưu PDF** (có sơ đồ cắt cây + hình bộ cửa).
- Bản trình bày chuẩn (Claude làm): Excel HSGC + **hình mặt đứng có kích thước** (W, H, kính) ở góc phải phiếu, **A4 dọc, đen trắng, 1 trang / bộ**, chân trang số trang → xuất PDF: `HSGC_VK01_VACH_KINH_CO_DINH_H55_1200x3000_20261218.pdf`.

## Cần soát trước khi đưa xưởng (CHỜ XÁC NHẬN)
- Kính = lọt lòng +30 (ngang) / +28 (đứng) – đúng quy ước xưởng chưa?
- Không có gioăng EPDM, kính bắn silicone A500 hai mặt.
- 2 đệm kính cho tấm cao 2928 mm.
- Ô tổng kg phiếu xuất kho có thể lệch 0,01 kg do làm tròn.
- Web chưa có đơn giá trong dữ liệu → báo giá ra 0 (không ảnh hưởng BOM / HSGC).
