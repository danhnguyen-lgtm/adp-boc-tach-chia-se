/* 3.5 KHO NHẬP · XUẤT · TỒN (anh yêu cầu 18/12/2026): quản lý tồn kho nhập vào / xuất ra theo 1 dự án hoặc toàn bộ dự án.
 * Phiếu nhập (NCC giao, DC sau cắt, trả về từ công trình, kiểm kê) · phiếu xuất (sản xuất, công trình, huỷ) – dòng: nhóm · mã · dài cây (nhôm) /
 * W × H (kính) · SL. Tồn = nhập − xuất, theo mã + dài cây. Tạo nhanh từ list cắt / BOM của dự án gia công; List cắt lấy TỒN từ kho.
 * Lưu localStorage 'adp_kho_v1' (bản thử 1 máy; kho dùng chung công ty cần bản máy chủ). Form chuẩn nhập phiếu + báo cáo Excel công thức sống.
 */
(function (root) {
  'use strict';
  const KEY = 'adp_kho_v1';
  // nguồn chính = FILE CODE data/kho-data.js (window.ADP_KHO_CODE) – js/luu-code.js tự ghi khi chạy máy chủ local
  const FILE = 'kho-data.js', BIEN = 'ADP_KHO_CODE', CODE = root.ADPCode;
  let K = (() => { let lo = null; try { lo = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { lo = null; } const c = CODE ? CODE.chon(BIEN, lo) : { du: lo }; return Object.assign({ phieu: [] }, c.du || {}); })();
  if (CODE) CODE.dangKy(FILE, BIEN, () => { const o = JSON.parse(JSON.stringify(K)); delete o._chua_ghi; return o; }, luc => { K._luc_code = luc; K._chua_ghi = false; localStorage.setItem(KEY, JSON.stringify(K)); });
  const luu = () => { K._chua_ghi = true; localStorage.setItem(KEY, JSON.stringify(K)); if (CODE) CODE.tuGhi(FILE); };
  const NHOM = [['NHOM', 'Nhôm'], ['PK', 'Phụ kiện · vật tư'], ['KINH', 'Kính']], tenN = n => (NHOM.find(x => x[0] === n) || [0, n])[1];
  // KHO NHÀ MÁY (anh chốt 19/12/2026): mỗi dự án tự quản lý nhôm tồn / DC của mình; muốn đẩy về thì CHUYỂN sang kho nhà máy (2 phiếu liên kết).
  // Dự án mới được lấy DC nhà máy CÙNG MÃ + CÙNG MÀU + CÙNG HÃNG cho các mã dự án đang dùng (chuyển nhà máy → dự án, rồi list cắt dùng như tồn của dự án).
  const NM = 'KHO NHÀ MÁY';
  const LY_DO = { NHẬP: ['NCC giao hàng', 'DC sau cắt', 'Trả về từ công trình', 'Kiểm kê (thừa)', 'Nhận chuyển kho'], XUẤT: ['Sản xuất (list cắt)', 'Chuyển công trình', 'Huỷ / phế', 'Kiểm kê (thiếu)', 'Chuyển kho'] };
  const maGoc = m => String(m || '').replace(/^SHAL\s*/i, '').replace(/\s+/g, '').toUpperCase();
  const cg = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D').replace(/\s+/g, ' ').trim().toUpperCase();   // so màu / hãng không phân biệt dấu, hoa thường
  // nhôm: tồn theo mã + dài cây + MÀU + HÃNG (DC khác màu / khác hãng không dùng thay nhau)
  const khoa = d => d.nhom === 'NHOM' ? 'NHOM|' + maGoc(d.ma) + '|' + (+d.dai || 0) + '|' + cg(d.mau) + '|' + cg(d.hang) : d.nhom === 'KINH' ? 'KINH|' + String(d.ma).trim().toLowerCase() + '|' + (+d.w || 0) + 'x' + (+d.h || 0) : 'PK|' + maGoc(d.ma);
  // hãng nhôm + màu của 1 dự án: hãng suy từ hệ nhôm (tên hệ có Việt Pháp / Nam Sung …), màu = ô "Màu" ở Thông tin công trình
  const hangDA = p => { if (!p) return ''; if (p.hang_nhom) return p.hang_nhom; const h = (p.he_list || []).find(x => x.ma === p.he || x.ten === p.he) || (p.he_list || [])[0] || {}, t = cg((h.ten || '') + ' ' + (p.he || ''));
    return /NAM SUNG/.test(t) ? 'NAM SUNG' : /VIET PHAP|SHAL|\b55B?\b|XF/.test(t) ? 'VIỆT PHÁP' : /XINGFA/.test(t) ? 'XINGFA' : ''; };
  const mauDA = p => (p && p.mau) || '';
  const homNay = () => new Date().toISOString().slice(0, 10), vn = s => s ? s.split('-').reverse().join('/') : '';
  const uid = () => 'p' + Math.random().toString(36).slice(2, 9);
  const soPhieu = (loai, ngay) => { const g = (loai === 'NHẬP' ? 'PN-' : 'PX-') + ngay.replace(/-/g, '') + '-'; let n = 1; while (K.phieu.some(p => p.so === g + String(n).padStart(2, '0'))) n++; return g + String(n).padStart(2, '0'); };

  // tồn theo KHO (dự án / KHO NHÀ MÁY): duAn = '' → mọi kho, mỗi kho 1 dòng riêng (theoKho) hoặc cộng gộp
  function tinhTon(duAn, theoKho) {
    const m = new Map();
    for (const p of K.phieu) { if (duAn && p.du_an !== duAn) continue;
      for (const d of p.dong) { const k = (theoKho ? p.du_an + '#' : '') + khoa(d); const o = m.get(k) || { k: khoa(d), kho: theoKho ? p.du_an : (duAn || ''), nhom: d.nhom, ma: d.nhom === 'NHOM' ? maGoc(d.ma) : d.ma, dai: +d.dai || 0, w: +d.w || 0, h: +d.h || 0, mau: d.mau || '', hang: d.hang || '', dvt: d.dvt || '', nhap: 0, xuat: 0 };
        if (p.loai === 'NHẬP') o.nhap += +d.sl || 0; else o.xuat += +d.sl || 0; if (!o.dvt && d.dvt) o.dvt = d.dvt; m.set(k, o); } }
    return [...m.values()].map(o => Object.assign(o, { ton: Math.round((o.nhap - o.xuat) * 1000) / 1000 }));
  }
  const cungMH = (o, mau, hang) => cg(o.mau) === cg(mau) && cg(o.hang) === cg(hang);
  // DC nhà máy dùng được cho 1 dự án: cùng mã dự án đang dùng + cùng màu + cùng hãng
  function dcNhaMayCho(p, maDung) { const mau = mauDA(p), hang = hangDA(p), dung = new Set((maDung || []).map(maGoc));
    return tinhTon(NM).filter(o => o.nhom === 'NHOM' && o.ton > 0 && o.dai > 0 && (!dung.size || dung.has(o.ma)) && cungMH(o, mau, hang)); }
  // nhôm tồn cho List cắt của dự án p: tồn RIÊNG của dự án (cùng màu + hãng) + DC KHO NHÀ MÁY cùng mã · màu · hãng (ghi nguồn)
  const tonNhom = (p, maDung) => { if (!p) return tinhTon('').filter(o => o.nhom === 'NHOM' && o.ton > 0 && o.dai > 0).map(o => ({ ma: o.ma, dai: o.dai, sl: o.ton }));
    const mau = mauDA(p), hang = hangDA(p), rieng = tinhTon(p.ten).filter(o => o.nhom === 'NHOM' && o.ton > 0 && o.dai > 0 && cungMH(o, mau, hang)).map(o => ({ ma: o.ma, dai: o.dai, sl: o.ton, nguon: 'DỰ ÁN' }));
    return rieng.concat(dcNhaMayCho(p, maDung).map(o => ({ ma: o.ma, dai: o.dai, sl: o.ton, nguon: NM }))); };
  // PHIẾU CHUYỂN KHO: 1 phiếu XUẤT ở kho đi + 1 phiếu NHẬP ở kho đến, liên kết 2 chiều (lien_ket), xoá 1 thì xoá cả cặp
  function chuyenKho(tu, den, dong, ngay, nguoi, ghi) { ngay = ngay || homNay();
    const a = { id: uid(), so: soPhieu('XUẤT', ngay), loai: 'XUẤT', ngay, du_an: tu, ly_do: 'Chuyển kho', nguoi: nguoi || '', ghi: ('Chuyển sang ' + den + (ghi ? ' · ' + ghi : '')), dong: dong.map(d => Object.assign({}, d)), luc: new Date().toLocaleString('vi-VN') };
    K.phieu.push(a); const b = { id: uid(), so: soPhieu('NHẬP', ngay), loai: 'NHẬP', ngay, du_an: den, ly_do: 'Nhận chuyển kho', nguoi: nguoi || '', ghi: ('Nhận từ ' + tu + (ghi ? ' · ' + ghi : '')), dong: dong.map(d => Object.assign({}, d)), luc: a.luc };
    a.lien_ket = b.id; a.so_lien_ket = b.so; b.lien_ket = a.id; b.so_lien_ket = a.so; K.phieu.push(b); luu(); return [a, b]; }

  // ---------- form chuẩn phiếu ----------
  const FORM_PHIEU = { id: 'KHO-PHIEU', ten: 'Form chuan phieu kho', mau: () => ({ loai: 'NHẬP', so: '(trống = tự đánh số)', ngay: new Date().toLocaleDateString('vi-VN'), du_an: '(tên dự án)', ly_do: 'NCC giao hàng', nhom: 'Nhôm', ma: 'C3209', dai: 6000, sl: 10, dvt: 'cây' }), cot: [
    { k: 'loai', ten: 'Loại phiếu', bat: 1, w: 10, ds: ['NHẬP', 'XUẤT'] }, { k: 'so', ten: 'Số phiếu', w: 15 }, { k: 'ngay', ten: 'Ngày (dd/mm/yyyy)', bat: 1, w: 13, kieu: 'giua' }, { k: 'du_an', ten: 'Dự án', bat: 1, w: 26 },
    { k: 'ly_do', ten: 'Lý do', w: 18, ds: LY_DO['NHẬP'].concat(LY_DO['XUẤT']) }, { k: 'nhom', ten: 'Nhóm', bat: 1, w: 14, ds: NHOM.map(x => x[1]) }, { k: 'ma', ten: 'Mã', bat: 1, w: 18 },
    { k: 'dai', ten: 'Dài cây (mm)', w: 11, kieu: 'so' }, { k: 'w', ten: 'Kính W (mm)', w: 10, kieu: 'so' }, { k: 'h', ten: 'Kính H (mm)', w: 10, kieu: 'so' }, { k: 'sl', ten: 'Số lượng', bat: 1, w: 9, kieu: 'so' },
    { k: 'dvt', ten: 'ĐVT', w: 7, kieu: 'giua' }, { k: 'ghi', ten: 'Ghi chú', w: 22 }, { k: '_m', ten: 'Mét nhôm', w: 10, f: r => `IF(AND(ISNUMBER(H${r}),ISNUMBER(K${r})),ROUND(H${r}*K${r}/1000,3),"")` }] };
  const ngayISO = s => { s = String(s || '').trim(); let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; if (/^\d{5}$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + (+s) * 864e5); return d.toISOString().slice(0, 10); } return ''; };

    // báo cáo Excel: PHIEU (mọi dòng) + TON (SUMIFS sống theo khoá) – lọc theo dự án đang chọn
  function baoCaoKho(duAn) { const C = (v, s) => ({ v, s }), dsP = K.phieu.filter(p => !duAn || p.du_an === duAn), r0 = 5;
    const h1 = [[C('BÁO CÁO KHO · PHIẾU NHẬP / XUẤT' + (duAn ? ' · ' + duAn : ' · TOÀN BỘ DỰ ÁN'), 'title')], [C('Xuất ' + new Date().toLocaleString('vi-VN') + ' · ADP Bóc Tách PM', 'note')], [], ['Số phiếu', 'Ngày', 'Loại', 'Dự án', 'Lý do', 'Nhóm', 'Mã', 'Dài (mm)', 'W', 'H', 'SL', 'ĐVT', 'Khoá tồn'].map(t => C(t, 'hdr'))];
    dsP.forEach(p => p.dong.forEach(d => h1.push([C(p.so, 'code'), C(vn(p.ngay), 'cellc'), C(p.loai, 'cellc'), C(p.du_an, 'cell'), C(p.ly_do || '', 'cell'), C(tenN(d.nhom), 'cell'), C(d.ma, 'code'), C(+d.dai || 0, 'int'), C(+d.w || 0, 'int'), C(+d.h || 0, 'int'), C(+d.sl || 0, 'num2'), C(d.dvt || '', 'cellc'), C(khoa(d), 'cell')])));
    const rN = h1.length, tonDs = tinhTon(duAn).sort((a, b) => a.nhom.localeCompare(b.nhom) || String(a.ma).localeCompare(String(b.ma)) || b.dai - a.dai);
    const h2 = [[C('TỒN KHO' + (duAn ? ' · ' + duAn : ' · TOÀN BỘ DỰ ÁN'), 'title')], [C('Nhập / Xuất = SUMIFS theo sheet PHIEU (công thức sống) · Tồn = Nhập − Xuất · Mét tồn = Tồn × Dài / 1000', 'note')], [], ['Nhóm', 'Mã', 'Dài (mm)', 'W × H', 'Nhập', 'Xuất', 'Tồn', 'ĐVT', 'Mét tồn', 'Khoá'].map(t => C(t, 'hdr'))];
    tonDs.forEach((o, i) => { const r = r0 + i, sf = l => `SUMIFS(PHIEU!$K$${r0}:$K$${Math.max(rN, r0)},PHIEU!$C$${r0}:$C$${Math.max(rN, r0)},"${l}",PHIEU!$M$${r0}:$M$${Math.max(rN, r0)},$J${r})`;
      h2.push([C(tenN(o.nhom), 'cell'), C(o.ma, 'code'), C(o.dai || 0, 'int'), C(o.nhom === 'KINH' ? o.w + '×' + o.h : '', 'cellc'), { f: sf('NHẬP'), v: o.nhap, s: 'num2' }, { f: sf('XUẤT'), v: o.xuat, s: 'num2' }, { f: `E${r}-F${r}`, v: o.ton, s: 'tot2' }, C(o.dvt, 'cellc'), { f: `IF(C${r}>0,ROUND(G${r}*C${r}/1000,3),"")`, v: o.dai ? Math.round(o.ton * o.dai) / 1000 : '', s: 'num2' }, C(o.k, 'cell')]); });
    const rT = h2.length; h2.push([C('TỔNG MÉT NHÔM TỒN', 'tot'), '', '', '', '', '', '', '', { f: `SUM(I${r0}:I${Math.max(rT, r0)})`, v: Math.round(tonDs.filter(o => o.nhom === 'NHOM').reduce((s, o) => s + o.ton * o.dai, 0)) / 1000, s: 'tot2' }, '']);
        return [{ name: 'TON', widths: [14, 20, 10, 12, 10, 10, 10, 7, 11, 26], rows: h2, merges: ['A1:J1', 'A2:J2'], freezeRow: 4, landscape: true }, { name: 'PHIEU', widths: [15, 11, 8, 24, 18, 12, 18, 9, 7, 7, 8, 7, 26], rows: h1, merges: ['A1:M1', 'A2:M2'], freezeRow: 4, landscape: true }];  }

  // ---------- giao diện ----------
  let loc = { duAn: '', nhom: 'NHOM', q: '', het: false }, nhap = null, xem = null;
  function render(el, ctx) {
    const { esc, fmt } = ctx, re = () => render(el, ctx), TVx = root.ADPThuVien;
    const da = ctx.duAn(), dsGc = Object.values((da.ds && da.ds.gc) || {}), dsTh = Object.values((da.ds && da.ds.thau) || {});
    const tenDA = [...new Set([NM].concat(dsGc.map(p => p.ten), [da.gc && da.gc.ten], K.phieu.map(p => p.du_an)).filter(Boolean))];
    const pDA = t => (da.gc && da.gc.ten === t ? da.gc : null) || dsGc.find(p => p.ten === t) || dsTh.find(p => p.ten === t) || null;
    if (!loc.nhom) loc.nhom = 'NHOM';
    const ton = tinhTon(loc.duAn, !loc.duAn).filter(o => o.nhom === loc.nhom && (loc.het || o.ton !== 0) && (!loc.q || TVx.khongDau(o.ma).includes(TVx.khongDau(loc.q))))
      .sort((a, b) => String(a.kho).localeCompare(String(b.kho)) || String(a.ma).localeCompare(String(b.ma), 'vi', { numeric: true }) || b.dai - a.dai);
    const ph = K.phieu.filter(p => !loc.duAn || p.du_an === loc.duAn).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.so.localeCompare(a.so));
    const tonAll = tinhTon(loc.duAn), metTon = tonAll.filter(o => o.nhom === 'NHOM').reduce((s, o) => s + o.ton * o.dai / 1000, 0), am = tinhTon(loc.duAn, true).filter(o => o.ton < 0);
    const metNM = tinhTon(NM).filter(o => o.nhom === 'NHOM').reduce((s, o) => s + o.ton * o.dai / 1000, 0), pChon = loc.duAn && loc.duAn !== NM ? pDA(loc.duAn) : null;
    // form lập phiếu (nhập tay hoặc tạo nhanh)
    const ck = nhap && nhap.chuyen;
    const frm = nhap ? `<div class="card"><h2>${ck ? '⇄ Phiếu CHUYỂN KHO · ' + esc(ck.tu) + ' → ' + esc(ck.den) : (nhap.id ? 'Sửa' : 'Lập') + ' phiếu ' + nhap.loai + (nhap.so ? ' · ' + esc(nhap.so) : '')}</h2>
        ${ck ? `<div class="msg ok">Lưu sẽ tạo 2 phiếu liên kết: <b>XUẤT</b> ở "${esc(ck.tu)}" + <b>NHẬP</b> ở "${esc(ck.den)}". Xoá 1 phiếu thì phiếu kia xoá theo.${ck.ghi ? ' ' + esc(ck.ghi) : ''}</div>` : ''}<div class="grid g4">
        ${ck ? '' : `<div><label>Loại</label><select data-p="loai">${['NHẬP', 'XUẤT'].map(o => `<option ${nhap.loai === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`}
        <div><label>Ngày</label><input type="date" data-p="ngay" value="${esc(nhap.ngay)}"></div>
        ${ck ? '' : `<div><label>Kho (dự án / ${NM})</label><input data-p="du_an" list="kho-da" value="${esc(nhap.du_an || '')}"><datalist id="kho-da">${tenDA.map(t => `<option value="${esc(t)}">`).join('')}</datalist></div>
        <div><label>Lý do</label><select data-p="ly_do">${LY_DO[nhap.loai].map(o => `<option ${nhap.ly_do === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`}
        <div><label>Người lập</label><input data-p="nguoi" value="${esc(nhap.nguoi || '')}"></div><div style="grid-column:span ${ck ? 2 : 3}"><label>Ghi chú</label><input data-p="ghi" value="${esc(nhap.ghi || '')}"></div></div>
        <div class="mut" style="margin:10px 0 4px">Mỗi dòng: <b>Nhóm (Nhôm / PK / Kính) · Mã · Dài cây hoặc W×H · SL · ĐVT · Ghi chú · Màu · Hãng</b> – cách nhau Tab, dán thẳng từ Excel. <b>Nhôm phải có Màu + Hãng</b> để DC dùng lại đúng.</div>
        <textarea id="kho-dong" class="m" rows="8" style="width:100%">${esc(nhap.dong.map(d => [tenN(d.nhom), d.ma, d.nhom === 'KINH' ? (d.w || '') + '×' + (d.h || '') : (d.dai || ''), d.sl, d.dvt || '', d.ghi || '', d.mau || '', d.hang || ''].join('\t')).join('\n'))}</textarea>
        <div class="bar" style="margin-top:8px"><button class="btn pri" id="kho-luu">${ck ? 'Lưu phiếu chuyển (2 phiếu)' : 'Lưu phiếu'}</button><button class="btn" id="kho-huy">Huỷ</button><span class="mut">${nhap.dong.length} dòng</span></div></div>` : '';
    const chiTiet = xem ? (p => p ? `<div class="card"><h2>Phiếu ${esc(p.so)} · ${p.loai} · ${vn(p.ngay)}</h2><div class="mut">Kho: <b>${esc(p.du_an)}</b> · ${esc(p.ly_do || '')}${p.so_lien_ket ? ' · ⇄ liên kết phiếu <b>' + esc(p.so_lien_ket) + '</b>' : ''}${p.nguoi ? ' · Người lập: ' + esc(p.nguoi) : ''}${p.ghi ? ' · ' + esc(p.ghi) : ''}</div>
        <div class="tw"><table><thead><tr><th>Nhóm</th><th>Mã</th><th>Màu</th><th>Hãng</th><th class="n">Dài / KT</th><th class="n">SL</th><th>ĐVT</th><th>Ghi chú</th></tr></thead><tbody>${p.dong.map(d => `<tr><td>${tenN(d.nhom)}</td><td class="nw"><b>${esc(d.ma)}</b></td><td>${esc(d.mau || '')}</td><td>${esc(d.hang || '')}</td><td class="n">${d.nhom === 'KINH' ? fmt(d.w) + '×' + fmt(d.h) : d.dai ? fmt(d.dai) : ''}</td><td class="n">${fmt(d.sl, 2)}</td><td>${esc(d.dvt || '')}</td><td>${esc(d.ghi || '')}</td></tr>`).join('')}</tbody></table></div>
        <div class="bar"><button class="btn" data-sua="${p.id}">Sửa phiếu</button><button class="btn dan" data-xoa="${p.id}">Xoá phiếu</button><button class="btn" id="kho-dong-xem">Đóng</button></div></div>` : '')(K.phieu.find(p => p.id === xem)) : '';
    const tabN = NHOM.map(([k, t]) => `<button class="btn ${loc.nhom === k ? 'pri' : ''}" data-xn="${k}">${k === 'NHOM' ? '▭ Tồn NHÔM' : k === 'PK' ? '⚙ Tồn PHỤ KIỆN · VẬT TƯ' : '▢ Tồn KÍNH'}</button>`).join('');
    const ckCard = pChon ? (() => { const mau = mauDA(pChon), hang = hangDA(pChon), rieng = tinhTon(pChon.ten).filter(o => o.nhom === 'NHOM' && o.ton > 0), dcNM = dcNhaMayCho(pChon, [...((ctx.tongHop(pChon) || {}).nhom || new Map()).values()].map(g => g.ma || g.base));
      return `<div class="card"><h2>Kho nhôm của dự án "${esc(pChon.ten)}" · màu <b>${esc(mau || '— chưa ghi')}</b> · hãng <b>${esc(hang || '— chưa rõ')}</b></h2>
        ${!mau ? '<div class="msg w">Dự án chưa ghi <b>Màu</b> nhôm (Thông tin công trình) – DC chỉ dùng lại được khi cùng mã + cùng màu + cùng hãng.</div>' : ''}
        <div class="bar"><button class="btn" data-ck="ve" ${rieng.length ? '' : 'disabled'}>⇪ Đẩy nhôm tồn / DC của dự án về ${NM} (${rieng.length} dòng)</button>
        <button class="btn" data-ck="lay" ${dcNM.length ? '' : 'disabled'}>⇩ Lấy DC ${NM} cùng mã · màu · hãng cho dự án (${dcNM.length} dòng có)</button></div>
        <div class="mut">Mỗi dự án tự quản lý nhôm tồn / DC riêng. Đẩy về nhà máy hoặc lấy DC nhà máy đều lập <b>phiếu chuyển kho liên kết 2 chiều</b>. List cắt (2.6) "Lấy nhôm TỒN" dùng tồn riêng của dự án + DC nhà máy cùng mã · màu · hãng.</div></div>`; })() : '';
    el.innerHTML = `<h1>Kho nhập · xuất · tồn</h1><div class="sub">Kho theo <b>dự án</b> + <b>${NM}</b>. Nhôm tồn theo mã + dài cây + màu + hãng; phụ kiện theo mã; kính theo mã + W×H. Tồn = nhập − xuất. Dữ liệu ghi vào data/kho-data.js.</div>
      <div class="kpi"><div><b>${K.phieu.filter(p => p.loai === 'NHẬP' && (!loc.duAn || p.du_an === loc.duAn)).length}</b><span>phiếu nhập</span></div><div><b>${K.phieu.filter(p => p.loai === 'XUẤT' && (!loc.duAn || p.du_an === loc.duAn)).length}</b><span>phiếu xuất</span></div><div><b>${fmt(metTon, 1)} m</b><span>nhôm tồn ${loc.duAn ? '· ' + esc(loc.duAn) : '· mọi kho'}</span></div><div><b>${fmt(metNM, 1)} m</b><span>nhôm ${NM}</span></div></div>
      ${am.length ? `<div class="msg e">${am.length} dòng tồn ÂM (xuất nhiều hơn nhập) – kiểm phiếu: ${am.slice(0, 8).map(o => esc(o.ma) + (o.dai ? ' ' + o.dai : '')).join(', ')}${am.length > 8 ? '…' : ''}</div>` : ''}
      <div class="bar"><button class="btn pri" id="kho-nhap">＋ Phiếu nhập</button><button class="btn pri" id="kho-xuat">＋ Phiếu xuất</button><button class="btn" id="kho-form">⬇ Xuất form chuẩn phiếu (Excel)</button><label class="btn" style="margin:0">⬆ Nhập phiếu từ form chuẩn<input type="file" id="kho-xl" accept=".xlsx" hidden></label><button class="btn" id="kho-bc">⬇ Báo cáo Excel</button><button class="btn" id="kho-pdf">🖨 Báo cáo PDF</button></div>
      <div class="card"><h2>Tạo nhanh từ dự án gia công${da.gc ? ' "' + esc(da.gc.ten || '') + '"' : ''}</h2>${da.gc ? `<div class="bar"><button class="btn" data-nhanh="dat">⇩ Nhập nhôm theo đơn đặt (cây MỚI của list cắt)</button><button class="btn" data-nhanh="xuat">⇧ Xuất nhôm theo list cắt (MỚI + TỒN)</button><button class="btn" data-nhanh="dc">⇩ Nhập DC sau cắt (IN6)</button><button class="btn" data-nhanh="pk">⇧ Xuất kính + phụ kiện theo BOM</button></div><div class="mut">Phiếu được điền sẵn để anh soát, sửa rồi mới bấm Lưu.</div>` : '<div class="mut">Chưa có dự án gia công (mục 2.1).</div>'}</div>
      <div class="bar"><label class="mut" style="margin:0">Kho:</label><select id="kho-loc-da"><option value="">Mọi kho (từng dự án + ${NM})</option>${tenDA.map(t => `<option ${loc.duAn === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><input id="kho-q" placeholder="Tìm mã…" value="${esc(loc.q)}"><label class="mut" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="kho-het" ${loc.het ? 'checked' : ''} style="width:auto"> Hiện cả dòng đã hết</label></div>
      ${ckCard}${frm}${chiTiet}
      <div class="bar">${tabN}</div>
      <div class="card"><h2>${tenN(loc.nhom)} tồn ${loc.duAn ? '· ' + esc(loc.duAn) : '· mọi kho'}</h2><div class="tw"><table><thead><tr>${!loc.duAn ? '<th>Kho</th>' : ''}<th>Mã</th>${loc.nhom === 'NHOM' ? '<th>Màu</th><th>Hãng</th><th class="n">Dài cây</th>' : loc.nhom === 'KINH' ? '<th class="n">W × H</th>' : ''}<th class="n">Nhập</th><th class="n">Xuất</th><th class="n">Tồn</th><th>ĐVT</th>${loc.nhom === 'NHOM' ? '<th class="n">Mét tồn</th>' : ''}</tr></thead><tbody>${ton.slice(0, 500).map(o => `<tr>${!loc.duAn ? `<td class="nw">${o.kho === NM ? '<span class="pill ok">' + NM + '</span>' : esc(o.kho)}</td>` : ''}<td class="nw"><b>${esc(o.ma)}</b></td>${o.nhom === 'NHOM' ? `<td>${esc(o.mau || '—')}</td><td>${esc(o.hang || '—')}</td><td class="n">${o.dai ? fmt(o.dai) : ''}</td>` : o.nhom === 'KINH' ? `<td class="n">${fmt(o.w)}×${fmt(o.h)}</td>` : ''}<td class="n">${fmt(o.nhap, 2)}</td><td class="n">${fmt(o.xuat, 2)}</td><td class="n"><b style="color:${o.ton < 0 ? 'var(--red3)' : ''}">${fmt(o.ton, 2)}</b></td><td>${esc(o.dvt)}</td>${o.nhom === 'NHOM' ? `<td class="n">${o.dai ? fmt(o.ton * o.dai / 1000, 2) : ''}</td>` : ''}</tr>`).join('') || `<tr><td colspan="10" class="mut">Chưa có ${tenN(loc.nhom).toLowerCase()} trong kho này.</td></tr>`}</tbody></table></div></div>
      <div class="card"><h2>Phiếu (${ph.length})</h2><div class="tw"><table><thead><tr><th>Số</th><th>Ngày</th><th>Loại</th><th>Kho</th><th>Lý do</th><th class="n">Dòng</th><th></th></tr></thead><tbody>${ph.slice(0, 300).map(p => `<tr><td class="nw m"><b>${esc(p.so)}</b></td><td>${vn(p.ngay)}</td><td><span class="pill ${p.loai === 'NHẬP' ? 'ok' : 'w'}">${p.loai}</span></td><td>${esc(p.du_an)}</td><td>${esc(p.ly_do || '')}${p.so_lien_ket ? ' <span class="mut">⇄ ' + esc(p.so_lien_ket) + '</span>' : ''}</td><td class="n">${p.dong.length}</td><td><button class="btn sm" data-xem="${p.id}">Xem</button></td></tr>`).join('') || '<tr><td colspan="7" class="mut">Chưa có phiếu.</td></tr>'}</tbody></table></div></div>`;

    const docDong = () => { const ds = [], loi = []; String((el.querySelector('#kho-dong') || {}).value || '').split(/\r?\n/).forEach((l, i) => { if (!l.trim()) return; const c = l.split('\t').map(x => x.trim()); if (c.length < 4) { loi.push('Dòng ' + (i + 1) + ': thiếu cột (cần Nhóm · Mã · Dài/W×H · SL)'); return; }
        const nk = TVx.khongDau(c[0]), nhom = /^NHOM|^NHÔM/.test(nk) ? 'NHOM' : /^KINH/.test(nk) ? 'KINH' : 'PK', sl = Number(String(c[3]).replace(',', '.'));
        if (!c[1] || !(sl > 0)) { loi.push('Dòng ' + (i + 1) + ': thiếu mã hoặc SL'); return; }
        const d = { nhom, ma: nhom === 'NHOM' ? maGoc(c[1]) : c[1], sl, dvt: c[4] || (nhom === 'NHOM' ? 'cây' : nhom === 'KINH' ? 'tấm' : 'cái'), ghi: c[5] || '' }; if (nhom === 'NHOM') { d.mau = c[6] || ''; d.hang = c[7] || ''; }
        if (nhom === 'KINH') { const m = String(c[2]).match(/([\d.,]+)\s*[x×*]\s*([\d.,]+)/i); d.w = m ? +m[1].replace(',', '.') : 0; d.h = m ? +m[2].replace(',', '.') : 0; } else d.dai = Number(String(c[2]).replace(',', '.')) || 0;
        if (nhom === 'NHOM' && !(d.dai > 0)) { loi.push('Dòng ' + (i + 1) + ': nhôm phải có dài cây'); return; } ds.push(d); }); return { ds, loi }; };
    const ghiHead = () => el.querySelectorAll('[data-p]').forEach(i => { nhap[i.dataset.p] = i.value; });
    const moPhieu = (loai, dong, ly_do, du_an, chuyen) => { nhap = { loai, ngay: homNay(), du_an: du_an || loc.duAn || (da.gc && da.gc.ten) || '', ly_do: ly_do || LY_DO[loai][0], nguoi: '', ghi: '', dong: dong || [], chuyen: chuyen || null }; xem = null; re(); el.querySelector('#kho-dong') && el.querySelector('#kho-dong').scrollIntoView({ block: 'center' }); };
    const luuPhieu = async () => { ghiHead(); const { ds, loi } = docDong(); if (loi.length) { ctx.bao(loi.slice(0, 20).join('\n')); return; } if (!ds.length) { ctx.bao('Phiếu chưa có dòng nào.'); return; }
      const thieuMH = ds.filter(d => d.nhom === 'NHOM' && (!d.mau || !d.hang)); if (thieuMH.length && !(await ctx.hoi(thieuMH.length + ' dòng nhôm chưa ghi Màu / Hãng – DC không dùng lại đúng được. Vẫn lưu?', 'Vẫn lưu'))) return;
      if (nhap.chuyen) { const tn = new Map(tinhTon(nhap.chuyen.tu).map(o => [o.k, o.ton])), vuot = ds.filter(d => (tn.get(khoa(d)) || 0) < d.sl - 1e-9);
        if (vuot.length) { ctx.bao('Chuyển vượt tồn của "' + nhap.chuyen.tu + '" ' + vuot.length + ' dòng:\n' + vuot.slice(0, 12).map(d => d.ma + ' ' + (d.dai || '') + ' ' + (d.mau || '') + ': chuyển ' + d.sl + ', tồn ' + (tn.get(khoa(d)) || 0)).join('\n')); return; }
        const [a, b] = chuyenKho(nhap.chuyen.tu, nhap.chuyen.den, ds, nhap.ngay, nhap.nguoi, nhap.ghi); nhap = null; xem = a.id; re(); ctx.toast('Đã chuyển kho: ' + a.so + ' ⇄ ' + b.so); return; }
      if (!String(nhap.du_an || '').trim()) { ctx.bao('Nhập tên kho / dự án cho phiếu.'); return; }
      if (nhap.loai === 'XUẤT') { const tn = new Map(tinhTon(nhap.du_an.trim()).map(o => [o.k, o.ton])); if (nhap.id) { const cu = K.phieu.find(p => p.id === nhap.id); if (cu && cu.loai === 'XUẤT') cu.dong.forEach(d => tn.set(khoa(d), (tn.get(khoa(d)) || 0) + d.sl)); }
        const vuot = ds.filter(d => (tn.get(khoa(d)) || 0) < d.sl).map(d => d.ma + (d.dai ? ' ' + d.dai : '') + ': xuất ' + d.sl + ', tồn ' + (tn.get(khoa(d)) || 0));
        if (vuot.length && nhap.du_an.trim() !== NM) { // thiếu ở kho dự án: lấy phần thiếu từ DC KHO NHÀ MÁY cùng mã · dài · màu · hãng (phiếu chuyển liên kết)
          const tnm = new Map(tinhTon(NM).map(o => [o.k, o.ton])), lay = ds.filter(d => d.nhom === 'NHOM').map(d => { const can = d.sl - (tn.get(khoa(d)) || 0), co = tnm.get(khoa(d)) || 0; return can > 1e-9 && co > 0 ? Object.assign({}, d, { sl: Math.min(can, co), ghi: 'DC nhà máy cho ' + nhap.du_an.trim() }) : null; }).filter(Boolean);
          if (lay.length && await ctx.hoi('Kho dự án thiếu – ' + NM + ' có DC cùng mã · màu · hãng cho ' + lay.length + ' dòng:\n' + lay.slice(0, 12).map(d => d.ma + ' ' + d.dai + ' ' + d.mau + ' × ' + d.sl).join('\n') + '\nLập phiếu chuyển ' + NM + ' → dự án trước khi xuất?', 'Chuyển từ nhà máy')) {
            chuyenKho(NM, nhap.du_an.trim(), lay, nhap.ngay, nhap.nguoi, 'cấp DC cho list cắt'); tinhTon(nhap.du_an.trim()).forEach(o => tn.set(o.k, o.ton)); } }
        const vuot2 = ds.filter(d => (tn.get(khoa(d)) || 0) < d.sl - 1e-9).map(d => d.ma + (d.dai ? ' ' + d.dai : '') + ': xuất ' + d.sl + ', tồn ' + (tn.get(khoa(d)) || 0));
        if (vuot2.length && !(await ctx.hoi('Xuất vượt tồn kho ' + vuot2.length + ' dòng:\n' + vuot2.slice(0, 12).join('\n') + '\nVẫn lưu (tồn sẽ âm)?', 'Vẫn lưu'))) return; }
      const p = { id: nhap.id || uid(), so: nhap.so || soPhieu(nhap.loai, nhap.ngay || homNay()), loai: nhap.loai, ngay: nhap.ngay || homNay(), du_an: nhap.du_an.trim(), ly_do: nhap.ly_do, nguoi: nhap.nguoi || '', ghi: nhap.ghi || '', dong: ds, luc: new Date().toLocaleString('vi-VN') };
      const i = K.phieu.findIndex(x => x.id === p.id); if (i >= 0) K.phieu[i] = p; else K.phieu.push(p); luu(); nhap = null; xem = p.id; re(); ctx.toast('Đã lưu phiếu ' + p.so); };
    const R = () => { const p = da.gc; if (!p) return null; try { return ctx.chayLC(p); } catch (x) { ctx.bao('Chưa chạy được list cắt: ' + x.message); return null; } };
    const nhanh = loai => { const p = da.gc; if (!p) return; const MH = { mau: mauDA(p), hang: hangDA(p) };
      if (loai === 'dat' || loai === 'xuat') { const r = R(); if (!r) return; const ds = r.kq.filter(o => loai === 'xuat' || o.loai !== 'TỒN').map(o => ({ nhom: 'NHOM', ma: maGoc(o.ma), dai: o.dai, sl: o.cay, dvt: 'cây', ghi: loai === 'xuat' ? (o.loai === 'TỒN' ? 'cây tồn' : 'cây mới') : 'đơn đặt nhôm', mau: MH.mau, hang: MH.hang }));
        if (!ds.length) { ctx.bao('List cắt chưa có cây nào.'); return; } moPhieu(loai === 'dat' ? 'NHẬP' : 'XUẤT', ds, loai === 'dat' ? 'NCC giao hàng' : 'Sản xuất (list cắt)', p.ten); }
      else if (loai === 'dc') { const r = R(); if (!r) return; if (!r.dc.length) { ctx.bao('List cắt không có DC lưu kho.'); return; } moPhieu('NHẬP', r.dc.map(o => ({ nhom: 'NHOM', ma: maGoc(o.ma), dai: o.dai, sl: o.sl, dvt: 'cây', ghi: 'DC từ cây ' + o.tuCay, mau: MH.mau, hang: MH.hang })), 'DC sau cắt', p.ten); }
      else if (loai === 'pk') { const T = ctx.tongHop(p), ds = []; for (const g of T.kinh.values()) ds.push({ nhom: 'KINH', ma: g.ten, w: g.w, h: g.h, sl: g.n, dvt: 'tấm', ghi: '' }); for (const g of T.vt.values()) ds.push({ nhom: 'PK', ma: g.ma, sl: Math.round(g.qty * 100) / 100, dvt: g.dvt || '', ghi: g.tb === 'CT' ? 'công trường' : 'xưởng' });
        if (!ds.length) { ctx.bao('Dự án gia công chưa có kính / phụ kiện.'); return; } moPhieu('XUẤT', ds, 'Chuyển công trình', p.ten); } };
    const baoCao = () => baoCaoKho(loc.duAn);
    el.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'kho-nhap') moPhieu('NHẬP'); else if (b.id === 'kho-xuat') moPhieu('XUẤT');
      else if (b.id === 'kho-huy') { nhap = null; re(); } else if (b.id === 'kho-luu') luuPhieu();
      else if (b.dataset.nhanh) nhanh(b.dataset.nhanh);
      else if (b.dataset.xn) { loc.nhom = b.dataset.xn; re(); }
      else if (b.dataset.ck && pChon) { const p = pChon, mau = mauDA(p), hang = hangDA(p);
        if (b.dataset.ck === 've') { const ds = tinhTon(p.ten).filter(o => o.nhom === 'NHOM' && o.ton > 0).map(o => ({ nhom: 'NHOM', ma: o.ma, dai: o.dai, sl: o.ton, dvt: 'cây', ghi: 'đẩy tồn về nhà máy', mau: o.mau, hang: o.hang }));
          moPhieu('XUẤT', ds, 'Chuyển kho', p.ten, { tu: p.ten, den: NM, ghi: 'Bỏ bớt dòng không muốn đẩy về; sửa SL nếu chỉ đẩy một phần.' }); }
        else { const ma = [...((ctx.tongHop(p) || {}).nhom || new Map()).values()].map(g => g.ma || g.base), ds = dcNhaMayCho(p, ma).map(o => ({ nhom: 'NHOM', ma: o.ma, dai: o.dai, sl: o.ton, dvt: 'cây', ghi: 'DC nhà máy cho ' + p.ten, mau: o.mau, hang: o.hang }));
          moPhieu('NHẬP', ds, 'Nhận chuyển kho', p.ten, { tu: NM, den: p.ten, ghi: 'Chỉ liệt kê DC cùng mã dự án đang dùng + màu "' + (mau || '—') + '" + hãng "' + (hang || '—') + '". Bỏ bớt dòng không cần.' }); } }
      else if (b.dataset.xem) { xem = b.dataset.xem; nhap = null; re(); } else if (b.id === 'kho-dong-xem') { xem = null; re(); }
      else if (b.dataset.sua) { const p = K.phieu.find(x => x.id === b.dataset.sua); if (p.lien_ket) { ctx.bao('Phiếu chuyển kho liên kết với ' + (p.so_lien_ket || '') + ' – muốn sửa thì xoá cặp phiếu rồi lập lại phiếu chuyển.'); return; } nhap = JSON.parse(JSON.stringify(p)); xem = null; re(); }
      else if (b.dataset.xoa) { const p = K.phieu.find(x => x.id === b.dataset.xoa); if (await ctx.hoi('Xoá phiếu ' + p.so + ' (' + p.dong.length + ' dòng)' + (p.lien_ket ? ' và phiếu liên kết ' + (p.so_lien_ket || '') + ' (phiếu chuyển kho)' : '') + '? Tồn kho sẽ tính lại.', 'Xoá phiếu')) { K.phieu = K.phieu.filter(x => x.id !== p.id && x.id !== p.lien_ket); luu(); xem = null; re(); } }
      else if (b.id === 'kho-form') TVx.taoForm(ctx, FORM_PHIEU, []);
      else if (b.id === 'kho-bc') { const sh = baoCao(); ctx.download('BAO-CAO-KHO_' + (loc.duAn ? TVx.khongDau(loc.duAn).replace(/[^A-Z0-9]+/g, '-') : 'TOAN-BO') + '_' + homNay().replace(/-/g, '') + '.xlsx', root.ADPXlsx.build({ sheets: sh }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); ctx.toast('Đã xuất báo cáo kho'); }
      else if (b.id === 'kho-pdf') { const w = root.ADPInPdf.moCua(); root.ADPInPdf.moIn(baoCao(), 'Bao cao kho', false, w); } };
    el.onchange = async e => { const t = e.target;
      if (t.dataset.p === 'loai') { ghiHead(); nhap.loai = t.value; nhap.ly_do = LY_DO[nhap.loai][0]; nhap.dong = docDong().ds; re(); return; }
      if (t.id === 'kho-loc-da') { loc.duAn = t.value; re(); } else if (t.id === 'kho-loc-n') { loc.nhom = t.value; re(); } else if (t.id === 'kho-het') { loc.het = t.checked; re(); }
      else if (t.id === 'kho-xl' && t.files[0]) { try { const { ds, loi } = await TVx.docForm(t.files[0], FORM_PHIEU), nhomPh = new Map();
          ds.forEach(o => { const loai = /XU/.test(TVx.khongDau(o.loai)) ? 'XUẤT' : 'NHẬP', ngay = ngayISO(o.ngay); if (!ngay) { loi.push('Dòng ' + o._dong + ': ngày "' + o.ngay + '" không đọc được (dd/mm/yyyy)'); return; }
            const nk = TVx.khongDau(o.nhom), nhom = /^NHOM/.test(nk) ? 'NHOM' : /^KINH/.test(nk) ? 'KINH' : 'PK', sl = Number(String(o.sl).replace(',', '.'));
            if (nhom === 'NHOM' && !(Number(o.dai) > 0)) { loi.push('Dòng ' + o._dong + ': nhôm thiếu dài cây'); return; } if (!(sl > 0)) { loi.push('Dòng ' + o._dong + ': SL không hợp lệ'); return; }
            const g = o.so || [loai, ngay, o.du_an, o.ly_do || ''].join('|'); const p = nhomPh.get(g) || { id: uid(), so: o.so || '', loai, ngay, du_an: o.du_an, ly_do: o.ly_do || LY_DO[loai][0], nguoi: '', ghi: 'nhập từ form chuẩn', dong: [] };
            p.dong.push({ nhom, ma: nhom === 'NHOM' ? maGoc(o.ma) : o.ma, dai: +o.dai || 0, w: +o.w || 0, h: +o.h || 0, sl, dvt: o.dvt || (nhom === 'NHOM' ? 'cây' : nhom === 'KINH' ? 'tấm' : 'cái'), ghi: o.ghi || '' }); nhomPh.set(g, p); });
          const trung = [...nhomPh.values()].filter(p => p.so && K.phieu.some(x => x.so === p.so)).map(p => p.so);
          if (trung.length && !(await ctx.hoi('Số phiếu đã có trong kho: ' + trung.join(', ') + '. Thay phiếu cũ bằng phiếu trong file?', 'Thay phiếu cũ'))) return;
          let n = 0; nhomPh.forEach(p => { if (!p.so) p.so = soPhieu(p.loai, p.ngay); const i = K.phieu.findIndex(x => x.so === p.so); if (i >= 0) K.phieu[i] = Object.assign(p, { id: K.phieu[i].id }); else K.phieu.push(p); n++; }); luu(); re();
          ctx.toast('Đã nhập ' + n + ' phiếu từ form chuẩn'); if (loi.length) ctx.bao(loi.length + ' dòng bị bỏ qua:\n' + loi.slice(0, 20).join('\n')); } catch (x) { ctx.bao(x.message); } } };
    el.oninput = e => { if (e.target.id === 'kho-q') { loc.q = e.target.value; clearTimeout(re.t); re.t = setTimeout(() => { re(); const q = el.querySelector('#kho-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); } };
  }
  root.ADPKho = { render, tinhTon, tonNhom, dcNhaMayCho, chuyenKho, NM, hangDA, baoCao: baoCaoKho, dem: () => K.phieu.length, duLieu: () => K, datDuLieu: o => { K = Object.assign({ phieu: [] }, o); luu(); }, napCode: () => { if (!root[BIEN]) return false; K = Object.assign({ phieu: [] }, JSON.parse(JSON.stringify(root[BIEN]))); K._chua_ghi = false; localStorage.setItem(KEY, JSON.stringify(K)); return true; } };
})(typeof window !== 'undefined' ? window : globalThis);
