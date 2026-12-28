"""シート名と見出しだけを見る：python3 regen/heads.py <glob>"""
import sys, glob, openpyxl
for f in sorted(glob.glob(sys.argv[1])):
    wb = openpyxl.load_workbook(f); print("==", f.split("/")[-1])
    for ws in wb.worksheets[1:]:
        h = [c.value for c in ws[4] if c.value is not None]
        r = [str(c.value)[:30].replace("\n", " / ") for c in ws[5] if c.value is not None]
        print(" --", ws.title, ws.max_row - 4, "|", h[:12], "|", r[:8])
