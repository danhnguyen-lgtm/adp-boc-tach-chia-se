# Thư viện web ADP – TÊN KHÁC / TÊN ĐỔI THEO HỆ + CỤM MẶT CẮT NCC Việt Pháp (19/12/2026, bàn giao từ phiên /vietphap)
# - Tên: TRA_MA/kho_cuoi.json.gz (ten_khac 43 mã, ten_dao 2 mã) → data/ncc-ten-khac.js
# - Cụm mặt cắt: các trang "MẶT CẮT" lắp ghép theo hệ trong PDF NCC (CHỈ ĐỌC) → ảnh trang data/ncc-anh/cum/*.jpg + chỉ mục mã trên trang
#   (lớp chữ PDF; mã lọc theo danh sách 1038 mã catalogue, chữ watermark TH2024 dính vào mã thì thử bỏ 1 ký tự) → data/ncc-cum.js
# Dùng: python -I tao_ncc_cum.py <02_BAN_MOI>
import sys, os, gzip, json, re
import pypdfium2 as pdfium
sys.stdout.reconfigure(encoding='utf-8')
W = sys.argv[1]
GOI = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))          # 01_NHOM_KINH
KHO = os.path.join(GOI, '01_CSDL', 'NHOM_VIET_PHAP', 'TRA_MA', 'kho_cuoi.json.gz')
NCC = r'G:\My Drive\1. CÔNG VIỆC TRIỂN KHAI\A. PHỤ KIỆN ADP. CHUẨN\NHÔM VIỆT PHÁP'
NGUON = [('CAT2023', '1.CATALOGUE VIET PHAP SHAL 2023.pdf', [43, 44, 45, 49, 50, 51, 59, 60, 61, 72, 74, 75, 76, 86, 90, 94, 95, 99, 102, 111, 116, 117, 121, 122, 127, 132, 133, 136, 137, 138, 139, 143, 145]),
         ('TH2024', 'Tổng Hợp Profile Việt Pháp SHAL (Update 08.07.2024).pdf', [4])]
K = json.load(gzip.open(KHO, 'rt', encoding='utf-8'))['ma']
web = lambda ma: re.sub(r'^SHAL\s*', '', ma).replace('ADM ', 'ADM').replace(' ', '')   # khoá giống ADP_NCC_CAT.vp
# 1. tên khác / tên đổi theo hệ
TEN = {}
for k, v in K.items():
    o = {}
    if v.get('ten_khac'): o['khac'] = v['ten_khac'] if isinstance(v['ten_khac'], list) else json.loads(str(v['ten_khac']).replace("'", '"'))
    if v.get('ten_dao'): o['dao'] = v['ten_dao']
    if o: TEN[web(v['ma'])] = o
open(os.path.join(W, 'data', 'ncc-ten-khac.js'), 'w', encoding='utf-8').write('/* Tên khác giữa các catalogue NCC + tên nẹp đổi theo hệ (tao_ncc_cum.py, từ kho_cuoi.json.gz) */\nwindow.ADP_NCC_TEN = ' + json.dumps(TEN, ensure_ascii=False) + ';\n')
print('ten', len(TEN))
# 2. cụm mặt cắt
MA = {}; KHO_K = {web(v['ma']): k for k, v in K.items()}   # khoá web (ADMHSD6551B) ↔ khoá kho (HSD6551B) – không bỏ ADM máy móc (bảng XUNG: ADMTL03 = SHAL TL02…)
for k, v in K.items():
    w = web(v['ma']); n = re.sub(r'[^A-Z0-9.]', '', w.upper()); MA[n] = w; MA[re.sub(r'^ADM', '', n)] = w
def tim(tok):
    t = re.sub(r'[^A-Z0-9.]', '', tok.upper()); t = re.sub(r'^SHAL', '', t)
    if len(t) < 3: return None
    if t in MA: return MA[t]
    if len(t) >= 5:
        for i in range(len(t)):                      # chữ watermark lọt vào mã (GIK261 → GK261)
            u = t[:i] + t[i + 1:]
            if u in MA and not u.isdigit(): return MA[u]
    return None
os.makedirs(os.path.join(W, 'data', 'ncc-anh', 'cum'), exist_ok=True)
CUM = []
# trang không in nhãn mã: chỉ gắn ở mức HỆ (phiên /vietphap đối chiếu mục lục TH2024 dòng 21–24, CAT2021 dòng 685, 690) – không gắn vào thẻ từng mã
_VC = 'hệ vát cạnh 55 – họ VPSA / PM / PMS / ZK theo mục lục NCC, NCC không in nhãn mã trên hình'
HE_TAY = {('CAT2023', 49): {'tieu': 'Cửa đi + vách hệ vát cạnh 55', 'he': _VC}, ('CAT2023', 50): {'tieu': 'Cửa sổ + vách hệ vát cạnh 55', 'he': _VC}, ('CAT2023', 51): {'tieu': 'Cửa lùa + vách hệ vát cạnh 55', 'he': _VC}}
for ng, ten, trs in NGUON:
    pdf = pdfium.PdfDocument(os.path.join(NCC, ten))
    for tr in trs:
        pg = pdf[tr - 1]; tp = pg.get_textpage(); txt = tp.get_text_range() or ''
        mas = []
        for tok in re.split(r'[\s,;/()]+', txt):
            m = tim(tok)
            if m and m not in mas: mas.append(m)
        dong = [l.strip() for l in txt.splitlines() if l.strip()]
        tieu = next((l for l in dong if re.search(r'HỆ|HE NHOM|MẶT CẮT', l, re.I) and len(l) < 90), dong[0] if dong else '')
        f = f'{ng}_p{tr:03d}.jpg'; im = pg.render(scale=1600 / pg.get_width()).to_pil().convert('RGB'); im.save(os.path.join(W, 'data', 'ncc-anh', 'cum', f), quality=72)
        CUM.append({'nguon': ng, 'file': ten, 'trang': tr, 'tieu': tieu[:90], 'anh': 'data/ncc-anh/cum/' + f, 'ma': mas, 'kho': [KHO_K.get(m, m) for m in mas], **({'ghi': 'NCC không in nhãn mã trên trang – chưa gắn mã'} if not mas else {}), **HE_TAY.get((ng, tr), {})})
        print(ng, tr, len(mas), tieu[:50], mas[:8])
open(os.path.join(W, 'data', 'ncc-cum.js'), 'w', encoding='utf-8').write('/* Cụm mặt cắt lắp ghép NCC Việt Pháp – trang PDF + mã trên trang (tao_ncc_cum.py, 19/12/2026) */\nwindow.ADP_NCC_CUM = ' + json.dumps(CUM, ensure_ascii=False) + ';\n')
print('cum', len(CUM), 'trang;', sum(len(c['ma']) for c in CUM), 'luot ma')
