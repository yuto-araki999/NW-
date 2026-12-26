# xlsx の番号を振り直す：シート名「お題 N」・セルの文字・式の中のシート名・ハイパーリンク。お題のシートは新しい番号の順に並べる。
import sys, re, openpyxl
sys.path.insert(0, '/home/claude/lab/tools'); import renum

CIRC = renum.CIRC
def txt(s, code=False):
    s = re.sub(r'(お題 \d{1,3})\u3000障害対応 (?:[' + CIRC + r']|\d{1,3}) ', '\\1\u3000障害対応 ', s)
    s = re.sub(r'^障害対応 (?:[' + CIRC + r']|\d{1,3}) ', '障害対応 ', s)
    return renum.tr_text(s, code=code)

def fix_refs(s, ren):
    return re.sub(r"'([^']+)'!", lambda m: "'" + ren.get(m.group(1), m.group(1)) + "'!", s)

def run(src, dst, code=False, sort=True):
    wb = openpyxl.load_workbook(src)
    ren = {}
    for ws in wb.worksheets:
        n = txt(ws.title, code)
        if n != ws.title: ren[ws.title] = n
    order = [(ws, ren[ws.title]) for ws in wb.worksheets if ws.title in ren]
    for i, (ws, n) in enumerate(order): ws.title = '__tmp%d' % i
    for ws, n in order: ws.title = n
    nc = 0
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                v = c.value
                if isinstance(v, str):
                    if v.startswith('='):
                        w = fix_refs(v, ren)
                        w = re.sub(r'"([^"]*)"', lambda m: '"' + txt(m.group(1), code) + '"', w)
                    else:
                        w = txt(v, code)
                    if w != v: c.value = w; nc += 1
                if c.hyperlink is not None:
                    for a in ('location', 'target'):
                        hv = getattr(c.hyperlink, a, None)
                        if isinstance(hv, str): setattr(c.hyperlink, a, fix_refs(hv, ren))
        for dv in getattr(ws.data_validations, 'dataValidation', []):
            if dv.formula1: dv.formula1 = fix_refs(dv.formula1, ren)
    if sort:
        key = lambda ws: (0, 0) if not re.match(r'^お題 \d+$', ws.title) else (1, int(ws.title.split()[1]))
        rest = [ws for ws in wb._sheets if key(ws)[0] == 0]
        od = sorted([ws for ws in wb._sheets if key(ws)[0] == 1], key=key)
        wb._sheets = rest + od
        wb.active = 0
    wb.save(dst)
    return ren, nc

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    ren, nc = run(src, dst, code=(len(sys.argv) > 3 and sys.argv[3] == 'code'))
    print(len(ren), 'sheets renamed,', nc, 'cells changed')
