# 新しく書き出した docx（引数の時刻より後）を、先頭の段落でタブに当てて、まとめて確かめる
import sys,glob,os,json,shutil
sys.path.insert(0,'/home/claude/lab/tools'); import docx_blocks, renum_verify, md_blocks
T='/tmp/claude-tool-results/23e84f21-e29d-5722-9137-e34d3d98a138/'
R='/home/claude/lab/out/renum/'
since=float(sys.argv[1])
tm=json.load(open(R+'tabmap.json'))
first={}
for tid in tm:
    p=R+'tabs/%s.md'%tid
    if not os.path.exists(p): continue
    M=[x['t'] for x in md_blocks.blocks(open(p,encoding='utf8').read()) if x['k']!='tblend' and x['t']!='']
    first.setdefault(M[0],[]).append(tid)
for f in sorted(glob.glob(T+'*.docx'),key=os.path.getmtime):
    if os.path.getmtime(f)<=since: continue
    b=docx_blocks.blocks(f)
    D=[x['t'] for x in b if x['k']!='tblend' and x['t']!='']
    c=first.get(D[0],[])
    if len(c)!=1: print('?',os.path.basename(f),D[0][:40],c); continue
    tid=c[0]
    shutil.copy(f,R+'docx/%s_post.docx'%tid); json.dump(b,open(R+'docx/%s_post.json'%tid,'w'),ensure_ascii=False)
    n=renum_verify.run(tid,R+'tabs/%s.md'%tid)
    print(tm[tid][:20],'imgs',sum(1 for x in b if x['k']=='img'),'OK' if n==0 else 'NG')
