# Tạo data/ncc-profile.js cho web ADP từ CSDL NCC chuẩn (skill /vietphap, /namsung) – anh chốt 18/12/2026.
# Dùng: python -I tao_ncc_profile.py <adp-data.js> <ra ncc-profile.js>
# Mỗi mã nhôm có trong quy tắc web (tb = NHOM + bảng mã theo độ dày) → tra Việt Pháp (kho_cuoi.json.gz: tên, hệ, T, kg/m, W×H,
# biên dạng 'net' mm → đường SVG); không có thì tra Nam Sung (CSDL_TRA_MA_NAM_SUNG.json, chỉ chữ). Không tự suy số.
import sys, os, re, json, importlib.util
GOC = r'G:\My Drive\3. TRIỂN KHAI CLAUDE.MD\01_NHOM_KINH\01_CSDL'
sp = importlib.util.spec_from_file_location('vp', os.path.join(GOC, 'NHOM_VIET_PHAP', 'TRA_MA', 'tra_ma.py')); vp = importlib.util.module_from_spec(sp)
sys.argv_bak = sys.argv; sys.argv = ['x']; sp.loader.exec_module(vp); sys.argv = sys.argv_bak
NS = {}
p_ns = os.path.join(GOC, 'NHOM_NAMSUNG', 'TRA_MA', 'CSDL_TRA_MA_NAM_SUNG.json')
if os.path.exists(p_ns):
    d = json.load(open(p_ns, encoding='utf-8')); d = d.get('ma', d) if isinstance(d, dict) else d
    for r in (d.values() if isinstance(d, dict) else d):
        m = str(r.get('ma') or r.get('MA') or '').upper().replace(' ', '')
        if m: NS[m] = r
src = open(sys.argv[1], encoding='utf-8').read()
ma = set(re.findall(r'"tb":"NHOM"[^{}]*?"ma":"([^"]+)"', src)) | set(re.findall(r'"ma":"([^"]+)"[^{}]*?"tb":"NHOM"', src))
m = re.search(r'"madoday":(\{.*?\}\})', src)
if m:
    for v in json.loads(m.group(1)).values(): ma |= set(x for x in v.values() if isinstance(x, str))
# tham số 3 (tùy chọn): file danh sách mã thêm (mỗi dòng / phẩy 1 mã) – vd mã của dự án dán định mức 2.3 (EVERLAND: ADM80xx, ADMS65xx, TL…)
if len(sys.argv) > 3 and os.path.exists(sys.argv[3]):
    ma |= set(x.strip().upper().replace(' ', '').removeprefix('SHAL') for x in re.split(r'[\n,;]', open(sys.argv[3], encoding='utf-8').read()) if x.strip())
ma = sorted(x for x in ma if re.fullmatch(r'[A-Z0-9]+', x))
out, thieu = {}, []
def rdp(p, e=0.06):
    # Douglas–Peucker: bỏ điểm thừa, sai lệch ≤ 0,06 mm (giữ hình 1:1, giảm dung lượng)
    if len(p) < 3: return p
    (x1, y1), (x2, y2) = p[0], p[-1]; dx, dy = x2 - x1, y2 - y1; L = (dx * dx + dy * dy) ** .5 or 1e-9
    i, dm = 0, 0
    for j in range(1, len(p) - 1):
        d = abs(dy * p[j][0] - dx * p[j][1] + x2 * y1 - y2 * x1) / L if L > 1e-9 else ((p[j][0] - x1) ** 2 + (p[j][1] - y1) ** 2) ** .5
        if d > dm: i, dm = j, d
    return rdp(p[:i + 1], e)[:-1] + rdp(p[i:], e) if dm > e else [p[0], p[-1]]
def svg(net, W, H):
    ps = []
    for p in net:
        p = rdp(p)
        if len(p) < 2: continue
        s = 'M' + ' L'.join(f'{x:.1f} {H - y:.1f}' for x, y in p)
        if abs(p[0][0] - p[-1][0]) + abs(p[0][1] - p[-1][1]) < .02: s += 'Z'
        ps.append(s)
    return ''.join(ps)
# mã dự án KHÔNG có trong catalogue → mã NCC anh chốt (ghi rõ ngày); thêm dòng mới khi anh chốt thêm
ANH_CHOT = {'ADMS6516': ('ADM6516', 'anh chốt 18/12/2026: ADMS6516 = ADM 6516 nẹp kính thường ADM65 lùa', 'NẸP KÍNH THƯỜNG')}
for c in ma:
    goc_c, ghi_chot, ten_chot = ANH_CHOT.get(c, (c, '', ''))
    k, ghi = vp.tim(('ADM' + goc_c[3:]) if goc_c.startswith('ADM') else goc_c)
    if ghi_chot: ghi = (ghi + ' | ' if ghi else '') + ghi_chot
    if k:
        r = vp.MA[k]
        out[c] = {'ncc': 'VIỆT PHÁP', 'ma': r['ma'], 'ten': ('NẸP KÍNH' if r.get('ten_dao') else r['ten']) or '', 'he': r['he'] or '', 'T': r['T'] or '',
                  'kg': r['kg'] if isinstance(r['kg'], (int, float)) else None, 'kg_tin': r.get('kg_tin', ''), 'W': r['W'], 'H': r['H'],
                  'mc': r['hinh_tt'], 'ghi': ghi, 'svg': svg(r['net'], r['W'], r['H']) if r.get('net') else ''}
        if ten_chot: out[c]['ten'] = ten_chot
        continue
    n = NS.get('NS-' + re.sub(r'^[A-Z]+', '', c)) or NS.get(c)
    if n:
        out[c] = {'ncc': 'NAM SUNG', 'ma': n.get('ma', c), 'ten': n.get('ten', ''), 'he': n.get('he', ''), 'T': n.get('T', ''), 'kg': n.get('kg'), 'W': n.get('W'), 'H': n.get('H'), 'mc': 'ảnh NCC (chưa có biên dạng nét)', 'ghi': 'tra theo Nam Sung', 'svg': ''}
    else: thieu.append(c)
# KÍCH THƯỚC NCC (anh yêu cầu 18/12/2026: mặt cắt theo NCC, đủ kích thước NCC):
#  dim = các số dim in trong ô catalogue (chi_muc_mat_cat_VIET_PHAP.csv, cột dim_trong_o)
#  kt  = dim lắp ghép CÓ VỊ TRÍ đo từ mép (kich_thuoc_lap_ghep_EVERLAND.csv): [hướng 'n'|'d', giá trị, từ, đến, loại 'tong'|'thanh'|'ct']
import csv
goc_ = lambda m: re.sub(r'\s+', '', re.sub(r'^SHAL\s*', '', str(m or ''), flags=re.I)).upper()
num_ = lambda s: float(str(s).replace(',', '.'))
DIM, KT = {}, {}
p_cm = os.path.join(GOC, 'NHOM_VIET_PHAP', 'chi_muc_mat_cat_VIET_PHAP.csv')
if os.path.exists(p_cm):
    for r in csv.DictReader(open(p_cm, encoding='utf-8-sig')):
        if r.get('dim_trong_o'): DIM[goc_(r['ma'])] = r['dim_trong_o'].strip()
p_lg = os.path.join(GOC, 'NHOM_VIET_PHAP', 'kich_thuoc_lap_ghep_EVERLAND.csv')
if os.path.exists(p_lg):
    for r in csv.DictReader(open(p_lg, encoding='utf-8-sig')):
        ds = []
        for cot, loai in (('tong', 'tong'), ('thanh', 'thanh'), ('chi_tiet', 'ct')):
            for it in str(r.get(cot) or '').split(';'):
                m = re.match(r'\s*(ngang|đứng)\s+([\d.,]+)\s*(?:\[([-\d.,]+)\s*→\s*([-\d.,]+)\])?', it)
                if m: ds.append(['n' if m.group(1) == 'ngang' else 'd', num_(m.group(2)), num_(m.group(3)) if m.group(3) else None, num_(m.group(4)) if m.group(4) else None, loai])
        if ds: KT[goc_(r['ma'])] = ds
for c, v in out.items():
    k = goc_(v.get('ma') or c)
    if k in DIM: v['dim'] = DIM[k]
    if k in KT: v['kt'] = KT[k]
print('dim NCC:', sum(1 for v in out.values() if v.get('dim')), '| dim co vi tri (lap ghep):', sum(1 for v in out.values() if v.get('kt')))
js = ('/* CSDL profile NCC chuẩn cho web ADP – sinh bằng tao_ncc_profile.py từ skill /vietphap (kho_cuoi.json.gz) + /namsung. '
      'Không sửa tay; catalogue NCC mới thì chạy lại. svg = biên dạng mặt cắt (mm, gốc trên trái, viewBox 0 0 W H). */\n'
      'window.ADP_NCC = ' + json.dumps({'tao': __import__('datetime').date.today().isoformat(), 'thieu': thieu, 'ma': out}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(sys.argv[2], 'w', encoding='utf-8').write(js)
print('ma web:', len(ma), '| co NCC:', len(out), '| co mat cat:', sum(1 for v in out.values() if v['svg']), '| khong co:', len(thieu), thieu[:30], '| KB:', round(len(js.encode()) / 1024))
