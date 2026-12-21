/* Máy chủ chạy web ADP Bóc Tách trên máy anh + GHI DỮ LIỆU VÀO CODE (anh yêu cầu 18/12/2026: dữ liệu phải nằm trong code,
 * lấy thư mục code là có đủ cơ sở dữ liệu, không chỉ nằm trên trình duyệt).
 *   node cong-cu/may_chu_local.js [cổng=8792]      → mở http://127.0.0.1:8792
 * - Phục vụ file tĩnh của thư mục 02_BAN_MOI (chỉ đọc, chỉ 127.0.0.1).
 * - PUT /api/luu-code?f=<ten>-data.js  → ghi data/<ten>-data.js (chỉ tên dạng *-data.js), ghi tạm rồi đổi tên,
 *   bản cũ chép vào data/_sao_luu/<ten>-data.<giờ>.js (giữ 30 bản gần nhất mỗi file).
 * - GET /api/ping → { ok: true } để web biết đang chạy máy chủ ghi được.
 * Không gửi gì ra ngoài, không cần thư viện ngoài (Node có sẵn).
 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const GOC = path.resolve(__dirname, '..'), DATA = path.join(GOC, 'data'), SL = path.join(DATA, '_sao_luu');
const PORT = Number(process.argv[2]) || 8792;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.bat': 'application/octet-stream', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.pdf': 'application/pdf' };
const gio = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);

function ghiCode(ten, noiDung) {
  if (!/^[a-z0-9-]+-data\.js$/.test(ten)) throw new Error('Tên file không hợp lệ (chỉ *-data.js)');
  if (noiDung.length > 50 * 1024 * 1024) throw new Error('Dữ liệu quá lớn (> 50 MB)');
  fs.mkdirSync(SL, { recursive: true });
  const dich = path.join(DATA, ten);
  if (fs.existsSync(dich)) {
    fs.copyFileSync(dich, path.join(SL, ten.replace(/\.js$/, '') + '.' + gio() + '.js'));
    const cu = fs.readdirSync(SL).filter(f => f.startsWith(ten.replace(/\.js$/, '') + '.')).sort();
    cu.slice(0, Math.max(0, cu.length - 30)).forEach(f => fs.unlinkSync(path.join(SL, f)));
  }
  const tam = dich + '.tmp'; fs.writeFileSync(tam, noiDung, 'utf8'); fs.renameSync(tam, dich);
  return { ok: true, file: 'data/' + ten, kb: Math.round(noiDung.length / 1024) };
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1'), tra = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (u.pathname === '/api/ping') return tra(200, { ok: true, may_chu: 'adp-local', goc: 'data/' });
  if (u.pathname === '/api/luu-code' && req.method === 'PUT') {
    let body = ''; req.setEncoding('utf8'); req.on('data', c => { body += c; if (body.length > 52 * 1024 * 1024) req.destroy(); });
    req.on('end', () => { try { tra(200, ghiCode(String(u.searchParams.get('f') || ''), body)); console.log(new Date().toLocaleTimeString('vi-VN'), 'ghi', u.searchParams.get('f'), Math.round(body.length / 1024) + ' KB'); } catch (e) { tra(400, { ok: false, loi: e.message }); } });
    return;
  }
  // XUẤT TRỌN BỘ HỒ SƠ ĐỢT (anh duyệt 18/12/2026): web gửi từng file .xlsx → ghi vào 12_WEB_BOC_TACH_ADP/03_XUAT_HO_SO/<thư mục>/,
  // rồi /api/pdf đổi cả thư mục sang PDF bằng Excel của máy (cong-cu/xlsx_sang_pdf.ps1), /api/mo-thu-muc mở Explorer tại thư mục.
  const XUAT = path.resolve(GOC, '..', '03_XUAT_HO_SO'), sach = s => String(s || '').normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/\.\.+/g, '_').trim().slice(0, 90);
  const thuMuc = () => { const t = sach(u.searchParams.get('thu_muc')); if (!t) throw new Error('Thiếu tên thư mục'); return path.join(XUAT, t); };
  if (u.pathname === '/api/luu-ho-so' && req.method === 'PUT') {
    const ch = []; let n = 0; req.on('data', c => { n += c.length; if (n > 60 * 1024 * 1024) req.destroy(); else ch.push(c); });
    req.on('end', () => { try { const d = thuMuc(), f = sach(u.searchParams.get('f')); if (!/\.(xlsx|dxf)$/i.test(f)) throw new Error('Chỉ nhận file .xlsx / .dxf');
      fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, f), Buffer.concat(ch)); console.log(new Date().toLocaleTimeString('vi-VN'), 'xuat', f); tra(200, { ok: true, file: f, kb: Math.round(n / 1024), thu_muc: d }); } catch (e) { tra(400, { ok: false, loi: e.message }); } });
    return;
  }
  if (u.pathname === '/api/pdf' && req.method === 'POST') {
    let d; try { d = thuMuc(); } catch (e) { return tra(400, { ok: false, loi: e.message }); }
    require('child_process').execFile('powershell.exe', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'xlsx_sang_pdf.ps1'), '-Dir', d], { timeout: 600000, windowsHide: true, encoding: 'utf8' },
      (e, out) => tra(e && !out ? 500 : 200, { ok: !e, thu_muc: d, dong: String(out || '').split(/\r?\n/).filter(Boolean), loi: e ? e.message : '' }));
    return;
  }
  if (u.pathname === '/api/mo-thu-muc' && req.method === 'POST') {
    try { const d = thuMuc(); if (!fs.existsSync(d)) throw new Error('Chưa có thư mục'); require('child_process').spawn('explorer.exe', [d], { detached: true, stdio: 'ignore' }).unref(); tra(200, { ok: true }); } catch (e) { tra(400, { ok: false, loi: e.message }); }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return tra(405, { ok: false });
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.resolve(GOC, '.' + p);
  if (!f.startsWith(GOC) || f.includes(path.sep + '_sao_luu' + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end('Không có ' + p); } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : b); });
}).listen(PORT, '127.0.0.1', () => console.log('ADP Bóc Tách – máy chủ local: http://127.0.0.1:' + PORT + '  (ghi dữ liệu vào ' + DATA + ')'));
