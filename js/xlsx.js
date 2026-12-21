/* Bộ ghi .xlsx tối giản (không thư viện ngoài): ZIP kiểu "store" + OOXML. Font Calibri theo OPERA (OPERA.CFG PrintFont=Calibri, anh chốt 18/12/2026).
 * API: ADPXlsx.build({ sheets:[{ name, widths:[..], rows:[[cell,..],..], merges:['A1:C1'], freezeRow:n, landscape:true }] }) -> Uint8Array
 * cell = giá trị | { v, s:'tenKieu', f:'công thức (không dấu =)' }.  Kiểu: xem STYLES.
 */
(function (root) {
  'use strict';
  const FONTS = [
    '<font><sz val="11"/><name val="Calibri"/></font>',
    '<font><b/><sz val="11"/><name val="Calibri"/></font>',
    '<font><b/><sz val="16"/><name val="Calibri"/></font>',
    '<font><i/><sz val="11"/><name val="Calibri"/></font>',
    '<font><b/><sz val="11"/><color rgb="FFC00000"/><name val="Calibri"/></font>',
    '<font><b/><sz val="12"/><name val="Calibri"/></font>',
    // form IN (anh chốt 18/12/2026): 6 đậm 14 · 7 đậm 14 đỏ · 8 nghiêng đậm · 9 đỏ thường · 10 nghiêng đỏ
    '<font><b/><sz val="14"/><name val="Calibri"/></font>', '<font><b/><sz val="14"/><color rgb="FFC00000"/><name val="Calibri"/></font>',
    '<font><b/><i/><sz val="11"/><name val="Calibri"/></font>', '<font><sz val="11"/><color rgb="FFC00000"/><name val="Calibri"/></font>',
    '<font><i/><sz val="11"/><color rgb="FFC00000"/><name val="Calibri"/></font>',
  ];
  const FILLS = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill>'].concat(
    // 4 xanh nhạt · 5 tím nhạt (tiêu đề TỔNG HỢP NHÔM) · 6 xanh thép (TỔNG HỢP GIA CÔNG) · 7 vàng (ô nhập) · 8 tím rất nhạt (vật tư công trường)
    ['FFDDEBF7', 'FFCCC0DA', 'FFB4C6E7', 'FFFFFF00', 'FFE4DFEC'].map(c => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`));
  const BORDERS = ['<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border>',
    '<border><left style="medium"><color auto="1"/></left><right style="medium"><color auto="1"/></right><top style="medium"><color auto="1"/></top><bottom style="medium"><color auto="1"/></bottom><diagonal/></border>'];
  // 3..18: mảnh bên trong + đậm theo mặt nạ; 19..34: chỉ đậm theo mặt nạ (ô không viền nằm trên mép khung)
  [1, 0].forEach(mong => { for (let m = 0; m < 16; m++) { const s = (k, b) => (m & b) ? `<${k} style="medium"><color auto="1"/></${k}>` : (mong ? `<${k} style="thin"><color auto="1"/></${k}>` : `<${k}/>`);
    BORDERS.push('<border>' + s('left', 1) + s('right', 2) + s('top', 4) + s('bottom', 8) + '<diagonal/></border>'); } });
  // [font, fill, border, numFmt, h-align, wrap, v-align]
  const ST = {
    def: [0, 0, 0, 0, '', 0, ''], bold: [1, 0, 0, 0, '', 0, ''], title: [2, 0, 0, 0, 'center', 0, 'center'], sub: [5, 0, 0, 0, '', 0, ''],
    hdr: [1, 2, 1, 0, 'center', 1, 'center'], cell: [0, 0, 1, 0, 'left', 1, 'top'], cellc: [0, 0, 1, 0, 'center', 1, 'top'],
    num2: [0, 0, 1, 4, 'right', 0, 'top'], int: [0, 0, 1, 3, 'right', 0, 'top'], money: [0, 0, 1, 3, 'right', 0, 'top'],
    code: [4, 0, 1, 0, 'left', 1, 'top'], tot: [1, 3, 1, 0, 'left', 0, 'center'], totmoney: [1, 3, 1, 3, 'right', 0, 'center'], tot2: [1, 3, 1, 4, 'right', 0, 'center'],
    note: [3, 0, 0, 0, 'left', 1, 'top'], boldc: [1, 0, 0, 0, 'center', 0, ''], ital: [3, 0, 0, 0, '', 0, ''], center: [0, 0, 0, 0, 'center', 0, ''],
    lab: [1, 0, 0, 0, 'left', 0, ''], wrap: [0, 0, 0, 0, 'left', 1, 'top'],
    // ---- kiểu form IN ----
    hdrL: [1, 5, 1, 0, 'center', 1, 'center'], hdrB: [1, 6, 1, 0, 'center', 1, 'center'], hdrBi: [8, 6, 1, 0, 'center', 1, 'center'], hdrW: [1, 0, 1, 0, 'center', 1, 'center'], hdrR: [4, 0, 1, 0, 'center', 1, 'center'],
    lbB: [1, 4, 1, 0, 'left', 0, 'center'], valB: [0, 4, 1, 0, 'left', 0, 'center'], valBR: [4, 4, 1, 0, 'left', 0, 'center'], lbW: [1, 0, 1, 0, 'left', 0, 'center'], valW: [0, 0, 1, 0, 'left', 0, 'center'], valWR: [4, 0, 1, 0, 'left', 0, 'center'],
    lbBc: [0, 4, 1, 0, 'center', 0, 'center'], lbR: [0, 0, 1, 0, 'right', 0, 'center'], t14: [6, 0, 1, 0, 'center', 0, 'center'], t14R: [7, 0, 1, 0, 'center', 0, 'center'], t16: [2, 0, 1, 0, 'center', 0, 'center'], t12: [5, 0, 1, 0, 'center', 0, 'center'],
    box: [0, 0, 1, 0, '', 0, ''], boxM: [0, 0, 2, 0, '', 0, ''], cm: [0, 0, 1, 0, 'left', 1, 'center'], ccm: [0, 0, 1, 0, 'center', 1, 'center'], cbm: [1, 0, 1, 0, 'center', 1, 'center'],
    codeR: [4, 0, 1, 0, 'left', 0, 'center'], codeT: [4, 0, 1, 0, 'center', 0, 'top'], ctI: [3, 0, 1, 0, 'left', 1, 'center'], nI: [0, 0, 1, 3, 'right', 0, 'center'], nI1: [0, 0, 1, 0, 'right', 0, 'center'], nB: [1, 0, 1, 3, 'center', 0, 'center'], nR: [9, 0, 1, 3, 'center', 0, 'center'], n2: [0, 0, 1, 4, 'right', 0, 'center'],
    gocI: [3, 0, 1, 0, 'center', 0, 'center'], gocR: [10, 0, 1, 0, 'center', 0, 'center'], kC: [1, 4, 1, 0, 'center', 1, 'center'], kN: [8, 4, 1, 3, 'right', 0, 'center'], kNc: [8, 4, 1, 0, 'center', 0, 'center'],
    yel: [1, 7, 0, 3, 'left', 0, 'center'], noteY: [1, 7, 1, 0, 'center', 1, 'center'], valI: [8, 0, 1, 3, 'right', 0, 'center'],
    totC: [1, 0, 1, 0, 'center', 0, 'center'], totL: [8, 0, 1, 0, 'left', 1, 'center'], totN: [1, 0, 1, 3, 'right', 0, 'center'], totN2: [1, 0, 1, 4, 'right', 0, 'center'], totNc: [1, 0, 1, 3, 'center', 0, 'center'],
    lc: [0, 8, 1, 0, 'left', 1, 'center'], lcc: [0, 8, 1, 0, 'center', 1, 'center'], ln2: [1, 8, 1, 4, 'right', 0, 'center'], lcb: [1, 8, 1, 0, 'left', 1, 'center'],
    italc: [3, 0, 0, 0, 'center', 0, ''], italcW: [3, 0, 0, 0, 'center', 1, 'center'], lbWw: [1, 0, 1, 0, 'left', 1, 'center'], yelC: [1, 7, 1, 3, 'center', 0, 'center'], dvI: [3, 0, 1, 0, 'center', 0, 'center'], lbWm: [1, 0, 1, 0, 'left', 1, 'center'], valWRw: [4, 0, 1, 0, 'left', 1, 'center'],
    iL: [0, 0, 0, 0, 'left', 0, 'center'], iB: [1, 0, 0, 0, 'left', 0, 'center'], iBc: [1, 0, 0, 0, 'center', 0, 'center'], iBr: [1, 0, 0, 0, 'right', 0, 'center'], iRb: [4, 0, 0, 0, 'left', 0, 'center'],
  };
  const SNAMES = Object.keys(ST);
  const xfStr = (fo, fi, bo, nf, h, w, v) => `<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment${h ? ` horizontal="${h}"` : ''}${v ? ` vertical="${v}"` : ''}${w ? ' wrapText="1"' : ''}/></xf>`;
  const XF = SNAMES.map(k => xfStr(...ST[k]));
  // kiểu 'tên#m' = kiểu gốc + viền NGOÀI ĐẬM theo mặt nạ m (1 trái · 2 phải · 4 trên · 8 dưới) – kẻ khung từng khối (anh nhắc 18/12/2026)
  const XVAR = new Map();
  // 'tên!m' = kiểu gốc nhưng ô mở (không khoá) – dùng cho form chuẩn (sh.baoVe)
  const XMO = new Map();
  const sIdx0 = n => { if (n && n.indexOf('!m') > 0) { if (!XMO.has(n)) { const b = n.replace('!m', ''), i = sIdx0(b), x = XF[i].replace(' applyAlignment="1"', ' applyAlignment="1" applyProtection="1"').replace('</xf>', '<protection locked="0"/></xf>'); XF.push(x); XMO.set(n, XF.length - 1); } return XMO.get(n); } return sIdx(n); };
  const sIdx = n => { if (n && n.indexOf('#') > 0) { if (!XVAR.has(n)) { const [b, m] = n.split('#'), tt = ST[b] || ST.def; XF.push(xfStr(tt[0], tt[1], (tt[2] ? 3 : 19) + (+m), tt[3], tt[4], tt[5], tt[6])); XVAR.set(n, XF.length - 1); } return XVAR.get(n); }
    const i = SNAMES.indexOf(n); return i < 0 ? 0 : i; };

  const esc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

  function sheetXml(sh) {
    // khung: [{r1, c1, r2, c2}] (chỉ số từ 0) → gắn mặt nạ viền ngoài đậm cho ô trên mép, tạo ô trống nếu thiếu
    if (sh.khung && sh.khung.length) { const mk = new Map();
      sh.khung.forEach(k => { for (let c = k.c1; c <= k.c2; c++) { mk.set(k.r1 + ',' + c, (mk.get(k.r1 + ',' + c) || 0) | 4); mk.set(k.r2 + ',' + c, (mk.get(k.r2 + ',' + c) || 0) | 8); }
        for (let r = k.r1; r <= k.r2; r++) { mk.set(r + ',' + k.c1, (mk.get(r + ',' + k.c1) || 0) | 1); mk.set(r + ',' + k.c2, (mk.get(r + ',' + k.c2) || 0) | 2); } });
      mk.forEach((m, key) => { const [r, c] = key.split(',').map(Number); sh.rows[r] = sh.rows[r] || []; let o = sh.rows[r][c];
        if (o == null || o === '') o = { v: '', s: 'def' }; else if (typeof o !== 'object' || o instanceof Date) o = { v: o, s: 'def' }; else o = Object.assign({}, o);
        o.s = String(o.s || 'def').split('#')[0] + '#' + m; sh.rows[r][c] = o; });
      for (let r = 0; r < sh.rows.length; r++) { sh.rows[r] = sh.rows[r] || []; for (let c = 0; c < sh.rows[r].length; c++) if (sh.rows[r][c] === undefined) sh.rows[r][c] = ''; } }
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
    x += '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>';
    x += '<sheetViews><sheetView workbookViewId="0" showGridLines="0">' + (sh.freezeRow ? `<pane ySplit="${sh.freezeRow}" topLeftCell="A${sh.freezeRow + 1}" activePane="bottomLeft" state="frozen"/>` : '') + '</sheetView></sheetViews>';
    x += '<sheetFormatPr defaultRowHeight="15"/>';
    // Bảng phủ kín lề trái–phải 0,25" (anh chốt 18/12/2026): giãn đều cột tới 98 % bề rộng in (A4 dọc 7,77" / ngang 11,19"), chỉ giãn không thu
    if (sh.widths) { const inW = (sh.landscape ? 11.69 : 8.27) - 0.5, px = 0.98 * inW * 96, n = sh.widths.length, sw = sh.widths.reduce((a, b) => a + (+b || 0), 0);
      const k = sw ? Math.max(1, (px - 5 * n) / (7 * sw)) : 1; sh.widths = sh.widths.map(v => Math.round((+v || 0) * k * 100) / 100); }
    // TỰ NÂNG CHIỀU CAO DÒNG theo chữ xuống dòng (anh: "đè chữ", "chữ bị cắt" – 19/12/2026): ô có wrap hoặc có \n, ước số dòng theo bề rộng cột (cộng ô gộp cùng hàng)
    //  và cỡ chữ; chỉ NÂNG, không hạ chiều cao đã đặt. Ô gộp nhiều dòng bỏ qua.
    if (sh.widths && sh.rows) { const SZ = FONTS.map(f => +((f.match(/sz val="([\d.]+)"/) || [, 11])[1])), DAM = FONTS.map(f => /<b\/>/.test(f));
      const gopMap = new Map(); (sh.merges || []).forEach(m => { const g = m.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/); if (!g) return; const ci = s2 => s2.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1; gopMap.set((+g[2] - 1) + ',' + ci(g[1]), { c2: ci(g[3]), nhieuDong: g[4] !== g[2] }); });
      sh.heights = sh.heights || {};
      sh.rows.forEach((row, ri) => { let can = 0; (row || []).forEach((c, ci) => { if (c == null || c === '') return; const o = (typeof c === 'object' && !(c instanceof Date)) ? c : { v: c }; if (o.f || typeof o.v !== 'string' || !o.v.trim()) return;
          const base = String(o.s || 'def').split(/[#!]/)[0], tt = ST[base] || ST.def, gm = gopMap.get(ri + ',' + ci); if (gm && gm.nhieuDong) return; if (!tt[5] && o.v.indexOf('\n') < 0) return;
          let w = 0; for (let k = ci; k <= (gm ? gm.c2 : ci); k++) w += +sh.widths[k] || 8; const sz = SZ[tt[0]] || 11, cpl = Math.max(4, w * 1.06 * 11 / sz * (DAM[tt[0]] ? 0.92 : 1));   /* hệ số an toàn (anh: lỗi ẩn chữ 19/12/2026) – thà dòng cao thêm còn hơn mất chữ */
          const dong = o.v.split('\n').reduce((a, p) => a + Math.max(1, Math.ceil(p.length / cpl)), 0); can = Math.max(can, dong * sz * 1.3 + 4); });
        const cu = +sh.heights[ri] || 15; if (can > cu + 0.5) sh.heights[ri] = Math.ceil(can / 0.75) * 0.75; }); }    if (sh.widths) x += '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
    x += '<sheetData>';
    sh.rows.forEach((row, ri) => {
      const ht = sh.heights && sh.heights[ri];
      x += `<row r="${ri + 1}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>`;
      (row || []).forEach((c, ci) => {
        if (c == null || c === '') { return; }
        const o = (typeof c === 'object' && !(c instanceof Date)) ? c : { v: c };
        const ref = colName(ci) + (ri + 1), st = sIdx0(o.s || 'def');
        if (o.f) x += `<c r="${ref}" s="${st}"><f>${esc(o.f)}</f>${typeof o.v === 'number' ? `<v>${o.v}</v>` : ''}</c>`;
        else if (typeof o.v === 'number' && isFinite(o.v)) x += `<c r="${ref}" s="${st}"><v>${o.v}</v></c>`;
        else x += `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${esc(o.v)}</t></is></c>`;
      });
      // ô trống có kiểu (viền) vẫn phải ghi để giữ khung
      x += '</row>';
    });
    x += '</sheetData>';
    // form chuẩn: bảo vệ sheet KHÔNG mật khẩu – ô khoá (cột *) không sửa được, ô mở (!m) nhập bình thường; vẫn cho lọc / giãn cột
    if (sh.baoVe) x += '<sheetProtection sheet="1" objects="' + (sh.choAnh ? 0 : 1) + '" scenarios="1" formatColumns="0" formatRows="0" autoFilter="0" sort="0"/>';
    if (sh.merges && sh.merges.length) x += `<mergeCells count="${sh.merges.length}">` + sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('') + '</mergeCells>';
    // danh sách chọn: sh.kiemTra = [{ sqref:'E6:E300', list:['VIỆT PHÁP','NAM SUNG'] }]
    if (sh.kiemTra && sh.kiemTra.length) x += `<dataValidations count="${sh.kiemTra.length}">` + sh.kiemTra.map(k => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${k.sqref}"><formula1>"${esc(k.list.join(','))}"</formula1></dataValidation>`).join('') + '</dataValidations>';
    x += '<printOptions horizontalCentered="1"/><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>';
    x += `<pageSetup paperSize="9" orientation="${sh.landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>`;
    // chân trang form IN: trái tên sheet · giữa Trang n / N (đánh số liên tục khi in cả bộ) · phải mã HSGC - giờ in
    if (sh.footer) x += `<headerFooter><oddFooter>${esc(sh.footer)}</oddFooter></headerFooter>`;
    // ngắt trang thủ công (list cắt: mỗi trang chỉ dòng trọn vẹn) – sh.ngatTrang = [chỉ số dòng 0-based là dòng CUỐI trang]
    if (sh.ngatTrang && sh.ngatTrang.length) x += `<rowBreaks count="${sh.ngatTrang.length}" manualBreakCount="${sh.ngatTrang.length}">` + sh.ngatTrang.map(r => `<brk id="${r + 1}" max="16383" man="1"/>`).join('') + '</rowBreaks>';
    if (sh.images && sh.images.length) x += '<drawing r:id="rIdD1"/>';
    return x + '</worksheet>';
  }
  // ô trống nhưng có kiểu: dùng { v:'', s } -> không ghi (c === ''). Cho phép { v: '', s:'cell' } ghi ô rỗng có viền:
  const _sheetXml = sheetXml;
  sheetXml = function (sh) { return _sheetXml(sh).replace(/<c r="([A-Z]+\d+)" s="(\d+)" t="inlineStr"><is><t xml:space="preserve"><\/t><\/is><\/c>/g, '<c r="$1" s="$2"/>'); };

  // ---- ZIP (store) ----
  const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    const u16 = v => [v & 255, (v >> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const f of files) {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const lh = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
      parts.push(lh, name, data);
      cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += lh.length + name.length + data.length;
    }
    const cs = cen.reduce((s, a) => s + a.length, 0);
    const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)]);
    const all = [...parts, ...cen, end], out = new Uint8Array(all.reduce((s, a) => s + a.length, 0)); let p = 0;
    for (const a of all) { out.set(a, p); p += a.length; }
    return out;
  }

  function safeName(n, used) {
    let s = String(n || 'Sheet').replace(/[\[\]:*?\/\\]/g, '-').slice(0, 31) || 'Sheet', k = 2, base = s;
    while (used.has(s.toLowerCase())) { s = base.slice(0, 28) + '~' + k++; }
    used.add(s.toLowerCase()); return s;
  }

  function build(book) {
    const used = new Set(), sheets = book.sheets.map(s => Object.assign({}, s, { name: safeName(s.name, used) }));
    const files = [];
    files.push({ name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>' });
    files.push({ name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    files.push({ name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' + sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets>' +
      // lặp dòng tiêu đề khi in (sh.lapDong = [r1, r2] 0-based)
      (sheets.some(s => s.lapDong) ? '<definedNames>' + sheets.map((s, i) => s.lapDong ? `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${esc(s.name.replace(/'/g, "''"))}'!$${s.lapDong[0] + 1}:$${s.lapDong[1] + 1}</definedName>` : '').join('') + '</definedNames>' : '') + '</workbook>' });
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` });
    const sheetData = sheets.map(s => sheetXml(s));
    files.push({ name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${FONTS.length}">${FONTS.join('')}</fonts><fills count="${FILLS.length}">${FILLS.join('')}</fills><borders count="${BORDERS.length}">${BORDERS.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${XF.length}">${XF.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` });
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetData[i] }));
    // Ảnh (hình kiến trúc, mặt cắt NCC): sh.images = [{ png: Uint8Array, c, r, dx, dy (pt), w, h (pt) }] – neo 1 ô, giữ đúng kích thước
    let nImg = 0, nDr = 0; const ctExtra = [];
    sheets.forEach((s, i) => {
      if (!s.images || !s.images.length) return;
      nDr++; const dn = nDr, rel = [], anc = [];
      s.images.forEach((im, k) => {
        nImg++; files.push({ name: `xl/media/image${nImg}.png`, data: im.png });
        rel.push(`<Relationship Id="rIdI${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${nImg}.png"/>`);
        const E = v => Math.round((v || 0) * 12700);
        anc.push(`<xdr:oneCellAnchor><xdr:from><xdr:col>${im.c}</xdr:col><xdr:colOff>${E(im.dx)}</xdr:colOff><xdr:row>${im.r}</xdr:row><xdr:rowOff>${E(im.dy)}</xdr:rowOff></xdr:from><xdr:ext cx="${E(im.w)}" cy="${E(im.h)}"/>` +
          `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${k + 2}" name="Hinh ${k + 1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rIdI${k + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>` +
          `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(im.w)}" cy="${E(im.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`);
      });
      files.push({ name: `xl/drawings/drawing${dn}.xml`, data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + anc.join('') + '</xdr:wsDr>' });
      files.push({ name: `xl/drawings/_rels/drawing${dn}.xml.rels`, data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel.join('') + '</Relationships>' });
      files.push({ name: `xl/worksheets/_rels/sheet${i + 1}.xml.rels`, data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdD1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${dn}.xml"/></Relationships>` });
      ctExtra.push(`<Override PartName="/xl/drawings/drawing${dn}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
    });
    if (nImg) files[0].data = files[0].data.replace('<Default Extension="xml"', '<Default Extension="png" ContentType="image/png"/><Default Extension="xml"').replace('</Types>', ctExtra.join('') + '</Types>');
    return zip(files);
  }
  root.ADPXlsx = { build, colName, crc32, kieu: { ST, FONTS, FILLS } };   // kieu: cho js/in-pdf.js dựng trang in cùng kiểu chữ / nền
})(typeof window !== 'undefined' ? window : globalThis);
