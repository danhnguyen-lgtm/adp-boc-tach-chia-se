/* HỆ 93 – PHẦN MỞ RỘNG (anh "làm tiếp hệ 93", 21/12/2026): port macro anh Hậu (modBocTachTuDong, template 21/12/2026)
 *   · L93_Chia + L93_Fix chia tuỳ ý  → khối L9F (CH = 1) + L9O (ô kính + nẹp) + L9N (đố ngang)
 *   · L93_FhTS + L93_FixHong         → khối F9H (fix hông hình thang, nhìn từ ngoài)
 *   · L93_VomTS + VOM_HH + L93_Vom    → khối V9 / V9D / V9O / V9N (fix trên vòm: đố tia / đố đứng / dây cung)
 * Dùng bởi js/he93.js (ADPHe93.moRong). Bộ L93 thêm trường:
 *   ftc_d / ftc_n  chia đứng / ngang FIX TRÊN (ô I7 / J7): "a;b" theo tim đố (cột từ trái, ô từ dưới lên, tính từ mép ngoài khung) · "=n" chia đều · "KHONG" = không chia đố
 *   fdc_d / fdc_n  chia đứng / ngang FIX DƯỚI (ô I6 / J6) – cùng cách ghi
 *   vom_f          cao vòm f (ô H13) → fix trên thành VÒM (cao fix trên = chân vòm + f); ftc_d = "Tia@n" (đố tia) hoặc "a;b" (đố đứng); vom_dc = '1' có dây cung
 *   fh_vt 'T' / 'P' (nhìn từ ngoài) · fh_rd rộng dưới · fh_rt rộng trên (trống = rộng dưới)   (ô I11 / J11 / J12)
 */
(function (root) {
  'use strict';
  const so = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : NaN; };
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const VR1 = v => Math.floor(v * 10 + 0.5) / 10;
  const VDeg = cs => cs >= 1 ? 0 : cs <= -1 ? 180 : Math.acos(cs) * 180 / Math.PI;
  const ns = v => String(+(+v).toFixed(10));
  const TXT = { VM_DD: 'đứng giữa vòm (tâm chân vòm lên đỉnh)', VM_TX: 'tia xiên (trái + phải)', VM_DC: 'dây cung (trái + phải)', VM_APK: 'áp khung dưới', VM_APD: 'áp đố bên trong', VM_TG: 'tia giữa đối đầu (trái + phải)',
    VM_XDD: '2 nhát: đối đầu tia giữa bên kia theo đường đứng giữa góc', VM_XDD2: '⁰ và áp khung dưới', VM_DCG: 'dây cung giữa', VM_OM: 'ô giữa', VM_OMD: 'ô giữa dưới dây cung', VM_OMT: 'ô giữa trên dây cung',
    VM_O1: 'ô vòm (không chia)', VM_OQ: 'ô quạt chân vòm (trái + phải)', VM_OG: 'ô quạt giữa (trái + phải)', VM_ODD: 'ô dưới dây cung (trái + phải)', VM_OTD: 'ô trên dây cung (trái + phải)', VM_DDX: 'đứng', VM_OC: 'ô' };
  const t = k => TXT[k] || k;

  // BCN_TimDo: "=n" chia đều · "a;b;c" cộng dồn tim đố; trả mảng vị trí tim (mm)
  function timDo(spec, tong, ten, loi) { const c = []; spec = String(spec || '').trim(); if (!spec) return c;
    if (spec[0] === '=') { const tx = spec.slice(1).trim(); if (!isFinite(+tx) || tx === '') { loi.push(ten + ": '" + spec + "' không hiểu (=n chia đều n ô)"); return c; }
      const n = Math.floor(+tx); if (n < 1 || n > 20) { loi.push(ten + ': số ô chia đều phải từ 1 đến 20'); return c; } for (let k = 1; k < n; k++) c.push(tong * k / n); return c; }
    let s = 0; for (const p of spec.split(';')) { const tx = p.trim(); if (!tx) continue; if (!isFinite(+tx)) { loi.push(ten + ": '" + tx + "' không phải số (nhập kích thước theo tim đố cách nhau dấu ; hoặc =n)"); return []; }
      const v = +tx; if (v <= 0) { loi.push(ten + ': kích thước chia phải > 0'); return []; } s += v; c.push(s); }
    if (s >= tong - 0.01) loi.push(ten + ': tổng kích thước chia ' + ns(s) + ' ≥ ' + ns(Math.round(tong * 10) / 10) + ' (ô cuối tự tính phải > 0)');
    return c; }

  // L93_Chia
  function chia(d, p, lo, loi) { const ten = lo === 'T' ? 'FIX TRÊN' : 'FIX DƯỚI';
    let sd = String((lo === 'T' ? d.ftc_d : d.fdc_d) || '').trim(), sn = String((lo === 'T' ? d.ftc_n : d.fdc_n) || '').trim();
    if (/^kh/i.test(sd)) sd = '=1';   // "Không chia đố" = fix liền 1 ô, không đố đứng D2618
    const w = p.W, nc = p.NC, hF = lo === 'T' ? p.FT : p.FD, off = nc === 3 ? 38 : 36, o = { CH: !!(sd || sn), SD: sd, SN: sn, OFF: off, HF: hF, XS: [], YS: [] };
    if (o.CH && !(hF > 0)) loi.push('Có chia ' + ten + ' nhưng chưa nhập cao ' + ten);
    if (!sd) { if (nc === 2) o.XS = [w / 2]; else if (nc === 3) { const a = (w - 126) / 3; o.XS = [off + a + 12.5, off + 2 * a + 37.5]; } else if (nc === 4) { const a = (w - 158) / 4; o.XS = [36 + a + 12.5, w - 36 - a - 12.5]; } }
    else if (w > 0) o.XS = timDo(sd, w, 'CHIA ĐỨNG ' + ten, loi);
    if (sn && hF > 0) o.YS = timDo(sn, hF, 'CHIA NGANG ' + ten, loi);
    if (o.CH && w > 0 && hF > 0) {
      let a = 0; for (let j = 0; j <= o.XS.length; j++) { const b = j < o.XS.length ? o.XS[j] : w, cl = b - a - (j === 0 ? off : 12.5) - (j === o.XS.length ? off : 12.5); if (cl < 50) { loi.push('CHIA ĐỨNG ' + ten + ': ô thứ ' + (j + 1) + ' (từ trái) thông thủy ' + ns(Math.round(cl * 10) / 10) + ' < 50 mm'); break; } a = b; }
      a = 0; for (let j = 0; j <= o.YS.length; j++) { const b = j < o.YS.length ? o.YS[j] : hF, cl = b - a - (j === 0 ? 13.5 : 12.5) - (j === o.YS.length ? 13.5 : 12.5); if (cl < 50) { loi.push('CHIA NGANG ' + ten + ': ô thứ ' + (j + 1) + ' (từ dưới) thông thủy ' + ns(Math.round(cl * 10) / 10) + ' < 50 mm'); break; } a = b; } }
    return o; }

  // L93_Fix chia tuỳ ý: trả { L9F: ctx bổ sung, O: [ctx L9O], N: [ctx L9N] }
  function fixChia(p, vH, c) { const nc = p.NC, n = c.XS.length + 1, m = c.YS.length + 1, wv = [], hv = [], off = c.OFF, W = p.W;
    for (let j = 1; j <= n; j++) { let ded = 25; if (j === 1) ded += -12.5 + off; if (j === n) ded += -12.5 + off; let v;
      if (!c.SD) v = nc === 2 ? (W - 97) / 2 : nc === 3 ? (W - 126) / 3 : j === 2 ? (W - 158) / 2 + 36 : (W - 158) / 4;
      else if (c.SD[0] === '=') v = n === 1 ? W - ded : W / n - ded;
      else if (j < n) v = r4(c.XS[j - 1] - (j > 1 ? c.XS[j - 2] : 0) - ded);
      else v = W - (c.XS[n - 2] + ded);
      wv.push(r4(v)); }
    for (let i = 1; i <= m; i++) { let ded = 25; if (i === 1) ded += -12.5 + 13.5; if (i === m) ded += -12.5 + 13.5; let v;
      if (m === 1) v = vH - 27; else if (c.SN[0] === '=') v = vH / m - ded; else if (i < m) v = r4(c.YS[i - 1] - (i > 1 ? c.YS[i - 2] : 0) - ded); else v = vH - (c.YS[m - 2] + ded);
      hv.push(r4(v)); }
    const dO = new Map(), dN = new Map(); let nDN = 0;
    wv.forEach(w => { hv.forEach(h => { const k = w + '|' + h; dO.set(k, (dO.get(k) || 0) + 1); }); if (m > 1) { dN.set(w, (dN.get(w) || 0) + (m - 1)); nDN += m - 1; } });
    let ldn = 0; dN.forEach((k, w) => { ldn += w * k; });
    return { L9F: { CH: '1', NDD: String(n - 1), CDD: n > 1 ? '1' : '0', LDD: n > 1 ? (vH - 27) * (n - 1) : 0, NDN: String(nDN), CDN: nDN > 0 ? '1' : '0', LDN: nDN > 0 ? ldn : 0 },
      O: [...dO].map(([k, c2]) => { const [w, h] = k.split('|').map(Number); return { W: w, H: h, NC: c2 }; }), N: [...dN].map(([w, c2]) => ({ W: w, H: vH, NC: c2 })),
      WV: wv, HV: hv }; }

  // ---------- VÒM (VOM_HH he 93: thông thủy cách mép ngoài 13.5, nửa đố D2618 12.5, đố = thông thủy, kính = thông thủy − 10, nẹp C101 thẳng = thông thủy + 6) ----------
  const gVK = 13.5, gVD = 12.5, gVDL = 0, gVKW = -10, gVKH = -10, gVNT = 6, VM_M = 240;
  function clip(P, a, b, c, tL) { if (!P.length) return P; const W = [];
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], di = a * A.x + b * A.y - c, dj = a * B.x + b * B.y - c;
      if (di >= -1e-6) { W.push({ x: A.x, y: A.y, t: A.t }); if (dj < -1e-6) { const u = di / (di - dj); W.push({ x: A.x + u * (B.x - A.x), y: A.y + u * (B.y - A.y), t: tL }); } }
      else if (dj >= -1e-6) { const u = di / (di - dj); W.push({ x: A.x + u * (B.x - A.x), y: A.y + u * (B.y - A.y), t: A.t }); } }
    return W; }
  function ra(P, ox, oy, cx, cy) { let best = 1e30, ie = -1;
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], dx = B.x - A.x, dy = B.y - A.y, dl = Math.hypot(dx, dy); if (dl <= 1e-6) continue;
      const a = -dy / dl, b = dx / dl, k0 = a * (ox - A.x) + b * (oy - A.y), k1 = a * cx + b * cy; if (k1 < -1e-9) { const tt = -k0 / k1; if (tt < best) { best = tt; ie = i; } } }
    return { t: best, ie }; }
  const VGoc = (px, py, cx, cy, w, yO, rr) => VDeg(Math.abs(cx * (-(py - yO) / rr) + cy * ((px - w / 2) / rr)));
  const VNew = (dl, sl, tn, lo, a1, a2, l2) => ({ L: dl, SL: sl, VT: tn, LOAI: lo, NN: ns(a1), ND: ns(a2), L2: l2, LC: '' });
  function nep(cel, r, cNep) { const U = cel.P, E2 = [];
    for (let i = 0; i < U.length; i++) { const A = U[i], B = U[(i + 1) % U.length], dl = Math.hypot(B.x - A.x, B.y - A.y); if (dl > 0.05) E2.push({ x: (B.x - A.x) / dl, y: (B.y - A.y) / dl, l: dl, c: A.t }); }
    const ne = E2.length; if (ne < 2) return; let s = 0;
    for (let i = 0; i < ne; i++) { const j = i === 0 ? ne - 1 : i - 1; if (E2[i].c !== E2[j].c) { s = i; break; } }
    let k = 0;
    while (k < ne) { let i = (s + k) % ne; const pk = (i + ne - 1) % ne, tg = E2[i].c, fx = E2[i].x, fy = E2[i].y; let sl = 0, lx, ly, kk;
      for (;;) { sl += E2[i].l; lx = E2[i].x; ly = E2[i].y; kk = i; k++; if (k >= ne) break; i = (s + k) % ne; if (E2[i].c !== tg) break; }
      const nk = (kk + 1) % ne, a1 = 180 - VDeg(E2[pk].x * fx + E2[pk].y * fy), a2 = 180 - VDeg(lx * E2[nk].x + ly * E2[nk].y);
      if (sl >= 1) cNep.push(tg === 2 ? { SL: cel.SL, VT: cel.VT, NN: ns(VR1(a1)), ND: ns(VR1(a2)), LT: VR1(sl), LOAI: 'C', L: VR1(sl) + 600, LC: ns(VR1(r - gVK)) }
        : { SL: cel.SL, VT: cel.VT, NN: ns(VR1(a1)), ND: ns(VR1(a2)), LT: VR1(sl), LOAI: 'T', L: VR1(sl) + gVNT, LC: '' }); } }
  function oKinh(co, cNep, U, sl, tn, r, loi) { if (U.length < 3) { loi.push(tn + ': ô không còn lọt lòng – giảm số tia / đổi kích thước'); return; }
    const xs = U.map(p => p.x), ys = U.map(p => p.y), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    if (bw < 20 || bh < 20) loi.push(tn + ': ô quá nhỏ (lọt lòng bao ' + ns(VR1(bw)) + ' × ' + ns(VR1(bh)) + ') – giảm số tia');
    const c = { P: U, SL: sl, VT: tn, KW: Math.floor(bw + gVKW + 0.5), KH: Math.floor(bh + gVKH + 0.5) }; co.push(c); nep(c, r, cNep); }
  function vomHH(w, hC, f, nt, coDC, xs, loi, cb) {
    const g = { CO: [], DO: [], NEP: [] }, co = g.CO, cDo = g.DO, cNep = g.NEP, r = (w * w / 4 + f * f) / (2 * f), yO = hC + f - r; g.R = r; g.YO = yO;
    const O = [{ x: 0, y: 0, t: 0 }, { x: w, y: 0, t: hC > 0 ? 1 : 2 }], pr = Math.atan((hC - yO) / (w / 2)), pl = Math.PI - pr; g.PR = pr;
    for (let i = hC > 0 ? 0 : 1; i <= (hC > 0 ? VM_M : VM_M - 1); i++) { const ph = pr + (pl - pr) * i / VM_M; O.push({ x: w / 2 + r * Math.cos(ph), y: yO + r * Math.sin(ph), t: hC > 0 && i === VM_M ? 1 : 2 }); }
    let I = [{ x: -1e6, y: -1e6, t: -1 }, { x: 1e6, y: -1e6, t: -1 }, { x: 1e6, y: 1e6, t: -1 }, { x: -1e6, y: 1e6, t: -1 }];
    for (let i = 0; i < O.length; i++) { const A = O[i], B = O[(i + 1) % O.length], dx = B.x - A.x, dy = B.y - A.y, dl = Math.hypot(dx, dy); if (dl > 1e-6) I = clip(I, -dy / dl, dx / dl, (-dy * A.x + dx * A.y) / dl + gVK, A.t); }
    if (I.length < 3) { loi.push('Vách vòm quá nhỏ (lọt lòng ≤ 0)'); return g; }
    const m = Math.floor((nt + 1) / 2), CHAN = nt > 0 && nt % 2 === 0, ang = [], thi = [], aHi = []; let yDC = 0;
    if (nt > 0) {
      for (let k = 0; k <= nt + 1; k++) ang[k] = k * Math.PI / (nt + 1);
      for (let k = 1; k <= nt; k++) { const cs = Math.cos(ang[k]), sn = Math.sin(ang[k]), q = ra(I, w / 2, 0, cs, sn); if (q.ie < 0) { loi.push('Không tính được đố tia ' + k); return g; }
        thi[k] = q.t; const A = I[q.ie], B = I[(q.ie + 1) % I.length], dx = B.x - A.x, dy = B.y - A.y, dl = Math.hypot(dx, dy); aHi[k] = VDeg(Math.abs(cs * dx + sn * dy) / dl);
        if (A.t === 2) aHi[k] = VGoc(w / 2 + thi[k] * cs, thi[k] * sn, cs, sn, w, yO, r - gVK); }
      if (CHAN) { const sn = Math.sin(ang[m]), tlo = gVK / sn, dl = thi[m] - tlo; if (dl <= 20) loi.push('Đố tia giữa quá ngắn (lọt lòng ' + ns(VR1(dl)) + ' mm) – giảm số tia hoặc tăng kích thước');
        const xa = ang[m] * 180 / Math.PI; cDo.push(VNew(VR1(dl + gVDL), 2, t('VM_TG'), 'T', VR1(xa), VR1(aHi[m]), t('VM_XDD') + ' ' + ns(VR1(90 - xa)) + t('VM_XDD2'))); }
      else cDo.push(VNew(VR1(thi[m] - gVK + gVDL), 1, t('VM_DD'), 'D', 90, VR1(aHi[m]), ''));
      for (let k = m - 1; k >= 1; k--) { const sn = Math.sin(ang[k]); let tlo = gVK / sn, tn = t('VM_APK'), xa = ang[k] * 180 / Math.PI;
        if (gVD / Math.sin(ang[k + 1] - ang[k]) > tlo) { tlo = gVD / Math.sin(ang[k + 1] - ang[k]); tn = t('VM_APD'); xa = (ang[k + 1] - ang[k]) * 180 / Math.PI; }
        const dl = thi[k] - tlo; if (dl <= 20) loi.push('Đố tia xiên ' + (m - k) + ' quá ngắn (lọt lòng ' + ns(VR1(dl)) + ' mm) – giảm số tia hoặc tăng kích thước');
        cDo.push(VNew(VR1(dl + gVDL), 2, t('VM_TX') + (m > 2 ? ' ' + (m - k) : ''), 'T', VR1(xa), VR1(aHi[k]), tn)); }
      if (coDC) { yDC = thi[1] * Math.sin(ang[1]); g.YDC = yDC;
        for (let j = 1; j <= m - 1; j++) { const xa = w / 2 + yDC * Math.cos(ang[j]) / Math.sin(ang[j]), ha = gVD / Math.sin(ang[j]), xb = w / 2 + yDC * Math.cos(ang[j + 1]) / Math.sin(ang[j + 1]), hb = gVD / Math.sin(ang[j + 1]), dl = (xa - ha) - (xb + hb);
          if (dl <= 20) loi.push('Đố dây cung đoạn ' + j + ' quá ngắn (lọt lòng ' + ns(VR1(dl)) + ' mm)');
          cDo.push(VNew(VR1(dl + gVDL), 2, t('VM_DC') + (m > 2 ? ' ' + j : ''), 'C', VR1(ang[j] * 180 / Math.PI), VR1(ang[j + 1] * 180 / Math.PI), '')); }
        if (CHAN) { const xa = w / 2 + yDC * Math.cos(ang[m]) / Math.sin(ang[m]), ha = gVD / Math.sin(ang[m]), dl = 2 * (xa - ha - w / 2); if (dl <= 20) loi.push('Đố dây cung giữa quá ngắn (lọt lòng ' + ns(VR1(dl)) + ' mm)');
          cDo.push(VNew(VR1(dl + gVDL), 1, t('VM_DCG'), 'C', VR1(ang[m] * 180 / Math.PI), VR1(ang[m + 1] * 180 / Math.PI), '')); } } }
    const nx = nt === 0 && xs ? xs.length : 0;
    for (let k = 1; k <= nx; k++) { const xl = xs[k - 1];
      if (xl - gVD <= gVK || xl + gVD >= w - gVK) { loi.push('Đố đứng ' + k + ' (tim ' + ns(VR1(xl)) + ') sát / ngoài khung'); return g; }
      const q1 = ra(I, xl - gVD, 0, 0, 1), q2 = ra(I, xl + gVD, 0, 0, 1), q = ra(I, xl, 0, 0, 1); if (q1.ie < 0 || q2.ie < 0 || q.ie < 0) { loi.push('Không tính được đố đứng ' + k); return g; }
      let dl = Math.min(q1.t, q2.t); if (dl - gVK <= 20) loi.push('Đố đứng ' + k + ' (tim ' + ns(VR1(xl)) + ') quá sát chân vòm (lọt lòng mặt ngắn ' + ns(VR1(dl - gVK)) + ' mm) – đổi vị trí chia');
      dl = Math.max(q1.t, q2.t) - gVK; const A = I[q.ie], B = I[(q.ie + 1) % I.length]; let cs = VDeg(Math.abs(B.y - A.y) / Math.hypot(B.x - A.x, B.y - A.y)); if (A.t === 2) cs = VGoc(xl, q.t, 0, 1, w, yO, r - gVK);
      cDo.push(VNew(VR1(dl + gVDL), 1, t('VM_DDX') + (nx > 1 ? ' ' + k : ''), 'D', 90, VR1(cs), '')); }
    if (nt === 0 && nx === 0) oKinh(co, cNep, I, 1, t('VM_O1'), r, loi);
    else if (nt === 0) { for (let j = 0; j <= nx; j++) { let U = I.map(p => Object.assign({}, p)); if (j >= 1) U = clip(U, 1, 0, xs[j - 1] + gVD, 10 + j); if (j < nx) U = clip(U, -1, 0, -(xs[j] - gVD), 11 + j); oKinh(co, cNep, U, 1, t('VM_OC') + ' ' + (j + 1), r, loi); } }
    else {
      for (let j = 0; j <= m - 1; j++) { const nh = coDC && j >= 1 ? 2 : 1;
        for (let h = 1; h <= nh; h++) { let U = I.map(p => Object.assign({}, p));
          if (j >= 1) U = clip(U, -Math.sin(ang[j]), Math.cos(ang[j]), -Math.sin(ang[j]) * w / 2 + gVD, 10 + j);
          U = clip(U, Math.sin(ang[j + 1]), -Math.cos(ang[j + 1]), Math.sin(ang[j + 1]) * w / 2 + gVD, 10 + j + 1);
          if (nh === 2) U = h === 1 ? clip(U, 0, -1, -(yDC - gVD), 9) : clip(U, 0, 1, yDC + gVD, 9);
          const tn = j === 0 ? t('VM_OQ') : nh === 1 ? t('VM_OG') + (m > 2 ? ' ' + j : '') : h === 1 ? t('VM_ODD') + (m > 2 ? ' ' + j : '') : t('VM_OTD') + (m > 2 ? ' ' + j : '');
          oKinh(co, cNep, U, 2, tn, r, loi); } }
      if (CHAN) { const nh = coDC ? 2 : 1;
        for (let h = 1; h <= nh; h++) { let U = I.map(p => Object.assign({}, p));
          U = clip(U, -Math.sin(ang[m]), Math.cos(ang[m]), -Math.sin(ang[m]) * w / 2 + gVD, 10 + m); U = clip(U, Math.sin(ang[m + 1]), -Math.cos(ang[m + 1]), Math.sin(ang[m + 1]) * w / 2 + gVD, 10 + m + 1);
          if (nh === 2) U = h === 1 ? clip(U, 0, -1, -(yDC - gVD), 9) : clip(U, 0, 1, yDC + gVD, 9);
          oKinh(co, cNep, U, 1, nh === 1 ? t('VM_OM') : h === 1 ? t('VM_OMD') : t('VM_OMT'), r, loi); }
        if (nt === 2 && coDC && co.length) { const k = co[co.length - 1]; cb.push('Tia@2 + dây cung: ô giữa trên dây cung mảnh (kính ' + k.KW + ' x ' + k.KH + ') – kiểm tra lại hoặc bỏ dây cung'); } } }
    g.O = O; g.I = I; return g; }

  // L93_VomTS: đọc + kiểm thông số vòm (p.VOM, p.VG)
  function vomTS(d, p, loi, cb) { const ten = 'fix trên vòm', w = p.W, lv = []; p.VOM = true;
    const f = so(d.vom_f); if (!isFinite(f)) lv.push(ten + ': cao vòm f phải là số');
    if (!p.CFT) lv.push(ten + ': nhập CAO FIX TRÊN (= cao chân vòm + cao vòm f)');
    const coDC = String(d.vom_dc || '') === '1'; let hC = 0, nt = 0, xs = [];
    if (!lv.length && w > 0) { hC = p.FT - f;
      if (f <= 0) lv.push(ten + ': cao vòm f phải > 0');
      if (f > w / 2 + 0.01) lv.push(ten + ': cao vòm f = ' + ns(f) + ' > W / 2 = ' + ns(w / 2) + ' (vượt bán nguyệt) – chưa có quy ước');
      if (hC < -0.01) lv.push(ten + ': cao vòm f (' + ns(f) + ') > cao fix trên (' + ns(p.FT) + ')');
      if (hC > 0.01 && hC < 100) lv.push(ten + ': cao chân vòm = fix trên − f = ' + ns(hC) + ': phải = 0 hoặc ≥ 100 mm');
      if (hC < 0.01) hC = 0; }
    let s = String(d.ftc_d || '').trim(); if (/^kh/i.test(s)) s = '';
    if (/^tia@/i.test(s)) { const x = s.slice(4).trim(); if (!isFinite(+x) || x === '') lv.push(ten + ': số đố tia ghi Tia@ + số tia 1, 2, 3…, ví dụ Tia@3'); else if (+x !== Math.floor(+x) || +x < 1 || +x > 15) lv.push(ten + ': số đố tia ghi Tia@ + số tia 1, 2, 3… tối đa 15'); else nt = +x; }
    else if (s && w > 0) xs = timDo(s, w, ten + ' chia đố đứng', lv);
    if (coDC && nt < 2) lv.push(ten + ': đố dây cung cần toả tia Tia@2 trở lên');
    p.VF = f; p.VHC = hC; p.VNT = nt;
    if (!lv.length && w > 0) { const g = vomHH(w, hC, f, nt, coDC, xs, lv, cb); if (!lv.length) p.VG = g; }
    lv.forEach(m => loi.push(m)); }

  // L93_FhTS
  function fhTS(d, p, loi) { p.FH = false; const vt = String(d.fh_vt || '').toUpperCase(), a = d.fh_rd, b = d.fh_rt;
    if (!vt && (a === '' || a == null) && (b === '' || b == null)) return; const ten = 'fix hông';
    if (vt !== 'T' && vt !== 'P') { loi.push(ten + ': chọn VỊ TRÍ Trái / Phải (nhìn từ ngoài)'); return; }
    p.FHV = vt; const rd = so(a); if (!isFinite(rd) || a === '' || a == null) { loi.push(ten + ': nhập RỘNG DƯỚI (mm)'); return; }
    let rt = rd; if (!(b === '' || b == null)) { rt = so(b); if (!isFinite(rt)) { loi.push(ten + ': RỘNG TRÊN phải là số (trống = bằng rộng dưới)'); return; } }
    if (rd < 100 || rt < 100) { loi.push(ten + ': rộng dưới / rộng trên phải ≥ 100 mm'); return; }
    if (p.VOM) { loi.push(ten + ' ghép vòm fix trên: CHỜ XÁC NHẬN (macro anh Hậu chưa có)'); return; }
    const h = p.H; if (!(h > 0)) return; const dx = rd - rt, lx = Math.sqrt(h * h + dx * dx), hx = 13.5 * lx / h, tb = rd - dx * 13.5 / h - hx - 13.5, tt = rt + dx * 13.5 / h - hx - 13.5;
    if (tb < 50 || tt < 50) { loi.push(ten + ': thông thủy ngang (dưới ' + ns(VR1(tb)) + ' / trên ' + ns(VR1(tt)) + ') < 50 mm'); return; }
    Object.assign(p, { FH: true, FHD: rd, FHT: rt, FHX: lx, FHB: tb, FHTT: tt, FHAB: VDeg(dx / lx) }); }

  /* Chạy phần mở rộng: gọi trong he93.js sau L9K. g = ctx chung, out = kết quả, chay(khoi, ctx) */
  function chayFixVaVom(p, g, chay) {
    const fixCtx = (vH, vt, lo, c) => { const base = Object.assign({}, g, { W: p.W, H: vH, NC: p.NC, NC2: 2 * p.NC, NCM: p.NC - 1, N: 1, R3: p.NC === 3 ? '1' : '0', VT: vt, LOAI: lo, CH: '0', CDD: '0', CDN: '0', NDD: '0', NDN: '0', LDD: '0', LDN: '0' });
      if (!c || !c.CH) { chay(['L9F'], base); return; }
      const k = fixChia(p, vH, c); chay(['L9F'], Object.assign(base, k.L9F));
      k.O.forEach(o => chay(['L9O'], Object.assign({}, g, { W: o.W, H: o.H, NC: o.NC, N: 1, VT: vt, LOAI: lo, CH: '1' })));
      k.N.forEach(o => chay(['L9N'], Object.assign({}, g, { W: o.W, H: o.H, NC: o.NC, N: 1, VT: vt, LOAI: lo, CH: '1' }))); };
    if (p.CFT) { if (p.VOM) chayVom(p, g, chay); else fixCtx(p.FT, 'fix trên', 'T', p.DT); }
    if (p.CFD) fixCtx(p.FD, 'fix dưới', 'D', p.DD);
    if (p.FH) { const fDu = p.FHD, fTr = Math.abs(p.FHT - p.FHD) < 0.01 ? fDu : p.FHT, fXi = fTr === fDu ? p.H : Math.sqrt(p.H * p.H + (fDu - fTr) ** 2);
      chay(['F9H'], Object.assign({}, g, { W: fDu, L1: fTr, L2: fXi, H: p.H, N: 1, VT: 'fix hông', NN: ns(VR1(p.FHAB)), ND: ns(VR1(180 - p.FHAB)) })); } }
  function chayVom(p, g, chay) { const G = p.VG, hC = p.VHC, r = G.R, pr = G.PR, aSt = hC > 0 ? 180 - pr * 180 / Math.PI : 90 - pr * 180 / Math.PI, W = p.W;
    const vF = hC > 0 ? p.FT - hC : p.FT, vR = (W * W / 4 + vF * vF) / (2 * vF), arcE = 2 * vR * Math.asin(Math.min(1, W / (2 * vR)));
    let nDo = 0, lDo = 0; G.DO.forEach(x => { nDo += x.SL; lDo += x.L * x.SL; });
    chay(['V9'], Object.assign({}, g, { VC: hC > 0 ? '1' : '0', W, H: '', HD: hC > 0 ? hC : 0, L1: arcE + (hC > 0 ? 2 * hC : 0) + 600, L2: arcE, LC: VR1(r), ND: VR1(aSt), VT: 'fix trên vòm', NDD: String(nDo), CDD: nDo > 0 ? '1' : '0',
      R3: p.NC === 3 ? '1' : '0', LDD: (p.NC === 3 ? (W - 40) + W : (W - 36) + W) + (hC > 0 ? 2 * hC : 0) + arcE + VR1(lDo), N: 1, NC: p.NC }));
    G.DO.forEach(x => chay(['V9D'], Object.assign({}, g, { N: x.SL, LOAI: x.LOAI, L1: x.L, VT: x.VT, NN: x.NN, ND: x.ND, L2: x.L2 })));
    G.CO.forEach(x => chay(['V9O'], Object.assign({}, g, { N: x.SL, W: x.KW, H: x.KH, VT: x.VT })));
    G.NEP.forEach(x => chay(['V9N'], Object.assign({}, g, { N: x.SL, LOAI: x.LOAI, L1: x.L, VT: x.VT, NN: x.NN, ND: x.ND, LC: x.LC, L2: x.LT }))); }

  /* thongSo bổ sung (gọi cuối thongSo của he93.js): chia fix, vòm, fix hông */
  function thongSoMR(d, p, loi, cb) { p.VOM = false;
    if (d.vom_f !== '' && d.vom_f != null) { p.DT = { CH: false }; vomTS(d, p, loi, cb); }
    else if (/^tia@/i.test(String(d.ftc_d || '').trim())) { loi.push('Chia Tia@ chỉ dùng cho fix trên vòm: nhập CAO VÒM f'); p.DT = { CH: false }; }
    else p.DT = chia(d, p, 'T', loi);
    p.DD = chia(d, p, 'D', loi);
    fhTS(d, p, loi); }

  root.ADPHe93MR = { thongSoMR, chayFixVaVom, fixChia, chia, timDo, vomHH };
})(typeof window !== 'undefined' ? window : globalThis);
