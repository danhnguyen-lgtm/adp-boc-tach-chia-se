/* =====================================================================================================
 * TỐI ƯU CẮT NHÔM 1D – port NGUYÊN VĂN code list cắt v8 của anh (TOI_UU_NHOM_EVERLAND_105L_v8.xlsm, 14/12/2026)
 * Module VBA gốc: ToiUuCat (ToiUu · PackMat · BestFill · BuildSeq · ChonDaiMa · CD_Sim · ChayDinhMuc · ThemTonKho)
 *                 TrinhBay (TrinhBayLC – gom cây cùng sơ đồ). Mã nguồn trích: 05_MAU_BOM_LIST_CAT_ADP_PM/MA_NGUON_LIST_CAT_V8_EVERLAND/
 * Nghiệm thu (anh duyệt 18/12/2026): 189 dòng 2.3 EVERLAND + dải 6000 → 473 đoạn · 169 cây · 1.014 m · DC 168,828 m · 121 mẫu.
 * Không đụng file tính của anh Hậu: chỉ nhận danh sách đoạn (2.3 / DLDV) + kho, trả kết quả.
 *
 * Đầu vào run(opt):
 *   dm   : [{ ma, dai, sl, goc, nhan, bo, muc }]   – như 2.4 DLDV (ma có/không tiền tố SHAL đều được)
 *   dai  : [{ ma, dai: '6000' | '4000;5700' | '' }] – IN4 TONG_HOP_MA (trống = tự chọn dải), giữ thứ tự
 *   slDat: [{ ma, dai, sl, uon, uuTien, loai: 'MỚI' | 'TỒN' }] – 1.1 SL_DAT
 *   profile: { MA: { H, luon90, hao, nguongDC, ten } } – 2.5 PROFILE (tùy chọn)
 *   ts   : { kerf: C5, chua: C6, dc: C7, note: C8, ghepGoc: C9, catSat: C26, nguong2Dai: C24 }
 * ===================================================================================================== */
(function (root) {
  'use strict';
  const CD_MIN = 3500, CD_MAX = 7000, CD_BUOC = 100, CD_TOPCAP = 5;
  const NormMa = v => String(v == null ? '' : v).trim().replace(/ /g, '').toUpperCase();
  const MaS = v => { const m = NormMa(v); return m.startsWith('SHAL') ? m : 'SHAL' + m; };   // mã kho / LIST_CAT (SHALC3209)
  const num = v => { const x = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; };
  const vbInt = x => Math.floor(x);                       // VBA Int()
  const ceilV = x => -Math.floor(-x);                     // -Int(-x)
  const f2 = x => (Math.round(x * 100) / 100).toFixed(2); // Format(L, "0.00")
  const Fm = x => Math.abs(x - Math.round(x)) < 0.001 ? String(Math.round(x)) : String(Math.round(x * 100) / 100);
  function NormGoc(g) {
    g = String(g || '').replace(/ /g, '').replace(/\*/g, 'X').toUpperCase();
    if (g.includes('45X45')) return '45x45'; if (g.includes('45X90')) return '45x90'; if (g.includes('90X45')) return '90x45'; return '90x90';
  }
  function NhanTuBo(b) {
    b = String(b || '').replace(/[\n\r]/g, ' ').trim(); if (!b) return '';
    const t = b.split(' ')[0], p = t.split('.'); let s;
    if (p.length - 1 >= 2) { s = p[p.length - 2] + '.' + p[p.length - 1]; if (p[p.length - 1].length > 3) s = p[p.length - 1]; } else s = t;
    if (b.includes(' ')) s += '+';
    return s;
  }
  const LaTon = v => { const s = String(v || '').trim().toUpperCase(); return s === 'TON' || s === 'TỒN' || s === 'DC'; };

  function taoMay(ts) {
    const kerf = num(ts.kerf), KX = num(ts.catSat) === 1 ? -1 : 1, nestOn = num(ts.ghepGoc) === 1;
    // ---------- BestFill: knapsack bị chặn, tối đa TỔNG DÀI ĐOẠN (v4) ----------
    function BestFill(w, cnt, n, cap, take) {
      for (let i = 0; i < n; i++) take[i] = 0;
      if (cap <= 0) return 0;
      const itW = [], itK = [], itI = [];
      for (let i = 0; i < n; i++) if (cnt[i] > 0 && w[i] <= cap) {
        let c = cnt[i]; const mx = Math.floor(cap / w[i]); if (c > mx) c = mx; let k = 1;
        while (c > 0 && itW.length < 4000) { if (k > c) k = c; itW.push(w[i] * k); itK.push(k); itI.push(i); c -= k; k *= 2; }
      }
      const m = itW.length; if (!m) return 0;
      const kf = Math.round(kerf), bv = new Int32Array(cap + 1).fill(-1); bv[0] = 0;
      const ch = new Uint8Array(m * (cap + 1));
      for (let j = 0; j < m; j++) { const wj = itW[j], vj = itW[j] - kf * itK[j], o = j * (cap + 1);
        for (let c = cap; c >= wj; c--) if (bv[c - wj] >= 0 && bv[c - wj] + vj > bv[c]) { bv[c] = bv[c - wj] + vj; ch[o + c] = 1; } }
      let cBest = 0; for (let c = 1; c <= cap; c++) if (bv[c] > bv[cBest]) cBest = c;
      let c = cBest, f = 0;
      for (let j = m - 1; j >= 0; j--) { if (c <= 0) break; if (ch[j * (cap + 1) + c]) { take[itI[j]] += itK[j]; c -= itW[j]; f += itW[j]; } }
      return f;
    }
    // ---------- BuildSeq: thứ tự đoạn trong cây + chiều vát ----------
    function BuildSeq(tk, curH) {
      const b = [], a = [], c = [];
      tk.forEach(([L, k, g, nh]) => { for (let t = 0; t < k; t++) (g === '45x45' ? b : (g === '45x90' || g === '90x45') ? a : c).push([L, nh]); });
      const ord = [], hn = curH - 0.414 * kerf;
      if (!nestOn || curH <= 0) { b.forEach(x => ord.push([x[0], x[1], '/', '\\'])); a.forEach(x => ord.push([x[0], x[1], '|', '\\'])); c.forEach(x => ord.push([x[0], x[1], '|', '|'])); }
      else {
        let ai = 0, prevR = '';
        if (b.length) { if (a.length > ai) { ord.push([a[ai][0], a[ai][1], '|', '\\']); ai++; prevR = '\\'; }
          b.forEach(x => { const sl = prevR === '\\' ? '\\' : '/', sr = prevR === '\\' ? '/' : '\\'; ord.push([x[0], x[1], sl, sr]); prevR = sr; });
          if (a.length > ai) { ord.push([a[ai][0], a[ai][1], prevR, '|']); ai++; } }
        while (a.length >= ai + 2) { ord.push([a[ai][0], a[ai][1], '|', '\\']); ord.push([a[ai + 1][0], a[ai + 1][1], '\\', '|']); ai += 2; }
        if (a.length > ai) ord.push([a[ai][0], a[ai][1], '|', '\\']);
        c.forEach(x => ord.push([x[0], x[1], '|', '|']));
      }
      let usedR = 0, prev = ''; const seq = [];
      ord.forEach(it => { const g = nestOn && curH > 0 && prev === it[2] && (prev === '/' || prev === '\\') ? 1 : 0;
        usedR += it[0] + kerf - g * hn; seq.push({ L: it[0], nhan: it[1], sL: it[2], sR: it[3], ghep: g }); prev = it[3]; });
      return { seq, usedR };
    }
    return { kerf, KX, nestOn, BestFill, BuildSeq };
  }

  // ---------- ChonDaiMa: tự chọn dải cho 1 mã (IN4 cột B trống) ----------
  function ChonDaiMa(may, ma, dm, slDat, trimE, ts) {
    const { kerf, KX, BestFill } = may, dic = new Map();
    dm.forEach(x => { if (MaS(x.ma) === ma) { const L = num(x.dai), n = num(x.sl); if (L > 0 && n > 0) { const k = f2(L); dic.set(k, (dic.get(k) || 0) + Math.round(n)); } } });
    const nl = dic.size, bang = []; if (!nl) return { dai: '', bang };
    const dL = [], cnt = [], w = []; let sumL = 0;
    for (const [k, v] of dic) { dL.push(+k); cnt.push(v); w.push(ceilV(+k + kerf - 1e-6)); sumL += +k * v; }
    const take = new Array(nl).fill(0);
    // cắt TỒN trước
    const ton = (slDat || []).filter(r => MaS(r.ma) === ma && LaTon(r.loai) && num(r.dai) > 0 && num(r.sl) - num(r.uon) > 0)
      .map(r => ({ L: num(r.dai), q: Math.round(num(r.sl) - num(r.uon)), p: num(r.uuTien) > 0 ? Math.round(num(r.uuTien)) : 1 }));
    let nTon = 0, mTon = 0;
    for (;;) { let best = -1, bF = 0, bCap = 0, bPri = Infinity, bTake = null;
      ton.forEach((t, j) => { if (t.q <= 0) return; const cap = vbInt(t.L - 2 * trimE - kerf * KX + 1e-6), f = BestFill(w, cnt, nl, cap, take);
        if (f > 0) { if (t.p < bPri) { best = j; bF = f; bCap = cap; bPri = t.p; bTake = take.slice(); } else if (t.p === bPri && cap - f < bCap - bF) { best = j; bF = f; bCap = cap; bTake = take.slice(); } } });
      if (best < 0) break;
      let rep = Infinity; for (let i = 0; i < nl; i++) if (bTake[i] > 0) rep = Math.min(rep, Math.floor(cnt[i] / bTake[i])); if (rep < 1) rep = 1; if (ton[best].q < rep) rep = ton[best].q;
      for (let i = 0; i < nl; i++) cnt[i] -= bTake[i] * rep; ton[best].q -= rep; nTon += rep; mTon += rep * ton[best].L; }
    if (cnt.reduce((s, x) => s + x, 0) === 0) { bang.push({ pa: 'TỒN', dai: '-', n1: 0, n2: 0, mMoi: 0, nTon, mTon, sumL, chon: true }); return { dai: '', bang }; }
    const sim = (S1, S2) => { const c = cnt.slice(); let n1 = 0, n2 = 0;
      for (let guard = 0; guard <= 3000; guard++) { if (c.reduce((s, x) => s + x, 0) === 0) return { ok: true, n1, n2 };
        let best = 0, bestR = -1, bT = null;
        [S1, S2].forEach((Sk, k) => { if (Sk > 0) { const cap = vbInt(Sk - 2 * trimE - kerf * KX + 1e-6), f = BestFill(w, c, nl, cap, take); if (f > 0 && f / cap > bestR + 1e-7) { bestR = f / cap; best = k + 1; bT = take.slice(); } } });
        if (!best) return { ok: false };
        let rep = Infinity; for (let i = 0; i < nl; i++) if (bT[i] > 0) rep = Math.min(rep, Math.floor(c[i] / bT[i])); if (rep < 1) rep = 1;
        for (let i = 0; i < nl; i++) c[i] -= bT[i] * rep; if (best === 1) n1 += rep; else n2 += rep; }
      return { ok: false }; };
    const truoc = (okA, mA, nA, sA, okB, mB, nB, sB) => { if (okA && !okB) return true; if (!okA) return false; if (mA < mB - 0.5) return true; if (mA > mB + 0.5) return false; if (nA < nB) return true; if (nA > nB) return false; return sA < sB; };
    const e = []; for (let s = CD_MIN; s <= CD_MAX; s += CD_BUOC) { const r = sim(s, 0); e.push({ s, ok: r.ok, n: r.ok ? r.n1 : 0, m: r.ok ? r.n1 * s : 0 }); }
    const ord = e.map((_, i) => i);
    for (let a = 1; a < ord.length; a++) for (let b = a; b >= 1; b--) { const A = e[ord[b]], B = e[ord[b - 1]]; if (truoc(A.ok, A.m, A.n, A.s, B.ok, B.m, B.n, B.s)) { const t = ord[b]; ord[b] = ord[b - 1]; ord[b - 1] = t; } else break; }
    const nOK = e.filter(x => x.ok).length;
    if (!nOK) { bang.push({ pa: '-', dai: '-', loi: 'Đoạn dài hơn ' + CD_MAX, nTon, mTon, sumL }); return { dai: '', bang }; }
    const nTop = Math.min(CD_TOPCAP, nOK), p = [];
    for (let b = 0; b < nTop; b++) e.forEach(x => { const S2 = e[ord[b]].s; if (x.s < S2) { const r = sim(x.s, S2); if (r.ok && r.n1 > 0 && r.n2 > 0) p.push({ s1: x.s, s2: S2, n1: r.n1, n2: r.n2, m: r.n1 * x.s + r.n2 * S2 }); } });
    const po = p.map((_, i) => i);
    for (let a = 1; a < po.length; a++) for (let b = a; b >= 1; b--) { const A = p[po[b]], B = p[po[b - 1]]; if (truoc(true, A.m, A.n1 + A.n2, A.s2, true, B.m, B.n1 + B.n2, B.s2)) { const t = po[b]; po[b] = po[b - 1]; po[b - 1] = t; } else break; }
    const thr2 = ts.nguong2Dai === '' || ts.nguong2Dai == null ? 0.5 : num(ts.nguong2Dai);
    const e1 = e[ord[0]], eff1 = sumL / (e1.m + mTon); let dung2 = false;
    if (p.length) { const eff2 = sumL / (p[po[0]].m + mTon); if ((eff2 - eff1) * 100 >= thr2 - 1e-7) dung2 = true; }
    for (let i = 0; i < Math.min(5, nOK); i++) { const x = e[ord[i]]; bang.push({ pa: '1 dải', dai: String(x.s), n1: x.n, n2: 0, mMoi: x.m, nTon, mTon, sumL, chon: !dung2 && i === 0 }); }
    for (let i = 0; i < Math.min(3, p.length); i++) { const x = p[po[i]]; bang.push({ pa: '2 dải', dai: x.s1 + ';' + x.s2, n1: x.n1, n2: x.n2, mMoi: x.m, nTon, mTon, sumL, chon: dung2 && i === 0 }); }
    return { dai: dung2 ? p[po[0]].s1 + ';' + p[po[0]].s2 : String(e1.s), bang };
  }

  // ---------- RUN = ChayDinhMuc + ToiUu + TrinhBayLC ----------
  function run(opt) {
    const ts = Object.assign({ kerf: 15, chua: 0, dc: 400, note: 'LƯU DC', ghepGoc: 0, catSat: 1, nguong2Dai: 0.5 }, opt.ts || {});
    const may = taoMay(ts), { kerf, KX, nestOn, BestFill, BuildSeq } = may;
    const prof = new Map(Object.entries(opt.profile || {}).map(([k, v]) => [MaS(k), v]));
    const pr = ma => prof.get(ma) || null;
    const warn = [], dm = opt.dm || [], slDat = opt.slDat || [];
    // ---- KHO (ChayDinhMuc): IN4 từng mã × từng dải → MỚI ưu tiên 2, SL theo SL_DAT; sau đó TỒN
    const kho = [], chonDai = [], daiDung = [];
    (opt.dai || []).forEach(r => {
      const ma = MaS(r.ma); let d = String(r.dai == null ? '' : r.dai).trim(), tu = false;
      if (!d) { const p0 = pr(ma), trimE = p0 && p0.hao != null && p0.hao !== '' ? num(p0.hao) : num(ts.chua); const c = ChonDaiMa(may, ma, dm, slDat, trimE, ts); d = c.dai; tu = !!d; chonDai.push({ ma, bang: c.bang, dai: c.dai }); }
      daiDung.push({ ma, dai: d, tuChon: tu });
      d.replace(/,/g, ';').replace(/\+/g, ';').split(';').forEach(s => { const lv = parseFloat(String(s).trim()); if (!(lv > 0)) return;
        const o = { ma, dai: lv, qty: -1, loai: 'MỚI', pri: 2, H: 0, nguon: tu ? 'tự chọn dải' : 'dải chỉ định' };
        slDat.forEach(q => { if (MaS(q.ma) === ma && num(q.dai) === lv && q.sl !== '' && q.sl != null && !LaTon(q.loai)) { o.qty = num(q.sl) - num(q.uon); o.nguon += ' | SL theo SL_DAT'; if (num(q.uuTien) > 0) o.pri = num(q.uuTien); } });
        kho.push(o); });
    });
    slDat.forEach(q => { if (LaTon(q.loai) && String(q.ma || '').trim() && num(q.dai) > 0) { const n = num(q.sl) - num(q.uon); if (n > 0) kho.push({ ma: MaS(q.ma), dai: num(q.dai), qty: n, loai: 'TỒN', pri: num(q.uuTien) > 0 ? num(q.uuTien) : 1, H: 0, nguon: 'SL_DAT (tồn kho)' }); } });
    kho.forEach(k => { k.qty0 = k.qty; });   // SL có ban đầu (−1 = không giới hạn) – để in IN1
    // ---- DLDV → loại đoạn (khóa mã | L | góc | nhãn)
    const dCnt = new Map(), mats = [];
    dm.forEach((x, i) => {
      const ma = MaS(x.ma); if (!NormMa(x.ma)) return; if (String(x.muc || '').toUpperCase() === 'CAM') return;
      const L = num(x.dai), n = num(x.sl);
      if (L <= 0 || n <= 0) { warn.push({ nguon: 'DLDV dòng ' + (x.dong || i + 1), ma, L, n, noiDung: 'Dài hoặc SL ≤ 0: bỏ qua' }); return; }
      let g = NormGoc(x.goc); const p0 = pr(ma); if (p0 && p0.luon90) g = '90x90';
      let nh = String(x.nhan == null ? '' : x.nhan).replace(/\n/g, ' / ').trim(); if (!nh) nh = NhanTuBo(x.bo);
      nh = nh.replace(/\|/g, '/').replace(/;/g, ',');
      const key = ma + '|' + f2(L) + '|' + g + '|' + nh, o = dCnt.get(key);
      if (o) o.n += Math.round(n); else dCnt.set(key, { ma, L, g, nh, n: Math.round(n), bo: String(x.bo || '').replace(/\n/g, ' / '), ten: x.ten || '' });
      if (!mats.includes(ma)) mats.push(ma);
    });
    // ---- tối ưu từng mã
    const patt = [];
    for (const ma of mats) {
      const it = [...dCnt.values()].filter(o => o.ma === ma);
      for (let i = 1; i < it.length; i++) for (let j = i; j >= 1; j--) { if (it[j].L > it[j - 1].L) { const t = it[j]; it[j] = it[j - 1]; it[j - 1] = t; } else break; }
      const nl = it.length, dL = it.map(o => o.L), cnt0 = it.map(o => o.n), ang = it.map(o => o.g), lab = it.map(o => o.nh);
      const st = kho.map((s, j) => j).filter(j => kho[j].ma === ma);
      let curH = 0; st.forEach(j => { if (kho[j].H > curH) curH = kho[j].H; });
      const p0 = pr(ma); let trimE = num(ts.chua), thr = num(ts.dc);
      if (p0) { if (num(p0.H) > 0) curH = num(p0.H); if (p0.hao !== '' && p0.hao != null) trimE = num(p0.hao); if (p0.nguongDC !== '' && p0.nguongDC != null) thr = num(p0.nguongDC); }
      const hn = nestOn && curH > 0 ? curH - 0.414 * kerf : 0;
      const w = dL.map((L, i) => Math.max(1, ceilV(L + kerf - (ang[i] === '45x45' ? hn : ang[i] === '45x90' || ang[i] === '90x45' ? hn / 2 : 0) - 1e-6)));
      if (!st.length) { it.forEach(o => warn.push({ nguon: 'KHO', ma, L: o.L, n: o.n, noiDung: 'Không có cây nhôm trong KHO cho mã này' })); continue; }
      const PackMat = (rule, oneRep, qty) => {
        const cnt = cnt0.slice(), take = new Array(nl).fill(0), P = [], W = []; let newLen = 0, scrap = 0;
        for (;;) {
          if (cnt.reduce((s, x) => s + x, 0) === 0) break;
          let bS = -1, bLeft = 0, bRatio = 0, bTake = null;
          for (const j of st) { if (qty[j] === 0) continue;
            let cap = vbInt(kho[j].dai - 2 * trimE - kerf * KX + 1e-6); if (nestOn && curH > 0) cap -= ceilV(curH - 0.414 * kerf);
            const f = BestFill(w, cnt, nl, cap, take); if (f <= 0) continue;
            const lf = cap - f; let better = false;
            if (bS < 0) better = true; else if (kho[j].pri < kho[bS].pri) better = true;
            else if (kho[j].pri === kho[bS].pri) {
              if (rule === 1) better = lf < bLeft || (lf === bLeft && kho[j].dai < kho[bS].dai);
              else if (rule === 2) better = f / cap > bRatio + 1e-7;
              else if (rule === 3) better = kho[j].dai > kho[bS].dai || (kho[j].dai === kho[bS].dai && lf < bLeft);
              else better = kho[j].dai < kho[bS].dai || (kho[j].dai === kho[bS].dai && lf < bLeft);
            }
            if (better) { bS = j; bLeft = lf; bRatio = f / cap; bTake = take.slice(); } }
          if (bS < 0) { for (let i = 0; i < nl; i++) { if (cnt[i] > 0) W.push({ nguon: 'KHO', ma, L: dL[i], n: cnt[i], noiDung: 'Đoạn dài hơn mọi cây còn trong KHO hoặc hết cây' }); cnt[i] = 0; } break; }
          let rep = Infinity; for (let i = 0; i < nl; i++) if (bTake[i] > 0) rep = Math.min(rep, Math.floor(cnt[i] / bTake[i]));
          if (oneRep) rep = 1; if (qty[bS] > 0 && qty[bS] < rep) rep = qty[bS]; if (rep < 1) rep = 1; if (qty[bS] > 0) qty[bS] -= rep;
          let used = 0, pcs = 0; const sParts = [], tk = [];
          for (let i = 0; i < nl; i++) if (bTake[i] > 0) { used += bTake[i] * (dL[i] + kerf); pcs += bTake[i]; sParts.push(Fm(dL[i]) + ' x' + bTake[i]); tk.push([dL[i], bTake[i], ang[i], lab[i]]); cnt[i] -= bTake[i] * rep; }
          const bs = BuildSeq(tk, curH);
          let leftR = KX < 0 ? kho[bS].dai - 2 * trimE - bs.usedR : kho[bS].dai - 2 * trimE - kerf - bs.usedR; if (KX < 0 && leftR < 0) leftR = 0;
          if (kho[bS].pri >= 2) newLen += kho[bS].dai * rep; if (leftR < thr) scrap += leftR * rep;
          P.push({ ma, dai: kho[bS].dai, loai: kho[bS].loai, sl: rep, sd: sParts.join(' + '), phe: leftR, seq: bs.seq, pcs, sumL: used - pcs * kerf, kho: bS, chua: trimE, thr, curH });
        }
        return { P, W, newLen, scrap, tot: P.reduce((s, a) => s + a.dai * a.sl, 0) };
      };
      let best = null;
      for (let rule = 1; rule <= 4; rule++) for (let one = 0; one <= 1; one++) {
        const qty = kho.map(s => s.qty), c = PackMat(rule, one === 1, qty); c.qty = qty;
        let tk = !best;
        if (best) { if (c.W.length < best.W.length) tk = true; else if (c.W.length === best.W.length) {
          if (c.newLen < best.newLen - 0.5) tk = true; else if (Math.abs(c.newLen - best.newLen) <= 0.5 && c.tot < best.tot - 0.5) tk = true;
          else if (Math.abs(c.newLen - best.newLen) <= 0.5 && Math.abs(c.tot - best.tot) <= 0.5 && c.scrap < best.scrap - 0.5) tk = true; } }
        if (tk) best = c;
      }
      st.forEach(j => { kho[j].qty = best.qty[j]; });
      best.W.forEach(x => warn.push(x)); best.P.forEach(x => patt.push(x));
    }
    // ---- TrinhBayLC: gom cây cùng mã + dài + loại + chừa + dãy chiều dài (không phân nhãn)
    const GonNhan = s => { s = String(s).trim(); const p = s.indexOf('.'); if (p > 0 && !/\d/.test(s.slice(0, p))) s = s.slice(p + 1); return s; };
    const nhom = [], idx = new Map();
    patt.forEach(a => {
      const sq = a.seq.map(x => ({ L: x.L, b: GonNhan(x.nhan) }));
      for (let j = 1; j < sq.length; j++) for (let k = j; k >= 1; k--) { if (sq[k].L > sq[k - 1].L) { const t = sq[k]; sq[k] = sq[k - 1]; sq[k - 1] = t; } else break; }
      const key = a.ma + '|' + a.dai + '|' + a.loai + '|' + a.chua + '|' + sq.map(x => x.L + ';').join('');
      let g = idx.get(key);
      if (g == null) { g = nhom.length; idx.set(key, g); nhom.push({ ma: a.ma, dai: a.dai, loai: a.loai, chua: a.chua, thr: a.thr, seq: sq.map(x => x.L), goc: a.seq.slice().sort((x, y) => y.L - x.L).map(x => x), sl: 0, nhan: new Map(), raw: [] }); }
      const G = nhom[g]; G.sl += a.sl; G.raw.push(a);
      sq.forEach(x => { const m = G.nhan.get(String(x.L)) || new Map(); m.set(x.b, (m.get(x.b) || 0) + a.sl); G.nhan.set(String(x.L), m); });
    });
    // góc từng đoạn (GocDoan) + góc cả mã (GocCuaMa)
    const gocMa = new Map(); dm.forEach(x => { if (num(x.sl) > 0 && String(x.muc || '').toUpperCase() !== 'CAM') { const ma = MaS(x.ma), g = String(x.goc || '').trim(); if (!g) return;
      if (!gocMa.has(ma)) gocMa.set(ma, g); else if (gocMa.get(ma) !== g) gocMa.set(ma, ''); } });
    /* góc từng đoạn BÁM BOM SX (anh nhắc 21/12/2026): cùng mã + dài + bộ có thể có cả 45x90 và 90x45 (đứng khung / đứng cánh trái – phải)
       → gom kho góc theo số lượng BOM, chia xen kẽ cho các đoạn cùng dài trong 1 cây (trước đây lấy góc dòng đầu cho mọi đoạn) */
    const khoGoc = new Map(), themGoc = (k, g, n) => { if (!khoGoc.has(k)) khoGoc.set(k, new Map()); const m = khoGoc.get(k); m.set(g, (m.get(g) || 0) + n); };
    dm.forEach(x => { const n = num(x.sl); if (n > 0) { const g = NormGoc(String(x.goc || '').trim() || '90x90'), k = MaS(x.ma) + '|' + num(x.dai), nh = String(x.nhan || x.bo || '').replace(/\n/g, ' / ').trim();
      themGoc(k + '|' + nh, g, n); themGoc(k, g, n); } });
    const THU_GOC = ['45x45', '45x90', '90x45', '90x90'];
    const xenKe = m => { const con = THU_GOC.filter(g => m.has(g)).map(g => [g, m.get(g)]), out = [];
      while (con.some(c => c[1] > 0) && out.length < 2000) con.forEach(c => { if (c[1] > 0) { out.push(c[0]); c[1]--; } }); return out; };
    const conGoc = new Map(); khoGoc.forEach((m, k) => conGoc.set(k, new Map(m)));   // kho còn lại – trừ dần khi gán cho từng cây
    nhom.forEach(G => {
      const thuTu = [...G.nhan.keys()]; G.lenKeys = thuTu;
      G.dem = thuTu.map(L => G.seq.filter(x => String(x) === L).length);
      G.sd = thuTu.map((L, i) => L + ' x' + G.dem[i]).join(' + ');
      G.nhanTxt = thuTu.map(L => L + ': ' + [...G.nhan.get(L)].map(([b, n]) => b + '×' + n).join(', ')).join(' | ');
      G.soDoan = G.dem.reduce((s, x) => s + x, 0); G.sumL = thuTu.reduce((s, L, i) => s + (+L) * G.dem[i], 0);
      G.phe = KX < 0 ? Math.max(0, G.dai - 2 * G.chua - G.sumL - kerf * G.soDoan) : G.dai - 2 * G.chua - kerf - G.sumL - kerf * G.soDoan;
      G.gocMa = gocMa.get(G.ma) || '';
      // trừ dần kho góc theo số cây G.sl → tổng số đoạn 45x90 / 90x45 trên list cắt = đúng BOM SX
      G.gocTung = G.seq.map(L => { if (G.gocMa) return G.gocMa; const m = G.nhan.get(String(L)), lbl = m.size === 1 ? [...m.keys()][0] : [...m.keys()].join('/');
        const kho = conGoc.get(G.ma + '|' + L + '|' + lbl) || conGoc.get(G.ma + '|' + L); if (!kho || !kho.size) return '90x90';
        const ds = THU_GOC.filter(g => kho.has(g)), du = ds.filter(g => kho.get(g) >= G.sl), g = (du.length ? du : ds).sort((a, b) => kho.get(b) - kho.get(a))[0];
        kho.set(g, kho.get(g) - G.sl); return g; });
      G.lonNhat = Math.max(...G.seq);
    });
    // ---- KQ, DC_MOI, tổng
    const kq = new Map(); patt.forEach(a => { const k = a.ma + '|' + a.dai + '|' + a.loai; const o = kq.get(k) || { ma: a.ma, dai: a.dai, loai: a.loai, cay: 0, doan: 0, sumL: 0, phe: 0 };
      o.cay += a.sl; o.doan += a.pcs * a.sl; o.sumL += a.sumL * a.sl; o.phe += a.phe * a.sl; kq.set(k, o); });
    const dc = new Map(); patt.forEach(a => { if (a.phe >= a.thr) { const k = a.ma + '|' + vbInt(a.phe) + '|' + a.dai; const o = dc.get(k) || { ma: a.ma, dai: vbInt(a.phe), tuCay: a.dai, sl: 0 }; o.sl += a.sl; dc.set(k, o); } });
    const kqA = [...kq.values()].sort((x, y) => x.ma.localeCompare(y.ma) || y.dai - x.dai);
    const tong = {
      doanCan: dm.filter(x => NormMa(x.ma) && String(x.muc || '').toUpperCase() !== 'CAM' && num(x.dai) > 0 && num(x.sl) > 0).reduce((s, x) => s + Math.round(num(x.sl)), 0),
      metCan: dm.filter(x => NormMa(x.ma) && String(x.muc || '').toUpperCase() !== 'CAM' && num(x.dai) > 0 && num(x.sl) > 0).reduce((s, x) => s + num(x.dai) * num(x.sl), 0) / 1000,
      doanXep: kqA.reduce((s, o) => s + o.doan, 0), cay: kqA.reduce((s, o) => s + o.cay, 0), metCay: kqA.reduce((s, o) => s + o.dai * o.cay, 0) / 1000,
      metCat: kqA.reduce((s, o) => s + o.sumL, 0) / 1000, dc: [...dc.values()].reduce((s, o) => s + o.dai * o.sl, 0) / 1000, mau: nhom.length, canhBao: warn.length };
    tong.hieuSuat = tong.metCay ? tong.metCat / tong.metCay : 0;
    return { ts, kho, daiDung, chonDai, patt, nhom, kq: kqA, dc: [...dc.values()], warn, tong, mats };
  }

  const API = { run, NormGoc, NhanTuBo, MaS, NormMa };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ADPCut = API;
})(typeof window !== 'undefined' ? window : globalThis);
