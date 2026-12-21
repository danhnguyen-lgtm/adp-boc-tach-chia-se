/* MẶT CẮT PROFILE THEO NCC + KÍCH THƯỚC NCC (anh yêu cầu 18/12/2026).
 * Biên dạng = data/ncc-profile.js (DWG NCC qua skill /vietphap, mm 1:1, gốc trên trái). Kích thước:
 *   - luôn có: tổng W (dưới) × tổng H (trái) theo NCC;
 *   - đủ (du:true): dim lắp ghép có vị trí đo từ mép (x.kt = [hướng 'n'|'d', giá trị, từ, đến, loại]) – ngang đặt trên hình, đứng đặt bên phải, tự xếp làn không chồng;
 *   - x.dim = các số dim in trong ô catalogue NCC (mã chưa có vị trí) → in thành dòng chữ dưới hình.
 * Dùng chung: Thư viện (ảnh nhỏ + thẻ phóng to), file Excel DANH MỤC PROFILE.
 */
(function (root) {
  'use strict';
  const so = v => { const n = Math.round(Number(v) * 100) / 100; return String(n).replace('.', ','); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // xếp làn: các khoảng [a,b] chồng nhau (kể cả chỗ cho chữ) thì sang làn khác
  function xepLan(ds, chu) { const lan = []; ds.sort((p, q) => (q[3] - q[2]) - (p[3] - p[2]) || p[2] - q[2]).forEach(d => { const a = Math.min(d[2], d[3]) - chu, b = Math.max(d[2], d[3]) + chu;
      let i = 0; while (lan[i] && lan[i].some(([x, y]) => !(b < x || a > y))) i++; (lan[i] = lan[i] || []).push([a, b]); d.lan = i; }); return lan.length; }
  // dim lắp ghép có vị trí: một số mã (C3209, H100X100, 12002) đo vị trí theo gốc khác mép hình → dời gốc theo dim tổng (giá trị ≈ W / H);
  // dim vẫn nằm ngoài khung W × H thì KHÔNG vẽ lên hình (tránh dim lệch, chồng chữ – anh báo 18/12/2026), chỉ ghi ở bảng / dòng chữ
  function chuanKt(x) { const W = +x.W, H = +x.H, ds = (x.kt || []).filter(d => d[2] != null && d[3] != null && Math.abs(d[3] - d[2]) > 0.05).map(d => d.slice()), dung = [], bo = [];
    ['n', 'd'].forEach(h => { const L = h === 'n' ? W : H, a = ds.filter(d => d[0] === h), ngoai = d => Math.min(d[2], d[3]) < -0.5 || Math.max(d[2], d[3]) > L + 0.5;
      if (a.some(ngoai)) { const t = a.find(d => Math.abs(d[1] - L) <= 0.3); if (t) { const g = Math.min(t[2], t[3]); a.forEach(d => { d[2] -= g; d[3] -= g; }); } }
      a.forEach(d => { if (Math.abs(d[1] - L) <= 0.3 && Math.min(d[2], d[3]) <= 0.5) return;   /* = tổng W / H đã vẽ */ (ngoai(d) ? bo : dung).push(d); }); });
    return { dung, bo }; }
  // ===== DIM BỀ DÀY NHÔM T TRÊN MẶT CẮT (anh yêu cầu 18/12/2026) =====
  // T lấy theo catalogue NCC (x.T hoặc ADP_NCC_CAT: "1,4" · "1,4-2,0" → dim cả 1,4 và 2,0). Vách dày T = 2 cạnh song song
  // của biên dạng cách nhau T (±max(0,12; 6 %)), chồng nhau ≥ max(1; T) mm; chọn vách dài nhất, ưu tiên vách thẳng đứng / ngang.
  const khoaMa = m => String(m || '').replace(/\s+/g, '').replace(/^SHAL/i, '').toUpperCase();
  function tDs(x) { let s = x.T; if ((s == null || s === '') && root.ADP_NCC_CAT && x.ma) { const c = root.ADP_NCC_CAT.vp || {}, k = khoaMa(x.ma); const r = c[k] || c[k.replace(/S$/, '')]; if (r) s = r[3]; }
    const v = String(s == null ? '' : s).match(/\d+(?:[.,]\d+)?/g); if (!v) return []; const n = v.map(t => +t.replace(',', '.')).filter(t => t >= 0.5 && t <= 12);
    return n.length > 1 ? [...new Set([Math.min(...n), Math.max(...n)])] : n; }
  function canhs(d) { const ds = []; String(d || '').split('M').forEach(p => { const q = p.replace(/[LZ]/g, ' ').trim().split(/\s+/).map(Number); for (let i = 2; i + 1 < q.length; i += 2) { const a = [q[i - 2], q[i - 1]], b = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.05) ds.push({ a, b, L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }); } }); return ds; }
  function timVach(ds, t, dung, bb) { const tol = Math.max(0.12, t * 0.06), minL = Math.max(1, t); let tot = null;
    const s = ds.filter(c => c.L >= minL);
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const p = s[i], q = s[j];
      if (Math.abs(p.u[0] * q.u[1] - p.u[1] * q.u[0]) > 0.07) continue;
      const kc = (pt, c) => Math.abs((pt[0] - c.a[0]) * c.u[1] - (pt[1] - c.a[1]) * c.u[0]);
      const mq = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], d = (kc(mq, p) + kc([(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2], q)) / 2;
      if (Math.abs(d - t) > tol) continue;
      const pr = pt => (pt[0] - p.a[0]) * p.u[0] + (pt[1] - p.a[1]) * p.u[1], i1 = [0, p.L], i2 = [pr(q.a), pr(q.b)].sort((m, n) => m - n), lo = Math.max(i1[0], i2[0]), hi = Math.min(i1[1], i2[1]), ov = hi - lo;
      if (ov < minL) continue;
      const m = (lo + hi) / 2, A = [p.a[0] + p.u[0] * m, p.a[1] + p.u[1] * m];
      // ưu tiên vách NGOÀI (sát mép khung W × H) để chữ T nằm ngoài hình, rồi vách thẳng, rồi vách dài
      const thang = Math.abs(p.u[0]) > 0.995 || Math.abs(p.u[1]) > 0.995, mep = bb ? Math.min(A[0], bb[0] - A[0]) / (bb[0] / 2 || 1) : 0.5, diem = Math.min(ov, 12) * (thang ? 1.4 : 1) * (1 + 2.5 * Math.max(0, 1 - mep * 2));
      if (dung && dung.some(z => Math.hypot(z[0] - A[0], z[1] - A[1]) < t * 4)) continue;
      if (!tot || diem > tot.diem) { const sg = (mq[0] - p.a[0]) * p.u[1] - (mq[1] - p.a[1]) * p.u[0], nn = sg > 0 ? [p.u[1], -p.u[0]] : [-p.u[1], p.u[0]];
        tot = { diem, A, B: [A[0] + nn[0] * d, A[1] + nn[1] * d], n: nn, d }; } }
    return tot; }
  function dimDay(x) { const ts = tDs(x); if (!ts.length || !x.svg) return { ds: [], ts, thieu: ts }; const cs = canhs(x.svg), ra = [], thieu = [], dung = [];
    // CHỈ 1 dim bề dày theo tiêu chuẩn NCC (anh chốt 18/12/2026): vách đầu tiên khớp T; mã ghi khoảng (1,4-2,0) thì chữ ghi đúng như catalogue
    for (const t of ts) { const v = timVach(cs, t, dung, [+x.W, +x.H]); if (v) { ra.push(Object.assign(v, { t, nhan: tNhan(x) || so(t) })); break; } }
    if (!ra.length) thieu.push(...ts); return { ds: ra, ts, thieu }; }
  function tNhan(x) { let s = x.T; if ((s == null || s === '') && root.ADP_NCC_CAT && x.ma) { const c = root.ADP_NCC_CAT.vp || {}, k = khoaMa(x.ma); const r = c[k] || c[k.replace(/S$/, '')]; if (r) s = r[3]; } return String(s == null ? '' : s).replace(/\s+/g, '').replace('-', '–'); }
  function svg(x, o) {
    o = o || {}; const W = +x.W, H = +x.H;
    // chưa có nét DWG nhưng có ẢNH CẮT từ trang PDF NCC (tham khảo, số in sẵn của NCC) – anh dặn bổ sung cho đủ 19/12/2026
    if (!x.svg && x.anh && !o.chiSvg) return `<img src="${x.anh}" alt="${esc(x.ma || '')}" title="Ảnh cắt từ trang PDF NCC – tham khảo" style="width:${o.w || 300}px;max-width:100%;height:${o.h || 200}px;object-fit:contain;background:#fff;border-radius:6px;outline:2px dashed #C8701F;outline-offset:-2px">`;
    if (!x.svg || !(W > 0) || !(H > 0)) return '';
    const M = Math.max(W, H), fs = M * (o.fs || (o.du ? 0.042 : 0.075)), lane = fs * 2.2, gap = fs * 0.9, sw = M / (o.du ? 260 : 150), dw = sw * 0.55, tk = fs * 0.45, mau = o.mau || '#C00000';
    const kt = o.du ? chuanKt(x).dung : [];
    const nn = kt.filter(d => d[0] === 'n'), dd = kt.filter(d => d[0] === 'd'), nT = xepLan(nn, fs * 1.6), nR = xepLan(dd, fs * 1.6);
    let s = '';
    const dimN = (x1, x2, y, yRef, v) => { s += `<line x1="${x1}" y1="${yRef}" x2="${x1}" y2="${y}" stroke="${mau}" stroke-width="${dw / 2}"/><line x1="${x2}" y1="${yRef}" x2="${x2}" y2="${y}" stroke="${mau}" stroke-width="${dw / 2}"/>`
      + `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${mau}" stroke-width="${dw}"/><line x1="${x1}" y1="${y - tk}" x2="${x1}" y2="${y + tk}" stroke="${mau}" stroke-width="${dw}"/><line x1="${x2}" y1="${y - tk}" x2="${x2}" y2="${y + tk}" stroke="${mau}" stroke-width="${dw}"/>`
      + `<text x="${(x1 + x2) / 2}" y="${y - fs * 0.35}" font-size="${fs}" text-anchor="middle" fill="${mau}" font-family="Calibri,Arial" font-weight="700">${so(v)}</text>`; };
    const dimD = (y1, y2, xx, xRef, v) => { s += `<line x1="${xRef}" y1="${y1}" x2="${xx}" y2="${y1}" stroke="${mau}" stroke-width="${dw / 2}"/><line x1="${xRef}" y1="${y2}" x2="${xx}" y2="${y2}" stroke="${mau}" stroke-width="${dw / 2}"/>`
      + `<line x1="${xx}" y1="${y1}" x2="${xx}" y2="${y2}" stroke="${mau}" stroke-width="${dw}"/><line x1="${xx - tk}" y1="${y1}" x2="${xx + tk}" y2="${y1}" stroke="${mau}" stroke-width="${dw}"/><line x1="${xx - tk}" y1="${y2}" x2="${xx + tk}" y2="${y2}" stroke="${mau}" stroke-width="${dw}"/>`
      + `<text x="${xx - fs * 0.35}" y="${(y1 + y2) / 2}" font-size="${fs}" text-anchor="middle" fill="${mau}" font-family="Calibri,Arial" font-weight="700" transform="rotate(-90 ${xx - fs * 0.35} ${(y1 + y2) / 2})">${so(v)}</text>`; };
    // tổng W dưới, tổng H trái (luôn có)
    dimN(0, W, H + gap + lane * 0.7, H, W); dimD(0, H, -gap - lane * 0.7, 0, H);
    // dim lắp ghép có vị trí: ngang (đo từ mép trái) trên hình · đứng (đo từ mép dưới) bên phải
    nn.forEach(d => dimN(Math.min(d[2], d[3]), Math.max(d[2], d[3]), -gap - lane * (d.lan + 0.7), 0, d[1]));
    dd.forEach(d => dimD(H - Math.max(d[2], d[3]), H - Math.min(d[2], d[3]), W + gap + lane * (d.lan + 1), W, d[1]));
    let x0 = -gap - lane - fs, x1 = W + gap + lane * (nR + (nR ? 1.2 : 0)) + fs * 0.6, y0 = -gap - lane * (nT + (nT ? 0.3 : 0)) - fs, y1 = H + gap + lane * 1.2 + fs * 0.4;
    // dim bề dày T: đường kích thước xuyên qua vách, 2 mũi chỉ vào mặt vách, chữ "T 1,4" phía ngoài (ra xa tâm hình)
    if (o.day !== false) dimDay(x).ds.forEach(v => { const c = [W / 2, H / 2], ra = ((v.B[0] - v.A[0]) * (v.A[0] - c[0]) + (v.B[1] - v.A[1]) * (v.A[1] - c[1])) < 0;
      const n = v.n, P = ra ? v.A : v.B, Q = ra ? v.B : v.A, k = ra ? -1 : 1, Lx = fs * 0.9, mt = fs * 0.45;   // P = mặt ngoài
      const E1 = [P[0] - n[0] * k * Lx, P[1] - n[1] * k * Lx], E2 = [Q[0] + n[0] * k * mt * 1.2, Q[1] + n[1] * k * mt * 1.2];
      const mui = (Z, h) => { const b = [Z[0] - n[0] * h * mt, Z[1] - n[1] * h * mt], p1 = [b[0] + n[1] * mt * 0.35, b[1] - n[0] * mt * 0.35], p2 = [b[0] - n[1] * mt * 0.35, b[1] + n[0] * mt * 0.35];
        return `<path d="M${Z[0]} ${Z[1]} L${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]} Z" fill="${mau}"/>`; };
      s += `<line x1="${E1[0]}" y1="${E1[1]}" x2="${P[0]}" y2="${P[1]}" stroke="${mau}" stroke-width="${dw}"/><line x1="${Q[0]}" y1="${Q[1]}" x2="${E2[0]}" y2="${E2[1]}" stroke="${mau}" stroke-width="${dw}"/>` + mui(P, k) + mui(Q, -k);
      // chữ "T 1,4" đặt NGOÀI khung hình, cạnh trái hoặc phải gần nhất, nối bằng đường dẫn mảnh nằm ngang (không đè nét biên dạng)
      const Mx = (v.A[0] + v.B[0]) / 2, My = (v.A[1] + v.B[1]) / 2, phai = Mx > W / 2, xs = phai ? (nR ? W + gap + lane * (nR + 0.7) : W + fs * 0.5) : -gap - lane * 0.7 - fs * 0.9,   /* ngoài các dim tổng H / dim đứng, không đè */ chu = 'T ' + (v.nhan || so(v.t)), fz = fs * 0.9;
      s += `<line x1="${Mx}" y1="${My}" x2="${xs}" y2="${My}" stroke="${mau}" stroke-width="${dw / 2}" stroke-dasharray="${fs * 0.3} ${fs * 0.2}"/><circle cx="${Mx}" cy="${My}" r="${dw * 1.2}" fill="${mau}"/>`
        + `<text x="${xs + (phai ? fs * 0.15 : -fs * 0.15)}" y="${My + fz * 0.35}" font-size="${fz}" text-anchor="${phai ? 'start' : 'end'}" fill="${mau}" stroke="#fff" stroke-width="${fs * 0.25}" paint-order="stroke" font-family="Calibri,Arial" font-weight="700">${chu}</text>`;
      const rw = chu.length * fz * 0.55; if (phai) x1 = Math.max(x1, xs + rw + fs * 0.4); else x0 = Math.min(x0, xs - rw - fs * 0.4); y0 = Math.min(y0, My - fs); y1 = Math.max(y1, My + fs); });
    const w = o.w || 300, h = o.h || 200;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" style="background:#fff;border-radius:6px"><path d="${x.svg}" fill="none" stroke="#111" stroke-width="${sw}" stroke-linejoin="round"/>${s}</svg>`;
  }
  // NGUỒN NCC để tìm lại (anh yêu cầu 18/12/2026): catalogue nào, năm / ngày phát hành, trang PDF – dữ liệu data/ncc-mat-cat.js
  const NG = () => (root.ADP_NCC_MC && root.ADP_NCC_MC.nguon) || {};
  const tenNg = k => (NG()[k] || [k])[0], ngayNg = k => (NG()[k] || [, ''])[1];
  // ngắn cho bảng / Excel: 'Tổng hợp profile 2024 (08/07/2024) tr.49 · Catalogue 2023 (2023) tr.144'
  function nguonNgan(x) { const tr = x.tr || {}, k = Object.keys(tr);
    if (k.length) return k.map(n => tenNg(n) + ' (' + ngayNg(n) + ') tr.' + tr[n].join(', ')).join(' · ');
    const kg = Object.keys(x.kgn || {}); return kg.length ? 'không có trang PDF – số liệu từ: ' + kg.map(n => tenNg(n) + ' (' + ngayNg(n) + ')').join(', ') : ''; }
  function nguonBang(x) { const tr = x.tr || {}, kgn = x.kgn || {}, ks = [...new Set(Object.keys(tr).concat(Object.keys(kgn)))]; if (!ks.length) return '';
    const dir = (root.ADP_NCC_MC || {}).thu_muc || '';
    return `<h2 style="margin-top:10px">Nguồn catalogue NCC (để tìm lại)</h2><div class="tw"><table><thead><tr><th>Tài liệu NCC</th><th>Phát hành</th><th class="n">Trang PDF</th><th class="n">kg/m ghi</th></tr></thead><tbody>`
      + ks.map(n => `<tr><td>${esc(tenNg(n))}<div class="mut" style="font-size:11px">${esc((NG()[n] || [])[2] || '')}</div></td><td class="m">${esc(ngayNg(n))}</td><td class="n m"><b>${tr[n] ? esc(tr[n].join(', ')) : '—'}</b></td><td class="n m">${esc(kgn[n] || '—')}</td></tr>`).join('')
      + `</tbody></table></div>${x.ht ? '<div class="mut" style="font-size:12px">Hình mặt cắt lấy từ: ' + esc(x.ht) + '</div>' : ''}<div class="mut" style="font-size:11px">Thư mục file NCC: ${esc(dir)}</div>`; }
  // thẻ mặt cắt phóng to (Thư viện): hình + đủ dim + thông số NCC
  function the(x) { const kt = x.kt || [], coVT = kt.filter(d => d[2] != null);
    const dong = kt.map(d => `<tr><td>${d[0] === 'n' ? 'Ngang' : 'Đứng'}</td><td class="n m"><b>${so(d[1])}</b></td><td class="m">${d[2] != null ? so(d[2]) + ' → ' + so(d[3]) : '—'}</td><td>${{ tong: 'Tổng', thanh: 'Thành', ct: 'Chi tiết (hèm / rãnh)' }[d[4]] || d[4]}</td></tr>`).join('');
    return `<div style="display:grid;grid-template-columns:minmax(320px,1.4fr) 1fr;gap:16px;align-items:start"><div>${svg(x, { w: 560, h: 400, du: true }) || '<div class="mut">Chưa có biên dạng NCC.</div>'}</div>
      <div><div class="m" style="font-size:22px;font-weight:700">${esc(x.ma)}</div><div style="color:#88AAA6;font-weight:700;margin-bottom:8px">${esc(x.ten || '')}</div>
      <table><tbody><tr><td class="mut">NCC</td><td>${esc(x.ncc || '')}</td></tr><tr><td class="mut">Hệ</td><td>${esc(x.he || '')}</td></tr><tr><td class="mut">Dày T</td><td class="m">${esc(x.T || '')} mm${(() => { const r = dimDay(x); return !r.ts.length ? ' <span class="mut">(catalogue không ghi T – không vẽ dim)</span>' : r.ds.length ? ' <span class="mut">· đã dim trên hình</span>' : ' <span style="color:#F0A06B;font-weight:700">· không tìm thấy vách dày đúng T trên biên dạng – soát tay</span>'; })()}</td></tr>
      <tr><td class="mut">kg/m</td><td class="m">${x.kg != null && x.kg !== '' ? esc(x.kg) : (x.kgm || '')}${x.kg_tin ? ' <span class="mut">(' + esc(x.kg_tin) + ')</span>' : ''}</td></tr><tr><td class="mut">W × H</td><td class="m">${so(x.W)} × ${so(x.H)} mm</td></tr>
      ${x.dim ? `<tr><td class="mut">Dim trong ô catalogue</td><td class="m">${esc(x.dim)}</td></tr>` : ''}${x.mc ? `<tr><td class="mut">Mặt cắt</td><td>${esc(x.mc)}</td></tr>` : ''}${x.dung ? `<tr><td class="mut">Hình</td><td style="color:#F0A06B;font-weight:700">${esc(x.dung)}</td></tr>` : ''}${!x.svg && x.anh ? '<tr><td class="mut">Hình</td><td style="color:#F0A06B;font-weight:700">Ảnh cắt từ trang PDF NCC – tham khảo (chưa có nét DWG để đo / dim T)</td></tr>' : ''}</tbody></table>
      ${dong ? `<h2 style="margin-top:10px">Kích thước lắp ghép NCC (đo từ mép trái / mép dưới)</h2><div class="tw"><table><thead><tr><th>Hướng</th><th class="n">mm</th><th>Vị trí</th><th>Loại</th></tr></thead><tbody>${dong}</tbody></table></div>` : ''}
      ${tenKhac(x)}${cumCo(x)}${nguonBang(x)}${!coVT.length && x.dim ? '<div class="msg w">Mã này NCC chỉ in giá trị dim trong ô catalogue, chưa có vị trí – hình vẽ tổng W × H; các dim còn lại ghi ở bảng trên.</div>' : ''}</div></div>`; }
  // TÊN KHÁC giữa các catalogue NCC + TÊN NẸP ĐỔI THEO HỆ (data/ncc-ten-khac.js) · CỤM MẶT CẮT NCC có mã này (data/ncc-cum.js)
  const khoa = ma => String(ma || '').toUpperCase().replace(/^SHAL\s*/, '').replace(/^ADM\s+/, 'ADM').replace(/\s+/g, '');
  function tenKhac(x) { const t = (root.ADP_NCC_TEN || {})[khoa(x.ma)]; if (!t) return '';
    return (t.dao ? `<div class="msg e" style="margin:8px 0"><b>⚠ TÊN NẸP ĐỔI THEO HỆ – chọn đúng theo hệ đang làm:</b><br>${esc(t.dao).replace(/ \| /g, '<br>')}</div>` : '')
      + (t.khac ? `<div class="msg w" style="margin:8px 0"><b>Tên khác ở catalogue NCC:</b> ${t.khac.map(k => esc(k[0]) + ' <span style="color:#3A3C42">(' + esc(k[1]) + ')</span>').join(' · ')}</div>` : ''); }
  function cumCo(x) { const k = khoa(x.ma), ds = (root.ADP_NCC_CUM || []).filter(c => c.ma.includes(k) || (c.kho || []).includes(k)); if (!ds.length) return '';
    const C = (root.ADP_NCC_CAT || {}).vp || {}, heCua = c => { const dem = {}; c.ma.forEach(m => { const h = String((C[m] || [])[2] || '').split('|')[0].trim(); if (h) dem[h] = (dem[h] || 0) + 1; }); return Object.keys(dem).sort((a, b) => dem[b] - dem[a])[0] || c.tieu; };
    return `<h2 style="margin-top:10px">Cụm mặt cắt NCC có mã này (${ds.length})</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">`
      + ds.map((c, i) => `<button type="button" data-cum-anh="${esc(c.anh)}" data-cum-ma="${esc(c.ma.join(','))}" data-cum-tieu="${esc(c.nguon + ' tr. ' + c.trang + ' · ' + heCua(c))}" style="background:#fff;border:1px solid #38393E;border-radius:8px;padding:4px;cursor:pointer;text-align:left;color:#1E1E20"><img src="${esc(c.anh)}" loading="lazy" style="width:100%;height:110px;object-fit:contain;display:block"><div style="font-size:11px;font-weight:700">${esc(c.nguon)} tr. ${c.trang}</div><div style="font-size:11px;color:#5A5C63">${esc(heCua(c)).slice(0, 60)}</div><div style="font-size:11px;color:#5A5C63">${c.ma.length} mã: ${esc(c.ma.slice(0, 6).join(', '))}${c.ma.length > 6 ? '…' : ''}</div></button>`).join('') + '</div>'; }
  // bấm ô cụm → xem trang phóng to + danh sách mã (mã đang xem tô đậm)
  if (typeof document !== 'undefined') document.addEventListener('click', e => { const b = e.target.closest('[data-cum-anh]'); if (!b) return; e.preventDefault();
    const o = document.createElement('div'); o.className = 'hoi-nen'; o.style.zIndex = 100001;
    o.innerHTML = `<div class="hoi" style="max-width:1200px;width:96%;max-height:94vh;overflow:auto;background:#fff;color:#1E1E20"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${esc(b.dataset.cumTieu)}</b><button class="btn" data-dong>Đóng</button></div><div style="font-size:12px;margin:6px 0">Mã trên trang: ${esc(b.dataset.cumMa).split(',').map(m => '<span class="m" style="margin-right:8px">' + m + '</span>').join('')}</div><img src="${esc(b.dataset.cumAnh)}" style="width:100%;display:block"><div class="mut" style="font-size:11px;margin-top:4px">Ảnh trang PDF catalogue NCC Việt Pháp (chỉ đọc) – cụm mặt cắt lắp ghép chuẩn của hệ</div></div>`;
    o.onclick = ev => { if (ev.target === o || ev.target.closest('[data-dong]')) o.remove(); }; document.body.appendChild(o); });  function moThe(x) { const o = document.createElement('div'); o.className = 'hoi-nen'; o.innerHTML = `<div class="hoi the-mc" style="max-width:1040px;width:96%;max-height:92vh;overflow:auto;background:#1E1E20;color:#EDEDEF">${the(x)}<div class="bar" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" data-dong>Đóng</button></div></div>`;
    const dong = () => { o.remove(); document.removeEventListener('keydown', ph); }, ph = e => { if (e.key === 'Escape') dong(); };
    o.onclick = e => { if (e.target === o || e.target.closest('[data-dong]')) dong(); }; document.addEventListener('keydown', ph); document.body.appendChild(o); }
  root.ADPMatCat = { svg, the, moThe, nguonNgan, chuanKt, dimDay, tDs };
})(typeof window !== 'undefined' ? window : globalThis);
