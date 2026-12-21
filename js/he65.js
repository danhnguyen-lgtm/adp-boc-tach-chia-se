/* HỆ 65 ADAMAS C65 (Việt Pháp ADM65 – macro anh Hậu H65_ADAMAS, Hậu chốt 10–11/12/2026). Anh duyệt "Làm hệ 65" 21/12/2026.
 * Quy tắc: data/he65-data.js (trích QUY TAC, không sửa tay). KHÔNG sửa engine.js / luoi.js: lớp này port BuildLuoi + TaoLuoi + H65_* của macro
 * cho bộ door.he = '65' (loại SQ / DQ / LUOI), chạy bằng ADPEngine.chayKhoi; vật tư chung (khối CHUNG HE=65) tính riêng ở đây.
 * Khác hệ 55 (đúng H65_K / H65_* của macro):
 *  - không bản lề chữ A (BanLeA), không +5 khe cửa đi có fix hông; thanh nối chỉ ADM6513 (rộng 1,5 · sâu 56 · khe cửa đi 0 – bảng 3 FORM)
 *  - vách: lọt lòng khung 52,8 · nửa đố 36 · nẹp đứng lọt lòng + 20×2 (hệ 55: 50 / 34 / 19); 1 ô: nẹp ngang W − 52,8×2, nẹp đứng H − 32,8×2
 *  - biến chung: NGUONG (d.nguong 0 / 1, cửa đi bắt buộc chọn), NEP theo dày kính (≤ 15 ADM6514 · ≤ 24 ADM6515 · ≤ 32 ADM6516), TTN cao tim tay nắm cửa sổ
 *  - phạm vi H65_KiemTra: cửa sổ quay 1 / 2 / 4 cánh, hất 1 cánh; cửa đi quay 1 / 2 / 4 cánh (không đố ngang / chia ô); vách fix; ghép tối đa 1 cửa + vách; CMECH */
(function (root) {
  'use strict';
  const E = root.ADPEngine; if (!E) return;
  const JX = { ADM6513: { T: 'Thanh nối khung ADAMAS C65 (2 khung riêng cách nhau 1,5 mm)', R: 1.5, S: 56, K: 0 } };
  const VT_VACH = 'vách', VT_FT = 'vách fix trên', VT_FD = 'vách fix dưới', VT_FH = 'vách fix hông';
  const num = v => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
  const r1 = x => Math.round(x * 1000) / 1000;
  const BASECTX = () => ({ N: 1, W: 0, H: 0, WD: 0, HD: 0, NC: 1, NC2: 2, NCM: 0, VT: '', LOAI: '', MO: 'RA', BL: 'A', SH: '0', KB: '1', CI: '0', DN: '0', TR: '1', COT: '1', LC: 0, NN: 0, ND: 0, L1: 0, L2: 0, JM: '', DH: '', PA: '0', LV: '0', BU: 0, LT: 0, LA: 0, YD: 0, VD: '' });

  /* L12_DayKinh của macro (dùng chung hệ 120): "8-12A-8 …" = tổng 3 lớp; "… 10mm" = 10 */
  function dayKinh(s) { const u = String(s || '').toUpperCase().trim(), i = u.indexOf(' | '), a = (i > 0 ? u.slice(0, i) : u).split('-'), v = x => parseFloat(String(x).replace(',', '.')) || 0;
    if (a.length >= 3 && /A\s*$/.test(a[1].trim()) && v(a[0]) > 0 && v(a[2]) > 0) return v(a[0]) + v(a[1]) + v(a[2]);
    const m = u.replace(/ MM/g, 'MM').match(/([0-9.,]+)MM/); return m ? v(m[1]) : 0; }
  const nep65 = tk => (tk <= 15 ? 'ADM6514' : tk <= 24 ? 'ADM6515' : tk <= 32 ? 'ADM6516' : '');

  /* H65_Glob: ngưỡng (d.nguong), dày kính (d.day_kinh, trống = theo loại kính), cao tim tay nắm cửa sổ (d.ttn, trống = giữa cánh) */
  function glob(d, loi, cb) {
    const g = { HE: '65', PK: String(d.pk || 'CMECH').toUpperCase(), KINH: d.kinh, DODAY: d.doday };
    g.NGCHON = d.nguong === '0' || d.nguong === '1' || d.nguong === 0 || d.nguong === 1 ? '1' : '0'; g.NGUONG = String(d.nguong) === '1' ? '1' : '0';
    let tk = num(d.day_kinh);
    if (!(tk > 0)) { tk = dayKinh(d.kinh); if (tk > 0) cb.push('Hệ 65: dày kính lấy theo LOẠI KÍNH = ' + tk + ' mm (nhập ô Dày kính nếu khác).'); }
    if (!(tk > 0)) loi.push('Hệ 65: nhập DÀY KÍNH (mm) để chọn nẹp kính.');
    else if (!nep65(tk)) loi.push('Hệ 65: dày kính ' + tk + ' mm > 32 mm – bảng nẹp ADAMAS C65 chưa có.');
    g.NEP = nep65(tk) || 'ADM6514'; g.DAYK = tk;
    const t = num(d.ttn);
    if (t) {   /* ô số trống → 0 = chưa nhập */ if (!(t > 150)) loi.push('Hệ 65: cao tim tay nắm cửa sổ phải > 150 mm.'); g.TTN = String(t); g.TTNW = '0'; }
    else { g.TTN = '[R:S65_CD]/2'; g.TTNW = '1'; }
    if (g.PK !== 'CMECH') loi.push('Hệ 65: HÃNG PHỤ KIỆN chọn CMECH (phụ kiện CMECH Class A hệ 65).');
    return g;
  }

  /* bộ đơn SQ / DQ → lưới 1 ô (macro chạy mọi bộ hệ 65 qua BuildLuoi, có vật tư chung) */
  function luoiCua(d) {
    if (d.loai === 'LUOI') return d.luoi;
    const b = { loai: d.loai, nc: d.nc, mo: d.mo, sh: d.sh, yd: d.yd, c1: d.c1, r1: d.r1, c2: d.c2, r2: d.r2 };
    return { cells: [['A']], blocks: { A: b }, cols: [], rows: [], jc: [], jr: [] };
  }

  // chia 1 chiều (như luoi.chiaN)
  function chiaN(tong, n, sizes, jsum, ten) {
    if (n === 1) { const s = num(sizes[0]); if (s != null && Math.abs(s - tong) > 0.01) throw new Error('Lưới 1 ' + ten + ': kích thước nhập (' + s + ') khác tổng (' + tong + ')'); return [tong]; }
    const v = new Array(n).fill(0); let known = 0, unk = 0;
    for (let i = 0; i < n; i++) { const s = num(sizes[i]); if (s != null) { if (!(s > 0)) throw new Error('Kích thước ' + ten + ' ' + (i + 1) + ' phải > 0'); v[i] = s; known += s; } else unk++; }
    if (unk === 0) { if (Math.abs(known + jsum - tong) > 0.01) throw new Error('Tổng ' + ten + ' + thanh nối (' + r1(known + jsum) + ') khác ' + tong + ': để trống 1 ô cho máy tự tính'); return v; }
    const av = (tong - known - jsum) / unk; if (!(av > 0)) throw new Error(ten + ' tự tính <= 0, kiểm tra số nhập');
    return v.map((x, i) => (num(sizes[i]) == null ? av : x));
  }
  // ChiaO của macro, nhánh hệ 65: lọt lòng ô = tim − (52,8 mép khung | 36 nửa đố) mỗi bên
  function chiaO(spec, tong, ten) {
    spec = String(spec || '').replace(/\s+/g, '').replace(/;+$/, ''); if (!spec) return { lot: [] };
    let tv = [];
    if (spec[0] === '=') { const n = Math.floor(Number(spec.slice(1))); if (!(n >= 1)) throw new Error(ten + ': chia đều phải ghi =số ô, ví dụ =3'); if (n === 1) return { lot: [] }; tv = new Array(n).fill(tong / n); }
    else { let rest = tong; for (const p of spec.split(';')) { if (!/^\d+([.,]\d+)?$/.test(p)) throw new Error(ten + ": không hiểu '" + p + "' (nhập kích thước theo tim đố cách nhau dấu ; hoặc =số ô)"); const v = parseFloat(p.replace(',', '.')); tv.push(v); rest -= v; } tv.push(rest); }
    const n = tv.length, lot = tv.map((t, k) => t - ((k === 0 ? 52.8 : 36) + (k === n - 1 ? 52.8 : 36)));
    lot.forEach((x, k) => { if (!(x > 0)) throw new Error(ten + ': ô ' + (k + 1) + ' lọt lòng <= 0 (kiểm tra tim đố)'); });
    return { lot };
  }
  const jMa = (v, ten) => { const m = String(v || '').trim().toUpperCase() || 'ADM6513'; if (!JX[m]) throw new Error('Hệ 65: ' + ten + ' phải chọn ADM6513 (2 khung riêng cách 1,5 mm), đang chọn ' + m + '.'); return m; };

  function tinh(door, dataGoc) {
    const out = { nhom: [], kinh: [], vt: [], loi: [], canh_bao: [], bien: {}, o_con: [], pcv: 0, luoi: null };
    const D = root.ADP_HE65; if (!D) { out.loi.push('Chưa nạp dữ liệu hệ 65 (data/he65-data.js).'); return out; }
    if (door.kinh === '' || door.kinh == null) { out.loi.push('Chọn loại kính.'); return out; }
    const g = glob(door, out.loi, out.canh_bao); if (out.loi.length) return out;
    const data = Object.assign({}, dataGoc, { rules: D.rules });
    try { tinhLuoi(door, data, g, out); } catch (e) { out.loi.push(e.message); }
    return out;
  }

  function tinhLuoi(door, data, G, out) {
    const lg = luoiCua(door);
    if (!lg || !lg.cells || !lg.cells.length) throw new Error('Lưới chưa có ô nào.');
    const W = Number(door.w), H = Number(door.h); if (!(W > 0 && H > 0)) throw new Error('Nhập rộng W và cao H > 0.');
    const nr = lg.cells.length, nc = lg.cells[0].length, lab = lg.cells.map(r => r.map(c => String(c || '').trim().toUpperCase()));
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { if (lab[r][c] === '') throw new Error('Lưới: ô hàng ' + (r + 1) + ' cột ' + (c + 1) + ' trống.'); if (lab[r][c] === '#') throw new Error('Hệ 65 (ADAMAS C65): chưa có ô tường "#" / vòm.'); }
    const blk = {};
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const b = blk[lab[r][c]] || (blk[lab[r][c]] = { RA: r, RB: r, CA: c, CB: c, N: 0 }); b.RA = Math.min(b.RA, r); b.RB = Math.max(b.RB, r); b.CA = Math.min(b.CA, c); b.CB = Math.max(b.CB, c); b.N++; }
    for (const k in blk) { const b = blk[k]; if (b.N !== (b.RB - b.RA + 1) * (b.CB - b.CA + 1)) throw new Error("Khối '" + k + "' không phải hình chữ nhật."); }
    const vE = [], hE = [], vUse = [], hUse = [];
    for (let j = 0; j < nc - 1; j++) { vE[j] = []; for (let r = 0; r < nr; r++) { vE[j][r] = lab[r][j] !== lab[r][j + 1]; if (vE[j][r]) vUse[j] = true; } }
    for (let i = 0; i < nr - 1; i++) { hE[i] = []; for (let c = 0; c < nc; c++) { hE[i][c] = lab[i][c] !== lab[i + 1][c]; if (hE[i][c]) hUse[i] = true; } }
    const vj = [], tv = new Array(nc).fill(0), hj = [], th = new Array(nr).fill(0);
    for (let j = 0; j < nc - 1; j++) if (vUse[j]) { vj[j] = jMa((lg.jc || [])[j], 'thanh nối đứng sau cột ' + (j + 1)); tv[j] = JX[vj[j]].R; }
    for (let i = 0; i < nr - 1; i++) if (hUse[i]) { hj[i] = jMa((lg.jr || [])[i], 'thanh nối ngang dưới hàng ' + (i + 1)); th[i] = JX[hj[i]].R; }
    const vW = chiaN(W, nc, (lg.cols || []).map(x => x && x.w), tv.slice(0, nc - 1).reduce((s, x) => s + x, 0), 'rộng cột');
    const vH = chiaN(H, nr, (lg.rows || []).map(x => x && x.h), th.slice(0, nr - 1).reduce((s, x) => s + x, 0), 'cao hàng');
    const xs = [0], yt = [0];
    for (let c = 1; c < nc; c++) xs[c] = xs[c - 1] + vW[c - 1] + tv[c - 1];
    for (let r = 1; r < nr; r++) yt[r] = yt[r - 1] + vH[r - 1] + th[r - 1];
    const spanW = (a, b) => (a === 0 && b === nc - 1 ? W : vW.slice(a, b + 1).reduce((s, x) => s + x, 0) + tv.slice(a, b).reduce((s, x) => s + x, 0));
    const spanH = (a, b) => (a === 0 && b === nr - 1 ? H : vH.slice(a, b + 1).reduce((s, x) => s + x, 0) + th.slice(a, b).reduce((s, x) => s + x, 0));
    const els = [];
    for (const lb in blk) { const d = blk[lb], b = Object.assign({ loai: 'F' }, (lg.blocks || {})[lb] || {}), loai = String(b.loai || 'F').toUpperCase();
      if (!['F', 'SQ', 'DQ'].includes(loai)) throw new Error('Hệ 65: loại ô "' + loai + '" chưa có quy ước (chỉ có vách fix, cửa sổ mở quay / hất, cửa đi mở quay).');
      els.push({ lb, K: loai === 'F' ? 'V' : loai === 'SQ' ? 'S' : 'D', b, RA: d.RA, RB: d.RB, CA: d.CA, CB: d.CB, X1: xs[d.CA], X2: xs[d.CB] + vW[d.CB], Y1: H - (yt[d.RB] + vH[d.RB]), Y2: H - yt[d.RA], WE: spanW(d.CA, d.CB), HE: spanH(d.RA, d.RB) }); }
    kiemTra(els, G, out);
    const hasOp = els.some(e => e.K !== 'V'), insts = [], seg = {};
    const segAdd = (k, e) => { (seg[k] = seg[k] || []).push(e); };
    const ctx0 = over => Object.assign(BASECTX(), G, over);
    // cửa (không BanLeA, không +5 – H65_ADAMAS)
    for (const el of els) { const b = el.b;
      if (el.K === 'D' && el.RB !== nr - 1) throw new Error("Khối cửa '" + el.lb + "' phải chạm nền (hàng dưới cùng của lưới).");
      const hasSide = el.CA > 0 || el.CB < nc - 1; el.hasSide = hasSide;
      if (el.K === 'S') { const NC = Number(b.nc) || 1; insts.push({ tp: 'SQ', ctx: ctx0({ W: el.WE, H: el.HE, WD: el.WE, HD: el.HE, NC, NC2: 2 * NC, NCM: NC - 1, MO: b.mo || 'RA', SH: String(b.sh) === '1' ? '1' : '0' }) }); }
      else if (el.K === 'D') { const NC = Number(b.nc) || 1; let WD = el.WE, HD = el.HE;
        if (hasSide || el.RA > 0) { const gL = el.CA > 0 ? JX[vj[el.CA - 1]].K : 0, gR = el.CB < nc - 1 ? JX[vj[el.CB]].K : 0, gT = el.RA > 0 ? JX[hj[el.RA - 1]].K : 0;
          WD = el.WE - (gL > 0 && gL === gR ? gL * 2 : gL + gR); HD = el.HE - gT; }
        insts.push({ tp: 'DQ', ctx: ctx0({ W: el.WE, H: el.HE, WD, HD, NC, NC2: 2 * NC, NCM: NC - 1, MO: b.mo || 'RA' }) }); } }
    // vách fix (TaoLuoi nhánh hệ 65)
    for (const el of els) { if (el.K !== 'V') continue;
      let vt = VT_VACH;
      if (hasOp) { vt = VT_FH; for (const op of els) if (op.K !== 'V' && el.CA <= op.CB && el.CB >= op.CA) { if (el.RB < op.RA) { vt = VT_FT; break; } if (el.RA > op.RB) { vt = VT_FD; break; } } }
      insts.push({ tp: 'VACH', ctx: ctx0({ W: el.WE, H: el.HE, VT: vt }) });
      const fts = els.some(op => op.K === 'S' && el.RB + 1 === op.RA && el.CA <= op.CB && el.CB >= op.CA);
      const cols = chiaO(el.b.cs, el.WE, "Vách '" + el.lb + "' chia cột"), ncol = cols.lot.length || 1;
      if (ncol > 1) insts.push({ tp: 'DODUNG', ctx: ctx0({ H: el.HE, VT: vt, N: ncol - 1 }) });
      const rs = String(el.b.rs || '').split('|');
      if (el.b.rs && rs.length > 1 && rs.length !== ncol) throw new Error("Vách '" + el.lb + "': chia ô đứng có " + rs.length + ' nhóm (cách |) nhưng vách có ' + ncol + ' cột.');
      for (let c = 0; c < ncol; c++) { const spec = !el.b.rs ? '' : rs.length === 1 ? rs[0] : rs[c], rws = chiaO(spec, el.HE, "Vách '" + el.lb + "' chia ô đứng"), nrw = rws.lot.length || 1;
        if (nrw > 1) insts.push({ tp: 'DONGANG', ctx: ctx0(Object.assign({ W: el.WE, VT: vt, N: nrw - 1 }, ncol > 1 ? { LC: cols.lot[c], COT: 'N' } : { COT: '1' })) });
        for (let r = 0; r < nrw; r++) insts.push({ tp: 'O', ctx: ctx0({ VT: vt, NN: ncol > 1 ? cols.lot[c] : el.WE - 52.8 * 2, ND: nrw > 1 ? rws.lot[r] + 20 * 2 : el.HE - 32.8 * 2, LOAI: fts ? 'FTS' : '' }) }); } }
    // thanh nối ADM6513 (NOI, LOAI JX – NoiKhacInst)
    const noiRect = [], themNoi = (jm, L, vt, x1, x2, y1, y2) => { const j = JX[jm]; insts.push({ tp: 'NOI', ctx: ctx0({ LOAI: 'JX', JM: jm, L1: L, VT: vt, JT: j.T, JR: String(j.R), JS: String(j.S), JB: '' }) }); noiRect.push({ x1, x2, y1, y2 }); };
    for (let j = 0; j < nc - 1; j++) { let r = 0; while (r < nr) { if (vE[j][r]) { const a = r; while (r < nr && vE[j][r]) r++; themNoi(vj[j], spanH(a, r - 1), 'khung đứng', xs[j] + vW[j], xs[j] + vW[j] + tv[j], H - (yt[r - 1] + vH[r - 1]), H - yt[a]); } else r++; } }
    for (let i = 0; i < nr - 1; i++) { let c = 0; while (c < nc) { if (hE[i][c]) { const c1 = c; c++; while (c < nc) { if (!hE[i][c]) break; if (vE[c - 1][i] && vE[c - 1][i + 1]) break; c++; }
      themNoi(hj[i], spanW(c1, c - 1), 'khung ngang', xs[c1], xs[c - 1] + vW[c - 1], H - (yt[i] + vH[i] + th[i]), H - (yt[i] + vH[i])); } else c++; } }
    // đoạn tiếp xúc thanh nối / giáp tường (SEG)
    const segNoi = (k, e) => { if (k === 'V' || k === 'S') segAdd('N40', e); else if (k === 'D') segAdd('N60', e); };
    const segVien = (k, e, canhDay) => { if (k === 'V') segAdd('TV', e); else if (k === 'S') segAdd('TS', e); else if (k === 'D' && !canhDay) segAdd('TC', e); };
    for (const el of els) { if (el.CA > 0) segNoi(el.K, el.HE); if (el.CB < nc - 1) segNoi(el.K, el.HE); if (el.RA > 0) segNoi(el.K, el.WE); if (el.RB < nr - 1) segNoi(el.K, el.WE); }
    const allTop = !els.some(e => e.RA === 0 && e.K !== 'V'), allBot = !els.some(e => e.RB === nr - 1 && e.K !== 'V');
    if (allTop) segAdd('TV', W); if (allBot) segAdd('TV', W);
    for (const el of els) { if (el.RA === 0 && !allTop) segVien(el.K, el.WE, false); if (el.RB === nr - 1 && !allBot) segVien(el.K, el.WE, true); if (el.CA === 0) segVien(el.K, el.HE, false); if (el.CB === nc - 1) segVien(el.K, el.HE, false); }
    // chạy quy tắc
    for (const it of insts) E.chayKhoi(data, [it.tp], it.ctx, out);
    const gop = (arr, kf) => { const m = new Map(); for (const l of arr) { const k = kf(l); if (m.has(k)) m.get(k).n += l.n; else m.set(k, Object.assign({}, l)); } return [...m.values()]; };
    out.nhom = gop(out.nhom, l => [l.id, l.ma, l.ten, l.gc, r1(l.len)].join('|'));
    out.kinh = gop(out.kinh, l => [l.ten, l.loai, r1(l.w), r1(l.h)].join('|'));
    chung(data, out, seg, G);
    out.luoi = { W, H, xs, vW, yt, vH, els, noi: noiRect, nc, nr };
    out.bien = Object.assign({ W, H, cot: vW, hang: vH }, { HE: '65', NEP: G.NEP, NGUONG: G.NGUONG, DAYK: G.DAYK, TTN: G.TTN });
    for (const l of out.nhom) if (!(l.len > 0)) out.canh_bao.push('Thanh ' + l.ma + ' (' + l.id + ') dài ' + (+l.len).toFixed(1) + ' mm ≤ 0 – kiểm tra kích thước.');
  }

  /* H65_KiemTra */
  function kiemTra(els, G, out) {
    let nd = 0, nS = 0; els.forEach(e => { if (e.K === 'D') nd++; if (e.K === 'S') nS++; });
    if (els.length > 1 && (nd > 1 || nS > 1 || (nS > 0 && nd > 0))) throw new Error('Hệ 65 (ADAMAS C65): ghép ô chỉ có 1 cửa đi hoặc 1 cửa sổ + vách fix (nối ADM6513); 2 cửa đi / 2 cửa sổ / cửa sổ + cửa đi trong 1 bộ chưa có quy ước – hỏi anh Hậu.');
    for (const el of els) { const b = el.b, NC = Number(b.nc) || 1;
      if (el.K === 'V' && Number(b.lv) > 0) throw new Error('Hệ 65: vách louver chưa có quy ước.');
      if (el.K === 'S') { if (NC === 3 || NC > 4) throw new Error('Hệ 65: cửa sổ mở quay chỉ có 1 / 2 / 4 cánh.');
        if (String(b.sh) === '1') { if (NC !== 1 || String(b.cs || '').trim()) throw new Error('Hệ 65: cửa sổ hất chỉ có 1 cánh.'); }
        else if (G.TTNW === '1') out.canh_bao.push('Hệ 65: chưa nhập cao tim tay nắm cửa sổ – tạm lấy giữa cánh để chia 2 đoạn thanh truyền động N801.'); }
      if (el.K === 'D') { if (NC === 3 || NC > 4) throw new Error('Hệ 65: cửa đi mở quay chỉ có 1 / 2 / 4 cánh.');
        if ((Number(b.yd) || 0) > 0 || [b.c1, b.r1, b.c2, b.r2].some(x => String(x || '').trim())) throw new Error('Hệ 65: cửa đi chưa có đố ngang / chia ô trong cánh.');
        if (G.NGCHON !== '1') throw new Error('Hệ 65: chọn NGƯỠNG cửa đi (Không ngưỡng / Có ngưỡng ADM6510).'); } }
  }

  /* vật tư chung khối CHUNG HE=65 (SinhDong của macro: {K2:mã} góc cắt 45 / 1 ke, {SUMIF:mã}, {SEG:tên:bước}, {LEN:…}, silicone kính, đệm kính) */
  function chung(data, out, seg, G) {
    const nhom = out.nhom, kinh = out.kinh, up = s => String(s || '').toUpperCase();
    const k2 = ma => { ma = up(ma); let t = 0; for (const l of nhom) { const m = up(l.ma); if (m.slice(0, ma.length) === ma || (ma[0] === 'C' && m.slice(0, 5) === 'A' + ma.slice(1, 5))) t += l.n * ((String(l.gc).includes('2 đầu') ? 2 : 0) + (String(l.gc).includes('1 đầu') ? 1 : 0)); } return t / 2; };
    const sumif = ma => nhom.filter(l => up(l.ma).startsWith(up(ma))).reduce((s, l) => s + l.n, 0);
    const segN = (k, b) => (seg[k] || []).reduce((s, e) => s + Math.ceil(e / b - 1e-9) + 1, 0);
    const segL = ks => ks.split('+').reduce((s, k) => s + (seg[k] || []).reduce((a, e) => a + e, 0), 0);
    const hasCO = v => v.split(',').some(cv => nhom.some(l => up(l.base || l.ma).slice(0, cv.length) === up(cv)));
    const tongKinh = kinh.reduce((s, l) => s + l.n, 0), coKinh = out.pcv > 0 || kinh.length > 0;
    const dkOK = dk => { for (const part of String(dk || '').split(';')) { if (!part.trim()) continue; const i = part.indexOf('='), k = up(part.slice(0, i).trim()), v = up(part.slice(i + 1).trim());
        if (k === 'CO') { if (!hasCO(v)) return false; } else if (k === 'COKINH') { if (!coKinh) return false; } else if (k === 'SEG') { if (!(v in seg)) return false; }
        else if (k === 'HE' || k === 'PK') { if (!v.split(',').includes(up(G[k]))) return false; } else return false; } return true; };
    const sil = () => (kinh.reduce((s, l) => s + (l.w + l.h) * 2 * l.n, 0) + out.pcv) / 1000 * 5 * 5 / 300;
    const fn = { L65_S3: sil, L65_S4: sil, L65_DK: () => 2 * tongKinh }, vals = {};
    for (const r of data.rules) {
      if (r.khoi !== 'CHUNG' || !(r.tb === 'XUONG' || r.tb === 'CT')) continue;
      if (!dkOK(r.dk)) continue;
      let q;
      try { if (fn[r.id]) q = fn[r.id]();
        else { const t = String(r.ct || '').replace(/\{K2:([A-Za-z0-9]+)\}/g, (m, ma) => k2(ma)).replace(/\{SUMIF:([A-Za-z0-9]+)\}/g, (m, ma) => sumif(ma)).replace(/\{SEG:([A-Za-z0-9]+):(\d+)\}/g, (m, k, b) => segN(k, Number(b)))
            .replace(/\{LEN:([A-Za-z0-9+]+)\}/g, (m, ks) => '(' + segL(ks) + ')').replace(/\{PCV\}/g, out.pcv).replace(/\[V:([A-Za-z0-9_]+)\]/g, (m, id) => { if (!(id in vals)) throw new Error('chưa có ' + id); return vals[id]; });
          q = E.evalExpr(t); } }
      catch (e) { out.loi.push('[' + r.id + '] ' + r.ten + ': ' + e.message); continue; }
      vals[r.id] = q;
      if (q > 0) out.vt.push({ tb: r.tb, id: r.id, ma: r.ma, ten: r.ten, qty: q, dvt: r.dvt || '', ncc: r.ncc || '', gc: r.gc || '' });
    }
  }

  const la65 = d => d && String(d.he) === '65' && ['SQ', 'DQ', 'LUOI'].includes(d.loai);
  // ---- bọc engine (bộ hệ 65; bộ khác đi đường cũ) – nạp SAU he93.js, TRƯỚC ma-mat-dung.js
  const tinhGoc = E.tinhBoCua, tongGoc = E.tongHop;
  E.tinhBoCua = function (door, data) { return la65(door) ? tinh(door, data) : tinhGoc.apply(this, arguments); };
  E.tongHop = function (project, data) {
    const ds = (project && project.doors) || [];
    if (!ds.some(la65)) return tongGoc.apply(this, arguments);
    const res = tongGoc.call(this, Object.assign({}, project, { doors: ds.filter(x => !la65(x)) }), data), map = new Map(res.cua.map(c => [c.door, c]));
    for (const d of ds.filter(la65)) {
      const r = tinh(d, data), q = Number(d.sl) || 1; map.set(d, { door: d, r });
      r.loi.forEach(m => res.loi.push((d.ky_hieu || '?') + ': ' + m)); r.canh_bao.forEach(m => res.canh_bao.push((d.ky_hieu || '?') + ': ' + m));
      for (const l of r.nhom) { const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len, gg = res.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] }; gg.n += l.n * q; gg.tu.push(d.ky_hieu); res.nhom.set(k, gg); }
      for (const l of r.kinh) { const w = Math.round(l.w), h = Math.round(l.h), k = l.loai + '|' + w + '|' + h, gg = res.kinh.get(k) || { ten: l.loai || l.ten, w, h, n: 0, tu: [] }; gg.n += l.n * q; gg.tu.push(d.ky_hieu); res.kinh.set(k, gg); }
      for (const l of r.vt) { const k = l.tb + '|' + l.ma + '|' + l.dvt, gg = res.vt.get(k) || { tb: l.tb, ma: l.ma, ten: l.ten, dvt: l.dvt, ncc: l.ncc, qty: 0 }; gg.qty += l.qty * q; res.vt.set(k, gg); }
    }
    res.cua = ds.map(d => map.get(d)).filter(Boolean);
    return res;
  };
  root.ADPHe65 = { tinh, glob, dayKinh, nep65, JX, la65 };
})(typeof window !== 'undefined' ? window : globalThis);
