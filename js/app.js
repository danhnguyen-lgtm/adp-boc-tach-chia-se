/* ADP Bóc Tách PM - giao diện. Dữ liệu lưu localStorage + xuất/nhập JSON. */
(function () {
  'use strict';
  const D = window.ADP_DATA, E = window.ADPEngine;
  const KEY = 'adp_boctach_pm_v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (x, d) => (Number(x) || 0).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d });
  const uid = () => 'c' + Math.random().toString(36).slice(2, 9);

  // danh sách kính đọc ĐỘNG (Thư viện 4.2 thêm kính mới vào DM GIA khi chạy)
  const kinhDs = () => D.dmgia.filter(x => x.nhom === 'KINH').map(x => x.ten);
  // đơn giá nhôm: ô riêng của dự án, trống = Thư viện 3.4
  const giaNhom = () => Number(P.gia_nhom_kg) || (window.ADPThuVien ? ADPThuVien.giaNhom() : 0);

  function blank() {
    return {
      ten: '', dia_chi: '', chu_dau_tu: '', nguoi_lap: '', ngay: new Date().toISOString().slice(0, 10), ghi_chu: '',
      he: (window.ADPThuVien && ADPThuVien.heList && ADPThuVien.heList().some(h => h.id === '55B')) ? '55B' : '55', doday: '1.4', mau: '', kinh: kinhDs()[0] || '', pk: 'KINLONG',
      gia_nhom_kg: '', loi_nhuan: 0, vat: 8, doors: [],   // đơn giá nhôm trống = lấy Thư viện 3.4 (bỏ số mặc định 112.000 tự đặt – rà soát 18/12/2026)
    };
  }
  const SRV = window.ADP_SRV || null; // chế độ máy chủ (do may-chu.js đặt)
  // DỰ ÁN trong FILE CODE data/du-an-data.js (anh yêu cầu 18/12/2026 – lấy code là có đủ dữ liệu): mở trang nạp từ code nếu trình duyệt
  // không có bản sửa chưa ghi; mọi thay đổi tự ghi lại code khi chạy máy chủ local (js/luu-code.js). Bản máy chủ Cloudflare không dùng cơ chế này.
  const META = KEY + '_code', CODE = SRV ? null : window.ADPCode;
  let meta = (() => { try { return JSON.parse(localStorage.getItem(META) || '{}'); } catch (e) { return {}; } })();
  if (CODE) { const c = CODE.chon('ADP_DU_AN_CODE', localStorage.getItem(KEY) != null ? meta : null);
    if (c.nguon === 'code' && window.ADP_DU_AN_CODE) { const cd = window.ADP_DU_AN_CODE; localStorage.setItem(KEY, JSON.stringify(cd.thau || {})); if (cd.gc) localStorage.setItem(KEY + '_gc', JSON.stringify(cd.gc)); else localStorage.removeItem(KEY + '_gc'); meta = { _luc_code: cd._luc_code }; localStorage.setItem(META, JSON.stringify(meta)); } }
  const daGhi = () => { if (!CODE) return; meta._chua_ghi = true; localStorage.setItem(META, JSON.stringify(meta)); CODE.tuGhi('du-an-data.js'); };
  let P = SRV ? Object.assign(blank(), SRV.du_lieu || {}) : (function () { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return blank(); } })();
  // Quyền theo chức năng (bản thử: tự chọn; bản máy chủ lấy từ tài khoản và kiểm ở máy chủ)
  const QUYEN = [['boc_tach', 'Bóc tách (nhập/sửa bộ cửa)'], ['bom_sx', 'BOM sản xuất'], ['hsgc', 'Hồ sơ gia công'], ['xem_gia', 'Xem giá / BOQ'], ['quan_tri', 'Quản trị hệ nhôm / công thức']];
  let ME = SRV ? Object.assign({ boc_tach: false, bom_sx: false, hsgc: false, xem_gia: false, quan_tri: false }, SRV.quyen) : (function () { try { return Object.assign({ boc_tach: true, bom_sx: true, hsgc: true, xem_gia: true, quan_tri: true }, JSON.parse(localStorage.getItem(KEY + '_quyen') || '{}')); } catch (e) { return { boc_tach: true, bom_sx: true, hsgc: true, xem_gia: true }; } })();
  const TAB_QUYEN = { 'tv-gia': 'xem_gia', 'tv-quan-tri': 'quan_tri', 'tv-kho': 'bom_sx', 'tv-profile': 'boc_tach', 'tv-kinh': 'boc_tach', 'tv-pk': 'boc_tach', 'list-cat': 'bom_sx', 'ban-ve': 'boc_tach', 'he-nhom': 'quan_tri', 'tv-he': 'quan_tri', 'tv-quy-tac': 'quan_tri', 'bo-cua': 'boc_tach', 'bom': 'bom_sx', 'gia-cong': 'hsgc', 'bao-gia': 'xem_gia' };
  const can = t => { t = String(t).replace(/-gc$/, ''); return !TAB_QUYEN[t] || ME[TAB_QUYEN[t]]; };
  function applyNav() { document.querySelectorAll('#nav button').forEach(b => { b.style.display = can(b.dataset.tab) ? '' : 'none'; }); }
  let sel = null, tab = 'du-an';
  // ---- 2 vùng dữ liệu (anh chốt 18/12/2026): DỰ ÁN ĐẤU THẦU (nhóm 1) và DỰ ÁN GIA CÔNG (nhóm 2).
  //      Dự án gia công tạo mới ở 2.1 hoặc CHÉP MỘT CHIỀU từ dự án đấu thầu; sửa bên gia công KHÔNG đụng hồ sơ đấu thầu.
  const KEY_GC = KEY + '_gc' + (SRV && SRV.id ? '_' + SRV.id : '');
  let PT = P, PG = (function () { try { const s = localStorage.getItem(KEY_GC); return s ? Object.assign(blank(), JSON.parse(s)) : null; } catch (e) { return null; } })();
  let CHE_DO = 'thau';
  const NHOM_GC = ['du-an-gc', 'bo-cua-gc', 'kiem-tra-gc', 'bom', 'gia-cong', 'list-cat', 'xuat', 'lai-lo'];
  const datP = x => { P = x; if (CHE_DO === 'gc') PG = x; else PT = x; };
  function doiCheDo(m) { if (m === CHE_DO) return; if (m === 'gc' && !PG) return; luuNgay(); CHE_DO = m; P = m === 'gc' ? PG : PT; sel = null; recalc(); }
  // ---- NHIỀU DỰ ÁN (anh yêu cầu 18/12/2026: trong mục Dự án có nhiều dự án khác nhau): kho DS = { thau: {id: dự án}, gc: {id: dự án} }
  //      dự án đang mở = PT / PG (như cũ); mỗi lần lưu chép vào kho; mở dự án khác = lấy từ kho. Kho ghi localStorage KEY_ds + code du-an-data.js (ds).
  const KEY_DS = KEY + '_ds';
  let DS = (() => { try { return Object.assign({ thau: {}, gc: {} }, JSON.parse(localStorage.getItem(KEY_DS) || '{}')); } catch (e) { return { thau: {}, gc: {} }; } })();
  if (CODE && window.ADP_DU_AN_CODE && window.ADP_DU_AN_CODE.ds && meta._luc_code === window.ADP_DU_AN_CODE._luc_code && !meta._chua_ghi) DS = Object.assign({ thau: {}, gc: {} }, window.ADP_DU_AN_CODE.ds);
  // giờ sửa chỉ đổi khi NỘI DUNG đổi (bỏ qua trường tự sinh: sua_luc, tt_kiem, he_list đồng bộ thư viện) – tránh báo sai "đấu thầu đã sửa sau lần chép"
  const noiDung = x => JSON.stringify(Object.assign({}, x, { sua_luc: 0, tt_kiem: 0, he_list: (x.he_list || []).filter(h => !h.tv) }));
  const vaoKho = (m, x) => { if (!x || SRV) return; if (!x.id) x.id = uid(); const cu = DS[m][x.id]; x.sua_luc = cu && cu.sua_luc && noiDung(cu) === noiDung(x) ? cu.sua_luc : new Date().toISOString(); DS[m][x.id] = JSON.parse(JSON.stringify(x)); localStorage.setItem(KEY_DS, JSON.stringify(DS)); };
  [['thau', PT], ['gc', PG]].forEach(([m, x]) => { if (x && !SRV && (!x.id || !DS[m][x.id])) vaoKho(m, x); });
  // mở / tạo / nhân bản / xoá dự án trong kho của nhóm đang làm (đấu thầu hoặc sản xuất)
  function moDuAn(id) { const x = DS[CHE_DO][id]; if (!x) return; save(); datP(Object.assign(blank(), JSON.parse(JSON.stringify(x)))); sel = null; save(); recalc(); renderAll(); toast('Đã mở dự án ' + (P.ten || id)); }
  function taoDuAn(goc) { save(); const x = goc ? JSON.parse(JSON.stringify(goc)) : blank(); x.id = uid(); x.ten = goc ? (goc.ten || 'Dự án') + ' (bản sao)' : 'Dự án mới'; delete x.nguon_thau; datP(Object.assign(blank(), x)); sel = null; save(); recalc(); renderAll(); toast(goc ? 'Đã nhân bản dự án' : 'Đã tạo dự án mới – dự án cũ vẫn trong danh sách'); }
  function xoaDuAn(id) { const x = DS[CHE_DO][id]; if (!x) return; if (x.id === P.id) { bao('Đang mở dự án này – mở dự án khác rồi mới xoá.'); return; }
    hoi('Xoá dự án "' + (x.ten || id) + '" khỏi danh sách ' + (CHE_DO === 'gc' ? 'SẢN XUẤT' : 'ĐẤU THẦU') + '? (bản sao lưu code vẫn giữ 30 lần ghi gần nhất trong data/_sao_luu)', 'Xoá').then(ok => { if (!ok) return; delete DS[CHE_DO][id]; localStorage.setItem(KEY_DS, JSON.stringify(DS)); daGhi(); renderDuAn(); toast('Đã xoá khỏi danh sách'); }); }
  // BẢNG TỔNG HỢP CHUNG (anh chọn 18/12/2026: thấy nhiều dự án cùng lúc): bấm ▸ bung danh sách bộ cửa của từng dự án ngay trong bảng
  const moRong = new Set(), cacheTH = new Map();
  function thDuAn(x) { if (x.id === P.id && TONG) return TONG; const k = x.id + '|' + (x.sua_luc || ''); if (cacheTH.has(k)) return cacheTH.get(k);
    let t = null; try { if (window.ADPHe) ADPHe.ap(x, D); if (window.ADPThuVien && ADPThuVien.ap) ADPThuVien.ap(D); t = E.tongHop(Object.assign(blank(), x), D); } catch (e) { t = null; }
    finally { if (window.ADPHe) ADPHe.ap(P, D); if (window.ADPThuVien && ADPThuVien.ap) ADPThuVien.ap(D); }
    cacheTH.set(k, t); return t; }
  function boCuaDuAnHtml(x) { const t = thDuAn(x); if (!t) return '<div class="msg w">Không tính được dự án này – bấm Mở để xem lỗi.</div>';
    const kgm = ma => D.kgm[E.chuan(ma)] || 0; let tKg = 0, tM2 = 0, tBo = 0;
    const dong = t.cua.map(({ door, r }, iSTT) => { const sl = Number(door.sl) || 1, kg = r.nhom.reduce((s, l) => s + l.len * l.n * kgm(l.ma), 0) / 1000 * sl, m2 = r.kinh.reduce((s, g) => s + g.w * g.h * (g.n || 1), 0) / 1e6 * sl;
      tKg += kg; tM2 += m2; tBo += sl; const kt = r.loi.length ? `<span class="pill" style="background:#A9474F;color:#fff">${r.loi.length} lỗi</span>` : r.canh_bao.length ? `<span class="pill">${r.canh_bao.length} cảnh báo</span>` : '<span class="pill ok">Đạt</span>';
      return `<tr><td class="n m">${iSTT + 1}</td><td><b>${esc(door.ky_hieu)}</b></td><td class="m">${esc(window.ADPMaMau ? ADPMaMau.ma(door, x) : '')}</td><td>${esc(tenLoai(door))}</td><td class="n m">${fmt(door.w)}×${fmt(door.h)}</td><td class="n m">${door.nc || ''}</td><td class="n m">${sl}</td><td class="m">${esc(door.pk || '')}</td><td class="n m">${fmt(kg, 1)}</td><td class="n m">${fmt(m2, 2)}</td><td>${kt}</td></tr>`; }).join('');
    return `<div class="tw" style="margin:4px 0 8px 18px"><table data-loc="0"><thead><tr><th class="n" style="width:40px">STT</th><th>Ký hiệu</th><th>Mã mẫu</th><th>Loại</th><th class="n">W×H</th><th class="n">Cánh</th><th class="n">SL</th><th>Phụ kiện</th><th class="n">Nhôm ≈ kg</th><th class="n">Kính m²</th><th>Kiểm tra</th></tr></thead><tbody>${dong || '<tr><td colspan="11" class="mut">Chưa có bộ cửa.</td></tr>'}`
      + `<tr style="font-weight:700"><td colspan="5">TỔNG</td><td class="n m">${tBo}</td><td></td><td class="n m">${fmt(tKg, 1)}</td><td class="n m">${fmt(tM2, 2)}</td><td></td></tr></tbody></table></div>`; }
  function dsDuAnHtml() { if (SRV) return ''; const ds = Object.values(DS[CHE_DO] || {}).sort((a, b) => String(b.sua_luc || '').localeCompare(String(a.sua_luc || '')));
    return `<div class="card" id="da-ds"><h2>Danh sách dự án ${CHE_DO === 'gc' ? 'sản xuất' : 'đấu thầu'} (${ds.length})</h2><div class="bar"><button class="btn pri" data-da="moi">＋ Tạo dự án mới</button><button class="btn" data-da="bung">${Object.keys(DS[CHE_DO] || {}).some(i => moRong.has(i)) ? '▴ Thu tất cả' : '▾ Bung tất cả'}</button><span class="mut">Bấm ▸ để xem bộ cửa của nhiều dự án cùng lúc · Tạo mới không xoá dự án cũ · Mở để sửa.</span></div>`
      + `<div class="tw"><table><thead><tr><th>Tên dự án</th><th>Địa chỉ</th><th class="n">Số bộ</th><th>Sửa lúc</th><th></th></tr></thead><tbody>`
      + ds.map(x => { const on = x.id === P.id, n = (x.doors || []).length; const mo = moRong.has(x.id); return `<tr${on ? ' style="outline:2px solid #fff"' : ''}><td><button class="btn sm" data-da="bat" data-id="${esc(x.id)}" title="Bung / thu bộ cửa" style="min-width:28px">${mo ? '▾' : '▸'}</button> <b>${esc(x.ten || '(chưa đặt tên)')}</b>${on ? ' <span class="pill ok">đang mở</span>' : ''} ${pillTT(x, CHE_DO)}${CHE_DO === 'gc' && x.nguon_thau ? `<div class="mut" style="font-size:12px;margin-left:34px">← từ đấu thầu <b>${esc(x.nguon_thau)}</b> · chép ${esc(lucVN(x.chep_luc))}${doiSau(x) ? ' · <span class="canh-sua">đấu thầu đã sửa sau lần chép</span>' : ''}</div>` : ''}</td><td>${esc(x.dia_chi || '')}</td><td class="n m">${n}</td><td class="m">${x.sua_luc ? esc(new Date(x.sua_luc).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })) : ''}</td>`
        + `<td class="nw">${on ? '' : `<button class="btn sm pri" data-da="mo" data-id="${esc(x.id)}">Mở</button> `}${CHE_DO === 'thau' ? `<button class="btn sm" data-da="sx" data-id="${esc(x.id)}" title="Chép bộ cửa của dự án này sang Sản xuất">→ Sản xuất</button> ` : ''}<button class="btn sm" data-da="ban" data-id="${esc(x.id)}">Nhân bản</button>${on ? '' : ` <button class="btn sm dan" data-da="xoa" data-id="${esc(x.id)}">Xoá</button>`}</td></tr>` + (mo ? `<tr><td colspan="5" style="padding:0">${boCuaDuAnHtml(x)}</td></tr>` : ''); }).join('')
      + `</tbody></table></div></div>`; }
  /* GHI TRỄ (đợt 1 trải nghiệm 21/12/2026): recalc chỉ hẹn ghi sau 1,2 s thao tác cuối; đổi dự án / đổi nhánh / đóng trang thì ghi ngay. save() gọi trực tiếp vẫn ghi ngay. */
  let henLuu = null, luuLuc = null;
  function veTrangThaiLuu() { const el = document.getElementById('tt-luu'); if (!el) return; el.innerHTML = henLuu ? '<i class="cham" style="background:var(--or)"></i>Đang chờ ghi…' : luuLuc ? '<i class="cham" style="background:var(--gr)"></i>Đã lưu ' + luuLuc.toLocaleTimeString('vi-VN') : '<i class="cham" style="background:var(--mu)"></i>Chưa có thay đổi'; }
  function luuTre() { clearTimeout(henLuu); henLuu = setTimeout(() => { henLuu = null; save(); }, 1200); veTrangThaiLuu(); }
  function luuNgay() { if (henLuu) { clearTimeout(henLuu); henLuu = null; save(); } }
  window.addEventListener('beforeunload', luuNgay); document.addEventListener('visibilitychange', () => { if (document.hidden) luuNgay(); });
  function save() { clearTimeout(henLuu); henLuu = null; luuLuc = new Date(); setTimeout(veTrangThaiLuu, 0); vaoKho(CHE_DO, P); if (CHE_DO === 'gc') { localStorage.setItem(KEY_GC, JSON.stringify(P)); daGhi(); return; } if (SRV) { SRV.luu(P); return; } localStorage.setItem(KEY, JSON.stringify(P)); daGhi(); }
  if (CODE) CODE.dangKy('du-an-data.js', 'ADP_DU_AN_CODE', () => ({ thau: PT, gc: PG, ds: DS }), luc => { meta = { _luc_code: luc }; localStorage.setItem(META, JSON.stringify(meta)); });
  // hộp hỏi / báo vẽ trong trang (18/12/2026): confirm / alert của trình duyệt bị trình duyệt trong app tự trả "Hủy" → không xoá được
  function hoi(msg, nut, chiBao) { return new Promise(res => { const o = document.createElement('div'); o.className = 'hoi-nen';
    o.innerHTML = `<div class="hoi" role="dialog"><div class="hoi-nd">${esc(msg).replace(/\n/g, '<br>')}</div><div class="bar" style="justify-content:flex-end;margin:14px 0 0">${chiBao ? '' : '<button class="btn" data-h="0">Hủy</button>'}<button class="btn ${chiBao ? 'pri' : 'dan'}" data-h="1">${esc(nut || (chiBao ? 'Đã hiểu' : 'Đồng ý'))}</button></div></div>`;
    const xong = v => { o.remove(); document.removeEventListener('keydown', ph); res(v); };
    const ph = e => { if (e.key === 'Escape') xong(false); else if (e.key === 'Enter') xong(true); };
    o.onclick = e => { const b = e.target.closest('[data-h]'); if (b) xong(b.dataset.h === '1'); else if (e.target === o) xong(false); };
    document.addEventListener('keydown', ph); document.body.appendChild(o); setTimeout(() => { const b = o.querySelector('[data-h="1"]'); if (b) b.focus(); }, 0); }); }
  const bao = msg => hoi(msg, '', true);
  // hộp hỏi CÓ Ô NHẬP LÝ DO (xoá REV – anh 19/12/2026: "có lý do, nhận lý do", nút "Đồng ý xoá"): trả lý do (≥ 5 ký tự) hoặc null nếu Hủy
  function hoiLyDo(msg, nut) { return new Promise(res => { const o = document.createElement('div'); o.className = 'hoi-nen';
    o.innerHTML = `<div class="hoi" role="dialog"><div class="hoi-nd">${esc(msg).replace(/\n/g, '<br>')}</div><label class="lb" style="display:block;margin:12px 0 4px">LÝ DO (bắt buộc)</label><textarea id="hoi-ly-do" rows="3" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px" placeholder="vd: lưu nhầm, trùng REV03; bản thử phương án cửa trượt…"></textarea><div class="mut" id="hoi-ly-do-bao" style="font-size:12px;min-height:16px"></div><div class="bar" style="justify-content:flex-end;margin:8px 0 0"><button class="btn" data-h="0">Hủy</button><button class="btn dan" data-h="1">${esc(nut || 'Đồng ý xoá')}</button></div></div>`;
    const ta = o.querySelector('#hoi-ly-do'), xong = v => { o.remove(); document.removeEventListener('keydown', ph); res(v); };
    const thu = () => { const v = ta.value.trim(); if (v.length < 5) { o.querySelector('#hoi-ly-do-bao').textContent = '⚠ Ghi lý do rõ ràng (ít nhất 5 ký tự).'; ta.focus(); return; } xong(v); };
    const ph = e => { if (e.key === 'Escape') xong(null); };
    o.onclick = e => { const b = e.target.closest('[data-h]'); if (b) { if (b.dataset.h === '1') thu(); else xong(null); } else if (e.target === o) xong(null); };
    document.addEventListener('keydown', ph); document.body.appendChild(o); setTimeout(() => ta.focus(), 0); }); }
  async function xoaRevUI(ma) { if (!window.ADPRev) return; const o = ADPRev.dsCache(CHE_DO, P), r = o && o.ds.find(x => x.ma === ma); if (!r) return;
    if (r.loai === 'PHAT_HANH') { bao(ma + ' là bản PHÁT HÀNH – không xoá được (hồ sơ đã gửi xưởng).'); return; }
    const ht = ADPRev.hienTai(o, P), ly = await hoiLyDo('Xoá ' + ma + ' (' + new Date(r.luc).toLocaleString('vi-VN') + ' · ' + (r.data.doors || []).length + ' bộ)' + (r.ghi ? '\n“' + r.ghi + '”' : '') + '?\nREV chuyển vào mục ĐÃ XOÁ ở Lịch sử REV (lấy lại được). Dự án hiện tại không đổi' + (ht && ht.ma === ma && ht.trung ? ' – bản hiện tại vẫn giữ nguyên, chỉ mất mốc ' + ma : '') + '.', 'Đồng ý xoá ' + ma);
    if (!ly) return; try { await ADPRev.xoaRev({ P, m: CHE_DO }, ma, ly); if (XEM_REV === ma) XEM_REV = ''; toast('Đã xoá ' + ma + ' – lý do: ' + ly); } catch (e) { bao(e.message); } }
  window.ADPHoi = { hoi, bao };
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200); }

  // ---------- tính (có cache theo lần render) ----------
  let TONG = null;
  // hệ nhôm của Thư viện chung chép vào dự án mỗi lần tính (đánh dấu tv:1) → engine, mã mẫu, phiếu in dùng được như cũ; hệ riêng cũ của dự án giữ nguyên
  function dongBoHe(x) { if (!x || !window.ADPThuVien || !ADPThuVien.heList) return; const g = ADPThuVien.heList();
    x.he_list = (x.he_list || []).filter(h => !h.tv && !g.some(k => k.id === h.id)).concat(g.map(h => Object.assign(JSON.parse(JSON.stringify(h)), { tv: 1 }))); }
  function recalc() { dongBoHe(P); if (window.ADPHe) ADPHe.ap(P, D); TONG = E.tongHop(P, D); try { P.tt_kiem = { loi: TONG.loi.length, lech: window.ADPKiemQuyTac ? ADPKiemQuyTac.kiem(TONG).filter(x => x.muc === 'LECH').length : 0 }; } catch (e) { } luuTre(); renderStat(); window.dispatchEvent(new CustomEvent('adp:tinh', { detail: TONG })); const sb = document.getElementById('da-buoc'); if (sb) sb.innerHTML = buocHtml(); }
  // ===== A · TRẠNG THÁI DỰ ÁN / ĐỢT + B · PHÁT HÀNH REV & KHOÁ (anh duyệt 18/12/2026) =====
  //  Mốc lưu trong dự án: P.moc = [{ma, luc, rev?, thu_muc?, ghi?}] (nằm trong du-an-data.js) · P.tt_kiem = {loi, lech} cập nhật mỗi lần tính
  //  Đấu thầu: Nháp → Đã kiểm (tự: 0 lỗi + 0 LỆCH quy tắc) → Đã báo giá → Trúng thầu (hoặc Trượt)
  //  Sản xuất: Đang lập → Đã kiểm → Đã phát hành Rev n (KHOÁ sửa) → Đã cắt ; sửa sau phát hành = mở sửa đổi Rev n+1 có lý do
  const TT = { thau: [['NHAP', 'Nháp'], ['DA_KIEM', 'Đã kiểm'], ['DA_BAO_GIA', 'Đã báo giá'], ['TRUNG_THAU', 'Trúng thầu']], gc: [['NHAP', 'Đang lập'], ['DA_KIEM', 'Đã kiểm'], ['DA_PHAT_HANH', 'Đã phát hành'], ['DA_CAT', 'Đã cắt']] };
  function trangThai(x, m) { x = x || {}; const moc = (x.moc || []).filter(k => k.ma !== 'KHOI_PHUC'), cuoi = moc[moc.length - 1], ok = (x.doors || []).length && x.tt_kiem && !x.tt_kiem.loi && !x.tt_kiem.lech;
    if (cuoi && cuoi.ma === 'SUA_DOI') return { ma: ok ? 'DA_KIEM' : 'NHAP', ten: 'Đang sửa Rev ' + cuoi.rev + (ok ? ' · đã kiểm' : ''), sua: cuoi.rev };
    if (cuoi && cuoi.ma === 'TRUOT') return { ma: 'TRUOT', ten: 'Trượt thầu' };
    if (cuoi) { const t = TT[m].find(k => k[0] === cuoi.ma); if (t) return { ma: cuoi.ma, ten: t[1] + (cuoi.rev != null ? ' Rev ' + cuoi.rev : ''), rev: cuoi.rev }; }
    return ok ? { ma: 'DA_KIEM', ten: 'Đã kiểm' } : { ma: 'NHAP', ten: m === 'gc' ? 'Đang lập' : 'Nháp' }; }
  const khoa = () => CHE_DO === 'gc' && !!(P && P.khoa);
  const revSau = () => (P.rev == null ? 0 : P.rev + 1);
  function pillTT(x, m) { const t = trangThai(x, m), mau = { NHAP: '', DA_KIEM: 'ok', DA_BAO_GIA: 'tt-b', TRUNG_THAU: 'tt-t', DA_PHAT_HANH: 'tt-p', DA_CAT: 'tt-c', TRUOT: 'tt-x' }[t.ma] || '';
    return `<span class="pill tt ${mau}">${x && x.khoa ? '🔒 ' : ''}${esc(t.ten)}</span>`; }
  function datMoc(ma, ghi) { (P.moc = P.moc || []).push(Object.assign({ ma, luc: new Date().toISOString() }, ghi || {})); save(); recalc(); renderAll(); veKhoa(); }
  function phatHanh(thuMuc) { const rev = revSau(); P.rev = rev; P.khoa = true; datMoc('DA_PHAT_HANH', { rev, thu_muc: thuMuc || '' }); toast('Đã phát hành Rev ' + rev + ' – hồ sơ đợt đã khoá'); luuRev('PHAT_HANH', 'phát hành Rev ' + rev, thuMuc); }
  /* LỊCH SỬ REV (js/rev.js, anh yêu cầu 19/12/2026): ảnh chụp toàn bộ dự án vào data/rev-<gc|thau>-<id>-data.js – tự lưu khi phát hành / xuất hồ sơ */
  function luuRev(loai, ghi, thuMuc) { if (!window.ADPRev || SRV || !P || !P.id) return Promise.resolve(null); return ADPRev.tao({ P, m: CHE_DO, TONG }, loai, ghi, thuMuc).then(r => { if (r) XEM_REV = ''; if (r && P.rev_lay) { delete P.rev_lay; save(); } veNavDuAn(); if (/^bo-cua/.test(tab)) renderBoCua(); if (r && loai !== 'XUAT') toast('Đã lưu ' + r.ma + (r.lay ? ' – ghi dấu ' + Object.keys(r.lay).length + ' bộ lấy từ REV cũ' : '')); return r; }).catch(e => { console.error(e); toast('Chưa lưu được REV: ' + e.message); return null; }); }
  let REV_CHON = ''; window.addEventListener('adp:rev', () => { try { veNavDuAn(); if (/^bo-cua/.test(tab)) renderBoCua(); } catch (e) { } });
  function renderRev() { const el = $('#tab-rev'); if (!el || !window.ADPRev) return; const chon = REV_CHON; REV_CHON = '';
    ADPRev.render(el, { P, m: CHE_DO, TONG, esc, fmt, toast, bao, hoi, hoiLyDo, chon, taoDuAn: x => taoDuAnTu(x), datLai: x => { datP(Object.assign(blank(), x)); sel = null; save(); recalc(); renderAll(); veNavDuAn(); } }).catch(e => { el.innerHTML = '<h1>Lịch sử REV</h1><div class="msg e">' + esc(e.message) + '</div>'; }); }
  function taoDuAnTu(x) { save(); x.id = uid(); delete x.nguon_thau; datP(Object.assign(blank(), x)); sel = null; save(); recalc(); renderAll(); toast('Đã mở bản sao: ' + (x.ten || '')); }
  // khoá: chặn mọi thao tác sửa trên các trang của dự án sản xuất đã phát hành (vẫn xem, xuất, mở dự án khác được)
  function veKhoa() { const k = khoa(); document.body.classList.toggle('khoa-ho-so', k); let b = document.getElementById('khoa-bang');
    if (!b) { b = document.createElement('div'); b.id = 'khoa-bang'; const g = document.getElementById('g-kpi'); if (g) g.insertAdjacentElement('afterend', b); }
    b.innerHTML = k ? `🔒 <b>ĐÃ PHÁT HÀNH Rev ${P.rev}</b> – hồ sơ đợt đang khoá, chỉ xem / xuất. Muốn sửa: 2.1 Dự án › <b>Mở sửa đổi Rev ${revSau()}</b> (ghi lý do).` : ''; b.style.display = k && /^(du-an-gc|bo-cua-gc|kiem-tra-gc|bom|gia-cong|list-cat|xuat)$/.test(tab) ? '' : 'none'; }
  ['click', 'input', 'change', 'paste', 'keydown'].forEach(ev => document.addEventListener(ev, e => {
    if (!khoa()) return; const t = e.target; if (!t || !t.closest) return;
    if (!t.closest('#tab-bo-cua, #tab-list-cat, #tab-ban-ve, #tab-du-an')) return;
    if (t.closest('#da-ds, #sx-chep, #da-buoc, [data-go], [data-x], .loc-btn, .loc-dd, #nav')) return;
    const nut = t.closest('input, select, textarea, button, [contenteditable]'); if (!nut) return;
    if (ev === 'keydown' && !/^(INPUT|TEXTAREA|SELECT)$/.test(nut.tagName)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (ev === 'click' || ev === 'paste') toast('Hồ sơ đã phát hành Rev ' + P.rev + ' – mở sửa đổi ở 2.1 Dự án để sửa'); }, true));
  // thanh tiến độ (thay 4 thẻ BƯỚC cũ) – bấm bước để mở mục, nút mốc theo trạng thái
  function buocHtml() {
    const m = CHE_DO, st = trangThai(P, m), ds = TT[m], i = Math.max(0, ds.findIndex(k => k[0] === st.ma)), moc = P.moc || [], n = P.doors.length, loi = TONG.loi.length, lech = (P.tt_kiem || {}).lech || 0;
    const gcT = t => m === 'gc' && /^(du-an|bo-cua|kiem-tra)$/.test(t) ? t + '-gc' : t, luc = ma => { const k = [...moc].reverse().find(x => x.ma === ma); return k ? lucVN(k.luc) : ''; };
    const den = { NHAP: m === 'gc' ? 'bo-cua' : 'bo-cua', DA_KIEM: 'kiem-tra', DA_BAO_GIA: 'bao-gia', TRUNG_THAU: 'du-an', DA_PHAT_HANH: 'xuat', DA_CAT: 'list-cat' };
    const buoc = ds.map((k, j) => `<a class="tt-buoc ${st.ma === 'TRUOT' ? '' : j < i ? 'xong' : j === i ? 'on' : ''}" data-go="${gcT(den[k[0]])}"><span class="tt-so m">${j < i ? '✓' : String(j + 1).padStart(2, '0')}</span><span class="tt-ten">${k[1]}${k[0] === 'DA_PHAT_HANH' && P.rev != null ? ' Rev ' + P.rev : ''}</span><span class="tt-luc m">${j === 0 ? n + ' bộ' : j === 1 ? (loi ? loi + ' lỗi' : lech ? lech + ' lệch' : n ? '0 lỗi · 0 lệch' : '') : luc(k[0])}</span></a>`).join('<i class="tt-noi"></i>');
    let nut = '';
    if (m === 'thau') {
      if (st.ma === 'NHAP') nut = `<span class="mut">Hết lỗi và 0 LỆCH quy tắc ở Kiểm tra thì tự sang <b>Đã kiểm</b>.</span> <button class="btn" data-go="kiem-tra">Mở Kiểm tra</button>`;
      else if (st.ma === 'DA_KIEM') nut = `<button class="btn pri" data-moc="DA_BAO_GIA">✓ Đánh dấu đã gửi báo giá</button> <button class="btn" data-go="bao-gia">Mở Báo giá</button>`;
      else if (st.ma === 'DA_BAO_GIA') nut = `<button class="btn pri" data-moc="TRUNG_THAU">★ Trúng thầu</button> <button class="btn" data-moc="TRUOT">Trượt thầu</button>`;
      else if (st.ma === 'TRUNG_THAU') nut = `<button class="btn pri" data-sx="1">→ Chép sang Sản xuất (đợt mới)</button>`;
      else if (st.ma === 'TRUOT') nut = `<span class="mut">Dự án trượt thầu – giữ để tham khảo.</span> <button class="btn" data-moc="DA_BAO_GIA">Mở lại</button>`;
    } else {
      if (P.khoa) nut = `<span class="pill tt tt-p">🔒 Đã phát hành Rev ${P.rev} · ${esc(luc('DA_PHAT_HANH'))}</span>${st.ma !== 'DA_CAT' ? ' <button class="btn" data-moc="DA_CAT">✂ Đánh dấu đã cắt xong</button>' : ''} <input id="moc-lydo" placeholder="Lý do sửa đổi (bắt buộc)" style="min-width:220px"> <button class="btn" data-moc="SUA_DOI">✎ Mở sửa đổi Rev ${revSau()}</button>`;
      else if (st.ma === 'NHAP') nut = `<span class="mut">${st.sua != null ? 'Đang sửa đổi Rev ' + st.sua + '. ' : ''}Hết lỗi và 0 LỆCH quy tắc thì phát hành được.</span> <button class="btn" data-go="kiem-tra-gc">Mở Kiểm tra</button>`;
      else nut = `<button class="btn pri" data-moc="DA_PHAT_HANH">🔒 Phát hành Rev ${revSau()} (khoá hồ sơ)</button> <button class="btn" data-go="xuat">Xuất trọn bộ + phát hành</button>`;
    }
    const ls = moc.slice(-4).reverse().map(k => `<span class="m">${esc(lucVN(k.luc))}</span> ${esc({ DA_BAO_GIA: 'Đã báo giá', TRUNG_THAU: 'Trúng thầu', TRUOT: 'Trượt thầu', DA_PHAT_HANH: 'Phát hành Rev ' + k.rev, DA_CAT: 'Đã cắt', SUA_DOI: 'Mở sửa đổi Rev ' + k.rev + (k.ghi ? ' – ' + k.ghi : '') }[k.ma] || k.ma)}`).join(' · ');
    return `<div class="card tt-the"><div class="tt-dau"><span class="lb">TIẾN ĐỘ ${m === 'gc' ? 'ĐỢT SẢN XUẤT' : 'DỰ ÁN ĐẤU THẦU'}</span>${pillTT(P, m)}</div><div class="tt-thanh">${buoc}</div><div class="bar" style="margin:10px 0 0;flex-wrap:wrap;align-items:center">${nut}</div>${ls ? `<div class="mut" style="font-size:12px;margin-top:6px">Mốc gần nhất: ${ls}</div>` : ''}</div>`;
  }  // MENU theo dự án: tên dự án đang mở làm nhánh, các mục làm việc nằm trong nhánh; dự án khác liệt kê bên dưới, bấm là mở
  function veNavDuAn() { if (SRV) return; ['thau', 'gc'].forEach(m => { const cur = m === 'thau' ? PT : PG, ten = document.querySelector('#nav .nav-da-ten[data-m="' + m + '"]'), kh = document.querySelector('#nav .nav-da-khac[data-m="' + m + '"]'), khoi = ten && ten.parentElement; if (!ten) return;
    khoi.classList.toggle('trong', !cur);
    ten.innerHTML = cur ? esc(cur.ten || '(chưa đặt tên)') + '<small>' + (cur.doors || []).length + ' bộ · ' + esc(trangThai(cur, m).ten) + (cur.khoa ? ' 🔒' : '') + '</small>'  : 'Chưa có dự án<small>bấm ＋ Thêm dự án</small>'; ten.title = 'Mở danh sách dự án';
    /* ô chọn REV ở menu đã bỏ (anh 19/12/2026) – REV01 · REV02 … nằm trên thanh REV trong trang Bộ cửa của dự án */
    kh.innerHTML = Object.values(DS[m] || {}).filter(x => !cur || x.id !== cur.id).sort((a, b) => String(b.sua_luc || '').localeCompare(String(a.sua_luc || ''))).map(x => '<div data-mo-da="' + esc(x.id) + '" data-m="' + m + '" title="Mở dự án này">' + esc(x.ten || '(chưa đặt tên)') + '</div>').join(''); }); }
  function moDuAnMenu(m, id) { const dsTab = m === 'gc' ? 'du-an-gc' : 'du-an'; if (m !== CHE_DO) show(dsTab); if (m === CHE_DO) moDuAn(id); show(dsTab); }
  function renderStat() {
    veNavDuAn(); try { veKhoa(); } catch (e) { }
    const loi = TONG.loi.length, cb = TONG.canh_bao.length;
    /* đợt 1: bỏ 3 ô Bộ cửa / Lỗi / Cảnh báo (trùng thanh số trên) – thay bằng trạng thái lưu */
    $('#stat').innerHTML = `<div id="tt-luu" class="tt-luu" title="Dữ liệu tự lưu trên máy và ghi vào data/du-an-data.js"></div>`; veTrangThaiLuu(); void loi; void cb;
    $('#ver').textContent = 'Dữ liệu: ' + D.nguon + ' · ' + D.sha256_16 + ' · ' + D.tao_luc;
  }

  // ---------- bản vẽ SVG ----------
  function draw(d) {
    if (window.ADPVe) return ADPVe.bo(d);   // hình bộ cửa kiểu bản vẽ (js/ve-bo.js, 18/12/2026)
    const W = Number(d.w) || 1200, H = Number(d.h) || 1200, nc = Number(d.nc) || 1;
    const maxw = 300, maxh = 240, k = Math.min(maxw / W, maxh / H), w = W * k, h = H * k, m = 28;
    let s = `<svg viewBox="0 0 ${w + m * 2} ${h + m * 2}" width="100%" style="max-height:300px" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI" font-size="11">`;
    s += `<rect x="${m}" y="${m}" width="${w}" height="${h}" fill="#dff1fb" stroke="#16202e" stroke-width="3"/>`;
    const fr = Math.max(4, 36 * k);
    if (d.loai === 'SL5') {
      const pw = (w - 2 * fr + 8) / 2;
      s += `<rect x="${m + fr}" y="${m + fr}" width="${pw}" height="${h - 2 * fr}" fill="#eaf7ff" stroke="#16202e" stroke-width="2"/>`;
      s += `<rect x="${m + w - fr - pw}" y="${m + fr}" width="${pw}" height="${h - 2 * fr}" fill="#d3ecfa" stroke="#16202e" stroke-width="2"/>`;
      s += `<path d="M${m + w / 2 - 28} ${m + h / 2} h56 m-10 -8 l10 8 l-10 8" stroke="#0b5cff" fill="none" stroke-width="2"/>`;
    } else if (d.loai === 'DQ' && Number(d.yd) > 0) {
      const cw = (w - 2 * fr) / nc, yy = m + h - Number(d.yd) * k;
      for (let i = 0; i < nc; i++) { const x = m + fr + i * cw;
        s += `<rect x="${x + 1}" y="${m + fr}" width="${cw - 2}" height="${h - 2 * fr}" fill="${d.vd_loai ? '#f3f3f3' : '#eaf7ff'}" stroke="#16202e" stroke-width="2"/><line x1="${x + 1}" x2="${x + cw - 1}" y1="${yy}" y2="${yy}" stroke="#c00" stroke-width="3"/><text x="${x + cw / 2}" y="${yy - 4}" text-anchor="middle" fill="#c00">${esc(d.yd)}</text>`; }
    } else {
      const cw = (w - 2 * fr) / nc;
      for (let i = 0; i < nc; i++) {
        const x = m + fr + i * cw;
        s += `<rect x="${x + 1}" y="${m + fr}" width="${cw - 2}" height="${h - 2 * fr}" fill="#eaf7ff" stroke="#16202e" stroke-width="2"/>`;
        const hat = d.sh === '1';
        if (hat) s += `<path d="M${x + 3} ${m + h - fr - 2} L${x + cw / 2} ${m + fr + 4} L${x + cw - 3} ${m + h - fr - 2}" stroke="#0b5cff" fill="none" stroke-dasharray="5 4"/>`;
        else { const ra = (d.mo || 'RA') === 'RA'; const left = i % 2 === 0;
          s += `<path d="M${left ? x + cw - 4 : x + 4} ${m + fr + 4} L${left ? x + 4 : x + cw - 4} ${m + h / 2} L${left ? x + cw - 4 : x + 4} ${m + h - fr - 4}" stroke="${ra ? '#0b5cff' : '#d98200'}" fill="none" stroke-dasharray="5 4"/>`; }
      }
    }
    s += `<text x="${m + w / 2}" y="${m - 10}" text-anchor="middle">${esc(d.w)}</text><text x="${m - 10}" y="${m + h / 2}" text-anchor="middle" transform="rotate(-90 ${m - 10} ${m + h / 2})">${esc(d.h)}</text></svg>`;
    return s;
  }

  // ---------- dự án ----------
  function renderDuAn() {
    const f = (k, l, t, ex) => `<div><label>${l}</label><input data-k="${k}" type="${t || 'text'}" value="${esc(P[k])}" ${ex || ''}></div>`;
    const doday = ['1.2', '1.4', '1.6', '1.8', '2'];
    $('#tab-du-an').innerHTML = `
      <h1>${CHE_DO === 'gc' ? 'Dự án hồ sơ gia công' : 'Dự án đấu thầu'}</h1><div class="sub">${CHE_DO === 'gc' ? 'Bản riêng cho sản xuất – sửa ở đây KHÔNG thay đổi hồ sơ đấu thầu.' + (P.nguon_thau ? ' Chép từ dự án đấu thầu "' + esc(P.nguon_thau) + '" lúc ' + esc(lucVN(P.chep_luc)) + '.' : ' Tạo mới ở hồ sơ gia công.') : 'Thông tin dự án và thông số chung. Dữ liệu lưu trên trình duyệt này; dùng Xuất/Nhập để chuyển máy.'}</div>
      ${CHE_DO === 'gc' ? chepHtml() + '<div class="bar"><button class="btn" id="gc-bocua">✎ Sửa bộ cửa của dự án sản xuất đang mở</button></div>' : ''}
      <div class="buoc" id="da-buoc">${buocHtml()}</div>${dsDuAnHtml()}
      <div class="card"><h2>Thông tin công trình</h2><div class="grid g3">
        ${f('ten', 'Tên công trình')}${f('dia_chi', 'Địa chỉ')}${f('chu_dau_tu', 'Chủ đầu tư / Tổng thầu')}
        ${f('nguoi_lap', 'Người lập')}${f('ngay', 'Ngày lập', 'date')}${f('so_hsgc', 'Số HSGC (vd HSGC-105L-01)')}
        ${f('tang', 'Tầng / đợt (vd TẦNG 2+3)')}
        <div><label>Hệ nhôm mặc định</label><select data-k="he">${heOptsDuAn().map(o => `<option value="${esc(o[0])}" ${P.he === o[0] ? 'selected' : ''} ${o[2] ? 'disabled' : ''}>${esc(o[1])}${o[2] ? ' · chọn ở 1.3 Thêm bộ cửa' : ''}</option>`).join('')}</select></div>
        <div><label>Độ dày nhôm (mm)</label><select data-k="doday">${doday.map(x => `<option ${P.doday === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        ${f('mau', 'Màu sơn')}
        <div><label>Hãng phụ kiện</label><select data-k="pk">${['KINLONG', 'DRAHO', 'CMECH'].map(x => `<option ${P.pk === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Loại kính mặc định</label><select data-k="kinh">${kinhDs().map(x => `<option ${P.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><textarea data-k="ghi_chu" rows="2">${esc(P.ghi_chu)}</textarea></div>
      </div></div>
      <div class="card"><h2>Thông số giá</h2><div class="grid g4">
        ${f('gia_nhom_kg', 'Đơn giá nhôm (đ/kg, chưa VAT)', 'number', 'placeholder="trống = theo Thư viện 3.4"')}${f('loi_nhuan', 'Lợi nhuận (%)', 'number')}${f('vat', 'VAT (%)', 'number')}
      </div><div class="mut" style="margin-top:8px">Đơn giá nhôm, kính, phụ kiện khai báo ở <b>Thư viện → 3.4 Đơn giá</b>; ô đơn giá nhôm ở đây chỉ nhập khi dự án dùng giá riêng. Chiều dài cây, mạch cắt, dải cây: mục <b>2.6 List cắt</b>.</div></div>
      <div class="bar"><button class="btn" id="b-xuat">⬇ Xuất dự án (JSON)</button><label class="btn" style="margin:0">⬆ Nhập dự án<input type="file" id="b-nhap" accept=".json" hidden></label>
        <button class="btn" id="b-moi">＋ Tạo dự án mới</button></div>`;
    $('#da-buoc').onclick = e => { const mc = e.target.closest('[data-moc]');
      if (mc) { const ma = mc.dataset.moc; if (ma === 'DA_PHAT_HANH') { hoi('Phát hành Rev ' + revSau() + ' cho \u0022' + (P.ten || '') + '\u0022? Hồ sơ đợt sẽ KHOÁ sửa; muốn sửa phải mở sửa đổi có lý do.', 'Phát hành').then(ok => { if (ok) phatHanh(''); }); return; }
        if (ma === 'SUA_DOI') { const ly = ($('#moc-lydo') || {}).value; if (!ly || !ly.trim()) { bao('Ghi lý do sửa đổi trước.'); return; } P.khoa = false; datMoc('SUA_DOI', { rev: revSau(), ghi: ly.trim() }); toast('Đã mở sửa đổi Rev ' + revSau()); return; }
        datMoc(ma); return; }
      if (e.target.closest('[data-sx]')) { sangSX(P.id); return; }
      const a = e.target.closest('[data-go]'); if (a && can(a.dataset.go)) show(a.dataset.go); };
    $('#tab-du-an').onchange = e => { const q = e.target.dataset.q; if (!q) return; ME[q] = e.target.checked; localStorage.setItem(KEY + '_quyen', JSON.stringify(ME)); applyNav(); renderXuat(); };
    $('#tab-du-an').oninput = e => { const k = e.target.dataset.k; if (!k) return; P[k] = e.target.type === 'number' ? Number(e.target.value) : e.target.value; recalc(); };
    $('#b-xuat').onclick = () => download((P.ten || 'du-an') + '.adp-boctach.json', JSON.stringify(P, null, 1), 'application/json');
    $('#b-nhap').onchange = e => { const r = new FileReader(); r.onload = () => { try { datP(Object.assign(blank(), JSON.parse(r.result))); save(); recalc(); renderAll(); toast('Đã nhập dự án'); } catch (x) { bao('File không đúng định dạng: ' + x.message); } }; r.readAsText(e.target.files[0]); };
    if ($('#da-ds')) $('#da-ds').onclick = e => { const b = e.target.closest('[data-da]'); if (!b) return; const id = b.dataset.id, k = b.dataset.da;
      if (k === 'bat') { moRong.has(id) ? moRong.delete(id) : moRong.add(id); renderDuAn(); return; }
      if (k === 'bung') { const ids = Object.keys(DS[CHE_DO]); if (ids.some(i => moRong.has(i))) ids.forEach(i => moRong.delete(i)); else Object.keys(DS[CHE_DO]).forEach(i => moRong.add(i)); renderDuAn(); return; }
      if (k === 'sx') { sangSX(id); return; }
      if (k === 'moi') taoDuAn(); else if (k === 'mo') moDuAn(id); else if (k === 'ban') taoDuAn(DS[CHE_DO][id]); else if (k === 'xoa') xoaDuAn(id); };
    $('#b-moi').onclick = () => { if (SRV && CHE_DO !== 'gc') { SRV.moi(); return; } if (!SRV) { taoDuAn(); return; } hoi('Xoá dự án ' + (CHE_DO === 'gc' ? 'GIA CÔNG' : 'ĐẤU THẦU') + ' hiện tại và tạo dự án mới? (Hãy xuất JSON trước nếu cần giữ)', 'Xoá & tạo mới').then(ok => { if (ok) { datP(blank()); sel = null; recalc(); renderAll(); } }); };
    if ($('#gc-bocua')) $('#gc-bocua').onclick = () => show('bo-cua', true); ganChep();
  }

  // ---------- bộ cửa ----------
  function newDoor(loai) {
    if (loai === 'LUOI') return { id: uid(), ky_hieu: 'L' + (P.doors.length + 1), loai, sl: 1, w: 1500, h: 2400, nc: 1, he: P.he, doday: P.doday, kinh: P.kinh, pk: P.pk, ghi_chu: '',
      luoi: { cols: [{ w: '' }, { w: '900' }], rows: [{ h: '' }], jc: ['C3300'], jr: [], cells: [['F1', 'D1']], blocks: { F1: { loai: 'F' }, D1: { loai: 'DQ', nc: 1, mo: 'RA' } } } };
    const nc = loai === 'SL5' ? 2 : 1;
    return { id: uid(), ky_hieu: (loai === 'DQ' ? 'D' : loai === 'SL5' ? 'SL' : 'S') + (P.doors.length + 1), loai, sl: 1, w: loai === 'DQ' ? 900 : 1200, h: loai === 'DQ' ? 2200 : 1300, nc,
      he: P.he, doday: P.doday, kinh: P.kinh, pk: P.pk, mo: 'RA', sh: '0', ci: '0', dn: '0', ghi_chu: '' };
  }
  // MÃ MẪU (quy tắc anh duyệt 18/12/2026 – js/ma-mau.js): tự sinh, thêm đặc điểm, sửa tay được, kiểm đúng quy tắc
  const maMau = d => window.ADPMaMau ? ADPMaMau.ma(d, P) : '';
  function maMauHtml(d, inp) { if (!window.ADPMaMau) return ''; const m = maMau(d), loi = ADPMaMau.kiem(m);
    return `<div style="grid-column:span 3;display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div><label>Mã mẫu</label><div class="m" style="font-size:17px;font-weight:700;padding:6px 10px;border-radius:8px;background:var(--hi-bg,#fff);color:var(--hi-tx,#111)">${esc(m)}</div></div>`
      + `<div style="flex:1;min-width:220px"><label>Đặc điểm (K1 · KN · KTD · VU · PM · TBV, nối bằng .)</label><input data-d="ma_dd" value="${esc(d.ma_dd || '')}" placeholder="vd KTD.VU"></div>`
      + `<div style="flex:1;min-width:220px"><label>Sửa tay cả mã (trống = tự sinh)</label><input data-d="ma_mau" value="${esc(d.ma_mau || '')}" placeholder="${esc(ADPMaMau.tuSinh(d, P))}"></div></div>`
      + (loi.length ? `<div style="grid-column:span 3">${loi.map(x => `<div class="msg w">Mã mẫu: ${esc(x)}</div>`).join('')}</div>` : ''); }
  function renderBoCua() {
    const d = P.doors.find(x => x.id === sel);
    DV_REV = window.ADPRev && !SRV ? ADPRev.dauVetCache(CHE_DO, P) : null;   /* dấu vết REV từng bộ (19/12/2026) */
    const rows = TONG.cua.map(({ door, r }, iSTT) => `<tr data-id="${door.id}" style="cursor:pointer" class="${door.id === sel ? 'chon' : ''}">
      <td class="n m">${iSTT + 1}</td><td><b>${esc(door.ky_hieu)}</b></td><td class="m nw">${esc(maMau(door))}</td><td class="bc-loai" title="${esc(tenLoai(door))}">${esc(tenLoai(door))}</td><td class="n">${fmt(door.w)}×${fmt(door.h)}</td><td class="n">${door.nc}</td><td class="n">${door.sl}</td>
      <td>${r.loi.length ? '<span class="pill e">' + r.loi.length + ' lỗi</span>' : r.canh_bao.length ? '<span class="pill w">' + r.canh_bao.length + ' cảnh báo</span>' : '<span class="pill ok">Đạt</span>'}</td>
      <td class="rv-cot" data-loc-v="${esc(dvLoc(door))}">${DV_REV && DV_REV.coRev ? `<span class="rvl-nut" data-rvl="${esc(door.id)}" title="Lấy bộ này từ REV cũ (thay / thêm bản sao)">⟲</span>` : ''}${dvBo(door, 'bang')}</td></tr>`).join('') + (DV_REV && DV_REV.xoa.length ? `<tr><td colspan="9" class="rv-xoa">${DV_REV.xoa.map(x => `<span class="rv-dau rv-bo"><i class="rv-tg" style="border-bottom-color:#C8463A"></i><b>${esc(x.ky)}</b> đã bỏ ${x.ma === 'chưa lưu' ? '<b>(chưa lưu)</b>' : 'ở <b>' + esc(x.ma) + '</b>'} <span class="rvl-nut" data-rvl="${esc(x.id)}" title="Lấy lại bộ đã bỏ từ REV cũ">⟲ lấy lại</span></span>`).join(' ')}</td></tr>` : '');
    $('#tab-bo-cua').innerHTML = `
      <h1>Bộ cửa</h1><div class="sub">Thêm từng bộ cửa; kết quả tính tự cập nhật ngay.</div>
      ${themBoHtml()}
      ${revBarHtml()}
      ${XEM_REV ? revXemHtml() : hinhDuAnHtml()}
      <div class="split bc"><div class="card"><div class="tw"><table><thead><tr><th class="n" style="width:40px">STT</th><th>Ký hiệu</th><th>Mã mẫu</th><th>Loại</th><th class="n">W×H</th><th class="n">Cánh</th><th class="n">SL</th><th>Trạng thái</th><th title="Dấu vết REV: bộ thêm / sửa ở REV nào, sửa gì; ✎ = sửa sau REV cuối chưa lưu${DV_REV && DV_REV.cuoi ? ' · REV cuối ' + esc(DV_REV.cuoi) : ''}">REV</th></tr></thead><tbody>${rows || '<tr><td colspan="9" class="mut">Chưa có bộ cửa. Bấm nút phía trên để thêm.</td></tr>'}</tbody></table></div></div>
      <div id="form">${d ? formDoor(d) : '<div class="card mut">Chọn một bộ cửa trong bảng để sửa.</div>'}</div></div>`;
    $('#tab-bo-cua').onclick = e => {
      const rvl = e.target.closest('[data-rvl]'); if (rvl) { e.preventDefault(); e.stopPropagation(); moMenuRev(rvl, rvl.dataset.rvl); return; }
      if (e.target.closest('#bc-rv-ghi')) return;
      const xr = e.target.closest('[data-rv-xoa]'); if (xr) { e.preventDefault(); e.stopPropagation(); xoaRevUI(xr.dataset.rvXoa); return; }
      const xv = e.target.closest('[data-rv-xem]'); if (xv) { XEM_REV = xv.dataset.rvXem; renderBoCua(); return; }
      const rvv = e.target.closest('[data-rv-vao], [data-rv-sao]'); if (rvv) { const o = ADPRev.dsCache(CHE_DO, P); if (o) layVao(o, rvv.dataset.rvMa || XEM_REV, rvv.dataset.rvVao || rvv.dataset.rvSao, rvv.dataset.rvSao != null); return; }
      if (e.target.closest('[data-go-rev]')) { show(CHE_DO === 'gc' ? 'rev-gc' : 'rev'); return; }
      if (e.target.closest('.rv-o')) return;
      { const an = e.target.closest('[data-rv-an]'); if (an) { const k = CHE_DO + '|' + P.id + '|' + an.dataset.rvAn; AN_REV.has(k) ? AN_REV.delete(k) : AN_REV.add(k); renderBoCua(); return; }
        const o_ = ADPRev.dsCache(CHE_DO, P); if (o_ && e.target.closest('[data-rv-anhet]')) { o_.ds.forEach(r => AN_REV.add(CHE_DO + '|' + P.id + '|' + r.ma)); renderBoCua(); return; }
        if (o_ && e.target.closest('[data-rv-mohet]')) { o_.ds.forEach(r => AN_REV.delete(CHE_DO + '|' + P.id + '|' + r.ma)); renderBoCua(); return; } }
      { const sua = e.target.closest('[data-rv-sua]'); if (sua) { e.preventDefault(); const id = sua.dataset.rvSua, ma = sua.dataset.rvMa; if (MO_SUA && MO_SUA !== id) { bao('Đang sửa bộ khác – bấm ✔ Xong hoặc Hủy trước.'); return; } if (CHON_REV.get(id) !== ma) { SUA_NHAP.delete(id); datGio(id, ma); } MO_SUA = id; renderBoCua(); const ip = document.querySelector('.rv-o[data-rv-o="w"][data-rv-k="' + CSS.escape(id) + '"]'); if (ip) { ip.scrollIntoView({ block: 'center' }); ip.focus(); ip.select(); } return; } }
      { const ms = e.target.closest('[data-rv-mosua]'); if (ms) { MO_SUA = ms.dataset.rvMosua; renderBoCua(); const ip = document.querySelector('.rv-o[data-rv-o="w"][data-rv-k="' + CSS.escape(MO_SUA) + '"]'); if (ip) { ip.focus(); ip.select(); } return; }
        const xg = e.target.closest('[data-rv-xong]'); if (xg) { if (xongSua(xg.dataset.rvXong) !== false) renderBoCua(); return; }
        const hy = e.target.closest('[data-rv-huy]'); if (hy) { MO_SUA = ''; renderBoCua(); toast('Đã hủy, giữ số cũ'); return; }
        const gc = e.target.closest('[data-rv-goc]'); if (gc) { SUA_NHAP.delete(gc.dataset.rvGoc); MO_SUA = ''; renderBoCua(); toast('Đã trả về số gốc'); return; } }
      { const bo1 = e.target.closest('[data-rv-bo1]'); if (bo1) { CHON_REV.delete(bo1.dataset.rvBo1); SUA_NHAP.delete(bo1.dataset.rvBo1); if (MO_SUA === bo1.dataset.rvBo1) MO_SUA = ''; renderBoCua(); return; }
        if (e.target.closest('[data-rv-xoagio]')) { CHON_REV.clear(); SUA_NHAP.clear(); MO_SUA = ''; renderBoCua(); return; }
        const ch = e.target.closest('[data-rv-chonhet]'); if (ch) { const m = ch.dataset.rvChonhet; idsXem(m).forEach(i => CHON_REV.set(i, m)); renderBoCua(); return; }
        const bc = e.target.closest('[data-rv-bochon]'); if (bc) { const m = bc.dataset.rvBochon; idsXem(m).forEach(i => { if (CHON_REV.get(i) === m) CHON_REV.delete(i); }); renderBoCua(); return; }
        const dao = e.target.closest('[data-rv-dao]'); if (dao) { const m = dao.dataset.rvDao; idsXem(m).forEach(i => CHON_REV.get(i) === m ? CHON_REV.delete(i) : CHON_REV.set(i, m)); renderBoCua(); return; }
        const th = e.target.closest('[data-rv-the]'); if (th && !e.target.closest('button')) { e.preventDefault(); const i = th.dataset.rvThe, m = th.dataset.rvMa || XEM_REV; SUA_NHAP.delete(i); CHON_REV.get(i) === m ? CHON_REV.delete(i) : CHON_REV.set(i, m); renderBoCua(); return; } }
      if (e.target.closest('[data-rv-moi]')) { revChonLoc(); return; }
      if (e.target.closest('#bc-rv-luu')) { const g = ($('#bc-rv-ghi') || {}).value || ''; luuRev('TAY', g.trim()); return; }
      const a = e.target.closest('[data-add]'); if (a) { const x = newDoor(a.dataset.add); P.doors.push(x); sel = x.id; recalc(); renderBoCua(); return; }
      const mk = e.target.closest('[data-mau-bo]'); if (mk) { const x = taoTuMau(mk.dataset.mauBo); P.doors.push(x); sel = x.id; recalc(); renderBoCua(); toast('Đã thêm ' + x.ky_hieu + ' – ' + (MAU_BO.find(m => m.id === mk.dataset.mauBo) || {}).ten); const f = document.getElementById('form'); if (f) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      const bh = e.target.closest('[data-bo-hinh]'); if (bh) { sel = bh.dataset.boHinh; renderBoCua(); const f = document.getElementById('form'); if (f) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      const nh = e.target.closest('[data-nhom-bo]'); if (nh) { THEM.nhom = nh.dataset.nhomBo; renderBoCua(); return; }
      if (e.target.closest('#them-bat')) { THEM.mo = !THEM.mo; renderBoCua(); return; }
      const tr = e.target.closest('tr[data-id]'); if (tr) { sel = tr.dataset.id; renderBoCua(); }
    };
    $('#tab-bo-cua').onchange = e => { const t = e.target; if (t.dataset.them) { THEM[t.dataset.them] = t.value; renderBoCua(); return; }
      if (t.dataset.rvO) { t.classList.add('dang-go'); } };
    $('#tab-bo-cua').onkeydown = e => { const ip = e.target.closest && e.target.closest('.rv-o'); if (!ip) return; const k = ip.dataset.rvK;
      if (e.key === 'Enter') { e.preventDefault(); if (xongSua(k) !== false) renderBoCua(); } else if (e.key === 'Escape') { e.preventDefault(); MO_SUA = ''; renderBoCua(); toast('Đã hủy, giữ số cũ'); } };
    /* KÉO THẢ bộ cửa giữa các REV → khung REV MỚI (nháp). Nguồn: thẻ REV (data-rv-the + data-rv-ma) hoặc thẻ nháp (data-rv-nhap). Đích: khung nháp (trước thẻ đang trỏ) · hàng REV (nháp trống = lấy cả REV đó làm nền). */
    $('#tab-bo-cua').ondragstart = e => { const n = e.target.closest && e.target.closest('[data-rv-nhap], .rv-xem-the'); if (!n || e.target.closest('input')) return;
      const goi = n.dataset.rvNhap != null ? { k: n.dataset.rvNhap } : { id: n.dataset.rvThe, ma: n.dataset.rvMa }; e.dataTransfer.setData('text/plain', JSON.stringify(goi)); e.dataTransfer.effectAllowed = 'copyMove'; n.classList.add('rv-dang-keo'); };
    $('#tab-bo-cua').ondragend = e => { document.querySelectorAll('.rv-dang-keo, .rv-keo-vao').forEach(x => x.classList.remove('rv-dang-keo', 'rv-keo-vao')); };
    $('#tab-bo-cua').ondragover = e => { const d = e.target.closest && e.target.closest('[data-rv-tha]'); if (!d) return; e.preventDefault(); e.dataTransfer.dropEffect = e.ctrlKey ? 'copy' : 'move';
      document.querySelectorAll('.rv-keo-vao').forEach(x => { if (x !== d) x.classList.remove('rv-keo-vao'); }); d.classList.add('rv-keo-vao'); };
    $('#tab-bo-cua').ondrop = e => { const d = e.target.closest && e.target.closest('[data-rv-tha]'); if (!d) return; e.preventDefault(); let g; try { g = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (x) { return; }
      const o = ADPRev.dsCache(CHE_DO, P); if (!o) return; const dich = d.dataset.rvTha, tr = e.target.closest('[data-rv-nhap]'), truoc = tr ? tr.dataset.rvNhap : null;
      if (g.k != null) { if (dich === 'nhap') { if (truoc !== g.k) datGio(g.k, CHON_REV.get(g.k), truoc); } else { CHON_REV.delete(g.k); SUA_NHAP.delete(g.k); toast('Đã bỏ khỏi REV mới'); } renderBoCua(); return; }
      if (dich !== 'nhap' && dich !== g.ma && !CHON_REV.size) { idsXem(dich).forEach(i => CHON_REV.set(i, dich)); toast('Nháp lấy ' + dich + ' làm nền + ' + kyCua(o, g.ma, g.id) + ' từ ' + g.ma); }
      const k = e.ctrlKey && CHON_REV.has(g.id) ? g.id + '@' + g.ma : g.id, cu = CHON_REV.get(k);
      datGio(k, g.ma, dich === 'nhap' && truoc ? truoc : undefined);
      if (cu && cu !== g.ma) { SUA_NHAP.delete(k); toast(kyCua(o, g.ma, g.id) + ': đổi bản ' + cu + ' → ' + g.ma + ' (giữ Ctrl khi thả để thêm bản sao)'); }
      else if (k.includes('@')) toast('Thêm bản sao ' + kyCua(o, g.ma, g.id) + '-' + g.ma);
      renderBoCua(); };
    bindForm();
  }
  // THƯ VIỆN KIỂU BỘ CỬA (anh yêu cầu 19/12/2026): chọn hệ / hãng PK / độ dày 1 lần, bấm hình mặt đứng để thêm nhanh – kích thước mẫu, sửa W × H sau
  const THEM = { mo: true, nhom: 'TAT_CA', he: '', pk: '', doday: '' };
  const MAU_BO = [
    { id: 'SL2', nhom: 'SO', ten: 'Cửa sổ lùa 2 cánh', loai: 'SL5', w: 1200, h: 1300, nc: 2 },
    { id: 'SQ1', nhom: 'SO', ten: 'Cửa sổ quay 1 cánh', loai: 'SQ', w: 600, h: 1300, nc: 1, sh: '0' },
    { id: 'SQ2', nhom: 'SO', ten: 'Cửa sổ quay 2 cánh', loai: 'SQ', w: 1200, h: 1300, nc: 2, sh: '0' },
    { id: 'SQ4', nhom: 'SO', ten: 'Cửa sổ quay 4 cánh', loai: 'SQ', w: 2400, h: 1400, nc: 4, sh: '0' },
    { id: 'SH1', nhom: 'SO', ten: 'Cửa sổ hất 1 cánh', loai: 'SQ', w: 700, h: 700, nc: 1, sh: '1' },
    { id: 'SH2', nhom: 'SO', ten: 'Cửa sổ hất 2 cánh', loai: 'SQ', w: 1300, h: 700, nc: 2, sh: '1' },
    { id: 'DQ1R', nhom: 'DI', ten: 'Cửa đi quay 1 cánh – mở ra', loai: 'DQ', w: 900, h: 2200, nc: 1, mo: 'RA' },
    { id: 'DQ1V', nhom: 'DI', ten: 'Cửa đi quay 1 cánh – mở vào', loai: 'DQ', w: 900, h: 2200, nc: 1, mo: 'VAO' },
    { id: 'DQ2R', nhom: 'DI', ten: 'Cửa đi quay 2 cánh – mở ra', loai: 'DQ', w: 1400, h: 2200, nc: 2, mo: 'RA' },
    { id: 'DQ4R', nhom: 'DI', ten: 'Cửa đi quay 4 cánh – mở ra', loai: 'DQ', w: 2800, h: 2400, nc: 4, mo: 'RA' },
    { id: 'DQP', nhom: 'DI', ten: 'Cửa đi 1 cánh – pano dưới', loai: 'DQ', w: 900, h: 2200, nc: 1, mo: 'RA', yd: 900, vd_loai: 'PANO', vd_tham: 'N' },
    { id: 'SL93_2', nhom: 'SO', ten: 'Cửa sổ lùa 2 cánh hệ 93', loai: 'L93', cua: 'SO', w: 1400, h: 1400, nc: 2, ray: 'B', kh: '', ct: 'T' },
    { id: 'SL93_4', nhom: 'SO', ten: 'Cửa sổ lùa 4 cánh hệ 93', loai: 'L93', cua: 'SO', w: 2400, h: 1400, nc: 4, ray: 'B', kh: '', ct: 'T' },
    { id: 'DL93_2', nhom: 'DI', ten: 'Cửa đi lùa 2 cánh hệ 93', loai: 'L93', cua: 'DI', w: 1800, h: 2400, nc: 2, ray: 'B', kh: '', ct: 'T' },
    { id: 'DL93_3', nhom: 'DI', ten: 'Cửa đi lùa 3 cánh hệ 93 (3 ray)', loai: 'L93', cua: 'DI', w: 2400, h: 2400, nc: 3, ray: 'B', kh: '', ct: 'T' },
    { id: 'DL93_4', nhom: 'DI', ten: 'Cửa đi lùa 4 cánh hệ 93', loai: 'L93', cua: 'DI', w: 3200, h: 2700, nc: 4, ray: 'B', kh: '', ct: 'T' },
    { id: 'DL93_4F', nhom: 'DI', ten: 'Fix trên + cửa đi lùa 4 cánh hệ 93', loai: 'L93', cua: 'DI', w: 3200, h: 3000, nc: 4, ft: 500, ray: 'B', kh: '', ct: 'T' },
    { id: 'XT63_3', nhom: 'DI', ten: 'Cửa đi xếp trượt 3 cánh hệ 63', loai: 'L93', he: '63', pk: 'KINLONG', cua: 'DI', w: 2500, h: 2400, nc: 3, mo: 'RA' },
    { id: 'XT63_4', nhom: 'DI', ten: 'Cửa đi xếp trượt 4 cánh hệ 63', loai: 'L93', he: '63', pk: 'KINLONG', cua: 'DI', w: 3200, h: 2400, nc: 4, mo: 'RA' },
    { id: 'XT63_5', nhom: 'DI', ten: 'Cửa đi xếp trượt 5 cánh hệ 63', loai: 'L93', he: '63', pk: 'KINLONG', cua: 'DI', w: 4000, h: 2400, nc: 5, mo: 'RA' },
    { id: 'LT93_1', nhom: 'DI', ten: 'Cửa đi lùa treo 1 cánh hệ 93', loai: 'L93', he: '93T', cua: 'DI', w: 1000, h: 2400, nc: 1 },
    { id: 'CF93_4', nhom: 'DI', ten: 'Cửa đi lùa 4 cánh có 2 cánh biên cố định hệ 93', loai: 'L93', he: '93F', pk: 'DRAHO', cua: 'DI', w: 3200, h: 2400, nc: 4, k2: 'TG', k3: 'CA' },
    { id: 'CF93_6', nhom: 'DI', ten: 'Cửa đi lùa 6 cánh 3 ray có 2 cánh biên cố định hệ 93', loai: 'L93', he: '93F', pk: 'DRAHO', cua: 'DI', w: 4800, h: 2600, nc: 6, k3: 'TG', k4: 'TG' },
    { id: 'LS120_2', nhom: 'DI', ten: 'Cửa đi lùa 2 cánh hệ 120 LUXURY', loai: 'L93', he: '120', pk: 'CMECH', cua: 'DI', w: 2400, h: 2600, nc: 2, ray: 'B' },
    { id: 'LS120_4', nhom: 'DI', ten: 'Cửa đi lùa 4 cánh hệ 120 LUXURY', loai: 'L93', he: '120', pk: 'CMECH', cua: 'DI', w: 4000, h: 2800, nc: 4, ray: 'B' },
    { id: 'MDL3', nhom: 'MD', ten: 'Mặt dựng 65 lộ đố 3 cột × 3 ô', loai: 'MD65', he: 'MD65', kieu: 'L', pk: 'DRAHO', w: 3000, h: 3600, cs: '=3', rs: '=3', hat: '', lt: '0', dt: 'B' },
    { id: 'MDL3H', nhom: 'MD', ten: 'Mặt dựng 65 lộ đố 3 cột + cửa sổ hất giữa', loai: 'MD65', he: 'MD65', kieu: 'L', pk: 'DRAHO', w: 3000, h: 3600, cs: '=3', rs: '1200;1500', hat: '5', lt: 'H', dt: 'B' },
    { id: 'MDD3', nhom: 'MD', ten: 'Mặt dựng 65 dấu đố 3 cột × 3 ô', loai: 'MD65', he: 'MD65', kieu: 'D', pk: 'DRAHO', w: 3000, h: 3600, cs: '=3', rs: '=3', hat: '', lt: '0', dt: 'B', mdd: 'GK261', mdn: 'GK813' },
    { id: 'VK1', nhom: 'GHEP', ten: 'Vách kính cố định 1 ô', loai: 'LUOI', w: 1500, h: 2400, luoi: { cols: [{ w: '' }], rows: [{ h: '' }], jc: [], jr: [], cells: [['F1']], blocks: { F1: { loai: 'F' } } } },
    { id: 'VK2', nhom: 'GHEP', ten: 'Vách kính chia 2 × 2', loai: 'LUOI', w: 2000, h: 2400, luoi: { cols: [{ w: '' }], rows: [{ h: '' }], jc: [], jr: [], cells: [['F1']], blocks: { F1: { loai: 'F', cs: '=2', rs: '=2' } } } },
    { id: 'D1F', nhom: 'GHEP', ten: 'Cửa đi 1 cánh + vách fix bên', loai: 'LUOI', w: 1500, h: 2400, luoi: { cols: [{ w: '' }, { w: '900' }], rows: [{ h: '' }], jc: ['C3300'], jr: [], cells: [['F1', 'D1']], blocks: { F1: { loai: 'F' }, D1: { loai: 'DQ', nc: 1, mo: 'RA' } } } },
    { id: 'FD1', nhom: 'GHEP', ten: 'Fix trên + cửa đi 1 cánh', loai: 'LUOI', w: 900, h: 2800, luoi: { cols: [{ w: '' }], rows: [{ h: '500' }, { h: '' }], jc: [], jr: ['C3300'], cells: [['F1'], ['D1']], blocks: { F1: { loai: 'F' }, D1: { loai: 'DQ', nc: 1, mo: 'RA' } } } },
    { id: 'FD2', nhom: 'GHEP', ten: 'Fix trên + cửa đi 2 cánh', loai: 'LUOI', w: 1400, h: 2800, luoi: { cols: [{ w: '' }], rows: [{ h: '500' }, { h: '' }], jc: [], jr: ['C3300'], cells: [['F1'], ['D1']], blocks: { F1: { loai: 'F' }, D1: { loai: 'DQ', nc: 2, mo: 'RA' } } } },
    { id: 'FDF', nhom: 'GHEP', ten: 'Fix 2 bên + fix trên + cửa đi 2 cánh', loai: 'LUOI', w: 3000, h: 2800, luoi: { cols: [{ w: '' }, { w: '1400' }, { w: '' }], rows: [{ h: '500' }, { h: '' }], jc: ['C3300', 'C3300'], jr: ['C3300'], cells: [['F1', 'F2', 'F3'], ['F1', 'D1', 'F3']], blocks: { F1: { loai: 'F' }, F2: { loai: 'F' }, F3: { loai: 'F' }, D1: { loai: 'DQ', nc: 2, mo: 'RA' } } } },
    { id: 'FSH', nhom: 'GHEP', ten: 'Fix trên + cửa sổ hất dưới', loai: 'LUOI', w: 1000, h: 1800, luoi: { cols: [{ w: '' }], rows: [{ h: '' }, { h: '700' }], jc: [], jr: ['C3300'], cells: [['F1'], ['S1']], blocks: { F1: { loai: 'F' }, S1: { loai: 'SQ', nc: 1, sh: '1', mo: 'RA' } } } }
  ];
  const NHOM_BO = [['TAT_CA', 'Tất cả'], ['SO', 'Cửa sổ'], ['DI', 'Cửa đi'], ['GHEP', 'Vách · ghép'], ['MD', 'Mặt dựng']];
  const cauHinhThem = () => ({ he: THEM.he || P.he, pk: THEM.pk || P.pk, doday: THEM.doday || P.doday });
  /* THƯ VIỆN KIỂU CỬA THEO HỆ (anh 21/12/2026: "hiện ra theo hệ, sắp xếp khoa học và tối ưu"): chọn hệ nào chỉ hiện kiểu hệ đó DỰNG ĐƯỢC
     (hệ lùa dựng sẵn 63 / 93 / 93T / 93F / 120 = mẫu L93 đúng hệ; hệ 65 = mẫu quay / hất / ghép tính thử không lỗi phạm vi; hệ 55 + hệ tự khai = mẫu quay / hất / lùa 55 / ghép),
     xếp Cửa sổ → Cửa đi → Vách · ghép, trong nhóm theo số cánh rồi rộng */
  const HE_LUA = ['63', '93T', '93F', '120'];
  function heOptsTV() { const hl = (P.he_list || []).filter(h => !['63', '65', '93T', '93F', '120'].includes(h.id)), co93 = hl.find(h => h.id === '93');
    return [['55', '55 – Việt Pháp SHAL hệ 55 (quay · hất · lùa · vách · ghép)']].concat(hl.filter(h => h.id !== '93').map(h => [h.id, h.id + ' – ' + h.ten]),
      [['63', '63 – xếp trượt XF63 (Kinlong / Draho)'], ['65', '65 – ADAMAS C65 (quay · hất · ghép, CMECH)'], ['93', '93 – lùa XF93' + (co93 ? ' (+ cửa sổ lùa 2 cánh theo OPERA)' : '')], ['93T', '93T – lùa treo 1 cánh XF93'], ['93F', '93F – lùa có 2 cánh biên cố định XF93 (Draho)'], ['120', '120 – LUXURY ADM12 lùa (CMECH)'], ['MD65', 'MD65 – mặt dựng 65 lộ đố / dấu đố (GK621, GK…)']]); }
  const hopHeCache = {};
  function hopHe(m, he) { he = String(he || '55'); const k = he + '|' + m.id; if (k in hopHeCache) return hopHeCache[k]; let ok;
    if (m.loai === 'MD65') ok = he === 'MD65';
    else if (he === 'MD65') ok = false;
    else if (m.loai === 'L93') ok = (m.he || '93') === he;
    else if (HE_LUA.includes(he)) ok = false;
    else if (he === '93') ok = m.loai === 'SL5' && (P.he_list || []).some(h => h.id === '93');
    else if (he === '65') { ok = false; if (['SQ', 'DQ', 'LUOI'].includes(m.loai)) try { const x = taoTuMau(m.id, true); ok = !(E.tinhBoCua(x, D).loi || []).some(s => /^Hệ 65/.test(s)); } catch (e) { ok = false; } }
    else ok = true;
    return (hopHeCache[k] = ok); }
  const THU_NHOM = { SO: 0, DI: 1, GHEP: 2, MD: 3 };
  const mauTheoHe = he => MAU_BO.filter(m => hopHe(m, he)).sort((a, b) => (THU_NHOM[a.nhom] - THU_NHOM[b.nhom]) || ((+a.nc || 1) - (+b.nc || 1)) || (a.w - b.w));
  function taoTuMau(id, xem) { const m = MAU_BO.find(x => x.id === id), c = cauHinhThem(), x = newDoor(m.loai);
    Object.assign(x, JSON.parse(JSON.stringify(m)), { id: xem ? 'xem_' + id : x.id, he: m.loai === 'L93' ? (m.he || '93') : m.loai === 'MD65' ? 'MD65' : c.he, pk: m.pk || c.pk, doday: c.doday }); delete x.nhom; delete x.ten; heDoi(x);   /* L93 luôn hệ 93 */
    if (!xem) { const dau = m.loai === 'MD65' ? 'MD' : m.loai === 'L93' ? (m.cua === 'DI' ? 'D' : 'S') : m.loai === 'DQ' || (m.luoi && JSON.stringify(m.luoi).includes('"DQ"')) ? 'D' : m.loai === 'SL5' ? 'SL' : m.loai === 'SQ' || /S1/.test(JSON.stringify(m.luoi || '')) ? 'S' : 'VK'; let n = 1; while (P.doors.some(d => d.ky_hieu === dau + n)) n++; x.ky_hieu = dau + n; }
    return x; }
  /* DẢI HÌNH BỘ CỬA CỦA DỰ ÁN (anh yêu cầu 19/12/2026: mỗi dự án có bảng hình để bóc trực tiếp trên hình) – bấm hình = chọn bộ, mở khung sửa */
  const hinhDA = {};
  function hinhCuaDA(door, r) { const k = JSON.stringify(door) + '|' + (r && r.nhom ? r.nhom.length : 0); if (hinhDA[door.id] && hinhDA[door.id].k === k) return hinhDA[door.id].s;
    let s = ''; try { s = door.loai === 'LUOI' ? (r && r.luoi && window.ADPVe ? ADPVe.bo(door, r) : '') : draw(door); } catch (x) { s = ''; }
    s = s || '<div class="mut" style="padding:24px 0">–</div>'; hinhDA[door.id] = { k, s }; return s; }
  function hinhDuAnHtml() { if (!TONG || !TONG.cua || !TONG.cua.length) return '';
    return `<div class="card tb"><div class="tb-dau"><h2>Bộ cửa của dự án · ${TONG.cua.length} bộ</h2><span class="mut">Bấm vào hình để mở bộ đó (sửa kích thước, chia ô, mã, phụ kiện ở khung bên dưới). Hình nhìn từ ngoài vào. <b>⟲</b> góc hình = lấy bộ từ REV cũ.</span></div>
      <div class="tb-luoi">${TONG.cua.map(({ door, r }, i) => `<button class="tb-the${door.id === sel ? ' chon' : ''}" data-bo-hinh="${esc(door.id)}" title="Mở ${esc(door.ky_hieu)} (${fmt(door.w)} × ${fmt(door.h)})" style="${door.id === sel ? 'outline:3px solid #7E5CB0;' : ''}">${DV_REV && DV_REV.coRev ? `<span class="rvl-nut rvl-goc" data-rvl="${esc(door.id)}" title="Lấy ${esc(door.ky_hieu)} từ REV cũ (thay / thêm bản sao)">⟲</span>` : ''}<div class="tb-hinh">${hinhCuaDA(door, r)}</div><b>${i + 1}. ${esc(door.ky_hieu)}</b><span class="m">${fmt(door.w)} × ${fmt(door.h)} · SL ${door.sl}</span><span class="m" style="font-size:11px">${esc(maMau(door))}</span>${r.loi.length ? '<span class="pill e">' + r.loi.length + ' lỗi</span>' : r.canh_bao.length ? '<span class="pill w">' + r.canh_bao.length + ' cảnh báo</span>' : '<span class="pill ok">Đạt</span>'}<span class="rv-the">${dvBo(door, 'the')}</span><span class="tb-nuts"><span class="tb-nut" role="button" tabindex="0" data-the-luu="${esc(door.id)}" title="Lưu ${esc(door.ky_hieu)} (ghi ngay dữ liệu dự án)">💾</span><span class="tb-nut xoa" role="button" tabindex="0" data-the-xoa="${esc(door.id)}" title="Xoá ${esc(door.ky_hieu)} khỏi dự án (có hỏi lại)">✕</span></span></button>`).join('')}</div></div>`; }
  /* nút trên thẻ: bắt ở pha capture để không mở bộ khi bấm nút */
  function theNut(e) { const t = e.target.closest && e.target.closest('[data-the-luu],[data-the-xoa]'); if (!t) return; if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation();
    const id = t.dataset.theLuu || t.dataset.theXoa, d = P.doors.find(x => x.id === id); if (!d) return;
    if (t.dataset.theLuu) { const bn = id === sel && document.querySelector('[data-bn-luu]'); if (bn) bn.click(); else save(); toast('Đã lưu ' + (d.ky_hieu || 'bộ cửa') + (ADPCode && ADPCode.coMayChu ? ' – ghi vào data/du-an-data.js' : '')); return; }
    hoi('Xoá bộ cửa "' + (d.ky_hieu || '') + '" (' + fmt(d.w) + ' × ' + fmt(d.h) + ', SL ' + d.sl + ') khỏi dự án ' + (CHE_DO === 'gc' ? 'GIA CÔNG' : 'ĐẤU THẦU') + '? BOM, list cắt cập nhật theo.', 'Xoá bộ cửa').then(ok => { if (!ok) return;
      P.doors = P.doors.filter(x => x.id !== id); if (sel === id) sel = null; recalc(); renderBoCua(); save(); toast('Đã xoá bộ cửa ' + (d.ky_hieu || '')); }); }
  document.addEventListener('click', theNut, true); document.addEventListener('keydown', theNut, true);
  /* giá trị LỌC cột REV (bộ lọc kiểu Excel): '✎ chưa lưu' · 'REV00.2 · thêm' · 'REV00.2 · sửa' · 'REV00.1 · gốc' · 'chưa có REV' */
  const dvLoc = door => { const v = DV_REV && DV_REV.bo[door.id || door.ky_hieu]; if (!DV_REV || !DV_REV.coRev) return 'chưa có REV'; if (!v) return ''; if (v.chua) return '✎ chưa lưu (' + (v.chua.kieu === 'them' ? 'bộ mới' : 'đã sửa') + ')'; return v.ma ? v.ma + ' · ' + (v.kieu === 'goc' ? 'gốc' : v.kieu === 'them' ? 'thêm' : 'sửa') : ''; };
  let DV_REV = null; const dvBo = (door, kieu) => DV_REV && window.ADPRev ? ADPRev.dau(DV_REV.bo[door.id || door.ky_hieu], kieu) : '';
  /* ⟲ LẤY 1 BỘ TỪ REV CŨ (anh yêu cầu 19/12/2026): menu các phiên bản của bộ trong lịch sử REV → Thay (giữ id) / Thêm bản sao (id mới, ký hiệu <KH>-<REV>) / Lấy lại bộ đã bỏ.
     Ghi dấu P.rev_lay[id] = {ma, ky, sao} → thẻ + bảng hiện "⟲ REV01 · ✎ chưa lưu"; Lưu REV thì dấu chép vào REV mới (r.lay) rồi xoá khỏi dự án. */
  async function moMenuRev(nut, id) { if (khoa()) { bao('Hồ sơ đang khoá (đã phát hành Rev ' + P.rev + ') – mở sửa đổi ở 2.1 Dự án trước.'); return; }
    document.querySelectorAll('.rvl-pop').forEach(x => x.remove());
    const o = await ADPRev.doc(CHE_DO, P.id), pop = document.createElement('div'); pop.className = 'rvl-pop'; pop.innerHTML = ADPRev.menuLay(o, P, id); document.body.appendChild(pop);
    const b = nut.getBoundingClientRect(), w = Math.min(460, window.innerWidth - 20); pop.style.width = w + 'px'; pop.style.left = Math.max(10, Math.min(b.right - w, window.innerWidth - w - 10)) + 'px';
    pop.style.top = Math.min(b.bottom + 6, window.innerHeight - pop.offsetHeight - 10) + 'px';
    const dong = ev => { if (!pop.contains(ev.target) && !ev.target.closest('[data-rvl]')) { pop.remove(); document.removeEventListener('mousedown', dong, true); } }; document.addEventListener('mousedown', dong, true);
    pop.onclick = ev => { const k = ev.target.closest('button'); if (!k) return; if (k.dataset.rvlDong) { pop.remove(); return; }
      pop.remove(); layVao(o, k.dataset.rvlThay || k.dataset.rvlSao, id, k.dataset.rvlSao != null); }; }
  // chép 1 bộ của REV `ma` vào dự án hiện tại: thay (giữ id) · lấy lại bộ đã bỏ · thêm bản sao (id mới, ký hiệu <KH>-<REV>)
  function layVao(o, ma, id, sao) { if (khoa()) { bao('Hồ sơ đang khoá – mở sửa đổi ở 2.1 Dự án trước.'); return; } const d = ADPRev.layBan(o, ma, id); if (!d) return;
    const idx = P.doors.findIndex(x => (x.id || x.ky_hieu) === id); P.rev_lay = P.rev_lay || {};
    if (!sao && idx >= 0) { P.doors[idx] = d; P.rev_lay[id] = { ma, ky: d.ky_hieu }; sel = id; toast('Đã thay ' + d.ky_hieu + ' bằng bản ' + ma + ' – bấm Lưu REV để ghi lại'); }
    else if (idx < 0) { P.doors.push(d); P.rev_lay[id] = { ma, ky: d.ky_hieu }; sel = id; toast('Đã lấy lại ' + d.ky_hieu + ' từ ' + ma); }
    else { const x = Object.assign(d, { id: uid() }); let kh = d.ky_hieu + '-' + ma, n = 2; while (P.doors.some(q => q.ky_hieu === kh)) kh = d.ky_hieu + '-' + ma + '-' + n++; x.ky_hieu = kh; P.doors.push(x); P.rev_lay[x.id] = { ma, ky: kh, sao: 1 }; sel = x.id; toast('Đã thêm bản sao ' + kh + ' từ ' + ma); }
    recalc(); renderBoCua(); }
  /* THANH REV TRONG DỰ ÁN (anh yêu cầu 19/12/2026: "vào dự án riêng thì có các REV01, REV02, REV03"): Hiện tại · REV01 · REV02 … + Lưu REV + Lịch sử.
     Bấm REV = xem bộ cửa của REV đó (chỉ xem) và chép từng bộ vào hiện tại (⟲ Lấy vào / ＋ Bản sao) → Hiện tại → Lưu REV = REV mới có dấu vết. */
  // số REV kế tiếp: tính cả REV đã xoá (không dùng lại số – khớp ADPRev.maMoi)
  const revKe = o => 'REV' + String(o.ds.concat(o.rac || []).reduce((k, x) => Math.max(k, +((String(x.ma).match(/^REV(\d+)$/) || [])[1] || 0)), 0) + 1).padStart(2, '0');
  let XEM_REV = '';
  /* GIỎ CHỌN XUYÊN REV (anh 19/12/2026: 'chọn và xoá chọn linh hoạt', 'chọn các bộ cửa trong từng REV linh hoạt'): CHON_REV = Map(id bộ → REV lấy bản)
     – chọn ở nhiều REV khác nhau, đổi REV vẫn giữ; 1 bộ chỉ 1 phiên bản (chọn ở REV khác = đổi sang bản đó); giỏ hiện trên thanh REV */
  const CHON_REV = new Map();
  const kyCua = (o, ma, id) => { const r = o && o.ds.find(x => x.ma === ma), d = r && (r.data.doors || []).find(q => (q.id || q.ky_hieu) === id); return d ? d.ky_hieu : id; };
  /* KÉO THẢ (anh 19/12/2026: "di chuyển luôn cả bộ cửa ở các REV khác nhau để tiện copy"): giỏ = REV MỚI (nháp), GIỮ THỨ TỰ thêm / kéo.
     Khoá giỏ: id bộ (1 bản / bộ) hoặc 'id@REVxx' = BẢN SAO (giữ Ctrl khi thả) → khi tạo REV: id mới, ký hiệu <KH>-<REVxx>. REV cũ không bị sửa. */
  const idCua = k => String(k).split('@')[0];
  const SUA_NHAP = new Map();   // khoá giỏ → {w, h, sl} sửa trong nháp (anh 19/12/2026: "option sửa đổi luôn cả kích thước và số lượng") – REV cũ giữ nguyên
  let MO_SUA = '';
  const AN_REV = new Set();     // REV đang THU GỌN trong ▦ Tất cả REV (anh 19/12/2026: 'nút ẩn các REV để gọn hơn') – khoá CHE_DO|id dự án|REV              // khoá thẻ nháp đang ở trạng thái ĐANG SỬA (chỉ 1 thẻ một lúc)
  function xongSua(k) { const o = ADPRev.dsCache(CHE_DO, P), ma = CHON_REV.get(k); if (!o || !ma) { MO_SUA = ''; return; } const r = o.ds.find(x => x.ma === ma), d = r && (r.data.doors || []).find(q => (q.id || q.ky_hieu) === idCua(k)); if (!d) { MO_SUA = ''; return; }
    const s = {}, loi = [], ghi = []; document.querySelectorAll('.rv-o[data-rv-k="' + CSS.escape(k) + '"]').forEach(ip => { const f = ip.dataset.rvO, v = Math.round(+String(ip.value).replace(/[.,\s]/g, ''));
      if (!(v > 0)) { loi.push(f === 'sl' ? 'SL' : f.toUpperCase()); return; } if (v !== +d[f]) { s[f] = v; ghi.push((f === 'sl' ? 'SL' : f.toUpperCase()) + ' ' + d[f] + '→' + v); } });
    if (loi.length) { bao('Số không hợp lệ ở ' + loi.join(', ') + ' – nhập số nguyên > 0.'); return false; }
    if (Object.keys(s).length) SUA_NHAP.set(k, s); else SUA_NHAP.delete(k); MO_SUA = ''; toast(ghi.length ? 'Đã lưu sửa ' + d.ky_hieu + ': ' + ghi.join(' · ') : d.ky_hieu + ' giữ đúng số của ' + ma); return true; }
  function datGio(k, ma, truoc) { if (truoc === undefined && CHON_REV.has(k)) { CHON_REV.set(k, ma); return; } CHON_REV.delete(k); const a = [...CHON_REV], i = truoc != null ? a.findIndex(x => x[0] === truoc) : -1; if (i < 0) a.push([k, ma]); else a.splice(i, 0, [k, ma]); CHON_REV.clear(); a.forEach(([x, y]) => CHON_REV.set(x, y)); }
  function gioHtml(o) { [...CHON_REV].forEach(([id, ma]) => { if (!o.ds.some(r => r.ma === ma)) CHON_REV.delete(id); }); if (!CHON_REV.size) return '';
    const ds = [...CHON_REV];
    return `<div class="rv-gio"><span class="lb">GIỎ CHỌN · ${ds.length} BỘ</span>${ds.map(([k, ma]) => `<span class="rv-dau rv-lay rv-chip-chon" title="${esc(kyCua(o, ma, idCua(k)))} lấy bản ${esc(ma)} – bấm ✕ để bỏ"><b class="rv-gio-ky" data-rv-xem="${esc(ma)}">${esc(kyCua(o, ma, idCua(k)))}${k.includes('@') ? ' (sao)' : ''}</b> · ${esc(ma)} <b data-rv-bo1="${esc(k)}">✕</b></span>`).join('')}`
      + `<button class="btn sm pri" data-rv-moi="1" title="Dự án = đúng các bộ trong giỏ (mỗi bộ lấy bản ở REV đã chọn), lưu ngay thành REV mới">＋ Tạo REV${revKe(o).slice(3)} từ ${ds.length} bộ trong giỏ</button><button class="btn sm" data-rv-xoagio="1">✕ Xoá giỏ</button></div>`; }
  const idsXem = (ma) => { ma = ma || XEM_REV; const o = ADPRev.dsCache(CHE_DO, P), r = o && o.ds.find(x => x.ma === ma); return r ? (r.data.doors || []).map(d => d.id || d.ky_hieu) : []; };
  function revBarHtml() { if (SRV || !window.ADPRev) return ''; const o = ADPRev.dsCache(CHE_DO, P); if (!o) { ADPRev.dauVetCache(CHE_DO, P); return '<div class="card rv-bar"><span class="mut">Đang đọc REV…</span></div>'; }
    if (XEM_REV && XEM_REV !== '*' && !o.ds.some(r => r.ma === XEM_REV)) XEM_REV = '';
    const ht = ADPRev.hienTai(o, P), soLay = P.rev_lay ? Object.keys(P.rev_lay).length : 0, lucN = s => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const LOAI = { PHAT_HANH: '🔒', XUAT: '📂', TAY: '', TRUOC_KP: '↺' };
    const chip = o.ds.map(r => `<button class="rv-chip${XEM_REV === r.ma ? ' on' : ''}${ht && ht.ma === r.ma && ht.trung ? ' dung' : ''}" data-rv-xem="${esc(r.ma)}" title="${esc(r.ma + ' · ' + lucN(r.luc) + (r.ghi ? ' · ' + r.ghi : ''))}">${LOAI[r.loai] || ''}<b>${esc(r.ma)}</b><small>${esc(lucN(r.luc))} · ${(r.data && r.data.doors || []).length} bộ</small>${r.loai === 'PHAT_HANH' ? '' : `<span class="rv-xoa-nut" data-rv-xoa="${esc(r.ma)}" title="Xoá ${esc(r.ma)} (ghi lý do – lấy lại được ở Lịch sử REV)">✕</span>`}</button>`).join('');
    const trangThaiHT = !ht ? 'chưa có REV' : ht.trung ? '= ' + ht.ma : '✎ sửa sau ' + ht.ma + (soLay ? ' · ⟲ ' + soLay + ' bộ lấy từ REV cũ' : '');
    return `<div class="card rv-bar"><span class="lb">REV CỦA DỰ ÁN</span>
      <button class="rv-chip ht${!XEM_REV ? ' on' : ''}" data-rv-xem=""><b>● Hiện tại</b><small>${esc(trangThaiHT)}</small></button>${o.ds.length > 1 ? `<button class="rv-chip tatca${XEM_REV === '*' ? ' on' : ''}" data-rv-xem="*" title="Hiện tất cả REV cùng lúc để chọn bộ cửa"><b>▦ Tất cả REV</b><small>${o.ds.length} bản · chọn nhiều</small></button>` : ''}${chip || '<span class="mut">Chưa có REV – bấm Lưu REV để tạo REV01.</span>'}
      <span class="rv-bar-luu"><input id="bc-rv-ghi" placeholder="Ghi chú REV mới (để trống = tự ghi)"><button class="btn sm pri" id="bc-rv-luu" title="Lưu toàn bộ dự án hiện tại thành REV kế tiếp">＋ Lưu ${esc(o.ds.length ? revKe(o) : 'REV01')}</button><button class="btn sm" data-go-rev="1" title="Trang Lịch sử REV: so sánh, khôi phục, bản sao, lọc">☰ Lịch sử</button></span>${XEM_REV ? '' : gioHtml(o)}</div>`; }
  /* TẠO REV MỚI TỪ CÁC BỘ CHỌN LỌC (anh 19/12/2026: 'tạo REV mới copy các bộ cửa riêng lẻ'): dự án = đúng các bộ đã tích trong REV đang xem → lưu REV kế tiếp, ghi dấu ← REVxx.
     Bản hiện tại nếu chưa có trong REV nào thì tự lưu trước (TRUOC_KP) để không mất. */
  async function revChonLoc() { if (khoa()) { bao('Hồ sơ đang khoá – mở sửa đổi ở 2.1 Dự án trước.'); return; } const o = ADPRev.dsCache(CHE_DO, P); if (!o) return;
    if (MO_SUA && CHON_REV.has(MO_SUA)) { bao('Đang sửa 1 bộ trong nháp – bấm ✔ Xong hoặc Hủy trước khi tạo REV.'); return; }
    if (!CHON_REV.size) { bao('Giỏ chọn đang trống – bấm vào thẻ bộ cửa ở các REV để chọn.'); return; }
    const mang = [...CHON_REV], ds = [], lay = {};
    mang.forEach(([k, ma]) => { const d = ADPRev.layBan(o, ma, idCua(k)); if (!d) return; let sao = 0; const s = SUA_NHAP.get(k) || {}, sua = [];
      ['w', 'h', 'sl'].forEach(f => { if (s[f] != null && +s[f] > 0 && +s[f] !== +d[f]) { sua.push((f === 'sl' ? 'SL' : f.toUpperCase()) + ' ' + d[f] + '→' + s[f]); d[f] = +s[f]; } }); if (sua.length) d._suaNhap = sua.join(' · ');
      if (k.includes('@') || ds.some(q => q.id === d.id)) { sao = 1; d.id = uid(); let kh = d.ky_hieu + '-' + ma, n = 2; while (ds.some(q => q.ky_hieu === kh)) kh = d.ky_hieu + '-' + ma + '-' + n++; d.ky_hieu = kh; }
      const ghiSua = d._suaNhap; delete d._suaNhap;
      ds.push(d); lay[d.id || d.ky_hieu] = Object.assign({ ma, ky: d.ky_hieu }, sao ? { sao: 1 } : {}, ghiSua ? { sua: ghiSua } : {}); });
    const ht = ADPRev.hienTai(o, P), canLuu = !ht || !ht.trung, soK = +revKe(o).slice(3), moi = 'REV' + String(soK + (canLuu ? 1 : 0)).padStart(2, '0'), moTa = ds.map(d => { const v = lay[d.id || d.ky_hieu]; return d.ky_hieu + ' ← ' + v.ma + (v.sua ? ' (' + v.sua + ')' : ''); }).join(', ');
    const ok = await hoi('Tạo ' + moi + ' gồm ' + ds.length + ' bộ: ' + moTa + '?\nDự án hiện tại sẽ chỉ còn các bộ này. Bản đang có ' + (ht && ht.trung ? 'đã nằm trong ' + ht.ma : 'sẽ TỰ LƯU thành ' + revKe(o) + ' trước') + ' – khôi phục lại được bất cứ lúc nào.', 'Tạo ' + moi); if (!ok) return;
    if (canLuu) { const r0 = await luuRev('TRUOC_KP', 'tự lưu trước khi tạo ' + moi + ' chọn lọc'); if (!r0 && ht) { bao('Không tự lưu được bản hiện tại – dừng.'); return; } }
    P.doors = ds; P.rev_lay = lay; sel = null; recalc();
    await luuRev('TAY', moi + ' chọn lọc: ' + moTa); CHON_REV.clear(); SUA_NHAP.clear(); XEM_REV = ''; renderBoCua(); }
  const thREV = {};
  /* 1 khối REV: hình các bộ, chọn / bỏ chọn vào GIỎ (CHON_REV), ⟲ Lấy vào / ＋ Bản sao. tatCa = đang ở chế độ "▦ Tất cả REV" (khối gọn, xếp chồng) */
  function thR(o, r) { let T = thREV[CHE_DO + P.id + r.ma]; if (T !== undefined) return T; const x = ADPRev.duLieu(o, r);
    try { if (window.ADPHe) ADPHe.ap(x, D); T = E.tongHop(Object.assign(blank(), x), D); } catch (e) { T = null; } finally { if (window.ADPHe) ADPHe.ap(P, D); } return (thREV[CHE_DO + P.id + r.ma] = T); }
  const hinhREV = (o, ma, id) => { const r = o.ds.find(x => x.ma === ma); if (!r) return ''; const T = thR(o, r), c = T && T.cua.find(q => (q.door.id || q.door.ky_hieu) === id), door = c ? c.door : ((r.data.doors || []).find(q => (q.id || q.ky_hieu) === id));
    if (!door) return ''; try { return door.loai === 'LUOI' ? (c && c.r && c.r.luoi && window.ADPVe ? ADPVe.bo(door, c.r) : '') : draw(door); } catch (e) { return ''; } };
  /* KHUNG "REV MỚI (NHÁP)": thả thẻ vào = thêm (trước thẻ đang trỏ), kéo trong khung = đổi thứ tự, ✕ = bỏ. Luôn hiện khi đang xem REV để làm chỗ thả. */
  function nhapHtml(o) { const ds = [...CHON_REV].filter(([k, ma]) => o.ds.some(r => r.ma === ma));
    const the = ds.map(([k, ma], i) => { const id = idCua(k), r = o.ds.find(x => x.ma === ma), d = (r.data.doors || []).find(q => (q.id || q.ky_hieu) === id) || {};
      /* 3 TRẠNG THÁI SỬA (anh 19/12/2026: "sửa xong thì hoàn thiện việc sửa đâu – phải thiết lập logic"): XEM (chữ + ✎ Sửa) → ĐANG SỬA (ô nhập + ✔ Xong / Hủy / ↺ Về gốc; Enter = Xong, Esc = Hủy) → ĐÃ SỬA (viền cam + "✎ W a→b"). Chỉ ✔ Xong mới ghi vào SUA_NHAP. */
      const s = SUA_NHAP.get(k) || {}, v = f => s[f] != null ? s[f] : d[f], doiF = f => s[f] != null && +s[f] !== +d[f], doi = ['w', 'h', 'sl'].some(doiF), dangSua = MO_SUA === k;
      const o_ = f => `<input class="rv-o m${doiF(f) ? ' doi' : ''}" type="number" min="1" step="1" inputmode="numeric" data-rv-o="${f}" data-rv-k="${esc(k)}" value="${esc(v(f))}" title="${f === 'sl' ? 'Số lượng' : f.toUpperCase()} – gốc ${esc(ma)}: ${esc(d[f])}">`;
      const xem = `<span class="rv-o-hang m${doiF('w') || doiF('h') ? ' rv-o-doi' : ''}">${fmt(v('w'))} × ${fmt(v('h'))}</span><span class="rv-o-hang m${doiF('sl') ? ' rv-o-doi' : ''}">SL ${esc(v('sl'))}</span><span class="rv-sua-bar"><button class="btn sm" data-rv-mosua="${esc(k)}" title="Sửa W × H × SL của bộ này trong REV mới"${MO_SUA && !dangSua ? ' disabled' : ''}>✎ Sửa</button></span>`;
      const sua = `<span class="rv-o-hang">${o_('w')}×${o_('h')}</span><span class="rv-o-hang">SL ${o_('sl')}</span><span class="rv-sua-bar"><button class="btn sm pri" data-rv-xong="${esc(k)}" title="Lưu số đã sửa (Enter)">✔ Xong</button><button class="btn sm" data-rv-huy="${esc(k)}" title="Bỏ số đang gõ (Esc)">Hủy</button>${doi ? `<button class="btn sm" data-rv-goc="${esc(k)}" title="Trả về đúng số của ${esc(ma)}">↺ Gốc</button>` : ''}</span>`;
      return `<div class="tb-the rv-nhap-the${doi ? ' rv-nhap-doi' : ''}${dangSua ? ' rv-nhap-sua' : ''}" draggable="${dangSua ? 'false' : 'true'}" data-rv-nhap="${esc(k)}" title="${dangSua ? 'Đang sửa – bấm ✔ Xong (Enter) hoặc Hủy (Esc)' : 'Kéo để đổi thứ tự · ✎ Sửa W × H × SL · ✕ để bỏ'}"><span class="rv-chon on">${i + 1} · ${esc(ma)}</span>${dangSua ? '' : `<b class="rv-nhap-x" data-rv-bo1="${esc(k)}" title="Bỏ khỏi REV mới">✕</b>`}<div class="tb-hinh">${hinhREV(o, ma, id) || '<div class="mut" style="padding:24px 0">–</div>'}</div><b>${esc(d.ky_hieu || id)}${k.includes('@') ? '-' + esc(ma) : ''}</b>`
        + (dangSua ? sua : xem) + `${doi && !dangSua ? `<span class="rv-dau rv-sua" title="Đã sửa so với ${esc(ma)}">✎ ${esc(['w', 'h', 'sl'].filter(doiF).map(f => (f === 'sl' ? 'SL' : f.toUpperCase()) + ' ' + d[f] + '→' + s[f]).join(' · '))}</span>` : ''}${k.includes('@') ? '<span class="rv-dau rv-lay">bản sao</span>' : ''}</div>`; }).join('');
    return `<div class="rv-nhap" data-rv-tha="nhap"><div class="bar" style="margin:0 0 6px;align-items:center;flex-wrap:wrap"><span class="lb">✚ ${esc(revKe(o))} MỚI (NHÁP) · ${ds.length} BỘ</span><span class="mut" style="font-size:12px">Kéo thẻ vào đây (<b>Ctrl</b> = bản sao) · sửa W × H × SL trên thẻ · kéo để xếp thứ tự</span>${ds.length ? (MO_SUA && CHON_REV.has(MO_SUA) ? `<span class="pill" style="background:#FFF3E6;color:#A35A12">✎ Đang sửa ${esc(kyCua(o, CHON_REV.get(MO_SUA), idCua(MO_SUA)))} – bấm ✔ Xong hoặc Hủy trước khi tạo REV</span>` : `<button class="btn sm pri" data-rv-moi="1">＋ Tạo ${esc(revKe(o))} từ ${ds.length} bộ</button><button class="btn sm" data-rv-xoagio="1">✕ Xoá nháp</button>`) : ''}</div>`
      + `<div class="tb-luoi rv-luoi-gon">${the || '<div class="rv-nhap-trong">⤓ Thả bộ cửa vào đây</div>'}</div></div>`; }
  function revMucHtml(o, r, tatCa) { const x = ADPRev.duLieu(o, r), T = thR(o, r);
    const hien = new Map(P.doors.map(d => [d.id || d.ky_hieu, d])), H = d => JSON.stringify(d), M = esc(r.ma);
    const the = (T ? T.cua : (x.doors || []).map(door => ({ door, r: null }))).map(({ door, r: rr }, i) => { const id = door.id || door.ky_hieu, h = hien.get(id), trung = h && H(h) === H(door), khac = h && !trung ? ADPRev.diffDoor(h, door) : [];
      let hinh = ''; try { hinh = door.loai === 'LUOI' ? (rr && rr.luoi && window.ADPVe ? ADPVe.bo(door, rr) : '') : draw(door); } catch (e) { hinh = ''; }
      const dc = CHON_REV.get(id) === r.ma, khacRev = CHON_REV.has(id) && !dc ? CHON_REV.get(id) : '';
      return `<div class="tb-the rv-xem-the${dc ? ' rv-dachon' : ''}" draggable="true" data-rv-the="${esc(id)}" data-rv-ma="${M}" title="${dc ? 'Bấm để BỎ chọn ' + esc(door.ky_hieu) : khacRev ? esc(door.ky_hieu) + ' đang chọn bản ' + esc(khacRev) + ' – bấm để đổi sang bản ' + M : 'Bấm để chọn ' + esc(door.ky_hieu) + ' (bản ' + M + ')'}"><span class="rv-chon${dc ? ' on' : ''}">${dc ? '✔ đã chọn' : khacRev ? '☐ ở ' + esc(khacRev) : '☐ chọn'}</span><b class="rv-sua-nut" data-rv-sua="${esc(id)}" data-rv-ma="${M}" title="Đưa ${esc(door.ky_hieu)} (bản ${M}) vào REV mới và sửa W × H × SL">✎</b><div class="tb-hinh">${hinh || '<div class="mut" style="padding:24px 0">–</div>'}</div><b>${i + 1}. ${esc(door.ky_hieu)}</b><span class="m">${fmt(door.w)} × ${fmt(door.h)} · SL ${door.sl}</span>${tatCa ? '' : `<span class="m" style="font-size:11px">${esc(maMau(door))}</span>`}`
        + `<span class="rv-dau ${trung ? 'rv-goc' : h ? 'rv-sua' : 'rv-bo'}" title="${esc(khac.join(' · '))}">${trung ? '= giống hiện tại' : h ? 'khác hiện tại' + (tatCa ? '' : ': ' + esc(khac.slice(0, 2).join(' · ')) + (khac.length > 2 ? '…' : '')) : 'không có ở hiện tại'}</span>`
        + (tatCa ? '' : `<span class="rv-xem-nut">${trung ? '' : `<button class="btn sm pri" data-rv-vao="${esc(id)}" data-rv-ma="${M}" title="${h ? 'Thay bộ hiện tại bằng bản ' + M : 'Đưa bộ này vào dự án hiện tại'}">⟲ ${h ? 'Lấy vào' : 'Lấy lại'}</button>`}${h ? `<button class="btn sm" data-rv-sao="${esc(id)}" data-rv-ma="${M}" title="Thêm 1 bộ mới = bản ${M}, giữ bộ hiện tại">＋ Bản sao</button>` : ''}</span>`) + `</div>`; }).join('');
    const tat = (x.doors || []).map(d => d.id || d.ky_hieu), n = tat.filter(i => CHON_REV.get(i) === r.ma).length, lucN = new Date(r.luc).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const thanh = `<div class="bar rv-xem-bar"><span class="lb">${tatCa ? `<span class="rv-muc-ma">${M}</span> ${esc(lucN)} · ${tat.length} bộ` : 'CHỌN TRONG ' + M}</span><button class="btn sm" data-rv-chonhet="${M}"${n === tat.length ? ' disabled' : ''}>☑ Chọn hết</button><button class="btn sm" data-rv-bochon="${M}"${n ? '' : ' disabled'}>☐ Bỏ chọn</button><button class="btn sm" data-rv-dao="${M}">⇄ Đảo</button><span class="rv-dem m">đã chọn <b>${n}</b> / ${tat.length}</span>${tatCa ? `<span class="mut" style="font-size:12px">${esc(r.ghi || '')}</span>` : `<span class="rv-dem m">· giỏ <b>${CHON_REV.size}</b> bộ</span><span class="mut" style="font-size:12px;flex-basis:100%">Bấm vào thẻ để chọn / bỏ chọn. Đổi REV khác (hoặc <b>▦ Tất cả REV</b>) vẫn giữ giỏ → <b>＋ Tạo REV</b> ở GIỎ CHỌN trên thanh REV. Muốn GỘP vào bộ hiện tại: ⟲ Lấy vào / ＋ Bản sao.</span>`}</div>`;
    const an = AN_REV.has(CHE_DO + '|' + P.id + '|' + r.ma), nutAn = `<button class="btn sm rv-an-nut" data-rv-an="${M}" title="${an ? 'Hiện' : 'Ẩn'} các bộ của ${M}">${an ? '▸ Hiện' : '▾ Ẩn'}</button>`;
    return tatCa ? `<div class="rv-muc${an ? ' rv-muc-an' : ''}" data-rv-tha="${M}">${thanh.replace('<div class="bar rv-xem-bar">', '<div class="bar rv-xem-bar">' + nutAn)}${an ? '' : `<div class="tb-luoi rv-luoi-gon">${the}</div>`}</div>`
      : nhapHtml(o) + `<div class="card tb rv-xem" data-rv-tha="${M}"><div class="tb-dau"><h2>👁 Đang xem ${M} · ${tat.length} bộ · chỉ xem</h2><span class="mut">${esc(r.ghi || '')} · Bảng bên dưới vẫn là bộ cửa HIỆN TẠI.</span></div>${thanh}<div class="tb-luoi">${the}</div></div>`; }
  function revXemHtml() { const o = ADPRev.dsCache(CHE_DO, P); if (!o) return hinhDuAnHtml();
    if (XEM_REV === '*') return `<div class="card tb rv-xem"><div class="tb-dau"><h2>▦ Tất cả REV · ${o.ds.length} bản · chỉ xem</h2><span class="mut">① Bấm / kéo thẻ ở bất kỳ REV nào vào khung NHÁP · ② sửa W × H × SL, xếp thứ tự trong nháp · ③ <b>＋ Tạo REV</b>. REV cũ không bị sửa.</span><span class="bar" style="margin:0;gap:6px"><button class="btn sm" data-rv-anhet="1">▸ Thu gọn hết</button><button class="btn sm" data-rv-mohet="1">▾ Mở hết</button></span></div>${nhapHtml(o)}${[...o.ds].reverse().map(r => revMucHtml(o, r, true)).join('')}</div>`;
    const r = o.ds.find(x => x.ma === XEM_REV); return r ? revMucHtml(o, r, false) : hinhDuAnHtml(); }
  const hinhMau = {};
  function hinhBo(m) { const c = cauHinhThem(), k = m.id + '|' + c.he + '|' + c.doday; if (hinhMau[k]) return hinhMau[k];
    let s = ''; try { const d = taoTuMau(m.id, true); if (d.loai === 'LUOI') { const T = E.tongHop(Object.assign({}, P, { doors: [d] }), D), r = T.cua[0] && T.cua[0].r; s = r && r.luoi && window.ADPVe ? ADPVe.bo(d, r) : ''; } else s = draw(d); } catch (x) { s = ''; }
    return (hinhMau[k] = s || '<div class="mut" style="padding:24px 0">–</div>'); }
  function themBoHtml() { const c = cauHinhThem(), dsHe = mauTheoHe(c.he), ds = dsHe.filter(m => THEM.nhom === 'TAT_CA' || m.nhom === THEM.nhom), hs = heOptsTV();
    const SEL = (k, l, opts, v) => `<label class="tb-o"><span>${l}</span><select data-them="${k}">${opts.map(o => { const a = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a[0])}" ${String(v) === String(a[0]) ? 'selected' : ''}>${esc(a[1])}</option>`; }).join('')}</select></label>`;
    return `<div class="card tb"><div class="tb-dau"><h2>＋ Thêm bộ cửa</h2><span class="mut">Chọn hệ · hãng phụ kiện · độ dày 1 lần, rồi bấm vào hình mặt đứng (nhìn từ ngoài vào) để thêm. Kích thước là số mẫu – sửa W × H ở khung bên phải.</span><button class="btn sm" id="them-bat">${THEM.mo ? '▴ Thu gọn' : '▾ Mở thư viện kiểu cửa'}</button></div>
      ${THEM.mo ? `<div class="tb-cfg">${SEL('he', 'Hệ nhôm', hs, c.he)}${SEL('pk', 'Hãng phụ kiện', ['KINLONG', 'DRAHO', 'CMECH'], c.pk)}${SEL('doday', 'Độ dày nhôm', ['1.2', '1.4', '1.6', '1.8', '2'], c.doday)}
        <div class="tb-nhom">${NHOM_BO.map(([k, t]) => `<button class="btn sm ${THEM.nhom === k ? 'pri' : ''}" data-nhom-bo="${k}">${t} <span class="m">${k === 'TAT_CA' ? dsHe.length : dsHe.filter(m => m.nhom === k).length}</span></button>`).join('')}</div></div>
      <div class="tb-luoi">${ds.map(m => `<button class="tb-the" data-mau-bo="${m.id}" title="Thêm ${esc(m.ten)} (${m.w} × ${m.h})"><div class="tb-hinh">${hinhBo(m)}</div><b>${esc(m.ten)}</b><span class="m">${m.w} × ${m.h}</span></button>`).join('')}</div>` : ''}</div>`; }
  // ---------- MÃ NHÔM TRÊN MẶT ĐỨNG (js/ma-mat-dung.js, 19/12/2026) ----------
  /* HƯỚNG NHÌN (anh chốt 21/12/2026): MỌI hình bộ cửa + bản in mặc định NHÌN TỪ NGOÀI VÀO. Hình gốc của cửa đi (DQ) đã là nhìn ngoài, cửa sổ / vách là nhìn trong → lật.
     NMD.trong = anh bấm ⇄ xem tạm nhìn từ trong (chỉ màn hình; in = luôn nhìn ngoài). */
  const laDQBo = d => !!d && (d.loai === 'DQ' || (d.loai === 'LUOI' && d.luoi && Object.values(d.luoi.blocks || {}).some(b => b && b.loai === 'DQ')));
  const latBo = (d, inAn) => { const trong = !inAn && NMD.trong; return laDQBo(d) ? trong : !trong; };
  const NMD = { bom: true, bat: true, mc: true, kieu: 'opera', nut: true, show: 'ten', trong: false, kinh: true, pk: true, mo: true, nhom: { KHUNG: true, CANH: true, NEP: false, DO: true, NOI: true, KHAC: false }, chon: '' };
  // mặt cắt NCC thu nhỏ (nét DWG hoặc ảnh cắt PDF) – dùng cho nhãn trên hình + cột Mặt cắt của bảng
  function mcNho(ma, x, y, z) { const k = String(ma || '').toUpperCase().replace(/^SHAL\s*/, '').replace(/\*$/, ''), m = window.ADP_NCC_MC && ADP_NCC_MC.vp && ADP_NCC_MC.vp[k];
    if (!m) return `<svg x="${x}" y="${y}" width="${z}" height="${z}" viewBox="0 0 10 10"><rect x="0.5" y="0.5" width="9" height="9" fill="#F4F4F1" stroke="#C8701F" stroke-width="0.3" stroke-dasharray="1 0.6"/><text x="5" y="6.2" font-size="3" text-anchor="middle" fill="#C8701F">?</text></svg>`;
    if (!m.svg && m.anh) return `<image href="${m.anh}" x="${x}" y="${y}" width="${z}" height="${z}" preserveAspectRatio="xMidYMid meet"/>`;
    const W = +m.W || 1, H = +m.H || 1, M = Math.max(W, H), p = M * 0.06;
    return `<svg x="${x}" y="${y}" width="${z}" height="${z}" viewBox="${-p} ${-p} ${M + 2 * p} ${M + 2 * p}" preserveAspectRatio="xMidYMid meet"><g transform="translate(${(M - W) / 2} ${(M - H) / 2})"><path d="${m.svg}" fill="none" stroke="#111" stroke-width="${M / 70}" stroke-linejoin="round"/></g></svg>`; }
  /* BOM SX NGAY TRÊN HÌNH (anh yêu cầu 21/12/2026: "bom sx phải hiện thêm ở đây, có cập nhật thay đổi gì mở vào kiểm tra luôn"):
     bảng gọn góc trái khung hình – nhôm (mã · tên · dài · góc · SL/bộ, đứng trước – ngang sau, dài giảm dần) + kính + số dòng vật tư;
     dòng VỪA ĐỔI so với lần trước (đảo vị trí, đổi mã / góc / kích thước) tô cam ●. Chỉ trên màn hình, không in. */
  const BOM_CU = {};
  const gocBom = gc => { const s = String(gc || ''), m = s.match(/(45|90)\s*x\s*(45|90)/i); if (m) return m[1] + 'x' + m[2]; if (/45/.test(s)) return /1\s*đầu/i.test(s) ? '45x90' : '45x45'; return '90x90'; };
  const bomNh = r => (r.nhom || []).slice().sort((a, b) => (/đứng|đố động/i.test(b.ten || '') - /đứng|đố động/i.test(a.ten || '')) || (b.len - a.len));
  /* BOM SX cạnh hình (anh 21/12/2026): MẶC ĐỊNH THU GỌN (nút ▸ mở / ◂ ẩn) cho hình to rõ; SỬA TỪNG DÒNG theo 3 bước Xem → Đang sửa (✔ Xong/Enter · Hủy/Esc · ↺ Gốc) → Đã sửa
     (mã → doi_ma · dài → doi_dai · góc → doi_goc · SL/bộ → doi_sl, riêng bộ); LIÊN KẾT 2 CHIỀU: bấm dòng = sáng thanh trên hình, bấm / sửa thanh trên hình = sáng dòng, mọi sửa tính lại BOM + hình + list cắt */
  /* SO VỚI BOM GỐC (anh 21/12/2026: "nút BOM gốc – lỡ có cập nhật thay đổi gì là biết đã sửa so với BOM gốc là mấy cái", kiểu huy hiệu đỏ đếm số):
     BOM gốc = cùng bộ nhưng bỏ mọi sửa riêng bộ (doi_ma / doi_dai / doi_goc / doi_sl / doi_ct / doi_ten) và ốp chân về chuẩn NCC (op_chan) – tính lại bằng tongHop */
  const KHOA_SUA = ['doi_ma', 'doi_goc', 'doi_dai', 'doi_sl', 'doi_ct', 'doi_ten', 'op_chan', 'them_canh', 'ghep_khung'];   /* them_canh: thanh thêm cạnh khung (js/them-canh.js) – "Về BOM gốc" bỏ luôn */
  function bomSoGoc(d, r) { const d0 = Object.assign({}, d); KHOA_SUA.forEach(k => delete d0[k]); let r0;
    try { r0 = ADPEngine.tongHop(Object.assign({}, P, { doors: [d0] }), ADP_DATA).cua[0].r; } catch (e) { return null; } if (!r0) return null;
    const row = l => ({ id: l.id, ma: String(l.ma).replace(/\*$/, ''), ten: String(l.ten || '').split(/\s+/).slice(0, 3).join(' '), len: Math.round(l.len * 10) / 10, goc: gocBom(l.gc), n: l.n }), cmp = (a, b) => b.len - a.len || (a.ma < b.ma ? -1 : 1);
    const A = (r0.nhom || []).map(row), Bn = (r.nhom || []).map(row), ds = [];
    [...new Set(A.map(x => x.id).concat(Bn.map(x => x.id)))].forEach(id => { const a = A.filter(x => x.id === id).sort(cmp), b = Bn.filter(x => x.id === id).sort(cmp);
      for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i], y = b[i];
        if (!x) ds.push({ id, k: '+', ten: y.ten, f: ['thêm ' + y.ma + ' ' + fmt(y.len, 1) + ' × ' + y.n] });
        else if (!y) ds.push({ id, k: '−', ten: x.ten, f: ['bỏ ' + x.ma + ' ' + fmt(x.len, 1) + ' × ' + x.n] });
        else { const f = []; if (x.ma !== y.ma) f.push('mã ' + x.ma + ' → ' + y.ma); if (Math.abs(x.len - y.len) >= 0.05) f.push('dài ' + fmt(x.len, 1) + ' → ' + fmt(y.len, 1)); if (x.goc !== y.goc) f.push('góc ' + x.goc + ' → ' + y.goc); if (x.n !== y.n) f.push('SL ' + x.n + ' → ' + y.n); if (f.length) ds.push({ id, k: '✎', ten: y.ten, f, x, y }); } } });
    const kk = l => fmt(l.w, 0) + '×' + fmt(l.h, 0), dem = arr => arr.reduce((m, l) => (m[kk(l)] = (m[kk(l)] || 0) + l.n, m), {}), k0 = dem(r0.kinh || []), k1 = dem(r.kinh || []);
    [...new Set(Object.keys(k0).concat(Object.keys(k1)))].forEach(k => { if ((k0[k] || 0) !== (k1[k] || 0)) ds.push({ id: 'Kính', k: k0[k] ? (k1[k] ? '✎' : '−') : '+', ten: 'Kính ' + k, f: ['SL ' + (k0[k] || 0) + ' → ' + (k1[k] || 0)] }); });
    return ds; }
  const huyHieu = n => n ? `<span style="position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#E0443A;color:#fff;font:700 10px/17px JBM,Consolas,monospace;text-align:center;box-shadow:0 0 0 2px #fff">${n > 9 ? '9+' : n}</span>` : '';
  /* bảng so BOM gốc – kiểu so sánh phiên bản: chip SỬA / THÊM / BỎ, giá trị gốc gạch ngang xám → giá trị nay đậm; "↺ Về gốc" ở đầu thẻ */
  const CHIP = { '✎': ['SỬA', '#B45F06', '#FCEBD5'], '+': ['THÊM', '#1E8E4E', '#D6EAE6'], '−': ['BỎ', '#C8463A', '#F3DADC'] };
  const doiHtml = s => esc(s).replace(/^(mã|dài|góc|SL) (.+?) → (.+)$/, (m, k, a, b) => `<span class="mut" style="margin:0">${k}</span> <s style="color:#9A9BA3">${a}</s> → <b>${b}</b>`);
  function bangSoGoc(ds) {
    if (!ds.length) return `<div style="display:flex;align-items:center;gap:6px;border:1px solid #CFE3DF;border-left:3px solid #3F7E78;border-radius:8px;background:#F3FAF8;padding:5px 8px;margin:2px 0 6px"><span style="font:700 9.5px JBM,Consolas,monospace;letter-spacing:1.5px;color:#3F7E78">SO VỚI BOM GỐC</span><span style="color:#2F5F5B;font-weight:600">✔ Trùng khớp – chưa sửa dòng nào</span></div>`;
    return `<div style="border:1px solid #EEDCC4;border-left:3px solid #C8701F;border-radius:8px;background:#FFFBF5;padding:5px 8px 4px;margin:2px 0 6px;text-align:left">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px"><span style="font:700 9.5px JBM,Consolas,monospace;letter-spacing:1.5px;color:#6B6C72">SO VỚI BOM GỐC</span><span style="font:700 10px JBM,Consolas,monospace;color:#fff;background:#C8701F;border-radius:999px;padding:0 7px">${ds.length} thay đổi</span>
        <button class="btn sm" data-bom-vegoc="1" title="Bỏ mọi sửa riêng bộ, ốp chân về C3329 NCC (Lùi lại được)" style="margin-left:auto;border-radius:999px;padding:1px 9px;font-size:10.5px">↺ Về gốc</button></div>
      ${ds.map(x => { const c = CHIP[x.k] || CHIP['✎']; return `<div style="display:grid;grid-template-columns:38px 1fr;gap:6px;align-items:start;padding:3px 0;border-top:1px dashed #EEDCC4">
        <span style="font:700 9px/16px JBM,Consolas,monospace;letter-spacing:.5px;text-align:center;border-radius:4px;color:${c[1]};background:${c[2]}">${c[0]}</span>
        <div><b>${esc(x.ten)}</b> <span style="font:9.5px JBM,Consolas,monospace;color:#9A9BA3">${esc(x.id)}</span><div style="font-family:JBM,Consolas,monospace;font-size:10.5px">${x.f.map(doiHtml).join('<span class="mut" style="margin:0 4px">·</span>')}</div></div></div>`; }).join('')}</div>`;
  }  function bomGoc(d, r) { if (!NMD.bom || !r) return '';
    if (!(r.nhom || []).length) return (r.loi || []).length ? `<div class="bom-goc" style="flex:0 0 260px;background:#F3DADC;border:1px solid #C8463A;border-radius:8px;padding:6px 8px;font-size:11px"><b>BOM SX · ${esc(d.ky_hieu || '')} – CHƯA TÍNH ĐƯỢC</b>${[...new Set(r.loi)].map(m => `<div>• ${esc(m)}</div>`).join('')}<div class="mut" style="margin:4px 0 0">Cửa đi phải chạm nền: bấm ⇅ Đảo trên ↔ dưới để đưa fix lên trên.</div></div>` : '';
    const nh = bomNh(r), kN = l => String(l.ma).replace(/\*$/, '') + '|' + fmt(l.len, 1) + '|' + gocBom(l.gc) + '|' + l.n, kK = l => fmt(l.w, 0) + '×' + fmt(l.h, 0) + '|' + l.n;
    const ds = nh.map(kN).concat((r.kinh || []).map(kK)), sig = ds.join(';'), o = BOM_CU[d.id] || {};
    if (o.last !== sig) { o.prev = o.last; o.last = sig; BOM_CU[d.id] = o; }
    const cu = o.prev ? new Set(o.prev.split(';')) : null, moi = k => cu && !cu.has(k), nMoi = ds.filter(moi).length;
    const daSua = id => ['doi_ma', 'doi_goc', 'doi_dai', 'doi_sl'].some(k => d[k] && d[k][id] != null && d[k][id] !== '');
    const soGoc = bomSoGoc(d, r) || [], nGoc = soGoc.length;
    if (!NMD.bomMo) return `<button class="btn sm" data-bom-bat="1" title="Mở bảng BOM SX của bộ (sửa từng dòng, liên kết hình)" style="flex:0 0 auto;writing-mode:vertical-rl;padding:10px 4px;letter-spacing:1px">▸ BOM SX · ${nh.length + (r.kinh || []).length + (r.vt || []).length} dòng${nMoi ? ' · ● ' + nMoi + ' đổi' : ''}${nGoc ? ' · ✎ ' + nGoc + ' sửa so gốc' : ''}${(r.loi || []).length ? ' · ' + r.loi.length + ' lỗi' : ''}</button>`;
    const sua = NMD.bomSua, G4 = ['45x45', '45x90', '90x45', '90x90'];
    const rowN = nh.map((l, i) => { const key = l.id + '|' + i, k = kN(l), chon = NMD.chon === l.id, ds2 = daSua(l.id), bg = sua === key ? '#E8F1FF' : chon ? '#FFF1C9' : moi(k) ? '#FFE9C7' : '';
      if (sua === key) return `<tr data-bom-row="${esc(key)}" style="background:${bg}"><td><input data-bom-f="ma" value="${esc(String(l.ma).replace(/\*$/, ''))}" style="width:62px;font-family:JBM;font-size:10.5px;padding:1px 3px"></td><td>${esc(String(l.ten || '').split(/\s+/).slice(0, 3).join(' '))}</td>
        <td class="n"><input data-bom-f="dai" type="number" step="0.5" value="${+(+l.len).toFixed(1)}" style="width:66px;font-size:10.5px;padding:1px 3px;text-align:right"></td>
        <td><select data-bom-f="goc" style="font-size:10.5px;padding:0 2px">${G4.map(x => `<option ${gocBom(l.gc) === x ? 'selected' : ''}>${x}</option>`).join('')}</select></td>
        <td class="n"><input data-bom-f="sl" type="number" min="0" value="${l.n}" style="width:38px;font-size:10.5px;padding:1px 3px;text-align:right"></td></tr>
        <tr style="background:${bg}"><td colspan="5" style="text-align:right"><button class="btn sm pri" data-bom-ok="${esc(key)}" title="Áp dụng (Enter)">✔ Xong</button> <button class="btn sm" data-bom-huy="1" title="Bỏ (Esc)">Hủy</button> <button class="btn sm" data-bom-goc="${esc(l.id)}" title="Bỏ mọi sửa riêng bộ của dòng này – về mã / dài / góc / SL theo hệ">↺ Gốc</button></td></tr>`;
      const dg = soGoc.find(z => z.k === '✎' && z.id === l.id && z.y && z.y.ma === String(l.ma).replace(/\*$/, '') && Math.abs(z.y.len - Math.round(l.len * 10) / 10) < 0.05 && z.y.n === l.n), cu0 = (a, b, s) => dg && a !== b ? `<s style="color:#9A9BA3;font-size:9.5px">${s(a)}</s> ` : '';
      return `<tr data-bom-row="${esc(key)}" data-bom-id="${esc(l.id)}" title="Bấm: sáng thanh trên hình · bấm lần nữa: sửa dòng" style="cursor:pointer${bg ? ';background:' + bg : ''}"><td class="m"${dg ? ' style="box-shadow:inset 3px 0 #C8701F"' : ''}>${moi(k) ? '<b style="color:#C8701F">●</b> ' : ''}${dg ? cu0(dg.x.ma, dg.y.ma, esc) : ''}${esc(String(l.ma).replace(/\*$/, ''))}</td><td${ds2 ? ' style="color:#B45F06;font-weight:700"' : ''}>${ds2 ? '✎ ' : ''}${esc(String(l.ten || '').split(/\s+/).slice(0, 3).join(' '))}</td><td class="n m">${dg && Math.abs(dg.x.len - dg.y.len) >= 0.05 ? cu0(dg.x.len, dg.y.len, v => fmt(v, 1)) : ''}${fmt(l.len, 1)}</td><td class="m">${dg ? cu0(dg.x.goc, dg.y.goc, esc) : ''}${gocBom(l.gc)}</td><td class="n m">${dg ? cu0(dg.x.n, dg.y.n, String) : ''}${l.n}</td></tr>`; }).join('');
    const rowK = (r.kinh || []).map(l => `<tr${moi(kK(l)) ? ' style="background:#FFE9C7"' : ''}><td class="m" colspan="2">${moi(kK(l)) ? '<b style="color:#C8701F">●</b> ' : ''}Kính</td><td class="n m" colspan="2">${fmt(l.w, 0)} × ${fmt(l.h, 0)}</td><td class="n m">${l.n}</td></tr>`).join('');
    /* PHỤ KIỆN · VẬT TƯ NGAY TRÊN BẢNG (anh 21/12/2026: "nhôm kính phụ kiện, BOM SX đầy đủ hiện lên đây, tôi bóc trên giao diện này"):
       tách lắp XƯỞNG / lắp CÔNG TRÌNH; bấm dòng = sửa mã / SL riêng bộ (doi_ma: mã mới hoặc '-' bỏ dòng · doi_ct: SL) – Xem → Đang sửa (✔ Xong / Enter · Hủy / Esc · ↺ Gốc) → Đã sửa */
    const vtSua = id => (d.doi_ma && d.doi_ma[id] != null) || (d.doi_ct && d.doi_ct[id] != null), tbTen = { XUONG: 'PHỤ KIỆN · VẬT TƯ LẮP XƯỞNG (#SX)', CT: 'PHỤ KIỆN · VẬT TƯ CÔNG TRÌNH (#LD)' };
    const nhomH = (t, n) => '<tr><td colspan="5" style="padding-top:6px!important;font-family:JBM;font-size:9.5px!important;font-weight:700;color:#0B7A6E!important;letter-spacing:1px;border-bottom:1px solid #C5E3DB">' + t + (n != null ? ' · ' + n : '') + '</td></tr>';
    const soVt = q => { const x = +q || 0; return Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : fmt(x, 2); };
    const vtDs = (r.vt || []), tbDs = [...new Set(vtDs.map(v => v.tb || 'KHAC'))].sort((a, b) => (a === 'XUONG' ? 0 : a === 'CT' ? 1 : 2) - (b === 'XUONG' ? 0 : b === 'CT' ? 1 : 2));
    const rowV = tbDs.map(tb => nhomH(tbTen[tb] || ('PHỤ KIỆN · VẬT TƯ ' + tb), vtDs.filter(v => (v.tb || 'KHAC') === tb).length) + vtDs.filter(v => (v.tb || 'KHAC') === tb).map(v => { const key = 'V|' + v.id, ds2 = vtSua(v.id), tenN = String(v.ten || '').split(/\s+/).slice(0, 3).join(' ');
      if (sua === key) return '<tr data-bom-row="' + esc(key) + '" style="background:#E8F1FF"><td><input data-bom-f="ma" value="' + esc(v.ma) + '" title="Mã mới · gõ - để bỏ dòng khỏi bộ" style="width:92px;font-family:JBM;font-size:10.5px;padding:1px 3px"></td><td title="' + esc(v.ten) + '">' + esc(tenN) + '</td><td class="n">' + esc(v.dvt || '') + '</td><td></td><td class="n"><input data-bom-f="sl" type="number" step="0.01" min="0" value="' + (+(+v.qty).toFixed(3)) + '" style="width:52px;font-size:10.5px;padding:1px 3px;text-align:right"></td></tr>'
        + '<tr style="background:#E8F1FF"><td colspan="5" style="text-align:right"><button class="btn sm pri" data-bom-ok="' + esc(key) + '" title="Áp dụng (Enter)">✔ Xong</button> <button class="btn sm" data-bom-huy="1" title="Bỏ (Esc)">Hủy</button> <button class="btn sm" data-vt-goc="' + esc(v.id) + '" title="Về mã / SL theo BOM chuẩn">↺ Gốc</button></td></tr>';
      return '<tr data-bom-row="' + esc(key) + '" data-vt-id="' + esc(v.id) + '" title="' + esc((v.ten || '') + (v.ncc ? ' · NCC ' + v.ncc : '') + (v.gc ? ' · ' + v.gc : '')) + ' – bấm để sửa mã / SL riêng bộ" style="cursor:pointer"><td class="m"' + (ds2 ? ' style="box-shadow:inset 3px 0 #C8701F"' : '') + '>' + esc(v.ma) + '</td><td' + (ds2 ? ' style="color:#B45F06;font-weight:700"' : '') + '>' + (ds2 ? '✎ ' : '') + esc(tenN) + '</td><td class="n">' + esc(v.dvt || '') + '</td><td></td><td class="n m">' + soVt(v.qty) + '</td></tr>'; }).join('')).join('');
    const sang = NMD.chon ? `.nmd-prev [data-nmd="${String(NMD.chon).replace(/"/g, '')}"] polygon,.nmd-prev [data-nmd="${String(NMD.chon).replace(/"/g, '')}"] rect{fill:#FFD27A!important;stroke:#C8701F!important}` : '';
    return `<style>.bom-goc table{font-size:10.5px}.bom-goc th,.bom-goc td{font-size:10.5px!important;min-width:0!important;width:auto!important;text-align:left;padding:1px 4px!important;white-space:nowrap;background:none;border:0;border-bottom:1px solid #EEEEF0;color:#1E1E20;font-weight:400;text-transform:none;letter-spacing:0;height:auto}.bom-goc th{color:#6B6C72!important;font-size:9.5px;font-family:JBM}.bom-goc td.n,.bom-goc th.n{text-align:right}${sang}</style><div class="bom-goc" style="flex:0 0 auto;width:max-content;max-width:400px;max-height:900px;overflow:auto;background:rgba(255,255,255,.96);border:1px solid #DEDEE2;border-radius:8px;padding:6px 8px;font-size:11px;line-height:1.35;box-shadow:0 2px 8px rgba(0,0,0,.08)">
      <div style="display:flex;gap:6px;align-items:baseline;margin-bottom:4px"><button class="btn sm" data-bom-bat="0" title="Ẩn bảng cho hình to rõ">◂ Ẩn</button><b style="font-family:JBM;letter-spacing:1px">BOM SX · ${esc(d.ky_hieu || '')}</b><span class="mut" style="margin:0">SL ${d.sl || 1} bộ · /1 bộ</span><button class="btn sm" data-bom-sogoc="1" title="So với BOM gốc (chưa sửa riêng bộ): ${nGoc ? nGoc + ' dòng đã sửa' : 'giống BOM gốc'}" style="position:relative;margin-left:auto;margin-right:4px;border-radius:999px;padding:2px 10px;font-family:JBM,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:1px${NMD.bomGocMo ? ';background:#1E1E20;color:#fff;border-color:#1E1E20' : ''}">BOM GỐC${huyHieu(nGoc)}</button></div>
      ${NMD.bomGocMo ? bangSoGoc(soGoc) : ''}
      ${nMoi ? `<div style="color:#C8701F;font-weight:700;margin-bottom:2px">● ${nMoi} dòng vừa đổi so với lần trước</div>` : ''}
      <table data-loc="khong" style="width:100%;border-collapse:collapse"><thead><tr><th>Mã</th><th>Tên</th><th class="n">Dài</th><th>Góc</th><th class="n">SL</th></tr></thead><tbody>${nhomH('NHÔM', nh.length)}${rowN}${(r.kinh || []).length ? nhomH('KÍNH', (r.kinh || []).length) : ''}${rowK}${rowV}</tbody></table>
      <div class="mut" style="margin:4px 0 0">Bấm dòng = sáng thanh trên hình, bấm lần nữa = sửa · ✎ cam = đã sửa riêng bộ<br>SL phụ kiện / vật tư tính cho 1 bộ · tổng dự án ở 2.4 BOM vật tư${(r.loi || []).length ? ` · <b style="color:#C8463A">${r.loi.length} lỗi</b>` : ''}</div></div>`; }
  const soVt0 = q => { const x = +q || 0; return Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : fmt(x, 2); };
  function bomApDung(key) { const d = P.doors.find(x => x.id === sel), c = d && TONG.cua.find(x => x.door.id === d.id); if (!c) return;
    if (String(key).startsWith('V|')) { const id = key.slice(2), v = (c.r.vt || []).find(x => x.id === id), row = document.querySelector('.bom-goc tr[data-bom-row="' + key + '"]'); if (!v || !row) return; const gt = k => (row.querySelector('[data-bom-f="' + k + '"]') || {}).value, doi = [];
      ghiLui(d); const set = (k, val) => { d[k] = d[k] || {}; if (val == null || val === '') delete d[k][id]; else d[k][id] = val; if (!Object.keys(d[k]).length) delete d[k]; };
      const ma = String(gt('ma') || '').trim(); if (ma && ma !== v.ma) { set('doi_ma', ma); doi.push(ma === '-' ? 'bỏ ' + v.ma : 'mã ' + v.ma + ' → ' + ma); }
      const q = gt('sl'); if (q !== '' && q != null && isFinite(+q) && Math.abs(+q - (+v.qty || 0)) > 1e-6) { set('doi_ct', String(+q)); doi.push('SL ' + soVt0(v.qty) + ' → ' + (+q)); }
      NMD.bomSua = ''; recalc(); renderBoCua(); toast(doi.length ? (d.ky_hieu || '') + ' · ' + id + ': ' + doi.join(' · ') + ' (riêng bộ – BOM vật tư, đơn PK cập nhật)' : 'Không đổi'); return; }
    const i = +key.split('|').pop(), l = bomNh(c.r)[i]; if (!l) return; const id = l.id, row = document.querySelector(`.bom-goc tr[data-bom-row="${key}"]`); if (!row) return;
    const v = k => (row.querySelector(`[data-bom-f="${k}"]`) || {}).value, doi = [];
    ghiLui(d); const set = (k, val) => { d[k] = d[k] || {}; if (val == null || val === '') delete d[k][id]; else d[k][id] = val; if (!Object.keys(d[k]).length) delete d[k]; };
    const ma = String(v('ma') || '').trim().toUpperCase().replace(/^SHAL\s*/, ''), ma0 = String(l.ma).replace(/\*$/, '');
    if (ma && ma !== ma0) { set('doi_ma', ma); doi.push('mã ' + ma0 + ' → ' + ma); }
    const L = +v('dai'), dd0 = +((d.doi_dai || {})[id] || 0), base = l.len - dd0;
    if (isFinite(L) && Math.abs(L - l.len) >= 0.05) { const k = Math.round((L - base) * 10) / 10; set('doi_dai', Math.abs(k) < 0.05 ? null : k); doi.push('dài ' + fmt(l.len, 1) + ' → ' + fmt(L, 1)); }
    const g = v('goc'); if (g && g !== gocBom(l.gc)) { set('doi_goc', g); doi.push('góc ' + gocBom(l.gc) + ' → ' + g); }
    const n = +v('sl'); if (isFinite(n) && n !== +l.n) { const tong = l.tachGoc ? n * 2 : n; set('doi_sl', tong); doi.push('SL ' + l.n + ' → ' + n + (l.tachGoc ? ' (cặp trái + phải = ' + tong + ')' : '')); }
    NMD.bomSua = ''; NMD.chon = id; recalc(); renderBoCua(); toast(doi.length ? 'Đã sửa ' + id + ' (riêng ' + d.ky_hieu + '): ' + doi.join(' · ') + ' · hình, BOM, list cắt tính lại' : 'Không có thay đổi'); }  function prevMa(d, r) { const M = window.ADPMaMD; if (!M || !window.ADPVe) return `<div class="prev">${d.loai === 'LUOI' ? drawLuoi(d, r) : draw(d)}</div>`;
    const ds = NMD.bat ? M.nhan(d, r, NMD.nhom) : null, tat = M.nhan(d, r, null), dem = k => tat.filter(n => n.nhom === k).length;
    const nut = `<div class="nmd-bar"><button class="btn sm ${NMD.bat ? 'pri' : ''}" data-nmd-nhom="__">${NMD.bat ? '◉' : '○'} Mã nhôm trên hình</button>${NMD.bat ? M.NHOM.filter(([k]) => dem(k)).map(([k, t]) => `<button class="btn sm ${NMD.nhom[k] ? 'on' : ''}" data-nmd-nhom="${k}">${NMD.nhom[k] ? '✓ ' : ''}${t} <span class="m">${dem(k)}</span></button>`).join('') : ''}${NMD.bat ? `<span class="nmd-tach"></span><button class="btn sm ${NMD.kieu === 'opera' ? 'pri' : ''}" data-nmd-nhom="__op">Chữ trên thanh (kiểu OPERA)</button><button class="btn sm ${NMD.kieu !== 'opera' ? 'pri' : ''}" data-nmd-nhom="__ng">Nhãn ngoài</button>${NMD.kieu !== 'opera' ? `<button class="btn sm ${NMD.mc ? 'on' : ''}" data-nmd-nhom="__mc">${NMD.mc ? '✓ ' : ''}Mặt cắt trên nhãn</button>` : ''}<button class="btn sm ${NMD.nut ? 'on' : ''}" data-nmd-nhom="__nut">${NMD.nut ? '✓ ' : ''}Mặt cắt nút 1-1 · 2-2</button>${blNut(d)}${NMD.kieu === 'opera' ? `<span class="nmd-tach"></span><span class="mut" style="margin:0">Show:</span>${[['ten', 'Tên + KT ngoài'], ['vt', 'Vị trí'], ['ct', 'Công thức']].map(([k, t]) => `<button class="btn sm ${NMD.show === k ? 'pri' : ''}" data-nmd-show="${k}">${t}</button>`).join('')}<button class="btn sm ${NMD.kinh ? 'on' : ''}" data-nmd-nhom="__kinh">${NMD.kinh ? '✓ ' : ''}Kính</button><button class="btn sm ${NMD.pk ? 'on' : ''}" data-nmd-nhom="__pk">${NMD.pk ? '✓ ' : ''}Phụ kiện + cao tay nắm</button><button class="btn sm ${NMD.mo ? 'on' : ''}" data-nmd-nhom="__mo">${NMD.mo ? '✓ ' : ''}Chiều mở</button>${d.loai === 'LUOI' && d.luoi && d.luoi.cells.length > 1 ? '<button class="btn sm pri" data-gop="dao-r" title="Đảo vị trí lắp trên ↔ dưới (vd fix dưới cửa sổ → fix trên cửa sổ): cao từng hàng, thanh nối, mặt cắt, mã mẫu, tên gọi, BOM, list cắt đi theo">⇅ Đảo trên ↔ dưới</button>' : ''}${d.loai === 'LUOI' && d.luoi && d.luoi.cells[0].length > 1 ? '<button class="btn sm" data-gop="dao-c" title="Đảo vị trí lắp trái ↔ phải">⇄ Đảo trái ↔ phải</button>' : ''}<button class="btn sm ${NMD.bom ? 'on' : ''}" data-nmd-nhom="__bom" title="Bảng BOM SX của bộ ở góc trái hình – dòng vừa đổi tô cam">${NMD.bom ? '✓ ' : ''}BOM SX trên hình</button><button class="btn sm" data-nmd-nhom="__ngoai">${!NMD.trong ? 'Nhìn từ NGOÀI ⇄' : 'Nhìn từ TRONG ⇄'}</button><button class="btn sm" data-dxf="bo" title="Mặt đứng + mặt cắt nút của bộ này ra DXF 1:1 (mm), layer EW">⬇ DXF bộ này</button><button class="btn sm" data-dxf="da" title="Mọi bộ của dự án trong 1 file DXF 1:1 (mm)">⬇ DXF cả dự án</button>` : ''}` : ''}<span class="mut">Bấm nhãn để đổi mã ngay trên hình (xem mặt cắt NCC khi gõ) · nhãn cam = đã đổi mã riêng bộ</span></div>`;
    const op = NMD.bat && NMD.kieu === 'opera', ndat0 = NMD.bat && NMD.nut ? nutCho(d, r) : null, ndat = ndat0 ? latNhin(ndat0, latBo(d)) : null;
    if (op && window.ADPVeOpera) { const rules = M.quyTac(d); tat.forEach(n => { const l = (r.nhom || []).find(x => x.id === n.id && x.ma === n.ma); const c = l ? M.congThuc(d, l, r, rules) : null; n.ct = c && c.q && c.q.ct ? String(c.q.ct).split('||')[0].replace(/^=/, '') : ''; }); }
    const hinh = NMD.bat && op && window.ADPVeOpera ? ADPVeOpera.ve(d, r, { w: 640, h: 620, fs: 11, thanh: tat, kinh: NMD.kinh ? kinhObj(r) : [], kinhChu: NMD.kinh, show: NMD.show, ngoai: latBo(d), pk: NMD.pk, mo: NMD.mo, nut: ndat, nutFn: mcXoay, maxH: 1000, suaDim: true }) : NMD.bat ? ADPVe.bo(d, r, op ? { w: 760, h: 560, fs: 11, opera: { thanh: tat, kinh: kinhNhan(r) }, nut: ndat0, nutFn: mcXoay, maxH: 900 } : { w: 420, h: 330, fs: 10, nhan: ds, maxH: 900, mcFn: NMD.mc ? mcNho : null, nut: ndat0, nutFn: mcXoay }) : (d.loai === 'LUOI' ? drawLuoi(d, r) : draw(d));
    return nut + `<div class="prev nmd-prev">${boNhanh(d)}<div class="bom-hinh">${bomGoc(d, r)}<div class="bom-hinh-ve">${hinh}</div></div></div>`; }
  function bangMa(d, r) { const M = window.ADPMaMD; if (!M) return ''; const ds = M.nhan(d, r, null); if (!ds.length) return '';
    const rules = M.quyTac(d), doi = d.doi_ma || {}, n0 = Object.keys(doi).length;
    /* CÔNG THỨC GỌN + LIÊN KẾT (anh dặn 21/12/2026 – js/cong-thuc-gon.js): rút hằng số, chỉ ra thanh gốc để công thức ngắn, có quan hệ; chỉ hiển thị / đề xuất */
    const CG = window.ADPCtGon, ctMap = {}; ds.forEach(n => { const l = (r.nhom || []).find(x => x.id === n.id && x.ma === n.ma) || n, c = M.congThuc(d, l, r, rules); ctMap[n.id] = c && c.q ? c.q.ct : ''; });
    const LK = CG ? CG.lienKet(Object.keys(ctMap).map(id => ({ id, ct: ctMap[id] }))) : {}, gonHtml = id => { if (!CG || !ctMap[id]) return ''; const g = CG.gon(ctMap[id]); if (!g) return ''; const tho = String(ctMap[id]).split('||')[0].replace(/^=/, '').replace(/[{}\s]/g, ''), lk = LK[id];
      if (g.chu.replace(/[\s−]/g, m => m === '−' ? '-' : '') === tho && !lk) return ''; return `<div style="margin-top:2px;color:#3F7E78">Gọn: <b>${esc(g.chu)}</b>${lk ? ` · Liên kết: <b>${esc(lk.chu)}</b> <span class="mut">(theo ${esc(lk.id)})</span>` : ''}</div>`; };
    const rows = ds.map(n => { const l = (r.nhom || []).find(x => x.id === n.id && x.ma === n.ma) || n, c = M.congThuc(d, l, r, rules), dung = M.duocDung(n.id, rules), q = c.q || {};
      const lk = (String(q.ct || '').match(/\[R:[A-Z0-9_]+\]/g) || []).map(x => x.slice(3, -1));
      const ctHtml = q.ct ? `<code>${esc(String(q.ct).split('||')[0])}</code>${gonHtml(n.id)}${c.khop ? `<div class="mut">${c.suy ? esc(c.suy) + ' (số của khối) → ' : ''}= ${esc(c.thay)} = <b>${fmt(c.v, 1)}</b> ✔</div>` : `<div class="mut">→ ${fmt(l.len, 1)} (biến trong khối, không thay số được)</div>`}` : '<span class="mut">–</span>';
      const chon = NMD.chon === n.id;
      return `<tr class="${chon ? 'chon' : ''}" data-nmd="${esc(n.id)}" style="cursor:pointer"><td style="width:64px"><svg width="58" height="58" style="background:#fff;border-radius:6px;display:block">${mcNho((r.nhom.find(x => x.id === n.id) || n).ma, 2, 2, 54)}</svg></td><td class="nw"><b>${esc(n.viet)}</b><div class="mut">${esc(n.op)}</div></td>
        <td class="nw"><input data-dm="${esc(n.id)}" value="${esc(doi[n.id] || '')}" placeholder="${esc(n.ma)}" style="width:108px;font-family:JBM;${doi[n.id] ? 'border-color:#B45F06;color:#B45F06;font-weight:700' : ''}" title="Gõ mã mới cho RIÊNG bộ này; xoá trống = về mã theo hệ"></td>
        <td>${esc(l.ten || n.ten)}<div class="mut m">${esc(n.id)}</div></td><td class="n">${fmt(l.len, 1)}</td><td class="n">${l.n}</td>
        <td style="min-width:200px">${ctHtml}${chon ? `<div class="nmd-ct">${lk.length ? `<div>Lấy số từ: ${lk.map(x => `<span class="pill">${esc(x)}</span>`).join(' ')}</div>` : ''}${dung.length ? `<div>Thanh / kính dùng số này: ${dung.map(x => `<span class="pill">${esc(x)}</span>`).join(' ')}</div>` : ''}${q.dk ? `<div>Điều kiện: <code>${esc(q.dk)}</code></div>` : ''}${c.ds && c.ds.length > 1 ? `<div class="mut">${c.ds.length} dòng quy tắc cùng ${esc(n.id)} theo điều kiện – đang khớp dòng trên</div>` : ''}${q.ng || q.gc ? `<div class="mut">${esc(q.ng || q.gc)}</div>` : ''}${/CHỜ XÁC NHẬN/i.test((q.ng || '') + (q.gc || '') + (l.gc || '')) ? '<div class="msg w" style="margin:4px 0 0">Công thức đang CHỜ XÁC NHẬN</div>' : ''}</div>` : ''}</td>
        <td><button class="btn sm" data-nmd-he="${esc(n.id)}" title="Mở dòng quy tắc trong Hệ nhôm – sửa công thức / mã cho cả hệ">ƒ Hệ</button></td></tr>`; }).join('');
    return `<div class="fd-nhom" style="margin-top:14px">Profile trên mặt đứng · công thức liên kết${n0 ? ` · <span style="color:#B45F06">${n0} mã đổi riêng bộ</span>` : ''}</div>
      <div class="mut" style="margin:4px 0 6px">Ô <b>Mã</b>: gõ mã mới = đổi RIÊNG bộ này (BOM, list cắt, đơn hàng theo mã mới; công thức giữ nguyên). Nút <b>ƒ Hệ</b>: sửa công thức / mã cho CẢ HỆ. Công thức <code>[R:ID]</code> = lấy dài thanh ID; {WD} {HD} = rộng / cao.</div>
      <div class="tw" id="bang-ma"><table><thead><tr><th>Mặt cắt</th><th>Vị trí · OPERA</th><th>Mã</th><th>Thanh</th><th class="n">Dài cắt</th><th class="n">SL</th><th>Công thức</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`; }
  // SỬA MÃ NGAY TRÊN HÌNH (anh yêu cầu 19/12/2026): bấm nhãn → ô nhập đè lên nhãn, gợi ý mã catalogue VP + xem mặt cắt, Enter = áp dụng riêng bộ → BOM / list cắt tính lại
  function dsMaNCC() { if (dsMaNCC.c) return dsMaNCC.c; const v = (window.ADP_NCC_CAT || {}).vp || {}; return (dsMaNCC.c = Object.keys(v).map(k => [k, [v[k][1], v[k][3] ? 'T ' + v[k][3] : '', v[k][4] ? v[k][4] + ' kg/m' : ''].filter(Boolean).join(' · ')])); }
  function hinhMC(ma) { const k = String(ma || '').toUpperCase().replace(/^SHAL\s*/, ''), mc = window.ADP_NCC_MC && ADP_NCC_MC.vp && ADP_NCC_MC.vp[k], c = window.ADP_NCC_CAT && ADP_NCC_CAT.vp && ADP_NCC_CAT.vp[k];
    if (!c) return `<div class="msg w" style="margin:0">Mã "${esc(k)}" không có trong catalogue Việt Pháp – kiểm lại trước khi áp</div>`;
    let h = ''; try { h = mc && window.ADPMatCat ? ADPMatCat.svg(Object.assign({ ma: k, T: c[3] }, mc), { w: 150, h: 96 }) : ''; } catch (e) { h = ''; }
    return `<div class="nmd-sua-mc">${h}<div><b>${esc(c[0])}</b><div class="mut">${esc([c[1], c[3] ? 'T ' + c[3] : '', c[4] ? c[4] + ' kg/m' : '', c[6] && c[7] ? c[6] + ' × ' + c[7] : ''].filter(Boolean).join(' · '))}</div></div></div>`; }
  // GỢI Ý MÃ THAY THẾ (catalogue NCC): chỉ mã KHÔNG phạm lỗi kỹ thuật (kiemDoi), xếp: ① cùng số – khác độ dày · ② cùng kích thước mặt cắt · ③ cùng vai trò, khác hệ / kích thước (cảnh báo)
  function goiYMa(d, n) { const M = window.ADPMaMD, C = (window.ADP_NCC_CAT || {}).vp || {}, MC = (window.ADP_NCC_MC || {}).vp || {}, goc = String(n.ma).toUpperCase().replace(/\*$/, '');
    const so = m => (String(m).match(/^[A-Z]*\d+/) || [''])[0], c0 = C[goc] || [], W0 = +c0[6], H0 = +c0[7], out = [];
    for (const k of Object.keys(C)) { if (k === goc) continue; const ds = M.kiemDoi(d, n.ma, k); if (ds.some(x => x.muc === 'loi')) continue;
      const c = C[k], cungSo = so(k) && so(k) === so(goc), cungKT = W0 && Math.abs(+c[6] - W0) <= 1 && Math.abs(+c[7] - H0) <= 1;
      const tu1 = x => String(x || '').trim().split(/\s+/)[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').toUpperCase(); if (!(+c[6] > 0 && +c[7] > 0) && !cungSo) continue;
      const cungSau = W0 && [+c[6], +c[7]].some(v => Math.abs(v - Math.min(W0, H0)) <= 1.5 || Math.abs(v - Math.max(W0, H0)) <= 1.5);  // còn 1 kích thước trùng (chiều sâu hệ / bản mặt)
      if (!cungSo && !cungKT && (ds.length > 1 || !c0[1] || tu1(c[1]) !== tu1(c0[1]) || !cungSau)) continue; out.push({ k, c, tier: cungSo ? 1 : cungKT ? 2 : 3, cb: ds.map(x => x.t).join(' · ') }); }
    out.sort((a, b) => a.tier - b.tier || String(a.c[3]).localeCompare(String(b.c[3])) || a.k.localeCompare(b.k));
    return [{ k: goc, c: c0, tier: 0, cb: '' }].concat(out.slice(0, 15)).filter(o => o.c && o.c.length); }
  function goiYHtml(d, n, ma0) { const MC = (window.ADP_NCC_MC || {}).vp || {}, TN = ['Mã hệ', 'Cùng số · khác độ dày', 'Cùng kích thước mặt cắt', 'Khác hệ / kích thước – CẢNH BÁO']; let t = -1, h = '';
    for (const o of goiYMa(d, n)) { if (o.tier !== t) { t = o.tier; h += `<div class="nmd-goi-t">${TN[t]}</div>`; }
      let sv = ''; try { const mc = MC[o.k]; sv = mc && window.ADPMatCat ? ADPMatCat.svg(Object.assign({ ma: o.k, T: o.c[3] }, mc), { w: 64, h: 42, khongDim: true }) : ''; } catch (e) { sv = ''; }
      h += `<button type="button" class="nmd-goi-o${o.k === String(ma0).toUpperCase() ? ' on' : ''}${o.tier === 3 ? ' cb' : ''}" data-goi="${esc(o.k)}" title="${esc(o.c[1] + (o.cb ? ' – ' + o.cb : ''))}">${sv}<b>${esc(o.k)}</b><span>T ${esc(o.c[3] || '–')} · ${esc(o.c[4] || '–')} kg/m</span><span>${esc(o.c[6] && o.c[7] ? o.c[6] + ' × ' + o.c[7] : '')}</span></button>`; }
    return `<div class="nmd-goi">${h}</div>`; }  function moSuaMa(g) { const box = g.closest('.nmd-prev'), d = P.doors.find(x => x.id === sel), M = window.ADPMaMD; if (!box || !d || !M) return;
    box.querySelectorAll('.nmd-sua').forEach(x => x.remove()); NMD.chon = g.dataset.nmd;
    const r = TONG.cua.find(x => x.door.id === d.id).r, n = M.nhan(d, r, null).find(x => x.id === g.dataset.nmd); if (!n) return;
    const doi = (d.doi_ma || {})[n.id] || '', ma0 = doi ? (r.nhom.find(x => x.id === n.id) || {}).ma : n.ma, bb = g.getBoundingClientRect(), bx = box.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'nmd-sua'; el.dataset.id = n.id;
    el.style.left = Math.max(4, Math.min(bx.width - 300, bb.left - bx.left)) + 'px'; el.style.top = Math.max(4, bb.bottom - bx.top + 4) + 'px';
    el.innerHTML = `<div class="nmd-sua-dau"><b>${esc(n.viet)}</b> <span class="mut">${esc(n.op)} · ${esc(n.ten)} · ${fmt(n.len, 1)} × ${n.n}</span></div>
      <div class="nmd-sua-o"><input class="m" list="nmd-dl" value="${esc(ma0)}" placeholder="${esc(n.ma)}" spellcheck="false"><button class="btn sm pri" data-sm="ok">✓ Áp dụng</button>${doi ? '<button class="btn sm" data-sm="ve">↺ Về mã hệ</button>' : ''}<button class="btn sm" data-sm="x">✕</button></div>${gocHtml(d, r, n)}${ctHtml(d, r, n)}<div class="nmd-sua-o"><button class="btn sm" data-sm="tv" title="Mở Thư viện profile tại mã này để sửa / thay nét mặt cắt (đọc DXF NCC)">✎ Sửa mặt cắt trong Thư viện</button></div>
      <div class="nmd-sua-xem">${hinhMC(ma0)}</div>${goiYHtml(d, n, ma0)}<div class="nmd-sua-kiem" style="display:grid;gap:4px"></div><div class="mut" style="font-size:11px">Đổi RIÊNG bộ ${esc(d.ky_hieu)} · BOM, list cắt, đơn hàng tính lại theo mã mới · Enter áp dụng, Esc đóng</div>
      <datalist id="nmd-dl">${dsMaNCC().map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('')}</datalist>`;
    box.appendChild(el); { const ew = el.offsetWidth || 470; el.style.left = Math.max(4, Math.min(bx.width - ew - 6, bb.left - bx.left)) + 'px'; } const i = el.querySelector('input'); i.focus(); i.select();
    const kiem = () => { const ma = String(i.value || '').trim().toUpperCase().replace(/^SHAL\s*/, ''), ds = !ma || ma === String(n.ma).toUpperCase() ? [] : M.kiemDoi(d, n.ma, ma); if (!ds.length && M.kiemNepKinh) M.kiemNepKinh(d, ma || n.ma).forEach(x => ds.push(x)); el.querySelector('.nmd-sua-kiem').innerHTML = ds.length ? ds.map(k => `<div class="msg ${k.muc === 'loi' ? 'e' : 'w'}" style="margin:0">${k.muc === 'loi' ? '✘ LỖI' : '⚠'} ${esc(k.t)}</div>`).join('') : (ma && ma !== String(n.ma).toUpperCase() ? '<div class="msg ok" style="margin:0">✔ Cùng vai trò, cùng hệ, cùng kích thước mặt cắt với mã hệ</div>' : ''); };
    const danh = () => el.querySelectorAll('[data-goi]').forEach(b => b.classList.toggle('on', b.dataset.goi === String(i.value).trim().toUpperCase().replace(/^SHAL\s*/, '')));
    i.oninput = () => { el.querySelector('.nmd-sua-xem').innerHTML = hinhMC(i.value); kiem(); danh(); }; kiem();
    el.querySelectorAll('[data-goi]').forEach(b => { b.onclick = () => { i.value = b.dataset.goi; i.oninput(); }; b.ondblclick = () => apMa(n, b.dataset.goi); });
    i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); apMa(n, i.value); } else if (e.key === 'Escape') el.remove(); }; }
  // GÓC CẮT kiểu OPERA (45x45 · 45x90 · 90x45 · 90x90) – riêng bộ, door.doi_goc = { id quy tắc: góc }; đầu 1 = trái / trên, đầu 2 = phải / dưới
  function gocTu(gc, goc0) { const s = String(gc || ''); if (goc0) { const m0 = s.match(/gốc: ([^)]*)\)/); if (m0) return gocTu(m0[1]); } const m = s.match(/(45|90)\s*x\s*(45|90)/i); if (m) return m[1] + 'x' + m[2]; if (/45/.test(s)) return /1\s*đầu/i.test(s) ? '45x90' : '45x45'; return '90x90'; }
  // GÓC CẮT – bảng ĐỀ XUẤT cho anh chọn (anh chốt 19/12/2026): mỗi phương án có hình, mức ✔ / ⚠ / ✘, chiều dài tính lại CẢ thanh cặp; chọn phương án lệch NCC thì cảnh báo
  //  · khung / cánh (ép góc 45° bằng ke NCC): ✔ ép góc 45° · ⚠ ghép vuông – đứng suốt · ⚠ ghép vuông – ngang suốt
  //  · đố, nẹp, đố cánh dưới, thanh nối, ốp chân: ✔ cắt vuông 90° · ✘ / ⚠ cắt 45° (cảnh báo, dài không tự đổi)
  function gocPA(d, r, n) { const M = window.ADPMaMD, ds = M.nhan(d, r, null), m = String(n.vt || '').match(/^(KHUNG|CANH)_(DUNG|NGANG)$/); if (!m) return null;
    const H = ds.find(x => x.vt === m[1] + '_NGANG' && x.o === n.o), V = ds.find(x => x.vt === m[1] + '_DUNG' && x.o === n.o); if (!H || !V) return null;
    const gcOf = id => (r.nhom.find(x => x.id === id) || {}).gc, mat = ma => window.ADPVeOpera ? ADPVeOpera.mat(ma, 50) : 50, fV = mat(V.ma), fH = mat(H.ma), eH = Math.max(1, Math.min(2, Math.round(H.n / Math.max(1, V.n / 2))));
    const gV0 = gocTu(gcOf(V.id), true), gV = eH === 2 ? '90x90' : '90x' + gV0.split('x')[1], dg = d.doi_goc || {}, dd = d.doi_dai || {}, r1 = v => Math.round(v * 10) / 10;
    const lenH0 = H.len - (dd[H.id] || 0), lenV0 = V.len - (dd[V.id] || 0), dang = dd[H.id] != null ? 'A' : dd[V.id] != null ? 'B' : dg[H.id] ? 'X' : '';
    const ke = m[1] === 'CANH' ? (n.o === 'DQ' ? 'ke góc F347 + ke tăng cứng inox' : 'ke góc C1697') : (n.o === 'DQ' ? 'ke góc F347' : 'ke góc 1687');
    return { H, V, fV, fH, eH, gV, dang, ke, lenH0, lenV0, pa: [
      { k: 'NCC', ten: 'Ép góc 45°', muc: 'ok', note: 'Theo NCC – ' + ke, H: [gocTu(gcOf(H.id), true), r1(lenH0)], V: [gV0, r1(lenV0)] },
      { k: 'A', ten: 'Ghép vuông – đứng suốt', muc: 'w', note: 'Ngang lọt giữa 2 đứng (− 2 × ' + r1(fV) + ' bản ' + V.ma + ')', H: ['90x90', r1(lenH0 - 2 * fV)], V: [gV, r1(lenV0)], dai: { [H.id]: r1(-2 * fV) } },
      { k: 'B', ten: 'Ghép vuông – ngang suốt', muc: 'w', note: 'Đứng lọt giữa ngang (− ' + eH + ' × ' + r1(fH) + ' bản ' + H.ma + ')', H: ['90x90', r1(lenH0)], V: [gV, r1(lenV0 - eH * fH)], dai: { [V.id]: r1(-eH * fH) } }] }; }
  const hinhGoc = g => { const [a, b] = String(g).split('x').map(Number), x1 = a === 45 ? 8 : 0, x2 = b === 45 ? 52 : 60; return `<svg width="60" height="12" style="display:block"><polygon points="0,1 60,1 ${x2},11 ${x1},11" fill="#C9CDD2" stroke="#1E1E20" stroke-width="1"/></svg>`; };
  function gocHtml(d, r, n) { const it = r.nhom.find(x => x.id === n.id) || {}, he = gocTu(it.gc, true), cur = gocTu(it.gc), pa = gocPA(d, r, n), MAUM = { ok: '#2F7D4E', w: '#B45F06', e: '#A9474F' };
    const the = (sm, on, top, muc, dong) => `<button class="btn sm${on ? ' pri' : ''}" data-sm="${sm}" style="display:grid;gap:3px;justify-items:start;text-align:left;padding:5px 7px;min-width:132px">${top}<span style="font-size:11px;font-weight:700;color:${on ? '#fff' : MAUM[muc]}">${muc === 'ok' ? '✔' : muc === 'w' ? '⚠' : '✘'} ${dong}</span></button>`;
    if (!pa) { const doc = /DUNG/.test(n.vt), laNep = /^NEP/.test(n.vt), dsg = [[he, 'ok', 'Theo hệ / NCC'], ['45x45', laNep ? 'w' : 'e', laNep ? 'Nẹp ép góc – dài phải tính lại' : 'Không nên – thanh lọt giữa, NCC cắt vuông']];
      if (he === '45x45') dsg[1] = ['90x90', 'w', 'Cắt vuông – dài phải tính lại'];
      return `<div class="nmd-sua-o" style="align-items:stretch;flex-wrap:wrap;gap:6px"><span class="mut" style="font-size:11px;min-width:56px;align-self:center">Góc cắt</span>${dsg.map(([g, muc, t]) => the('g:' + (g === he ? 've' : g), g === cur, `${hinhGoc(g)}<span class="m" style="font-size:11px">${g}</span>`, muc, t)).join('')}</div>`
        + (cur !== he ? `<div class="msg ${laNep ? 'w' : 'e'}" style="margin:4px 0 0">${laNep ? '⚠' : '✘'} Đang lệch NCC: ${esc(n.viet)} cắt ${cur} (hệ ${he}). Chiều dài cắt chưa tự đổi theo góc – kiểm lại trước khi cắt.</div>` : ''); }
    // bảng gọn (anh nhắc 19/12/2026 "trình bày khoa học"): mỗi phương án 1 dòng – góc + dài thanh ngang, thanh đứng, đánh giá; bấm dòng để chọn
    const chon = pa.dang === 'A' ? 'A' : pa.dang === 'B' ? 'B' : pa.dang ? '' : 'NCC', o = (g, L) => `<span style="display:inline-flex;align-items:center;gap:5px">${hinhGoc(g).replace('width="60" height="12"', 'width="40" height="9"').replace('viewBox', 'viewBox')}<span class="m">${g}</span><b class="m">${fmt(L, 1)}</b></span>`;
    return `<div class="nmd-sua-o" style="display:block"><div class="mut" style="font-size:11px;margin-bottom:3px">Góc cắt · ${esc(pa.H.viet)} ↔ ${esc(pa.V.viet)} (bấm 1 dòng để chọn)</div>
      <table class="goc-bang"><thead><tr><th></th><th>Phương án</th><th>${esc(pa.H.viet)}</th><th>${esc(pa.V.viet)}</th><th>Đánh giá</th></tr></thead><tbody>${pa.pa.map(p => `<tr data-sm="${p.k === 'NCC' ? 'pa:ve' : 'pa:' + p.k}" class="${chon === p.k ? 'on' : ''}"><td>${chon === p.k ? '●' : '○'}</td><td><b>${esc(p.ten)}</b></td><td>${o(p.H[0], p.H[1])}</td><td>${o(p.V[0], p.V[1])}</td><td style="color:${MAUM[p.muc]};font-weight:700">${p.muc === 'ok' ? '✔' : '⚠'} ${esc(p.note)}</td></tr>`).join('')}</tbody></table></div>`
      + (chon !== 'NCC' ? `<div class="msg w" style="margin:4px 0 0">⚠ Lệch NCC: XF55 không có chi tiết ghép vuông cho khung / cánh – cần ke chữ T + vít + keo góc, kiểm kín nước, ke ${esc(pa.ke)} không dùng được. Chỉ dùng khi có chi tiết riêng.</div>` : ''); }
  let CT_MO = false; const CT_MK = '1111';
  function ctHtml(d, r, n) { const M = window.ADPMaMD, l = r.nhom.find(x => x.id === n.id); if (!M || !l) return ''; let cur = ''; try { cur = M.congThuc(d, l, r, M.quyTac(d)).ct || ''; } catch (e) { }
    const rieng = (d.doi_ct || {})[n.id], he = String(d.he || '55');
    if (!CT_MO) return `<details class="nmd-sua-o" style="display:block;font-size:12px"><summary class="mut" style="cursor:pointer">ƒ Sửa công thức (cần mật khẩu)</summary><div style="display:flex;gap:6px;margin-top:4px"><input type="password" class="ct-mk" placeholder="Mật khẩu" style="width:110px"><button class="btn sm" data-sm="ct-mo">🔓 Mở</button></div></details>`;
    return `<details class="nmd-sua-o" style="display:block;font-size:12px" open><summary class="mut" style="cursor:pointer">ƒ Công thức ${esc(n.id)}${rieng ? ' <b style="color:#B45F06">(đang sửa riêng bộ)</b>' : ''}</summary>
      <div style="display:grid;gap:4px;margin-top:4px"><div class="mut">Theo hệ ${esc(he)}: <span class="m">${esc(cur)}</span> = <b class="m">${fmt(l.len, 1)}</b> mm · biến: {W} {H} {WD} {HD} {NN} {ND} {L1}…</div>
      <input class="m ct-in" value="${esc(rieng || cur)}" spellcheck="false" style="width:100%">
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm pri" data-sm="ct-bo">Áp dụng riêng bộ ${esc(d.ky_hieu)}</button>${he === '55' ? '<span class="mut" style="align-self:center">Hệ 55 = file anh Hậu, chỉ sửa riêng bộ</span>' : `<button class="btn sm" data-sm="ct-he">Áp dụng cả hệ ${esc(he)}</button>`}${rieng ? '<button class="btn sm" data-sm="ct-ve">↺ Về công thức hệ</button>' : ''}</div></div></details>`; }
  function suaMaClick(e) { const b = e.target.closest('[data-sm]'), el = e.target.closest('.nmd-sua'); if (!b || !el) return; const id = el.dataset.id, d = P.doors.find(x => x.id === sel), M = window.ADPMaMD;
    if (b.dataset.sm === 'x') { el.remove(); return; }
    if (b.dataset.sm.startsWith('ct-')) { const k = b.dataset.sm;
      if (k === 'ct-mo') { const mk = (el.querySelector('.ct-mk') || {}).value; if (mk === CT_MK) { CT_MO = true; toast('Đã mở quyền sửa công thức (đến khi tải lại trang)'); } else { toast('Sai mật khẩu'); return; } const g = document.querySelector(`.nmd-prev [data-nmd="${id}"]`); el.remove(); if (g) moSuaMa(g); return; }
      if (!CT_MO) { toast('Cần mật khẩu'); return; } const v = String((el.querySelector('.ct-in') || {}).value || '').trim(); ghiLui(d);
      if (k === 'ct-ve') { if (d.doi_ct) { delete d.doi_ct[id]; if (!Object.keys(d.doi_ct).length) delete d.doi_ct; } recalc(); renderBoCua(); toast('Đã trả công thức ' + id + ' về theo hệ'); return; }
      if (!/^=/.test(v)) { LUI.pop(); toast('Công thức phải bắt đầu bằng ='); return; }
      if (k === 'ct-bo') { d.doi_ct = d.doi_ct || {}; d.doi_ct[id] = v; recalc(); renderBoCua(); const l = TONG.cua.find(x => x.door.id === d.id).r.nhom.find(x => x.id === id); toast(d.ky_hieu + ' · ' + id + ' = ' + v + (l ? ' → ' + l.len + ' mm' : ' – kiểm lại') + ' (riêng bộ)'); return; }
      if (k === 'ct-he') { const he = String(d.he || '55'); if (he === '55') return; let cu = ''; try { const M = window.ADPMaMD, r0 = TONG.cua.find(x => x.door.id === d.id).r; cu = M.congThuc(d, r0.nhom.find(x => x.id === id), r0, M.quyTac(d)).ct; } catch (e2) { }
        if (!confirm('Sửa công thức ' + id + ' cho CẢ HỆ ' + he + ' (mọi dự án dùng hệ này)?\n' + cu + '\n→ ' + v)) { LUI.pop(); return; }
        const sua = h => { let n = 0; (h.rules || []).forEach(q => { if (q.id === id && q.ct === cu) { q.ct = v; q.ng = (q.ng || '') + ' · anh sửa ' + new Date().toLocaleDateString('vi-VN') + ' (cũ: ' + cu + ')'; n++; } }); return n; };
        const lib = JSON.parse(JSON.stringify(ADPThuVien.heList().find(h => h.id === he) || null)); let n1 = 0; if (lib) { n1 = sua(lib); ADPThuVien.themHe(lib); } const ph = (P.he_list || []).find(h => h.id === he); if (ph) sua(ph);
        recalc(); renderBoCua(); toast('Hệ ' + he + ': sửa ' + n1 + ' dòng công thức ' + id + ' → ' + v); return; } }
    if (b.dataset.sm.startsWith('g:')) { const g = b.dataset.sm.slice(2); ghiLui(d); d.doi_goc = d.doi_goc || {}; if (g === 've') delete d.doi_goc[id]; else d.doi_goc[id] = g; if (!Object.keys(d.doi_goc).length) delete d.doi_goc; NMD.chon = id; recalc(); renderBoCua(); toast(g === 've' ? 'Đã trả góc cắt ' + id + ' về theo NCC' : '⚠ Góc cắt ' + id + ' → ' + g + ' (riêng ' + d.ky_hieu + ', lệch NCC) – chiều dài chưa tự đổi, kiểm lại'); return; }    if (b.dataset.sm.startsWith('pa:')) { const k = b.dataset.sm.slice(3), r = TONG.cua.find(x => x.door.id === d.id).r, n0 = M.nhan(d, r, null).find(x => x.id === id), G = n0 && gocPA(d, r, n0); if (!G) return; ghiLui(d);
      d.doi_goc = d.doi_goc || {}; d.doi_dai = d.doi_dai || {}; delete d.doi_goc[G.H.id]; delete d.doi_goc[G.V.id]; delete d.doi_dai[G.H.id]; delete d.doi_dai[G.V.id];
      const p = G.pa.find(x => x.k === k); if (p) { d.doi_goc[G.H.id] = p.H[0]; d.doi_goc[G.V.id] = p.V[0]; Object.assign(d.doi_dai, p.dai || {}); }
      if (!Object.keys(d.doi_goc).length) delete d.doi_goc; if (!Object.keys(d.doi_dai).length) delete d.doi_dai; NMD.chon = id; recalc(); renderBoCua();
      toast(p ? d.ky_hieu + ': ' + p.ten + ' – ' + G.H.viet + ' ' + p.H[1] + ', ' + G.V.viet + ' ' + p.V[1] + ' · ⚠ lệch NCC, kiểm ke / kín nước' : d.ky_hieu + ': về ép góc 45° theo NCC'); return; }
    if (b.dataset.sm === 'tv') { const ma = String(el.querySelector('input').value || '').trim().toUpperCase().replace(/^SHAL\s*/, ''); show('tv-profile'); setTimeout(() => { const q = document.getElementById('tv-q'); if (q) { q.value = ma; q.dispatchEvent(new Event('input', { bubbles: true })); q.scrollIntoView({ block: 'center' }); } }, 300); toast('Thư viện profile: ' + ma + ' – sửa / thay mặt cắt ở đây, mọi bộ dùng mã này cập nhật theo'); return; }
    const n = M.nhan(d, TONG.cua.find(x => x.door.id === d.id).r, null).find(x => x.id === id); apMa(n, b.dataset.sm === 've' ? '' : el.querySelector('input').value); }
  function apMa(n, v) { const d = P.doors.find(x => x.id === sel); if (!d || !n) return; ghiLui(d); v = String(v || '').trim().toUpperCase().replace(/^SHAL\s*/, '');
    const truoc = [...TONG.nhom.values()].filter(g => g.tu.includes(d.ky_hieu)).map(g => g.ma + '|' + g.len + '|' + g.n);
    d.doi_ma = d.doi_ma || {}; if (v && v !== String(n.ma).toUpperCase()) d.doi_ma[n.id] = v; else delete d.doi_ma[n.id]; if (!Object.keys(d.doi_ma).length) delete d.doi_ma;
    NMD.chon = n.id; recalc(); renderBoCua();
    const cua = TONG.cua.find(x => x.door.id === d.id), sai = (cua ? cua.r.loi : []).filter(m => m.startsWith('Đổi mã ' + n.id + ' '));
    if (sai.length) bao('Mã vừa đổi SAI kỹ thuật – đã tính vào LỖI của dự án (trang Kiểm tra):\n' + sai.join('\n') + '\n\nBấm vào nhãn → ↺ Về mã hệ nếu đổi nhầm.');
    const sau = [...TONG.nhom.values()].filter(g => g.tu.includes(d.ky_hieu)).map(g => g.ma + '|' + g.len + '|' + g.n), bo = truoc.filter(x => !sau.includes(x)), them = sau.filter(x => !truoc.includes(x)), f2 = x => { const [m, l, q] = x.split('|'); return m + ' ' + fmt(+l, 1) + ' ×' + q; };
    toast((d.doi_ma && d.doi_ma[n.id] ? 'Đổi ' + n.viet + ' → ' + d.doi_ma[n.id] : 'Trả ' + n.viet + ' về mã hệ') + ' · BOM cập nhật' + (them.length ? ': + ' + them.map(f2).join(', ') : '') + (bo.length ? ' · − ' + bo.map(f2).join(', ') : '')); }
  // CỤM MẶT CẮT (anh yêu cầu 19/12/2026): mỗi kiểu cửa có các cụm khác nhau về bản chất (vd cửa đi quay NGOÀI C3303 + lõi 79#47/32T ↔ quay TRONG C3332 + lõi 79#32/47T)
  //  → thẻ cụm vẽ đủ mặt cắt NCC từng thanh + phụ kiện quyết định, mã khác nhau giữa các cụm tô cam; chọn cụm = đặt tham số kiểu mở cho bộ, engine tự ra đúng mã + phụ kiện
  function cumCho(d) { const ds0 = cumCho0(d); if (String(d.he || P.he) !== '65') return ds0;   /* hệ 65: chữ ghi C3303 / C3332 / PTHC221 là của XF55 – thay bằng ghi chung, mã thật lấy theo thẻ (rà mặt cắt 21/12/2026) */
    return ds0.map(c => Object.assign({}, c, { ghi: 'hệ 65 ADAMAS (CMECH) · mã thanh / phụ kiện theo thẻ bên dưới' })); }
  function cumCho0(d) { const dqLuoi = d.loai === 'LUOI' && Object.values((d.luoi || {}).blocks || {}).some(b => b.loai === 'DQ');
    const datLuoi = mo => x => { Object.values(x.luoi.blocks).forEach(b => { if (b.loai === 'DQ') b.mo = mo; }); };
    if (d.loai === 'DQ') return [{ id: 'RA', ten: 'Quay NGOÀI · mở ra', ghi: 'cánh C3303 · lõi khoá 79#47/32T', patch: { mo: 'RA' } }, { id: 'VAO', ten: 'Quay TRONG · mở vào', ghi: 'cánh C3332 · lõi khoá 79#32/47T', patch: { mo: 'VAO' } }];
    if (d.loai === 'SQ') return [{ id: 'Q', ten: 'Cửa sổ mở QUAY', ghi: 'bản lề chữ A theo cao cánh', patch: { sh: '0' } }, { id: 'H', ten: 'Cửa sổ mở HẤT', ghi: 'tay chống PTHC221 theo cao cánh (490 / 1000)', patch: { sh: '1' } }];
    if (dqLuoi) return [{ id: 'RA', ten: 'Cửa đi trong lưới: quay NGOÀI', ghi: 'cánh C3303 · lõi 79#47/32T', fn: datLuoi('RA'), dang: x => Object.values(x.luoi.blocks).filter(b => b.loai === 'DQ').every(b => (b.mo || 'RA') === 'RA') },
      { id: 'VAO', ten: 'Cửa đi trong lưới: quay TRONG', ghi: 'cánh C3332 · lõi 79#32/47T', fn: datLuoi('VAO'), dang: x => Object.values(x.luoi.blocks).filter(b => b.loai === 'DQ').every(b => b.mo === 'VAO') }];
    return []; }
  const PK_QD = /79#|2885|KB-1|PM-2|ZH-?16|PTHC|HYSC|409|TL-2|F58|LHLS|HLD/;
  function cumHtml(d, r) { const M = window.ADPMaMD, ds = cumCho(d); if (!M || !ds.length) return '';
    const tinh = ds.map(c => { const x = JSON.parse(JSON.stringify(d)); delete x.doi_ma; if (c.fn) c.fn(x); else Object.assign(x, c.patch); x.id = 'cum_' + c.id;
      const rr = ADPApp.tinhThu([x]).cua[0].r, dang = c.dang ? c.dang(d) : Object.keys(c.patch).every(k => String(d[k] || (k === 'mo' ? 'RA' : k === 'sh' ? '0' : '')) === String(c.patch[k]));
      const thanh = [], seen = new Set(); ['KHUNG_DUNG', 'KHUNG_NGANG', 'CANH_DUNG', 'CANH_DUOI', 'DO_DONG', 'DO_DUNG', 'NEP_DUNG', 'NEP_CHAN', 'NOI'].forEach(v => M.nhan(x, rr, null).filter(n => n.vt === v).forEach(n => { if (!seen.has(n.ma)) { seen.add(n.ma); thanh.push(n); } }));
      const pk = [...new Set(rr.vt.filter(z => PK_QD.test(z.ma)).map(z => z.ma))];
      return { c, x, rr, dang, thanh, pk, mm: window.ADPMaMau ? ADPMaMau.ma(x, P) : '' }; });
    const coMa = tinh.map(t => new Set(t.thanh.map(n => n.ma))), coPk = tinh.map(t => new Set(t.pk)), khac = (set, i, v) => tinh.some((_, j) => j !== i && !set[j].has(v));
    const the = tinh.map((t, i) => `<div class="cum-the ${t.dang ? 'dang' : ''}"><div class="cum-dau"><b>${esc(t.c.ten)}</b>${t.dang ? '<span class="pill ok">Đang dùng</span>' : `<button class="btn sm pri" data-cum="${esc(t.c.id)}">Chọn cụm này</button>`}</div>
      <div class="mut" style="font-size:11.5px">${esc(t.c.ghi)} · mã mẫu <b class="m">${esc(t.mm)}</b></div>
      <div class="cum-mc">${t.thanh.map(n => { const kh = khac(coMa, i, n.ma); return `<div class="cum-o ${kh ? 'khac' : ''}" title="${esc(n.ten)}"><svg width="64" height="64">${mcNho(n.ma, 2, 2, 60)}</svg><b class="m">${esc(n.ma)}</b><span>${esc(n.viet)}</span></div>`; }).join('')}</div>
      ${t.pk.length ? `<div class="cum-pk">${t.pk.map(p => `<span class="pill ${khac(coPk, i, p) ? 'w' : ''}">${esc(p)}</span>`).join(' ')}</div>` : ''}</div>`).join('');
    return `<div class="fd-nhom" style="margin-top:6px">Cụm mặt cắt – chọn 1 cụm · mã khác nhau giữa các cụm tô cam</div><div class="cum-luoi">${the}</div>`; }
  // mặt cắt NCC đặt trong ô nút: xoay 90° (chiều sâu hệ đúng phương), lật gương cho nút bên phải
  function mcXoay(ma, x, y, sc, xoay, lat) { const k = String(ma || '').toUpperCase().replace(/^SHAL\s*/, '').replace(/\*$/, ''), m = window.ADP_NCC_MC && ADP_NCC_MC.vp && ADP_NCC_MC.vp[k];
    const w0 = m && +m.W || 50, h0 = m && +m.H || 50, vw = xoay ? h0 : w0, vh = xoay ? w0 : h0;
    if (!m || (!m.svg && !m.anh)) return `<rect x="${x}" y="${y}" width="${vw * sc}" height="${vh * sc}" fill="#FFF4E8" stroke="#C8701F" stroke-dasharray="2 1" stroke-width="0.5"/>`;
    if (!m.svg) return `<image href="${m.anh}" x="${x}" y="${y}" width="${vw * sc}" height="${vh * sc}" preserveAspectRatio="xMidYMid meet"/>`;
    const tr = (lat ? `translate(${vw},0) scale(-1,1) ` : '') + (xoay ? `translate(${h0},0) rotate(90)` : '');
    return `<svg x="${x}" y="${y}" width="${vw * sc}" height="${vh * sc}" viewBox="0 0 ${vw} ${vh}" overflow="visible"><g transform="${tr}"><path d="${m.svg}" fill="none" stroke="#111" stroke-width="${Math.max(w0, h0) / 90}" stroke-linejoin="round"/></g></svg>`; }
  function kinhObj(r) { const o = []; (r.kinh || []).forEach(k => { for (let i = 0; i < (k.n || 1); i++) o.push({ t: String(k.loai || k.ten || 'Kính').slice(0, 30) + ' - ' + Math.round(k.w) + '×' + Math.round(k.h), w: +k.w, h: +k.h }); }); return o; }
  function kinhNhan(r) { const o = []; (r.kinh || []).forEach(k => { for (let i = 0; i < (k.n || 1); i++) o.push(String(k.loai || k.ten || 'Kính').replace(/^Kính\s*/i, 'Kính ').slice(0, 26) + ' - ' + Math.round(k.w) + '×' + Math.round(k.h)); }); return o; }
  // dữ liệu nút: 2-2 = các chỗ nối theo chiều rộng (khung–cánh trái, giữa các cánh, khung–cánh phải); 1-1 = đầu trên, chân
  // ---- NÚT BỘ GHÉP (lưới nhiều khối: fix + cửa đi / cửa sổ): nét 2-2 cắt ngang qua khối cửa, 1-1 cắt đứng qua khối cửa.
  // Mỗi mép / mối nối lấy nút NCC: mép khung theo loại khối; mối fix–cửa đi = nút "fix trên + cửa đi" (C3209 + C3300 + C3328, tờ cửa đi 2 cánh);
  // mối fix–cửa sổ = nút "fix trên + cửa sổ" (tờ cửa sổ 2 cánh + fix). Mối đứng (fix bên) = cùng nút xoay 90°. Web nối khối bằng C3740B – NCC vẽ C3300.
  function xoayNut(n, t, fx, fy) { if (!n) return null; const W = t ? n.h : n.w, H = t ? n.w : n.h, f = (x, y) => { let a = t ? y : x, b = t ? x : y; if (fx) a = W - a; if (fy) b = H - b; return [a, b]; };
    return Object.assign({}, n, { w: W, h: H, p: n.p.map(([l, d]) => [l, d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => f(+x, +y).map(v => v.toFixed(2)).join(' '))]), ma: (n.ma || []).map(([c, x, y]) => [c, ...f(x, y).map(v => +v.toFixed(1))]) }); }
  // NÚT ĐỐ TĨNH C3203 GIỮA 2 Ô KÍNH FIX (19/12/2026, anh duyệt hướng làm): NCC không có tờ vách–vách → ghép từ nút NCC "Cửa sổ hất + vách kính" (SHVK, mặt cắt đứng thứ 2):
  // giữ NGUYÊN viền C3203 của NCC + nửa phía vách (nẹp C3295, gioăng, kính); lật gương nửa đó qua tim C3203 cho ô kính bên kia. Dạng 'V' (1-1); 2-2 dùng bản xoay.
  let NUT_DOT = null;
  function nutDoTinh() { if (NUT_DOT !== null) return NUT_DOT; NUT_DOT = false; const S = (window.ADP_NUT_NCC || {}).SHVK, src = S && S.dung && S.dung[1]; if (!src) return NUT_DOT;
    const bb = d => { const a = (d.match(/-?[\d.]+/g) || []).map(Number); const ys = a.filter((_, i) => i % 2); return [Math.min(...ys), Math.max(...ys)]; };
    const L = src.p.map(([l, d]) => ({ l, d, y: bb(d) })), vien = L.filter(o => o.l === 'alu').sort((p, q) => (q.y[1] - q.y[0]) - (p.y[1] - p.y[0])).find(o => Math.abs((o.y[1] - o.y[0]) - 68) < 1.5);
    if (!vien) return NUT_DOT; const y0 = vien.y[0], y1 = vien.y[1], yc = (y0 + y1) / 2, dy = 25 - y0;   // khung nút: 25 mm kính mỗi bên
    const doi = (d, lat) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => x + ' ' + ((lat ? 2 * yc - +y : +y) + dy).toFixed(2));
    const than = L.filter(o => o.l === 'alu' && o.y[0] >= y0 - 0.5 && o.y[1] <= y1 + 0.5 && o.y[0] < yc), nua = L.filter(o => o.y[0] >= yc && o !== vien);
    NUT_DOT = { huong: 'V', w: src.w, h: (y1 - y0) + 50, tile: src.tile, p: than.map(o => [o.l, doi(o.d)]).concat(nua.map(o => [o.l, doi(o.d)]), nua.map(o => [o.l, doi(o.d, true)])),
      ma: [['C3203', 1.5, +(yc + dy).toFixed(1)]].concat((src.ma || []).filter(m => m[0] === 'C3295' && m[2] >= yc).flatMap(m => [[m[0], m[1], +(m[2] + dy).toFixed(1)], [m[0], m[1], +(2 * yc - m[2] + dy).toFixed(1)]])), ghep: true };
    return NUT_DOT; }
  // vị trí tim đố tĩnh trong 1 khối F (giống luoi.js chiaO): trả mảng tim (mm từ mép khối)
  const timDo = (spec, tong) => { spec = String(spec || '').replace(/\s+/g, '').replace(/;+$/, ''); if (!spec) return []; let tv = [];
    if (spec[0] === '=') { const n = Math.floor(+spec.slice(1)); if (!(n > 1)) return []; tv = new Array(n).fill(tong / n); }
    else { let rest = tong; for (const p of spec.split(';')) { const v = parseFloat(p.replace(',', '.')); if (!(v > 0)) return []; tv.push(v); rest -= v; } tv.push(rest); }
    const o = []; let a = 0; for (let i = 0; i < tv.length - 1; i++) { a += tv[i]; o.push(a); } return o; };
  function themNutDo(cat2, cat1, b, x0, wB, y0, hB, xCat, ds) { const nV = nutDoTinh(); if (!nV || !b) return; const nH = xoayNut(nV, true, false, false), tc = timDo(b.cs, wB);
    tc.forEach(x => cat2.push({ x: x0 + x, ten: 'Đố đứng C3203', ds, ncc: nH, ghep: true }));
    const rs = String(b.rs || '').split('|'), cot = [0].concat(tc, [wB]); let ci = 0; for (let i = 0; i < cot.length - 1; i++) if (xCat - x0 >= cot[i] && xCat - x0 <= cot[i + 1]) ci = i;
    const sp = !b.rs ? '' : rs.length === 1 ? rs[0] : (rs[ci] || ''); timDo(sp, hB).forEach(y => cat1.push({ y: y0 + y, ten: 'Đố ngang C3203', ds, ncc: nV, ghep: true }));
    cat2.sort((p, q) => p.x - q.x); cat1.sort((p, q) => p.y - q.y); }
  function nutGhep(d, r) { const L = d.luoi, M = window.ADPMaMD, NN = window.ADP_NUT_NCC || {}; if (!L || !L.cells || !M) return null;
    const W = +d.w || 1, H = +d.h || 1, kich = (ds, T) => { const fix = ds.reduce((a, o) => a + (+o || 0), 0), na = ds.filter(o => !(+o)).length; return ds.map(o => +o || (T - fix) / Math.max(1, na)); };
    const cw = kich(L.cols.map(c => c.w), W), rh = kich(L.rows.map(c => c.h), H), cx0 = cw.map((_, i) => cw.slice(0, i).reduce((a, b) => a + b, 0)), ry0 = rh.map((_, i) => rh.slice(0, i).reduce((a, b) => a + b, 0));
    const B = id => (L.blocks || {})[id] || { loai: 'F' }; let pr = null, pc = null;
    L.cells.forEach((row, i) => row.forEach((id, j) => { if (pr === null && B(id).loai !== 'F') { pr = i; pc = j; } })); if (pr === null) return null;
    const pb = B(L.cells[pr][pc]), mo = pb.mo === 'VAO' ? 'VAO' : 'RA', nc = Math.max(1, +pb.nc || 1), ds = M.nhan(d, r, null).map(n => ({ ma: n.ma }));
    const DQ1 = NN['DQ1_' + mo] || NN.DQ1_RA, DQn = NN['DQ' + nc + '_' + mo], SQn = NN[(pb.sh === '1' ? 'SH' : 'SQ') + nc] || NN['SQ' + nc], VK = NN.VK;
    // mối fix – cửa đi chỉ có tờ NCC mở RA: mở VÀO thì lật chiều sâu (trong ↔ ngoài) – anh nhắc 19/12/2026 đổi chiều mở mặt cắt phải theo
    const JFD0 = NN.DQ2_RA && NN.DQ2_RA.dung[0], JFD = JFD0 && mo === 'VAO' ? (n => Object.assign(n, { ma: n.ma.map(([c, x, y]) => [c === 'C3303' ? 'C3332' : c, x, y]) }))(xoayNut(JFD0, false, true, false)) : JFD0, JFS = NN.SQ2F && NN.SQ2F.dung[0];
    const canh = (loai, ben) => { const src = loai === 'DQ' ? (DQn || DQ1) : loai === 'SQ' ? SQn : VK; if (!src) return null; return ben === 'T' ? src.dung[0] && (loai === 'DQ' ? DQ1.dung[0] : src.dung[0]) : ben === 'B' ? src.dung[src.dung.length - 1] : ben === 'L' ? src.ngang[0] : src.ngang[src.ngang.length - 1]; };
    const noi = (a, b, dung) => { const f = a === 'F' ? b : b === 'F' ? a : null; if (!f || f === 'F') return null; const j = f === 'DQ' ? JFD : JFS; if (!j) return null;
      return dung ? (a === 'F' ? j : xoayNut(j, false, false, true)) : (a === 'F' ? xoayNut(j, true, false, false) : xoayNut(j, true, true, false)); };
    const TEN = { DQ: 'cửa đi', SQ: pb.sh === '1' ? 'cửa sổ hất' : 'cửa sổ', F: 'fix' };
    // 2-2: các khối trên hàng pr
    const hang = []; L.cells[pr].forEach((id, j) => { if (!hang.length || hang[hang.length - 1].id !== id) hang.push({ id, j0: j, j1: j }); else hang[hang.length - 1].j1 = j; });
    const cat2 = []; hang.forEach((h, k) => { const lo = B(h.id).loai, x0 = cx0[h.j0], x1 = cx0[h.j1] + cw[h.j1];
      if (k === 0) cat2.push({ x: 0, ten: 'Mép trái · ' + TEN[lo], ds, ncc: canh(lo, 'L'), gl: true });
      // giữa các cánh (đố động C3323): tờ NCC đúng số cánh, thiếu (4 cánh) → nút giữa của tờ 2 cánh cùng hệ; mở VÀO chưa có tờ → lật chiều sâu tờ mở RA (C3303 → C3332)
      //  khe sau cánh khoá (nửa phải) lật trái ↔ phải; vị trí theo bề rộng từng cánh (r.rc_canh) – anh nhắc thiếu mặt cắt 19/12/2026
      if (lo === 'DQ' && nc > 1) { const g2 = n => n && n.ngang && n.ngang.length === 3 ? n.ngang[1] : null, gRA = g2(NN.DQ2_RA);
        const giua = g2(DQn) || g2(NN['DQ2_' + mo]) || (mo === 'VAO' && gRA ? Object.assign(xoayNut(gRA, false, false, true), { ma: gRA.ma.map(([c, x, y]) => [c === 'C3303' ? 'C3332' : c, x, y]) }) : null);
        const rcW = Array.isArray(r.rc_canh) && r.rc_canh.length === nc ? r.rc_canh : null, tong = rcW ? rcW.reduce((s, v) => s + v, 0) : nc; let acc = 0;
        for (let i = 1; i < nc; i++) { acc += rcW ? rcW[i - 1] : 1; const khoaK = nc > 2 && i === nc / 2; cat2.push({ x: x0 + (x1 - x0) * acc / tong, ten: 'Giữa cánh ' + i + '–' + (i + 1) + (giua ? ' · đố động C3323' : '') + (khoaK ? ' · cánh khoá' : ''), nhom: khoaK ? 'khoa' : '', guong: nc > 2 && i > nc / 2, ds, ncc: giua ? (nc > 2 && i > nc / 2 ? xoayNut(giua, false, true, false) : giua) : null }); } }
      if (k < hang.length - 1) { const lo2 = B(hang[k + 1].id).loai; cat2.push({ x: x1, ten: 'Nối ' + TEN[lo] + ' – ' + TEN[lo2], ds, ncc: noi(lo, lo2, false) }); }
      else cat2.push({ x: W, ten: 'Mép phải · ' + TEN[lo], ds, ncc: canh(lo, 'R'), gl: true, lat: true }); });
    // 1-1: các khối trên cột pc
    const cot = []; L.cells.forEach((row, i) => { const id = row[pc]; if (!cot.length || cot[cot.length - 1].id !== id) cot.push({ id, i0: i, i1: i }); else cot[cot.length - 1].i1 = i; });
    const cat1 = []; cot.forEach((c, k) => { const lo = B(c.id).loai, y1 = ry0[c.i1] + rh[c.i1];
      if (k === 0) cat1.push({ y: 0, ten: 'Đầu trên · ' + TEN[lo], ds, ncc: canh(lo, 'T') });
      if (k < cot.length - 1) { const lo2 = B(cot[k + 1].id).loai; cat1.push({ y: y1, ten: 'Nối ' + TEN[lo] + ' – ' + TEN[lo2], ds, ncc: noi(lo, lo2, true) }); }
      else cat1.push({ y: H, ten: 'Chân · ' + TEN[lo], ds, ncc: canh(lo, 'B') }); });
    hang.forEach(h => { const b = B(h.id); if (b.loai === 'F' && b.cs) { const x0 = cx0[h.j0], x1 = cx0[h.j1] + cw[h.j1]; themNutDo(cat2, [], b, x0, x1 - x0, 0, 0, 0, ds); } });   // đố tĩnh trong khối fix trên hàng cắt 2-2
    cot.forEach(c => { const b = B(c.id); if (b.loai === 'F' && b.rs) { const y0 = ry0[c.i0], y1 = ry0[c.i1] + rh[c.i1], j0 = L.cells[c.i0].indexOf(c.id), j1 = L.cells[c.i0].lastIndexOf(c.id), xb = cx0[j0], wb = cx0[j1] + cw[j1] - xb; themNutDo([], cat1, Object.assign({}, b, { cs: b.cs }), xb, wb, y0, y1 - y0, cx0[pc] + cw[pc] * 0.3, ds); } });
    const ok = cat2.concat(cat1).filter(n => n.ncc).length, tong = cat2.length + cat1.length;
    return { x1: cx0[pc] + cw[pc] * 0.3, y2: ry0[pr] + rh[pr] * 0.7, cat2: cat2.filter(n => n.ncc), cat1: cat1.filter(n => n.ncc), nguon: 'Bộ ghép – nút NCC Việt Pháp XF55 (' + ok + '/' + tong + ' mối có nút; mối nối khối C3300 theo NCC)' }; }  // ĐỔI MÃ → NÚT THEO MÃ MỚI: thanh đổi sang mã KHÁC SỐ (khác hình, vd C3303 → C3332) thì nút NCC có mã cũ không còn đúng →
  // bỏ nút NCC đó, ô vẽ lại bằng mặt cắt catalogue của mã mới. Đổi biến thể cùng số (C3303S → C3303) giữ nút, chỉ đổi chữ mã.
  // ---- XUẤT DXF (1 bộ / cả dự án): vẽ lại từng bộ kiểu OPERA + nút NCC rồi đổi sang DXF 1:1 mm (js/xuat-dxf.js) → 03_XUAT_HO_SO/DXF_<dự án>/
  // ---- SỬA KÍCH THƯỚC NGAY TRÊN HÌNH (anh yêu cầu 19/12/2026): bấm số dim → nhập → BOM SX / kính / list cắt tự tính lại
  // key: W / H (tổng) · y:a:b hàng lưới · x:a:b cột lưới (toạ độ mm từ mép trên / trái). Hàng/cột khác giữ nguyên số – tổng W/H đổi theo.
  function suaDim(d, r, key, v) {
    v = Math.round(+v * 10) / 10; if (!(v > 0)) return 'Số không hợp lệ';
    if (key === 'tay') { const cu = +d.cao_tay > 0 ? +d.cao_tay : 1000; if (v < 300 || v > +d.h - 200) return 'Cao tay nắm phải trong 300 … H − 200'; d.cao_tay = v; return 'Cao tay nắm (tâm, từ mặt sàn) ' + cu + ' → ' + v; }
    if (key === 'W' || key === 'H') { const doc = key === 'H', cu = +(doc ? d.h : d.w);
      if (d.loai === 'LUOI' && d.luoi) { const ds = doc ? (d.luoi.rows = d.luoi.rows || []) : (d.luoi.cols = d.luoi.cols || []), n = doc ? d.luoi.cells.length : d.luoi.cells[0].length, f = doc ? 'h' : 'w';
        const coAuto = Array.from({ length: n }, (_, i) => ds[i] && ds[i][f] !== '' && ds[i][f] != null).some(x => !x);
        if (!coAuto) { const i = n - 1; ds[i] = { [f]: String(+ds[i][f] + (v - cu)) }; } }
      if (doc) d.h = v; else d.w = v; return (doc ? 'Cao H ' : 'Rộng W ') + cu + ' → ' + v; }
    // CHUỖI TIM ĐỐ ĐỘNG (cửa đi nhiều cánh, anh yêu cầu 19/12/2026): sửa 1 khoảng → cánh đó rộng thêm Δ, cánh kế bên (bên phải, cánh cuối thì bên trái) hẹp lại Δ – tổng W giữ nguyên; lưu vào "Rộng từng cánh"
    if (key.indexOf('rc:') === 0) { const i = +key.split(':')[1], kb = d.loai === 'LUOI' && d.luoi ? Object.values(d.luoi.blocks || {}).find(x => x && x.loai === 'DQ' && +x.nc > 1) : (d.loai === 'DQ' ? d : null); if (!kb) return 'Không có cửa đi nhiều cánh';
      const nc = +kb.nc, cn = (r.nhom || []).filter(l => l.id === 'C_CN'), tb = cn.reduce((s, l) => s + l.len * l.n, 0) / Math.max(1, cn.reduce((s, l) => s + l.n, 0));
      const ws = Array.isArray(r.rc_canh) && r.rc_canh.length === nc ? r.rc_canh.slice() : new Array(nc).fill(tb), j = i + 1 < nc ? i + 1 : i - 1;
      const cuTim = +String(key.split(':')[2] || 0), dlt = v - cuTim; ws[i] += dlt; ws[j] -= dlt; if (ws[j] < 250 || ws[i] < 250) return 'Cánh ' + (ws[i] < 250 ? i + 1 : j + 1) + ' còn < 250 mm – giảm số đã nhập';
      kb.rc = ws.map(x => Math.round(x * 100) / 100).join(';'); return 'Khoảng tim đố ' + (i + 1) + ': ' + cuTim + ' → ' + v + ' · cánh ' + (i + 1) + ' = ' + (Math.round(ws[i] * 100) / 100) + ', cánh ' + (j + 1) + ' = ' + (Math.round(ws[j] * 100) / 100) + ' · tổng W giữ nguyên'; }
    const [hu, a, b] = key.split(':'), A = +a, B = +b, doc = hu === 'y', g = d.luoi, L = r && r.luoi; if (!g || !L) return 'Không phải bộ ghép';
    const Ht = L.H, idx = doc ? 'RA' : 'CA', idx2 = doc ? 'RB' : 'CB';
    const el = L.els.find(e => e[idx] === e[idx2] && (doc ? Math.abs((Ht - e.Y2) - A) < 1 && Math.abs((Ht - e.Y1) - B) < 1 : Math.abs(e.X1 - A) < 1 && Math.abs(e.X2 - B) < 1));
    if (!el) return 'Đoạn này là thanh nối – đổi bằng mã thanh nối trong bảng lưới';
    const i = el[idx], ds = doc ? (g.rows = g.rows || []) : (g.cols = g.cols || []), f = doc ? 'h' : 'w', cu = B - A;
    // CHUỖI KÍCH THƯỚC (anh chốt 19/12/2026): tổng W / H GIỮ NGUYÊN – hàng / cột kế bên gánh phần chênh (ưu tiên hàng 'auto', không có thì hàng kế dưới / kế trên)
    const n = doc ? g.cells.length : g.cells[0].length, Lc = [], dlt = v - cu;
    for (let k = 0; k < n; k++) { const e2 = L.els.find(e => e[idx] === k && e[idx2] === k); Lc[k] = e2 ? (doc ? e2.Y2 - e2.Y1 : e2.X2 - e2.X1) : null; }
    const tuDo = k => !(ds[k] && ds[k][f] !== '' && ds[k][f] != null);
    let j = -1; for (let k = 0; k < n; k++) if (k !== i && tuDo(k)) { j = k; break; }
    if (j < 0) j = i + 1 < n ? i + 1 : i - 1; if (j < 0) return 'Chỉ có 1 ' + (doc ? 'hàng' : 'cột') + ' – sửa tổng ' + (doc ? 'H' : 'W');
    const moiJ = (Lc[j] != null ? Lc[j] : 0) - dlt; if (!(moiJ > 50)) return (doc ? 'Hàng ' : 'Cột ') + (j + 1) + ' còn ' + Math.round(moiJ) + ' mm – không đủ, giảm số đã nhập';
    ds[i] = { [f]: String(v) }; if (!tuDo(j)) ds[j] = { [f]: String(Math.round(moiJ * 10) / 10) };
    return (doc ? 'Hàng ' : 'Cột ') + (i + 1) + ': ' + cu + ' → ' + v + ' · ' + (doc ? 'hàng ' : 'cột ') + (j + 1) + ' → ' + Math.round(moiJ * 10) / 10 + ' · tổng ' + (doc ? 'H = ' + d.h : 'W = ' + d.w) + ' giữ nguyên'; }
  /* ĐẢO BẢN LỀ TRÁI ↔ PHẢI (anh 21/12/2026: "phương án cửa mở bản lề quay trái quay phải, bấm đảo bản lề, cập nhật mặt cắt kèm theo"):
     cửa đi / cửa sổ quay 1 cánh: d.bl 'T' | 'P' (OPERA _BL-TRAI / _BL-PHAI); bộ ghép: đảo mọi khối cửa 1 cánh; cửa 2 cánh trở lên bản lề 2 bên → không đảo.
     Hình (ve-opera benTrai theo bl), hàng mặt cắt 2-2 (latNut), dim tay nắm đổi bên theo; BOM vật tư như nhau (OPERA: BL-TRAI / BL-PHAI cùng vật tư). */
  const blKhoi = d => { if (!d) return []; if ((d.loai === 'DQ' || d.loai === 'SQ') && +d.nc === 1) return [d]; if (d.loai === 'LUOI') return Object.values(((d.luoi || {}).blocks) || {}).filter(b => b && (b.loai === 'DQ' || b.loai === 'SQ') && (+b.nc || 1) === 1); return []; };
  /* nhãn theo HÌNH đang vẽ (nhìn từ ngoài): bộ có cửa đi quay vẽ không lật → bl = bên nhìn ngoài; cửa sổ vẽ lật X → bên nhìn ngoài ngược bl dữ liệu */
  function blNut(d) { const ds = blKhoi(d); if (!ds.length) return ''; const T = window.ADPThemCanh, dq = T && T.laDQ ? T.laDQ(d) : d.loai === 'DQ', p = ((ds[0].bl || 'T') === 'P') === dq;
    return '<span class="nmd-tach"></span><button class="btn sm" data-dao-bl="' + esc(d.id) + '" title="Đảo bên bản lề (nhìn từ ngoài): hình, mặt cắt 2-2, tay nắm đổi theo · BOM như nhau (OPERA _BL-TRAI / _BL-PHAI)" style="font-weight:700">⇄ Bản lề ' + (p ? 'PHẢI' : 'TRÁI') + ' → đảo ' + (p ? 'trái' : 'phải') + '</button>'; }
  document.addEventListener('click', e => { const t = e.target.closest('[data-dao-bl]'); if (!t) return; e.preventDefault(); e.stopPropagation();
    const d = P.doors.find(x => x.id === t.dataset.daoBl) || P.doors.find(x => x.id === sel), ds = blKhoi(d); if (!ds.length) return; const moi = (ds[0].bl || 'T') === 'P' ? 'T' : 'P';
    ghiLui(d); ds.forEach(b => { b.bl = moi; }); if (d.loai !== 'LUOI') d.ghi_chu = String(d.ghi_chu || '').replace(/Bản lề: (Trái|Phải) \(nhìn từ ngoài\)/, 'Bản lề: ' + (moi === 'T' ? 'Trái' : 'Phải') + ' (nhìn từ ngoài)');
    recalc(); renderBoCua(); toast('Bộ ' + (d.ky_hieu || '') + ': bản lề ' + ((moi === 'P') === (window.ADPThemCanh ? window.ADPThemCanh.laDQ(d) : true) ? 'PHẢI' : 'TRÁI') + ' (nhìn từ ngoài) · hình + mặt cắt 2-2 đã đổi · bấm lại để đảo về · Lùi lại được'); });
  /* bấm thanh ốp chân trên mặt đứng → đổi phương án C3329 ↔ C3295 của bộ (d.op_chan) */
  document.addEventListener('click', e => { const t = e.target.closest('[data-opchan]'); if (!t) return; e.preventDefault(); e.stopPropagation();
    const d = P.doors.find(x => x.id === t.dataset.opchan) || P.doors.find(x => x.id === sel); if (!d) return;
    const moi = d.op_chan === 'C3295' ? 'C3329' : 'C3295';
    hoi('Đổi ốp chân cửa đi bộ ' + (d.ky_hieu || '') + ' sang ' + (moi === 'C3329' ? 'C3329 – ốp chân có chổi (chuẩn NCC)' : 'C3295 – nẹp kính làm ốp (như OPERA)') + '? BOM, list cắt, mặt cắt chân đổi theo.', 'Đổi ốp chân').then(ok => { if (!ok) return; ghiLui(d); d.op_chan = moi; recalc(); renderBoCua(); toast('Bộ ' + (d.ky_hieu || '') + ': ốp chân ' + moi); }); });
  document.addEventListener('click', e => { const t = e.target.closest('[data-dimsua]'); if (!t) return; e.preventDefault(); e.stopPropagation();
    const d = P.doors.find(x => x.id === sel), c = d && TONG.cua.find(x => x.door.id === d.id); if (!d || !c) return;
    document.querySelectorAll('.dim-sua').forEach(x => x.remove());
    const rc = t.getBoundingClientRect(), o = document.createElement('div'); o.className = 'dim-sua';
    o.style.cssText = `position:fixed;z-index:100002;left:${Math.max(4, rc.left + rc.width / 2 - 90)}px;top:${Math.max(4, rc.top - 46)}px;background:#1E1E20;border:1px solid #3EC7D4;border-radius:10px;padding:6px;display:flex;gap:6px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.35)`;
    const cu = [...t.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.');
    o.innerHTML = `<input type="number" step="0.5" value="${esc(cu)}" style="width:92px;font-family:JBM,monospace;font-size:14px;padding:4px 6px"><button class="btn sm pri" data-ok>✓</button><button class="btn sm" data-huy>✕</button>`;
    document.body.appendChild(o); const ip = o.querySelector('input'); ip.focus(); ip.select();
    const dong = () => o.remove(), lam = () => { ghiLui(d); const msg = suaDim(d, c.r, t.dataset.dimsua, ip.value); dong(); recalc(); renderBoCua(); toast(d.ky_hieu + ' · ' + msg + ' · BOM, kính, list cắt đã tính lại'); };
    o.onclick = ev => { ev.stopPropagation(); if (ev.target.closest('[data-ok]')) lam(); else if (ev.target.closest('[data-huy]')) dong(); };
    ip.onkeydown = ev => { if (ev.key === 'Enter') lam(); else if (ev.key === 'Escape') dong(); };
    setTimeout(() => document.addEventListener('click', function ngoai(ev) { if (!o.contains(ev.target)) { dong(); document.removeEventListener('click', ngoai); } }), 0); }, true);  // ---- ĐỔI KÍNH NGAY TRÊN HÌNH (anh yêu cầu 19/12/2026): bấm chữ kính → chọn chủng loại / độ dày → BOM kính, nẹp, list cắt tính lại; lệch nẹp thường / hộp báo ngay
  // ---- BỘ LỌC KIỂU EXCEL cho mọi ô chọn nhiều phương án (anh yêu cầu 19/12/2026): select ≥ 12 dòng (hoặc data-loc-luon) tự thêm ô "🔍 Lọc" – gõ không dấu, nhiều từ, đếm n / N
  const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  function ganLoc(sl) { if (!sl || sl.dataset.locGan || sl.multiple && !sl.dataset.locLuon) return; const n = sl.options.length; if (n < 12 && !sl.dataset.locLuon) return; sl.dataset.locGan = '1';
    const w = document.createElement('div'); w.style.cssText = 'display:flex;gap:6px;align-items:center;margin:0 0 4px'; w.innerHTML = '<input type="search" placeholder="🔍 Lọc (gõ không dấu, nhiều từ)…" style="flex:1;min-width:120px;font-size:12px;padding:3px 6px"><span class="m" style="font-size:11px;color:#9A9BA3;white-space:nowrap">' + n + ' / ' + n + '</span>';
    sl.parentNode.insertBefore(w, sl); const ip = w.querySelector('input'), dem = w.querySelector('span');
    ip.addEventListener('click', ev => ev.stopPropagation()); ip.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); sl.focus(); } });
    ip.addEventListener('input', () => { const tu = boDau(ip.value).split(/\s+/).filter(Boolean); let hien = 0, dau = null;
      [...sl.options].forEach(op => { const ok = !tu.length || tu.every(x => boDau(op.textContent + ' ' + op.value + ' ' + (op.parentNode.label || '')).includes(x)); op.hidden = !ok; if (ok) { hien++; if (!dau) dau = op; } });
      [...sl.querySelectorAll('optgroup')].forEach(g => { g.hidden = ![...g.children].some(op => !op.hidden); });
      dem.textContent = hien + ' / ' + n; if (sl.selectedOptions[0] && sl.selectedOptions[0].hidden && dau) { dau.selected = true; sl.dispatchEvent(new Event('change', { bubbles: true })); } }); }
  new MutationObserver(() => document.querySelectorAll('select:not([data-loc-gan])').forEach(ganLoc)).observe(document.body, { childList: true, subtree: true });
  setTimeout(() => document.querySelectorAll('select').forEach(ganLoc), 500);  document.addEventListener('click', e => { const t = e.target.closest('[data-kinhsua]'); if (!t) return; e.preventDefault(); e.stopPropagation();
    const d = P.doors.find(x => x.id === sel); if (!d) return; document.querySelectorAll('.dim-sua').forEach(x => x.remove());
    const ds = kinhDs(), rc = t.getBoundingClientRect(), o = document.createElement('div'); o.className = 'dim-sua';
    o.style.cssText = `position:fixed;z-index:100002;left:${Math.max(4, Math.min(innerWidth - 430, rc.left + rc.width / 2 - 210))}px;top:${Math.max(4, rc.top - 120)}px;width:420px;background:#1E1E20;color:#EDEDEF;border:1px solid #3EC7D4;border-radius:10px;padding:8px;display:grid;gap:6px;box-shadow:0 6px 18px rgba(0,0,0,.35)`;
    const NEP = (() => { const c = TONG.cua.find(x => x.door.id === d.id); return c ? [...new Set(c.r.nhom.map(n => n.ma))] : []; })(), xungKinh = k => { const M = window.ADPMaMD; if (!M || !M.kiemNepKinh) return []; const tam = Object.assign({}, d, { kinh: k }); return NEP.flatMap(ma => M.kiemNepKinh(tam, ma).map(x => x.t)); };
    const nhom = k => /hộp|hop/i.test(k) ? 'Kính hộp' : /dán|dan/i.test(k) ? 'Kính dán' : /cường lực|cuong luc/i.test(k) ? 'Kính cường lực' : 'Kính khác';
    const grp = {}; ds.forEach(k => (grp[nhom(k)] = grp[nhom(k)] || []).push(k));
    o.innerHTML = `<div style="font-size:12px"><b>Kính bộ ${esc(d.ky_hieu)}</b> <span style="color:#9A9BA3">· đang: ${esc(d.kinh || '')}</span></div><select data-loc-luon="1" size="10" style="width:100%;font-size:13px;padding:4px">${Object.keys(grp).map(g => `<optgroup label="${esc(g)}">${grp[g].map(k => { const x = xungKinh(k); return `<option value="${esc(k)}"${k === d.kinh ? ' selected' : ''}${x.length ? ' data-xung="1" style="color:#C8463A"' : ''} title="${esc(x.join(' · '))}">${x.length ? '⚠ ' : ''}${esc(k)}</option>`; }).join('')}</optgroup>`).join('')}</select><div style="font-size:11px;color:#9A9BA3">⚠ đỏ = không hợp nẹp đang dùng của bộ này (dày kính / kính hộp – kính đơn)</div><div class="ks-kiem" style="display:grid;gap:4px"></div><div style="display:flex;gap:6px;justify-content:flex-end"><span style="color:#9A9BA3;font-size:11px;margin-right:auto">Thêm loại kính mới: Thư viện 3.2</span><button class="btn sm pri" data-ok>✓ Áp dụng</button><button class="btn sm" data-huy>✕</button></div>`;
    document.body.appendChild(o); const sl = o.querySelector('select');
    const kiem = () => { const M = window.ADPMaMD, c = TONG.cua.find(x => x.door.id === d.id), tam = Object.assign({}, d, { kinh: sl.value }), ls = [];
      if (M && M.kiemNepKinh && c) [...new Set(c.r.nhom.map(n => n.ma))].forEach(ma => M.kiemNepKinh(tam, ma).forEach(k => ls.push(k)));
      o.querySelector('.ks-kiem').innerHTML = ls.length ? ls.map(k => `<div class="msg e" style="margin:0">✘ ${esc(k.t)} – đổi nẹp cho khớp (bấm thanh nẹp trên hình)</div>`).join('') : '<div class="msg ok" style="margin:0">✔ Nẹp hiện tại hợp với kính này</div>'; };
    sl.onchange = kiem; kiem(); sl.focus();
    const dong = () => o.remove(), lam = () => { const xx = xungKinh(sl.value); if (xx.length && !o.dataset.daHoi) { hoi('Kính ' + sl.value + ' KHÔNG hợp nẹp của bộ ' + d.ky_hieu + ':\n· ' + xx.join('\n· ') + '\n\nVẫn áp dụng? (bộ sẽ báo LỖI cho tới khi đổi nẹp)', 'Vẫn áp dụng').then(ok => { if (ok) { o.dataset.daHoi = '1'; lam(); } }); return; } ghiLui(d); const cu = d.kinh; d.kinh = sl.value; dong(); recalc(); renderBoCua(); toast(d.ky_hieu + ' · kính ' + cu + ' → ' + d.kinh + ' · BOM kính, nẹp, list cắt đã tính lại'); };
    o.onclick = ev => { ev.stopPropagation(); if (ev.target.closest('[data-ok]')) lam(); else if (ev.target.closest('[data-huy]')) dong(); };
    o.onkeydown = ev => { if (ev.key === 'Enter') lam(); else if (ev.key === 'Escape') dong(); };
    setTimeout(() => document.addEventListener('click', function ngoai(ev) { if (!o.contains(ev.target)) { dong(); document.removeEventListener('click', ngoai); } }), 0); }, true);  // ---- KHUNG NHANH trên hình (anh yêu cầu 19/12/2026): tên cửa · rộng × cao · số lượng · 💾 Lưu · ↶ Lùi lại bước
  const LUI = []; function ghiLui(d) { if (!d) return; LUI.push({ id: d.id, j: JSON.stringify(d) }); if (LUI.length > 60) LUI.shift(); }
  function boNhanh(d) { const n = LUI.filter(x => x.id === d.id).length;
    return `<div class="bo-nhanh"><div class="bn-r"><label>Tên cửa</label><input data-bn="ky_hieu" value="${esc(d.ky_hieu || '')}" spellcheck="false"></div>
      <div class="bn-r"><label>Rộng</label><input type="number" data-bn="w" value="${esc(d.w)}"><span>×</span><label>Cao</label><input type="number" data-bn="h" value="${esc(d.h)}"></div>
      <div class="bn-r"><label>Số lượng</label><input type="number" min="1" data-bn="sl" value="${esc(d.sl || 1)}"><span class="mut">bộ</span></div>
      <div class="bn-r"><button class="btn sm pri" data-bn-luu>💾 Lưu</button><button class="btn sm" data-bn-lui ${n ? '' : 'disabled'} title="Trả lại bước sửa trước (mã, góc, kính, kích thước…)">↶ Lùi lại${n ? ' (' + n + ')' : ''}</button></div></div>`; }
  document.addEventListener('change', e => { const t = e.target.closest('[data-bn]'); if (!t || !t.closest('.bo-nhanh')) return; e.stopPropagation();
    const d = P.doors.find(x => x.id === sel), c = d && TONG.cua.find(x => x.door.id === d.id); if (!d) return; const k = t.dataset.bn, v = String(t.value).trim(); ghiLui(d); let msg = '';
    if (k === 'w' || k === 'h') msg = suaDim(d, c && c.r, k === 'w' ? 'W' : 'H', v);
    else if (k === 'sl') { const n = Math.max(1, Math.round(+v || 1)); msg = 'Số lượng ' + (d.sl || 1) + ' → ' + n; d.sl = n; }
    else { if (!v) { LUI.pop(); toast('Tên cửa không được trống'); renderBoCua(); return; } msg = 'Tên ' + d.ky_hieu + ' → ' + v; d.ky_hieu = v; }
    recalc(); renderBoCua(); toast(d.ky_hieu + ' · ' + msg + ' · BOM tính lại'); }, true);
  document.addEventListener('click', e => { const b = e.target.closest('[data-bn-luu],[data-bn-lui]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    if (b.dataset.bnLuu != null) { save(); toast('Đã lưu dự án ' + (P.ten || '') + ' vào data/du-an-data.js'); return; }
    const d = P.doors.find(x => x.id === sel); let i = -1; for (let j = LUI.length - 1; j >= 0; j--) if (LUI[j].id === (d && d.id)) { i = j; break; } if (i < 0) { toast('Không còn bước để lùi'); return; }
    const o = JSON.parse(LUI.splice(i, 1)[0].j); Object.keys(d).forEach(k => delete d[k]); Object.assign(d, o); recalc(); renderBoCua(); toast(d.ky_hieu + ' · đã lùi lại 1 bước'); }, true);
  function svgDXF(d) { const c = TONG.cua.find(x => x.door.id === d.id); if (!c || !window.ADPVeOpera) return ''; const r = c.r, M = window.ADPMaMD;
    return ADPVeOpera.ve(d, r, { w: 640, h: 620, fs: 11, thanh: M ? M.nhan(d, r, null) : [], kinh: kinhObj(r), kinhChu: true, show: 'ten', pk: true, mo: true, nut: nutCho(d, r), nutFn: mcXoay }); }
  async function xuatDXF(kieu) { if (!window.ADPXuatDXF) return bao('Chưa nạp js/xuat-dxf.js');
    const ds = (kieu === 'bo' ? P.doors.filter(x => x.id === sel) : P.doors).map(d => ({ ten: (d.ky_hieu || '?') + '  ' + d.w + ' x ' + d.h + '  SL ' + (d.sl || 1), ghi: (d.ma_mau || '') + ' · ' + (P.ten || ''), svg: svgDXF(d), nuts: (() => { const c = TONG.cua.find(x => x.door.id === d.id), N = c && nutCho(d, c.r); return N ? (N.cat2 || []).concat(N.cat1 || []).filter(n => n.ncc).map(n => ({ ten: n.ten, n: n.ncc, ds: n.ds })) : []; })() })).filter(o => o.svg);
    if (!ds.length) return bao('Chưa chọn bộ cửa');
    const txt = ADPXuatDXF.xuat(ds), sach = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').slice(0, 60);
    const gio = new Date(), st = gio.getFullYear() + String(gio.getMonth() + 1).padStart(2, '0') + String(gio.getDate()).padStart(2, '0') + '_' + String(gio.getHours()).padStart(2, '0') + String(gio.getMinutes()).padStart(2, '0');
    const f = sach(P.ten) + '_' + (kieu === 'bo' ? sach(ds[0].ten.split(' ')[0]) : 'TOAN_BO_' + ds.length + 'bo') + '_' + st + '.dxf', tm = 'DXF_' + sach(P.ten);
    try { const q = await fetch('/api/luu-ho-so?thu_muc=' + encodeURIComponent(tm) + '&f=' + encodeURIComponent(f), { method: 'PUT', body: txt }); const j = await q.json(); if (!j.ok) throw new Error(j.loi);
      fetch('/api/mo-thu-muc?thu_muc=' + encodeURIComponent(tm), { method: 'POST' }); toast('Đã xuất DXF 1:1: ' + f + ' → 03_XUAT_HO_SO\\' + tm); }
    catch (e) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/dxf' })); a.download = f; a.click(); toast('Máy chủ local không lưu được (' + e.message + ') – đã tải ' + f + ' về Downloads'); } }
  document.addEventListener('click', e => { const b = e.target.closest('[data-dxf]'); if (b) { e.preventDefault(); xuatDXF(b.dataset.dxf); } });  function locNutDoiMa(d, N) { if (!N || !d.doi_ma) return N; const M = window.ADPMaMD, so = m => (String(m || '').toUpperCase().match(/^[A-Z]*\d+/) || [''])[0];
    const goc = {}; (M && M.quyTac ? M.quyTac(d) : []).forEach(q => { goc[q.id] = q.ma; });
    const doiE = Object.entries(d.doi_ma).filter(([id, ma]) => goc[id] && so(goc[id]) && so(goc[id]) !== so(ma) && ma !== '-'), cu = doiE.map(([id]) => so(goc[id])), moiCua = {}; doiE.forEach(([id, ma]) => { moiCua[so(goc[id])] = String(ma).replace(/\*$/, ''); }); if (!cu.length) return N;
    const bo = n => n.ncc && (n.ncc.ma || []).some(c => cu.includes(so(c[0])));
    (N.cat2 || []).concat(N.cat1 || []).forEach(n => { if (bo(n)) { const da = []; (n.ncc.ma || []).forEach(([c]) => { const m = moiCua[so(c)] || c; if (!da.includes(m)) da.push(m); }); n.ds = da.map(ma => ({ ma })); delete n.ncc; n.doiMa = true; n.ten += ' (mã đổi)'; } });   /* chỉ các thanh của nút đó (mã cũ → mã mới), không phải cả danh sách mã của bộ */
    if (N.nguon) N.nguon += ' · ô có mã đổi khác hình: vẽ theo catalogue mã mới'; return N; }  // nhìn từ NGOÀI: mặt đứng lật trái ↔ phải → hàng 2-2 lật theo (đảo thứ tự, lật từng nút, đổi tên trái / phải)
  /* LẬT THEO HƯỚNG NHÌN (21/12/2026): hình kiểu OPERA đã lật toạ độ X khi nhìn ngoài → nút GIỮ toạ độ thật, chỉ đổi tên trái ↔ phải, lật gương hình mặt cắt
     và đảo thứ tự hàng 2-2 (trái màn hình trước). latNut (lật CẢ toạ độ) chỉ dùng cho cửa bản lề phải. Lỗi cũ: lật 2 lần → đường cắt 2-2 + nhãn dồn về bên trái. */
  function latNhin(N, lat) { if (!N || !lat) return N; const sw = t => String(t || '').replace(/trái/g, '#T#').replace(/phải/g, 'trái').replace(/#T#/g, 'phải');
    return Object.assign({}, N, { cat2: (N.cat2 || []).slice().reverse().map(n => Object.assign({}, n, { ten: sw(n.ten), lat: !n.lat, ncc: n.ncc ? xoayNut(n.ncc, false, true, false) : n.ncc, ds: n.ncc ? n.ds : (n.ds || []).slice().reverse() })) }); }
  function latNut(N, d, ngoai) { if (!N || !ngoai) return N; const W = +d.w || 1, sw = t => String(t || '').replace(/trái/g, '#T#').replace(/phải/g, 'trái').replace(/#T#/g, 'phải');
    return Object.assign({}, N, { x1: W - N.x1, cat2: (N.cat2 || []).slice().reverse().map(n => Object.assign({}, n, { x: W - n.x, ten: sw(n.ten), lat: !n.lat, ncc: n.ncc ? xoayNut(n.ncc, false, true, false) : n.ncc, ds: n.ncc ? n.ds : (n.ds || []).slice().reverse() })) }); }
  function nutCho(d, r) { if (d && d.op_chan === 'C3295' && d.doi_ma && d.doi_ma.C_NDUOI) { const dm = Object.assign({}, d.doi_ma); delete dm.C_NDUOI; d = Object.assign({}, d, { doi_ma: dm }); }   /* bản door đã qua wrapper (xuất HSGC) mang doi_ma C_NDUOI của phương án ốp chân → bỏ, để dùng nút DQ_CHAN_OPC3295 (bản in D4 sai 19/12/2026) */
    let N = locNutDoiMa(d, nutCho0(d, r)); if (!N) return N;
    if (window.ADPThemCanh && (d.them_canh || []).length) { N = Object.assign({}, N, { cat2: (N.cat2 || []).map(n => Object.assign({}, n)), cat1: (N.cat1 || []).map(n => Object.assign({}, n)) }); ADPThemCanh.ganNut(d, N.cat2, N.cat1); if (N.nguon) N.nguon += ' · thanh thêm cạnh khung: mặt cắt catalogue, chưa ghép khít (nét xanh đứt)'; }   /* PA thêm thanh cạnh khung 21/12/2026 */
    /* phương án ốp chân C3295 (d.op_chan, anh 19/12/2026): thay nút chân NCC (C3329 + chổi + vít) bằng nút DQ_CHAN_OPC3295 (data/nut-ncc-chan.js) */
    /* 1-1 DÙNG CHUNG nút 2-2 rồi XOAY 90° (anh yêu cầu 19/12/2026 – "rà soát để dùng chung rồi xoay qua"): đầu trên = nút mép trái, chân = nút mép phải,
       chỉ khi cùng bộ mã (khung + cánh + nẹp) → 1-1 và 2-2 luôn cùng một hình NCC, không lệch tờ */
    { const c1 = N.cat1 || [], c2 = N.cat2 || [], bo = n => n && n.ncc ? (n.ncc.ma || []).map(m => m[0]).sort().join('/') : '';
      if (c1.length && c2.length >= 2) { const a = c2[0], b = c2[c2.length - 1], moi = c1.slice();
        if (bo(c1[0]) && bo(c1[0]) === bo(a)) moi[0] = Object.assign({}, c1[0], { ncc: Object.assign(xoayNut(a.ncc, true), { huong: 'V' }) });
        const k = c1.length - 1; if (k > 0 && bo(c1[k]) && bo(c1[k]) === bo(b)) moi[k] = Object.assign({}, c1[k], { ncc: Object.assign(xoayNut(b.ncc, true), { huong: 'V' }) });
        N = Object.assign({}, N, { cat1: moi }); } }
    if (d.op_chan === 'C3295') { const NN = window.ADP_NUT_NCC || {}, g0 = NN.DQ1_RA && NN.DQ1_RA.dung && NN.DQ1_RA.dung[1], mo = NN[d.mo === 'VAO' ? 'DQ_CHAN_OPC3295_VAO' : 'DQ_CHAN_OPC3295'] || NN.DQ_CHAN_OPC3295;
      if (g0 && mo) N = Object.assign({}, N, { cat1: (N.cat1 || []).map(n => n.ncc && n.ncc.p && n.ncc.p[0] && n.ncc.p[0][1] === g0.p[0][1] ? Object.assign({}, n, { ten: n.ten + ' (ốp C3295)', ncc: Object.assign({}, n.ncc, { p: mo.p, ma: mo.ma, w: mo.w, h: mo.h, thay: mo.thay }) }) : n) }); }
    if ((d.loai === 'DQ' || d.loai === 'SQ') && +d.nc === 1 && d.bl === 'P') N = latNut(N, d, true);   /* + cửa sổ quay 1 cánh (anh 21/12/2026 – đảo bản lề) */   // cửa đi 1 cánh BẢN LỀ PHẢI (OPERA ..._BL-PHAI): lật hàng 2-2 – bản lề / khoá đổi bên (anh nhắc 19/12/2026)
    // danh sách mã dưới mỗi ô = đúng các mã ghi trên mặt cắt NCC, theo biến thể bộ đang dùng (C3303 → C3303S, mã đổi riêng bộ)
    const M = window.ADPMaMD, tat = M ? M.nhan(d, r, null).map(n => String(n.ma).toUpperCase().replace(/\*$/, '')) : [];
    (N.cat2 || []).concat(N.cat1 || []).forEach(n => { if (!n.ncc || !(n.ncc.ma || []).length) return; const da = [];
      n.ncc.ma.forEach(([c]) => { const m = tat.find(x => x.startsWith(c)) || c; if (!da.includes(m)) da.push(m); }); n.ds = da.map(ma => ({ ma })); });
    return N; }
  // NHÃN MÃ CÒN THIẾU trên nút 1-1 cửa sổ (tờ NCC chỉ có nhãn C3295): lấy từ nút 2-2 cùng tờ (cùng khung C3318 + cánh C3202, xoay 90°) – anh nhắc mặt cắt chưa chuẩn 19/12/2026
  function vaNhanNut() { const N = window.ADP_NUT_NCC; if (!N || N.__vaNhan) return; N.__vaNhan = 1;
    /* bỏ 2 vít bắt C3300 (lớp 'tuong', 932 nét trong dải C3300) ở nút nối fix – cửa đi / fix – cửa sổ (anh yêu cầu 19/12/2026) */
    [['DQ2_RA', 'dung', 0], ['SQ2F', 'dung', 0]].forEach(([k, h, i]) => { const n = N[k] && N[k][h] && N[k][h][i]; if (n && n.p && (n.ma || []).some(m => m[0] === 'C3300')) n.p = n.p.filter(p => p[0] !== 'tuong'); });
    ['SQ1', 'SQ2', 'SH2', 'SQ2F'].forEach(k => { const o = N[k]; if (!o || !o.ngang || !o.dung) return; const g = (o.ngang[0].ma || []).filter(m => m[0] !== 'C3295');
      o.dung.forEach((n, i) => { if (!n || n.w > 60 || (n.ma || []).some(m => m[0] === 'C3318')) return; if (k === 'SQ2F' && i === 0) return;
        n.ma = (n.ma || []).concat(g.map(([c, x]) => [c, 0.4, +(i === 0 ? x : n.h - x).toFixed(1)])); }); }); }
  function tenLoai(d) { const t = d && window.ADPMaMau && ADPMaMau.ten ? ADPMaMau.ten(d, P) : ''; if (t) return t;   /* tên gọi chuẩn theo mã mẫu – js/ma-mau.js (21/12/2026) */
    if (d && d.loai === 'SL5' && String(d.he) === '93') return 'Cửa sổ lùa 2 cánh hệ 93'; return ((E.LOAI || {})[d && d.loai] || {}).ten || (d && d.loai) || ''; }   /* tên loại theo hệ (anh nhắc S2/S3 ghi nhầm hệ 55) */
  /* NÚT ADM65 theo kiểu cửa của web, ghép từ 3 tờ NCC (BV triển khai #50 cửa đi 2 cánh mở ngoài + fix, #51 cửa sổ quay 4 cánh mở trong, #52 cửa đi 1 cánh mở trong)
     – DQ1_RA: biên = nút khung–cánh tờ 2 cánh mở ngoài, đầu trên = nút biên xoay 90°; SQ1 / SQ2 mở trong suy từ tờ 4 cánh (biên + khe đố động) */
  let N65 = null;
  function nut65() { if (N65) return N65; const S = window.ADP_NUT_NCC_65 || {}, o = {}, xv = n => n ? Object.assign(xoayNut(n, true), { huong: 'V' }) : null;
    const d1v = S.DQ1_VAO_65, d2 = S.DQ2F_RA_65, s4 = S.SQ4_VAO_65;
    if (d1v) o.DQ1_VAO = d1v;
    if (d2 && d2.ngang && d2.ngang.length === 3) { o.DQ2_RA = Object.assign({}, d2, { ten: 'Cửa đi 2 cánh quay NGOÀI (ADM65)' });
      o.DQ1_RA = { ten: 'Cửa đi 1 cánh quay NGOÀI (ADM65) – biên theo tờ 2 cánh mở ngoài NCC', ngang: [d2.ngang[0], d2.ngang[2]], dung: [xv(d2.ngang[0]), (d2.dung || [])[1]].filter(Boolean) }; }
    if (s4 && s4.ngang && s4.ngang.length === 5) { o.SQ4_VAO = s4;
      o.SQ1_VAO = { ten: 'Cửa sổ quay 1 cánh mở TRONG (ADM65) – suy từ tờ 4 cánh NCC', ngang: [s4.ngang[0], s4.ngang[4]], dung: s4.dung };
      o.SQ2_VAO = { ten: 'Cửa sổ quay 2 cánh mở TRONG (ADM65) – suy từ tờ 4 cánh NCC', ngang: [s4.ngang[0], s4.ngang[1], s4.ngang[4]], dung: s4.dung }; }
    return (N65 = o); }
  function nutCho0(d, r) { const M = window.ADPMaMD; if (!M) return null; vaNhanNut(); if (d && d.loai === 'MD65') return null; if (d && d.loai === 'L93' && ['63', '93T'].includes(String(d.he))) return null;   /* hệ 63 xếp trượt / 93T lùa treo: NCC không có tờ ghép (catalogue chỉ có trang profile XF63, ray treo NS-T145 là mã Nam Sung) – không mượn nút lùa 93. 93F: nút catalogue trang 74 / 75 (nhóm 5, 21/12/2026) */
    // vách 1 ô cố định (lưới 1 khối F) → nút NCC VK; lưới ghép khác: chưa có nút
    const vk1 = d.loai === 'LUOI' && d.luoi && (d.luoi.cells || []).flat().length === 1 && ((d.luoi.blocks || {})[(d.luoi.cells || [[]])[0][0]] || {}).loai === 'F';
    const he65 = String(d.he || P.he) === '65';   /* HỆ 65 ADAMAS (anh 21/12/2026: rà mặt cắt – trước đây mượn nút XF55 là SAI HỆ): chỉ dùng nút ADM65 (data/nut-ncc-65.js), thiếu tờ NCC thì để sơ đồ đúng mã 65 */
    if (d.loai === 'LUOI' && !vk1) return he65 ? null : nutGhep(d, r);   /* bộ ghép hệ 65: NCC chưa có tờ nối khối ADM6513 – không mượn nút C3300 XF55 */
    const ds = M.nhan(d, r, null), MC = (window.ADP_NCC_MC || {}).vp || {}, lay = vt => { const n = ds.find(x => x.vt === vt); if (!n) return null; const m = MC[String(n.ma).toUpperCase().replace(/\*$/, '')] || {}; return { ma: n.ma, W: m.W, H: m.H, viet: n.viet }; };
    const W = +d.w || 1, H = +d.h || 1, nc = Math.max(1, +d.nc || 1), kd = lay('KHUNG_DUNG'), kn = lay('KHUNG_NGANG'), cd = lay('CANH_DUNG'), cn = lay('CANH_NGANG'), cu = lay('CANH_DUOI'), nd = lay('NEP_DUNG'), nn = lay('NEP_NGANG'), nch = lay('NEP_CHAN'), dd = lay('DO_DONG');
    const f = a => a.filter(Boolean), trai = f([kd, cd, nd]);
    const cat2 = [{ x: 0, ten: 'Khung – cánh (trái)', ds: trai, gl: true }];
    for (let i = 1; i < nc; i++) cat2.push({ x: W * i / nc, ten: dd ? 'Giữa 2 cánh · đố động' : 'Giữa 2 cánh', ds: f(d.loai === 'SL5' ? [cd, cd] : [nd, cd, dd, cd, nd]) });
    cat2.push({ x: W, ten: 'Khung – cánh (phải)', ds: trai.slice().reverse(), gl: true, lat: true });
    const cat1 = [{ y: 0, ten: 'Đầu trên', ds: f([kn, cn, nn]) }, { y: H, ten: 'Chân', ds: d.loai === 'DQ' ? f([nn, cu, nch]) : f([nn, cn, kn]) }];
    // NÚT NCC CHUẨN (data/nut-ncc.js – cắt từ BV triển khai NCC): thay ô sơ đồ bằng mặt cắt ghép khít của NCC khi đúng kiểu cửa + chiều mở
    const NN = he65 ? nut65() : (window.ADP_NUT_NCC || {}), mo = d.mo === 'VAO' ? 'VAO' : 'RA';
    const key = d.loai === 'DQ' ? 'DQ' + nc + '_' + mo : d.loai === 'SQ' ? (d.sh === '1' ? 'SH' : 'SQ') + nc + (he65 ? '_' + mo : '') : d.loai === 'SL5' && String(d.he) === '93' ? 'SL93_' + nc : d.loai === 'SL5' && !he65 ? 'SL55_' + nc :   /* SL55_2: cửa sổ lùa XF55 D23151 / D23156 (data/nut-ncc-bo-sung.js, 21/12/2026) */ d.loai === 'L93' && d.cua !== 'DI' && !(+d.ft > 0) && !(+d.fd > 0) ? 'SL93_' + nc : vk1 ? 'VK' : '';   /* SL93_2: data/nut-ncc-93.js (19/12/2026) */
    // cửa sổ hất 1 cánh: NCC không có tờ riêng → dùng nút cửa sổ quay 1 cánh (cùng khung C3318 + cánh C3202 + nẹp C3295)
    const ncc = NN[key] || (d.loai === 'SQ' && !he65 ? NN['SQ' + nc] : null); let nguon = he65 && vk1 ? 'Hệ 65: NCC chưa có tờ vách cố định ADM65 – sơ đồ theo mã 65 (VÀNG)' : '';
    if (ncc && ncc.ngang && ncc.ngang.length >= 2) { nguon = ncc.ten; cat2[0].ncc = ncc.ngang[0]; cat2[cat2.length - 1].ncc = ncc.ngang[ncc.ngang.length - 1];
      if (ncc.ngang.length === cat2.length) for (let i = 1; i < cat2.length - 1; i++) cat2[i].ncc = ncc.ngang[i]; }
    // 4 cánh chưa có tờ NCC (hoặc tờ đọc lỗi) → suy từ nút 2 cánh cùng hệ: biên = nút khung–cánh; khe giữa = nút đố động
    //   cửa đi 4 cánh: cả 3 khe đều C3323 (CDMQN-4C) · cửa sổ 4 cánh: khe 1, 3 (đố động); khe giữa 2 cặp để sơ đồ
    if ((!ncc || !ncc.ngang || ncc.ngang.length < 2) && nc === 4 && (d.loai === 'DQ' || d.loai === 'SQ')) {
      const b2 = NN[d.loai === 'DQ' ? 'DQ2_' + mo : (d.sh === '1' ? 'SH2' : 'SQ2')];
      if (b2 && b2.ngang && b2.ngang.length === 3) { nguon = b2.ten.replace('2 cánh', '4 cánh') + ' – suy từ nút 2 cánh NCC'; cat2[0].ncc = b2.ngang[0]; cat2[4].ncc = b2.ngang[2];
        [1, 2, 3].forEach(i => { if (d.loai === 'DQ' || i !== 2) cat2[i].ncc = b2.ngang[1]; });
        if (b2.dung && b2.dung.length >= 2 && !(ncc && ncc.dung && ncc.dung.length >= 2)) { cat1[0].ncc = b2.dung[0]; cat1[1].ncc = b2.dung[b2.dung.length - 1]; } } }    if (ncc && ncc.dung && ncc.dung.length >= 2) { nguon = nguon || ncc.ten; cat1[0].ncc = ncc.dung[0]; cat1[1].ncc = ncc.dung[ncc.dung.length - 1];
      if (d.loai === 'DQ' && nc > 1 && (NN['DQ1_' + mo] || {}).dung) cat1[0].ncc = NN['DQ1_' + mo].dung[0]; }  // tờ NCC cửa đi 2 cánh vẽ đầu trên là mối fix trên → cửa đi không fix dùng đầu trên cửa 1 cánh
    /* HỆ 93 (nhóm 3 rà mặt cắt 21/12/2026): cửa sổ lùa 4 cánh – tờ NCC gộp biên + khe 1 → 3 nút 2-2; cửa đi lùa – 1-1 theo tờ NCC (2 ray: tờ cửa sổ lùa 4 cánh cùng ray + cánh ngang; 3 ray: tờ cửa đi 3 cánh), 2-2 chưa có tờ NCC cánh D9009SD / D9008SD */
    if (!he65 && d.loai === 'L93' && String(d.he || '93') === '93') {
      const t74 = NN.XF93_T74;   /* nhóm 5: 2-2 cửa sổ lùa 4 cánh = 1-1 ngang trang 74 catalogue (5 nút, profile khớp catalogue) – thay 3 nút BV triển khai (profile dính nhau, không đo được) */
      if (key === 'SL93_4' && t74 && t74.ngang.length === 5 && cat2.length === 5) { t74.ngang.forEach((n, i) => { cat2[i].ncc = n; }); nguon = 'Cửa sổ lùa 4 cánh (XF93) – 2-2 theo catalogue 2023 trang 74 (cùng D1543 / D1546 / D1547 / D1548), 1-1 theo BV triển khai NCC'; }
      else if (key === 'SL93_4' && ncc && ncc.ngang && ncc.ngang.length === 3 && cat2.length === 5) { cat2.splice(0, 5, Object.assign(cat2[0], { ten: 'Khung – cánh + khe 1 (trái)', ncc: ncc.ngang[0] }), Object.assign(cat2[2], { ten: 'Giữa · khe 2 (hèm D1548)', ncc: ncc.ngang[1] }), Object.assign(cat2[4], { ten: 'Khe 3 + khung – cánh (phải)', ncc: ncc.ngang[2] })); }
      if (d.cua === 'DI') { const g = NN[nc === 3 ? 'DL93_3R' : 'SL93_4']; if (g && g.dung && g.dung.length >= 2) { const ftN = +d.ft > 0 && nc !== 3 && t74 && t74.dung[0];   /* fix trên 2 ray: đầu trên trang 74 catalogue (ray D1551 + cánh D1544, khớp catalogue) */
        if (!(+d.ft > 0)) cat1[0].ncc = g.dung[0]; else if (ftN) cat1[0].ncc = ftN; if (!(+d.fd > 0)) cat1[cat1.length - 1].ncc = g.dung[g.dung.length - 1];
        nguon = 'Cửa đi lùa XF93 – 1-1 theo tờ NCC ' + (nc === 3 ? 'cửa đi 3 cánh 3 ray' : 'cửa sổ lùa 4 cánh (cùng ray D1541 / D1942A, cánh ngang D1544 / D1545)') + ' · 2-2: NCC chưa có tờ cánh D9009SD / D9008SD – sơ đồ (VÀNG)' + (+d.ft > 0 ? (ftN ? ' · đầu trên fix: catalogue 2023 trang 74 (ray D1551)' : ' · fix trên: chưa có nút NCC') : ''); } } }
    /* HỆ 93F (nhóm 5, 21/12/2026): cánh D1546 / D1547 + hèm D1548 – 4 cánh 2 ray: 2-2 = trang 74 (5 nút), 1-1 = BV triển khai cửa sổ lùa 4 cánh; 6 cánh 3 ray: 2-2 = trang 75 (biên · khe 1 · khe 2) + lật gương bên phải,
       khe giữa (hèm D1548 giữa 2 cánh ray trong) chưa có tờ 3 ray → sơ đồ; 1-1 = BV triển khai 3 ray (DL93_3R). Cánh biên cố định: thanh D2416 không có trong catalogue NCC → không vẽ (VÀNG) */
    if (!he65 && d.loai === 'L93' && String(d.he) === '93F') { const t74 = NN.XF93_T74, t75 = NN.XF93_T75, s4 = NN.SL93_4, r3 = NN.DL93_3R; let ok = false;
      if (nc === 4 && t74 && cat2.length === 5) { t74.ngang.forEach((n, i) => { cat2[i].ncc = n; }); if (s4 && s4.dung) { cat1[0].ncc = +d.ft > 0 ? t74.dung[0] : s4.dung[0]; cat1[cat1.length - 1].ncc = s4.dung[s4.dung.length - 1]; } ok = true; }
      if (nc === 6 && t75 && cat2.length === 7) { const L = n => xoayNut(n, false, true, false); [t75.ngang[0], t75.ngang[1], t75.ngang[2], null, L(t75.ngang[2]), L(t75.ngang[1]), L(t75.ngang[0])].forEach((n, i) => { if (n) cat2[i].ncc = n; });
        if (r3 && r3.dung) { if (!(+d.ft > 0)) cat1[0].ncc = r3.dung[0]; cat1[cat1.length - 1].ncc = r3.dung[r3.dung.length - 1]; } ok = true; }
      if (ok) nguon = 'Cửa lùa 2 cánh biên cố định XF93 – ' + (nc === 6 ? '2-2 catalogue 2023 trang 75 (3 ray), khe giữa chưa có tờ NCC – sơ đồ (VÀNG); 1-1 BV triển khai 3 ray' : '2-2 catalogue 2023 trang 74, 1-1 BV triển khai') + ' · cánh biên cố định: thanh D2416 không có trong catalogue NCC – chưa vẽ (VÀNG)'; }
    /* HỆ 120 LUXURY (nhóm 4 rà mặt cắt 21/12/2026): data/nut-ncc-120.js cắt từ tờ NCC "CỬA ĐI 2 CÁNH MỞ LÙA + FIX" (1:1) – 2-2: biên trái · giữa (móc 2 cánh) · biên phải;
       4 cánh: khe 1 = nút giữa, khe 3 = nút giữa lật gương, khe 2 (hèm ADM12005) NCC chưa vẽ → sơ đồ; 1-1: đầu trên (có / không fix trên) + chân */
    if (!he65 && d.loai === 'L93' && String(d.he) === '120') { const g = NN.LS120_2;
      if (g && g.ngang && g.ngang.length === 3 && g.dung && g.dung.length >= 3) { cat2[0].ncc = g.ngang[0]; cat2[cat2.length - 1].ncc = g.ngang[2];
        if (cat2.length === 3) cat2[1].ncc = g.ngang[1]; else if (cat2.length === 5) { cat2[1].ncc = g.ngang[1]; cat2[3].ncc = xoayNut(g.ngang[1], false, true, false); }
        cat1[0].ncc = +d.ft > 0 ? g.dung[2] : g.dung[0]; if (!(+d.fd > 0)) cat1[cat1.length - 1].ncc = g.dung[1];
        nguon = g.ten + (cat2.length === 5 ? ' · 4 cánh: khe 1 / 3 dùng nút móc 2 cánh NCC, khe giữa hèm ADM12005 chưa có tờ NCC – sơ đồ (VÀNG)' : ''); } }
    if (vk1) { cat2[0].ten = 'Khung vách (trái)'; cat2[cat2.length - 1].ten = 'Khung vách (phải)'; cat1[0].ten = 'Đầu trên vách'; cat1[1].ten = 'Chân vách';
      const b = (d.luoi.blocks || {})[d.luoi.cells[0][0]]; if (b && (b.cs || b.rs)) { const n0 = cat2.length + cat1.length; themNutDo(cat2, cat1, b, 0, W, 0, H, W * 0.3, ds.filter(n => /C3203|C3295/.test(n.ma)).map(n => ({ ma: n.ma })));
        if (cat2.length + cat1.length > n0) nguon = (nguon || 'Vách kính cố định') + ' · đố tĩnh C3203: ghép từ nút NCC cửa sổ hất + vách (nửa vách lật gương) – chờ anh duyệt'; } }
    // nét cắt tránh chữ: 1-1 ở 30 % bề rộng cánh (chữ mã + dim tổng nằm giữa), 2-2 ở 70 % chiều cao (chữ thanh đứng ở 30 %, tay nắm cửa đi cách nền 1000)
    return { x1: W / nc * 0.3, y2: H * 0.7, cat2, cat1, nguon }; }
  /* ===== PA THÊM THANH VÀO CẠNH KHUNG (anh duyệt "Làm thêm thanh trước" 21/12/2026) – js/them-canh.js tính BOM; khối này chỉ nhập.
     Ô sửa theo quy tắc anh: Xem → Đang sửa (✔ Xong / Enter · Hủy / Esc · ↺ Gốc) → Đã sửa; gõ không tự ghi. Trái / phải = nhìn từ NGOÀI. */
  const TC = { id: null, sua: null, nhap: null };
  function tcHtml(d) { const T = window.ADPThemCanh; if (!T || !d) return ''; if (TC.id !== d.id) { TC.id = d.id; TC.sua = null; TC.nhap = null; }
    const ds = d.them_canh || [], W = +d.w || 0, H = +d.h || 0, kt = ma => { const m = T.mc(ma); return m ? fmt(+m.W, 1) + ' × ' + fmt(+m.H, 1) : ''; };
    const opt = (o, v) => Object.entries(o).map(([k, t]) => '<option value="' + k + '"' + (String(v) === k ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
    const dongXem = (x, i) => { const ngang = x.canh === 'T' || x.canh === 'B', len = Math.max(0, (ngang ? W : H) - (+x.tru || 0)), co = !!T.mc(x.ma);
      return '<tr><td>' + esc(T.CANH[x.canh] || x.canh) + '</td><td>' + esc(T.LOAI[x.loai] || T.LOAI.KHAC) + '</td><td><b>' + esc(T.chuanMa(x.ma)) + '</b> <span class="mut">' + kt(x.ma) + '</span>' + (co ? '' : ' <span style="color:#9A7400;font-weight:700">⚠ không có trong catalogue NCC</span>') + '</td><td class="n">' + (x.sl || 1) + '</td><td>' + (ngang ? 'W' : 'H') + (+x.tru ? ' − ' + x.tru : '') + ' = <b>' + fmt(len, 1) + '</b></td><td>' + esc(x.goc || '90x90') + '</td><td>' + (TC.sua === null ? '<button class="btn sm" data-tc-sua="' + i + '">✎ Sửa</button> <button class="btn sm dan" data-tc-xoa="' + i + '">✕ Bỏ</button>' : '') + '</td></tr>'; };
    const n = TC.nhap || {}, dongSua = '<tr class="tc-sua" style="background:#E8F1FF"><td><select data-tc-f="canh">' + opt(T.CANH, n.canh) + '</select></td><td><select data-tc-f="loai">' + opt(T.LOAI, n.loai) + '</select></td>'
      + '<td><input data-tc-f="ma" list="tc-ds-ma" value="' + esc(n.ma || '') + '" placeholder="vd C3300" style="width:120px"> <span class="mut">' + kt(n.ma) + '</span></td><td class="n"><input data-tc-f="sl" type="number" min="1" step="1" value="' + esc(n.sl || 1) + '" style="width:58px"></td>'
      + '<td>' + (n.canh === 'L' || n.canh === 'R' ? 'H' : 'W') + ' − <input data-tc-f="tru" type="number" step="0.5" value="' + esc(n.tru || 0) + '" style="width:66px"> mm</td><td><select data-tc-f="goc">' + opt({ '90x90': '90x90', '45x45': '45x45', '45x90': '45x90' }, n.goc || '90x90') + '</select></td>'
      + '<td style="white-space:nowrap"><button class="btn sm pri" data-tc-ok="1">✔ Xong</button> <button class="btn sm" data-tc-huy="1">Hủy</button>' + (TC.sua !== 'moi' ? ' <button class="btn sm" data-tc-goc="1">↺ Gốc</button>' : '') + '</td></tr>';
    const rows = ds.map((x, i) => TC.sua === i ? dongSua : dongXem(x, i)).join('') + (TC.sua === 'moi' ? dongSua : '');
    const dsMa = TC.sua !== null ? '<datalist id="tc-ds-ma">' + Object.keys(((window.ADP_NCC_MC || {}).vp) || {}).sort().map(m => '<option value="' + esc(m) + '">').join('') + '</datalist>' : '';
    return '<div class="card tc-card" style="margin-top:12px"><h2>Thêm thanh vào cạnh khung ' + (ds.length ? '<span class="pill" style="background:#D6EAE6;color:#0B5A51;border-radius:10px;padding:1px 8px;font-size:12px">Đã sửa · ' + ds.length + ' thanh</span>' : '') + ' <span class="mut" style="font-weight:400;font-size:12px">PA riêng bộ · như OPERA Sides → Add profile (Ext. Filler) · trái / phải nhìn từ NGOÀI</span></h2>'
      + '<div class="tw"><table><thead><tr><th>Cạnh</th><th>Loại</th><th>Mã NCC (W × H catalogue)</th><th class="n">SL / cạnh</th><th>Dài cắt (mm)</th><th>Góc</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="7" class="mut">Chưa thêm thanh nào</td></tr>') + '</tbody></table></div>' + dsMa
      + '<div class="bar" style="margin-top:8px;align-items:center">' + (TC.sua === null ? '<button class="btn" data-tc-them="1">＋ Thêm thanh vào cạnh</button>' : '<span style="color:#1E5FA8;font-weight:700">Đang sửa</span><span class="mut">✔ Xong (Enter) để ghi · Hủy (Esc) · ↺ Gốc trả số đã lưu</span>')
      + '<span class="mut">Dòng thêm tự vào BOM SX, list cắt, HSGC, đơn nhôm. Hình mặt đứng + mặt cắt vẽ thanh nét xanh (mặt cắt catalogue, chưa ghép khít). Dài mặc định = cạnh khung như OPERA Ext. Filler.</span></div></div>'; }
  function tcGhi() { const d = P.doors.find(x => x.id === sel); if (!d || TC.sua === null) return; const g = {}; document.querySelectorAll('.tc-sua [data-tc-f]').forEach(el => { g[el.dataset.tcF] = el.value; });
    const ma = window.ADPThemCanh.chuanMa(g.ma); if (!ma) { toast('Nhập mã thanh (vd C3300)'); return; }
    const x = { canh: g.canh || 'T', loai: g.loai || 'NOI', ma, sl: Math.max(1, Math.round(+g.sl || 1)), tru: +g.tru || 0, goc: g.goc || '90x90' };
    const truoc = [...TONG.nhom.values()].filter(q => q.tu.includes(d.ky_hieu)).map(q => q.ma + '|' + q.len + '|' + q.n);
    ghiLui(d); d.them_canh = (d.them_canh || []).slice(); if (TC.sua === 'moi') d.them_canh.push(x); else d.them_canh[TC.sua] = x; TC.sua = null; TC.nhap = null; recalc(); renderBoCua();
    const sau = [...TONG.nhom.values()].filter(q => q.tu.includes(d.ky_hieu)).map(q => q.ma + '|' + q.len + '|' + q.n), moi = sau.filter(q => !truoc.includes(q)).map(q => { const [m, l, k] = q.split('|'); return m + ' ' + fmt(+l, 1) + ' ×' + k; });
    toast('Đã ghi thanh ' + ma + ' cạnh ' + window.ADPThemCanh.CANH[x.canh] + ' (' + d.ky_hieu + ') · BOM / list cắt: ' + (moi.join(', ') || 'không đổi') + (window.ADPThemCanh.mc(ma) ? '' : ' · ⚠ mã không có trong catalogue NCC')); }
  function tcClick(e) { const d = P.doors.find(x => x.id === sel); if (!d) return false;
    if (e.target.closest('[data-tc-them]')) { TC.id = d.id; TC.sua = 'moi'; TC.nhap = { canh: 'T', loai: 'NOI', ma: 'C3300', sl: 1, tru: 0, goc: '90x90' }; renderBoCua(); return true; }
    const bs = e.target.closest('[data-tc-sua]'); if (bs) { const i = +bs.dataset.tcSua; TC.id = d.id; TC.sua = i; TC.nhap = Object.assign({}, (d.them_canh || [])[i]); renderBoCua(); return true; }
    const bx = e.target.closest('[data-tc-xoa]'); if (bx) { const i = +bx.dataset.tcXoa, x = (d.them_canh || [])[i]; if (!x) return true; hoi('Bỏ thanh ' + x.ma + ' cạnh ' + (window.ADPThemCanh.CANH[x.canh] || '') + ' khỏi bộ ' + (d.ky_hieu || '') + '? BOM, list cắt cập nhật. Lùi lại được.', 'Bỏ thanh').then(ok => { if (!ok) return; ghiLui(d); d.them_canh = d.them_canh.filter((_, j) => j !== i); if (!d.them_canh.length) delete d.them_canh; recalc(); renderBoCua(); toast('Đã bỏ thanh ' + x.ma + ' (' + d.ky_hieu + ')'); }); return true; }
    if (e.target.closest('[data-tc-huy]')) { TC.sua = null; TC.nhap = null; renderBoCua(); return true; }
    if (e.target.closest('[data-tc-goc]')) { TC.nhap = Object.assign({}, (d.them_canh || [])[TC.sua]); renderBoCua(); return true; }
    if (e.target.closest('[data-tc-ok]')) { tcGhi(); return true; }
    return false; }
  /* ===== GHÉP KHUNG VÀO CẠNH (anh chốt "Làm theo bảng" 21/12/2026) – kích thước ghép CỘNG THÊM (bộ cũ giữ nguyên, như OPERA Copy structure):
     hệ 55 / 55B: chuyển bộ (cửa đi quay / cửa sổ quay, hất) thành BỘ GHÉP lưới (khối cũ + ô fix + thanh nối, mặc định C3300) – hình, nút NCC, BOM, list cắt dùng sẵn của bộ ghép;
     hệ 93 lùa: ghi vào ô fix trên / fix dưới / fix hông có sẵn (quy tắc file anh Hậu); hệ 93F / 93T: d.ghep_khung (js/them-canh.js, tạm theo quy tắc fix hệ 93 – VÀNG);
     hệ khác: báo chưa ghép được. Ô nhập theo quy tắc: Xem → Đang sửa (✔ Xong / Enter · Hủy / Esc) → Đã sửa. */
  const GK = { id: null, sua: false, nhap: null };
  const gkMode = d => { const he = String(d.he || P.he || ''), T = window.ADPThemCanh; if (T && T.laGhep93(d)) return '93FT'; if (d.loai === 'L93' && he === '93') return '93';
    if (['55', '55B'].includes(he) && ['DQ', 'SQ', 'LUOI'].includes(d.loai)) return '55'; return ''; };
  function gkDs(d) { const m = gkMode(d), T = window.ADPThemCanh;
    if (m === '93FT') return (d.ghep_khung || []).map((x, i) => ({ i, canh: x.canh, kt: +x.kt, nguon: 'tạm theo quy tắc fix hệ 93 – VÀNG' }));
    if (m === '93') { const o = []; if (+d.ft > 0) o.push({ k: 'ft', canh: 'T', kt: +d.ft, nguon: 'fix trên hệ 93 (file anh Hậu)' }); if (+d.fd > 0) o.push({ k: 'fd', canh: 'B', kt: +d.fd, nguon: 'fix dưới hệ 93' }); if (d.fh_vt) o.push({ k: 'fh', canh: d.fh_vt === 'T' ? 'L' : 'R', kt: +d.fh_rd || 0, nguon: 'fix hông hệ 93 (khối F9H)' }); return o; }
    return []; }
  function gkHtml(d) { const T = window.ADPThemCanh; if (!T || !d || d.loai === 'MD65') return ''; if (GK.id !== d.id) { GK.id = d.id; GK.sua = false; GK.nhap = null; }
    const m = gkMode(d), he = String(d.he || P.he || ''), ds = gkDs(d), n = GK.nhap || {}, op = (o, v) => Object.entries(o).map(([k, t]) => '<option value="' + k + '"' + (String(v) === k ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
    const khongHT = !m ? '<div class="msg w" style="margin:6px 0">Hệ ' + esc(he) + (d.loai === 'SL5' ? ' cửa sổ lùa' : '') + ': chưa có quy tắc vách cố định để ghép (bộ ghép hệ 55 nhận ô fix, cửa sổ quay / hất, cửa đi quay; 120 / 63 / mặt dựng cần số trừ NCC). Chưa ghép được.</div>' : '';
    const ghiChu = m === '55' ? (d.loai === 'LUOI' ? 'Bộ ghép: thêm 1 cột / hàng ô fix ở cạnh chọn (thanh nối theo ô bên dưới). Sửa tiếp ở bảng lưới.' : 'Chuyển bộ thành BỘ GHÉP (khối cửa hiện tại + ô fix + thanh nối) – như mẫu "Cửa đi 1 cánh + vách fix bên". Lùi lại được.') : m === '93' ? 'Ghi vào ô fix trên / fix dưới / fix hông (mục 4) – quy tắc file anh Hậu; fix hông chỉ 1 bên.' : m === '93FT' ? 'Hệ ' + esc(he) + ' chưa có quy tắc vách cố định – khung ghép TẠM theo fix hông / fix trên / fix dưới hệ 93, đánh VÀNG chờ duyệt.' : '';
    const rows = ds.map(x => '<tr><td>' + esc(T.CANH[x.canh] || x.canh) + '</td><td class="n">' + fmt(x.kt, 0) + '</td><td class="mut" style="margin:0">' + esc(x.nguon) + '</td><td>' + (!GK.sua ? '<button class="btn sm dan" data-gk-bo="' + esc(x.k || x.i) + '">✕ Bỏ</button>' : '') + '</td></tr>').join('');
    const dongSua = GK.sua ? '<div class="gk-sua bar" style="background:#E8F1FF;padding:6px;border-radius:6px;align-items:end;gap:8px;margin-top:6px"><label class="tb-o"><span>Cạnh (nhìn từ ngoài)</span><select data-gk-f="canh">' + op(T.CANH, n.canh || 'L') + '</select></label>'
      + '<label class="tb-o"><span>' + ((n.canh || 'L') === 'L' || (n.canh || 'L') === 'R' ? 'Rộng ô ghép (mm)' : 'Cao ô ghép (mm)') + '</span><input data-gk-f="kt" type="number" min="100" step="1" value="' + esc(n.kt || 600) + '" style="width:90px"></label>'
      + (m === '55' ? '<label class="tb-o"><span>Thanh nối</span><input data-gk-f="noi" value="' + esc(n.noi || 'C3300') + '" style="width:90px"></label>' : '')
      + '<button class="btn sm pri" data-gk-ok="1">✔ Xong</button> <button class="btn sm" data-gk-huy="1">Hủy</button><span class="mut" style="margin:0">Ô ghép cộng thêm vào bộ – bộ cửa hiện tại giữ nguyên kích thước</span></div>' : '';
    return '<div class="card gk-card" style="margin-top:12px"><h2>Ghép khung vào cạnh ' + (ds.length ? '<span style="background:#D6EAE6;color:#0B5A51;border-radius:10px;padding:1px 8px;font-size:12px">Đã sửa · ' + ds.length + ' ô ghép</span>' : '') + ' <span class="mut" style="font-weight:400;font-size:12px">như OPERA Copy structure + Frame filler</span></h2>'
      + khongHT + (m ? '<div class="mut" style="margin:0 0 6px">' + ghiChu + '</div>' : '')
      + (rows ? '<div class="tw"><table data-loc="khong"><thead><tr><th>Cạnh</th><th class="n">Kích thước (mm)</th><th>Quy tắc</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '')
      + dongSua + (m && !GK.sua ? '<div class="bar" style="margin-top:8px"><button class="btn" data-gk-them="1">＋ Ghép khung vào cạnh</button></div>' : '') + '</div>'; }
  function gkLuoi(d, canh, kt, noi) { const T = window.ADPThemCanh, BO = ['id', 'ky_hieu', 'sl', 'w', 'h', 'he', 'doday', 'kinh', 'pk', 'ghi_chu', 'luoi', 'hang_nhom', 'them_canh', 'ghep_khung', 'cao_tay', 'doi_ma', 'doi_goc', 'doi_dai', 'doi_sl', 'doi_ct', 'doi_ten', 'doi_ok', 'ma_mau', 'dac_diem', 'ma_sua'];
    if (d.loai !== 'LUOI') { const b = {}; Object.keys(d).forEach(k => { if (!BO.includes(k)) b[k] = d[k]; }); b.loai = d.loai; Object.keys(b).forEach(k => { if (k !== 'loai') delete d[k]; });
      d.luoi = { cols: [{ w: '' }], rows: [{ h: '' }], jc: [], jr: [], cells: [['C1']], blocks: { C1: b } }; d.loai = 'LUOI'; }
    const L = d.luoi; let i = 1; while (L.blocks['F' + i]) i++; const id = 'F' + i; L.blocks[id] = { loai: 'F' }; L.jc = L.jc || []; L.jr = L.jr || [];
    if (canh === 'L' || canh === 'R') { const daiTrai = (canh === 'L') === T.laDQ(d); if (daiTrai) { L.cols.unshift({ w: String(kt) }); L.jc.unshift(noi); L.cells.forEach(r => r.unshift(id)); } else { L.cols.push({ w: String(kt) }); L.jc.push(noi); L.cells.forEach(r => r.push(id)); } d.w = (+d.w || 0) + kt; }
    else { const hang = L.cells[0].map(() => id); if (canh === 'T') { L.rows.unshift({ h: String(kt) }); L.jr.unshift(noi); L.cells.unshift(hang); } else { L.rows.push({ h: String(kt) }); L.jr.push(noi); L.cells.push(hang); } d.h = (+d.h || 0) + kt; } }
  function gkGhi() { const d = P.doors.find(x => x.id === sel); if (!d || !GK.sua) return; const g = {}; document.querySelectorAll('.gk-sua [data-gk-f]').forEach(el => { g[el.dataset.gkF] = el.value; });
    const canh = g.canh || 'L', kt = Math.round(+g.kt || 0), m = gkMode(d), noi = String(g.noi || 'C3300').trim().toUpperCase().replace(/^SHAL\s*/, '') || 'C3300', T = window.ADPThemCanh; if (!(kt >= 100)) { toast('Kích thước ô ghép ≥ 100 mm'); return; }
    if (m === '55' && canh === 'B' && (d.loai === 'DQ' || T.laDQ(d))) { toast('Cửa đi phải chạm nền – không ghép ô fix bên dưới (quy tắc bộ ghép)'); return; }
    if (m === '93' && (canh === 'L' || canh === 'R') && d.fh_vt) { toast('Hệ 93: fix hông chỉ 1 bên (quy tắc file anh Hậu) – bỏ fix hông cũ trước'); return; }
    const W0 = d.w, H0 = d.h; ghiLui(d);
    if (m === '55') gkLuoi(d, canh, kt, noi);
    else if (m === '93') { if (canh === 'T') d.ft = kt; else if (canh === 'B') d.fd = kt; else { d.fh_vt = canh === 'L' ? 'T' : 'P'; d.fh_rd = kt; } }
    else if (m === '93FT') d.ghep_khung = (d.ghep_khung || []).filter(x => x.canh !== canh).concat([{ canh, kt }]);
    GK.sua = false; GK.nhap = null; recalc(); renderBoCua();
    toast('Đã ghép ô ' + kt + ' mm cạnh ' + T.CANH[canh] + ' (' + d.ky_hieu + ')' + (m === '55' ? ' · bộ ghép W × H ' + W0 + ' × ' + H0 + ' → ' + d.w + ' × ' + d.h + ' · thanh nối ' + noi : m === '93FT' ? ' · VÀNG: tạm theo quy tắc fix hệ 93' : '') + ' · BOM, list cắt cập nhật'); }
  function gkClick(e) { const d = P.doors.find(x => x.id === sel); if (!d) return false;
    if (e.target.closest('[data-gk-them]')) { GK.id = d.id; GK.sua = true; GK.nhap = { canh: 'L', kt: 600, noi: 'C3300' }; renderBoCua(); return true; }
    if (e.target.closest('[data-gk-huy]')) { GK.sua = false; GK.nhap = null; renderBoCua(); return true; }
    if (e.target.closest('[data-gk-ok]')) { gkGhi(); return true; }
    const bb = e.target.closest('[data-gk-bo]'); if (bb) { const k = bb.dataset.gkBo, m = gkMode(d); hoi('Bỏ ô ghép này khỏi bộ ' + (d.ky_hieu || '') + '? BOM, list cắt cập nhật. Lùi lại được.', 'Bỏ ô ghép').then(ok => { if (!ok) return; ghiLui(d);
      if (m === '93') { if (k === 'ft') delete d.ft; else if (k === 'fd') delete d.fd; else { delete d.fh_vt; delete d.fh_rd; delete d.fh_rt; } } else if (m === '93FT') { d.ghep_khung = (d.ghep_khung || []).filter((_, j) => String(j) !== String(k)); if (!d.ghep_khung.length) delete d.ghep_khung; }
      recalc(); renderBoCua(); toast('Đã bỏ ô ghép (' + d.ky_hieu + ')'); }); return true; }
    return false; }
  function formDoor(d, r0) { return formDoor0(d, r0) + tcHtml(d) + gkHtml(d); }
  function formDoor0(d, r0) {   /* r0: kết quả tính sẵn (xem thử bộ không nằm trong dự án – ADPApp.formXem) */
    const L = E.LOAI[d.loai];
    const inp = (k, l, t, ex) => `<div><label>${l}</label><input data-d="${k}" type="${t || 'text'}" value="${esc(d[k])}" ${ex || ''}></div>`;
    const sel_ = (k, l, opts) => `<div><label>${l}</label><select data-d="${k}">${opts.map(o => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return `<option value="${esc(v)}" ${String(d[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select></div>`;
    const wh = (l) => `<div class="wh"><label>${l}</label><div class="wh-o"><input data-d="w" type="number" value="${esc(d.w)}" aria-label="Rộng W" title="Rộng W"><span>×</span><input data-d="h" type="number" value="${esc(d.h)}" aria-label="Cao H" title="Cao H"></div></div>`;
    const r = r0 || TONG.cua.find(x => x.door.id === d.id).r;
    if (d.loai === 'LUOI') return formLuoi(d, r, inp, sel_, wh);
    if (d.loai === 'MD65') return formMD65(d, r, inp, sel_, wh);
    if (d.loai === 'L93') return ['93T', '93F'].includes(String(d.he)) ? form93TF(d, r, inp, sel_, wh) : String(d.he) === '63' ? form63(d, r, inp, sel_, wh) : String(d.he) === '120' ? form120(d, r, inp, sel_, wh) : formL93(d, r, inp, sel_, wh);
    const gy = E.goiY(d, D).map((x, i) => `<div class="msg ${x.muc === 'ok' ? 'ok' : x.muc === 'loi' ? 'e' : 'w'}" style="display:flex;gap:8px;align-items:center"><span style="flex:1">${esc(x.text)}</span>${x.fix && Object.keys(x.fix).length ? `<button class="btn sm" data-fix='${esc(JSON.stringify(x.fix))}'>Áp dụng</button>` : ''}</div>`).join('');
    const oc = r.o_con && r.o_con.length ? `<h2 style="margin-top:10px">Ô con trong cánh (lọt lòng, mm)</h2><div class="tw" style="max-height:180px"><table><thead><tr><th>Vị trí</th><th>Loại</th><th class="n">Rộng</th><th class="n">Cao</th><th>Vật liệu</th></tr></thead><tbody>${r.o_con.map(o => `<tr><td>${esc(o.vt)}</td><td>${o.tp === 'CL' ? 'Louver' : 'Ô'}</td><td class="n">${fmt(o.w, 1)}</td><td class="n">${fmt(o.h, 1)}</td><td>${esc(o.vd)}</td></tr>`).join('')}</tbody></table></div>` : '';
    const msgs = gy + oc + r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    return `<div class="card"><h2>${esc(tenLoai(d))} — ${esc(d.ky_hieu)}</h2>${prevMa(d, r)}${cumHtml(d, r)}
      <div class="grid g3" style="margin-top:12px">
        <div class="fd-nhom">1 · Thông tin bộ</div>
        ${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh('Rộng W × Cao H khung (mm)')}${maMauHtml(d, inp)}
        <div class="fd-nhom">2 · Hệ nhôm · phụ kiện</div>
        ${sel_('he', 'Hệ nhôm', heOpts())}${sel_('doday', 'Độ dày nhôm', ['1.2', '1.4', '1.6', '1.8', '2'])}${sel_('pk', 'Hãng phụ kiện', ['KINLONG', 'DRAHO', 'CMECH'])}${he65Html(d, r, inp, sel_)}
        <div class="fd-nhom">3 · Kiểu mở</div>
        ${sel_('nc', 'Số cánh', L.nc)}
        ${d.loai === 'DQ' ? sel_('mo', 'Chiều mở', [['RA', 'Mở ra'], ['VAO', 'Mở vào']]) : ''}${d.loai === 'DQ' && +d.nc > 1 ? `<div><label>Rộng từng cánh (ngang cánh trên, trái → phải)</label><input data-d="rc" value="${esc(d.rc || '')}" placeholder="trống = chia đều · vd 734;733;693;693"></div>` : ''}${d.loai === 'DQ' && +d.nc === 1 ? sel_('bl', 'Bản lề (nhìn từ ngoài, như hình)', [['T', 'Bản lề trái'], ['P', 'Bản lề phải']]) : ''}${(d.loai === 'DQ' || (d.loai === 'LUOI' && d.luoi && Object.values(d.luoi.blocks || {}).some(b => b && b.loai === 'DQ'))) ? sel_('op_chan', 'Ốp chân cửa đi', [['C3329', 'C3329 – ốp chân có chổi (chuẩn NCC)'], ['C3295', 'C3295 – nẹp kính làm ốp (như OPERA)']]) : ''}
        ${d.loai === 'SQ' ? sel_('sh', 'Kiểu mở', [['0', 'Mở quay'], ['1', 'Mở hất']]) : ''}${d.loai === 'SL5' ? '<div></div><div></div>' : '<div></div>'}
        ${d.loai === 'DQ' ? `<div style="grid-column:span 3" class="mut"><b>Chia ô trong cánh (đố ngang chính C3203, kính / pano / louver / tấm)</b> — để trống nếu cánh không chia.</div>
        ${inp('yd', 'Cao độ tim đố ngang từ nền (mm)', 'number', 'placeholder="vd 900"')}
        ${sel_('vd_loai', 'Vật liệu ô dưới cánh', [['', 'Kính'], ['PANO', 'Pano nhôm M5520'], ['LOUVER', 'Louver'], ['TAM', 'Tấm nhôm']])}
        ${d.vd_loai === 'PANO' ? sel_('vd_tham', 'Hướng lá pano', [['N', 'N - lá ngang'], ['D', 'D - lá đứng']]) : d.vd_loai ? inp('vd_tham', d.vd_loai === 'LOUVER' ? 'Bước lá (mm)' : 'Độ dày tấm (mm)', 'number') : '<div></div>'}
        ${inp('c1', 'Chia cột - ô trên (=n hoặc a;b)')}${inp('r1', 'Chia ô đứng - ô trên')}<div></div>
        ${inp('c2', 'Chia cột - ô dưới / cả cánh')}${inp('r2', 'Chia ô đứng - ô dưới / cả cánh')}<div></div>` : ''}
        <div class="fd-nhom">4 · Kính · ghi chú</div>
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div>
      </div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }

  /* FORM BỘ HỆ 93 LÙA (js/he93.js – port macro L93_TS của anh Hậu, đối chiếu 0 lệch 28 tổ hợp 21/12/2026). Nhãn chọn = đúng chữ ô chọn sheet BO CUC NHANH. */
  /* FORM BỘ HỆ 120 LUXURY ADM12 (macro L12_*: cửa đi lùa, CMECH, bộ PK 33–44, kiểu móc TH1–TH4, cánh nhỏ / cánh lớn fix) – nhãn = chữ ô chọn file anh Hậu */
  /* FORM HỆ 63 CỬA ĐI XẾP TRƯỢT XF63 (macro X63_*, 0 lệch 12 tổ hợp 21/12/2026): số cánh 2–5, kiểu xếp nhìn từ ngoài, hướng mở (ghi chú), PK KINLONG / DRAHO */
  /* FORM HỆ 93T LÙA TREO 1 CÁNH + 93F LÙA CÓ 2 CÁNH BIÊN CỐ ĐỊNH (macro T93_* / F93_*, 0 lệch 6 + 8 tổ hợp 21/12/2026) */
  /* FORM MẶT DỰNG 65 LỘ ĐỐ / DẤU ĐỐ (macro MD_GK65 anh Hậu, js/md65.js; anh "Làm mặt dựng 65" 21/12/2026) – nhìn từ NGOÀI, ô đánh số trái → phải, dưới lên */
  function formMD65(d, r, inp, sel_, wh) {
    const M = window.ADPMD65, DM = M ? M.dmuc() : { dung: [], ngang: [], mac: {} }, p = M ? M.thongSo(d).p : {}, D_ = d.kieu === 'D';
    const msgs = r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    const opDo = (ds, mac) => [['', D_ ? '— chọn mã —' : 'Theo DM mặc định (' + (mac || '?') + ')']].concat(ds.map(x => [x.ma, x.ma + ' · ' + x.he + ' · mặt ' + x.b + (x.tt && !/chốt/i.test(x.tt) ? ' · ' + x.tt : ' · đã chốt')]));
    const chiaLL = (ds) => (ds || []).map(v => fmt(v, 1)).join(' · ');
    const tom = p.OKV ? `<div style="grid-column:span 3" class="mut">${p.NC} cột · lọt lòng cột ${chiaLL(p.CL)} mm${(p.RL || []).map((rl, j) => p.NG > 1 || j === 0 ? '<br>' + (p.NG > 1 ? 'cột ' + (j + 1) + ': ' : 'ô đứng: ') + chiaLL(rl) + ' mm' : '').join('')} · ${p.NO} ô${p.NW ? ', ' + p.NW + ' cửa sổ hất' : ''}</div>` : '';
    return `<div class="card"><h2>${esc(tenLoai(d))} — ${esc(d.ky_hieu)}</h2><div class="prev">${M ? M.ve(d) : ''}</div>
      <div class="grid g3" style="margin-top:12px">
        <div class="fd-nhom">1 · Thông tin bộ</div>
        ${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh('W × H khung nhôm (mm, mép ngoài đố biên)')}${maMauHtml(d, inp)}
        <div class="fd-nhom">2 · Hệ mặt dựng · đố</div>
        ${sel_('kieu', 'Kiểu mặt dựng', [['L', 'Lộ đố (đế nẹp + nắp ốp)'], ['D', 'Dấu đố (keo kết cấu 795, không nẹp)']])}${sel_('mdd', 'Mã đố đứng', opDo(DM.dung, DM.mac.dung))}${sel_('mdn', 'Mã đố ngang', opDo(DM.ngang, DM.mac.ngang))}
        ${D_ ? '' : `<div style="grid-column:span 3" class="mut">Đế nẹp ${esc(DM.mac.de || '?')} · nắp ốp ${esc(DM.mac.op || '?')} (DM MẶT DỰNG) · lõi nối / bọ theo cột LÕI NỐI của đố đứng</div>`}
        <div class="fd-nhom">3 · Chia ô (nhìn từ ngoài)</div>
        ${inp('cs', 'Chia cột: =n chia đều · a;b;… tim đố từ trái')}${inp('rs', 'Chia ô đứng: =n · a;b từ dưới lên · mỗi cột cách |')}${inp('hat', 'Ô cửa sổ hất (số ô, vd 3,4)')}
        ${tom}
        <div class="fd-nhom">4 · Liên kết · lõi thép</div>
        ${sel_('lt', 'Lõi thép đố giữa', [['0', 'Không lồng lõi thép'], ['H', 'Thép hộp 50x100x2 mạ kẽm'], ['I', 'Thép I 55x112 dày 5-7 mạ kẽm']])}${inp('an', 'Âm nền đố đứng (mm, trống = 40)', 'number', 'min="0"')}${inp('z', 'Cao độ nối đố đứng (mm từ đáy, trống = chạy suốt)', 'number', 'min="0"')}
        ${sel_('dt', 'Đỉnh đố đứng bắt vào', [['B', 'Bê tông (nở thép M10x120)'], ['K', 'Khung thép (8 vít M5x25 / bản mã)']])}${sel_('pk', 'Hãng phụ kiện (cửa sổ hất: DRAHO)', ['DRAHO', 'KINLONG', 'CMECH'])}${sel_('doday', 'Độ dày nhôm', ['1.4', '1.8', '2', '2.5', '3'])}
        <div class="fd-nhom">5 · Kính · ghi chú</div>
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div>
      </div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }
  function form93TF(d, r, inp, sel_, wh) {
    const T = String(d.he) === '93T', p = (window.ADPHe93 && ADPHe93.thongSo(d).p) || {}, msgs = r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    const KH = [['', 'Không khoá'], ['TG', 'Khoá tay gạt đa điểm'], ['CA', 'Khoá âm (chốt âm)'], ['SO', 'Khoá sò'], ['P', 'Khoá P đa điểm'], ['DL', 'Khoá D lớn (đa điểm)'], ['DN', 'Khoá D nhỏ (đơn điểm)']], LK = [['T', 'Tường (vít M10x100 + nở nhựa)'], ['S', 'Thép hộp (vít M5x50 BT-C-T)']];
    const tron = (nc, i) => nc === 4 ? (i === 1 || i === 3 ? 'trơn trái' : 'trơn phải') : ({ 1: 'trơn trái', 4: 'trơn trái', 3: 'trơn phải', 6: 'trơn phải' }[i] || '');
    const nc = +d.nc === 6 ? 6 : 4;
    const rieng = T ? `<div class="fd-nhom">2 · Lùa treo 1 cánh XF93 – W = thông thuỷ ô, H = từ mặt bắt ray (đáy thép hộp / dầm) xuống sàn</div>
        ${sel_('pk', 'Hãng phụ kiện', ['KINLONG', 'DRAHO', 'CMECH'])}${sel_('doday', 'Độ dày nhôm', ['1.2', '1.4', '1.8', '2'])}<div></div>
        ${sel_('dt', 'Đứng cánh', [['62', 'D1546 (mặt 62)'], ['85', 'D9009SD (mặt 85)']])}${sel_('nd', 'Ngang dưới cánh', [['61', 'D1545 (góc vuông)'], ['62', 'D1546 (góc 45°)'], ['85', 'D9009SD (góc 45°)']])}${sel_('kh', 'Khoá (1 bộ / cửa)', KH.slice(2).filter(x => x[0] !== 'SO'))}
        ${sel_('lr', 'Ray treo liên kết vào', LK)}${sel_('lh', 'Thanh D1548 liên kết vào', LK)}${sel_('tk', 'Tay khoá P / D', [['P', 'Tay khoá phải'], ['T', 'Tay khoá trái']])}
        ${p.CW ? `<div style="grid-column:span 3" class="mut">Cánh ${fmt(p.CW, 1)} × ${fmt(p.CH, 1)} mm (rộng = W + bản đứng − 12, cao = H − 56) · ray = 2 × rộng cánh</div>` : ''}
        <div style="grid-column:span 3" class="msg w">⚠ VÀNG: ray treo <b>NS-T145</b> là mã Nam Sung (máng treo, T2,4, 0,672 kg/m) – không có trong catalogue Việt Pháp, chờ anh xác nhận NCC / mã thay.</div>`
      : `<div class="fd-nhom">2 · Lùa có 2 cánh biên cố định XF93 · phụ kiện Draho · khoá lắp trên thanh trơn (nhìn từ ngoài, cánh 1 bên trái)</div>
        <div><label>Hãng phụ kiện</label><input value="DRAHO" disabled></div>${sel_('doday', 'Độ dày nhôm', ['1.2', '1.4', '1.8', '2'])}${sel_('nc', 'Loại cửa', [[4, 'D1 – 4 cánh 2 ray (fix | lùa | lùa | fix)'], [6, 'D2 – 6 cánh 3 ray (fix | 4 lùa | fix)']])}
        ${sel_('nd', 'Ngang dưới cánh', [['61', 'D1545 (cao 61,5)'], ['71', 'D1555 (cao 71,5)']])}${nc === 6 ? sel_('lr', 'Ray dưới 3 ray D3212', [['40', 'Tiêu chuẩn (cao cánh H − 45 − 40 + 20)'], ['28', 'Radisson Phú Quốc (H − 45 − 28 + 20)']]) : '<div></div>'}<div></div>
        ${[1, 2, 3, 4, 5, 6].slice(0, nc).map(i => tron(nc, i) ? sel_('k' + i, 'Khoá cánh ' + i + (i === 1 || i === nc ? ' (fix)' : '') + ' · ' + tron(nc, i), KH) : `<div><label>Khoá cánh ${i}</label><input value="2 đứng móc – không lắp khoá" disabled></div>`).join('')}
        ${p.HC ? `<div style="grid-column:span 3" class="mut">Cao cánh ${fmt(p.HC, 1)} mm</div>` : ''}
        <div style="grid-column:span 3" class="msg w">⚠ VÀNG: <b>D2416</b> (đứng giữa gia cường) không có trong catalogue Việt Pháp – chỉ thấy D-2416 của Tung Yang; chờ anh chọn mã thay.</div>`;
    return `<div class="card"><h2>${esc(tenLoai(d))} — ${esc(d.ky_hieu)}</h2>${prevMa(d, r)}
      <div class="grid g3" style="margin-top:12px">
        <div class="fd-nhom">1 · Thông tin bộ</div>
        ${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh(T ? 'W thông thuỷ ô × H mặt bắt ray → sàn (mm)' : 'Rộng W × Cao H khung bao (mm)')}${maMauHtml(d, inp)}
        ${rieng}
        <div class="fd-nhom">3 · Kính · ghi chú</div>
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div>
      </div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }  function form63(d, r, inp, sel_, wh) {
    const XP = [['', 'Mặc định theo mẫu (2→2 trái · 3→3 trái · 4→3 trái + 1 phải · 5→5 trái)']].concat([[2, 0], [0, 2], [3, 0], [0, 3], [2, 1], [1, 2], [3, 1], [1, 3], [2, 2], [4, 0], [0, 4], [5, 0], [0, 5], [4, 1], [1, 4], [3, 2], [2, 3]].filter(x => !(+d.nc) || x[0] + x[1] === +d.nc).map(([a, b]) => [a + '-' + b, 'Xếp ' + (a && b ? a + ' trái + ' + b + ' phải' : a ? a + ' trái' : b + ' phải')]));
    const p = (window.ADPHe93 && ADPHe93.thongSo(d).p) || {}, msgs = r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    return `<div class="card"><h2>${esc(tenLoai(d))} — ${esc(d.ky_hieu)}</h2>${prevMa(d, r)}
      <div class="grid g3" style="margin-top:12px">
        <div class="fd-nhom">1 · Thông tin bộ</div>
        ${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh('Rộng W × Cao H khung nhôm (mm)')}${maMauHtml(d, inp)}
        <div class="fd-nhom">2 · Hệ 63 xếp trượt XF63 (catalogue Việt Pháp SHAL 2023 tr.124) · ray nổi XF607 · khoá đơn điểm</div>
        <div><label>Hệ nhôm</label><input value="Hệ 63 – XF63 xếp trượt" disabled></div>${sel_('pk', 'Hãng phụ kiện', ['KINLONG', 'DRAHO'])}<div><label>Độ dày nhôm</label><input value="1 bản profile XF63 (không chọn)" disabled></div>
        <div class="fd-nhom">3 · Cửa đi xếp trượt (nhìn từ ngoài vào)</div>
        ${sel_('nc', 'Số cánh', [2, 3, 4, 5])}${sel_('xep', 'Kiểu xếp', XP)}${sel_('mo', 'Hướng mở (chỉ ghi chú)', [['RA', 'Mở ra'], ['VAO', 'Mở vào']])}
        ${p.CW ? `<div style="grid-column:span 3" class="mut">Cánh ${fmt(p.CW, 1)} × ${fmt(p.CH, 1)} mm · nặng ≈ ${fmt(p.KG, 1)} kg/cánh · ${esc(p.XEP || '')} · khuyến cáo Kinlong: cao ≤ 2400, rộng ≤ 800, ≤ 60 kg</div>` : ''}
        <div class="fd-nhom">4 · Kính · ghi chú</div>
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div>
      </div>
      <div class="mut" style="margin-top:8px">Gioăng RON: 3 dòng X63_R1 · R2 · R3 tính cộng dồn – anh chốt giữ cả 3 (21/12/2026).</div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }  function form120(d, r, inp, sel_, wh) {
    const N = (window.ADPHe93 || {}).NHAN || {}, o = k => Object.entries(N[k] || {}), b = (r && r.bien) || {};
    const msgs = r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    return `<div class="card"><h2>${esc(tenLoai(d))} — ${esc(d.ky_hieu)}</h2>${prevMa(d, r)}
      <div class="grid g3" style="margin-top:12px">
        <div class="fd-nhom">1 · Thông tin bộ</div>
        ${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh('Rộng W × Cao H khung nhôm (mm)')}${maMauHtml(d, inp)}
        <div class="fd-nhom">2 · Hệ 120 LUXURY ADM12 (khung sâu 115) · phụ kiện CMECH (CLASS A hệ 115)</div>
        <div><label>Hệ nhôm</label><input value="Hệ 120 – LUXURY ADM12xxx" disabled></div><div><label>Hãng phụ kiện</label><input value="CMECH" disabled></div><div><label>Độ dày nhôm</label><input value="theo thư viện Adamas (không chọn)" disabled></div>
        <div class="fd-nhom">3 · Cửa đi lùa (nhìn từ ngoài vào)</div>
        ${sel_('nc', 'Số cánh', [2, 3, 4])}${sel_('bo', 'Bộ phụ kiện CMECH', o('bo120'))}${sel_('moc', 'Kiểu vị trí 2 cánh móc', o('moc120'))}
        ${+d.nc === 2 ? inp('ls_nho', 'Cánh nhỏ Ls (mm, trống = 2 cánh bằng)', 'number', 'min="0"') + sel_('ls_vt', 'Vị trí cánh nhỏ (nhìn ngoài)', [['P', 'Phải'], ['T', 'Trái']]) + sel_('canh_fix', 'Cánh lớn', [['', 'Cánh lùa'], ['1', 'Cánh fix (không bánh xe, khoá, tay nắm) – bộ 33 / 39']]) : ''}
        ${b.BO ? `<div style="grid-column:span 3" class="mut">Bộ PK đang dùng: <b>${esc(b.BO)}</b> · móc TH${esc(b.MOC)} · nẹp kính <b>ADM${esc(b.NEP)}</b> (theo dày kính: đơn 8–12 → 6515 · hộp 19–24 → 6516 · 25–32 → 6517)${b.LE === '1' ? ' · cánh lớn ' + fmt(b.L1, 1) + ' / cánh nhỏ ' + fmt(b.L2, 1) : ''}</div>` : ''}
        <div class="fd-nhom">4 · Kính · ghi chú</div>
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div>
      </div>
      <div class="msg w" style="margin-top:8px">⚠ Đối chiếu macro Excel hệ 120 (21/12/2026): nhôm, kính, vật tư khớp 16 / 16 tổ hợp, RIÊNG nẹp kính ADM6515/6516/6517: web có, macro Excel không ra (điều kiện NEP= đọc biến chung, macro chỉ gán vào khối) – chờ anh Hậu sửa macro / anh xác nhận.</div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }  function formL93(d, r, inp, sel_, wh) {
    const N = (window.ADPHe93 || {}).NHAN || {}, o = k => Object.entries(N[k] || {}).map(([v, t]) => [v, t]);
    const di = d.cua === 'DI', cm = String(d.pk || '').toUpperCase() === 'CMECH', b = (r && r.bien) || {};
    const tt = b.HL ? `<div style="grid-column:span 3" class="mut">Cao phần lùa = ${fmt(d.h)} − ${fmt(+d.ft || 0)} − ${fmt(+d.fd || 0)} = <b>${fmt(b.HL)}</b> mm · khoá: ${esc((N.kh || {})[b.KH] || b.KH || '')} · đố cánh móc ${esc(b.DM9 || '')} / trơn ${esc(b.DT9 || '')} · PK theo số cánh: khoá ${b.NK} · tay gạt ${b.NTG} · chốt âm ${b.NCA} · chống đập ${b.NCD} · chống nhấc ${b.NCN}</div>` : '';
    const msgs = r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    return `<div class="card"><h2>${esc(tenLoai(d))} — ${esc(d.ky_hieu)}</h2>${prevMa(d, r)}
      <div class="grid g3" style="margin-top:12px">
        <div class="fd-nhom">1 · Thông tin bộ</div>
        ${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh('Rộng W × Cao H khung nhôm (mm)')}${maMauHtml(d, inp)}
        <div class="fd-nhom">2 · Hệ 93 Việt Pháp SHAL XF93 · phụ kiện</div>
        <div><label>Hệ nhôm</label><input value="Hệ 93 – XF93 Việt Pháp SHAL" disabled></div>${sel_('doday', 'Độ dày nhôm', ['1.2', '1.4', '1.8', '2'])}${sel_('pk', 'Hãng phụ kiện', ['KINLONG', 'DRAHO', 'CMECH'])}
        <div class="fd-nhom">3 · Kiểu lùa (nhìn từ ngoài vào)</div>
        ${sel_('cua', 'Loại cửa', o('cua'))}${sel_('nc', 'Số cánh', [2, 3, 4])}${sel_('ray', 'Ray', o('ray'))}
        ${inp('ft', 'Cao fix trên (mm, trống = không)', 'number', 'min="0" placeholder="0"')}${inp('fd', 'Cao fix dưới (mm, trống = không)', 'number', 'min="0" placeholder="0"')}${sel_('ct', 'Cánh trong (nhìn từ ngoài)', o('ct'))}
        ${sel_('kh', 'Kiểu khoá', o('kh'))}${di ? sel_('dc', 'Đố cánh cửa đi (móc + trơn)', o('dc')) : '<div></div>'}${di && cm ? sel_('bx', 'Bánh xe (CMECH)', o('bx')) : '<div></div>'}
        ${di && cm ? sel_('mcd', 'Tay Metro cố định (CMECH)', o('mcd')) + '<div></div><div></div>' : ''}
        ${tt}
        <div class="fd-nhom">4 · Chia đố fix · vòm · fix hông (như ô I6:J7, H13, I11:J12 của file anh Hậu)</div>
        <div style="grid-column:span 3" class="mut">Chia theo TIM đố: <code>a;b</code> (cột từ trái, ô từ dưới lên, tính từ mép ngoài khung, ô cuối tự tính) · <code>=n</code> chia đều · <code>KHONG</code> = không chia đố · trống cả 2 ô = mặc định theo số cánh. Vòm: nhập cao vòm f → fix trên thành vòm (cao fix trên = chân vòm + f); ô chia đứng fix trên ghi <code>Tia@3</code> (đố tia) hoặc <code>a;b</code> (đố đứng).</div>
        ${inp('ftc_d', 'Fix trên – chia đứng / Tia@n (vòm)', 'text', 'placeholder="vd 800;1000 · =3 · KHONG · Tia@3"')}${inp('ftc_n', 'Fix trên – chia ngang', 'text', 'placeholder="vd 250 · =2"')}${inp('vom_f', 'Cao vòm f (mm, trống = không vòm)', 'number', 'min="0"')}
        ${inp('fdc_d', 'Fix dưới – chia đứng', 'text', 'placeholder="vd =2 · KHONG"')}${inp('fdc_n', 'Fix dưới – chia ngang', 'text', 'placeholder="vd =2"')}${+d.vom_f > 0 ? sel_('vom_dc', 'Đố dây cung (vòm)', [['', 'Không dây cung'], ['1', 'Có dây cung']]) : '<div></div>'}
        ${sel_('fh_vt', 'Fix hông (nhìn từ ngoài)', [['', 'Không'], ['T', 'Trái'], ['P', 'Phải']])}${d.fh_vt ? inp('fh_rd', 'Fix hông – rộng dưới (mm)', 'number', 'min="0"') + inp('fh_rt', 'Fix hông – rộng trên (trống = dưới)', 'number', 'min="0"') : '<div></div><div></div>'}
        <div class="fd-nhom">5 · Kính · ghi chú</div>
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div>
      </div>
      <div class="mut" style="margin-top:8px">Hình mặt đứng: vòm và fix hông hình thang đang vẽ khung chữ nhật bao (BOM tính đúng hình thật). Quy tắc: <code>data/he93-data.js</code> (QUY TẮC file anh Hậu 21/12/2026).</div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }

  const JOINTS = ['C3300', 'C3740B', 'C3740', 'C3310'];  // mặc định C3300 thanh nối khung theo NCC (anh chốt 19/12/2026)
  function drawLuoi(d, r) {
    if (window.ADPVe && r && r.luoi) return ADPVe.bo(d, r);
    const g = r.luoi; if (!g) return '<div class="mut" style="padding:20px">Sửa lỗi để xem hình lưới.</div>';
    const maxw = 320, maxh = 260, k = Math.min(maxw / g.W, maxh / g.H), m = 26, w = g.W * k, h = g.H * k;
    const Y = y2 => m + (g.H - y2) * k;
    let s = `<svg viewBox="0 0 ${w + m * 2} ${h + m * 2}" width="100%" style="max-height:300px" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI" font-size="11"><rect x="${m}" y="${m}" width="${w}" height="${h}" fill="none" stroke="#16202e" stroke-width="3"/>`;
    for (const j of g.noi) s += `<rect x="${m + j.x1 * k}" y="${Y(j.y2)}" width="${Math.max(2, (j.x2 - j.x1) * k)}" height="${Math.max(2, (j.y2 - j.y1) * k)}" fill="#9aa5b1"/>`;
    for (const e of g.els) {
      const x = m + e.X1 * k, y = Y(e.Y2), ww = (e.X2 - e.X1) * k, hh = (e.Y2 - e.Y1) * k, col = e.K === 'V' ? '#eaf7ff' : e.K === 'S' ? '#d8f0e0' : '#fde9c8';
      s += `<rect x="${x + 1}" y="${y + 1}" width="${ww - 2}" height="${hh - 2}" fill="${col}" stroke="#16202e" stroke-width="2"/><text x="${x + ww / 2}" y="${y + hh / 2}" text-anchor="middle" font-weight="700">${esc(e.lb)}</text><text x="${x + ww / 2}" y="${y + hh / 2 + 13}" text-anchor="middle" fill="#555">${Math.round(e.WE)}×${Math.round(e.HE)}</text>`;
    }
    return s + `<text x="${m + w / 2}" y="${m - 8}" text-anchor="middle">${esc(d.w)}</text></svg>`;
  }
  function formLuoi(d, r, inp, sel_, wh) {
    const g = d.luoi, nr = g.cells.length, nc = g.cells[0].length, G = (k, v, ex) => `<input data-g="${k}" value="${esc(v)}" ${ex || ''}>`;
    const J65 = String(d.he) === '65', JL = J65 ? ['ADM6513'] : JOINTS, J = (k, v) => `<select data-g="${k}">${JL.map(j => `<option ${v === j ? 'selected' : ''}>${j}</option>`).join('')}</select>`;
    let t = '<table class="gl"><thead><tr><th></th>';
    for (let c = 0; c < nc; c++) t += `<th>${G('cw:' + c, (g.cols[c] || {}).w, 'placeholder="auto" style="width:64px"')}</th>${c < nc - 1 ? '<th class="mut">nối</th>' : ''}`;
    t += '</tr></thead><tbody>';
    for (let i = 0; i < nr; i++) {
      t += `<tr><td>${G('rh:' + i, (g.rows[i] || {}).h, 'placeholder="auto" style="width:64px"')}</td>`;
      for (let c = 0; c < nc; c++) t += `<td>${G('cell:' + i + ':' + c, g.cells[i][c], 'style="width:64px;text-transform:uppercase"')}</td>${c < nc - 1 ? `<td>${J('jc:' + c, (g.jc || [])[c] || (J65 ? 'ADM6513' : 'C3300'))}</td>` : ''}`;
      t += '</tr>';
      if (i < nr - 1) t += `<tr><td class="mut">nối ↓</td><td colspan="${nc * 2 - 1}">${J('jr:' + i, (g.jr || [])[i] || (J65 ? 'ADM6513' : 'C3300'))}</td></tr>`;
    }
    t += '</tbody></table>';
    const labs = [...new Set(g.cells.flat().map(x => String(x || '').trim().toUpperCase()).filter(Boolean))];
    const B = (lb, k, v, ex) => `<input data-b="${esc(lb)}:${k}" value="${esc(v)}" ${ex || ''}>`;
    const BS = (lb, k, v, opts) => `<select data-b="${esc(lb)}:${k}">${opts.map(o => { const a = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a[0])}" ${String(v) === String(a[0]) ? 'selected' : ''}>${esc(a[1])}</option>`; }).join('')}</select>`;
    const leg = labs.map(lb => {
      const b = g.blocks[lb] || { loai: 'F' }, lo = b.loai || 'F';
      let x = `<td><b>${esc(lb)}</b></td><td>${BS(lb, 'loai', lo, [['F', 'Vách fix'], ['SQ', 'Cửa sổ quay / hất'], ['DQ', 'Cửa đi quay']])}</td>`;
      if (lo === 'F') x += `<td>${B(lb, 'cs', b.cs, 'placeholder="chia cột: =2 hoặc 600;500"')}</td><td>${B(lb, 'rs', b.rs, 'placeholder="chia ô đứng: =3 hoặc 800"')}</td>`;
      else if (lo === 'SQ') x += `<td>${BS(lb, 'nc', b.nc || 1, [1, 2, 3, 4])}</td><td>${BS(lb, 'sh', b.sh || '0', [['0', 'Mở quay'], ['1', 'Mở hất']])} ${BS(lb, 'mo', b.mo || 'RA', [['RA', 'Mở ra'], ['VAO', 'Mở vào']])}</td>`;
      else x += `<td>${BS(lb, 'nc', b.nc || 1, [1, 2, 4])}</td><td>${BS(lb, 'mo', b.mo || 'RA', [['RA', 'Mở ra'], ['VAO', 'Mở vào']])} ${B(lb, 'yd', b.yd, 'placeholder="tim đố ngang (mm)" style="width:130px"')}${+b.nc > 1 ? ' ' + B(lb, 'rc', b.rc, 'placeholder="rộng từng cánh: 734;733;693;693" title="Dài ngang cánh trên từng cánh, trái → phải, ngăn bằng ; – để trống = chia đều; bỏ trống 1 ô = phần còn lại" style="width:200px"') : ''}</td>`;
      return `<tr>${x}</tr>`;
    }).join('');
    const oc = r.o_con && r.o_con.length ? `<h2 style="margin-top:10px">Ô con trong cánh (lọt lòng, mm)</h2><div class="tw" style="max-height:160px"><table><tbody>${r.o_con.map(o => `<tr><td>${esc(o.vt)}</td><td class="n">${fmt(o.w, 1)} × ${fmt(o.h, 1)}</td><td>${esc(o.vd)}</td></tr>`).join('')}</tbody></table></div>` : '';
    const msgs = oc + r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') + r.canh_bao.map(m => `<div class="msg w">${esc(m)}</div>`).join('');
    return `<div class="card"><h2>Lưới nhiều ô — ${esc(d.ky_hieu)}</h2>${prevMa(d, r)}${cumHtml(d, r)}
      <div class="grid g3" style="margin-top:12px"><div class="fd-nhom">1 · Thông tin bộ</div>${inp('ky_hieu', 'Ký hiệu')}${inp('sl', 'Số lượng bộ', 'number', 'min="1"')}${wh('Rộng W × Cao H tổng (mm)')}${maMauHtml(d, inp)}
        <div class="fd-nhom">2 · Hệ nhôm · phụ kiện · kính</div>${sel_('he', 'Hệ nhôm', heOpts())}${sel_('doday', 'Độ dày nhôm', ['1.2', '1.4', '1.6', '1.8', '2'])}${sel_('pk', 'Hãng phụ kiện', ['KINLONG', 'DRAHO', 'CMECH'])}${he65Html(d, r, inp, sel_)}
        <div style="grid-column:span 3"><label>Loại kính</label><select data-d="kinh">${kinhDs().map(x => `<option ${d.kinh === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div></div>
      <div class="bar" style="margin-top:10px"><button class="btn" data-gop="+c">+ Cột</button><button class="btn" data-gop="-c">− Cột</button><button class="btn" data-gop="+r">+ Hàng</button><button class="btn" data-gop="-r">− Hàng</button>${nr > 1 ? '<button class="btn" data-gop="dao-r" title="Đảo thứ tự hàng trên ↔ dưới (vd fix dưới cửa sổ → fix trên cửa sổ); cao từng hàng, thanh nối, mặt cắt, tên gọi đi theo">⇅ Đảo trên ↔ dưới</button>' : ''}${nc > 1 ? '<button class="btn" data-gop="dao-c" title="Đảo thứ tự cột trái ↔ phải; rộng từng cột, thanh nối, mặt cắt, tên gọi đi theo">⇄ Đảo trái ↔ phải</button>' : ''}</div>
      <div class="mut" style="margin:6px 0">Hàng đầu = rộng từng cột, cột đầu = cao từng hàng (để trống = tự chia đều phần còn lại). Ô cùng ký hiệu liền nhau = 1 khối hình chữ nhật. Cửa đi và cửa sổ phải chạm nền.</div>
      <div class="tw">${t}</div>
      <div class="fd-nhom" style="margin-top:14px">3 · Chia ô (lưới) · khối</div><h2 style="margin-top:6px">Khối</h2><div class="tw"><table><tbody>${leg}</tbody></table></div>
      <div class="grid g3" style="margin-top:10px"><div style="grid-column:span 3"><label>Ghi chú</label><input data-d="ghi_chu" value="${esc(d.ghi_chu)}"></div></div>
      ${bangMa(d, r)}<div class="bar" style="margin-top:12px"><button class="btn" id="d-nhan">Nhân đôi</button><button class="btn dan" id="d-xoa">Xoá bộ cửa</button></div>${msgs}</div>`;
  }
  function luoiSua(d, e) {
    const g = d.luoi, t = e.target;
    if (t.dataset.g) {
      const [k, a, b] = t.dataset.g.split(':'), v = t.value;
      if (k === 'cw') g.cols[+a] = { w: v }; else if (k === 'rh') g.rows[+a] = { h: v };
      else if (k === 'jc') (g.jc = g.jc || [])[+a] = v; else if (k === 'jr') (g.jr = g.jr || [])[+a] = v;
      else if (k === 'cell') { g.cells[+a][+b] = v.toUpperCase(); for (const l of [...new Set(g.cells.flat())]) if (l && !g.blocks[l]) g.blocks[l] = { loai: 'F' }; }
      return true;
    }
    if (t.dataset.b) {
      const i = t.dataset.b.lastIndexOf(':'), lb = t.dataset.b.slice(0, i), k = t.dataset.b.slice(i + 1);
      (g.blocks[lb] = g.blocks[lb] || { loai: 'F' })[k] = ['nc'].includes(k) ? Number(t.value) : t.value;
      return true;
    }
    return false;
  }
  function luoiCoCau(d, op) {
    const g = d.luoi, jd = String(d.he) === '65' ? 'ADM6513' : 'C3300'; let n = 1;
    const nhan = () => { const all = new Set(g.cells.flat()); while (all.has('F' + n)) n++; return 'F' + n; };
    if (op === '+c') { g.cols.push({ w: '' }); g.jc.push(jd); g.cells.forEach(r => r.push(nhan())); }
    else if (op === '-c' && g.cells[0].length > 1) { g.cols.pop(); g.jc.pop(); g.cells.forEach(r => r.pop()); }
    else if (op === '+r') { g.rows.push({ h: '' }); g.jr.push(jd); g.cells.push(g.cells[0].map(() => nhan())); }
    else if (op === '-r' && g.cells.length > 1) { g.rows.pop(); g.jr.pop(); g.cells.pop(); }
    /* ĐẢO VỊ TRÍ LẮP (anh yêu cầu 21/12/2026: fix dưới cửa sổ ↔ fix trên cửa sổ): đảo hàng / cột, cao – rộng – thanh nối đi theo ô;
       mã mẫu, tên gọi, mặt cắt nút NCC (Đầu trên · Nối · Chân), BOM SX, list cắt tự tính lại theo vị trí mới */
    else if (op === 'dao-r' && g.cells.length > 1) { g.cells.reverse(); g.rows.reverse(); g.jr = (g.jr || []).slice(0, g.cells.length - 1).reverse(); }
    else if (op === 'dao-c' && g.cells[0].length > 1) { g.cells.forEach(r => r.reverse()); g.cols.reverse(); g.jc = (g.jc || []).slice(0, g.cells[0].length - 1).reverse(); }
    for (const l of new Set(g.cells.flat())) if (l && !g.blocks[l]) g.blocks[l] = { loai: 'F' };
  }
  function bindForm() {
    const f = $('#form'); if (!f) return;
    f.onchange = f.oninput = e => {
      if (e.target.dataset && e.target.dataset.gkF) { if (GK.nhap) { GK.nhap[e.target.dataset.gkF] = e.target.value; if (e.type === 'change' && e.target.dataset.gkF === 'canh') renderBoCua(); } return; }
      if (e.target.dataset && e.target.dataset.tcF) { if (TC.nhap) { TC.nhap[e.target.dataset.tcF] = e.target.value; if (e.type === 'change' && e.target.dataset.tcF === 'canh') renderBoCua(); } return; }   /* khối thêm thanh: gõ không tự ghi */
      const d0 = P.doors.find(x => x.id === sel);
      if (e.target.dataset.dm != null) { if (e.type !== 'change' || !d0) return; const id = e.target.dataset.dm, v = String(e.target.value || '').trim().toUpperCase().replace(/^SHAL\s*/, ''); d0.doi_ma = d0.doi_ma || {}; if (v) d0.doi_ma[id] = v; else delete d0.doi_ma[id]; if (!Object.keys(d0.doi_ma).length) delete d0.doi_ma; NMD.chon = id; recalc(); renderBoCua(); toast(v ? 'Đã đổi mã ' + id + ' → ' + v + ' (riêng ' + d0.ky_hieu + ')' : 'Đã trả ' + id + ' về mã theo hệ'); return; }
      if (d0 && d0.loai === 'LUOI' && luoiSua(d0, e)) { recalc(); if (e.type === 'change') renderBoCua(); return; }
      const k = e.target.dataset.d, d = d0; if (!k || !d) return;
      if (e.type === 'change') ghiLui(d);
      d[k] = e.target.type === 'number' || ['nc', 'sl'].includes(k) ? Number(e.target.value) : e.target.value; if (k === 'he') heDoi(d);
      recalc();
      if (e.type === 'change') { renderBoCua(); } else { updateRowOnly(); }
    };
    f.onkeydown = e => { const t = e.target; if (t.dataset && t.dataset.gkF) { if (e.key === 'Enter') { e.preventDefault(); gkGhi(); } else if (e.key === 'Escape') { GK.sua = false; GK.nhap = null; renderBoCua(); } return; } if (t.dataset && t.dataset.tcF) { if (e.key === 'Enter') { e.preventDefault(); tcGhi(); } else if (e.key === 'Escape') { TC.sua = null; TC.nhap = null; renderBoCua(); } return; } if (!t.dataset || !t.dataset.bomF) return; if (e.key === 'Enter') { e.preventDefault(); bomApDung(NMD.bomSua); } else if (e.key === 'Escape') { NMD.bomSua = ''; renderBoCua(); } };
    f.onclick = e => { if (tcClick(e) || gkClick(e)) return; if (e.target.closest('.nmd-sua')) { suaMaClick(e); return; }
      const bb = e.target.closest('[data-bom-bat]'); if (bb) { NMD.bomMo = bb.dataset.bomBat === '1'; NMD.bomSua = ''; renderBoCua(); return; }
      if (e.target.closest('[data-bom-huy]')) { NMD.bomSua = ''; renderBoCua(); return; }
      if (e.target.closest('[data-bom-sogoc]')) { NMD.bomGocMo = !NMD.bomGocMo; renderBoCua(); return; }
      if (e.target.closest('[data-bom-vegoc]')) { const d = P.doors.find(x => x.id === sel); if (!d) return; hoi('Bỏ mọi sửa riêng bộ ' + (d.ky_hieu || '') + ' (mã, dài, góc, SL, ốp chân) – về BOM gốc theo hệ? Lùi lại được.', 'Về BOM gốc').then(ok => { if (!ok) return; ghiLui(d); KHOA_SUA.forEach(k => delete d[k]); NMD.bomSua = ''; recalc(); renderBoCua(); toast('Bộ ' + (d.ky_hieu || '') + ' đã về BOM gốc'); }); return; }
      const bok = e.target.closest('[data-bom-ok]'); if (bok) { bomApDung(bok.dataset.bomOk); return; }
      const bgc = e.target.closest('[data-bom-goc]'); if (bgc) { const d = P.doors.find(x => x.id === sel), id = bgc.dataset.bomGoc; ghiLui(d); ['doi_ma', 'doi_goc', 'doi_dai', 'doi_sl'].forEach(k => { if (d[k]) { delete d[k][id]; if (!Object.keys(d[k]).length) delete d[k]; } }); NMD.bomSua = ''; recalc(); renderBoCua(); toast('Đã trả ' + id + ' về theo hệ (mã, dài, góc, SL)'); return; }
      const bv = !e.target.closest('input,select,button') && e.target.closest('tr[data-vt-id]'); if (bv) { NMD.bomSua = bv.dataset.bomRow; renderBoCua(); return; }
      const vg = e.target.closest('[data-vt-goc]'); if (vg) { const d = P.doors.find(x => x.id === sel), id = vg.dataset.vtGoc; ghiLui(d); ['doi_ma', 'doi_ct'].forEach(k => { if (d[k]) { delete d[k][id]; if (!Object.keys(d[k]).length) delete d[k]; } }); NMD.bomSua = ''; recalc(); renderBoCua(); toast('Đã trả ' + id + ' về mã / SL theo BOM chuẩn'); return; }
      const br = !e.target.closest('input,select,button') && e.target.closest('tr[data-bom-id]'); if (br) { const id = br.dataset.bomId; if (NMD.chon === id) NMD.bomSua = br.dataset.bomRow; else NMD.chon = id; renderBoCua(); return; }
      const cb = e.target.closest('[data-cum]'); if (cb) { const d = P.doors.find(x => x.id === sel), c = cumCho(d).find(x => x.id === cb.dataset.cum); if (!c) return; const truoc = window.ADPMaMau ? ADPMaMau.ma(d, P) : ''; if (c.fn) c.fn(d); else Object.assign(d, c.patch); const coDoi = d.doi_ma && Object.keys(d.doi_ma).length; recalc(); renderBoCua(); toast('Đã chọn cụm ' + c.ten + (window.ADPMaMau ? ' · ' + truoc + ' → ' + ADPMaMau.ma(d, P) : '') + ' · BOM, phụ kiện cập nhật' + (coDoi ? ' · còn ' + Object.keys(d.doi_ma).length + ' mã đổi riêng bộ – kiểm lại' : '')); return; }
      const nmH = e.target.closest('.nmd-prev [data-nmd]'); if (nmH) { const id = nmH.dataset.nmd; NMD.chon = id; document.querySelectorAll('.bom-goc tr[data-bom-id]').forEach(t => { t.style.background = t.dataset.bomId === id ? '#FFF1C9' : ''; if (t.dataset.bomId === id) t.scrollIntoView({ block: 'nearest' }); }); moSuaMa(nmH); return; }   /* hình → bảng BOM: sáng dòng tương ứng */
      const nm = !e.target.closest('input,select,[data-nmd-he]') && e.target.closest('[data-nmd]'); if (nm) { NMD.chon = NMD.chon === nm.dataset.nmd ? '' : nm.dataset.nmd; renderBoCua(); const t = document.querySelector('#bang-ma tr.chon'); if (t) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const sw = e.target.closest('[data-nmd-show]'); if (sw) { NMD.show = sw.dataset.nmdShow; renderBoCua(); return; }
      const ng = e.target.closest('[data-nmd-nhom]'); if (ng) { const k = ng.dataset.nmdNhom; if (k === '__') NMD.bat = !NMD.bat; else if (k === '__mc') NMD.mc = !NMD.mc; else if (k === '__op') NMD.kieu = 'opera'; else if (k === '__ng') NMD.kieu = 'nhan'; else if (k === '__nut') NMD.nut = !NMD.nut; else if (k === '__kinh') NMD.kinh = !NMD.kinh; else if (k === '__pk') NMD.pk = !NMD.pk; else if (k === '__mo') NMD.mo = !NMD.mo; else if (k === '__ngoai') NMD.trong = !NMD.trong; else if (k === '__bom') NMD.bom = !NMD.bom; else NMD.nhom[k] = !NMD.nhom[k]; renderBoCua(); return; }
      const nh = e.target.closest('[data-nmd-he]'); if (nh) { const d = P.doors.find(x => x.id === sel), id = nh.dataset.nmdHe; show('tv-he'); setTimeout(() => { const c = document.getElementById('he-chon'); if (c && d && d.he && [...c.options].some(o => o.value === d.he)) { c.value = d.he; c.dispatchEvent(new Event('change', { bubbles: true })); } setTimeout(() => { const q = document.getElementById('he-tim'); if (q) { q.value = id; q.dispatchEvent(new Event('input', { bubbles: true })); q.scrollIntoView({ block: 'center' }); } }, 250); }, 250); toast('Mở quy tắc ' + id + ' của hệ ' + ((d && d.he) || '55') + ' – sửa ở đây áp cho MỌI bộ dùng hệ này'); return; }
      const gb = e.target.closest('[data-gop]'); if (gb) { const dg = P.doors.find(x => x.id === sel), op = gb.dataset.gop, ma0 = window.ADPMaMau ? ADPMaMau.ma(dg, P) : '';
        /* ĐẢO VỊ TRÍ PHẢI HỢP LỆ (anh báo 21/12/2026: đảo fix xuống dưới cửa đi thì hình không cập nhật – engine báo 'cửa đi phải chạm nền', dữ liệu vẫn bị đổi): thử trên bản sao, phát sinh lỗi mới thì KHÔNG đổi, báo rõ lý do */
        if (/^dao-/.test(op)) { const thu = JSON.parse(JSON.stringify(dg)); luoiCoCau(thu, op); const tinh = x => { try { return E.tinhBoCua(x, E.dataChoHe(P, D, x.he)).loi || []; } catch (er) { return [er.message]; } }, l0 = tinh(dg), l1 = tinh(thu), moi = l1.filter(m => !l0.includes(m));
          if (moi.length) { bao('Không đảo được vị trí: ' + ma0 + ' → ' + (window.ADPMaMau ? ADPMaMau.ma(thu, P) : '') + '\n' + moi.join('\n') + '\n(Cửa đi phải chạm nền – fix chỉ lắp phía trên hoặc hai bên cửa đi.)'); return; }
          ghiLui(dg); }
        luoiCoCau(dg, op); recalc(); renderBoCua();
        if (/^dao-/.test(op)) { const ma1 = window.ADPMaMau ? ADPMaMau.ma(dg, P) : '', c = TONG.cua.find(x => x.door.id === dg.id), loi = c ? c.r.loi : []; toast('Đã đảo vị trí: ' + ma0 + ' → ' + ma1 + ' · ' + (ADPMaMau.ten ? ADPMaMau.ten(dg, P) : '') + ' · BOM, mặt cắt, list cắt tính lại' + (loi.length ? ' · ⚠ ' + loi.length + ' lỗi – xem dưới' : '')); }
        return; } const b = e.target.closest('[data-fix]'); if (!b) return; const d = P.doors.find(x => x.id === sel); Object.assign(d, JSON.parse(b.dataset.fix)); recalc(); renderBoCua(); toast('Đã điều chỉnh'); };
    const n = $('#d-nhan'), x = $('#d-xoa');
    // Nhân đôi: chép SÂU (bộ lưới có object con – chép nông thì bản sao sửa lây sang bản gốc), ký hiệu mới không trùng: SL7 → SL7-2, SL7-3…
    if (n) n.onclick = () => { const d = P.doors.find(y => y.id === sel); const goc = String(d.ky_hieu).replace(/-(\d+|b)$/i, ''), co = new Set(P.doors.map(y => String(y.ky_hieu).toUpperCase())); let i = 2; while (co.has((goc + '-' + i).toUpperCase())) i++;
      const c = Object.assign(JSON.parse(JSON.stringify(d)), { id: uid(), ky_hieu: goc + '-' + i }); P.doors.push(c); sel = c.id; recalc(); renderBoCua(); toast('Đã nhân đôi thành ' + c.ky_hieu); };
    if (x) x.onclick = async () => { const d0 = P.doors.find(y => y.id === sel); if (await hoi('Xoá bộ cửa ' + (d0 && d0.ky_hieu ? '"' + d0.ky_hieu + '"' : 'này') + ' khỏi dự án ' + (CHE_DO === 'gc' ? 'GIA CÔNG' : 'ĐẤU THẦU') + '?', 'Xoá bộ cửa')) { P.doors = P.doors.filter(y => y.id !== sel); sel = null; recalc(); renderBoCua(); toast('Đã xoá bộ cửa'); } };
  }
  function updateRowOnly() { /* giữ focus khi gõ: chỉ cập nhật thống kê */ }

  // ---------- BOM ----------
  function csv(rows) { return '﻿' + rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n'); }
  function download(name, text, mime) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

  function tblNhom(list) {
    return list.map(g => `<tr><td class="nw"><b>${esc(g.ma)}</b></td><td>${esc(g.ten)}</td><td class="n">${fmt(g.len, 1)}</td><td class="n">${fmt(g.n)}</td><td class="n">${fmt(g.len * g.n / 1000, 2)}</td></tr>`).join('');
  }
  // Biểu đồ nhiệt: mét nhôm theo bộ cửa (hàng) × mã nhôm (cột, 12 mã dùng nhiều nhất); đậm = nhiều
  function nhietBom() {
    if (!TONG.cua.length) return '';
    const tongMa = new Map(), ten = {};
    const hang = TONG.cua.map(({ door, r }) => { const m = new Map(); (r.nhom || []).forEach(l => { const v = l.len * l.n * (Number(door.sl) || 1) / 1000; m.set(l.ma, (m.get(l.ma) || 0) + v); tongMa.set(l.ma, (tongMa.get(l.ma) || 0) + v); ten[l.ma] = l.ten; }); return { door, m }; });
    const ma = [...tongMa.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]);
    if (!ma.length) return '';
    const max = Math.max(...hang.flatMap(h => ma.map(k => h.m.get(k) || 0)), 0.001);
    // 3 sắc xanh "Footprint" (đậm → nhạt = ít → nhiều), ô nhạt chữ tối
    const o = v => { if (!v) return '<td class="o z">·</td>'; const t = v / max; const [bg, cl] = t < 0.34 ? ['var(--x1)', '#EDEDEF'] : t < 0.67 ? ['#4F7A74', '#FFFFFF'] : ['var(--x3)', 'var(--x-tx)']; return `<td class="o" style="background:${bg};color:${cl}" title="${fmt(v, 2)} m">${fmt(v, 1)}</td>`; };
    const tong = ma.map(k => `<td class="o" style="background:var(--hi-bg);color:var(--hi-tx)">${fmt(tongMa.get(k), 1)}</td>`).join('');
    return `<div class="card"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><h2 style="margin:0;flex:1">Biểu đồ nhiệt · mét nhôm theo bộ cửa × mã</h2>
      <span class="chu-giai">ÍT <i style="background:var(--x1)"></i><i style="background:#4F7A74"></i><i style="background:var(--x3)"></i> NHIỀU</span></div>
      <div class="mut" style="margin:4px 0 10px;font-size:12px">${ma.length} mã dùng nhiều nhất · đã nhân số lượng bộ · đơn vị m</div>
      <div class="tw nhiet" style="max-height:60vh"><table data-loc="1"><thead><tr><th>Bộ cửa</th>${ma.map(k => `<th class="v" title="${esc(ten[k])}">${esc(k)}</th>`).join('')}</tr></thead>
      <tbody>${hang.slice(0, 60).map(h => `<tr><td class="kh">${esc(h.door.ky_hieu)} <span class="mut m" style="font-size:11px">×${h.door.sl}</span></td>${ma.map(k => o(h.m.get(k) || 0)).join('')}</tr>`).join('')}
      <tr><td class="kh">TỔNG</td>${tong}</tr></tbody></table></div></div>`;
  }
  function renderBom() {
    const nhom = [...TONG.nhom.values()].sort((a, b) => a.ma.localeCompare(b.ma) || b.len - a.len);
    const kinh = [...TONG.kinh.values()];
    const vt = [...TONG.vt.values()].sort((a, b) => a.tb.localeCompare(b.tb) || a.ma.localeCompare(b.ma));
    const m2 = kinh.reduce((s, g) => s + g.w * g.h * g.n / 1e6, 0);
    $('#tab-bom').innerHTML = `<h1>BOM vật tư</h1><div class="sub">Tổng hợp mọi bộ cửa × số lượng. Sinh từ bảng QUY TẮC của file chốt.</div>
      <div class="kpi"><div><b>${nhom.reduce((s, g) => s + g.n, 0)}</b><span>thanh nhôm cần cắt</span></div><div><b>${fmt(nhom.reduce((s, g) => s + g.len * g.n, 0) / 1000, 1)} m</b><span>tổng chiều dài nhôm</span></div><div><b>${fmt(m2, 2)} m²</b><span>kính</span></div><div><b>${vt.length}</b><span>mã vật tư / phụ kiện</span></div></div>
      <div class="bar"><button class="btn pri" data-x="bom">⬇ Excel BOM sản xuất (.xlsx)</button><button class="btn" data-x="bom" data-k="pdf">🖨 PDF – in trên trình duyệt</button></div>
      ${nhietBom()}
      <div class="card"><h2>1. Nhôm</h2><div class="tw"><table><thead><tr><th>Mã</th><th>Tên</th><th class="n">Dài (mm)</th><th class="n">SL</th><th class="n">Tổng (m)</th></tr></thead><tbody>${tblNhom(nhom) || '<tr><td colspan="5" class="mut">Chưa có dữ liệu</td></tr>'}</tbody></table></div></div>
      <div class="card"><h2>2. Kính</h2><div class="tw"><table><thead><tr><th>Loại</th><th class="n">Rộng</th><th class="n">Cao</th><th class="n">SL</th><th class="n">m²</th></tr></thead><tbody>${kinh.map(g => `<tr><td>${esc(g.ten)}</td><td class="n">${g.w}</td><td class="n">${g.h}</td><td class="n">${g.n}</td><td class="n">${fmt(g.w * g.h * g.n / 1e6, 3)}</td></tr>`).join('') || '<tr><td colspan="5" class="mut">Chưa có dữ liệu</td></tr>'}</tbody></table></div></div>
      <div class="card"><h2>3. Phụ kiện & vật tư</h2><div class="tw"><table><thead><tr><th>Nhóm</th><th>Mã</th><th>Tên</th><th class="n">SL</th><th>ĐVT</th><th>NCC</th></tr></thead><tbody>${vt.map(g => `<tr><td>${g.tb === 'XUONG' ? 'Xưởng' : g.tb === 'CT' ? 'Công trường' : esc(g.tb)}</td><td class="nw"><b>${esc(g.ma)}</b></td><td>${esc(g.ten)}</td><td class="n">${fmt(g.qty, 2)}</td><td>${esc(g.dvt)}</td><td>${esc(g.ncc)}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Chưa có dữ liệu</td></tr>'}</tbody></table></div></div>`;
    $('#tab-bom').onclick = e => { const b = e.target.closest('[data-x]'); if (b) taiXuat(b.dataset.x, b.dataset.k); };
  }

  // ---------- báo giá ----------
  function renderBaoGia() {
    const bg = E.baoGia(TONG, D, { giaNhomKg: giaNhom() });
    const loiNhuan = bg.tong_vt * (Number(P.loi_nhuan) || 0) / 100, truocVat = bg.tong_vt + loiNhuan, vat = truocVat * (Number(P.vat) || 0) / 100;
    $('#tab-bao-gia').innerHTML = `<h1>Báo giá</h1><div class="sub">Giá vốn vật tư từ DM GIA (chưa VAT). Dòng chưa có đơn giá được liệt kê ở dưới — không tự bịa giá.</div>
      <div class="kpi"><div><b>${fmt(bg.tNhom)}</b><span>Nhôm (đ)</span></div><div><b>${fmt(bg.tKinh)}</b><span>Kính (đ)</span></div><div><b>${fmt(bg.tVt)}</b><span>Phụ kiện + vật tư (đ)</span></div><div><b>${fmt(truocVat + vat)}</b><span>Tổng sau lợi nhuận + VAT (đ)</span></div></div>
      ${giaNhom() ? '' : '<div class="msg e" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">Chưa có đơn giá nhôm (đ/kg) – tiền nhôm đang tính = 0.<label class="gia-o"><span class="m">NHÔM đ/kg</span><input class="m" data-gia-nhom="1" inputmode="numeric" placeholder="vd 112000"></label></div>'}
      <div class="bar"><button class="btn pri" data-x="boq">⬇ Excel BOQ giá (.xlsx)</button><button class="btn" data-x="boq" data-k="pdf">🖨 PDF – in trên trình duyệt</button><button class="btn" data-go="tv-gia">₫ Khai báo đơn giá</button></div>
      ${bg.thieu.length ? `<div class="card"><h2>Chưa có đơn giá (${bg.thieu.length})</h2>${(() => { const g = { Kính: [], Nhôm: [], "Vật tư / phụ kiện": [] }; bg.thieu.forEach(s => { let k = /^Kính/.test(s) ? "Kính" : /nhôm|Nhôm/.test(s) ? "Nhôm" : "Vật tư / phụ kiện"; const ma = (s.match(/^Vật tư (.+?): /) || s.match(/^Kính "(.+?)"/) || [, s])[1]; g[k].push(ma); }); return Object.entries(g).filter(([, v]) => v.length).map(([k, v]) => `<div style="margin:6px 0"><b>${k}</b> <span class="pill w">${v.length} mã</span><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:5px">${v.map(x => { const tv = window.ADPThuVien, kk = tv && tv.chuan ? tv.chuan(x) : String(x).toLowerCase(), dm = (D.dmgia || []).find(q => q.k === kk || String(q.ma) === String(x)); return `<label class="gia-o" title="${esc(dm ? dm.ten || x : x)}"><span class="m">${esc(x)}</span><input class="m" data-gia-k="${esc(dm ? dm.k : kk)}" inputmode="numeric" placeholder="đ/${esc(dm && dm.dvt || 'ĐVT')}"></label>`; }).join("")}</div></div>`).join(""); })()}
        <div class="bar" style="margin-top:8px"><button class="btn pri" data-gia-ghi="1">✔ Ghi giá đã nhập vào Thư viện 3.4</button><button class="btn" data-gia-huy="1">Hủy (Esc)</button><span class="mut">Gõ giá chưa VAT · gõ không tự ghi – bấm ✔ (hoặc Enter) mới ghi, dùng chung mọi dự án.</span></div></div>` : ''}
      <div class="card"><div class="tw"><table><thead><tr><th>Nhóm</th><th>Mã</th><th>Tên</th><th>ĐVT</th><th class="n">SL</th><th class="n">Đơn giá</th><th class="n">Thành tiền</th><th>Ghi chú</th></tr></thead><tbody>
      ${bg.rows.map(r => `<tr><td>${esc(r.nhom)}</td><td class="nw">${esc(r.ma)}</td><td>${esc(r.ten)}</td><td>${esc(r.dvt)}</td><td class="n">${fmt(r.sl, 2)}</td><td class="n">${r.don_gia ? fmt(r.don_gia) : '<span class="pill e">Thiếu</span>'}</td><td class="n">${fmt(r.tien)}</td><td class="mut">${esc(r.ghi)}</td></tr>`).join('') || '<tr><td colspan="8" class="mut">Chưa có dữ liệu</td></tr>'}
      <tr><td colspan="6" class="n"><b>Giá vốn vật tư</b></td><td class="n"><b>${fmt(bg.tong_vt)}</b></td><td></td></tr>
      <tr><td colspan="6" class="n">Lợi nhuận ${fmt(P.loi_nhuan, 1)}%</td><td class="n">${fmt(loiNhuan)}</td><td></td></tr>
      <tr><td colspan="6" class="n">VAT ${fmt(P.vat, 1)}%</td><td class="n">${fmt(vat)}</td><td></td></tr>
      <tr class="tong"><td colspan="6" class="n"><b>TỔNG CỘNG</b></td><td class="n"><b>${fmt(truocVat + vat)}</b></td><td></td></tr></tbody></table></div></div>`;
    const ghiGia = () => { const tv = window.ADPThuVien; if (!tv || !tv.datGia) { toast('Thiếu js/thu-vien.js'); return; } let n = 0; const so = v => Number(String(v).replace(/[.,\s]/g, ''));
      document.querySelectorAll('#tab-bao-gia [data-gia-k]').forEach(i => { const v = so(i.value); if (v > 0) { tv.datGia(i.dataset.giaK, v, D); n++; } });
      const gn = document.querySelector('#tab-bao-gia [data-gia-nhom]'); if (gn && so(gn.value) > 0) { tv.datGiaNhom(so(gn.value)); n++; }
      if (!n) { toast('Chưa nhập giá nào'); return; } recalc(); renderBaoGia(); toast('Đã ghi ' + n + ' đơn giá vào Thư viện 3.4 (dùng chung mọi dự án)'); };
    $('#tab-bao-gia').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) taiXuat(b.dataset.x, b.dataset.k); else if (b.dataset.go) show(b.dataset.go); else if (b.dataset.giaGhi) ghiGia(); else if (b.dataset.giaHuy) renderBaoGia(); };
    $('#tab-bao-gia').onkeydown = e => { if (!e.target.matches('[data-gia-k],[data-gia-nhom]')) return; if (e.key === 'Enter') { e.preventDefault(); ghiGia(); } else if (e.key === 'Escape') renderBaoGia(); };
  }

  // ---------- hồ sơ gia công ----------
  function renderGiaCong() {
    // Tối ưu cắt CHỈ ở mục List cắt (code v8) – trước đây tab này tự chạy First-Fit (cây 6000, mạch 5) cho số cây khác List cắt (rà soát 18/12/2026, Đ1)
    let R = null; try { R = window.ADPExport.chayLC(P, TONG); } catch (x) { R = null; }
    const T = R && R.tong;
    const phieu = TONG.cua.map(({ door, r }) => `<div class="card phieu"><div style="display:flex;justify-content:space-between;gap:12px"><div><h2>PHIẾU GIA CÔNG — ${esc(door.ky_hieu)} <span class="mut">(${esc(tenLoai(door))})</span></h2>
      <div class="mut">Công trình: ${esc(P.ten) || '—'} · Số lượng: <b>${door.sl}</b> bộ · W×H: <b>${fmt(door.w)}×${fmt(door.h)}</b> · Hệ ${esc(door.he)} · Nhôm ${esc(door.doday)} mm${P.mau ? ' · Màu ' + esc(P.mau) : ''} · ${esc(door.pk)}</div></div><div style="width:240px">${door.loai === 'LUOI' ? drawLuoi(door, r) : draw(door)}</div></div>
      ${r.loi.length ? r.loi.map(m => `<div class="msg e">${esc(m)}</div>`).join('') : ''}
      <h2 style="margin-top:8px">Nhôm cắt</h2><table><thead><tr><th>Mã</th><th>Tên</th><th class="n">Dài (mm)</th><th class="n">SL/bộ</th><th class="n">SL tổng</th><th>Ghi chú cắt</th></tr></thead><tbody>
      ${r.nhom.map(l => `<tr><td class="nw"><b>${esc(l.ma)}</b></td><td>${esc(l.ten)}</td><td class="n">${fmt(l.len, 1)}</td><td class="n">${fmt(l.n)}</td><td class="n">${fmt(l.n * door.sl)}</td><td>${esc(l.gc)}</td></tr>`).join('')}</tbody></table>
      <h2 style="margin-top:8px">Kính</h2><table><thead><tr><th>Loại</th><th class="n">Rộng</th><th class="n">Cao</th><th class="n">SL/bộ</th><th class="n">SL tổng</th></tr></thead><tbody>${r.kinh.map(l => `<tr><td>${esc(l.ten)}</td><td class="n">${fmt(l.w, 1)}</td><td class="n">${fmt(l.h, 1)}</td><td class="n">${fmt(l.n)}</td><td class="n">${fmt(l.n * door.sl)}</td></tr>`).join('')}</tbody></table>
      <h2 style="margin-top:8px">Phụ kiện / vật tư xưởng</h2><table><thead><tr><th>Mã</th><th>Tên</th><th class="n">SL/bộ</th><th>ĐVT</th></tr></thead><tbody>${r.vt.filter(l => l.tb === 'XUONG').map(l => `<tr><td class="nw">${esc(l.ma)}</td><td>${esc(l.ten)}</td><td class="n">${fmt(l.qty, 2)}</td><td>${esc(l.dvt)}</td></tr>`).join('')}</tbody></table>
      <div style="display:flex;gap:40px;margin-top:18px" class="mut"><div>Người lập: ______________</div><div>Xưởng nhận: ______________</div><div>KCS: ______________</div></div></div>`).join('');
    $('#tab-gia-cong').innerHTML = `<h1>Hồ sơ gia công</h1><div class="sub">Phiếu gia công từng bộ cửa. Tối ưu cắt, list cắt, đơn đặt nhôm: mục <b>2.6 List cắt</b> (một nơi duy nhất).</div>
      <div class="bar"><button class="btn pri" data-x="hsgc">⬇ Excel HSGC (.xlsx)</button><button class="btn" data-x="hsgc" data-k="pdf">🖨 PDF – in trên trình duyệt</button><button class="btn" data-go="list-cat">✂ Mở List cắt</button></div>
      ${T ? `<div class="card"><h2>Tóm tắt tối ưu cắt (theo List cắt v8)</h2><div class="mut">${fmt(T.doanXep)} / ${fmt(T.doanCan)} đoạn · ${fmt(T.cay)} cây (${fmt(T.metCay, 1)} m) · hiệu suất ${fmt(T.hieuSuat * 100, 1)}% · DC lưu kho ${fmt(T.dc, 3)} m${T.canhBao ? ' · <b>' + T.canhBao + ' cảnh báo</b>' : ''}</div></div>` : ''}${phieu}`;
    $('#tab-gia-cong').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) taiXuat(b.dataset.x, b.dataset.k); else if (b.dataset.go) show(b.dataset.go); };
  }
  // ---------- 2.4 LIST CẮT (port code list cắt v8 EVERLAND – js/toi-uu-cat.js) ----------
  function renderListCat() {
    const el = $('#tab-list-cat'); if (!el || !window.ADPExport || !window.ADPExport.chayLC || !window.ADPCut) return;
    P.lc = P.lc || {}; const lc = P.lc, ts = Object.assign({ kerf: 15, chua: 0, dc: 400, catSat: 1, nguong2Dai: 0.5 }, lc.ts || {});
    let R = null, loi = ''; try { R = window.ADPExport.chayLC(P, TONG); } catch (x) { loi = x.message; console.error(x); }
    const maG = m => String(m).replace(/^SHAL/, ''), daiMa = lc.dai || {};
    const dsMa = R ? R.daiDung : [];
    const T = R ? R.tong : null;
    const kpi = T ? [['ĐOẠN', T.doanXep + ' / ' + T.doanCan, T.doanXep === T.doanCan ? 'Đạt' : 'Lệch'], ['SỐ CÂY', T.cay, fmt(T.metCay, 1) + ' m cây'], ['MÉT CẮT', fmt(T.metCat, 3) + ' m', 'hiệu suất ' + fmt(T.hieuSuat * 100, 1) + '%'], ['DC LƯU KHO', fmt(T.dc, 3) + ' m', R.dc.reduce((s, o) => s + o.sl, 0) + ' đoạn'], ['MẪU CẮT', T.mau, 'dòng LIST CẮT'], ['CẢNH BÁO', T.canhBao, T.canhBao ? 'xem 4.1' : 'không có']] : [];
    el.innerHTML = `<h1>List cắt nhôm</h1><div class="sub">Tối ưu cắt 1D theo code list cắt v8 (EVERLAND, 14/12/2026) – 8 phương án / mã, TỒN cắt trước, không vượt số cây đặt, tự chọn 1 hoặc 2 dải. Đầu vào: ${R ? esc(R.nguonDm) : '—'}.</div>
      ${loi ? `<div class="msg e">${esc(loi)}</div>` : ''}
      <div class="bar"><button class="btn pri" data-x="lc">⬇ Excel list cắt (.xlsx) – IN1…IN6 + kiểm tra chéo</button><button class="btn" data-x="lc" data-k="pdf">🖨 PDF – in trên trình duyệt</button></div>
      ${T ? `<div class="card"><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px">${kpi.map(k => `<div><div class="lb">${k[0]}</div><div class="m" style="font-size:22px;font-weight:700">${k[1]}</div><div class="mut">${esc(String(k[2]))}</div></div>`).join('')}</div></div>` : ''}
      <div class="card"><h2>Thông số cắt</h2><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:end">
        <label>Mạch cắt (mm)<br><input class="m" data-lt="kerf" value="${ts.kerf}" style="width:80px"></label>
        <label>Chừa mỗi đầu (mm)<br><input class="m" data-lt="chua" value="${ts.chua}" style="width:80px"></label>
        <label>Ngưỡng lưu DC (mm)<br><input class="m" data-lt="dc" value="${ts.dc}" style="width:80px"></label>
        <label>Cắt sát đầu cây<br><select data-lt="catSat"><option value="1"${+ts.catSat === 1 ? ' selected' : ''}>1 – như phần mềm cắt 1D</option><option value="0"${+ts.catSat !== 1 ? ' selected' : ''}>0 – mỗi cây thêm 1 vết (HSGC cũ)</option></select></label>
        <label>Dùng 2 dải khi hiệu suất tăng ≥ (%)<br><input class="m" data-lt="nguong2Dai" value="${ts.nguong2Dai}" style="width:80px"></label></div></div>
      <div class="card"><h2>Dải cây theo mã</h2><div class="mut" style="margin-bottom:8px">Trống = máy tự chọn (3500–7000, bước 100). Nhiều dải cách dấu ; (vd 4000;5700).</div>
        <div class="bar"><input class="m" id="lc-dai-all" placeholder="vd 6000" style="width:110px"><button class="btn" id="lc-dai-ap">Áp cho tất cả mã</button><button class="btn" id="lc-dai-xoa">Xóa hết (tự chọn)</button></div>
        <div class="tw"><table><thead><tr><th>Mã</th><th>Dải nhập</th><th>Dải dùng</th><th class="n">Số cây</th></tr></thead><tbody>${dsMa.map(d => { const m = maG(d.ma); return `<tr><td class="nw"><b>${esc(m)}</b></td><td><input class="m" data-ld="${esc(m)}" value="${esc(daiMa[m] == null ? '' : daiMa[m])}" placeholder="tự chọn" style="width:110px"></td><td class="m">${esc(d.dai || '—')}${d.tuChon ? ' <span class="pill">tự chọn</span>' : d.theoDon ? ' <span class="pill ok">theo đơn đặt</span>' : ''}</td><td class="n">${R.kq.filter(o => o.ma === d.ma).reduce((s, o) => s + o.cay, 0)}</td></tr>`; }).join('')}</tbody></table></div></div>
      <div class="card"><h2>Số cây đã đặt / TỒN kho</h2><div class="mut" style="margin-bottom:8px">Mỗi dòng: Mã · Dài cây · SL · Loại (MỚI / TỒN) · Ưu tiên (trống: TỒN = 1, MỚI = 2). Cách nhau Tab hoặc dấu cách – dán thẳng từ Excel.</div>
        <div class="bar" style="margin-bottom:8px;align-items:center;gap:14px"><label style="display:flex;align-items:center;gap:6px">Dải cây chung cho mọi mã <input id="lc-daichung" class="m" style="width:110px" value="${esc(lc.daiChung || '')}" placeholder="trống = tự chọn"></label><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="lc-khongton" ${lc.khongTon ? 'checked' : ''}> Không dùng tồn kho / DC</label><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="lc-giule" ${lc.giuLe ? 'checked' : ''}> Giữ số lẻ 0,5 như OPERA</label><span class="mut">(ô dải riêng ở IN4 vẫn ưu tiên hơn dải chung)</span></div>
        <textarea id="lc-sl" class="m" rows="5" style="width:100%">${esc((lc.slDat || []).map(q => [q.ma, q.dai, q.sl, q.loai, q.uuTien || ''].join('\t')).join('\n'))}</textarea><div class="bar"><button class="btn" id="lc-sl-luu">Lưu số cây đặt / tồn</button><button class="btn" id="lc-kho">⇩ Lấy nhôm TỒN từ Kho (4.1)</button></div></div>
      <div class="card"><h2>Định mức đầu vào (sheet 2.3 DINH_MUC_NHOM)</h2><div class="mut" style="margin-bottom:8px">Trống = lấy từ code bóc tách (mỗi bộ 1 dòng). Muốn chạy theo HSGC: dán khối từ Excel, mỗi dòng: Bộ · Dài cắt · SL · Mã · Góc cắt [· Nhãn · Ghi chú].</div>
        <textarea id="lc-dm" class="m" rows="5" style="width:100%" placeholder="D1.1.1	2250	2	C3209	45x45">${esc((lc.dm || []).slice(0, 400).map(x => [x.bo, x.dai, x.sl, x.ma, x.goc, x.nhan || '', x.ten || ''].join('\t')).join('\n'))}</textarea>
        <div class="bar"><button class="btn" id="lc-dm-luu">Nhập định mức 2.3</button><button class="btn" id="lc-dm-xoa">Xóa – dùng số bóc tách</button><span class="mut">${(lc.dm || []).length} dòng đã nhập</span></div></div>
      ${R ? `<div class="card"><h2>Xem trước LIST CẮT (${R.nhom.length} mẫu)</h2><div class="tw"><table><thead><tr><th class="n">STT</th><th>Vật liệu</th><th class="n">Chiều dài</th><th class="n">SL</th><th>Loại</th><th class="n">Phế</th><th>Sơ đồ</th><th>Nhãn bộ theo đoạn</th></tr></thead><tbody>${R.nhom.slice(0, 60).map((G, i) => `<tr><td class="n">${i + 1}</td><td class="nw"><b>${esc(maG(G.ma))}</b></td><td class="n">${fmt(G.dai)}</td><td class="n"><b>${G.sl}</b></td><td>${esc(G.loai)}</td><td class="n">${G.phe >= G.thr ? '<span class="pill">DC ' + Math.round(G.phe) + '</span>' : fmt(G.phe)}</td><td>${esc(G.sd)}</td><td>${esc(G.nhanTxt)}</td></tr>`).join('')}${R.nhom.length > 60 ? `<tr><td colspan="8" class="mut">… còn ${R.nhom.length - 60} mẫu – xem file xuất</td></tr>` : ''}</tbody></table></div>
        ${R.warn.length ? R.warn.map(w => `<div class="msg w">${esc(w.nguon + ' · ' + maG(w.ma) + ' ' + w.L + ' × ' + w.n + ' – ' + w.noiDung)}</div>`).join('') : ''}</div>` : ''}`;
    const luu = () => { save(); renderListCat(); };
    el.onchange = e => { const t = e.target;
      if (t.dataset.lt) { lc.ts = Object.assign({}, ts, { [t.dataset.lt]: Number(t.value) }); luu(); }
      else if (t.dataset.ld) { lc.dai = Object.assign({}, lc.dai || {}); const v = t.value.trim(); if (v) lc.dai[t.dataset.ld] = v; else delete lc.dai[t.dataset.ld]; luu(); } };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.x) taiXuat(b.dataset.x, b.dataset.k);
      else if (b.id === 'lc-dai-ap') { const v = $('#lc-dai-all').value.trim(); hoi('Đặt dải ' + (v || 'tự chọn') + ' cho cả ' + dsMa.length + ' mã? Dải đã nhập riêng từng mã sẽ bị thay.', 'Áp cho tất cả').then(ok => { if (!ok) return; lc.dai = {}; if (v) dsMa.forEach(d => { lc.dai[maG(d.ma)] = v; }); luu(); toast('Đã đặt dải ' + (v || 'tự chọn') + ' cho ' + dsMa.length + ' mã'); }); }
      else if (b.id === 'lc-dai-xoa') { hoi('Xoá dải đã nhập của mọi mã (máy tự chọn lại)?', 'Xoá dải').then(ok => { if (ok) { lc.dai = {}; luu(); } }); }
      else if (b.id === 'lc-sl-luu') { lc.slDat = $('#lc-sl').value.split(/\r?\n/).map(l => l.trim().split(/\t|\s{1,}/)).filter(c => c.length >= 3 && Number(c[1]) > 0)
          .map(c => ({ ma: c[0], dai: Number(c[1]), sl: Number(c[2]), uon: 0, loai: /T[OỒ]N|DC/i.test(c[3] || '') ? 'TỒN' : 'MỚI', uuTien: Number(c[4]) || '' }));
        lc.daiChung = ($('#lc-daichung').value || '').trim().replace(/\s+/g, ''); lc.khongTon = $('#lc-khongton').checked; lc.giuLe = $('#lc-giule').checked;
        luu(); toast('Đã lưu ' + lc.slDat.length + ' dòng số cây đặt / tồn' + (lc.daiChung ? ' · dải chung ' + lc.daiChung : '') + (lc.khongTon ? ' · KHÔNG dùng tồn kho' : '')); }
      else if (b.id === 'lc-dm-luu') { const ds = $('#lc-dm').value.split(/\r?\n/).map(l => l.split('\t').map(x => x.trim())).filter(c => c.length >= 4 && Number(String(c[1]).replace(',', '.')) > 0 && c[3])
          .map(c => ({ bo: c[0], dai: Number(String(c[1]).replace(',', '.')), sl: Number(String(c[2]).replace(',', '.')) || 0, ma: c[3].replace(/^SHAL\s*/i, ''), goc: c[4] || '90x90', nhan: c[5] || c[0], ten: c[6] || '' }));
        if (!ds.length) { toast('Không đọc được dòng nào – kiểm cột Bộ · Dài · SL · Mã · Góc'); return; } lc.dm = ds; luu(); toast('Đã nhập ' + ds.length + ' dòng định mức 2.3'); }
      else if (b.id === 'lc-dm-xoa') { hoi('Xoá ' + (lc.dm || []).length + ' dòng định mức đã nhập và quay về số bóc tách? (Nên chép khối định mức ra Excel trước nếu cần giữ.)', 'Xoá định mức').then(ok => { if (ok) { delete lc.dm; luu(); toast('Đã xoá định mức nhập – dùng số bóc tách'); } }); }
      else if (b.id === 'lc-kho' && lc.khongTon) { toast('Dự án đang đặt KHÔNG dùng tồn kho – bỏ tích "Không dùng tồn kho / DC" nếu muốn lấy tồn'); }
      else if (b.id === 'lc-kho') { const maDung = [...((TONG && TONG.nhom) || new Map()).values()].map(g => g.ma || g.base), ds = window.ADPKho ? ADPKho.tonNhom(P, maDung) : []; if (!ds.length) { toast('Kho dự án + ' + (window.ADPKho ? ADPKho.NM : 'kho nhà máy') + ' chưa có nhôm tồn cùng mã · màu · hãng'); return; }
        hoi('Lấy ' + ds.length + ' dòng nhôm TỒN vào bảng số cây đặt / tồn:\n· tồn riêng của dự án: ' + ds.filter(t => t.nguon === 'DỰ ÁN').length + ' dòng\n· DC ' + ADPKho.NM + ' cùng mã · màu · hãng: ' + ds.filter(t => t.nguon !== 'DỰ ÁN').length + ' dòng (khi xuất cắt sẽ lập phiếu chuyển nhà máy → dự án)\nDòng TỒN cũ trong bảng sẽ được thay.', 'Lấy từ kho').then(ok => { if (!ok) return; lc.slDat = (lc.slDat || []).filter(q => q.loai !== 'TỒN').concat(ds.map(t => ({ ma: t.ma, dai: t.dai, sl: t.sl, uon: 0, loai: 'TỒN', uuTien: t.nguon === 'DỰ ÁN' ? 1 : 2 }))); luu(); toast('Đã lấy ' + ds.length + ' dòng tồn từ kho'); }); } };
  }  function printTab(t) { const s = $('#tab-' + t); s.classList.add('printing'); window.print(); setTimeout(() => s.classList.remove('printing'), 500); }

  // ---------- xuất Excel ----------
  function taiXuat(loai, kieu) {
    // chặn dự án trống cho CẢ Excel và PDF; báo đang dựng / đã xuất (rà soát V7)
    if (!P.doors.length && !(loai === 'lc' && P.lc && P.lc.dm && P.lc.dm.length)) { bao('Dự án ' + (CHE_DO === 'gc' ? 'GIA CÔNG' : 'ĐẤU THẦU') + ' chưa có bộ cửa' + (loai === 'lc' ? ' / định mức 2.3' : '') + ' để xuất.'); return; }
    const ten = window.ADPExport.NHOM_FILE[loai];
    if (kieu === 'pdf') { toast('Đang dựng trang in PDF ' + ten + '…'); const w = window.ADPInPdf.moCua(); window.ADPExport.inPdf(loai, P, D, w).catch(e => { console.error(e); bao('Không dựng được trang in: ' + e.message); }); return; }
    toast('Đang dựng file Excel ' + ten + '…');
    const ghi = bytes => { download(window.ADPExport.tenFile(loai, P), bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Đã xuất ' + window.ADPExport.tenFile(loai, P)); };
    window.ADPExport.buildAsync(loai, P, D).then(ghi).catch(e => { console.error(e); ghi(window.ADPExport.build(loai, P, D)); });
  }
  // XUẤT TRỌN BỘ HỒ SƠ ĐỢT (anh duyệt 18/12/2026): dựng từng file → máy chủ local ghi vào 03_XUAT_HO_SO\<dự án>_<giờ> → Excel đổi PDF
  let xtThu = '';
  async function xuatTronBo(ds, coPdf, phatHanhSau) {
    if (!ds.length) { bao('Chọn ít nhất 1 loại hồ sơ.'); return; }
    if (!P.doors.length && !(P.lc && P.lc.dm && P.lc.dm.length)) { bao('Dự án chưa có bộ cửa để xuất.'); return; }
    const tt = $('#xt-tt'), nut = $('#xt-go'), log = (t, c) => { tt.insertAdjacentHTML('beforeend', `<div${c ? ' style="color:' + c + '"' : ''}>${esc(t)}</div>`); };
    const p2 = n => String(n).padStart(2, '0'), d = new Date(), kd = s => String(window.ADPMaMau ? ADPMaMau.khongDau(s) : s).replace(/[^A-Z0-9]+/gi, '_').replace(/^_+|_+$/g, '');
    xtThu = (kd(P.ten || 'DU_AN') || 'DU_AN') + (phatHanhSau ? '_REV' + revSau() : P.khoa ? '_REV' + P.rev : '') + '_' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '_' + p2(d.getHours()) + p2(d.getMinutes());
    tt.innerHTML = ''; nut.disabled = true; $('#xt-mo').style.display = 'none';
    let local = false; try { local = (await fetch('api/ping', { cache: 'no-store' })).ok; } catch (e) { local = false; }
    if (!local) log('Không chạy máy chủ local – file tải về thư mục Downloads, PDF dùng công cụ DOI_PDF_BANG_EXCEL.bat', '#F08C4B');
    try {
      for (const loai of ds) { const ten = ADPExport.tenFile(loai, P); log('Đang dựng ' + ten + ' …');
        const b = await ADPExport.buildAsync(loai, P, D);
        if (local) { const j = await (await fetch('api/luu-ho-so?thu_muc=' + encodeURIComponent(xtThu) + '&f=' + encodeURIComponent(ten), { method: 'PUT', body: b })).json(); log(j.ok ? '✓ ' + ten + ' (' + j.kb + ' KB)' : '✗ ' + ten + ': ' + j.loi, j.ok ? '' : '#E0644F'); }
        else { download(ten, b, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); log('⬇ ' + ten); } }
      if (local && coPdf) { log('Đang đổi sang PDF bằng Excel (khoảng 10–30 giây mỗi file) …');
        const j = await (await fetch('api/pdf?thu_muc=' + encodeURIComponent(xtThu), { method: 'POST' })).json();
        (j.dong || []).forEach(x => log(x.startsWith('OK|') ? '✓ ' + x.split('|').slice(1).join(' · ') : x, x.startsWith('OK|') ? '' : '#E0644F')); if (j.loi) log(j.loi, '#E0644F'); }
      if (local) { log('Thư mục: 01_NHOM_KINH\\12_WEB_BOC_TACH_ADP\\03_XUAT_HO_SO\\' + xtThu, '#88AAA6'); $('#xt-mo').style.display = ''; }
      toast('Đã xuất trọn bộ ' + ds.length + ' hồ sơ');
      if (local && !phatHanhSau) luuRev('XUAT', 'xuất hồ sơ: ' + ds.join(', '), xtThu).then(r => { if (r) log('📌 Đã lưu ' + r.ma + ' (Lịch sử REV) – lấy lại được bản dữ liệu đúng bộ hồ sơ này', '#88AAA6'); });
      if (phatHanhSau && local) { const giu = tt.innerHTML; phatHanh(xtThu); const t2 = $('#xt-tt'); if (t2) { t2.innerHTML = giu; t2.insertAdjacentHTML('beforeend', '<div style="color:#88AAA6">🔒 Đã phát hành Rev ' + P.rev + ' – hồ sơ đợt khoá sửa</div>'); } if ($('#xt-mo')) $('#xt-mo').style.display = ''; return; }
    } catch (e) { console.error(e); log('Lỗi: ' + e.message, '#E0644F'); }
    nut.disabled = false;
  }
  function renderXuat() {    const mk = (loai, q, ten, mota, sheets) => ME[q] ? `<div class="card"><h2>${ten}</h2><div class="mut" style="margin-bottom:10px">${mota}</div><div class="mut" style="margin-bottom:10px"><b>Gồm các sheet:</b> ${sheets}</div><div class="bar" style="margin:0"><button class="btn pri" data-x="${loai}">⬇ Excel (.xlsx)</button><button class="btn" data-x="${loai}" data-k="pdf">🖨 PDF – in trên trình duyệt</button></div></div>` : '';
    const html = mk('hsgc', 'hsgc', 'Hồ sơ gia công (HSGC)', 'Phiếu gia công từng bộ cửa: nhôm cắt, kính, phụ kiện xưởng, vật tư lắp đặt — theo cấu trúc form gốc.', 'COVER, mỗi bộ cửa một sheet')
      + mk('bom', 'bom_sx', 'BOM sản xuất', 'Tổng hợp gia công, tổng hợp nhôm, phiếu đề nghị xuất kho nhôm, đề nghị đặt kính, đề nghị xuất kho phụ kiện, vật tư công trường.', 'COVER, TONG HOP, DN KINH, DN XK, DNXK CT, mỗi bộ cửa một sheet, DANH MUC PROFILE')
      + mk('lc', 'bom_sx', 'List cắt nhôm', 'Tối ưu cắt theo code list cắt v8: thống kê nhôm, list cắt đồ họa 1D, phiếu duyệt, tổng hợp mã, đơn đặt nhôm, DC mới, kiểm tra chéo.', 'IN1 THONG KE NHOM, IN2 LIST CAT, IN3 PHIEU DUYET, IN4 TONG HOP MA, IN5 DON HANG, IN6 DC MOI, 4.1 KIEM TRA CHEO')
;   // BOQ giá thuộc dự án ĐẤU THẦU → xuất ở 1.6 Báo giá (rà soát 18/12/2026, V2)
    const chon = [['hsgc', 'hsgc', 'Hồ sơ gia công'], ['bom', 'bom_sx', 'BOM sản xuất'], ['lc', 'bom_sx', 'List cắt nhôm']].filter(x => ME[x[1]]);
    const tron = chon.length ? `<div class="card" id="xt-card"><h2>⬇ Xuất trọn bộ hồ sơ đợt – 1 lần bấm</h2><div class="mut" style="margin-bottom:8px">Dựng tất cả file đã chọn của dự án <b>${esc(P.ten || '')}</b>, lưu vào <span class="m">12_WEB_BOC_TACH_ADP\\03_XUAT_HO_SO\\&lt;tên dự án&gt;_&lt;ngày giờ&gt;\\</span> rồi đổi sang PDF bằng Excel của máy (bản in giống Excel 100 %). Chạy bằng <b>CHAY_WEB_LOCAL.bat</b>; mở web cách khác thì file tải về thư mục Downloads.</div>
      <div class="bar">${chon.map(x => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-xt="${x[0]}" checked> ${x[2]}</label>`).join('')}<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="xt-pdf" checked> Kèm PDF (Excel)</label>${CHE_DO === 'gc' && !P.khoa ? `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="xt-ph" ${trangThai(P, 'gc').ma === 'DA_KIEM' ? '' : 'disabled'}> 🔒 Phát hành Rev ${revSau()} sau khi xuất${trangThai(P, 'gc').ma === 'DA_KIEM' ? '' : ' (cần 0 lỗi, 0 LỆCH)'}</label>` : P.khoa ? `<span class="pill tt tt-p">🔒 Đã phát hành Rev ${P.rev} – xuất lại bản đã phát hành</span>` : ''}</div>
      <div class="bar"><button class="btn pri" id="xt-go">⬇ Xuất trọn bộ</button><button class="btn" id="xt-mo" style="display:none">📂 Mở thư mục</button></div><div id="xt-tt" class="m" style="font-size:12px;line-height:1.6"></div></div>` : '';
    $('#tab-xuat').innerHTML = '<h1>Xuất Excel + PDF</h1><div class="sub">Xuất trọn bộ một lần ở khung đầu; cần riêng từng file thì dùng các mục bên dưới.</div>' + tron + '<h2 style="margin:16px 0 8px">Xuất từng file</h2>' + (html || '<div class="card mut">Tài khoản chưa được cấp quyền xuất file nào.</div>') + '<div class="card"><h2>Công cụ PDF bằng Excel (khi không chạy CHAY_WEB_LOCAL)</h2><div class="mut" style="margin-bottom:8px">Bấm đúp file: tự đổi các file Excel ADP mới tải trong Downloads sang PDF đặt cạnh file. Cần máy có Excel.</div><a class="btn" href="cong-cu/DOI_PDF_BANG_EXCEL.bat" download>⬇ Tải DOI_PDF_BANG_EXCEL.bat</a></div>';
    $('#tab-xuat').onclick = e => { if (e.target.closest('#xt-go')) { const ds = [...document.querySelectorAll('[data-xt]')].filter(x => x.checked).map(x => x.dataset.xt); xuatTronBo(ds, $('#xt-pdf').checked, !!($('#xt-ph') && $('#xt-ph').checked)); return; }
      if (e.target.closest('#xt-mo')) { fetch('api/mo-thu-muc?thu_muc=' + encodeURIComponent(xtThu), { method: 'POST' }); return; }
      const b = e.target.closest('[data-x]'); if (b) taiXuat(b.dataset.x, b.dataset.k); };
  }

  // ---------- kiểm tra / hướng dẫn ----------
  function renderKiemTra() {
    // Bảng điểm kiểu /bdck: thẻ HIT (đạt / cảnh báo / lỗi theo bộ cửa) + danh sách từng bộ, lỗi lên đầu
    const ds = TONG.cua.map(({ door, r }) => ({ door, loi: r.loi || [], cb: r.canh_bao || [] }));
    const nL = ds.filter(x => x.loi.length).length, nW = ds.filter(x => !x.loi.length && x.cb.length).length, nOk = ds.length - nL - nW;
    const pc = v => ds.length ? (v / ds.length * 100) : 0;
    const diem = ds.length ? Math.round(pc(nOk) + pc(nW) * 0.5) : 0;
    ds.sort((a, b) => (b.loi.length ? 2 : b.cb.length ? 1 : 0) - (a.loi.length ? 2 : a.cb.length ? 1 : 0) || String(a.door.ky_hieu).localeCompare(String(b.door.ky_hieu), 'vi', { numeric: true }));
    const chung = TONG.loi.length + TONG.canh_bao.length - ds.reduce((s, x) => s + x.loi.length + x.cb.length, 0);
    $('#tab-kiem-tra').innerHTML = `<h1>Kiểm tra</h1><div class="sub">Lỗi chặn và cảnh báo của từng bộ cửa. Điểm = % bộ đạt + ½ % bộ chỉ có cảnh báo.</div>
      <div class="card"><div class="the-hit"><div><span class="lb">ĐIỂM SẴN SÀNG</span><div class="so-lon" style="color:${nL ? 'var(--red3)' : nW ? 'var(--or)' : 'var(--gr)'}">${ds.length ? diem : '—'}<span style="font-size:var(--fs-so);letter-spacing:0;color:var(--mu)">${ds.length ? '/100' : ''}</span></div></div>
        <div class="ba"><div><span class="lb"><i class="cham" style="background:var(--x1)"></i>ĐẠT</span><b>${fmt(nOk)}</b></div><div><span class="lb"><i class="cham" style="background:var(--or)"></i>CẢNH BÁO</span><b>${fmt(nW)}</b></div><div><span class="lb"><i class="cham" style="background:var(--hit-r)"></i>LỖI CHẶN</span><b>${fmt(nL)}</b></div></div></div>
        <div class="hit"><i class="g" style="width:${pc(nOk)}%"></i><i class="o" style="width:${pc(nW)}%"></i><i class="r" style="width:${pc(nL)}%"></i>${ds.length ? '' : '<i class="x" style="width:100%"></i>'}</div>
        <div class="hit-dong">${fmt(ds.length)} BỘ CỬA · ${fmt(TONG.loi.length)} LỖI · ${fmt(TONG.canh_bao.length)} CẢNH BÁO</div></div>
      ${(() => { if (!window.ADPKiemQuyTac) return ''; const q = ADPKiemQuyTac.kiem(TONG), c = m => q.filter(x => x.muc === m).length, mau = { DAT: 'background:#3F7E78;color:#fff', LECH: 'background:#A9474F;color:#fff', KIEM: 'background:#F08C4B;color:#111' }, nhan = { DAT: 'ĐẠT', LECH: 'LỆCH', KIEM: 'KIỂM' };
        q.sort((a, b) => ({ LECH: 0, KIEM: 1, DAT: 2 })[a.muc] - ({ LECH: 0, KIEM: 1, DAT: 2 })[b.muc] || String(a.bo).localeCompare(String(b.bo), 'vi', { numeric: true }));
        return `<div class="card"><h2>Kiểm theo quy tắc anh đã chốt</h2><div class="mut" style="margin-bottom:8px">Bản lề theo cao cánh (> 2500 → 4 / cánh, < 2500 → 3) · tay chống cửa sổ hất DRAHO theo 490 / 1000 · cánh + lõi khoá theo chiều mở (C3303 / C3332) · mã nhôm có trong catalogue NCC. Chỉ báo, không tự sửa số.</div>
          <div class="bar"><span class="pill" style="${mau.LECH}">${c('LECH')} LỆCH</span><span class="pill" style="${mau.KIEM}">${c('KIEM')} KIỂM</span><span class="pill" style="${mau.DAT}">${c('DAT')} ĐẠT</span></div>
          ${c('LECH') ? '<div class="bar"><button class="btn pri" data-kt-tiep="1">→ Sửa lỗi tiếp theo</button><span class="mut">mở bộ có dòng LỆCH đầu tiên</span></div>' : ''}<div class="tw"><table data-loc="0"><thead><tr><th>Bộ</th><th>Điểm kiểm</th><th>Kết quả</th><th>Chi tiết</th><th>Thao tác</th></tr></thead><tbody>${q.map(x => `<tr><td><b>${esc(x.bo)}</b></td><td>${esc(x.diem)}</td><td><span class="pill" style="${mau[x.muc]}">${nhan[x.muc]}</span></td><td class="mut" style="min-width:320px">${esc(x.ct)}</td><td class="nw">${x.muc !== 'DAT' ? `<button class="btn sm" data-kt-mo="${esc(x.bo)}">Mở bộ</button>` : ''}${/đổi hệ dự án sang 55B/.test(x.ct) ? `<button class="btn sm pri" data-kt-he="55B" title="Đổi hệ dự án sang 55B – bản lề theo cao cánh (anh chốt 18/12/2026)">Sửa theo quy tắc</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mut">Chưa có bộ cửa.</td></tr>'}</tbody></table></div></div>`; })()}      <div class="card" style="padding:6px 8px">${ds.map(x => `<div class="diem"><span class="kh">${esc(x.door.ky_hieu)}</span><div class="nd">${x.loi.map(m => `<div class="e">✕ ${esc(m)}</div>`).join('')}${x.cb.map(m => `<div class="w">! ${esc(m)}</div>`).join('')}${!x.loi.length && !x.cb.length ? `<div>${esc(tenLoai(x.door))} · ${fmt(x.door.w)}×${fmt(x.door.h)} · SL ${x.door.sl}</div>` : ''}</div>${x.loi.length ? '<span class="pill e">Lỗi</span>' : x.cb.length ? '<span class="pill w">Cảnh báo</span>' : '<span class="pill ok">Đạt</span>'}</div>`).join('') || '<div class="diem"><span class="kh">—</span><div class="nd">Chưa có bộ cửa.</div><span class="pill">Chờ</span></div>'}</div>
      ${chung > 0 ? `<div class="card"><h2>Lỗi / cảnh báo chung</h2>${TONG.loi.filter(m => !ds.some(x => x.loi.includes(m))).map(m => `<div class="msg e">${esc(m)}</div>`).join('')}${TONG.canh_bao.filter(m => !ds.some(x => x.cb.includes(m))).map(m => `<div class="msg w">${esc(m)}</div>`).join('')}</div>` : ''}
      <div class="card"><h2>Phạm vi hiện hỗ trợ</h2><div class="mut">Hệ 55 / 55B (cửa sổ lùa, quay, hất; cửa đi quay; lưới ghép cửa + vách) · 65 ADAMAS · 93 lùa (fix, vòm, fix hông) · 93T lùa treo · 93F cánh fix · 120 LUXURY · 63 xếp trượt · mặt dựng 65 lộ / dấu đố · hệ tự khai báo ở 3.5. Bản lề sàn, lan can: <b>chưa chuyển</b> — vẫn dùng file chốt Excel.</div></div>`;
    $('#tab-kiem-tra').onclick = e => { const b = e.target.closest('button'); if (!b) return;   /* đợt 1 trải nghiệm: từ dòng kiểm tới thẳng bộ cửa */
      const moBo = ky => { const d = P.doors.find(x => String(x.ky_hieu) === String(ky)); if (!d) { toast('Không tìm thấy bộ ' + ky); return; } sel = d.id; show(CHE_DO === 'gc' ? 'bo-cua-gc' : 'bo-cua'); setTimeout(() => { const f = document.getElementById('form'); if (f) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); };
      if (b.dataset.ktMo) moBo(b.dataset.ktMo);
      else if (b.dataset.ktTiep) { const q = window.ADPKiemQuyTac ? ADPKiemQuyTac.kiem(TONG).filter(x => x.muc === 'LECH') : []; if (q.length) moBo(q[0].bo); }
      else if (b.dataset.ktHe) hoi('Đổi các bộ hệ 55 của dự án "' + (P.ten || '') + '" sang ' + b.dataset.ktHe + ' (hệ 55 + bản lề theo cao cánh, anh chốt 18/12/2026)? BOM tính lại; muốn trả lại thì chọn hệ 55 ở từng bộ / 1.1.', 'Đổi hệ').then(ok => { if (!ok) return; let n = 0; P.doors.forEach(d => { if (String(d.he || P.he) === '55') { d.he = b.dataset.ktHe; n++; } }); if (String(P.he) === '55') P.he = b.dataset.ktHe; recalc(); renderKiemTra(); toast('Đã đổi ' + n + ' bộ hệ 55 → ' + b.dataset.ktHe + (String(P.he) === b.dataset.ktHe ? ' (hệ dự án cũng ' + P.he + ')' : '')); });
    };
  }
  function renderHuongDan() {
    const M = (so, ten, nd) => `<tr><td class="nw m"><b>${so}</b></td><td class="nw"><b>${ten}</b></td><td>${nd}</td></tr>`;
    const B = (so, ten, nd) => `<div class="buoc-hd"><span class="m">${so}</span><div><b>${ten}</b><div class="mut">${nd}</div></div></div>`;
    $('#tab-huong-dan').innerHTML = `<h1>Hướng dẫn</h1><div class="sub">Phiên bản 0.14 · 18/12/2026 · chạy trên máy bằng <b>CHAY_WEB_LOCAL.bat</b> (cổng 8792) – mọi dữ liệu tự ghi vào file code <span class="m">02_BAN_MOI/data/</span>.</div>
      <div class="card"><h2>Luồng làm việc – từ báo giá đến xưởng</h2><div class="hd" style="display:grid;gap:8px">
        ${B('①', 'Tạo dự án đấu thầu', 'Menu 1 · ĐẤU THẦU › <b>＋ Thêm dự án</b>. Điền tên công trình, hệ (mặc định <b>55B</b>), kính, hãng phụ kiện. Mỗi nhóm giữ nhiều dự án; tên dự án đang mở hiện trên menu, các mục làm việc nằm bên trong.')}
        ${B('②', 'Nhập bộ cửa', '<b>1.2 Nhập &amp; bản vẽ</b>: dán <b>Delivery list OPERA</b> (tự đọc CDMQN-2C, CSMH-1C, VKCD.PM…) hoặc nhập Excel; hay thêm tay ở <b>1.3 Bộ cửa</b>. Mã mẫu tự sinh theo quy tắc KIỂU_HỆ_NCC.')}
        ${B('③', 'Kiểm tra', '<b>1.4 Kiểm tra</b>: lỗi chặn của file tính + <b>Kiểm theo quy tắc anh đã chốt</b> (bản lề theo cao cánh, tay chống cửa sổ hất, cánh + lõi khoá theo chiều mở, mã có trong catalogue NCC). Hết LỆCH mới báo giá / sản xuất.')}
        ${B('④', 'Báo giá', '<b>1.5 Báo giá</b>: giá vật tư × lợi nhuận × VAT, đơn giá lấy ở Thư viện 3.4; dòng thiếu giá được liệt kê. Xuất BOQ Excel + PDF.')}
        ${B('⑤', 'Chuyển sang sản xuất', 'Ở 1.1 bấm <b>→ Sản xuất</b> trên dòng dự án: chọn dự án đấu thầu, <b>tích bộ cửa của đợt</b>, chép thành dự án sản xuất mới (… – SX đợt n) hoặc cập nhật đợt đã chép (giữ list cắt 2.3, số HSGC). Chép MỘT CHIỀU – hồ sơ đấu thầu không đổi.')}
        ${B('⑥', 'Hồ sơ sản xuất', '2 · SẢN XUẤT › tên đợt: <b>2.2 Bộ cửa</b> → <b>2.3 Kiểm tra</b> → <b>2.4 BOM</b> → <b>2.5 Hồ sơ gia công</b> → <b>2.6 List cắt</b> (số cây đặt, tồn kho từ mục 4).')}
        ${B('⑦', 'Xuất trọn bộ', '<b>2.7 Xuất trọn bộ</b>: một lần bấm ra HSGC + BOM SX + List cắt (Excel) và PDF bằng Excel của máy, lưu ở <span class="m">12_WEB_BOC_TACH_ADP\\03_XUAT_HO_SO\\&lt;đợt&gt;_&lt;ngày giờ&gt;</span>; nút Mở thư mục.')}
        ${B('⑧', 'Kho', '<b>4.1</b>: phiếu xuất theo list cắt / BOM của đợt, phiếu nhập DC sau cắt; tồn kho quay về list cắt đợt sau.')}
      </div></div>
      <div class="card"><h2>Các mục</h2><div class="tw"><table data-loc="0"><tbody>
        ${M('1.1 · 2.1', 'Dự án', 'Danh sách dự án của nhóm (▸ bung xem bộ cửa nhiều dự án cùng lúc · Mở · Nhân bản · Xoá · → Sản xuất) + thông tin dự án đang mở. 2.1 có khung "Lấy bộ cửa từ dự án đấu thầu".')}
        ${M('1.2', 'Nhập & bản vẽ', '0. Dán Delivery list OPERA · 1. Nhập Excel khai báo · 2. Bản vẽ đính kèm · 3. Đối soát BOQ bản vẽ (khớp / lệch / thiếu / thừa).')}
        ${M('1.3 · 2.2', 'Bộ cửa', 'Cửa sổ lùa, sổ quay / hất, cửa đi quay (chia ô trong cánh), lưới nhiều ô (ghép cửa / vách). Mã mẫu tự sinh, thêm đặc điểm (KTD, VU, PM…) hoặc sửa tay; hình mặt đứng kiểu bản vẽ.')}
        ${M('1.4 · 2.3', 'Kiểm tra', 'Điểm sẵn sàng, lỗi / cảnh báo từng bộ + bảng kiểm theo quy tắc đã chốt (ĐẠT / LỆCH / KIỂM).')}
        ${M('1.5', 'Báo giá', 'BOQ có công thức sống, % lợi nhuận, VAT; dòng thiếu giá không tự điền.')}
        ${M('2.4 · 2.5', 'BOM · Hồ sơ gia công', 'Tổng hợp nhôm / kính / phụ kiện, đề nghị xuất kho, phiếu gia công từng bộ, danh mục profile có mặt cắt NCC + kích thước + nguồn catalogue.')}
        ${M('2.6', 'List cắt', 'Tối ưu cắt code v8: mạch cắt, chừa đầu, dải 3500–7000 tự chọn (đã đặt thì theo đơn), số cây đặt / TỒN, list cắt đồ họa, đơn đặt nhôm, DC.')}
        ${M('2.7', 'Xuất', 'Xuất trọn bộ 1 lần bấm (Excel + PDF vào thư mục đợt) hoặc từng file.')}
        ${M('3.1', 'Profile nhôm', 'TOÀN BỘ catalogue Việt Pháp (mặt cắt NCC, dim, nguồn: catalogue năm nào – trang mấy); thêm mã mới bằng tay / DXF / ảnh; đối chiếu NCC.')}
        ${M('3.2 · 3.3 · 3.4', 'Kính · Phụ kiện · Đơn giá', 'Danh mục dùng chung, form chuẩn nhập / xuất Excel (cột * khoá, dòng mẫu không tính).')}
        ${M('3.5', 'Hệ nhôm · công thức', 'Hệ dùng chung mọi dự án. 55 = file chốt (chỉ đọc); 55B = 55 + bản lề theo cao cánh (mặc định dự án mới).')}
        ${M('3.6', 'Quy tắc kiểm tra', 'Ngưỡng / mã của các quy tắc đã chốt – nằm trong file code data/thu-vien-data.js, sửa ở đây là ghi vào code.')}
        ${M('4.1', 'Kho', 'Phiếu nhập / xuất, tồn theo mã + dài cây, báo cáo 1 dự án hoặc toàn bộ.')}
        ${M('5.1', 'Quản trị · dữ liệu', 'Quyền tài khoản; trạng thái các file code (du-an-data.js, thu-vien-data.js, kho-data.js); sao lưu / khôi phục.')}
      </tbody></table></div></div>
      <div class="card"><h2>Phím tắt</h2><div class="hd"><b>Ctrl + K</b> bảng lệnh (gõ tên mục, ký hiệu cửa, mã nhôm – không dấu cũng được) · <b>Alt + 1…0</b> nhảy mục · nút ◐ đổi nền sáng / tối · mọi bảng có hàng «▾ Lọc» như Excel.</div></div>
      <div class="card"><h2>Nguyên tắc số liệu</h2><div class="hd">Mã nhôm theo catalogue NCC (Việt Pháp / Nam Sung) – mã không có trong catalogue thì báo, không tự thay. Không tự điền đơn giá. Excel xuất ra luôn có công thức để kiểm tra. Điểm ghi <b>CHỜ XÁC NHẬN</b> chưa được anh Hậu chốt.</div></div>`;
  }
  /* DANH SÁCH HỆ MỘT NGUỒN (đợt 1, 21/12/2026): heOptsTV = đủ hệ dựng sẵn; 1.1 hiện đủ, hệ riêng (63 / 93T / 93F / 120 / MD65 / lùa 93) chỉ chọn ở từng bộ nên mờ – tránh đặt mặc định dự án làm hỏng bộ quay / hất */
  function heOptsDuAn() { const chung = new Set(heOpts().map(x => String(x[0]))); return heOptsTV().map(o => [o[0], o[1], !chung.has(String(o[0]))]).concat(heOpts().filter(x => !heOptsTV().some(o => String(o[0]) === String(x[0]))).map(x => [x[0], x[1], false])); }
  function heOpts() { return [['55', '55 - Việt Pháp SHAL hệ 55'], ['65', '65 - ADAMAS C65 (Việt Pháp ADM65, CMECH)']].concat((P.he_list || []).filter(h => h.id !== '65').map(h => [h.id, h.id + ' - ' + h.ten])); }
  /* HỆ 65 ADAMAS C65 (anh "Làm hệ 65" 21/12/2026, lớp tính js/he65.js, 0 lệch 17 tổ hợp macro): đổi sang hệ 65 → phụ kiện CMECH, thanh nối ADM6513, ngưỡng mặc định Không */
  const coKhoi = (d, lo) => d.loai === lo || (d.loai === 'LUOI' && d.luoi && Object.values(d.luoi.blocks || {}).some(b => b && b.loai === lo));
  function heDoi(d) { if (String(d.he) !== '65') return; d.pk = 'CMECH';
    if (d.luoi) { d.luoi.jc = (d.luoi.jc || []).map(() => 'ADM6513'); d.luoi.jr = (d.luoi.jr || []).map(() => 'ADM6513'); }
    if (coKhoi(d, 'DQ') && d.nguong !== '0' && d.nguong !== '1') d.nguong = '0'; }
  function he65Html(d, r, inp, sel_) { if (String(d.he) !== '65') return ''; const b = (r && r.bien) || {};
    return `<div class="fd-nhom">Hệ 65 ADAMAS C65 · CMECH Class A</div>
      ${coKhoi(d, 'DQ') ? sel_('nguong', 'Ngưỡng cửa đi', [['0', 'Không ngưỡng (thanh chân cánh ADM6510 + phớt)'], ['1', 'Có ngưỡng ADM6510']]) : ''}
      ${inp('day_kinh', 'Dày kính (mm) – chọn nẹp', 'number', 'placeholder="trống = theo loại kính"')}
      ${coKhoi(d, 'SQ') ? inp('ttn', 'Cao tim tay nắm cửa sổ (mm, từ mép dưới cánh)', 'number', 'placeholder="trống = giữa cánh"') : ''}
      ${b.NEP ? `<div style="grid-column:span 3" class="mut">Nẹp kính <b>${esc(b.NEP)}</b> (dày kính ${esc(b.DAYK)} mm: ≤ 15 ADM6514 · ≤ 24 ADM6515 · ≤ 32 ADM6516) · thanh nối ADM6513 (2 khung riêng cách 1,5) · ${b.NGUONG === '1' ? 'có ngưỡng' : 'không ngưỡng'}</div>` : ''}`; }

  // ---------- hệ nhôm ----------
  function renderHeNhom() { ADPHe.render($('#tab-he-nhom'), { P, D, recalc: () => { recalc(); }, toast, download }); }

  // ---------- nhập Excel + bản vẽ + đối soát BOQ ----------
  let xemOpera = null; let xemNhap = null;
  function renderBanVe() {
    P.ban_ve = P.ban_ve || []; P.boq_bv = P.boq_bv || [];
    const ds = ADPNhap.doiSoat(P, TONG);
    const cnt = t => ds.filter(x => x.tt === t).length;
    const pv = xemNhap ? `<div class="card"><h2>Xem trước: ${esc(xemNhap.ten)} (${xemNhap.rows.length} dòng)</h2><div class="tw" style="max-height:320px"><table><thead><tr><th>Dòng</th><th>Ký hiệu</th><th>Loại</th><th class="n">W×H</th><th class="n">SL</th><th>Trạng thái</th></tr></thead><tbody>${xemNhap.rows.map(r => `<tr><td>${r.dong}</td><td><b>${esc(r.door.ky_hieu)}</b></td><td>${esc(r.door.loai)}</td><td class="n">${fmt(r.door.w)}×${fmt(r.door.h)}</td><td class="n">${r.door.sl}</td><td>${r.loi.length ? '<span class="pill e">Lỗi</span> ' + r.loi.map(esc).join('; ') : '<span class="pill ok">Đạt</span>'}${r.ghi.length ? ' <span class="pill w">Chú ý</span> ' + r.ghi.map(esc).join('; ') : ''}${r.tinh ? ' <span class="pill e">Tính lỗi</span> ' + r.tinh.map(esc).join('; ') : ''}</td></tr>`).join('')}</tbody></table></div>
      <div class="bar"><button class="btn pri" id="n-vao">Nhập ${xemNhap.rows.filter(r => !r.loi.length).length} dòng hợp lệ vào bóc tách</button><label style="display:flex;gap:6px;align-items:center;color:var(--ink);font-size:13px"><input type="checkbox" id="n-thay" checked style="width:auto"> Trùng ký hiệu thì thay thế bộ cũ</label><button class="btn" id="n-huy">Huỷ</button></div></div>` : '';
    const dsHtml = ds.length ? `<div class="kpi"><div><b>${cnt('KHỚP')}</b><span>khớp</span></div><div><b>${cnt('LỆCH')}</b><span>lệch</span></div><div><b>${cnt('THIẾU')}</b><span>thiếu trong bóc tách</span></div><div><b>${cnt('THỪA')}</b><span>thừa so với BOQ</span></div></div>
      <div class="tw"><table><thead><tr><th class="n" style="width:40px">STT</th><th>Ký hiệu</th><th>BOQ bản vẽ (W×H, SL)</th><th>Bóc tách PM (W×H, SL)</th><th>Kết quả</th><th>Ghi chú</th></tr></thead><tbody>${ds.map((x, iSTT) => `<tr><td class="n m">${iSTT + 1}</td><td><b>${esc(x.k)}</b></td><td>${x.b ? fmt(x.b.w) + '×' + fmt(x.b.h) + ', ' + fmt(x.b.sl) : '—'}</td><td>${x.d ? fmt(x.d.w) + '×' + fmt(x.d.h) + ', ' + fmt(x.d.sl) : '—'}</td><td><span class="pill ${x.tt === 'KHỚP' ? 'ok' : x.tt === 'LỆCH' ? 'w' : 'e'}">${x.tt}</span></td><td>${esc(x.ghi)}</td></tr>`).join('')}</tbody></table></div>
      <div class="bar"><button class="btn pri" id="b-dung">Dựng bóc tách cho dòng THIẾU</button><button class="btn" id="b-sua">Sửa kích thước / SL bóc tách theo BOQ (dòng LỆCH)</button></div>` : '<div class="mut">Chưa có BOQ bản vẽ. Nhập bằng Excel hoặc thêm dòng.</div>';
    $('#tab-ban-ve').innerHTML = `<h1>Nhập Excel &amp; bản vẽ</h1><div class="sub">Khai báo bộ cửa hàng loạt bằng Excel, đính kèm bản vẽ, đối soát BOQ bản vẽ với bóc tách.</div>
      <div class="card" id="op-card"><h2>0. Dán Delivery list OPERA → tự tạo bộ cửa</h2><div class="mut" style="margin-bottom:8px">Copy bảng <b>Delivery list</b> của OPERA (Item No. · Name · Color · W mm × H mm · Qty) rồi dán vào ô dưới. Web tự đọc tên mẫu (CDMQN-2C, CSMH-1C, VKCD.PM, VOM.VKCD…) ra loại cửa, số cánh, chiều mở, đặc điểm mã mẫu; hệ, độ dày, kính, phụ kiện lấy theo Thông tin dự án.</div>
        <textarea id="op-dan" rows="5" placeholder="T1.D2.Sx   CDMQN-1C   Color:   895 mm ×  2402 mm   1" style="width:100%;font-family:JBM,Consolas,monospace;font-size:12px">${esc(xemOpera ? xemOpera.text : '')}</textarea>
        <div class="bar"><button class="btn pri" id="op-doc">Đọc danh sách</button>${xemOpera ? '<button class="btn" id="op-huy">Xoá</button>' : ''}</div>
        ${xemOpera ? (xemOpera.rows.length ? `<div class="tw"><table data-loc="0"><thead><tr><th style="width:30px"></th><th>Item OPERA</th><th>Tên OPERA</th><th>→ Loại web</th><th>Mã mẫu</th><th class="n">W×H</th><th class="n">Cánh</th><th class="n">SL</th><th>Trạng thái</th></tr></thead><tbody>${xemOpera.rows.map((r, i) => `<tr><td><input type="checkbox" data-op="${i}" ${r.chon ? 'checked' : ''} ${r.door ? '' : 'disabled'}></td><td class="m">${esc(r.item)}</td><td class="m nw"><b>${esc(r.ten)}</b></td><td>${r.door ? esc(tenLoai(r.door)) + (r.door.mo ? ' · ' + (r.door.mo === 'VAO' ? 'mở vào' : 'mở ra') : '') : '—'}</td><td class="m">${r.door ? esc(maMau(r.door)) : ''}</td><td class="n m">${fmt(r.w)}×${fmt(r.h)}</td><td class="n m">${r.door ? r.door.nc : ''}</td><td class="n m">${r.sl}</td><td style="min-width:320px">${r.loi ? `<span class="pill" style="background:#A9474F;color:#fff">nhập tay</span> <span class="mut">${esc(r.loi)}</span>` : r.canh.length ? `<span class="pill" style="background:#F08C4B;color:#111">kiểm</span> <span class="mut">${esc(r.canh.join(' · '))}</span>` : '<span class="pill ok">đọc được</span>'}${r.trung ? ' <span class="mut">· trùng ký hiệu ' + esc(r.ky_hieu) + ' trong dự án</span>' : ''}</td></tr>`).join('')}</tbody></table></div>
        <div class="bar"><button class="btn pri" id="op-vao">＋ Thêm ${xemOpera.rows.filter(r => r.chon && r.door).length} bộ vào dự án "${esc(P.ten || '')}"</button><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="op-thay"> Ghi đè bộ trùng ký hiệu</label></div>` : '<div class="msg w">Không thấy dòng nào có dạng "… W mm × H mm SL". Kiểm lại bảng đã dán.</div>') : ''}</div>      <div class="card"><h2>1. Nhập file Excel khai báo cửa</h2><div class="mut" style="margin-bottom:8px">Không nhập bản vẽ thì khai báo đầy đủ trong 1 file Excel; PM tự dựng bóc tách cho từng mã. Tải file mẫu, điền, rồi chọn lại ở đây.</div>
        <div class="bar"><button class="btn" id="n-mau">⬇ Tải file mẫu (.xlsx)</button><label class="btn pri" style="margin:0">⬆ Chọn file Excel khai báo<input type="file" id="n-file" accept=".xlsx" hidden></label></div></div>
      ${pv}
      <div class="card"><h2>2. Bản vẽ đính kèm</h2><div class="bar"><label class="btn pri" style="margin:0">⬆ Tải bản vẽ lên (PDF, ảnh, DWG…)<input type="file" id="v-file" multiple hidden></label></div>
        <div class="msg w">Đọc bản vẽ <b>tự động</b> (nhận diện cửa, kích thước, số lượng, chọn hệ nhôm) cần dịch vụ máy chủ / AI nên CHƯA bật ở bản thử. Hiện tại: tải bản vẽ lên để xem cùng lúc, rồi nhập BOQ từ bản vẽ ở mục 3 (Excel hoặc gõ tay). Bản máy chủ sẽ thêm đọc tự động và cần anh duyệt trước khi triển khai.</div>
        <div class="tw"><table><thead><tr><th>Tệp</th><th class="n">KB</th><th>Tải lúc</th><th></th></tr></thead><tbody>${P.ban_ve.map(f => `<tr><td>${esc(f.ten)}</td><td class="n">${fmt(f.kb)}</td><td>${esc(f.luc)}</td><td><button class="btn sm" data-xem="${f.id}">Xem / tải</button> <button class="btn sm dan" data-xv="${f.id}">✕</button></td></tr>`).join('') || '<tr><td colspan="4" class="mut">Chưa có bản vẽ.</td></tr>'}</tbody></table></div><div id="v-xem"></div></div>
      <div class="card"><h2>3. BOQ từ bản vẽ &amp; đối soát</h2><div class="bar"><label class="btn" style="margin:0">⬆ Nhập BOQ bản vẽ (Excel, cùng cột file mẫu)<input type="file" id="b-file" accept=".xlsx" hidden></label><button class="btn" id="b-them">+ Thêm dòng</button><button class="btn dan" id="b-xoa">Xoá BOQ</button>
        <select id="b-he">${heOpts().map(o => `<option value="${esc(o[0])}" ${P.he === o[0] ? 'selected' : ''}>Hệ dựng: ${esc(o[1])}</option>`).join('')}</select></div>
        <div class="tw"><table><thead><tr><th class="n" style="width:40px">STT</th><th>Ký hiệu</th><th>Loại</th><th class="n">W</th><th class="n">H</th><th class="n">SL</th><th>Ghi chú</th><th></th></tr></thead><tbody>${P.boq_bv.map((b, i) => `<tr><td class="n m">${i + 1}</td>${['ky_hieu', 'loai', 'w', 'h', 'sl', 'ghi_chu'].map(k => `<td><input data-b="${i}:${k}" value="${esc(b[k])}" style="min-width:${k === 'ghi_chu' ? 160 : 70}px"></td>`).join('')}<td><button class="btn sm dan" data-xb="${i}">✕</button></td></tr>`).join('') || '<tr><td colspan="8" class="mut">Chưa có dòng BOQ.</td></tr>'}</tbody></table></div>${dsHtml}</div>`;
    // ---- 0. Delivery list OPERA (js/opera-list.js)
    $('#op-doc').onclick = () => { const text = $('#op-dan').value; const rows = window.ADPOperaList ? ADPOperaList.phanTich(text, { P, newDoor, kinhDs: kinhDs() }) : [];
      rows.forEach(r => { r.trung = P.doors.some(d => String(d.ky_hieu).toUpperCase() === String(r.ky_hieu).toUpperCase()); r.chon = !!r.door && !r.trung; }); xemOpera = { text, rows }; renderBanVe(); };
    if ($('#op-huy')) $('#op-huy').onclick = () => { xemOpera = null; renderBanVe(); };
    if ($('#op-card')) $('#op-card').onchange = e => { const i = e.target.dataset.op; if (i != null && xemOpera) { xemOpera.rows[+i].chon = e.target.checked; renderBanVe(); } };
    if ($('#op-vao')) $('#op-vao').onclick = () => { const thay = $('#op-thay').checked; let n = 0, bo = 0;
      for (const r of xemOpera.rows) { if (!r.chon || !r.door) continue; const k = P.doors.findIndex(d => String(d.ky_hieu).toUpperCase() === String(r.ky_hieu).toUpperCase());
        if (k >= 0) { if (!thay) { bo++; continue; } r.door.id = P.doors[k].id; P.doors[k] = r.door; } else P.doors.push(r.door); n++; }
      xemOpera = null; save(); recalc(); renderAll(); toast('Đã thêm ' + n + ' bộ từ Delivery list OPERA' + (bo ? ' · bỏ ' + bo + ' bộ trùng ký hiệu' : '')); };    const el = $('#tab-ban-ve');
    $('#n-mau').onclick = () => { const b = ADPNhap.mauXlsx(ADPXlsx); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = 'Mau_khai_bao_cua_ADP.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    const phanTich = async (file) => {
      const sh = await ADPNhap.docXlsx(await file.arrayBuffer()), ten = Object.keys(sh).find(n => /^NHAP$/i.test(n.trim())) || Object.keys(sh).find(n => /KHAI|BOQ|NHAP|CUA/i.test(n)) || Object.keys(sh)[0];
      const rows = ADPNhap.docBang(sh[ten]);
      const ctx = { E, kinhList: kinhDs() };
      return rows.map(({ o, dong }) => { const r = ADPNhap.dongThanhCua(o, P, ctx); r.dong = dong; r.o = o;
        if (!r.loi.length) { const t = E.tinhBoCua(r.door, E.dataChoHe(P, D, r.door.he)); if (t.loi.length) r.tinh = t.loi; } return r; });
    };
    $('#n-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { xemNhap = { ten: f.name, rows: await phanTich(f) }; renderBanVe(); } catch (x) { bao('Không đọc được file: ' + x.message); } };
    if ($('#n-vao')) {
      $('#n-huy').onclick = () => { xemNhap = null; renderBanVe(); };
      $('#n-vao').onclick = () => { const thay = $('#n-thay').checked; let n = 0; for (const r of xemNhap.rows) { if (r.loi.length) continue; const i = P.doors.findIndex(d => String(d.ky_hieu).toUpperCase() === r.door.ky_hieu.toUpperCase()); if (i >= 0 && thay) P.doors[i] = Object.assign(r.door, { id: P.doors[i].id }); else P.doors.push(r.door); n++; } xemNhap = null; recalc(); renderAll(); show('ban-ve'); toast('Đã nhập ' + n + ' bộ cửa'); };
    }
    $('#v-file').onchange = async e => { for (const f of e.target.files) { const id = uid(); await ADPNhap.luuTep(id, f); P.ban_ve.push({ id, ten: f.name, kb: Math.round(f.size / 1024), loai: f.type, luc: new Date().toLocaleString('vi-VN') }); } save(); renderBanVe(); };
    el.onclick = async e => {
      const x = e.target.closest('[data-xem]'); if (x) { const f = P.ban_ve.find(v => v.id === x.dataset.xem), b = await ADPNhap.layTep(f.id); if (!b) { bao('Tệp không còn trong trình duyệt này.'); return; } const u = URL.createObjectURL(b);
        $('#v-xem').innerHTML = /^image\//.test(f.loai) ? `<img src="${u}" style="max-width:100%;margin-top:10px">` : /pdf/.test(f.loai) ? `<iframe src="${u}" style="width:100%;height:70vh;margin-top:10px;border:1px solid var(--line)"></iframe>` : `<a class="btn" href="${u}" download="${esc(f.ten)}" style="margin-top:10px">⬇ Tải ${esc(f.ten)}</a>`; return; }
      const v = e.target.closest('[data-xv]'); if (v && await hoi('Xoá bản vẽ này khỏi dự án?', 'Xoá bản vẽ')) { await ADPNhap.xoaTep(v.dataset.xv); P.ban_ve = P.ban_ve.filter(f => f.id !== v.dataset.xv); save(); renderBanVe(); return; }
      const xb = e.target.closest('[data-xb]'); if (xb) { P.boq_bv.splice(+xb.dataset.xb, 1); save(); renderBanVe(); }
    };
    el.onchange = e => { const t = e.target; if (!t.dataset.b) return; const [i, k] = t.dataset.b.split(':'); P.boq_bv[+i][k] = t.value; save(); renderBanVe(); };
    $('#b-them').onclick = () => { P.boq_bv.push({ ky_hieu: '', loai: '', w: '', h: '', sl: 1, ghi_chu: '' }); save(); renderBanVe(); };
    $('#b-xoa').onclick = async () => { if (await hoi('Xoá toàn bộ BOQ bản vẽ?', 'Xoá hết')) { P.boq_bv = []; save(); renderBanVe(); } };
    $('#b-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const rs = await phanTich(f); P.boq_bv = rs.map(r => ({ ky_hieu: r.o.ky_hieu, loai: String(r.o.loai || '').toUpperCase(), w: r.o.w, h: r.o.h, sl: r.o.sl === '' ? 1 : r.o.sl, ghi_chu: r.o.ghi_chu || '', o: r.o })); save(); renderBanVe(); toast('Đã nhập ' + rs.length + ' dòng BOQ'); } catch (x) { bao('Không đọc được file: ' + x.message); } };
    const dungDoor = b => { const o = Object.assign({}, b.o || {}, { ky_hieu: b.ky_hieu, loai: b.loai || (b.o && b.o.loai) || '', w: b.w, h: b.h, sl: b.sl, he: $('#b-he').value }); return ADPNhap.dongThanhCua(o, P, { E, kinhList: kinhDs() }); };
    if ($('#b-dung')) {
      $('#b-dung').onclick = () => { let n = 0; const loi = []; for (const x of ds.filter(y => y.tt === 'THIẾU')) { const r = dungDoor(x.b); if (r.loi.length) loi.push(x.k + ': ' + r.loi.join('; ')); else { P.doors.push(r.door); n++; } } recalc(); renderAll(); show('ban-ve'); toast('Đã dựng ' + n + ' bộ cửa' + (loi.length ? '; ' + loi.length + ' dòng lỗi' : '')); if (loi.length) bao('Dòng chưa dựng được:\n' + loi.join('\n')); };
      $('#b-sua').onclick = () => { let n = 0; for (const x of ds.filter(y => y.tt === 'LỆCH')) { if (Number(x.b.w) > 0) x.d.w = Number(x.b.w); if (Number(x.b.h) > 0) x.d.h = Number(x.b.h); if (Number(x.b.sl) >= 1) x.d.sl = Number(x.b.sl); n++; } recalc(); renderAll(); show('ban-ve'); toast('Đã sửa ' + n + ' bộ cửa theo BOQ'); };
    }
  }

  // 2.1 chưa có dự án gia công: chọn tạo mới hoặc chép từ đấu thầu (chép MỘT CHIỀU, đấu thầu không đổi)
  // NHIỀU DỰ ÁN SẢN XUẤT (18/12/2026): chép từ đấu thầu / tạo mới KHÔNG thay dự án sản xuất khác – dự án cũ ở lại danh sách 2.1.
  //   Chép lại cùng một dự án đấu thầu thì thay đúng dự án sản xuất đã chép từ nó (id 'gc_' + id đấu thầu), có hỏi trước.
  async function chepTuThau() {
    const id = 'gc_' + (PT.id || uid()), cu = DS.gc[id];
    if (cu && !await hoi('Dự án sản xuất "' + (cu.ten || '') + '" đã chép từ dự án đấu thầu này. Chép lại sẽ thay dữ liệu của RIÊNG dự án sản xuất đó (các dự án sản xuất khác và hồ sơ đấu thầu không đổi). Tiếp tục?', 'Chép lại')) return;
    if (CHE_DO === 'gc') { save(); CHE_DO = 'thau'; P = PT; }
    if (PG) vaoKho('gc', PG);
    const x = JSON.parse(JSON.stringify(PT)); x.id = id; x.nguon_thau = PT.ten || '(chưa đặt tên)'; x.chep_luc = new Date().toLocaleString('vi-VN');
    PG = Object.assign(blank(), x); vaoKho('gc', PG); localStorage.setItem(KEY_GC, JSON.stringify(PG)); daGhi(); show('du-an-gc'); toast('Đã chép sang Sản xuất – dự án sản xuất khác vẫn giữ trong danh sách');
  }
  function taoMoiGC() { if (CHE_DO === 'gc') { save(); CHE_DO = 'thau'; P = PT; } if (PG) vaoKho('gc', PG);
    PG = Object.assign(blank(), { id: uid(), ten: 'Dự án sản xuất mới' }); vaoKho('gc', PG); localStorage.setItem(KEY_GC, JSON.stringify(PG)); daGhi(); show('du-an-gc'); toast('Đã tạo dự án sản xuất mới – dự án cũ vẫn trong danh sách'); }
  // nút ＋ Thêm dự án trên menu (anh yêu cầu 18/12/2026): nhóm Đấu thầu / Sản xuất
  function themDuAnMenu(m) { if (m === 'gc') { if (!PG) { taoMoiGC(); return; } show('du-an-gc'); taoDuAn(); } else { show('du-an'); taoDuAn(); } }
  // ===== CHÉP ĐẤU THẦU → SẢN XUẤT (anh yêu cầu 18/12/2026: trình bày khoa học, logic) =====
  //  B1 chọn dự án đấu thầu · B2 tích bộ cửa đưa vào đợt sản xuất · B3 tạo dự án sản xuất mới (đợt n) HOẶC cập nhật dự án sản xuất đã chép từ nó
  //  Cập nhật: thay bộ cửa theo đấu thầu, GIỮ dữ liệu riêng sản xuất (định mức / list cắt 2.3, số HSGC, tầng / đợt, người lập).
  const chep = { id: null, bo: null, boCua: null, kieu: 'moi', dich: '', ten: '' };
  const lucVN = v => { if (!v) return ''; const d = new Date(v); return isNaN(d) ? String(v) : d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }); };
  // dấu vân bộ cửa đã chép: so nội dung đúng các bộ đã chép (không so giờ)
  const kyBo = ds => { const s = JSON.stringify(ds || []); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  const doiSau = g => { const t = g && g.nguon_thau_id && DS.thau[g.nguon_thau_id]; if (!t || !g.nguon_ky || !g.chep_ids) return false; return kyBo((t.doors || []).filter(d => g.chep_ids.includes(d.id))) !== g.nguon_ky; };
  function chepHtml() {
    const ds = Object.values(DS.thau).sort((a, b) => String(b.sua_luc || '').localeCompare(String(a.sua_luc || ''))); if (!ds.length) return '';
    if (!chep.id || !DS.thau[chep.id]) chep.id = (PT && DS.thau[PT.id] ? PT.id : ds[0].id);
    const t = DS.thau[chep.id], doors = t.doors || [], daChep = Object.values(DS.gc).filter(g => g.nguon_thau_id === t.id);
    if (chep.boCua !== chep.id) { chep.bo = new Set(doors.map(d => d.id)); chep.boCua = chep.id; chep.kieu = 'moi'; chep.dich = daChep[0] ? daChep[0].id : ''; chep.ten = (t.ten || 'Dự án') + ' – SX đợt ' + (daChep.length + 1); }
    if (chep.kieu === 'capnhat' && !DS.gc[chep.dich]) chep.kieu = 'moi';
    const n = doors.filter(d => chep.bo.has(d.id)).length, sl = doors.filter(d => chep.bo.has(d.id)).reduce((s, d) => s + (Number(d.sl) || 1), 0);
    return `<div class="card" id="sx-chep"><h2>⧉ Lấy bộ cửa từ dự án đấu thầu sang sản xuất</h2><div class="mut" style="margin-bottom:8px">Chép MỘT CHIỀU – hồ sơ đấu thầu không bị sửa. Mỗi lần chép = 1 đợt sản xuất.</div>
      <div class="grid g3"><div><label>① Dự án đấu thầu</label><select data-c="thau">${ds.map(x => `<option value="${esc(x.id)}" ${x.id === chep.id ? 'selected' : ''}>${esc(x.ten || '(chưa đặt tên)')} · ${(x.doors || []).length} bộ</option>`).join('')}</select></div>
        <div><label>③ Chép thành</label><select data-c="kieu"><option value="moi" ${chep.kieu === 'moi' ? 'selected' : ''}>Dự án sản xuất MỚI</option>${daChep.length ? `<option value="capnhat" ${chep.kieu === 'capnhat' ? 'selected' : ''}>Cập nhật dự án sản xuất đã chép</option>` : ''}</select></div>
        <div>${chep.kieu === 'capnhat' ? `<label>Dự án sản xuất được cập nhật</label><select data-c="dich">${daChep.map(g => `<option value="${esc(g.id)}" ${g.id === chep.dich ? 'selected' : ''}>${esc(g.ten)} · chép ${esc(lucVN(g.chep_luc))}</option>`).join('')}</select>` : `<label>Tên dự án sản xuất</label><input data-c="ten" value="${esc(chep.ten)}">`}</div></div>
      <label style="margin-top:10px;display:block">② Bộ cửa đưa vào đợt sản xuất (${n}/${doors.length} mẫu · ${sl} bộ)</label>
      <div class="tw"><table data-loc="0"><thead><tr><th style="width:34px"><input type="checkbox" data-c="tatca" ${n === doors.length && n ? 'checked' : ''}></th><th class="n" style="width:40px">STT</th><th>Ký hiệu</th><th>Mã mẫu</th><th>Loại</th><th class="n">W×H</th><th class="n">Cánh</th><th class="n">SL</th><th>Phụ kiện</th><th>Ghi chú</th></tr></thead><tbody>
      ${doors.map((d, iSTT) => `<tr><td><input type="checkbox" data-cb="${esc(d.id)}" ${chep.bo.has(d.id) ? 'checked' : ''}></td><td class="n m">${iSTT + 1}</td><td><b>${esc(d.ky_hieu)}</b></td><td class="m">${esc(window.ADPMaMau ? ADPMaMau.ma(d, t) : '')}</td><td>${esc(tenLoai(d))}</td><td class="n m">${fmt(d.w)}×${fmt(d.h)}</td><td class="n m">${d.nc || ''}</td><td class="n m">${d.sl || 1}</td><td class="m">${esc(d.pk || '')}</td><td class="mut">${esc(d.ghi_chu || '')}</td></tr>`).join('') || '<tr><td colspan="9" class="mut">Dự án này chưa có bộ cửa.</td></tr>'}</tbody></table></div>
      ${daChep.length ? `<div class="mut" style="margin-top:6px">Đã chép từ dự án này: ${daChep.map(g => `<b>${esc(g.ten)}</b> (${(g.doors || []).length} bộ, ${esc(lucVN(g.chep_luc))}${doiSau(g) ? ' – <span class="canh-sua">đấu thầu đã sửa sau lần chép</span>' : ''})`).join(' · ')}</div>` : ''}
      <div class="bar" style="margin-top:10px"><button class="btn pri" data-c="go" ${n ? '' : 'disabled'}>${chep.kieu === 'capnhat' ? '⟳ Cập nhật dự án sản xuất' : '⧉ Chép sang sản xuất'} (${n} mẫu)</button></div></div>`;
  }
  async function chepSangSX() {
    const t = DS.thau[chep.id]; if (!t) return; const doors = (t.doors || []).filter(d => chep.bo.has(d.id)); if (!doors.length) { bao('Chọn ít nhất 1 bộ cửa.'); return; }
    const x = JSON.parse(JSON.stringify(t)); x.doors = JSON.parse(JSON.stringify(doors)); x.nguon_thau = t.ten || '(chưa đặt tên)'; x.nguon_thau_id = t.id; x.chep_luc = new Date().toISOString(); x.chep_bo = doors.map(d => d.ky_hieu); x.chep_ids = doors.map(d => d.id); x.nguon_ky = kyBo(doors);
    if (chep.kieu === 'capnhat' && DS.gc[chep.dich]) { const g = DS.gc[chep.dich];
      if (g.khoa) { bao('Dự án sản xuất \u0022' + (g.ten || '') + '\u0022 đã phát hành Rev ' + g.rev + ' và đang khoá. Mở dự án đó, bấm Mở sửa đổi (ghi lý do) rồi mới cập nhật – hoặc chép thành đợt mới.'); return; }
      if (!await hoi('Cập nhật dự án sản xuất "' + (g.ten || '') + '" theo đấu thầu "' + x.nguon_thau + '" (' + doors.length + ' mẫu)? Bộ cửa sẽ thay theo đấu thầu; định mức / list cắt 2.3, số HSGC, tầng / đợt của sản xuất được GIỮ.', 'Cập nhật')) return;
      x.id = g.id; x.ten = g.ten; ['lc', 'so_hsgc', 'tang', 'nguoi_lap', 'ngay'].forEach(k => { if (g[k] != null && g[k] !== '') x[k] = g[k]; });
    } else { x.id = uid(); x.ten = (chep.ten || '').trim() || (x.nguon_thau + ' – SX'); x.lc = {}; x.so_hsgc = ''; }
    if (CHE_DO === 'gc') { save(); CHE_DO = 'thau'; P = PT; } if (PG) vaoKho('gc', PG);
    PG = Object.assign(blank(), x); vaoKho('gc', PG); localStorage.setItem(KEY_GC, JSON.stringify(PG)); daGhi(); chep.boCua = null; show('du-an-gc');
    toast((chep.kieu === 'capnhat' ? 'Đã cập nhật ' : 'Đã chép sang sản xuất: ') + x.ten + ' (' + doors.length + ' mẫu)');
  }
  function ganChep() { const c = $('#sx-chep'); if (!c) return; const ve = () => { const o = $('#sx-chep'); if (o) { o.outerHTML = chepHtml(); ganChep(); } };
    c.onchange = e => { const k = e.target.dataset.c, b = e.target.dataset.cb;
      if (k === 'thau') { chep.id = e.target.value; chep.boCua = null; ve(); } else if (k === 'kieu') { chep.kieu = e.target.value; ve(); } else if (k === 'dich') chep.dich = e.target.value;
      else if (k === 'tatca') { const t = DS.thau[chep.id]; chep.bo = new Set(e.target.checked ? (t.doors || []).map(d => d.id) : []); ve(); }
      else if (b) { e.target.checked ? chep.bo.add(b) : chep.bo.delete(b); ve(); } };
    c.oninput = e => { if (e.target.dataset.c === 'ten') chep.ten = e.target.value; };
    c.onclick = e => { if (e.target.closest('[data-c="go"]')) chepSangSX(); }; }
  // nút → Sản xuất trên dòng dự án đấu thầu
  function sangSX(id) { chep.id = id; chep.boCua = null; if (!PG) { show('du-an-gc'); return; } show('du-an-gc'); setTimeout(() => { const c = $('#sx-chep'); if (c) c.scrollIntoView({ block: 'start' }); }, 50); }  function renderChonGC() {
    $('#tab-du-an').innerHTML = `<h1>Dự án hồ sơ gia công</h1><div class="sub">Chưa có dự án gia công. Chọn 1 trong 2 cách – hồ sơ đấu thầu giữ nguyên, không bị sửa.</div>
      ${chepHtml()}<div class="grid g2"><div class="card" style="display:none"><button id="gc-chep2"></button></div>
      <div class="card"><h2>② Tạo mới ở hồ sơ gia công</h2><div class="mut" style="margin-bottom:10px">Dự án trống, nhập bộ cửa / định mức 2.3 riêng cho sản xuất.</div><button class="btn" id="gc-moi">＋ Tạo dự án gia công mới</button></div></div>`;
    $('#gc-moi').onclick = taoMoiGC; ganChep();
  }
  function veCheDo() {
    const s0 = document.querySelector('section.tab'); if (!s0) return; let b = document.getElementById('che-do');
    if (!b) { b = document.createElement('div'); b.id = 'che-do'; b.style.cssText = 'margin:0 0 10px;display:flex;gap:8px;align-items:center'; s0.parentNode.insertBefore(b, s0); }
    const gc = CHE_DO === 'gc' || (tab === 'du-an-gc' && !PG);
    b.innerHTML = `<span class="pill">${gc ? 'DỰ ÁN GIA CÔNG' : 'DỰ ÁN ĐẤU THẦU'}</span><span class="mut">${gc && !PG ? 'chưa có' : esc(P.ten || '')}${gc && PG && P.nguon_thau ? ' · chép từ đấu thầu "' + esc(P.nguon_thau) + '"' : ''}</span>`;
  }
  /* VẼ LƯỜI (đợt 1 trải nghiệm 21/12/2026): chỉ vẽ màn đang mở – màn khác vẽ khi mở (show). Trước đây vẽ cả 12 màn ẩn (chạy list cắt cả dự án đấu thầu) → đổi nhánh đứng ≈ 5 s. */
  function renderAll() { const t = String(tab || '').replace(/-gc$/, ''), f = { 'du-an': renderDuAn, 'bo-cua': renderBoCua, 'ban-ve': renderBanVe, 'he-nhom': renderHeNhom, bom: renderBom, 'bao-gia': renderBaoGia, 'gia-cong': renderGiaCong, 'list-cat': renderListCat, xuat: renderXuat, 'kiem-tra': renderKiemTra, 'huong-dan': renderHuongDan, 'lai-lo': renderLaiLo, rev: renderRev }[t]; if (f) f(); else if (/^tv-/.test(String(tab))) renderThuVien(tab); }
  function renderLaiLo() { const el = $('#tab-lai-lo'); if (!el || !window.ADPLaiLo) return; try { ADPLaiLo.render(el, { P, TONG, D, E, fmt, esc, save, giaNhom }); } catch (x) { el.innerHTML = '<h1>Lãi lỗ thực tế</h1><div class="msg e">' + esc(x.message) + '</div>'; console.error(x); } }
  // Mục '<tên>-gc' (2.1 Dự án, 2.2 Bộ cửa, 2.3 Kiểm tra) dùng chung màn hình với nhóm 1 nhưng mở DỰ ÁN GIA CÔNG.
  // Mục 'tv-…' (Thư viện) và 'huong-dan' dùng chung cho cả 2 dự án: không đổi dự án đang mở.
  function show(t) {
    if (t === 'he-nhom') t = 'tv-he';   // Hệ nhôm đã chuyển vào Thư viện 3.5 (18/12/2026)
    const tv = /^tv-/.test(t), chung = tv || t === 'huong-dan';
    const gc = !chung && (arguments[1] === true || NHOM_GC.includes(t) || /-gc$/.test(t));
    const nut0 = arguments[1] === true && !/-gc$/.test(t) && (t + '-gc') in NHAN_GC ? t + '-gc' : t;   // nút Bộ cửa ở 2.1 → sáng mục 2.2
    if (gc && !PG) { tab = 'du-an-gc'; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.id === 'tab-du-an')); document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'du-an-gc')); renderChonGC(); veCheDo(); window.dispatchEvent(new CustomEvent('adp:tab', { detail: 'du-an-gc' })); return; }
    if (!chung) { const cu = CHE_DO; doiCheDo(gc ? 'gc' : 'thau'); if (cu !== CHE_DO) renderAll(); }
    tab = t; veCheDo(); const nut = nut0; t = t.replace(/-gc$/, ''); if (tv) t = 'thu-vien';
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.id === 'tab-' + t));
    document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('on', x.dataset.tab === nut));
    if (t === 'list-cat') renderListCat();
    if (t === 'du-an') renderDuAn(); else if (t === 'bo-cua') renderBoCua(); else if (t === 'ban-ve') renderBanVe(); else if (t === 'he-nhom') renderHeNhom(); else if (t === 'bom') renderBom(); else if (t === 'bao-gia') renderBaoGia(); else if (t === 'gia-cong') renderGiaCong(); else if (t === 'kiem-tra') renderKiemTra(); else if (t === 'xuat') renderXuat(); else if (t === 'lai-lo') renderLaiLo(); else if (t === 'rev') renderRev(); else if (t === 'huong-dan') renderHuongDan();
    else if (t === 'thu-vien') renderThuVien(nut);
    const che = document.getElementById('che-do'); if (che) che.style.display = chung ? 'none' : '';
    window.dispatchEvent(new CustomEvent('adp:tab', { detail: tv ? nut : t }));
  }
  const NHAN_GC = { 'du-an-gc': 1, 'bo-cua-gc': 1, 'kiem-tra-gc': 1, 'rev-gc': 1 };
  // ---------- 4 · THƯ VIỆN (js/thu-vien.js) + KHO (js/kho.js) – dùng chung mọi dự án ----------
  function renderThuVien(muc) {
    const el = $('#tab-thu-vien'); if (!el) return;
    const ctx = { D, E, toast, hoi, bao, download, esc, fmt, recalc, renderAll, QUYEN, get ME() { return ME; }, luuQuyen: () => { localStorage.setItem(KEY + '_quyen', JSON.stringify(ME)); applyNav(); renderXuat(); }, SRV: !!SRV,
      duAn: () => ({ thau: PT, gc: PG, ds: DS }), chayLC: (p) => { const T = E.tongHop(p, D); return window.ADPExport.chayLC(p, T); }, tongHop: p => E.tongHop(p, D) };
    if (muc === 'tv-kho') { if (window.ADPKho) ADPKho.render(el, ctx); else el.innerHTML = '<div class="card mut">Thiếu js/kho.js</div>'; return; }
    if (window.ADPThuVien) ADPThuVien.render(el, muc, ctx); else el.innerHTML = '<div class="card mut">Thiếu js/thu-vien.js</div>';
  }
  $('#nav').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.tab); };
  recalc(); renderAll(); applyNav();
  // veCua: SVG hình bộ cửa (như trang Bộ cửa) cho ô HÌNH KIẾN TRÚC của phiếu bộ khi xuất form IN
  const veCua = (d, r) => { try { return d.loai === 'LUOI' ? drawLuoi(d, r) : draw(d); } catch (e) { return ''; } };
  { const nv = document.getElementById('nav'); if (nv) nv.addEventListener('click', e => { const b = e.target.closest('[data-them]'); if (b) { e.stopPropagation(); themDuAnMenu(b.dataset.them); return; }
    const k = e.target.closest('[data-mo-da]'); if (k) { e.stopPropagation(); moDuAnMenu(k.dataset.m, k.dataset.moDa); return; }
    if (e.target.closest('.nav-rev')) { e.stopPropagation(); return; }
    const t = e.target.closest('.nav-da-ten'); if (t) { e.stopPropagation(); show(t.dataset.m === 'gc' ? (PG ? 'du-an-gc' : 'du-an-gc') : 'du-an'); } }, true);
    if (nv) nv.addEventListener('change', e => { const sl = e.target.closest('.nav-rev-sel'); if (!sl) return; const v = sl.value; if (!v) return; REV_CHON = v === '*' ? '' : v; sl.value = ''; show(sl.dataset.m === 'gc' ? 'rev-gc' : 'rev'); }, true); }
  // E · GỌN ĐẦU TRANG (anh duyệt 18/12/2026): 6 thẻ số đầy đủ chỉ ở Dự án / Kiểm tra; trang khác thu 1 dòng. Băng THỬ NGHIỆM chỉ ở Dự án + Báo giá.
  window.addEventListener('adp:tab', e => { const t = String(e.detail || ''), k = document.getElementById('g-kpi'), bn = document.querySelector('.banner'); document.body.dataset.tab = t; try { veKhoa(); } catch (x) { }
    if (k) k.classList.toggle('gon', !['du-an', 'du-an-gc', 'kiem-tra', 'kiem-tra-gc'].includes(t)); if (bn) bn.style.display = ['du-an', 'bao-gia'].includes(t) ? '' : 'none'; });
  window.ADPApp = { maMau, themDuAnMenu, themVaoKho: (m, x) => { vaoKho(m, x); daGhi(); if (tab.startsWith('du-an')) renderDuAn(); }, get DS() { return DS; }, get cheDo() { return CHE_DO; }, get P() { return P; }, get ME() { return ME; }, get TONG() { return TONG; }, save, taiXuat, recalc, renderAll, show, newDoor, veCua, taoTuMau, MAU_BO, nutCho: (d, r) => nutCho(d, r), suaDim: (d, r, k, v) => suaDim(d, r, k, v), svgBanVe: (d, r) => !r ? svgDXF(d) : ADPVeOpera.ve(d, r, { w: 640, h: 620, fs: 11, thanh: window.ADPMaMD ? ADPMaMD.nhan(d, r, null) : [], kinh: kinhObj(r), kinhChu: true, show: 'ten', ngoai: latBo(d, true), pk: true, mo: true, nut: latNhin(nutCho(d, r), latBo(d, true)), nutFn: mcXoay }), goiYMa: (d, n) => goiYMa(d, n), mcXoay: (...a) => mcXoay(...a), kinhObj: r => kinhObj(r), formXem: d => formDoor(d, E.tinhBoCua(d, D)), ghepLuoi: gkLuoi, ghepMode: gkMode, tinhThu: ds => E.tongHop(Object.assign({}, P, { doors: ds }), D) };
  window.dispatchEvent(new CustomEvent('adp:tinh', { detail: TONG }));
})();