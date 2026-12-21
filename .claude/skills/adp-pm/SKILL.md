---
name: adp-pm
description: Web ADP Bóc Tách PM (An Đức Phát) bản 0.14 chạy trên máy (CHAY_WEB_LOCAL.bat, http://127.0.0.1:8792 – duy nhất cổng này) – nhiều dự án đấu thầu / sản xuất, menu theo dự án, dán Delivery list OPERA tự tạo bộ cửa, mã mẫu KIỂU_HỆ_NCC, hình mặt đứng kiểu bản vẽ, chép đấu thầu → sản xuất theo đợt, BOM SX / HSGC / list cắt v8, xuất trọn bộ Excel + PDF (Excel) vào 03_XUAT_HO_SO, Thư viện chung (toàn catalogue Việt Pháp có mặt cắt + dim + nguồn catalogue / trang, hệ nhôm 55B bản lề theo cao cánh, quy tắc kiểm trong code), Kho, dữ liệu tự ghi vào data/*-data.js. Dùng khi anh gõ /adp-pm hoặc /ADP-PM, nhắc web ADP Bóc Tách / PM ADP / adp-boctach.workers.dev, nhờ bóc bộ cửa trên web, xuất BOM SX / HSGC / list cắt, sửa giao diện hoặc luồng web, hoặc lắp mã bóc tách mới anh cấp.
---

# /adp-pm – Web ADP Bóc Tách PM

**Đọc trước: `SO_GHI_ADP_PM.md` (cùng thư mục)** – sổ ghi đầy đủ: luồng, file, dữ liệu, quy tắc anh chốt, API, cách làm, lỗi đã gặp, việc còn chờ, nhật ký phiên bản; phụ lục A giữ nguyên SKILL.md cũ.
Quy định BOM / list cắt cho web: `01_NHOM_KINH/12_WEB_BOC_TACH_ADP/05_MAU_BOM_LIST_CAT_ADP_PM/QUY_DINH_BOM_LIST_CAT_CHO_WEB.md`. Giao diện: `02_BAN_MOI/GIAO_DIEN_LAP_RAP.md`. Mã mẫu: `01_CSDL/QUY_TAC_MA_MAU_CUA.md`.

## 1. Chạy
- Claude: `preview_start {name:"adp-boctach-luu-code"}` → tab 8792. Anh: `02_BAN_MOI/cong-cu/CHAY_WEB_LOCAL.bat`. **Không mở 8790** (đã bỏ).
- Web thật workers.dev: chỉ đọc, anh tự đăng nhập; không tạo bộ thử, không deploy.
- Sửa JS/CSS → `fetch(u,{cache:'reload'})` + reload, **chờ 2–2,5 s** rồi mới chạy script. Sửa `cong-cu/may_chu_local.js` → khởi động lại máy chủ.

## 2. Việc thường gặp
| Việc | Làm |
|---|---|
| Bóc bộ cửa từ OPERA | 1.2 › khung 0 dán Delivery list → Đọc → tích → Thêm (hoặc `ADPOperaList.phanTich(text,{P,newDoor,kinhDs})`) |
| Tạo / mở dự án | Menu `＋ Thêm dự án` / bảng Danh sách dự án (Mở · Nhân bản · Xoá · ▸ bung xem nhiều dự án) |
| Sang sản xuất | 1.1 `→ Sản xuất` → chọn dự án, tích bộ, chép đợt mới hoặc cập nhật (giữ 2.3, số HSGC) |
| Xuất hồ sơ | 2.7 **Xuất trọn bộ** → `12_WEB_BOC_TACH_ADP/03_XUAT_HO_SO/<dự án>_<giờ>/` (xlsx + pdf), mở Explorer, báo đường dẫn |
| Kiểm | 1.4 / 2.3: lỗi file tính + bảng kiểm theo quy tắc (`ADPKiemQuyTac.kiem(TONG)`), ngưỡng ở Thư viện 3.6 |
| Lệch quy tắc anh | Không sửa file anh Hậu: làm hệ tự khai ở Thư viện 3.5 (như 55B) hoặc báo; tay chống hất → chờ anh Hậu |
| Sửa trên hình (1.3 / 2.2, chế độ hình OPERA) | Bấm số dim → sửa W, H, hàng / cột lưới (`suaDim`); bấm thanh → đổi mã + **góc cắt 45x45 / 45x90 / 90x45 / 90x90** (`door.doi_goc`, đầu 1 = trái/trên); bấm chữ kính → đổi kính (`door.kinh`, báo lệch nẹp thường/hộp). Tất cả riêng bộ, BOM / list cắt tính lại ngay |
| Xuất DXF | Nút ⬇ DXF bộ này / cả dự án → R2000 (AC1015, tên layer EW có dấu cách – R12 KHÔNG mở được). Kiểm file bằng AutoCAD Core Console `accoreconsole /i <file> /readonly /s <scr>` (không đụng AutoCAD anh) trước khi báo |
| Khung nhanh + lùi lại | Trên hình: Tên cửa, Rộng × Cao, Số lượng, 💾 Lưu, ↶ Lùi lại (`ghiLui(d)` trước mọi sửa mới) |
| Sửa công thức | Ô sửa mã → ƒ Sửa công thức, mật khẩu **1111** (anh đặt). Riêng bộ `door.doi_ct` · cả hệ tự khai (55B) sửa quy tắc Thư viện; hệ 55 chỉ riêng bộ |
| HSGC / BOM kèm bản vẽ | Mỗi sheet bộ có trang bản vẽ mặt đứng + mặt cắt nút (`ADPApp.svgBanVe` → export.js `inPhieuBo` banVe) |
| Rà công thức theo NCC | Dựng bộ thử TRONG BỘ NHỚ (`taoTuMau` + `tinhThu`, không ghi dự án) đúng kích thước tờ NCC, so cánh / kính / mã → báo cáo `01_CSDL/NHOM_VIET_PHAP/RA_SOAT_CONG_THUC_55B_NCC_*.md`, chờ anh duyệt từng dòng |
| Catalogue NCC mới | `scripts/tao_ncc_profile.py`, `tao_ncc_catalogue.py`, `tao_ncc_mat_cat.py <02_BAN_MOI>` (`--ns` cho Nam Sung) |
| **In hồ sơ** | Xuất trọn bộ → `02_BAN_MOI/cong-cu/ghep_ho_so_in.py <thư mục xuất>` ra `HO-SO-IN_*.pdf` đủ phần, **trang tổng hợp lên đầu** (bìa · nhôm cần cắt · list cắt · lưu tồn · kính · vật tư cấp xưởng · cấp công trình · kiểm tra chéo), **phiếu + bản vẽ từng bộ để cuối**; bản giao chép ra Desktop `1. HSGC-<MÃ>-<đợt>.Sx.pdf` + thư mục `<DỰ ÁN>_HO_SO_CUOI_<ngày>`; chống đè chữ (tự nâng dòng, cột đủ rộng, TỔNG gộp ô); in từ Excel đúng chiều giấy, kiểm `Get-PrintJob`. Quy tắc + chuẩn nét: `05_MAU_BOM_LIST_CAT_ADP_PM/QUY_TAC_IN_HO_SO_VA_NET_IN.md` |
| **Đối chiếu OPERA** (dự án SX từ OPERA – OPERA là chuẩn nhôm, kính, PK) | Optimized Cutting / List of Panes / List of accessories ↔ web từng mã; lệch kính 1–2 mm = khớp; Excel `<DỰ ÁN>_DOI_CHIEU_OPERA/`. Bật trang List cắt: giữ số lẻ 0,5 (`lc.giuLe`), dải chung, không tồn nếu anh dặn |
| **REV dự án** (lấy lại bản cũ, copy từng bộ) | Quy trình `05_MAU_BOM_LIST_CAT_ADP_PM/QUY_TRINH_REV_DU_AN.md`. Thanh "REV CỦA DỰ ÁN" ở trang Bộ cửa (● Hiện tại · REV01 · REV02… · ＋ Lưu REV · ☰ Lịch sử), REV đánh số liên tục; bấm REV = xem + chọn bộ → Tạo REV mới / ⟲ Lấy vào / ＋ Bản sao; dấu vết △ / ✎ / ⟲ trên thẻ + cột REV (có Lọc); trang 1.6 / 2.9 Lịch sử REV. Code `js/rev.js`, file `data/rev-<gc\|thau>-<id>-data.js` |
| Ốp chân cửa đi / phương án chọn | `d.op_chan` C3329 (chổi, NCC) ↔ C3295 (nẹp kính, OPERA): bấm thanh ốp chân trên mặt đứng hoặc form |

## 3. Quy tắc cứng
- File tính anh Hậu (`engine.js luoi.js he.js nhap.js data/adp-data.js`) KHÔNG sửa; catalogue NCC là chuẩn; không bịa giá / số.
- Dữ liệu phải nằm trong code `02_BAN_MOI/data/` (dự án, thư viện, hệ, **quy tắc kiểm**, kho).
- Đổi tông màu → đưa bảng mẫu anh chọn. Chữ ≥ 11 px, tương phản ≥ 4,5:1 cả 2 nền (quét `scripts/quet_tuong_phan.js`). Bản in Calibri, kín lề.
- Thử trên dự án nháp rồi xoá; mỗi đợt sửa lớn chụp `04_PHIEN_BAN/WEB_vNN_…`; ghi thêm vào `SO_GHI_ADP_PM.md` (mục 9 việc chờ, mục 10 nhật ký).
- EVERLAND + Nhà thím Lệ là dự án mẫu dựng trình bày.
- **Anh chốt 21/12/2026 (sổ ghi v45h):** tên gọi bộ cửa đọc từ MÃ MẪU (`ADPMaMau.ten`, ghi vị trí trên / dưới / trái / phải, đúng hệ) – không dùng tên ghi cứng của engine · góc cắt: hình mặt đứng ↔ BOM SX ↔ list cắt 1 nguồn (BOM), số đoạn 45x90 / 90x45 trên list cắt = BOM · đổi góc trên hình = `door.doi_goc` riêng bộ · đảo vị trí lắp bằng ⇅ / ⇄ trong ô lưới (mã, tên, mặt cắt nút đi theo) · **mọi hình + bản in NHÌN TỪ NGOÀI VÀO** (đường cắt 2-2 kéo hết bề ngang, mặt cắt trái / phải theo màn hình – `latNhin`).
- **Chữ mã trên thanh (v45i):** một cỡ chung cho mọi thanh, thanh hẹp không thu nhỏ, thanh ngắn bỏ chữ "SHAL" trước khi thu nhỏ, tự né không đè (đo 0 cặp chồng trước khi giao). Sửa JS bằng PowerShell xong phải `node --check`.
- **Hệ 93 lùa (v46):** bộ `loai: 'L93'` tính bằng `js/he93.js` + `data/he93-data.js` (port macro anh Hậu, 0 lệch 28 tổ hợp). Thêm hệ khác (120, 63, 65…) làm cùng cách: trích QUY TAC → lớp bọc riêng → chạy macro trên bản chép so tự động (`04_PHIEN_BAN/WEB_v46_…/thu_he93/`) → 0 lệch mới gắn giao diện. Chân cửa đi: C3304 đủ mặt 138, ốp chân dải mỏng đúng cao catalogue.
- **v47:** hệ 93 đủ chia đố fix / vòm / fix hông (`js/he93-mo-rong.js`, 0 lệch 41 tổ hợp macro). Bảng **BOM SX cạnh hình** mặc định thu gọn, sửa từng dòng 3 bước (`doi_ma` / `doi_dai` / `doi_goc` / `doi_sl`), liên kết 2 chiều với hình. Nút đảo vị trí thử trên bản sao, phát sinh lỗi mới thì chặn + báo.
- **v48:** hệ 120 LUXURY (bộ L93 `he: '120'`, `form120`) khớp macro 16 tổ hợp trừ nẹp kính – macro anh Hậu thiếu nẹp (điều kiện NEP đọc `gGlob`), web giữ nẹp + cảnh báo. **Công thức luôn rà soát – đối chiếu – phản biện (anh dặn 21/12/2026):** bảng công thức hiện dòng Gọn + Liên kết (`js/cong-thuc-gon.js`); lệch nguồn (macro ↔ NCC ↔ OPERA) ghi vào sổ thành mục PHẢN BIỆN chờ anh duyệt, không tự sửa file tính.
- **v49:** hệ 65 ADAMAS C65 (`js/he65.js` + `data/he65-data.js`, bộ `he: '65'` SQ / DQ / LUOI, 0 lệch 17 tổ hợp macro). Bảng BOM SX có nút **BOM GỐC** + huy hiệu đỏ đếm dòng đã sửa so với gốc, thẻ so sánh gạch ngang giá trị gốc, "↺ Về gốc". Hệ dựng sẵn: 55 · 65 · 93 · 120 · 63 xếp trượt (v50, `he: '63'` trong he93.js, 0 lệch 12 tổ hợp) · 93T lùa treo + 93F cánh fix (v51, 0 lệch 6 + 8). Thư viện kiểu cửa lọc theo hệ đang chọn (`hopHe`, `mauTheoHe`). Mặt dựng 65 lộ đố / dấu đố (v52, `js/md65.js`, bộ `loai: 'MD65'`, 0 lệch 7 + 5). Tiếp theo theo sổ: lan can (HE=LC).
- **Kích thước cụm mặt cắt (anh chốt 21/12/2026):** cùng bộ mã = cùng một kích thước ở mọi nút / mọi bộ; chiều SÂU lấy số catalogue NCC (hệ 55 = 54,8), chiều MẶT đo nét làm tròn mm (`ve-bo.js` `ktCumChung`). Nhà Mai Nam = mẫu dự án SX trùng OPERA (v44).
- **Mọi ô chọn nhiều phương án phải có bộ lọc kiểu Excel** (`ganLoc`, tự gắn cho select ≥ 12 dòng); **mã vướng kỹ thuật phải cảnh báo** ngay trong danh sách (⚠ đỏ + lý do) và hỏi lại khi chọn (vd nẹp kính thường ≤ 12 mm mà chọn kính hộp 29 mm).
- **Bản in:** nét đạt chuẩn tối thiểu (nút nhôm 0,7 · khung/cánh 0,6 · nét đứt 0,5 · dim 0,35 pt), chữ không bị nét đè, mọi nút mặt cắt có dim, tiêu đề ghi TL; soát PDF (pypdfium2) trước khi giao / in.
- Cửa đi vẽ nhìn từ NGOÀI; mặt cắt 1-1 dùng chung nút 2-2 xoay 90°; mỗi dự án có dải hình bộ cửa để bóc trên hình.
- **Góc cắt cặp đối xứng:** thanh 45° 1 đầu SL chẵn tách 45x90 (trái) + 90x45 (phải) như OPERA (`tachGoc`). **LIST CẮT có mặt cắt NCC** ở dòng đầu mỗi mã.
- **Trước khi giao hồ sơ: chạy danh sách soát + sổ lỗi in v44c/v44d trong SO_GHI** (đếm trang theo sheet, render bản vẽ / bảng, không ẩn chữ, không trang lẻ).
