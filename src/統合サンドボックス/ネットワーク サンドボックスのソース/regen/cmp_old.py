"""前のパラメータシート（PC で作ったもの）と作り直したものを比べる：IP アドレスや名前など、前にあって今ないものを出す"""
import sys, glob, os, re, json, openpyxl
P = "/home/claude/nw-/artifacts/07_お題系/パラメータシート/"; N = "/home/claude/lab/out/regen/parashi/"
TOK = re.compile(r"\d+\.\d+\.\d+\.\d+(?:/\d+)?|[A-Z][A-Z0-9_-]{3,}|Minato#\S+")
def toks(f):
    s = set()
    wb = openpyxl.load_workbook(f, read_only=True)
    for ws in wb.worksheets[1:]:
        for r in ws.iter_rows(values_only=True):
            for c in r:
                if c is not None: s |= set(TOK.findall(str(c)))
    return s
res = {}
for d in sorted(os.listdir(N)):
    for f in sorted(glob.glob(N + d + "/*.xlsx")):
        o = P + d + "/" + os.path.basename(f)
        if not os.path.exists(o): continue
        a, b = toks(f), toks(o)
        miss = sorted(b - a)
        res[os.path.basename(f)] = miss
        if miss and (len(sys.argv) < 2 or sys.argv[1] in f): print(os.path.basename(f)[:70], len(miss), miss[:12])
json.dump(res, open("/home/claude/lab/out/regen/cmp_old.json", "w"), ensure_ascii=False, indent=0)
