/* 3 · THƯ VIỆN (anh yêu cầu 18/12/2026): khai báo PROFILE NHÔM (đọc DXF / ảnh cho mã mới), KÍNH, PHỤ KIỆN · VẬT TƯ, ĐƠN GIÁ, QUẢN TRỊ.
 * Dùng chung mọi dự án, lưu localStorage 'adp_thuvien_v1' (sao lưu / khôi phục ở 3.6). KHÔNG sửa data/adp-data.js của anh Hậu:
 * mỗi lần tính lại, ap(D) ghi đè đơn giá + thêm mã mới vào D.dmgia / D.kgm (cùng cách tab Hệ nhôm), thêm mặt cắt vào ADP_NCC.ma để file in có hình.
 * Không tự điền giá: ô trống = "thiếu giá". kg/m tính từ DXF = diện tích × 2,71 g/cm³ – ghi nguồn "DXF – chờ số NCC".
 */
(function (root) {
  'use strict';
  const KEY = 'adp_thuvien_v1', RHO = 0.00271;   // kg/m trên mỗi mm² (nhôm 2,71 g/cm³)
  const rong = () => ({ profile: [], kinh: [], pk: [], gia: {}, giaNhom: { gia: '', ngay: '' } });
  // nguồn chính = FILE CODE data/thu-vien-data.js (window.ADP_THU_VIEN_CODE); trình duyệt chỉ giữ bản đang sửa chưa ghi (js/luu-code.js)
  const FILE = 'thu-vien-data.js', BIEN = 'ADP_THU_VIEN_CODE', CODE = root.ADPCode;
  let nguonTV = '';
  let TV = (() => { let lo = null; try { lo = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { lo = null; } const c = CODE ? CODE.chon(BIEN, lo) : { du: lo, nguon: 'trình duyệt' }; nguonTV = c.nguon; return Object.assign(rong(), c.du || {}); })();
  // BỘ QUY TẮC KIỂM TRA nằm trong DỮ LIỆU CODE (anh dặn 18/12/2026: quy tắc phải nằm trên code đầu vào) – data/thu-vien-data.js → quy_tac; sửa ở Thư viện 3.6
  const QT_MAC_DINH = {
    ban_le: { bat: true, nguong_canh: 2500, le_duoi: 3, le_tren: 4, nguon: 'Anh chốt 26/11/2026 (job 94 nhà Thị Mai): cửa đi quay theo CAO CÁNH, > ngưỡng 4 lề / cánh, < ngưỡng 3 lề / cánh; đúng ngưỡng chưa chốt' },
    tay_chong: { bat: true, hang: 'DRAHO', moc1: 490, moc2: 1000, pthc_duoi: '10', pthc_giua: '12', pthc_tren: '14', chong_gio: '12', ma_pthc: 'PTHC221', ma_chong_gio: 'PTSC29A|HYSC', nguon: 'Anh chốt 26/11/2026: cửa sổ hất < 490 PTHC221-10 không chống gió; 490–1000 PTHC221-12 + HYSC-12; > 1000 PTHC221-14 + HYSC-12' },
    chieu_mo: { bat: true, canh_ra: '3303', canh_vao: '3332', loi_ra: 'mở ra', loi_vao: 'mở vào', nguon: 'Anh chốt: VP XF55 quay ngoài C3303 + lõi 79#47/32T, quay trong C3332 + lõi 79#32/47T' },
    ma_ncc: { bat: true, nguon: 'Anh chốt 11/12/2026: catalogue NCC là chuẩn – mã không có trong catalogue phải báo' } };
  if (!TV.quy_tac) TV.quy_tac = JSON.parse(JSON.stringify(QT_MAC_DINH));
  Object.keys(QT_MAC_DINH).forEach(k => { TV.quy_tac[k] = Object.assign({}, QT_MAC_DINH[k], TV.quy_tac[k] || {}); });  if (!Array.isArray(TV.he)) TV.he = [];   // HỆ NHÔM / CÔNG THỨC dùng chung mọi dự án (anh duyệt 18/12/2026, chuyển từ mục 1.3 của từng dự án)
  const sach = () => { const o = JSON.parse(JSON.stringify(TV)); delete o._chua_ghi; return o; };
  if (CODE) CODE.dangKy(FILE, BIEN, sach, luc => { TV._luc_code = luc; TV._chua_ghi = false; try { localStorage.setItem(KEY, JSON.stringify(TV)); } catch (e) { } });
  const luu = () => { TV._chua_ghi = true; try { localStorage.setItem(KEY, JSON.stringify(TV)); } catch (e) { alert('Bộ nhớ trình duyệt đầy – xoá bớt ảnh mặt cắt hoặc sao lưu rồi dọn.'); } if (CODE) CODE.tuGhi(FILE); return true; };
  function napCode() { if (!root[BIEN]) return false; TV = Object.assign(rong(), JSON.parse(JSON.stringify(root[BIEN]))); TV._chua_ghi = false; localStorage.setItem(KEY, JSON.stringify(TV)); nguonTV = 'code'; return true; }
  const homNay = () => new Date().toLocaleDateString('vi-VN');
  const chuan = m => String(m || '').replace(/\s+/g, '').replace(/_/g, '-').toLowerCase();         // = ADPEngine.chuan
  const maGoc = m => String(m || '').replace(/^SHAL\s*/i, '').replace(/\s+/g, '').toUpperCase();  // khoá ADP_NCC.ma
  const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toUpperCase();
  const NHOM_PK = [['PHU KIEN', 'Phụ kiện'], ['GIOANG', 'Gioăng'], ['KE', 'Ke'], ['KEO', 'Keo'], ['VIT', 'Vít'], ['VT KHAC', 'Vật tư khác']];
  const tenNhom = n => ({ NHOM: 'Nhôm', KINH: 'Kính' })[n] || (NHOM_PK.find(x => x[0] === n) || [0, n])[1];

  // ---------- áp vào dữ liệu tính (gọi trong recalc, SAU ADPHe.ap) ----------
  const giaGoc = new WeakMap();
  function ap(D) {
    const co = new Set(D.dmgia.map(x => x.k));
    const them = o => { if (!co.has(o.k)) { D.dmgia.push(o); co.add(o.k); } };
    for (const p of TV.profile) { if (!p.ma) continue; const k = chuan(p.ma); if (Number(p.kgm) > 0) D.kgm[k] = Number(p.kgm);
      them({ k, nhom: 'NHOM', ten: p.ten || p.ma, dvt: 'kg', kgm: Number(p.kgm) || 0, ma: p.ma, hang: p.ncc || '', tv: 1 });
      const nc = root.ADP_NCC && root.ADP_NCC.ma, g = maGoc(p.ma);
      if (nc && p.svg && (!nc[g] || nc[g].tv)) nc[g] = { ncc: p.ncc || 'THƯ VIỆN', ma: p.ma, ten: p.ten || '', he: p.he || '', T: p.T || '', kg: Number(p.kgm) || 0, W: Number(p.W) || 0, H: Number(p.H) || 0, svg: p.svg, ghi: 'Thư viện – ' + (p.nguon || 'tự khai'), tv: 1 }; }
    for (const g of TV.kinh) if (g.ten) them({ k: chuan(g.ten), nhom: 'KINH', ten: g.ten, dvt: 'm2', kgm: 0, ma: g.ten, hang: g.ncc || '', tv: 1 });
    for (const g of TV.pk) if (g.ma) them({ k: chuan(g.ma), nhom: g.nhom || 'PHU KIEN', ten: g.ten || g.ma, dvt: g.dvt || 'cái', kgm: 0, ma: g.ma, hang: g.hang || '', tv: 1 });
    // đơn giá thư viện + kg/m của profile khai riêng (mã trùng DM GIA) ghi đè lên bản gốc; xoá ở thư viện thì trả lại số gốc
    const tvKg = new Map(TV.profile.filter(p => p.ma && Number(p.kgm) > 0).map(p => [chuan(p.ma), Number(p.kgm)]));
    for (const x of D.dmgia) { if (!giaGoc.has(x)) giaGoc.set(x, { gia: x.gia, kgm: x.kgm }); const o = giaGoc.get(x), g = TV.gia[x.k]; x.gia = g && Number(g.gia) > 0 ? Number(g.gia) : o.gia;
      if (x.nhom === 'NHOM' && !x.tv) x.kgm = tvKg.has(x.k) ? tvKg.get(x.k) : o.kgm; }
    if (root.ADPEngine) root.ADPEngine.__tra = undefined;
  }
  const giaNhom = () => Number(TV.giaNhom && TV.giaNhom.gia) || 0;

  // ---------- ĐỐI CHIẾU NCC (anh dặn 18/12/2026: mọi dữ liệu thư viện phải rà soát, sàng lọc, đối chiếu NCC cho chuẩn) ----------
  // data/ncc-catalogue.js = toàn bộ catalogue Việt Pháp (1038 mã) + Nam Sung (767 mã), sinh từ skill /vietphap, /namsung
  function traNCC(ma) { const C = root.ADP_NCC_CAT; if (!C) return null; const g = maGoc(ma);
    if (/^NS/.test(g)) { const r = C.ns[g.replace(/^NS(?!-)/, 'NS-')]; return r ? { ncc: 'NAM SUNG', r } : null; }
    const r = C.vp[g] || C.vp['ADM' + g] || C.vp[g.replace(/^ADM/, '')]; if (r) return { ncc: 'VIỆT PHÁP', r };
    const r2 = C.vp[g.replace(/^C(?=\d)/, '')]; return r2 ? { ncc: 'VIỆT PHÁP', r: r2, gan: 1 } : null; }   // DM GIA ghi C1687, catalogue ghi 1687 → báo "mã NCC ghi khác", không tự coi là trùng
  function doiChieu(o) {
    const t = traNCC(o.ma); if (!t) return { muc: 'KHONG', ghi: 'Không có trong catalogue NCC (Việt Pháp / Nam Sung) – kiểm lại mã' };
    const [ma, , , T, kg, tin, W, H] = t.r, lech = [], k = soTP(o.kgm), w = soTP(o.W), h = soTP(o.H);
    if (t.gan) lech.push('catalogue NCC ghi mã "' + ma + '" – kiểm có cùng thanh không');
    if (k > 0 && kg && Math.abs(k - kg) / kg > 0.02) lech.push('kg/m ' + k + ' ≠ NCC ' + kg);
    if (w > 0 && W && Math.abs(w - W) > 0.5) lech.push('W ' + w + ' ≠ NCC ' + W);
    if (h > 0 && H && Math.abs(h - H) > 0.5) lech.push('H ' + h + ' ≠ NCC ' + H);
    if (o.T && T && soTP(o.T) && Math.abs(soTP(o.T) - soTP(T)) > 0.05) lech.push('dày ' + o.T + ' ≠ NCC ' + T);
    return { muc: lech.length ? 'LECH' : 'KHOP', ghi: lech.length ? lech.join(' · ') : 'Khớp ' + t.ncc + ' ' + ma + (tin && tin !== 'CHẮC' ? ' (kg/m NCC: ' + tin + ')' : ''), ncc: t.ncc, maNCC: ma, kg, W, H, T };
  }
  const pillDC = d => d ? `<span class="pill ${d.muc === 'KHOP' ? 'ok' : d.muc === 'LECH' ? 'w' : 'e'}" title="${String(d.ghi).replace(/"/g, '&quot;')}">${d.muc === 'KHOP' ? 'Khớp NCC' : d.muc === 'LECH' ? 'Lệch NCC' : 'Không có NCC'}</span>` : '';

  // ---------- đọc DXF (ASCII) → mặt cắt: LINE, LWPOLYLINE/POLYLINE (bulge), ARC, CIRCLE, ELLIPSE, SPLINE, INSERT (block lồng) ----------
  function docDxf(txt) {
    const L = txt.split(/\r?\n/), G = []; for (let i = 0; i + 1 < L.length; i += 2) G.push([parseInt(L[i], 10), L[i + 1].trim()]);
    let don = 1; for (let i = 0; i < G.length; i++) if (G[i][0] === 9 && G[i][1] === '$INSUNITS' && G[i + 1]) { const u = +G[i + 1][1]; don = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 }[u] || 1; break; }
    // tách thực thể theo section
    const blocks = {}, ents = []; let sec = '', blk = null;
    for (let i = 0; i < G.length; i++) { const [c, v] = G[i]; if (c !== 0) continue;
      if (v === 'SECTION') { sec = (G[i + 1] || [])[1]; continue; } if (v === 'ENDSEC') { sec = ''; continue; }
      const e = { type: v, g: [] }; let j = i + 1; while (j < G.length && G[j][0] !== 0) { e.g.push(G[j]); j++; }
      if (sec === 'BLOCKS') { if (v === 'BLOCK') { blk = { name: val(e, 2), bx: +val(e, 10) || 0, by: +val(e, 20) || 0, ents: [] }; blocks[blk.name] = blk; } else if (v === 'ENDBLK') blk = null; else if (blk) blk.ents.push(e); }
      else if (sec === 'ENTITIES') ents.push(e); }
    function val(e, c) { const x = e.g.find(p => p[0] === c); return x ? x[1] : undefined; }
    const polys = [];   // {pts:[[x,y]], kin:bool}
    const cung = (cx, cy, r, a0, a1) => { while (a1 <= a0) a1 += Math.PI * 2; const n = Math.max(4, Math.ceil((a1 - a0) / (Math.PI / 36))), o = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
    const bulge = (p, q, b, out) => { if (!b) { out.push(q); return; } const th = 4 * Math.atan(b), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 1e-9) return; const r = d / (2 * Math.sin(th / 2)), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, h = Math.sqrt(Math.max(0, r * r - d * d / 4)) * Math.sign(r) * (b > 0 ? 1 : -1);
      const ux = -(q[1] - p[1]) / d, uy = (q[0] - p[0]) / d, cx = mx + ux * h * (Math.abs(th) > Math.PI ? -1 : 1), cy = my + uy * h * (Math.abs(th) > Math.PI ? -1 : 1);
      const a0 = Math.atan2(p[1] - cy, p[0] - cx); let a1 = Math.atan2(q[1] - cy, q[0] - cx); const n = Math.max(3, Math.ceil(Math.abs(th) / (Math.PI / 36)));
      if (b > 0) { while (a1 < a0) a1 += 2 * Math.PI; } else { while (a1 > a0) a1 -= 2 * Math.PI; }
      const R = Math.hypot(p[0] - cx, p[1] - cy); for (let k = 1; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } };
    function hinh(list, T, sau) {
      if (sau > 6) return; let pl = null;
      const tf = p => { const [a, b, c, d, e, f] = T; return [a * p[0] + c * p[1] + e, b * p[0] + d * p[1] + f]; };
      const day = (pts, kin) => { if (pts.length > 1) polys.push({ pts: pts.map(tf), kin }); };
      for (const e of list) { const t = e.type, n = c => +val(e, c) || 0;
        if (pl && t !== 'VERTEX' && t !== 'SEQEND') { day(pl.pts, pl.kin); pl = null; }
        if (t === 'LINE') day([[n(10), n(20)], [n(11), n(21)]], false);
        else if (t === 'LWPOLYLINE') { const v = []; let cur = null; for (const [c, x] of e.g) { if (c === 10) { cur = [+x, 0, 0]; v.push(cur); } else if (c === 20 && cur) cur[1] = +x; else if (c === 42 && cur) cur[2] = +x; }
          const kin = (n(70) & 1) === 1, out = v.length ? [[v[0][0], v[0][1]]] : []; for (let k = 1; k < v.length; k++) bulge([v[k - 1][0], v[k - 1][1]], [v[k][0], v[k][1]], v[k - 1][2], out); if (kin && v.length > 1) bulge([v[v.length - 1][0], v[v.length - 1][1]], [v[0][0], v[0][1]], v[v.length - 1][2], out); day(out, kin); }
        else if (t === 'POLYLINE') pl = { pts: [], kin: (n(70) & 1) === 1, b: 0 };
        else if (t === 'VERTEX' && pl) { const q = [n(10), n(20)]; if (pl.pts.length) bulge(pl.pts[pl.pts.length - 1], q, pl.b, pl.pts); else pl.pts.push(q); pl.b = n(42); }
        else if (t === 'SEQEND' && pl) { if (pl.kin && pl.pts.length > 1) bulge(pl.pts[pl.pts.length - 1], pl.pts[0], pl.b, pl.pts); day(pl.pts, pl.kin); pl = null; }
        else if (t === 'ARC') day(cung(n(10), n(20), n(40), n(50) * Math.PI / 180, n(51) * Math.PI / 180), false);
        else if (t === 'CIRCLE') day(cung(n(10), n(20), n(40), 0, 2 * Math.PI), true);
        else if (t === 'ELLIPSE') { const cx = n(10), cy = n(20), mx = n(11), my = n(21), k = n(40) || 1, a0 = n(41), a1 = val(e, 42) === undefined ? 2 * Math.PI : n(42), R = Math.hypot(mx, my), rot = Math.atan2(my, mx), o = [];
          let b1 = a1; while (b1 <= a0) b1 += 2 * Math.PI; const m = Math.max(8, Math.ceil((b1 - a0) / (Math.PI / 36))); for (let s = 0; s <= m; s++) { const a = a0 + (b1 - a0) * s / m, x = R * Math.cos(a), y = R * k * Math.sin(a); o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } day(o, Math.abs(b1 - a0 - 2 * Math.PI) < 1e-6); }
        else if (t === 'SPLINE') { const fit = [], ctl = []; let cf = null, cc = null; for (const [c, x] of e.g) { if (c === 11) { cf = [+x, 0]; fit.push(cf); } else if (c === 21 && cf) cf[1] = +x; else if (c === 10) { cc = [+x, 0]; ctl.push(cc); } else if (c === 20 && cc) cc[1] = +x; } day(fit.length > 1 ? fit : ctl, (n(70) & 1) === 1); }
        else if (t === 'INSERT') { const B = blocks[val(e, 2)]; if (!B) continue; const sx = val(e, 41) === undefined ? 1 : n(41), sy = val(e, 42) === undefined ? sx : n(42), r = n(50) * Math.PI / 180, ix = n(10), iy = n(20), co = Math.cos(r), si = Math.sin(r);
          const M = [co * sx, si * sx, -si * sy, co * sy, ix - (co * sx * B.bx - si * sy * B.by), iy - (si * sx * B.bx + co * sy * B.by)], [a, b, c, d, e2, f] = T;
          hinh(B.ents, [a * M[0] + c * M[1], b * M[0] + d * M[1], a * M[2] + c * M[3], b * M[2] + d * M[3], a * M[4] + c * M[5] + e2, b * M[4] + d * M[5] + f], sau + 1); }
        // DIMENSION, TEXT, MTEXT, HATCH, LEADER, POINT… bỏ qua (không phải biên dạng profile)
      }
      if (pl) day(pl.pts, pl.kin);
    }
    hinh(ents, [don, 0, 0, don, 0, 0], 0);
    if (!polys.length) throw new Error('Không thấy nét nào (LINE / POLYLINE / ARC / CIRCLE) trong DXF.');
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; polys.forEach(p => p.pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
    const W = x1 - x0, H = y1 - y0, tol = Math.max(0.02, Math.max(W, H) * 1e-4), gan = (p, q) => Math.abs(p[0] - q[0]) <= tol && Math.abs(p[1] - q[1]) <= tol;
    // ghép nét hở thành vòng kín
    const loops = [], mo = []; polys.forEach(p => { if (p.kin || (p.pts.length > 2 && gan(p.pts[0], p.pts[p.pts.length - 1]))) loops.push(p.pts.slice()); else mo.push(p.pts.slice()); });
    while (mo.length) { let ch = mo.shift(), doi = true;
      while (doi) { doi = false; for (let k = 0; k < mo.length; k++) { const s = mo[k], a = ch[0], b = ch[ch.length - 1];
        if (gan(b, s[0])) ch = ch.concat(s.slice(1)); else if (gan(b, s[s.length - 1])) ch = ch.concat(s.slice(0, -1).reverse()); else if (gan(a, s[s.length - 1])) ch = s.slice(0, -1).concat(ch); else if (gan(a, s[0])) ch = s.slice(1).reverse().concat(ch); else continue;
        mo.splice(k, 1); doi = true; break; }
        if (ch.length > 2 && gan(ch[0], ch[ch.length - 1])) break; }
      if (ch.length > 2 && gan(ch[0], ch[ch.length - 1])) loops.push(ch); else { ch.hoDau = 1; polys.hoDau = (polys.hoDau || 0) + 1; } }
    const dt = p => { let s = 0; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
    const trong = (pt, p) => { let c = false; for (let k = 0, j = p.length - 1; k < p.length; j = k++) { const a = p[k], b = p[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const A = loops.map(dt); let net = 0;
    loops.forEach((p, k) => { let sau = 0; loops.forEach((q, j) => { if (j !== k && A[j] > A[k] && trong(p[0], q)) sau++; }); net += sau % 2 ? -A[k] : A[k]; });
    const f = v => Math.round(v * 100) / 100;
    const svg = polys.map(p => 'M' + p.pts.map(([x, y]) => f(x - x0) + ' ' + f(y1 - y)).join(' L') + (p.kin ? ' Z' : '')).join(' ');
    const canh = []; if (!loops.length) canh.push('Không ghép được đường kín – chưa tính được diện tích / kg/m.'); if (polys.hoDau) canh.push(polys.hoDau + ' chuỗi nét còn hở (không tính vào diện tích).');
    if (W > 600 || W < 3) canh.push('Kích thước ' + f(W) + ' × ' + f(H) + ' mm lạ – kiểm đơn vị bản vẽ (mm) và chỉ để 1 mặt cắt trong file.');
    return { W: f(W), H: f(H), A: f(net), kgm: net > 0 ? Math.round(net * RHO * 1000) / 1000 : 0, svg, nVong: loops.length, canh };
  }
  // ảnh → PNG thu nhỏ (≤ 520 px) để lưu trình duyệt
  const docAnh = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 520 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); }; im.onerror = () => rej(new Error('Không mở được ảnh')); im.src = r.result; }; r.onerror = () => rej(r.error); r.readAsDataURL(file); });
  const thumb = (svg, W, H, w, h) => (W = +W || 1, H = +H || 1, svg) ? `<svg width="${w || 64}" height="${h || 40}" viewBox="${-Math.max(W, H) / 30} ${-Math.max(W, H) / 30} ${W + Math.max(W, H) / 15} ${H + Math.max(W, H) / 15}" style="background:#fff;border-radius:4px"><path d="${svg}" fill="none" stroke="#111" stroke-width="${Math.max(W, H) / 70}" stroke-linejoin="round"/></svg>` : '';

  // ---------- Excel nhập / xuất ----------
  const COT = { MA: 'ma', MANCC: 'ma', MAVATTU: 'ma', TEN: 'ten', TENGOI: 'ten', DIENGIAI: 'ten', TENTHANH: 'ten', HE: 'he', NCC: 'ncc', NHACUNGCAP: 'ncc', T: 'T', DAY: 'T', DODAY: 'T', DAYMM: 'T', KGM: 'kgm', TYTRONG: 'kgm', W: 'W', RONG: 'W', H: 'H', CAO: 'H',
    DONGIA: 'gia', GIA: 'gia', NGAY: 'ngay', NGAYHIEULUC: 'ngay', DVT: 'dvt', HANG: 'hang', NHOM: 'nhom', CAUTAO: 'cau_tao', BIENTHE: 'bien_the', MADAT: 'ma_dat', MADATHANG: 'ma_dat', GHICHU: 'ghi' };
  async function docExcel(file) {
    const sh = await root.ADPNhap.docXlsx(await file.arrayBuffer()), rows = sh[Object.keys(sh)[0]] || [];
    const h = rows.findIndex(r => r && r.some(c => /^MA/.test(khongDau(c).replace(/[^A-Z0-9]/g, '')))); if (h < 0) throw new Error('Không thấy dòng tiêu đề có cột MÃ.');
    const map = rows[h].map(c => COT[khongDau(c).replace(/[^A-Z0-9]/g, '')] || null);
    return rows.slice(h + 1).filter(r => r && r.some(c => String(c == null ? '' : c).trim())).map(r => { const o = {}; map.forEach((k, i) => { if (k && r[i] != null && String(r[i]).trim() !== '') o[k] = String(r[i]).trim(); }); return o; }).filter(o => o.ma || o.ten);
  }
  const C = (v, s) => ({ v, s });
  // ---------- FORM CHUẨN (anh yêu cầu 18/12/2026): web tự tạo file Excel mẫu, cột (*) KHOÁ không sửa, ô trắng nhập được;
  //            nhập lại CHỈ nhận đúng form chuẩn (mã form ở dòng 2). Sheet bảo vệ không mật khẩu, có danh sách chọn. ----------
  const FORM_V = 'v1';
  // ảnh mặt cắt cho ô Excel: từ đường SVG (catalogue / DXF) hoặc ảnh PNG đã lưu → PNG bytes
  async function pngTu(o, wPt, hPt) { wPt = wPt || 54; hPt = hPt || 36;
    if (o.svg && +o.W > 0 && +o.H > 0) { const k = 4, c = document.createElement('canvas'); c.width = wPt * k; c.height = hPt * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      const W = +o.W, H = +o.H, sc = Math.min((wPt - 6) / W, (hPt - 6) / H); g.setTransform(k * sc, 0, 0, k * sc, k * (wPt - W * sc) / 2, k * (hPt - H * sc) / 2); g.lineWidth = 0.9 / sc; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.stroke(new Path2D(o.svg));
      return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer()); }
    if (o.anh && /^data:image\/png/.test(o.anh)) return new Uint8Array(await (await fetch(o.anh)).arrayBuffer());
    return null; }
  // đọc ảnh dán trong form (cột Mặt cắt): giải nén xlsx, drawing → { dòng 0-based: dataURL }
  async function docAnhForm(buf) { const u = new Uint8Array(buf), dv = new DataView(buf), out = {}; let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return {};
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) { const met = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), ds = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true); out[name] = { met, raw: u.subarray(ds, ds + csz) }; p += 46 + nl + el + cl; }
    const bin = async nm => { const f = out[nm]; if (!f) return null; if (f.met === 0) return f.raw; const d = new DecompressionStream('deflate-raw'), w = d.writable.getWriter(); w.write(f.raw); w.close(); return new Uint8Array(await new Response(d.readable).arrayBuffer()); };
    const txt = async nm => { const b = await bin(nm); return b ? new TextDecoder().decode(b) : ''; };
    const sr = await txt('xl/worksheets/_rels/sheet1.xml.rels'), dm = sr.match(/Target="([^"]*drawings\/[^"]+)"/); if (!dm) return {};
    const dn = 'xl/drawings/' + dm[1].split('/').pop(), dx = await txt(dn), dr = await txt('xl/drawings/_rels/' + dn.split('/').pop() + '.rels'), rel = {}; dr.replace(/Id="([^"]+)"[^>]*Target="([^"]+)"/g, (_, i, t) => { rel[i] = 'xl/' + t.replace(/^\.\.\//, ''); });
    const kq = {}; for (const a of dx.split(/<xdr:(?:oneCellAnchor|twoCellAnchor|absoluteAnchor)/).slice(1)) { const r = a.match(/<xdr:from>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/), b = a.match(/r:embed="([^"]+)"/); if (!r || !b || !rel[b[1]]) continue;
      const by = await bin(rel[b[1]]); if (!by) continue; const ext = rel[b[1]].split('.').pop().toLowerCase(), mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/' + ext; let s = ''; for (let i = 0; i < by.length; i += 8192) s += String.fromCharCode.apply(null, by.subarray(i, i + 8192)); kq[+r[1]] = 'data:' + mime + ';base64,' + btoa(s); }
    return kq; }
  async function taoForm(ctx, F, dong) {
    const N = F.cot.length, cg = root.ADPXlsx.colName, trong = F.trong == null ? 200 : F.trong, r0 = 5;
    const rows = [[C(F.ten.toUpperCase(), 'title')], [C('ADP-FORM · ' + F.id + ' · ' + FORM_V + ' · ' + homNay() + ' — Cột có (*) là cột KHOÁ: không sửa được, dòng mới phải nhập đủ. Ô trắng nhập / sửa được. Dòng 5 in nghiêng là DÒNG MẪU để điền theo – khoá, KHÔNG nhập, KHÔNG tính. Thêm dòng mới ở vùng trống bên dưới. Giữ nguyên dòng 1–5.', 'note')], [], F.cot.map(c => C(c.ten + (c.sao ? ' (*)' : ''), 'hdr'))];
    // DÒNG MẪU (anh dặn 18/12/2026): luôn có 1 dòng mẫu đầu bảng, khoá, cột công thức để trống – nhập lại bỏ qua, không cộng vào tổng
    const mau = Object.assign({}, typeof F.mau === 'function' ? F.mau() : F.mau || {}, { ghi: '← DÒNG MẪU – chỉ để điền theo, không nhập, không tính' });
    rows.push(F.cot.map(c => c.f || c.hinh ? C('', 'ctI') : C(mau[c.k] == null ? '' : mau[c.k], 'ctI')));
    const cH = F.cot.findIndex(c => c.hinh), anh = []; if (cH >= 0) { const b = await pngTu(mau); if (b) anh.push({ r: rows.length - 1, png: b }); }
    const kieu = (c, mo) => (c.kieu === 'tien' ? 'money' : c.kieu === 'so' ? 'num2' : c.kieu === 'giua' ? 'cellc' : 'cell') + (mo ? '!m' : '');
    const cf = (c, r) => ({ f: c.f(r), s: 'ln2' });
    for (const o of dong) { if (cH >= 0) { const b = await pngTu(o); if (b) anh.push({ r: rows.length, png: b }); } const r = rows.length + 1; rows.push(F.cot.map(c => { if (c.f) return cf(c, r); if (c.hinh) return C('', 'cell!m'); const v = o[c.k], so = (c.kieu === 'tien' || c.kieu === 'so') && v !== '' && v != null && isFinite(+v); return { v: so ? +v : (v == null ? '' : String(v)), s: c.sao ? (c.kieu === 'tien' || c.kieu === 'so' ? 'ln2' : 'lc') : kieu(c, true) }; })); }
    for (let i = 0; i < trong; i++) { const r = rows.length + 1; rows.push(F.cot.map(c => c.f ? cf(c, r) : ({ v: '', s: kieu(c, true) }))); }
    const r1 = rows.length, kiemTra = F.cot.map((c, i) => c.ds ? { sqref: cg(i) + r0 + ':' + cg(i) + r1, list: c.ds } : null).filter(Boolean);
    const heights = { 1: 36 }; if (cH >= 0) for (let i = 4; i < rows.length; i++) heights[i] = 42;
    const sh = { name: F.ten.slice(0, 30), widths: F.cot.map(c => c.w || 14), rows, merges: ['A1:' + cg(N - 1) + '1', 'A2:' + cg(N - 1) + '2'], heights, freezeRow: 4, landscape: true, baoVe: true, choAnh: cH >= 0, kiemTra, images: anh.map(x => ({ png: x.png, c: cH, r: x.r, dx: 4, dy: 3, w: 54, h: 36 })) };
    ctx.download('FORM_' + F.id + '_' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '.xlsx', root.ADPXlsx.build({ sheets: [sh] }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  async function docForm(file, F) {
    const sh = await root.ADPNhap.docXlsx(await file.arrayBuffer()), rows = sh[Object.keys(sh)[0]] || [];
    const ma = rows.slice(0, 3).map(r => (r || []).join(' ')).join(' '), m = ma.match(/ADP-FORM · ([A-Z0-9-]+) ·/);
    if (!m) throw new Error('File không phải form chuẩn của web (thiếu mã ADP-FORM ở dòng 2). Bấm "Tải form chuẩn" để lấy mẫu rồi điền.');
    if (m[1] !== F.id) throw new Error('Đây là form ' + m[1] + ', mục này cần form ' + F.id + '.');
    const h = rows.findIndex(r => r && F.cot.filter(c => r.some(x => khongDau(String(x || '').replace(/\(\*\)/, '')).replace(/[^A-Z0-9]/g, '') === khongDau(c.ten).replace(/[^A-Z0-9]/g, ''))).length >= Math.min(2, F.cot.length));
    if (h < 0) throw new Error('Không thấy dòng tiêu đề của form – đừng sửa dòng 1–4.');
    const map = rows[h].map(x => { const t = khongDau(String(x || '').replace(/\(\*\)/, '')).replace(/[^A-Z0-9]/g, ''); const c = F.cot.find(c => khongDau(c.ten).replace(/[^A-Z0-9]/g, '') === t); return c ? c.k : null; });
    const anhDong = F.cot.some(c => c.hinh) ? await docAnhForm(await file.arrayBuffer()) : {};
    const out = [], loi = [];
    rows.slice(h + 1).forEach((r, i) => { if (!r || !r.some(x => String(x == null ? '' : x).trim())) return; if (r.some(x => /DÒNG MẪU/.test(String(x == null ? '' : x)))) return; /* bỏ dòng mẫu */ const o = { _dong: h + 2 + i }; map.forEach((k, j) => { if (k && r[j] != null && String(r[j]).trim() !== '') o[k] = String(r[j]).trim(); }); if (anhDong[o._dong - 1]) o.anh = anhDong[o._dong - 1];
      const thieu = F.cot.filter(c => (c.sao || c.bat) && !o[c.k]).map(c => c.ten); if (thieu.length) loi.push('Dòng ' + o._dong + ': thiếu ' + thieu.join(', ')); else out.push(o); });
    return { ds: out, loi };
  }
  // dòng mẫu lấy SỐ THẬT từ catalogue NCC / DM GIA (không bịa số); đơn giá mẫu chỉ ghi chữ hướng dẫn
  const mauNCC = () => { const nc = (root.ADP_NCC && root.ADP_NCC.ma) || {}, x = Object.values(nc).find(o => o.kg && o.W && o.ten && o.svg && !o.tv) || {}; return { ma: x.ma || '', ten: x.ten || '', he: x.he || '', ncc: x.ncc || 'VIỆT PHÁP', T: x.T || '', kgm: x.kg || '', W: x.W || '', H: x.H || '', svg: x.svg || '' }; };
  const mauDM = nh => { const D = root.ADP_DATA, x = D && D.dmgia.find(o => o.nhom === nh && o.ma) || {}; return x; };
  const FORM = {
    profile: { id: 'PROFILE', ten: 'Form chuan profile nhom', mau: mauNCC, cot: [{ k: 'ma', ten: 'Mã NCC', sao: 1, w: 16 }, { k: 'ten', ten: 'Tên thanh', w: 30 }, { k: 'he', ten: 'Hệ', w: 24 }, { k: 'ncc', ten: 'NCC', w: 13, ds: ['VIỆT PHÁP', 'NAM SUNG', 'KHÁC'] }, { k: 'T', ten: 'Dày T (mm)', w: 10, kieu: 'giua' }, { k: 'kgm', ten: 'kg/m', w: 10, kieu: 'so' }, { k: 'W', ten: 'Rộng W (mm)', w: 11, kieu: 'so' }, { k: 'H', ten: 'Cao H (mm)', w: 11, kieu: 'so' }, { k: 'ghi', ten: 'Ghi chú', w: 26 }, { k: '_cay', ten: 'kg / cây 6 m', w: 11, f: r => `IF(ISNUMBER(F${r}),ROUND(F${r}*6,2),"")` }, { k: '_hinh', ten: 'Mặt cắt (dán ảnh vào ô)', w: 13, hinh: 1 }] },
    kinh: { id: 'KINH', ten: 'Form chuan kinh', mau: () => ({ ten: mauDM('KINH').ten || 'kính trắng cường lực 8mm', cau_tao: '(vd 8 CL · 6.38 · 5+9A+5)', day: '(mm)', ncc: mauDM('KINH').hang || '' }), cot: [{ k: 'ten', ten: 'Tên kính', sao: 1, w: 34 }, { k: 'cau_tao', ten: 'Cấu tạo', w: 18 }, { k: 'day', ten: 'Tổng dày (mm)', w: 12, kieu: 'giua' }, { k: 'ncc', ten: 'NCC', w: 16 }, { k: 'ghi', ten: 'Ghi chú', w: 28 }] },
    pk: { id: 'PHU-KIEN', ten: 'Form chuan phu kien vat tu', mau: () => { const x = mauDM('PHU KIEN'); return { ma: x.ma || '', ten: x.ten || '', nhom: 'Phụ kiện', hang: x.hang || '', dvt: x.dvt || '', bien_the: '(#SX / #LD)', ma_dat: x.ma || '' }; }, cot: [{ k: 'ma', ten: 'Mã', sao: 1, w: 18 }, { k: 'ten', ten: 'Tên', w: 36 }, { k: 'nhom', ten: 'Nhóm', w: 12, ds: NHOM_PK.map(x => x[1]) }, { k: 'hang', ten: 'Hãng', w: 12 }, { k: 'dvt', ten: 'ĐVT', w: 8, kieu: 'giua' }, { k: 'bien_the', ten: 'Biến thể', w: 10, ds: ['#SX', '#LD'] }, { k: 'ma_dat', ten: 'Mã đặt hàng', w: 16 }, { k: 'ghi', ten: 'Ghi chú', w: 24 }] },
    gia: { id: 'DON-GIA', ten: 'Form chuan don gia', trong: 0, mau: () => { const x = mauDM('PHU KIEN'); return { nhom: 'Phụ kiện', ma: x.ma || '', ten: x.ten || '', dvt: x.dvt || '', gia: '(số đồng chưa VAT, không dấu chấm)', ngay: '(dd/mm/yyyy)' }; }, cot: [{ k: 'nhom', ten: 'Nhóm', sao: 1, w: 12 }, { k: 'ma', ten: 'Mã', sao: 1, w: 22 }, { k: 'ten', ten: 'Tên', sao: 1, w: 44 }, { k: 'dvt', ten: 'ĐVT', sao: 1, w: 8 }, { k: 'gia', ten: 'Đơn giá chưa VAT (đ)', w: 16, kieu: 'tien' }, { k: 'ngay', ten: 'Hiệu lực', w: 12, kieu: 'giua' }, { k: 'ghi', ten: 'Ghi chú', w: 20 }, { k: '_vat', ten: 'Giá có VAT 8% (đ)', w: 16, f: r => `IF(ISNUMBER(E${r}),ROUND(E${r}*1.08,0),"")` }] },
  };
  const soVN = v => Number(String(v == null ? '' : v).replace(/[.\s]/g, '').replace(',', '.')) || 0;   // 1.250.000 → 1250000; 2,05 → 2.05
  const soTP = v => Number(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')) || 0;      // kg/m, mm
  function xuatExcel(ctx, ten, cot, dong, rong, them) {
    const rows = [[C(ten.toUpperCase(), 'title')], [C('Thư viện ADP Bóc Tách · xuất ' + homNay(), 'note')], [], cot.map(c => C(c, 'hdr'))].concat(dong);
    const sheets = [{ name: ten.slice(0, 30), widths: rong, rows, merges: ['A1:' + root.ADPXlsx.colName(cot.length - 1) + '1'], freezeRow: 4, landscape: true }].concat(them || []);
    ctx.download('THU-VIEN_' + khongDau(ten).replace(/[^A-Z0-9]+/g, '-') + '_' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '.xlsx', root.ADPXlsx.build({ sheets }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  // ---------- giao diện ----------
  let loc = { q: '', nhom: '', dung: false, thieu: false, trang: 0 }, sua = null, xemDxf = null;
  const PAGE = 150;
  const dangDung = () => { const A = root.ADPApp, T = A && A.TONG, s = new Set(); if (!T) return s; for (const g of T.vt.values()) s.add(chuan(g.ma)); for (const g of T.kinh.values()) s.add(chuan(g.ten)); for (const g of T.nhom.values()) s.add(chuan(g.ma)); return s; };
  const timKhop = (o, q) => !q || khongDau([o.ma, o.ten, o.he, o.hang, o.ncc].join(' ')).includes(khongDau(q));
  const trangBar = (n, ctx) => n > PAGE ? `<div class="bar"><button class="btn sm" data-trang="-1" ${loc.trang ? '' : 'disabled'}>‹ Trước</button><span class="mut m">${loc.trang * PAGE + 1}–${Math.min(n, (loc.trang + 1) * PAGE)} / ${n}</span><button class="btn sm" data-trang="1" ${(loc.trang + 1) * PAGE < n ? '' : 'disabled'}>Sau ›</button></div>` : `<div class="mut m">${n} dòng</div>`;
  const locBar = (nhomOpts, coDung) => `<div class="bar"><input id="tv-q" placeholder="Tìm mã, tên, hãng… (không dấu cũng được)" value="${(loc.q || '').replace(/"/g, '&quot;')}" style="min-width:260px">${nhomOpts ? `<select id="tv-nhom"><option value="">${nhomOpts && nhomOpts[0] && nhomOpts[0][0] === 'LECH' ? 'Mọi dòng' : 'Mọi nhóm'}</option>${nhomOpts.map(o => `<option value="${o[0]}" ${loc.nhom === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>` : ''}${coDung ? `<label class="mut" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="tv-dung" ${loc.dung ? 'checked' : ''} style="width:auto"> Chỉ mã dự án đang dùng</label><label class="mut" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="tv-thieu" ${loc.thieu ? 'checked' : ''} style="width:auto"> Chỉ mã thiếu giá</label>` : ''}</div>`;
  let mucCu = '';

  function render(el, muc, ctx) {
    if (muc === 'tv-quy-tac') {   // 3.6 Quy tắc kiểm tra – dữ liệu TV.quy_tac (ghi vào data/thu-vien-data.js)
      const Q = TV.quy_tac, o = (nhom, k, nhan, w) => `<div><label>${nhan}</label><input data-qt="${nhom}.${k}" value="${ctx.esc(Q[nhom][k] == null ? '' : Q[nhom][k])}"${w ? ' style="width:' + w + '"' : ''}></div>`, bat = (nhom, ten) => `<label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" data-qt="${nhom}.bat" ${Q[nhom].bat ? 'checked' : ''}> ${ten}</label>`;
      el.innerHTML = `<h1>Quy tắc kiểm tra</h1><div class="sub">Bộ quy tắc dùng cho mục Kiểm tra của MỌI dự án. Nằm trong file code <span class="m">data/thu-vien-data.js</span> (quy_tac) – sửa ở đây là ghi vào code. Chỉ dùng để BÁO, không tự đổi số của file tính.</div>
        <div class="card">${bat('ban_le', '1. Bản lề cửa đi quay theo cao cánh')}<div class="grid g3" style="margin-top:8px">${o('ban_le', 'nguong_canh', 'Ngưỡng cao cánh (mm)')}${o('ban_le', 'le_duoi', 'Lề / cánh khi cánh < ngưỡng')}${o('ban_le', 'le_tren', 'Lề / cánh khi cánh > ngưỡng')}</div><div class="mut" style="margin-top:6px">${ctx.esc(Q.ban_le.nguon)}</div></div>
        <div class="card">${bat('tay_chong', '2. Tay chống cửa sổ hất theo cao cánh hất')}<div class="grid g4" style="margin-top:8px">${o('tay_chong', 'hang', 'Hãng áp dụng')}${o('tay_chong', 'moc1', 'Mốc 1 (mm)')}${o('tay_chong', 'moc2', 'Mốc 2 (mm)')}${o('tay_chong', 'ma_pthc', 'Mã tay chống ma sát')}${o('tay_chong', 'pthc_duoi', 'Cỡ khi < mốc 1')}${o('tay_chong', 'pthc_giua', 'Cỡ mốc 1 – mốc 2')}${o('tay_chong', 'pthc_tren', 'Cỡ khi > mốc 2')}${o('tay_chong', 'chong_gio', 'Cỡ chống gió (từ mốc 1)')}${o('tay_chong', 'ma_chong_gio', 'Mã chống gió (nhiều mã nối |)')}</div><div class="mut" style="margin-top:6px">${ctx.esc(Q.tay_chong.nguon)}</div></div>
        <div class="card">${bat('chieu_mo', '3. Cánh + lõi khoá theo chiều mở cửa đi')}<div class="grid g4" style="margin-top:8px">${o('chieu_mo', 'canh_ra', 'Mã cánh mở ra (chứa)')}${o('chieu_mo', 'canh_vao', 'Mã cánh mở vào (chứa)')}${o('chieu_mo', 'loi_ra', 'Tên lõi mở ra (chứa)')}${o('chieu_mo', 'loi_vao', 'Tên lõi mở vào (chứa)')}</div><div class="mut" style="margin-top:6px">${ctx.esc(Q.chieu_mo.nguon)}</div></div>
        <div class="card">${bat('ma_ncc', '4. Mã nhôm phải có trong catalogue NCC')}<div class="mut" style="margin-top:6px">${ctx.esc(Q.ma_ncc.nguon)}</div></div>
        <div class="bar"><button class="btn" id="qt-goc">↺ Về quy tắc anh đã chốt</button><span class="mut">Trạng thái code: ${ctx.esc(CODE ? CODE.trangThai(FILE) : '')}</span></div>`;
      el.onchange = e => { const k = e.target.dataset.qt; if (!k) return; const [n, f] = k.split('.'); const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value.trim(); TV.quy_tac[n][f] = (typeof QT_MAC_DINH[n][f] === 'number' && v !== '' && !isNaN(+v)) ? +v : v; luu(); ctx.recalc(); ctx.toast('Đã ghi quy tắc vào code'); };
      el.onclick = async e => { if (e.target.id === 'qt-goc' && await ctx.hoi('Đặt lại toàn bộ quy tắc về bản anh đã chốt?', 'Đặt lại')) { TV.quy_tac = JSON.parse(JSON.stringify(QT_MAC_DINH)); luu(); ctx.recalc(); render(el, muc, ctx); } };
      return; }    if (muc === 'tv-he') {   // 3.5 Hệ nhôm · công thức – bảng QUY TẮC của he.js, dữ liệu là TV.he (thư viện chung)
      const da = ctx.duAn ? ctx.duAn() : {}, prox = { get he_list() { return TV.he; }, set he_list(v) { TV.he = v; }, doday: da.doday, kinh: da.kinh, pk: da.pk };
      el.innerHTML = '<div class="msg ok" style="margin-bottom:10px"><b>Thư viện chung:</b> hệ nhôm và công thức khai ở đây dùng cho MỌI dự án (đấu thầu và sản xuất). Hệ 55 gốc là file chốt của anh Hậu (chỉ đọc); hệ <b>55B</b> = hệ 55 + quy tắc bản lề theo CAO CÁNH (anh chốt) – mặc định cho dự án mới. Dự án chọn hệ ở Thông tin dự án / từng bộ cửa.</div><div id="tv-he-in"></div>';
      if (root.ADPHe) root.ADPHe.render(el.querySelector('#tv-he-in'), { P: prox, D: ctx.D, recalc: () => { luu(); ctx.recalc(); }, toast: ctx.toast, download: ctx.download });
      return; }
    if (muc !== mucCu) { loc = { q: '', nhom: '', dung: muc === 'tv-gia', thieu: false, trang: 0 }; sua = null; xemDxf = null; mucCu = muc; }
    const { esc, fmt } = ctx, D = ctx.D, re = () => render(el, muc, ctx), doi = () => { luu(); ctx.recalc(); re(); };
    let h = '';
    if (muc === 'tv-profile') {
      const nc = (root.ADP_NCC && root.ADP_NCC.ma) || {}, ds = new Map();
      // THƯ VIỆN CHUNG cho cả phần mềm (anh dặn 18/12/2026): TOÀN BỘ catalogue Việt Pháp (data/ncc-catalogue.js) + mặt cắt, dim NCC (data/ncc-mat-cat.js)
      const CAT = root.ADP_NCC_CAT || { vp: {} }, MC = (root.ADP_NCC_MC && root.ADP_NCC_MC.vp) || {};
      for (const [k, r] of Object.entries(CAT.vp)) { const m = MC[k] || {};
        ds.set(maGoc(r[0]), { ma: r[0], ten: r[1], he: r[2], ncc: 'VIỆT PHÁP', T: r[3], kgm: r[4], kg_tin: r[5], W: r[6], H: r[7], svg: m.svg || '', anh: m.anh, dung: m.dung, kt: m.kt, dim: m.dim, mc: m.mc, tr: m.tr, kgn: m.kgn, ht: m.ht, nguon: 'Catalogue NCC' }); }
      // DM GIA: mã có trong catalogue → gắn vào dòng catalogue để đối chiếu kg/m; mã không có → dòng riêng (báo không có trong NCC)
      for (const x of D.dmgia) if (x.nhom === 'NHOM' && !x.tv) { const c = ds.get(maGoc(x.ma));
        if (c) { c.kgDm = x.kgm; c.dm = 1; } else ds.set(maGoc(x.ma), { ma: x.ma, ten: x.ten, kgm: x.kgm, nguon: 'DM GIA' }); }
      // khoá theo mã NCC thật: mã bí danh (ADMS6516 = ADM 6516) không hiện 2 dòng
      for (const [k, x] of Object.entries(nc)) if (!x.tv) { const c = ds.get(maGoc(x.ma || k)) || {};
        ds.set(maGoc(x.ma || k), Object.assign({}, c, { ma: x.ma, ten: x.ten || c.ten, he: x.he || c.he, ncc: x.ncc, T: x.T, kgm: x.kg, kg_tin: x.kg_tin, W: x.W, H: x.H, svg: x.svg || c.svg, anh: c.anh, dung: c.dung, kt: x.kt || c.kt, dim: x.dim || c.dim, mc: x.mc || c.mc, nguon: 'Catalogue NCC', duAn: 1 })); }
      TV.profile.forEach((p, i) => ds.set(maGoc(p.ma), Object.assign({}, p, { i, nguon: 'Thư viện · ' + (p.nguon || 'tự khai') })));
      const dsAll = [...ds.values()].map(o => Object.assign(o, { dc: /^Catalogue/.test(o.nguon) ? (o.dm ? doiChieu({ ma: o.ma, kgm: o.kgDm }) : null) : doiChieu(o) })), tk = { KHOP: 0, LECH: 0, KHONG: 0 }; dsAll.forEach(o => { if (o.dc) tk[o.dc.muc]++; });
      const khopLoc = o => !loc.nhom || (loc.nhom === 'DUAN' ? o.duAn : loc.nhom === 'NOHINH' ? (o.ncc === 'VIỆT PHÁP' && !o.svg && !o.anh) : (o.dc && o.dc.muc === loc.nhom));
      const all = dsAll.filter(o => timKhop(o, loc.q) && khopLoc(o)).sort((a, b) => (b.i != null) - (a.i != null) || (b.duAn ? 1 : 0) - (a.duAn ? 1 : 0) || String(a.ma).localeCompare(String(b.ma), 'vi', { numeric: true }));
      const f = sua || {}, v = k => esc(f[k] == null ? '' : f[k]);
      const form = sua ? `<div class="card"><h2>${sua.i != null ? 'Sửa profile ' + esc(sua.ma) : 'Thêm profile mới'}</h2>
        <div class="grid g4">${[['ma', 'Mã NCC *'], ['ten', 'Tên thanh'], ['he', 'Hệ'], ['T', 'Dày T (mm)'], ['kgm', 'kg/m'], ['W', 'Rộng W (mm)'], ['H', 'Cao H (mm)'], ['ghi', 'Ghi chú']].map(([k, l]) => `<div><label>${l}</label><input data-f="${k}" value="${v(k)}"></div>`).join('')}
        <div><label>NCC</label><select data-f="ncc">${['VIỆT PHÁP', 'NAM SUNG', 'KHÁC'].map(o => `<option ${f.ncc === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div></div>
        <div class="bar" style="margin-top:10px"><label class="btn pri" style="margin:0">⬆ Đọc mặt cắt từ file DXF / ảnh<input type="file" id="tv-file" accept=".dxf,.png,.jpg,.jpeg,.webp,.dwg" hidden></label><span class="mut">DXF: tự vẽ mặt cắt, đo W × H, diện tích → kg/m. Ảnh: lưu làm hình, W × H nhập tay. DWG: lưu sang DXF trong AutoCAD trước.</span></div>
        ${xemDxf ? `<div class="grid g2" style="margin-top:8px"><div style="background:#fff;border-radius:10px;padding:8px;text-align:center">${xemDxf.svg ? thumb(xemDxf.svg, xemDxf.W, xemDxf.H, 320, 220) : `<img src="${xemDxf.anh}" style="max-width:100%;max-height:240px">`}</div><div>${xemDxf.svg ? `<div class="msg ok">Đọc DXF: W ${fmt(xemDxf.W, 2)} × H ${fmt(xemDxf.H, 2)} mm · ${xemDxf.nVong} đường kín · diện tích ${fmt(xemDxf.A, 2)} mm² → kg/m ≈ ${fmt(xemDxf.kgm, 3)} (× 2,71 g/cm³)</div><div class="msg w">kg/m tính từ hình là số tham khảo – đặt hàng theo số NCC công bố (ô vàng chờ anh).</div>` : '<div class="msg w">Ảnh chỉ lưu làm hình – nhập W × H, kg/m theo catalogue NCC.</div>'}${(xemDxf.canh || []).map(c => `<div class="msg e">${esc(c)}</div>`).join('')}</div></div>` : (f.svg || f.anh ? `<div style="margin-top:8px">${f.svg ? thumb(f.svg, +f.W, +f.H, 240, 150) : `<img src="${f.anh}" style="max-height:160px">`}</div>` : '')}
        <div class="bar" style="margin-top:10px"><button class="btn pri" id="tv-luu">Lưu vào thư viện</button><button class="btn" id="tv-huy">Huỷ</button></div></div>` : '';
      const dong = all.slice(loc.trang * PAGE, (loc.trang + 1) * PAGE).map(o => `<tr><td>${(o.svg || (o.anh && o.ncc === 'VIỆT PHÁP')) ? (root.ADPMatCat ? '<span data-mc="' + esc(maGoc(o.ma)) + '" title="Bấm xem mặt cắt đủ kích thước NCC" style="cursor:zoom-in;display:inline-block">' + root.ADPMatCat.svg(o, { w: 150, h: 96 }) + '</span>' : thumb(o.svg, +o.W || 1, +o.H || 1)) : o.anh ? `<img src="${o.anh}" style="height:40px">` : ''}</td><td class="nw"><b>${esc(o.ma)}</b></td><td>${esc(o.ten || '')}</td><td>${esc(o.he || '')}</td><td>${esc(o.ncc || '')}</td><td class="n">${esc(o.T || '')}</td><td class="n">${o.kgm ? fmt(+o.kgm, 3) : ''}</td><td class="n">${o.W ? fmt(+o.W, 1) + ' × ' + fmt(+o.H, 1) : ''}</td><td>${pillDC(o.dc)}${o.dc && o.dc.muc !== 'KHOP' ? '<div class="mut" style="font-size:11px">' + esc(o.dc.ghi) + '</div>' : ''}</td><td><span class="pill ${o.i != null ? 'ok' : ''}">${esc(o.nguon)}</span>${(o.tr || o.kgn) && root.ADPMatCat ? '<div class="mut" style="font-size:11px;min-width:170px;margin-top:4px">' + esc(root.ADPMatCat.nguonNgan(o)) + '</div>' : ''}</td><td class="nw">${o.i != null ? `<button class="btn sm" data-sua="${o.i}">Sửa</button> <button class="btn sm dan" data-xoa="${o.i}">✕</button>` : ''}</td></tr>`).join('');
      h = `<h1>Profile nhôm</h1><div class="sub"><b>Thư viện chung cho cả phần mềm.</b> Catalogue NCC Việt Pháp là chuẩn – chỉ xem (Nam Sung đưa vào sau). Mã mới chưa có trong catalogue khai ở Thư viện: nhập tay, đọc DXF hoặc ảnh. Mã mới dùng được ngay trong Hệ nhôm, BOM, list cắt, đơn đặt nhôm (có hình mặt cắt).</div>
        <div class="bar"><button class="btn pri" id="tv-them">＋ Thêm profile mới</button><button class="btn" id="tv-xuat">⬇ Xuất form chuẩn (Excel)</button><label class="btn" style="margin:0">⬆ Nhập từ form chuẩn<input type="file" id="tv-xl" accept=".xlsx" hidden></label></div>
        ${form}<div class="msg ${tk.LECH || tk.KHONG ? 'w' : 'ok'}">Đối chiếu catalogue NCC (${esc((root.ADP_NCC_CAT || {}).tao || 'chưa nạp')}): <b>${tk.KHOP}</b> khớp · <b>${tk.LECH}</b> lệch · <b>${tk.KHONG}</b> không có trong NCC – mã DM GIA + thư viện; catalogue NCC là chuẩn, dòng lệch / không có cần soát.</div>${'<div class="msg ok">Catalogue Việt Pháp: <b>' + dsAll.filter(o => o.ncc === 'VIỆT PHÁP').length + '</b> mã · <b>' + dsAll.filter(o => o.ncc === 'VIỆT PHÁP' && o.svg).length + '</b> có mặt cắt NCC (' + dsAll.filter(o => o.ncc === 'VIỆT PHÁP' && o.dung).length + ' hộp dựng theo số NCC) · <b>' + dsAll.filter(o => o.ncc === 'VIỆT PHÁP' && !o.svg && o.anh).length + '</b> ảnh cắt PDF NCC · <b>' + dsAll.filter(o => o.ncc === 'VIỆT PHÁP' && o.dim).length + '</b> có dim NCC · ' + dsAll.filter(o => o.duAn).length + ' mã đang dùng trong dự án (lên đầu).</div>' + locBar([['DUAN', 'Chỉ mã đang dùng dự án'], ['NOHINH', 'Chỉ mã VP chưa có mặt cắt'], ['LECH', 'Chỉ dòng LỆCH NCC'], ['KHONG', 'Chỉ mã KHÔNG CÓ trong NCC'], ['KHOP', 'Chỉ dòng khớp NCC']])}<div class="card"><div class="tw"><table><thead><tr><th>Mặt cắt NCC (bấm xem đủ kích thước)</th><th>Mã</th><th>Tên</th><th>Hệ</th><th>NCC</th><th class="n">T</th><th class="n">kg/m</th><th class="n">W × H</th><th>Đối chiếu NCC</th><th>Nguồn</th><th></th></tr></thead><tbody>${dong || '<tr><td colspan="11" class="mut">Không có mã khớp.</td></tr>'}</tbody></table></div>${trangBar(all.length)}</div>`;
      el.innerHTML = h;
      const ghiF = () => el.querySelectorAll('[data-f]').forEach(i => { sua[i.dataset.f] = i.value; });
      el.onclick = async e => { const mc = e.target.closest('[data-mc]'); if (mc && root.ADPMatCat) { const x = dsAll.find(o => maGoc(o.ma) === mc.dataset.mc); if (x) root.ADPMatCat.moThe(Object.assign({ kg: x.kgm }, x)); return; }
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'tv-them') { sua = { ncc: 'VIỆT PHÁP' }; xemDxf = null; re(); }
        else if (b.id === 'tv-huy') { sua = null; xemDxf = null; re(); }
        else if (b.dataset.sua) { sua = Object.assign({ i: +b.dataset.sua }, TV.profile[+b.dataset.sua]); xemDxf = null; re(); }
        else if (b.dataset.xoa) { const p = TV.profile[+b.dataset.xoa]; if (await ctx.hoi('Xoá profile "' + p.ma + '" khỏi thư viện?', 'Xoá')) { TV.profile.splice(+b.dataset.xoa, 1); doi(); } }
        else if (b.dataset.trang) { loc.trang += +b.dataset.trang; re(); }
        else if (b.id === 'tv-luu') { ghiF(); const ma = String(sua.ma || '').trim(); if (!ma) { ctx.bao('Nhập mã NCC.'); return; }
          const k = maGoc(ma), trung = TV.profile.findIndex((p, i) => maGoc(p.ma) === k && i !== sua.i);
          if (trung >= 0) { ctx.bao('Mã ' + ma + ' đã có trong thư viện – bấm Sửa ở dòng đó.'); return; }
          if (nc[k] && !nc[k].tv && !(await ctx.hoi('Mã ' + ma + ' đã có trong catalogue NCC (' + (nc[k].ten || '') + '). Vẫn khai bản riêng trong thư viện? kg/m của bản thư viện sẽ dùng khi tính; hình mặt cắt in vẫn theo catalogue NCC.', 'Vẫn lưu'))) return;
          const o = { ma, ten: sua.ten || '', he: sua.he || '', ncc: sua.ncc || '', T: sua.T || '', kgm: Number(String(sua.kgm || '').replace(',', '.')) || 0, W: Number(String(sua.W || '').replace(',', '.')) || 0, H: Number(String(sua.H || '').replace(',', '.')) || 0, ghi: sua.ghi || '', svg: xemDxf ? xemDxf.svg || '' : sua.svg || '', anh: xemDxf ? xemDxf.anh || '' : sua.anh || '', nguon: xemDxf ? (xemDxf.svg ? 'DXF' : 'ảnh') : sua.nguon || 'nhập tay', A: xemDxf ? xemDxf.A : sua.A, ngay: homNay() };
          if (xemDxf && xemDxf.svg && o.kgm === xemDxf.kgm) o.nguon = 'DXF – kg/m tính A × 2,71, chờ số NCC';
          const dc = doiChieu(o); if (dc.muc !== 'KHOP' && !(await ctx.hoi('Đối chiếu NCC: ' + dc.ghi + '.\nVẫn lưu vào thư viện? (dòng sẽ đánh dấu ' + (dc.muc === 'LECH' ? 'LỆCH' : 'KHÔNG CÓ') + ' NCC để soát)', 'Vẫn lưu'))) return;
          if (sua.i != null) TV.profile[sua.i] = o; else TV.profile.push(o); sua = null; xemDxf = null; doi(); ctx.toast('Đã lưu profile ' + ma); }
        else if (b.id === 'tv-xuat') taoForm(ctx, FORM.profile, TV.profile);
      };
      el.oninput = e => { if (e.target.id === 'tv-q') { loc.q = e.target.value; loc.trang = 0; clearTimeout(re.t); re.t = setTimeout(() => { re(); const q = el.querySelector('#tv-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); } };
      el.onchange = async e => { const t = e.target; if (t.id === 'tv-nhom') { loc.nhom = t.value; loc.trang = 0; re(); return; }
        if (t.id === 'tv-file' && t.files[0]) { ghiF(); const fl = t.files[0], ext = fl.name.split('.').pop().toLowerCase();
          try { if (ext === 'dwg') { ctx.bao('File DWG là định dạng đóng của Autodesk, trình duyệt không đọc được. Trong AutoCAD: mở file → SAVEAS → chọn DXF (AutoCAD 2013 DXF) → đưa file .dxf vào đây.'); return; }
            if (ext === 'dxf') { xemDxf = docDxf(await fl.text()); sua.W = xemDxf.W; sua.H = xemDxf.H; if (!(Number(sua.kgm) > 0) && xemDxf.kgm) sua.kgm = xemDxf.kgm; }
            else { xemDxf = { anh: await docAnh(fl) }; } re(); } catch (x) { ctx.bao('Không đọc được file: ' + x.message); } }
        else if (t.id === 'tv-xl' && t.files[0]) { try { const { ds: ds2, loi } = await docForm(t.files[0], FORM.profile); let n = 0; ds2.forEach(o => { const k = maGoc(o.ma), i = TV.profile.findIndex(p => maGoc(p.ma) === k), p = { ma: o.ma, ten: o.ten || '', he: o.he || '', ncc: o.ncc || '', T: o.T || '', kgm: soTP(o.kgm), W: soTP(o.W), H: soTP(o.H), ghi: o.ghi || '', ngay: homNay() }; if (o.anh) { p.anh = o.anh; if (i < 0 || !TV.profile[i].svg) p.nguon = 'form chuẩn (ảnh)'; }
          if (i >= 0) TV.profile[i] = Object.assign(TV.profile[i], p); else TV.profile.push(Object.assign({ nguon: 'form chuẩn' }, p)); n++; }); doi(); ctx.toast('Đã nhập ' + n + ' profile từ form chuẩn'); if (loi.length) ctx.bao(loi.length + ' dòng bị bỏ qua:\n' + loi.slice(0, 20).join('\n')); } catch (x) { ctx.bao(x.message); } } };
      return;
    }
    if (muc === 'tv-kinh' || muc === 'tv-pk') {
      const laK = muc === 'tv-kinh', mang = laK ? TV.kinh : TV.pk;
      const all = D.dmgia.filter(x => laK ? x.nhom === 'KINH' : (x.nhom !== 'NHOM' && x.nhom !== 'KINH')).filter(x => !loc.nhom || x.nhom === loc.nhom).filter(x => timKhop(x, loc.q))
        .map(x => { const i = mang.findIndex(o => chuan(laK ? o.ten : o.ma) === x.k); return Object.assign({}, x, { i: i >= 0 ? i : null, tvo: i >= 0 ? mang[i] : null }); })
        .sort((a, b) => (b.i != null) - (a.i != null) || String(a.ma).localeCompare(String(b.ma), 'vi', { numeric: true }));
      const f = sua || {}, v = k => esc(f[k] == null ? '' : f[k]);
      const truong = laK ? [['ten', 'Tên kính * (hiện trong danh sách chọn kính)'], ['cau_tao', 'Cấu tạo (vd 5+9A+5, 6.38)'], ['day', 'Tổng dày (mm)'], ['ncc', 'NCC'], ['ghi', 'Ghi chú']]
        : [['ma', 'Mã *'], ['ten', 'Tên'], ['hang', 'Hãng'], ['dvt', 'ĐVT'], ['ma_dat', 'Mã đặt hàng (bỏ #SX/#LD)'], ['ghi', 'Ghi chú']];
      const form = sua ? `<div class="card"><h2>${sua.i != null ? 'Sửa' : 'Thêm'} ${laK ? 'kính' : 'phụ kiện / vật tư'}</h2><div class="grid g3">${truong.map(([k, l]) => `<div><label>${l}</label><input data-f="${k}" value="${v(k)}"></div>`).join('')}
        ${laK ? '' : `<div><label>Nhóm</label><select data-f="nhom">${NHOM_PK.map(o => `<option value="${o[0]}" ${(f.nhom || 'PHU KIEN') === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div><div><label>Biến thể nơi lắp</label><select data-f="bien_the">${[['', '—'], ['#SX', '(#SX) lắp xưởng'], ['#LD', '(#LD) chuyển công trình']].map(o => `<option value="${o[0]}" ${(f.bien_the || '') === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>`}</div>
        <div class="bar" style="margin-top:10px"><button class="btn pri" id="tv-luu">Lưu vào thư viện</button><button class="btn" id="tv-huy">Huỷ</button></div></div>` : '';
      const dong = all.slice(loc.trang * PAGE, (loc.trang + 1) * PAGE).map(x => `<tr><td>${esc(tenNhom(x.nhom))}</td><td class="nw"><b>${esc(x.ma)}</b></td><td>${esc(x.ten)}</td>${laK ? `<td>${esc((x.tvo || {}).cau_tao || '')}</td><td class="n">${esc((x.tvo || {}).day || '')}</td>` : `<td>${esc((x.tvo || {}).bien_the || '')}</td><td>${esc((x.tvo || {}).ma_dat || '')}</td>`}<td>${esc(x.dvt || '')}</td><td>${esc(x.hang || '')}</td><td class="n">${x.gia ? fmt(x.gia) : '<span class="mut">thiếu giá</span>'}</td><td><span class="pill ${x.i != null ? 'ok' : ''}">${x.i != null ? 'Thư viện' : 'DM GIA'}</span></td><td class="nw">${x.i != null ? `<button class="btn sm" data-sua="${x.i}">Sửa</button> <button class="btn sm dan" data-xoa="${x.i}">✕</button>` : ''}</td></tr>`).join('');
      h = `<h1>${laK ? 'Kính' : 'Phụ kiện · vật tư'}</h1><div class="sub">${laK ? 'Danh mục kính dùng trong bộ cửa (ô chọn "Loại kính"), báo giá theo m².' : 'Phụ kiện, gioăng, ke, keo, vít, vật tư khác. Mã biến thể (#SX) lắp xưởng / (#LD) chuyển công trình; mã đặt hàng bỏ đuôi biến thể.'} Đơn giá khai ở 3.4.</div>
        <div class="bar"><button class="btn pri" id="tv-them">＋ Thêm ${laK ? 'kính' : 'mã'}</button><button class="btn" id="tv-xuat">⬇ Xuất form chuẩn (Excel)</button><label class="btn" style="margin:0">⬆ Nhập từ form chuẩn<input type="file" id="tv-xl" accept=".xlsx" hidden></label></div>
        ${form}${locBar(laK ? null : NHOM_PK)}<div class="card"><div class="tw"><table><thead><tr><th>Nhóm</th><th>Mã</th><th>Tên</th>${laK ? '<th>Cấu tạo</th><th class="n">Dày</th>' : '<th>Biến thể</th><th>Mã đặt</th>'}<th>ĐVT</th><th>Hãng / NCC</th><th class="n">Đơn giá</th><th>Nguồn</th><th></th></tr></thead><tbody>${dong || '<tr><td colspan="11" class="mut">Không có mã khớp.</td></tr>'}</tbody></table></div>${trangBar(all.length)}</div>`;
      el.innerHTML = h;
      el.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'tv-them') { sua = laK ? {} : { nhom: 'PHU KIEN', dvt: 'cái' }; re(); }
        else if (b.id === 'tv-huy') { sua = null; re(); }
        else if (b.dataset.sua) { sua = Object.assign({ i: +b.dataset.sua }, mang[+b.dataset.sua]); re(); }
        else if (b.dataset.xoa) { const o = mang[+b.dataset.xoa]; if (await ctx.hoi('Xoá "' + (o.ma || o.ten) + '" khỏi thư viện?', 'Xoá')) { mang.splice(+b.dataset.xoa, 1); doi(); } }
        else if (b.dataset.trang) { loc.trang += +b.dataset.trang; re(); }
        else if (b.id === 'tv-luu') { el.querySelectorAll('[data-f]').forEach(i => { sua[i.dataset.f] = i.value; }); const khoa = laK ? sua.ten : sua.ma; if (!String(khoa || '').trim()) { ctx.bao(laK ? 'Nhập tên kính.' : 'Nhập mã.'); return; }
          const k = chuan(khoa), trung = mang.findIndex((o, i) => chuan(laK ? o.ten : o.ma) === k && i !== sua.i); if (trung >= 0) { ctx.bao('Đã có trong thư viện – bấm Sửa ở dòng đó.'); return; }
          const o = Object.assign({}, sua, { ngay: homNay() }); delete o.i; if (sua.i != null) mang[sua.i] = o; else mang.push(o); sua = null; doi(); ctx.toast('Đã lưu'); }
        else if (b.id === 'tv-xuat') taoForm(ctx, laK ? FORM.kinh : FORM.pk, laK ? mang : mang.map(o => Object.assign({}, o, { nhom: tenNhom(o.nhom || 'PHU KIEN') }))); };
      el.oninput = e => { if (e.target.id === 'tv-q') { loc.q = e.target.value; loc.trang = 0; clearTimeout(re.t); re.t = setTimeout(() => { re(); const q = el.querySelector('#tv-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); } };
      el.onchange = async e => { const t = e.target; if (t.id === 'tv-nhom') { loc.nhom = t.value; loc.trang = 0; re(); }
        else if (t.id === 'tv-xl' && t.files[0]) { try { const { ds: ds2, loi } = await docForm(t.files[0], laK ? FORM.kinh : FORM.pk); let n = 0; ds2.forEach(o => { const khoa = laK ? o.ten : o.ma, k = chuan(khoa), i = mang.findIndex(x => chuan(laK ? x.ten : x.ma) === k);
          const p = laK ? { ten: khoa, cau_tao: o.cau_tao || '', day: o.day || '', ncc: o.ncc || '', ghi: o.ghi || '' } : { ma: o.ma, ten: o.ten || o.ma, nhom: (NHOM_PK.find(x => khongDau(x[1]) === khongDau(o.nhom) || x[0] === khongDau(o.nhom)) || ['PHU KIEN'])[0], hang: o.hang || '', dvt: o.dvt || 'cái', bien_the: o.bien_the || '', ma_dat: o.ma_dat || '', ghi: o.ghi || '' };
          p.ngay = homNay(); if (i >= 0) mang[i] = Object.assign(mang[i], p); else mang.push(p); n++; }); doi(); ctx.toast('Đã nhập ' + n + ' dòng từ form chuẩn'); if (loi.length) ctx.bao(loi.length + ' dòng bị bỏ qua:\n' + loi.slice(0, 20).join('\n')); } catch (x) { ctx.bao(x.message); } } };
      return;
    }
    if (muc === 'tv-gia') {
      const dung = dangDung(), ds = D.dmgia.filter(x => x.nhom !== 'NHOM').filter(x => !loc.nhom || x.nhom === loc.nhom).filter(x => !loc.dung || dung.has(x.k)).filter(x => !loc.thieu || !(Number(x.gia) > 0)).filter(x => timKhop(x, loc.q))
        .sort((a, b) => dung.has(b.k) - dung.has(a.k) || a.nhom.localeCompare(b.nhom) || String(a.ma).localeCompare(String(b.ma), 'vi', { numeric: true }));
      const thieuDung = D.dmgia.filter(x => x.nhom !== 'NHOM' && dung.has(x.k) && !(Number(x.gia) > 0)).length;
      const dong = ds.slice(loc.trang * PAGE, (loc.trang + 1) * PAGE).map(x => { const g = TV.gia[x.k]; return `<tr><td>${esc(tenNhom(x.nhom))}</td><td class="nw"><b>${esc(x.ma)}</b></td><td>${esc(x.ten)}</td><td>${esc(x.dvt || '')}</td><td>${esc(x.hang || '')}</td><td><input class="m" data-gia="${esc(x.k)}" value="${g ? g.gia : ''}" placeholder="${x.gia ? fmt(x.gia) : 'thiếu giá'}" style="width:120px;text-align:right"></td><td class="m">${g ? esc(g.ngay) : ''}</td><td>${dung.has(x.k) ? '<span class="pill ok">đang dùng</span>' : ''}</td></tr>`; }).join('');
      h = `<h1>Đơn giá</h1><div class="sub">Bảng giá chung (chưa VAT) cho mọi dự án – Báo giá, BOQ đọc giá ở đây. Ô trống = "thiếu giá", không tự điền. Ngày hiệu lực ghi tự động khi sửa.</div>
        <div class="card"><h2>Nhôm (đ/kg)</h2><div class="bar"><input class="m" id="tv-gnhom" value="${esc(TV.giaNhom.gia || '')}" placeholder="vd 112000" style="width:140px;text-align:right"><span class="mut">${TV.giaNhom.ngay ? 'hiệu lực từ ' + esc(TV.giaNhom.ngay) : 'chưa khai báo'} · dự án có ô đơn giá nhôm riêng thì dùng ô dự án</span></div></div>
        ${thieuDung ? `<div class="msg w">${thieuDung} mã dự án đang dùng còn thiếu giá.</div>` : ''}
        <div class="bar"><button class="btn" id="tv-xuat">⬇ Xuất form chuẩn (Excel)</button><label class="btn" style="margin:0">⬆ Nhập từ form chuẩn<input type="file" id="tv-xl" accept=".xlsx" hidden></label></div>
        ${locBar([['KINH', 'Kính']].concat(NHOM_PK), true)}<div class="card"><div class="tw"><table><thead><tr><th>Nhóm</th><th>Mã</th><th>Tên</th><th>ĐVT</th><th>Hãng</th><th>Đơn giá (đ)</th><th>Hiệu lực</th><th></th></tr></thead><tbody>${dong || '<tr><td colspan="8" class="mut">Không có mã khớp' + (loc.dung ? ' – bỏ tích "Chỉ mã dự án đang dùng" để xem toàn bộ' : '') + '.</td></tr>'}</tbody></table></div>${trangBar(ds.length)}</div>`;
      el.innerHTML = h;
      el.onchange = async e => { const t = e.target;
        if (t.dataset.gia != null) { const v = Number(String(t.value).replace(/[.,\s]/g, '')); if (v > 0) TV.gia[t.dataset.gia] = { gia: v, ngay: homNay() }; else delete TV.gia[t.dataset.gia]; luu(); ctx.recalc(); t.closest('tr').children[6].textContent = v > 0 ? homNay() : ''; return; }
        if (t.id === 'tv-gnhom') { const v = Number(String(t.value).replace(/[.,\s]/g, '')); TV.giaNhom = v > 0 ? { gia: v, ngay: homNay() } : { gia: '', ngay: '' }; doi(); return; }
        if (t.id === 'tv-nhom') { loc.nhom = t.value; loc.trang = 0; re(); } else if (t.id === 'tv-dung') { loc.dung = t.checked; loc.trang = 0; re(); } else if (t.id === 'tv-thieu') { loc.thieu = t.checked; loc.trang = 0; re(); }
        else if (t.id === 'tv-xl' && t.files[0]) { try { const { ds: ds2, loi } = await docForm(t.files[0], FORM.gia), co = new Map(D.dmgia.map(x => [x.k, x])); let n = 0; const ko = [];
          ds2.forEach(o => { const v = soVN(o.gia); if (o.ma === 'NHOM-DKG') { TV.giaNhom = v > 0 ? { gia: v, ngay: o.ngay || homNay() } : { gia: '', ngay: '' }; n++; return; } const k = chuan(o.ma); if (!co.has(k)) { ko.push(o.ma); return; }
            const cu = TV.gia[k]; if (v > 0) { if (!cu || cu.gia !== v) TV.gia[k] = { gia: v, ngay: o.ngay || homNay() }; n++; } else if (cu) { delete TV.gia[k]; n++; } });
          doi(); ctx.toast('Đã nhập ' + n + ' đơn giá từ form chuẩn'); const bt = loi.concat(ko.length ? [ko.length + ' mã không có trong danh mục (khai ở 3.2 / 3.3 trước): ' + ko.slice(0, 30).join(', ')] : []); if (bt.length) ctx.bao(bt.slice(0, 25).join('\n')); } catch (x) { ctx.bao(x.message); } } };
      el.oninput = e => { if (e.target.id === 'tv-q') { loc.q = e.target.value; loc.trang = 0; clearTimeout(re.t); re.t = setTimeout(() => { re(); const q = el.querySelector('#tv-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); } };
      el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.trang) { loc.trang += +b.dataset.trang; re(); }
        else if (b.id === 'tv-xuat') taoForm(ctx, FORM.gia, [{ nhom: 'Nhôm', ma: 'NHOM-DKG', ten: 'Đơn giá nhôm theo kg (mọi mã nhôm)', dvt: 'kg', gia: giaNhom() || '', ngay: TV.giaNhom.ngay || '' }].concat(ds.map(x => { const g = TV.gia[x.k]; return { nhom: tenNhom(x.nhom), ma: x.ma, ten: x.ten, dvt: x.dvt || '', gia: x.gia || '', ngay: g ? g.ngay : '' }; }))); };
      return;
    }
    if (muc === 'tv-quan-tri') {
      const kb = s => Math.round((localStorage.getItem(s) || '').length / 1024);
      h = `<h1>Quản trị</h1><div class="sub">Quyền tài khoản, sao lưu / khôi phục Thư viện + Kho.</div>
        ${ctx.SRV ? '<div class="card mut">Bản máy chủ: quyền do quản trị cấp ở tab Máy chủ.</div>' : `<div class="card"><h2>Quyền của tài khoản (bản thử)</h2><div class="mut" style="margin-bottom:8px">Bản máy chủ lấy quyền từ tài khoản email công ty do quản trị cấp. Ở bản thử tự bật / tắt để xem mỗi quyền thấy gì.</div><div class="grid g3">${ctx.QUYEN.map(([k, l]) => `<label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" data-q="${k}" ${ctx.ME[k] ? 'checked' : ''} style="width:auto"> ${l}</label>`).join('')}</div></div>`}
        <div class="card"><h2>Dữ liệu trong CODE (thư mục 02_BAN_MOI/data)</h2><div class="mut" style="margin-bottom:8px">Lấy thư mục code là có đủ cơ sở dữ liệu. ${CODE && CODE.coMayChu ? '<b class="pill ok" style="text-transform:none;letter-spacing:0">Đang chạy máy chủ local – mọi thay đổi TỰ GHI vào code.</b>' : '<b style="color:#5A2D0C">Không chạy máy chủ local: dữ liệu mới nằm ở trình duyệt.</b> Mở web bằng <code>cong-cu/CHAY_WEB_LOCAL.bat</code> để tự ghi code, hoặc bấm "Tải file code" rồi chép vào thư mục data/.'}</div>
          <div class="tw"><table><thead><tr><th>File code</th><th>Nội dung</th><th>Trạng thái</th></tr></thead><tbody>${[['thu-vien-data.js', 'Thư viện: profile, kính, phụ kiện, đơn giá'], ['kho-data.js', 'Kho: phiếu nhập / xuất'], ['du-an-data.js', 'Dự án đấu thầu + dự án gia công']].map(([fi, nd]) => `<tr><td class="m"><b>data/${fi}</b></td><td>${nd}</td><td class="m" data-tt="${fi}">${esc(CODE ? CODE.trangThai(fi) : '')}</td></tr>`).join('')}</tbody></table></div>
          <div class="mut" style="margin:6px 0">Nguồn Thư viện lúc mở trang: ${esc(nguonTV)}.</div>
          <div class="bar"><button class="btn pri" id="tv-ghi-code">💾 Ghi tất cả vào code ngay</button><button class="btn" id="tv-tai-code">⬇ Tải file code (chép vào data/)</button><button class="btn" id="tv-nap-code">⟳ Nạp lại Thư viện + Kho từ code</button></div></div>
        <div class="card"><h2>Sao lưu / khôi phục</h2><div class="mut" style="margin-bottom:8px">Thư viện ${TV.profile.length} profile · ${TV.kinh.length} kính · ${TV.pk.length} phụ kiện · ${Object.keys(TV.gia).length} đơn giá (${kb(KEY)} KB) · Kho ${root.ADPKho ? root.ADPKho.dem() : 0} phiếu (${kb('adp_kho_v1')} KB).</div>
          <div class="bar"><button class="btn pri" id="tv-sl">⬇ Sao lưu Thư viện + Kho (JSON)</button><label class="btn" style="margin:0">⬆ Khôi phục từ file sao lưu<input type="file" id="tv-kp" accept=".json" hidden></label></div></div>`;
      el.innerHTML = h;
      el.onchange = async e => { const t = e.target; if (t.dataset.q) { ctx.ME[t.dataset.q] = t.checked; ctx.luuQuyen(); return; }
        if (t.id === 'tv-kp' && t.files[0]) { try { const o = JSON.parse(await t.files[0].text()); if (!o.thu_vien) throw new Error('không phải file sao lưu Thư viện');
          if (!(await ctx.hoi('Khôi phục sẽ THAY toàn bộ Thư viện' + (o.kho ? ' và Kho' : '') + ' hiện tại bằng file "' + t.files[0].name + '". Tiếp tục?', 'Khôi phục'))) return;
          TV = Object.assign(rong(), o.thu_vien); luu(); if (o.kho && root.ADPKho) root.ADPKho.datDuLieu(o.kho); ctx.recalc(); re(); ctx.toast('Đã khôi phục'); } catch (x) { ctx.bao('File không hợp lệ: ' + x.message); } } };
      if (CODE) CODE.nghe(() => el.querySelectorAll('[data-tt]').forEach(td => { td.textContent = CODE.trangThai(td.dataset.tt); }));
      el.onclick = async e => { const id = e.target.id;
        if (id === 'tv-ghi-code') { if (!CODE) return; await CODE.cho(); if (!CODE.coMayChu) { ctx.bao('Không chạy máy chủ local nên trình duyệt không ghi thẳng được vào thư mục code. Mở web bằng cong-cu/CHAY_WEB_LOCAL.bat, hoặc bấm "Tải file code" rồi chép 3 file vào thư mục data/.'); return; } const kq = await Promise.all(CODE.files().map(fi => CODE.ghi(fi))); ctx.toast(kq.every(x => x.ok) ? 'Đã ghi ' + kq.length + ' file vào code' : 'Có file chưa ghi được – xem trạng thái'); return; }
        if (id === 'tv-tai-code') { CODE && CODE.files().forEach((fi, i) => setTimeout(() => CODE.taiVe(fi), i * 400)); return; }
        if (id === 'tv-nap-code') { if (!(await ctx.hoi('Nạp lại Thư viện + Kho từ file code? Sửa trên trình duyệt chưa ghi code sẽ bị thay.', 'Nạp từ code'))) return; const a = napCode(), b = root.ADPKho && root.ADPKho.napCode(); ctx.recalc(); re(); ctx.toast(a || b ? 'Đã nạp từ code' : 'File code chưa có dữ liệu'); return; }
        if (e.target.id === 'tv-sl') ctx.download('SAO-LUU_THU-VIEN-KHO_' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '.json', JSON.stringify({ tao: new Date().toISOString(), thu_vien: TV, kho: root.ADPKho ? root.ADPKho.duLieu() : null }, null, 1), 'application/json'); };
    }
  }
  root.ADPThuVien = { /* đợt 1 trải nghiệm 21/12/2026: Báo giá ghi đơn giá thẳng vào 3.4 (sau khi anh bấm ✔) */ datGia: (k, v, D) => { v = Number(v) || 0; if (!k) return false; if (v > 0) TV.gia[k] = { gia: v, ngay: homNay() }; else delete TV.gia[k]; luu(); if (D) ap(D); return true; }, datGiaNhom: v => { v = Number(v) || 0; TV.giaNhom = v > 0 ? { gia: v, ngay: homNay() } : { gia: '', ngay: '' }; luu(); return true; }, chuan, quyTac: () => TV.quy_tac, heList: () => TV.he || [], themHe: h => { if (!h || !h.id) return; TV.he = (TV.he || []).filter(x => x.id !== h.id).concat([JSON.parse(JSON.stringify(h))]); TV.he.forEach(x => delete x.tv); luu(); }, ap, giaNhom, render, docDxf, taoForm, docForm, khongDau, FORM, napCode, get nguon() { return nguonTV; }, get duLieu() { return TV; } };
})(typeof window !== 'undefined' ? window : globalThis);
