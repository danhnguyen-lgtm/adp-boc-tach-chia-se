/* XUẤT DXF (Claude, 19/12/2026) – bản vẽ bộ cửa (mặt đứng kiểu OPERA + mặt cắt nút) ra DXF R12 đơn vị mm, 1:1.
 * - Mặt đứng: toạ độ SVG ÷ k (tỉ lệ vẽ) → mm thật; trục Y lật cho CAD (lên trên dương).
 * - Nút NCC (nhóm data-ncc): giữ 1:1 theo số liệu nút (mm), đặt tại gốc ô nút; mã nhôm (data-mm) đặt theo đúng điểm trên nút.
 * - Layer theo bảng gốc EW (01_CSDL/ew_bang_chuan_goc.md): ED-2-A-DIE (nhôm cắt), ED-2-B-DIE-C (nhôm hình chiếu), ED-1-A-GL / ED-1-B-GL-C (kính),
 *   ED-6-B-ACC (phụ kiện, gioăng), ED-6-C-FASTENER (vít), ED-5-B-STRUC-C (tường), EG-1-DIM (dim – nét + chữ, CHƯA phải đối tượng DIMENSION),
 *   EG-2-TEXT (chữ), EG-6-MISC (ký hiệu cắt, chiều mở, khung ô), EG-8-B-DIE TAG-S (mã profile).
 * - Chữ tiếng Việt ghi \U+XXXX (AutoCAD đọc được với DXF R12). Mở trong AutoCAD → chạy EWSTD (Khong / Khong) để nạp style, dim EWS-n, rồi EWKT. */
(function (root) {
  const LOP = {
    'ED-1-A-GL': [4, 'CONTINUOUS'], 'ED-1-B-GL-C': [83, 'CONTINUOUS'], 'ED-2-A-DIE': [3, 'CONTINUOUS'], 'ED-2-B-DIE-C': [141, 'CONTINUOUS'],
    'ED-5-B-STRUC-C': [8, 'CONTINUOUS'], 'ED-6-B-ACC': [230, 'CONTINUOUS'], 'ED-6-C-FASTENER': [191, 'CONTINUOUS'],
    'EG-1-DIM': [140, 'CONTINUOUS'], 'EG-2-TEXT': [7, 'CONTINUOUS'], 'EG-3-CENTER': [10, 'CENTER2'], 'EG-6-MISC': [6, 'CONTINUOUS'], 'EG-8-B-DIE TAG-S': [1, 'CONTINUOUS']
  };
  const c = v => String(v || '').trim().toLowerCase();
  // chọn layer theo vai trò nét (màu / tô / nét đứt) – khớp màu dùng trong ve-opera.js, ve-bo.js
  function lopCua(el, trongNut) {
    const tag = el.tagName.toLowerCase(), f = c(el.getAttribute('fill')), s = c(el.getAttribute('stroke')), da = el.getAttribute('stroke-dasharray');
    if (trongNut) return s === '#2e6db4' ? 'ED-1-A-GL' : s === '#7a7c83' ? 'ED-6-B-ACC' : s === '#2e7d32' ? 'ED-6-C-FASTENER' : s === '#a0826d' ? 'ED-5-B-STRUC-C' : 'ED-2-A-DIE';
    if (tag === 'text') { if (f === '#0b3c7a' || f === '#b45f06' || f === '#1e1e20') return 'EG-8-B-DIE TAG-S'; if (f === '#2b2d31' || f === '#2f5f5b' || f === '#a9474f' && el.closest && false) return 'EG-1-DIM'; return f === '#2b2d31' || f === '#2f5f5b' ? 'EG-1-DIM' : 'EG-2-TEXT'; }
    if (['#cdd3da', '#e4e8ec', '#b9c1ca', '#d5d9de'].includes(f)) return 'ED-2-B-DIE-C';
    if (f === '#e3f0f8' || f === '#e6f1f8') return 'ED-1-B-GL-C';
    if (f === '#8c939b' || f === '#c9cdd2') return 'ED-6-B-ACC';
    if (s === '#2b2d31' || s === '#2f5f5b' || s === '#9a7400') return 'EG-1-DIM';
    if (s === '#a9474f' && da) return 'EG-3-CENTER';
    if ((s === '#1f5faf' || s === '#b45f06') && da) return 'EG-6-MISC';
    if (s === '#1e1e20' && tag === 'polyline') return 'ED-6-B-ACC';
    return 'EG-6-MISC';
  }
  const uni = t => String(t || '').replace(/[^\x20-\x7e]/g, ch => '\\U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const so = v => (Math.round(v * 1000) / 1000).toString();

  // DXF R2000 (AC1015): tên layer EW có dấu cách ("EG-8-B-DIE TAG-S") – R12 cấm dấu cách → AutoCAD báo "Invalid or incomplete DXF input" (lỗi anh gặp 19/12/2026)
  // Thực thể ghi kèm handle (5) + chủ (330 = *Model_Space) + lớp con; handle cấp trong dxf().
  function moi() { const E = []; return {
    E, them: (...a) => E.push(a),
    line(l, x1, y1, x2, y2) { this.them('LINE', l, ['100', 'AcDbLine', '10', so(x1), '20', so(y1), '30', '0', '11', so(x2), '21', so(y2), '31', '0']); },
    pline(l, P, kin) { if (P.length < 2) return; if (P.length === 2 && !kin) return this.line(l, P[0][0], P[0][1], P[1][0], P[1][1]);
      const v = []; P.forEach(p => v.push('10', so(p[0]), '20', so(p[1]))); this.them('LWPOLYLINE', l, ['100', 'AcDbPolyline', '90', String(P.length), '70', kin ? '1' : '0', ...v]); },
    circle(l, x, y, r) { this.them('CIRCLE', l, ['100', 'AcDbCircle', '10', so(x), '20', so(y), '30', '0', '40', so(r)]); },
    text(l, x, y, h, t, rot, can) { this.them('TEXT', l, ['100', 'AcDbText', '10', so(x), '20', so(y), '30', '0', '40', so(h), '1', uni(t), '50', so(rot || 0), '7', 'Standard', '72', String(can || 0), '11', so(x), '21', so(y), '31', '0', '100', 'AcDbText', '73', '0']); } }; }
  // SVG (chuỗi) → thực thể DXF, dịch (dx, dy) mm
  function veSvg(D, svgStr, dx, dy) {
    const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml'), sv = doc.documentElement;
    const k = +sv.getAttribute('data-k') || 1, mL = +sv.getAttribute('data-ml') || 0, mT = +sv.getAttribute('data-mt') || 0;
    const cv = (x, y) => [dx + (x - mL) / k, dy - (y - mT) / k];
    const mat = el => { const t = el.getAttribute && el.getAttribute('transform'); let m = new DOMMatrix(); if (!t) return m;
      t.replace(/(translate|scale|rotate)\(([^)]*)\)/g, (_, f, a) => { const n = a.split(/[\s,]+/).filter(Boolean).map(Number);
        if (f === 'translate') m = m.translate(n[0], n[1] || 0); else if (f === 'scale') m = m.scale(n[0], n[1] == null ? n[0] : n[1]); else m = m.rotate(n[0], n[1] || 0, n[2] || 0); return ''; }); return m; };
    let xmax = 0, ymin = 0;
    const ghi = (x, y) => { xmax = Math.max(xmax, x - dx); ymin = Math.min(ymin, y - dy); };
    function di(el, M, nut) {   // nut: { o: [x, y] gốc CAD của nút } – con trong nhóm nút vẽ theo mm local
      for (const ch of el.children) { const tag = ch.tagName.toLowerCase(); if (tag === 'clippath' || tag === 'defs' || tag === 'title') continue;
        const M2 = M.multiply(mat(ch));
        if (tag === 'g') { di(ch, M2, ch.getAttribute('data-ncc') != null || nut ? { o: null } : null); continue; }
        const L = lopCua(ch, !!nut), P = (x, y) => { const q = M2.transformPoint(new DOMPoint(x, y)); const r = cv(q.x, q.y); ghi(r[0], r[1]); return r; };
        const A = n => +ch.getAttribute(n) || 0;
        if (tag === 'line') { const a = P(A('x1'), A('y1')), b = P(A('x2'), A('y2')); D.line(L, a[0], a[1], b[0], b[1]); }
        else if (tag === 'polyline' || tag === 'polygon') { const v = (ch.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), pp = []; for (let i = 0; i + 1 < v.length; i += 2) pp.push(P(v[i], v[i + 1])); D.pline(L, pp, tag === 'polygon'); }
        else if (tag === 'rect') { const x = A('x'), y = A('y'), w = A('width'), h = A('height'); D.pline(L, [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)], true); }
        else if (tag === 'circle') { const a = P(A('cx'), A('cy')), b = P(A('cx') + A('r'), A('cy')); D.circle(L, a[0], a[1], Math.hypot(b[0] - a[0], b[1] - a[1])); }
        else if (tag === 'path') { const d = ch.getAttribute('d') || ''; d.split(/(?=M)/).forEach(seg => { const v = [...seg.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m => P(+m[1], +m[2])); if (v.length > 1) D.pline(L, v, /Z\s*$/i.test(seg)); }); }
        else if (tag === 'text') { const t = ch.textContent; if (!t.trim()) continue; let x = A('x'), y = A('y'), h, rot = 0, a;
          const mm = ch.getAttribute('data-mm'), o = ch.getAttribute('data-o');
          { a = P(x, y); const fz = +ch.getAttribute('font-size') || 10; h = fz / k; const tr = ch.getAttribute('transform') || ''; const rm = tr.match(/rotate\((-?[\d.]+)/); if (rm) { rot = -(+rm[1]); const q = M.transformPoint(new DOMPoint(x, y)); a = cv(q.x, q.y); } }
          const an = ch.getAttribute('text-anchor'); D.text(L, a[0], a[1], h * 0.8, t, rot, an === 'middle' ? 1 : an === 'end' ? 2 : 0); } } }
    di(sv, new DOMMatrix(), null);
    return { w: xmax, h: -ymin };
  }

  function dxf(D) {
    let hd = 0x20; const H = () => (hd++).toString(16).toUpperCase(), T = [], P = (...a) => T.push(...a);
    const bang = (ten, ds, them) => { const th = H(); P('0', 'TABLE', '2', ten, '5', th, '330', '0', '100', 'AcDbSymbolTable', '70', String(ds.length)); if (them) P(...them); ds.forEach(f => f(th)); P('0', 'ENDTAB'); };
    const rec = (loai, sub, th, ...a) => P('0', loai, '5', H(), '330', th, '100', 'AcDbSymbolTableRecord', '100', sub, ...a);
    const hMS = H(), hPS = H(), hR = H(), hG = H(), hPSN = H(), hPH = H();   // handle cấp trước: 2 block record, từ điển gốc, nhóm, kiểu in (PlotStyleName bắt buộc cho LAYER R2000)
    const tables = [];
    P('0', 'SECTION', '2', 'TABLES');
    bang('VPORT', [th => rec('VPORT', 'AcDbViewportTableRecord', th, '2', '*ACTIVE', '70', '0', '10', '0', '20', '0', '11', '1', '21', '1', '12', '0', '22', '0', '13', '0', '23', '0', '14', '10', '24', '10', '15', '10', '25', '10', '16', '0', '26', '0', '36', '1', '17', '0', '27', '0', '37', '0', '40', '1000', '41', '1.5', '42', '50', '43', '0', '44', '0', '50', '0', '51', '0', '71', '0', '72', '100', '73', '1', '74', '3', '75', '0', '76', '0', '77', '0', '78', '0')]);
    const lt = (ten, mo, len, el) => th => rec('LTYPE', 'AcDbLinetypeTableRecord', th, '2', ten, '70', '0', '3', mo, '72', '65', '73', String(el.length), '40', String(len), ...el.flatMap(x => ['49', String(x), '74', '0']));
    bang('LTYPE', [lt('ByBlock', '', 0, []), lt('ByLayer', '', 0, []), lt('Continuous', 'Solid line', 0, []), lt('HIDDEN', '__ __ __', 9.525, [6.35, -3.175]), lt('CENTER2', '___ _ ___', 28.575, [19.05, -3.175, 3.175, -3.175])]);
    const ls = [['0', [7, 'CONTINUOUS']]].concat(Object.entries(LOP));
    bang('LAYER', ls.map(([n, [col, l]]) => th => rec('LAYER', 'AcDbLayerTableRecord', th, '2', n, '70', '0', '62', String(col), '6', String(l).toUpperCase() === 'CONTINUOUS' ? 'Continuous' : l, '370', '-3', '390', hPH)));
    bang('STYLE', [th => rec('STYLE', 'AcDbTextStyleTableRecord', th, '2', 'Standard', '70', '0', '40', '0', '41', '1', '50', '0', '71', '0', '42', '2.5', '3', 'arial.ttf', '4', '')]);
    bang('VIEW', []); bang('UCS', []);
    bang('APPID', [th => rec('APPID', 'AcDbRegAppTableRecord', th, '2', 'ACAD', '70', '0')]);
    bang('DIMSTYLE', [th => P('0', 'DIMSTYLE', '105', H(), '330', th, '100', 'AcDbSymbolTableRecord', '100', 'AcDbDimStyleTableRecord', '2', 'Standard', '70', '0')], ['100', 'AcDbDimStyleTable']);
    { const th = H(); P('0', 'TABLE', '2', 'BLOCK_RECORD', '5', th, '330', '0', '100', 'AcDbSymbolTable', '70', '2');
      P('0', 'BLOCK_RECORD', '5', hMS, '330', th, '100', 'AcDbSymbolTableRecord', '100', 'AcDbBlockTableRecord', '2', '*Model_Space');
      P('0', 'BLOCK_RECORD', '5', hPS, '330', th, '100', 'AcDbSymbolTableRecord', '100', 'AcDbBlockTableRecord', '2', '*Paper_Space'); P('0', 'ENDTAB'); }
    P('0', 'ENDSEC', '0', 'SECTION', '2', 'BLOCKS');
    [[hMS, '*Model_Space', []], [hPS, '*Paper_Space', ['67', '1']]].forEach(([o, n, ps]) => { P('0', 'BLOCK', '5', H(), '330', o, '100', 'AcDbEntity', ...ps, '8', '0', '100', 'AcDbBlockBegin', '2', n, '70', '0', '10', '0', '20', '0', '30', '0', '3', n, '1', ''); P('0', 'ENDBLK', '5', H(), '330', o, '100', 'AcDbEntity', ...ps, '8', '0', '100', 'AcDbBlockEnd'); });
    P('0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
    D.E.forEach(([loai, l, a]) => P('0', loai, '5', H(), '330', hMS, '100', 'AcDbEntity', '8', l, ...a));
    P('0', 'ENDSEC', '0', 'SECTION', '2', 'OBJECTS');
    P('0', 'DICTIONARY', '5', hR, '330', '0', '100', 'AcDbDictionary', '281', '1', '3', 'ACAD_GROUP', '350', hG, '3', 'ACAD_PLOTSTYLENAME', '350', hPSN, '0', 'DICTIONARY', '5', hG, '330', hR, '100', 'AcDbDictionary', '281', '1');
    P('0', 'ACDBDICTIONARYWDFLT', '5', hPSN, '330', hR, '100', 'AcDbDictionary', '281', '1', '3', 'Normal', '350', hPH, '100', 'AcDbDictionaryWithDefault', '340', hPH, '0', 'ACDBPLACEHOLDER', '5', hPH, '330', hPSN);
    P('0', 'ENDSEC', '0', 'EOF');
    const head = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1015', '9', '$DWGCODEPAGE', '3', 'ANSI_1252', '9', '$HANDSEED', '5', (hd + 0x100).toString(16).toUpperCase(), '9', '$INSUNITS', '70', '4', '9', '$MEASUREMENT', '70', '1', '0', 'ENDSEC', '0', 'SECTION', '2', 'CLASSES', '0', 'CLASS', '1', 'ACDBDICTIONARYWDFLT', '2', 'AcDbDictionaryWithDefault', '3', 'ObjectDBX Classes', '90', '0', '280', '0', '281', '0', '0', 'CLASS', '1', 'ACDBPLACEHOLDER', '2', 'AcDbPlaceHolder', '3', 'ObjectDBX Classes', '90', '0', '280', '0', '281', '0', '0', 'ENDSEC'];
    return head.concat(T).join('\n') + '\n';
  }
  // ds = [{ ten, svg, ghi }] → 1 file DXF, xếp các bộ thành hàng ngang (cách nhau 1500 mm), tên bộ ghi trên mỗi bản vẽ
  // nút NCC đúng 1:1 (mm) – hàng dưới bản vẽ bộ, kèm tên ô + mã nhôm trên mặt cắt (bản vẽ chính: nút phóng to cho dễ đọc)
  function veNut11(D, nuts, x0, y0) { let x = x0; if (!nuts || !nuts.length) return 0; D.text('EG-2-TEXT', x0, y0 + 60, 30, 'MẶT CẮT NÚT NCC  TL 1:1 (mm)', 0, 0);
    nuts.forEach(o => { const n = o.n; n.p.forEach(([l, d]) => { const L = l === 'kinh' ? 'ED-1-A-GL' : l === 'gio' ? 'ED-6-B-ACC' : l === 'pk' ? 'ED-6-C-FASTENER' : l === 'tuong' ? 'ED-5-B-STRUC-C' : 'ED-2-A-DIE';
        d.split(/(?=M)/).forEach(seg => { const v = [...seg.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m => [x + +m[1], y0 - +m[2]]); if (v.length > 1) D.pline(L, v, /Z\s*$/i.test(seg)); }); });
      (n.ma || []).forEach(([c, px, py]) => { const it = (o.ds || []).find(q => String(q.ma).toUpperCase().startsWith(c)); D.circle('EG-8-B-DIE TAG-S', x + px, y0 - py, 0.4); D.text('EG-8-B-DIE TAG-S', x + px + 1, y0 - py + 0.8, 2.5, it ? it.ma : c, 0, 0); });
      D.text('EG-2-TEXT', x, y0 - n.h - 12, 5, o.ten || '', 0, 0); x += n.w + 60; }); return x - x0; }
  function xuat(ds) { const D = moi(); let x = 0;
    ds.forEach(b => { const kq = veSvg(D, b.svg, x, 0); D.text('EG-2-TEXT', x, 300, 100, b.ten, 0, 0); if (b.ghi) D.text('EG-2-TEXT', x, 160, 60, b.ghi, 0, 0); const wn = veNut11(D, b.nuts, x, -kq.h - 300); x += Math.max(kq.w, wn, 800) + 1500; });
    return dxf(D); }
  root.ADPXuatDXF = { xuat, veSvg, LOP };
})(typeof window !== 'undefined' ? window : globalThis);
