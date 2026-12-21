/* ADP Bóc Tách PM - lưới nhiều ô (port BuildLuoi của macro gốc modBocTachTuDong.REV15, hệ 55).
 * Lưới: các cột / hàng, ô cùng ký hiệu liền nhau = 1 khối hình chữ nhật. Khối: F (vách fix), SQ (cửa sổ quay/hất), DQ (cửa đi quay).
 * Thanh nối giữa các cột (jc) và dưới mỗi hàng (jr): C3740B, C3740, C3310, C3300.
 * Chưa hỗ trợ (báo lỗi rõ, không tự đoán): ô tường '#', bản lề sàn, vòm, cửa sổ hất nhiều cánh, louver trong vách fix, thanh nối khác.
 */
(function (root) {
  'use strict';
  const JDAY = { C3740: 44.5, C3740B: 44.5, C3310: 30, C3300: 2 };
  const JKHE = c => (c === 'C3300' ? 0 : 5);
  const VT_VACH = 'vách', VT_FT = 'vách fix trên', VT_FD = 'vách fix dưới', VT_FH = 'vách fix hông';
  const num = v => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
  const r1 = x => Math.round(x * 1000) / 1000;

  function jday(m) { if (!(m in JDAY)) throw new Error("Thanh nối '" + m + "' chưa hỗ trợ (hỗ trợ: " + Object.keys(JDAY).join(', ') + ')'); return JDAY[m]; }

  // chia 1 chiều thành n đoạn; sizes[i] rỗng = tự tính chia đều phần còn lại
  function chiaN(tong, n, sizes, jsum, ten) {
    const v = new Array(n).fill(0);
    if (n === 1) {
      const s = num(sizes[0]);
      if (s != null && Math.abs(s - tong) > 0.01) throw new Error('Lưới 1 ' + ten + ': kích thước nhập (' + s + ') khác tổng (' + tong + ')');
      return [tong];
    }
    let known = 0, unk = 0;
    for (let i = 0; i < n; i++) { const s = num(sizes[i]); if (s != null) { if (!(s > 0)) throw new Error('Kích thước ' + ten + ' ' + (i + 1) + ' phải > 0'); v[i] = s; known += s; } else unk++; }
    if (unk === 0) {
      if (Math.abs(known + jsum - tong) > 0.01) throw new Error('Tổng ' + ten + ' + thanh nối (' + r1(known + jsum) + ') khác ' + tong + ': để trống 1 ô cho máy tự tính');
      return v;
    }
    const av = (tong - known - jsum) / unk;
    if (!(av > 0)) throw new Error(ten + ' tự tính <= 0, kiểm tra số nhập (còn ' + r1(tong - known - jsum) + ' cho ' + unk + ' ô)');
    return v.map((x, i) => (num(sizes[i]) == null ? av : x));
  }

  // chia ô trong vách fix theo tim đố: "a;b;c" hoặc "=n"; trả { tim:[], lot:[] }
  function chiaO(spec, tong, ten) {
    spec = String(spec || '').replace(/\s+/g, '').replace(/;+$/, '');
    if (!spec) return { lot: [] };
    let tv = [];
    if (spec[0] === '=') {
      const n = Math.floor(Number(spec.slice(1)));
      if (!(n >= 1)) throw new Error(ten + ': chia đều phải ghi =số ô, ví dụ =3');
      if (n === 1) return { lot: [] };
      tv = new Array(n).fill(tong / n);
    } else {
      let rest = tong;
      for (const p of spec.split(';')) {
        if (!/^\d+([.,]\d+)?$/.test(p)) throw new Error(ten + ": không hiểu '" + p + "' (nhập kích thước theo tim đố cách nhau dấu ; hoặc =số ô)");
        const v = parseFloat(p.replace(',', '.')); tv.push(v); rest -= v;
      }
      tv.push(rest);
    }
    const n = tv.length, lot = tv.map((t, k) => t - ((k === 0 ? 50 : 34) + (k === n - 1 ? 50 : 34)));
    lot.forEach((x, k) => { if (!(x > 0)) throw new Error(ten + ': ô ' + (k + 1) + ' lọt lòng <= 0 (kiểm tra tim đố)'); });
    return { lot };
  }

  const BASECTX = () => ({ N: 1, W: 0, H: 0, WD: 0, HD: 0, NC: 1, NC2: 2, NCM: 0, VT: '', LOAI: '', MO: 'RA', BL: 'A', SH: '0', KB: '1', CI: '0', DN: '0', TR: '1', COT: '1', LC: 0, NN: 0, ND: 0, L1: 0, L2: 0, JM: '', DH: '', PA: '0', LV: '0', BU: 0, LT: 0, LA: 0, YD: 0, VD: '' });

  function tinh(door, data) {
    const E = root.ADPEngine;
    const out = { nhom: [], kinh: [], vt: [], loi: [], canh_bao: [], bien: {}, o_con: [], pcv: 0, luoi: null };
    try { tinhLuoi(door, data, E, out); } catch (e) { out.loi.push(e.message); }
    return out;
  }

  function tinhLuoi(door, data, E, out) {
    const g = door.luoi;
    if (!g || !g.cells || !g.cells.length) throw new Error('Lưới chưa có ô nào.');
    const W = Number(door.w), H = Number(door.h);
    if (!(W > 0 && H > 0)) throw new Error('Nhập rộng W và cao H > 0.');
    if (door.kinh === '' || door.kinh == null) throw new Error('Chọn loại kính.');
    const nr = g.cells.length, nc = g.cells[0].length;
    const lab = g.cells.map(r => r.map(c => String(c || '').trim().toUpperCase()));
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      if (lab[r][c] === '') throw new Error('Lưới: ô hàng ' + (r + 1) + ' cột ' + (c + 1) + ' trống (mọi ô phải có ký hiệu).');
      if (lab[r][c] === '#') throw new Error("Ô tường '#' chưa hỗ trợ.");
    }
    // khối
    const blk = {};
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const b = blk[lab[r][c]] || (blk[lab[r][c]] = { RA: r, RB: r, CA: c, CB: c, N: 0 });
      b.RA = Math.min(b.RA, r); b.RB = Math.max(b.RB, r); b.CA = Math.min(b.CA, c); b.CB = Math.max(b.CB, c); b.N++;
    }
    for (const k in blk) { const b = blk[k]; if (b.N !== (b.RB - b.RA + 1) * (b.CB - b.CA + 1)) throw new Error("Khối '" + k + "' không phải hình chữ nhật (các ô cùng ký hiệu phải liền nhau)."); }
    // cạnh khối
    const vE = [], hE = [], vUse = [], hUse = [];
    for (let j = 0; j < nc - 1; j++) { vE[j] = []; for (let r = 0; r < nr; r++) { vE[j][r] = lab[r][j] !== lab[r][j + 1]; if (vE[j][r]) vUse[j] = true; } }
    for (let i = 0; i < nr - 1; i++) { hE[i] = []; for (let c = 0; c < nc; c++) { hE[i][c] = lab[i][c] !== lab[i + 1][c]; if (hE[i][c]) hUse[i] = true; } }
    const vj = [], tv = new Array(nc).fill(0), hj = [], th = new Array(nr).fill(0);
    for (let j = 0; j < nc - 1; j++) if (vUse[j]) { vj[j] = String((g.jc || [])[j] || 'C3740B').toUpperCase(); tv[j] = jday(vj[j]); }
    for (let i = 0; i < nr - 1; i++) if (hUse[i]) { hj[i] = String((g.jr || [])[i] || 'C3740B').toUpperCase(); th[i] = jday(hj[i]); }
    // kích thước
    const vW = chiaN(W, nc, (g.cols || []).map(x => x && x.w), tv.slice(0, nc - 1).reduce((s, x) => s + x, 0), 'rộng cột');
    const vH = chiaN(H, nr, (g.rows || []).map(x => x && x.h), th.slice(0, nr - 1).reduce((s, x) => s + x, 0), 'cao hàng');
    const xs = [0], yt = [0];
    for (let c = 1; c < nc; c++) xs[c] = xs[c - 1] + vW[c - 1] + tv[c - 1];
    for (let r = 1; r < nr; r++) yt[r] = yt[r - 1] + vH[r - 1] + th[r - 1];
    const spanW = (a, b) => (a === 0 && b === nc - 1 ? W : vW.slice(a, b + 1).reduce((s, x) => s + x, 0) + tv.slice(a, b).reduce((s, x) => s + x, 0));
    const spanH = (a, b) => (a === 0 && b === nr - 1 ? H : vH.slice(a, b + 1).reduce((s, x) => s + x, 0) + th.slice(a, b).reduce((s, x) => s + x, 0));

    // khối -> phần tử
    const els = [];
    for (const lb in blk) {
      const d = blk[lb], b = Object.assign({ loai: 'F' }, (g.blocks || {})[lb] || {});
      const loai = String(b.loai || 'F').toUpperCase();
      if (!['F', 'SQ', 'DQ'].includes(loai)) throw new Error("Khối '" + lb + "': loại '" + loai + "' chưa hỗ trợ (F, SQ, DQ).");
      els.push({ lb, K: loai === 'F' ? 'V' : loai === 'SQ' ? 'S' : 'D', b, RA: d.RA, RB: d.RB, CA: d.CA, CB: d.CB,
        X1: xs[d.CA], X2: xs[d.CB] + vW[d.CB], Y1: H - (yt[d.RB] + vH[d.RB]), Y2: H - yt[d.RA], WE: spanW(d.CA, d.CB), HE: spanH(d.RA, d.RB) });
    }
    const hasOp = els.some(e => e.K !== 'V');
    const insts = [], seg = {}, gl = { DUNG3740: '0' };
    const segAdd = (k, e) => { (seg[k] = seg[k] || []).push(e); };
    const addInst = (tp, over) => { insts.push({ tp, ctx: Object.assign(BASECTX(), { KINH: door.kinh, DODAY: door.doday, PK: door.pk || 'KINLONG', HE: door.he || '55' }, over) }); return insts[insts.length - 1]; };
    const pseudo = b => ({ kinh: door.kinh, doday: door.doday, pk: door.pk, sh: b.sh || '0', mo: b.mo || 'RA', hang_nhom: door.hang_nhom });

    // cửa
    for (const el of els) {
      const b = el.b;
      if ((el.K === 'D') && el.RB !== nr - 1) throw new Error("Khối cửa '" + el.lb + "' phải chạm nền (hàng dưới cùng của lưới).");
      const hasSide = el.CA > 0 || el.CB < nc - 1;
      el.hasSide = hasSide;
      if (el.K === 'S') {
        const NC = Number(b.nc) || 1;
        if (!E.LOAI.SQ.nc.includes(NC)) throw new Error("Khối '" + el.lb + "': số cánh " + NC + ' chưa hỗ trợ.');
        const ctx = Object.assign(BASECTX(), { KINH: door.kinh, DODAY: door.doday, PK: door.pk || 'KINLONG', HE: door.he || '55', W: el.WE, H: el.HE, WD: el.WE, HD: el.HE, NC, NC2: 2 * NC, NCM: NC - 1, MO: b.mo || 'RA', SH: b.sh === '1' ? '1' : '0' });
        Object.assign(ctx, E.banLeA(pseudo(b), ctx, el.HE - 50, (el.WE - 40 - 5 * (NC + 1)) / NC, NC, out.canh_bao));
        insts.push({ tp: 'SQ', ctx, lb: el.lb });
      } else if (el.K === 'D') {
        const NC = Number(b.nc) || 1;
        if (!E.LOAI.DQ.nc.includes(NC)) throw new Error("Khối '" + el.lb + "': số cánh " + NC + ' chưa hỗ trợ.');
        let WD, HD, gL = 0, gR = 0, gT = 0;
        if (!hasSide && el.RA === 0) { WD = el.WE; HD = el.HE; }
        else {
          const h5 = el.HE + (hasSide ? 5 : 0);
          if (el.CA > 0) gL = JKHE(vj[el.CA - 1]);
          if (el.CB < nc - 1) gR = JKHE(vj[el.CB]);
          if (el.RA > 0) gT = JKHE(hj[el.RA - 1]);
          WD = el.WE - (gL > 0 && gL === gR ? gL * 2 : gL + gR);
          HD = h5 - gT; el.HE = h5;
        }
        const ctx = Object.assign(BASECTX(), { KINH: door.kinh, DODAY: door.doday, PK: door.pk || 'KINLONG', HE: door.he || '55', W: el.WE, H: el.HE, WD, HD, NC, NC2: 2 * NC, NCM: NC - 1, MO: b.mo || 'RA' });
        let con = null;
        const dq = Object.assign({}, b, { hang_nhom: door.hang_nhom, yd: Number(b.yd) || 0 });
        con = E.canhChia(dq, ctx, out);
        insts.push({ tp: 'DQ', ctx, con, dq, lb: el.lb });
      }
    }
    // vách fix
    for (const el of els) {
      if (el.K !== 'V') continue;
      let vt = VT_VACH;
      if (hasOp) {
        vt = VT_FH;
        for (const op of els) if (op.K !== 'V' && el.CA <= op.CB && el.CB >= op.CA) {
          if (el.RB < op.RA) { vt = VT_FT; break; }
          if (el.RA > op.RB) { vt = VT_FD; break; }
        }
      }
      if (Number(el.b.lv) > 0) throw new Error("Khối '" + el.lb + "': louver trong vách fix chưa hỗ trợ.");
      addInst('VACH', { W: el.WE, H: el.HE, VT: vt });
      const fts = els.some(op => op.K === 'S' && el.RB + 1 === op.RA && el.CA <= op.CB && el.CB >= op.CA);
      const cols = chiaO(el.b.cs, el.WE, "Vách '" + el.lb + "' chia cột");
      const ncol = cols.lot.length || 1;
      if (ncol > 1) addInst('DODUNG', { H: el.HE, VT: vt, N: ncol - 1 });
      const rs = String(el.b.rs || '').split('|');
      if (el.b.rs && rs.length > 1 && rs.length !== ncol) throw new Error("Vách '" + el.lb + "': chia ô đứng có " + rs.length + ' nhóm (cách |) nhưng vách có ' + ncol + ' cột.');
      for (let c = 0; c < ncol; c++) {
        const spec = !el.b.rs ? '' : rs.length === 1 ? rs[0] : rs[c];
        const rws = chiaO(spec, el.HE, "Vách '" + el.lb + "' chia ô đứng"), nrw = rws.lot.length || 1;
        if (nrw > 1) addInst('DONGANG', Object.assign({ W: el.WE, VT: vt, N: nrw - 1 }, ncol > 1 ? { LC: cols.lot[c], COT: 'N' } : { COT: '1' }));
        for (let r = 0; r < nrw; r++) {
          const NN = ncol > 1 ? cols.lot[c] : el.WE - 100, ND = nrw > 1 ? rws.lot[r] + 38 : el.HE - 62;
          addInst('O', { VT: vt, NN, ND, LOAI: fts ? 'FTS' : '' });
        }
      }
    }
    // thanh nối: dọc chạy suốt theo hàng, ngang theo cột, cắt tại điểm dọc đi qua
    const noiRect = [];
    const themNoi = (jm, L, vt, dung, x1, x2, y1, y2) => {
      addInst('NOI', { LOAI: 'J', JM: jm, L1: L, VT: vt });
      if (dung && jm.slice(0, 5) === 'C3740') gl.DUNG3740 = '1';
      noiRect.push({ x1, x2, y1, y2 });
    };
    for (let j = 0; j < nc - 1; j++) {
      let r = 0;
      while (r < nr) {
        if (vE[j][r]) {
          const a = r; while (r < nr && vE[j][r]) r++;
          themNoi(vj[j], spanH(a, r - 1), 'khung đứng', true, xs[j] + vW[j], xs[j] + vW[j] + tv[j], H - (yt[r - 1] + vH[r - 1]), H - yt[a]);
        } else r++;
      }
    }
    for (let i = 0; i < nr - 1; i++) {
      let c = 0;
      while (c < nc) {
        if (hE[i][c]) {
          const c1 = c; c++;
          while (c < nc) { if (!hE[i][c]) break; if (vE[c - 1][i] && vE[c - 1][i + 1]) break; c++; }
          themNoi(hj[i], spanW(c1, c - 1), 'khung ngang', false, xs[c1], xs[c - 1] + vW[c - 1], H - (yt[i] + vH[i] + th[i]), H - (yt[i] + vH[i]));
        } else c++;
      }
    }
    // đoạn tiếp xúc thanh nối / khung giáp tường (SEG)
    const segNoi = (k, e) => { if (k === 'V' || k === 'S') segAdd('N40', e); else if (k === 'D') segAdd('N60', e); };
    const segVien = (k, e, canhDay) => { if (k === 'V') segAdd('TV', e); else if (k === 'S') segAdd('TS', e); else if (k === 'D' && !canhDay) segAdd('TC', e); };
    for (const el of els) {
      if (el.CA > 0) segNoi(el.K, el.HE);
      if (el.CB < nc - 1) segNoi(el.K, el.HE);
      if (el.RA > 0) segNoi(el.K, el.WE);
      if (el.RB < nr - 1) segNoi(el.K, el.WE);
    }
    const allTop = !els.some(e => e.RA === 0 && e.K !== 'V'), allBot = !els.some(e => e.RB === nr - 1 && e.K !== 'V');
    if (allTop) segAdd('TV', W);
    if (allBot) segAdd('TV', W);
    for (const el of els) {
      if (el.RA === 0 && !allTop) segVien(el.K, el.WE, false);
      if (el.RB === nr - 1 && !allBot) segVien(el.K, el.WE, true);
      if (el.CA === 0) segVien(el.K, el.HE, false);
      if (el.CB === nc - 1) segVien(el.K, el.HE, false);
    }

    // chạy quy tắc theo từng khối
    out.pcv = 0;
    for (const it of insts) {
      E.chayKhoi(data, [it.tp], it.ctx, out);
      if (it.con) E.chayConO(data, it.con, it.ctx, door, out);
    }
    // gộp dòng nhôm / kính giống nhau (như macro: nhôm cùng id+mã+tên+ghi chú+dài; kính cùng tên+kích thước)
    const gop = (arr, kf) => { const m = new Map(); for (const l of arr) { const k = kf(l); if (m.has(k)) m.get(k).n += l.n; else m.set(k, Object.assign({}, l)); } return [...m.values()]; };
    out.nhom = gop(out.nhom, l => [l.id, l.ma, l.ten, l.gc, r1(l.len)].join('|'));
    out.kinh = gop(out.kinh, l => [l.ten, l.loai, r1(l.w), r1(l.h)].join('|'));
    out.__pk = String(door.pk || 'KINLONG').toUpperCase(); out.__doday = String(door.doday); out.__hang = String(door.hang_nhom || '').toUpperCase();
    chung(data, out, seg, gl, E);
    out.luoi = { W, H, xs, vW, yt, vH, els, noi: noiRect, nc, nr };
    out.bien = { W, H, cot: vW, hang: vH };
    for (const l of out.nhom) if (l.len <= 0) out.canh_bao.push('Thanh ' + l.ma + ' (' + l.id + ') dài ' + l.len.toFixed(1) + ' mm <= 0 - kiểm tra kích thước nhập.');
  }

  // ---------- quy tắc CHUNG (phụ kiện / vật tư tổng hợp theo cả bộ) ----------
  function chung(data, out, seg, gl, E) {
    const nhom = out.nhom, kinh = out.kinh;
    const pre = (s, n) => String(s || '').toUpperCase().slice(0, n);
    const k2 = ma => {
      let t = 0;
      for (const l of nhom) {
        const m5 = pre(l.base, 5);
        if (m5 === ma.toUpperCase() || (ma[0] === 'C' && m5 === 'A' + ma.slice(1).toUpperCase())) t += l.n * ((String(l.gc).includes('2 đầu') ? 2 : 0) * 1 + (String(l.gc).includes('1 đầu') ? 1 : 0)) / 2 * 1;
      }
      return t;
    };
    const sumif = ma => nhom.filter(l => String(l.ma).toUpperCase().startsWith(ma.toUpperCase())).reduce((s, l) => s + l.n, 0);
    const segN = (k, b) => (seg[k] || []).reduce((s, e) => s + Math.ceil(e / b - 1e-9) + 1, 0);
    const segL = ks => ks.split('+').reduce((s, k) => s + (seg[k] || []).reduce((a, e) => a + e, 0), 0);
    const hasCO = v => v.split(',').some(cv => nhom.some(l => pre(l.base, cv.length) === cv.toUpperCase()));
    const coKinh = out.pcv > 0 || kinh.length > 0;
    const G = { HE: door_he(out), HANG: '', PK: '', DODAY: '', DUNG3740: gl.DUNG3740 };
    const dkOK = (dk, ctxG) => {
      for (const part of String(dk || '').split(';')) {
        if (!part.trim()) continue;
        const i = part.indexOf('='), k = part.slice(0, i).trim().toUpperCase(), v = part.slice(i + 1).trim().toUpperCase();
        if (k === 'CO') { if (!hasCO(v)) return false; }
        else if (k === 'COKINH') { if (!coKinh) return false; }
        else if (k === 'SEG') { if (!(v in seg)) return false; }
        else if (k === 'HE') { if (!v.split(',').includes(ctxG.HE)) return false; }
        else if (k === 'DUNG3740') { if (!v.split(',').includes(ctxG.DUNG3740)) return false; }
        else if (k === 'HANG' || k === 'PK' || k === 'DODAY') { if (!v.split(',').includes(String(ctxG[k]).toUpperCase())) return false; }
        else return false;
      }
      return true;
    };
    const vals = {};
    const tongKinh = kinh.reduce((s, l) => s + l.n, 0);
    const fn = {
      X_LV2: () => nhom.filter(l => pre(l.ma, 5) === 'E1283').reduce((s, l) => s + (Math.ceil(l.len / 600 - 1e-9) + 1) * l.n, 0),
      X_LV3: () => nhom.filter(l => pre(l.ma, 5) === 'E1283').reduce((s, l) => s + l.len * l.n, 0) / 1000 * 5 * 5 / 300,
      C_S3: () => (kinh.reduce((s, l) => s + (l.w + l.h) * 2 * l.n, 0) + out.pcv) / 1000 * 5 * 5 / 300,
      C_DK: () => 2 * tongKinh,
      C_B1: () => 2 * nhom.filter(l => (pre(l.ma, 5) === 'C3740' || String(l.gc).includes('có bát V')) && String(l.ten).includes('đứng')).reduce((s, l) => s + l.n, 0),
    };
    fn.C_S4 = fn.C_S3;
    const ctxG = Object.assign({}, G, { HE: '55', HANG: out.__hang || '', PK: out.__pk || '', DODAY: out.__doday || '' });
    for (const r of data.rules) {
      if (r.khoi !== 'CHUNG' || !(r.tb === 'XUONG' || r.tb === 'CT' || r.tb === 'KINH' || r.tb === 'NHOM')) continue;
      if (r.tb === 'KINH' || r.tb === 'NHOM') continue;
      if (!dkOK(r.dk, ctxG)) continue;
      let q;
      try {
        if (fn[r.id]) q = fn[r.id]();
        else {
          let t = String(r.ct || '');
          t = t.replace(/\{K2:([A-Za-z0-9]+)\}/g, (m, ma) => k2(ma))
            .replace(/\{SUMIF:([A-Za-z0-9]+)\}/g, (m, ma) => sumif(ma))
            .replace(/\{SEG:([A-Za-z0-9]+):(\d+)\}/g, (m, k, b) => segN(k, Number(b)))
            .replace(/\{LEN:([A-Za-z0-9+]+)\}/g, (m, ks) => '(' + segL(ks) + ')')
            .replace(/\{PCV\}/g, out.pcv)
            .replace(/\[V:([A-Za-z0-9_]+)\]/g, (m, id) => { if (!(id in vals)) throw new Error('chưa có ' + id); return vals[id]; });
          q = E.evalExpr(t);
        }
      } catch (e) { out.loi.push('[' + r.id + '] ' + r.ten + ': ' + e.message); continue; }
      vals[r.id] = q;
      if (q > 0) out.vt.push({ tb: r.tb, id: r.id, ma: r.ma, ten: r.ten, qty: q, dvt: r.dvt || '', ncc: r.ncc || '', gc: r.gc || '' });
    }
  }
  function door_he() { return '55'; }

  root.ADPLuoi = { tinh, chiaN, chiaO, JDAY };
})(typeof window !== 'undefined' ? window : globalThis);
