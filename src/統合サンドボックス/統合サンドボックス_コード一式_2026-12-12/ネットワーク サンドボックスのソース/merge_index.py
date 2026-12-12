import openpyxl, json, copy, sys, re
src, dst = sys.argv[1], sys.argv[2]
# 追加の引数：行の json と、入れ直すお題の範囲（既定はサーバー編 3 の 121〜129）
rows = json.load(open(sys.argv[3] if len(sys.argv) > 3 else 'out/parashi/index_rows.json'))
LO, HI = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (121, 129)
wb = openpyxl.load_workbook(src); ws = wb['一覧']
def num(v):
    m = re.match(r'お題 ?(\d+)', str(v or '')); return int(m.group(1)) if m else None
# 既にある LO〜HI は消してから入れ直す
for r in range(ws.max_row, 4, -1):
    n = num(ws.cell(r, 1).value)
    if n and LO <= n <= HI: ws.delete_rows(r)
last = 4
for r in range(5, ws.max_row + 1):
    n = num(ws.cell(r, 1).value)
    if n is not None and n < LO: last = r
ref = last
ws.insert_rows(last + 1, len(rows))
for i, row in enumerate(rows):
    r = last + 1 + i
    for c in range(1, 6):
        cell = ws.cell(r, c); cell.value = row[c - 1]
        s = ws.cell(ref, c)
        cell.font = copy.copy(s.font); cell.fill = copy.copy(s.fill); cell.border = copy.copy(s.border)
        cell.alignment = copy.copy(s.alignment); cell.number_format = s.number_format
    ws.row_dimensions[r].height = ws.row_dimensions[ref].height
wb.save(dst)
print('inserted', len(rows), 'after row', last, ws.cell(last, 1).value)
