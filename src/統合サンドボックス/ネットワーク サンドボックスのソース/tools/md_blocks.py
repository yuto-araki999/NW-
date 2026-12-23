# Markdown → ブロックの文字列の一覧（docx_blocks.py と比べるため）
import re
def inl(t):
    t=re.sub(r'\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)',r'\1',t)
    t=t.replace('**','')
    t=re.sub(r'(?<!\\)`+','',t)
    t=re.sub(r'\\([\\`*_{}\[\]()#+\-.!|<>~&$])',r'\1',t)
    t=t.replace('&#91;','[').replace('&lt;','<').replace('&gt;','>').replace('&amp;','&')
    t=t.replace('<br>','\n')
    return t
def cells(line):
    s=line.strip()
    if s.startswith('|'): s=s[1:]
    if s.endswith('|') and not s.endswith('\\|'): s=s[:-1]
    out=[];cur='';i=0
    while i<len(s):
        if s[i]=='\\' and i+1<len(s): cur+=s[i:i+2]; i+=2; continue
        if s[i]=='|': out.append(cur); cur=''; i+=1; continue
        cur+=s[i]; i+=1
    out.append(cur); return [c.strip() for c in out]
def blocks(md):
    L=md.split('\n'); out=[]; i=0
    while i<len(L):
        l=L[i]
        if l.startswith('```'):
            j=i+1; buf=[]
            while j<len(L) and not L[j].startswith('```'): buf.append(L[j]); j+=1
            out.append({'k':'code','t':'\n'.join(buf)}); i=j+1; continue
        if not l.strip(): i+=1; continue
        m=re.match(r'(#{1,6}) (.*)',l)
        if m: out.append({'k':'h%d'%len(m.group(1)),'t':inl(m.group(2))}); i+=1; continue
        if l.startswith('|'):
            rows=[]
            while i<len(L) and L[i].startswith('|'): rows.append(L[i]); i+=1
            for r in rows:
                cs=cells(r)
                if all(re.fullmatch(r':?-{3,}:?',c) for c in cs if c): continue
                for c in cs: out.append({'k':'cell','t':inl(c)})
            out.append({'k':'tblend','t':''}); continue
        m=re.match(r'(\s*)([-*]|\d+\.) (.*)',l)
        if m:
            out.append({'k':'li','t':inl(m.group(3))}); i+=1
            # continuation lines of the item
            while i<len(L) and L[i].strip() and not re.match(r'\s*([-*]|\d+\.) ',L[i]) and L[i].startswith('  '):
                out[-1]['t']+='\n'+inl(L[i].strip()); i+=1
            continue
        buf=[l]; i+=1
        while i<len(L) and L[i].strip() and not re.match(r'(#{1,6} |\||```|\s*([-*]|\d+\.) )',L[i]): buf.append(L[i]); i+=1
        txt='\n'.join(x[:-1] if x.endswith('\\') else x for x in buf)
        out.append({'k':'p','t':inl(txt)})
    return out
