"""12/29 7 回目の振り直し：総合演習 279 → 289（運用で起きること 279〜284・構成をコードにする 285〜288 を前に入れた）。
   リポジトリの xlsx・drawio の「お題 279」（総合演習）を 289 にし、パラメータシートのフォルダと構成図のファイル名も変える（git mv）。
   python3 renum7_files.py <リポジトリ>"""
import openpyxl, re, sys, os, subprocess, glob
R = sys.argv[1]; A = os.path.join(R, 'artifacts/07_お題系')
pat = re.compile(r'(お題 ?|総合演習（お題 ?|構築 )279(?![\d\-])')
def fix_wb(path, extra_ren=None):
    wb = openpyxl.load_workbook(path); ren = {}
    for ws in wb.worksheets:
        if re.search(r'お題 279(?!\d)', ws.title): ren[ws.title] = re.sub(r'お題 279(?!\d)', 'お題 289', ws.title)
    for o, n in ren.items(): wb[o].title = n
    cnt = 0
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                v = c.value
                if isinstance(v, str):
                    nv = v
                    for o, n in ren.items(): nv = nv.replace("'%s'" % o, "'%s'" % n)
                    nv = pat.sub(lambda m: m.group(1) + '289', nv)
                    if nv != v: c.value = nv; cnt += 1
                if c.hyperlink is not None:
                    for attr in ('location', 'target'):
                        t = getattr(c.hyperlink, attr, None)
                        if t:
                            nt = t
                            for o, n in ren.items(): nt = nt.replace(o, n)
                            nt = nt.replace('お題279_', 'お題289_')
                            if nt != t: setattr(c.hyperlink, attr, nt)
    wb.save(path); return cnt, ren
def git(*a): subprocess.run(['git', '-C', R] + list(a), check=True)
# パラメータシート：フォルダとファイル名
P = os.path.join(A, 'パラメータシート')
old = os.path.join(P, 'お題279_総合演習'); new = os.path.join(P, 'お題289_総合演習')
if os.path.isdir(old):
    git('mv', old, new)
    for f in sorted(os.listdir(new)):
        if f.startswith('お題279_'): git('mv', os.path.join(new, f), os.path.join(new, f.replace('お題279_', 'お題289_', 1)))
for f in sorted(glob.glob(os.path.join(new, '*.xlsx'))): print(os.path.basename(f), fix_wb(f))
print('00_一覧', fix_wb(os.path.join(P, '00_一覧.xlsx')))
print('試験項目一覧_総合演習', fix_wb(os.path.join(A, '試験項目一覧/試験項目一覧_総合演習.xlsx')))
# 構成図
D = os.path.join(A, '構成図')
for f in sorted(os.listdir(D)):
    if f.startswith('お題279_'):
        nf = f.replace('お題279_', 'お題289_', 1); git('mv', os.path.join(D, f), os.path.join(D, nf))
        p = os.path.join(D, nf); t = open(p, encoding='utf-8').read(); t2 = re.sub(r'お題 ?279(?!\d)', lambda m: m.group(0).replace('279', '289'), t)
        open(p, 'w', encoding='utf-8').write(t2); print(nf, t.count('279') - t2.count('279'))
