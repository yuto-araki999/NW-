# 8 回目の振り直し（12/29、分野ごとに並べ直して 1〜289 を全部）。tools/renum.py の変換に、out/renum8/map.json の対応表を入れる。
import re, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import renum as R
J = json.load(open('/home/claude/lab/out/renum8/map.json', encoding='utf8'))
R.MAP = {int(k): v for k, v in J['map'].items()}
R.TK = {int(k): set(v) for k, v in J['tickets'].items()}
R.PRE = []; R.POST = []
TOP = 289
def render_list(s):
    if not all(1 <= int(x) <= TOP for x in re.findall(r'(?<![-\d])\d{1,3}', s)):
        return None
    if '-' in s:
        return re.sub(R.ITEM, lambda m: R.tick(m.group(0)), s)
    ns = []
    for part in s.split('・'):
        if '〜' in part:
            a, b = part.split('〜'); a, b = int(a), int(b)
            if b < a: return None
            ns += [R.m1(x) for x in range(a, b + 1)]
        else:
            ns.append(R.m1(int(part)))
    return R.nums(ns)
R.render_list = render_list
UNIT = re.compile(r' ?(つ|社|台|件|時間|回|本|段|階|分|秒|人|日|か所|行|個|枚|組|拠点|週)')
def roadmap_cell(c):
    def f(m):
        tok = m.group(1)
        if UNIT.match(c[m.end():m.end() + 4]):
            return tok
        r = render_list(tok)
        return r if r is not None else tok
    return re.sub(r'(?<![\w.\-/])(\d{1,3}(?:[〜・]\d{1,3})*)(?![\w.\-/〜])', f, c)
R.roadmap_cell = roadmap_cell
ROUTE = re.compile(r'^(- (?:組む|直す|決める|自動化する|広げる|仕上げる)：)(.*)$')
SEG = re.compile(r'(^|：|→ |、)(' + R.LIST + r')(?=$| |（|、)')
def route_line(l):
    """道順の行：区切り（：・→・、）の直後の番号はお題の番号。もとの行に当て、ほかは tr_text に任せる（二重に写さない）"""
    m = ROUTE.match(l)
    if not m: return None
    keep = []
    def ph(x):
        keep.append(render_list(x.group(2)) or x.group(2))
        return x.group(1) + '\x00%d\x00' % (len(keep) - 1)
    body = SEG.sub(ph, m.group(2))
    body = R.tr_text(body)
    body = re.sub('\x00(\\d+)\x00', lambda y: keep[int(y.group(1))], body)
    return m.group(1) + body
SHEET = re.compile(r'(?<=[「 ・])(2[0-9]{2})(?=\\_)')
PAREN = re.compile(r'((?<![お])障害対応|構築)（(' + R.LIST + r')')
PARA = re.compile(r'お題(\d{2,3})(?=\\?_)')
def tr(md, route=False):
    out = R.tr_doc(md)
    if route:
        L = out.split('\n')
        for i, l in enumerate(md.split('\n')):
            r = route_line(l)
            if r is not None: L[i] = r
        out = '\n'.join(L)
    out = PARA.sub(lambda m: 'お題%02d' % R.m1(int(m.group(1))), out)
    out = SHEET.sub(lambda m: str(R.m1(int(m.group(1)))), out)
    out = PAREN.sub(lambda m: m.group(1) + '（' + (render_list(m.group(2)) or m.group(2)), out)
    # 規則で拾えない所（表の 2 列目の先頭の番号・「障害対応 3 社」の 3 が消える・範囲の意味）を直す
    for a, b in FIX:
        out = out.replace(a, b)
    return out

FIX = [
    ('障害対応 社の機器', '障害対応 3 社の機器'),
    ('| 272 のネットワークに入れた', '| お題 1 のネットワークに入れた'),
    ('| 275 の完成形に入れた 3 件', '| お題 285 の完成形に入れた 3 件'),
    ('お題 3・4・198〜205・247〜256 で使う', 'お題 247〜256 で使う'),
    ('対象は 20 題（構築 17・障害対応 9・パケットを見る 2）', '対象は 20 題（構築 13・障害対応 5・パケットを見る 2）'),
    ('## 障害対応 9 題（お題 13・15・18・37・41）', '## 障害対応 5 題（お題 13・15・18・37・41）'),
    ('（お題 126-2〜8）', '（お題 126-2〜4）'),
    ('（66 で登録、67 でテナント、68 でアクセスポリシーとポート、69 でコントラクト、70 で BD と EPG のちがい、71 で REST API と Python、72 は障害対応）', '（106 で登録、107 でテナント、108 でアクセスポリシーとポート、109 でコントラクト、110 で BD と EPG のちがい、111 で REST API と Python、112 は障害対応）'),
]
if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    open(dst, 'w', encoding='utf8').write(tr(open(src, encoding='utf8').read(), route=('道順' in src)))

# Packet Tracer の手引きだけ：確認項目の番号（217-2・272-3 など。旧 217・272 のお題の項目）と「と 272（」
PT_ITEM = re.compile(r'(?<![\d.])(217|272)-(\d+)')
def tr_pt(md):
    out = tr(md)
    out = PT_ITEM.sub(lambda m: '%d-%s' % (R.m1(int(m.group(1))), m.group(2)), out)
    out = out.replace('と 272（通信の流れ', 'と 1（通信の流れ')
    # 20 題の一覧の表は番号の順に（パケットの 1・3 を先頭へ）
    L = out.split('\n')
    rows = [l for l in L if l.startswith('| 1 | パケット |') or l.startswith('| 3 | パケット |')]
    if len(rows) == 2:
        L = [l for l in L if l not in rows]
        h = [i for i, l in enumerate(L) if l.startswith('| お題 | 種類 | 題名')][0]
        L[h + 2:h + 2] = sorted(rows, key=lambda r: int(r.split('|')[1]))
    return '\n'.join(L)
