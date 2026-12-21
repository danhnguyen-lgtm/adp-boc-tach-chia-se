/* ADP Bóc Tách PM - chế độ máy chủ. Tự nhận biết: có Worker (/api/me trả JSON) -> dự án lưu trên D1, quyền theo tài khoản,
 * tệp bản vẽ lưu R2, đọc bản vẽ AI (đề xuất), quản trị tài khoản. Không có Worker -> chạy bản thử trong trình duyệt như cũ. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const nap = () => { const s = document.createElement('script'); s.src = 'js/app.js'; s.onload = () => { if (window.ADP_SRV) tab(); }; document.body.appendChild(s); };
  const chan = (t, m) => { document.body.innerHTML = '<div style="font:15px system-ui;max-width:560px;margin:15vh auto;padding:24px;border:1px solid #ddd;border-radius:10px"><h2>' + esc(t) + '</h2><p>' + esc(m) + '</p></div>'; };

  async function khoiDong() {
    let me = null;
    try { const r = await fetch('/api/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } }); if (r.status === 200 || r.status === 403) me = await r.json(); else if (r.status === 401) { location.replace('/dang-nhap'); return; } } catch (e) { me = null; }
    if (me && me.phai_doi_mat_khau) { location.replace('/dang-nhap'); return; }
    if (!me || !me.quyen) { nap(); return; } // bản thử trong trình duyệt
    if (me.loi || !Object.values(me.quyen).some(Boolean)) { chan('Chưa được cấp quyền', (me.email || '') + ' chưa có quyền nào. Liên hệ quản trị để được cấp.'); return; }
    const q = me.quyen;
    let ds = (await ADPApi.dsDuAn()).du_an, id = new URLSearchParams(location.search).get('da') || localStorage.getItem('adp_da');
    if (!ds.some(d => d.id === id)) id = ds[0] && ds[0].id;
    if (!id) {
      if (!q.boc_tach) { chan('Chưa có dự án', 'Quản trị chưa giao dự án nào cho ' + me.email + '.'); return; }
      id = (await ADPApi.taoDuAn('Dự án mới', { ten: 'Dự án mới', doors: [] })).id; ds = (await ADPApi.dsDuAn()).du_an;
    }
    const da = await ADPApi.docDuAn(id); localStorage.setItem('adp_da', id);
    let ver = da.version, dang = false, cho = null, timer = 0, khoa = false;
    const tt = m => { const e = $('#mc-tt'); if (e) e.textContent = m; };
    async function day() {
      if (khoa) return; if (dang) { timer = setTimeout(day, 300); return; }
      dang = true; const d = cho; tt('Đang lưu…');
      try { ver = (await ADPApi.luuDuAn(id, d, ver)).version; tt('Đã lưu ' + new Date().toLocaleTimeString('vi-VN')); }
      catch (e) { if (e.status === 409) { khoa = true; tt('XUNG ĐỘT'); alert('Dự án đã được người khác sửa. Thay đổi vừa rồi CHƯA lưu. Tải lại trang để lấy bản mới.'); } else { tt('LỖI lưu: ' + e.message); } }
      dang = false;
    }
    const chu = !!da.la_chu, qUi = Object.assign({}, q, chu ? { boc_tach: true, bom_sx: true, hsgc: true, quan_tri: true } : {}); // chủ dự án: toàn quyền trên dự án của mình (không gồm xem giá)
    window.ADP_SRV = {
      id, email: me.email, nguon: me.nguon, co_mat_khau: !!me.co_mat_khau, quyen: qUi, quyen_that: q, la_chu: chu, du_lieu: da.du_lieu, ds,
      luu(P) { cho = P; clearTimeout(timer); tt('Đang lưu…'); timer = setTimeout(day, 700); },
      async moi() { const t = prompt('Tên dự án mới:'); if (!t) return; const r = await ADPApi.taoDuAn(t, { ten: t, doors: [] }); localStorage.setItem('adp_da', r.id); location.href = location.pathname; },
    };
    // tệp bản vẽ: lưu R2 thay cho IndexedDB; map id cục bộ -> id máy chủ nằm trong dữ liệu dự án
    const map = () => { const P = ADPApp.P; return P.tep_may_chu || (P.tep_may_chu = {}); };
    ADPNhap.luuTep = async (lid, file) => { const r = await ADPApi.taiTep(id, file); map()[lid] = r.id; };
    ADPNhap.layTep = async lid => { const t = map()[lid]; if (!t) return null; const r = await fetch(ADPApi.urlTep(t), { credentials: 'same-origin' }); return r.ok ? r.blob() : null; };
    ADPNhap.xoaTep = async lid => { const t = map()[lid]; if (t) { await ADPApi.xoaTep(t); delete map()[lid]; } };
    nap();
  }

  // ---------- tab «Máy chủ» ----------
  function tab() {
    const S = window.ADP_SRV, q = S.quyen_that, chuDa = S.la_chu || q.quan_tri;
    const b = document.createElement('button'); b.dataset.tab = 'may-chu'; b.textContent = 'Máy chủ'; $('#nav').appendChild(b);
    const sec = document.createElement('section'); sec.id = 'tab-may-chu'; sec.className = 'tab'; $('#tab-huong-dan').after(sec);
    b.addEventListener('click', ve);
    const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;right:12px;bottom:10px;font:12px system-ui;background:#fff;border:1px solid #ddd;border-radius:6px;padding:3px 8px;z-index:9'; bar.innerHTML = esc(S.email) + ' · <span id="mc-tt">Sẵn sàng</span>'; document.body.appendChild(bar);
    let doc = {}; // tệp id -> kết quả đọc bản vẽ

    const toast2 = m => { const e = $('#toast'); if (e) { e.textContent = m; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 2200); } };
    async function ve() {
      sec.innerHTML = '<h1>Máy chủ</h1><div class="mut">Đang tải…</div>';
      const P = ADPApp.P, [teps, tv, mau] = await Promise.all([ADPApi.dsTep(S.id), chuDa ? ADPApi.thanhVien(S.id) : { thanh_vien: [] }, ADPApi.dsMau()]);
      let h = `<h1>Máy chủ</h1><div class="sub">Tài khoản <b>${esc(S.email)}</b>. Quyền: ${Object.keys(q).filter(k => q[k]).join(', ') || 'không'}. Dự án lưu trên máy chủ, tự lưu sau mỗi thay đổi.</div>
      <div class="card"><h2>Tài khoản của tôi</h2><div class="mut" style="margin-bottom:8px">${S.co_mat_khau ? 'Đổi mật khẩu đăng nhập.' : 'Anh/chị chưa đặt mật khẩu riêng: đặt ở đây để đăng nhập bằng email + mật khẩu.'} Mật khẩu mới tối thiểu 10 ký tự, có chữ và số, không chứa phần tên trong email.</div><div class="bar">${S.co_mat_khau && S.nguon !== 'access' ? '<input type="password" id="mc-mk-cu" placeholder="Mật khẩu hiện tại" autocomplete="current-password">' : ''}<input type="password" id="mc-mk-moi" placeholder="Mật khẩu mới" autocomplete="new-password"><input type="password" id="mc-mk-moi2" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password"><button class="btn" id="mc-doi-mk">Đổi mật khẩu</button>${S.nguon === 'phien' ? '<button class="btn dan" id="mc-dang-xuat">Đăng xuất</button>' : ''}</div></div>
      <div class="card"><h2>Dự án</h2><div class="bar"><select id="mc-ds">${S.ds.map(d => `<option value="${d.id}" ${d.id === S.id ? 'selected' : ''}>${esc(d.ten)}</option>`).join('')}</select>${S.quyen.boc_tach ? '<button class="btn" id="mc-moi">+ Dự án mới</button>' : ''}</div></div>
      <div class="card"><h2>Thư viện mẫu cửa (dùng chung toàn công ty)</h2><div class="mut" style="margin-bottom:8px">Lưu cấu hình một bộ cửa làm mẫu để dùng lại cho dự án sau; thư viện này là nền để PM nhận diện cửa thông minh hơn.</div>
      ${S.quyen.boc_tach ? `<div class="bar"><select id="mc-mau-cua">${(P.doors || []).map(d => `<option value="${esc(d.id)}">${esc(d.ky_hieu)} (${esc(d.loai)} ${esc(d.w)}×${esc(d.h)})</option>`).join('') || '<option value="">(dự án chưa có bộ cửa)</option>'}</select><input id="mc-mau-ten" placeholder="Tên mẫu, vd Cửa đi 1 cánh pano dưới" style="min-width:240px"><input id="mc-mau-mt" placeholder="Mô tả (tuỳ chọn)" style="min-width:200px"><button class="btn" id="mc-luu-mau">Lưu làm mẫu</button></div>` : ''}
      <div class="tw"><table><thead><tr><th>Tên mẫu</th><th>Loại</th><th>Mô tả</th><th>Nguồn</th><th class="n">Đã dùng</th><th>Người tạo</th><th></th></tr></thead><tbody>${mau.mau.map(m => `<tr><td>${esc(m.ten)}</td><td>${esc(m.loai)}</td><td>${esc(m.mo_ta)}</td><td>${esc(m.nguon)}</td><td class="n">${m.so_lan_dung}</td><td>${esc(m.tao_boi)}</td><td>${S.quyen.boc_tach ? `<button class="btn sm" data-dung="${m.id}">Dùng mẫu</button> ` : ''}${(m.tao_boi === S.email || q.quan_tri) ? `<button class="btn sm dan" data-xmau="${m.id}">✕</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">Chưa có mẫu.</td></tr>'}</tbody></table></div></div>
      <div class="card"><h2>Tệp bản vẽ trên máy chủ</h2>${S.quyen.boc_tach ? '<label class="btn" style="margin:0">⬆ Tải tệp lên (nhiều tệp, tối đa 25 MB/tệp)<input type="file" id="mc-up" multiple hidden></label>' : ''}
      <div class="tw"><table><thead><tr><th>Tệp</th><th class="n">KB</th><th>Tải bởi</th><th></th></tr></thead><tbody>${teps.tep.map(f => `<tr><td>${esc(f.ten)}</td><td class="n">${Math.round(f.kich_thuoc / 1024)}</td><td>${esc(f.tai_boi)}</td><td><a class="btn sm" href="${ADPApi.urlTep(f.id)}" target="_blank" rel="noopener">Xem / tải</a> ${S.quyen.boc_tach ? `<button class="btn sm" data-ai="${f.id}">Đọc bằng AI</button> <button class="btn sm dan" data-xt="${f.id}">✕</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="mut">Chưa có tệp.</td></tr>'}</tbody></table></div><div id="mc-ai"></div></div>`;
      if (chuDa) h += `<div class="card"><h2>Giao dự án cho nhân viên</h2><div class="bar"><input id="mc-tv" placeholder="email@anducphatwindows.vn" style="min-width:260px"><button class="btn" id="mc-giao">Giao</button></div><div>${tv.thanh_vien.map(e => `<span class="pill">${esc(e)} <a href="#" data-thu="${esc(e)}">✕</a></span> `).join('') || '<span class="mut">Chưa giao ai.</span>'}</div></div>`;
      if (q.quan_tri) {
        const [nd, nk] = await Promise.all([ADPApi.dsNguoiDung(), ADPApi.nhatKy()]);
        h += `        <div class="card"><h2>Tài khoản &amp; quyền</h2><div class="tw"><table><thead><tr><th>Email</th><th>Tên</th>${['boc_tach', 'bom_sx', 'hsgc', 'xem_gia', 'quan_tri', 'hoat_dong'].map(k => `<th>${k}</th>`).join('')}<th>Mật khẩu</th><th></th></tr></thead><tbody>${nd.nguoi_dung.concat([{ email: '', ten: '', hoat_dong: 1, moi: 1 }]).map(u => `<tr data-u><td>${u.moi ? '<input data-f="email" placeholder="email mới" style="min-width:200px">' : esc(u.email)}</td><td><input data-f="ten" value="${esc(u.ten)}"></td>${['boc_tach', 'bom_sx', 'hsgc', 'xem_gia', 'quan_tri', 'hoat_dong'].map(k => `<td><input type="checkbox" data-f="${k}" ${u[k] ? 'checked' : ''}></td>`).join('')}<td>${u.moi ? '' : ['Chưa có', 'Đã đặt', 'Tạm (chờ đổi)'][u.mat_khau || 0]}</td><td><button class="btn sm" data-luu-u="${esc(u.email)}">Lưu</button>${u.moi || u.email === S.email ? '' : ` <button class="btn sm" data-mk-tam="${esc(u.email)}">Cấp MK tạm</button>`}</td></tr>`).join('')}</tbody></table></div><div class="mut" style="margin-top:6px">«Cấp MK tạm»: máy chủ tự sinh mật khẩu ngẫu nhiên, hiện ĐÚNG 1 LẦN cho anh; gửi trực tiếp cho người đó, họ phải đổi ngay ở lần đăng nhập đầu. Không ai xem lại được mật khẩu.</div></div>
        <div class="card"><h2>Nhật ký (200 gần nhất)</h2><div class="tw"><table><thead><tr><th>Lúc</th><th>Email</th><th>Hành động</th><th>Đối tượng</th></tr></thead><tbody>${nk.nhat_ky.map(r => `<tr><td>${esc(r.luc)}</td><td>${esc(r.email)}</td><td>${esc(r.hanh_dong)}</td><td>${esc(r.doi_tuong)}</td></tr>`).join('')}</tbody></table></div></div>`;
      }
      sec.innerHTML = h;
      const loi = e => alert('Lỗi: ' + e.message);
      $('#mc-ds').onchange = e => { localStorage.setItem('adp_da', e.target.value); location.reload(); };
      if ($('#mc-moi')) $('#mc-moi').onclick = () => S.moi();
      if ($('#mc-up')) $('#mc-up').onchange = async e => { try { for (const f of e.target.files) { const r = await ADPApi.taiTep(S.id, f); P.ban_ve = P.ban_ve || []; const lid = 'sv' + r.id; P.ban_ve.push({ id: lid, ten: f.name, kb: Math.round(f.size / 1024), loai: f.type, luc: new Date().toLocaleString('vi-VN') }); (P.tep_may_chu = P.tep_may_chu || {})[lid] = r.id; } ADPApp.save(); ve(); } catch (x) { loi(x); } };
      sec.onclick = async e => {
        const t = e.target.closest('[data-xt],[data-ai],[data-thu],[data-luu-u],#mc-giao,[data-them],[data-dung],[data-xmau],#mc-luu-mau,#mc-doi-mk,#mc-dang-xuat,[data-mk-tam]'); if (!t) return; e.preventDefault();
        try {
          if (t.id === 'mc-doi-mk') { const m1 = $('#mc-mk-moi').value; if (m1 !== $('#mc-mk-moi2').value) { alert('Hai ô mật khẩu mới chưa giống nhau.'); return; } await ADPApi.doiMatKhau($('#mc-mk-cu') ? $('#mc-mk-cu').value : '', m1); S.co_mat_khau = true; toast2('Đã đổi mật khẩu'); ve(); }
          else if (t.id === 'mc-dang-xuat') { await ADPApi.dangXuat(); location.replace('/dang-nhap'); }
          else if (t.dataset.mkTam) { if (!confirm('Cấp mật khẩu TẠM cho ' + t.dataset.mkTam + '?\nMật khẩu cũ (nếu có) mất hiệu lực và các phiên đang đăng nhập của người này bị đăng xuất.')) return; const r = await ADPApi.matKhauTam(t.dataset.mkTam); prompt('Mật khẩu tạm của ' + t.dataset.mkTam + ' (CHỈ HIỆN 1 LẦN, copy ngay và gửi trực tiếp cho người đó; họ phải đổi ở lần đăng nhập đầu):', r.mat_khau_tam); ve(); }
          else if (t.id === 'mc-luu-mau') { const d = (P.doors || []).find(x => x.id === $('#mc-mau-cua').value), ten = $('#mc-mau-ten').value.trim(); if (!d) { alert('Chọn một bộ cửa của dự án.'); return; } if (!ten) { alert('Nhập tên mẫu.'); return; } await ADPApi.luuMau(ten, d, $('#mc-mau-mt').value.trim(), 'tay'); ve(); }
          else if (t.dataset.xmau) { if (!confirm('Xoá mẫu này khỏi thư viện?')) return; await ADPApi.xoaMau(t.dataset.xmau); ve(); }
          else if (t.dataset.dung) { const m = mau.mau.find(x => x.id === t.dataset.dung); const ky = prompt('Ký hiệu bộ cửa mới:', ''); if (!ky) return; const w = Number(prompt('Rộng W (mm):', m.du_lieu.w || '')), h = Number(prompt('Cao H (mm):', m.du_lieu.h || '')), sl = Number(prompt('Số lượng:', '1')) || 1; if (!(w > 0) || !(h > 0)) { alert('Rộng / cao phải là số > 0.'); return; } const d = Object.assign(ADPApp.newDoor(), JSON.parse(JSON.stringify(m.du_lieu)), { ky_hieu: ky, w, h, sl }); P.doors.push(d); ADPApp.recalc(); ADPApp.renderAll(); ADPApp.save(); await ADPApi.dungMau(m.id); toast2('Đã thêm bộ cửa ' + ky + ' từ mẫu'); ve(); }
          else if (t.dataset.xt) { if (!confirm('Xoá tệp này khỏi máy chủ?')) return; await ADPApi.xoaTep(t.dataset.xt); const m = P.tep_may_chu || {}; for (const k in m) if (m[k] === t.dataset.xt) { delete m[k]; P.ban_ve = (P.ban_ve || []).filter(f => f.id !== k); } ADPApp.save(); ve(); }
          else if (t.dataset.ai) { t.disabled = true; t.textContent = 'Đang đọc…'; const r = (await ADPApi.docBanVe(t.dataset.ai)).doc; doc = { tep: t.dataset.ai, ...r }; hienAi(); t.disabled = false; t.textContent = 'Đọc bằng AI'; }
          else if (t.dataset.thu) { await ADPApi.thuHoi(S.id, t.dataset.thu); ve(); }
          else if (t.id === 'mc-giao') { await ADPApi.giaoDuAn(S.id, $('#mc-tv').value.trim()); ve(); }
          else if (t.dataset.luuU !== undefined) { const tr = t.closest('tr'), g = k => tr.querySelector('[data-f="' + k + '"]'), em = (t.dataset.luuU || g('email').value).trim().toLowerCase(); await ADPApi.capQuyen(em, { ten: g('ten').value, boc_tach: g('boc_tach').checked, bom_sx: g('bom_sx').checked, hsgc: g('hsgc').checked, xem_gia: g('xem_gia').checked, quan_tri: g('quan_tri').checked, hoat_dong: g('hoat_dong').checked }); ve(); }
        } catch (x) { loi(x); ve(); }
      };
    }
    function hienAi() {
      const r = doc.ket_qua, el = $('#mc-ai'); if (!r) return;
      el.innerHTML = `<div class="msg w">${r.canh_bao.map(esc).join('<br>')}</div><div class="tw"><table><thead><tr><th></th><th>Ký hiệu</th><th>Loại</th><th>W</th><th>H</th><th>SL</th><th>Nghi vấn</th></tr></thead><tbody>${r.dong.map((d, i) => `<tr><td><input type="checkbox" data-i="${i}" ${d.nghi_van.length ? '' : 'checked'}></td><td><input data-k="${i}:ky_hieu" value="${esc(d.ky_hieu)}"></td><td><input data-k="${i}:loai" value="${esc(d.loai)}" style="width:60px"></td><td><input data-k="${i}:w" value="${esc(d.w)}" style="width:70px"></td><td><input data-k="${i}:h" value="${esc(d.h)}" style="width:70px"></td><td><input data-k="${i}:sl" value="${esc(d.sl)}" style="width:50px"></td><td>${esc(d.nghi_van.join('; '))}</td></tr>`).join('')}</tbody></table></div><button class="btn pri" id="mc-duyet">Duyệt các dòng đã tích → thêm vào BOQ bản vẽ</button> <button class="btn dan" id="mc-bo">Bỏ kết quả</button>`;
      el.onchange = e => { const k = e.target.dataset.k; if (k) { const [i, f] = k.split(':'); r.dong[+i][f] = e.target.value; } };
      $('#mc-bo').onclick = async () => { await ADPApi.duyetDocBanVe(doc.tep, doc.id, 'bo'); el.innerHTML = ''; };
      $('#mc-duyet').onclick = async () => {
        const P = ADPApp.P; let n = 0;
        el.querySelectorAll('[data-i]:checked').forEach(c => { const d = r.dong[+c.dataset.i]; if (!d.ky_hieu || !d.loai || !(Number(d.w) > 0) || !(Number(d.h) > 0)) return; (P.boq_bv = P.boq_bv || []).push({ ky_hieu: d.ky_hieu, loai: String(d.loai).toUpperCase(), w: Number(d.w), h: Number(d.h), sl: Number(d.sl) || 1, ghi_chu: 'AI đề xuất, đã duyệt bởi ' + S.email }); n++; });
        await ADPApi.duyetDocBanVe(doc.tep, doc.id, 'da_duyet'); ADPApp.save(); el.innerHTML = '<div class="msg">Đã thêm ' + n + ' dòng vào BOQ bản vẽ (tab Nhập &amp; bản vẽ → mục 3 để đối soát). Dòng thiếu dữ liệu bị bỏ qua.</div>';
      };
    }
  }
  khoiDong().catch(e => chan('Lỗi khởi động', e.message));
})();
