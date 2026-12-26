# 試験項目一覧のお題シート 2 行目「（N 件：正常系 a・…）」の N を直す。
# 前の振り直し（12/24〜12/26）で「お題（N」の N をお題の番号とまちがえて変えていたため、N が内訳の合計と合わなくなっていた。
# 内訳の合計と、表の行の数（区分ごと）を数えて、合っていれば N を合計に直す。
import sys, re, glob, collections, openpyxl
pat = re.compile(r'（(\d+) 件：([^）]*)）')
fixed = 0; bad = []
for f in sys.argv[1:]:
    wb = openpyxl.load_workbook(f); ch = 0
    for ws in wb.worksheets:
        # 表の行を区分ごとに数える
        cnt = collections.Counter(); hdr = None
        for r in ws.iter_rows(values_only=True):
            if hdr is None:
                if r and r[0] == 'No' and len(r) > 1 and r[1] == '区分': hdr = True
                continue
            if r and isinstance(r[0], (int, float)) or (r and isinstance(r[0], str) and r[0].isdigit()):
                if r[1]: cnt[str(r[1])] += 1
        for row in ws.iter_rows(max_row=6):
            for c in row:
                if not isinstance(c.value, str): continue
                def sub(m):
                    parts = re.findall(r'([^\s・\d]+(?:試験|確認|系|ティ)?)\s*(\d+)', m.group(2))
                    s = sum(int(n) for _, n in parts)
                    rows = sum(cnt.values())
                    if hdr and rows and rows != s:
                        bad.append((f.split('/')[-1], ws.title, m.group(0), rows))
                        return m.group(0)
                    return '（%d 件：%s）' % (s, m.group(2))
                w = pat.sub(sub, c.value)
                if w != c.value: c.value = w; ch += 1
    if ch: wb.save(f); fixed += ch
print('fixed', fixed); print('mismatch', len(bad)); [print(b) for b in bad[:20]]
