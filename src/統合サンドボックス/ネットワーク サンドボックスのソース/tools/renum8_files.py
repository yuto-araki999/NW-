"""12/29 8 回目の振り直し（分野ごとに 1〜289）：リポジトリの artifacts/07_お題系 の xlsx・drawio・フォルダ名をまとめて直す。
   python3 renum8_files.py <リポジトリ>
   - xlsx（学習ログは除く。学習ログは Sheets から書き出す）：シート名「お題 N」・セル・式のシート名・ハイパーリンク（renum_xlsx）、
     作業シートの「NNN_名前」のシート名、セルの中のファイル名「お題NN_」、renum8.FIX
   - パラメータシート・PacketTracer のフォルダ「お題NN_…」と中のファイル名、構成図の「お題NN_….drawio」と中の「お題 N」（git mv、2 段階で）
   - 00_一覧.xlsx：お題の行を新しい番号の順に並べる"""
import sys, os, re, glob, subprocess, json
sys.path.insert(0, '/home/claude/lab/tools')
import renum8, renum_xlsx, openpyxl
R8 = renum8.R
REPO = sys.argv[1]; A = os.path.join(REPO, 'artifacts/07_お題系')
MAP = R8.MAP
def m1(n): return MAP.get(n, n)
def fn_name(s):
    """お題NN_ / お題NNN_ のファイル名・フォルダ名（2 桁は 0 埋め）"""
    return re.sub(r'お題(\d{2,3})(?=_)', lambda m: 'お題%02d' % m1(int(m.group(1))), s)
def fix(s):
    for a, b in renum8.FIX: s = s.replace(a, b)
    return s
SHEETNO = re.compile(r'^(\d{3})_')
def post(path, extra_sheet=False):
    wb = openpyxl.load_workbook(path); n = 0; ren = {}
    if extra_sheet:
        for ws in wb.worksheets:
            m = SHEETNO.match(ws.title)
            if m and m1(int(m.group(1))) != int(m.group(1)):
                ren[ws.title] = '%d_' % m1(int(m.group(1))) + ws.title[m.end():]
        tmp = [(wb[o], nw) for o, nw in ren.items()]
        for i, (ws, nw) in enumerate(tmp): ws.title = '__t%d' % i
        for ws, nw in tmp: ws.title = nw
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                v = c.value
                if isinstance(v, str):
                    w = v
                    for o, nw in ren.items(): w = w.replace("'%s'!" % o, "'%s'!" % nw).replace('%s!' % o, '%s!' % nw).replace('「%s」' % o, '「%s」' % nw)
                    if not w.startswith('='):
                        w = fix(fn_name(w))
                        w = re.sub(r'(?<=[「 ・])(\d{3})(?=_[^\d])', lambda m: str(m1(int(m.group(1)))) if any(m.group(1) + '_' in o for o in ren) else m.group(1), w)
                    if w != v: c.value = w; n += 1
                if c.hyperlink is not None:
                    for a in ('location', 'target'):
                        hv = getattr(c.hyperlink, a, None)
                        if isinstance(hv, str):
                            nh = fn_name(hv)
                            for o, nw in ren.items(): nh = nh.replace(o, nw)
                            if nh != hv: setattr(c.hyperlink, a, nh); n += 1
        for dv in getattr(ws.data_validations, 'dataValidation', []):
            if dv.formula1:
                f1 = dv.formula1
                for o, nw in ren.items(): f1 = f1.replace(o, nw)
                dv.formula1 = f1
    if n or ren: wb.save(path)
    return n, ren
def git(*a): subprocess.run(['git', '-C', REPO] + list(a), check=True)

# 1. xlsx の中身
xl = [f for f in sorted(glob.glob(os.path.join(A, '**/*.xlsx'), recursive=True)) if '/学習ログ/' not in f]
for f in xl:
    rel = os.path.relpath(f, A)
    ren, nc = renum_xlsx.run(f, f)
    n2, ren2 = post(f, extra_sheet=('作業シート' in rel))
    if ren or nc or n2 or ren2: print('xlsx', rel, '| sheets', len(ren) + len(ren2), '| cells', nc, '+', n2)

# 2. 00_一覧.xlsx の並びと説明
p = os.path.join(A, 'パラメータシート/00_一覧.xlsx')
wb = openpyxl.load_workbook(p); ws = wb.active
rows = [[c.value for c in r] for r in ws.iter_rows()]
hdr = [i for i, r in enumerate(rows) if r[0] == '構成'][0]
body = rows[hdr + 1:]
key = lambda r: (0, int(re.match(r'^お題 (\d+)', r[0]).group(1))) if isinstance(r[0], str) and re.match(r'^お題 \d+', r[0]) else (-1, 0)
od = [r for r in body if key(r)[0] == 0]; rest = [r for r in body if key(r)[0] != 0]
first_od = next(i for i, r in enumerate(body) if key(r)[0] == 0)
new_body = [r for r in body[:first_od] if key(r)[0] != 0] + sorted(od, key=key) + [r for r in body[first_od:] if key(r)[0] != 0]
for i, r in enumerate(new_body):
    for j, v in enumerate(r): ws.cell(row=hdr + 2 + i, column=j + 1).value = v
d = rows[1][0]
d2 = re.sub(r'前の番号でお題 [^の]+の (\d+) 題とテンプレートの (\d+) 組は', r'お題の \1 題とテンプレートの \2 組は', d)
d2 = d2.replace('今のお題集の番号です。', '今のお題集の番号です（12/29 に分野ごとの順に振り直しました）。')
ws.cell(row=2, column=1).value = d2
wb.save(p); print('00_一覧 rows', len(od), '| desc', d2 != d)

# 3. フォルダとファイルの名前（2 段階：まず __renum8__ を付けて動かし、そのあと新しい名前へ）
moves = []
for sub in ('パラメータシート', 'PacketTracer'):
    D = os.path.join(A, sub)
    for d in sorted(os.listdir(D)):
        if os.path.isdir(os.path.join(D, d)) and re.match(r'^お題\d{2,3}_', d):
            nd = fn_name(d)
            inner = [(f, fn_name(f)) for f in sorted(os.listdir(os.path.join(D, d))) if fn_name(f) != f]
            moves.append((os.path.join(D, d), os.path.join(D, nd), inner))
D = os.path.join(A, '構成図')
for f in sorted(os.listdir(D)):
    if re.match(r'^お題\d{2,3}_', f): moves.append((os.path.join(D, f), os.path.join(D, fn_name(f)), None))
tmp = []
for src, dst, inner in moves:
    if src == dst and not inner: continue
    t = os.path.join(os.path.dirname(src), '__renum8__' + os.path.basename(src)); git('mv', src, t); tmp.append((t, dst, inner))
for t, dst, inner in tmp:
    git('mv', t, dst)
    if inner:
        for f, nf in inner: git('mv', os.path.join(dst, f), os.path.join(dst, nf))
print('moved', len(tmp))

# 4. 構成図の中の「お題 N」
LISTRE = re.compile(r'(お題 ?)(' + R8.LIST + r')(?![\d])')
for f in sorted(glob.glob(os.path.join(A, '構成図/*.drawio'))):
    s = open(f, encoding='utf-8').read()
    t = LISTRE.sub(lambda m: m.group(1) + (renum8.render_list(m.group(2)) or m.group(2)), s)
    t = fix(fn_name(t))
    if t != s: open(f, 'w', encoding='utf-8').write(t); print('drawio', os.path.basename(f))

# 5. PacketTracer のフォルダの中のテキスト（設定ファイルのコメントなど）
for f in sorted(glob.glob(os.path.join(A, 'PacketTracer/**/*.txt'), recursive=True)):
    s = open(f, encoding='utf-8').read(); t = fix(fn_name(R8.tr_text(s, code=True)))
    if t != s: open(f, 'w', encoding='utf-8').write(t); print('pt', os.path.relpath(f, A))
