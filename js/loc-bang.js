/* ADP Bóc Tách PM - bộ lọc bảng kiểu Excel, tự gắn cho MỌI bảng có tiêu đề (quy tắc 15):
 * hàng lọc ngay dưới tiêu đề cột; mỗi cột một nút mở danh sách giá trị có trong cột kèm ô tìm; tích giá trị nào hiện giá trị đó
 * (không tích = tạm ẩn); nhiều cột = điều kiện "và"; nút «Bỏ lọc»; chỉ ẩn/hiện dòng, không ghi dữ liệu; mỗi bảng giữ bộ lọc riêng
 * (nhớ qua các lần vẽ lại màn hình, khoá theo mục + thứ tự bảng + tên cột). */
(function () {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `.loc-row th{padding:2px 4px;background:#f3f6fa;text-align:center;font-weight:400}
.loc-btn{border:1px solid #c9d3df;background:#fff;border-radius:4px;font-size:11px;line-height:16px;padding:0 6px;cursor:pointer;color:#4a5b6e}
.loc-btn.on{background:#1a73e8;border-color:#1a73e8;color:#fff}
.loc-bar{font-size:12px;margin:4px 0;color:#1a73e8}.loc-bar a{cursor:pointer;text-decoration:underline;margin-left:6px}
.loc-dd{position:absolute;z-index:99;background:#fff;border:1px solid #b8c4d2;border-radius:6px;box-shadow:0 6px 20px #0003;padding:8px;width:240px;font-size:12px;color:#222}
.loc-dd input[type=text]{width:100%;box-sizing:border-box;margin-bottom:6px}
.loc-dd .ls{max-height:220px;overflow:auto;border:1px solid #e3e8ef;padding:2px 4px}
.loc-dd label{display:flex;gap:6px;align-items:center;padding:1px 0;cursor:pointer}.loc-dd label input{width:auto;margin:0}
.loc-dd .ac{display:flex;gap:6px;margin-top:6px}`;
  document.head.appendChild(css);

  const luu = {}; // khoá bảng -> { cột: Set(giá trị đang hiện) }
  const text = td => { if (td.dataset && td.dataset.locV != null) return td.dataset.locV;   /* ô có giá trị lọc riêng (vd cột REV: 'REV00.2 · thêm') */
    const i = td.querySelector('input,select,textarea'); if (i) return (i.type === 'checkbox' ? (i.checked ? 'Có' : 'Không') : String(i.value)).trim(); return td.textContent.trim().replace(/\s+/g, ' '); };
  const laDong = (r, n) => r.cells.length === n && !r.classList.contains('loc-row');
  let dd = null;
  const dong = () => { if (dd) { dd.remove(); dd = null; } };
  document.addEventListener('mousedown', e => { if (dd && !dd.contains(e.target) && !e.target.classList.contains('loc-btn')) dong(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dong(); });

  function gan(t, key) {
    const hr = t.tHead.rows[t.tHead.rows.length - 1], n = hr.cells.length, body = t.tBodies[0];
    if (!n || [...hr.cells].some(c => c.colSpan > 1)) return;
    const rows = () => [...body.rows].filter(r => laDong(r, n));
    if (rows().length < 2) return;
    t.dataset.loc = '1';
    const st = luu[key] = luu[key] || {};
    const bar = document.createElement('div'); bar.className = 'loc-bar'; bar.style.display = 'none'; t.parentNode.insertBefore(bar, t);
    const fr = t.tHead.insertRow(); fr.className = 'loc-row';
    const nut = [];
    for (let c = 0; c < n; c++) { const th = document.createElement('th'), b = document.createElement('button'); b.type = 'button'; b.className = 'loc-btn'; b.textContent = '▾ Lọc'; th.appendChild(b); fr.appendChild(th); nut.push(b); b.onclick = () => mo(c, b); }
    function ap() {
      let act = 0;
      for (const r of rows()) { let ok = true; for (const c in st) if (!st[c].has(text(r.cells[+c]))) { ok = false; break; } r.style.display = ok ? '' : 'none'; }
      nut.forEach((b, c) => { const on = !!st[c]; b.classList.toggle('on', on); b.textContent = on ? '▾ ' + st[c].size : '▾ Lọc'; if (on) act++; });
      const hien = rows().filter(r => r.style.display !== 'none').length;
      bar.style.display = act ? '' : 'none'; bar.innerHTML = 'Đang lọc ' + act + ' cột · hiện ' + hien + '/' + rows().length + ' dòng <a>Bỏ lọc</a>';
      bar.querySelector('a') && (bar.querySelector('a').onclick = () => { for (const c in st) delete st[c]; ap(); });
    }
    function mo(c, b) {
      dong();
      const all = [...new Set(rows().map(r => text(r.cells[c])))].sort((x, y) => (isNaN(x) || isNaN(y) || x === '' || y === '') ? x.localeCompare(y, 'vi') : x - y).slice(0, 300);
      const cur = st[c] || new Set(all);
      dd = document.createElement('div'); dd.className = 'loc-dd';
      dd.innerHTML = '<input type="text" placeholder="Tìm giá trị…"><div class="ls"></div><div class="ac"><button type="button" class="btn sm" data-a="all">Chọn hết</button><button type="button" class="btn sm" data-a="none">Bỏ hết</button><button type="button" class="btn sm" data-a="clr">Bỏ lọc cột</button></div>';
      const ls = dd.querySelector('.ls'), q = dd.querySelector('input');
      const ve = () => { const k = q.value.trim().toLowerCase(); ls.innerHTML = ''; for (const v of all) { if (k && !v.toLowerCase().includes(k)) continue; const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = cur.has(v); i.onchange = () => { i.checked ? cur.add(v) : cur.delete(v); if (cur.size === all.length) delete st[c]; else st[c] = cur; ap(); }; l.append(i, document.createTextNode(v === '' ? '(trống)' : v)); ls.appendChild(l); } };
      q.oninput = ve; ve();
      dd.querySelector('.ac').onclick = e => { const a = e.target.dataset.a; if (!a) return; if (a === 'all' || a === 'clr') { delete st[c]; all.forEach(v => cur.add(v)); } else { cur.clear(); st[c] = cur; } ap(); ve(); };
      document.body.appendChild(dd); const r = b.getBoundingClientRect(); dd.style.top = (window.scrollY + r.bottom + 2) + 'px'; dd.style.left = Math.max(4, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - 250)) + 'px'; q.focus();
    }
    // khôi phục bộ lọc cũ nếu giá trị còn tồn tại
    for (const c in st) { const have = new Set(rows().map(r => text(r.cells[+c]))); st[c] = new Set([...st[c]].filter(v => have.has(v))); if (!st[c].size) delete st[c]; }
    ap();
  }

  let cho = 0;
  function quet() {
    cho = 0;
    const dem = {};
    document.querySelectorAll('table').forEach(t => {
      if (!t.tHead || t.dataset.loc || t.closest('.loc-dd')) return;
      const sec = t.closest('section') ? t.closest('section').id : 'x';
      const k = [...document.querySelectorAll('#' + sec + ' table')].indexOf(t);
      gan(t, sec + '#' + k + '#' + [...t.tHead.rows[0].cells].map(c => c.textContent.trim()).join('|'));
    });
  }
  new MutationObserver(() => { if (!cho) cho = requestAnimationFrame(quet); }).observe(document.body, { childList: true, subtree: true });
  quet();
  window.ADPLoc = { quet };
})();
