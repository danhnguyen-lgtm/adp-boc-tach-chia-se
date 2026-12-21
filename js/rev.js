/* LỊCH SỬ REV TỪNG DỰ ÁN (anh yêu cầu 19/12/2026: "các REV của dự án phải được lưu trong dự án để lấy lại bản cũ khi muốn").
 *
 * - Mỗi dự án 1 file code: data/rev-<gc|thau>-<id dự án>-data.js  (window.ADP_REV_FILE = { du_an, ten, ds: [REV…] }).
 *   Ghi qua máy chủ local (PUT api/luu-code – tự giữ 30 bản sao lưu trong data/_sao_luu). Không chạy máy chủ → localStorage.
 * - Một REV = { ma, loai, luc, ghi, thu_muc, rev, tom: {bo, nhom_m, doan, kinh_tam, kinh_m2, pk, loi}, bam, data: <toàn bộ dự án> }.
 * - Đánh số: REV00, REV01… = bản PHÁT HÀNH (khoá hồ sơ). Bản lưu giữa 2 lần phát hành: REV01.1, REV01.2… (nháp hướng tới REV01).
 * - Tự lưu: khi PHÁT HÀNH, khi XUẤT hồ sơ (bỏ qua nếu nội dung trùng REV gần nhất), TRƯỚC KHI KHÔI PHỤC (khôi phục cũng hoàn tác được).
 *   Lưu tay: nút "Lưu REV" kèm ghi chú. Giữ mọi bản PHÁT HÀNH + LƯU TAY; bản tự động giữ 25 gần nhất.
 * - Khôi phục: thay nội dung dự án bằng REV (giữ id, tên dự án, dòng mốc / số Rev / khoá hiện tại), ghi mốc KHOI_PHUC.
 *   Mở thành bản sao: tạo dự án mới từ REV để xem / so mà không đụng dự án đang làm.
 */
(function (root) {
  'use strict';
  const LOAI = { PHAT_HANH: ['Phát hành', '#3F7E78'], XUAT: ['Xuất hồ sơ', '#7E5CB0'], TAY: ['Lưu tay', '#138A97'], TRUOC_KP: ['Tự lưu trước khôi phục', '#C8701F'] };
  const GIU_TU_DONG = 25;
  const cache = {};   // khoá file → { ds }
  const p2 = n => String(n).padStart(2, '0');
  const clone = x => JSON.parse(JSON.stringify(x));
  const tenFile = (m, id) => 'rev-' + (m === 'gc' ? 'gc' : 'thau') + '-' + String(id || 'x').toLowerCase().replace(/[^a-z0-9]/g, '') + '-data.js';
  // nội dung so trùng: bỏ trường tự sinh / trạng thái
  const sach = x => { const y = Object.assign({}, x); ['sua_luc', 'tt_kiem', 'moc', 'rev', 'khoa', '_luc_code', 'rev_lay'].forEach(k => delete y[k]); y.he_list = (x.he_list || []).map(h => Object.assign({}, h)); return y; };
  function bam(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  const bamDA = x => bam(JSON.stringify(sach(x)));

  async function coMay() { try { return (await fetch('api/ping', { cache: 'no-store' })).ok; } catch (e) { return false; } }
  async function doc(m, id) { const f = tenFile(m, id); if (cache[f]) return cache[f];
    let o = null;
    try { const r = await fetch('data/' + f + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) { const t = await r.text(), i = t.indexOf('= '), j = t.lastIndexOf(';'); if (i > 0 && j > i) o = JSON.parse(t.slice(i + 2, j)); } } catch (e) { o = null; }
    if (!o) { try { o = JSON.parse(localStorage.getItem('adp_' + f) || 'null'); } catch (e) { o = null; } }
    cache[f] = o && Array.isArray(o.ds) ? o : { ds: [] }; if (doiSoCu(cache[f])) cache[f]._doiSo = 1; return cache[f]; }
  async function ghi(m, P, o) { const f = tenFile(m, P.id); o.du_an = P.id; o.ten = P.ten || ''; o.che_do = m; o._luc = new Date().toISOString(); cache[f] = o;
    const vb = '/* LỊCH SỬ REV dự án "' + String(P.ten || '').replace(/\*\//g, '') + '" – TỰ SINH bởi web ADP Bóc Tách (mục Lịch sử REV), không sửa tay. */\nwindow.ADP_REV_FILE = ' + JSON.stringify(o) + ';\n';
    if (await coMay()) { const j = await (await fetch('api/luu-code?f=' + encodeURIComponent(f), { method: 'PUT', body: vb, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })).json(); if (!j.ok) throw new Error(j.loi || 'không ghi được ' + f); return 'data/' + f; }
    localStorage.setItem('adp_' + f, JSON.stringify(o)); return 'trình duyệt (chưa chạy máy chủ local)'; }

  // tóm tắt số liệu từ kết quả tính (TONG)
  function tomTat(P, T) { const t = { bo: 0, nhom_m: 0, doan: 0, kinh_tam: 0, kinh_m2: 0, pk: 0, loi: 0 }; if (!T) return t;
    (T.cua || []).forEach(({ door, r }) => { const sl = Number(door.sl) || 1; t.bo += sl;
      (r.nhom || []).forEach(l => { t.nhom_m += l.len * l.n * sl / 1000; t.doan += l.n * sl; });
      (r.kinh || []).forEach(g => { t.kinh_tam += (g.n || 1) * sl; t.kinh_m2 += g.w * g.h * (g.n || 1) * sl / 1e6; });
      t.pk += (r.vt || []).length; });
    t.loi = (T.loi || []).length; t.nhom_m = Math.round(t.nhom_m * 1000) / 1000; t.kinh_m2 = Math.round(t.kinh_m2 * 100) / 100; return t; }

  // mã REV mới
  // ĐÁNH SỐ LIÊN TỤC (anh gọi REV01, REV02, REV03 – 19/12/2026): mọi lần lưu = REV kế tiếp; phát hành / lưu tay / xuất = nhãn loại
  function maMoi(ds, rac) { const k = ds.concat(rac || []).map(x => +((String(x.ma).match(/^REV(\d+)$/) || [])[1] || 0)).reduce((a, b) => Math.max(a, b), 0); return 'REV' + p2(k + 1); }
  // đổi tên REV kiểu cũ (REV00.1, REV00.2 …) sang REV01, REV02 … theo thứ tự thời gian, giữ tên cũ ở ma_cu
  function doiSoCu(o) { if (!o || !o.ds.some(x => !/^REV\d+$/.test(x.ma) || x.loai === 'PHAT_HANH' && x.rev != null && !x.ma_cu && false)) return false;
    o.ds.forEach((x, i) => { const moi = 'REV' + p2(i + 1); if (x.ma !== moi) { x.ma_cu = x.ma_cu || x.ma; x.ma = moi; } }); return true; }

  /* tạo REV: ctx = { P, m (che do), TONG }. Trả về REV hoặc null (trùng nội dung với REV gần nhất – loại XUAT) */
  async function tao(ctx, loai, ghiChu, thuMuc) { const { P, m, TONG } = ctx; if (!P || !P.id) return null;
    const o = await doc(m, P.id), b = bamDA(P), cuoi = o.ds[o.ds.length - 1];
    if (loai === 'TRUOC_KP' && cuoi && cuoi.bam === b) return cuoi;   // bản hiện tại đã có trong REV gần nhất – không cần lưu thêm
    if (loai === 'XUAT' && cuoi && cuoi.bam === b) { if (thuMuc && !(cuoi.thu_muc || '').includes(thuMuc)) { cuoi.thu_muc = [cuoi.thu_muc, thuMuc].filter(Boolean).join(' · '); await ghi(m, P, o); } return null; }
    const lay = P.rev_lay && Object.keys(P.rev_lay).length ? clone(P.rev_lay) : null;
    if (!ghiChu && lay) ghiChu = 'lấy lại từ REV cũ: ' + Object.values(lay).map(v => v.ky + ' ← ' + v.ma + (v.sao ? ' (bản sao)' : '')).join(', ');
    const r = { ma: maMoi(o.ds, o.rac), loai, luc: new Date().toISOString(), ghi: ghiChu || '', thu_muc: thuMuc || '', rev: P.rev == null ? null : P.rev, tom: tomTat(P, TONG), bam: b, data: clone(P), lay };
    if (r.data) delete r.data.rev_lay;
    // hệ nhôm – công thức lưu 1 lần mỗi phiên bản (o.he[bam]); REV chỉ trỏ '#bam' → file không phình (1 REV ≈ 500 KB nếu chép hệ thư viện)
    o.he = o.he || {}; o.ds.concat([r]).forEach(x => { if (x.data && Array.isArray(x.data.he_list)) { const hk = bam(JSON.stringify(x.data.he_list)); if (!o.he[hk]) o.he[hk] = x.data.he_list; x.data.he_list = '#' + hk; } });
    o.ds.push(r);
    const tuDong = o.ds.filter(x => x.loai === 'XUAT' || x.loai === 'TRUOC_KP'); if (tuDong.length > GIU_TU_DONG) { const bo = new Set(tuDong.slice(0, tuDong.length - GIU_TU_DONG)); o.ds = o.ds.filter(x => !bo.has(x)); }
    if (o.he) { const dung = new Set(o.ds.map(x => String((x.data || {}).he_list || '').replace(/^#/, ''))); Object.keys(o.he).forEach(k => { if (!dung.has(k)) delete o.he[k]; }); }
    r.noi_luu = await ghi(m, P, o); try { root.dispatchEvent(new CustomEvent('adp:rev', { detail: r })); } catch (e) { } return r; }

  // dữ liệu đầy đủ của 1 REV (mở lại hệ nhôm từ o.he)
  function duLieu(o, r) { const x = clone(r.data); if (typeof x.he_list === 'string' && x.he_list[0] === '#') x.he_list = clone((o.he || {})[x.he_list.slice(1)] || []); return x; }
  // so khác biệt REV ↔ hiện tại
  const TRUONG = [['ky_hieu', 'Ký hiệu'], ['w', 'W'], ['h', 'H'], ['sl', 'SL'], ['nc', 'Số cánh'], ['loai', 'Loại'], ['he', 'Hệ'], ['kinh', 'Kính'], ['pk', 'Phụ kiện'], ['op_chan', 'Ốp chân'], ['mo', 'Chiều mở']];
  function soSanh(cu, moi) { const kq = { them: [], bo: [], sua: [], duAn: [] };
    const k = d => d.id || d.ky_hieu, mc = new Map((cu.doors || []).map(d => [k(d), d])), mm = new Map((moi.doors || []).map(d => [k(d), d]));
    mm.forEach((d, id) => { if (!mc.has(id)) kq.them.push(d.ky_hieu || id); });
    mc.forEach((d, id) => { if (!mm.has(id)) { kq.bo.push(d.ky_hieu || id); return; } const n = mm.get(id), ds = [];
      TRUONG.forEach(([f, t]) => { const a = d[f], b = n[f]; if (String(a == null ? '' : a) !== String(b == null ? '' : b)) ds.push(t + ': ' + (a == null || a === '' ? '–' : a) + ' → ' + (b == null || b === '' ? '–' : b)); });
      ['doi_ma', 'doi_ct', 'doi_goc', 'doi_dai', 'doi_ten', 'rc', 'chia', 'o'].forEach(f => { if (JSON.stringify(d[f] || null) !== JSON.stringify(n[f] || null)) ds.push({ doi_ma: 'đổi mã', doi_ct: 'đổi công thức', doi_goc: 'đổi góc cắt', doi_dai: 'đổi dài', doi_ten: 'đổi tên thanh', rc: 'bề rộng cánh', chia: 'chia ô', o: 'ô con' }[f] + ' khác'); });
      const con = Object.keys(Object.assign({}, d, n)).filter(f => !TRUONG.some(x => x[0] === f) && !/^(doi_ma|doi_ct|doi_goc|doi_dai|doi_ten|rc|chia|o|id)$/.test(f) && JSON.stringify(d[f]) !== JSON.stringify(n[f]));
      if (con.length) ds.push('khác: ' + con.slice(0, 6).join(', ') + (con.length > 6 ? '…' : ''));
      if (ds.length) kq.sua.push({ bo: n.ky_hieu || id, ds }); });
    const ten = { ten: 'Tên dự án', dia_chi: 'Địa chỉ', kinh: 'Kính mặc định', pk: 'Phụ kiện mặc định', lc: 'Thông số list cắt', so_hsgc: 'Số HSGC' };
    Object.keys(ten).forEach(f => { if (JSON.stringify(cu[f] || null) !== JSON.stringify(moi[f] || null)) kq.duAn.push(ten[f]); });
    const he = x => JSON.stringify((x.he_list || []).map(h => [h.id, h.rules]));
    if (he(cu) !== he(moi)) kq.duAn.push('Hệ nhôm / công thức');
    return kq; }

  /* ---------- giao diện: trang Lịch sử REV ---------- */
  async function render(el, ctx) {
    const { P, m, TONG, esc, fmt } = ctx; if (!P) { el.innerHTML = '<h1>Lịch sử REV</h1><div class="msg w">Chưa mở dự án.</div>'; return; }
    el.innerHTML = `<h1><span class="gp">Lịch sử</span> REV</h1><p class="mut">Đang đọc lịch sử REV của dự án…</p>`;
    const o = await doc(m, P.id), may = await coMay(), cur = tomTat(P, TONG), bNow = bamDA(P);
    const lucVN = s => s ? new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
    const so = (a, b, d) => { const dd = Math.round((b - a) * 1000) / 1000; return fmt(a, d) + (dd ? ` <span style="color:${dd > 0 ? '#1E8E4E' : '#C8463A'}">(${dd > 0 ? '+' : ''}${fmt(dd, d)})</span>` : ''); };
    const ds = [...o.ds].reverse();
    const dong = ds.map(r => { const t = r.tom || {}, L = LOAI[r.loai] || [r.loai, '#6B6C72'], trung = r.bam === bNow;
      return `<tr data-rev="${esc(r.ma)}"><td class="nw" style="vertical-align:top"><div class="m" style="font-size:15px;font-weight:800">${esc(r.ma)}</div><span class="pill" style="background:${L[1]};color:#fff;font-size:11px">${esc(L[0])}</span>${trung ? ' <span class="pill ok" style="font-size:11px" title="Nội dung trùng dự án hiện tại">= hiện tại</span>' : ''}<div class="mut m" style="font-size:11px;margin-top:3px">${esc(lucVN(r.luc))}</div></td>`
        + `<td style="vertical-align:top;min-width:160px">${esc(r.ghi || '') || '<span class="mut">–</span>'}${r.lay ? '<div style="margin-top:3px">' + Object.values(r.lay).map(v => '<span class="rv-dau rv-lay">⟲ ' + esc(v.ky) + ' ← <b>' + esc(v.ma) + '</b>' + (v.sao ? ' (sao)' : '') + (v.sua ? ' · ' + esc(v.sua) : '') + '</span>').join(' ') + '</div>' : ''}${r.ma_cu ? '<div class="mut m" style="font-size:10px">tên cũ ' + esc(r.ma_cu) + '</div>' : ''}${r.thu_muc ? `<div class="mut m" style="font-size:11px;margin-top:3px;word-break:break-all">📂 ${esc(r.thu_muc)}</div>` : ''}</td>`
        + `<td class="m" style="vertical-align:top;font-size:12px;line-height:1.55;white-space:nowrap">${t.bo || 0} bộ · ${t.loi ? '<b style="color:#C8463A">' + t.loi + ' lỗi</b>' : '0 lỗi'}<br>Nhôm ${so(t.nhom_m || 0, cur.nhom_m, 3)} m · ${t.doan || 0} đoạn<br>Kính ${t.kinh_tam || 0} tấm · ${fmt(t.kinh_m2 || 0, 2)} m²</td>`
        + `<td style="vertical-align:top;width:1%"><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;min-width:150px"><button class="btn sm" data-rv="so">So sánh</button><button class="btn sm pri" data-rv="kp">Khôi phục</button><button class="btn sm" data-rv="sao" title="Mở REV thành dự án bản sao để xem">Bản sao</button><button class="btn sm" data-rv="json" title="Tải REV ra file JSON">⬇ JSON</button>${r.loai === 'PHAT_HANH' ? '' : '<button class="btn sm dan" data-rv="xoa" style="grid-column:1/3" title="Xoá REV (ghi lý do – lấy lại được ở mục Đã xoá)">✕ Xoá REV</button>'}</div></td></tr>`
        + `<tr class="rv-ss" data-ss="${esc(r.ma)}" style="display:none"><td colspan="4"></td></tr>`; }).join('');    const cuoi = o.ds[o.ds.length - 1], doiSau = cuoi && cuoi.bam !== bNow;
    el.innerHTML = `<h1><span class="gp">Lịch sử</span> REV</h1>
      <p class="mut">Mỗi REV là ảnh chụp TOÀN BỘ dự án (bộ cửa, kích thước, chia ô, đổi mã, hệ nhôm – công thức, thông số list cắt). Đánh số liên tục <b>REV01, REV02, REV03…</b>; loại ghi ở nhãn (🔒 phát hành · lưu tay · 📂 xuất hồ sơ · ↺ trước khôi phục). REV xoá có lý do vào mục 🗑 Đã xoá, lấy lại được. Tự lưu khi phát hành, khi xuất hồ sơ và trước mỗi lần khôi phục – khôi phục nhầm vẫn lấy lại được.</p>
      <div class="card"><h2>Lưu REV mới · ${esc(P.ten || '')}</h2>
        <div class="bar"><input id="rv-ghi" placeholder="Ghi chú REV (vd: đổi kính S7 sang 10 ly theo KS ngày …)" style="min-width:360px;flex:1"><button class="btn pri" id="rv-luu">＋ Lưu REV</button></div>
        <div class="mut m" style="font-size:12px">Hiện tại: ${cur.bo} bộ · nhôm ${fmt(cur.nhom_m, 3)} m · ${cur.doan} đoạn · kính ${cur.kinh_tam} tấm / ${fmt(cur.kinh_m2, 2)} m² · ${cur.loi} lỗi
          ${cuoi ? (doiSau ? ` · <b style="color:#C8701F">đã sửa sau ${esc(cuoi.ma)}</b>` : ` · <b style="color:#1E8E4E">trùng ${esc(cuoi.ma)}</b>`) : ' · <b>chưa có REV nào</b>'} · nơi lưu: <b>${may ? 'data/' + esc(tenFile(m, P.id)) : 'trình duyệt (chưa chạy máy chủ local)'}</b></div></div>
      <div class="card"><h2>Các REV (${o.ds.length})</h2>
        <div class="bar rv-loc"><input id="rv-tim" placeholder="🔍 Lọc REV: gõ mã (REV01), ghi chú, thư mục, ngày…" style="min-width:260px;flex:1">${[["", "Tất cả"]].concat(Object.keys(LOAI).filter(k => o.ds.some(x => x.loai === k)).map(k => [k, LOAI[k][0]])).map(([k, t]) => `<button class="btn sm${k === "" ? " pri" : ""}" data-rv-loai="${k}">${esc(t)} <span class="m">${k ? o.ds.filter(x => x.loai === k).length : o.ds.length}</span></button>`).join("")}<span class="mut m" id="rv-dem"></span></div>
        <div class="tw" style="overflow-x:visible"><table data-loc="0" style="width:100%;table-layout:auto"><thead><tr><th style="width:140px">REV · loại · lúc</th><th>Ghi chú · thư mục hồ sơ</th><th>Số liệu (Δ nhôm so hiện tại)</th><th>Thao tác</th></tr></thead>
        <tbody>${dong || '<tr><td colspan="4" class="mut">Chưa có REV. Bấm “Lưu REV” để lưu bản hiện tại làm mốc đầu tiên (REV01), hoặc phát hành / xuất hồ sơ để tự lưu.</td></tr>'}</tbody></table></div></div>`
      + ((o.rac || []).length ? `<div class="card"><h2>🗑 Đã xoá (${o.rac.length})</h2><div class="tw"><table data-loc="0" style="width:100%"><thead><tr><th>REV</th><th>Xoá lúc · lý do</th><th>Ghi chú REV</th><th></th></tr></thead><tbody>${[...o.rac].reverse().map(r => `<tr class="rv-rac"><td class="nw"><b class="m">${esc(r.ma)}</b><div class="mut m" style="font-size:11px">${esc(new Date(r.luc).toLocaleString('vi-VN'))} · ${((r.data || {}).doors || []).length} bộ</div></td><td><span class="m">${esc(new Date(r.xoa_luc).toLocaleString('vi-VN'))}</span><div><b>Lý do:</b> ${esc(r.xoa_ly_do || '')}</div></td><td class="mut">${esc(r.ghi || '')}</td><td class="nw"><button class="btn sm pri" data-rv-laylai="${esc(r.ma)}" title="Đưa REV trở lại danh sách">↺ Lấy lại</button></td></tr>`).join('')}</tbody></table></div><div class="mut" style="font-size:12px">REV đã xoá vẫn giữ trong file REV của dự án (dấu vết + lý do). Số REV không dùng lại.</div></div>` : '');
    const tim = ma => o.ds.find(x => x.ma === ma);
    /* BỘ LỌC REV (anh yêu cầu 19/12/2026): theo loại + ô tìm (mã, ghi chú, thư mục, ngày) – ẩn cả dòng so sánh đi kèm */
    let locLoai = ""; const boDau = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
    function apLoc() { const q = boDau(($("#rv-tim") || {}).value || "").split(/\s+/).filter(Boolean); let n = 0;
      el.querySelectorAll("tr[data-rev]").forEach(tr => { const r = tim(tr.dataset.rev), txt = boDau([r.ma, (LOAI[r.loai] || [r.loai])[0], r.ghi, r.thu_muc, lucVN(r.luc)].join(" ")), hien = (!locLoai || r.loai === locLoai) && q.every(w => txt.includes(w));
        tr.style.display = hien ? "" : "none"; const ss = el.querySelector(`tr[data-ss="${CSS.escape(r.ma)}"]`); if (ss && !hien) ss.style.display = "none"; if (hien) n++; });
      const d = $("#rv-dem"); if (d) d.textContent = n + " / " + o.ds.length + " REV"; }
    el.oninput = e => { if (e.target.id === "rv-tim") apLoc(); };
    el.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rvLoai != null) { locLoai = b.dataset.rvLoai; el.querySelectorAll("[data-rv-loai]").forEach(x => x.classList.toggle("pri", x === b)); apLoc(); return; }
      if (b.id === 'rv-luu') { b.disabled = true; try { const r = await tao(ctx, 'TAY', ($('#rv-ghi') || {}).value || ''); ctx.toast('Đã lưu ' + r.ma + ' → ' + r.noi_luu); } catch (x) { ctx.bao('Không lưu được REV: ' + x.message); } render(el, ctx); return; }
      if (b.dataset.rvLaylai) { try { const rl = await layLaiRev(ctx, b.dataset.rvLaylai); ctx.toast('Đã lấy lại ' + rl.ma); } catch (x) { ctx.bao(x.message); } render(el, ctx); return; }
      const tr = b.closest('tr[data-rev]'); if (!tr) return; const r = tim(tr.dataset.rev); if (!r) return; const kieu = b.dataset.rv;
      if (kieu === 'so') { const ss = el.querySelector(`tr[data-ss="${CSS.escape(r.ma)}"]`), td = ss.firstElementChild; if (ss.style.display === '') { ss.style.display = 'none'; return; }
        const k = soSanh(duLieu(o, r), P), t = r.tom || {};
        const li = [];
        if (k.them.length) li.push(`<li><b style="color:#1E8E4E">+ Thêm so với ${esc(r.ma)}:</b> ${k.them.map(esc).join(', ')}</li>`);
        if (k.bo.length) li.push(`<li><b style="color:#C8463A">− Bỏ so với ${esc(r.ma)}:</b> ${k.bo.map(esc).join(', ')}</li>`);
        k.sua.forEach(s => li.push(`<li><b>~ ${esc(s.bo)}:</b> ${s.ds.map(esc).join(' · ')}</li>`));
        if (k.duAn.length) li.push(`<li><b>Dự án:</b> ${k.duAn.map(esc).join(', ')} khác</li>`);
        td.innerHTML = `<div style="padding:6px 10px"><div class="lb">${esc(r.ma)} → HIỆN TẠI</div><ul style="margin:6px 0 4px 18px">${li.join('') || '<li class="mut">Không khác bộ cửa / thông số (chỉ khác mốc / trạng thái).</li>'}</ul>`
          + `<div class="mut m" style="font-size:12px">Nhôm ${fmt(t.nhom_m || 0, 3)} → ${fmt(cur.nhom_m, 3)} m · đoạn ${t.doan || 0} → ${cur.doan} · kính ${t.kinh_tam || 0} → ${cur.kinh_tam} tấm · bộ ${t.bo || 0} → ${cur.bo}</div></div>`;
        ss.style.display = ''; return; }
      if (kieu === 'xoa') { const ly = ctx.hoiLyDo ? await ctx.hoiLyDo('Xoá ' + r.ma + ' (' + new Date(r.luc).toLocaleString('vi-VN') + ')' + (r.ghi ? '\n“' + r.ghi + '”' : '') + '?\nREV chuyển vào mục ĐÃ XOÁ (lấy lại được). Dự án hiện tại không đổi.', 'Đồng ý xoá ' + r.ma) : null; if (!ly) return;
        try { await xoaRev(ctx, r.ma, ly); ctx.toast('Đã xoá ' + r.ma + ' – lý do: ' + ly); } catch (x) { ctx.bao(x.message); } render(el, ctx); return; }
      if (kieu === 'json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Object.assign({}, r, { data: duLieu(o, r) }), null, 1)], { type: 'application/json' })); a.download = (P.ten || 'du_an').replace(/[^\w\-]+/g, '_') + '_' + r.ma + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return; }
      if (kieu === 'sao') { const ok = await ctx.hoi('Mở ' + r.ma + ' thành DỰ ÁN BẢN SAO riêng để xem / so (dự án "' + (P.ten || '') + '" giữ nguyên)?', 'Mở bản sao'); if (!ok) return;
        const x = duLieu(o, r); x.ten = (P.ten || 'Dự án') + ' – ' + r.ma + ' (bản xem)'; delete x.khoa; x.moc = [{ ma: 'NHAP', luc: new Date().toISOString(), ghi: 'mở từ ' + r.ma + ' của ' + (P.ten || '') }]; ctx.taoDuAn(x); return; }
      if (kieu === 'kp') { if (P.khoa) { ctx.bao('Hồ sơ đang KHOÁ (đã phát hành Rev ' + P.rev + '). Mở sửa đổi Rev ' + ((P.rev || 0) + 1) + ' ở 2.1 Dự án (ghi lý do) rồi mới khôi phục.'); return; }
        const ok = await ctx.hoi('Khôi phục ' + r.ma + ' (' + lucVN(r.luc) + ') vào dự án "' + (P.ten || '') + '"?\nBản hiện tại sẽ TỰ LƯU thành REV trước khôi phục – muốn quay lại vẫn được.', 'Khôi phục'); if (!ok) return;
        try { await tao(ctx, 'TRUOC_KP', 'tự lưu trước khi khôi phục ' + r.ma); } catch (x) { ctx.bao('Không tự lưu được bản hiện tại – dừng khôi phục: ' + x.message); return; }
        const giu = { id: P.id, ten: P.ten, moc: (P.moc || []).concat([{ ma: 'KHOI_PHUC', luc: new Date().toISOString(), ghi: 'khôi phục ' + r.ma }]), rev: P.rev, khoa: false };
        ctx.datLai(Object.assign(duLieu(o, r), giu)); ctx.toast('Đã khôi phục ' + r.ma); render(el, ctx); } };
    function $(s) { return el.querySelector(s); }
    // chọn từ ô REV ở menu trái → tô dòng, mở sẵn phần so sánh, cuộn tới (anh chọn Khôi phục / Mở bản sao ngay tại dòng)
    if (ctx.chon) { const tr = el.querySelector(`tr[data-rev="${CSS.escape(ctx.chon)}"]`); ctx.chon = ''; if (tr) { tr.classList.add('rv-chon'); const b = tr.querySelector('[data-rv="so"]'); if (b) b.click(); setTimeout(() => tr.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50); } }
  }
  /* ===== DẤU VẾT REV TỪNG BỘ (anh yêu cầu 19/12/2026: "các lần thay đổi REV phải có dấu vết chỗ đó") =====
     Đi qua các REV theo thời gian: bộ xuất hiện lần đầu ở REV đầu = GỐC; xuất hiện ở REV sau = THÊM; nội dung đổi = SỬA (kèm danh sách đổi);
     biến mất = BỎ. So hiện tại với REV cuối: khác = CHƯA LƯU (✎). Hiện như tam giác revision trên bản vẽ: △ REV00.2 */
  function diffDoor(d, n) { const ds = [];
    TRUONG.forEach(([f, t]) => { const a = d[f], b = n[f]; if (String(a == null ? '' : a) !== String(b == null ? '' : b)) ds.push(t + ': ' + (a == null || a === '' ? '–' : a) + ' → ' + (b == null || b === '' ? '–' : b)); });
    ['doi_ma', 'doi_ct', 'doi_goc', 'doi_dai', 'doi_ten', 'rc', 'chia', 'o', 'luoi'].forEach(f => { if (JSON.stringify(d[f] || null) !== JSON.stringify(n[f] || null)) ds.push({ doi_ma: 'đổi mã', doi_ct: 'đổi công thức', doi_goc: 'đổi góc cắt', doi_dai: 'đổi dài', doi_ten: 'đổi tên thanh', rc: 'bề rộng cánh', chia: 'chia ô', o: 'ô con', luoi: 'lưới ô' }[f]); });
    const con = Object.keys(Object.assign({}, d, n)).filter(f => !TRUONG.some(x => x[0] === f) && !/^(doi_ma|doi_ct|doi_goc|doi_dai|doi_ten|rc|chia|o|luoi|id)$/.test(f) && JSON.stringify(d[f]) !== JSON.stringify(n[f]));
    if (con.length) ds.push('khác: ' + con.slice(0, 5).join(', ') + (con.length > 5 ? '…' : '')); return ds; }
  function dauVet(o, P) { const kq = { bo: {}, xoa: [], cuoi: '', coRev: !!(o && o.ds.length) }; if (!kq.coRev) return kq;
    const H = d => bam(JSON.stringify(d)), idOf = d => d.id || d.ky_hieu; let truoc = new Map(); const mk = {}, xoa = new Map();
    o.ds.forEach((r, i) => { const nay = new Map(); ((r.data || {}).doors || []).forEach(d => { const id = idOf(d), h = H(d), p = truoc.get(id);
        if (!p) mk[id] = { ma: r.ma, kieu: i === 0 ? 'goc' : 'them', ds: [], luc: r.luc }; else if (p.h !== h) mk[id] = { ma: r.ma, kieu: 'sua', ds: diffDoor(p.d, d), luc: r.luc };
        nay.set(id, { h, d }); xoa.delete(id); });
      truoc.forEach((p, id) => { if (!nay.has(id)) xoa.set(id, { id, ky: p.d.ky_hieu || id, ma: r.ma }); }); truoc = nay; kq.cuoi = r.ma; });
    const hienCo = new Set((P.doors || []).map(idOf));
    (P.doors || []).forEach(d => { const id = idOf(d), p = truoc.get(id), m = Object.assign({}, mk[id] || {});
      if (!p) m.chua = { kieu: 'them', ds: [] }; else if (p.h !== H(d)) m.chua = { kieu: 'sua', ds: diffDoor(p.d, d) }; if (P.rev_lay && P.rev_lay[id]) m.lay = P.rev_lay[id]; kq.bo[id] = m; });
    truoc.forEach((p, id) => { if (!hienCo.has(id)) xoa.set(id, { id, ky: p.d.ky_hieu || id, ma: 'chưa lưu' }); });
    kq.xoa = [...xoa.values()].filter(x => !hienCo.has(x.id)); return kq; }
  const dangDoc = {};
  function dauVetCache(m, P) { if (!P || !P.id) return null; const f = tenFile(m, P.id); if (cache[f]) return dauVet(cache[f], P);
    if (!dangDoc[f]) { dangDoc[f] = 1; doc(m, P.id).then(() => { try { root.dispatchEvent(new CustomEvent('adp:rev', { detail: null })); } catch (e) { } }); } return null; }
  // trạng thái so với REV cuối (cho ô chọn ở menu)
  function hienTai(o, P) { const c = o && o.ds[o.ds.length - 1]; return c ? { ma: c.ma, trung: c.bam === bamDA(P) } : null; }
  const escH = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // dấu △ cho 1 bộ: kieu 'the' (thẻ hình – gọn) | 'bang' (cột bảng – kèm chữ)
  function dau(v, kieu) { if (!v) return ''; const out = [];
    if (v.ma) { const mau = v.kieu === 'goc' ? '#6B6C72' : v.kieu === 'them' ? '#7E5CB0' : '#C8701F', chu = v.kieu === 'goc' ? 'gốc' : v.kieu === 'them' ? 'thêm' : 'sửa';
      const tip = (v.kieu === 'goc' ? 'Có từ ' + v.ma : v.kieu === 'them' ? 'Thêm ở ' + v.ma : 'Sửa ở ' + v.ma + ': ' + v.ds.join(' · '));
      out.push(`<span class="rv-dau rv-${v.kieu}" title="${escH(tip)}"><i class="rv-tg" style="border-bottom-color:${mau}"></i><b style="color:${mau}">${escH(v.ma)}</b> ${chu}</span>`); }
    if (v.lay) out.push(`<span class="rv-dau rv-lay" title="Lấy lại từ ${escH(v.lay.ma)}${v.lay.sao ? ' (thêm bản sao)' : ' (thay bằng bản cũ)'} – lưu REV để ghi lại">⟲ <b>${escH(v.lay.ma)}</b></span>`);
    if (v.chua) { const tip = v.chua.kieu === 'them' ? 'Bộ mới thêm – chưa lưu REV' : 'Sửa sau REV cuối, chưa lưu: ' + v.chua.ds.join(' · ');
      out.push(`<span class="rv-dau rv-chua" title="${escH(tip)}">✎ <b>chưa lưu</b></span>`); }
    return out.join(kieu === 'bang' ? '<br>' : ' '); }
  /* LẤY 1 BỘ TỪ REV CŨ (anh yêu cầu 19/12/2026: "copy bộ cửa của REV01 trên dấu của từng bộ"): các phiên bản của bộ trong lịch sử REV */
  function banCua(o, P, id) { const hien = (P.doors || []).find(d => (d.id || d.ky_hieu) === id), H = d => bam(JSON.stringify(d)), out = []; let hTruoc = null;
    (o.ds || []).forEach(r => { const d = ((r.data || {}).doors || []).find(x => (x.id || x.ky_hieu) === id); if (!d) return; const h = H(d);
      out.push({ ma: r.ma, luc: r.luc, ghi: r.ghi, door: d, trungHien: hien ? h === H(hien) : false, giongTruoc: h === hTruoc, khac: hien ? diffDoor(hien, d) : ['bộ đã bỏ ở hiện tại'] }); hTruoc = h; });
    return out.reverse(); }
  function menuLay(o, P, id) { const ds = banCua(o, P, id), hien = (P.doors || []).find(d => (d.id || d.ky_hieu) === id), ky = hien ? hien.ky_hieu : (ds[0] && ds[0].door.ky_hieu) || id;
    const lucVN = s => s ? new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '';
    return `<div class="rvl-dau"><b>⟲ Lấy ${escH(ky)} từ REV cũ</b><span class="mut"> · chọn bản rồi Thay / Thêm bản sao · sau đó bấm Lưu REV</span></div>`
      + (ds.length ? ds.map(v => `<div class="rvl-dong${v.trungHien ? ' rvl-trung' : ''}"><div><b class="m">${escH(v.ma)}</b> <span class="mut m">${escH(lucVN(v.luc))}</span> · <span class="m">${escH(v.door.w)}×${escH(v.door.h)} · SL ${escH(v.door.sl)}</span>`
          + `<div class="mut" style="font-size:11px">${v.trungHien ? '= giống bộ hiện tại' : escH(v.khac.slice(0, 3).join(' · ') + (v.khac.length > 3 ? '…' : ''))}</div></div>`
          + `<div class="nw">${v.trungHien || !hien ? '' : `<button class="btn sm pri" data-rvl-thay="${escH(v.ma)}" data-rvl-id="${escH(id)}" title="Thay ${escH(ky)} hiện tại bằng bản ${escH(v.ma)}">Thay</button> `}<button class="btn sm" data-rvl-sao="${escH(v.ma)}" data-rvl-id="${escH(id)}" title="${hien ? 'Thêm 1 bộ mới = bản ' + escH(v.ma) + ', giữ bộ hiện tại' : 'Đưa bộ đã bỏ trở lại dự án'}">${hien ? '＋ Bản sao' : '⟲ Lấy lại'}</button></div></div>`).join('')
        : '<div class="mut" style="padding:6px">Bộ này chưa có trong REV nào (bộ mới) – lưu REV để có mốc.</div>')
      + `<div class="rvl-chan"><button class="btn sm" data-rvl-dong="1">Đóng</button></div>`; }
  function layBan(o, ma, id) { const r = (o.ds || []).find(x => x.ma === ma); if (!r) return null; const d = ((r.data || {}).doors || []).find(x => (x.id || x.ky_hieu) === id); return d ? clone(d) : null; }
  /* XOÁ REV CÓ LÝ DO (anh yêu cầu 19/12/2026): xoá MỀM – REV chuyển vào o.rac (thùng rác của dự án) kèm lý do + giờ, lấy lại được ở Lịch sử REV.
     REV PHÁT HÀNH không xoá (hồ sơ đã gửi xưởng). Số REV không dùng lại (maMoi tính cả thùng rác). */
  async function xoaRev(ctx, ma, lyDo) { const { P, m } = ctx; if (!lyDo || String(lyDo).trim().length < 5) throw new Error('Phải ghi lý do xoá (ít nhất 5 ký tự).');
    const o = await doc(m, P.id), i = o.ds.findIndex(x => x.ma === ma); if (i < 0) throw new Error('Không thấy ' + ma);
    const r = o.ds[i]; if (r.loai === 'PHAT_HANH') throw new Error(ma + ' là bản PHÁT HÀNH – không xoá (hồ sơ đã gửi xưởng).');
    o.ds.splice(i, 1); o.rac = o.rac || []; o.rac.push(Object.assign(r, { xoa_luc: new Date().toISOString(), xoa_ly_do: String(lyDo).trim() }));
    if (o.he) { const dung = new Set(o.ds.concat(o.rac).map(x => String((x.data || {}).he_list || '').replace(/^#/, ''))); Object.keys(o.he).forEach(k => { if (!dung.has(k)) delete o.he[k]; }); }
    await ghi(m, P, o); try { root.dispatchEvent(new CustomEvent('adp:rev', { detail: null })); } catch (e) { } return r; }
  async function layLaiRev(ctx, ma) { const { P, m } = ctx, o = await doc(m, P.id), i = (o.rac || []).findIndex(x => x.ma === ma); if (i < 0) throw new Error('Không thấy ' + ma + ' trong mục Đã xoá');
    const r = o.rac.splice(i, 1)[0]; r.lay_lai_luc = new Date().toISOString(); o.ds.push(r); o.ds.sort((a, b) => String(a.luc).localeCompare(String(b.luc)));
    await ghi(m, P, o); try { root.dispatchEvent(new CustomEvent('adp:rev', { detail: null })); } catch (e) { } return r; }  const dsCache = (m, P) => P && P.id ? cache[tenFile(m, P.id)] || null : null;
  root.ADPRev = { xoaRev, layLaiRev, tao, render, doc, soSanh, tenFile, tomTat, duLieu, dauVet, dauVetCache, dau, hienTai, banCua, menuLay, layBan, dsCache, diffDoor };
})(typeof window !== 'undefined' ? window : globalThis);
