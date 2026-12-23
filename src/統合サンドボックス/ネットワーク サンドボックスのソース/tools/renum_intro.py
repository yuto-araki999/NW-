# はじめにタブをその場で書き換える：変わった段落（表のセルの中も）だけ、id 指定の as:text で言い換える
import re, json, html, sys, difflib
R = '/home/claude/lab/out/renum/'
x = open(R + 'intro_outline.xml', encoding='utf8').read()
old = open([l for l in open(R+'origpath.txt')][0].strip(), encoding='utf8').read()
new = open(R + 'md/00_はじめに.md', encoding='utf8').read()

# xml の段落：id・h・文字（chip は \x00）
paras = []
prefix = 'mhgdetk68c6'
for m in re.finditer(r"<paragraph id='([^']+)'[^>]*? h='([0-9a-f]{8})'[^>]*>(.*?)</paragraph>", x, re.S):
    pid, h, body = m.groups()
    full = pid if pid.startswith(prefix) else prefix + pid
    if '<mention' in body or '<date' in body:
        chip = True
    else:
        chip = False
    t = ''.join(html.unescape(s) for s in re.findall(r"<text [^>]*>(.*?)</text>", body, re.S))
    t = re.sub(r'</?code>', '', t)
    paras.append((full, h, t, chip))

def plain(s):
    s = s.strip()
    s = re.sub(r'^#+ ', '', s)
    s = re.sub(r'^(?:[-*] |\d+\. |> )', '', s)
    s = s.replace('`', '')
    s = re.sub(r'\*\*(.*?)\*\*', r'\1', s)
    s = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', s)
    s = re.sub(r'\\(.)', r'\1', s)
    return s

def units(md):
    out = []
    code = False
    for l in md.split('\n'):
        if l.startswith('```'):
            code = not code; continue
        if code or not l.strip(): continue
        if l.startswith('|'):
            if re.match(r'^\|[\s:|-]+\|$', l): continue
            cells = [c.strip() for c in re.split(r'(?<!\\)\|', l.strip())[1:-1]]
            out.append(('row', [plain(c) for c in cells]))
        else:
            out.append(('p', [plain(l)]))
    return out

uo, un = units(old), units(new)
assert len(uo) == len(un), (len(uo), len(un))
changes = []
for a, b in zip(uo, un):
    assert a[0] == b[0] and len(a[1]) == len(b[1]), (a, b)
    for s, t in zip(a[1], b[1]):
        if s != t:
            changes.append((s, t))
print('変わる段落・セル', len(changes))
ops = []; miss = []; multi = []
used = set()
for s, t in changes:
    hits = [p for p in paras if p[2] == s and p[0] not in used]
    if not hits:
        miss.append(s); continue
    p = hits[0]; used.add(p[0])
    if len([q for q in paras if q[2] == s]) > 1: multi.append(s)
    if p[3]: print('CHIP', p[0], s[:40])
    ops.append({"op": "replace", "target": {"kind": "blocks", "ids": [p[0]]}, "ifHash": p[1], "ifRev": 55,
                "with": {"as": "text", "from": {"kind": "inline", "content": t}}})
print('ops', len(ops), 'miss', len(miss), 'multi', len(multi))
for s in miss: print('MISS', s[:120])
json.dump(ops, open(R + 'intro_ops.json', 'w', encoding='utf8'), ensure_ascii=False)
