# 書き換えたタブの確認：最新の docx 書き出し（/tmp/claude-tool-results の最後のもの）→ _post.json、tabs/<id>.md と比べる
import sys,glob,re,json,os,shutil
sys.path.insert(0,'/home/claude/lab/tools'); import docx_blocks, renum_verify
T='/tmp/claude-tool-results/23e84f21-e29d-5722-9137-e34d3d98a138/'
tid=sys.argv[1]
f=max(glob.glob(T+'*.docx'),key=os.path.getmtime)
shutil.copy(f,'/home/claude/lab/out/renum/docx/%s_post.docx'%tid)
b=docx_blocks.blocks(f); json.dump(b,open('/home/claude/lab/out/renum/docx/%s_post.json'%tid,'w'),ensure_ascii=False)
print('imgs',sum(1 for x in b if x['k']=='img'),'caps',[x['t'][:30] for x in b if x['k']=='cap'][:3])
n=renum_verify.run(tid,'/home/claude/lab/out/renum/tabs/%s.md'%tid)
print('OK' if n==0 else 'NG')
