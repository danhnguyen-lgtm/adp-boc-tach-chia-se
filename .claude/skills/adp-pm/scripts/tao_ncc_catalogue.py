# Tạo data/ncc-catalogue.js cho web ADP: TOÀN BỘ catalogue nhôm NCC (Việt Pháp 1038 mã từ skill /vietphap + Nam Sung 767 mã từ /namsung)
# – chỉ chữ (mã, tên, hệ, dày, kg/m, độ tin, W×H), không hình – để Thư viện web rà soát / sàng lọc / đối chiếu mọi mã nhôm với NCC (anh dặn 18/12/2026).
# Dùng: python -I tao_ncc_catalogue.py <ra ncc-catalogue.js>
import sys, os, json, re, importlib.util, datetime
GOC = r'G:\My Drive\3. TRIỂN KHAI CLAUDE.MD\01_NHOM_KINH\01_CSDL'
ra = sys.argv[1]
sp = importlib.util.spec_from_file_location('vp', os.path.join(GOC, 'NHOM_VIET_PHAP', 'TRA_MA', 'tra_ma.py')); vp = importlib.util.module_from_spec(sp)
sys.argv = ['x']; sp.loader.exec_module(vp)
goc = lambda m: re.sub(r'\s+', '', re.sub(r'^SHAL\s*', '', str(m or ''), flags=re.I)).upper()
so = lambda v: (lambda x: x if x == x else None)(float(str(v).replace(',', '.'))) if re.fullmatch(r'\s*[\d.,]+\s*', str(v or '')) else None
VP, NS = {}, {}
for k, r in vp.MA.items():
    VP[goc(r.get('ma') or k)] = [r.get('ma') or k, r.get('ten') or '', r.get('he') or '', r.get('T') or '', so(r.get('kg')), r.get('kg_tin') or '', so(r.get('W')), so(r.get('H'))]
d = json.load(open(os.path.join(GOC, 'NHOM_NAMSUNG', 'TRA_MA', 'CSDL_TRA_MA_NAM_SUNG.json'), encoding='utf-8'))
for r in (d.get('ma', d).values() if isinstance(d, dict) else d):
    m = str(r.get('ma') or '').strip()
    if not m: continue
    wh = re.findall(r'[\d.,]+', str(r.get('rong_cao_mm') or ''))
    NS[goc(m)] = [m, r.get('ten') or '', r.get('he') or '', r.get('T_mm') or '', so(r.get('kg_m')), r.get('canh_bao') or '', so(wh[0]) if len(wh) > 0 else None, so(wh[1]) if len(wh) > 1 else None]
out = {'tao': datetime.date.today().strftime('%d/%m/%Y'), 'cot': ['ma', 'ten', 'he', 'T', 'kg', 'tin', 'W', 'H'], 'vp': VP, 'ns': NS,
       'nguon': 'Việt Pháp: 01_CSDL/NHOM_VIET_PHAP (sổ chuẩn /vietphap, 1038 mã) · Nam Sung: 01_CSDL/NHOM_NAMSUNG (CSDL_TRA_MA_NAM_SUNG.json)'}
s = '/* TỰ SINH bởi .claude/skills/adp-pm/scripts/tao_ncc_catalogue.py – catalogue nhôm NCC đầy đủ (chỉ chữ) để Thư viện đối chiếu. Không sửa tay. */\nwindow.ADP_NCC_CAT = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(ra, 'w', encoding='utf-8').write(s)
print('VP', len(VP), '| NS', len(NS), '|', round(len(s) / 1024), 'KB')
