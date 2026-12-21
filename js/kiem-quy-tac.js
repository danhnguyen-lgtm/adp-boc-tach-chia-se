/* KIỂM THEO QUY TẮC ANH ĐÃ CHỐT (mục ⑤ rà soát luồng, anh duyệt 18/12/2026) – chỉ BÁO, không sửa số của file tính.
 *  1. Bản lề cửa đi quay theo CAO CÁNH: > 2500 → 4 lề / cánh, < 2500 → 3 lề / cánh (đúng 2500 chưa chốt → KIỂM).
 *  2. Tay chống cửa sổ hất (DRAHO) theo cao cánh hất: < 490 PTHC221-10 không chống gió · 490–1000 PTHC221-12 + chống gió 12 · > 1000 PTHC221-14 + chống gió 12.
 *  3. Cửa đi quay: mở RA = cánh C3303 + lõi khoá mở ra; mở VÀO = cánh C3332 + lõi khoá mở vào.
 *  4. Mã nhôm phải có trong catalogue NCC (Việt Pháp – data/ncc-profile.js + ncc-catalogue.js).
 * Kết quả: DAT / LECH / KIEM (biên chưa chốt, bộ ghép, hãng ngoài quy tắc).
 * MỌI NGƯỠNG / MÃ đọc từ dữ liệu code: data/thu-vien-data.js → quy_tac (sửa ở Thư viện 3.6) – không viết cứng ở đây.
 */
(function (root) {
  'use strict';
  const goc = m => String(m || '').replace(/^SHAL\s*/i, '').replace(/\s+/g, '').toUpperCase();
  const coNCC = m => { const k = goc(m), a = root.ADP_NCC && root.ADP_NCC.ma, c = root.ADP_NCC_CAT && root.ADP_NCC_CAT.vp; return !!((a && (a[k] || Object.values(a).some(x => goc(x.ma) === k))) || (c && (c[k] || c['ADM' + k]))); };
  const caoCanh = r => Math.max(0, ...r.nhom.filter(l => /^Đứng cánh/i.test(l.ten || '')).map(l => Number(l.len) || 0));
  const tong = (r, re) => r.vt.filter(x => re.test(x.ten || '') || re.test(x.ma || '')).reduce((s, x) => s + (Number(x.qty) || 0), 0);
  const QT = () => (root.ADPThuVien && root.ADPThuVien.quyTac && root.ADPThuVien.quyTac()) || {};
  function kiemBo(door, r) {
    const Q = QT(), BL = Q.ban_le || {}, TC = Q.tay_chong || {}, CM = Q.chieu_mo || {}, MN = Q.ma_ncc || {};
    const out = [], them = (diem, muc, ct) => out.push({ bo: door.ky_hieu, diem, muc, ct }), nc = Math.max(1, Number(door.nc) || 1), canh = caoCanh(r);
    if (door.loai === 'DQ' && BL.bat) {
      const ng = +BL.nguong_canh, bl = tong(r, /Bản Lề/i), mot = canh > ng ? +BL.le_tren : +BL.le_duoi, can = nc * mot;
      if (!canh) them('Bản lề theo cao cánh', 'KIEM', 'không đọc được cao cánh');
      else if (canh === ng) them('Bản lề theo cao cánh', 'KIEM', 'cánh cao đúng ' + ng + ' – quy tắc chưa chốt; web ' + bl + ' lề');
      else them('Bản lề theo cao cánh', bl === can ? 'DAT' : 'LECH', 'cánh ' + canh + ' → ' + mot + ' lề/cánh × ' + nc + ' = ' + can + ' · web ' + bl + (bl === can ? '' : ' → đổi hệ dự án sang 55B (Thư viện 3.5)'));
    }
    if (door.loai === 'DQ' && CM.bat) {
      const ra = (door.mo || 'RA') !== 'VAO', loi = r.vt.find(x => /Lõi khóa|Lõi khoá/i.test(x.ten || ''));
      if (!loi) them('Lõi khoá theo chiều mở', 'KIEM', 'BOM không có lõi khoá (' + (door.pk || '') + ')');
      else { const dung = String(loi.ten).toLowerCase().includes(String(ra ? CM.loi_ra : CM.loi_vao).toLowerCase()); them('Lõi khoá theo chiều mở', dung ? 'DAT' : 'LECH', (ra ? 'mở ra' : 'mở vào') + ' · ' + loi.ma + ' – ' + loi.ten); }
      const cm = [...new Set(r.nhom.filter(l => /^Đứng cánh/i.test(l.ten || '')).map(l => goc(l.ma)))], can2 = String(ra ? CM.canh_ra : CM.canh_vao).toUpperCase();
      if (cm.length) them('Cánh theo chiều mở', cm.every(m => m.includes(can2)) ? 'DAT' : 'LECH', (ra ? 'mở ra cần ' : 'mở vào cần ') + can2 + ' · web ' + cm.join(', '));
    }
    if (door.loai === 'SQ' && door.sh === '1' && TC.bat) {
      if (String(door.pk).toUpperCase() !== String(TC.hang || '').toUpperCase()) them('Tay chống cửa sổ hất', 'KIEM', 'quy tắc chốt cho ' + TC.hang + ' – ' + door.pk + ' kiểm tay');
      else if (!canh) them('Tay chống cửa sổ hất', 'KIEM', 'không đọc được cao cánh hất');
      else { const m1 = +TC.moc1, m2 = +TC.moc2, reP = new RegExp(TC.ma_pthc + '-(\\d+)', 'i'), reG = new RegExp(TC.ma_chong_gio, 'i'), pt = r.vt.find(x => reP.test(x.ma || '')), gio = r.vt.find(x => reG.test(x.ma || ''));
        const canPt = String(canh < m1 ? TC.pthc_duoi : canh <= m2 ? TC.pthc_giua : TC.pthc_tren), canGio = canh >= m1, bien = canh === m1 || canh === m2;
        const coPt = pt ? (String(pt.ma).match(reP) || [])[1] : '', coGio = !!gio, giSize = gio ? (String(gio.ma).match(/-(\d+)/) || [])[1] : '';
        const dung = coPt === canPt && coGio === canGio && (!canGio || giSize === String(TC.chong_gio));
        them('Tay chống cửa sổ hất', bien ? 'KIEM' : dung ? 'DAT' : 'LECH', 'cánh hất ' + canh + ' → ' + TC.ma_pthc + '-' + canPt + (canGio ? ' + chống gió ' + TC.chong_gio : ', không chống gió') + ' · web ' + (pt ? pt.ma : 'không có ' + TC.ma_pthc) + (gio ? ' + ' + gio.ma : '') + (bien ? ' (đúng mốc ' + m1 + ' / ' + m2 + ' – chưa chốt)' : '')); }
    }
    if (door.loai === 'LUOI' && door.luoi && Object.values(door.luoi.blocks || {}).some(b => b.loai === 'DQ' || b.loai === 'SQ')) them('Bản lề / tay chống bộ ghép', 'KIEM', 'bộ ghép có ô cửa mở – kiểm tay theo cao cánh từng ô');
    if (!MN.bat) return out;
    const thieu = [...new Set(r.nhom.map(l => l.ma).filter(m => m && !coNCC(m)))];
    them('Mã nhôm có trong catalogue NCC', thieu.length ? 'LECH' : 'DAT', thieu.length ? 'không có trong catalogue: ' + thieu.join(', ') : r.nhom.length + ' dòng nhôm đều có mã NCC');
    return out;
  }
  function kiem(TONG) { const ds = []; (TONG && TONG.cua || []).forEach(({ door, r }) => { try { ds.push(...kiemBo(door, r)); } catch (e) { ds.push({ bo: door.ky_hieu, diem: 'Kiểm quy tắc', muc: 'KIEM', ct: 'lỗi khi kiểm: ' + e.message }); } }); return ds; }
  root.ADPKiemQuyTac = { kiem, kiemBo };
})(typeof window !== 'undefined' ? window : globalThis);
