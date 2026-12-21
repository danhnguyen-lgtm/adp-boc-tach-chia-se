/* MẶT DỰNG 65 – LỘ ĐỐ (GK621, HE=MD65L) / DẤU ĐỐ (HE=MD65D) – port macro anh Hậu MD_TS + MD_Chia + MD_Build (MD_GK65, Hậu chốt 11–19/12/2026).
 * Anh "Làm mặt dựng 65" 21/12/2026. Quy tắc + danh mục đố: data/md65-data.js (trích QUY TAC + sheet DM MAT DUNG, không sửa tay). KHÔNG sửa engine.js.
 * Bộ { loai:'MD65', he:'MD65', kieu:'L'|'D', w, h (khung nhôm, mép ngoài đố biên), cs (chia cột: =n | a;b… tim đố từ trái), rs (chia ô đứng từ dưới lên: =n | a;b | nhóm cột cách |),
 *      hat ('3,4' số ô cửa sổ hất – đánh số trái → phải, dưới lên), lt ('0' | 'H' thép hộp 50x100x2 | 'I' thép I 55x112 – đố giữa), an (âm nền đố đứng, trống = 40),
 *      z (cao độ nối đố đứng từ đáy khung, trống = chạy suốt), dt ('B' bê tông | 'K' khung thép), mdd / mdn (mã đố đứng / ngang – lộ đố trống = GK621), pk, kinh, doday }
 * {SP:ID,…:biểu thức #F #E} = tổng trên các dòng nhôm có ID (#F = SL/bộ, #E = dài) · {KP:ID} = tổng chu vi kính (W + H) × 2 × SL – thay số trước khi chạy khối. */
(function (root) {
  'use strict';
  const E = root.ADPEngine; if (!E) return;
  const so = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : NaN; };
  const r1 = x => Math.round(x * 10) / 10;
  const dmuc = () => (root.ADP_MD65 || {}).dm || { mac: {}, dung: [], ngang: [], loi: [] };
  const tim = (ds, ma) => ds.find(x => String(x.ma).toUpperCase() === String(ma || '').trim().toUpperCase());

  /* MD_Chia: 1 phương → { n, lv[] lọt lòng, tim[] (tâm đố trong, cho hình) } ; lỗi → null */
  function chia(spec, tong, b, ten, loi) {
    spec = String(spec == null ? '' : spec).trim(); let n, lv = [];
    if (!spec) { n = 1; lv = [tong - 2 * b]; }
    else if (spec[0] === '=') { const s = spec.slice(1).trim(); if (!/^\d+(\.\d+)?$/.test(s)) { loi.push(ten + ": '" + spec + "' – ghi =n (n số ô chia đều) hoặc a;b;…"); return null; }
      n = Math.floor(+s); if (n < 1 || n > 40) { loi.push(ten + ': số ô chia đều phải 1..40'); return null; } for (let j = 0; j < n; j++) lv.push((tong - b * (n + 1)) / n); }
    else { const a = []; for (const v of spec.split(';')) { const s = v.trim().replace(',', '.'); if (!s) continue; if (!isFinite(+s)) { loi.push(ten + ": '" + v + "' không phải số (các kích thước cách nhau dấu ;)"); return null; } if (+s <= 0) { loi.push(ten + ': kích thước phải > 0'); return null; } a.push(+s); }
      if (!a.length) { loi.push(ten + ': chưa có kích thước'); return null; } if (a.length > 39) { loi.push(ten + ': tối đa 40 ô'); return null; }
      n = a.length + 1; const sm = a.reduce((x, y) => x + y, 0); lv.push(a[0] - 1.5 * b); for (let j = 1; j < a.length; j++) lv.push(a[j] - b); lv.push(tong - sm - 1.5 * b); }
    for (let j = 0; j < n; j++) if (lv[j] < 100) { loi.push(ten + ': lọt lòng ô ' + (j + 1) + ' = ' + r1(lv[j]) + ' mm < 100 (kiểm tra W / H và cách chia)'); return null; }
    return { n, lv };
  }

  /* MD_TS: đọc + kiểm thông số → { p, loi, cb } */
  function thongSo(d) {
    const loi = [], cb = [], DM = dmuc(), p = { OKV: false, NC: 0 };
    const W = so(d.w), H = so(d.h); p.W = W; p.H = H;
    if (!(W > 0 && H > 0)) loi.push('Mặt dựng: nhập W, H khung nhôm (mm, mép ngoài đố biên).');
    if (!d.kinh) loi.push('Chọn loại kính.');
    const kd = d.kieu === 'D' ? 'D' : 'L'; p.KIEU = kd;
    let ma = String(d.mdd || '').trim(); if (!ma && kd === 'L') ma = DM.mac.dung || '';
    const rd = ma ? tim(DM.dung, ma) : null;
    if (!ma) loi.push('Mặt dựng 65 dấu đố: chọn MÃ ĐỐ ĐỨNG trong danh sách DM MẶT DỰNG.'); else if (!rd) loi.push("MÃ ĐỐ ĐỨNG '" + ma + "' không có trong DM MẶT DỰNG mục 1.");
    p.MDD = ma;
    ma = String(d.mdn || '').trim(); if (!ma && kd === 'L') ma = DM.mac.ngang || '';
    const rn = ma ? tim(DM.ngang, ma) : null;
    if (!ma) loi.push('Mặt dựng 65 dấu đố: chọn MÃ ĐỐ NGANG trong danh sách DM MẶT DỰNG.'); else if (!rn) loi.push("MÃ ĐỐ NGANG '" + ma + "' không có trong DM MẶT DỰNG mục 2.");
    p.MDN = ma; p.MDE = ''; p.MDO = '';
    if (kd === 'L') { p.MDE = DM.mac.de || ''; p.MDO = DM.mac.op || ''; if (!p.MDE || !p.MDO) loi.push('DM MẶT DỰNG: chưa chọn ĐẾ NẸP / NẮP ỐP NGOÀI.'); }
    let b = 0, bn = 0;
    if (rd && rn) { b = +rd.b; bn = +rn.b; if (!(b > 0) || !(bn > 0)) loi.push('DM MẶT DỰNG: đố ' + p.MDD + ' / ' + p.MDN + ' chưa có BỀ RỘNG MẶT.');
      if (b !== 65 || bn !== 65) cb.push('Bề rộng đố ' + b + ' / ' + bn + ' khác 65 – kiểm lại tay.');
      const lo = tim(DM.loi, rd.loi); p.BON = lo ? '0' : '1'; p.MDL = lo ? lo.ma : DM.loi_tam || 'LOI-NOI-MD'; }
    p.B = b; p.BN = bn;
    p.LT = ['H', 'I'].includes(d.lt) ? d.lt : '0';
    p.AN = 40; if (d.an !== '' && d.an != null) { const a = so(d.an); if (!isFinite(a)) loi.push('ÂM NỀN ĐỐ ĐỨNG phải là số mm.'); else if (a < 0) loi.push('ÂM NỀN ĐỐ ĐỨNG phải ≥ 0.'); else p.AN = a; }
    p.Z = 0; if (d.z !== '' && d.z != null && +d.z !== 0) { const z = so(d.z); if (!isFinite(z)) loi.push('CAO ĐỘ NỐI ĐỐ ĐỨNG phải là số mm (từ đáy khung).'); else if (H > 0 && (z < 300 || z > H - 300)) loi.push('CAO ĐỘ NỐI ĐỐ ĐỨNG phải trong 300 .. H − 300 mm.'); else p.Z = z; }
    p.DT = d.dt === 'K' ? 'K' : 'B';
    if (!(W > 0 && H > 0) || !(b > 0) || !(bn > 0)) return { p, loi, cb };
    const C = chia(d.cs, W, b, 'CHIA CỘT', loi); if (!C) return { p, loi, cb };
    p.NC = C.n; p.CL = C.lv; p.CS = String(d.cs || '').trim();
    const g = String(d.rs == null ? '' : d.rs).split('|'), ng = g.length;
    if (ng > 1 && ng !== C.n) { loi.push('CHIA Ô ĐỨNG: có ' + ng + ' nhóm cách nhau | nhưng vách có ' + C.n + ' cột (1 nhóm dùng chung hoặc mỗi cột 1 nhóm).'); return { p, loi, cb }; }
    p.NG = ng; p.RL = []; p.RS = []; let mr = 0;
    for (let j = 0; j < C.n; j++) { const R = chia(g[ng > 1 ? j : 0], H, bn, 'CHIA Ô ĐỨNG' + (ng > 1 ? ' cột ' + (j + 1) : ''), loi); if (!R) return { p, loi, cb }; p.RL.push(R.lv); p.RS.push(String(g[ng > 1 ? j : 0] || '').trim()); mr = Math.max(mr, R.n); }
    p.MR = mr;
    const chon = new Set(); for (const x of String(d.hat || '').replace(/;/g, ',').split(',')) { const t = x.trim(); if (!t) continue; if (!/^\d+$/.test(t)) { loi.push('Ô CỬA SỔ HẤT: ghi số thứ tự ô cách nhau dấu phẩy, ví dụ 3,4.'); return { p, loi, cb }; } chon.add(+t); }
    p.SO = {}; p.S = {}; let idx = 0, nw = 0;
    for (let r = 0; r < mr; r++) for (let j = 0; j < C.n; j++) if (r < p.RL[j].length) { idx++; p.SO[j + '_' + r] = idx;
      if (chon.has(idx)) { p.S[j + '_' + r] = true; nw++; chon.delete(idx); if (p.CL[j] - 36 < 200 || p.RL[j][r] - 36 < 200) loi.push('Ô cửa sổ ' + idx + ': lọt lòng ' + r1(p.CL[j]) + ' × ' + r1(p.RL[j][r]) + ' quá nhỏ (cánh = lọt lòng − 36).'); } }
    if (chon.size) loi.push('Ô CỬA SỔ HẤT: có số ô không có (vách có ' + idx + ' ô, đánh số trái sang phải, dưới lên – xem hình).');
    p.NO = idx; p.NW = nw;
    if (nw > 0 && String(d.pk || '').toUpperCase() !== 'DRAHO') loi.push('Cửa sổ hất mặt dựng: phụ kiện đã chốt Draho (F65A, LG11, PTHC221-22, PTSC29A-12, F13CI) – chọn hãng DRAHO.');
    if (nw > 0 && nw === idx) loi.push('Mặt dựng toàn cửa sổ: chưa có quy ước (cần ít nhất 1 ô kính FIX).');
    p.OKV = true;
    return { p, loi, cb };
  }

  let QT = null;   /* chữ W / H trần (không trong {}) = W, H tổng của bộ → {GW} / {GH} như he93 */
  function quyTac() { if (QT) return QT; const tran = s => String(s || '').split(/(\{[^}]*\})/).map(t => /^\{/.test(t) ? t : t.replace(/(^|[^A-Za-z0-9_$])([WH])(?![A-Za-z0-9_(])/g, (m, a, b) => a + (b === 'W' ? '{GW}' : '{GH}'))).join('');
    QT = root.ADP_MD65.rules.map(r => Object.assign({}, r, { ct: tran(r.ct), sl: tran(r.sl) })); return QT; }
  /* thay {SP:…} / {KP:…} bằng số theo các dòng nhôm / kính đã sinh */
  function thaySP(rules, out) {
    const sp = (ids, ex) => { const s = new Set(ids.toUpperCase().split(',')); let t = 0; for (const l of out.nhom) if (s.has(String(l.id).toUpperCase())) t += E.evalExpr(ex.replace(/#F/g, '(' + l.n + ')').replace(/#E/g, '(' + l.len + ')')); return '(' + t + ')'; };
    const kp = ids => { const s = new Set(ids.toUpperCase().split(',')); let t = 0; for (const l of out.kinh) if (s.has(String(l.id).toUpperCase())) t += (l.w + l.h) * 2 * l.n; return '(' + t + ')'; };
    const f = x => String(x || '').replace(/\{SP:([A-Za-z0-9_,]+):([^}]*)\}/g, (m, a, b) => sp(a, b)).replace(/\{KP:([A-Za-z0-9_,]+)\}/g, (m, a) => kp(a));
    return rules.map(r => /\{(SP|KP):/.test(r.ct) || /\{(SP|KP):/.test(r.sl) ? Object.assign({}, r, { ct: f(r.ct), sl: f(r.sl) }) : r);
  }

  /* MD_Build */
  function tinh(d, dataGoc) {
    const out = { nhom: [], kinh: [], vt: [], loi: [], canh_bao: [], bien: {}, o_con: [] };
    if (!root.ADP_MD65) { out.loi.push('Chưa nạp dữ liệu mặt dựng 65 (data/md65-data.js).'); return out; }
    const { p, loi, cb } = thongSo(d); loi.forEach(m => out.loi.push(m)); cb.forEach(m => out.canh_bao.push(m)); if (out.loi.length) return out;
    const W = p.W, H = p.H, nc = p.NC, z = p.Z, AN = p.AN, base = quyTac();
    const G = { HE: 'MD65' + p.KIEU, HANG: 'VIỆT PHÁP SHAL', DODAY: String(d.doday || '2'), KINH: d.kinh, PK: String(d.pk || '').toUpperCase(), DUNG3740: '0', MDD: p.MDD, MDN: p.MDN, MDE: p.MDE, MDO: p.MDO, MDL: p.MDL, GW: W, GH: H };
    const insts = [], add = (khoi, o) => insts.push({ khoi, ctx: Object.assign({}, G, { N: 1, VT: '', LC: '', LOAI: '' }, o) });
    if (z === 0) add('MDD', { N: nc + 1, LOAI: 'S', L1: H + AN, L2: H });
    else { add('MDD', { N: nc + 1, LOAI: 'T', L1: H - z, L2: H - z, VT: ' đoạn trên' }); add('MDD', { N: nc + 1, LOAI: 'D', L1: z + AN, L2: z, VT: ' đoạn dưới' }); }
    const gom = () => new Map(), dem = (m, k, n, v) => { const o = m.get(k) || { n: 0, v }; o.n += n; m.set(k, o); }, K = x => String(Math.round(x * 1e6) / 1e6);
    const dN = gom(), dHB = gom(), dS = gom(), dOK = gom(), dBK = gom(); let nDN = 0;
    for (let j = 0; j < nc; j++) { const cw = p.CL[j], nr = p.RL[j].length;
      dem(dN, K(cw), nr + 1, cw); nDN += nr + 1; dem(dHB, K(cw), 2, cw);
      for (let r = 0; r <= nr; r++) { let sd = 0; if (r >= 1 && !p.S[j + '_' + (r - 1)]) sd++; if (r + 1 <= nr && !p.S[j + '_' + r]) sd++; if (sd) dem(dBK, K(cw), sd, cw); }
      for (let r = 0; r < nr; r++) { const k = K(cw) + '|' + K(p.RL[j][r]); dem(p.S[j + '_' + r] ? dS : dOK, k, 1, [cw, p.RL[j][r]]); } }
    for (const [, o] of dN) add('MDN', { N: o.n, L1: o.v });
    for (const [, o] of dHB) add('MDHB', { N: o.n, L1: o.v });
    for (const [, o] of dOK) add('MDO', { N: o.n, W: o.v[0], H: o.v[1] });
    for (const [, o] of dS) add('MDS', { N: o.n, W: o.v[0], H: o.v[1], NC: o.n, NC2: 2 * o.n });
    add('MDBO', { N: 2 * nDN, BON: p.BON });
    if (z > 0) add('MDLN', { N: nc + 1 });
    if (p.LT !== '0' && nc >= 2) {
      if (z === 0) add('MDT', { N: nc - 1, LT: p.LT, L1: H + AN, L2: H + AN, LC: 'dài = đố đứng' });
      else { add('MDT', { N: nc - 1, LT: p.LT, L1: H - z - 100, L2: H - z - 100, VT: ' đoạn trên', LC: 'dài = đố đứng đoạn trên − 100 (dừng trước lõi nối)' }); add('MDT', { N: nc - 1, LT: p.LT, L1: z + AN - 200, L2: z + AN - 200, VT: ' đoạn dưới', LC: 'dài = đố đứng đoạn dưới − 200 (dừng trước lõi nối)' }); } }
    else if (p.LT !== '0') out.canh_bao.push('Vách 1 cột không có đố giữa nên không lồng lõi thép.');
    if (p.NW > 0) add('MDS1', { N: p.NW });
    let bk = 0; for (const [, o] of dBK) bk += o.n * o.v;
    add('MDV', { N: 1, NOI: z > 0 ? '1' : '0', DT: p.DT, L2: bk, BON: p.BON });
    for (const it of insts) E.chayKhoi(Object.assign({}, dataGoc, { rules: thaySP(base, out) }), [it.khoi], it.ctx, out);
    out.bien = Object.assign({}, G, { NC: nc, NO: p.NO, NW: p.NW, B: p.B, BN: p.BN, Z: z, AN });
    out.md = p;
    for (const l of out.nhom) if (!(l.len > 0)) out.canh_bao.push('Thanh ' + l.ma + ' (' + l.id + ') dài ' + (+l.len).toFixed(1) + ' mm ≤ 0 – kiểm tra kích thước.');
    return out;
  }

  function ten(d) { const { p } = thongSo(d); return (p.KIEU === 'D' ? 'Mặt dựng 65 dấu đố' : 'Mặt dựng 65 lộ đố') + ' ' + (p.W || '?') + 'x' + (p.H || '?') + ', ' + (p.NC || '?') + ' cột' + (p.NW ? ', ' + p.NW + ' cửa sổ hất' : '') + (p.Z ? ', nối đố ' + p.Z : ''); }

  /* hình mặt đứng (nhìn từ ngoài; hất = bản lề trên, đỉnh tam giác ở trên như ve-bo.js): đố đứng chạy suốt, đố ngang lọt giữa, ô FIX xanh / cửa sổ hất cam + số ô, dim tổng W / H, nét đứt đỏ = cao độ nối */
  function ve(d) {
    const { p } = thongSo(d), W = p.W > 0 ? p.W : 3000, H = p.H > 0 ? p.H : 3000, b = p.B || 65, bn = p.BN || 65;
    const k = Math.min(300 / W, 300 / H), m = 34, X = x => m + x * k, Y = y => m + (H - y) * k;
    let s = `<svg viewBox="0 0 ${W * k + m * 2} ${H * k + m * 2}" width="100%" style="max-height:340px;background:#fff" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI" font-size="10">`;
    s += `<rect x="${X(0)}" y="${Y(H)}" width="${W * k}" height="${H * k}" fill="#E3F0F8" stroke="#2B2D31" stroke-width="0.8"/>`;
    if (p.OKV) { let x = b;
      for (let j = 0; j < p.NC; j++) { const cw = p.CL[j]; let y = bn;
        for (let r = 0; r < p.RL[j].length; r++) { const rh = p.RL[j][r], hat = p.S[j + '_' + r];
          s += `<rect x="${X(x)}" y="${Y(y + rh)}" width="${cw * k}" height="${rh * k}" fill="${hat ? '#FCE3C7' : '#E3F0F8'}" stroke="#8C939B" stroke-width="0.4"/>`;
          if (hat) s += `<polyline points="${X(x)},${Y(y)} ${X(x + cw / 2)},${Y(y + rh)} ${X(x + cw)},${Y(y)}" fill="none" stroke="#C8701F" stroke-width="0.6" stroke-dasharray="3 2"/>`;
          s += `<text x="${X(x + cw / 2)}" y="${Y(y + rh / 2) + 3}" text-anchor="middle" fill="${hat ? '#B45F06' : '#3F7E78'}" font-weight="700">${p.SO[j + '_' + r]}</text>`;
          y += rh; if (r < p.RL[j].length - 1) { s += `<rect x="${X(x)}" y="${Y(y + bn)}" width="${cw * k}" height="${Math.max(1, bn * k)}" fill="#B9C1CA" stroke="#2B2D31" stroke-width="0.3"/>`; y += bn; } }
        x += cw + b; }
      x = 0; for (let j = 0; j <= p.NC; j++) { s += `<rect x="${X(x)}" y="${Y(H)}" width="${Math.max(1, b * k)}" height="${H * k}" fill="#CDD3DA" stroke="#2B2D31" stroke-width="0.4"/>`; x += b + (j < p.NC ? p.CL[j] : 0); }
      s += `<rect x="${X(0)}" y="${Y(bn)}" width="${W * k}" height="${Math.max(1, bn * k)}" fill="#CDD3DA" stroke="#2B2D31" stroke-width="0.4"/><rect x="${X(0)}" y="${Y(H)}" width="${W * k}" height="${Math.max(1, bn * k)}" fill="#CDD3DA" stroke="#2B2D31" stroke-width="0.4"/>`;
      if (p.Z) s += `<line x1="${X(0) - 6}" y1="${Y(p.Z)}" x2="${X(W) + 6}" y2="${Y(p.Z)}" stroke="#C8463A" stroke-width="0.8" stroke-dasharray="4 3"/>`; }
    s += `<text x="${X(W / 2)}" y="${m - 12}" text-anchor="middle" font-weight="700">${W}</text><text x="${m - 12}" y="${Y(H / 2)}" text-anchor="middle" font-weight="700" transform="rotate(-90 ${m - 12} ${Y(H / 2)})">${H}</text>`;
    return s + `<text x="${X(W)}" y="${Y(0) + 22}" text-anchor="end" fill="#B45F06" font-style="italic">Nhìn từ NGOÀI · xanh = kính FIX · cam = cửa sổ hất</text></svg>`;
  }

  // ---- bọc engine (bộ MD65; bộ khác đi đường cũ)
  const la = d => d && d.loai === 'MD65';
  const tinhGoc = E.tinhBoCua, tongGoc = E.tongHop;
  E.tinhBoCua = function (door, data) { return la(door) ? tinh(door, data) : tinhGoc.apply(this, arguments); };
  E.tongHop = function (project, data) {
    const ds = (project && project.doors) || [];
    if (!ds.some(la)) return tongGoc.apply(this, arguments);
    const res = tongGoc.call(this, Object.assign({}, project, { doors: ds.filter(x => !la(x)) }), data), map = new Map(res.cua.map(c => [c.door, c]));
    for (const d of ds.filter(la)) {
      const r = tinh(d, data), q = Number(d.sl) || 1; map.set(d, { door: d, r });
      r.loi.forEach(m => res.loi.push((d.ky_hieu || '?') + ': ' + m)); r.canh_bao.forEach(m => res.canh_bao.push((d.ky_hieu || '?') + ': ' + m));
      for (const l of r.nhom) { const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len, gg = res.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] }; gg.n += l.n * q; gg.tu.push(d.ky_hieu); res.nhom.set(k, gg); }
      for (const l of r.kinh) { const w = Math.round(l.w), h = Math.round(l.h), k = l.loai + '|' + w + '|' + h, gg = res.kinh.get(k) || { ten: l.loai || l.ten, w, h, n: 0, tu: [] }; gg.n += l.n * q; gg.tu.push(d.ky_hieu); res.kinh.set(k, gg); }
      for (const l of r.vt) { const k = l.tb + '|' + l.ma + '|' + l.dvt, gg = res.vt.get(k) || { tb: l.tb, ma: l.ma, ten: l.ten, dvt: l.dvt, ncc: l.ncc, qty: 0 }; gg.qty += l.qty * q; res.vt.set(k, gg); }
    }
    res.cua = ds.map(d => map.get(d)).filter(Boolean);
    return res;
  };
  /* hình: ADPVe.bo (js/ve-bo.js, nạp trước) gặp bộ MD65 thì vẽ mặt đứng mặt dựng */
  if (root.ADPVe && root.ADPVe.bo) { const bo0 = root.ADPVe.bo; root.ADPVe.bo = function (d) { return la(d) ? ve(d) : bo0.apply(this, arguments); }; }
  root.ADPMD65 = { thongSo, tinh, ten, ve, chia, dmuc };
})(typeof window !== 'undefined' ? window : globalThis);
