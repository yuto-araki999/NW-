# 8 回目の振り直し：Docs から書き出した docx（引数の時刻より後）を、先頭の段落でタブに当て、
# 流し込んだ Markdown（out/renum8/up/<tab>.md と tabs/<tab>.blocks.json）と文字の並びを比べる。
# 図の数（img）と、チップのラベルも見る。
import sys, glob, os, json, re, difflib
sys.path.insert(0, '/home/claude/lab/tools')
import docx_blocks, md_blocks
T = '/tmp/claude-tool-results/23e84f21-e29d-5722-9137-e34d3d98a138/'
R = '/home/claude/lab/out/renum8/'
since = float(sys.argv[1])
labels = json.load(open(R + 'labels.json'))   # file/<id> -> 今のタブ名

def md_list(tid):
    md = open(R + 'up/%s.md' % tid, encoding='utf8').read()
    bp = R + 'tabs/%s.blocks.json' % tid
    B = json.load(open(bp)) if os.path.exists(bp) else {}
    ne = 0
    for k, v in B.items():
        if v['type'] == 'embed':
            md = md.replace('<?claude block %s?>' % k, ''); ne += 1
        elif v['type'] == 'mention' and 'ref' in v:
            md = md.replace('<?claude block %s?>' % k, labels.get(v['ref'], '?'))
    md = re.sub(r'<\?claude block (\w+)\?>', lambda m: {'d1': '2026-10-17', 'me': '@'}.get(m.group(1), m.group(1)), md)
    M = [re.sub(r'^> ', '', x['t']) for x in md_blocks.blocks(md) if x['k'] != 'tblend' and x['t'] != '']
    return M, ne

tabs = [l.strip() for l in open(R + 'done.txt') if l.strip()]
tabs = sorted(set(tabs))
first = {}
cache = {}
for tid in tabs:
    if not os.path.exists(R + 'up/%s.md' % tid): continue
    M, ne = md_list(tid); cache[tid] = (M, ne)
    first.setdefault(M[0], []).append(tid)
seen = set(); total_bad = 0
def eq(a, b):
    f = lambda s: s.replace('\\\\', '\\').replace('\\_', '_').replace('\\*', '*').replace('\\|', '|').strip()
    return f(a) == f(b)
for f in sorted(glob.glob(T + '*.docx'), key=os.path.getmtime):
    if os.path.getmtime(f) <= since: continue
    b = docx_blocks.blocks(f)
    D = [x['t'] for x in b if x['k'] not in ('tblend', 'img') and x['t'] != '']
    nimg = sum(1 for x in b if x['k'] == 'img')
    c = first.get(D[0], [])
    if len(c) != 1: print('?', os.path.basename(f), D[0][:40], c); continue
    tid = c[0]; seen.add(tid)
    M, ne = cache[tid]
    sm = difflib.SequenceMatcher(None, D, M, autojunk=False)
    ops = [o for o in sm.get_opcodes() if o[0] != 'equal']
    bad = [o for o in ops if (o[2] - o[1]) != (o[4] - o[3]) or not all(eq(a, b) for a, b in zip(D[o[1]:o[2]], M[o[3]:o[4]]))]
    total_bad += len(bad) + (nimg != ne)
    print(tid, 'docx', len(D), 'md', len(M), 'img', nimg, '/', ne, 'bad', len(bad))
    for o in bad[:4]:
        print('   ', o[0], [d[:70] for d in D[o[1]:o[2]]][:2], '|', [m[:70] for m in M[o[3]:o[4]]][:2])
print('checked', len(seen), 'of', len(cache), 'missing', sorted(set(cache) - seen), 'total_bad', total_bad)
