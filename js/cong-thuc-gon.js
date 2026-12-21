/* CÔNG THỨC GỌN + LIÊN KẾT (anh dặn 21/12/2026: "luôn rà soát đối chiếu và phản biện để xây dựng công thức chuẩn nhất, ngắn gọn nhất, khoa học nhất").
 * Chỉ là lớp HIỂN THỊ / ĐỀ XUẤT – không đổi công thức tính (file anh Hậu giữ nguyên; sửa thật qua nút ƒ Hệ).
 *   gon(ct)          : biểu thức tuyến tính → dạng rút gọn hằng số, vd "{H}-20*2-5*2" → "H − 50"; "({W}-126)/3" → "(W − 126) / 3"
 *   lienKet(ds)      : ds = [{id, ct, ten}] cùng bộ → với mỗi thanh tìm thanh khác có cùng phần biến, chênh hằng số nhỏ nhất → "[R:S_CN] − 152"
 * Không tuyến tính (ROUNDUP, MAX, biến × biến…) → trả null, giữ nguyên công thức gốc. */
(function (root) {
  'use strict';
  // parser: số, {BIEN}, [R:ID] / [N:ID] / [V:ID], + − * / ( ) → {a: {atom: hệ số}, c: hằng}
  function parse(s) { s = String(s || '').split('||')[0].trim().replace(/^=/, ''); if (!s) return null; let i = 0;
    const sp = () => { while (s[i] === ' ') i++; };
    const lin = (a, c) => ({ a, c }), add = (x, y, k) => { const a = Object.assign({}, x.a); for (const t in y.a) a[t] = (a[t] || 0) + k * y.a[t]; for (const t in a) if (Math.abs(a[t]) < 1e-12) delete a[t]; return lin(a, x.c + k * y.c); };
    const sc = (x, k) => { const a = {}; for (const t in x.a) a[t] = x.a[t] * k; return lin(a, x.c * k); }, laSo = x => !Object.keys(x.a).length;
    function prim() { sp(); const ch = s[i];
      if (ch === '(') { i++; const v = expr(); sp(); if (s[i] !== ')') throw 0; i++; return v; }
      if (ch === '-') { i++; return sc(prim(), -1); } if (ch === '+') { i++; return prim(); }
      if (ch === '{') { const j = s.indexOf('}', i); if (j < 0) throw 0; const t = s.slice(i, j + 1); i = j + 1; return lin({ [t]: 1 }, 0); }
      if (ch === '[') { const j = s.indexOf(']', i); if (j < 0) throw 0; const t = s.slice(i, j + 1); i = j + 1; return lin({ [t]: 1 }, 0); }
      const m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i)); if (m) { i += m[0].length; return lin({}, parseFloat(m[0].replace(',', '.'))); }
      throw 0; }
    function term() { let v = prim(); for (;;) { sp(); const ch = s[i]; if (ch !== '*' && ch !== '/') return v; i++; const w = prim();
        if (ch === '*') { if (laSo(w)) v = sc(v, w.c); else if (laSo(v)) v = sc(w, v.c); else throw 0; } else { if (!laSo(w) || !w.c) throw 0; v = sc(v, 1 / w.c); } } }
    function expr() { let v = term(); for (;;) { sp(); const ch = s[i]; if (ch !== '+' && ch !== '-') return v; i++; v = add(v, term(), ch === '+' ? 1 : -1); } }
    try { const v = expr(); sp(); return i === s.length ? v : null; } catch (e) { return null; } }
  const tenAtom = t => t[0] === '{' ? t.slice(1, -1) : t;
  const so = v => { const r = Math.round(v * 1000) / 1000; return String(r).replace('.', ','); };
  // dạng chữ: nếu mọi hệ số cùng 1/k (k nguyên ≥ 2) → "(… ) / k"
  function chu(L) { const ks = Object.keys(L.a); if (!ks.length) return so(L.c);
    const inv = ks.map(t => 1 / L.a[t]), k = inv[0];
    if (ks.length && inv.every(x => Math.abs(x - k) < 1e-9) && Math.abs(k - Math.round(k)) < 1e-9 && Math.round(k) >= 2) { const kk = Math.round(k), c = L.c * kk;
      return '(' + ks.map((t, j) => (j ? ' + ' : '') + tenAtom(t)).join('') + (Math.abs(c) > 1e-9 ? (c < 0 ? ' − ' : ' + ') + so(Math.abs(c)) : '') + ') / ' + kk; }
    let s = ''; ks.forEach((t, j) => { const h = L.a[t], dau = h < 0 ? ' − ' : j ? ' + ' : '', ah = Math.abs(h); s += dau + (Math.abs(ah - 1) < 1e-9 ? '' : so(ah) + '·') + tenAtom(t); });
    if (Math.abs(L.c) > 1e-9) s += (L.c < 0 ? ' − ' : ' + ') + so(Math.abs(L.c)); return s; }
  function gon(ct) { const L = parse(ct); return L ? { L, chu: chu(L) } : null; }
  const khoaBien = L => Object.keys(L.a).sort().map(t => t + '*' + Math.round(L.a[t] * 1e6)).join('|');
  // liên kết: thanh i = thanh j + c (cùng phần biến); chọn |c| nhỏ nhất, chỉ đề xuất khi |c| < |hằng gốc| (gọn hơn) hoặc c = 0 (= dài thanh khác)
  function lienKet(ds) { const g = ds.map(x => ({ x, G: gon(x.ct) })), out = {};
    g.forEach(({ x, G }, i) => { if (!G || !Object.keys(G.L.a).length) return; let best = null;
      g.forEach(({ x: y, G: H }, j) => { if (i === j || !H || y.id === x.id || khoaBien(H.L) !== khoaBien(G.L)) return; const c = G.L.c - H.L.c; if (!best || Math.abs(c) < Math.abs(best.c)) best = { id: y.id, ten: y.ten, c }; });
      if (best && (Math.abs(best.c) < 1e-9 || Math.abs(best.c) < Math.abs(G.L.c) - 1e-9)) out[x.id] = Object.assign(best, { chu: '[R:' + best.id + ']' + (Math.abs(best.c) < 1e-9 ? '' : (best.c < 0 ? ' − ' : ' + ') + so(Math.abs(best.c))) }); });
    return out; }
  root.ADPCtGon = { parse, gon, lienKet, chu };
})(typeof window !== 'undefined' ? window : globalThis);
