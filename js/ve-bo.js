/* HÌNH BỘ CỬA kiểu bản vẽ mặt đứng (anh yêu cầu 18/12/2026: "xây dựng hình này cho chuyên nghiệp hơn").
 * Dùng chung: trang Bộ cửa, phiếu gia công, ô HÌNH DÁNG trên phiếu in (Excel / PDF).
 *  - khung bao 2 nét (mép ngoài đậm, mép trong mảnh), đố / nối tô xám;
 *  - ô cố định: KHÔNG ký hiệu mở, ghi "FIX"; kính tô nhạt + 2 vạch phản quang;
 *  - cánh mở quay: tam giác nét mảnh, đỉnh chỉ về phía BẢN LỀ – nét LIỀN = mở ra (ngoài), nét ĐỨT = mở vào (trong);
 *    cánh hất: đỉnh ở trên; cánh lùa: mũi tên chiều lùa;
 *  - dim kiểu kiến trúc (vạch xiên 45°): tổng W trên, tổng H trái, chuỗi rộng từng cột dưới, chuỗi cao từng hàng phải.
 * Toạ độ tính theo mm của bộ cửa rồi nhân tỉ lệ k → viewBox; chữ Calibri cho giống bản in.
 */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const so = v => String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const MAU = { net: '#1E1E20', mong: '#5A5C63', kinh: '#E6F1F8', phan: '#A9C3D6', doi: '#D5D9DE', mo: '#1F5FAF', vao: '#B45F06', dim: '#2B2D31', chu: '#2B2D31', nhat: '#7A7C83' };

  // danh sách ô (mm, gốc trên trái) từ dữ liệu bộ cửa
  function dsO(d, r) {
    const W = +d.w || 1200, H = +d.h || 1200, nc = Math.max(1, +d.nc || 1);
    if (d.loai === 'LUOI' && r && r.luoi) { const g = r.luoi;
      return { W: g.W, H: g.H, noi: (g.noi || []).map(j => ({ x: j.x1, y: g.H - j.y2, w: j.x2 - j.x1, h: j.y2 - j.y1 })),
        o: g.els.map(e => { const b = e.b || (d.luoi && d.luoi.blocks && d.luoi.blocks[e.lb]) || { loai: 'F' };
          return { x: e.X1, y: g.H - e.Y2, w: e.X2 - e.X1, h: e.Y2 - e.Y1, loai: b.loai || 'F', nc: Math.max(1, +b.nc || 1), sh: b.sh, mo: b.mo || 'RA', lb: e.lb, WE: e.WE, HE: e.HE }; }) }; }
    if (d.loai === 'L93') { const ft = Math.max(0, +d.ft || 0), fd = Math.max(0, +d.fd || 0), o = [];   /* hệ 93: fix trên / phần lùa / fix dưới (js/he93.js) */
      if (ft) o.push({ x: 0, y: 0, w: W, h: ft, loai: 'F', nc: 1 }); o.push({ x: 0, y: ft, w: W, h: H - ft - fd, loai: 'SL', nc, mo: 'RA' }); if (fd) o.push({ x: 0, y: H - fd, w: W, h: fd, loai: 'F', nc: 1 });
      return { W, H, noi: [], o }; }
    const o = { x: 0, y: 0, w: W, h: H, loai: d.loai === 'SL5' ? 'SL' : d.loai, nc, sh: d.sh, mo: d.mo || 'RA' };
    return { W, H, noi: [], o: [o], yd: d.loai === 'DQ' && +d.yd > 0 ? +d.yd : 0 };
  }

  // NHÃN MÃ NHÔM (19/12/2026): điểm neo trên thanh theo vị trí (phanLoai) → cột nhãn trái (khung, cánh) / phải (nẹp, đố, nối); đường dẫn gãy 1 lần
  function veNhan(NH, GEO, L, g) {
    const { X, Y, w, h, f, fs, mL, W, H, nhT, chuW } = g, chon = loai => GEO.find(e => loai.includes(e.o.loai)) || GEO[0];
    const canh = chon(['DQ', 'SQ', 'SL']), fix = chon(['F']), nc = Math.max(1, canh.o.nc || 1), cw = canh.iw / nc, sf = f * 0.75;
    const dau = canh.ix, cuoi = canh.ix + canh.iw, giua = canh.ix + canh.iw / 2;
    const nhieu = GEO.length > 1, oCua = n => n.o ? GEO.find(e => e.o.loai === n.o || (n.o === 'DQ' && e.o.loai === 'DQ')) : null;
    const neo = n => { const c = canh, t = c.iy, b = c.iy + c.ih, e = nhieu ? oCua(n) : null;
      switch (n.vt) {
        case 'KHUNG_DUNG': return e ? [e.x + e.fi / 2, e.y + e.hh * 0.3] : [X(0) + f / 2, Y(H * 0.22)];
        case 'KHUNG_NGANG': return e ? [e.x + e.ww * 0.3, e.y + e.fi / 2] : [X(W * 0.3), Y(0) + f / 2];
        case 'CANH_DUNG': return [dau + sf / 2, t + c.ih * 0.5];
        case 'CANH_NGANG': return [dau + cw * 0.55, t + sf / 2];
        case 'CANH_DUOI': return [dau + cw * 0.4, b - sf / 2];
        case 'NEP_CHAN': return [cuoi - cw * 0.35, b - 0.6];
        case 'NEP_DUNG': return e && e.o.loai === 'F' ? [e.ix + e.iw - 1.5, e.iy + e.ih * 0.5] : [cuoi - sf - 0.8, t + c.ih * 0.42];
        case 'NEP_NGANG': return e && e.o.loai === 'F' ? [e.ix + e.iw * 0.6, e.iy + 1.5] : [cuoi - cw * 0.45, t + sf + 0.8];
        case 'DO_DONG': return nc > 1 ? [giua, t + c.ih * 0.3] : [cuoi - sf / 2, t + c.ih * 0.3];
        case 'DO_DUNG': return L.noi[0] ? [X(L.noi[0].x + L.noi[0].w / 2), Y(L.noi[0].y + L.noi[0].h * 0.4)] : [fix.ix + fix.iw / 2, fix.iy + fix.ih * 0.4];
        case 'DO_NGANG': return L.yd ? [X(W * 0.7), Y(H - L.yd)] : [fix.ix + fix.iw * 0.6, fix.iy + fix.ih / 2];
        case 'NOI': return L.noi[0] ? [X(L.noi[0].x + L.noi[0].w / 2), Y(L.noi[0].y + L.noi[0].h * 0.6)] : [X(W) - f / 2, Y(H * 0.6)];
        default: return [X(W) - f / 2, Y(H * 0.8)]; } };
    // có mặt cắt (g.mcFn): mỗi nhãn kèm hình mặt cắt NCC nhỏ bên trái chữ; cột nhãn dài hơn hình thì kéo dài xuống (g.ra.them)
    let s = ''; const TS = g.mcFn ? fs * 2.8 : 0, gap = TS ? TS + fs * 0.7 : fs * 1.55, hR = TS ? TS + fs * 0.3 : fs * 1.3, dayL = Y(H) + fs * 2.4;
    for (const ben of ['L', 'R']) {
      const ds = NH.filter(n => (n.ben === 'L') === (ben === 'L')).map(n => ({ n, p: neo(n) })).sort((a, b) => a.p[1] - b.p[1]);
      const y0 = Y(0) - fs * 0.6 + (TS ? hR / 2 - fs * 0.65 : 0), lim = Math.max(dayL, y0 + (ds.length - 1) * gap + hR / 2); g.ra.them = Math.max(g.ra.them || 0, lim - dayL);
      let yc = y0; ds.forEach((e, i) => { e.y = Math.max(yc, Math.min(e.p[1], lim - (ds.length - i - 1) * gap)); yc = e.y + gap; });
      const rong = e => chuW(nhT(e.n)) + TS + (TS ? fs * 0.4 : 0), xc = ben === 'L' ? fs * 0.8 : X(W) + (g.mR - fs * 1.6 - Math.max(0, ...ds.map(rong))) + fs * 0.6;
      ds.forEach(e => { const n = e.n, tw = rong(e), lx = ben === 'L' ? xc + tw + fs * 0.4 : xc - fs * 0.4, mx = ben === 'L' ? X(0) - fs * 2.6 : X(W) + fs * 2.6;
        const col = n.doi ? '#B45F06' : '#1F5FAF', tx = xc + (TS ? TS + fs * 0.4 : 0);
        s += `<g class="nmd" data-nmd="${esc(n.id)}" style="cursor:pointer"><title>${esc(n.viet + ' (OPERA: ' + n.op + ') – ' + n.ten + ' · bấm để đổi mã / xem mặt cắt')}</title>`
          + `<polyline points="${e.p[0].toFixed(1)},${e.p[1].toFixed(1)} ${mx.toFixed(1)},${e.y.toFixed(1)} ${lx.toFixed(1)},${e.y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="0.6"/>`
          + `<circle cx="${e.p[0].toFixed(1)}" cy="${e.p[1].toFixed(1)}" r="${(fs * 0.22).toFixed(1)}" fill="${col}"/>`
          + `<rect x="${(xc - fs * 0.3).toFixed(1)}" y="${(e.y - hR / 2).toFixed(1)}" width="${(tw + fs * 0.6).toFixed(1)}" height="${hR.toFixed(1)}" rx="${(fs * 0.3).toFixed(1)}" fill="#fff" stroke="${col}" stroke-width="0.5"/>`
          + (TS ? g.mcFn(n.ma, xc, e.y - TS / 2, TS) : '')
          + `<text x="${tx.toFixed(1)}" y="${(e.y + fs * 0.32).toFixed(1)}" font-size="${fs * 0.92}" fill="#1E1E20"><tspan font-weight="700" fill="${col}">${esc(n.ma)}</tspan>  ${esc(n.viet + ' · ' + g.so(n.len) + (n.n > 1 ? ' ×' + n.n : ''))}</text></g>`; }); }
    return s; }

  // MẶT CẮT NÚT trên mặt đứng (anh duyệt 19/12/2026 – mức SƠ ĐỒ): đường cắt 2-2 (ngang, theo W) + 1-1 (đứng, theo H);
  //  mỗi chỗ nối 1 ô nút vẽ mặt cắt NCC thật của các thanh trong nút, xoay để chiều sâu hệ (≈55) đúng phương, cùng 1 tỉ lệ trong nút,
  //  đặt theo thứ tự thanh (CHƯA lồng ghép khít theo nút lắp NCC). opt.nut = { x1, y2, cat2:[{x, ten, ds:[{ma,W,H,viet}], gl}], cat1:[{y, ten, ds, gl}] }, opt.nutFn(ma, x, y, sc, xoay, lat)
  // KIỂU OPERA (anh gửi ảnh Worksheet OPERA 19/12/2026): "MÃ - dài cắt" ghi NGAY TRÊN thanh (thanh đứng chữ xoay dọc), kính ghi "loại - W×H" giữa ô; bấm chữ = đổi mã
  function veOpera(Op, GEO, L, g) {
    const { X, Y, f, fs, W, H } = g; let s = ''; const doc = (x, y, txt, band, n, xoay) => { const fz = Math.max(band * 0.8, fs * 0.78);
      const col = n && n.doi ? '#B45F06' : '#0B3C7A', at = xoay ? ` transform="rotate(-90 ${x.toFixed(1)} ${y.toFixed(1)})"` : '';
      return `<g class="nmd"${n ? ` data-nmd="${esc(n.id)}"` : ''} style="cursor:pointer"><text x="${x.toFixed(1)}" y="${(y + fz * 0.34).toFixed(1)}" font-size="${fz.toFixed(1)}" text-anchor="middle" fill="${col}" font-weight="700" stroke="#fff" stroke-width="${(fz * 0.28).toFixed(1)}" paint-order="stroke" stroke-linejoin="round"${at}>${esc(txt)}</text></g>`; };
    const lay = (vt, o) => Op.thanh.find(n => n.vt === vt && (!o || !n.o || n.o === o)) || Op.thanh.find(n => n.vt === vt);
    const tx = n => n ? n.ma + ' - ' + g.so(n.len) : '';
    const nhieu = GEO.length > 1;
    // khung ngoài (bộ đơn) hoặc khung từng ô (lưới)
    GEO.forEach(e => { const loai = e.o.loai === 'SL' ? 'SL' : e.o.loai, kd = lay('KHUNG_DUNG', loai), kn = lay('KHUNG_NGANG', loai), b = nhieu ? e.fi : f;
      if (kn) { s += doc(e.x + e.ww / 2, e.y + b / 2, tx(kn), b, kn); if (kn.n > 1 || e.o.loai !== 'DQ') s += doc(e.x + e.ww / 2, e.y + e.hh - b / 2, tx(kn), b, kn); }
      if (kd) { s += doc(e.x + b / 2, e.y + e.hh / 2, tx(kd), b, kd, true) + doc(e.x + e.ww - b / 2, e.y + e.hh / 2, tx(kd), b, kd, true); }
      if (e.o.loai === 'F') return;
      const nc = Math.max(1, e.o.nc || 1), sf = f * 0.75, cd = lay('CANH_DUNG', loai), cn = lay('CANH_NGANG', loai), cu = lay('CANH_DUOI', loai), dd = lay('DO_DONG', loai);
      const cw = e.o.loai === 'SL' ? e.iw / nc + f * 0.4 : e.iw / nc;
      for (let i = 0; i < nc; i++) { const cx = e.o.loai === 'SL' ? e.ix + i * (e.iw - cw) / Math.max(1, nc - 1) : e.ix + i * cw;
        if (cn) s += doc(cx + cw / 2, e.iy + sf / 2, tx(cn), sf, cn);
        if (cu) s += doc(cx + cw / 2, e.iy + e.ih - sf / 2, tx(cu), sf, cu); else if (cn && e.o.loai !== 'DQ') s += doc(cx + cw / 2, e.iy + e.ih - sf / 2, tx(cn), sf, cn);
        if (cd) s += doc(cx + sf / 2, e.iy + e.ih / 2, tx(cd), sf, cd, true) + doc(cx + cw - sf / 2, e.iy + e.ih / 2, tx(cd), sf, cd, true); }
      if (dd && nc > 1) for (let i = 1; i < nc; i++) { const jx = e.ix + i * cw; s += doc(jx + sf * 0.2, e.iy + e.ih * 0.3, tx(dd), sf, dd, true); } });
    // kính: ghi giữa ô (theo thứ tự ô kính của engine)
    const o = []; GEO.forEach(e => { const nc = e.o.loai === 'F' ? 1 : Math.max(1, e.o.nc || 1), cw = e.iw / nc; for (let i = 0; i < nc; i++) o.push({ x: e.ix + i * cw + cw / 2, y: e.iy + e.ih * 0.62, w: cw }); });
    (Op.kinh || []).slice(0, o.length).forEach((k, i) => { const p = o[i], fz = Math.min(fs * 0.85, p.w / Math.max(8, k.length) * 1.75); if (fz >= 3) s += `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" font-size="${fz.toFixed(1)}" text-anchor="middle" fill="#2F5F5B">${esc(k)}</text>`; });
    return s; }

  /* KÍCH THƯỚC CỤM: CHUNG CHO CẢ PHIÊN, mọi bộ cửa (cùng bộ mã = cùng số):
     · chiều SÂU = số CATALOGUE NCC lớn nhất trong các mã của cụm (giá trị 44–62 mm của W/H: hệ 55 = 54,8; có C3323 = 57,2; có thanh nối C3300 = 55) – không đo nét;
     · chiều MẶT = đo nét nút NCC, làm tròn mm, lấy lần gặp đầu tiên. Nút xoay 90° vẫn khớp (trục sâu = trục gần số catalogue). */
  const KT_CUM = new Map();
  function sauCatalogue(ds) { const M = (root.ADP_NCC_MC || {}).vp || {}; let s = 0; ds.forEach(ma => { const o = M[String(ma).toUpperCase().replace(/\*$/, '')]; if (!o) return; [+o.W, +o.H].forEach(v => { if (((v >= 44 && v <= 62) || (v >= 88 && v <= 100)) && v > s) s = v; }); }); return s || null; }   /* 88–100: sâu XF93 catalogue NCC (D1543 = 98 · D1541 / D1942A = 93,4 – phiên Việt Pháp gửi 21/12/2026) */
  function ktCumChung(nn) { const a = +nn.w || 0, b = +nn.h || 0, ds = (nn.ma || []).map(m => String(m[0]).toUpperCase()), k = ds.slice().sort().join('/');
    if (!k) return { w: Math.round(a), h: Math.round(b) };
    let o = KT_CUM.get(k); if (!o) { const sc = sauCatalogue(ds), aSau = sc ? Math.abs(a - sc) <= Math.abs(b - sc) : a <= b; o = { sau: sc && Math.abs((aSau ? a : b) - sc) <= 3 ? sc : Math.round(aSau ? a : b), mat: Math.round(aSau ? b : a) }; KT_CUM.set(k, o); }
    const aSau = Math.abs(a - o.sau) <= Math.abs(b - o.sau); return aSau ? { w: o.sau, h: o.mat } : { w: o.mat, h: o.sau }; }  function veNut(N, g) {
    const { X, Y, w, h, fs, W, H } = g, fn = g.nutFn, mau = '#A9474F', sau = it => { const a = +it.W || 50, b = +it.H || 50, laDay = v => v >= 44 && v <= 62;
      return laDay(a) && !laDay(b) ? 'W' : laDay(b) && !laDay(a) ? 'H' : a <= b ? 'W' : 'H'; };   // chiều nào là chiều sâu hệ
    let s = '', them = { w: 0, h: 0 };
    const MAUN = { alu: 'stroke="#111" stroke-width="0.35" fill="none"', kinh: 'stroke="#2E6DB4" stroke-width="0.4" fill="none"', gio: 'stroke="#7A7C83" stroke-width="0.25" fill="none"', pk: 'stroke="#2E7D32" stroke-width="0.3" fill="none"', tuong: 'stroke="#A0826D" stroke-width="0.3" fill="none" stroke-dasharray="3 2"' };
    const dimNho = (x1, y1, x2, y2, v) => { const c = '#A9474F', z = fs * 0.62, tv = String(Math.round(v * 10) / 10).replace('.', ',');
      if (x2 != null) return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${c}" stroke-width="0.4"/><line x1="${x1.toFixed(1)}" y1="${(y1 - 2).toFixed(1)}" x2="${x1.toFixed(1)}" y2="${(y1 + 2).toFixed(1)}" stroke="${c}" stroke-width="0.5"/><line x1="${x2.toFixed(1)}" y1="${(y1 - 2).toFixed(1)}" x2="${x2.toFixed(1)}" y2="${(y1 + 2).toFixed(1)}" stroke="${c}" stroke-width="0.5"/><text x="${((x1 + x2) / 2).toFixed(1)}" y="${(y1 - 1.2).toFixed(1)}" font-size="${z.toFixed(1)}" text-anchor="middle" fill="${c}">${tv}</text>`;
      const cy = (y1 + y2) / 2; return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="0.4"/><line x1="${(x1 - 2).toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x1 + 2).toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${c}" stroke-width="0.5"/><line x1="${(x1 - 2).toFixed(1)}" y1="${y2.toFixed(1)}" x2="${(x1 + 2).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="0.5"/><text x="${(x1 - 1.2).toFixed(1)}" y="${cy.toFixed(1)}" font-size="${z.toFixed(1)}" text-anchor="middle" fill="${c}" transform="rotate(-90 ${(x1 - 1.2).toFixed(1)} ${cy.toFixed(1)})">${tv}</text>`; };
    /* KÍCH THƯỚC CỤM MẶT CẮT THỐNG NHẤT (anh nhắc 21/12/2026: "cùng 1 cụm mặt cắt mà 2 kích thước khác nhau là chưa khoa học"): mỗi nút NCC vẽ từ nét đo riêng nên
       bbox lệch vài phần mm (mép trái 103 · mép phải 102,8 · cao 55,2 / 54,8). Cùng bộ mã (C3318 + C3202 + C3295…) = CÙNG 1 kích thước: làm tròn mm, lấy theo nút gặp đầu tiên
       cho mọi nút cùng bộ mã ở cả 1-1 và 2-2 (nút xoay 90° vẫn khớp: so cạnh nhỏ ↔ nhỏ, lớn ↔ lớn). */
    const ktCum = nn => ktCumChung(nn);    const MG = 24;   // lề quanh nút NCC (mm): thấy thêm kính / thanh kế bên cho dễ nhìn tổng quan
    let idNCC = 0; const veNCC = (nn, x, y, sc, ds) => { const cid = 'ncc' + (++idNCC) + Math.random().toString(36).slice(2, 6); return `<g data-ncc="1" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${sc.toFixed(4)})"><clipPath id="${cid}"><rect x="${-MG}" y="${-MG}" width="${(nn.w + 2 * MG).toFixed(1)}" height="${(nn.h + 2 * MG).toFixed(1)}"/></clipPath><g clip-path="url(#${cid})">` + nn.p.map(([l, d]) => `<path d="${d}" ${MAUN[l] || MAUN.gio} vector-effect="non-scaling-stroke"/>`).join('') + '</g></g>' + nhanNCC(nn, x, y, sc, ds); };
    // mã nhôm trên mặt cắt nút: điểm = đỉnh mũi tên nhãn NCC; mã theo biến thể bộ đang dùng (C3303 → C3303S…)
    const nhanNCC = (nn, x, y, sc, ds) => (nn.ma || []).map(([ma, px, py]) => { const it = (ds || []).find(o => String(o.ma).toUpperCase().startsWith(ma)), t = it ? it.ma : ma, X = x + px * sc, Y = y + py * sc;
      return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="1.1" fill="#A9474F"/><text data-mm="${px},${py}" data-o="${x.toFixed(2)},${y.toFixed(2)}" x="${(X + 2).toFixed(1)}" y="${(Y - 1.5).toFixed(1)}" font-size="${(fs * 0.56).toFixed(1)}" font-weight="700" fill="#1E1E20" stroke="#fff" stroke-width="2.2" paint-order="stroke">${esc(t)}</text>`; }).join('');
    const nhanCat = (x, y, so) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(fs * 0.75).toFixed(1)}" fill="#fff" stroke="${mau}" stroke-width="0.9"/><text x="${x.toFixed(1)}" y="${(y + fs * 0.35).toFixed(1)}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${mau}">${so}</text>`;
    // ---- đường cắt trên hình
    const y2 = Y(N.y2), x1 = X(N.x1);
    /* ký hiệu đường cắt đặt NGOÀI CÙNG, vượt các hàng dim – không đè số kích thước khi in (anh nhắc 19/12/2026) */
    const xTrC = Math.min(X(0), X(W)) - fs * 1.2 > fs * 6 ? Math.min(X(0), X(W)) - fs * 2 : fs * 0.78, yTrC = fs * 0.8, yDuoiC = (g.yDay || Y(H) + fs * 2.8) - fs * 0.6;
    s += `<line x1="${(xTrC + fs * 0.75).toFixed(1)}" y1="${y2.toFixed(1)}" x2="${(Math.max(X(0), X(W)) + fs * 1.2).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${mau}" stroke-width="0.9" stroke-dasharray="10 3 2 3"/>` + nhanCat(xTrC, y2, 2) + nhanCat(Math.max(X(0), X(W)) + fs * 2, y2, 2);   /* nhìn ngoài X lật: mép phải = max (đường 2-2 phải kéo hết bề ngang – anh khoanh 21/12/2026) */
    s += `<line x1="${x1.toFixed(1)}" y1="${(yTrC + fs * 0.75).toFixed(1)}" x2="${x1.toFixed(1)}" y2="${(yDuoiC - fs * 0.75).toFixed(1)}" stroke="${mau}" stroke-width="0.9" stroke-dasharray="10 3 2 3" opacity="0.85"/>` + nhanCat(x1, yTrC, 1) + nhanCat(x1, yDuoiC, 1);
    // ---- hàng nút 2-2 (dưới hình): thanh xếp ngang (mặt), chiều sâu theo phương đứng
    // GỘP NÚT GIỐNG NHAU (anh yêu cầu 19/12/2026 – cửa to in vướng): ≥ 4 nút thì chỉ trình các mặt cắt KHÁC nhau, ký hiệu A-A, B-B, C-C;
    //  nút đối xứng gương (mép trái / phải, khe 1-2 / 3-4) cùng mã + cùng bề rộng = 1 mặt cắt; n.nhom tách riêng (vd khe cánh khoá). Trên mặt đứng ghi chữ tại từng vị trí cắt.
    const tatCa2 = N.cat2 || [], khoaNut = n => (n.them || []).map(t => '+' + t.ma + 'x' + t.n).join('') + khoaNut0(n), khoaNut0 = n => n.ncc ? (n.nhom || '') + '|' + (n.ncc.ma || []).map(m => m[0]).sort().join('/') + '|' + Math.round(n.ncc.w) + '|' + Math.round(n.ncc.h) : (n.nhom || '') + '|' + (n.ds || []).map(it => it.ma).slice().sort().join('/');
    if (tatCa2.length) { tatCa2[0].benThem = 'L'; tatCa2[tatCa2.length - 1].benThem = tatCa2.length > 1 ? 'R' : 'L'; }   /* THANH THÊM CẠNH KHUNG (js/them-canh.js): vẽ phía ngoài nút biên */
    const gop = tatCa2.length >= 4, nhomK = new Map(); if (gop) tatCa2.forEach(n => { const k = khoaNut(n); if (!nhomK.has(k)) nhomK.set(k, { chu: String.fromCharCode(65 + nhomK.size), ds: [] }); nhomK.get(k).ds.push(n); });
    const chuCua = n => gop ? nhomK.get(khoaNut(n)).chu : '';
    const laGuong = n => !!(n.lat || n.guong);   /* vị trí lật gương của mặt cắt đã trình (mép phải, khe sau cánh khoá) → ghi X-MIRROR (anh chốt 19/12/2026) */
    if (gop) tatCa2.forEach(n => { const xx = X(n.x), c = chuCua(n) + (laGuong(n) && nhomK.get(khoaNut(n)).ds.some(m => !laGuong(m)) ? '-MIRROR' : ''), z = fs * 0.85, bw0 = z * (c.length > 1 ? c.length * 0.62 + 0.6 : 1.5); s += `<g pointer-events="none"><rect x="${(xx - bw0 / 2).toFixed(1)}" y="${(y2 - z * 2.35).toFixed(1)}" width="${bw0.toFixed(1)}" height="${(z * 1.35).toFixed(1)}" rx="2" fill="#fff" stroke="${mau}" stroke-width="0.8"/><text x="${xx.toFixed(1)}" y="${(y2 - z * 1.3).toFixed(1)}" font-size="${z.toFixed(1)}" font-weight="700" text-anchor="middle" fill="${mau}">${c}</text><line x1="${xx.toFixed(1)}" y1="${(y2 - z).toFixed(1)}" x2="${xx.toFixed(1)}" y2="${(y2 + 3).toFixed(1)}" stroke="${mau}" stroke-width="0.8"/></g>`; });
    const ds2 = gop ? [...nhomK.values()].map(g => Object.assign({}, g.ds[0], { ten: g.chu + '-' + g.chu + ' · ' + g.ds.map(n => n.ten.replace(/ \(mã đổi.*$/, '') + (laGuong(n) && g.ds.some(m => !laGuong(m)) ? ' (mirror)' : '')).filter((t, i, a) => a.indexOf(t) === i).join(' / ') })) : tatCa2, MCk = it => ((root.ADP_NCC_MC || {}).vp || {})[String(it.ma || '').toUpperCase().replace(/\*$/, '')] || {}, WH = it => ({ W: +it.W || +MCk(it).W || 50, H: +it.H || +MCk(it).H || 55 }), faceL = it => { const o = WH(it); return sau(o) === 'W' ? o.H : o.W; }, dayL = it => { const o = WH(it); return sau(o) === 'W' ? o.W : o.H; }, gap = 3;   /* ô thiếu W/H (ds chỉ có mã) → lấy catalogue NCC, không ra NaN (hình nút bay lên góc trên trái – anh khoanh 19/12/2026) */
    const exMM = n => (n.them || []).reduce((a, t) => a + (faceL(t) + gap) * t.n, 0), rongMM0 = n => n.ncc ? n.ncc.w + 2 * MG : n.ds.reduce((a, it) => a + faceL(it), 0) + gap * (n.ds.length - 1), rongMM = n => rongMM0(n) + exMM(n), sumMM = ds2.reduce((a, n) => a + rongMM(n), 0);
    const trai0 = Math.min(X(0), X(W)) - fs * 5.5,   /* nhìn ngoài X lật: mép trái = min (lỗi: hàng 2-2 dồn góc phải + thu nhỏ – anh khoanh CF93_6 21/12/2026) */ avail = gop ? Math.max(260, g.xPhai - trai0 - fs * 0.6) : Math.max(w * (N.nguon ? 1.9 : 1.15), N.nguon ? 520 : 300),   /* gộp: hàng 2-2 gọn trong bề rộng bản vẽ (từ dim trái tới hết mặt đứng) – anh nhắc 19/12/2026 */ khe = fs * 1.6, sc = Math.min(N.nguon ? 1.5 : 0.75, (avail - khe * (ds2.length - 1)) / Math.max(1, sumMM)), dMax = Math.max(62, ...ds2.map(n => n.ncc ? n.ncc.h : 0)) * sc;   /* chiều sâu ô theo nút thật (XF93 sâu 98) – không tràn khung khi in */
    /* NHÃN TÊN XUỐNG DÒNG theo bề rộng ô (anh: trình bày chỉn chu – nhãn đè nhau 21/12/2026): tách ' · ' rồi ' / ', co chữ ≥ 0,5 fs cho vừa ô */
    const dongTen = (t, bw) => { const p = String(t || '').split(' · '), L0 = p.length > 1 ? [p[0], p.slice(1).join(' · ')] : [String(t || '')], L = []; L0.forEach(l => { if (l.length * fs * 0.75 * 0.55 > bw && l.includes(' / ')) l.split(' / ').forEach((x, i, a) => L.push(i < a.length - 1 ? x + ' /' : x)); else L.push(l); });
      const fz = Math.max(fs * 0.5, Math.min(fs * 0.75, ...L.map(l => (bw + 4) / Math.max(1, l.length * 0.55)))); return { L, fz }; };
    const tenDs = ds2.map(n => dongTen(n.ten, rongMM(n) * sc + 6)), themTen0 = Math.max(0, ...tenDs.map(o => o.L.length * o.fz * 1.15 - fs * 0.75));
    /* dòng mã dưới ô (khi nút không có nhãn mã trên hình) cũng xuống dòng trong ô – không tràn sang ô bên */
    const maDs = ds2.map(n => { if (n.ncc && (n.ncc.ma || []).length) return (n.them || []).length ? ['+ ' + n.them.map(t => t.ma + (t.n > 1 ? ' ×' + t.n : '')).join(' · ') + ' (thêm)'] : []; const bw = rongMM(n) * sc + 6, cap = Math.max(8, Math.floor(bw / (fs * 0.62 * 0.55))), L = []; let cur = ''; n.ds.map(it => it.ma).forEach(m => { const t = cur ? cur + ' · ' + m : m; if (t.length > cap && cur) { L.push(cur); cur = m; } else cur = t; }); if (cur) L.push(cur); return L.concat((n.them || []).length ? ['+ ' + n.them.map(t => t.ma + (t.n > 1 ? ' ×' + t.n : '')).join(' · ') + ' (thêm)'] : []); }),
      themMa = Math.max(0, ...maDs.map(L => (L.length - 1) * fs * 0.72)), themTen = themTen0 + themMa;
    const yRow = g.yDay + fs * 2.6, bh = dMax + fs * (N.nguon ? 4.3 : 3.4) + themTen; let xc = X(W / 2) - (sumMM * sc + khe * (ds2.length - 1)) / 2;
    // không chồng cột 1-1 bên phải (anh nhắc 19/12/2026): hàng 2-2 dời sang trái cho mép phải cách cột 1-1 một khe
    if ((N.cat1 || []).length) xc = Math.min(xc, g.xPhai + fs * 1.4 - fs * 1.2 - (sumMM * sc + khe * (ds2.length - 1))); if (gop) xc = Math.max(xc, trai0); const xc0 = xc;
    /* dòng Nguồn xuống dòng trong bề rộng hàng 2-2 (không tràn khổ giấy) */
    const rw2 = Math.max(260, sumMM * sc + khe * (ds2.length - 1)), nguonL = []; if (N.nguon) { const cap = Math.max(30, Math.floor(rw2 / (fs * 0.62 * 0.52))); let cur = 'Nguồn:'; String(N.nguon).split(' ').forEach(wd => { if ((cur + ' ' + wd).length > cap) { nguonL.push(cur); cur = wd; } else cur += ' ' + wd; }); nguonL.push(cur); }
    if (ds2.length) { s += `<text x="${Math.max(fs, xc).toFixed(1)}" y="${(yRow - fs * 0.6).toFixed(1)}" font-size="${fs * 0.9}" font-weight="700" fill="${mau}" letter-spacing="1">MẶT CẮT 2-2 · ${N.nguon ? 'NÚT NCC CHUẨN' : 'nút theo chiều rộng (sơ đồ, chưa ghép khít)'}${gop ? ' · ' + ds2.length + ' mặt cắt khác nhau / ' + tatCa2.length + ' vị trí (chữ trên đường cắt 2-2)' : ''}</text>` + (N.nguon ? `<text x="${Math.max(fs, xc).toFixed(1)}" y="${(yRow + bh + fs * 1.2).toFixed(1)}" font-size="${(fs * 0.62).toFixed(1)}" fill="#6B6C72">${nguonL.map((l, i) => `<tspan x="${Math.max(fs, xc).toFixed(1)}" dy="${i ? (fs * 0.78).toFixed(1) : 0}">${esc(l)}</tspan>`).join("")}</text>` : '');
      ds2.forEach((n, iN) => { const bw = rongMM(n) * sc, bx = xc, cx = bx + bw / 2, exW = exMM(n) * sc, exL = n.benThem === 'L', bn = bx + (exL ? exW : 0); let xx = bn; const TN = tenDs[iN];
        if (exW) { let xe = exL ? bx : bx + bw - exW; (exL ? n.them.slice().reverse() : n.them).forEach(t => { for (let q = 0; q < t.n; q++) { const ff = faceL(t) * sc, dd = dayL(t) * sc, ye = yRow + fs * 0.6 + (dMax - dd) / 2; if (!exL) xe += gap * sc;
          s += fn(t.ma, xe, ye, sc, sau(t) === 'W', false) + `<rect x="${(xe - 0.8).toFixed(1)}" y="${(ye - 0.8).toFixed(1)}" width="${(ff + 1.6).toFixed(1)}" height="${(dd + 1.6).toFixed(1)}" fill="none" stroke="#0B7A6E" stroke-width="0.6" stroke-dasharray="2 1.5"/>`; xe += ff + (exL ? gap * sc : 0); } }); }
        s += (gop ? '' : `<polyline points="${X(n.x).toFixed(1)},${(y2 + 2).toFixed(1)} ${X(n.x).toFixed(1)},${(g.yDay - fs * 0.2).toFixed(1)} ${cx.toFixed(1)},${(yRow + fs * 0.2).toFixed(1)}" fill="none" stroke="${mau}" stroke-width="0.4" stroke-dasharray="2 2"/>`)
          + `<rect x="${(bx - 3).toFixed(1)}" y="${(yRow + fs * 0.3).toFixed(1)}" width="${(bw + 6).toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="#fff" stroke="${mau}" stroke-width="0.5"/>`;
        if (n.ncc) { const ny = yRow + fs * 0.6 + (dMax - n.ncc.h * sc) / 2, nx = bn + MG * sc; const kk = ktCum(n.ncc); s += veNCC(n.ncc, nx, ny, sc, n.ds) + dimNho(nx, ny + n.ncc.h * sc + fs * 0.35, nx + n.ncc.w * sc, null, kk.w) + dimNho(nx - fs * 0.25, ny, null, ny + n.ncc.h * sc, kk.h); }
        else n.ds.forEach(it => { const f = faceL(it) * sc, dd = dayL(it) * sc; s += fn(it.ma, xx, yRow + fs * 0.6 + (dMax - dd) / 2, sc, sau(it) === 'W', n.lat); xx += f + gap * sc; });
        if (n.gl && !n.ncc) { const gy = yRow + fs * 0.6 + dMax / 2; s += `<line x1="${(n.lat ? bx - 2 : bx + bw - 2).toFixed(1)}" y1="${gy.toFixed(1)}" x2="${(n.lat ? bx - 10 : bx + bw + 10).toFixed(1)}" y2="${gy.toFixed(1)}" stroke="#7FB3D6" stroke-width="2.2"/>`; }
        s += `<text x="${cx.toFixed(1)}" y="${(yRow + fs * 1.6 + dMax).toFixed(1)}" font-size="${TN.fz.toFixed(1)}" text-anchor="middle" font-weight="700" fill="#1E1E20">${TN.L.map((l, i) => `<tspan x="${cx.toFixed(1)}" dy="${i ? (TN.fz * 1.15).toFixed(1) : 0}">${esc(l)}</tspan>`).join("")}</text>`
          + `<text x="${cx.toFixed(1)}" y="${(yRow + fs * 2.5 + dMax + themTen0).toFixed(1)}" font-size="${(fs * 0.62).toFixed(1)}" text-anchor="middle" fill="#5A5C63">${maDs[iN].map((l, i) => `<tspan x="${cx.toFixed(1)}" dy="${i ? (fs * 0.72).toFixed(1) : 0}">${esc(l)}</tspan>`).join("")}</text>`
          + (n.ncc ? `<text x="${cx.toFixed(1)}" y="${(yRow + fs * 3.4 + dMax + themTen).toFixed(1)}" font-size="${fs * 0.62}" text-anchor="middle" fill="#A9474F">1:1 mm · DXF 1:1</text>` : '');
        xc += bw + khe; });
      them.h = bh + fs * (N.nguon ? 4.3 : 3.4) + Math.max(0, nguonL.length - 1) * fs * 0.78; them.x0 = Math.min(0, xc0 - fs); them.x1 = xc; }
    // ---- cột nút 1-1 (bên phải): thanh xếp dọc (mặt), chiều sâu theo phương ngang
    const ds1 = N.cat1 || [], xCol = g.xPhai + fs * 1.4, hRaw = ds1.map(n => (n.ncc ? n.ncc.h + 2 * MG : n.ds.reduce((a, it) => a + faceL(it), 0) + gap * (n.ds.length - 1)) + exMM(n));
    if (ds1.length) { ds1[0].benThem = 'T'; ds1[ds1.length - 1].benThem = ds1.length > 1 ? 'B' : 'T'; }
    /* CỘT 1-1 KHÔNG TRÀN DƯỚI MẶT ĐỨNG (anh báo S5#T2 19/12/2026): tổng chiều cao các ô > chiều cao mặt đứng thì thu tỉ lệ nút; xếp 2 lượt – đẩy xuống rồi đẩy lên, ô cuối không vượt chân mặt đứng */
    let sc1 = Math.min(N.nguon ? 1.5 : 0.75, sc);   /* 1-1 CÙNG tỉ lệ px/mm với 2-2 (anh 21/12/2026: đúng tỷ lệ – trước ×1,1) */ { const nn = ds1.length, avail = Y(H) - Y(0) + fs * 2, coDinh = nn * fs * 2.6 + (nn - 1) * fs, sumH = hRaw.reduce((a, b) => a + b, 0);
      if (nn && sumH * sc1 + coDinh > avail) sc1 = Math.max(sc1 * 0.35, (avail - coDinh) / sumH); }
    const dMax1 = Math.max(62, ...ds1.map(n => n.ncc ? n.ncc.w : 0)) * sc1;
    const bhA = hRaw.map(h0 => h0 * sc1 + fs * 2.6), byA = ds1.map((n, i) => i === 0 ? Y(0) - fs : i === ds1.length - 1 ? Y(n.y) - bhA[i] + fs : Y(n.y) - bhA[i] / 2);
    for (let i = 1; i < byA.length; i++) byA[i] = Math.max(byA[i], byA[i - 1] + bhA[i - 1] + fs);
    { let lim = Y(H) + fs; for (let i = byA.length - 1; i >= 0; i--) { if (byA[i] + bhA[i] > lim) byA[i] = lim - bhA[i]; lim = byA[i] - fs; } if (byA.length) byA[0] = Math.max(byA[0], Y(0) - fs * 1.2); }
    if (ds1.length) { s += `<text x="${xCol.toFixed(1)}" y="${(Y(0) - fs * 1.6).toFixed(1)}" font-size="${fs * 0.9}" font-weight="700" fill="${mau}" letter-spacing="1">MẶT CẮT 1-1${N.nguon ? ' · NÚT NCC' : ''}</text>`;
      let yLast = Y(0) - fs; ds1.forEach((n, i) => { const hh = hRaw[i] * sc1, bhh = bhA[i];
        let by = byA[i]; yLast = by + bhh + fs;
        let yy = by + fs * 0.3; const exH = exMM(n) * sc1, veEx = y0 => { let ye = y0; n.them.forEach(t => { for (let q = 0; q < t.n; q++) { const ff = faceL(t) * sc1, dd = dayL(t) * sc1, xe = xCol + (dMax1 - dd) / 2;
          s += fn(t.ma, xe, ye, sc1, sau(t) !== 'W', false, true) + `<rect x="${(xe - 0.8).toFixed(1)}" y="${(ye - 0.8).toFixed(1)}" width="${(dd + 1.6).toFixed(1)}" height="${(ff + 1.6).toFixed(1)}" fill="none" stroke="#0B7A6E" stroke-width="0.6" stroke-dasharray="2 1.5"/>`; ye += ff + gap * sc1; } }); };
        if (exH && n.benThem === 'T') { veEx(yy); yy += exH; }
        /* đường nối VUÔNG GÓC (anh: không để nét đứt xiên 19/12/2026): ngang theo cạnh khung → gấp đứng sát mép bản vẽ → ngang vào ô */
        const yc0 = Y(n.y), yc1 = Math.min(Math.max(yc0, by + fs * 0.8), by + bhh - fs * 0.8), xg = (g.xPhai + xCol) / 2 - fs * 0.3;
        s += `<polyline points="${(x1 + 2).toFixed(1)},${yc0.toFixed(1)} ${xg.toFixed(1)},${yc0.toFixed(1)} ${xg.toFixed(1)},${yc1.toFixed(1)} ${(xCol - 3).toFixed(1)},${yc1.toFixed(1)}" fill="none" stroke="${mau}" stroke-width="0.4" stroke-dasharray="2 2"/>`
          + `<rect x="${(xCol - 3).toFixed(1)}" y="${by.toFixed(1)}" width="${(dMax1 + 6 + fs * 7).toFixed(1)}" height="${bhh.toFixed(1)}" rx="4" fill="#fff" stroke="${mau}" stroke-width="0.5"/>`;
        /* DIM nút 1-1 như nút 2-2 (anh nhắc 2 lần 19/12/2026): chiều sâu w ở dưới, chiều cao h bên phải */
        if (n.ncc) { const nx = xCol + (dMax1 - n.ncc.w * sc1) / 2, ny = yy + MG * sc1; const kk = ktCum(n.ncc); s += veNCC(n.ncc, nx, ny, sc1, n.ds) + dimNho(nx, ny + n.ncc.h * sc1 + fs * 0.35, nx + n.ncc.w * sc1, null, kk.w) + dimNho(nx + n.ncc.w * sc1 + fs * 0.6, ny, null, ny + n.ncc.h * sc1, kk.h); }
        else n.ds.forEach(it => { const f = faceL(it) * sc1, dd = dayL(it) * sc1; s += fn(it.ma, xCol + (dMax1 - dd) / 2, yy, sc1, sau(it) !== 'W', n.lat, true); yy += f + gap * sc1; });
        if (exH && n.benThem !== 'T') veEx(n.ncc ? yy + (n.ncc.h + 2 * MG) * sc1 : yy + gap * sc1);
        s += `<text x="${(xCol + dMax1 + fs * 0.6).toFixed(1)}" y="${(by + fs * 1.1).toFixed(1)}" font-size="${fs * 0.75}" font-weight="700" fill="#1E1E20">${esc(n.ten)}</text>`
          + (n.ncc && (n.ncc.ma || []).length ? [] : n.ds).concat((n.them || []).map(t => ({ ma: '+ ' + t.ma + (t.n > 1 ? ' ×' + t.n : '') + ' (thêm)' }))).map((it, j) => `<text x="${(xCol + dMax1 + fs * 0.6).toFixed(1)}" y="${(by + fs * (2 + j * 0.9)).toFixed(1)}" font-size="${fs * 0.68}" fill="#5A5C63">${esc(it.ma)}</text>`).join(''); });
      them.w = dMax1 + fs * 9.5; them.yMax = yLast; }
    return { s, them }; }

  function bo(d, r, opt) {
    opt = opt || {}; const L = dsO(d, r), W = L.W, H = L.H;
    const maxw = opt.w || 320, maxh = opt.h || 250, k = Math.min(maxw / W, maxh / H), fs = opt.fs || 10;
    const xs = [...new Set(L.o.flatMap(o => [o.x, o.x + o.w]).map(v => Math.round(v)))].sort((a, b) => a - b);
    const ys = [...new Set(L.o.flatMap(o => [o.y, o.y + o.h]).map(v => Math.round(v)))].sort((a, b) => a - b);
    const chuoiX = xs.length > 2, chuoiY = ys.length > 2;
    const NH = opt.nhan || null, chuW = t => String(t).length * fs * 0.43, nhT = n => n.ma + '  ' + n.viet + ' · ' + so(n.len) + (n.n > 1 ? ' ×' + n.n : ''),
      TSm = NH && opt.mcFn ? fs * 3.2 : 0, wL = NH ? Math.max(0, ...NH.filter(n => n.ben === 'L').map(n => chuW(nhT(n)))) + fs * 2.4 + TSm : 0, wR = NH ? Math.max(0, ...NH.filter(n => n.ben !== 'L').map(n => chuW(nhT(n)))) + fs * 2.4 + TSm : 0;
    const mL = fs * 3.2 + wL, mT = fs * 3, mR = (chuoiY ? fs * 3.2 : fs * 1.2) + wR; let mB = chuoiX ? fs * 3 : fs * 1.2;
    const X = v => mL + v * k, Y = v => mT + v * k, w = W * k, h = H * k, f = opt.opera ? Math.max(2.5, Math.min(16, 45 * k)) : Math.max(2.5, Math.min(7, 45 * k));
    let s = '';
    const R = (x, y, ww, hh, at) => `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0.5, ww).toFixed(2)}" height="${Math.max(0.5, hh).toFixed(2)}" ${at}/>`;
    const Lg = (x1, y1, x2, y2, at) => `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" ${at}/>`;
    const T = (x, y, t, at) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" ${at || ''}>${esc(t)}</text>`;
    // kính + vạch phản quang
    const kinh = (x, y, ww, hh) => { let t = R(x, y, ww, hh, `fill="${MAU.kinh}" stroke="${MAU.mong}" stroke-width="0.5"`);
      const a = Math.min(ww, hh) * 0.16; if (a > 5) { const cx = x + ww - a * 1.9, cy = y + a * 0.7;
        t += Lg(cx, cy + a, cx + a, cy, `stroke="${MAU.phan}" stroke-width="0.8"`) + Lg(cx + a * 0.45, cy + a, cx + a * 1.45, cy, `stroke="${MAU.phan}" stroke-width="0.8"`); }
      return t; };
    // khung bao
    s += R(X(0), Y(0), w, h, `fill="${MAU.doi}" stroke="${MAU.net}" stroke-width="1.6"`);
    L.noi.forEach(j => { s += R(X(j.x), Y(j.y), j.w * k, j.h * k, `fill="${MAU.doi}" stroke="${MAU.net}" stroke-width="0.6"`); });
    const GEO = [];
    L.o.forEach(o => {
      const x = X(o.x), y = Y(o.y), ww = o.w * k, hh = o.h * k, fi = L.o.length > 1 ? f * 0.7 : f;
      const ix = x + fi, iy = y + fi, iw = ww - 2 * fi, ih = hh - 2 * fi; GEO.push({ o, x, y, ww, hh, fi, ix, iy, iw, ih });
      s += R(ix, iy, iw, ih, `fill="#fff" stroke="${MAU.net}" stroke-width="0.8"`);
      if (o.loai === 'F') { s += kinh(ix + 1, iy + 1, iw - 2, ih - 2);
        if (iw > fs * 2.5 && ih > fs * 1.6) s += T(ix + iw / 2, iy + ih / 2 + fs * 0.35, 'FIX', `text-anchor="middle" font-size="${fs * 0.9}" fill="${MAU.nhat}" letter-spacing="1"`);
      } else if (o.loai === 'SL') {
        const pw = iw / o.nc + f * 0.4;
        for (let i = 0; i < o.nc; i++) { const px = ix + i * (iw - pw) / Math.max(1, o.nc - 1), sf = f * 0.8;
          s += R(px, iy, pw, ih, `fill="#fff" stroke="${MAU.net}" stroke-width="1"`) + kinh(px + sf, iy + sf, pw - 2 * sf, ih - 2 * sf);
          const ay = iy + ih / 2, ax = px + pw / 2, dl = Math.min(pw * 0.28, fs * 2.4), hu = i % 2 === 0 ? 1 : -1;
          s += Lg(ax - dl * hu, ay, ax + dl * hu, ay, `stroke="${MAU.mo}" stroke-width="1"`) + `<path d="M${ax + dl * hu - 4 * hu} ${ay - 3} L${ax + dl * hu} ${ay} L${ax + dl * hu - 4 * hu} ${ay + 3}" fill="none" stroke="${MAU.mo}" stroke-width="1"/>`; }
      } else {
        const cw = iw / o.nc, ra = o.mo !== 'VAO', net = `stroke="${ra ? MAU.mo : MAU.vao}" stroke-width="0.9" fill="none"${ra ? '' : ' stroke-dasharray="4 3"'}`;
        for (let i = 0; i < o.nc; i++) { const cx = ix + i * cw, sf = f * 0.75;
          s += R(cx + 0.6, iy + 0.6, cw - 1.2, ih - 1.2, `fill="#fff" stroke="${MAU.net}" stroke-width="1.1"`) + kinh(cx + sf, iy + sf, cw - 2 * sf, ih - 2 * sf);
          const a = cx + sf, b = cx + cw - sf, t = iy + sf, dy = iy + ih - sf;
          if (o.loai === 'SQ' && o.sh === '1') s += `<path d="M${a} ${dy} L${(a + b) / 2} ${t} L${b} ${dy}" ${net}/>`;          // hất: bản lề trên
          else { const benTrai = i < o.nc / 2;   // nửa trái bản lề trái, nửa phải bản lề phải (2C: 1|2 · 4C gập: 1-2 | 3-4)                                                        // quay: đỉnh về phía bản lề
            s += benTrai ? `<path d="M${b} ${t} L${a} ${(t + dy) / 2} L${b} ${dy}" ${net}/>` : `<path d="M${a} ${t} L${b} ${(t + dy) / 2} L${a} ${dy}" ${net}/>`; } }
      }
      if (L.o.length > 1 && o.lb && ww > fs * 4 && hh > fs * 3.2) s += T(x + ww / 2, y + fi + fs * 1.15, o.lb, `text-anchor="middle" font-size="${fs * 0.85}" font-weight="700" fill="${MAU.chu}"`);
    });
    if (L.yd) { const yy = Y(H - L.yd); s += Lg(X(0), yy, X(W), yy, `stroke="${MAU.net}" stroke-width="1.6"`); }
    // dim kiến trúc
    const tick = (x, y) => Lg(x - 2.6, y + 2.6, x + 2.6, y - 2.6, `stroke="${MAU.dim}" stroke-width="0.9"`);
    const dimN = (a, b, y, yRef, t) => { s += Lg(X(a), yRef, X(a), y + 2.5, `stroke="${MAU.dim}" stroke-width="0.4"`) + Lg(X(b), yRef, X(b), y + 2.5, `stroke="${MAU.dim}" stroke-width="0.4"`)
      + Lg(X(a) - 2, y, X(b) + 2, y, `stroke="${MAU.dim}" stroke-width="0.6"`) + tick(X(a), y) + tick(X(b), y)
      + T((X(a) + X(b)) / 2, y - fs * 0.3, t, `text-anchor="middle" font-size="${fs}" fill="${MAU.chu}"`); };
    const dimD = (a, b, x, xRef, t) => { const cy = (Y(a) + Y(b)) / 2, tx = x - fs * 0.3;
      s += Lg(xRef, Y(a), x - 2.5 * Math.sign(xRef - x || 1), Y(a), `stroke="${MAU.dim}" stroke-width="0.4"`) + Lg(xRef, Y(b), x - 2.5 * Math.sign(xRef - x || 1), Y(b), `stroke="${MAU.dim}" stroke-width="0.4"`)
        + Lg(x, Y(a) - 2, x, Y(b) + 2, `stroke="${MAU.dim}" stroke-width="0.6"`) + tick(x, Y(a)) + tick(x, Y(b))
        + T(tx, cy, t, `text-anchor="middle" font-size="${fs}" fill="${MAU.chu}" transform="rotate(-90 ${tx.toFixed(2)} ${cy.toFixed(2)})"`); };
    dimN(0, W, mT - fs * 1.4, Y(0) - 1.5, so(d.loai === 'LUOI' ? W : d.w));
    dimD(0, H, mL - fs * 1.4, X(0) - 1.5, so(d.loai === 'LUOI' ? H : d.h));
    if (chuoiX) for (let i = 0; i < xs.length - 1; i++) if ((xs[i + 1] - xs[i]) * k > fs * 1.2) dimN(xs[i], xs[i + 1], Y(H) + fs * 1.9, Y(H) + 1.5, so(xs[i + 1] - xs[i]));
    if (chuoiY) for (let i = 0; i < ys.length - 1; i++) if ((ys[i + 1] - ys[i]) * k > fs * 1.2) dimD(ys[i], ys[i + 1], X(W) + fs * 1.9, X(W) + 1.5, so(ys[i + 1] - ys[i]));
    if (opt.opera) s += veOpera(opt.opera, GEO, L, { X, Y, f, fs, W, H, so });
    if (root.ADPThemCanh) s += root.ADPThemCanh.veMD(d, X, Y, k, fs);   /* thanh thêm cạnh khung */
    if (NH && NH.length) { const ra = {}; s += veNhan(NH, GEO, L, { X, Y, w, h, f, fs, mL, mR, W, H, k, nhT, chuW, so, mcFn: opt.mcFn, ra }); mB += ra.them || 0; }
    let VW = mL + w + mR, VH = mT + h + mB, vx0 = 0;
    if (opt.nut && opt.nutFn) { const nu = veNut(opt.nut, { X, Y, w, h, fs, W, H, nutFn: opt.nutFn, yDay: mT + h + mB, xPhai: mL + w + mR }); s += nu.s; VH += nu.them.h || 0; VW += nu.them.w || 0; if (nu.them.x1) VW = Math.max(VW, nu.them.x1 + fs); if (nu.them.x0 < 0) vx0 = nu.them.x0; if (nu.them.yMax) VH = Math.max(VH, nu.them.yMax + fs); }
    return `<svg viewBox="${vx0.toFixed(1)} 0 ${(VW - vx0).toFixed(1)} ${VH.toFixed(1)}" width="100%" style="max-height:${opt.maxH || 300}px;background:#fff" xmlns="http://www.w3.org/2000/svg" font-family="Calibri,Carlito,Arial,sans-serif">${s}</svg>`;
  }
  root.ADPVe = { bo, veNut };
})(typeof window !== 'undefined' ? window : globalThis);
