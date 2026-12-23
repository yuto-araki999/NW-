import re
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

