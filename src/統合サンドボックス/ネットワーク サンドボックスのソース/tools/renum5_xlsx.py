"""12/27 5 回目の振り直し：試験項目一覧_総合演習.xlsx と、ほかの xlsx の「お題 272」（総合演習）を 274 にする。
   シート名・セルの文字・式のシート参照・ハイパーリンクを直す。python3 renum5_xlsx.py 入力 出力"""
import openpyxl, re, sys
src, dst = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src)
ren = {}
for ws in wb.worksheets:
    if re.search(r'お題 272(?!\d)', ws.title): new = re.sub(r'お題 272(?!\d)', 'お題 274', ws.title); ren[ws.title] = new
for o, n in ren.items(): wb[o].title = n
pat = re.compile(r'(お題 ?|総合演習（お題 ?|構築 )272(?![\d\-])')
cnt = 0
for ws in wb.worksheets:
    for row in ws.iter_rows():
        for c in row:
            v = c.value
            if isinstance(v, str):
                nv = v
                for o, n in ren.items(): nv = nv.replace("'%s'" % o, "'%s'" % n)
                nv = pat.sub(lambda m: m.group(1) + '274', nv)
                if nv != v: c.value = nv; cnt += 1
            if c.hyperlink is not None and c.hyperlink.location:
                loc = c.hyperlink.location
                for o, n in ren.items(): loc = loc.replace(o, n)
                c.hyperlink.location = loc
            elif c.hyperlink is not None and c.hyperlink.target and c.hyperlink.target.startswith('#'):
                t = c.hyperlink.target
                for o, n in ren.items(): t = t.replace(o, n)
                c.hyperlink.target = t
for dn in list(wb.defined_names.keys()) if hasattr(wb.defined_names, 'keys') else []:
    pass
wb.save(dst); print(dst, 'sheets', ren, 'cells', cnt)
