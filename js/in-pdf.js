/* In PDF ngay trên trình duyệt (anh chốt 18/12/2026: mỗi mục xuất có cả Excel và PDF, chọn phương án nào cũng được).
 * Dựng trang in từ CHÍNH dữ liệu sheet dùng để ghi .xlsx (ADPExport.sheetsAsync): cùng cột, ô gộp, kiểu chữ Calibri, nền, khung đậm,
 * logo, hình (đồ họa 1D, mặt cắt NCC, hình bộ cửa), chân trang "tên sheet · Trang n / N · mã HSGC – giờ in", A4 dọc/ngang, lề trái/phải 0,25".
 * Công thức được tính lại bằng bộ tính nhỏ (SUM, SUMPRODUCT, SUMIF, IF, AND, ROUND, TEXT, MAX, MIN, ABS, INT, N) – chỉ để hiển thị.
 * Bản PDF giống Excel 100 %: dùng công cụ cong-cu/DOI_PDF_BANG_EXCEL.bat (Excel trên máy đổi .xlsx → .pdf).
 */
(function (root) {
  'use strict';
  const X = () => root.ADPXlsx, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const colIdx = s => s.replace(/\$/g, '').replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const rowIdx = s => +s.replace(/\$/g, '').replace(/\D/g, '') - 1;
  // ---- kiểu ô → CSS ----
  function font(xml) { const sz = (xml.match(/sz val="([\d.]+)"/) || [])[1] || 11, col = (xml.match(/color rgb="FF([0-9A-F]{6})"/) || [])[1];
    return `font-size:${sz}pt;${/<b\/>/.test(xml) ? 'font-weight:700;' : ''}${/<i\/>/.test(xml) ? 'font-style:italic;' : ''}${col ? 'color:#' + col + ';' : ''}`; }
  function cssKieu(s) {
    const K = X().kieu, t = K.ST[String(s || 'def').split('#')[0]] || K.ST.def, fi = (K.FILLS[t[1]] || '').match(/fgColor rgb="FF([0-9A-F]{6})"/);
    return { css: font(K.FONTS[t[0]] || '') + (fi ? 'background:#' + fi[1] + ';' : '') + (t[4] ? 'text-align:' + t[4] + ';' : '') + 'vertical-align:' + (t[6] === 'top' ? 'top' : t[6] === 'center' ? 'middle' : 'bottom') + ';' + (t[5] ? 'white-space:pre-wrap;' : 'white-space:pre;'), vien: t[2], nf: t[3] };
  }
  const soVN = (x, d) => Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  function hienSo(v, nf) { if (typeof v !== 'number' || !isFinite(v)) return v == null ? '' : String(v); if (nf === 3) return soVN(Math.round(v), 0); if (nf === 4) return soVN(v, 2);
    return String(Math.round(v * 1e6) / 1e6); }
  // ---- bộ tính công thức nhỏ ----
  function boTinh(sh) {
    const memo = new Map(), dang = new Set();
    const o = (r, c) => { const row = sh.rows[r]; return row ? row[c] : undefined; };
    function V(r, c) { const k = r + ',' + c; if (memo.has(k)) return memo.get(k); if (dang.has(k)) return 0; dang.add(k);
      const x = o(r, c); let v; if (x && typeof x === 'object' && !(x instanceof Date)) v = x.f ? (x.f.indexOf('!') >= 0 && x.v !== undefined ? x.v : tinh(x.f)) : x.v; else v = x;   // công thức tham chiếu sheet khác: dùng giá trị tính sẵn x.v
      if (v == null) v = ''; dang.delete(k); memo.set(k, v); return v; }
    const R = (r1, c1, r2, c2) => { const a = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) a.push(V(r, c)); return a; };
    const phang = a => a.reduce((s, x) => s.concat(Array.isArray(x) ? phang(x) : [x]), []);
    const so = x => typeof x === 'number' ? x : (x === true ? 1 : x === false ? 0 : (typeof x === 'string' && x.trim() !== '' && isFinite(+x) ? +x : 0));
    const F = {
      SUM: (...a) => phang(a).reduce((s, x) => s + (typeof x === 'number' ? x : 0), 0),
      SUMPRODUCT: (...a) => { const L = a.map(x => Array.isArray(x) ? x : [x]), n = Math.max(...L.map(x => x.length)); let s = 0; for (let i = 0; i < n; i++) s += L.reduce((p, x) => p * so(x.length === 1 ? x[0] : x[i]), 1); return s; },
      SUMIF: (rg, dk, sr) => { const re = typeof dk === 'string' ? new RegExp('^' + dk.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i') : null; sr = sr || rg; return rg.reduce((s, x, i) => s + ((re ? re.test(String(x)) : x === dk) ? so(sr[i]) : 0), 0); },
      COUNTIF: (rg, dk) => { const re = typeof dk === 'string' ? new RegExp('^' + dk.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i') : null; return rg.filter(x => re ? re.test(String(x)) : x === dk).length; },
      ISNUMBER: x => typeof x === 'number' && isFinite(x), IFERROR: (a, b) => (a === '' || a == null || (typeof a === 'number' && !isFinite(a)) ? b : a),
      IF: (c, a, b) => (c && c !== '' ? a : (b === undefined ? false : b)), AND: (...a) => phang(a).every(Boolean), OR: (...a) => phang(a).some(Boolean),
      ROUND: (x, d) => { const k = Math.pow(10, d || 0); return Math.round(so(x) * k) / k; }, MAX: (...a) => Math.max(...phang(a).map(so)), MIN: (...a) => Math.min(...phang(a).map(so)),
      ABS: x => Math.abs(so(x)), INT: x => Math.floor(so(x)), N: x => typeof x === 'number' ? x : 0, LEN: x => String(x).length, LEFT: (x, n) => String(x).slice(0, n == null ? 1 : n),
      TEXT: (x, f) => { x = so(x); if (/%/.test(f)) { const d = (f.split('.')[1] || '').replace(/[^0]/g, '').length; return (x * 100).toFixed(d) + '%'; } const d = (f.split('.')[1] || '').replace(/[^0]/g, '').length; return soVN(x, d); },
    };
    const cache = new Map();
    function dich(f) {   // công thức Excel → biểu thức JS
      let out = '', i = 0;
      const re = /\s*("(?:[^"]|"")*"|\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|[A-Z][A-Z0-9.]*\(|\d+(?:\.\d+)?(?:E[+-]?\d+)?|<>|<=|>=|[-+*/^&=<>(),%])/gy;
      let m; while (i < f.length && (m = re.exec(f))) { const t = m[1]; i = re.lastIndex;
        if (t[0] === '"') out += JSON.stringify(t.slice(1, -1).replace(/""/g, '"'));
        else if (/^\$?[A-Z]/.test(t) && /\d/.test(t) && !t.endsWith('(')) { if (t.includes(':')) { const [a, b] = t.split(':'); out += `R(${rowIdx(a)},${colIdx(a)},${rowIdx(b)},${colIdx(b)})`; } else out += `V(${rowIdx(t)},${colIdx(t)})`; }
        else if (t.endsWith('(')) out += 'F.' + t.slice(0, -1).replace(/\./g, '_') + '(';
        else if (t === '=') out += '==='; else if (t === '<>') out += '!=='; else if (t === '&') out += '+""+'; else if (t === '^') out += '**'; else if (t === '%') out += '/100'; else out += t; }
      return out;
    }
    function tinh(f) { try { let fn = cache.get(f); if (!fn) { fn = new Function('V', 'R', 'F', 'return (' + dich(f) + ');'); cache.set(f, fn); } const v = fn(V, R, F); return typeof v === 'number' && !isFinite(v) ? '' : v; } catch (e) { return ''; } }
    return V;
  }
  // ---- 1 sheet → HTML ----
  function rongPt(sh) { const inW = (sh.landscape ? 11.69 : 8.27) - 0.5, px = 0.98 * inW * 96, n = sh.widths.length, sw = sh.widths.reduce((a, b) => a + (+b || 0), 0);
    const k = Math.max(1, (px - 5 * n) / (7 * sw)); return sh.widths.map(w => (w * k * 7 + 5) * 0.75); }
  function sheetHtml(sh, idx) {
    const V = boTinh(sh), cw = rongPt(sh), N = cw.length, nR = sh.rows.length;
    const gop = new Map(), an = new Set();
    (sh.merges || []).forEach(m => { const [a, b] = m.split(':'), r1 = rowIdx(a), c1 = colIdx(a), r2 = rowIdx(b), c2 = colIdx(b); gop.set(r1 + ',' + c1, { rs: r2 - r1 + 1, cs: c2 - c1 + 1, r2, c2 });
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) an.add(r + ',' + c); });
    const mask = new Map(); (sh.khung || []).forEach(k => { for (let c = k.c1; c <= k.c2; c++) { mask.set(k.r1 + ',' + c, (mask.get(k.r1 + ',' + c) || 0) | 4); mask.set(k.r2 + ',' + c, (mask.get(k.r2 + ',' + c) || 0) | 8); }
      for (let r = k.r1; r <= k.r2; r++) { mask.set(r + ',' + k.c1, (mask.get(r + ',' + k.c1) || 0) | 1); mask.set(r + ',' + k.c2, (mask.get(r + ',' + k.c2) || 0) | 2); } });
    const anh = new Map(); (sh.images || []).forEach(im => { const k = im.r + ',' + im.c; (anh.get(k) || anh.set(k, []).get(k)).push(im); });
    const url = im => { let s = ''; for (let i = 0; i < im.png.length; i += 8192) s += String.fromCharCode.apply(null, im.png.subarray(i, i + 8192)); return 'data:image/png;base64,' + btoa(s); };
    const lap = sh.lapDong || null, ngat = new Set(sh.ngatTrang || []);
    const dong = r => { const row = sh.rows[r] || [], ht = (sh.heights && sh.heights[r]) || 15; let h = `<tr style="height:${ht}pt"${ngat.has(r) ? ' class="ngat"' : ''}>`;
      for (let c = 0; c < N; c++) { const k = r + ',' + c; if (an.has(k)) continue; const x = row[c], g = gop.get(k);
        const s = x && typeof x === 'object' && !(x instanceof Date) ? x.s : 'def', ky = cssKieu(s), v = V(r, c);
        const m = (mask.get(k) || 0) | (g ? [...Array(g.rs).keys()].reduce((a, i) => a | ((mask.get((r + i) + ',' + c) || 0) & 1) | ((mask.get((r + i) + ',' + g.c2) || 0) & 2), 0) | ((mask.get(g.r2 + ',' + c) || 0) & 8) : 0);
        const mong = ky.vien === 1 || ky.vien >= 3 && ky.vien <= 18, day = ky.vien === 2;
        const b = (bit, ten) => (m & bit || day) ? `border-${ten}:1.6px solid #000;` : mong ? `border-${ten}:0.5px solid #000;` : '';
        const ims = anh.get(k) || [];
        h += `<td${g ? ` rowspan="${g.rs}" colspan="${g.cs}"` : ''} style="${ky.css}${b(1, 'left')}${b(2, 'right')}${b(4, 'top')}${b(8, 'bottom')}">${ims.length ? '<div class="neo">' + ims.map(im => `<img src="${url(im)}" style="left:${im.dx || 0}pt;top:${im.dy || 0}pt;width:${im.w}pt;height:${im.h}pt">`).join('') + '</div>' : ''}${esc(hienSo(v, ky.nf))}</td>`; }
      return h + '</tr>'; };
    let tren = '', dau = '', than = '';
    for (let r = 0; r < nR; r++) { const t = dong(r); if (lap && r < lap[0]) tren += t; else if (lap && r <= lap[1]) dau += t; else than += t; }
    const cg = '<colgroup>' + cw.map(w => `<col style="width:${w}pt">`).join('') + '</colgroup>', W = cw.reduce((a, b) => a + b, 0);
    // sheet rộng hơn khổ in (cột không thu) → thu cả trang bằng zoom cho vừa đúng 98 % khổ của CHÍNH trang đó; không để trình duyệt thu chung mọi trang (anh báo lề hở 18/12/2026)
    const kho = ((sh.landscape ? 11.69 : 8.27) - 0.5) * 72 * 0.98;
    const ft = String(sh.footer || '').replace(/&&/g, '\u0001').match(/&C(.*?)&R(.*)$/), phai = ft ? ft[2].replace(/\u0001/g, '&') : '';
    return { pg: 'p' + idx, land: !!sh.landscape, ten: sh.name, phai,
      html: `<section class="to" style="page:p${idx}${W > kho ? ';zoom:' + (kho / W).toFixed(4) : ''}">${tren ? `<table style="width:${W}pt">${cg}<tbody>${tren}</tbody></table>` : ''}<table style="width:${W}pt">${cg}${dau ? `<thead>${dau}</thead>` : ''}<tbody>${than}</tbody></table></section>` };
  }
  function taoHtml(sheets, tieuDe) {
    const ds = sheets.map((sh, i) => sheetHtml(sh, i)), q = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
    const pages = ds.map(d => `@page ${d.pg}{size:A4 ${d.land ? 'landscape' : 'portrait'};margin:0.5in 0.25in 0.55in 0.25in;@bottom-left{content:${q(d.ten)};font:9pt Calibri,Arial}@bottom-center{content:"Trang " counter(page) " / " counter(pages);font:9pt Calibri,Arial}@bottom-right{content:${q(d.phai)};font:9pt Calibri,Arial}}`).join('\n');
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${esc(tieuDe)}</title><style>
      ${pages}
      body{margin:0;font-family:Calibri,Carlito,Arial,sans-serif;font-size:11pt;color:#000;background:#777}
      .to{break-after:page;background:#fff;margin:12px auto;padding:0;width:max-content}.to:last-child{break-after:auto}
      table{border-collapse:collapse;table-layout:fixed;margin:0 auto}td{padding:0 2pt;overflow:hidden;line-height:1.15;position:relative}
      tr{break-inside:avoid}tr.ngat{break-after:page}.neo{position:absolute;left:0;top:0;width:0;height:0}.neo img{position:absolute;max-width:none}
      .thanh{position:sticky;top:0;background:#1E1E20;color:#EDEDEF;padding:8px 14px;font:13px Segoe UI,Arial;display:flex;gap:10px;align-items:center;z-index:9}
      .thanh button{font:600 13px Segoe UI,Arial;padding:6px 14px;border-radius:6px;border:0;background:#406965;color:#fff;cursor:pointer}
      @media print{body{background:#fff}.to{margin:0 auto}.thanh{display:none}}
    </style></head><body><div class="thanh"><button onclick="print()">🖨 In / Lưu PDF</button><span>Trong hộp in chọn <b>“Lưu dưới dạng PDF”</b>, lề <b>Mặc định</b>, bật <b>Đồ họa nền</b>. Bản giống Excel 100 %: dùng công cụ DOI_PDF_BANG_EXCEL.bat.</span></div>${ds.map(d => d.html).join('')}</body></html>`;
    return html;
  }
  // mở cửa sổ trống NGAY lúc bấm (giữ quyền mở cửa sổ của cú bấm), dựng xong mới ghi trang in; bị chặn thì in qua khung ẩn trong trang
  function moCua() { const w = root.open('', '_blank'); if (w) { w.document.write('<p style="font:16px Segoe UI,Arial;padding:24px">Đang dựng trang in PDF…</p>'); } return w; }
  function moIn(sheets, tieuDe, khongTuIn, w) {
    const html = taoHtml(sheets, tieuDe);
    if (w && !w.closed) { w.document.open(); w.document.write(html); w.document.close(); if (!khongTuIn) setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 900); return w; }
    let f = document.getElementById('adp-in-pdf'); if (f) f.remove();
    f = document.createElement('iframe'); f.id = 'adp-in-pdf'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    if (!khongTuIn) setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } }, 900);
    return f.contentWindow;
  }
  root.ADPInPdf = { moIn, moCua, taoHtml, boTinh, sheetHtml };
})(typeof window !== 'undefined' ? window : globalThis);
