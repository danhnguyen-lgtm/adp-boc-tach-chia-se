// 2.8 LÃI LỖ THỰC TẾ THEO DỰ ÁN (19/12/2026) – ý tưởng từ bài "tại sao làm nhôm bị lỗ dù đã tính % lợi nhuận".
// Dự toán (BOM × đơn giá DM GIA, tính theo MÉT CẮT) ↔ thực tế (cây nhôm phải mua theo list cắt + chi phí anh nhập).
// Không tự bịa giá: ô trống = chưa có số. Dữ liệu lưu trong dự án: P.lai_lo = { ban, dt:{}, tt:{} }.
(function () {
  const HM = [
    ['nhom', 'Nhôm (mua theo cây)', 'dự toán = BOM mét cắt × kg/m × đơn giá; thực tế gợi ý = mét cây list cắt'],
    ['kinh', 'Kính', 'theo m² BOM'],
    ['pk', 'Phụ kiện + vật tư', 'theo BOM'],
    ['kinh_vo', 'Kính vỡ / làm lại', 'phát sinh'],
    ['pk_ps', 'Phụ kiện phát sinh / thiếu', 'phát sinh'],
    ['nc_xuong', 'Nhân công xưởng', ''],
    ['lap_dat', 'Lắp đặt công trình', ''],
    ['van_chuyen', 'Vận chuyển', ''],
    ['khac', 'Chi phí khác (bảo hành, sửa…)', '']
  ];
  const so = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : null; };

  function haoHutNhom(ctx) {
    const { P, TONG, D, E } = ctx; let R = null; try { R = window.ADPExport.chayLC(P, TONG); } catch (x) { return { loi: x.message, ds: [] }; }
    const bg = E.baoGia(TONG, D, { giaNhomKg: ctx.giaNhom() });
    const kgm = {}; bg.rows.filter(r => r.nd === 'NHOM').forEach(r => { const m = String(r.ghi).match(/([\d.]+)\s*m\s*×\s*([\d.]+)/); if (m) kgm[String(r.ma).replace(/^SHAL/, '')] = +m[2]; });
    const g = {};
    R.kq.forEach(k => { const ma = String(k.ma).replace(/^SHAL/, ''); const o = g[ma] = g[ma] || { ma, metCat: 0, metMoi: 0, metTon: 0, phe: 0, dc: 0 }; const m = k.dai * k.cay / 1000; if (k.loai === 'TỒN') o.metTon += m; else o.metMoi += m; o.metCat += k.sumL / 1000; });
    (R.dc || []).forEach(d => { const ma = String(d.ma).replace(/^SHAL/, ''); if (g[ma]) g[ma].dc += (d.dai || d.len || 0) * (d.sl || 1) / 1000; });
    const ds = Object.values(g).map(o => { o.kgm = kgm[o.ma] || null; o.hao = o.metMoi + o.metTon - o.metCat; o.phe = Math.max(0, o.hao - o.dc); o.pct = o.metCat ? o.hao / o.metCat : 0; o.kgHao = o.kgm ? o.hao * o.kgm : null; return o; }).sort((a, b) => (b.kgHao || 0) - (a.kgHao || 0));
    return { ds, bg, R };
  }

  function render(el, ctx) {
    const { P, fmt, esc } = ctx; const L = P.lai_lo = P.lai_lo || { ban: '', dt: {}, tt: {} }; L.dt = L.dt || {}; L.tt = L.tt || {};
    const H = haoHutNhom(ctx), gN = ctx.giaNhom() || 0, bg = H.bg;
    const tong = H.ds.reduce((s, o) => ({ cat: s.cat + o.metCat, mua: s.mua + o.metMoi, ton: s.ton + o.metTon, hao: s.hao + o.hao, dc: s.dc + o.dc, kg: s.kg + (o.kgHao || 0), kgCat: s.kgCat + (o.kgm ? o.metCat * o.kgm : 0) }), { cat: 0, mua: 0, ton: 0, hao: 0, dc: 0, kg: 0, kgCat: 0 });
    // dự toán gợi ý từ báo giá (chỉ khi có đơn giá thật)
    const goiY = { nhom: bg && bg.tNhom ? bg.tNhom : null, kinh: bg && bg.tKinh ? bg.tKinh : null, pk: bg && bg.tVt ? bg.tVt : null };
    const goiYTT = { nhom: gN && tong.kgCat ? (tong.kgCat + tong.kg) * gN : null };
    const dtv = k => so(L.dt[k]) != null ? so(L.dt[k]) : goiY[k] != null ? goiY[k] : null;
    const ttv = k => so(L.tt[k]) != null ? so(L.tt[k]) : goiYTT[k] != null ? goiYTT[k] : null;
    const rows = HM.map(([k, ten, ghi]) => { const a = dtv(k), b = ttv(k), c = b != null && (a != null || b > 0) ? b - (a || 0) : null, p = a ? c / a : null; return { k, ten, ghi, a, b, c, p, roRi: c != null && (c > 0 && (p == null || p > 0.05)) }; });
    const sA = rows.reduce((s, r) => s + (r.a || 0), 0), sB = rows.reduce((s, r) => s + (r.b != null ? r.b : (r.a || 0)), 0), ban = so(L.ban);
    const laiDT = ban != null ? ban - sA : null, laiTT = ban != null ? ban - sB : null;
    const f0 = v => v == null ? '—' : fmt(v), pc = v => v == null ? '—' : (v > 0 ? '+' : '') + fmt(v * 100, 1) + '%';
    const mau = v => v == null ? '' : v > 0.0005 ? 'style="color:#A9474F;font-weight:700"' : v < -0.0005 ? 'style="color:#1E8E4E;font-weight:700"' : '';
    const roRi = rows.filter(r => r.roRi);
    el.innerHTML = `<h1>Lãi lỗ thực tế</h1><div class="sub">So <b>dự toán</b> (BOM × đơn giá – báo giá thường tính theo mét cắt) với <b>thực tế</b> (cây nhôm phải mua theo list cắt + chi phí anh nhập). Ô trống = chưa có số, không tự điền giá.</div>
      <div class="kpi"><div><b>${fmt(tong.hao, 1)} m</b><span>Nhôm hao hụt (cây mua − mét cắt) · ${tong.cat ? fmt(tong.hao / tong.cat * 100, 1) : '—'}%</span></div>
        <div><b>${fmt(tong.kg, 1)} kg</b><span>Khối lượng hao hụt${gN ? ' ≈ ' + fmt(tong.kg * gN) + ' đ' : ' · chưa có giá nhôm'}</span></div>
        <div><b>${f0(laiDT)}</b><span>Lãi dự toán (đ)${ban != null && ban ? ' · ' + fmt(laiDT / ban * 100, 1) + '%' : ''}</span></div>
        <div><b ${laiTT != null && laiDT != null && laiTT < laiDT ? 'style="color:#A9474F"' : ''}>${f0(laiTT)}</b><span>Lãi thực tế (đ)${ban != null && ban ? ' · ' + fmt(laiTT / ban * 100, 1) + '%' : ''}</span></div></div>
      ${roRi.length ? `<div class="msg e"><b>Rò rỉ lợi nhuận (${roRi.length}):</b> ${roRi.map(r => esc(r.ten) + ' ' + (r.p == null ? 'phát sinh' : pc(r.p)) + ' (' + fmt(r.c) + ' đ)').join(' · ')}</div>` : ''}
      ${tong.cat && !gN ? '<div class="msg w">Chưa có đơn giá nhôm (đ/kg) – tiền hao hụt và gợi ý chi phí nhôm thực tế chưa tính được. Khai báo ở Thư viện → 3.4 Đơn giá.</div>' : ''}
      <div class="card"><h2>1 · Chi phí: dự toán ↔ thực tế</h2>
        <div style="display:flex;gap:10px;align-items:center;margin:4px 0 10px"><label class="lb" for="ll-ban">GIÁ TRỊ HỢP ĐỒNG (đ, trước VAT)</label><input id="ll-ban" data-ll="ban" value="${esc(L.ban || '')}" placeholder="anh nhập" style="width:180px;text-align:right"></div>
        <div class="tw"><table><thead><tr><th>Hạng mục</th><th class="n">Dự toán (đ)</th><th class="n">Thực tế (đ)</th><th class="n">Chênh (đ)</th><th class="n">%</th><th>Ghi chú</th></tr></thead><tbody>
        ${rows.map(r => `<tr${r.roRi ? ' style="background:rgba(169,71,79,.16)"' : ''}><td><b>${esc(r.ten)}</b></td>
          <td class="n"><input data-ll="dt:${r.k}" value="${esc(L.dt[r.k] || '')}" placeholder="${goiY[r.k] != null ? fmt(goiY[r.k]) : '—'}" style="width:130px;text-align:right"></td>
          <td class="n"><input data-ll="tt:${r.k}" value="${esc(L.tt[r.k] || '')}" placeholder="${goiYTT[r.k] != null ? fmt(goiYTT[r.k]) : '—'}" style="width:130px;text-align:right"></td>
          <td class="n" ${mau(r.c)}>${f0(r.c)}</td><td class="n" ${mau(r.p)}>${pc(r.p)}</td><td class="mut">${esc(r.ghi)}${(so(L.dt[r.k]) == null && goiY[r.k] != null) || (so(L.tt[r.k]) == null && goiYTT[r.k] != null) ? ' · <i>số mờ = gợi ý từ BOM / list cắt</i>' : ''}</td></tr>`).join('')}
        <tr class="tong"><td><b>TỔNG</b></td><td class="n"><b>${fmt(sA)}</b></td><td class="n"><b>${fmt(sB)}</b></td><td class="n" ${mau(sB - sA)}><b>${fmt(sB - sA)}</b></td><td class="n">${sA ? pc((sB - sA) / sA) : '—'}</td><td class="mut">Thực tế trống thì lấy bằng dự toán</td></tr></tbody></table></div></div>
      <div class="card"><h2>2 · Hao hụt nhôm theo list cắt (nguồn lỗ hay bị bỏ sót)</h2>
        <div class="mut" style="margin-bottom:6px">Báo giá tính kg theo mét cắt; thực tế phải mua nguyên cây → phần đầu thừa + DC + mạch cắt là chi phí thật. DC chỉ thu hồi được khi dùng lại ở đợt sau.</div>
        ${H.loi ? `<div class="msg e">${esc(H.loi)}</div>` : `<div class="tw"><table><thead><tr><th>Mã</th><th class="n">Mét cắt (BOM)</th><th class="n">Mét cây MỚI</th><th class="n">Mét TỒN dùng</th><th class="n">Hao hụt (m)</th><th class="n">trong đó DC (m)</th><th class="n">Hao hụt %</th><th class="n">kg/m</th><th class="n">kg hao hụt</th><th class="n">Tiền (đ)</th></tr></thead><tbody>
        ${H.ds.map(o => `<tr><td class="nw"><b>${esc(o.ma)}</b></td><td class="n">${fmt(o.metCat, 2)}</td><td class="n">${fmt(o.metMoi, 2)}</td><td class="n">${fmt(o.metTon, 2)}</td><td class="n">${fmt(o.hao, 2)}</td><td class="n">${fmt(o.dc, 2)}</td><td class="n" ${o.pct > 0.08 ? 'style="color:#A9474F;font-weight:700"' : ''}>${fmt(o.pct * 100, 1)}%</td><td class="n">${o.kgm ? fmt(o.kgm, 3) : '—'}</td><td class="n">${o.kgHao != null ? fmt(o.kgHao, 2) : '—'}</td><td class="n">${gN && o.kgHao != null ? fmt(o.kgHao * gN) : '—'}</td></tr>`).join('')}
        <tr class="tong"><td><b>TỔNG</b></td><td class="n"><b>${fmt(tong.cat, 2)}</b></td><td class="n"><b>${fmt(tong.mua, 2)}</b></td><td class="n">${fmt(tong.ton, 2)}</td><td class="n"><b>${fmt(tong.hao, 2)}</b></td><td class="n">${fmt(tong.dc, 2)}</td><td class="n">${tong.cat ? fmt(tong.hao / tong.cat * 100, 1) + '%' : '—'}</td><td></td><td class="n"><b>${fmt(tong.kg, 2)}</b></td><td class="n">${gN ? fmt(tong.kg * gN) : '—'}</td></tr></tbody></table></div>
        <div class="mut">Hao hụt % đỏ khi > 8 %. Giảm hao hụt: đổi dải cây ở 2.6 List cắt, dùng DC tồn, gom đợt.</div>`}</div>
      <div class="card"><h2>3 · Kiểm soát lỗ – việc cần làm</h2><ul style="margin:4px 0 0 18px;line-height:1.7">
        <li>Báo giá phải cộng <b>hao hụt nhôm</b> (mục 2) – không chỉ mét cắt × kg/m.</li>
        <li>Đơn giá thiếu ở Báo giá = dự toán thấp hơn thực tế: bổ sung ở Thư viện 3.4 trước khi chốt giá.</li>
        <li>Ghi chi phí phát sinh (kính vỡ, PK thiếu, sửa) ngay khi xảy ra – dự án sau tính dự phòng theo số thật.</li>
        <li>Nhân công, lắp đặt, vận chuyển: báo giá thường bỏ qua – so số thực tế dự án cũ để đặt %.</li></ul></div>`;
    el.oninput = null;
    el.onchange = e => { const i = e.target.closest('[data-ll]'); if (!i) return; const k = i.dataset.ll; if (k === 'ban') L.ban = i.value.trim(); else { const [a, b] = k.split(':'); L[a][b] = i.value.trim(); } ctx.save(); render(el, ctx); };
  }
  window.ADPLaiLo = { render, haoHutNhom };
})();
