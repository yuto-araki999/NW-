# 解答例 PDF のうち、まだなかった分（お題 1〜65・73〜105・115〜121・131〜144）と、274〜278 を Docs の最新の書き出しから作る（12/28）
import sys, re, os, subprocess
src = open('/home/claude/lab/tools/renum_pdfs.py', encoding='utf8').read()
cut = src.index('ans = open(')
ns = {}; exec(src[:cut], ns)
expand, fix_lists = ns['expand'], ns['fix_lists']
O = '/home/claude/lab/out/v42y/pdf_kaitou/'; os.makedirs(O, exist_ok=True)
R = lambda a, b: list(range(a, b + 1))
ans = open('/home/claude/nw-/docs/お題/お題集/99_解答例（全お題）.md', encoding='utf8').read()
def split_secs(md):
    secs = []; cur = []; code = False
    for l in md.split('\n'):
        if l.lstrip().startswith('```'): code = not code
        if not code and l.startswith('## ') and cur:
            secs.append('\n'.join(cur) + '\n'); cur = []
        cur.append(l)
    secs.append('\n'.join(cur) + '\n')
    return secs
def sec_nums(h):
    m = re.match(r'## お題 ([\d〜・]+)', h)
    return expand(m.group(1)) if m else None
secs = split_secs(ans)
JOBS = [("解答例（LAN：お題 1〜16）", R(1, 16)), ("解答例（ルーティングと WAN：お題 17〜43）", R(17, 43)),
        ("解答例（セキュリティ：お題 44〜65）", R(44, 65)), ("解答例（データセンター（ACI）：お題 73〜84）", R(73, 84)),
        ("解答例（SD-WAN・SD-Access：お題 85〜87）", R(85, 87)), ("解答例（監視と運用：お題 88〜98）", R(88, 98)),
        ("解答例（サーバー：お題 99〜105・115〜121）", R(99, 105) + R(115, 121)), ("解答例（仮想化・コンテナ・自動化：お題 131〜143）", R(131, 143)),
        ("解答例（AWS：お題 144）", [144]), ("解答例（設計・更改・性能：お題 274〜278）", R(274, 278))]
if len(sys.argv) > 1: JOBS = [j for j in JOBS if j[0] in sys.argv[1:]]
for title, want in JOBS:
    body = [s for s in secs if (lambda q: q is not None and set(q) <= set(want))(sec_nums(s))]
    got = sorted(set(x for s in body for x in sec_nums(s))); assert got == want, (title, got)
    p = O + title + '.md'; open(p, 'w', encoding='utf8').write(fix_lists('# ' + title + '\n\n' + ''.join(body)))
    r = subprocess.run(['python3', '/home/claude/lab/mkpdf_md.py', p, O + title + '.pdf', title], capture_output=True, text=True, timeout=300)
    print(title, r.returncode, (r.stdout + r.stderr).strip()[-80:], flush=True)
