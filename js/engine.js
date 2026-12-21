/* ADP Bóc Tách PM - lõi tính (engine). Không phụ thuộc giao diện; chạy được trong trình duyệt.
 * Đọc bảng QUY TẮC của file chốt BOCTACH-BAOGIA.TEMPLATE.CHOT.xlsm (window.ADP_DATA) và sinh BOM.
 * Quy ước công thức: xem docs/NGUYEN_TAC.md. KHÔNG tự bịa số liệu: quy tắc chưa tính được -> báo trong `loi`.
 */
(function (root) {
  'use strict';

  // ---------- tiện ích ----------
  const FN = {
    ROUNDUP: (x, n) => { n = n || 0; const f = Math.pow(10, n); return (x < 0 ? -1 : 1) * Math.ceil(Math.abs(x) * f - 1e-9) / f; },
    ROUNDDOWN: (x, n) => { n = n || 0; const f = Math.pow(10, n); return (x < 0 ? -1 : 1) * Math.floor(Math.abs(x) * f + 1e-9) / f; },
    ROUND: (x, n) => { n = n || 0; const f = Math.pow(10, n); return Math.round(x * f) / f; },
    INT: Math.floor, MAX: Math.max, MIN: Math.min, ABS: Math.abs,
    SUM: (...a) => a.reduce((s, v) => s + v, 0),
    IF: (c, a, b) => (c ? a : b),
  };
  const FN_NAMES = Object.keys(FN);
  const FN_VALS = FN_NAMES.map(k => FN[k]);

  function chuan(ma) { return String(ma || '').replace(/\s+/g, '').replace(/_/g, '-').toLowerCase(); }

  function evalExpr(s) {
    s = String(s).trim().replace(/^=/, '');
    if (s === '') return 0;
    const ids = s.match(/[A-Za-z_][A-Za-z_0-9]*/g) || [];
    for (const id of ids) if (!FN_NAMES.includes(id)) throw new Error('Hàm/biến chưa hỗ trợ: ' + id);
    if (!/^[0-9A-Za-z_+\-*\/().,<>\s]*$/.test(s)) throw new Error('Ký tự lạ trong công thức: ' + s);
    const v = new Function(...FN_NAMES, '"use strict"; return (' + s + ');')(...FN_VALS);
    if (typeof v !== 'number' || !isFinite(v)) throw new Error('Kết quả không phải số: ' + s);
    return v;
  }

  // ---------- bảng chọn bản lề chữ A (Kinlong HC400A, Hậu chốt 30/11/2026, catalogue 2021 tr.444) ----------
  const HC400A = [
    { co: 10, hmax: 1400, wmax: 400, tai: 25 }, { co: 12, hmax: 1500, wmax: 500, tai: 30 },
    { co: 14, hmax: 1600, wmax: 600, tai: 33 }, { co: 16, hmax: 1700, wmax: 700, tai: 38 },
  ];
  const KG_C3202 = { '1.2': 0.962, '1.4': 1.089, '1.6': 1.152, '1.8': 1.152, '2': 1.152 };

  function doDayKinh(ten) {
    const m = String(ten || '').match(/(\d+(?:[.,]\d+)?)\s*mm/i);
    return m ? parseFloat(m[1].replace(',', '.')) : null;
  }

  function banLeA(door, canh, canhCao, canhRong, nc, warns) {
    const mm = doDayKinh(door.kinh);
    if (mm == null) warns.push('Không đọc được độ dày kính từ "' + door.kinh + '" - tạm lấy 10mm để chọn bản lề.');
    const t = mm == null ? 10 : mm;
    const kinhKg = 2.5 * t * Math.max(0, canhRong - 122) * Math.max(0, canhCao - 122) / 1e6;
    const kg = KG_C3202[String(door.doday)] || 1.089;
    const nhomKg = 2 * (canhRong + canhCao) / 1000 * kg;
    const nepKg = (2 * (canhRong - 152) + 2 * (canhCao - 114)) / 1000 * 0.271;
    const tai = (kinhKg + nhomKg + nepKg) * 1.4;
    const hat = door.sh === '1';
    const wRef = hat ? canhCao : canhRong, hRef = hat ? canhRong : canhCao;
    let pick = HC400A.find(r => hRef <= r.hmax && wRef <= r.wmax && tai <= r.tai);
    if (!pick) { pick = HC400A[HC400A.length - 1]; warns.push('Cánh vượt catalogue HC400A (' + Math.round(canhRong) + '×' + Math.round(canhCao) + ', tải ' + tai.toFixed(1) + ' kg): lấy cỡ 16" - VUOT catalogue.'); }
    if (door.pk !== 'KINLONG') warns.push('Bản lề chữ A hãng ' + door.pk + ' tạm chọn theo bảng HC400A - CHỜ XÁC NHẬN bảng riêng của hãng.');
    return { BLA: pick.co, CSS: pick.co, BLC: Math.round(canhRong) + 'x' + Math.round(canhCao), BLT: tai.toFixed(1) };
  }

  // ---------- khối quy tắc theo loại cửa ----------
  const LOAI = {
    SL5: { ten: 'Cửa sổ lùa hệ 55 (2 cánh)', khoi: ['SL5'], nc: [2], ban_ve: 'luaw' },
    SQ: { ten: 'Cửa sổ mở quay / hất hệ 55', khoi: ['SQ'], nc: [1, 2, 3, 4], ban_ve: 'quay' },
    DQ: { ten: 'Cửa đi mở quay hệ 55', khoi: ['DQ'], nc: [1, 2, 4], ban_ve: 'quay' },
    LUOI: { ten: 'Lưới nhiều ô (ghép cửa / vách fix)', khoi: [], nc: [1] },
  };

  // Giống MapCode của macro gốc: mã kết thúc "*" = mã cố định (bỏ dấu *); mã có trong MA DO DAY đổi theo độ dày;
  // độ dày không có mã -> giữ mã gốc kèm cảnh báo (tạm ghi mã gốc).
  function maTheoDoDay(data, base, doday, warns) {
    if (base.slice(-1) === '*') return base.slice(0, -1);
    const key = Object.keys(data.madoday).find(k => k.toUpperCase() === base.toUpperCase());
    if (!key) return base;
    const row = data.madoday[key], m = row[String(doday)] || row[String(Number(doday))];
    if (m) return m;
    if (warns && !warns.includes('THIEU MA ' + base + ' do day ' + doday)) warns.push('THIEU MA ' + base + ' do day ' + doday + ' (tạm ghi mã gốc)');
    return base;
  }

  function matchDK(dk, ctx) {
    dk = String(dk || '').trim();
    if (!dk) return true;
    for (const part of dk.split(';')) {
      if (!part.trim()) continue;
      const i = part.indexOf('=');
      if (i < 0) return false;
      const k = part.slice(0, i).trim().toUpperCase();
      const want = part.slice(i + 1).split(',').map(x => x.trim().toUpperCase());
      if (!(k in ctx)) return false;
      if (!want.includes(String(ctx[k]).toUpperCase())) return false;
    }
    return true;
  }

  function subVars(s, ctx) {
    return String(s || '').replace(/\{([A-Za-z0-9_]+)\}/g, (m, k) => (k in ctx ? String(ctx[k]) : m));
  }

  function subRefs(s, vals, ctx) {
    return s.replace(/\[([RNV]):([A-Za-z0-9_]+)\]/g, (m, t, id) => {
      const v = vals[id];
      if (!v) { const e = new Error('Chưa có giá trị quy tắc ' + id + ' (điều kiện không khớp?)'); e.thieuRef = true; throw e; }
      return String(t === 'R' ? v.r : t === 'N' ? v.n : v.v);
    });
  }

  function tinh(s, vals, ctx) {
    const t = subRefs(subVars(s, ctx), vals, ctx);
    if (/\{[^}]*\}/.test(t)) throw new Error('Biến chưa hỗ trợ: ' + (t.match(/\{[^}]*\}/) || [''])[0]);
    return evalExpr(t);
  }

  // ---------- chạy một khối quy tắc cho một ngữ cảnh (inst) ----------
  function chayKhoi(data, khoi, ctx, out) {
    const vals = {}, lines = [], order = new Map();
    const lamMot = r => {
      if (r.tb === 'NHOM') {
        const len = tinh(r.ct, vals, ctx), n = tinh(r.sl || '1', vals, ctx), base = subVars(r.ma, ctx);
        return { v: { r: len, n, v: n }, l: { tb: 'NHOM', id: r.id, ma: maTheoDoDay(data, base, ctx.DODAY, out.canh_bao), base, ten: subVars(r.ten, ctx), len, n, gc: subVars(r.gc, ctx) } };
      }
      if (r.tb === 'KINH') {
        const parts = String(r.ct).split('||');
        const w = tinh(parts[0], vals, ctx), h = parts.length > 1 ? tinh(parts[1], vals, ctx) : 0, n = tinh(r.sl || '1', vals, ctx);
        return { v: { r: w, n, v: n, h }, l: { tb: 'KINH', id: r.id, ten: subVars(r.ten, ctx), loai: ctx.VD || ctx.KINH, w, h, n, gc: subVars(r.gc, ctx) } };
      }
      const q = tinh(r.ct, vals, ctx);
      return { v: { r: q, n: q, v: q }, l: { tb: r.tb, id: r.id, ma: subVars(r.ma, ctx), ten: subVars(r.ten, ctx), qty: q, dvt: r.dvt || '', ncc: r.ncc || '', gc: subVars(r.gc, ctx) } };
    };
    // Quy tắc có thể tham chiếu [R:]/[N:]/[V:] tới dòng ở dưới: lặp nhiều lượt tới khi hết tiến triển.
    let cho = data.rules.filter(r => khoi.includes(r.khoi) && matchDK(r.dk, ctx));
    const errs = new Map();
    for (let lan = 0; lan < 12 && cho.length; lan++) {
      const con = [];
      for (const r of cho) {
        try { const o = lamMot(r); vals[r.id] = o.v; order.set(o.l, r); lines.push(o.l); errs.delete(r); }
        catch (e) { if (e.thieuRef) con.push(r); errs.set(r, e); }
      }
      if (con.length === cho.length) break;
      cho = con;
    }
    for (const [r, e] of errs) if (cho.includes(r) || !e.thieuRef) out.loi.push('[' + r.id + '] ' + r.ten + ': ' + e.message);
    lines.sort((a, b) => data.rules.indexOf(order.get(a)) - data.rules.indexOf(order.get(b)));
    for (const l of lines) { if (l.tb === 'NHOM') out.nhom.push(l); else if (l.tb === 'KINH') out.kinh.push(l); else out.vt.push(l); }
  }

  // ---------- chia ô trong cánh cửa đi (port CanhTim / CanhO / CanhChia / BCN_DoCua của macro gốc, Hậu chốt 30/11/2026) ----------
  // Vị trí tim đố: "a;b" (cộng dồn từ gốc, ô cuối tự tính) hoặc "=n" (chia đều n ô). Trả mảng vị trí tuyệt đối.
  function chiaTim(spec, go, sp, ten) {
    spec = String(spec || '').trim();
    const out = [];
    if (!spec) return out;
    if (spec[0] === '=') {
      const n = Math.floor(Number(spec.slice(1)));
      if (!(n >= 1 && n <= 20)) throw new Error(ten + ": '" + spec + "' (=n chia đều, n từ 1 đến 20)");
      for (let k = 1; k < n; k++) out.push(go + sp * k / n);
      return out;
    }
    let s = 0;
    for (const p of spec.split(';')) {
      const t = p.trim(); if (!t) continue;
      if (!/^\d+([.,]\d+)?$/.test(t)) throw new Error(ten + ": '" + t + "' không phải số (nhập kích thước theo tim đố cách nhau dấu ; hoặc =n)");
      const v = parseFloat(t.replace(',', '.'));
      if (v <= 0) throw new Error(ten + ': kích thước chia phải > 0');
      s += v; out.push(go + s);
    }
    if (s >= sp - 0.01) throw new Error(ten + ': tổng chia ' + s + ' >= ' + Math.round(sp * 10) / 10 + ' (ô cuối tự tính phải > 0)');
    return out;
  }
  const xr5 = x => Math.round(x * 2) / 2; // ROUND(x*2,0)/2
  function vdParse(vd) {
    const u = String(vd || '').trim(), i = u.indexOf('@'), nm = (i < 0 ? u : u.slice(0, i)).trim().toUpperCase(), th = i < 0 ? '' : u.slice(i + 1).trim();
    const num = /^\d+([.,]\d+)?$/.test(th) ? parseFloat(th.replace(',', '.')) : NaN;
    if (nm === 'LOUVER') return { k: 'LV', tham: isNaN(num) || num <= 0 ? 0 : num, ten: 'Louver' };
    if (nm === 'TAM') return { k: 'TAM', tham: isNaN(num) || num <= 0 ? 0 : num, ten: 'Tấm nhôm dày' };
    if (nm === 'PANO') return { k: 'PANO', tham: th.toUpperCase() === 'N' || th.toUpperCase() === 'D' ? th.toUpperCase() : '?', ten: 'Pano' };
    return { k: 'KINH', tham: 0, ten: '' };
  }
  function canhO(ctx, nc, ten, bN, tN, goN, spN, sC, sR, vd, buoc, kq) {
    const cx = chiaTim(sC, 0, ctx.__ng, ten + ' chia cột');
    const g = String(sR || '').split('|'), ngr = sR ? g.length : 0, nCol = cx.length + 1;
    if (ngr > 1 && ngr !== nCol) throw new Error(ten + ': chia ô đứng có ' + ngr + ' nhóm (cách |) nhưng có ' + nCol + ' cột');
    const ng = ctx.__ng;
    cx.forEach(() => kq.push({ tp: 'CD', DH: 'D', VT: ten, L1: (tN - bN) + 24 * 2 }));
    for (let j = 1; j <= nCol; j++) {
      const xl = j === 1 ? 87 : cx[j - 2] + 34, xrr = j === nCol ? ng - 87 : cx[j - 1] - 34, w = xrr - xl;
      if (w <= 0) throw new Error(ten + ': cột ' + j + ' lọt lòng <= 0');
      const ry = ngr > 0 ? chiaTim(g[ngr > 1 ? j - 1 : 0], goN, spN, ten + ' chia ô đứng') : [];
      ry.forEach(() => kq.push({ tp: 'CD', DH: 'N', VT: ten, L1: w + 24 * 2 }));
      for (let k = 1; k <= ry.length + 1; k++) {
        const yl = k === 1 ? bN : ry[k - 2] + 34, yt = k === ry.length + 1 ? tN : ry[k - 1] - 34, h = yt - yl;
        if (h <= 0) throw new Error(ten + ': ô con cột ' + j + ' hàng ' + k + ' lọt lòng <= 0');
        if (buoc > 0) {
          kq.push({ tp: 'CL', VT: ten, BU: buoc, L1: xr5(w + 35), L2: xr5(h + 35), LA: Math.floor(xr5(h + 35) / buoc + 1e-6) + 1, w, h });
        } else {
          const o = { tp: 'CO', VT: ten, VD: vd.k === 'KINH' ? ctx.KINH : vd.ten, W: w + 30, H: h + 30, NN: w, ND: h + 38, w, h };
          if (vd.k === 'TAM') o.VD = 'Tấm nhôm dày ' + vd.tham + ' mm';
          if (vd.k === 'PANO') { o.PA = '1'; o.VD = 'Pano'; if (vd.tham === 'N') { o.L1 = w + 30; o.LA = Math.ceil((h + 30) / 100 - 1e-6); } else { o.L1 = h + 30; o.LA = Math.ceil((w + 30) / 100 - 1e-6); } }
          kq.push(o);
        }
      }
    }
  }
  // Ràng buộc đố ngang chính theo đúng điều kiện DỰNG của macro gốc (CanhO: ô con lọt lòng > 0):
  //   ô dưới cao = (tim − 8 − 34) − 138 = tim − 180 > 0  =>  tim ≥ 181
  //   ô trên cao = (H − 49 − 87) − (tim − 8 + 34) = H − tim − 162 > 0  =>  tim ≤ H − 163
  // (BCN_DoCua của macro kiểm lỏng hơn 30 mm rồi dựng mới báo lỗi; PM kiểm đúng ngay từ đầu.)
  function khoangDoNgang(HD) { return { min: 181, max: Math.ceil(HD - 162) - 1 }; }

  function canhChia(door, ctx, out) {
    const nc = ctx.NC, WD = ctx.WD, HD = ctx.HD, yd = Number(door.yd) || 0, vd = vdParse(door.vd_loai ? (door.vd_loai === 'KINH' ? '' : door.vd_loai + '@' + (door.vd_tham || '')) : '');
    const c1 = (door.c1 || '').trim(), r1 = (door.r1 || '').trim(), c2 = (door.c2 || '').trim(), r2 = (door.r2 || '').trim();
    if (!(yd > 0) && !c1 && !r1 && !c2 && !r2) return null;
    // kiểm tra ô dưới (như BCN_DoCua)
    if (yd > 0) {
      if (vd.k === 'LV' && !(vd.tham > 0)) throw new Error('Ô dưới louver phải ghi bước lá (vd Louver@45)');
      if (vd.k === 'PANO' && vd.tham === '?') throw new Error('Ô dưới pano phải ghi hướng lá: Pano@N (lá ngang) hoặc Pano@D (lá đứng)');
      if (vd.k === 'TAM' && !(vd.tham > 0)) throw new Error('Ô dưới tấm nhôm phải ghi độ dày (vd Tam@2)');
      const kh = khoangDoNgang(HD);
      if (yd < kh.min) throw new Error('Đố ngang cánh tim ' + yd + ' quá thấp (ô dưới lọt lòng = tim − 180 phải > 0; tối thiểu ' + kh.min + ')');
      if (yd > kh.max) throw new Error('Đố ngang cánh tim ' + yd + ' quá cao so với cửa cao ' + HD + ' (tối đa ' + kh.max + ')');
    } else if (c1 || r1) throw new Error('Chia ô trên cánh cần đố ngang chính (nhập cao độ tim đố); cánh không đố nhập chia ô ở phần ô dưới / cả cánh');
    let buoc = 0;
    if (vd.k === 'LV') {
      const hang = String(door.hang_nhom || 'SHAL').toUpperCase();
      buoc = vd.tham; ctx.LV = '1'; ctx.BU = buoc; ctx.LT = hang.includes('NAM SUNG') ? 5.5 : 6.5; ctx.VD = 'Louver';
    }
    ctx.__ng = (WD - 72 - 5 * (nc + 1)) / nc;
    const hc = HD - 49, kq = [];
    ctx.CI = '1';
    if (yd > 0) {
      ctx.DN = '1'; ctx.YD = yd; ctx.VD = vd.k === 'KINH' ? ctx.KINH : (vd.k === 'LV' ? 'Louver' : vd.ten);
      const ydN = yd - 8;
      canhO(ctx, nc, 'ô trên cánh', ydN + 34, hc - 87, ydN, hc - ydN, c1, r1, { k: 'KINH' }, 0, kq);
      canhO(ctx, nc, 'ô dưới cánh', 138, ydN - 34, 0, ydN, c2, r2, vd, buoc, kq);
    } else {
      canhO(ctx, nc, 'cánh', 138, hc - 87, 0, hc, c2, r2, { k: 'KINH' }, 0, kq);
    }
    return kq;
  }

  // chạy các ô con (đố, kính, louver, pano) đã sinh từ canhChia
  function chayConO(data, con, ctx, door, out) {
    for (const c of con) {
      const cc = Object.assign({}, ctx, { N: ctx.NC, DH: '', PA: '0', VD: '', LA: 0, L1: '', L2: '' }, c);
      cc.CI = '0'; cc.DN = '0';
      chayKhoi(data, [c.tp], cc, out);
      if (c.PA === '1') out.pcv = (out.pcv || 0) + ((c.w + 30) + (c.h + 30)) * 2 * ctx.NC;
      if (c.tp !== 'CD') out.o_con.push({ tp: c.tp, vt: c.VT, w: Math.round(c.w * 10) / 10, h: Math.round(c.h * 10) / 10, vd: c.VD || (c.tp === 'CL' ? 'Louver' : door.kinh) });
    }
  }

  // ---------- tính 1 bộ cửa ----------
  function tinhBoCua(door, data) {
    if (data.__heLoi) return { nhom: [], kinh: [], vt: [], loi: [data.__heLoi], canh_bao: [], bien: {}, o_con: [] };
    if (door.loai === 'LUOI') return root.ADPLuoi.tinh(door, data);
    const loai = LOAI[door.loai];
    const out = { nhom: [], kinh: [], vt: [], loi: [], canh_bao: [], bien: {}, o_con: [] };
    if (!loai) { out.loi.push('Loại cửa chưa hỗ trợ: ' + door.loai); return out; }
    const W = Number(door.w), H = Number(door.h), NC = Number(door.nc);
    if (!(W > 0 && H > 0)) { out.loi.push('Nhập rộng W và cao H > 0.'); return out; }
    if (!loai.nc.includes(NC)) { out.loi.push('Số cánh ' + NC + ' chưa hỗ trợ cho ' + loai.ten + ' (hỗ trợ: ' + loai.nc.join(', ') + ').'); return out; }
    if (door.kinh === '' || door.kinh == null) { out.loi.push('Chọn loại kính.'); return out; }

    const ctx = {
      W, H, WD: W, HD: H, NC, NC2: 2 * NC, NCM: NC - 1, KINH: door.kinh,
      PK: door.pk || 'KINLONG', HE: door.he || '55', DODAY: door.doday,
      MO: door.mo || 'RA', SH: door.sh || '0', KB: '1', CI: '0', DN: '0', TR: '1', N: 1,
      YD: 0, VD: '', LV: '0', BU: 0, LT: 0, PA: '0', DH: '',
    };
    if (door.loai === 'SQ') {
      const cr = (W - 40 - 5 * (NC + 1)) / NC, cc = H - 20 * 2 - 5 * 2;
      Object.assign(ctx, banLeA(door, ctx, cc, cr, NC, out.canh_bao));
    }
    let con = null;
    if (door.loai === 'DQ') {
      try { con = canhChia(door, ctx, out); } catch (e) { out.loi.push(e.message); return out; }
    }
    out.bien = Object.assign({}, ctx);
    chayKhoi(data, loai.khoi, ctx, out);
    if (con) chayConO(data, con, ctx, door, out);
    // cảnh báo kích thước hợp lý
    for (const l of out.nhom) if (l.len <= 0) out.canh_bao.push('Thanh ' + l.ma + ' (' + l.id + ') dài ' + l.len.toFixed(1) + ' mm <= 0 - kiểm tra kích thước nhập.');
    for (const l of out.kinh) if (l.w <= 0 || l.h <= 0) out.canh_bao.push('Kính (' + l.id + ') kích thước <= 0 - kiểm tra kích thước nhập.');
    return out;
  }

  // ---------- gợi ý / tự điều chỉnh (chủ động) ----------
  // Trả [{muc:'loi'|'goi_y', text, fix:{trường: giá trị}}]. fix = thao tác sửa 1 chạm trên giao diện.
  function goiY(door, data) {
    const g = [];
    const W = Number(door.w), H = Number(door.h);
    if (!(W > 0 && H > 0)) return g;
    if (door.loai === 'DQ') {
      const yd = Number(door.yd) || 0, kh = khoangDoNgang(H);
      if (kh.max < kh.min && yd > 0) g.push({ muc: 'loi', text: 'Cửa cao ' + H + ' quá thấp để đặt đố ngang cánh (cần H ≥ ' + (kh.min + 133) + ').', fix: { yd: 0 } });
      else if (yd > 0 && yd < kh.min) g.push({ muc: 'goi_y', text: 'Đố ngang tim ' + yd + ' quá thấp; điều chỉnh về ' + kh.min + ' (thấp nhất cho phép).', fix: { yd: kh.min } });
      else if (yd > kh.max) g.push({ muc: 'goi_y', text: 'Đố ngang tim ' + yd + ' quá cao; điều chỉnh về ' + kh.max + ' (cao nhất cho phép với H = ' + H + ').', fix: { yd: kh.max } });
      else if (yd > 0) g.push({ muc: 'ok', text: 'Đố ngang hợp lệ trong khoảng ' + kh.min + ' – ' + kh.max + ' mm (tim đố tính từ nền).' });
      if (yd > 0 && door.vd_loai === 'LOUVER' && !(Number(door.vd_tham) > 0)) g.push({ muc: 'goi_y', text: 'Louver cần ghi bước lá. Gợi ý bước 45 (Nam Sung / Việt Pháp dùng bước 40–50 theo catalogue).', fix: { vd_tham: 45 } });
      if (yd > 0 && door.vd_loai === 'TAM' && !(Number(door.vd_tham) > 0)) g.push({ muc: 'goi_y', text: 'Tấm nhôm cần ghi độ dày (mm).', fix: {} });
      if (yd > 0 && door.vd_loai === 'PANO' && !['N', 'D'].includes(String(door.vd_tham).toUpperCase())) g.push({ muc: 'goi_y', text: 'Pano cần chọn hướng lá: N (lá ngang) hoặc D (lá đứng).', fix: { vd_tham: 'N' } });
    }
    return g;
  }

  // dữ liệu quy tắc theo hệ nhôm của bộ cửa (hệ 55 = file chốt; hệ khác = project.he_list)
  function dataChoHe(project, data, he) {
    he = String(he || '55');
    if (he === '55') return data;
    const s = ((project && project.he_list) || []).find(x => x.id === he);
    if (!s) return Object.assign({}, data, { rules: [], __heLoi: 'Hệ nhôm "' + he + '" chưa khai báo (tab Hệ nhôm).' });
    return Object.assign({}, data, { rules: s.rules });
  }

  // ---------- tổng hợp toàn dự án ----------
  function tongHop(project, data) {
    const res = { cua: [], nhom: new Map(), kinh: new Map(), vt: new Map(), loi: [], canh_bao: [] };
    for (const d of project.doors) {
      const r = tinhBoCua(d, dataChoHe(project, data, d.he));
      res.cua.push({ door: d, r });
      const q = Number(d.sl) || 1;
      r.loi.forEach(m => res.loi.push((d.ky_hieu || '?') + ': ' + m));
      r.canh_bao.forEach(m => res.canh_bao.push((d.ky_hieu || '?') + ': ' + m));
      for (const l of r.nhom) {
        const len = Math.round(l.len * 10) / 10, k = l.ma + '|' + len;
        const g = res.nhom.get(k) || { ma: l.ma, ten: l.ten, len, n: 0, tu: [] };
        g.n += l.n * q; g.tu.push(d.ky_hieu); res.nhom.set(k, g);
      }
      for (const l of r.kinh) {
        const w = Math.round(l.w), h = Math.round(l.h), k = l.loai + '|' + w + '|' + h;
        const g = res.kinh.get(k) || { ten: l.loai || l.ten, w, h, n: 0, tu: [] };
        g.n += l.n * q; g.tu.push(d.ky_hieu); res.kinh.set(k, g);
      }
      for (const l of r.vt) {
        const k = l.tb + '|' + l.ma + '|' + l.dvt;
        const g = res.vt.get(k) || { tb: l.tb, ma: l.ma, ten: l.ten, dvt: l.dvt, ncc: l.ncc, qty: 0 };
        g.qty += l.qty * q; res.vt.set(k, g);
      }
    }
    return res;
  }

  // ---------- giá ----------
  function taoTraGia(data) {
    const byMa = new Map(), byTen = new Map();
    for (const x of data.dmgia) { if (!byMa.has(x.k)) byMa.set(x.k, x); const t = chuan(x.ten); if (!byTen.has(t)) byTen.set(t, x); }
    return {
      ma: m => byMa.get(chuan(m)) || null,
      ten: t => byTen.get(chuan(t)) || byMa.get(chuan(t)) || null,
      kgm: m => { const x = byMa.get(chuan(m)); if (x && x.kgm > 0) return x.kgm; return data.kgm[chuan(m)] || 0; },
    };
  }

  function lamTron(x, b) { return b ? Math.round(x / b) * b : x; }

  function baoGia(tong, data, opt) {
    const tra = taoTraGia(data);
    const rows = [], thieu = [];
    const giaKg = opt.giaNhomKg;
    let tNhom = 0, tKinh = 0, tVt = 0;
    // nhôm: gom theo mã
    const nm = new Map();
    for (const g of tong.nhom.values()) { const o = nm.get(g.ma) || { ma: g.ma, ten: g.ten, m: 0 }; o.m += g.len * g.n / 1000; nm.set(g.ma, o); }
    for (const o of nm.values()) {
      const kg = tra.kgm(o.ma);
      if (!kg) { thieu.push('Nhôm ' + o.ma + ': chưa có kg/m'); }
      const kgTot = kg * o.m, tien = kgTot * giaKg;
      tNhom += tien;
      rows.push({ nd: 'NHOM', nhom: 'NHÔM', ma: o.ma, ten: o.ten, dvt: 'kg', sl: kgTot, don_gia: giaKg, tien, ghi: o.m.toFixed(2) + ' m × ' + kg + ' kg/m' });
    }
    for (const g of tong.kinh.values()) {
      const dm = tra.ten(g.ten);
      const m2 = g.w * g.h / 1e6 * g.n;
      if (!dm || !dm.gia) thieu.push('Kính "' + g.ten + '": chưa có đơn giá');
      const dg = dm ? dm.gia : 0, tien = m2 * dg;
      tKinh += tien;
      rows.push({ nd: 'KINH', nhom: 'KÍNH', ma: '', ten: g.ten + ' ' + g.w + '×' + g.h, dvt: 'm2', sl: m2, don_gia: dg, tien, ghi: g.n + ' tấm' });
    }
    for (const g of tong.vt.values()) {
      const dm = tra.ma(g.ma);
      if (!dm || !dm.gia) thieu.push('Vật tư ' + g.ma + ': chưa có đơn giá trong DM GIA');
      const dg = dm ? dm.gia : 0;
      const sl = g.dvt === 'md' || g.dvt === 'm' ? g.qty : Math.ceil(g.qty - 1e-9);
      const tien = sl * dg; tVt += tien;
      rows.push({ nd: dm ? dm.nhom : '', nhom: g.tb === 'XUONG' ? 'VẬT TƯ XƯỞNG' : g.tb === 'CT' ? 'VẬT TƯ CÔNG TRƯỜNG' : g.tb, ma: g.ma, ten: g.ten, dvt: g.dvt || (dm ? dm.dvt : ''), sl, don_gia: dg, tien, ghi: g.ncc || '' });
    }
    const gv = tNhom + tKinh + tVt;
    return { rows, thieu: [...new Set(thieu)], tNhom, tKinh, tVt, tong_vt: gv };
  }

  // ---------- tối ưu cắt thanh (First-Fit Decreasing) ----------
  function toiUuCat(tong, cayDai, kerf) {
    const theoMa = new Map();
    for (const g of tong.nhom.values()) {
      const arr = theoMa.get(g.ma) || [];
      for (let i = 0; i < g.n; i++) arr.push(g.len);
      theoMa.set(g.ma, arr);
    }
    const out = [];
    for (const [ma, lens] of theoMa) {
      lens.sort((a, b) => b - a);
      const bars = [], qua = [];
      for (const L of lens) {
        if (L + 0 > cayDai) { qua.push(L); continue; }
        let b = bars.find(x => x.left >= L + (x.items.length ? kerf : 0));
        if (!b) { b = { items: [], used: 0, left: cayDai }; bars.push(b); }
        b.left -= L + (b.items.length ? kerf : 0); b.used += L; b.items.push(L);
      }
      const tong_dai = bars.length * cayDai, dung = bars.reduce((s, b) => s + b.used, 0);
      out.push({ ma, bars, qua, so_cay: bars.length, dung, hieu_suat: tong_dai ? dung / tong_dai : 0, du: tong_dai - dung });
    }
    out.sort((a, b) => a.ma.localeCompare(b.ma));
    return out;
  }

  root.ADPEngine = { dataChoHe, LOAI, chayKhoi, chayConO, canhChia, banLeA, goiY, chiaTim, vdParse, khoangDoNgang, tinhBoCua, tongHop, baoGia, toiUuCat, chuan, evalExpr, doDayKinh, banLeA, lamTron };
})(typeof window !== 'undefined' ? window : globalThis);
