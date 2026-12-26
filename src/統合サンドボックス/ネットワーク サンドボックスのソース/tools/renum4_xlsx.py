# 4 回目の振り直し（71〜271 → 72〜272）を 07_お題系 の xlsx 全部にかける。フォルダ名・ファイル名の「お題NN_」も +1。
import sys, re, os, glob, shutil
sys.path.insert(0, '/home/claude/lab/tools')
import renum4, renum_xlsx, openpyxl
A = '/home/claude/nw-/artifacts/07_お題系/'
O = '/home/claude/lab/out/v38/xlsx/07_お題系/'
def fn_name(s):
    def f(m):
        n = int(m.group(1))
        return 'お題%d%s' % (n + 1, m.group(2)) if 71 <= n <= 271 else m.group(0)
    return re.sub(r'お題(\d{2,3})(_)', f, s)
def post(dst):
    wb = openpyxl.load_workbook(dst); n = 0
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                if isinstance(c.value, str) and not c.value.startswith('='):
                    w = fn_name(c.value)
                    if w != c.value: c.value = w; n += 1
                if c.hyperlink is not None:
                    for a in ('location', 'target'):
                        hv = getattr(c.hyperlink, a, None)
                        if isinstance(hv, str) and fn_name(hv) != hv: setattr(c.hyperlink, a, fn_name(hv)); n += 1
    if n: wb.save(dst)
    return n
files = [f for f in sorted(glob.glob(A + '**/*.xlsx', recursive=True)) if not f.endswith('試験項目一覧_ACI入門.xlsx')]   # ACI 入門は gen_shiken_aci0.py で作り直した（out/v38）
tot = 0
for src in files:
    rel = os.path.relpath(src, A)
    newrel = fn_name(rel)
    dst = O + newrel; os.makedirs(os.path.dirname(dst), exist_ok=True)
    ren, nc = renum_xlsx.run(src, dst)
    n2 = 0 if rel.endswith('00_一覧.xlsx') else post(dst)   # 一覧の「フォルダ」「ファイル」列は昔の名前のまま（これまでの振り直しでも変えていない）
    if rel.endswith('00_一覧.xlsx'):
        wb = openpyxl.load_workbook(dst)
        for row in wb.active.iter_rows():
            for c in row:
                if isinstance(c.value, str) and re.match(r'^お題 \d+ 総合演習$', c.value): c.value = 'お題 272 総合演習'; n2 += 1
        wb.save(dst)
    tot += 1
    if ren or nc or n2 or newrel != rel:
        print(rel if rel == newrel else rel + ' → ' + newrel, '| sheets', len(ren), '| cells', nc, '| names', n2)
print(tot, 'files')
