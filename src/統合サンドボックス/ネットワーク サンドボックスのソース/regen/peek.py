"""作ったパラメータシートの中身をざっと見る：python3 regen/peek.py <glob> [行数]"""
import sys, glob, openpyxl
n = int(sys.argv[2]) if len(sys.argv) > 2 else 6
for f in sorted(glob.glob(sys.argv[1])):
    wb = openpyxl.load_workbook(f); print("==", f.split("/")[-1])
    for ws in wb.worksheets[1:]:
        print(" --", ws.title, ws.max_row - 4, "行", ws.max_column, "列")
        for r in ws.iter_rows(min_row=4, max_row=min(ws.max_row, 4 + n), values_only=True):
            print("    ", [str(c)[:40].replace("\n", " / ") for c in r if c is not None][:10])
