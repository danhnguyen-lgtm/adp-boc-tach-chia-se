/* ADP Bóc Tách PM - nhập file Excel khai báo cửa, file mẫu, bản vẽ đính kèm và đối soát BOQ.
 * Đọc .xlsx trong trình duyệt (giải nén ZIP bằng DecompressionStream), không cần thư viện ngoài.
 * Đọc bản vẽ TỰ ĐỘNG (PDF/CAD -> danh sách cửa) cần dịch vụ máy chủ / AI: CHƯA bật ở bản thử; hiện nhập BOQ từ bản vẽ bằng Excel hoặc gõ tay.
 */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- đọc xlsx ----------
  async function inflate(u8) {
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter(); w.write(u8); w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  async function unzip(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf), out = {};
    let e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Không phải file .xlsx (không thấy cấu trúc ZIP).');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP hỏng.');
      const met = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      const lnl = dv.getUint16(off + 26, true), lel = dv.getUint16(off + 28, true), ds = off + 30 + lnl + lel, raw = u.subarray(ds, ds + csz);
      out[name] = { met, raw };
      p += 46 + nl + el + cl;
    }
    const get = async nm => { const f = out[nm]; if (!f) return null; const b = f.met === 0 ? f.raw : await inflate(f.raw); return new TextDecoder().decode(b); };
    return { get, names: Object.keys(out) };
  }
  const colIdx = r => { let n = 0; for (const ch of r.replace(/[0-9]/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const xmlText = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  async function docXlsx(buf) {
    const z = await unzip(buf), sheets = {};
    const wb = await z.get('xl/workbook.xml'), rels = await z.get('xl/_rels/workbook.xml.rels');
    if (!wb) throw new Error('Thiếu xl/workbook.xml');
    const ss = [], sst = await z.get('xl/sharedStrings.xml');
    if (sst) for (const m of sst.matchAll(/<si>([\s\S]*?)<\/si>/g)) ss.push(xmlText([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
    const rmap = {}; for (const m of (rels || '').matchAll(/<Relationship\b[^>]*>/g)) { const id = (m[0].match(/\bId="([^"]+)"/) || [])[1], t = (m[0].match(/\bTarget="([^"]+)"/) || [])[1]; if (id) rmap[id] = t; }
    for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
      const nm = xmlText((m[0].match(/\bname="([^"]*)"/) || [])[1] || ''), rid = (m[0].match(/\br:id="([^"]+)"/) || [])[1];
      let tg = rmap[rid]; if (!tg) continue; tg = tg.replace(/^\//, ''); if (!tg.startsWith('xl/')) tg = 'xl/' + tg;
      const x = await z.get(tg); if (!x) continue;
      const rows = [];
      for (const rm of x.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const rn = Number((rm[0].match(/\br="(\d+)"/) || [])[1]) - 1, row = rows[rn] = rows[rn] || [];
        for (const cm of (rm[1] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const at = cm[1], ref = (at.match(/\br="([A-Z]+\d+)"/) || [])[1], t = (at.match(/\bt="([^"]+)"/) || [])[1]; if (!ref) continue;
          const body = cm[2] || ''; let v = '';
          if (t === 's') v = ss[Number((body.match(/<v>([\s\S]*?)<\/v>/) || [])[1])] || '';
          else if (t === 'inlineStr') v = xmlText([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(y => y[1]).join(''));
          else { v = xmlText((body.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || ''); if (t === 'str') v = v; }
          row[colIdx(ref)] = v;
        }
      }
      sheets[nm] = Array.from(rows, r => r || []);
    }
    return sheets;
  }

  // ---------- cột khai báo ----------
  const CAC_COT = [
    ['ky_hieu', 'KÝ HIỆU'], ['loai', 'LOẠI (SL5 / SQ / DQ / LUOI)'], ['w', 'RỘNG W'], ['h', 'CAO H'], ['nc', 'SỐ CÁNH'], ['sl', 'SỐ LƯỢNG'], ['he', 'HỆ'], ['doday', 'ĐỘ DÀY NHÔM'], ['kinh', 'LOẠI KÍNH'], ['pk', 'HÃNG PK'],
    ['mo', 'CHIỀU MỞ (RA / VAO)'], ['sh', 'HẤT (0 / 1)'], ['yd', 'TIM ĐỐ NGANG'], ['vd_loai', 'VẬT LIỆU Ô DƯỚI (PANO / LOUVER / TAM)'], ['vd_tham', 'BƯỚC / ĐỘ DÀY / HƯỚNG'], ['c1', 'CHIA CỘT TRÊN'], ['r1', 'CHIA Ô ĐỨNG TRÊN'], ['c2', 'CHIA CỘT DƯỚI'], ['r2', 'CHIA Ô ĐỨNG DƯỚI'],
    ['luoi', 'LƯỚI (hàng cách /, ô cách ,)'], ['cot', 'RỘNG CÁC CỘT (cách ;)'], ['hang', 'CAO CÁC HÀNG (cách ;)'], ['noi_cot', 'NỐI GIỮA CỘT (cách ;)'], ['noi_hang', 'NỐI GIỮA HÀNG (cách ;)'], ['khoi', 'KHỐI (A=F cs==2 | D=DQ nc=1 yd=900)'], ['ghi_chu', 'GHI CHÚ'],
  ];
  const chuanH = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toUpperCase().replace(/\(.*$/, '').replace(/[^A-Z0-9]/g, '');
  const MAP = {}; CAC_COT.forEach(([k, t]) => { MAP[chuanH(t)] = k; });
  Object.assign(MAP, { LOAI: 'loai', RONG: 'w', CAO: 'h', RONGW: 'w', CAOH: 'h', SOCANH: 'nc', SL: 'sl', SOLUONG: 'sl', DODAYNHOM: 'doday', LOAIKINH: 'kinh', HANGPK: 'pk', CHIEUMO: 'mo', HAT: 'sh', TIMDONGANG: 'yd', KYHIEU: 'ky_hieu', MA: 'ky_hieu', GHICHU: 'ghi_chu' });

  const sp = (s, c) => String(s == null ? '' : s).split(c).map(x => x.trim());
  function loiNhapSo(v) { const t = String(v == null ? '' : v).trim().replace(',', '.'); return t === '' ? NaN : Number(t); }

  // 1 dòng (object theo khóa) -> bộ cửa + danh sách lỗi / cảnh báo
  function dongThanhCua(o, P, ctx) {
    const loi = [], ghi = [], d = { id: 'c' + Math.random().toString(36).slice(2, 9), sl: 1, he: P.he, doday: P.doday, kinh: P.kinh, pk: P.pk, mo: 'RA', sh: '0', ci: '0', dn: '0', ghi_chu: '' };
    d.ky_hieu = String(o.ky_hieu || '').trim();
    if (!d.ky_hieu) loi.push('thiếu KÝ HIỆU');
    if (o.__loi) { loi.push(o.__loi); return { door: d, loi, ghi }; }
    d.loai = String(o.loai || '').trim().toUpperCase();
    if (!ctx.E.LOAI[d.loai]) loi.push('LOẠI "' + (o.loai || '') + '" không hợp lệ (SL5 / SQ / DQ / LUOI)');
    d.w = loiNhapSo(o.w); d.h = loiNhapSo(o.h);
    if (!(d.w > 0)) loi.push('RỘNG W phải là số > 0'); if (!(d.h > 0)) loi.push('CAO H phải là số > 0');
    const sl = loiNhapSo(o.sl); if (o.sl !== '' && o.sl != null) { if (sl >= 1) d.sl = Math.round(sl); else loi.push('SỐ LƯỢNG phải >= 1'); }
    if (o.he) { d.he = String(o.he).trim().toUpperCase(); if (d.he !== '55' && !(P.he_list || []).some(h => h.id === d.he)) loi.push('HỆ "' + d.he + '" chưa khai báo (tab Hệ nhôm)'); }
    if (o.doday) { const t = String(loiNhapSo(o.doday)); if (!['1.2', '1.4', '1.6', '1.8', '2'].includes(t)) loi.push('ĐỘ DÀY NHÔM "' + o.doday + '" không có (1.2 / 1.4 / 1.6 / 1.8 / 2)'); else d.doday = t; }
    if (o.kinh) { const k = ctx.kinhList.find(x => x.toLowerCase() === String(o.kinh).trim().toLowerCase()); if (k) d.kinh = k; else ghi.push('LOẠI KÍNH "' + o.kinh + '" không có trong DM GIA — dùng kính mặc định'); }
    if (o.pk) { const k = String(o.pk).trim().toUpperCase(); if (['KINLONG', 'DRAHO', 'CMECH'].includes(k)) d.pk = k; else ghi.push('HÃNG PK "' + o.pk + '" không có — dùng mặc định'); }
    if (o.ghi_chu) d.ghi_chu = String(o.ghi_chu);
    if (d.loai === 'SL5') d.nc = 2;
    else if (d.loai === 'SQ' || d.loai === 'DQ') {
      const nc = loiNhapSo(o.nc); d.nc = nc >= 1 ? nc : 1;
      if (o.mo) d.mo = String(o.mo).trim().toUpperCase() === 'VAO' ? 'VAO' : 'RA';
      if (d.loai === 'SQ' && String(o.sh).trim() === '1') d.sh = '1';
      if (d.loai === 'DQ') {
        if (o.yd !== '' && o.yd != null) d.yd = loiNhapSo(o.yd);
        const v = String(o.vd_loai || '').trim().toUpperCase(); if (v) d.vd_loai = v;
        if (o.vd_tham !== '' && o.vd_tham != null) d.vd_tham = String(o.vd_tham).trim();
        for (const k of ['c1', 'r1', 'c2', 'r2']) if (o[k]) d[k] = String(o[k]).trim();
      }
    } else if (d.loai === 'LUOI') {
      d.nc = 1;
      const ce = sp(o.luoi, '/').filter(Boolean).map(r => sp(r, ',').map(x => x.toUpperCase()));
      if (!ce.length) loi.push('LƯỚI trống (vd F1,D1/S1,S1)');
      const nc = ce.length ? ce[0].length : 0;
      if (ce.some(r => r.length !== nc)) loi.push('LƯỚI: các hàng phải có cùng số ô');
      const cot = o.cot === '' || o.cot == null ? [] : sp(o.cot, ';'), hang = o.hang === '' || o.hang == null ? [] : sp(o.hang, ';');
      d.luoi = { cells: ce, cols: Array.from({ length: nc }, (_, i) => ({ w: cot[i] || '' })), rows: ce.map((_, i) => ({ h: hang[i] || '' })), jc: Array.from({ length: Math.max(0, nc - 1) }, (_, i) => (sp(o.noi_cot, ';')[i] || 'C3740B').toUpperCase()), jr: Array.from({ length: Math.max(0, ce.length - 1) }, (_, i) => (sp(o.noi_hang, ';')[i] || 'C3740B').toUpperCase()), blocks: {} };
      for (const it of String(o.khoi || '').split(/\s+\|\s+|\r?\n/).map(x => x.trim()).filter(Boolean)) {
        const tk = it.split(/\s+/), [lb, lo] = tk[0].split('='); if (!lb || !lo) { loi.push('KHỐI "' + it + '" sai dạng (A=F cs==2)'); continue; }
        const b = { loai: lo.toUpperCase() };
        for (const t of tk.slice(1)) { const i = t.indexOf('='); if (i > 0) b[t.slice(0, i).toLowerCase()] = t.slice(i + 1); }
        if (b.nc) b.nc = Number(b.nc);
        d.luoi.blocks[lb.toUpperCase()] = b;
      }
      for (const l of new Set(ce.flat())) if (!d.luoi.blocks[l]) d.luoi.blocks[l] = { loai: 'F' };
    }
    return { door: d, loi, ghi };
  }

  // ---------- sheet NHAP của file gốc (BOCTACH-BAOGIA.TEMPLATE): mỗi bộ = dòng đầu có KÝ HIỆU + các dòng khối bên dưới ----------
  const khong = s => chuanH(s);
  const LOAI_KHOI = { VACHKINHCODINH: 'F', CUABANLESAN2CANH: 'BLS2' };
  function maKhoi(t) {
    const k = khong(t);
    if (LOAI_KHOI[k]) return LOAI_KHOI[k];
    let m = k.match(/^CUADIMOQUAY(\d)CANH$/); if (m) return 'DQ' + m[1];
    m = k.match(/^CUASOMOQUAY(\d)CANH$/); if (m) return 'SQ' + m[1];
    if (/^(F|DQ\d|SQ\d|BLS2|SH1)$/.test(k)) return k;
    return null;
  }
  const so = v => { const t = String(v == null ? '' : v).trim().replace(',', '.'); return t === '' ? null : Number(t); };
  const sMo = v => { const k = khong(v); return k === 'MOVAO' || k === 'VAO' || k === 'TRONG' ? 'VAO' : (k === 'MORA' || k === 'RA' || k === 'NGOAI' ? 'RA' : ''); };
  const sBl = v => { const k = khong(v); return k === 'TRAI' || k === 'T' ? 'T' : (k === 'PHAI' || k === 'P' ? 'P' : ''); };
  const coFT = v => ['CO', '1', 'FT', 'TRUE'].includes(khong(v));
  // chuỗi BỐ CỤC (vd F(490.5,R:2455)+DQ1-RA-T(H2394.5,FT)) -> danh sách khối
  function parseBoCuc(s) {
    return String(s).replace(/\s+/g, '').split('+').filter(Boolean).map(tok => {
      const p = tok.indexOf('('), head = p >= 0 ? tok.slice(0, p) : tok, args = p >= 0 ? tok.slice(p + 1).replace(/\)$/, '') : '';
      const b = { loai: '', n: 1, wf: '', hc: '', ft: false, cs: '', rs: '', mo: 'RA', bl: 'T', sh: '0', nc: 1 };
      let hd = head; const st = hd.indexOf('*'); if (st >= 0) { b.n = Math.max(1, Math.round(Number(hd.slice(st + 1)) || 1)); hd = hd.slice(0, st); }
      const sp2 = hd.split('-'), c0 = sp2[0].toUpperCase();
      if (c0 === 'F') b.loai = 'F';
      else if (c0 === 'BLS2') { b.loai = 'BLS2'; b.nc = 2; }
      else if (c0 === 'SH1') { b.loai = 'SQ'; b.nc = 1; b.sh = '1'; }
      else if (/^(DQ|SQ)\d$/.test(c0)) { b.loai = c0.slice(0, 2); b.nc = Number(c0[2]); b.mo = sMo(sp2[1]) || 'RA'; b.bl = sBl(sp2[2]) || 'T'; }
      else b.loai = '?' + c0;
      for (const a of args.split(',').filter(Boolean)) {
        if (a === 'FT') b.ft = true; else if (a.startsWith('C:')) b.cs = a.slice(2); else if (a.startsWith('R:')) b.rs = a.slice(2);
        else if (a.startsWith('LL')) b.rs = a.slice(2); else if (/^H\d/.test(a)) b.hc = a.slice(1); else if (/^W\d/.test(a)) b.wf = a.slice(1); else if (/^[\d.]+$/.test(a)) b.wf = a;
      }
      return b;
    });
  }
  const khoiTuDong = (r, c) => { // dòng khối (cột K:S) -> chuỗi bố cục, như macro GhepBoCuc
    const lk = maKhoi(r[c.loaikhoi]); if (!lk) return { loi: 'LOẠI KHỐI "' + (r[c.loaikhoi] || '') + '" chưa có quy tắc' };
    let s = lk, a = [];
    if (lk === 'F') { const m = so(r[c.module]); if (m > 1) s += '*' + m; const w = so(r[c.rong]); if (w) a.push(w); if (String(r[c.chiacot] || '').trim()) a.push('C:' + String(r[c.chiacot]).replace(/\s+/g, '')); if (String(r[c.chiaodung] || '').trim()) a.push('R:' + String(r[c.chiaodung]).replace(/\s+/g, '')); }
    else {
      if (lk !== 'BLS2') { const mo = sMo(r[c.huong]), bl = sBl(r[c.banle]); if (!mo) return { loi: 'thiếu HƯỚNG MỞ' }; if (!bl) return { loi: 'thiếu BẢN LỀ' }; s += '-' + mo + '-' + bl; }
      const w = so(r[c.rong]); if (w) a.push('W' + w);
      if (coFT(r[c.fix])) { const hc = so(r[c.caoo]); if (!hc) return { loi: 'có FIX TRÊN thì phải nhập CAO Ô CỬA' }; a.push('H' + hc, 'FT'); if (String(r[c.chiacot] || '').trim()) a.push('C:' + String(r[c.chiacot]).replace(/\s+/g, '')); }
    }
    return { s: s + (a.length ? '(' + a.join(',') + ')' : '') };
  };
  function blocksSangO(bl, bo) { // danh sách khối -> dòng kiểu PM (loai DQ / SQ / LUOI)
    const o = { loai: '', w: bo.w, h: bo.h };
    if (bl.some(b => b.loai[0] === '?')) throw new Error('khối "' + bl.find(b => b.loai[0] === '?').loai.slice(1) + '" chưa có quy tắc');
    if (bl.some(b => b.loai === 'BLS2')) throw new Error('cửa bản lề sàn (BLS2) chưa hỗ trợ trong PM');
    if (bl.length === 1 && bl[0].loai !== 'F' && !bl[0].ft) { // cửa đứng riêng: dùng loại DQ / SQ thường
      const b = bl[0]; o.loai = b.loai; o.nc = b.nc; o.mo = b.mo; if (b.sh === '1') o.sh = '1';
      if (b.bl) o.ghi_chu = 'Bản lề: ' + (b.bl === 'T' ? 'Trái' : 'Phải') + ' (nhìn từ ngoài)';
      return o;
    }
    const hasFT = bl.some(b => b.ft), HC = (bl.find(b => b.ft) || {}).hc;
    const cols = [], rowTop = [], rowBot = [], blocks = {}, jc = [], gc = [];
    let ci = 0, n = 0;
    for (const b of bl) for (let k = 0; k < b.n; k++) {
      n++; const lb = String.fromCharCode(64 + ++ci);
      if (ci > 26) throw new Error('quá 26 ô');
      if (b.loai === 'F') { rowTop.push(lb); rowBot.push(lb); blocks[lb] = { loai: 'F' }; if (b.cs) blocks[lb].cs = b.cs; if (b.rs) blocks[lb].rs = b.rs; }
      else { const lt = lb + 'T', ld = lb; if (hasFT && b.ft) { rowTop.push('FT' + ci); blocks['FT' + ci] = { loai: 'F' }; if (b.cs) blocks['FT' + ci].cs = b.cs; } else rowTop.push(hasFT ? ld : ld); rowBot.push(ld); blocks[ld] = { loai: b.loai, nc: b.nc, mo: b.mo, sh: b.sh }; }
      cols.push(b.wf || ''); gc.push(b.loai === 'F');
    }
    for (let i = 0; i < gc.length - 1; i++) jc.push(gc[i] && gc[i + 1] ? 'C3740' : 'C3740B');
    if (hasFT) {
      // cột có cửa không FT trong bộ có FT: ô trên là chính khối đó (đã gán ở trên) — cảnh báo bằng ghi chú
      o.luoi = rowTop.join(',') + '/' + rowBot.join(','); o.hang = ';' + HC;
    } else o.luoi = rowBot.join(',');
    o.loai = 'LUOI'; o.cot = cols.join(';'); o.noi_cot = jc.join(';');
    o.khoi = Object.entries(blocks).map(([k, v]) => k + '=' + v.loai + Object.entries(v).filter(([kk, vv]) => kk !== 'loai' && vv !== '' && vv != null && !(kk === 'sh' && vv === '0') && !(kk === 'mo' && vv === 'RA' && v.loai === 'F')).map(([kk, vv]) => ' ' + kk + '=' + vv).join('')).join(' | ');
    return o;
  }
  function docNhapGoc(rows, h) {
    const H = rows[h].map(chuanH), ix = (...p) => H.findIndex(x => p.some(q => x.startsWith(q)));
    const c = { ky: ix('KYHIEU'), sl: ix('SL'), w: H.findIndex(x => x === 'W'), h: H.findIndex(x => x === 'H'), he: ix('HE'), doday: ix('DODAY'), kinh: ix('LOAIKINH'), pk: ix('HANGPK'), loaikhoi: ix('LOAIKHOI'), module: ix('SOMODULE'), rong: ix('RONGKHOI'), chiacot: ix('CHIACOT'), chiaodung: ix('CHIAODUNG'), huong: ix('HUONGMO'), banle: ix('BANLE'), caoo: ix('CAOOCUA'), fix: ix('FIXTREN'), boc: ix('BOCUC') };
    const out = []; let cur = null;
    const dong = () => { if (!cur) return; const { head, ds, dong: dn } = cur; cur = null; const o = { ky_hieu: head[c.ky], sl: head[c.sl], w: head[c.w], h: head[c.h], he: String(head[c.he] || '').replace(/^\s*H[ỆE]\s*/i, ''), doday: head[c.doday], kinh: head[c.kinh], pk: head[c.pk] };
      let bl, loi = '';
      try {
        const strs = []; for (const r of ds) { const k = khoiTuDong(r, c); if (k.loi) throw new Error('dòng ' + r.__dong + ': ' + k.loi); strs.push(k.s); }
        const s = strs.length ? strs.join('+') : String(head[c.boc] || '').trim();
        if (!s) throw new Error('chưa chọn LOẠI KHỐI (hoặc nhập BỐ CỤC)');
        Object.assign(o, blocksSangO(parseBoCuc(s), o)); o.sl = head[c.sl]; o.ky_hieu = head[c.ky];
      } catch (e) { loi = e.message; o.loai = ''; o.__loi = loi; }
      out.push({ o, dong: dn });
    };
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i]; if (!r) continue; r.__dong = i + 1;
      const kyh = String(r[c.ky] || '').trim(), coKhoi = String(r[c.loaikhoi] || '').trim() !== '';
      if (!kyh && !coKhoi && !String(r[c.boc] || '').trim()) continue;
      if (kyh) { dong(); cur = { head: r, ds: coKhoi ? [r] : [], dong: i + 1 }; }
      else if (cur) { if (coKhoi) cur.ds.push(r); } else out.push({ o: { __loi: 'dòng khối không nằm dưới bộ nào (dòng đầu của bộ phải có KÝ HIỆU)' }, dong: i + 1 });
    }
    dong();
    return out;
  }

  function docBang(rows) {
    // tìm dòng tiêu đề: dòng đầu có chứa KÝ HIỆU
    let h = rows.findIndex(r => r && r.some(c => chuanH(c) === 'KYHIEU' || chuanH(c) === 'MA'));
    if (h < 0) throw new Error('Không thấy dòng tiêu đề có cột KÝ HIỆU. Dùng file mẫu của PM.');
    if (rows[h].some(c => chuanH(c) === 'LOAIKHOI')) return docNhapGoc(rows, h);
    const keys = rows[h].map(c => MAP[chuanH(c)] || null), out = [];
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i]; if (!r || !r.some(c => String(c || '').trim() !== '')) continue;
      const o = {}; keys.forEach((k, j) => { if (k) o[k] = r[j] == null ? '' : r[j]; });
      if (String(o.ky_hieu || '').startsWith('#')) continue;
      out.push({ o, dong: i + 1 });
    }
    return out;
  }

  function mauXlsx(X) {
    const C = (v, s) => ({ v, s: s || 'cell' }), H = CAC_COT.map(([, t]) => C(t, 'hdr'));
    const vd = [
      ['S1', 'SQ', 1200, 1300, 2, 4, '55', 1.4, '', 'KINLONG', 'RA', 0, '', '', '', '', '', '', '', '', '', '', '', '', '', 'Cửa sổ mở quay 2 cánh'],
      ['D1', 'DQ', 900, 2200, 1, 2, '55', 1.4, '', 'KINLONG', 'RA', '', 900, 'PANO', 'N', '', '', '', '', '', '', '', '', '', '', 'Cửa đi 1 cánh đố ngang tim 900, ô dưới pano'],
      ['L1', 'LUOI', 1500, 2400, '', 1, '55', 1.4, '', 'KINLONG', '', '', '', '', '', '', '', '', '', 'F1,D1', ';900', '', 'C3740B', '', 'F1=F | D1=DQ nc=1 yd=900', 'Vách fix + cửa đi 1 cánh'],
    ];
    const hd = [['HƯỚNG DẪN'], ['1. Mỗi dòng là một mã cửa. Cột bắt buộc: KÝ HIỆU, LOẠI, RỘNG W, CAO H. Cột trống = dùng mặc định của dự án.'], ['2. LOẠI: SL5 (cửa sổ lùa 2 cánh), SQ (cửa sổ mở quay/hất), DQ (cửa đi mở quay), LUOI (ghép nhiều ô).'],
      ['3. Cửa đi DQ: TIM ĐỐ NGANG = cao độ tim đố từ nền (mm); VẬT LIỆU Ô DƯỚI để trống = kính; PANO + hướng N/D; LOUVER + bước lá; TAM + độ dày.'], ['4. LƯỚI: hàng cách bằng /, ô cách bằng , (vd F1,D1/S1,S1). RỘNG CÁC CỘT / CAO CÁC HÀNG cách bằng ; (để trống ô nào = tự chia). KHỐI: A=F cs==2 rs=800 | D=DQ nc=1 yd=900 | S=SQ nc=2.'],
      ['5. Dòng bắt đầu bằng # bị bỏ qua. Số liệu bản vẽ phải do người có chuyên môn kiểm trước khi dùng báo giá.']];
    return X.build({ sheets: [
      { name: 'KHAI BAO CUA', widths: CAC_COT.map(() => 18), rows: [H].concat(vd.map(r => r.map(x => C(x)))), freezeRow: 1, landscape: true },
      { name: 'HUONG DAN', widths: [140], rows: hd.map((r, i) => [C(r[0], i === 0 ? 'title' : 'wrap')]) },
    ] });
  }

  // ---------- IndexedDB lưu tệp bản vẽ ----------
  function idb() { return new Promise((ok, no) => { const q = indexedDB.open('adp_boctach_files', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
  async function luuTep(id, blob) { const db = await idb(); return new Promise((ok, no) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(blob, id); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
  async function layTep(id) { const db = await idb(); return new Promise((ok, no) => { const q = db.transaction('f').objectStore('f').get(id); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
  async function xoaTep(id) { const db = await idb(); return new Promise(ok => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').delete(id); t.oncomplete = ok; }); }

  // ---------- đối soát BOQ bản vẽ với bóc tách ----------
  function doiSoat(P, TONG) {
    const boq = P.boq_bv || [], pm = new Map(P.doors.map(d => [String(d.ky_hieu).trim().toUpperCase(), d]));
    const rows = [], seen = new Set();
    for (const b of boq) {
      const k = String(b.ky_hieu || '').trim().toUpperCase(); seen.add(k);
      const d = pm.get(k);
      if (!d) { rows.push({ k, b, d: null, tt: 'THIẾU', ghi: 'Có trong BOQ bản vẽ, chưa có trong bóc tách' }); continue; }
      const dl = [];
      if (Number(b.w) && Number(b.w) !== Number(d.w)) dl.push('W ' + b.w + ' ≠ ' + d.w);
      if (Number(b.h) && Number(b.h) !== Number(d.h)) dl.push('H ' + b.h + ' ≠ ' + d.h);
      if (Number(b.sl) && Number(b.sl) !== Number(d.sl)) dl.push('SL ' + b.sl + ' ≠ ' + d.sl);
      if (b.loai && String(b.loai).toUpperCase() !== d.loai) dl.push('loại ' + b.loai + ' ≠ ' + d.loai);
      rows.push({ k, b, d, tt: dl.length ? 'LỆCH' : 'KHỚP', ghi: dl.join('; ') });
    }
    for (const [k, d] of pm) if (!seen.has(k)) rows.push({ k, b: null, d, tt: 'THỪA', ghi: 'Có trong bóc tách, không có trong BOQ bản vẽ' });
    return rows;
  }

  root.ADPNhap = { docXlsx, docBang, dongThanhCua, mauXlsx, CAC_COT, luuTep, layTep, xoaTep, doiSoat };
})(typeof window !== 'undefined' ? window : globalThis);
