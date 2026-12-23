# Docs の docx（_post.json）と、流し込んだ Markdown（tabs/<id>.md）の文字の並びを比べる
import json,sys,difflib,re
sys.path.insert(0,'/home/claude/lab/tools'); import md_blocks
def norm_md(md):
    md=re.sub(r'<\?claude block (t_\w+)\?>',lambda m:{'t_intro':'はじめに','t_ans':'解答例'}.get(m.group(1),m.group(1)),md)
    return md
def run(tid, md_path, labels=None):
    D=[x['t'] for x in json.load(open('/home/claude/lab/out/renum/docx/%s_post.json'%tid)) if x['k']!='tblend' and x['t']!='']
    B=json.load(open(md_path.replace('.md','.blocks.json'))) if md_path.endswith('.md') else {}
    md=open(md_path,encoding='utf8').read()
    for k,v in B.items():
        if v['type']=='embed': md=md.replace('<?claude block %s?>'%k, v['caption'])
        elif v['type']=='mention': md=md.replace('<?claude block %s?>'%k, (labels or {}).get(v['ref'],{'file/df1d3d74-26fe':'はじめに','file/a3571d36-f523':'解答例'}.get(v['ref'],'?')))
    M=[x['t'] for x in md_blocks.blocks(md) if x['k']!='tblend' and x['t']!='']
    M=[re.sub(r'^> ','',m) for m in M]; D=[d for d in D]
    sm=difflib.SequenceMatcher(None,D,M,autojunk=False)
    ops=[o for o in sm.get_opcodes() if o[0]!='equal']
    bad=[o for o in ops if not all(re.sub(r'\\\\','\\\\',a)==b.replace('\\\\','\\') or a.replace('\\\\','\\')==b for a,b in zip(D[o[1]:o[2]],M[o[3]:o[4]])) or (o[2]-o[1])!=(o[4]-o[3])]
    print(tid,'docx',len(D),'md',len(M),'diffs',len(ops),'bad',len(bad))
    for o in bad[:5]: print('  ',o[0],[d[:80] for d in D[o[1]:o[2]]][:2],'|',[m[:80] for m in M[o[3]:o[4]]][:2])
    return len(bad)
if __name__=='__main__':
    run(sys.argv[1], sys.argv[2])
