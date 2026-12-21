/* ADP Bóc Tách PM — lớp giao diện "Than chì" (/kieuchu).
 * Tách riêng khỏi phần tính: chỉ đọc window.ADPApp / ADPEngine / ADP_DATA và nghe sự kiện
 *   'adp:tinh'  (detail = TONG sau mỗi lần tính lại)   'adp:tab' (detail = mã tab đang mở).
 * Gồm: dải số tổng, tên tab + dự án trên thanh đầu, tiêu đề 2 màu, bảng lệnh Ctrl+K, Alt+1…0, đổi nền sáng/tối, menu điện thoại.
 * Lắp sang mã bóc tách mới: giữ id #nav, #g-kpi, #cmdk… trong index.html và phát 2 sự kiện trên. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const so = (x, d) => (Number(x) || 0).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const gon = x => { x = Number(x) || 0; const a = Math.abs(x); return a >= 1e9 ? so(x / 1e9, 2) + ' tỷ' : a >= 1e6 ? so(x / 1e6, 1) + ' tr' : so(x); };
  let TONG = null, TAB = 'du-an';

  // ---------- nền sáng / tối ----------
  const nen = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem('adp_theme', t); } catch (e) { } const m = $('meta[name=theme-color]'); if (m) m.content = t === 'sang' ? '#F6F4EF' : '#1E1E20'; };
  $('#g-theme').onclick = () => nen(document.documentElement.dataset.theme === 'sang' ? 'toi' : 'sang');

  // ---------- menu điện thoại ----------
  $('#g-menu').onclick = () => document.body.classList.toggle('mo-menu');
  document.addEventListener('click', e => { if (document.body.classList.contains('mo-menu') && (e.target.closest('#nav button') || !e.target.closest('.side, #g-menu'))) document.body.classList.remove('mo-menu'); });

  // ---------- tiêu đề 2 màu: chữ đầu tím, phần sau bạc ----------
  function toTieuDe() {
    document.querySelectorAll('section.tab h1:not([data-td])').forEach(h => {
      h.dataset.td = '1';
      const t = h.textContent.trim(), i = t.indexOf(' ');
      h.innerHTML = i < 0 ? `<span class="gp">${esc(t)}</span>` : `<span class="gp">${esc(t.slice(0, i))}</span> <span class="gs">${esc(t.slice(i + 1))}</span>`;
    });
  }
  new MutationObserver(() => requestAnimationFrame(toTieuDe)).observe($('main'), { childList: true, subtree: true });

  // ---------- dải số tổng ----------
  function kpi() {
    const A = window.ADPApp, E = window.ADPEngine, D = window.ADP_DATA; if (!A || !TONG) return;
    const P = A.P, ME = A.ME || {};
    const nhom = [...TONG.nhom.values()], kinh = [...TONG.kinh.values()];
    const bo = P.doors.reduce((s, d) => s + (Number(d.sl) || 0), 0);
    const thanh = nhom.reduce((s, g) => s + g.n, 0), met = nhom.reduce((s, g) => s + g.len * g.n, 0) / 1000;
    const m2 = kinh.reduce((s, g) => s + g.w * g.h * g.n / 1e6, 0), tam = kinh.reduce((s, g) => s + g.n, 0);
    let kg = 0, gia = 0, thieu = 0;
    try { const bg = E.baoGia(TONG, D, { giaNhomKg: Number(P.gia_nhom_kg) || (window.ADPThuVien ? ADPThuVien.giaNhom() : 0) }); kg = bg.rows.filter(r => r.nd === 'NHOM').reduce((s, r) => s + r.sl, 0); gia = bg.tong_vt * (1 + (Number(P.loi_nhuan) || 0) / 100) * (1 + (Number(P.vat) || 0) / 100); thieu = bg.thieu.length; } catch (e) { }
    const loi = TONG.loi.length, cb = TONG.canh_bao.length;
    const c = (cls, nhan, gt, dv, ph, phc, tab) => `<div class="kc ${cls}"${tab ? ` data-di="${tab}" style="cursor:pointer"` : ''}><span class="lb">${nhan}</span><b>${gt}${dv ? `<small>${dv}</small>` : ''}</b><div class="ph ${phc || ''}">${ph}</div></div>`;
    $('#g-kpi').innerHTML =
      c('', 'BỘ CỬA', so(P.doors.length), 'mẫu', so(bo) + ' bộ theo SL', '', 'bo-cua') +
      // vạch màu chỉ khi có trạng thái (cam = thiếu đơn giá, đỏ / cam = lỗi / cảnh báo) – không tô màu trang trí
      c('', 'NHÔM', so(kg, 1), 'kg', so(thanh) + ' thanh · ' + so(met, 1) + ' m', '', 'bom') +
      c('', 'KÍNH', so(m2, 2), 'm²', so(tam) + ' tấm', '', 'bom') +
      c('', 'PHỤ KIỆN', so(TONG.vt.size), 'mã', 'vật tư + phụ kiện', '', 'bom') +
      (ME.xem_gia ? c(thieu ? 'o' : '', 'GIÁ SAU LN + VAT', gia > 0 ? gon(gia) : thieu ? String(thieu) : '—', gia > 0 ? 'đ' : thieu ? 'mã thiếu giá' : '',   /* đợt 1: thiếu giá thì hiện số mã thiếu, bấm tới Báo giá nhập tại chỗ */ thieu ? thieu + ' dòng thiếu đơn giá' : P.doors.length ? 'đủ đơn giá' : 'chưa có bộ cửa', thieu ? 'o' : 't', 'bao-gia')
        : c('', 'GIÁ', '—', '', 'chưa có quyền xem giá', '')) +
      c(loi ? 'r' : cb ? 'o' : 'hi', 'KIỂM TRA', loi ? so(loi) : cb ? so(cb) : 'ĐẠT', loi ? 'lỗi' : cb ? 'cảnh báo' : '', loi ? so(cb) + ' cảnh báo' : cb ? 'không có lỗi chặn' : '0 lỗi · 0 cảnh báo', loi ? 'r' : cb ? 'o' : '', 'kiem-tra');
    $('#g-da').textContent = P.ten || 'Dự án chưa đặt tên';
    document.title = (P.ten ? P.ten + ' · ' : '') + 'ADP Bóc Tách PM';
  }
  $('#g-kpi').onclick = e => { const k = e.target.closest('[data-di]'); if (k) moTab(k.dataset.di); };

  function moTab(t) { const b = $(`#nav button[data-tab="${t}"]`); if (b && b.style.display !== 'none') b.click(); }
  function tenTab(t) { const b = $(`#nav button[data-tab="${t}"]`); return b ? b.textContent.replace(/^[\d.]+/, '').trim() : t; }

  window.addEventListener('adp:tinh', e => { TONG = e.detail; kpi(); });
  // thanh đầu ghi rõ đang ở nhóm nào (anh nhắc 18/12/2026): "1 · ĐẤU THẦU › NHẬP & BẢN VẼ" / "2 · HỒ SƠ GIA CÔNG › BOM VẬT TƯ"
  window.addEventListener('adp:tab', e => { TAB = e.detail; const A = window.ADPApp || {}, gc = A.cheDo === 'gc' || TAB === 'du-an-gc';
    const tv = /^tv-/.test(TAB), nhom = TAB === 'huong-dan' || TAB === 'tv-quan-tri' ? '5 · HỆ THỐNG' : TAB === 'tv-kho' ? '4 · KHO' : tv ? '3 · THƯ VIỆN' : gc ? '2 · SẢN XUẤT' : '1 · ĐẤU THẦU';
    moNhanh();
    const el = $('#g-tab'); el.textContent = nhom + '  ›  ' + tenTab(TAB).toUpperCase(); el.dataset.nhom = TAB === 'huong-dan' || tv ? 'hd' : gc ? 'gc' : 'thau'; window.scrollTo({ top: 0 }); });

  // ---------- menu chia nhánh: bấm tiêu đề để gập / mở; đổi mục thì chỉ nhánh chứa mục đang mở bung ra ----------
  function moNhanh() { document.querySelectorAll('#nav .nav-cum').forEach(c => { const n = [...c.querySelectorAll('button[data-tab]')].filter(b => b.style.display !== 'none').length, h = c.querySelector('.nav-nhom'); let d = h.querySelector('.dem'); if (!d) { d = document.createElement('i'); d.className = 'dem m'; h.appendChild(d); } d.textContent = n; c.style.display = n ? '' : 'none'; });
    const on = document.querySelector('#nav button.on'); document.querySelectorAll('#nav .nav-cum').forEach(c => { const co = !!(on && c.contains(on)); c.classList.toggle('co-on', co); c.classList.toggle('mo', co); }); }
  document.getElementById('nav').addEventListener('click', e => { const h = e.target.closest('.nav-nhom'); if (h && h.parentElement.classList.contains('nav-cum')) h.parentElement.classList.toggle('mo'); });
  document.getElementById('nav').addEventListener('keydown', e => { const h = e.target.closest('.nav-nhom'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); h.parentElement.classList.toggle('mo'); } });
  setTimeout(moNhanh, 0);

  // ---------- bảng lệnh Ctrl+K ----------
  const hop = $('#cmdk'), q = $('#cmdk-q'), ds = $('#cmdk-ds');
  let muc = [], on = 0;
  function nguon() {
    const A = window.ADPApp, out = [];
    document.querySelectorAll('#nav button[data-tab]').forEach((b, i) => { if (b.style.display !== 'none') out.push({ k: 'Tab', t: tenTab(b.dataset.tab), p: i < 10 ? 'Alt+' + ((i + 1) % 10) : '', chay: () => moTab(b.dataset.tab) }); });
    const lenh = [
      ['Thêm cửa sổ lùa 55', 'bo-cua', '[data-add="SL5"]'], ['Thêm cửa sổ mở quay / hất', 'bo-cua', '[data-add="SQ"]'],
      ['Thêm cửa đi mở quay', 'bo-cua', '[data-add="DQ"]'], ['Thêm lưới nhiều ô (ghép cửa / vách)', 'bo-cua', '[data-add="LUOI"]'],
      ['Xuất Hồ sơ gia công (HSGC) .xlsx', 'xuat', '[data-x="hsgc"]'], ['Xuất BOM sản xuất .xlsx', 'xuat', '[data-x="bom"]'], ['Xuất List cắt .xlsx', 'xuat', '[data-x="lc"]'], ['Xuất BOQ giá .xlsx', 'bao-gia', '[data-x="boq"]'],
      ['Thêm profile mới (đọc DXF / ảnh)', 'tv-profile', '#tv-them'], ['Lập phiếu nhập kho', 'tv-kho', '#kho-nhap'], ['Lập phiếu xuất kho', 'tv-kho', '#kho-xuat'],
      ['Xuất dự án (JSON)', 'du-an', '#b-xuat'], ['Tải file mẫu khai báo cửa (.xlsx)', 'ban-ve', '#n-mau'],
    ];
    lenh.forEach(([t, tab, sel]) => out.push({ k: 'Lệnh', t, p: tenTab(tab), chay: () => { moTab(tab); setTimeout(() => { const el = $('#tab-' + (/^tv-/.test(tab) ? 'thu-vien' : tab) + ' ' + sel); if (el) el.click(); else toast('Lệnh này cần quyền hoặc dữ liệu chưa có'); }, 60); } }));
    out.push({ k: 'Lệnh', t: 'Đổi nền sáng / tối', p: '', chay: () => $('#g-theme').click() });
    if (A) {
      A.P.doors.forEach(d => out.push({ k: 'Bộ cửa', t: d.ky_hieu + ' · ' + (A.maMau ? A.maMau(d) + ' · ' : '') + ((A.maMau && window.ADPMaMau && ADPMaMau.ten(d, A.P)) || (window.ADPEngine.LOAI[d.loai] || {}).ten), p: so(d.w) + '×' + so(d.h) + ' · SL ' + d.sl, chay: () => { moTab('bo-cua'); setTimeout(() => { const tr = $(`#tab-bo-cua tr[data-id="${d.id}"]`); if (tr) tr.click(); }, 60); } }));
      if (TONG) [...new Set([...TONG.nhom.values()].map(g => g.ma))].forEach(ma => {
        const g = [...TONG.nhom.values()].filter(x => x.ma === ma), n = g.reduce((s, x) => s + x.n, 0);
        out.push({ k: 'Mã nhôm', t: ma + ' · ' + (g[0].ten || ''), p: so(n) + ' thanh', chay: () => { moTab('bom'); setTimeout(() => chop('#tab-bom', ma), 80); } });
      });
    }
    return out;
  }
  function chop(sec, ma) {
    const tr = [...document.querySelectorAll(sec + ' tbody tr')].find(r => r.cells[0] && r.cells[0].textContent.trim() === ma);
    if (!tr) return; tr.scrollIntoView({ block: 'center', behavior: 'smooth' }); tr.classList.remove('chop'); void tr.offsetWidth; tr.classList.add('chop');
  }
  const khongDau = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  function ve() {
    const k = khongDau(q.value.trim()), tu = k.split(/\s+/).filter(Boolean);
    const all = nguon();
    muc = (tu.length ? all.filter(m => { const s = khongDau(m.k + ' ' + m.t + ' ' + m.p); return tu.every(w => s.includes(w)); }) : all).slice(0, 60);
    on = Math.min(on, Math.max(0, muc.length - 1));
    let nhom = '', h = '';
    muc.forEach((m, i) => { if (m.k !== nhom) { nhom = m.k; h += `<div class="cmdk-nhom lb">${esc(nhom)}</div>`; } h += `<div class="cmdk-mt${i === on ? ' on' : ''}" data-i="${i}"><span class="k">${esc(m.k)}</span><span class="t">${esc(m.t)}</span><span class="p">${esc(m.p)}</span></div>`; });
    ds.innerHTML = h || '<div class="cmdk-nhom mut">Không tìm thấy.</div>';
    const el = ds.querySelector('.cmdk-mt.on'); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function mo() { hop.hidden = false; q.value = ''; on = 0; ve(); setTimeout(() => q.focus(), 10); }
  function dong() { hop.hidden = true; }
  function chon(i) { const m = muc[i]; dong(); if (m) m.chay(); }
  $('#g-cmd').onclick = mo;
  q.oninput = () => { on = 0; ve(); };
  ds.onclick = e => { const r = e.target.closest('[data-i]'); if (r) chon(+r.dataset.i); };
  hop.onclick = e => { if (e.target === hop) dong(); };
  q.onkeydown = e => {
    if (e.key === 'ArrowDown') { on = Math.min(on + 1, muc.length - 1); ve(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { on = Math.max(on - 1, 0); ve(); e.preventDefault(); }
    else if (e.key === 'Enter') { chon(on); e.preventDefault(); }
  };
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); hop.hidden ? mo() : dong(); return; }
    if (e.key === 'Escape' && !hop.hidden) { dong(); return; }
    if (e.altKey && /^[0-9]$/.test(e.key)) { const bs = [...document.querySelectorAll('#nav button[data-tab]')].filter(b => b.style.display !== 'none'), i = (Number(e.key) + 9) % 10; if (bs[i]) { e.preventDefault(); bs[i].click(); } }
  });

  function toast(m) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200); }
  window.ADPGiaoDien = { kpi, moTab, nen };
})();
