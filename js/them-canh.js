/* THÊM THANH VÀO CẠNH KHUNG – PA riêng bộ (anh duyệt "Làm thêm thanh trước" 21/12/2026)
 * Tham khảo OPERA: Structure configuration → Sides → Add profile (Ext. Filler – thanh nối khung C3300: dài = cạnh khung, job 94 C3300 = số mối nối × W).
 * Dữ liệu bộ: d.them_canh = [{ canh: 'T' | 'B' | 'L' | 'R', loai: 'NOI' | 'OP' | 'KHAC', ma, sl (thanh / cạnh), tru (mm trừ tổng chiều dài), goc: '90x90' | '45x45' | '45x90' }]
 *   T = trên · B = dưới · L = TRÁI NHÌN TỪ NGOÀI (toạ độ x = W) · R = phải nhìn từ ngoài (x = 0) – hình nhìn từ ngoài (quy tắc anh).
 *   Dài: cạnh ngang = W − trừ, cạnh đứng = H − trừ (mặc định trừ 0 như OPERA Ext. Filler).
 * Chỉ BỌC engine (không sửa file tính anh Hậu): thêm dòng tb 'NHOM' vào c.r.nhom + gộp TONG.nhom → BOM SX / list cắt / HSGC / đơn nhôm tự đồng bộ. Nạp SAU ma-mat-dung.js, cong-thuc-gon.js. */
(function (root) {
  'use strict';
  const E = root.ADPEngine; if (!E) return;
  const LOAI = { NOI: 'Thanh nối khung (Ext. Filler)', OP: 'Ốp / bao cạnh', KHAC: 'Thanh thêm' }, CANH = { T: 'trên', B: 'dưới', L: 'trái', R: 'phải' };
  const chuanMa = m => String(m || '').toUpperCase().replace(/^SHAL\s*/, '').replace(/\s+/g, '').replace(/\*$/, '');
  const mc = m => (((root.ADP_NCC_MC || {}).vp) || {})[chuanMa(m)] || null;
  /* TRÁI NHÌN TỪ NGOÀI: bộ có cửa đi quay vẽ nhìn ngoài không lật toạ độ (ve-opera: DQ ? !flip : flip) → trái = x 0; bộ khác trái = x W (sửa 21/12/2026) */
  const laDQ = d => !!d && (d.loai === 'DQ' || (d.loai === 'LUOI' && Object.values(((d.luoi || {}).blocks) || {}).some(b => b && b.loai === 'DQ')));
  function dong(d) { const W = +d.w || 0, H = +d.h || 0, dem = {};
    return (d.them_canh || []).filter(x => x && chuanMa(x.ma) && CANH[x.canh]).map(x => { const ngang = x.canh === 'T' || x.canh === 'B', tru = +x.tru || 0, ma = chuanMa(x.ma), i = dem[x.canh] = (dem[x.canh] || 0) + 1;
      return { id: 'TC_' + x.canh + i, ma, base: ma, ten: (LOAI[x.loai] || LOAI.KHAC) + ' – cạnh ' + CANH[x.canh] + ' (thêm)', len: Math.max(0, (ngang ? W : H) - tru), n: Math.max(1, Math.round(+x.sl || 1)),
        ct: '={' + (ngang ? 'W' : 'H') + '}' + (tru ? '-' + tru : ''), gc: 'cắt ' + (x.goc || '90x90') + ' · thêm theo PA cạnh khung', tb: 'NHOM', them_canh: 1 }; }); }
  function canhBao(d) { return (d.them_canh || []).filter(x => x && chuanMa(x.ma) && !mc(x.ma)).map(x => 'Thanh thêm cạnh ' + (CANH[x.canh] || x.canh) + ': mã ' + chuanMa(x.ma) + ' không có trong catalogue NCC Việt Pháp – kiểm lại mã (VÀNG)'); }
  function gan(r, d) { if (!r || !r.nhom || !d) return r; const ls = dong(d); r.nhom = r.nhom.filter(l => !l.them_canh); if (!ls.length) return r; r.nhom = r.nhom.concat(ls);
    canhBao(d).forEach(m => { if (!(r.canh_bao || []).includes(m)) (r.canh_bao = r.canh_bao || []).push(m); }); return r; }
  const tinh0 = E.tinhBoCua; E.tinhBoCua = function (d, data) { return ganGhep(gan(tinh0.apply(this, arguments), d), d, data); };
  const tong0 = E.tongHop;
  E.tongHop = function (project, data) { const res = tong0.apply(this, arguments); if (!res || !res.cua) return res;
    for (const c of res.cua) { const d = c.door; if (!d || !c.r) continue;
      if (laGhep93(d) && (d.ghep_khung || []).length) { const daG = (c.r.nhom || []).some(l => l.ghep_khung), q = Number(d.sl) || 1; ganGhep(c.r, d, data);
        if (!daG) { c.r.nhom.filter(l => l.ghep_khung).forEach(l => { const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len, g = res.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] }; g.n += l.n * q; g.tu.push(d.ky_hieu); res.nhom.set(k, g); });
          c.r.kinh.filter(l => l.ghep_khung).forEach(l => { const w = Math.round(l.w), h = Math.round(l.h), k = (l.loai || l.ten) + '|' + w + '|' + h, g = res.kinh.get(k) || { ten: l.loai || l.ten, w, h, n: 0, tu: [] }; g.n += (l.n || 1) * q; g.tu.push(d.ky_hieu); res.kinh.set(k, g); });
          c.r.vt.filter(l => l.ghep_khung).forEach(l => { const k = l.tb + '|' + l.ma + '|' + l.dvt, g = res.vt.get(k) || { tb: l.tb, ma: l.ma, ten: l.ten, dvt: l.dvt, ncc: l.ncc, qty: 0 }; g.qty += l.qty * q; res.vt.set(k, g); });
          c.r.canh_bao.filter(m => /^Ghép khung/.test(m)).forEach(m => res.canh_bao.push((d.ky_hieu || '?') + ': ' + m)); } }
      if (!(d.them_canh || []).length) continue;
      const daCo = (c.r.nhom || []).some(l => l.them_canh), q = Number(d.sl) || 1; gan(c.r, d);
      if (daCo) continue;   /* engine đã tính qua E.tinhBoCua (đã bọc) → dòng đã gộp vào TONG */
      for (const l of c.r.nhom.filter(x => x.them_canh)) { const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len, g = res.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] }; g.n += l.n * q; g.tu.push(d.ky_hieu); res.nhom.set(k, g); }
      canhBao(d).forEach(m => res.canh_bao.push((d.ky_hieu || '?') + ': ' + m)); }
    return res; };
  /* VẼ TRÊN MẶT ĐỨNG: thanh nằm NGOÀI mép khung ở đúng cạnh, bề mặt = cạnh nhỏ của mặt cắt catalogue (C3300 55 × 10,4 → mặt 10,4); nhiều thanh cùng cạnh xếp ra ngoài */
  function veMD(d, X, Y, k, fs) { const ds = (d && d.them_canh) || []; if (!ds.length) return ''; let s = ''; const lop = { T: 0, B: 0, L: 0, R: 0 }, W = +d.w || 0, H = +d.h || 0;
    const xa = Math.min(X(0), X(W)), xb = Math.max(X(0), X(W)), ya = Y(0), yb = Y(H), xLv = laDQ(d) ? X(0) : X(W), xRv = laDQ(d) ? X(W) : X(0), dirL = Math.sign(xLv - xRv) || 1;
    ds.filter(x => x && chuanMa(x.ma) && CANH[x.canh]).forEach(x => { const m = mc(x.ma) || {}, fa = Math.max(2, Math.min(+m.W || 20, +m.H || 20)) * k, tru = (+x.tru || 0) * k / 2, n = Math.max(1, Math.round(+x.sl || 1)), ma = chuanMa(x.ma);
      for (let i = 0; i < n; i++) { const o = lop[x.canh] * 1; lop[x.canh] += fa; let rx, ry, rw, rh;
        if (x.canh === 'T') { rx = xa + tru; rw = xb - xa - 2 * tru; rh = fa; ry = ya - o - fa; } else if (x.canh === 'B') { rx = xa + tru; rw = xb - xa - 2 * tru; rh = fa; ry = yb + o; }
        else { const xs = x.canh === 'L' ? xLv : xRv, dir = x.canh === 'L' ? dirL : -dirL; rw = fa; ry = ya + tru; rh = yb - ya - 2 * tru; rx = dir > 0 ? xs + o : xs - o - fa; }
        s += `<rect x="${rx.toFixed(2)}" y="${ry.toFixed(2)}" width="${Math.max(0.6, rw).toFixed(2)}" height="${Math.max(0.6, rh).toFixed(2)}" fill="#D6EAE6" stroke="#0B7A6E" stroke-width="0.7"><title>${ma} · ${LOAI[x.loai] || LOAI.KHAC} · cạnh ${CANH[x.canh]} (thêm)</title></rect>`; }
      const ngang = x.canh === 'T' || x.canh === 'B', t = ma + (n > 1 ? ' ×' + n : '') + ' (thêm)';
      if (ngang) { const ty = x.canh === 'T' ? ya - lop.T - fs * 0.25 : yb + lop.B + fs * 0.85; s += `<text x="${((xa + xb) / 2 + fs * 6).toFixed(1)}" y="${ty.toFixed(1)}" font-size="${(fs * 0.72).toFixed(1)}" font-weight="700" fill="#0B7A6E" stroke="#fff" stroke-width="2" paint-order="stroke">${t}</text>`; }
      else { const xs = x.canh === 'L' ? xLv : xRv, dir = x.canh === 'L' ? dirL : -dirL, tx = dir > 0 ? xs + lop[x.canh] + fs * 0.8 : xs - lop[x.canh] - fs * 0.3, cy = (ya + yb) / 2 + fs * 5; s += `<text x="${tx.toFixed(1)}" y="${cy.toFixed(1)}" font-size="${(fs * 0.72).toFixed(1)}" font-weight="700" fill="#0B7A6E" stroke="#fff" stroke-width="2" paint-order="stroke" transform="rotate(-90 ${tx.toFixed(1)} ${cy.toFixed(1)})">${t}</text>`; } });
    return s; }
  /* mặt cắt: hàng 2-2 – L gắn vào nút ngoài cùng bên x = W, R vào nút x = 0; cột 1-1 – T vào nút đầu trên, B vào nút chân (gọi trong nutCho0 trước khi lật hướng nhìn) */
  function ganNut(d, cat2, cat1) { const ds = (d && d.them_canh) || []; if (!ds.length) return;
    const it = x => { const m = mc(x.ma) || {}; return { ma: chuanMa(x.ma), W: +m.W || 20, H: +m.H || 20, n: Math.max(1, Math.round(+x.sl || 1)), canh: x.canh }; };
    ds.filter(x => x && chuanMa(x.ma) && CANH[x.canh]).forEach(x => { const o = it(x), dq = laDQ(d), dich = x.canh === 'L' ? (dq ? cat2[0] : cat2[cat2.length - 1]) : x.canh === 'R' ? (dq ? cat2[cat2.length - 1] : cat2[0]) : x.canh === 'T' ? cat1[0] : cat1[cat1.length - 1]; if (!dich) return; (dich.them = dich.them || []).push(o); }); }
  /* ===== GHÉP KHUNG HỆ 93F / 93T (anh chốt "Làm theo bảng" 21/12/2026): engine chưa có vách cố định 93F / 93T → TẠM dùng quy tắc file anh Hậu của hệ 93:
     cạnh trái / phải = khối fix hông F9H (khung D1559 4 cạnh + nối D1578 + nẹp C101 + kính + vít / keo), cạnh trên = fix trên L9F, cạnh dưới = fix dưới.
     Cách lấy: tính 1 bộ lùa hệ 93 giả (cùng H / W, kính, độ dày, hãng PK) CÓ và KHÔNG có fix → lấy phần chênh (dòng mới + SL vật tư tăng). Ghi VÀNG chờ duyệt.
     d.ghep_khung = [{ canh: 'T' | 'B' | 'L' | 'R', kt (mm: rộng nếu trái / phải, cao nếu trên / dưới) }] – chỉ dùng cho 93F / 93T; hệ 55 chuyển thành bộ ghép, hệ 93 dùng ô fix có sẵn. */
  const GHEP_HE = ['93F', '93T'], laGhep93 = d => !!d && d.loai === 'L93' && GHEP_HE.includes(String(d.he));
  function ghep93(d, data) { const out = { nhom: [], kinh: [], vt: [], cb: [] }; if (!laGhep93(d)) return out; const ds = (d.ghep_khung || []).filter(x => x && CANH[x.canh] && +x.kt > 0); if (!ds.length) return out;
    const W = +d.w || 0, H = +d.h || 0, goc = { id: '__ghep93', ky_hieu: '__ghep93', loai: 'L93', he: '93', cua: 'DI', nc: 2, ray: 'B', sl: 1, kinh: d.kinh, doday: d.doday, pk: d.pk, hang_nhom: d.hang_nhom };
    ds.forEach((x, iG) => { const sau = x.canh === 'L' || x.canh === 'R', b0 = Object.assign({}, goc, { w: sau ? Math.max(1200, W) : W, h: H }), b1 = Object.assign({}, b0, sau ? { fh_vt: x.canh === 'L' ? 'T' : 'P', fh_rd: +x.kt } : { h: H + +x.kt }, x.canh === 'T' ? { ft: +x.kt } : x.canh === 'B' ? { fd: +x.kt } : {}), laKhoiFix = id => /^(L9_|H9_|L9O|L9N)/.test(String(id || ''));   /* H của hệ 93 gồm cả fix trên / dưới → bộ giả cao H + kt cho phần cửa giữ nguyên; chỉ lấy dòng khối fix */
      let r0, r1; try { r0 = tinh0.call(E, b0, data); r1 = tinh0.call(E, b1, data); } catch (e) { out.cb.push('Ghép khung cạnh ' + CANH[x.canh] + ': lỗi tính theo quy tắc hệ 93 – ' + e.message); return; }
      (r1.loi || []).filter(m => !(r0.loi || []).includes(m)).forEach(m => out.cb.push('Ghép khung cạnh ' + CANH[x.canh] + ': ' + m));
      const tien = 'Khung ghép ' + CANH[x.canh] + ' – ', id0 = 'GK' + x.canh + (iG + 1) + '_', vg = ' · ghép khung ' + String(d.he) + ' tạm theo quy tắc fix hệ 93 (VÀNG – chờ duyệt)';
      const co0 = new Set((r0.nhom || []).map(l => l.id + '|' + l.ma + '|' + Math.round(l.len) + '|' + l.n));
      (r1.nhom || []).filter(l => laKhoiFix(l.id) && !co0.has(l.id + '|' + l.ma + '|' + Math.round(l.len) + '|' + l.n)).forEach(l => { const l0 = (r0.nhom || []).find(z => z.id === l.id && z.ma === l.ma && z.n === l.n);
        /* thanh hệ 93 chạy suốt cả cửa + fix (khung đứng D1543S…): bộ ghép có khung riêng → chỉ lấy PHẦN CHÊNH (= kt) làm thanh khung ô ghép */
        if (l0) { const dl = Math.round(((+l.len || 0) - (+l0.len || 0)) * 10) / 10; if (dl > 0.5) out.nhom.push(Object.assign({}, l, { id: id0 + l.id, len: dl, ct: '=' + dl, ten: tien + (l.ten || '') + ' (phần ô ghép)', gc: (l.gc || '') + ' · thanh hệ 93 chạy suốt, lấy phần chênh ' + dl + vg, ghep_khung: 1 })); return; }
        out.nhom.push(Object.assign({}, l, { id: id0 + l.id, ten: tien + (l.ten || ''), gc: (l.gc || '') + vg, ghep_khung: 1 })); });
      const k0 = new Set((r0.kinh || []).map(k => k.id + '|' + Math.round(k.w) + '|' + Math.round(k.h)));
      (r1.kinh || []).filter(k => laKhoiFix(k.id) && !k0.has(k.id + '|' + Math.round(k.w) + '|' + Math.round(k.h))).forEach(k => out.kinh.push(Object.assign({}, k, { id: id0 + k.id, gc: (k.gc || '') + vg, ghep_khung: 1 })));
      (r1.vt || []).forEach(v => { const v0 = (r0.vt || []).find(z => z.id === v.id && z.ma === v.ma), dq = (+v.qty || 0) - (v0 ? +v0.qty || 0 : 0); if (dq > 1e-9) out.vt.push(Object.assign({}, v, { id: id0 + v.id, qty: dq, ten: tien + (v.ten || ''), gc: (v.gc || '') + vg, ghep_khung: 1 })); });
      out.cb.push('Ghép khung cạnh ' + CANH[x.canh] + ' ' + (sau ? +x.kt + ' × ' + H : W + ' × ' + +x.kt) + ': hệ ' + d.he + ' chưa có quy tắc vách cố định – tạm theo ' + (sau ? 'fix hông' : x.canh === 'T' ? 'fix trên' : 'fix dưới') + ' hệ 93 (file anh Hậu), mối nối với cửa ' + d.he + ' chưa có tờ NCC (VÀNG)'); });
    return out; }
  /* bổ sung vào gan(): sau dòng thêm cạnh */
  function ganGhep(r, d, data) { if (!r || !laGhep93(d)) return r; r.nhom = (r.nhom || []).filter(l => !l.ghep_khung); r.kinh = (r.kinh || []).filter(l => !l.ghep_khung); r.vt = (r.vt || []).filter(l => !l.ghep_khung);
    const g = ghep93(d, data || root.ADP_DATA); r.nhom = r.nhom.concat(g.nhom); r.kinh = r.kinh.concat(g.kinh); r.vt = r.vt.concat(g.vt); g.cb.forEach(m => { if (!(r.canh_bao || []).includes(m)) (r.canh_bao = r.canh_bao || []).push(m); }); return r; }
  /* HÌNH: khung ghép vẽ NGOÀI vùng dim (không đè dim của bộ), nét đứt nối về cạnh ghép; trả thêm lề cần nới cho khung nhìn */
  function veGhep(d, X, Y, k, fs) { const ds = laGhep93(d) ? (d.ghep_khung || []).filter(x => x && CANH[x.canh] && +x.kt > 0) : []; const pad = { l: 0, r: 0, t: 0, b: 0 }; if (!ds.length) return { s: '', pad };
    const W = +d.w || 0, H = +d.h || 0, xa = Math.min(X(0), X(W)), xb = Math.max(X(0), X(W)), ya = Y(0), yb = Y(H), xLv = laDQ(d) ? X(0) : X(W), cach = fs * 6.5; let s = '';
    const o = (x, y, w, h, t, x1, y1, x2, y2) => '<g><rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#E6F2FA" stroke="#5A5C63" stroke-width="1.6"/><rect x="' + (x + 3).toFixed(1) + '" y="' + (y + 3).toFixed(1) + '" width="' + Math.max(1, w - 6).toFixed(1) + '" height="' + Math.max(1, h - 6).toFixed(1) + '" fill="none" stroke="#9A9BA3" stroke-width="0.6"/>'
      + '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#C8701F" stroke-width="0.9" stroke-dasharray="5 3"/>'
      + '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y + h / 2).toFixed(1) + '" font-size="' + (fs * 0.72).toFixed(1) + '" text-anchor="middle" font-weight="700" fill="#9A7400" stroke="#fff" stroke-width="2" paint-order="stroke">' + t + '</text></g>';
    ds.forEach(x => { const kt = +x.kt * k, nhan = 'GHÉP ' + (x.canh === 'L' || x.canh === 'R' ? (+x.kt) + ' × ' + H : W + ' × ' + (+x.kt)) + ' (VÀNG)';
      if (x.canh === 'T') { const y = ya - cach - kt; s += o(xa, y, xb - xa, kt, nhan, (xa + xb) / 2, y + kt, (xa + xb) / 2, ya); pad.t = Math.max(pad.t, cach + kt + fs); }
      else if (x.canh === 'B') { const y = yb + cach * 1.6; s += o(xa, y, xb - xa, kt, nhan, (xa + xb) / 2, y, (xa + xb) / 2, yb); pad.b = Math.max(pad.b, cach * 1.6 + kt + fs); }
      else { const trai = (x.canh === 'L') === (xLv <= (xa + xb) / 2); if (trai) { const xx = xa - cach - kt; s += o(xx, ya, kt, yb - ya, nhan, xx + kt, (ya + yb) / 2, xa, (ya + yb) / 2); pad.l = Math.max(pad.l, cach + kt + fs); } else { const xx = xb + cach; s += o(xx, ya, kt, yb - ya, nhan, xx, (ya + yb) / 2, xb, (ya + yb) / 2); pad.r = Math.max(pad.r, cach + kt + fs); } } });
    return { s, pad }; }
  root.ADPThemCanh = { dong, veMD, ganNut, veGhep, ghep93, laGhep93, laDQ, GHEP_HE, LOAI, CANH, chuanMa, mc };
})(typeof window !== 'undefined' ? window : globalThis);
