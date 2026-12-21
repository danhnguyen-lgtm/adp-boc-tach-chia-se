/* Xuất Excel theo cấu trúc file gốc BOCTACH-BAOGIA: phiếu gia công từng bộ cửa (HSGC), TỔNG HỢP NHÔM,
 * PHIẾU ĐỀ NGHỊ XUẤT KHO NHÔM, ĐỀ NGHỊ ĐẶT HÀNG KÍNH, ĐỀ NGHỊ XUẤT KHO PHỤ KIỆN, VẬT TƯ CÔNG TRƯỜNG, BOQ (giá).
 * Mỗi nhóm file ứng với một quyền: hsgc / bom_sx / xem_gia. Không tự bịa số: ô chưa có dữ liệu để trống.
 */
(function (root) {
  'use strict';
  const E = root.ADPEngine, X = root.ADPXlsx;
  const CTY = 'CÔNG TY CỔ PHẦN AN ĐỨC PHÁT WINDOWS';
  const dmy = iso => { const m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || ''); };
  const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
  const C = (v, s) => ({ v, s });
  const blanks = (n, s) => Array.from({ length: n }, () => C('', s));

  function head(P, tieuDe, ncol, so) {
    const rows = [[C(CTY, 'bold')], [C(tieuDe, 'title')]];
    const m = ['A1:' + X.colName(ncol - 1) + '1', 'A2:' + X.colName(ncol - 1) + '2'];
    rows.push([C('Công trình:', 'lab'), '', C(P.ten || '', 'def')]);
    rows.push([C('Địa chỉ:', 'lab'), '', C(P.dia_chi || '', 'def')]);
    rows.push([C('Ngày lập:', 'lab'), '', C(dmy(P.ngay), 'def'), '', '', C('Số: ' + (so || ''), 'def')]);
    return { rows, merges: m, heights: { 1: 30 } };
  }
  const ky = (n, tr) => [C('Người đề nghị', 'boldc'), '', C('Người kiểm tra', 'boldc'), '', C('Trưởng bộ phận', 'boldc'), '', C('Thủ kho / giao hàng', 'boldc'), '', C('Người nhận hàng', 'boldc')].slice(0, n || 9);
  // Dòng ký chia đều trong bề rộng bảng (nCol cột), mỗi ô ký gộp ô + canh giữa – không tràn / cắt chữ (anh nhắc 18/12/2026)
  const KY5 = ['Người đề nghị', 'Người kiểm tra', 'Trưởng bộ phận', 'Thủ kho / giao hàng', 'Người nhận hàng'];
  const cotTen = i => String.fromCharCode(65 + i);
  function dongKy(rows, merges, nCol, ten) {
    ten = ten || KY5; const k = ten.length, r1 = rows.length + 2, r2_ = r1 + 1, a = [], b = []; let c = 0;
    for (let i = 0; i < k; i++) { const sz = Math.ceil((nCol - c) / (k - i)); a[c] = C(ten[i], 'boldc'); b[c] = C('(ký, ghi rõ họ tên)', 'italc');
      if (sz > 1) merges.push(cotTen(c) + r1 + ':' + cotTen(c + sz - 1) + r1, cotTen(c) + r2_ + ':' + cotTen(c + sz - 1) + r2_); c += sz; }
    for (let i = 0; i < nCol; i++) { if (a[i] === undefined) a[i] = ''; if (b[i] === undefined) b[i] = ''; }
    rows.push([], a, b);
  }

  // ---------- COVER ----------
  function sheetCover(P, TONG) {
    const rows = [[C(CTY, 'bold')], [C('HỒ SƠ BÓC TÁCH - BOM SẢN XUẤT - GIA CÔNG', 'title')], [],
      [C('Công trình:', 'lab'), C(P.ten || '', 'def')], [C('Địa chỉ:', 'lab'), C(P.dia_chi || '', 'def')], [C('Chủ đầu tư / Tổng thầu:', 'lab'), C(P.chu_dau_tu || '', 'def')],
      [C('Người lập:', 'lab'), C(P.nguoi_lap || '', 'def')], [C('Ngày lập:', 'lab'), C(dmy(P.ngay), 'def')],
      [C('Hệ nhôm:', 'lab'), C('Việt Pháp SHAL hệ ' + heHien(P, P.he), 'def')], [C('Độ dày nhôm (mm):', 'lab'), C(P.doday, 'def')], [C('Màu sơn:', 'lab'), C(P.mau || '', 'def')],
      [C('Hãng phụ kiện:', 'lab'), C(P.pk, 'def')], [C('Ghi chú:', 'lab'), C(P.ghi_chu || '', 'wrap')], [],
      [C('DANH MỤC BỘ CỬA', 'sub')],
      [C('STT', 'hdr'), C('Ký hiệu', 'hdr'), C('Loại', 'hdr'), C('Rộng (mm)', 'hdr'), C('Cao (mm)', 'hdr'), C('Số cánh', 'hdr'), C('SL (bộ)', 'hdr'), C('DT (m²)', 'hdr')]];
    let tsl = 0, tdt = 0;
    TONG.cua.forEach(({ door }, i) => { const dt = door.w * door.h / 1e6 * door.sl; tsl += door.sl; tdt += dt;
      rows.push([C(i + 1, 'cellc'), C(door.ky_hieu, 'code'), C(tenLoaiBo(door, P), 'cell'), C(door.w, 'int'), C(door.h, 'int'), C(door.nc, 'cellc'), C(door.sl, 'cellc'), C(r2(dt), 'num2')]); });
    rows.push([C('TỔNG', 'tot'), '', '', '', '', '', C(tsl, 'tot2'), C(r2(tdt), 'tot2')]);
    rows.push([], [C('Ghi chú: các điểm ghi CHỜ XÁC NHẬN trong PM chưa được anh Hậu chốt; số liệu chỉ dùng tham khảo cho đến khi chốt.', 'note')]);
    return { name: 'COVER', widths: [22, 16, 36, 12, 12, 10, 10, 12], rows, merges: ['A1:H1', 'A2:H2', 'A' + (rows.length) + ':H' + rows.length], heights: { 1: 30 } };
  }

  // ---------- Phiếu gia công từng bộ cửa (HSGC) ----------
  function sheetDoor(P, door, r) {
    const W = [7, 14, 40, 13, 13, 13, 26];
    const rows = [[C(CTY, 'bold')], [C('PHIẾU GIA CÔNG - ' + tenLoaiBo(door, P).toUpperCase(), 'title')], []];
    const kv = (k, v) => [C(k, 'lab'), '', C(v, 'def')];
    const info = [['Công trình:', P.ten || ''], ['Ký hiệu:', door.ky_hieu], ['Hệ thống:', 'Việt Pháp SHAL hệ ' + door.he], ['Số lượng:', door.sl + ' bộ'],
      ['Rộng W × Cao H (mm):', door.w + ' × ' + door.h], ['Số cánh:', String(door.nc)], ['Độ dày nhôm:', door.doday + ' mm'], ['Màu sơn:', P.mau || ''],
      ['Loại kính:', door.kinh], ['Hãng phụ kiện:', door.pk], ['Ngày lập:', dmy(P.ngay)]];
    const merges = ['A1:G1', 'A2:G2'];
    info.forEach(([k, v]) => { rows.push(kv(k, v)); const n = rows.length; merges.push(`A${n}:B${n}`, `C${n}:G${n}`); });
    rows.push([]);
    rows.push([C('1. NHÔM CẮT', 'sub')]);
    rows.push([C('STT', 'hdr'), C('Mã', 'hdr'), C('Tên gọi', 'hdr'), C('Dài (mm)', 'hdr'), C('SL / bộ', 'hdr'), C('SL tổng', 'hdr'), C('Ghi chú cắt', 'hdr')]);
    r.nhom.forEach((l, i) => rows.push([C(i + 1, 'cellc'), C(l.ma, 'code'), C(l.ten, 'cell'), C(r1(l.len), 'num2'), C(l.n, 'int'), C(l.n * door.sl, 'int'), C(l.gc, 'cell')]));
    rows.push([]);
    rows.push([C('2. KÍNH', 'sub')]);
    rows.push([C('STT', 'hdr'), C('', 'hdr'), C('Loại kính', 'hdr'), C('Rộng (mm)', 'hdr'), C('Cao (mm)', 'hdr'), C('SL / bộ', 'hdr'), C('SL tổng', 'hdr')]);
    r.kinh.forEach((l, i) => rows.push([C(i + 1, 'cellc'), C('', 'cell'), C(l.ten, 'cell'), C(r1(l.w), 'num2'), C(r1(l.h), 'num2'), C(l.n, 'int'), C(l.n * door.sl, 'int')]));
    rows.push([]);
    rows.push([C('3. PHỤ KIỆN / VẬT TƯ XƯỞNG', 'sub')]);
    rows.push([C('STT', 'hdr'), C('Mã', 'hdr'), C('Tên vật tư', 'hdr'), C('ĐVT', 'hdr'), C('SL / bộ', 'hdr'), C('SL tổng', 'hdr'), C('NCC / ghi chú', 'hdr')]);
    r.vt.filter(l => l.tb === 'XUONG').forEach((l, i) => rows.push([C(i + 1, 'cellc'), C(l.ma, 'code'), C(l.ten, 'cell'), C(l.dvt, 'cellc'), C(r2(l.qty), 'num2'), C(r2(l.qty * door.sl), 'num2'), C([l.ncc, l.gc].filter(Boolean).join(' - '), 'cell')]));
    rows.push([]);
    rows.push([C('4. VẬT TƯ LẮP ĐẶT (CÔNG TRƯỜNG)', 'sub')]);
    rows.push([C('STT', 'hdr'), C('Mã', 'hdr'), C('Tên vật tư', 'hdr'), C('ĐVT', 'hdr'), C('SL / bộ', 'hdr'), C('SL tổng', 'hdr'), C('NCC / ghi chú', 'hdr')]);
    r.vt.filter(l => l.tb === 'CT').forEach((l, i) => rows.push([C(i + 1, 'cellc'), C(l.ma, 'code'), C(l.ten, 'cell'), C(l.dvt, 'cellc'), C(r2(l.qty), 'num2'), C(r2(l.qty * door.sl), 'num2'), C([l.ncc, l.gc].filter(Boolean).join(' - '), 'cell')]));
    if (r.canh_bao.length || r.loi.length) { rows.push([]); r.loi.concat(r.canh_bao).forEach(m => { rows.push([C('Lưu ý: ' + m, 'note')]); merges.push(`A${rows.length}:G${rows.length}`); }); }
    rows.push([], [C('Người lập', 'boldc'), '', C('Xưởng nhận', 'boldc'), '', C('KCS', 'boldc')]);
    return { name: door.ky_hieu, widths: W, rows, merges, heights: { 1: 30 } };
  }

  // ---------- Tổng hợp nhôm + tối ưu cắt ----------
  function sheetTongHopNhom(P, TONG, cut) {
    const h = head(P, 'TỔNG HỢP NHÔM', 8, ''), rows = h.rows, merges = h.merges.slice();
    rows.push([]);
    rows.push([C('STT', 'hdr'), C('Ký hiệu cửa', 'hdr'), C('Mã', 'hdr'), C('Tên gọi', 'hdr'), C('Quy cách dài (mm)', 'hdr'), C('Số lượng (thanh)', 'hdr'), C('Tổng chiều dài (m)', 'hdr'), C('Ghi chú', 'hdr')]);
    const lines = [];
    TONG.cua.forEach(({ door, r }) => r.nhom.forEach(l => lines.push({ ky: door.ky_hieu, ma: l.ma, ten: l.ten, len: l.len, n: l.n * door.sl, gc: l.gc })));
    lines.sort((a, b) => a.ma.localeCompare(b.ma) || b.len - a.len || a.ky.localeCompare(b.ky));
    let tn = 0, tm = 0;
    lines.forEach((l, i) => { tn += l.n; tm += l.len * l.n / 1000; rows.push([C(i + 1, 'cellc'), C(l.ky, 'cellc'), C(l.ma, 'code'), C(l.ten, 'cell'), C(r1(l.len), 'num2'), C(l.n, 'int'), C(r2(l.len * l.n / 1000), 'num2'), C(l.gc, 'cell')]); });
    rows.push([C('TỔNG', 'tot'), '', '', '', '', C(tn, 'tot2'), C(r2(tm), 'tot2'), '']);
    rows.push([]);
    rows.push([C('TỔNG HỢP THEO MÃ VÀ TỐI ƯU CẮT (cây ' + (P.cay_dai || 6000) + ' mm, mạch cưa ' + (P.kerf || 0) + ' mm)', 'sub')]);
    rows.push([C('STT', 'hdr'), C('Mã', 'hdr'), C('Số đoạn cắt', 'hdr'), C('Tổng chiều dài (m)', 'hdr'), C('Số cây', 'hdr'), C('Dư (m)', 'hdr'), C('Hiệu suất (%)', 'hdr'), C('Ghi chú', 'hdr')]);
    cut.forEach((c, i) => { const so = c.bars.reduce((s, b) => s + b.items.length, 0); rows.push([C(i + 1, 'cellc'), C(c.ma, 'code'), C(so, 'int'), C(r2(c.dung / 1000), 'num2'), C(c.so_cay, 'int'), C(r2(c.du / 1000), 'num2'), C(r1(c.hieu_suat * 100), 'num2'), C(c.qua.length ? c.qua.length + ' thanh dài hơn cây - kiểm tra' : '', 'cell')]); });
    rows.push([], [C('Ghi chú: cây ' + (P.cay_dai || 6000) + ' mm và mạch cưa là giá trị tạm - CHỜ XÁC NHẬN.', 'note')]);
    merges.push('A' + rows.length + ':H' + rows.length);
    return { name: 'TONG HOP NHOM', widths: [7, 14, 14, 40, 16, 14, 16, 30], rows, merges, heights: h.heights, landscape: true, freezeRow: 0 };
  }

  // ---------- Phiếu đề nghị xuất kho nhôm ----------
  function sheetXuatNhom(P, cut, D) {
    const tra = E.__tra;
    const h = head(P, 'PHIẾU ĐỀ NGHỊ XUẤT KHO NHÔM', 9, ''), rows = h.rows, merges = h.merges.slice();
    rows.push([C('Lý do xuất:', 'lab'), '', C('Sản xuất', 'def'), '', '', C('Mã màu nhôm: ' + (P.mau || ''), 'def')]);
    rows.push([]);
    rows.push([C('STT', 'hdr'), C('Tên vật tư', 'hdr'), C('Mã vật tư', 'hdr'), C('Quy cách (mm)', 'hdr'), C('Đề nghị (cây)', 'hdr'), C('Thực xuất (cây)', 'hdr'), C('Đơn vị', 'hdr'), C('Tổng khối lượng (kg)', 'hdr'), C('Ghi chú', 'hdr')]);
    let tc = 0, tk = 0;
    cut.forEach((c, i) => { const kgm = tra.kgm(c.ma), kg = kgm * c.so_cay * (P.cay_dai || 6000) / 1000; tc += c.so_cay; tk += kg;
      rows.push([C(i + 1, 'cellc'), C('Nhôm ' + c.ma, 'cell'), C(c.ma, 'code'), C(P.cay_dai || 6000, 'int'), C(c.so_cay, 'int'), C('', 'cell'), C('cây', 'cellc'), kgm ? C(r2(kg), 'num2') : C('thiếu kg/m', 'cell'), C('', 'cell')]); });
    rows.push([C('TỔNG', 'tot'), '', '', '', C(tc, 'tot2'), '', '', C(r2(tk), 'tot2'), '']);
    dongKy(rows, merges, 9);
    return { name: 'PHIEU XUAT KHO NHOM', widths: [7, 30, 14, 14, 14, 14, 10, 18, 20], rows, merges, heights: h.heights, landscape: true };
  }

  // ---------- Đề nghị đặt kính ----------
  function sheetKinh(P, TONG) {
    const h = head(P, 'ĐỀ NGHỊ ĐẶT HÀNG - KÍNH', 9, ''), rows = h.rows, merges = h.merges.slice();
    rows.push([]);
    rows.push([C('BẢNG KHỐI LƯỢNG', 'sub')]);
    rows.push([C('STT', 'hdr'), C('Mô tả SPEC kính', 'hdr'), C('Mã cửa', 'hdr'), C('Mã kính', 'hdr'), C('Rộng (mm)', 'hdr'), C('Cao (mm)', 'hdr'), C('Số lượng (tấm)', 'hdr'), C('Diện tích (m²)', 'hdr'), C('Ghi chú', 'hdr')]);
    let n = 0, tt = 0, tm = 0;
    TONG.cua.forEach(({ door, r }) => r.kinh.forEach((l, i) => { const sl = l.n * door.sl, dt = Math.round(l.w) * Math.round(l.h) / 1e6 * sl; n++; tt += sl; tm += dt;
      rows.push([C(n, 'cellc'), C(door.kinh, 'cell'), C(door.ky_hieu, 'cellc'), C(door.ky_hieu + '-K' + (i + 1), 'cellc'), C(Math.round(l.w), 'int'), C(Math.round(l.h), 'int'), C(sl, 'int'), C(r2(dt), 'num2'), C(l.gc || '', 'cell')]); }));
    rows.push([C('TỔNG', 'tot'), '', '', '', '', '', C(tt, 'tot2'), C(r2(tm), 'tot2'), '']);
    dongKy(rows, merges, 9, ['Người đề nghị', 'Người kiểm tra', 'Nhà cung cấp xác nhận']);
    return { name: 'DN KINH', widths: [7, 44, 12, 14, 12, 12, 14, 14, 24], rows, merges, heights: h.heights, landscape: true };
  }

  // ---------- Đề nghị xuất kho phụ kiện / vật tư công trường ----------
  function sheetVT(P, TONG, tb, ten, sheetName) {
    const h = head(P, ten, 8, ''), rows = h.rows, merges = h.merges.slice();
    rows.push([C('Lý do xuất:', 'lab'), '', C(tb === 'XUONG' ? 'Sản xuất - lắp ráp tại xưởng' : 'Lắp đặt tại công trình', 'def')]);
    rows.push([]);
    rows.push([C('STT', 'hdr'), C('Tên vật tư', 'hdr'), C('Mã vật tư', 'hdr'), C('Quy cách', 'hdr'), C('Đơn vị', 'hdr'), C('Số lượng đề nghị', 'hdr'), C('Thực xuất', 'hdr'), C('NCC', 'hdr')]);
    const list = [...TONG.vt.values()].filter(g => g.tb === tb).sort((a, b) => (a.ncc || '').localeCompare(b.ncc || '') || a.ma.localeCompare(b.ma));
    list.forEach((g, i) => { const sl = g.dvt === 'md' || g.dvt === 'm' ? r2(g.qty) : Math.ceil(g.qty - 1e-9);
      rows.push([C(i + 1, 'cellc'), C(g.ten, 'cell'), C(g.ma, 'code'), C('', 'cell'), C(g.dvt, 'cellc'), C(sl, 'num2'), C('', 'cell'), C(g.ncc || '', 'cell')]); });
    dongKy(rows, merges, 8);
    return { name: sheetName, widths: [7, 52, 22, 14, 10, 16, 14, 16], rows, merges, heights: h.heights, landscape: true };
  }

  // ---------- BOQ (giá) ----------
  const NHOM_COT = [['NHOM', 'Nhôm'], ['KINH', 'Kính'], ['PHU KIEN', 'Phụ kiện'], ['KE', 'Ke'], ['VIT', 'Vít'], ['GIOANG', 'Gioăng'], ['KEO', 'Keo (silicone)']];
  // ô tiền: chưa có đơn giá (NaN) thì ghi 'thiếu giá', không in NaN, không tự bịa số
  const tien = (v, s) => isFinite(v) ? C(Math.round(v), s) : C('thiếu giá', 'cellc');
  function sheetBOQ(P, TONG, D) {
    const h = head(P, 'BẢNG TỔNG HỢP GIÁ THEO MÃ CỬA (BOQ)', 20, ''), rows = h.rows, merges = h.merges.slice();
    const ln = (Number(P.loi_nhuan) || 0) / 100;
    rows.push([C('Giá gốc = giá vốn vật tư theo DM GIA (chưa VAT); giá bán = giá gốc × (1 + % lợi nhuận = ' + (Number(P.loi_nhuan) || 0) + '%). Chưa gồm nhân công, vận chuyển, lắp đặt.', 'note')]);
    merges.push('A' + rows.length + ':T' + rows.length);
    // % lợi nhuận là ô nhập (vàng) – giá bán, đơn giá / m², dòng TỔNG đều là CÔNG THỨC SỐNG (rà soát 18/12/2026: BOQ trước đây 0 công thức)
    rows.push([C('Lợi nhuận (%)', 'lbW'), C((Number(P.loi_nhuan) || 0), 'yelC')]); const rLN = rows.length;
    rows.push([]);
    const cols = ['STT', 'Ký hiệu', 'Rộng (mm)', 'Cao (mm)', 'SL (bộ)', 'DT (m²)', 'ĐVT'].concat(NHOM_COT.map(x => x[1]), ['Vật tư khác', 'TỔNG GIÁ GỐC', 'TỔNG GIÁ BÁN', 'ĐG GỐC / m²', 'ĐG BÁN / m²']);
    rows.push(cols.map(c => C(c, 'hdr')));
    const r0 = rows.length + 1, cg = X.colName, cN0 = 7, cN1 = 7 + NHOM_COT.length, cP = cN1 + 1;   // H..O nhóm, P gốc, Q bán, R, S
    const thieu = new Set(), giaN = Number(P.gia_nhom_kg) || (root.ADPThuVien ? root.ADPThuVien.giaNhom() : 0) || NaN;   // chưa có giá nhôm → 'thiếu giá'
    TONG.cua.forEach(({ door }, i) => {
      const t = E.tongHop({ doors: [door] }, D), bg = E.baoGia(t, D, { giaNhomKg: giaN });
      bg.thieu.forEach(m => thieu.add(m));
      const by = new Array(NHOM_COT.length + 1).fill(0);
      bg.rows.forEach(x => { let k = NHOM_COT.findIndex(c => c[0] === x.nd); if (k < 0) k = NHOM_COT.length; by[k] += (x.don_gia ? x.tien : NaN); });
      const r = rows.length + 1, ng = cg(cN0) + r + ':' + cg(cN1) + r, P_ = cg(cP) + r, Q_ = cg(cP + 1) + r;
      rows.push([C(i + 1, 'cellc'), C(door.ky_hieu, 'code'), C(door.w, 'int'), C(door.h, 'int'), C(door.sl, 'cellc'), { f: `ROUND(C${r}*D${r}/1000000*E${r},2)`, s: 'num2' }, C('m2', 'cellc')]
        .concat(by.map(v => tien(v, 'money')), [{ f: `IF(COUNTIF(${ng},"thiếu giá")>0,"thiếu giá",SUM(${ng}))`, s: 'money' }, { f: `IF(ISNUMBER(${P_}),ROUND(${P_}*(1+$B$${rLN}/100),0),"thiếu giá")`, s: 'money' },
          { f: `IF(AND(ISNUMBER(${P_}),F${r}>0),ROUND(${P_}/F${r},0),"")`, s: 'money' }, { f: `IF(AND(ISNUMBER(${Q_}),F${r}>0),ROUND(${Q_}/F${r},0),"")`, s: 'money' }]));
    });
    const r1 = rows.length, rT = r1 + 1, sum = c => ({ f: `SUM(${cg(c)}${r0}:${cg(c)}${r1})`, s: c >= cN0 ? 'totmoney' : 'tot2' });
    rows.push([C('TỔNG', 'tot'), '', '', '', sum(4), sum(5), ''].concat(Array.from({ length: NHOM_COT.length + 3 }, (_, k) => sum(cN0 + k)),
      [{ f: `IF(F${rT}>0,ROUND(${cg(cP)}${rT}/F${rT},0),"")`, s: 'totmoney' }, { f: `IF(F${rT}>0,ROUND(${cg(cP + 1)}${rT}/F${rT},0),"")`, s: 'totmoney' }]));
    if (thieu.size) { rows.push([C('Dòng có "thiếu giá": tổng chỉ cộng phần đã có giá – bổ sung đơn giá ở Thư viện 3.4 rồi xuất lại.', 'noteY')]); merges.push('A' + rows.length + ':S' + rows.length); }
    if (thieu.size) { rows.push([], [C('CHƯA CÓ ĐƠN GIÁ (không tự bịa giá):', 'sub')]); thieu.forEach(m => { rows.push([C(m, 'note')]); merges.push('A' + rows.length + ':T' + rows.length); }); }
    return { name: 'BOQ', widths: [7, 14, 11, 11, 9, 10, 8, 14, 14, 14, 12, 12, 12, 14, 14, 16, 16, 14, 14], rows, merges, heights: h.heights, landscape: true };
  }

  // =====================================================================================================
  // BỘ IN THEO FORM IN (anh chốt 18/12/2026 – mẫu MAU_IN_HSGC_EVERLAND_42TR.pdf): TỔNG HỢP NHÔM → ĐỀ NGHỊ ĐẶT HÀNG KÍNH →
  // TỔNG HỢP GIA CÔNG → PHIẾU ĐỀ NGHỊ XUẤT KHO PHỤ KIỆN → XUẤT KHO CÔNG TRƯỜNG → phiếu từng bộ (+ ô hình kiến trúc) →
  // DANH MỤC PROFILE (mặt cắt NCC chuẩn /vietphap /namsung). Phông Calibri (OPERA), lề trái/phải 0,25", số liệu = code anh Hậu.
  // =====================================================================================================
  const NCC = () => (root.ADP_NCC && root.ADP_NCC.ma) || {};
  const maNCC = m => { const x = NCC()[m]; return x ? x.ma : m; };
  const pad = n => String(n).padStart(2, '0');
  const gioIn = () => { const d = new Date(); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const maHS = P => P.so_hsgc || ('HSGC ' + (P.ten || '')).trim();
  const chanTrang = P => '&L&A · Trang &P / &N&R' + maHS(P).replace(/&/g, '&&') + ' - In ' + gioIn();   /* số trang dời sang trái: tên dự án dài ở bên phải không còn đè 'Trang n / N' giữa (rà 19/12/2026) */
  const L_ = i => X.colName(i);
  const goc = gc => { const s = String(gc || ''); const m = s.match(/(\d+)\s*x\s*(\d+)/i); if (m) return m[1] + 'x' + m[2];
    if (/45/.test(s)) return /1\s*đầu/i.test(s) ? '45x90' : '45x45'; return '90x90'; };
  /* GHI CHÚ VẬT TƯ KHI IN: chỉ giữ ý chính cho xưởng (anh: lỗi ẩn chữ / trình bày chỉnh chu 19/12/2026) – bỏ phần giải thích trong ngoặc, ai chốt, ngày chốt; tối đa ~70 ký tự. Đầy đủ vẫn xem trên web. */
  const gcIn = gc => { let t = String(gc || '').replace(/\s+/g, ' ').trim(); if (!t) return ''; let u = t.replace(/\s*\([^()]*\)/g, '').replace(/\s*[–-]\s*(Hậu|anh|Anh)\s+chốt.*$/,'').trim(); if (u.length < 6) u = t; if (u.length > 70) { const c = u.slice(0, 70), k = Math.max(c.lastIndexOf(';'), c.lastIndexOf(','), c.lastIndexOf(' ')); u = c.slice(0, k > 40 ? k : 70).replace(/[;,.:\s]+$/, '') + '…'; } return u; };
  // ô gộp có viền: đặt giá trị ô đầu, các ô còn lại = ô trống cùng kiểu
  function gop(rows, merges, r, c1, c2, v, s, r2) {
    r2 = r2 == null ? r : r2;
    for (let rr = r; rr <= r2; rr++) { rows[rr] = rows[rr] || []; for (let c = c1; c <= c2; c++) rows[rr][c] = C(rr === r && c === c1 ? v : '', s); }
    if (c2 > c1 || r2 > r) merges.push(L_(c1) + (r + 1) + ':' + L_(c2) + (r2 + 1));
  }
  const dat = (rows, r, c, v, s) => { rows[r] = rows[r] || []; rows[r][c] = C(v, s); };
  const fillRow = (rows, r, n) => { rows[r] = rows[r] || []; for (let c = 0; c < n; c++) if (rows[r][c] === undefined) rows[r][c] = ''; };
  // bề rộng cột sau khi xlsx.js giãn kín lề (cùng công thức) → điểm (pt), để canh ảnh
  function rongPt(widths, landscape) { const inW = (landscape ? 11.69 : 8.27) - 0.5, px = 0.98 * inW * 96, n = widths.length, sw = widths.reduce((a, b) => a + b, 0);
    const k = Math.max(1, (px - 5 * n) / (7 * sw)); return widths.map(w => (w * k * 7 + 5) * 0.75); }
  // khối đầu trang: trái ô trống (logo) cột 0..L-1, phải nhãn + giá trị; dòng cuối = tiêu đề + ô TẦNG
  function khoiDau(rows, merges, N, L, dong, tieuDe, sTieuDe, nguoiDN) {
    const k = dong.length;
    if (nguoiDN) { gop(rows, merges, 0, 0, L - 1, '', 'def', k - 2); gop(rows, merges, k - 1, 0, L - 1, 'NGƯỜI ĐỀ NGHỊ', 'lbBc'); gop(rows, merges, k, 0, L - 1, '', 'box'); }
    else gop(rows, merges, 0, 0, L - 1, '', 'def', k);
    dong.forEach(([nh, gt, sN, sG], i) => { dat(rows, i, L, nh, sN || 'lbB'); gop(rows, merges, i, L + 1, N - 1, gt, sG || 'valB'); });
    gop(rows, merges, k, L, N - 2, tieuDe, sTieuDe || 't14'); dat(rows, k, N - 1, khoiDau.tang || '', 't14R');
    khoiDau.box = { c0: 0, c1: L - 1, r0: 0, r1: nguoiDN ? k - 2 : k }; khoiDau.hdr = { r1: 0, c1: 0, r2: k, c2: N - 1 };
    return k + 1;
  }

  // ---------- 1. TỔNG HỢP NHÔM (A4 dọc) ----------
  function inTongHopNhom(P, TONG) {
    const N = 10, rows = [], merges = [], heights = { 0: 26, 1: 26, 3: 24, 4: 46 };
    let r = khoiDau(rows, merges, N, 3, [['Công trình:', P.ten || '', 'lbB', 'valBR'], ['Địa chỉ:', P.dia_chi || '', 'lbB', 'valBR'], ['Số:', P.so || '', 'lbW', 'valWR']], 'TỔNG HỢP NHÔM', 't14', true);
    ['Stt', 'Ký hiệu Cửa', 'Description\nMô tả', 'Symbol\nKý hiệu', 'Length\nQuy cách\n(mm)', 'Tham chiếu', 'Quant.\nSố lượng', 'Góc cắt', 'Tổng chiều dài / Mã', 'Tổng đoạn/Mã'].forEach((t, c) => dat(rows, r, c, t, 'hdrL'));
    r++; const rTong = r; r++;
    const g = new Map();
    TONG.cua.forEach(({ door, r: kq }) => kq.nhom.forEach(l => { const gg = goc(l.gc), key = l.ma + '|' + Math.round(l.len * 10) + '|' + gg;
      const o = g.get(key) || { ma: l.ma, len: l.len, goc: gg, ten: new Set(), ky: [], n: 0 }; o.ten.add(l.ten); if (!o.ky.includes(door.ky_hieu)) o.ky.push(door.ky_hieu); o.n += l.n * door.sl; g.set(key, o); }));
    const ds = [...g.values()].sort((a, b) => a.ma.localeCompare(b.ma) || a.len - b.len || a.ky.join().localeCompare(b.ky.join()));
    let i = 0, r0 = r;
    ds.forEach((o, k) => {
      if (k === 0 || ds[k - 1].ma !== o.ma) r0 = r;
      const cuoi = k === ds.length - 1 || ds[k + 1].ma !== o.ma;
      dat(rows, r, 0, ++i, 'nI'); dat(rows, r, 1, o.ky.join('\n'), 'cm'); dat(rows, r, 2, [...o.ten].join('\n'), 'cm'); dat(rows, r, 3, maNCC(o.ma), 'cm');
      dat(rows, r, 4, P.lc && P.lc.giuLe ? Math.round(o.len * 10) / 10 : Math.round(o.len), P.lc && P.lc.giuLe ? 'nI1' : 'nI'); dat(rows, r, 5, '', 'box'); dat(rows, r, 6, o.n, 'nI'); dat(rows, r, 7, o.goc, 'ccm'); dat(rows, r, 8, '', 'nB'); dat(rows, r, 9, '', 'nB');
      heights[r] = 15 * Math.max(o.ky.length, o.ten.size, 1) + 2;
      if (cuoi) { rows[r0][8] = { v: '', f: `SUMPRODUCT(E${r0 + 1}:E${r + 1},G${r0 + 1}:G${r + 1})`, s: 'nB' }; rows[r0][9] = { v: '', f: `SUM(G${r0 + 1}:G${r + 1})`, s: 'nB' }; }
      r++;
    });
    for (let c = 0; c < N; c++) dat(rows, rTong, c, '', 'totN');
    dat(rows, rTong, 1, 'TỔNG', 'totC'); rows[rTong][6] = { v: '', f: `SUM(G${rTong + 2}:G${r})`, s: 'totN' }; rows[rTong][8] = { v: '', f: `SUMPRODUCT(E${rTong + 2}:E${r},G${rTong + 2}:G${r})`, s: 'totN' };
    return { name: 'TONG HOP', widths: [5, 9, 28, 14, 9, 7, 8, 8, 11, 9], rows, merges, heights, footer: chanTrang(P), logoBox: khoiDau.box, khung: [khoiDau.hdr, { r1: rTong - 1, c1: 0, r2: r - 1, c2: N - 1 }] };
  }

  // ---------- 2. ĐỀ NGHỊ ĐẶT HÀNG – KÍNH (A4 ngang) ----------
  function inKinh(P, TONG) {
    const N = 11, rows = [], merges = [], heights = { 4: 24 };
    let r = khoiDau(rows, merges, N, 3, [['CÔNG TRÌNH:', P.ten || ''], ['ĐỊA CHỈ:', P.dia_chi || ''], ['SỐ:', P.so || '', 'lbW', 'valW'], ['NỘI DUNG:', 'Kính lắp cho cửa, vách kính', 'lbW', 'valW']], 'ĐỀ NGHỊ ĐẶT HÀNG - KÍNH');
    r++; gop(rows, merges, r, 0, N - 1, 'BẢNG KHỐI LƯỢNG', 't12'); r++;
    const h1 = r, h2 = r + 1;
    [[0, 'STT'], [1, 'Mô tả SPEC KÍNH'], [2, 'Mã cửa'], [3, 'Mã kính'], [7, 'Diện tích\n(m2)'], [8, 'SL đợt 1\n(Tấm)'], [9, 'SL đợt 2\n(Tấm)'], [10, 'GHI CHÚ']].forEach(([c, t]) => gop(rows, merges, h1, c, c, t, 'hdrW', h2));
    gop(rows, merges, h1, 4, 5, 'Kích thước (mm)', 'hdrW'); dat(rows, h2, 4, 'Rộng(W)', 'hdrW'); dat(rows, h2, 5, 'Cao(H)', 'hdrW');
    gop(rows, merges, h1, 6, 6, 'Số lượng\n(Tấm)', 'hdrR', h2); heights[h1] = 20; heights[h2] = 20;
    r = h2 + 1; const rd = r; let n = 0;
    const ds = []; TONG.cua.forEach(({ door, r: kq }) => kq.kinh.forEach((l, i) => ds.push({ door, l, i })));
    ds.sort((a, b) => String(a.door.kinh).localeCompare(String(b.door.kinh)) || a.door.ky_hieu.localeCompare(b.door.ky_hieu));
    ds.forEach(({ door, l, i }) => { const R = r + 1;
      dat(rows, r, 0, ++n, 'ccm'); dat(rows, r, 1, String(door.kinh || l.ten).toUpperCase(), 'cm'); dat(rows, r, 2, door.ky_hieu, 'cm'); dat(rows, r, 3, door.ky_hieu + '#K' + (i + 1), 'cbm');
      dat(rows, r, 4, Math.round(l.w), 'nB'); dat(rows, r, 5, Math.round(l.h), 'nB'); dat(rows, r, 6, l.n * door.sl, 'nR');
      rows[r][7] = { v: '', f: `ROUND(E${R}*F${R}/1000000*G${R},2)`, s: 'n2' }; rows[r][8] = { v: '', f: `G${R}`, s: 'nB' }; dat(rows, r, 9, 0, 'nB'); dat(rows, r, 10, l.gc || '', 'cm'); r++; });
    gop(rows, merges, r, 0, 5, 'TỔNG', 'totC'); ['G', 'H', 'I', 'J'].forEach((cl, k) => rows[r][6 + k] = { v: '', f: `SUM(${cl}${rd + 1}:${cl}${r})`, s: k === 1 ? 'totN2' : 'totNc' }); dat(rows, r, 10, '', 'box'); r++;
    dongKy(rows, merges, N, ['Người đề nghị', 'Người kiểm tra', 'Nhà cung cấp xác nhận']);
    return { name: 'DN KINH', widths: [5, 34, 10, 13, 9, 9, 9, 9, 8, 8, 16], rows, merges, heights, landscape: true, footer: chanTrang(P), logoBox: khoiDau.box, khung: [khoiDau.hdr, { r1: h1 - 1, c1: 0, r2: r - 1, c2: N - 1 }] };
  }

  // ---------- 3. TỔNG HỢP GIA CÔNG (sheet COVER, A4 ngang) ----------
  function inTongHopGiaCong(P, TONG) {
    const N = 12, rows = [], merges = [], heights = { 4: 24 };
    let r = khoiDau(rows, merges, N, 2, [['Công trình:', P.ten || ''], ['ĐỊA CHỈ:', P.dia_chi || ''], ['SỐ:', P.so || '', 'lbW', 'valW'], ['TẦNG-THÁP-CĂN:', (P.tang || '').toUpperCase(), 'lbW', 'valW']], 'TỔNG HỢP GIA CÔNG', 't14R');
    const h1 = r, h2 = r + 1;
    [[0, 'Stt\nNo.', 'hdrBi'], [1, 'MÔ TẢ', 'hdrBi'], [2, 'KÝ HIỆU CỬA', 'hdrB'], [3, 'HỆ KHUNG', 'hdrB'], [6, 'SL\nCÁNH/\nBỘ', 'hdrB'], [7, 'SL\nBỘ', 'hdrB'], [8, 'TỔNG\nSL\nCÁNH', 'hdrB'], [9, 'DIỆN TÍCH\n(m2)', 'hdrB'], [10, 'VỊ\nTRÍ', 'hdrB'], [11, 'Ghi chú/\nNotes', 'hdrB']]
      .forEach(([c, t, s]) => gop(rows, merges, h1, c, c, t, s, h2));
    gop(rows, merges, h1, 4, 5, 'KÍCH THƯỚC', 'hdrB'); dat(rows, h2, 4, 'W(mm)', 'hdrB'); dat(rows, h2, 5, 'H(mm)', 'hdrB'); heights[h1] = 22; heights[h2] = 22;
    r = h2 + 1; const rd = r;
    TONG.cua.forEach(({ door }, i) => { const R = r + 1, ten = tenLoaiBo(door, P);
      dat(rows, r, 0, i + 1, 'nB'); dat(rows, r, 1, (ten + ' – ' + door.ky_hieu).toUpperCase() + (maMauX(P, door) ? '\n' + maMauX(P, door) : ''), 'cbm'); dat(rows, r, 2, door.ky_hieu, 'cbm');
      dat(rows, r, 3, ('Việt Pháp SHAL hệ ' + heHien(P, door.he)).toUpperCase(), 'cbm'); dat(rows, r, 4, door.w, 'nB'); dat(rows, r, 5, door.h, 'nB'); dat(rows, r, 6, door.nc, 'nB'); dat(rows, r, 7, door.sl, 'nR');
      rows[r][8] = { v: '', f: `G${R}*H${R}`, s: 'nB' }; rows[r][9] = { v: '', f: `ROUND(E${R}*F${R}/1000000*H${R},2)`, s: 'totN2' }; dat(rows, r, 10, '', 'box'); dat(rows, r, 11, door.ghi_chu || '', 'cm'); heights[r] = 30; r++; });
    gop(rows, merges, r, 0, 6, 'TỔNG', 'totC'); ['H', 'I', 'J'].forEach((cl, k) => rows[r][7 + k] = { v: '', f: `SUM(${cl}${rd + 1}:${cl}${r})`, s: k === 2 ? 'totN2' : 'totNc' }); dat(rows, r, 10, '', 'box'); dat(rows, r, 11, '', 'box');
    return { name: 'COVER', widths: [5, 36, 12, 26, 8, 8, 7, 6, 7, 9, 7, 10], rows, merges, heights, landscape: true, footer: chanTrang(P), logoBox: khoiDau.box, khung: [khoiDau.hdr, { r1: h1, c1: 0, r2: r, c2: N - 1 }] };
  }

  // ---------- 4. PHIẾU ĐỀ NGHỊ XUẤT KHO PHỤ KIỆN / CÔNG TRƯỜNG (A4 ngang) ----------
  function inXuatKho(P, TONG, tb, sheetName) {
    const N = 9, rows = [], merges = [], heights = { 0: 24, 1: 30 };
    gop(rows, merges, 0, 0, 3, '', 'def', 1); gop(rows, merges, 0, 4, 8, CTY, 't12'); gop(rows, merges, 1, 4, 8, tb === 'XUONG' ? 'PHIẾU ĐỀ NGHỊ XUẤT KHO PHỤ KIỆN' : 'PHIẾU ĐỀ NGHỊ XUẤT KHO VẬT TƯ CÔNG TRƯỜNG', 't16');
    const info = [['Số : ' + (P.so || ''), '', 'Ngày:', dmy(P.ngay)], ['Người đề nghị : ' + (P.nguoi_lap || ''), '', 'Bộ phận :', ''],
      ['Lý do xuất : ' + (tb === 'XUONG' ? 'Sản xuất' : 'Chuyển công trình'), tb === 'XUONG' ? 'LẮP RÁP TẠI XƯỞNG' : 'LẮP ĐẶT TẠI CÔNG TRƯỜNG', '', (P.tang || '').toUpperCase()], ['Công trình: ' + (P.ten || ''), '', P.dia_chi || '', '']];
    info.forEach(([a, b, c, d], k) => { const rr = 2 + k; dat(rows, rr, 1, a, 'iL'); dat(rows, rr, 2, b, 'iB'); dat(rows, rr, 5, c, 'iL'); dat(rows, rr, k === 2 ? 8 : 6, d, k === 2 ? 'iBr' : 'iL'); heights[rr] = 18; });
    let r = 6; const h1 = r, h2 = r + 1;
    [[0, 'STT'], [1, 'Tên vật tư'], [2, 'Mã vật tư'], [3, 'Quy cách'], [4, 'Đơn vị'], [7, 'NCC'], [8, 'MÃ']].forEach(([c, t]) => gop(rows, merges, h1, c, c, t, 'hdrW', h2));
    gop(rows, merges, h1, 5, 6, 'Số lượng', 'hdrW'); dat(rows, h2, 5, 'Đề nghị', 'hdrW'); dat(rows, h2, 6, 'Thực xuất', 'hdrW');
    r = h2 + 1;
    const list = [...TONG.vt.values()].filter(g => g.tb === tb).sort((a, b) => (a.ncc || '').localeCompare(b.ncc || '') || a.ma.localeCompare(b.ma));
    list.forEach((g, i) => { const sl = g.dvt === 'md' || g.dvt === 'm' ? r2(g.qty) : Math.ceil(g.qty - 1e-9);
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, g.ten, 'cm'); dat(rows, r, 2, g.ma, 'cm'); dat(rows, r, 3, '', 'box'); dat(rows, r, 4, g.dvt, 'cm');
      dat(rows, r, 5, sl, 'n2'); dat(rows, r, 6, '', 'box'); dat(rows, r, 7, g.ncc || '', 'cm'); dat(rows, r, 8, g.gc || '', 'cm'); r++; });
    if (!list.length) { gop(rows, merges, r, 0, N - 1, 'Không có vật tư', 'ccm'); r++; }
    const rCuoi = r - 1;
    dongKy(rows, merges, N);
    return { name: sheetName, widths: [5, 36, 22, 9, 7, 8, 8, 12, 20], rows, merges, heights, landscape: true, footer: chanTrang(P), logoBox: { c0: 0, c1: 3, r0: 0, r1: 1 }, khung: [{ r1: 0, c1: 0, r2: 1, c2: N - 1 }, { r1: h1, c1: 0, r2: rCuoi, c2: N - 1 }] };
  }

  // ---------- 5. PHIẾU TỪNG BỘ (A4 dọc) + ô HÌNH KIẾN TRÚC ----------
  // nguồn catalogue NCC + trang PDF cho mã (data/ncc-mat-cat.js, js/mat-cat.js) – để tìm lại trong file NCC
  const nguonX = ma => { const M = root.ADP_NCC_MC && root.ADP_NCC_MC.vp, k = String(ma || '').replace(/^SHAL\s*/i, '').replace(/\s+/g, '').toUpperCase(); return M && M[k] && root.ADPMatCat ? root.ADPMatCat.nguonNgan(M[k]) : ''; };
  const heHien = (P, he) => { const h = ((P && P.he_list) || []).find(x => x.id === he); return (h && h.ma_he) || he; };   // hệ sao từ hệ chuẩn in đúng số hệ gốc
  // tên loại bộ in HSGC: bộ lưới đặt tên theo mã mẫu (VKCD = vách kính cố định) thay 'Lưới nhiều ô' (rà HSGC 19/12/2026)
  const tenLoaiBo = (door, P) => { const tc = root.ADPMaMau && root.ADPMaMau.ten ? root.ADPMaMau.ten(door, P) : ''; if (tc) return tc;   /* tên gọi chuẩn theo mã mẫu (21/12/2026) */ const t0 = E.LOAI[door.loai] ? E.LOAI[door.loai].ten : door.loai; if (door.loai !== 'LUOI') return t0; const m = String(maMauX(P, door) || ''); if (/^VKCD_/.test(m)) return 'Vách kính cố định'; if (/^CDQ[NT]\d+C_/.test(m)) return 'Cửa đi mở quay'; if (/^CSQ[NT]?\d+C_|^CSH\d+C_/.test(m)) return 'Cửa sổ'; if (/FIX/.test(m)) return 'Bộ ghép cửa + vách fix'; return t0; };
  const maMauX = (P, d) => root.ADPMaMau ? root.ADPMaMau.ma(d, P) : '';   // mã mẫu cửa (js/ma-mau.js)
  function inPhieuBo(P, door, kq, D, anh, banVe) {
    const N = 9, W = [5, 25, 15, 15, 8, 7, 8, 17, 6], rows = [], merges = [], heights = { 0: 21, 1: 21, 2: 24, 3: 24, 4: 6 };
    const ten = tenLoaiBo(door, P), luat = new Map((D.rules || []).map(x => [x.id, x])), hRules = (() => { const h = (P.he_list || []).find(x => x.id === door.he); return h && h.rules ? h.rules : (D.rules || []); })();
    // khối đầu phiếu (anh nhắc 18/12/2026: trình bày chuyên nghiệp): logo A:C, 4 dòng nhãn D – giá trị E:I, không ô trống lẻ
    gop(rows, merges, 0, 0, 2, '', 'def', 3);
    dat(rows, 0, 3, 'Công trình:', 'lbW'); gop(rows, merges, 0, 4, 8, P.ten || '', 'lbW');   /* bỏ ô 'Sx' thừa (rà HSGC 19/12/2026) */
    dat(rows, 1, 3, 'Địa chỉ:', 'lbW'); gop(rows, merges, 1, 4, 8, P.dia_chi || '', 'valW');
    dat(rows, 2, 3, 'Số bộ:', 'lbW'); dat(rows, 2, 4, door.ky_hieu, 'lbW'); gop(rows, merges, 2, 5, 6, 'Số HSGC:', 'lbW'); gop(rows, merges, 2, 7, 8, maHS(P), 'valWRw');
    dat(rows, 3, 3, 'Gia công:', 'lbW'); gop(rows, merges, 3, 4, 8, (ten + ' – ' + door.ky_hieu).toUpperCase(), 'valWRw');
    // bảng thông số (trái, 3 cột Thông số · Đơn vị · Giá trị) + ô hình dáng bộ cửa (phải), cùng chiều cao
    let r = 5; const rTS = r;
    gop(rows, merges, r, 0, 1, 'THÔNG SỐ BỘ CỬA', 'hdrW'); dat(rows, r, 2, 'Đơn vị', 'hdrW'); dat(rows, r, 3, 'Giá trị', 'hdrW'); gop(rows, merges, r, 5, 8, 'HÌNH DÁNG BỘ CỬA', 'hdrW'); heights[r] = 22; r++;
    const rAnh = r, ts = [['Hệ nhôm', '–', ('VP hệ ' + heHien(P, door.he)).toUpperCase(), 0], ['Ký hiệu bộ', '–', door.ky_hieu, 0], ['Mã mẫu', '–', maMauX(P, door), 0], ['Số cánh', 'cánh', door.loai === 'LUOI' && door.luoi ? Object.values(door.luoi.blocks || {}).filter(b => b.loai && b.loai !== 'F').reduce((a, b) => a + Math.max(1, +b.nc || 1), 0) : door.nc, 0]   /* bộ ghép: cộng số cánh các khối cửa (fix = 0) – trước ghi door.nc = 1 */,
      ['Rộng W', 'mm', door.w, 1], ['Cao H', 'mm', door.h, 1], ['Số lượng', 'bộ', door.sl, 1]];
    let rSL = 0;
    ts.forEach(([a, dv, v, nhap]) => { gop(rows, merges, r, 0, 1, a, 'lbWm'); const dai = !nhap && String(v == null ? '' : v).length > 14;   /* giá trị dài (mã mẫu FIX-FIX-FIX+CDQN2C_55_VP…) → gộp qua ô Đơn vị cho đủ chữ (anh nhắc 19/12/2026) */
      if (dai) { gop(rows, merges, r, 2, 3, v, 'cbm'); if (String(v).length > 26) heights[r] = 32; } else { dat(rows, r, 2, dv, 'dvI'); dat(rows, r, 3, v, nhap ? 'yelC' : 'cbm'); }
      if (a === 'Số lượng') rSL = r; heights[r] = heights[r] || 22; r++; });
    const thongBao = kq.loi.concat(kq.canh_bao);
    if (thongBao.length) { gop(rows, merges, r, 0, 3, thongBao.join(' / '), 'noteY'); heights[r] = 15 * Math.min(4, 1 + Math.floor(thongBao.join(' / ').length / 60)); r++; }    const rHet = r - 1; gop(rows, merges, rAnh, 5, 8, '', 'box', rHet);
    if (anh && anh.png) { const cw = rongPt(W, false), bw = cw[5] + cw[6] + cw[7] + cw[8] - 20; let bh = 0; for (let k = rAnh; k <= rHet; k++) bh += Math.floor((heights[k] || 15) * 4 / 3) * 0.75; bh -= 22;   /* Excel làm tròn dòng theo px + chừa lề 10 pt mỗi bên: hình không đè biên khung (anh nhắc 19/12/2026) */
      const s = Math.min(bw / anh.w, bh / anh.h), w = anh.w * s, h = anh.h * s;
      anh.dat = { png: anh.png, c: 5, r: rAnh, dx: 10 + (bw - w) / 2, dy: 11 + (bh - h) / 2, w, h }; }
    // bảng kính
    r++; heights[r - 1] = 8;
    gop(rows, merges, r, 0, 2, 'Kính', 'hdrW'); ['Ký hiệu / symbol', 'W (mm)', 'H (mm)', 'S.L / Bộ', 'Tổng', 'Hmuc'].forEach((t, k) => dat(rows, r, 3 + k, t, 'hdrW')); r++;
    const rk = r, rkH = r - 1;
    kq.kinh.forEach((l, i) => { const R = r + 1; gop(rows, merges, r, 0, 2, String(l.ten || door.kinh).toUpperCase(), 'kC'); dat(rows, r, 3, door.ky_hieu + '#K' + (i + 1), 'kNc');
      dat(rows, r, 4, Math.round(l.w), 'kN'); dat(rows, r, 5, Math.round(l.h), 'kN'); dat(rows, r, 6, l.n, 'kN'); rows[r][7] = { v: '', f: `G${R}*$D$${rSL + 1}`, s: 'kN' }; dat(rows, r, 8, 'c', 'kNc'); heights[r] = 26; r++; });
    gop(rows, merges, r, 0, 5, '', 'box'); dat(rows, r, 6, 'Tổng:', 'lbR'); rows[r][7] = { v: '', f: kq.kinh.length ? `SUM(H${rk + 1}:H${r})` : '0', s: 'totN' }; dat(rows, r, 8, '', 'box'); r++;
    const rkT = r - 1;
    // bảng nhôm
    r++; heights[r - 1] = 10;
    ['STT', 'TÊN GỌI', 'MÃ SỐ', 'CÔNG THỨC', 'DÀI(mm)', 'S.L/BỘ', 'TỔNG', 'GHI CHÚ', 'Hmuc'].forEach((t, k) => dat(rows, r, k, t, 'hdrW')); r++;
    const rn = r, rnH = r - 1;
    kq.nhom.forEach((l, i) => { const R = r + 1, gg = goc(l.gc), lu = luat.get(l.id), ctg = E.ctDong ? E.ctDong(l, kq, hRules) : (lu && lu.ct), ct = ctg ? String(ctg).replace(/\{([A-Za-z_0-9]+)\}/g, '$1') + (l.ctv ? ' (' + l.ctv + ')' : '') : '';   /* in kèm giá trị biến: =LC+19*2+5*2 (LC = 916) – nhà máy đọc được (anh duyệt 19/12/2026) */
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, l.ten, 'cm'); dat(rows, r, 2, maNCC(l.ma), 'codeR'); dat(rows, r, 3, ct, 'ctI'); dat(rows, r, 4, P.lc && P.lc.giuLe ? Math.round(l.len * 10) / 10 : Math.round(l.len), P.lc && P.lc.giuLe ? 'nI1' : 'nI');   /* P.lc.giuLe: giữ 0,5 như OPERA (anh chốt Nhà Mai Nam 19/12/2026) */
      dat(rows, r, 5, l.n, 'nB'); rows[r][6] = { v: '', f: `F${R}*$D$${rSL + 1}`, s: 'nB' }; dat(rows, r, 7, gg, gg === '90x90' ? 'gocI' : 'gocR'); dat(rows, r, 8, 'K', 'ccm'); r++; });
    dat(rows, r, 0, kq.nhom.length + 1, 'ccm'); dat(rows, r, 1, 'TỔNG', 'lbW'); dat(rows, r, 2, 'ΣNHOM', 'lbW'); dat(rows, r, 3, '', 'box'); dat(rows, r, 4, '-', 'ccm');
    rows[r][5] = { v: '', f: kq.nhom.length ? `SUM(F${rn + 1}:F${r})` : '0', s: 'totNc' }; rows[r][6] = { v: '', f: kq.nhom.length ? `SUM(G${rn + 1}:G${r})` : '0', s: 'totNc' }; dat(rows, r, 7, '', 'box'); dat(rows, r, 8, '', 'box'); r++;
    const rnT = r - 1;
    // vật tư lắp ở nhà xưởng & công trường
    const rvH = r; gop(rows, merges, r, 0, N - 1, 'VẬT TƯ LẮP Ở NHÀ XƯỞNG & CÔNG TRƯỜNG', 'valWR'); r++;
    ['Stt', 'TÊN VẬT TƯ', 'MÃ SỐ', 'Đ.VỊ', 'SL/BỘ', 'TỔNG', 'NCC', 'GHI CHÚ', 'Hmuc'].forEach((t, k) => dat(rows, r, k, t, 'hdrW')); r++;
    const vt = kq.vt.filter(l => l.tb === 'XUONG').concat(kq.vt.filter(l => l.tb !== 'XUONG'));
    vt.forEach((l, i) => { const R = r + 1, ct = l.tb !== 'XUONG', a = ct ? 'lc' : 'cm', b = ct ? 'lcc' : 'ccm';
      dat(rows, r, 0, i + 1, b); dat(rows, r, 1, l.ten, a); dat(rows, r, 2, l.ma, b); dat(rows, r, 3, l.dvt, b); dat(rows, r, 4, r2(l.qty), ct ? 'ln2' : 'n2');
      rows[r][5] = { v: '', f: `ROUND(E${R}*$D$${rSL + 1},2)`, s: ct ? 'ln2' : 'n2' }; dat(rows, r, 6, l.ncc || '', a); dat(rows, r, 7, gcIn(l.gc), a); dat(rows, r, 8, 'C', b); r++; });
    const rvT = r - 1;
    dongKy(rows, merges, N, ['Người lập', 'Kiểm tra', 'Xưởng nhận']);
    // BẢN VẼ kèm phiếu (anh yêu cầu 19/12/2026): mặt đứng kiểu OPERA + mặt cắt nút NCC 1-1 / 2-2 có mã nhôm – sang trang mới, rộng hết A:I
    const ngat = [], anhBV = []; let rBV = -1, rBVh = -1;
    if (banVe && banVe.png) { ngat.push(rows.length - 1); rBVh = rows.length; gop(rows, merges, rBVh, 0, N - 1, 'BẢN VẼ ' + door.ky_hieu + ' – MẶT ĐỨNG · MẶT CẮT NÚT NCC (mã nhôm trên mặt cắt; DXF 1:1 mm xuất từ web)', 'hdrW'); heights[rBVh] = 22;
      const cw = rongPt(W, false), bw = cw.reduce((a, b) => a + b, 0) - 8, sc = Math.min(bw / banVe.w, 700 / banVe.h), iw = banVe.w * sc, ih = banVe.h * sc, HR = 21, nR = Math.max(1, Math.ceil((ih + 8) / HR));   /* dòng 21 pt = 28 px tròn → Excel không làm tròn lệch; khung ôm vừa hình, hình canh giữa (anh: trình bày chỉnh chu, tỷ lệ in hợp lý 19/12/2026) */   /* +2 dòng dự phòng: Excel làm tròn px nên hình dài hơn tổng dòng, che mất cạnh dưới khung (rà HSGC 19/12/2026) */
      rBV = rBVh + 1; for (let k = 0; k < nR; k++) heights[rBV + k] = HR; gop(rows, merges, rBV, 0, N - 1, '', 'box', rBV + nR - 1);
      if (banVe.k) { const tl = 1 / (banVe.k * 0.75 * sc * 0.35278), tl5 = Math.round(tl / 5) * 5 || Math.round(tl); rows[rBVh][0].v += ' · TL ≈ 1:' + tl5 + ' (A4)'; }
      anhBV.push({ png: banVe.png, c: 0, r: rBV, dx: 4 + (bw - iw) / 2, dy: 4 + (nR * HR - 8 - ih) / 2, w: iw, h: ih }); }
    const sh = { name: door.ky_hieu, widths: W, rows, merges, heights, footer: chanTrang(P), logoBox: { c0: 0, c1: 2, r0: 0, r1: 3 },
      khung: [{ r1: 0, c1: 0, r2: 3, c2: N - 1 }, { r1: rTS, c1: 0, r2: rHet, c2: 3 }, { r1: rTS, c1: 5, r2: rHet, c2: N - 1 }, { r1: rkH, c1: 0, r2: rkT, c2: N - 1 }, { r1: rnH, c1: 0, r2: rnT, c2: N - 1 }, { r1: rvH, c1: 0, r2: rvT, c2: N - 1 }] };
    if (anh && anh.dat) sh.images = [anh.dat];
    if (anhBV.length) { sh.images = (sh.images || []).concat(anhBV); sh.ngatTrang = ngat; sh.khung.push({ r1: rBVh, c1: 0, r2: rBV + Math.max(1, Math.ceil((anhBV[0].h + 8) / 20)) + 2 - 1, c2: N - 1 }); }
    return sh;
  }

  // ---------- 6. DANH MỤC PROFILE – mặt cắt NCC chuẩn (A4 ngang) ----------
  function inDanhMucProfile(P, TONG, anhMC) {
    const N = 11, rows = [], merges = [], heights = { 4: 24 };
    let r = khoiDau(rows, merges, N, 2, [['Công trình:', P.ten || ''], ['ĐỊA CHỈ:', P.dia_chi || ''], ['NGUỒN:', 'Catalogue NCC chuẩn (skill /vietphap, /namsung) – tạo ' + ((root.ADP_NCC || {}).tao || ''), 'lbW', 'valW']], 'DANH MỤC PROFILE – MẶT CẮT NCC');
    ['STT', 'Mặt cắt', 'Mã NCC', 'Tên NCC', 'Hệ', 'T (mm)', 'W × H (mm)', 'kg/m (NCC)', 'Tổng dài (m)', 'Khối lượng (kg)', 'Ghi chú NCC'].forEach((t, k) => dat(rows, r, k, t, 'hdrW')); heights[r] = 30; r++;
    const g = new Map(); TONG.cua.forEach(({ door, r: kq }) => kq.nhom.forEach(l => g.set(l.ma, (g.get(l.ma) || 0) + l.len * l.n * door.sl)));
    const images = [], WD = [5, 34, 14, 24, 22, 7, 12, 9, 10, 10, 18], cw = rongPt(WD, true);   // cột Mặt cắt rộng, dòng cao 112 pt để in đủ kích thước NCC
    [...g.keys()].sort().forEach((ma, i) => { const R = r + 1, x = NCC()[ma] || {};
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, x.svg ? '' : 'không có hình', 'ccm'); dat(rows, r, 2, x.ma || ma, 'codeR'); dat(rows, r, 3, x.ten || 'không có trong CSDL NCC', 'cm'); dat(rows, r, 4, x.he || '', 'cm');
      dat(rows, r, 5, x.T || '', 'ccm'); dat(rows, r, 6, x.W ? (r1(x.W) + ' × ' + r1(x.H)) : '', 'ccm'); dat(rows, r, 7, x.kg || '', 'n2'); dat(rows, r, 8, r2(g.get(ma) / 1000), 'n2');
      rows[r][9] = { v: '', f: `IF(H${R}="","",ROUND(H${R}*I${R},2))`, s: 'n2' }; const ng = nguonX(x.ma || ma); dat(rows, r, 10, [x.ncc, x.ghi, x.dim ? 'Dim NCC: ' + x.dim : '', ng ? 'Nguồn: ' + ng : ''].filter(Boolean).join(' – '), 'cm'); heights[r] = 112;
      const a = anhMC && anhMC[ma]; if (a) { const bw = cw[1] - 6, bh = 112 - 6, s = Math.min(bw / a.w, bh / a.h); images.push({ png: a.png, c: 1, r, dx: 3 + (bw - a.w * s) / 2, dy: 3 + (bh - a.h * s) / 2, w: a.w * s, h: a.h * s }); }
      r++; });
    const rd = r - g.size; gop(rows, merges, r, 0, 7, 'TỔNG', 'totC'); rows[r][8] = { v: '', f: `SUM(I${rd + 1}:I${r})`, s: 'totN2' }; rows[r][9] = { v: '', f: `SUM(J${rd + 1}:J${r})`, s: 'totN2' }; dat(rows, r, 10, '', 'box');
    return { name: 'DANH MUC PROFILE', widths: WD, rows, merges, heights, landscape: true, footer: chanTrang(P), images, logoBox: khoiDau.box, khung: [khoiDau.hdr, { r1: rd - 1, c1: 0, r2: r, c2: N - 1 }] };
  }

  // ---------- ảnh: hình bộ cửa (SVG của trang Bộ cửa) + mặt cắt NCC → PNG ----------
  function svgPng(svg, scale, trong) {
    return new Promise(res => {
      try {
        const m = svg.match(/viewBox="([\d.\-\s]+)"/); const vb = m ? m[1].trim().split(/\s+/).map(Number) : [0, 0, 400, 400];
        const w = vb[2], h = vb[3], k = scale || 3;
        let s = svg.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sstyle="[^"]*"/, '<svg$1').replace('<svg', `<svg width="${w * k}" height="${h * k}"`);
        if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d');
          if (!trong) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0, c.width, c.height);   /* trong = nền trong suốt: ảnh bản vẽ không che viền khung ô Excel */
          c.toBlob(b => b.arrayBuffer().then(ab => res({ png: new Uint8Array(ab), w: w * 0.75, h: h * 0.75 })), 'image/png'); };
        img.onerror = () => res(null); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      } catch (e) { res(null); }
    });
  }
  // mặt cắt NCC → PNG đúng kích thước ô (pt), MỌI hình cùng độ dày nét 0,9 pt và cùng lề (anh nhắc 18/12/2026: nét phải giống nhau, đồng bộ)
  function mcPng(x, wPt, hPt) {
    return new Promise(res => { try {
      const k = 4, c = document.createElement('canvas'); c.width = Math.round(wPt * k); c.height = Math.round(hPt * k); const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      const pad = 3 * k, s = Math.min((c.width - 2 * pad) / x.W, (c.height - 2 * pad) / x.H), tx = (c.width - x.W * s) / 2, ty = (c.height - x.H * s) / 2;
      const p = new Path2D(); p.addPath(new Path2D(x.svg), new DOMMatrix([s, 0, 0, s, tx, ty]));
      g.strokeStyle = '#000'; g.lineWidth = 0.9 * k; g.lineJoin = 'round'; g.stroke(p);
      c.toBlob(b => b.arrayBuffer().then(ab => res({ png: new Uint8Array(ab), w: wPt, h: hPt })), 'image/png');
    } catch (e) { res(null); } });
  }
  async function anhDuAn(P, D, TONG) {
    const anh = {}, anhMC = {};
    const ve = root.ADPApp && root.ADPApp.veCua;
    const banVe = {}, bv = root.ADPApp && root.ADPApp.svgBanVe;   // bản vẽ mặt đứng + mặt cắt nút NCC từng bộ (như màn hình Bộ cửa)
    // BẢN IN: nét mặt cắt nút NCC nằm trong nhóm scale nên in ra rất mảnh, mờ (anh nhắc 19/12/2026) → đậm + đen hơn, nét không co theo scale, ảnh phân giải cao hơn
    const damIn = (s, bwIn = 540, bhIn = 660) => { try { const doc = new DOMParser().parseFromString(s, 'image/svg+xml'), M = { '#111': ['#000', 0.85], '#A0826D': ['#5A3F2E', 0.55], '#7A7C83': ['#2F3135', 0.5], '#2E7D32': ['#145018', 0.55], '#2E6DB4': ['#16457F', 0.7] };   /* đơn vị viewBox ≈ 0,92 pt in – Excel nén ảnh ~220 ppi nên nét < 0,7 pt in ra xám mờ */
      doc.querySelectorAll('path').forEach(p => { const m = M[p.getAttribute('stroke')]; const g = p.closest('g[transform]'); if (m && g) { const k = +((g.getAttribute('transform') || '').match(/scale\(([\d.]+)/) || [, 1])[1] || 1; p.setAttribute('stroke', m[0]); p.setAttribute('stroke-width', (m[1] / k).toFixed(3)); p.removeAttribute('vector-effect'); }   /* bề dày tính theo đơn vị bản vẽ gốc: chia cho scale của nhóm (non-scaling-stroke tính theo px ảnh – mảnh hơn) */ });
      doc.querySelectorAll('text').forEach(t => { const fz = parseFloat(t.getAttribute('font-size')); if (!(fz > 0 && fz <= 7) || (t.getAttribute('fill') || '').toUpperCase() !== '#1E1E20' || !/^(SHAL\s*|ADM\s*)?[A-Z]{0,3}\d{3,5}/.test(t.textContent.trim())) return; t.setAttribute('font-size', (fz * 1.4).toFixed(1)); t.setAttribute('fill', '#000'); t.setAttribute('y', (parseFloat(t.getAttribute('y')) - fz * 0.45).toFixed(1)); });   /* chỉ chữ MÃ THANH trong khung mặt cắt (6,2 → 8,7), nhấc lên khỏi nét profile; dim / chú thích giữ nguyên (anh: làm to chữ, tránh đè 19/12/2026) */   /* chữ mã thanh / dim trong khung mặt cắt (6,2) in ~5 pt → ×1,45 + viền trắng để không lẫn nét (anh: làm to chữ 19/12/2026) */
      /* CHUẨN NÉT IN (anh yêu cầu 19/12/2026 – rà toàn bộ đường nét khi in; sổ QUY_TAC_NET_IN_ADP_PM.md): quy đổi bề dày ra pt THỰC trên giấy
         (khổ in ~540 × 660 pt), nâng lên mức tối thiểu theo bậc nét EW: nét cắt nhôm nút 0,7 · kính 0,5 · khung/cánh mặt đứng 0,6 · nét đứt (cắt, chiều mở) 0,5 ·
         dim / gióng / gioăng / phụ 0,35 pt; màu nhạt (độ sáng > 0,55) làm đậm để máy in laser không ra xám mờ. Chữ (viền trắng) không đụng. */
      const vb = (doc.documentElement.getAttribute('viewBox') || '0 0 1000 1000').trim().split(/[\s,]+/).map(Number), ptU = Math.min(bwIn / (vb[2] || 1000), bhIn / (vb[3] || 1000));
      const kOf = el => { let k = 1, e = el.parentNode; while (e && e.getAttribute) { const m = (e.getAttribute('transform') || '').match(/scale\(([\d.]+)/); if (m) k *= +m[1]; e = e.parentNode; } return k; };
      const sang = c => { const m = String(c || '').match(/^#([0-9a-f]{6})$/i); if (!m) return 0; const v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; };
      const dam = c => { const v = parseInt(c.slice(1), 16), f = 0.55; return '#' + [v >> 16, (v >> 8) & 255, v & 255].map(x => Math.round(x * f).toString(16).padStart(2, '0')).join(''); };
      doc.querySelectorAll('[stroke-width]').forEach(el => { const c = el.getAttribute('stroke'); if (!c || c === 'none' || el.tagName === 'text' || /^(#fff(fff)?|white|#e3f0f8)$/i.test(c)) return;
        const k = kOf(el), sw = +el.getAttribute('stroke-width'); if (!(sw > 0)) return; const pt = sw * k * ptU, nut = k !== 1;
        const min = nut ? (/^#(000|111)$/i.test(c) ? 0.7 : /^#(16457f|2e6db4)$/i.test(c) ? 0.5 : 0.35) : el.hasAttribute('stroke-dasharray') ? 0.5 : el.tagName === 'polygon' ? 0.6 : 0.35;
        if (pt < min) el.setAttribute('stroke-width', (min / (k * ptU)).toFixed(3));
        if (sang(c) > 0.55) el.setAttribute('stroke', dam(c)); });
      return new XMLSerializer().serializeToString(doc.documentElement); } catch (e) { return s; } };
    if (bv) for (const { door, r } of TONG.cua) { try { const s = bv(door, r); if (s) { const p = await svgPng(damIn(s), 3.6, true), mk = s.match(/data-k="([\d.]+)"/); if (p) { p.k = mk ? +mk[1] : 0; banVe[door.id] = p; } } } catch (e) { } }
    if (ve) for (const { door, r } of TONG.cua) { const s = ve(door, r); if (s) anh[door.id] = await svgPng(damIn(s, 230, 200), 3); }   /* hình dáng bộ cửa đầu phiếu: cùng chuẩn nét in */
    const ds = new Set(); TONG.cua.forEach(({ r }) => r.nhom.forEach(l => ds.add(l.ma)));
    for (const ma of ds) { const x = NCC()[ma]; if (!x || !x.svg) continue; const sw = Math.max(x.W, x.H) / 90;
      const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-sw} ${-sw} ${x.W + 2 * sw} ${x.H + 2 * sw}"><path d="${x.svg}" fill="none" stroke="#000" stroke-width="${sw}" stroke-linejoin="round"/></svg>`;
      anhMC[ma] = root.ADPMatCat ? await svgPng(root.ADPMatCat.svg(Object.assign({ ma }, x), { w: 400, h: 300, du: true, fs: 0.065 }), 8) : await mcPng(x, 100, 80); }   // mặt cắt NCC + đủ kích thước NCC (js/mat-cat.js)
    // logo ADP (img/logo-adp.png, cắt từ đơn đặt hàng mẫu) cho ô logo đầu mọi trang
    let logo = null; try { const rs = await fetch('img/logo-adp.png'); if (rs.ok) { const ab = new Uint8Array(await rs.arrayBuffer()); const bm = await createImageBitmap(new Blob([ab], { type: 'image/png' })); logo = { png: ab, w: bm.width, h: bm.height }; } } catch (e) { logo = null; }
    return { anh, anhMC, logo, banVe };
  }
  function sheetsFormIN(loai, P, D, TONG, img) {
    img = img || { anh: {}, anhMC: {} }; khoiDau.tang = (P.tang || '').toUpperCase();
    const bo = TONG.cua.map(({ door, r }) => inPhieuBo(P, door, r, D, img.anh[door.id] ? Object.assign({}, img.anh[door.id]) : null, (img.banVe || {})[door.id] || null));
    const ds = loai === 'hsgc' ? [inTongHopGiaCong(P, TONG)].concat(bo)
      : [inTongHopGiaCong(P, TONG), inTongHopNhom(P, TONG), inKinh(P, TONG), inXuatKho(P, TONG, 'XUONG', 'DN XK'), inXuatKho(P, TONG, 'CT', 'DNXK CT')].concat(bo, [inDanhMucProfile(P, TONG, img.anhMC)]);   // COVER lên đầu (rà soát V4)
    // logo ADP canh giữa ô logo (giữ tỉ lệ, chừa 4 pt)
    if (img.logo) ds.forEach(sh => { const b = sh.logoBox; if (!b) return; const cw = rongPt(sh.widths, sh.landscape); let bw = 0, bh = 0;
      for (let c = b.c0; c <= b.c1; c++) bw += cw[c]; for (let r = b.r0; r <= b.r1; r++) bh += (sh.heights && sh.heights[r]) || 15; bw -= 8; bh -= 8;
      const s = Math.min(bw / img.logo.w, bh / img.logo.h), w = img.logo.w * s, h = img.logo.h * s;
      sh.images = (sh.images || []).concat([{ png: img.logo.png, c: b.c0, r: b.r0, dx: 4 + (bw - w) / 2, dy: 4 + (bh - h) / 2, w, h }]); });
    return ds;
  }

  // =====================================================================================================
  // LIST CẮT – port code list cắt v8 EVERLAND (js/toi-uu-cat.js = ADPCut, anh duyệt 18/12/2026; nghiệm thu khớp 121/121 mẫu).
  // Bộ in: IN1 THỐNG KÊ NHÔM · IN2 LIST CẮT (đồ họa 1D) · IN3 PHIẾU DUYỆT · IN4 TỔNG HỢP MÃ · IN5 ĐƠN HÀNG · IN6 DC MỚI · 4.1 KIỂM TRA CHÉO.
  // Đầu vào: P.lc.dm (2.3 dán từ HSGC) – trống thì tự sinh từ code anh Hậu (mỗi bộ 1 dòng). Dải: P.lc.dai {mã: '6000' | '4000;5700' | ''}.
  // =====================================================================================================
  const lamTronDai = m => { m = Number(m) || 0; return m - Math.floor(m) >= 0.9 ? Math.floor(m) + 1 : Math.floor(m); };   // 2.3 cột D
  const maGoc = m => String(m || '').replace(/^SHAL\s*/i, '').replace(/\s+/g, '');
  const hienMa = m => maNCC(maGoc(m));
  function dmLC(P, TONG) {
    const lc = P.lc || {};
    if (lc.dm && lc.dm.length) return lc.dm;
    const out = [];
    TONG.cua.forEach(({ door, r }) => r.nhom.forEach(l => out.push({ ma: l.ma, dai: lc.giuLe ? Math.round(l.len * 10) / 10 : lamTronDai(l.len),   /* lc.giuLe: giữ số lẻ 0,5 như OPERA (Nhà Mai Nam 19/12/2026) */ sl: l.n * (door.sl || 1), goc: goc(l.gc), nhan: door.ky_hieu, bo: door.ky_hieu, ten: l.ten })));
    return out;
  }
  function chayLC(P, TONG) {
    const lc = P.lc || {}, dm = dmLC(P, TONG), dsMa = [];
    dm.forEach(x => { const m = maGoc(x.ma); if (m && !dsMa.includes(m)) dsMa.push(m); });
    const daiMa = lc.dai || {};
    const ts = Object.assign({ kerf: 15, chua: 0, dc: 400, note: 'LƯU DC', catSat: 1, ghepGoc: 0, nguong2Dai: 0.5 }, lc.ts || {});
    // dải trống nhưng ĐÃ ĐẶT cây MỚI (số cây đặt / tồn) → dùng đúng dải đã đặt, không tự chọn dải khác (quy tắc "list cắt theo số cây đã đặt");
    // chỉ mã chưa đặt mới để máy tự chọn 3500–7000 (rà soát 18/12/2026: EVERLAND ADM12001 đặt 6000 mà máy tự chọn 6400/4800)
    const datMoi = m => [...new Set((lc.slDat || []).filter(q => maGoc(q.ma) === m && !/T[OỒ]N|DC/i.test(q.loai || '') && Number(q.dai) > 0 && Number(q.sl) > 0).map(q => Number(q.dai)))].sort((a, b) => a - b).join(';');
    /* lc.daiChung: dải chung cho MỌI mã khi ô dải riêng trống (vd '6000'); lc.khongTon: không dùng tồn kho / DC – bỏ dòng TỒN (anh: Nhà Mai Nam toàn cây 6000, không dùng tồn 19/12/2026) */
    const slDung = (lc.slDat || []).filter(q => !(lc.khongTon && /T[OỒ]N|DC/i.test(q.loai || ''))), daiChung = String(lc.daiChung || '').trim();
    const R = root.ADPCut.run({ dm, dai: dsMa.map(m => ({ ma: m, dai: daiMa[m] != null && String(daiMa[m]).trim() !== '' ? String(daiMa[m]) : (datMoi(m) || daiChung) })), slDat: slDung, ts });
    R.daiDung.forEach(d => { const m = maGoc(d.ma); if (!(daiMa[m] != null && String(daiMa[m]).trim() !== '') && datMoi(m)) d.theoDon = true; });
    R.dm = dm; R.nguonDm = lc.dm && lc.dm.length ? '2.3 dán từ HSGC (' + dm.length + ' dòng)' : 'tự sinh từ code bóc tách (' + dm.length + ' dòng)'; R.cheDoKho = (lc.khongTon ? 'KHÔNG dùng tồn kho' : 'có dùng tồn kho (nếu đã nhập)') + (daiChung ? ' · dải chung ' + daiChung : '');
    return R;
  }
  const mau10 = [16247773, 13431551, 14348258, 14083324, 15523812, 15986394, 10086143, 14998742, 13427967, 15652797]
    .map(v => '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map(x => x.toString(16).padStart(2, '0')).join(''));   // MauVach v8 (BGR → RGB)
  // đồ họa 1D 1 dòng LIST CẮT → PNG (y như TrinhBayLC v8: ô 14 pt, số đậm giữa, 45° vát thật, nhãn dưới khi vừa, dư nét đứt DC cam / phế xám)
  function veCayV8(G, R, wPt, hPt, mauNhan) {
    return new Promise(res => {
      const k = 3, c = document.createElement('canvas'); c.width = Math.round(wPt * k); c.height = Math.round(hPt * k); const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(k, k);
      const kerf = R.ts.kerf, x0 = 4, wT = wPt - 8, sc = wT / G.dai, t = 7, h = 14; let x = x0 + G.chua * sc;
      const lbl = L => { const m = G.nhan.get(String(L)); return m.size === 1 ? [...m.keys()][0] : [...m.keys()].join('/'); };
      const oneLen = G.nhan.size === 1;
      let fs = 10; G.seq.forEach(L => { const s = String(L), w = L * sc; if (w < s.length * 10 * 0.55 + 2) fs = Math.min(fs, (w - 2) / (s.length * 0.55)); }); if (fs < 8) fs = 8;
      G.seq.forEach((L, j) => {
        const w = L * sc, m = G.nhan.get(String(L)), nh = lbl(L), gc = G.gocTung[j] || '90x90', dd = Math.min(14, w * 0.35);
        const vl = gc === '45x45' || gc.startsWith('45') ? dd : 0, vr = gc === '45x45' || gc.endsWith('45') ? dd : 0;
        g.beginPath(); g.moveTo(x + vl, t); g.lineTo(x + w - vr, t); g.lineTo(x + w, t + h); g.lineTo(x, t + h); g.closePath();
        g.fillStyle = m.size === 1 ? mauNhan(nh) : '#fff'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = 0.8; g.stroke();
        g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${fs}px Calibri, Arial`; g.fillText(String(L), x + w / 2, t + h / 2 + 0.5);
        if (!(oneLen && m.size > 1) && nh.length * 6 + 4 <= w) { g.font = '700 9px Calibri, Arial'; g.fillText(nh, x + w / 2, t + h + 8); }
        x += w + kerf * sc;
      });
      if (oneLen) { const m = G.nhan.values().next().value; if (m.size > 1) { const s = [...m.keys()].join(' / '), wa = x - kerf * sc - (x0 + G.chua * sc); if (s.length * 5 <= wa) { g.font = '700 10px Calibri, Arial'; g.fillText(s, x0 + G.chua * sc + wa / 2, t + h + 8); } } }
      const du = x0 + wT - x;
      if (du > 1.5) { const dc = G.phe >= G.thr; g.setLineDash([3, 2]); g.fillStyle = dc ? '#FFCC99' : '#F2F2F2'; g.fillRect(x, t, du, h); g.strokeStyle = '#404040'; g.lineWidth = 0.75; g.strokeRect(x, t, du, h); g.setLineDash([]);
        const s = (dc ? 'DC ' : '') + Math.round(G.phe); let f = 7.5; if (du < s.length * f * 0.55 + 2) f = Math.max(5, (du - 2) / (s.length * 0.55));
        g.fillStyle = '#000'; g.font = `400 ${f}px Calibri, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + du / 2, t + h / 2 + 0.5); }
      c.toBlob(b => b.arrayBuffer().then(ab => res({ png: new Uint8Array(ab), w: wPt, h: hPt })), 'image/png');
    });
  }
  function dauLC(rows, merges, N, L, tieuDe, chuThich, thongSo) {
    gop(rows, merges, 0, 0, L - 1, '', 'def', 2);
    gop(rows, merges, 0, L, N - 1, tieuDe, 't14'); gop(rows, merges, 1, L, N - 1, chuThich, 'italcW'); gop(rows, merges, 2, L, N - 1, thongSo, 'lbWw');
    return { logoBox: { c0: 0, c1: L - 1, r0: 0, r1: 2 }, khung: { r1: 0, c1: 0, r2: 2, c2: N - 1 } };
  }
  const thongSoLC = R => `Mạch cắt (lưỡi dao) = ${R.ts.kerf} mm | Chừa mỗi đầu cây = ${R.ts.chua} mm | Ngưỡng lưu DC = ${R.ts.dc} mm | ${Number(R.ts.catSat) === 1 ? 'Cắt sát đầu cây (như phần mềm cắt 1D)' : 'Mỗi cây thêm 1 vết cắt (HSGC cũ)'}`;
  const tenLC = (P, s) => s + ' – ' + String(P.so_hsgc || P.ten || '').toUpperCase();
  const DOT = ['NHAP'];
  // ---- IN1. THỐNG KÊ NHÔM: ĐẶT – CẦN THEO LIST CẮT – CÒN LẠI
  function inThongKeV8(P, R) {
    const N = 12, rows = [], merges = [], heights = { 0: 26, 1: 28, 2: 28, 3: 6, 4: 46 };
    const d = dauLC(rows, merges, N, 3, tenLC(P, 'THỐNG KÊ NHÔM: ĐẶT – CẦN THEO LIST CẮT – CÒN LẠI'), 'Mỗi dòng = 1 mã + dải cây + loại (MỚI / TỒN). SL đặt trống = chưa nhập số cây đặt (không giới hạn khi tối ưu). Mức: ĐỎ thiếu · VÀNG vừa đủ · XANH đủ và dư.', thongSoLC(R));
    let r = 4; ['STT', 'Mã', 'Diễn giải', 'Dài thanh\n(mm)', 'SL đặt / tồn\n(thanh)', 'Loại', 'Đem uốn\n(thanh)', 'Thanh dùng cắt\n= E − G', 'Cần theo\nLIST CẮT', 'Còn lại\n= H − I', 'Mức', 'TÌNH TRẠNG'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); r++;
    const rd = r, kqM = new Map(R.kq.map(o => [o.ma + '|' + o.dai + '|' + o.loai, o]));
    R.kho.forEach((k, i) => { const R1 = r + 1, o = kqM.get(k.ma + '|' + k.dai + '|' + k.loai), can = o ? o.cay : 0, co = k.qty0 >= 0 ? k.qty0 : null, x = NCC()[maGoc(k.ma)];
      const con = co == null ? null : co - can, muc = co == null ? 'CHƯA ĐẶT' : con < 0 ? 'ĐỎ' : con === 0 ? 'VÀNG' : 'XANH';
      const tt = co == null ? 'Cần đặt ' + can + ' thanh ' + k.dai : con < 0 ? '⛔ Thiếu ' + (-con) + ' thanh' : con === 0 ? '✓ Vừa đủ' : '✓ Đủ · dư ' + con + ' thanh (' + (con * k.dai / 1000).toFixed(1) + ' m)';
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, hienMa(k.ma), 'codeR'); dat(rows, r, 2, x ? x.ten : '', 'cm'); dat(rows, r, 3, k.dai, 'nB'); dat(rows, r, 4, co == null ? '' : co, 'nB'); dat(rows, r, 5, k.loai, 'ccm');
      dat(rows, r, 6, 0, 'nB'); rows[r][7] = { v: '', f: `IF(E${R1}="","",E${R1}-G${R1})`, s: 'nB' }; dat(rows, r, 8, can, 'nR'); rows[r][9] = { v: '', f: `IF(E${R1}="","",H${R1}-I${R1})`, s: 'nB' };
      rows[r][10] = { v: '', f: `IF(E${R1}="","CHƯA ĐẶT",IF(J${R1}<0,"ĐỎ",IF(J${R1}=0,"VÀNG","XANH")))`, s: muc === 'ĐỎ' ? 'gocR' : 'ccm' }; dat(rows, r, 11, tt, muc === 'ĐỎ' ? 'lbR' : 'cm'); heights[r] = 20; r++; });
    gop(rows, merges, r, 0, 3, 'TỔNG', 'totC'); ['E', 'G', 'H', 'I', 'J'].forEach((cl, j) => rows[r][[4, 6, 7, 8, 9][j]] = { v: '', f: `SUM(${cl}${rd + 1}:${cl}${r})`, s: 'totNc' }); dat(rows, r, 5, '', 'box');
    gop(rows, merges, r, 10, 11, R.kq.length ? R.tong.cay + ' thanh · ' + R.tong.metCay.toFixed(1) + ' m · hiệu suất ' + (R.tong.hieuSuat * 100).toFixed(1) + '%' : '', 'totL');
    return { name: 'IN1. THONG KE NHOM', widths: [5, 13, 26, 9, 10, 7, 8, 10, 9, 9, 13, 26], rows, merges, heights, landscape: true, footer: chanTrang(P), logoBox: d.logoBox, khung: [d.khung, { r1: 4, c1: 0, r2: r, c2: N - 1 }], lapDong: [4, 4] };   /* cột Mức đủ 'CHƯA ĐẶT' 1 dòng (anh: đè chữ) */
  }
  // ---- IN2. LIST CẮT
  const W_LC = [7, 5, 8, 13, 8, 7, 8, 27, 55, 28];   /* cột Sơ đồ rộng hơn: cây nhiều đoạn không bị cắt chữ (anh khoanh 19/12/2026) */
  function inListCatV8(P, R, anhCay, anhMC) {
    const N = 10, rows = [], merges = [], heights = { 0: 26, 1: 24, 2: 24, 3: 6, 4: 30 }, images = [], khung = [];
    const d = dauLC(rows, merges, N, 3, tenLC(P, 'LIST CẮT VẬT TƯ NHÔM'), 'Mỗi dòng 1 mẫu cắt, SL = số cây cắt theo mẫu. Đoạn màu = đoạn cắt (nhãn bộ bên dưới), ô nét đứt xám = phế, cam = DC lưu kho; đầu vát = góc 45°.',
      `Mạch cắt = ${R.ts.kerf} mm | Chừa mỗi đầu = ${R.ts.chua} mm | Lưu DC ≥ ${R.ts.dc} mm | ${Number(R.ts.catSat) === 1 ? 'Cắt sát đầu cây' : 'Mỗi cây thêm 1 vết'} | Phế = Chiều dài − 2×Chừa − Σ dài đoạn − mạch cắt × Số đoạn`); khung.push(d.khung);
    let r = 4; ['NOTE', 'STT', 'Chiều dài', 'Vật liệu', 'Số lượng', 'Loại cây', 'Phế liệu', 'Sơ đồ (đoạn × SL)', 'Đồ họa 1D', 'Nhãn bộ theo đoạn'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); r++;
    const rd = r, kerf = R.ts.kerf, ngat = [], cao = 46; const K_IN = 523 / 0.82 * 0.96;   // Excel thu nhỏ ~82 % khi vừa 1 trang ngang (đo trên PDF 18/12/2026)
    let r0 = r, conTrang = K_IN - (26 + 24 + 24 + 6 + 30), dau = true; const cwL = rongPt(W_LC, true);   /* MẶT CẮT PROFILE ở dòng ĐẦU mỗi mã mới (anh yêu cầu 19/12/2026): cột Vật liệu = mã + hình mặt cắt NCC */
    R.nhom.forEach((G, i) => { const R1 = r + 1;
      if (i > 0 && (G.ma !== R.nhom[i - 1].ma || G.dai !== R.nhom[i - 1].dai)) { khung.push({ r1: r0, c1: 0, r2: r - 1, c2: N - 1 }); r0 = r; }
      const moiMa = i === 0 || G.ma !== R.nhom[i - 1].ma, mc = moiMa && anhMC && anhMC[maGoc(G.ma)], soDong = (t, wPt) => String(t || '').split('\n').reduce((a, p) => a + Math.max(1, Math.ceil(p.length / Math.max(6, (wPt - 6) / 5.6))), 0),
        hChu = Math.max(soDong(G.sd + (G.gocMa ? '\nGóc cắt (' + G.gocMa + ')' : ''), cwL[7]), soDong(G.nhanTxt, cwL[9])) * 15 + 10, hR = Math.max(mc ? 80 : cao, Math.ceil(hChu / 0.75) * 0.75);   /* chiều cao dòng theo chữ NGAY khi chia trang – không để Excel tự giãn làm lệch ngắt (trang 1 dòng, 19/12/2026) */
      if (conTrang < hR) { ngat.push(r - 1); conTrang = K_IN - 30; }
      conTrang -= hR;
      rows[r] = []; rows[r][0] = { v: '', f: `IF(G${R1}>=${G.thr},"${R.ts.note}","")`, s: 'lbR' }; dat(rows, r, 1, i + 1, 'ccm'); dat(rows, r, 2, G.dai, 'nB'); dat(rows, r, 3, hienMa(G.ma), mc ? 'codeT' : 'codeR');
      dat(rows, r, 4, G.sl, 'nR'); dat(rows, r, 5, G.loai, 'ccm');
      const sum = G.lenKeys.map((L, j) => L + '*' + G.dem[j]).join('+'), nd = G.dem.join('+');
      rows[r][6] = { v: '', f: Number(R.ts.catSat) === 1 ? `MAX(0,C${R1}-2*${G.chua}-(${sum})-${kerf}*(${nd}))` : `C${R1}-2*${G.chua}-${kerf}-(${sum})-${kerf}*(${nd})`, s: 'nB' };
      dat(rows, r, 7, G.sd + (G.gocMa ? '\nGóc cắt (' + G.gocMa + ')' : ''), 'cm'); dat(rows, r, 8, '', 'box'); dat(rows, r, 9, G.nhanTxt, 'cm'); heights[r] = hR;
      if (mc) { const bw = cwL[3] - 6, bh = hR - 22, sc = Math.min(bw / mc.w, bh / mc.h); images.push({ png: mc.png, c: 3, r, dx: 3 + (bw - mc.w * sc) / 2, dy: 18 + (bh - mc.h * sc) / 2, w: mc.w * sc, h: mc.h * sc }); }
      const a = anhCay && anhCay[i]; if (a) images.push({ png: a.png, c: 8, r, dx: 1, dy: Math.max(2, (hR - a.h) / 2), w: a.w, h: a.h }); r++; });
    if (R.nhom.length) khung.push({ r1: r0, c1: 0, r2: r - 1, c2: N - 1 });
    const doanLC = R.nhom.reduce((s, G) => s + G.sl * G.soDoan, 0), metLC = R.nhom.reduce((s, G) => s + G.sl * G.sumL, 0) / 1000;
    gop(rows, merges, r, 0, 3, 'TỔNG', 'totC'); rows[r][4] = { v: '', f: `SUM(E${rd + 1}:E${r})`, s: 'totNc' }; dat(rows, r, 5, '', 'box'); rows[r][6] = { v: '', f: `SUMPRODUCT(E${rd + 1}:E${r},G${rd + 1}:G${r})`, s: 'totNc' };
    dat(rows, r, 7, 'mm phế (tổng)', 'totL'); gop(rows, merges, r, 8, 9, (doanLC === R.tong.doanCan ? '✔ ' : '⛔ LỆCH · ') + doanLC + ' đoạn = định mức ' + R.tong.doanCan + ' · ' + metLC.toFixed(3) + ' m cắt ' + (Math.abs(metLC - R.tong.metCan) < 0.05 ? '✔' : '⛔ lệch') + ' · ' + R.tong.cay + ' cây · ' + R.tong.metCay.toFixed(1) + ' m cây · DC ' + R.tong.dc.toFixed(3) + ' m', 'totL'); heights[r] = 24;
    khung.push({ r1: r, c1: 0, r2: r, c2: N - 1 });
    return { name: 'IN2. LIST CAT', widths: W_LC, rows, merges, heights, landscape: true, footer: chanTrang(P), images, logoBox: d.logoBox, khung, lapDong: [4, 4], ngatTrang: ngat };
  }
  // ---- IN3. PHIẾU DUYỆT ĐỊNH MỨC NHÔM (theo bộ: Đứng → Ngang, Cộng mã, TỔNG bộ)
  function inPhieuDuyetV8(P, R) {
    const N = 8, rows = [], merges = [], heights = { 0: 26, 1: 28, 2: 20, 3: 6, 4: 22 }, khung = [];
    const d = dauLC(rows, merges, N, 2, tenLC(P, 'PHIẾU DUYỆT ĐỊNH MỨC NHÔM'), 'Số lấy từ định mức (2.3) – nhóm theo bộ, trong bộ Đứng trước Ngang. Cột Duyệt: ✔ đúng / ✘ sai (ghi lý do vào Ghi chú).', 'Bộ: TẤT CẢ   |   Ngày in: ' + gioIn().slice(0, 10)); khung.push(d.khung);
    let r = 4; ['STT', 'Mã', 'Hướng', 'Dài SX (mm)', 'SL', 'Bộ', 'Duyệt', 'Ghi chú'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); r++;
    const bo = new Map(); R.dm.forEach(x => { if (!(Number(x.sl) > 0) || !maGoc(x.ma)) return; const b = String(x.bo || x.nhan || '').replace(/\n/g, ' / ') || '(không ghi bộ)'; (bo.get(b) || bo.set(b, []).get(b)).push(x); });
    let stt = 0; const rTong = [];
    bo.forEach((ds, b) => { const r0 = r; gop(rows, merges, r, 0, N - 1, b, 'valWR'); r++;
      const huong = x => /đứng/i.test(String(x.ten || '')) ? 'Đứng' : 'Ngang';
      ds.sort((a, c) => maGoc(a.ma).localeCompare(maGoc(c.ma)) || (huong(a) === 'Đứng' ? 0 : 1) - (huong(c) === 'Đứng' ? 0 : 1) || Number(c.dai) - Number(a.dai));
      const rB = r; let rm = r;
      ds.forEach((x, k) => { const h = huong(x);
        dat(rows, r, 0, ++stt, 'ccm'); dat(rows, r, 1, hienMa(x.ma), 'codeR'); dat(rows, r, 2, h, h === 'Đứng' ? 'cbm' : 'ccm'); dat(rows, r, 3, Number(x.dai), 'nB'); dat(rows, r, 4, Number(x.sl), 'nB'); dat(rows, r, 5, b, 'cm'); dat(rows, r, 6, '', 'box'); dat(rows, r, 7, x.ten || '', 'cm'); r++;
        if (k === ds.length - 1 || maGoc(ds[k + 1].ma) !== maGoc(x.ma)) { gop(rows, merges, r, 0, 3, 'Cộng ' + hienMa(x.ma), 'iBr'); rows[r][4] = { v: '', f: `SUM(E${rm + 1}:E${r})`, s: 'totNc' }; dat(rows, r, 5, '', 'box'); dat(rows, r, 6, '', 'box'); dat(rows, r, 7, '', 'box'); rTong.push(r); r++; rm = r; } });
      gop(rows, merges, r, 0, 3, 'TỔNG ' + b, 'totC'); rows[r][4] = { v: '', f: `SUMIF(A${rB + 1}:A${r},"Cộng*",E${rB + 1}:E${r})`, s: 'totNc' }; dat(rows, r, 5, '', 'box'); dat(rows, r, 6, '', 'box'); dat(rows, r, 7, '', 'box'); heights[r] = 15 * (1 + Math.floor((b.length + 6) / 40)) + 3;
      khung.push({ r1: r0, c1: 0, r2: r, c2: N - 1 }); r++; });
    r++; dongKy(rows, merges, N, ['Người lập', 'Kiểm tra', 'Duyệt']);
    return { name: 'IN3. PHIEU DUYET', widths: [5, 13, 8, 10, 6, 24, 7, 27], rows, merges, heights, footer: chanTrang(P), logoBox: d.logoBox, khung, lapDong: [4, 4] };
  }
  // ---- IN4. TỔNG HỢP ĐẶT NHÔM theo mã + 8 nguyên tắc sống còn
  function inTongHopMaV8(P, R) {
    const N = 14, rows = [], merges = [], heights = { 0: 26, 1: 24, 2: 24, 3: 6, 4: 44 }, khung = [];
    const d = dauLC(rows, merges, N, 3, tenLC(P, 'TỔNG HỢP ĐẶT NHÔM'), 'Dải trống = máy tự chọn (quét 3500–7000 bước 100, 1 hoặc 2 dải, ít mét cây mới nhất). Nhiều dải cách dấu ; (vd 4000;5700).', thongSoLC(R)); khung.push(d.khung);
    let r = 4; ['Mã nhôm', 'Dải cây (mm)', 'Số cây dải 1', 'Số cây dải 2', 'Tổng số cây dùng', 'Cây TỒN dùng', 'Cây MỚI dùng', 'Mét cây dùng (m)', 'Số thanh cắt (định mức)', 'Mét cắt (m)', 'DC lưu kho (mm)', 'Phế (mm)', 'Hiệu suất', 'Kiểm đủ đoạn'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); r++;
    const rd = r;
    R.daiDung.forEach(dd => { const R1 = r + 1, ma = dd.ma, ds = String(dd.dai || '').split(';').map(Number).filter(x => x > 0);
      const kq = R.kq.filter(o => o.ma === ma), cay = L => kq.filter(o => o.dai === L && o.loai !== 'TỒN').reduce((s, o) => s + o.cay, 0);
      const ton = kq.filter(o => o.loai === 'TỒN').reduce((s, o) => s + o.cay, 0), moi = kq.filter(o => o.loai !== 'TỒN').reduce((s, o) => s + o.cay, 0);
      const pa = R.patt.filter(a => a.ma === ma), dc = pa.reduce((s, a) => s + (a.phe >= a.thr ? Math.floor(a.phe) * a.sl : 0), 0), phe = pa.reduce((s, a) => s + (a.phe < a.thr ? a.phe * a.sl : 0), 0);
      const dmD = R.dm.filter(x => maGoc(x.ma) === maGoc(ma) && Number(x.sl) > 0 && Number(x.dai) > 0), doanDm = dmD.reduce((s, x) => s + Math.round(Number(x.sl)), 0), doanLC = kq.reduce((s, o) => s + o.doan, 0);
      dat(rows, r, 0, hienMa(ma), 'codeR'); dat(rows, r, 1, (dd.dai || '–') + (dd.tuChon ? ' (tự chọn)' : ''), dd.tuChon ? 'cbm' : 'ccm');
      dat(rows, r, 2, ds[0] ? cay(ds[0]) : '', 'nB'); dat(rows, r, 3, ds[1] ? cay(ds[1]) : '', 'nB'); rows[r][4] = { v: '', f: `F${R1}+G${R1}`, s: 'nR' }; dat(rows, r, 5, ton, 'nB'); dat(rows, r, 6, moi, 'nB');
      dat(rows, r, 7, Math.round(kq.reduce((s, o) => s + o.dai * o.cay, 0)) / 1000, 'n2'); dat(rows, r, 8, doanDm, 'nB'); dat(rows, r, 9, Math.round(kq.reduce((s, o) => s + o.sumL, 0)) / 1000, 'n2');
      dat(rows, r, 10, dc, 'nB'); dat(rows, r, 11, Math.round(phe), 'nB'); rows[r][12] = { v: '', f: `IF(H${R1}=0,"",TEXT(J${R1}/H${R1},"0.0%"))`, s: 'ccm' }; dat(rows, r, 13, doanDm === doanLC ? '✔ ' + doanLC + ' đoạn' : '⛔ lệch ' + (doanLC - doanDm), doanDm === doanLC ? 'ccm' : 'lbR'); r++; });
    gop(rows, merges, r, 0, 3, 'TỔNG', 'totC'); ['E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].forEach((cl, j) => rows[r][4 + j] = { v: '', f: `SUM(${cl}${rd + 1}:${cl}${r})`, s: j === 3 || j === 5 ? 'totN2' : 'totNc' });
    rows[r][12] = { v: '', f: `IF(H${r + 1}=0,"",TEXT(J${r + 1}/H${r + 1},"0.0%"))`, s: 'totC' }; dat(rows, r, 13, '', 'box'); khung.push({ r1: 4, c1: 0, r2: r, c2: N - 1 }); r += 2;
    const ng = ['⛔ NGUYÊN TẮC SỐNG CÒN – TUYỆT ĐỐI KHÔNG PHẠM (phạm là thiếu nhôm / sai dải)',
      '1. KHÔNG lấy cây dài cắt thay cho dòng LIST CẮT ghi cây ngắn – cây nào cắt đúng cây đó theo cột "Chiều dài".',
      '2. KHÔNG xuất kho theo tổng – mỗi đợt chỉ xuất đúng số cây TỪNG DẢI của các dòng LIST CẮT cắt trong đợt, phiếu ghi Mã – Dài – SL.',
      '3. KHÔNG cắt dở cây – cắt trọn sơ đồ của cây, đoạn chưa dùng dán nhãn bộ, để khu CHỜ ĐỢT SAU.',
      '4. KHÔNG dùng cây dài vào việc khác khi các đoạn bắt buộc cây dài chưa cắt xong.',
      '5. KHÔNG để chung 2 dải cùng mã khi chưa đánh dấu màu đầu cây + ghi chiều dài.',
      '6. KHÔNG chạy lại tối ưu sau khi đã xuất nhôm mà chưa nhập tồn thực (cây + DC) vào mục TỒN.',
      '7. KHÔNG xuất cây dài cho dòng tự do khi các đoạn bắt buộc cây dài còn thiếu cây.',
      '8. ĐỢT ĐẦU TIÊN có cây dài: CẮT HẾT các đoạn bắt buộc cây dài trước, dán nhãn bộ, cất chờ.'];
    const r0 = r; ng.forEach((s, j) => { gop(rows, merges, r, 0, N - 1, s, j ? 'cm' : 'lbR'); heights[r] = 18; r++; }); khung.push({ r1: r0, c1: 0, r2: r - 1, c2: N - 1 });
    return { name: 'IN4. TONG HOP MA', widths: [13, 13, 7, 7, 8, 7, 7, 9, 9, 9, 9, 8, 8, 12], rows, merges, heights, landscape: true, footer: chanTrang(P), logoBox: d.logoBox, khung, lapDong: [4, 4] };
  }
  // ---- IN5. ĐƠN ĐẶT HÀNG NHÔM (cây MỚI) + mặt cắt NCC
  function inDonHangV8(P, R, anhMC) {
    const N = 11, rows = [], merges = [], heights = { 0: 24, 1: 30 }, images = [];
    gop(rows, merges, 0, 0, 2, '', 'def', 1); gop(rows, merges, 0, 3, N - 1, CTY, 't12'); gop(rows, merges, 1, 3, N - 1, 'ĐƠN ĐẶT HÀNG NHÔM', 't16');
    const info = [['SỐ ĐƠN HÀNG :', P.so || ''], ['NCC :', [...new Set(R.kq.map(o => (NCC()[maGoc(o.ma)] || {}).ncc).filter(Boolean))].join(' / ')], ['DỰ ÁN :', P.ten || ''], ['ĐỊA CHỈ :', P.dia_chi || ''], ['Người yêu cầu :', ''], ['Người đặt hàng :', ''], ['Địa chỉ giao hàng :', '']];
    info.forEach(([a, b], k) => { gop(rows, merges, 2 + k, 0, 1, a, 'lbW'); gop(rows, merges, 2 + k, 2, N - 1, b, 'valW'); heights[2 + k] = 18; });
    let r = 2 + info.length; const h1 = r;
    ['STT', 'MÃ', 'DIỄN GIẢI', 'HÌNH ẢNH', 'ĐỘ DÀY (mm)', 'CHIỀU DÀI (mm)', 'SỐ LƯỢNG ĐẶT', 'ĐVT', 'HÃNG NHÔM', 'MÀU', 'MỤC ĐÍCH SỬ DỤNG'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); heights[r] = 30; r++;
    const rd = r, cw = rongPt([5, 15, 28, 14, 8, 9, 9, 6, 11, 9, 16], true);
    R.kq.filter(o => o.loai !== 'TỒN').forEach((o, i) => { const x = NCC()[maGoc(o.ma)] || {}, im = anhMC && anhMC[maGoc(o.ma)];
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, hienMa(o.ma), 'codeR'); dat(rows, r, 2, x.ma ? (x.ten || '') : 'KHÔNG CÓ trong catalogue NCC (Việt Pháp / Nam Sung) – chờ anh xác nhận mã', x.ma ? 'cm' : 'noteY'); dat(rows, r, 3, '', 'box'); dat(rows, r, 4, x.T || '', 'ccm'); dat(rows, r, 5, o.dai, 'nB'); dat(rows, r, 6, o.cay, 'nR');
      dat(rows, r, 7, 'Thanh', 'ccm'); dat(rows, r, 8, x.ncc || '', 'ccm'); dat(rows, r, 9, 'Chờ duyệt', 'ccm'); dat(rows, r, 10, x.he || '', 'cm'); heights[r] = 44;
      if (im) { const bw = cw[3] - 6, bh = 44 - 6, s = Math.min(bw / im.w, bh / im.h); images.push({ png: im.png, c: 3, r, dx: 3 + (bw - im.w * s) / 2, dy: 3 + (bh - im.h * s) / 2, w: im.w * s, h: im.h * s }); } r++; });
    gop(rows, merges, r, 0, 5, 'TỔNG', 'totC'); rows[r][6] = { v: '', f: `SUM(G${rd + 1}:G${r})`, s: 'totNc' }; for (let c = 7; c < N; c++) dat(rows, r, c, '', 'box'); r++;
    dongKy(rows, merges, N, ['Người lập', 'Kiểm tra', 'Duyệt']);
    return { name: 'IN5. DON HANG', widths: [5, 15, 28, 14, 8, 9, 9, 6, 11, 9, 16], rows, merges, heights, landscape: true, footer: chanTrang(P), images, logoBox: { c0: 0, c1: 2, r0: 0, r1: 1 }, khung: [{ r1: 0, c1: 0, r2: 1, c2: N - 1 }, { r1: h1, c1: 0, r2: r - 1, c2: N - 1 }], lapDong: [h1, h1] };
  }
  // ---- IN6. DC MỚI
  function inDcMoiV8(P, R) {
    const N = 7, rows = [], merges = [], heights = { 0: 26, 1: 28, 2: 28, 3: 6, 4: 24 };
    const d = dauLC(rows, merges, N, 2, tenLC(P, 'DC MỚI – NHÔM DƯ LƯU KHO SAU ĐỢT CẮT'), 'Đoạn dư ≥ ngưỡng DC. Đợt sau: nhập lại ở mục 2.4 List cắt → TỒN (Mã, Dài DC, SL), ưu tiên 1, rồi chạy lại.', thongSoLC(R));
    let r = 4; ['STT', 'Mã', 'Diễn giải', 'Dài DC (mm)', 'SL', 'Từ cây dài (mm)', 'Ghi chú'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); r++;
    const rd = r; R.dc.slice().sort((a, b) => a.ma.localeCompare(b.ma) || b.dai - a.dai).forEach((o, i) => { const x = NCC()[maGoc(o.ma)] || {};
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, hienMa(o.ma), 'codeR'); dat(rows, r, 2, x.ten || '', 'cm'); dat(rows, r, 3, o.dai, 'nB'); dat(rows, r, 4, o.sl, 'nR'); dat(rows, r, 5, o.tuCay, 'nB'); dat(rows, r, 6, 'Ghi Mã – Dài – ngày lên thanh', 'cm'); r++; });
    if (!R.dc.length) { gop(rows, merges, r, 0, N - 1, 'Không có đoạn dư ≥ ngưỡng DC', 'ccm'); r++; }
    gop(rows, merges, r, 0, 2, 'TỔNG', 'totC'); rows[r][3] = { v: '', f: `SUMPRODUCT(D${rd + 1}:D${r},E${rd + 1}:E${r})/1000`, s: 'totN2' }; rows[r][4] = { v: '', f: `SUM(E${rd + 1}:E${r})`, s: 'totNc' }; dat(rows, r, 5, '', 'box'); dat(rows, r, 6, 'm DC (cột D tổng)', 'totL');
    return { name: 'IN6. DC MOI', widths: [5, 14, 30, 11, 7, 12, 30], rows, merges, heights, footer: chanTrang(P), logoBox: d.logoBox, khung: [d.khung, { r1: 4, c1: 0, r2: r, c2: N - 1 }], lapDong: [4, 4] };
  }
  // ---- 4.1 KIỂM TRA CHÉO đầu vào ↔ LIST CẮT + cân bằng vật liệu
  function inKiemTraCheoV8(P, R) {
    const N = 16, rows = [], merges = [], heights = { 0: 26, 1: 28, 2: 24, 3: 6, 4: 18, 5: 32 };
    const d = dauLC(rows, merges, N, 3, tenLC(P, 'KIỂM TRA CHÉO ĐẦU VÀO ↔ LIST CẮT'), '① Đầu vào = định mức 2.3 · ② LIST CẮT = Σ(SL cây × đoạn) · ④ Cân bằng: mét cây = mét đoạn + mạch cắt + chừa đầu + phế / DC → Kiểm = 0. Mạch cắt cuối sát đầu cây không tính.', thongSoLC(R));
    gop(rows, merges, 4, 2, 3, '① ĐẦU VÀO', 'hdrW'); gop(rows, merges, 4, 4, 5, '② LIST CẮT', 'hdrW'); gop(rows, merges, 4, 6, 8, '③ ĐỐI CHIẾU', 'hdrW'); gop(rows, merges, 4, 9, 15, '④ CÂN BẰNG VẬT LIỆU', 'hdrW'); dat(rows, 4, 0, '', 'hdrW'); dat(rows, 4, 1, '', 'hdrW');
    let r = 5; ['STT', 'Mã', 'Số đoạn', 'Mét đoạn (m)', 'Số đoạn', 'Mét đoạn (m)', 'Lệch đoạn', 'Lệch mét (m)', 'Kết luận', 'Số cây cắt', 'Mét cây (m)', 'Mạch cắt (m)', 'Chừa đầu (m)', 'Phế + DC (m)', 'Kiểm = 0 (m)', 'Hiệu suất'].forEach((t, c) => dat(rows, r, c, t, 'hdrW')); r++;
    const rd = r, kerf = R.ts.kerf;
    R.mats.forEach((ma, i) => { const R1 = r + 1, dmD = R.dm.filter(x => maGoc(x.ma) === maGoc(ma) && Number(x.sl) > 0 && Number(x.dai) > 0 && String(x.muc || '').toUpperCase() !== 'CAM');
      const G = R.nhom.filter(g => g.ma === ma);
      const cay = G.reduce((s, g) => s + g.sl, 0), metCay = G.reduce((s, g) => s + g.sl * g.dai, 0), metD = G.reduce((s, g) => s + g.sl * g.sumL, 0);
      const mach = G.reduce((s, g) => s + g.sl * Math.min(kerf * g.soDoan, g.dai - 2 * g.chua - g.sumL), 0), chua = G.reduce((s, g) => s + g.sl * 2 * g.chua, 0), phe = G.reduce((s, g) => s + g.sl * g.phe, 0);
      dat(rows, r, 0, i + 1, 'ccm'); dat(rows, r, 1, hienMa(ma), 'codeR'); dat(rows, r, 2, dmD.reduce((s, x) => s + Math.round(Number(x.sl)), 0), 'nB'); dat(rows, r, 3, Math.round(dmD.reduce((s, x) => s + Number(x.dai) * Number(x.sl), 0)) / 1000, 'n2');
      dat(rows, r, 4, G.reduce((s, g) => s + g.sl * g.soDoan, 0), 'nB'); dat(rows, r, 5, Math.round(metD) / 1000, 'n2');
      rows[r][6] = { v: '', f: `E${R1}-C${R1}`, s: 'nB' }; rows[r][7] = { v: '', f: `ROUND(F${R1}-D${R1},3)`, s: 'n2' }; rows[r][8] = { v: '', f: `IF(AND(G${R1}=0,H${R1}=0),"✔ khớp","⛔ lệch")`, s: 'ccm' };
      dat(rows, r, 9, cay, 'nB'); dat(rows, r, 10, metCay / 1000, 'n2'); dat(rows, r, 11, Math.round(mach) / 1000, 'n2'); dat(rows, r, 12, chua / 1000, 'n2'); dat(rows, r, 13, Math.round(phe) / 1000, 'n2');
      rows[r][14] = { v: '', f: `ROUND(K${R1}-F${R1}-L${R1}-M${R1}-N${R1},3)`, s: 'n2' }; rows[r][15] = { v: '', f: `IF(K${R1}=0,"",TEXT(F${R1}/K${R1},"0.0%"))`, s: 'ccm' }; r++; });
    gop(rows, merges, r, 0, 1, 'TỔNG', 'totC'); ['C', 'D', 'E', 'F', 'G', 'H'].forEach((cl, j) => rows[r][2 + j] = { v: '', f: `SUM(${cl}${rd + 1}:${cl}${r})`, s: j % 2 ? 'totN2' : 'totNc' });
    rows[r][8] = { v: '', f: `IF(AND(G${r + 1}=0,H${r + 1}=0),"✔ ĐẠT","⛔ LỆCH")`, s: 'totC' }; ['J', 'K', 'L', 'M', 'N', 'O'].forEach((cl, j) => rows[r][9 + j] = { v: '', f: `SUM(${cl}${rd + 1}:${cl}${r})`, s: j ? 'totN2' : 'totNc' });
    rows[r][15] = { v: '', f: `IF(K${r + 1}=0,"",TEXT(F${r + 1}/K${r + 1},"0.0%"))`, s: 'totC' };
    if (R.warn.length) { r += 2; gop(rows, merges, r, 0, N - 1, 'CẢNH BÁO (' + R.warn.length + '): ' + R.warn.map(w => w.nguon + ' · ' + hienMa(w.ma) + ' ' + w.L + ' × ' + w.n + ' – ' + w.noiDung).join(' | '), 'noteY'); heights[r] = 15 * Math.min(6, 1 + Math.floor(R.warn.length / 2)); }
    return { name: '4.1 KIEM TRA CHEO', widths: [5, 13, 7, 9, 7, 9, 7, 8, 10, 7, 9, 8, 8, 9, 8, 8], rows, merges, heights, landscape: true, footer: chanTrang(P), logoBox: d.logoBox, khung: [d.khung, { r1: 4, c1: 0, r2: Math.max(r, 6), c2: N - 1 }], lapDong: [4, 5] };
  }
  function datLogo(ds, img) {
    if (img && img.logo) ds.forEach(sh => { const b = sh.logoBox; if (!b) return; const cw = rongPt(sh.widths, sh.landscape); let bw = 0, bh = 0;
      for (let c = b.c0; c <= b.c1; c++) bw += cw[c]; for (let r = b.r0; r <= b.r1; r++) bh += (sh.heights && sh.heights[r]) || 15; bw -= 8; bh -= 8;
      const s = Math.min(bw / img.logo.w, bh / img.logo.h), w = img.logo.w * s, h = img.logo.h * s;
      sh.images = (sh.images || []).concat([{ png: img.logo.png, c: b.c0, r: b.r0, dx: 4 + (bw - w) / 2, dy: 4 + (bh - h) / 2, w, h }]); });
    return ds;
  }
  // dòng tự cao theo chữ (anh nhắc 18/12/2026 "chú ý canh lề"): ước số dòng chữ theo bề rộng ô gộp (pt), cỡ 11 ≈ 0,55 em / ký tự
  function tuCao(sh, dsDong) {
    const cw = rongPt(sh.widths, sh.landscape), col = s => s.replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const mg = (sh.merges || []).map(m => { const [a, b] = m.split(':'); return { c1: col(a), r1: +a.replace(/\D/g, '') - 1, c2: col(b), r2: +b.replace(/\D/g, '') - 1 }; });
    dsDong.forEach(r => { const row = sh.rows[r] || []; let can = 0;
      row.forEach((o, c) => { const v = o && typeof o === 'object' ? o.v : o; if (typeof v !== 'string' || !v) return;
        const m = mg.find(k => k.r1 === r && k.c1 === c && k.r2 === r); let w = 0; for (let k = c; k <= (m ? m.c2 : c); k++) w += cw[k];
        const cpl = Math.max(4, Math.floor((w - 6) / (11 * 0.55))), n = v.split('\n').reduce((s, d) => s + Math.max(1, Math.ceil(d.length / cpl)), 0);
        can = Math.max(can, n * 14.5 + 5); });
      sh.heights = sh.heights || {}; if (can > (sh.heights[r] || 15)) sh.heights[r] = Math.ceil(can); });
    return sh;
  }
  function sheetsLC(P, TONG, img) {
    const R = (img && img.R) || chayLC(P, TONG);
    const ds = [inThongKeV8(P, R), inListCatV8(P, R, img && img.anhCay, img && img.anhMCLC), inPhieuDuyetV8(P, R), inTongHopMaV8(P, R), inDonHangV8(P, R, img && img.anhMC), inDcMoiV8(P, R), inKiemTraCheoV8(P, R)];
    ds.forEach(sh => tuCao(sh, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(r => !(sh.name === 'IN2. LIST CAT' && r > 4))));
    return datLogo(ds, img);
  }
  async function anhLC(P, D, TONG) {
    const R = chayLC(P, TONG), base = await anhDuAn(P, D, { cua: [] }), cw = rongPt(W_LC, true), anhCay = [], anhMC = {};
    const nhan = []; const mauNhan = v => { if (!nhan.includes(v)) nhan.push(v); return mau10[nhan.indexOf(v) % mau10.length]; };
    for (const G of R.nhom) anhCay.push(await veCayV8(G, R, cw[8] - 2, 42, mauNhan));
    const cw5 = rongPt([5, 15, 28, 14, 8, 9, 9, 6, 11, 9, 16], true);
    for (const o of R.kq) { const ma = maGoc(o.ma), x = NCC()[ma]; if (anhMC[ma] || !x || !x.svg) continue; anhMC[ma] = await mcPng(x, cw5[3] - 6, 44 - 6); }
    const anhMCLC = {}; for (const G of R.nhom) { const ma = maGoc(G.ma), x = NCC()[ma]; if (anhMCLC[ma] || !x || !x.svg) continue; anhMCLC[ma] = await mcPng(x, cw[3] - 6, 58); }
    return { logo: base.logo, R, anhCay, anhMC, anhMCLC };
  }

  // ---------- điểm vào ----------
  const NHOM_FILE = {
    hsgc: 'Hồ sơ gia công', bom: 'BOM sản xuất', boq: 'BOQ giá', lc: 'List cắt nhôm',
  };
  function taoSheets(loai, P, D) {
    const TONG = E.tongHop(P, D);   // bỏ tối ưu First-Fit cũ (không sheet nào dùng – tối ưu cắt chỉ ở List cắt v8)
    E.__tra = ((function () { const m = new Map(); D.dmgia.forEach(x => { if (!m.has(x.k)) m.set(x.k, x); }); return { kgm: ma => { const x = m.get(E.chuan(ma)); return x && x.kgm > 0 ? x.kgm : (D.kgm[E.chuan(ma)] || 0); } }; })());   // dựng lại mỗi lần: Thư viện có thể thêm mã
    // hsgc / bom: bộ in theo form IN (anh chốt 18/12/2026); boq giữ mẫu cũ. Ảnh chỉ có khi gọi buildAsync.
    if (loai === 'hsgc' || loai === 'bom') return sheetsFormIN(loai, P, D, TONG, arguments[3]);
    if (loai === 'lc') return sheetsLC(P, TONG, arguments[3]);
    return [sheetCover(P, TONG), sheetBOQ(P, TONG, D)];
  }
  function tenFile(loai, P) { return (loai === 'hsgc' ? 'HSGC' : loai === 'bom' ? 'BOM-SX' : loai === 'lc' ? 'LIST-CAT' : 'BOQ') + '_' + (P.ten || 'du-an').replace(/[^\wÀ-ỹ -]/g, '').trim().replace(/\s+/g, '-') + '_' + (P.ngay || '').replace(/-/g, '') + '.xlsx'; }
  function build(loai, P, D) { return X.build({ sheets: taoSheets(loai, P, D) }); }
  // bản đủ ảnh (hình kiến trúc từng bộ + mặt cắt NCC): dùng khi tải file từ trang
  async function sheetsAsync(loai, P, D) { const TONG = E.tongHop(P, D); const img = (loai === 'hsgc' || loai === 'bom') ? await anhDuAn(P, D, TONG) : loai === 'lc' ? await anhLC(P, D, TONG) : null; return taoSheets(loai, P, D, img); }
  async function buildAsync(loai, P, D) { return X.build({ sheets: await sheetsAsync(loai, P, D) }); }
  // PDF in trên trình duyệt (js/in-pdf.js) – cùng dữ liệu sheet với file Excel
  async function inPdf(loai, P, D, w) { const sh = await sheetsAsync(loai, P, D); return root.ADPInPdf.moIn(sh, tenFile(loai, P).replace(/\.xlsx$/, ''), false, w); }
  root.ADPExport = { build, buildAsync, sheetsAsync, inPdf, taoSheets, tenFile, NHOM_FILE, chayLC };
})(typeof window !== 'undefined' ? window : globalThis);
