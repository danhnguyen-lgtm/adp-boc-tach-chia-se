# -*- coding: utf-8 -*-
"""GHÉP HỒ SƠ IN TRỌN BỘ (anh yêu cầu 19/12/2026): 1 file PDF gồm đủ phần xưởng cần, theo thứ tự:
  0. Bìa HSGC (COVER) → các trang TỔNG HỢP lên đầu (anh chốt 19/12/2026) → 9. phiếu gia công từng bộ + bản vẽ để cuối
  2. NHÔM CẦN CẮT: BOM-SX "TONG HOP" + LIST-CAT "IN1. THONG KE NHOM" + "IN5. DON HANG"
  3. LIST CẮT: LIST-CAT "IN2. LIST CAT" (+ "IN3. PHIEU DUYET", "IN4. TONG HOP MA")
  4. LƯU TỒN: LIST-CAT "IN6. DC MOI"
  5. KÍNH: BOM-SX "DN KINH"
  6. VẬT TƯ CẤP XƯỞNG: BOM-SX "DN XK" · 7. VẬT TƯ CẤP CÔNG TRÌNH: BOM-SX "DNXK CT"
  8. KIỂM TRA CHÉO list cắt: LIST-CAT "4.1 KIEM TRA CHEO"
Nhận trang theo tên sheet ở chân trang ("<tên sheet> · Trang n / N"). Không sửa file gốc, ghi file mới HO-SO-IN_<...>.pdf cùng thư mục.
Chạy: python -I ghep_ho_so_in.py <thư mục xuất (chứa HSGC_*.pdf, BOM-SX_*.pdf, LIST-CAT_*.pdf)>
"""
import sys, os, re, glob
import pypdfium2 as pdfium

# anh chốt 19/12/2026: TRANG TỔNG HỢP LÊN ĐẦU để xem tổng quan, phiếu + bản vẽ từng bộ để cuối
THU_TU = [
    ('HSGC', ['COVER'], '0. BÌA – danh mục bộ cửa'),
    ('BOM-SX', ['TONG HOP'], '2. NHÔM CẦN CẮT – tổng hợp'),
    ('LIST-CAT', ['IN1. THONG KE NHOM', 'IN5. DON HANG'], '2. NHÔM CẦN CẮT – thống kê / đơn hàng'),
    ('LIST-CAT', ['IN2. LIST CAT', 'IN3. PHIEU DUYET', 'IN4. TONG HOP MA'], '3. LIST CẮT'),
    ('LIST-CAT', ['IN6. DC MOI'], '4. LƯU TỒN (DC mới)'),
    ('BOM-SX', ['DN KINH'], '5. KÍNH'),
    ('BOM-SX', ['DN XK'], '6. VẬT TƯ CẤP XƯỞNG'),
    ('BOM-SX', ['DNXK CT'], '7. VẬT TƯ CẤP CÔNG TRÌNH'),
    ('LIST-CAT', ['4.1 KIEM TRA CHEO'], '8. KIỂM TRA CHÉO'),
    ('HSGC', 'TRU_COVER', '9. PHIẾU GIA CÔNG TỪNG BỘ + BẢN VẼ'),
]

def ten_sheet(page):
    t = page.get_textpage().get_text_range()
    m = re.findall(r'([^\r\n]+?)\s*·\s*Trang\s+\d+\s*/\s*\d+', t)
    return m[-1].strip() if m else ''

def main(d):
    tim = lambda p: (glob.glob(os.path.join(d, p + '_*.pdf')) or [None])[0]
    nguon = {k: tim(k) for k in ('HSGC', 'BOM-SX', 'LIST-CAT')}
    for k, v in nguon.items():
        if not v: sys.exit('THIẾU file ' + k + '_*.pdf trong ' + d)
    docs = {k: pdfium.PdfDocument(v) for k, v in nguon.items()}
    trang = {k: [ten_sheet(docs[k][i]) for i in range(len(docs[k]))] for k in docs}
    out = pdfium.PdfDocument.new(); muc = []
    for f, sheets, ten in THU_TU:
        if sheets == 'TRU_COVER': idx = [i for i, s in enumerate(trang[f]) if not s.upper().startswith('COVER')]; out.import_pages(docs[f], idx); muc.append((ten, len(idx), f)); continue
        idx = list(range(len(docs[f]))) if sheets is None else [i for i, s in enumerate(trang[f]) if any(s.upper().startswith(x.upper()) for x in sheets)]
        if sheets and not idx: muc.append((ten, 0, 'KHÔNG THẤY sheet ' + '/'.join(sheets))); continue
        if sheets:   # giữ thứ tự sheet như THU_TU
            idx = sorted(idx, key=lambda i: ([n for n, x in enumerate(sheets) if trang[f][i].upper().startswith(x.upper())] or [99])[0] * 10000 + i)
        out.import_pages(docs[f], idx); muc.append((ten, len(idx), f))
    ten_ra = os.path.basename(nguon['HSGC']).replace('HSGC_', 'HO-SO-IN_')
    ra = os.path.join(d, ten_ra); out.save(ra)
    print('RA:', ra, '·', len(out), 'trang')
    for t, n, g in muc: print(f'  {t}: {n} trang ({g})')

if __name__ == '__main__':
    main(sys.argv[1])
