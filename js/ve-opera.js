/* HÌNH BỘ CỬA KIỂU WORKSHEET OPERA (anh yêu cầu 19/12/2026: "trình bày y chang OPERA, mức cao hơn, dễ hình dung, chuẩn nhất").
 * Theo sổ tay OPERA (01_CSDL/opera_so_tay_day_du.md mục 2.4.4): Show = Tên + kích thước ngoài (mặc định) · Vị trí (Function) · Công thức (Formula);
 * tuỳ chọn: chiều mở (Show opening), phụ kiện (bản lề, tay nắm), kính (Panes), dim cao tay nắm (Lock dimension), nhìn trong / ngoài (Interior / Exterior view).
 *  - mỗi thanh vẽ ĐÚNG BẢN RỘNG MẶT theo catalogue NCC (cạnh không phải chiều sâu hệ ≈ 55): C3328 66 · C3303 87 · C3304 138 · C3318 / C3209 50 …
 *  - góc cắt theo quy tắc: khung 45° (cửa đi: đứng khung 45° đầu trên, vuông chân), cánh đứng 45° đầu trên / vuông chân, C3304 cắt vuông nằm giữa 2 đứng cánh,
 *    cửa sổ: khung + cánh 45° cả 4 góc;
 *  - vị trí / kích thước cánh lấy từ DÀI CẮT của engine (ngang cánh = rộng cánh, đứng cánh = cao cánh; khe chân cửa đi 8), không tự chế số;
 *  - chữ "SHAL mã - dài" nằm trong thanh (thanh đứng chữ dọc); kính "loại - W×H"; bấm chữ / thanh = đổi mã (data-nmd).
 */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const so = v => { const x = Math.round((Number(v) || 0) * 10) / 10, nguyen = Math.trunc(x), le = Math.round(Math.abs(x - nguyen) * 10); return String(nguyen).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (le ? ',' + le : ''); };   /* giữ 1 số lẻ khi có (777,5) – chuỗi dim cộng đúng tổng (anh nhắc 19/12/2026) */
  const sach = k => String(k || '').toUpperCase().replace(/^SHAL\s*/, '').replace(/\*$/, '');
  const CAT = k => { const v = root.ADP_NCC_CAT && root.ADP_NCC_CAT.vp; return v ? v[sach(k)] : null; };
  // bản rộng mặt nhìn trên mặt đứng = cạnh KHÔNG phải chiều sâu hệ (cạnh gần 55 mm là chiều sâu)
  const mat = (ma, md) => { const c = CAT(ma); if (!c) return md; const a = +c[6], b = +c[7]; if (!(a > 0 && b > 0)) return md; return Math.abs(a - 55) <= Math.abs(b - 55) ? b : a; };
  const tenNCC = ma => { const c = CAT(ma); return c ? c[0] : ma; };
  const MAU = { khung: '#CDD3DA', canh: '#E4E8EC', do: '#B9C1CA', kinh: '#E3F0F8', net: '#1E1E20', chu: '#0B3C7A', doi: '#B45F06', dim: '#2B2D31', mo: '#1F5FAF', vao: '#B45F06', pk: '#5A5C63', cat: '#A9474F' };

  function ve(d, r, opt) {
    opt = opt || {}; const items = opt.thanh || [], show = opt.show || 'ten', flip = !!opt.ngoai, fs = opt.fs || 11;
    // ---- ô (mm, gốc trên trái)
    let W = +d.w || 1200, H = +d.h || 1200, cells = [], noi = [];
    if (d.loai === 'LUOI' && r && r.luoi) { const g = r.luoi; W = g.W; H = g.H;
      cells = g.els.map(e => { const b = e.b || (d.luoi && d.luoi.blocks && d.luoi.blocks[e.lb]) || { loai: 'F' }; return { x: e.X1, y: g.H - e.Y2, w: e.X2 - e.X1, h: e.Y2 - e.Y1, loai: b.loai || 'F', nc: Math.max(1, +b.nc || 1), mo: b.mo || 'RA', sh: String(b.sh || '0'), bl: b.bl || 'T', rc: b.rc || '', lb: e.lb }; });
      noi = (g.noi || []).map(j => ({ x: j.x1, y: g.H - j.y2, w: j.x2 - j.x1, h: j.y2 - j.y1 })); }
    else if (d.loai === 'L93') { const ft = Math.max(0, +d.ft || 0), fd = Math.max(0, +d.fd || 0), nc = Math.max(1, +d.nc || 1), W0 = W, MR = root.ADPHe93MR;   /* hệ 93: fix trên (vòm) / lùa / fix dưới + fix hông; đố chia fix theo js/he93-mo-rong.js (21/12/2026) */
      const rd = +d.fh_rd || 0, rt = d.fh_rt === '' || d.fh_rt == null ? rd : +d.fh_rt || 0, fhW = (d.fh_vt === 'T' || d.fh_vt === 'P') && rd > 0 ? Math.max(rd, rt) : 0, x0 = d.fh_vt === 'P' ? fhW : 0; W = W0 + fhW;   /* hình gốc cửa lùa là nhìn TRONG (latBo lật) → fix hông TRÁI nhìn ngoài nằm bên PHẢI hình gốc */
      const doFix = (lo, hF) => { if (!MR) return {}; const c = MR.chia(d, { W: W0, NC: nc, FT: ft, FD: fd }, lo, []), tc = (c.XS || []).slice(), ys = (c.YS || []).map(y => hF - y).sort((a, b) => a - b);
        const tr = []; for (let i = 0; i <= tc.length; i++) tr.push({ x0: i ? tc[i - 1] : 0, x1: i < tc.length ? tc[i] : W0, ys }); return { tc, tr }; };
      const o = { mo: 'RA', sh: '0', bl: 'T', rc: '' };
      if (ft) cells.push(Object.assign({ x: x0, y: 0, w: W0, h: ft, loai: 'F', nc: 1, vom: +d.vom_f > 0 ? +d.vom_f : 0 }, o, +d.vom_f > 0 ? {} : doFix('T', ft)));
      cells.push(Object.assign({ x: x0, y: ft, w: W0, h: H - ft - fd, loai: 'SL', nc }, o));
      if (fd) cells.push(Object.assign({ x: x0, y: H - fd, w: W0, h: fd, loai: 'F', nc: 1 }, o, doFix('D', fd)));
      if (fhW) cells.push(Object.assign({ x: d.fh_vt === 'T' ? W0 : 0, y: 0, w: fhW, h: H, loai: 'F', nc: 1, fh: { vt: d.fh_vt, rd, rt } }, o)); }
    else cells = [{ x: 0, y: 0, w: W, h: H, loai: d.loai === 'SL5' ? 'SL' : d.loai, nc: Math.max(1, +d.nc || 1), mo: d.mo || 'RA', sh: String(d.sh || '0'), bl: d.bl || 'T', rc: d.rc || '' }];
    // ĐỐ TĨNH CHIA Ô TRONG VÁCH FIX (anh hỏi 19/12/2026 – trước đây mặt đứng vẽ 1 tấm kính to dù BOM có đố C3203 + 4 tấm kính):
    // cs / rs của khối F theo quy ước luoi.js chiaO: '=n' chia đều hoặc 'a;b' khoảng theo TIM đố, ô cuối = phần còn lại; rs nhiều cột cách '|'. Ô đứng tính từ trên xuống.
    const chiaP = (spec, tong) => { spec = String(spec || '').replace(/\s+/g, '').replace(/;+$/, ''); if (!spec) return []; let tv = [];
      if (spec[0] === '=') { const n = Math.floor(+spec.slice(1)); if (!(n > 1)) return []; tv = new Array(n).fill(tong / n); }
      else { let rest = tong; for (const p of spec.split(';')) { const v = parseFloat(p.replace(',', '.')); if (!(v > 0)) return []; tv.push(v); rest -= v; } tv.push(rest); }
      const o = []; let a = 0; for (let i = 0; i < tv.length - 1; i++) { a += tv[i]; o.push(a); } return o; };
    cells.forEach(c => { if (c.loai !== 'F' || !d.luoi) return; const b = (d.luoi.blocks || {})[c.lb] || {}; c.tc = chiaP(b.cs, c.w); const rs = String(b.rs || '').split('|'); c.tr = [];
      for (let i = 0; i <= c.tc.length; i++) { const sp = !b.rs ? '' : rs.length === 1 ? rs[0] : (rs[i] || ''); c.tr.push({ x0: i ? c.tc[i - 1] : 0, x1: i < c.tc.length ? c.tc[i] : c.w, ys: chiaP(sp, c.h) }); } });
    const coDoT = cells.some(c => (c.tc && c.tc.length) || (c.tr && c.tr.some(t => t.ys.length)));
    const lay = (vt, o) => items.find(n => n.vt === vt && n.o === o) || items.find(n => n.vt === vt && !n.o) || (cells.length === 1 ? items.find(n => n.vt === vt) : null);
    // ---- tỉ lệ + lề
    const maxw = opt.w || 640, maxh = opt.h || 620, k = Math.min(maxw / W, maxh / H);
    const ys = [...new Set(cells.flatMap(c => [c.y, c.y + c.h]).map(Math.round))].sort((a, b) => a - b), xs = [...new Set(cells.flatMap(c => [c.x, c.x + c.w]).map(Math.round))].sort((a, b) => a - b);
    /* dim chuỗi theo TIM đố (anh yêu cầu 19/12/2026): ô fix hàng trên có đố đứng → chuỗi tim đố phía TRÊN; cửa đi nhiều cánh hàng dưới → chuỗi tim đố động phía DƯỚI */
    const coTimTren = cells.some(c => c.y < 1 && c.tc && c.tc.length && (ys.length > 2 || xs.length > 2)), coTimDuoi = cells.some(c => c.loai === 'DQ' && c.nc > 1 && c.y + c.h >= H - 1), chuoiDuoi = [];
    const mongN = noi.some(j => j.w > j.h && j.h < 15), mongD = noi.some(j => j.h > j.w && j.w < 15);   // chừa chỗ chú thích thanh nối mảnh
    const mL = fs * (ys.length > 2 || coDoT ? 6.4 : 4), mT = fs * (coTimTren ? 5.4 : 3.4), mR = fs * (mongN ? 10.5 : 2.2), mB = fs * (xs.length > 2 || coDoT ? 4.9 : 2) + (coTimDuoi ? fs * (xs.length > 2 || coDoT ? 1.9 : 2.9) : 0) + (mongD ? fs * 1.8 : 0) + fs * 1.6;   /* +1,6fs: dòng "Nhìn từ…" xuống dưới ký hiệu cắt 1, không bị đè (19/12/2026) */
    const X = v => mL + (flip ? W - v : v) * k, Y = v => mT + v * k, w = W * k, h = H * k;
    let s = '', kinhI = 0; const kinhDs = opt.kinh || [];
    const pts = a => a.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
    const nhan = (n, txt) => n ? ` class="nmd" data-nmd="${esc(n.id)}" style="cursor:pointer"` : '';
    const tieuDe = n => n ? `<title>${esc(n.viet + ' (' + n.op + ') · ' + tenNCC(n.ma) + ' · dài ' + so(n.len) + ' × ' + n.n + (n.ct ? ' · ' + n.ct : '') + ' – bấm để đổi mã')}</title>` : '';
    const chuThanh = n => !n ? '' : show === 'vt' ? n.viet : show === 'ct' ? (n.ct ? String(n.ct).split('||')[0] : n.viet) + ' = ' + so(n.len) : tenNCC(n.ma) + ' - ' + so(n.len);
    // CỠ CHỮ ĐỒNG BỘ (anh nhắc 19/12/2026): mọi thanh khung / cánh / đố cùng 1 cỡ = theo thanh hẹp nhất (≥ 40 mm), tối đa 0,9 fs; thanh quá hẹp mới nhỏ hơn
    const dsBan = items.filter(n => /^(KHUNG|CANH|DO)_/.test(n.vt || '')).map(n => mat(n.ma, 50)).filter(b => b >= 40), fzG = Math.max(6.5, Math.min(fs * 1.1, (dsBan.length ? Math.min(...dsBan) : 50) * k * 0.78));
    /* CHỮ MÃ TRÊN THANH (anh nhắc 21/12/2026 "cỡ chữ to cho dễ nhìn, đồng bộ, tránh đè"): MỌI thanh cùng cỡ fzG – thanh chỉ lộ 1 dải hẹp (khung C3318 sau cánh)
       KHÔNG thu nhỏ nữa: chữ dời sát mép trong để tràn sang cánh (viền trắng), và chọn vị trí dọc thanh không chồng chữ đã đặt (daDat).
       Chỉ thu nhỏ khi chữ dài hơn chính thanh (dai). */
    const nhanSau = [], yeuCau = [], daDat = [], chongNhau = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
    const hopChu = (xx, yy, fz, doc, s) => { const L = String(s).length * fz * 0.55 + 3, hh = fz * 1.5;   /* hộp rộng hơn chữ thật (đo bbox: cao ≈ 1,4 cỡ chữ) */ return doc ? { x1: xx - hh / 2, x2: xx + hh / 2, y1: yy - L / 2, y2: yy + L / 2 } : { x1: xx - L / 2, x2: xx + L / 2, y1: yy - hh / 2, y2: yy + hh / 2 }; };
    const chu = (cx, cy, band, doc, n, txt, dai, viTri) => { let s = txt != null ? txt : chuThanh(n), fz = fzG;
      const vuaCo = t => dai * k * 0.94 / (String(t).length * 0.58 + 0.3);
      if (dai > 0 && vuaCo(s) < fz && /^SHAL\s/.test(s)) s = s.replace(/^SHAL\s+/, '');   // thanh ngắn: bỏ chữ "SHAL" trước, GIỮ cỡ chữ chung
      if (dai > 0) { const vua = vuaCo(s); if (vua < fz) fz = Math.max(4.5, vua); }
      if (!(dai > 0) && band * k * 0.85 < fz) fz = Math.max(3.4, band * k * 0.85);   // chữ phụ không có chiều dài (giữ như cũ)
      const ds = (viTri && viTri.length ? viTri : [[cx, cy]]).map(([a, b]) => [X(a), Y(b)]);
      /* chưa đặt ngay: gom yêu cầu, cuối hình xếp chữ ÍT CHỖ NÉ (thanh ngắn) trước, thanh dài nhiều chỗ né sau (datHetChu) */
      yeuCau.push({ s, fz, doc, n, ds, du: (dai > 0 ? dai * k : 1e4) - String(s).length * fz * 0.6 }); return ''; };
    const datChu = ({ s, fz, doc, n, ds }) => { let [xx, yy] = ds[0], hop = hopChu(xx, yy, fz, doc, s);
      const dt = (p, q) => Math.max(0, Math.min(p.x2, q.x2) - Math.max(p.x1, q.x1)) * Math.max(0, Math.min(p.y2, q.y2) - Math.max(p.y1, q.y1));
      let it = Infinity; for (const [a, b] of ds) { const h = hopChu(a, b, fz, doc, s), c = daDat.reduce((t, o) => t + dt(o, h), 0); if (c < it - 0.01) { it = c; xx = a; yy = b; hop = h; } if (c === 0) break; }   /* không có chỗ trống hẳn → chọn chỗ chồng ÍT NHẤT */
      daDat.push(hop); const col = n && n.doi ? MAU.doi : MAU.chu, at = doc ? ` transform="rotate(-90 ${xx.toFixed(1)} ${yy.toFixed(1)})"` : '';
      nhanSau.push(`<text x="${xx.toFixed(1)}" y="${(yy + fz * 0.35).toFixed(1)}" font-size="${fz.toFixed(1)}" text-anchor="middle" fill="${col}" font-weight="700" stroke="#fff" stroke-width="${(fz * 0.22).toFixed(1)}" paint-order="stroke"${at} pointer-events="none" data-nt="1">${esc(s)}</text>`); };
    const dayF = pref => pref.concat([0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.84, 0.88, 0.92].filter(f => !pref.includes(f)).sort((p, q) => Math.abs(p - pref[0]) - Math.abs(q - pref[0])));   /* vị trí thử dày dọc thanh, gần chỗ ưu tiên trước */
    const datHetChu = () => { yeuCau.slice().sort((a, b) => a.du - b.du).forEach(datChu); yeuCau.length = 0; };   /* chữ vẽ SAU CÙNG (nhanSau) – không bị thanh vẽ sau che */
    // thanh có góc cắt: hộp ngoài (x,y,w,h), cạnh (T/B/L/R), bản rộng t, góc 2 đầu (45 hoặc 90)
    const thanh = (bx, by, bw, bh, ben, t, g1, g2, fill, n, vis) => { const dg = n && (d.doi_goc || {})[n.id], gm = dg && String(dg).match(/(45|90)x(45|90)/); if (gm) { g1 = +gm[1]; g2 = +gm[2]; }
      else if (n && r && r.nhom) { const l = r.nhom.find(x => x.id === n.id), s = String((l && l.gc) || '');   /* góc mặc định ĐỌC TỪ BOM SX (21/12/2026) – hình, BOM, list cắt cùng 1 nguồn */
        if (/1\s*đầu|45\s*x\s*90|90\s*x\s*45/i.test(s)) { if (g1 === g2) { g1 = 45; g2 = 90; } } else if (/45\s*x\s*45|45\D{0,3}2\s*đầu/i.test(s)) { g1 = g2 = 45; } else if (/90\s*x\s*90|vuông/i.test(s)) { g1 = g2 = 90; } }
      const a = g1 === 45 ? t : 0, b = g2 === 45 ? t : 0, v = vis > 0 && vis < t ? vis : t; let p;
      if (ben === 'T') p = [[bx, by], [bx + bw, by], [bx + bw - b, by + t], [bx + a, by + t]];
      else if (ben === 'B') p = [[bx + a, by + bh - t], [bx + bw - b, by + bh - t], [bx + bw, by + bh], [bx, by + bh]];
      else if (ben === 'L') p = [[bx, by], [bx + t, by + a], [bx + t, by + bh - b], [bx, by + bh]];
      else p = [[bx + bw - t, by + a], [bx + bw, by], [bx + bw, by + bh], [bx + bw - t, by + bh - b]];
      const doc = ben === 'L' || ben === 'R', hep = v * k < fzG * 1.1, lech = hep ? fzG / k * 0.6 : v / 2;   // dải lộ hẹp: tâm chữ cách mép ngoài 0,6 cỡ chữ
      const cx = ben === 'L' ? bx + lech : ben === 'R' ? bx + bw - lech : bx + bw / 2, cy = ben === 'T' ? by + lech : ben === 'B' ? by + bh - lech : by + bh * 0.3;
      const fr = doc ? (hep ? [0.72, 0.5, 0.85, 0.3, 0.15] : [0.3, 0.5, 0.7, 0.18, 0.82]) : (hep ? [0.25, 0.75, 0.5, 0.12, 0.88] : [0.5, 0.3, 0.7, 0.18, 0.82]);
      const vt = dayF(fr).map(f => doc ? [cx, by + bh * f] : [bx + bw * f, cy]);
      return `<g${nhan(n)}>${tieuDe(n)}<polygon points="${pts(p)}" fill="${fill}" stroke="${MAU.net}" stroke-width="0.7" stroke-linejoin="round"/>${chu(cx, cy, v, doc, n, null, (doc ? bh : bw) - (doc ? a + b : a + b) * 0.5, vt)}</g>`; };
    const hcn = (x, y, ww, hh, fill, n, doc, at) => `<g${nhan(n)}>${tieuDe(n)}<polygon points="${pts([[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]])}" fill="${fill}" stroke="${MAU.net}" stroke-width="0.7" ${at || ''}/>${n ? chu(x + ww / 2, y + hh / 2, doc ? ww : hh, doc, n, null, doc ? hh : ww, dayF([0.5, 0.3, 0.7, 0.2, 0.8]).map(f => doc ? [x + ww / 2, y + hh * f] : [x + ww * f, y + hh / 2])) : ''}</g>`;
    const kinh = (x, y, ww, hh) => { let t = `<polygon points="${pts([[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]])}" fill="${MAU.kinh}" stroke="#7FA7C2" stroke-width="0.5"/>`;
      const a = Math.min(ww, hh) * 0.14; t += `<polyline points="${pts([[x + ww * 0.62, y + a * 2.2], [x + ww * 0.62 + a, y + a * 1.2]])}" stroke="#9FC2DA" stroke-width="0.8"/><polyline points="${pts([[x + ww * 0.62 + a * 0.5, y + a * 2.2], [x + ww * 0.62 + a * 1.5, y + a * 1.2]])}" stroke="#9FC2DA" stroke-width="0.8"/>`;
      kinhCuoi = null; const kk = chonKinh(ww, hh); t += dimKinh(x, y, ww, hh); if (opt.kinhChu !== false && kk) { const tx = kk, fz = Math.max(3.4, Math.min(fs * 0.95, ww * k / Math.max(10, tx.length) * 1.75)); t += `<text x="${X(x + ww / 2).toFixed(1)}" y="${Y(y + hh * 0.82).toFixed(1)}" font-size="${fz.toFixed(1)}" text-anchor="middle" fill="#2F5F5B" stroke="${MAU.kinh}" stroke-width="${(fz * 0.7).toFixed(1)}" stroke-linejoin="round" paint-order="stroke" data-nt="1"${opt.suaDim ? ' class="kinhsua"  data-kinhsua="1" style="cursor:pointer;text-decoration:underline dotted"><title>Bấm để đổi kính (chủng loại, độ dày) – BOM tự tính lại</title' : ' pointer-events="none"'}>${esc(tx)}</text>`; }
      kinhI++; return t; };
    // bản lề (OPERA: ký hiệu phụ kiện trên cạnh bản lề) + tay nắm
    const banLe = (x, y, hh, soBL, benTrai) => { let t = ''; const ds = soBL === 4 ? [200, hh * 0.38, hh * 0.62, hh - 250] : [200, hh / 2, hh - 250];
      ds.forEach(yy => { t += `<polygon points="${pts([[x - 9, y + yy - 45], [x + 9, y + yy - 45], [x + 9, y + yy + 45], [x - 9, y + yy + 45]])}" fill="#8C939B" stroke="${MAU.net}" stroke-width="0.5"/>`; }); return t; };
    // tay nắm gọn kiểu OPERA (anh nhắc 19/12/2026 "nhìn xấu"): đế mảnh + hoa hồng tròn + cần gạt mảnh bo đầu, màu ghi đậm
    const tayNam = (x, y, benPhai) => { const dx = benPhai ? -1 : 1, sw = Math.max(2.6, 20 * k), c = '#3A3C42';
      return `<g pointer-events="none"><polygon points="${pts([[x - 16, y - 95], [x + 16, y - 95], [x + 16, y + 95], [x - 16, y + 95]])}" fill="#D9DCE0" stroke="#6B6E75" stroke-width="0.5"/>`
        + `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${Math.max(2.6, 19 * k).toFixed(1)}" fill="${c}"/>`
        + `<polyline points="${pts([[x, y], [x + dx * 150, y]])}" stroke="${c}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round"/></g>`; };    // tay nắm cửa sổ hất: nằm NGANG trong thanh cánh dưới (409-B17), đặt 3/4 bề rộng để không che chữ mã giữa thanh
    const tayHat = (x, y) => `<g pointer-events="none"><polygon points="${pts([[x - 55, y - 9], [x + 55, y - 9], [x + 55, y + 9], [x - 55, y + 9]])}" fill="#D9DCE0" stroke="#6B6E75" stroke-width="0.5"/><polyline points="${pts([[x - 42, y], [x + 42, y]])}" stroke="#3A3C42" stroke-width="${Math.max(2, 12 * k).toFixed(1)}" stroke-linecap="round"/></g>`;
    const tamGiac = (a, t, b, dy, benTrai, ra, hat) => { const at = `fill="none" stroke="${ra ? MAU.mo : MAU.vao}" stroke-width="0.7" stroke-dasharray="${ra ? '7 4' : '3 3'}"`;
      return hat ? `<polyline points="${pts([[a, dy], [(a + b) / 2, t], [b, dy]])}" ${at}/>` : benTrai ? `<polyline points="${pts([[b, t], [a, (t + dy) / 2], [b, dy]])}" ${at}/>` : `<polyline points="${pts([[a, t], [b, (t + dy) / 2], [a, dy]])}" ${at}/>`; };
    const dimTay = [], kDung = kinhDs.map(() => false); let kinhCuoi = null;
    // dim KÍCH THƯỚC KÍNH trong ô (số = tấm kính thật theo engine, gồm phần ăn vào nẹp): ngang ở 12 % chiều cao, đứng ở 88 % bề rộng – tránh nét cắt + chữ kính
    const dimKinh = (x, y, ww, hh) => { if (opt.dimKinh === false) return ''; const kk = kinhCuoi; if (!kk || !kk.w) return ''; const c = '#2F5F5B', z = Math.max(3.2, Math.min(fs * 0.85, ww * k / 8));
      const yy = Y(y + hh * 0.12), x1 = X(x) + 3, x2 = X(x + ww) - 3, xx = X(x + ww * 0.88), y1 = Y(y) + 3, y2 = Y(y + hh) - 3, tk = (a, b) => `<line x1="${(a - 2.2).toFixed(1)}" y1="${(b + 2.2).toFixed(1)}" x2="${(a + 2.2).toFixed(1)}" y2="${(b - 2.2).toFixed(1)}" stroke="${c}" stroke-width="0.7"/>`, hl = `stroke="${MAU.kinh}" stroke-width="${(z * 0.6).toFixed(1)}" paint-order="stroke"`;
      return `<g pointer-events="none"><line x1="${x1.toFixed(1)}" y1="${yy.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="${c}" stroke-width="0.45"/>${tk(x1, yy)}${tk(x2, yy)}<text x="${((x1 + x2) / 2).toFixed(1)}" y="${(yy - 1.6).toFixed(1)}" font-size="${z.toFixed(1)}" text-anchor="middle" fill="${c}" ${hl}>${so(kk.w)}</text>`
        + `<line x1="${xx.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${xx.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="0.45"/>${tk(xx, y1)}${tk(xx, y2)}<text x="${(xx - 1.6).toFixed(1)}" y="${(y1 + (y2 - y1) * 0.3).toFixed(1)}" font-size="${z.toFixed(1)}" text-anchor="middle" fill="${c}" ${hl} transform="rotate(-90 ${(xx - 1.6).toFixed(1)} ${(y1 + (y2 - y1) * 0.3).toFixed(1)})">${so(kk.h)}</text></g>`; };
    // kính của engine: chọn tấm có W×H gần ô nhìn nhất (kính = lọt lòng + ngàm), mỗi tấm dùng 1 lần
    let kinhLech = null;   /* cánh không đều: tấm kính = kính trung bình các cánh + (rộng cánh − rộng TB) */
    function chonKinh(ww, hh) { let b = -1, e = 1e9; let tg = ww; if (kinhLech != null) { const cd = kinhDs.filter((k, i) => !kDung[i] && typeof k === 'object' && Math.abs(k.h - hh) < 60); if (cd.length) { const tb = kinhDs.filter(k => typeof k === 'object' && Math.abs(k.h - hh) < 60); tg = tb.reduce((a, k) => a + k.w, 0) / tb.length + kinhLech; } }
      kinhDs.forEach((k, i) => { if (kDung[i] || typeof k !== 'object') return; const d = Math.abs(k.w - tg) + Math.abs(k.h - hh); if (d < e) { e = d; b = i; } }); if (b < 0) return typeof kinhDs[kinhI] === 'string' ? kinhDs[kinhI] : ''; kDung[b] = true; kinhCuoi = kinhDs[b]; return kinhDs[b].t; }

    // ---- từng ô
    cells.forEach(c => { const o = c.loai, kd = lay('KHUNG_DUNG', o), kn = lay('KHUNG_NGANG', o), tf = mat((kd || kn || {}).ma, 50), tfn = mat((kn || kd || {}).ma, tf), chan = c.y + c.h >= H - 1;
      const cd = lay('CANH_DUNG', o), cn = lay('CANH_NGANG', o), cu = lay('CANH_DUOI', o), cn0 = cn, cu0 = cu, dd = lay('DO_DONG', o), nc = c.nc;
      /* hệ lùa thanh cánh LỌT GIỮA (XF93: cánh trên / dưới cắt vuông giữa 2 đứng cánh, khung đứng chạy suốt) – cờ he.sl_lot trong Thư viện */
      const heO = ((root.ADPApp && root.ADPApp.P && root.ADPApp.P.he_list) || []).find(h => h.id === String(d.he)), lot = o === 'SL' && !!(heO && heO.sl_lot), gK = lot ? 90 : 45, kn2 = o === 'SL' ? (items.find(n => n.vt === 'KHUNG_NGANG' && kn && n.id !== kn.id) || kn) : kn, cdm = o === 'SL' ? (items.find(n => n.vt === 'CANH_DUNG' && cd && n.id !== cd.id) || cd) : cd;
      const dda = d.doi_dai || {}, tbCN = n => { const cl = items.filter(x => x.id === n.id), nn = cl.reduce((a, x) => a + (+x.n || 1), 0); return nn ? cl.reduce((a, x) => a + x.len * (+x.n || 1), 0) / nn : n.len; }, rcW = o === 'DQ' && nc > 1 && String(c.rc || '').trim() && r && Array.isArray(r.rc_canh) && r.rc_canh.length === nc ? r.rc_canh : null, lw = cn ? (rcW ? rcW.reduce((a, b) => a + b, 0) / nc : tbCN(cn)) - (dda[cn.id] || 0) : (c.w - 2 * tf) / nc, lh = cd ? cd.len - (dda[cd.id] || 0) : c.h - 2 * tfn   /* ghép vuông: dài cắt ngắn đi nhưng kích thước cánh giữ nguyên */, sb = mat((cd || cn || {}).ma, 60), bb = cu ? mat(cu.ma, 120) : sb;
      let ty = o === 'DQ' && chan ? c.h - 8 - lh : (c.h - lh) / 2; if (!(ty > 0 && ty < tfn + 5)) ty = Math.max(0, Math.min(tfn, (c.h - lh) / 2));
      let sx, g = 0; if (o === 'SL') sx = Math.max(0, (c.h - lh) / 2 > 0 && (c.h - lh) / 2 < tf + 5 ? (c.h - lh) / 2 : tf * 0.6);
      else { sx = Math.min(tf, ty || tf); g = nc > 1 ? (c.w - 2 * sx - nc * lw) / (nc - 1) : 0; if (g < -lw * 0.2 || g > 60) { g = nc > 1 ? 5 : 0; sx = (c.w - nc * lw - (nc - 1) * g) / 2; } }
      /* bề rộng từng cánh (d.rc / khối DQ rc, ngang cánh trên trái → phải; trống 1 ô = phần còn lại) – như OPERA cánh không đều */
      const lwA = rcW && cn ? rcW.map(x => x - (dda[cn.id] || 0)) : null;   /* engine đã giải + kiểm (ma-mat-dung chiaCanh → r.rc_canh) */
      const LW = i => lwA ? lwA[i] : lw, X0 = i => { let x = c.x + sx; for (let j = 0; j < i; j++) x += LW(j) + g; return x; };
      const coCanh = o !== 'F', vD = coCanh ? sx : tf, vN = coCanh ? ty : tfn;
      // khung
      if (o === 'DQ' && chan) { s += thanh(c.x, c.y, c.w, c.h, 'T', tfn, 45, 45, MAU.khung, kn, vN) + thanh(c.x, c.y, c.w, c.h, 'L', tf, 45, 90, MAU.khung, kd, vD) + thanh(c.x, c.y, c.w, c.h, 'R', tf, 45, 90, MAU.khung, kd, vD); }
      else s += thanh(c.x, c.y, c.w, c.h, 'T', tfn, gK, gK, MAU.khung, kn, vN) + thanh(c.x, c.y, c.w, c.h, 'B', tfn, gK, gK, MAU.khung, kn2, vN) + thanh(c.x, c.y, c.w, c.h, 'L', tf, 45, 45, MAU.khung, kd, vD) + thanh(c.x, c.y, c.w, c.h, 'R', tf, 45, 45, MAU.khung, kd, vD);
      if (o === 'F') { const ddg = items.find(n => n.id === 'D_DD') || lay('DO_DUNG', o), ddn = items.find(n => n.id === 'D_DN') || ddg, fd = mat((ddg || {}).ma, 68), fn = mat((ddn || {}).ma, fd);
        if (!(c.tc && c.tc.length) && !(c.tr && c.tr.some(t => t.ys.length))) { s += kinh(c.x + tf, c.y + tfn, c.w - 2 * tf, c.h - 2 * tfn); return; }
        // kính từng ô con (lọt lòng giữa khung / đố) → đố ngang (lọt giữa đố đứng) → đố đứng chạy suốt
        c.tr.forEach(t => { const xa = c.x + t.x0 + (t.x0 ? fd / 2 : tf), xb = c.x + t.x1 - (t.x1 < c.w ? fd / 2 : tf), yy = [0].concat(t.ys, [c.h]);
          for (let j = 0; j < yy.length - 1; j++) { const ya = c.y + yy[j] + (j ? fn / 2 : tfn), yb = c.y + yy[j + 1] - (j < yy.length - 2 ? fn / 2 : tfn); s += kinh(xa, ya, xb - xa, yb - ya); }
          t.ys.forEach(y0 => { s += hcn(xa, c.y + y0 - fn / 2, xb - xa, fn, MAU.do, ddn, false); }); });
        c.tc.forEach(x0 => { s += `<g${nhan(ddg)}>${tieuDe(ddg)}<polygon points="${pts([[c.x + x0 - fd / 2, c.y + tfn], [c.x + x0 + fd / 2, c.y + tfn], [c.x + x0 + fd / 2, c.y + c.h - tfn], [c.x + x0 - fd / 2, c.y + c.h - tfn]])}" fill="${MAU.do}" stroke="${MAU.net}" stroke-width="0.7"/>${chu(c.x + x0, c.y + c.h * 0.3, fd, true, ddg, null, c.h - 2 * tfn, [0.3, 0.5, 0.7, 0.18, 0.82].map(f => [c.x + x0, c.y + c.h * f]))}</g>`; });
        return; }
      // cánh – kích thước từ dài cắt engine
      for (let i = 0; i < nc; i++) { const lw = LW(i) + (lot ? 2 * sb : 0), cn = cn0 && lwA ? Object.assign({}, cn0, { len: rcW[i] }) : cn0, cu = cu0 && lwA ? Object.assign({}, cu0, { len: cu0.len + rcW[i] - cn0.len }) : cu0;   /* nhãn thanh từng cánh: dòng đầu của nhan() = cánh 1 */
        const lx = o === 'SL' ? (nc > 2 ? c.x + sx + i * (c.w - 2 * sx - lw) / (nc - 1) : i === 0 ? c.x + sx : c.x + c.w - sx - lw) : X0(i)   /* lùa 3–4 cánh: cánh rải đều, chồng ở móc (hệ 93 4 cánh trước chỉ vẽ 2 cánh biên – 21/12/2026) */, ly = c.y + ty, benTrai = nc === 1 ? c.bl !== 'P' : i < nc / 2;   /* 1 cánh: bên bản lề theo d.bl (T / P) */
        if (o === 'DQ') { s += thanh(lx, ly, lw, lh, 'T', sb, 45, 45, MAU.canh, cn) + thanh(lx, ly, lw, lh, 'L', sb, 45, 90, MAU.canh, cd) + thanh(lx, ly, lw, lh, 'R', sb, 45, 90, MAU.canh, cd);
          /* ỐP CHÂN dưới C3304 hiện trên mặt đứng, BẤM để đổi C3329 (chổi, NCC) ↔ C3295 (nẹp kính, OPERA) – anh yêu cầu 19/12/2026 */
          /* KHOA HỌC + CHUNG 2 PA (anh nhắc 21/12/2026 "khe hở rộng quá"): C3304 vẽ ĐỦ mặt catalogue (138); ốp chân là dải mỏng ĐÚNG cao catalogue NCC (C3329 = 21,6 · C3295 = 23,5 – nút NCC chân: ốp nằm ở đáy C3304, y 130/138) gắn ở mép dưới, đè lên mặt C3304, cùng tông nhôm – không còn dải hồng giả 44 mm trông như khe */
          const opL = cu && r ? (r.nhom || []).find(l => l.id === 'C_NDUOI') : null, opMC = opL ? (((root.ADP_NCC_MC || {}).vp || {})[String(opL.ma).toUpperCase().replace(/\*$/, '')] || {}) : {}, hop = opL ? Math.min(bb * 0.3, Math.max(10, +opMC.H || 22)) : 0;
          s += cu ? hcn(lx + sb, ly + lh - bb, lw - 2 * sb, bb, MAU.canh, cu, false) : thanh(lx, ly, lw, lh, 'B', sb, 45, 45, MAU.canh, cn);
          if (opL) s += `<g data-opchan="${esc(String(d.id || ''))}" style="cursor:pointer"><title>Ốp chân ${esc(String(opL.ma).replace(/\*$/, ''))} – bấm để đổi C3329 (chổi, NCC) ↔ C3295 (nẹp kính, OPERA)</title>` + hcn(lx + sb, ly + lh - hop, lw - 2 * sb, hop, MAU.khung, Object.assign({}, opL, { len: cu.len }), false) + '</g>'; }
        else if (lot) s += thanh(lx, ly, lw, lh, 'T', sb, 90, 90, MAU.canh, cn) + thanh(lx, ly, lw, lh, 'B', sb, 90, 90, MAU.canh, cu || cn) + thanh(lx, ly, lw, lh, 'L', sb, 90, 90, MAU.canh, i === 0 ? cd : cdm) + thanh(lx, ly, lw, lh, 'R', sb, 90, 90, MAU.canh, i === 0 ? cdm : cd);   /* XF93: trơn ở mép khung, móc ở giữa 2 cánh */
        else s += thanh(lx, ly, lw, lh, 'T', sb, 45, 45, MAU.canh, cn) + thanh(lx, ly, lw, lh, 'B', sb, 45, 45, MAU.canh, cn) + thanh(lx, ly, lw, lh, 'L', sb, 45, 45, MAU.canh, cd) + thanh(lx, ly, lw, lh, 'R', sb, 45, 45, MAU.canh, cd);
        const gx = lx + sb, gy = ly + sb, gw = lw - 2 * sb, gh = lh - sb - (o === 'DQ' && cu ? bb : sb);
        kinhLech = lwA ? lw - lwA.reduce((a, b) => a + b, 0) / nc : null; s += kinh(gx, gy, gw, gh); kinhLech = null;
        if (opt.mo !== false) { if (o === 'SL') { const ay = gy + gh / 2, ax = gx + gw / 2, dl = Math.min(gw * 0.25, 260), hu = i === 0 ? 1 : -1; s += `<polyline points="${pts([[ax - dl * hu, ay], [ax + dl * hu, ay]])}" stroke="${MAU.mo}" stroke-width="1"/><polyline points="${pts([[ax + dl * hu - 50 * hu, ay - 35], [ax + dl * hu, ay], [ax + dl * hu - 50 * hu, ay + 35]])}" fill="none" stroke="${MAU.mo}" stroke-width="1"/>`; }
          else s += tamGiac(gx, gy, gx + gw, gy + gh, benTrai, c.mo !== 'VAO', o === 'SQ' && c.sh === '1'); }
        /* CỬA LÙA: tay nắm / khoá ở MÓC cánh giữa (cửa sổ lùa: giữa cao cánh · cửa đi lùa: cách chân d.cao_tay | 1000) + dim cao tay nắm (anh 21/12/2026) */
        if (opt.pk !== false && o === 'SL' && i === (nc === 1 ? 0 : Math.floor((nc - 1) / 2))) { const cuaDi = String(c.cua || d.cua || '') === 'DI', phai = nc > 1 || c.bl !== 'P', xk = phai ? lx + lw - sb / 2 : lx + sb / 2, yk = cuaDi ? c.y + c.h - (+d.cao_tay > 0 ? +d.cao_tay : 1000) : +d.cao_tay > 0 ? Math.max(ly + 60, c.y + c.h - +d.cao_tay) : ly + lh / 2;
          s += tayNam(xk, yk, phai); dimTay.push({ x: xk, y: yk, yNen: c.y + c.h, k: 'tay', trai: nc > 1 }); }
        if (opt.pk !== false && o !== 'SL') {
          if (!(o === 'SQ' && c.sh === '1')) s += banLe(benTrai ? lx : lx + lw, ly, lh, o === 'DQ' && lh > 2500 ? 4 : o === 'DQ' ? 3 : 2, benTrai);
          const khoa = nc === 1 ? (benTrai ? 'R' : 'L') : (nc === 2 ? (i === 0 ? 'R' : '') : (i === Math.floor(nc / 2) ? 'L' : ''));
          if (khoa && !(o === 'SQ' && c.sh === '1')) { const xk = khoa === 'R' ? lx + lw - sb / 2 : lx + sb / 2, yk = o === 'DQ' ? c.y + c.h - (+d.cao_tay > 0 ? +d.cao_tay : 1000) : +d.cao_tay > 0 ? Math.max(ly + 60, c.y + c.h - +d.cao_tay) : ly + lh / 2;   /* cửa sổ: sửa dim cao tay nắm (d.cao_tay) thì tay nắm dời theo */ s += tayNam(xk, yk, khoa === 'R'); dimTay.push({ x: xk, y: yk, yNen: c.y + c.h, k: 'tay', trai: khoa === 'R' && i < nc - 1 }); }   /* DIM CAO TAY NẮM MỌI BỘ (anh 21/12/2026 "tất cả các bộ cửa phải có chiều cao tay nắm"): cửa sổ quay cũng dim (trước chỉ cửa đi) */   /* trai: cánh có cánh bên phải → dim sang trái, khỏi đè đố động */
          if (o === 'SQ' && c.sh === '1') { s += tayHat(lx + lw / 2, ly + lh - 9); dimTay.push({ x: lx + lw / 2, y: ly + lh - 9, yNen: c.y + c.h, k: 'tay', trai: false }); }   /* tay nắm hất 409-B17: GIỮA cánh, sát mép dưới cánh (anh chốt 19/12/2026) – không đè chữ thanh */ }
      }
      if (dd && nc > 1 && o !== 'SL') { const fd = mat(dd.ma, 50), jd = nc === 4 ? [1, 2, 3] : nc === 3 ? [1, 2] : [1];
        if (c.y + c.h >= H - 1) chuoiDuoi.push([c.x].concat(jd.map(j => X0(j) - g / 2), [c.x + c.w]));
        jd.forEach(j => { const jx = X0(j) - g / 2; const dy0 = c.y + ty + sb * 0.6, dh = lh - sb * 0.6 - (cu ? bb * 0.4 : sb * 0.6); s += `<g${nhan(dd)}>${tieuDe(dd)}<polygon points="${pts([[jx - fd / 2, dy0], [jx + fd / 2, dy0], [jx + fd / 2, dy0 + dh], [jx - fd / 2, dy0 + dh]])}" fill="${MAU.do}" stroke="${MAU.net}" stroke-width="0.7" fill-opacity="0.92"/>${chu(jx, dy0 + dh * 0.28, fd, true, dd, null, dh, [0.28, 0.6, 0.15, 0.8].map(f => [jx, dy0 + dh * f]))}</g>`; }); }   // chữ đố động ở 28 % chiều cao – tránh tay nắm
    });
    // thanh nối giữa các ô (lưới)
    const nn = items.find(n => n.vt === 'NOI'); const coc = [];   // thanh nối mảnh (C3300 dày 2): không nhét chữ vào thanh – chú thích ra ngoài khung có đường dẫn, bấm được (anh nhắc 19/12/2026)
    noi.forEach(j => { const doc = j.h > j.w, mong = (doc ? j.w : j.h) < 15;
      if (!mong) { s += hcn(j.x, j.y, j.w, j.h, MAU.do, nn, doc); return; }
      s += `<g${nhan(nn)}>${tieuDe(nn)}<polygon points="${pts([[j.x, j.y], [j.x + j.w, j.y], [j.x + j.w, j.y + j.h], [j.x, j.y + j.h]])}" fill="${MAU.doi}" stroke="${MAU.doi}" stroke-width="${Math.max(1.2, (doc ? j.w : j.h) * k).toFixed(1)}"/></g>`; coc.push(j); });   /* bề dày theo cạnh MỎNG – thanh nối đứng trước lấy j.h (cả chiều cao) → mảng cam che hình (rà 19/12/2026) */
    const xPh = Math.max(X(0), X(W)), xTr = Math.min(X(0), X(W));
    /* NÚT ĐẢO VỊ TRÍ LẮP NGAY TRÊN HÌNH (anh: "tuỳ chọn và cập nhật trên hình này luôn", 21/12/2026) – chỉ màn hình (suaDim), bản in không có:
       ⇅ cạnh trái mỗi thanh nối NGANG = đảo hàng trên ↔ dưới · ⇄ dưới mỗi thanh nối ĐỨNG = đảo cột trái ↔ phải (app.js luoiCoCau dao-r / dao-c) */
    if (opt.suaDim && d && d.loai === 'LUOI') { const R0 = fs * 1.05, nutDao = (cx, cy, op, kt, tt) => `<g data-gop="${op}" style="cursor:pointer"><title>${tt}</title><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${R0.toFixed(1)}" fill="#7E5CB0" stroke="#fff" stroke-width="1"/><text x="${cx.toFixed(1)}" y="${(cy + fs * 0.36).toFixed(1)}" font-size="${(fs * 1.05).toFixed(1)}" font-weight="700" text-anchor="middle" fill="#fff" pointer-events="none">${kt}</text></g>`;
      const daNgang = new Set(), daDung = new Set();
      noi.forEach(j => { if (j.w >= j.h) { const k0 = Math.round(j.y); if (daNgang.has(k0)) return; daNgang.add(k0); s += nutDao(xTr - fs * 1.4, Y(j.y + j.h / 2), 'dao-r', '⇅', 'Đảo vị trí lắp TRÊN ↔ DƯỚI (vd fix dưới cửa sổ → fix trên cửa sổ) – mặt cắt, mã mẫu, tên gọi, BOM, list cắt tự cập nhật'); }
        else { const k0 = Math.round(j.x); if (daDung.has(k0)) return; daDung.add(k0); s += nutDao(X(j.x + j.w / 2), Y(H) + fs * 1.4, 'dao-c', '⇄', 'Đảo vị trí lắp TRÁI ↔ PHẢI – mặt cắt, mã mẫu, tên gọi, BOM, list cắt tự cập nhật'); } }); }
    coc.forEach(j => { const doc = j.h > j.w, t = nn ? chuThanh(nn) : 'Thanh nối', fz = fs * 0.82, c = MAU.doi;
      if (!doc) { const yy = Y(j.y + j.h / 2), xa = xPh, dx = 1, xb = xa + dx * fs * 1.2;
        s += `<g${nhan(nn)}>${tieuDe(nn)}<line x1="${xa.toFixed(1)}" y1="${yy.toFixed(1)}" x2="${xb.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="${c}" stroke-width="0.7"/><circle cx="${xa.toFixed(1)}" cy="${yy.toFixed(1)}" r="1.6" fill="${c}"/><text x="${(xb + dx * 2).toFixed(1)}" y="${(yy + fz * 0.35).toFixed(1)}" font-size="${fz.toFixed(1)}" font-weight="700" text-anchor="start" fill="${c}" stroke="#fff" stroke-width="${(fz * 0.25).toFixed(1)}" paint-order="stroke">${esc(t)}</text></g>`; }
      else { const xx = X(j.x + j.w / 2), yb = Y(H) + fs * (xs.length > 2 ? 3.6 : 1.8);
        s += `<g${nhan(nn)}>${tieuDe(nn)}<line x1="${xx.toFixed(1)}" y1="${Y(H).toFixed(1)}" x2="${xx.toFixed(1)}" y2="${(yb - fz).toFixed(1)}" stroke="${c}" stroke-width="0.7"/><text x="${xx.toFixed(1)}" y="${yb.toFixed(1)}" font-size="${fz.toFixed(1)}" font-weight="700" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width="${(fz * 0.25).toFixed(1)}" paint-order="stroke">${esc(t)}</text></g>`; } });

    // ---- dim kiểu kiến trúc (vạch xiên) + dim cao tay nắm (Lock dimension)
    const tick = (x, y) => `<line x1="${(x - 2.8).toFixed(1)}" y1="${(y + 2.8).toFixed(1)}" x2="${(x + 2.8).toFixed(1)}" y2="${(y - 2.8).toFixed(1)}" stroke="${MAU.dim}" stroke-width="0.9"/>`;
    const L = (x1, y1, x2, y2, sw) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${MAU.dim}" stroke-width="${sw || 0.5}"/>`;
    const SD = key => key && opt.suaDim ? ` class="dimsua" data-dimsua="${key}" style="cursor:pointer;text-decoration:underline dotted"><title>Bấm để sửa kích thước – BOM tự tính lại</title` : '';  // dim sửa ngay trên hình (anh yêu cầu 19/12/2026)
    const fzD = (fs * 1.3).toFixed(1);   /* số kích thước to + đậm cho bản in (anh nhắc 19/12/2026) */
    const dimN = (a, b, yy, txt, key) => { const x1 = Math.min(X(a), X(b)), x2 = Math.max(X(a), X(b)); s += L(x1, Y(0) - 2, x1, yy + 3, 0.4) + L(x2, Y(0) - 2, x2, yy + 3, 0.4) + L(x1 - 3, yy, x2 + 3, yy, 0.6) + tick(x1, yy) + tick(x2, yy) + `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${(yy - fs * 0.35).toFixed(1)}" font-size="${fzD}" font-weight="700" stroke="#fff" stroke-width="${(fs * 0.32).toFixed(1)}" paint-order="stroke" text-anchor="middle" fill="${MAU.dim}"${SD(key)}>${so(txt)}</text>`; };
    const dimNd = (a, b, yy, txt, key) => { const x1 = Math.min(X(a), X(b)), x2 = Math.max(X(a), X(b)); s += L(x1, Y(H) + 2, x1, yy - 3, 0.4) + L(x2, Y(H) + 2, x2, yy - 3, 0.4) + L(x1 - 3, yy, x2 + 3, yy, 0.6) + tick(x1, yy) + tick(x2, yy) + `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${(yy - fs * 0.35).toFixed(1)}" font-size="${fzD}" font-weight="700" stroke="#fff" stroke-width="${(fs * 0.32).toFixed(1)}" paint-order="stroke" text-anchor="middle" fill="${MAU.dim}"${SD(key)}>${so(txt)}</text>`; };   /* số NẰM TRÊN đường dim như dim tổng (anh nhắc 19/12/2026) */
    const dimD = (a, b, xx, xRef, txt, mau, key) => { const y1 = Y(a), y2 = Y(b), cy = (y1 + y2) / 2, tx = xx - fs * 0.35; s += L(xRef, y1, xx - 3, y1, 0.4) + L(xRef, y2, xx - 3, y2, 0.4) + L(xx, y1 - 3, xx, y2 + 3, 0.6) + tick(xx, y1) + tick(xx, y2)
      + `<text x="${tx.toFixed(1)}" y="${cy.toFixed(1)}" font-size="${fzD}" font-weight="700" stroke="#fff" stroke-width="${(fs * 0.32).toFixed(1)}" paint-order="stroke" text-anchor="middle" fill="${mau || MAU.dim}" transform="rotate(-90 ${tx.toFixed(1)} ${cy.toFixed(1)})"${SD(key)}>${so(txt)}</text>`; };
    if (opt.dim !== false) {
      dimN(0, W, mT - fs * (coTimTren ? 3.5 : 1.5), W, 'W');
      if (coTimTren) cells.filter(c => c.y < 1 && c.tc && c.tc.length).forEach(c => { const tx = [0].concat(c.tc, [c.w]); for (let i = 0; i < tx.length - 1; i++) dimN(c.x + tx[i], c.x + tx[i + 1], mT - fs * 1.4, tx[i + 1] - tx[i]); });
      chuoiDuoi.forEach(px => { const yy = Y(H) + fs * (xs.length > 2 || coDoT ? 3.9 : 2); for (let i = 0; i < px.length - 1; i++) { const kc = Math.round((px[i + 1] - px[i]) * 10) / 10; dimNd(px[i], px[i + 1], yy, kc, 'rc:' + i + ':' + kc); } });   /* bấm sửa → app.suaDim 'rc:i:cũ' */ dimD(0, H, fs * 1.6, X(flip ? W : 0) - 2, H, null, 'H');
      if (ys.length > 2) for (let i = 0; i < ys.length - 1; i++) dimD(ys[i], ys[i + 1], fs * 4.2, X(flip ? W : 0) - 2, ys[i + 1] - ys[i], null, 'y:' + ys[i] + ':' + ys[i + 1]);
      if (xs.length > 2) for (let i = 0; i < xs.length - 1; i++) dimNd(xs[i], xs[i + 1], Y(H) + fs * 2, xs[i + 1] - xs[i], 'x:' + xs[i] + ':' + xs[i + 1]);
      // dim chia ô theo TIM đố tĩnh (vách 1 khối): chuỗi dưới + chuỗi trái, không sửa trên hình (sửa ở ô "chia cột / chia ô đứng" của bảng lưới)
      if (coDoT && xs.length <= 2 && ys.length <= 2) { const c0 = cells[0], tx = [0].concat(c0.tc || [], [c0.w]); if (tx.length > 2) for (let i = 0; i < tx.length - 1; i++) dimNd(tx[i], tx[i + 1], Y(H) + fs * 2, tx[i + 1] - tx[i]);
        const t0 = (c0.tr || [])[0], ty = t0 ? [0].concat(t0.ys, [c0.h]) : []; if (ty.length > 2) for (let i = 0; i < ty.length - 1; i++) dimD(ty[i], ty[i + 1], fs * 4.2, X(flip ? W : 0) - 2, ty[i + 1] - ty[i]); }
      if (opt.pk !== false) dimTay.forEach(t => { const xx = X(t.x) + (flip ? -1 : 1) * (t.trai ? -1 : 1) * fs * 1.2, y1 = Y(t.y), y2 = Y(t.yNen), cy = (y1 + y2) / 2; s += L(xx, y1 - 3, xx, y2 + 3, 0.6) + tick(xx, y1) + tick(xx, y2) + L(X(t.x), y1, xx + 3, y1, 0.4)
        + `<text x="${(xx + fs * 0.9).toFixed(1)}" y="${cy.toFixed(1)}" font-size="${fs * 1.05}" text-anchor="middle" fill="#9A7400" font-weight="700" transform="rotate(-90 ${(xx + fs * 0.9).toFixed(1)} ${cy.toFixed(1)})"${SD(t.k)}>${so(t.yNen - t.y)}</text>`; });
    }
    datHetChu(); s += nhanSau.join('');
    s += `<text x="${(mL + w).toFixed(1)}" y="${(mT + h + mB - fs * 0.3).toFixed(1)}" font-size="${fs * 0.95}" text-anchor="end" fill="#9A7400" font-style="italic">${((d && (d.loai === 'DQ' || (d.loai === 'LUOI' && d.luoi && Object.values(d.luoi.blocks || {}).some(b => b && b.loai === 'DQ')))) ? !flip : flip) ? 'Nhìn từ NGOÀI (Exterior view)' : 'Nhìn từ TRONG (Interior view)'}</text>`;
    if (root.ADPThemCanh) s += root.ADPThemCanh.veMD(d, X, Y, k, fs);   /* thanh thêm cạnh khung (js/them-canh.js) */
    const GH = root.ADPThemCanh && root.ADPThemCanh.veGhep ? root.ADPThemCanh.veGhep(d, X, Y, k, fs) : { s: '', pad: { l: 0, r: 0, t: 0, b: 0 } }; s += GH.s;   /* khung ghép 93F / 93T (VÀNG) – nới khung nhìn */
    // ---- mặt cắt nút 1-1 / 2-2 (dùng chung ADPVe.veNut)
    let VW = mL + w + mR + GH.pad.r, VH = mT + h + mB + fs + GH.pad.b, vx0 = -GH.pad.l;
    if (opt.nut && opt.nutFn && root.ADPVe && root.ADPVe.veNut) { const nu = root.ADPVe.veNut(opt.nut, { X, Y, w, h, fs, W, H, nutFn: opt.nutFn, yDay: mT + h + mB - fs * 1.6 + GH.pad.b, xPhai: mL + w + mR + GH.pad.r });
      s += nu.s; VH += nu.them.h || 0; VW += nu.them.w || 0; if (nu.them.x1) VW = Math.max(VW, nu.them.x1 + fs); if (nu.them.x0 < 0) vx0 = Math.min(vx0, nu.them.x0); if (nu.them.yMax) VH = Math.max(VH, nu.them.yMax + fs); }
    s += (s.match(/<text[^>]*data-nt="1"[^>]*>[\s\S]*?<\/text>/g) || []).map(t => t.replace('data-nt="1"', 'data-nt="2"')).join('');   /* CHỮ NHÃN LÊN TRÊN CÙNG: đường cắt 1-1 / 2-2, nét chiều mở không cắt ngang chữ (bản in "chữ số bị bẻ nét" 19/12/2026) */
    return `<svg data-k="${k}" data-ml="${mL}" data-mt="${mT}" viewBox="${vx0.toFixed(1)} ${(-GH.pad.t).toFixed(1)} ${(VW - vx0).toFixed(1)} ${(VH + GH.pad.t).toFixed(1)}" width="100%" style="max-height:${opt.maxH || 900}px;background:#fff" xmlns="http://www.w3.org/2000/svg" font-family="Calibri,Carlito,Arial,sans-serif">${s}</svg>`;
  }
  root.ADPVeOpera = { ve, mat };
})(typeof window !== 'undefined' ? window : globalThis);
