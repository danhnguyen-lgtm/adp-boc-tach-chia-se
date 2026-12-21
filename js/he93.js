/* HỆ 93 VIỆT PHÁP SHAL XF93 – cửa sổ / cửa đi LÙA (anh duyệt port 21/12/2026).
 * Port macro anh Hậu (BOCTACH-BAOGIA.TEMPLATE.CHOT.xlsm 21/12/2026, modBocTachTuDong): L93_TS (thông số) · L93_DoCanh · L93_Build (khối L9K) · L93_Fix (khối L9F, chưa chia đố).
 * Quy tắc: data/he93-data.js (trích QUY TAC, không sửa tay). KHÔNG sửa engine.js: dùng ADPEngine.chayKhoi + bọc tinhBoCua / tongHop cho bộ door.loai = 'L93'.
 * Bộ L93: { loai:'L93', he:'93', cua:'DI'|'SO', nc:2|3|4, w, h, ft (cao fix trên), fd (cao fix dưới), ray:'B'|'L', kh:''|TG|CA|SO|P|DL|DN, ct:'T'|'P' (cánh trong, nhìn ngoài),
 *           dc:''|1..4 (đố cánh cửa đi), bx:''|'N'|'K' (bánh xe CMECH), mcd:'0'|'1' (tay Metro cố định CMECH), doday, pk, kinh, sl, ky_hieu }
 * Chưa làm (bước sau): chia đố fix tuỳ ý (L9O / L9N), fix trên vòm (V9*), fix hông (F9H), cửa sổ hệ 55 phía trên (D12), hệ 93F / 93T / 120 / 63. */
(function (root) {
  'use strict';
  const E = root.ADPEngine; if (!E) return;
  const NHAN = {
    cua: { DI: 'Cửa đi lùa', SO: 'Cửa sổ lùa' },
    ray: { B: 'Ray bằng', L: 'Ray lệch' },
    kh: { '': 'Mặc định (đi: tay gạt, sổ: chốt âm)', TG: 'Tay gạt đa điểm', CA: 'Chốt âm', SO: 'Khoá sò', P: 'Khoá P đa điểm', DL: 'Khoá D lớn (đa điểm)', DN: 'Khoá D nhỏ (đơn điểm)' },
    ct: { T: 'Trái', P: 'Phải' },
    dc: { '': 'Mặc định (D9008SD + D9009SD)', 1: 'Móc D9008SD + trơn D9009SD (mặt 85)', 2: 'Móc D1547 + trơn D1546 (mặt 50 / 62)', 3: 'Móc D9008SD (85) + trơn D1546 (62)', 4: 'Móc D1547 (50) + trơn D9009SD (85)' },
    bx: { '': 'Bánh xe theo kiểu khoá', N: 'Bánh xe E050015-A (nylon)', K: 'Bánh xe E050006 (hợp kim)' },
    mcd: { 0: 'Không tay Metro cố định', 1: 'Có tay Metro cố định' },
    /* hệ 120 – đúng chữ ô chọn Z202:Z214 / Z225:Z228 file anh Hậu */
    bo120: { '': 'Mặc định (2 cánh bộ 33, 3 cánh bộ 41, 4 cánh bộ 34)', 33: '2C - 2 Metro (bộ 33)', 39: '2C - 2 Metro (bộ 39)', 37: '2C - 1 Metro + 1 khoá 1 cụm móc (bộ 37)', 40: '2C - 1 Metro + 1 khoá 2 cụm móc (bộ 40)', 41: '3C - 3 ray, 2 Metro (bộ 41)', 42: '3C - 3 ray, 1 Metro + 1 khoá 2 cụm móc (bộ 42)', 34: '4C - 3 Metro (bộ 34)', 43: '4C - 3 Metro (bộ 43)', 38: '4C - 2 Metro + 1 khoá 1 cụm móc (bộ 38)', 44: '4C - 2 Metro + 1 khoá 2 cụm móc (bộ 44)', 35: '4C - 2 chốt âm đa điểm + 1 khoá (bộ 35)', 36: '4C - Tay London có khoá + 2 Metro (bộ 36)' },
    moc120: { '': 'Mặc định = TH2', 1: 'TH1 - 2 hèm tăng cứng ADM12011', 2: 'TH2 - 2 hèm móc ADM12012', 3: 'TH3 - ngoài ADM12011, trong ADM12012', 4: 'TH4 - trong + ngoài ADM12004 + ốp móc ADM12041' }
  };
  const so = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : NaN; };
  const ddChuan = v => { const n = so(v); return isFinite(n) ? (Math.abs(n - 2) < 1e-9 ? '2' : String(n)) : String(v || ''); };

  /* L93_TS + L93_DoCanh: đọc + kiểm thông số; trả { p, loi[], cb[] } */
  function thongSo(d) {
    if (String(d.he) === '63') return thongSo63(d);   /* hệ 63 cửa đi xếp trượt XF63 (macro X63_TS) */
    if (String(d.he) === '93T') return thongSo93T(d);   /* lùa treo 1 cánh (macro T93_TS) */
    if (String(d.he) === '93F') return thongSo93F(d);   /* lùa có 2 cánh biên cố định (macro F93_TS) */   /* hệ 63 cửa đi xếp trượt XF63 (macro X63_TS) */
    const loi = [], cb = [], p = {}, H120 = String(d.he) === '120';   /* hệ 120 LUXURY ADM12 (macro L12_*: dùng chung L93_TS / L93_Build) */
    const W = so(d.w), H = so(d.h); p.HE = H120 ? '120' : '93';
    if (!(W > 0 && H > 0)) loi.push('Nhập rộng W và cao H khung nhôm > 0.');
    p.W = W; p.H = H;
    p.CUA = d.cua === 'DI' || d.cua === 'SO' ? d.cua : ''; if (!p.CUA) loi.push('Chọn loại cửa: Cửa đi lùa / Cửa sổ lùa.');
    const nc = Number(d.nc); p.NC = [2, 3, 4].includes(nc) ? nc : 0; if (!p.NC) loi.push('Số cánh chọn 2, 3 hoặc 4.');
    const ft = so(d.ft) || 0, fd = so(d.fd) || 0;
    if (ft < 0 || fd < 0) loi.push('Cao fix trên / dưới phải ≥ 0.');
    p.FT = ft; p.FD = fd; p.CFT = ft > 0; p.CFD = fd > 0; p.HL = H - ft - fd;
    if (H > 0) { if (p.HL < 500) loi.push('Cao phần lùa = ' + p.HL + ' quá nhỏ (< 500 mm) – kiểm tra cao fix trên / dưới.');
      if (p.CFT && ft < 150) loi.push('Cao fix trên = ' + ft + ' < 150 mm – kiểm tra.');
      if (p.CFD && fd < 150) loi.push('Cao fix dưới = ' + fd + ' < 150 mm – kiểm tra.'); }
    p.RAY = d.ray === 'L' ? 'L' : 'B';
    if (p.RAY === 'L') { if (p.CUA === 'DI') loi.push('Ray lệch chỉ dùng cho cửa sổ lùa (cửa đi dùng ray bằng).'); if (p.NC === 3) loi.push('Ray lệch chỉ cho cửa sổ 2 / 4 cánh (3 cánh là hệ 3 ray).'); }
    const PK = String(d.pk || '').toUpperCase();
    p.KH = !H120 && d.kh && NHAN.kh[d.kh] != null ? d.kh : '';   /* hệ 120: ô khoá = bộ PK CMECH (L12_Kiem) */
    if (!p.KH) p.KH = p.CUA === 'DI' ? 'TG' : 'CA';
    if (p.KH === 'DL' && PK === 'KINLONG') loi.push('Kinlong chưa có mã khoá D đa điểm (Khoá D lớn) – chọn hãng DRAHO hoặc kiểu khoá khác.');
    if ((p.KH === 'SO' || p.KH === 'DN') && PK === 'CMECH' && !H120) loi.push('CMECH (BOM hệ Xingfa 93) không có ' + NHAN.kh[p.KH] + ' – chọn kiểu khoá khác hoặc hãng DRAHO / KINLONG.');
    p.CT = !H120 && d.ct === 'P' ? 'P' : 'T';
    const dd = ddChuan(d.doday); if (!H120 && !['1.2', '1.4', '1.8', '2'].includes(dd)) loi.push('Độ dày nhôm hệ 93 chọn 1.2 / 1.4 / 1.8 / 2.0 (catalogue XF93 không có ' + (d.doday || '–') + ').');
    if (!H120 && !['KINLONG', 'DRAHO', 'CMECH'].includes(PK)) loi.push('Hãng phụ kiện chọn KINLONG / DRAHO / CMECH.');
    // số lượng phụ kiện theo số cánh (bảng PK mẫu BOCTACH – Hậu chốt 01/12/2026)
    const BANG = { 2: [1, 2, 2, 1, 1], 3: [2, 2, 2, 2, 2], 4: [2, 3, 3, 2, 3] }[p.NC] || [0, 0, 0, 0, 0];
    [p.NK, p.NTG, p.NCA, p.NCD, p.NCN] = BANG;
    // trái / phải khoá: form nhìn từ ngoài → cánh trong TRÁI = khoá PHẢI (R); 3 / 4 cánh: 1 trái + 1 phải
    if (p.NC === 2) { if (p.CT === 'T') { p.NR = 1; p.NL = 0; } else { p.NR = 0; p.NL = 1; } } else if (p.NC > 2) { p.NR = 1; p.NL = 1; } else { p.NR = 0; p.NL = 0; }
    p.TG = p.KH === 'TG' ? '1' : '0';
    if ((p.KH === 'P' || p.KH === 'DL' || p.KH === 'DN') && p.CUA === 'DI' && p.NC > 0) {
      p.NK = 1; p.TG = '1'; p.NTG = p.NC === 4 ? 2 : 1;
      if (p.CT === 'T') { p.NR = 1; p.NL = 0; } else { p.NR = 0; p.NL = 1; } }
    // bánh xe / tay Metro cố định – cửa đi lùa CMECH (Hậu 05/12/2026)
    p.BX9 = p.KH === 'DL' ? 'K' : 'N'; p.MCD = '0';
    if (d.bx === 'N' || d.bx === 'K') { p.BX9 = d.bx; if (H120 || p.CUA !== 'DI' || PK !== 'CMECH') loi.push('Chọn bánh xe riêng chỉ dùng cho cửa đi lùa hệ 93 hãng CMECH – để "theo kiểu khoá".'); }
    if (String(d.mcd) === '1') { p.MCD = '1';
      if (H120 || p.CUA !== 'DI' || PK !== 'CMECH') loi.push('Tay Metro cố định chỉ dùng cho cửa đi lùa hệ 93 hãng CMECH.');
      else if (p.TG !== '1') loi.push('Kiểu khoá này không có tay Metro – bỏ chọn tay Metro cố định.'); }
    // L93_DoCanh: đố cánh (móc + trơn); cửa sổ cố định D1547 (50) + D1546 (62)
    if (H120) { kiem120(d, p, loi); return { p, loi, cb }; }
    p.DM9 = '85'; p.DT9 = '85';
    if (p.CUA !== 'DI') { p.DM9 = '50'; p.DT9 = '62'; }
    else if (d.dc) { const k = Number(d.dc); if (k >= 1 && k <= 4) { p.DM9 = ['85', '50', '85', '50'][k - 1]; p.DT9 = ['85', '62', '62', '85'][k - 1]; } else loi.push('Đố cánh cửa đi chọn trong danh sách.'); }
    if (root.ADPHe93MR && p.W > 0 && p.NC) root.ADPHe93MR.thongSoMR(d, p, loi, cb);   /* chia đố fix · vòm · fix hông (js/he93-mo-rong.js) */
    return { p, loi, cb };
  }

  /* L12_DayKinh: dày kính (mm) từ loại kính – kính hộp a-bA-c = tổng 3 lớp; còn lại số trước MM */
  function dayKinh(s) { const u = String(s || '').toUpperCase().trim(), i = u.indexOf(' | '), a = (i > 0 ? u.slice(0, i) : u).split('-'), v = x => parseFloat(String(x).replace(',', '.')) || 0;
    if (a.length >= 3 && /A\s*$/.test(a[1].trim()) && v(a[0]) > 0 && v(a[2]) > 0) return v(a[0]) + v(a[1]) + v(a[2]);
    const m = u.replace(/ MM/g, 'MM').match(/([0-9.,]+)MM/); return m ? v(m[1]) : 0; }
  const BO120 = { 33: 2, 39: 2, 37: 2, 40: 2, 41: 3, 42: 3, 34: 4, 43: 4, 38: 4, 44: 4, 35: 4, 36: 4 };
  /* L12_Kiem + L12_LeTS: hệ 120 chỉ cửa đi lùa ray bằng, CMECH; bộ PK (d.bo, trống = 33 / 41 / 34 theo số cánh); vị trí 2 cánh móc d.moc 1–4 (trống = TH2);
     nẹp theo dày kính (8–12 ADM6515 · 19–24 ADM6516 · 25–32 ADM6517); cánh nhỏ d.ls_nho (2 cánh), cánh lớn fix d.canh_fix = '1' (bộ 33 / 39), vị trí cánh nhỏ d.ls_vt T / P */
  function kiem120(d, p, loi) {
    if (p.CUA === 'SO') loi.push('Hệ 120 (S/LS120) chỉ có CỬA ĐI LÙA.');
    if (p.CFT || p.CFD || [d.vom_f, d.ftc_d, d.ftc_n, d.fdc_d, d.fdc_n].some(x => x !== '' && x != null)) loi.push('Hệ 120 (S/LS120) chưa có fix trên / fix dưới / vòm: bỏ trống cao fix, vòm, chia fix.');
    if (p.RAY !== 'B') loi.push('Hệ 120 (S/LS120) dùng ray bằng.');
    if (String(d.pk || '').toUpperCase() !== 'CMECH') loi.push('Hệ 120 (S/LS120): hãng phụ kiện chọn CMECH.');
    let nb = 0; const b = String(d.bo || '').trim();
    if (!b) nb = { 2: 33, 3: 41, 4: 34 }[p.NC] || 0; else if (BO120[+b]) { nb = +b; if (p.NC > 0 && BO120[nb] !== p.NC) loi.push('Bộ phụ kiện ' + nb + ' dành cho cửa ' + BO120[nb] + ' cánh, khác số cánh = ' + p.NC + '.'); } else loi.push('Hệ 120: bộ phụ kiện CMECH chọn trong danh sách.');
    p.BO = String(nb);
    const mc = String(d.moc || '').trim(); p.MOC = !mc ? '2' : ['1', '2', '3', '4'].includes(mc) ? mc : (loi.push('Hệ 120: kiểu vị trí 2 cánh móc chọn TH1–TH4.'), '2');
    const tk = dayKinh(d.kinh); p.NEP = tk >= 8 && tk < 13 ? '6515' : tk >= 19 && tk < 25 ? '6516' : tk >= 25 && tk <= 32 ? '6517' : (loi.push('Hệ 120: độ dày kính ' + tk + ' mm chưa có nẹp: kính đơn 8–12 mm ADM6515, kính hộp 19–24 mm ADM6516, 25–32 mm ADM6517.'), '0');
    p.KH = 'CM'; p.TG = '0';
    // L12_LeTS
    p.FH = false; p.LE = false; p.CF = false; p.CNV = d.ls_vt === 'T' ? 'T' : 'P';
    const a = d.ls_nho; if (a !== '' && a != null) { const lsN = so(a); if (!isFinite(lsN)) loi.push('Cánh nhỏ Ls phải là số mm (trống = 2 cánh bằng nhau).'); else if (p.NC !== 2) loi.push('Cánh nhỏ Ls chỉ dùng cho cửa 2 cánh – bỏ trống.');
      else { const ch = p.MOC === '4' ? 94.7 : 39.28, lsL = p.W - 65 + ch - lsN; if (lsN < 400 || lsL < 400) loi.push('Cánh nhỏ ' + lsN + ' / cánh lớn ' + Math.round(lsL * 100) / 100 + ' mm – mỗi cánh phải ≥ 400.'); else Object.assign(p, { LE: true, LSN: lsN, LSL: lsL, CHONG: String(ch) }); } }
    if (String(d.canh_fix) === '1') { if (p.NC !== 2) loi.push('Cánh lớn fix chỉ dùng cho cửa 2 cánh.'); else if (p.BO !== '33' && p.BO !== '39') loi.push('Cánh lớn fix: chỉ dùng bộ CMECH 33 / 39 (2 Metro); bộ có khoá với cánh fix CHỜ XÁC NHẬN – chọn lại bộ PK.'); else { p.CF = true; p.BO = p.BO + 'F'; } } }
  /* HỆ 63 CỬA ĐI XẾP TRƯỢT Việt Pháp SHAL XF63 (macro X63_TS / X63_Xep, Hậu chốt 05/12/2026; anh "Làm hệ 63" 21/12/2026):
     số cánh 2–5 (cánh bằng nhau, khe 7), kiểu xếp d.xep "a-b" = a cánh xếp trái + b cánh xếp phải nhìn từ ngoài (trống = mẫu: 2→2-0, 3→3-0, 4→3-1, 5→5-0),
     ray nổi XF607, khoá đơn điểm, hướng mở d.mo chỉ ghi chú; PK KINLONG / DRAHO; chưa có fix / vòm / fix hông. Cánh vượt khuyến cáo Kinlong (2400 / 800 / 60 kg) → cảnh báo. */
  const XEP63 = [[2, 0], [0, 2], [3, 0], [0, 3], [2, 1], [1, 2], [3, 1], [1, 3], [2, 2], [4, 0], [0, 4], [5, 0], [0, 5], [4, 1], [1, 4], [3, 2], [2, 3]];
  const tenXep = (a, b) => 'Xếp ' + (a && b ? a + ' trái + ' + b + ' phải' : a ? a + ' trái' : b + ' phải');
  function thongSo63(d) {
    const loi = [], cb = [], W = so(d.w), H = so(d.h);
    const p = { HE: '63', VOM: false, FH: false, CFT: false, CFD: false, COL: false, FT: 0, FD: 0, CUA: 'DI', RAY: 'N', KH: 'XT', CT: 'T', TG: '0', MO: d.mo === 'VAO' ? 'VAO' : 'RA', NK: 0, NR: 0, NL: 0, NTG: 0, NCA: 0, NCD: 0, NCN: 0, W, H, HL: H };
    if (!(W > 0 && H > 0)) loi.push('Nhập rộng W và cao H khung nhôm > 0.');
    const nc = Number(d.nc); p.NC = [2, 3, 4, 5].includes(nc) ? nc : 0; if (!p.NC) loi.push('Hệ 63: số cánh chọn 2, 3, 4 hoặc 5.');
    if ((so(d.ft) || 0) > 0 || (so(d.fd) || 0) > 0 || [d.vom_f, d.ftc_d, d.ftc_n, d.fdc_d, d.fdc_n, d.fh_vt].some(x => x !== '' && x != null)) loi.push('Hệ 63 chưa có fix trên / fix dưới / vòm / fix hông: bỏ trống.');
    let a = 0, b = 0; const xs = String(d.xep || '').trim();
    if (!xs) [a, b] = { 2: [2, 0], 3: [3, 0], 4: [3, 1], 5: [5, 0] }[p.NC] || [0, 0];
    else { const m = xs.match(/^(\d)-(\d)$/), k = m ? XEP63.findIndex(x => x[0] === +m[1] && x[1] === +m[2]) : -1; if (k < 0) loi.push('Hệ 63: kiểu xếp chọn trong danh sách.'); else [a, b] = XEP63[k]; }
    if (p.NC && xs && a + b !== p.NC) loi.push('Hệ 63: kiểu xếp ' + tenXep(a, b) + ' có ' + (a + b) + ' cánh, khác số cánh = ' + p.NC + '.');
    p.NT = a; p.NP = b; p.NB = (a > 0 ? 1 : 0) + (b > 0 ? 1 : 0); p.XEP = tenXep(a, b);
    const PK = String(d.pk || '').toUpperCase(); if (PK !== 'KINLONG' && PK !== 'DRAHO') loi.push('Hệ 63: hãng phụ kiện chọn KINLONG / DRAHO (CMECH chưa có định mức xếp trượt).');
    if (W > 0 && H > 0 && p.NC) {
      const cw = (W - 39 * 2 - 7 * (p.NC + 1)) / p.NC, ch = H - 108; p.CW = cw; p.CH = ch;
      if (cw - 120 < 200) loi.push('Hệ 63: kính cánh rộng ' + Math.round((cw - 120) * 10) / 10 + ' mm < 200 mm (W nhỏ so với số cánh).');
      if (ch - 120 < 300) loi.push('Hệ 63: kính cánh cao ' + Math.round((ch - 120) * 10) / 10 + ' mm < 300 mm (H quá nhỏ).');
      const tk = dayKinh(d.kinh) || 8, kg = 2.5 * tk * (cw - 120) * (ch - 120) / 1e6 + 2 * (cw + ch) / 1000 * 1.254 + (2 * (ch - 145) + 2 * (cw - 101)) / 1000 * 0.224; p.KG = kg;
      const v = []; if (ch > 2400) v.push('cao cánh ' + Math.round(ch * 10) / 10 + ' > 2400'); if (cw > 800) v.push('rộng cánh ' + Math.round(cw * 10) / 10 + ' > 800'); if (kg > 60) v.push('cánh nặng ~' + Math.round(kg * 10) / 10 + ' kg > 60');
      if (v.length) cb.push('VƯỢT KHUYẾN CÁO CÁNH Kinlong (cao 2400, rộng 800 mm, 60 kg): ' + v.join('; ')); }
    return { p, loi, cb }; }
  /* HỆ 93T – CỬA ĐI LÙA TREO 1 CÁNH XF93 (macro T93_TS, Hậu chốt 18/12/2026; anh "Làm 93T + 93F" 21/12/2026):
     w = thông thuỷ ô, h = từ mặt bắt ray (đáy thép hộp / dầm / tường) xuống sàn; cánh = W + bản đứng − 12, cao H − 56.
     d.dt '62' D1546 | '85' D9009SD (đứng cánh) · d.nd '61' D1545 vuông | '62' D1546 45° | '85' D9009SD 45° (ngang dưới) · d.lr / d.lh 'T' tường | 'S' thép hộp
     (ray treo / thanh D1548) · d.kh CA | P | DL | DN · d.tk 'P' tay khoá phải | 'T' trái · PK KINLONG / DRAHO / CMECH. Ray treo NS-T145 = mã Nam Sung (VÀNG, chờ anh). */
  function thongSo93T(d) {
    const loi = [], cb = [], W = so(d.w), H = so(d.h);
    const p = { HE: '93T', VOM: false, FH: false, CFT: false, CFD: false, COL: false, FT: 0, FD: 0, CUA: 'DI', RAY: 'T', CT: 'T', TG: '0', NC: 1, W, H, HL: H, NK: 1, NR: 0, NL: 0, NTG: 0, NCA: 1, NCD: 0, NCN: 0 };
    if (!(W > 0 && H > 0)) loi.push('Lùa treo: nhập W = thông thuỷ ô, H = từ mặt bắt ray (đáy thép hộp / dầm) xuống sàn (mm).');
    p.DT9 = String(d.dt) === '85' ? '85' : '62'; const t = +p.DT9;
    p.ND9 = ['61', '62', '85'].includes(String(d.nd)) ? String(d.nd) : '61';
    if ((so(d.ft) || 0) > 0 || (so(d.fd) || 0) > 0 || [d.vom_f, d.ftc_d, d.ftc_n, d.fdc_d, d.fdc_n, d.fh_vt].some(x => x !== '' && x != null)) loi.push('Lùa treo chưa có fix / vòm / fix hông: bỏ trống.');
    p.LR = d.lr === 'S' ? 'S' : 'T'; p.LH = d.lh === 'S' ? 'S' : 'T';
    p.KH = ['CA', 'P', 'DL', 'DN'].includes(d.kh) ? d.kh : 'CA';
    if (d.tk === 'T') { p.NR = 0; p.NL = 1; } else { p.NR = 1; p.NL = 0; }
    const PK = String(d.pk || '').toUpperCase();
    if (!['KINLONG', 'DRAHO', 'CMECH'].includes(PK)) loi.push('Hãng phụ kiện chọn KINLONG / DRAHO / CMECH.');
    if (p.KH === 'DL' && PK === 'KINLONG') loi.push('Kinlong chưa có mã khoá D đa điểm – chọn hãng DRAHO / CMECH hoặc khoá khác.');
    if (p.KH === 'DN' && PK === 'CMECH') loi.push('CMECH không có khoá D đơn điểm – chọn hãng DRAHO / KINLONG hoặc khoá khác.');
    const dd = ddChuan(d.doday); if (!['1.2', '1.4', '1.8', '2'].includes(dd)) loi.push('Độ dày nhôm hệ 93 chọn 1.2 / 1.4 / 1.8 / 2.0 (catalogue XF93 không có ' + (d.doday || '–') + ').');
    if (W > 0 && H > 0) { p.CW = W + t - 12; p.CH = H - 56; if (W < 300) loi.push('Lùa treo: thông thuỷ W = ' + W + ' < 300 mm.'); if (H - 56 < 1000) loi.push('Lùa treo: cao cánh H − 56 = ' + (H - 56) + ' < 1000 mm.'); }
    return { p, loi, cb }; }
  /* HỆ 93F – CỬA ĐI LÙA CÓ 2 CÁNH BIÊN CỐ ĐỊNH XF93, Draho (macro F93_TS + F93_Khoa, Hậu chốt 19/12/2026):
     d.nc 4 = D1 (fix | lùa | lùa | fix, 2 ray) | 6 = D2 (fix | 4 lùa | fix, 3 ray) · d.nd '61' D1545 | '71' D1555 · khoá từng cánh d.k1..d.k6 (TG CA SO P DL DN, trống = không),
     chỉ lắp trên thanh trơn (D1546 biên fix / D2416 giữa – D2416 mã Tung Yang, VÀNG); D2 cánh 2, 5 không lắp khoá · d.lr ray dưới 3 ray '40' tiêu chuẩn | '28' Radisson (chỉ D2) · PK DRAHO. */
  const tron93F = (nc, i) => nc === 4 ? (i === 1 || i === 3 ? 'T' : 'P') : (i === 1 || i === 4 ? 'T' : i === 3 || i === 6 ? 'P' : '');
  function thongSo93F(d) {
    const loi = [], cb = [], W = so(d.w), H = so(d.h);
    const p = { HE: '93F', VOM: false, FH: false, CFT: false, CFD: false, COL: false, FT: 0, FD: 0, CUA: 'DI', RAY: 'B', CT: 'T', TG: '0', KH: '', F9F: true, LR: '', LH: '', W, H, HL: H, NK: 0, NR: 0, NL: 0, NTG: 0, NCA: 0, NCD: 0, NCN: 0 };
    if (!(W > 0 && H > 0)) loi.push('Nhập rộng W và cao H khung bao > 0.');
    const nc = Number(d.nc) === 6 ? 6 : 4; if (d.nc && ![4, 6].includes(Number(d.nc))) loi.push('Lùa có cánh fix: loại cửa chọn D1 4 cánh 2 ray / D2 6 cánh 3 ray.');
    p.NC = nc; p.NB = nc - 2; p.NCD = nc === 6 ? 4 : 2; p.NCN = nc - 1;
    p.ND9 = String(d.nd) === '71' ? '71' : '61';
    for (let i = 1; i <= 6; i++) { let lk = String(d['k' + i] || '').trim(); if (lk && !['TG', 'CA', 'SO', 'P', 'DL', 'DN'].includes(lk)) { loi.push('Khoá cánh ' + i + ' chọn trong danh sách.'); lk = ''; }
      if (i > nc && lk) { loi.push('Cửa ' + nc + ' cánh: bỏ trống khoá cánh ' + i + '.'); lk = ''; }
      if (lk && !tron93F(nc, i)) { loi.push('Cánh ' + i + ' (2 đứng móc D1547 + D1637) không có thanh trơn để lắp khoá – bỏ trống.'); lk = ''; }
      p['K' + i] = lk; }
    if ((so(d.ft) || 0) > 0 || (so(d.fd) || 0) > 0 || [d.vom_f, d.ftc_d, d.ftc_n, d.fdc_d, d.fdc_n, d.fh_vt].some(x => x !== '' && x != null)) loi.push('Lùa có cánh fix chưa có fix trên / dưới / hông: bỏ trống.');
    if (nc === 6) p.LR = String(d.lr) === '28' ? '28' : '40';
    if (String(d.pk || '').toUpperCase() !== 'DRAHO') loi.push('Lùa có cánh fix: hãng phụ kiện chỉ có DRAHO.');
    const dd = ddChuan(d.doday); if (!['1.2', '1.4', '1.8', '2'].includes(dd)) loi.push('Độ dày nhôm hệ 93 chọn 1.2 / 1.4 / 1.8 / 2.0 (catalogue XF93 không có ' + (d.doday || '–') + ').');
    if (W > 0 && H > 0) { const hC = nc === 4 ? H - 45 : H - 45 - +p.LR + 20; p.HC = hC; if (W < 1600) loi.push('Lùa có cánh fix: W = ' + W + ' < 1600 mm.'); if (hC < 1000) loi.push('Lùa có cánh fix: cao cánh = ' + hC + ' < 1000 mm.'); }
    return { p, loi, cb }; }
  /* F93_Khoa: 1 thể hiện khối L9Q / loại khoá có chọn */
  function khoa93F(p) { const out = [];
    for (const k of ['TG', 'CA', 'SO', 'P', 'DL', 'DN']) { let c = 0, nr = 0, nl = 0; for (let i = 1; i <= p.NC; i++) if (p['K' + i] === k) { c++; if (tron93F(p.NC, i) === 'T') nr++; else nl++; }
      if (c) out.push({ KH: k, TG: k === 'TG' ? '1' : '0', CUA: 'DI', NC: String(p.NC), NK: String(c), NR: String(nr), NL: String(nl), KR: nr ? '1' : '0', KL: nl ? '1' : '0', NTG: k === 'TG' ? String(c) : '0', NCA: k === 'CA' ? String(c) : '0' }); }
    return out; }
  const HE93X = { '120': '120', '63': '63', '93T': '93T', '93F': '93F' };
  function ctxChung(d) { return { HE: HE93X[String(d.he)] || '93', HANG: 'VIỆT PHÁP SHAL', DODAY: String(d.he) === '120' || String(d.he) === '63' ? '2' : ddChuan(d.doday),   /* hệ 120: macro gán DODAY 2.0 */ KINH: d.kinh, PK: String(d.pk || '').toUpperCase(), DUNG3740: '0', GW: so(d.w), GH: so(d.h) }; }
  /* macro ToRef: chữ W / H đứng trần (không trong {}) = ô biến W, H TỔNG của bộ (D_W, D_H) – vd vít lắp đặt C9_L1 =2*(ROUNDUP(H/500,0)+1)+…
     → đổi thành {GW} / {GH} (1 lần khi nạp). Trong {} giữ nguyên (biến của khối). */
  let QT = null;
  function quyTac() { if (QT) return QT; const tran = s => String(s || '').split(/(\{[^}]*\})/).map(t => /^\{/.test(t) ? t : t.replace(/(^|[^A-Za-z0-9_$])([WH])(?![A-Za-z0-9_(])/g, (m, a, b) => a + (b === 'W' ? '{GW}' : '{GH}'))).join('');
    /* CHOOSE(k, a, b, …) của Excel (quy tắc hệ 63) → IF lồng – engine không có CHOOSE, so sánh dùng < (evalExpr không nhận =) */
    const chon = s => { let t = String(s || ''), i; while ((i = t.toUpperCase().indexOf('CHOOSE(')) >= 0) { let j = i + 7, sau = 1, cur = '', ar = [];
        for (; j < t.length && sau > 0; j++) { const c = t[j]; if (c === '(') sau++; if (c === ')') { sau--; if (!sau) break; } if (c === ',' && sau === 1) { ar.push(cur); cur = ''; } else cur += c; } ar.push(cur);
        const k = ar[0], vs = ar.slice(1); let e = vs[vs.length - 1]; for (let q = vs.length - 2; q >= 0; q--) e = 'IF((' + k + ')<' + (q + 1.5) + ',' + vs[q] + ',' + e + ')'; t = t.slice(0, i) + '(' + e + ')' + t.slice(j + 1); } return t; };
    QT = root.ADP_HE93.rules.map(r => Object.assign({}, r, { ct: chon(tran(r.ct)), sl: chon(tran(r.sl)) })); return QT; }

  /* L93_Build + L93_Fix (không chia): chạy khối L9K + L9F fix trên / dưới */
  function tinh(d, dataGoc) {
    const out = { nhom: [], kinh: [], vt: [], loi: [], canh_bao: [], bien: {}, o_con: [] };
    const D93 = root.ADP_HE93; if (!D93) { out.loi.push('Chưa nạp dữ liệu hệ 93 (data/he93-data.js).'); return out; }
    if (d.kinh === '' || d.kinh == null) out.loi.push('Chọn loại kính.');
    const { p, loi, cb } = thongSo(d); loi.forEach(m => out.loi.push(m)); cb.forEach(m => out.canh_bao.push(m));
    if (out.loi.length) return out;
    const data = Object.assign({}, dataGoc, { rules: quyTac() }), g = ctxChung(d);
    const ctxK = Object.assign({}, g, { W: p.W, H: p.VOM ? p.HL : p.H, HD: p.HL, WD: p.W, NC: p.NC, NC2: 2 * p.NC, NCM: p.NC - 1, N: 1, VM: p.VOM ? '1' : '0', FH: p.FH ? '1' : '0', CUA: p.CUA, RAY: p.RAY, R3: p.NC === 3 ? '1' : '0', KH: p.KH, CT: p.CT,
      NK: p.NK, NR: p.NR, NL: p.NL, NTG: p.NTG, NCA: p.NCA, NCD: p.NCD, NCN: p.NCN, KR: p.NR > 0 ? '1' : '0', KL: p.NL > 0 ? '1' : '0', TG: p.TG, DM9: p.DM9, DT9: p.DT9, BX9: p.BX9, MCD: p.MCD }, p.HE === '120' ? { BO: p.BO, NEP: p.NEP, MOC: p.MOC, LE: p.LE ? '1' : '0', CF: p.CF ? '1' : '0', L1: p.LE ? p.W - 65 + +p.CHONG - p.LSN : '', L2: p.LE ? p.LSN : '' } : p.HE === '63' ? { NB: p.NB, NT: p.NT, NP: p.NP, MO: p.MO } : p.HE === '93T' ? { ND9: p.ND9, LR: p.LR, LH: p.LH } : p.HE === '93F' ? { NB: p.NB, ND9: p.ND9, LR: p.LR, LH: p.LH } : {});
    out.bien = Object.assign({}, ctxK, { FT: p.FT, FD: p.FD, HL: p.HL });
    E.chayKhoi(data, ['L9K'], ctxK, out);
    if (p.HE === '63' || p.HE === '93T') { /* hệ 63 / lùa treo: chỉ khối L9K, chưa có fix */ }
    else if (p.HE === '93F') khoa93F(p).forEach(q => E.chayKhoi(data, ['L9Q'], Object.assign({}, g, { W: p.W, H: p.H, HD: p.H }, q), out));   /* F93_Khoa: khối L9Q mỗi loại khoá */
    else if (root.ADPHe93MR) root.ADPHe93MR.chayFixVaVom(p, g, (khoi, ctx) => E.chayKhoi(data, khoi, ctx, out));
    else { const fix = (cao, vt, lo) => E.chayKhoi(data, ['L9F'], Object.assign({}, g, { W: p.W, H: cao, NC: p.NC, NC2: 2 * p.NC, NCM: p.NC - 1, N: 1, R3: p.NC === 3 ? '1' : '0', VT: vt, LOAI: lo, CH: '0', CDD: '0', CDN: '0', NDD: '0', NDN: '0', LDD: '0', LDN: '0' }), out);
      if (p.CFT) fix(p.FT, 'fix trên', 'T'); if (p.CFD) fix(p.FD, 'fix dưới', 'D'); }
    for (const l of out.nhom) if (!(l.len > 0)) out.canh_bao.push('Thanh ' + l.ma + ' (' + l.id + ') dài ' + (+l.len).toFixed(1) + ' mm ≤ 0 – kiểm tra kích thước.');
    for (const l of out.kinh) if (!(l.w > 0 && l.h > 0)) out.canh_bao.push('Kính (' + l.id + ') kích thước ≤ 0 – kiểm tra kích thước.');
    return out;
  }

  // tên kiểu như macro L93_Ten: "Cửa đi lùa 4 cánh hệ 93 + fix trên – Ray lệch"
  function ten(d) { const { p } = thongSo(d);
    if (p.HE === '93T') return 'Cửa đi lùa treo 1 cánh hệ 93 – đứng ' + (p.DT9 === '85' ? 'D9009SD' : 'D1546') + ' – ngang dưới ' + ({ 62: 'D1546', 85: 'D9009SD' }[p.ND9] || 'D1545');
    if (p.HE === '93F') { const KN = { TG: 'tay gạt đa điểm', CA: 'khoá âm', SO: 'khoá sò', P: 'khoá P', DL: 'khoá D lớn', DN: 'khoá D nhỏ' }, ks = []; for (let i = 1; i <= p.NC; i++) if (p['K' + i]) ks.push('C' + i + ' ' + KN[p['K' + i]]);
      return (p.NC === 6 ? 'Cửa đi lùa 6 cánh 3 ray' : 'Cửa đi lùa 4 cánh 2 ray') + ' có 2 cánh biên cố định hệ 93 – ngang dưới ' + (p.ND9 === '71' ? 'D1555' : 'D1545') + (p.NC === 6 ? (p.LR === '28' ? ' – ray Radisson' : ' – ray tiêu chuẩn') : '') + ' – khoá: ' + (ks.join(', ') || 'không khoá'); }
    if (p.HE === '63') return 'Cửa đi xếp trượt ' + (p.NC || '?') + ' cánh hệ 63 – ' + p.XEP + ' – ' + (p.MO === 'VAO' ? 'Mở vào' : 'Mở ra'); return (NHAN.cua[p.CUA] || 'Lùa') + ' ' + (p.NC || '?') + ' cánh hệ 93' + (p.CFT ? (p.VOM ? ' + fix trên vòm' : ' + fix trên') : '') + (p.FH ? ' + fix hông' : '') + (p.CFD ? ' + fix dưới' : '') + (p.RAY === 'L' ? ' – Ray lệch' : ''); }

  // ---- bọc engine (chỉ bộ L93; bộ khác đi đường cũ) – nạp TRƯỚC ma-mat-dung.js để lớp đổi mã / góc riêng bộ bọc được cả bộ L93
  const tinhGoc = E.tinhBoCua, tongGoc = E.tongHop;
  E.tinhBoCua = function (door, data) { return door && door.loai === 'L93' ? tinh(door, data) : tinhGoc.apply(this, arguments); };
  E.tongHop = function (project, data) {
    const ds = (project && project.doors) || [];
    if (!ds.some(x => x && x.loai === 'L93')) return tongGoc.apply(this, arguments);
    const res = tongGoc.call(this, Object.assign({}, project, { doors: ds.filter(x => x.loai !== 'L93') }), data), map = new Map(res.cua.map(c => [c.door, c]));
    for (const d of ds.filter(x => x.loai === 'L93')) {
      const r = tinh(d, data), q = Number(d.sl) || 1; map.set(d, { door: d, r });
      r.loi.forEach(m => res.loi.push((d.ky_hieu || '?') + ': ' + m)); r.canh_bao.forEach(m => res.canh_bao.push((d.ky_hieu || '?') + ': ' + m));
      for (const l of r.nhom) { const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len, gg = res.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] }; gg.n += l.n * q; gg.tu.push(d.ky_hieu); res.nhom.set(k, gg); }
      for (const l of r.kinh) { const w = Math.round(l.w), h = Math.round(l.h), k = l.loai + '|' + w + '|' + h, gg = res.kinh.get(k) || { ten: l.loai || l.ten, w, h, n: 0, tu: [] }; gg.n += l.n * q; gg.tu.push(d.ky_hieu); res.kinh.set(k, gg); }
      for (const l of r.vt) { const k = l.tb + '|' + l.ma + '|' + l.dvt, gg = res.vt.get(k) || { tb: l.tb, ma: l.ma, ten: l.ten, dvt: l.dvt, ncc: l.ncc, qty: 0 }; gg.qty += l.qty * q; res.vt.set(k, gg); }
    }
    res.cua = ds.map(d => map.get(d)).filter(Boolean);   // giữ thứ tự bộ như dự án
    return res;
  };
  root.ADPHe93 = { thongSo, tinh, ten, NHAN };
})(typeof window !== 'undefined' ? window : globalThis);
