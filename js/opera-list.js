/* DÁN DELIVERY LIST OPERA → BỘ CỬA (anh duyệt 18/12/2026, mục ① rà soát luồng).
 * Dòng OPERA: Item No. · Name · Color · W mm × H mm · Qty   (copy thẳng từ bản in / Excel OPERA, tab hay dấu cách đều được)
 * Tên mẫu OPERA → loại cửa web: CDMQN / CDMQT (cửa đi quay ngoài / trong) · CSMH (sổ hất) · CSMQN / CSMQT (sổ quay) · CSL (sổ lùa)
 *   · VKCD (vách cố định) · VOM.VKCD (vách đỉnh vòm) · VOMUON.* (vòm rời) ; -nC = số cánh ; đuôi KHOATUDONG / VOMUON / PM / THEOBANVE → đặc điểm mã mẫu.
 * Không tự đoán loại web chưa có (cửa đi lùa CDL, bộ ghép FIX+…): báo "nhập tay".
 */
(function (root) {
  'use strict';
  const DD = { KHOATUDONG: 'KTD', KHOADADIEM: 'KN', KHOADONDIEM: 'K1', VOMUON: 'VU', VOM: 'VU', PM: 'PM', PHUNMO: 'PM', THEOBANVE: 'TBV' };
  const so = s => Number(String(s).replace(',', '.'));
  function docDong(line) {
    const t = String(line || '').replace(/\t/g, ' ').replace(/\s+/g, ' ').trim(); if (!t || /item\s*no/i.test(t)) return null;
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*mm\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*mm(?:\s+(\d+))?/i) || t.match(/(\d{3,5})\s*[x×*]\s*(\d{3,5})(?:\s+(\d+))?/);
    if (!m) return null;
    const truoc = t.slice(0, m.index).replace(/Color:?/i, ' ').trim().split(' ').filter(Boolean);
    if (truoc.length < 2) return null;
    return { item: truoc[0], ten: truoc.slice(1).join(' ').trim(), w: so(m[1]), h: so(m[2]), sl: Math.max(1, Math.round(so(m[3] || 1))) };
  }
  // tên OPERA → { loai, nc, mo, sh, dd[], vomRoi, loi, canh }
  function hieuTen(ten) {
    const T = String(ten || '').toUpperCase().replace(/\s+/g, ''), canh = [], dd = [];
    if (/\+/.test(T)) return { loi: 'Bộ ghép nhiều ô (' + ten + ') – dựng bằng "Lưới nhiều ô" ở Bộ cửa (nhập tay)' };
    const phan = T.split('.'), chinh = phan[0], them = phan.slice(1);
    const tk = chinh.split(/[-_]/).filter(Boolean), kieu = tk[0] || '';
    tk.slice(1).concat(them).forEach(x => { const k = x.replace(/[^A-Z]/g, ''); if (DD[k] && !dd.includes(DD[k])) dd.push(DD[k]); });
    const ncM = chinh.match(/(\d+)C(?:ANH)?\b/); const nc = ncM ? +ncM[1] : 0;
    let r = null;
    if (/^CDMQT/.test(kieu)) r = { loai: 'DQ', mo: 'VAO', nc: nc || 1 };
    else if (/^CDMQ/.test(kieu)) r = { loai: 'DQ', mo: 'RA', nc: nc || 1 };
    else if (/^CSMH/.test(kieu)) r = { loai: 'SQ', sh: '1', mo: 'RA', nc: nc || 1 };
    else if (/^CSMQT/.test(kieu)) r = { loai: 'SQ', sh: '0', mo: 'VAO', nc: nc || 1 };
    else if (/^CSMQ/.test(kieu)) r = { loai: 'SQ', sh: '0', mo: 'RA', nc: nc || 1 };
    else if (/^CSL/.test(kieu)) r = { loai: 'SL5', nc: nc || 2 };
    else if (/^VKCD/.test(kieu)) r = { loai: 'LUOI', nc: 1 };
    else if (kieu === 'VOM' && /VKCD/.test(T)) { r = { loai: 'LUOI', nc: 1 }; if (!dd.includes('VU')) dd.push('VU'); }
    else if (/^VOMUON/.test(kieu) || kieu === 'VOM') { r = { loai: 'LUOI', nc: 1, vomRoi: true }; if (!dd.includes('TBV') && /THEOBANVE/.test(T)) dd.push('TBV'); }
    else if (/^CDL/.test(kieu)) return { loi: 'Cửa đi lùa (' + ten + ') – web chưa có loại cửa đi lùa, nhập tay / bóc trên OPERA' };
    else return { loi: 'Chưa nhận ra tên mẫu "' + ten + '" – nhập tay' };
    if (dd.includes('VU')) canh.push('Vòm uốn: web tính như khung chữ nhật W×H – nhôm uốn, kính cong bóc theo bản vẽ');
    if (dd.includes('KTD')) canh.push('Khoá tự động: BOM chuẩn web chưa có bộ khoá này – kiểm phụ kiện');
    if (r.vomRoi) canh.push('Vòm rời theo bản vẽ: web chỉ ra khung chữ nhật, mã mẫu ghi VOM');
    return Object.assign(r, { dd: dd.filter(x => !(r.vomRoi && x === 'VU')), canh });
  }
  // ctx: { P, newDoor(loai), kinhDs: [] }
  function phanTich(text, ctx) {
    const P = ctx.P, kinhPM = (ctx.kinhDs || []).find(k => /cường lực/i.test(k) && /phun mờ/i.test(k));
    return String(text || '').split(/\r?\n/).map(docDong).filter(Boolean).map(d => {
      const ky = d.item.replace(/\.S[Xx]$/, ''), h = hieuTen(d.ten), o = { item: d.item, ky_hieu: ky, ten: d.ten, w: d.w, h: d.h, sl: d.sl, loi: h.loi || '', canh: h.canh || [], door: null };
      if (h.loi) return o;
      const door = ctx.newDoor(h.loai);
      Object.assign(door, { ky_hieu: ky, w: d.w, h: d.h, sl: d.sl, nc: h.nc, he: P.he, doday: P.doday, kinh: P.kinh, pk: P.pk, ghi_chu: 'OPERA: ' + d.ten + ' (' + d.item + ')' });
      if (h.mo) door.mo = h.mo; if (h.sh != null) door.sh = h.sh;
      if (h.loai === 'LUOI') door.luoi = { cols: [{ w: '' }], rows: [{ h: '' }], jc: [], jr: [], cells: [['F1']], blocks: { F1: { loai: 'F' } } };
      if (h.dd.length) door.ma_dd = h.dd.join('.');
      if (h.vomRoi) door.ma_mau = 'VOM_' + (root.ADPMaMau ? root.ADPMaMau.ma(Object.assign({}, door, { ma_mau: '' }), P).split('_').slice(1, 3).join('_') : '55_VP') + (h.dd.length ? '_' + h.dd.join('.') : '');
      if (h.dd.includes('PM')) { if (kinhPM) door.kinh = kinhPM; else o.canh.push('Kính phun mờ: chưa có mã kính phun mờ trong danh mục – kiểm loại kính'); }
      o.door = door; return o; });
  }
  root.ADPOperaList = { phanTich, hieuTen, docDong };
})(typeof window !== 'undefined' ? window : globalThis);
