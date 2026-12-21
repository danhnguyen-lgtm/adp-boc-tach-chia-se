/* MÃ MẪU CỬA – quy tắc anh duyệt 18/12/2026 (01_NHOM_KINH/01_CSDL/QUY_TAC_MA_MAU_CUA.md, bản 2):
 *   KIỂU _ HỆ _ NCC [_ ĐẶC ĐIỂM]        vd CDQN4C_55_VP · VKCD_55_VP · FIX+CSH1C+FIX_55_VP · CDQN4C_55_VP_KTD.VU
 *   KIỂU = loại (CD/CS/VK/FIX/VOM) + kiểu mở (Q/H/L/XT/BLS, VK cố định = VKCD) + chiều (N/T, chỉ Q) + số cánh (LUÔN GHI, nC)
 *   ghép bộ: + trên → dưới · - trái → phải trong cùng hàng · . nối đặc điểm (K1 KN KTD VU PM TBV)
 * Tự sinh từ dữ liệu bộ cửa; door.ma_dd = đặc điểm, door.ma_mau = sửa tay cả mã (trống = tự sinh).
 */
(function (root) {
  'use strict';
  const DD = { K1: 'khoá đơn điểm', KN: 'khoá đa điểm', KTD: 'khoá tự động', VU: 'vòm uốn', PM: 'kính phun mờ', TBV: 'hình dạng theo bản vẽ' };
  const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toUpperCase();
  const so = v => Math.max(1, Math.round(Number(v) || 1));
  const chieu = mo => (mo === 'VAO' ? 'T' : 'N');
  // NCC theo hệ: hệ 55 dựng sẵn = Việt Pháp SHAL; hệ tự khai đọc tên hệ (Nam Sung / Việt Pháp)
  function ncc(he, P) { if (['55', '63', '65', '93', '93T', '93F', '120'].includes(String(he))) return 'VP';   /* 65 = ADAMAS C65 (Việt Pháp ADM65, js/he65.js) */   /* 93 = XF93 Việt Pháp SHAL dựng sẵn (js/he93.js, 21/12/2026) */ const h = ((P && P.he_list) || []).find(x => x.id === he), t = khongDau((h && h.ten) || '') + ' ' + khongDau(he);
    return /NAM ?SUNG|\bNS\b/.test(t) ? 'NS' : /VIET ?PHAP|SHAL|ADM|\bVP\b/.test(t) ? 'VP' : '??'; }
  // hệ tự khai sao từ hệ chuẩn có thể mang ma_he (vd hệ '55B' = hệ 55 sửa quy tắc bản lề → mã vẫn ghi 55)
  const heMa = (he, P) => { const h = ((P && P.he_list) || []).find(x => x.id === he); return khongDau((h && h.ma_he) || he).replace(/[^A-Z0-9]/g, '') || '??'; };
  function khoi(b) { const lo = b.loai || 'F', n = so(b.nc);
    if (lo === 'F') return 'FIX';
    if (lo === 'SQ') return b.sh === '1' ? 'CSH' + n + 'C' : 'CSQ' + chieu(b.mo) + n + 'C';
    if (lo === 'DQ') return 'CDQ' + chieu(b.mo) + n + 'C';
    return lo; }
  function kieu(d) {
    if (d.loai === 'MD65') return (d.kieu === 'D' ? 'MDDD' : 'MDLD') + ((root.ADPMD65 && root.ADPMD65.thongSo(d).p.NC) || 1) + 'C';   /* mặt dựng 65: MDLD = lộ đố, MDDD = dấu đố, số cột (js/md65.js) */
    if (d.loai === 'SL5') return 'CSL' + so(d.nc) + 'C';
    if (d.loai === 'L93') { const l = ({ 63: 'CDXT', '93T': 'CDLT', '93F': 'CDLF' }[String(d.he)] || (d.cua === 'DI' ? 'CDL' : 'CSL')) + so(d.nc) + 'C',   /* hệ 63 = cửa đi xếp trượt CDXT */ fh = (d.fh_vt === 'T' || d.fh_vt === 'P') && +d.fh_rd > 0 ? d.fh_vt : '';   /* vòm = VOM+ · fix hông = FIX- / -FIX ở hàng lùa */
      return (+d.ft > 0 ? (+d.vom_f > 0 ? 'VOM+' : 'FIX+') : '') + (fh === 'T' ? 'FIX-' : '') + l + (fh === 'P' ? '-FIX' : '') + (+d.fd > 0 ? '+FIX' : ''); }   /* hệ 93 lùa (js/he93.js): fix trên / dưới ghép theo + */
    if (d.loai === 'SQ') return d.sh === '1' ? 'CSH' + so(d.nc) + 'C' : 'CSQ' + chieu(d.mo) + so(d.nc) + 'C';
    if (d.loai === 'DQ') return 'CDQ' + chieu(d.mo) + so(d.nc) + 'C';
    if (d.loai === 'LUOI' && d.luoi) { const g = d.luoi, thay = new Set();
      const hang = g.cells.map(row => { const t = []; let truoc = null;
        row.forEach(x => { const lb = String(x || '').trim().toUpperCase(); if (!lb || lb === truoc) return; truoc = lb; if (thay.has(lb)) return; thay.add(lb); t.push(khoi(g.blocks[lb] || { loai: 'F' })); });
        return t.join('-'); }).filter(Boolean);
      const tat = hang.join('+'); return /^(FIX)([+-]FIX)*$/.test(tat) ? 'VKCD' : tat; }   // toàn ô cố định = vách kính cố định
    return '??'; }
  const ddMa = s => khongDau(s).split(/[.\s,;]+/).map(x => x.replace(/[^A-Z0-9]/g, '')).filter(Boolean).join('.');
  function tuSinh(d, P) { const dd = ddMa(d.ma_dd), he = d.loai === 'MD65' ? '65' : d.he || (P && P.he) || '55'; return kieu(d) + '_' + heMa(he, P) + '_' + ncc(he, P) + (dd ? '_' + dd : ''); }
  function ma(d, P) { const tay = khongDau(d && d.ma_mau).replace(/\s+/g, ''); return tay || tuSinh(d, P); }
  // kiểm đúng quy tắc: trả danh sách lỗi (rỗng = đạt)
  const KIEU_OK = /^(VKCD|FIX|VOM|CD(Q[NT]|L|LT|LF|XT|BLS)\d+C|CS(Q[NT]|H|L|XT)\d+C|MD[LD]D\d+C)$/;
  function kiem(m) { const loi = [], p = String(m || '').split('_');
    if (p.length < 3 || p.length > 4) return ['Mã phải có dạng KIỂU_HỆ_NCC[_ĐẶC ĐIỂM]'];
    p[0].split(/[+-]/).forEach(t => { if (!KIEU_OK.test(t)) loi.push('Kiểu "' + t + '" không đúng bảng mã (vd CDQN2C, CSH1C, CSL2C, FIX, VKCD)'); });
    if (!/^[A-Z0-9]+$/.test(p[1]) || p[1] === '??') loi.push('Hệ "' + p[1] + '" không hợp lệ');
    if (!/^(VP|NS)$/.test(p[2])) loi.push('NCC "' + p[2] + '" chưa xác định (VP / NS) – khai tên hệ có chữ Việt Pháp / Nam Sung');
    if (p[3]) p[3].split('.').forEach(t => { if (!DD[t]) loi.push('Đặc điểm "' + t + '" chưa có trong bảng (K1, KN, KTD, VU, PM, TBV)'); });
    return loi; }
  // TÊN GỌI CHUẨN đọc từ mã mẫu (anh nhắc 21/12/2026: S2/S3 hệ 93 bị in "Cửa sổ lùa hệ 55" – tên phải theo đúng kiểu + hệ của bộ)
  //   CSL2C_93_VP → "Cửa sổ lùa 2 cánh hệ 93" · FIX+CDQN4C_55_VP → "Bộ ghép cửa đi mở quay ngoài 4 cánh + vách fix hệ 55"
  const MO = { Q: 'mở quay', H: 'mở hất', L: 'lùa', XT: 'xếp trượt', BLS: 'bản lề sàn' };
  function tenKhoi(t) {
    if (t === 'VKCD') return 'vách kính cố định';
    if (t === 'FIX') return 'vách fix';
    if (t === 'VOM') return 'ô vòm';
    const m = /^(CD|CS)(Q|H|L|XT|BLS)([NT]?)(\d+)C$/.exec(t); if (!m) return null;
    return (m[1] === 'CD' ? 'cửa đi ' : 'cửa sổ ') + MO[m[2]] + (m[3] === 'N' ? ' ngoài' : m[3] === 'T' ? ' trong' : '') + ' ' + m[4] + ' cánh'; }
  // bộ ghép: ghi đúng VỊ TRÍ theo thứ tự mã (+ trên → dưới, - trái → phải) – đảo fix trên / dưới thì tên đổi theo
  const viTri = (i, n, tr, gi, sa) => n < 2 ? '' : i === 0 ? tr : i === n - 1 ? sa : gi;
  function ten(d, P) { if (d && d.loai === 'MD65' && !khongDau(d.ma_mau).trim() && root.ADPMD65) return root.ADPMD65.ten(d);
    if (d && d.loai === 'L93' && ['63', '93T', '93F'].includes(String(d.he)) && !khongDau(d.ma_mau).trim() && root.ADPHe93) return root.ADPHe93.ten(d);   /* xếp trượt / lùa treo / lùa có cánh fix: tên theo macro */
  if (d && d.loai === 'L93' && !khongDau(d.ma_mau).trim()) { const lua = tenKhoi((d.cua === 'DI' ? 'CDL' : 'CSL') + so(d.nc) + 'C'), ph = [];   /* hệ 93: fix hông chạy suốt cao → ghi riêng, không ghép theo hàng */
      if (+d.ft > 0) ph.push(+d.vom_f > 0 ? 'ô vòm trên' : 'vách fix trên'); ph.push(lua); if (+d.fd > 0) ph.push('vách fix dưới'); if ((d.fh_vt === 'T' || d.fh_vt === 'P') && +d.fh_rd > 0) ph.push('vách fix hông ' + (d.fh_vt === 'T' ? 'trái' : 'phải'));
      const s = (ph.length > 1 ? 'bộ ghép ' : '') + ph.join(' + ') + ' hệ ' + (String(d.he) === '120' ? '120' : '93'), dd = (ma(d, P).split('_')[3] || '').split('.').map(k => DD[k]).filter(Boolean); return (s.charAt(0).toUpperCase() + s.slice(1)) + (dd.length ? ' (' + dd.join(', ') + ')' : ''); }
    const p = ma(d, P).split('_'), hang = (p[0] || '').split('+').filter(Boolean).map(h => h.split('-').filter(Boolean));
    const tk = hang.flat(); if (!tk.length || tk.some(t => !tenKhoi(t))) return '';
    const coCua = tk.some(t => t !== 'FIX' && t !== 'VKCD');
    let s;
    if (!coCua) s = 'vách kính cố định';
    else if (tk.length === 1) s = tenKhoi(tk[0]);
    else { const phan = []; hang.forEach((h, i) => { const vH = viTri(i, hang.length, 'trên', 'giữa', 'dưới');
        h.forEach((t, j) => { const vC = viTri(j, h.length, 'trái', 'giữa', 'phải'); phan.push(tenKhoi(t) + (vH || vC ? ' ' + [vH, vC].filter(Boolean).join(' ') : '')); }); });
      s = 'bộ ghép ' + phan.join(' + '); }
    if (p[1] && p[1] !== '??') s += ' hệ ' + p[1];
    const dd = (p[3] || '').split('.').map(k => DD[k]).filter(Boolean); if (dd.length) s += ' (' + dd.join(', ') + ')';
    return s.charAt(0).toUpperCase() + s.slice(1); }
  root.ADPMaMau = { ma, tuSinh, kiem, ten, DD, khongDau };
})(typeof window !== 'undefined' ? window : globalThis);
