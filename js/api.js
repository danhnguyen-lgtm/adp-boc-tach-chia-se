/* ADP Bóc Tách PM - client gọi Worker (chế độ máy chủ). CHƯA nối vào app.js: bản thử hiện lưu trong trình duyệt.
 * Dùng khi triển khai Cloudflare: cùng origin với Worker, đăng nhập do Cloudflare Access lo (không có mật khẩu trong PM). */
(function (root) {
  'use strict';
  async function goi(method, url, body, opt) {
    const h = { Accept: 'application/json' }; let b;
    if (body instanceof ArrayBuffer || body instanceof Blob) { b = body; h['content-type'] = (opt && opt.type) || 'application/octet-stream'; if (opt && opt.ten) h['x-ten-tep'] = encodeURIComponent(opt.ten); }
    else if (body !== undefined) { b = JSON.stringify(body); h['content-type'] = 'application/json'; }
    const r = await fetch(url, { method, headers: h, body: b, credentials: 'same-origin' });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const e = new Error((j && j.loi) || ('Lỗi ' + r.status)); e.status = r.status; throw e; }
    return j;
  }
  root.ADPApi = {
    me: () => goi('GET', '/api/me'),
    dsDuAn: () => goi('GET', '/api/du-an'),
    taoDuAn: (ten, du_lieu, phien_ban_du_lieu) => goi('POST', '/api/du-an', { ten, du_lieu, phien_ban_du_lieu }),
    docDuAn: id => goi('GET', '/api/du-an/' + id),
    luuDuAn: (id, du_lieu, version, phien_ban_du_lieu) => goi('PUT', '/api/du-an/' + id, { du_lieu, version, phien_ban_du_lieu }), // 409 = người khác đã sửa
    xoaDuAn: id => goi('DELETE', '/api/du-an/' + id),
    thanhVien: id => goi('GET', '/api/du-an/' + id + '/thanh-vien'),
    giaoDuAn: (id, email) => goi('POST', '/api/du-an/' + id + '/thanh-vien', { email }),
    thuHoi: (id, email) => goi('DELETE', '/api/du-an/' + id + '/thanh-vien', { email }),
    dsTep: id => goi('GET', '/api/du-an/' + id + '/tep'),
    taiTep: (id, file) => goi('POST', '/api/du-an/' + id + '/tep', file, { type: file.type, ten: file.name }),
    urlTep: tid => '/api/tep/' + tid,
    xoaTep: tid => goi('DELETE', '/api/tep/' + tid),
    docBanVe: tid => goi('POST', '/api/tep/' + tid + '/doc-ban-ve'),
    ketQuaDocBanVe: tid => goi('GET', '/api/tep/' + tid + '/doc-ban-ve'),
    duyetDocBanVe: (tid, id, trang_thai) => goi('PUT', '/api/tep/' + tid + '/doc-ban-ve', { id, trang_thai }),
    dsMau: () => goi('GET', '/api/mau-cua'),
    luuMau: (ten, du_lieu, mo_ta, nguon) => goi('POST', '/api/mau-cua', { ten, du_lieu, mo_ta, nguon }),
    dungMau: id => goi('POST', '/api/mau-cua/' + id + '/dung'),
    xoaMau: id => goi('DELETE', '/api/mau-cua/' + id),
    doiMatKhau: (cu, moi) => goi('POST', '/api/doi-mat-khau', { cu, moi }),
    dangXuat: () => goi('POST', '/api/dang-xuat'),
    matKhauTam: email => goi('POST', '/api/nguoi-dung/' + encodeURIComponent(email) + '/mat-khau-tam'),
    dsNguoiDung: () => goi('GET', '/api/nguoi-dung'),
    capQuyen: (email, o) => goi('PUT', '/api/nguoi-dung/' + encodeURIComponent(email), o),
    nhatKy: () => goi('GET', '/api/nhat-ky'),
  };
})(typeof window !== 'undefined' ? window : globalThis);
