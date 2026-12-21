/* Tạo data/he65-data.js từ bảng QUY TAC (TSV xuất từ BOCTACH-BAOGIA.TEMPLATE.CHOT.xlsm của anh Hậu) – KHÔNG sửa adp-data.js.
 * Chạy: node scripts/tao_he65_data.js <QUY_TAC.tsv> <data/he65-data.js> "<tên file nguồn>" "<ngày nguồn>"
 * Lấy: mọi dòng có điều kiện HE=65 (khối SQ / DQ / VACH / O / DODUNG / DONGANG / NOI / CHUNG) – hệ ADAMAS C65 (H65_ADAMAS). */
'use strict';
const fs = require('fs'), crypto = require('crypto');
const [, , vao, ra, nguon, ngay] = process.argv;
if (!vao || !ra) { console.error('Thiếu tham số'); process.exit(1); }
const txt = fs.readFileSync(vao, 'utf8').replace(/^\uFEFF/, '');
const rules = [];
for (const dong of txt.split(/\r?\n/)) {
  if (!dong.trim()) continue;
  const c = dong.split('\t');
  const r = { id: c[0], tb: c[1], khoi: c[2], dk: c[3] || '', ten: c[4] || '', ma: c[5] || '', ct: c[6] || '', sl: c[7] || '', gc: c[8] || '', dvt: c[9] || '', ncc: c[10] || '', ng: c[11] || '' };
  if (!r.id || r.id === 'ID') continue;
  if (/(^|;)HE=([^;]*,)?65(,|;|$)/.test(r.dk)) rules.push(r);
}
const sha = crypto.createHash('sha256').update(txt).digest('hex').slice(0, 16);
const dem = {}; rules.forEach(r => { dem[r.khoi] = (dem[r.khoi] || 0) + 1; });
const out = { nguon: nguon || '', ngay_nguon: ngay || '', sha256_16: sha, tao_luc: new Date().toLocaleString('vi-VN'), dem, rules };
fs.writeFileSync(ra, '/* QUY TẮC HỆ 65 ADAMAS C65 – trích từ file anh Hậu (không sửa tay; tạo lại bằng scripts/tao_he65_data.js) */\nwindow.ADP_HE65=' + JSON.stringify(out) + ';\n', 'utf8');
console.log('rules', rules.length, JSON.stringify(dem), 'sha', sha);
