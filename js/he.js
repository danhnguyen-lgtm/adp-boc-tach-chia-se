/* ADP Bóc Tách PM - quản lý HỆ NHÔM: khai báo hệ mới, nhập / sửa công thức (bảng QUY TẮC), mã nhôm mới (kg/m, đơn giá), kiểm thử.
 * Hệ '55' lấy từ file chốt (chỉ đọc). Hệ mới lưu trong dự án (project.he_list), có thể sao chép từ hệ có sẵn rồi sửa.
 * Khối quy tắc dùng cùng từ vựng với file chốt: SL5, SQ, DQ, VACH, O, NOI, CO, CL, CD, DODUNG, DONGANG, CHUNG...
 */
(function (root) {
  'use strict';
  const COLS = [['id', 'ID', 70], ['tb', 'BẢNG', 70], ['khoi', 'KHỐI', 70], ['dk', 'ĐIỀU KIỆN', 130], ['ten', 'TÊN', 200], ['ma', 'MÃ', 100], ['ct', 'CÔNG THỨC', 240], ['sl', 'SL', 80], ['gc', 'GHI CHÚ', 200], ['dvt', 'ĐVT', 50], ['ncc', 'NCC', 80]];
  const BANG = ['NHOM', 'KINH', 'XUONG', 'CT'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let goc = null; // bản gốc D.dmgia / D.kgm trước khi thêm mã mới
  let sel = '55', fKhoi = '', fTim = '', trang = 0;
  const PAGE = 60;

  // gộp mã nhôm / vật tư mới của mọi hệ vào D (dùng chung cho tra giá và kg/m)
  function ap(P, D) {
    if (!goc) goc = { dmgia: D.dmgia.slice(), kgm: Object.assign({}, D.kgm) };
    D.dmgia = goc.dmgia.slice(); D.kgm = Object.assign({}, goc.kgm);
    const E = root.ADPEngine;
    for (const s of P.he_list || []) for (const m of s.mamoi || []) {
      if (!m.ma) continue;
      const k = E.chuan(m.ma);
      if (Number(m.kgm) > 0) D.kgm[k] = Number(m.kgm);
      if (!D.dmgia.some(x => x.k === k)) D.dmgia.push({ k, nhom: m.nhom || 'NHOM', ten: m.ten || m.ma, dvt: m.dvt || (m.nhom && m.nhom !== 'NHOM' ? 'cái' : 'kg'), gia: Number(m.gia) || 0, kgm: Number(m.kgm) || 0, ma: m.ma });
    }
    E.__tra = undefined;
  }

  function mau(D) { return { id: 'HE_MOI', ten: 'Hệ mới', rules: [], mamoi: [] }; }

  function kiemThu(P, D, he) {
    const E = root.ADPEngine;
    const base = { he, doday: P.doday, kinh: P.kinh, pk: P.pk, sl: 1, ky_hieu: 'TEST', mo: 'RA', sh: '0' };
    const ca = [
      Object.assign({}, base, { loai: 'SL5', w: 1200, h: 1300, nc: 2, ten: 'Cửa sổ lùa 1200×1300, 2 cánh' }),
      Object.assign({}, base, { loai: 'SQ', w: 1200, h: 1300, nc: 2, ten: 'Cửa sổ quay 1200×1300, 2 cánh' }),
      Object.assign({}, base, { loai: 'DQ', w: 900, h: 2200, nc: 1, ten: 'Cửa đi quay 900×2200, 1 cánh' }),
    ];
    const dat = E.dataChoHe({ he_list: P.he_list }, D, he);
    return ca.map(c => { const r = E.tinhBoCua(c, dat); return { ten: c.ten, nhom: r.nhom.length, kinh: r.kinh.length, vt: r.vt.length, loi: r.loi, canh_bao: r.canh_bao, ma: [...new Set(r.nhom.map(l => l.ma))] }; });
  }

  function render(el, c) {
    const { P, D, recalc, toast, download } = c;
    P.he_list = P.he_list || [];
    const hs = [{ id: '55', ten: 'Việt Pháp SHAL hệ 55 (file chốt, chỉ đọc)', rules: D.rules, goc: true }].concat(P.he_list);
    if (!hs.some(h => h.id === sel)) sel = '55';
    const H = hs.find(h => h.id === sel), ro = !!H.goc;
    const khois = [...new Set(H.rules.map(r => r.khoi))].sort();
    let list = H.rules.map((r, i) => [r, i]);
    if (fKhoi) list = list.filter(([r]) => r.khoi === fKhoi);
    if (fTim) { const q = fTim.toLowerCase(); list = list.filter(([r]) => [r.id, r.ten, r.ma, r.ct, r.dk].join(' ').toLowerCase().includes(q)); }
    const np = Math.max(1, Math.ceil(list.length / PAGE)); trang = Math.min(trang, np - 1);
    const rows = list.slice(trang * PAGE, trang * PAGE + PAGE).map(([r, i]) => `<tr>${COLS.map(([k, , w]) => `<td>${k === 'tb' && !ro ? `<select data-r="${i}:${k}">${BANG.map(b => `<option ${r.tb === b ? 'selected' : ''}>${b}</option>`).join('')}</select>` : `<input data-r="${i}:${k}" value="${esc(r[k])}" style="min-width:${w}px" ${ro ? 'readonly' : ''}>`}</td>`).join('')}${ro ? '' : `<td><button class="btn sm dan" data-xoa="${i}">✕</button></td>`}</tr>`).join('');
    const mamoi = ro ? '' : `<div class="card"><h2>Mã nhôm / vật tư mới của hệ này</h2><div class="mut">Khai kg/m và đơn giá cho mã chưa có trong DM GIA để báo giá và phiếu xuất kho tính đúng. Nhôm: ĐVT kg, đơn giá = đ/kg.</div>
      <div class="tw"><table><thead><tr><th>Mã</th><th>Tên</th><th>Nhóm</th><th>kg/m</th><th>Đơn giá</th><th></th></tr></thead><tbody>${(H.mamoi || []).map((m, i) => `<tr><td><input data-m="${i}:ma" value="${esc(m.ma)}"></td><td><input data-m="${i}:ten" value="${esc(m.ten)}"></td><td><select data-m="${i}:nhom">${['NHOM', 'PHU KIEN', 'VAT TU'].map(x => `<option ${m.nhom === x ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td><input type="number" step="0.001" data-m="${i}:kgm" value="${esc(m.kgm)}"></td><td><input type="number" data-m="${i}:gia" value="${esc(m.gia)}"></td><td><button class="btn sm dan" data-xm="${i}">✕</button></td></tr>`).join('')}</tbody></table></div>
      <div class="bar"><button class="btn" id="he-them-ma">+ Thêm mã</button></div></div>`;
    el.innerHTML = `<h1>Hệ nhôm &amp; công thức</h1><div class="sub">Khai báo hệ nhôm mới và nhập công thức tính (bảng QUY TẮC). Hệ có sẵn chỉ đọc; muốn sửa thì sao chép thành hệ mới.</div>
      <div class="card"><div class="bar" style="flex-wrap:wrap"><select id="he-chon">${hs.map(h => `<option value="${esc(h.id)}" ${h.id === sel ? 'selected' : ''}>${esc(h.id)} — ${esc(h.ten)}</option>`).join('')}</select>
        <button class="btn pri" id="he-moi">+ Hệ mới (trống)</button><button class="btn" id="he-sao">⧉ Sao chép hệ này</button>
        ${ro ? '' : '<button class="btn dan" id="he-xoa">Xoá hệ</button><button class="btn" id="he-ten">Đổi mã / tên</button>'}
        <button class="btn" id="he-xuat">⬇ Xuất công thức (JSON)</button><label class="btn" style="margin:0">⬆ Nhập công thức<input type="file" id="he-nhap" accept=".json" hidden></label></div>
        <div class="mut">Hệ đang chọn: <b>${esc(H.id)}</b> · ${H.rules.length} quy tắc. Cửa nào chọn hệ này ở tab Bộ cửa sẽ tính theo công thức ở đây.</div></div>
      <div class="card"><h2>Kiểm thử hệ</h2><div class="bar"><button class="btn" id="he-test">▶ Chạy 3 cửa mẫu (lùa, quay, cửa đi)</button></div><div id="he-kq"></div></div>
      ${mamoi}
      <div class="card"><h2>Bảng quy tắc</h2><div class="bar" style="flex-wrap:wrap"><select id="he-khoi"><option value="">Tất cả khối</option>${khois.map(k => `<option ${fKhoi === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
        <input id="he-tim" placeholder="Tìm ID / tên / mã / công thức" value="${esc(fTim)}" style="max-width:280px">
        ${ro ? '' : '<button class="btn pri" id="he-them">+ Thêm quy tắc</button>'}<span class="mut">${list.length} dòng · trang ${trang + 1}/${np}</span><button class="btn sm" id="he-tr">◀</button><button class="btn sm" id="he-ts">▶</button></div>
        <div class="mut">Biến: {W} {H} {WD} {HD} {NC} {NC2} {NCM} {KINH} {N} {VT}…; tham chiếu [R:id] dài, [N:id] số lượng, [V:id] số lượng vật tư; điều kiện: KEY=a,b;KEY2=c (và). Hàm: ROUNDUP, ROUNDDOWN, ROUND, INT, MAX, MIN, ABS, SUM, IF. Mã kết thúc * = mã cố định.</div>
        <div class="tw" style="max-height:60vh"><table class="ru"><thead><tr>${COLS.map(c => `<th>${c[1]}</th>`).join('')}${ro ? '' : '<th></th>'}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
    const $ = s => el.querySelector(s), re = () => render(el, c);
    $('#he-chon').onchange = e => { sel = e.target.value; fKhoi = ''; fTim = ''; trang = 0; re(); };
    $('#he-khoi').onchange = e => { fKhoi = e.target.value; trang = 0; re(); };
    $('#he-tim').onchange = e => { fTim = e.target.value; trang = 0; re(); };
    $('#he-tr').onclick = () => { trang = Math.max(0, trang - 1); re(); };
    $('#he-ts').onclick = () => { trang = Math.min(np - 1, trang + 1); re(); };
    const moi = (id, ten, rules) => { P.he_list.push({ id, ten, rules, mamoi: [] }); sel = id; fKhoi = ''; trang = 0; apDung(); re(); };
    const hoiId = (g) => { const id = (prompt('Mã hệ (chữ/số, không dấu, vd 93, 120, XINGFA):', g || '') || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, ''); if (!id) return null; if (id === '55' || P.he_list.some(h => h.id === id)) { alert('Mã hệ đã tồn tại.'); return null; } return id; };
    function apDung() { ap(P, D); recalc(); }
    $('#he-moi').onclick = () => { const id = hoiId(''); if (!id) return; const ten = prompt('Tên hệ:', 'Hệ ' + id) || 'Hệ ' + id; moi(id, ten, []); };
    $('#he-sao').onclick = () => { const id = hoiId(''); if (!id) return; const ten = prompt('Tên hệ:', 'Hệ ' + id + ' (sao từ ' + H.id + ')') || id; moi(id, ten, H.rules.map(r => Object.assign({}, r))); toast('Đã sao chép ' + H.rules.length + ' quy tắc'); };
    $('#he-xuat').onclick = () => download('he-' + H.id + '.json', JSON.stringify({ id: H.id, ten: H.ten, rules: H.rules, mamoi: H.mamoi || [] }, null, 1), 'application/json');
    $('#he-nhap').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { try { const j = JSON.parse(rd.result); if (!Array.isArray(j.rules)) throw new Error('thiếu mảng rules'); const id = hoiId(j.id); if (!id) return; moi(id, j.ten || id, j.rules.map(r => Object.assign({ id: '', tb: 'NHOM', khoi: '', dk: '', ten: '', ma: '', ct: '', sl: '', gc: '', dvt: '', ncc: '' }, r))); if (j.mamoi) P.he_list[P.he_list.length - 1].mamoi = j.mamoi; apDung(); re(); } catch (x) { alert('File không đúng: ' + x.message); } }; rd.readAsText(f); };
    if (!ro) {
      $('#he-xoa').onclick = async () => { if (await window.ADPHoi.hoi('Xoá hệ ' + H.id + '? Các bộ cửa đang dùng hệ này sẽ lỗi cho tới khi đổi hệ.', 'Xoá hệ')) { P.he_list = P.he_list.filter(h => h.id !== H.id); sel = '55'; apDung(); re(); } };
      $('#he-ten').onclick = () => { H.ten = prompt('Tên hệ:', H.ten) || H.ten; re(); };
      $('#he-them').onclick = () => { H.rules.push({ id: '', tb: 'NHOM', khoi: fKhoi || 'SQ', dk: '', ten: '', ma: '', ct: '', sl: '', gc: '', dvt: '', ncc: '' }); fKhoi = ''; fTim = ''; trang = Math.ceil(H.rules.length / PAGE) - 1; apDung(); re(); };
      $('#he-them-ma').onclick = () => { H.mamoi.push({ ma: '', ten: '', nhom: 'NHOM', kgm: '', gia: '' }); re(); };
    }
    el.onchange = el.oninput = e => {
      const t = e.target;
      if (t.dataset.r && !ro) { const [i, k] = t.dataset.r.split(':'); H.rules[+i][k] = t.value; if (e.type === 'change') apDung(); }
      else if (t.dataset.m && !ro) { const [i, k] = t.dataset.m.split(':'); H.mamoi[+i][k] = t.value; if (e.type === 'change') apDung(); }
    };
    el.onclick = e => {
      const x = e.target.closest('[data-xoa]'); if (x && !ro) { H.rules.splice(+x.dataset.xoa, 1); apDung(); re(); return; }
      const m = e.target.closest('[data-xm]'); if (m && !ro) { H.mamoi.splice(+m.dataset.xm, 1); apDung(); re(); }
    };
    $('#he-test').onclick = () => {
      ap(P, D);
      const kq = kiemThu(P, D, H.id), tra = root.ADPEngine;
      const thieu = new Set();
      kq.forEach(k => k.ma.forEach(m => { if (!(D.kgm[tra.chuan(m)] > 0) && !D.dmgia.some(x => x.k === tra.chuan(m) && x.kgm > 0)) thieu.add(m); }));
      $('#he-kq').innerHTML = kq.map(k => `<div class="msg ${k.loi.length ? 'e' : 'ok'}"><b>${esc(k.ten)}</b>: ${k.nhom} dòng nhôm, ${k.kinh} dòng kính, ${k.vt} dòng vật tư${k.loi.length ? '<br>' + k.loi.map(esc).join('<br>') : ' — không lỗi'}${k.canh_bao.length ? '<br><i>' + k.canh_bao.map(esc).join('<br>') + '</i>' : ''}</div>`).join('') +
        (thieu.size ? `<div class="msg w">Mã nhôm chưa có kg/m (khai ở «Mã nhôm / vật tư mới»): ${[...thieu].map(esc).join(', ')}</div>` : '');
    };
  }

  root.ADPHe = { render, ap, kiemThu, mau };
})(typeof window !== 'undefined' ? window : globalThis);
