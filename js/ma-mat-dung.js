/* MÃ NHÔM TRÊN MẶT ĐỨNG (anh yêu cầu 19/12/2026): gắn mã profile lên hình bộ cửa, xem công thức (liên kết [R:…]) có thay số,
 * đổi mã RIÊNG 1 bộ hoặc mở quy tắc của cả hệ. Tên vị trí theo OPERA (sổ tay 01_CSDL/opera_so_tay_day_du.md):
 *   Frame · Sash · Sash sill · Glazing bead · Sill extension · Mullion · Transom · Astragal · Frame filler.
 * Đổi mã riêng bộ: door.doi_ma = { <id quy tắc>: '<mã mới>' } – KHÔNG sửa engine.js: bọc ADPEngine.tongHop, bộ có doi_ma
 * thì tính với bản sao quy tắc đã thay mã (mã + '*' = mã cố định, không đổi theo độ dày), cộng dồn y như engine.
 */
(function (root) {
  'use strict';
  const E = root.ADPEngine; if (!E) return;
  const kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

  // ---------- 1. phân loại vị trí (theo tên quy tắc) ----------
  const VT = {
    KHUNG_DUNG: ['Frame', 'Khung đứng', 'KHUNG', 'L'], KHUNG_NGANG: ['Frame', 'Khung ngang', 'KHUNG', 'L'],
    CANH_DUNG: ['Sash', 'Cánh đứng', 'CANH', 'L'], CANH_NGANG: ['Sash', 'Cánh ngang trên', 'CANH', 'L'], CANH_DUOI: ['Sash sill', 'Cánh ngang dưới', 'CANH', 'L'],
    NEP_CHAN: ['Sill extension', 'Nẹp chân cánh', 'NEP', 'R'], NEP_DUNG: ['Glazing bead', 'Nẹp kính đứng', 'NEP', 'R'], NEP_NGANG: ['Glazing bead', 'Nẹp kính ngang', 'NEP', 'R'],
    DO_DONG: ['Astragal', 'Đố động', 'DO', 'R'], DO_DUNG: ['Mullion', 'Đố đứng', 'DO', 'R'], DO_NGANG: ['Transom', 'Đố ngang', 'DO', 'R'],
    NOI: ['Frame filler', 'Thanh nối · ốp', 'NOI', 'R'], KHAC: ['Khác', 'Thanh khác', 'KHAC', 'R']
  };
  const NHOM = [['KHUNG', 'Khung'], ['CANH', 'Cánh'], ['NEP', 'Nẹp'], ['DO', 'Đố'], ['NOI', 'Nối · ốp'], ['KHAC', 'Khác']];
  function phanLoai(l) { const t = kd(l.ten) + ' ' + kd(l.id), dung = /dung/.test(t);
    let v = 'KHAC';
    if (/nep duoi|nep chan/.test(t)) v = 'NEP_CHAN';
    else if (/nep/.test(t)) v = dung ? 'NEP_DUNG' : 'NEP_NGANG';
    else if (/do dong|hem|astragal/.test(t)) v = 'DO_DONG';
    else if (/noi|op canh|nap op|op dung|op ngang|filler/.test(t)) v = 'NOI';
    else if (/\bdo\b|do chia|do co dinh/.test(t)) v = dung ? 'DO_DUNG' : 'DO_NGANG';
    else if (/canh duoi|ngang duoi canh|duoi canh/.test(t)) v = 'CANH_DUOI';
    else if (/canh/.test(t)) v = dung ? 'CANH_DUNG' : 'CANH_NGANG';
    else if (/khung|ray|chop/.test(t)) v = dung ? 'KHUNG_DUNG' : 'KHUNG_NGANG';
    const a = VT[v]; return { vt: v, op: a[0], viet: a[1], nhom: a[2], ben: a[3] }; }

  // ---------- 2. quy tắc + công thức thay số ----------
  const P_ = () => root.ADPApp && root.ADPApp.P, D_ = () => root.ADP_DATA || (root.ADPApp && root.ADPApp.D);
  function quyTac(d) { const P = P_(), D = D_(); if (!P || !D) return []; try { return (E.dataChoHe(P, D, d.he).rules || []).filter(r => r.tb === 'NHOM'); } catch (e) { return []; } }
  const tinhBT = s => { if (!/^[\d\s.+\-*/()]+$/.test(s)) return null; try { const v = Function('"use strict";return (' + s + ')')(); return isFinite(v) ? v : null; } catch (e) { return null; } };
  // chọn đúng dòng quy tắc (cùng id nhiều điều kiện) bằng cách thay số thử: [R:x] = dài thanh x của bộ, {WD}/{W..} = rộng, {HD}/{H..} = cao
  function congThuc(d, l, r, rules) { const ds = rules.filter(x => x.id === l.id); if (!ds.length) return { ct: '', thay: '', khop: false, ds: [] };
    const dai = {}; (r.nhom || []).forEach(x => { if (dai[x.id] == null) dai[x.id] = x.len; });
    // kích thước thử: cả bộ, từng khối lưới (lọt khung / bao), từng ô con trong cánh, cao độ đố
    const cap = [[+d.w || 0, +d.h || 0]], g = r.luoi; if (g && g.els) g.els.forEach(e => { cap.push([e.WE, e.HE], [e.X2 - e.X1, e.Y2 - e.Y1]); });
    (r.o_con || []).forEach(o => cap.push([o.w, o.h])); { const ws = [...new Set(cap.map(c => c[0]))], hs = [...new Set(cap.map(c => c[1]))]; cap.length = 0; ws.forEach(w => hs.forEach(h => cap.push([w, h]))); }
    const bien = { YD: +d.yd || 0, NC: +d.nc || 1 };
    let tot = null;
    outer: for (const q of ds) { const ct = String(q.ct || '').split('||')[0].replace(/^=/, '');
      const s = ct.replace(/\[R:([A-Z0-9_]+)\]/g, (m, k) => dai[k] != null ? '(' + dai[k] + ')' : m);
      for (const [W, H] of cap) { const thay = s.replace(/\{W[A-Z]*\}/g, Math.round(W * 10) / 10).replace(/\{H[A-Z]*\}/g, Math.round(H * 10) / 10).replace(/\{(YD|NC)\}/g, (m, k) => bien[k]), v = tinhBT(thay);
        const o = { q, ct: q.ct, thay, v, khop: v != null && Math.abs(v - l.len) < 0.6 };
        if (o.khop) { tot = o; break outer; } if (!tot) tot = o; } }
    // còn 1 biến chưa biết (vd {WD} của khối cửa trong lưới, {NN} lọt lòng ô): suy ngược giá trị engine đã dùng từ dài cắt (công thức tuyến tính)
    if (tot && !tot.khop) { const s0 = String(tot.q.ct || '').split('||')[0].replace(/^=/, '').replace(/\[R:([A-Z0-9_]+)\]/g, (m, k) => dai[k] != null ? '(' + dai[k] + ')' : m), vs = [...new Set(s0.match(/\{[A-Z0-9_]+\}/g) || [])];
      if (vs.length === 1) { const f = x => tinhBT(s0.split(vs[0]).join('(' + x + ')')), a = f(0), b = f(1000);
        if (a != null && b != null && b !== a) { const x = Math.round((l.len - a) / ((b - a) / 1000) * 10) / 10, thay = s0.split(vs[0]).join(String(x)), v = tinhBT(thay);
          if (v != null && Math.abs(v - l.len) < 0.6) Object.assign(tot, { thay, v, khop: true, suy: vs[0].slice(1, -1) + ' = ' + x }); } } }
    tot.ds = ds; return tot; }
  // thanh nào dùng thanh này (tham chiếu [R:id])
  const duocDung = (id, rules) => [...new Set(rules.filter(x => String(x.ct || '').includes('[R:' + id + ']')).map(x => x.id))];

  // ---------- 3. danh sách nhãn cho hình ----------
  const KHOI_O = { VACH: 'F', O: 'F', DODUNG: 'F', DONGANG: 'F', VOM: 'F', VOMD: 'F', VOMN: 'F', DQ: 'DQ', CO: 'DQ', CD: 'DQ', CL: 'DQ', BLS: 'DQ', SQ: 'SQ', SHK: 'SQ', SL5: 'SL' };
  function nhan(d, r, bat) { const ds = [], seen = new Set(), doi = d.doi_ma || {}, kh = {}; quyTac(d).forEach(q => { if (!kh[q.id]) kh[q.id] = q.khoi; });
    for (const l of (r && r.nhom) || []) { const p = phanLoai(l), k = l.id + '|' + l.ma; if (seen.has(k)) continue; seen.add(k);
      if (bat && !bat[p.nhom]) continue;
      ds.push(Object.assign({ id: l.id, ma: l.ma, len: l.len, n: l.n, ten: l.ten, doi: !!doi[l.id], khoi: kh[l.id] || '', o: KHOI_O[kh[l.id]] || '' }, p)); }
    return ds; }

  // ---------- 3b. RÀNG BUỘC KỸ THUẬT khi đổi mã (anh dặn 19/12/2026: mặt cắt sai kỹ thuật nhôm kính phải báo lỗi) ----------
  //  ĐỎ (lỗi – tính vào số lỗi dự án): không có trong catalogue NCC · khác vai trò thanh (khung / cánh / nẹp / đố / nối / ke) · cửa sổ ↔ cửa đi · cánh mở ngoài ↔ mở trong ngược chiều mở
  //  VÀNG (cảnh báo): khác hệ / series · kích thước mặt cắt W × H khác mã cũ > 1 mm (số trừ, kính, nẹp đang tính theo mã cũ)
  const CAT = k => { const v = root.ADP_NCC_CAT && root.ADP_NCC_CAT.vp; return v ? v[String(k || '').toUpperCase().replace(/^SHAL\s*/, '').replace(/\*$/, '')] : null; };
  const vaiTro = c => { const t = kd(c && c[1]); return /^ke\b/.test(t) ? 'KE' : /nep|nẹp/.test(t) ? 'NEP' : /canh/.test(t) ? 'CANH' : /khung|ray/.test(t) ? 'KHUNG' : /\bdo\b|thanh do/.test(t) ? 'DO' : /noi|op/.test(t) ? 'NOI' : ''; };
  const TEN_VT = { KE: 'ke góc', NEP: 'nẹp', CANH: 'cánh', KHUNG: 'khung', DO: 'đố', NOI: 'thanh nối / ốp' };
  const heGoc = c => kd(String(c && c[2] || '').split('|')[0]).replace(/\s*-\s*(tieu chuan|[\d.]+\s*mm).*$/, '').trim();
  function kiemDoi(d, maCu, maMoi) { const out = [], cu = CAT(maCu), moi = CAT(maMoi), loi = t => out.push({ muc: 'loi', t }), cb = t => out.push({ muc: 'canh', t });
    if (!moi) { loi('mã ' + maMoi + ' không có trong catalogue NCC Việt Pháp – không đặt hàng được'); return out; }
    if (!cu) return out;
    const a = vaiTro(cu), b = vaiTro(moi), tc = kd(cu[1]), tm = kd(moi[1]);
    if (a && b && a !== b) loi('sai vai trò thanh: vị trí này là ' + TEN_VT[a] + ' (' + cu[1] + '), mã mới là ' + TEN_VT[b] + ' (' + moi[1] + ')');
    if ((a === 'CANH' || a === 'KHUNG') && /cua so/.test(tc) !== /cua so/.test(tm) && (/cua so/.test(tm) || /cua di|cua mo|canh di/.test(tm))) loi('khác loại cửa: ' + cu[1] + ' → ' + moi[1] + ' (cửa sổ ↔ cửa đi)');
    const truot = c => /truot|lua/.test(kd(c[2]) + ' ' + kd(c[1]));
    if ((a === 'CANH' || a === 'KHUNG') && truot(cu) !== truot(moi)) loi('khác kiểu mở: ' + cu[1] + ' (' + (truot(cu) ? 'hệ lùa / trượt' : 'hệ quay') + ') → ' + moi[1] + ' (' + (truot(moi) ? 'hệ lùa / trượt' : 'hệ quay') + ')');
    const mo = d.loai === 'LUOI' ? '' : d.mo || 'RA';
    if (mo && a === 'CANH' && /mo trong|mo vao/.test(tm) && mo === 'RA') loi(moi[1] + ' là cánh MỞ TRONG nhưng bộ đang chọn MỞ RA – đổi chiều mở hoặc dùng cánh mở ngoài (lõi khoá 79#47/32T ↔ 79#32/47T đi theo)');
    if (mo && a === 'CANH' && /mo ngoai|mo ra/.test(tm) && mo === 'VAO') loi(moi[1] + ' là cánh MỞ NGOÀI nhưng bộ đang chọn MỞ VÀO');
    const hc = heGoc(cu), hm = heGoc(moi); if (hc && hm && hc !== hm) cb('khác hệ: "' + String(cu[2]).split('|')[0].trim() + '" → "' + String(moi[2]).split('|')[0].trim() + '" – kiểm lắp ghép, gioăng, phụ kiện');
    const s1 = [+cu[6], +cu[7]].sort((x, y) => x - y), s2 = [+moi[6], +moi[7]].sort((x, y) => x - y);
    if (s1[0] && s2[0] && (Math.abs(s1[0] - s2[0]) > 1 || Math.abs(s1[1] - s2[1]) > 1)) cb('mặt cắt khác kích thước: ' + cu[6] + ' × ' + cu[7] + ' → ' + moi[6] + ' × ' + moi[7] + ' mm – số trừ, kính, nẹp đang tính theo mã cũ, phải kiểm lại công thức');
    if (b === 'NEP') kiemNepKinh(d, maMoi).forEach(x => out.push(x));
    return out; }
  // NẸP ↔ KÍNH (catalogue NCC: C3295 'NẸP KÍNH THƯỜNG' = kính đơn / dán; C3236, C3286 'NẸP KÍNH HỘP' 31,5 × 23,5 = kính hộp): lệch loại → LỖI
  function kiemNepKinh(d, ma) { const c = CAT(ma); if (!c || vaiTro(c) !== 'NEP') return []; const P = P_() || {}, k = kd(d.kinh || P.kinh || ''), n = kd(c[1]);
    const hop = /hop|\d\s*\+\s*\d+\s*a?\s*\+/.test(k), nHop = /hop/.test(n), nThuong = /thuong/.test(n);
    if (hop && nThuong) return [{ muc: 'loi', t: 'nẹp ' + c[0] + ' là ' + c[1] + ' nhưng kính đang chọn là kính HỘP (' + (d.kinh || P.kinh) + ') – dùng nẹp kính hộp (SHAL C3236 / C3286, 31,5 × 23,5) theo catalogue NCC' }];
    if (!hop && nHop && k) return [{ muc: 'loi', t: 'nẹp ' + c[0] + ' là ' + c[1] + ' nhưng kính đang chọn là kính ĐƠN (' + (d.kinh || P.kinh) + ') – khe nẹp kính hộp rộng hơn, kính đơn bị lỏng; dùng nẹp kính thường SHAL C3295' }];
    /* BỀ DÀY KÍNH vượt ngàm nẹp (anh yêu cầu 19/12/2026: "nẹp dùng kính 10 mm mà chọn kính 29 mm thì sai"): nẹp kính thường / đơn chỉ nhận kính ≤ 12 mm (OPERA: SHAL C3295 NEP KINH DON <12MM) */
    const day = dayKinh(d.kinh || P.kinh || ''); if (nThuong && day != null && day > 12) return [{ muc: 'loi', t: 'nẹp ' + c[0] + ' (' + c[1] + ') chỉ nhận kính đơn ≤ 12 mm, kính đang chọn dày ' + String(day).replace('.', ',') + ' mm (' + (d.kinh || P.kinh) + ') – đổi nẹp / hệ hoặc chọn kính mỏng hơn' }];
    return []; }
  // bề dày kính (mm) từ tên: kính hộp a+bA+c = tổng; còn lại lấy số "… mm" (engine.doDayKinh)
  function dayKinh(ten) { const s = String(ten || ''), m = s.match(/(\d+(?:[.,]\d+)?)\s*\+\s*(\d+(?:[.,]\d+)?)\s*a?\s*\+\s*(\d+(?:[.,]\d+)?)/i); if (m) return [1, 2, 3].reduce((a, i) => a + parseFloat(m[i].replace(',', '.')), 0);
    return E.doDayKinh ? E.doDayKinh(s) : null; }

  // ---------- 4b. BỀ RỘNG TỪNG CÁNH (cửa đi nhiều cánh, cánh không đều – như OPERA; anh yêu cầu 19/12/2026) ----------
  //  door.rc (bộ cửa đi) hoặc khối DQ trong lưới: "734;733;693;693" = dài NGANG CÁNH TRÊN từng cánh, trái → phải; để trống 1 ô = phần còn lại.
  //  Tổng phải = số cánh × ngang cánh trên theo công thức hệ (khung không đổi). Mọi thanh / kính phụ thuộc bề rộng cánh
  //  (công thức "(...)/NC" hoặc [R:C_CN]) cộng thêm Δ = rộng cánh − rộng đều, tách dòng theo từng cánh.
  function rcCua(d) { if (d.loai === 'LUOI' && d.luoi && d.luoi.blocks) { const b = Object.values(d.luoi.blocks).filter(x => x && x.loai === 'DQ' && String(x.rc || '').trim()); return b.length ? { nc: +b[0].nc || 1, rc: b[0].rc, nhieu: b.length > 1 } : null; }
    return d.loai === 'DQ' && String(d.rc || '').trim() ? { nc: +d.nc || 1, rc: d.rc } : null; }
  function rcGiai(rc, nc, base) { let ws = String(rc).split(/[;,]/).map(x => x.trim()); if (ws.length !== nc) return { loi: 'phải nhập đúng ' + nc + ' số ngăn bằng dấu ; (đang có ' + ws.length + ')' };
    const tong = base * nc, biet = ws.filter(x => x !== '').map(Number); if (biet.some(x => !(x > 0))) return { loi: 'có số không hợp lệ' };
    const trong = ws.filter(x => x === '').length, con = trong ? (tong - biet.reduce((a, b) => a + b, 0)) / trong : 0; ws = ws.map(x => x === '' ? con : +x);
    const sum = ws.reduce((a, b) => a + b, 0); if (Math.abs(sum - tong) > 0.6) return { loi: 'tổng ' + (Math.round(sum * 100) / 100) + ' ≠ ' + nc + ' × ' + (Math.round(base * 100) / 100) + ' = ' + (Math.round(tong * 100) / 100) + ' (tổng ngang cánh trên theo công thức hệ – khung không đổi)' };
    if (ws.some(x => x < 200)) return { loi: 'có cánh rộng < 200 mm' }; return { ws }; }
  function chiaCanh(d, c) { const o = rcCua(d); if (!o || o.nc < 2) return false; const r = c.r, kh = d.ky_hieu || '?';
    const cn = r.nhom.find(l => l.id === 'C_CN'); if (!cn) { r.canh_bao.push('Bề rộng từng cánh: không thấy ngang cánh trên (C_CN) – chưa áp'); return false; }
    const g = rcGiai(o.rc, o.nc, cn.len); if (g.loi) { r.loi.push('Bề rộng từng cánh "' + o.rc + '": ' + g.loi); return false; }
    if (o.nhieu) r.canh_bao.push('Bề rộng từng cánh: lưới có nhiều khối cửa đi ghi bề rộng – chỉ áp khối đầu');
    const nc = o.nc, base = cn.len, dv = g.ws.map(w => w - base), reNC = new RegExp('\\)\\s*/\\s*' + nc + '(?![\\d.])'), so = x => Math.round(x * 100) / 100;
    const ctCong = (ct, dl) => !ct || String(ct).includes('||') ? ct : Math.abs(dl) < 0.005 ? ct : '=(' + String(ct).replace(/^=/, '') + ')' + (dl < 0 ? '' : '+') + so(dl);
    const nhom = []; r.nhom.forEach(l => { const phu = l.tb === 'NHOM' && (l.id === 'C_CN' || reNC.test(String(l.ct || ''))) && l.n % nc === 0; if (!phu) { nhom.push(l); return; }
      const k = l.n / nc, nhomDv = new Map(); dv.forEach((x, i) => { const key = so(x); const e = nhomDv.get(key) || { x, cs: [] }; e.cs.push(i + 1); nhomDv.set(key, e); });
      nhomDv.forEach(e => nhom.push(Object.assign({}, l, { len: l.len + e.x, n: k * e.cs.length, ct: ctCong(l.ct, e.x), gc: (l.gc ? l.gc + ' · ' : '') + 'cánh ' + e.cs.join(', ') + ' rộng ' + so(base + e.x) + ' (Δ ' + (e.x < 0 ? '' : '+') + so(e.x) + ')' }))); });
    r.nhom = nhom;
    // kính cánh: mỗi tấm 1 cánh, theo thứ tự trái → phải
    const kc = r.kinh.filter(k => /\[R:C_CN\]/.test(String(k.ct || ''))); const tongK = kc.reduce((a, k) => a + k.n, 0);
    if (kc.length && tongK === nc) { const tam = []; kc.forEach(k => { for (let i = 0; i < k.n; i++) tam.push(k); }); const moi = new Map();
      tam.forEach((k, i) => { const w = k.w + dv[i], key = k.loai + '|' + Math.round(w * 100) + '|' + Math.round(k.h * 100); const e = moi.get(key) || Object.assign({}, k, { w, n: 0, gc: (k.gc ? k.gc + ' · ' : '') + 'cánh' }); e.n++; e.gc += ' ' + (i + 1); moi.set(key, e); });
      r.kinh = r.kinh.filter(k => !kc.includes(k)).concat([...moi.values()]); }
    else if (kc.length) r.canh_bao.push('Bề rộng từng cánh: số tấm kính cánh (' + tongK + ') ≠ số cánh (' + nc + ') – kính chưa chia theo cánh');
    r.rc_canh = g.ws; r.canh_bao.push('Bề rộng từng cánh (ngang cánh trên): ' + g.ws.map(so).join(' / ') + ' mm – thay cho chia đều ' + so(base));
    return true; }
  function dungLaiTong(t, c) { const d = c.door, q = Number(d.sl) || 1; t.nhom = new Map(); t.kinh = new Map();
    c.r.nhom.forEach(l => { const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len; const g = t.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] }; g.n += l.n * q; g.tu.push(d.ky_hieu); t.nhom.set(k, g); });
    c.r.kinh.forEach(l => { const w = Math.round(l.w), h = Math.round(l.h), k = l.loai + '|' + w + '|' + h; const g = t.kinh.get(k) || { ten: l.loai || l.ten, w, h, n: 0, tu: [] }; g.n += l.n * q; g.tu.push(d.ky_hieu); t.kinh.set(k, g); });
    t.loi = c.r.loi.map(m => (d.ky_hieu || '?') + ': ' + m); t.canh_bao = c.r.canh_bao.map(m => (d.ky_hieu || '?') + ': ' + m); }
  // ---------- 4c. LỌC CẢNH BÁO (anh hỏi "các cảnh báo này do đâu" 19/12/2026) ----------
  //  bỏ báo thừa / đã xử lý: THIẾU MÃ độ dày khi mã gốc là mã NCC thật · đổi mã đã duyệt (doi_ok) · thông tin bề rộng cánh ·
  //  tay chống cửa sổ hất DRAHO: kiểm theo quy tắc anh (cao cánh < 490 → PTHC221-10; 490–1000 → -12 + HYSC-12; > 1000 → -14 + HYSC-12)
  function locCanhBao(d, r) { const ok = d.doi_ok || {}, CAT = (root.ADP_NCC_CAT || {}).vp || {}, giu = [];
    let tc = null; const hat = (d.loai === 'SQ' && String(d.sh) === '1') || (d.loai === 'LUOI' && d.luoi && Object.values(d.luoi.blocks || {}).some(b => b && b.loai === 'SQ' && String(b.sh) === '1'));
    if (hat && String(d.pk || (root.ADPApp && root.ADPApp.P && root.ADPApp.P.pk) || '').toUpperCase() === 'DRAHO') {
      const cd = (r.nhom || []).find(l => /^C3202/.test(l.ma) && /đứng|dung/i.test(l.ten)) || (r.nhom || []).find(l => /cánh/i.test(l.ten) && /đứng/i.test(l.ten)), h = cd ? cd.len : 0;
      const can = h < 490 ? 'PTHC221-10' : h <= 1000 ? 'PTHC221-12' : 'PTHC221-14', canHy = h >= 490, vt = r.vt || [];
      const coPT = vt.some(v => String(v.ma).replace(/\s/g, '').toUpperCase().startsWith(can)), coHy = vt.some(v => /^HYSC-12/i.test(v.ma) && v.qty > 0);
      tc = coPT && coHy === canHy ? true : 'Tay chống cửa sổ hất (quy tắc anh): cánh cao ' + Math.round(h) + ' → ' + can + (canHy ? ' + HYSC-12' : ', không chống gió') + ' – web đang khác, sửa ở PK riêng bộ'; }
    (r.canh_bao || []).forEach(m => { const t = String(m);
      if (/^THIEU MA (\S+) do day/.test(t)) { const g = t.match(/^THIEU MA (\S+)/)[1]; if (CAT[g]) return; }
      if (/^Bề rộng từng cánh \(ngang cánh trên\)/.test(t)) return;
      const md = t.match(/^Đổi mã (\S+) /); if (md && ok[md[1]]) return;
      if (tc && /HC400A/.test(t)) return;
      giu.push(m); });
    if (typeof tc === 'string') giu.push(tc);
    r.canh_bao = giu; }
  // LÀM TRÒN KÍCH THƯỚC KÍNH theo quy tắc anh chốt (boc_tach_kinh.md) = cách OPERA in List of Panes: xuống mm, phần lẻ ≥ 0,9 mới lên (561,5 → 561) – 19/12/2026
  const tronKinh = v => { v = Number(v) || 0; const f = v - Math.floor(v); return f >= 0.9 - 1e-9 ? Math.floor(v) + 1 : Math.floor(v); };
  function tronKinhTong(res) { const m = new Map();
    res.cua.forEach(c => { const q = Number(c.door.sl) || 1; (c.r.kinh || []).forEach(l => { l.w = tronKinh(l.w); l.h = tronKinh(l.h); const k = (l.loai || l.ten) + '|' + l.w + '|' + l.h, g = m.get(k) || { ten: l.loai || l.ten, w: l.w, h: l.h, n: 0, tu: [] }; g.n += (l.n || 1) * q; g.tu.push(c.door.ky_hieu); m.set(k, g); }); });
    res.kinh = m; }
  /* TÁCH GÓC CẮT CẶP ĐỐI XỨNG như OPERA Job cutting list (anh chốt 19/12/2026, D4#T1.PM C3328 2375 "45x90 × 2"):
     thanh cắt 45° 1 đầu (45x90 / 90x45) số lượng chẵn = cặp trái – phải đối xứng → tách 2 dòng: nửa 45x90 (thanh trái), nửa 90x45 (thanh phải).
     Góc đọc giống export (NxM trong gc, rồi "45 … 1 đầu"); dòng đã ghi rõ 90x45 / doi_goc giữ nguyên hướng gốc cho nửa đầu. */
  const gocDong = gc => { const s = String(gc || ''), m = s.match(/(45|90)\s*x\s*(45|90)/i); if (m) return m[1] + 'x' + m[2]; if (/45/.test(s)) return /1\s*đầu/i.test(s) ? '45x90' : '45x45'; return '90x90'; };
  function tachGoc(res) { res.cua.forEach(c => { const out = []; (c.r.nhom || []).forEach(l => { const g = gocDong(l.gc), n = Number(l.n) || 0;
      if ((g === '45x90' || g === '90x45') && n >= 2 && n % 2 === 0 && !l.tachGoc) { const g2 = g === '45x90' ? '90x45' : '45x90', dung = /^\s*đứng/i.test(l.ten || ''), nh = [dung ? 'thanh trái' : 'đầu 45 bên trái', dung ? 'thanh phải' : 'đầu 45 bên phải'];
        const gcSach = String(l.gc || '').replace(/\(?\s*(45|90)\s*x\s*(45|90)\s*\)?/ig, '').trim();
        out.push(Object.assign({}, l, { n: n / 2, gc: 'cắt ' + g + ' (' + nh[0] + ')' + (gcSach ? ' – ' + gcSach : ''), tachGoc: 1 }), Object.assign({}, l, { n: n / 2, gc: 'cắt ' + g2 + ' (' + nh[1] + ')' + (gcSach ? ' – ' + gcSach : ''), tachGoc: 2 })); }
      else out.push(l); }); c.r.nhom = out; }); }
  function locTong(res) { tachGoc(res); tronKinhTong(res); res.canh_bao = []; res.cua.forEach(c => { locCanhBao(c.door, c.r); c.r.canh_bao.forEach(m => res.canh_bao.push((c.door.ky_hieu || '?') + ': ' + m)); }); return res; }
  // ---------- 4. đổi mã riêng bộ: bọc tongHop ----------
  const goc = E.tongHop;
  // ỐP CHÂN CỬA ĐI – phương án chọn riêng bộ (anh 19/12/2026): d.op_chan 'C3329' (mặc định, ốp chân có chổi – chuẩn NCC) | 'C3295' (nẹp kính làm ốp như OPERA Job 103)
  function opChan(d) { if (!d || d.op_chan !== 'C3295') return d;
    return Object.assign({}, d, { doi_ma: Object.assign({}, d.doi_ma, { C_NDUOI: 'C3295' }), doi_ten: Object.assign({ C_NDUOI: 'Ốp chân cửa đi (nẹp kính làm ốp)' }, d.doi_ten),
      doi_ok: Object.assign({}, d.doi_ok, { C_NDUOI: 'phương án ốp chân C3295 anh chọn' }) }); }
  function tongHop(project, data) { if (project && (project.doors || []).some(d => d && d.op_chan === 'C3295')) project = Object.assign({}, project, { doors: project.doors.map(opChan) });
    const coDoi = d => (d.doi_ma && Object.keys(d.doi_ma).length) || (d.doi_goc && Object.keys(d.doi_goc).length) || (d.doi_dai && Object.keys(d.doi_dai).length) || (d.doi_ct && Object.keys(d.doi_ct).length) || (d.doi_ten && Object.keys(d.doi_ten).length) || (d.doi_sl && Object.keys(d.doi_sl).length) || !!rcCua(d);
    if (!project || !(project.doors || []).some(coDoi)) return locTong(goc(project, data));
    const res = { cua: [], nhom: new Map(), kinh: new Map(), vt: new Map(), loi: [], canh_bao: [] };
    for (const d of project.doors) { let pj = Object.assign({}, project, { doors: [d] }), dt = data; const dm = d.doi_ma || {}, dgc = d.doi_goc || {}, dda = d.doi_dai || {}, dct = d.doi_ct || {}, dten = d.doi_ten || {}, dsl = d.doi_sl || {};   /* doi_sl: SL / bộ sửa riêng bộ trên bảng BOM SX cạnh hình (21/12/2026) */
      if (coDoi(d)) { const doi = x => { if (x.tb !== 'NHOM') { if (dm[x.id] === '-') return null; let y = x; if (dm[x.id]) y = Object.assign({}, y, { ma: String(dm[x.id]) }); if (dct[x.id]) y = Object.assign({}, y, { ct: dct[x.id] }); return y; }   /* PK / vật tư / kính riêng bộ (19/12/2026, bám OPERA): doi_ma = mã mới hoặc '-' bỏ dòng; doi_ct = công thức (kính 'W||H', vật tư = SL) */ let y = x; if (dm[x.id]) y = Object.assign({}, y, { ma: String(dm[x.id]).replace(/\*$/, '') + '*' }); if (dgc[x.id]) y = Object.assign({}, y, { gc: dgc[x.id] + ' · góc đổi riêng bộ (gốc: ' + (x.gc || '') + ')' }); if (dct[x.id]) y = Object.assign({}, y, { ct: dct[x.id] }); if (dten[x.id]) y = Object.assign({}, y, { ten: dten[x.id] }); if (dsl[x.id] != null && dsl[x.id] !== '') y = Object.assign({}, y, { sl: String(dsl[x.id]) }); if (dda[x.id] && x.ct && !String(x.ct).includes('||')) { const k = +dda[x.id]; y = Object.assign({}, y, { ct: '=(' + String(x.ct).replace(/^=/, '') + ')' + (k < 0 ? '' : '+') + k }); } return y; }, he = String(d.he || '55');
        if (he === '55') dt = Object.assign({}, data, { rules: (data.rules || []).map(doi).filter(Boolean) });
        else pj.he_list = (project.he_list || []).map(h => h.id === he ? Object.assign({}, h, { rules: (h.rules || []).map(doi).filter(Boolean) }) : h); }
      const t = goc(pj, dt), c = t.cua[0]; if (chiaCanh(d, c)) dungLaiTong(t, c);
      if (Object.keys(dm).length) { const r0 = goc(Object.assign({}, project, { doors: [d] }), data).cua[0].r, kh = d.ky_hieu || '?';
        for (const id of Object.keys(dm)) { const lc = r0.nhom.find(x => x.id === id), lm = c.r.nhom.find(x => x.id === id); if (!lc || !lm) continue;
          kiemDoi(d, lc.ma, lm.ma).forEach(k => { const m = 'Đổi mã ' + id + ' ' + lc.ma + ' → ' + lm.ma + ': ' + k.t; if (k.muc === 'loi' && !(d.doi_ok && d.doi_ok[id])) { c.r.loi.push(m); t.loi.push(kh + ': ' + m); } else if (k.muc === 'loi') { const m2 = m + ' – ĐÃ DUYỆT: ' + d.doi_ok[id]; c.r.canh_bao.push(m2); t.canh_bao.push(kh + ': ' + m2); }   /* doi_ok = lý do đã duyệt (vd theo OPERA) → hạ lỗi xuống cảnh báo */ else { c.r.canh_bao.push(m); t.canh_bao.push(kh + ': ' + m); } }); } }
      for (const id of Object.keys(dgc)) { const m = dda[id] != null ? 'Ghép vuông 90° (phương án phụ) ' + id + ': dài chỉnh ' + dda[id] + ' mm – NCC không có chi tiết, kiểm ke chữ T, vít, kín nước' : Object.values(dda).length ? 'Ghép vuông 90° ' + id + ': đổi đầu cắt sang ' + dgc[id] + ', dài giữ' : 'Đổi góc cắt ' + id + ' → ' + dgc[id] + ': chiều dài cắt vẫn theo công thức hệ – kiểm lại số trừ'; c.r.canh_bao.push(m); t.canh_bao.push((d.ky_hieu || '?') + ': ' + m); }
      res.cua.push(c); res.loi.push(...t.loi); res.canh_bao.push(...t.canh_bao);
      for (const [k, g] of t.nhom) { const o = res.nhom.get(k); if (o) { o.n += g.n; o.tu.push(...g.tu); } else res.nhom.set(k, { ma: g.ma, ten: g.ten, len: g.len, n: g.n, tu: g.tu.slice() }); }
      for (const [k, g] of t.kinh) { const o = res.kinh.get(k); if (o) { o.n += g.n; o.tu.push(...g.tu); } else res.kinh.set(k, Object.assign({}, g, { tu: g.tu.slice() })); }
      for (const [k, g] of t.vt) { const o = res.vt.get(k); if (o) o.qty += g.qty; else res.vt.set(k, Object.assign({}, g)); } }
    return locTong(res); }
  // nẹp ↔ kính của mọi bộ (kể cả không đổi mã): lệch loại kính đơn / kính hộp → LỖI dự án
  function tongHopNep(project, data) { const res = tongHop(project, data);
    for (const c of res.cua || []) { const d = c.door, kh = d.ky_hieu || '?', da = new Set();
      for (const n of c.r.nhom || []) { if (da.has(n.ma)) continue; da.add(n.ma); kiemNepKinh(d, n.ma).forEach(k => { const m = 'Nẹp – kính: ' + k.t; if (!c.r.loi.some(x => x.includes(k.t))) { c.r.loi.push(m); res.loi.push(kh + ': ' + m); } }); } }
    return res; }
  E.tongHop = tongHopNep;
  // GHI ĐÚNG CÔNG THỨC CỦA DÒNG ĐÃ TÍNH (19/12/2026): engine không trả công thức; HSGC trước tra theo id → lấy nhầm dòng NC=4 cho cửa 1 cánh.
  // Bọc E.chayKhoi (luoi.js gọi qua E.) gắn l.ct = công thức của quy tắc khớp điều kiện (đã gồm công thức sửa riêng bộ). Bản sao logic matchDK, không sửa engine.
  const khopDK = (dk, ctx) => { dk = String(dk || '').trim(); if (!dk) return true; for (const p of dk.split(';')) { if (!p.trim()) continue; const i = p.indexOf('='); if (i < 0) return false; const k = p.slice(0, i).trim().toUpperCase(), w = p.slice(i + 1).split(',').map(x => x.trim().toUpperCase()); if (!(k in ctx) || !w.includes(String(ctx[k]).toUpperCase())) return false; } return true; };
  const ck0 = E.chayKhoi;
  if (ck0 && !ck0.__ct) { E.chayKhoi = function (data, khoi, ctx, out) { const n0 = out.nhom.length, k0 = out.kinh.length; const kq = ck0.apply(this, arguments); const gan = l => { if (l.ct != null) return; const r = (data.rules || []).find(x => x.id === l.id && x.tb === l.tb && khoi.includes(x.khoi) && khopDK(x.dk, ctx)); if (r) { l.ct = r.ct; const bv = [...new Set((String(r.ct).match(/\{([A-Za-z_0-9]+)\}/g) || []).map(x => x.slice(1, -1)))].filter(k => !/^(W|H|WD|HD)$/.test(k) && k in ctx && isFinite(+ctx[k])); if (bv.length) l.ctv = bv.map(k => k + ' = ' + Math.round(+ctx[k] * 10) / 10).join('; '); } };   /* giá trị biến lọt lòng (LC, NN, ND, L1…) để HSGC in kèm công thức */ out.nhom.slice(n0).forEach(gan); out.kinh.slice(k0).forEach(gan); return kq; }; E.chayKhoi.__ct = true; }
  // tra công thức 1 dòng kết quả: ưu tiên l.ct; cửa không lưới dùng biến bộ (kq.bien) để chọn đúng quy tắc
  E.ctDong = (l, kq, rules) => { if (l.ct != null) return l.ct; const b = kq && kq.bien || {}, ds = (rules || []).filter(x => x.id === l.id && x.tb === l.tb); const r = ds.find(x => Object.keys(b).length && khopDK(x.dk, b)) || (ds.length === 1 ? ds[0] : null); return r ? r.ct : ''; };
  root.ADPMaMD = { phanLoai, nhan, quyTac, congThuc, duocDung, kiemDoi, kiemNepKinh, VT, NHOM, tongHopGoc: goc };
})(typeof window !== 'undefined' ? window : globalThis);
