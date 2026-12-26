"""試験項目一覧_総合演習.xlsx に「お題 265 段階ごと」シートを足す（12/26）。
   元は「総合演習 手順書」タブの 13 の段階の「確かめる」の表（out/v36/sougou_stage_checks.json）"""
import openpyxl, copy, json, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_総合演習.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v36/試験項目一覧_総合演習.xlsx'
SN = 'お題 265 段階ごと'
rows = json.load(open('/home/claude/lab/out/v36/sougou_stage_checks.json', encoding='utf8'))
cl = lambda s: s.replace('`', '').replace('\\_', '_')
wb = openpyxl.load_workbook(SRC)
if SN in wb.sheetnames: del wb[SN]
m = wb['お題 265']
ws = wb.copy_worksheet(m); ws.title = SN
st = [copy.copy(m.cell(row=5, column=c)._style) for c in range(1, 10)]
hgt = m.row_dimensions[5].height
for mr in list(ws.merged_cells.ranges):
    if mr.min_row >= 5: ws.unmerge_cells(str(mr))
for r in range(5, ws.max_row + 1):
    for c in range(1, 10): ws.cell(row=r, column=c).value = None
ns = len(set(r[0] for r in rows))
ws['A1'] = SN + '\u3000総合演習 手順書の段階ごとの確認'
ws['A2'] = ('「総合演習 手順書」タブの %d の段階の終わりに確かめること（%d 件）。段階の作業が終わったら、その段階の行を上から試し、すべて OK になってから次の段階へ進む。'
            '13 の段階が終わったら「お題 265」シートの試験へ。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ') % (ns, len(rows))
ws['B4'] = '段階'; ws['C4'] = 'どこで'; ws['D4'] = 'コマンド・画面'
for i, (no, name, where, cmd, exp) in enumerate(rows):
    r = 5 + i
    vals = [i + 1, '%d %s' % (no, name), cl(where), cl(cmd), cl(exp)]
    for c in range(1, 10):
        cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[c - 1])
        if c <= 5: cell.value = vals[c - 1]
    ws.row_dimensions[r].height = max(hgt or 0, 16 * (1 + max(len(vals[3]) // 27, len(vals[4]) // 30)))
n = 4 + len(rows)
ws.data_validations.dataValidation = []
dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
new = type(ws.conditional_formatting)()
for rng in m.conditional_formatting:
    for rule in rng.rules: new.add('F5:F%d' % n, rule)
ws.conditional_formatting = new
ws.auto_filter.ref = 'A4:I%d' % n
# 一覧：お題 265 の下に 1 行、合計を 7 行目へ
L = wb['一覧']
sd = [copy.copy(L.cell(row=5, column=k)._style) for k in range(1, 15)]
stt = [copy.copy(L.cell(row=6, column=k)._style) for k in range(1, 15)]
for k in range(1, 15): L.cell(row=6, column=k).value = None
d = (SN, '総合演習 手順書の段階ごとの確認（%d の段階）' % ns, '構築（段階ごと）', len(rows), 0, 0, 0)
for k in range(1, 15): L.cell(row=6, column=k)._style = copy.copy(sd[k - 1])
for k, v in enumerate(d, 1): L.cell(row=6, column=k).value = v
L.cell(row=6, column=8).value = '=SUM(D6:G6)'
for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=6, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (SN, w)
L.cell(row=6, column=1).hyperlink = "#'%s'!A1" % SN
L.cell(row=6, column=13).value = '=H6-SUM(I6:L6)'; L.cell(row=6, column=14).value = '=IF(H6=0,0,(H6-M6)/H6)'
for k in range(1, 15): L.cell(row=7, column=k)._style = copy.copy(stt[k - 1])
L.cell(row=7, column=1).value = '合計'
for k in range(4, 14):
    col = openpyxl.utils.get_column_letter(k); L.cell(row=7, column=k).value = '=SUM(%s5:%s6)' % (col, col)
L.cell(row=7, column=14).value = '=IF(H7=0,0,(H7-M7)/H7)'
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '構築 265': cell.value = '構築 265（試験は「お題 265」、手順書の段階ごとの確認は「お題 265 段階ごと」）'
        elif v == '2026/11/28': cell.value = '2026/12/26'
        elif isinstance(v, str) and v.startswith('41 件（'):
            cell.value = '%d 件（正常系 %d・セキュリティ 11・故障試験 7・復旧確認 0）。うち「お題 265 段階ごと」が %d 件' % (41 + len(rows), 23 + len(rows), len(rows))
        elif isinstance(v, str) and v.startswith('お題集の確認項目・セキュリティ試験'):
            cell.value = v + '。「お題 265 段階ごと」は「総合演習 手順書」タブの段階ごとの「確かめる」の表から'
r0 = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'お題 265'][0]
for k in (1, 2):
    c.cell(row=r0 + 1, column=k)._style = copy.copy(c.cell(row=r0, column=k)._style)
c.cell(row=r0 + 1, column=1).value = SN; c.cell(row=r0 + 1, column=2).value = '総合演習 手順書の段階ごとの確認（%d の段階・%d 件）' % (ns, len(rows))
wb._sheets = [wb['表紙'], wb['一覧'], wb['お題 265'], wb[SN]]
wb.active = 0
wb.save(OUT); print(OUT, len(rows))
