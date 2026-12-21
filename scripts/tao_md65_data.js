/* Tạo data/md65-data.js: quy tắc mặt dựng 65 (HE=MD65L lộ đố / MD65D dấu đố) + danh mục đố (sheet DM MAT DUNG) từ file anh Hậu – KHÔNG sửa adp-data.js.
 * Chạy: node scripts/tao_md65_data.js <QUY_TAC.tsv> <dmmd.txt (dump sheet DM MAT DUNG: dòng "D<r>\t<A>\t<B>…")> <data/md65-data.js> "<nguồn>" "<ngày>" */
'use strict';
const fs = require('fs'), crypto = require('crypto');
const [, , vao, dm, ra, nguon, ngay] = process.argv;
const txt = fs.readFileSync(vao, 'utf8').replace(/^\uFEFF/, '');
const rules = [];
for (const dong of txt.split(/\r?\n/)) { if (!dong.trim()) continue; const c = dong.split('\t');
  const r = { id: c[0], tb: c[1], khoi: c[2], dk: c[3] || '', ten: c[4] || '', ma: c[5] || '', ct: c[6] || '', sl: c[7] || '', gc: c[8] || '', dvt: c[9] || '', ncc: c[10] || '', ng: c[11] || '' };
  if (r.id && r.id !== 'ID' && /(^|;)HE=MD65[LD](;|$)/.test(r.dk)) rules.push(r); }
// danh mục: D<r> \t A..L
const D = {}; for (const s of fs.readFileSync(dm, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = /^D(\d+)\t(.*)$/.exec(s); if (m) D[+m[1]] = m[2].split('\t'); }
const so = v => { const n = parseFloat(String(v || '').replace(',', '.')); return isFinite(n) ? n : 0; };
const ds = (a, b) => { const o = []; for (let r = a; r <= b; r++) { const c = D[r]; if (c && c[1] && c[1].trim() && /^\d+$/.test(String(c[0]).trim())) o.push({ ma: c[1].trim(), ten: c[2], he: c[3], b: so(c[4]), sau: c[6] || c[5], kg: so(c[8]), tr: c[9], loi: (c[10] || '').trim(), tt: c[11] }); } return o; };
const dmuc = { mac: { dung: (D[6] || [])[2], ngang: (D[7] || [])[2], de: (D[8] || [])[2], op: (D[9] || [])[2] }, dung: ds(15, 44), ngang: ds(48, 73), de: ds(77, 88), op: ds(91, 106), loi: ds(109, 127), loi_tam: 'LOI-NOI-MD' };
const sha = crypto.createHash('sha256').update(txt).digest('hex').slice(0, 16);
const out = { nguon: nguon || '', ngay_nguon: ngay || '', sha256_16: sha, tao_luc: new Date().toLocaleString('vi-VN'), so_quy_tac: rules.length, rules, dm: dmuc };
fs.writeFileSync(ra, '/* MẶT DỰNG 65 (lộ đố MD65L / dấu đố MD65D) – quy tắc + danh mục đố DM MAT DUNG trích từ file anh Hậu (không sửa tay; tạo lại bằng scripts/tao_md65_data.js) */\nwindow.ADP_MD65=' + JSON.stringify(out) + ';\n', 'utf8');
console.log('rules', rules.length, 'dung', dmuc.dung.length, 'ngang', dmuc.ngang.length, 'loi', dmuc.loi.length, 'mac', JSON.stringify(dmuc.mac));
