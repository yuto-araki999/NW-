# お題の番号の振り直し（旧 → 新）。お題集の Markdown・テンプレートの文字列などに使う。
# 対応表は out/renum/map.json（タブの並び → タブの中の「## お題 N」の並び）。障害対応の枝番 N-k の k はそのまま。
import re, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
_J = json.load(open(os.path.join(HERE, '..', 'out', 'renum', 'map.json'), encoding='utf8'))
MAP = {int(k): v for k, v in _J['map'].items()}
TK = {int(k): set(v) for k, v in _J.get('tickets', {}).items()}   # 障害対応のお題 → 枝番の集合
CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚㉛㉜㉝㉞㉟㊱㊲㊳㊴㊵㊶㊷㊸㊹㊺㊻㊼㊽㊾㊿'

ITEM = r'\d{1,3}(?:-\d{1,2})?'
LIST = ITEM + r'(?:[〜・]' + ITEM + r')*'


def nums(ns):
    """1・7・8 のように並べる（3 つ以上続く番号は 121〜129）"""
    ns = sorted(set(ns)); out = []; i = 0
    while i < len(ns):
        j = i
        while j + 1 < len(ns) and ns[j + 1] == ns[j] + 1:
            j += 1
        if j - i >= 2:
            out.append('%d〜%d' % (ns[i], ns[j]))
        else:
            out += [str(x) for x in ns[i:j + 1]]
        i = j + 1
    return '・'.join(out)


def m1(n):
    return MAP.get(n, n)


def tick(s):
    """'26-2' → '25-2'（有効な枝番だけ）。番号だけなら番号を写す"""
    if '-' in s:
        a, b = s.split('-')
        a = int(a)
        if a in TK and int(b) in TK[a]:
            return '%d-%s' % (MAP[a], b)
        return '%d-%s' % (m1(a), b)
    return str(m1(int(s)))


def render_list(s):
    """'87〜92・107〜113' のような並びを新しい番号で書き直す"""
    if not all(1 <= int(x) <= 243 for x in re.findall(r'(?<![-\d])\d{1,3}', s)):
        return None
    if '-' in s:   # 枝番を含む並びは、項目ごとに写すだけ
        return re.sub(ITEM, lambda m: tick(m.group(0)), s)
    ns = []
    for part in s.split('・'):
        if '〜' in part:
            a, b = part.split('〜'); a, b = int(a), int(b)
            if b < a:
                return None
            ns += [m1(x) for x in range(a, b + 1)]
        else:
            ns.append(m1(int(part)))
    return nums(ns)


def drop_seq(s):
    """題名の「障害対応 ②」「障害対応 51」の通し番号を外す（お題の番号だけにする）"""
    return re.sub(r'((?:お題 \d{1,3}|^\| \d{1,3}|^\d{1,3}) 障害対応 )(?:[' + CIRC + r']|\d{1,3}) ', r'\1', s, flags=re.M)


def tr_text(s, code=False):
    """1 行（または名前・説明などの文字列）の番号を振り直す。code=True はコードの中（枝番だけの形は触らない）"""
    s = drop_seq(s)
    out = []; pos = 0
    # お題 N…・構築 N…・障害対応 N… の並び、それ以外の枝番 N-k
    pat = re.compile(r'(お題[ （]|構築 |障害対応 |設計の比較 )(' + LIST + r')' + (r'' if code else r'|(?<![\d.\-/:A-Za-z_\\])(\d{1,3})-(\d{1,2})(?![\d.\-/:])'))
    for m in pat.finditer(s):
        out.append(s[pos:m.start()])
        if m.group(1):
            r = render_list(m.group(2))
            out.append(m.group(1) + (r if r is not None else m.group(2)))
        else:
            a, b = int(m.group(3)), int(m.group(4))
            if a in TK and b in TK[a]:
                out.append('%d-%d' % (MAP[a], b))
            else:
                out.append(m.group(0))
        pos = m.end()
    out.append(s[pos:])
    return ''.join(out)


def tr_md(md):
    """お題集の Markdown を振り直す。コードブロックの中は「お題 N」の形だけ。お題の一覧の表は 1 列目の番号も"""
    L = md.split('\n'); out = []; code = False; odai_tbl = False
    for line in L:
        if line.startswith('```'):
            code = not code; out.append(line); continue
        if code:
            out.append(tr_text(line, code=True)); continue
        if line.startswith('| お題 |'):
            odai_tbl = True
        elif not line.startswith('|'):
            odai_tbl = False
        t = tr_text(line)
        if odai_tbl:
            t = re.sub(r'^\| (\d{1,3}) ', lambda m: '| %d ' % m1(int(m.group(1))), t)
        out.append(t)
    return '\n'.join(out)


# 書き方が決まった言い回しで、番号の前に「お題」がないもの・番号とアドレスの関係を書いた文（振り直す前の原文に当てる）
PRE = [
    ('51-4 と 52 は切り替えのタイマー', '51-4 とお題 52 は切り替えのタイマー'),
]
# 振り直したあとの文に当てる（アドレスの第 2 オクテットは元の番号のまま）
POST = [
    ('（お題 238-2〜137）', '（お題 238-2〜4）'),
    ('（57 はお題 83 を終えた状態', '（89 はお題 83 を終えた状態'),
    ('（65 の DHCP の端末', '（16 の DHCP の端末'),
    ('（お題の番号がそのまま第 2 オクテット。障害対応は土台のお題の番号）。VLAN 99（管理）が 10.N.99.0/24',
     '（お題が 1 つ進むごとに第 2 オクテットが 1 つ増えます。障害対応は土台のお題と同じアドレス）。VLAN 99（管理）が 10.N.99.0/24（N は第 2 オクテット）'),
    ('（お題の番号がそのまま第 2 オクテット。', '（お題が 1 つ進むごとに第 2 オクテットが 1 つ増えます。'),
    ('（お題の番号がそのまま第 2 オクテット）', '（お題が 1 つ進むごとに第 2 オクテットが 1 つ増えます）'),
    ('お題ごとにリソース グループ rg-odaiNNN。アドレスは 10.NNN.0.0/16（お題の番号が第 2 オクテット。',
     'お題ごとにリソース グループ rg-odaiNNN、アドレス 10.NNN.0.0/16（NNN は、お題 202〜209 の順に 203〜210。'),
]


def roadmap_cell(c):
    def f(m):
        tok = m.group(1)
        if c[m.end():m.end() + 2] == ' つ':
            return tok
        r = render_list(tok)
        return r if r is not None else tok
    return re.sub(r'(?<![\w.\-/])(\d{1,3}(?:[〜・]\d{1,3})*)(?![\w.\-/〜])', f, c)


def tr_doc(md):
    """お題集・手順書・機器ガイドの Markdown 全体：PRE → tr_md → ロードマップの表 → POST"""
    for a, b in PRE:
        md = md.replace(a, b)
    out = tr_md(md)
    L = out.split('\n'); orig = md.split('\n')
    for i, line in enumerate(orig):
        if re.match(r'^\| (\d 慣れる|\d [^|]*を広げる|\d [^|]*の基礎|\d [^|]*と SDN|\d [^|]*と運用管理|\d 応用|仕上げ) \|', line):
            cs = line.split(' | ')
            cs[2] = roadmap_cell(cs[2]); cs[3] = roadmap_cell(cs[3])
            L[i] = ' | '.join(cs)
    out = '\n'.join(L)
    for a, b in POST:
        out = out.replace(a, b)
    return out
