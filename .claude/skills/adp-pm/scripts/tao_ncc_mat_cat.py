# THƯ VIỆN CHUNG (anh dặn 18/12/2026): mặt cắt NCC + kích thước NCC cho TOÀN BỘ catalogue, không chỉ mã đang dùng.
# Ra: <web>/data/ncc-mat-cat.js  (Việt Pháp: biên dạng SVG mm 1:1 + dim trong ô + dim lắp ghép có vị trí)
#     <web>/data/ncc-anh/ns/*.png (Nam Sung: ảnh cắt từ catalogue NCC, có sẵn kích thước in)
# Dùng: python -I tao_ncc_mat_cat.py <thư mục 02_BAN_MOI>
import sys, os, re, json, csv, shutil, importlib.util, datetime
GOC = r'G:\My Drive\3. TRIỂN KHAI CLAUDE.MD\01_NHOM_KINH\01_CSDL'
web = sys.argv[1]; CO_NS = '--ns' in sys.argv   # anh 18/12/2026: làm Việt Pháp chuẩn trước, Nam Sung chạy sau (--ns)
sp = importlib.util.spec_from_file_location('vp', os.path.join(GOC, 'NHOM_VIET_PHAP', 'TRA_MA', 'tra_ma.py')); vp = importlib.util.module_from_spec(sp)
sys.argv = ['x']; sp.loader.exec_module(vp)
goc = lambda m: re.sub(r'\s+', '', re.sub(r'^SHAL\s*', '', str(m or ''), flags=re.I)).upper()
num = lambda s: float(str(s).replace(',', '.'))
def rdp(p, e=0.06):
    if len(p) < 3: return p
    (x1, y1), (x2, y2) = p[0], p[-1]; dx, dy = x2 - x1, y2 - y1; L = (dx * dx + dy * dy) ** .5 or 1e-9
    i, dm = 0, 0
    for j in range(1, len(p) - 1):
        d = abs(dy * p[j][0] - dx * p[j][1] + x2 * y1 - y2 * x1) / L if L > 1e-9 else ((p[j][0] - x1) ** 2 + (p[j][1] - y1) ** 2) ** .5
        if d > dm: i, dm = j, d
    return rdp(p[:i + 1], e)[:-1] + rdp(p[i:], e) if dm > e else [p[0], p[-1]]
def svg(net, H):
    ps = []
    for p in net:
        p = rdp(p)
        if len(p) < 2: continue
        s = 'M' + ' L'.join(f'{x:.1f} {H - y:.1f}' for x, y in p)
        if abs(p[0][0] - p[-1][0]) + abs(p[0][1] - p[-1][1]) < .02: s += 'Z'
        ps.append(s)
    return ''.join(ps)
DIM, KT = {}, {}
for r in csv.DictReader(open(os.path.join(GOC, 'NHOM_VIET_PHAP', 'chi_muc_mat_cat_VIET_PHAP.csv'), encoding='utf-8-sig')):
    if r.get('dim_trong_o'): DIM[goc(r['ma'])] = r['dim_trong_o'].strip()
for r in csv.DictReader(open(os.path.join(GOC, 'NHOM_VIET_PHAP', 'kich_thuoc_lap_ghep_EVERLAND.csv'), encoding='utf-8-sig')):
    ds = []
    for cot, loai in (('tong', 'tong'), ('thanh', 'thanh'), ('chi_tiet', 'ct')):
        for it in str(r.get(cot) or '').split(';'):
            m = re.match(r'\s*(ngang|đứng)\s+([\d.,]+)\s*(?:\[([-\d.,]+)\s*→\s*([-\d.,]+)\])?', it)
            if m: ds.append(['n' if m.group(1) == 'ngang' else 'd', num(m.group(2)), num(m.group(3)) if m.group(3) else None, num(m.group(4)) if m.group(4) else None, loai])
    if ds: KT[goc(r['ma'])] = ds
VP = {}
_nb = os.path.join(GOC, 'NHOM_VIET_PHAP', 'TRA_MA', 'net_bo_sung_rev01.json')
NB = json.load(open(_nb, encoding='utf-8')) if os.path.exists(_nb) else {}
for k, r in vp.MA.items():
    if k in vp.RAC: continue
    g = goc(r.get('ma') or k)
    try: W, H = float(r.get('W') or 0), float(r.get('H') or 0)
    except ValueError: W = H = 0
    o = {'W': W, 'H': H}
    if r.get('net') and H: o['svg'] = svg(r['net'], H)
    if g in DIM: o['dim'] = DIM[g]
    if g in KT: o['kt'] = KT[g]
    if r.get('hinh_tt'): o['mc'] = r['hinh_tt']
    # NGUỒN để tìm lại trong file NCC (anh yêu cầu 18/12/2026): trang PDF theo từng catalogue, kg/m mỗi nguồn ghi, nguồn hình mặt cắt
    if r.get('trang'): o['tr'] = r['trang']
    if r.get('kg_nguon'): o['kgn'] = r['kg_nguon']
    if r.get('hinh_tu'): o['ht'] = r['hinh_tu']
    # BỔ SUNG CHO ĐỦ (anh dặn 19/12/2026) – mã chưa có biên dạng DWG:
    #  ① có ảnh cắt từ trang PDF NCC (TRA_MA/ANH_PDF) → chép vào web, hiện ảnh (tham khảo, đã có số in của NCC)
    #  ② hộp chữ nhật catalogue chỉ ghi W × H × T → dựng 2 đường bao (ngoài + trong lệch T) đúng số NCC, ghi rõ "dựng"
    #  ⓪ nét lấy bổ sung từ DXF DWG NCC (REV01 / A1) cho mã CẦN SOÁT – chỉ mã đã soi hình đạt (dua_web) – 19/12/2026
    if not o.get('svg') and k.upper() in NB and NB[k.upper()].get('dua_web') and H:
        nb = NB[k.upper()]; o['svg'] = svg(nb['net'], nb['H']); o['W'], o['H'] = nb['W'], nb['H']
        o['mc'] = f'Nét DWG {nb["nguon"]} lấy bổ sung 19/12/2026 – khung {nb["W"]:g} × {nb["H"]:g} khớp chỉ mục (chưa kiểm diện tích)'
    if not o.get('svg'):
        a = os.path.join(GOC, 'NHOM_VIET_PHAP', 'TRA_MA', 'ANH_PDF', re.sub(r'[^A-Z0-9.\-]', '_', k) + '.png')
        if os.path.exists(a):
            dv = os.path.join(web, 'data', 'ncc-anh', 'vp'); os.makedirs(dv, exist_ok=True); fa = os.path.basename(a)
            if not os.path.exists(os.path.join(dv, fa)) or os.path.getsize(os.path.join(dv, fa)) != os.path.getsize(a): shutil.copy2(a, os.path.join(dv, fa))
            o['anh'] = 'data/ncc-anh/vp/' + fa
        elif re.match(r'^h[ộo]p\b', str(r.get('ten') or ''), re.I) and W > 0 and H > 0:
            try: T = num(re.findall(r'[\d.,]+', str(r.get('T') or ''))[0])
            except (IndexError, ValueError): T = 0
            if 0 < T < min(W, H) / 2:
                o['svg'] = f'M0 0 L{W:.1f} 0 L{W:.1f} {H:.1f} L0 {H:.1f}ZM{T:.1f} {T:.1f} L{W - T:.1f} {T:.1f} L{W - T:.1f} {H - T:.1f} L{T:.1f} {H - T:.1f}Z'
                o['dung'] = f'Dựng từ số catalogue NCC: hộp {W:g} × {H:g} × T {T:g} (NCC không có hình nét – góc vuông, không bo)'
    VP[g] = o
# Nam Sung: chép ảnh catalogue (đã có kích thước NCC) vào web
NS = {}; n_anh = 0
src = os.path.join(GOC, 'NHOM_NAMSUNG', 'TRA_MA', 'anh'); dst = os.path.join(web, 'data', 'ncc-anh', 'ns'); os.makedirs(dst, exist_ok=True)
d = json.load(open(os.path.join(GOC, 'NHOM_NAMSUNG', 'TRA_MA', 'CSDL_TRA_MA_NAM_SUNG.json'), encoding='utf-8'))
for r in ([] if not CO_NS else (d.get('ma', d).values() if isinstance(d, dict) else d)):
    m = str(r.get('ma') or '').strip(); a = os.path.basename(str(r.get('anh') or ''))
    if not m: continue
    o = {'dim': r.get('kich_thuoc_in') or ''}
    if a and os.path.exists(os.path.join(src, a)):
        if not os.path.exists(os.path.join(dst, a)) or os.path.getsize(os.path.join(dst, a)) != os.path.getsize(os.path.join(src, a)): shutil.copy2(os.path.join(src, a), os.path.join(dst, a))
        o['anh'] = 'data/ncc-anh/ns/' + a; n_anh += 1
    NS[goc(m)] = o
THU_MUC = r'G:\My Drive\1. CÔNG VIỆC TRIỂN KHAI\A. PHỤ KIỆN ADP. CHUẨN\NHÔM VIỆT PHÁP'
# bảng tài liệu NCC (theo mục Nguồn của sổ catalogue_NCC_viet_phap_chuan.md): khoá → [tên ngắn, ngày phát hành, tên file]
NGUON = {
  'TH2024': ['Tổng hợp profile 2024', '08/07/2024', 'Tổng Hợp Profile Việt Pháp SHAL (Update 08.07.2024).pdf'],
  'CAT2023': ['Catalogue 2023', '2023', '1.CATALOGUE VIET PHAP SHAL 2023.pdf'],
  'REV01': ['CAD gốc catalogue 2023 REV01', '11/08/2023', 'File gốc Catalog 2023 (11.08.2023) - REV01.dwg'],
  'A1 2024': ['TH Profile KD (DWG A1)', '06/11/2024', 'A1. VIỆT PHÁP- 2024.11.06 - TH Profile KD (LOGO MỚI).dwg'],
  'A2 2022': ['Thư viện Adamas (DWG A2)', '26/04/2022', 'A2. VIỆT PHÁP - Thư viện ADAMAS PREMIUM - V1 - 26.04.2022 - Gửi đại lý.dwg'],
  'CAT2020': ['Catalogue 2020', '2020', 'Catalogue Nhom Viet Phap SHAL 2020_Final.pdf'],
  'XLS': ['Bảng tỷ trọng XLS', 'không ghi ngày', 'BANG TY TRONG NHOM XINGFA VIET PHAP SHAL.xls'],
  'Cataloge-Profile': ['Cataloge-Profile (bản cũ)', 'bản cũ', 'Cataloge-Profile-SHAL.pdf'],
}
s = ('/* TỰ SINH bởi .claude/skills/adp-pm/scripts/tao_ncc_mat_cat.py – mặt cắt + kích thước NCC toàn bộ catalogue (Thư viện chung). Không sửa tay. */\n'
     'window.ADP_NCC_MC = ' + json.dumps({'tao': datetime.date.today().strftime('%d/%m/%Y'), 'thu_muc': THU_MUC, 'nguon': NGUON, 'vp': VP, 'ns': NS}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(web, 'data', 'ncc-mat-cat.js'), 'w', encoding='utf-8').write(s)
print('VP', len(VP), '| co svg', sum(1 for v in VP.values() if v.get('svg')), '| dung hop', sum(1 for v in VP.values() if v.get('dung')), '| anh PDF', sum(1 for v in VP.values() if v.get('anh')), '| co dim', sum(1 for v in VP.values() if v.get('dim')), '| co vi tri', sum(1 for v in VP.values() if v.get('kt')),
      '| NS', len(NS), '| anh', n_anh, '|', round(len(s.encode()) / 1024), 'KB')
