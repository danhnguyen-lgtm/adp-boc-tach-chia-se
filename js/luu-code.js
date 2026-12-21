/* Đồng bộ dữ liệu web ↔ FILE CODE (anh yêu cầu 18/12/2026): Thư viện, Kho, 2 dự án được ghi vào data/*-data.js
 * để lấy thư mục code là có đủ cơ sở dữ liệu. Trình duyệt chỉ là bản làm việc.
 * - Mở trang: nạp từ file code (window.<biến>); trình duyệt có bản sửa CHƯA ghi thì giữ bản trình duyệt và báo.
 * - Chạy bằng cong-cu/may_chu_local.js (CHAY_WEB_LOCAL.bat): mọi thay đổi TỰ GHI vào code sau 1,5 s.
 * - Mở kiểu khác (máy chủ tĩnh, mở file): nút "Tải file code" để chép vào thư mục data/.
 */
(function (root) {
  'use strict';
  let MAY = null; const cho = [];
  const ping = fetch('api/ping', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { MAY = !!(j && j.ok); }).catch(() => { MAY = false; });
  const vb = (bien, obj) => '/* TỰ SINH bởi web ADP Bóc Tách – ' + new Date().toLocaleString('vi-VN') + '. Sửa trên web (mục Thư viện / Kho / Dự án), không sửa tay. */\nwindow.' + bien + ' = ' + JSON.stringify(obj, null, 1) + ';\n';
  const muc = {};   // file → { bien, lay, trangThai }
  async function ghi(file) { const m = muc[file]; if (!m) return { ok: false }; await ping;
    const obj = m.lay(); obj._luc_code = new Date().toISOString();
    if (!MAY) { m.trangThai = 'chưa ghi code (không chạy máy chủ local)'; phat(); return { ok: false, loi: 'khong-may-chu' }; }
    try { const r = await fetch('api/luu-code?f=' + encodeURIComponent(file), { method: 'PUT', body: vb(m.bien, obj), headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); const j = await r.json();
      if (!j.ok) throw new Error(j.loi || 'lỗi ghi'); m.sau && m.sau(obj._luc_code); m.trangThai = 'đã ghi code ' + new Date().toLocaleTimeString('vi-VN'); phat(); return j; }
    catch (e) { m.trangThai = 'LỖI ghi code: ' + e.message; phat(); return { ok: false, loi: e.message }; } }
  const hen = {};
  function tuGhi(file) { clearTimeout(hen[file]); if (muc[file]) { muc[file].trangThai = 'đang chờ ghi…'; phat(); } hen[file] = setTimeout(() => ghi(file), 1500); }
  function dangKy(file, bien, lay, sau) { muc[file] = { bien, lay, sau, trangThai: 'chưa sửa' }; }
  function taiVe(file) { const m = muc[file]; if (!m) return; const obj = m.lay(); obj._luc_code = new Date().toISOString(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([vb(m.bien, obj)], { type: 'text/javascript' })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); m.sau && m.sau(obj._luc_code); }
  // chọn bản dùng lúc mở trang: code (window[bien]) hay trình duyệt (localStorage)
  function chon(bien, local) { const code = root[bien];
    if (!local) return { du: code || null, nguon: code ? 'code' : 'mới' };
    if (!code) return { du: local, nguon: 'trình duyệt (code chưa có)' };
    if (local._chua_ghi && local._luc_code !== code._luc_code) return { du: local, nguon: 'trình duyệt – có sửa chưa ghi code; code cũng có bản ' + (code._luc_code || '') + ' → nạp lại từ code ở 5.1 nếu cần', lech: true };
    if (local._chua_ghi) return { du: local, nguon: 'trình duyệt – có sửa chưa ghi code' };
    return { du: code, nguon: 'code' }; }
  const nghe = []; const phat = () => nghe.forEach(f => { try { f(); } catch (e) { } });
  root.ADPCode = { dangKy, tuGhi, ghi, taiVe, chon, get coMayChu() { return MAY; }, cho: () => ping, trangThai: f => (muc[f] || {}).trangThai || '', nghe: f => nghe.push(f), files: () => Object.keys(muc) };
})(typeof window !== 'undefined' ? window : globalThis);
