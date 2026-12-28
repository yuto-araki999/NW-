# 12/28 構成図.zip（利用者の PC の NW検証環境）を今の番号に直して取り込んだときのスクリプト（/tmp のパスは作業用）
import re, os, glob, json
T=open('/home/claude/nw-/docs/お題/番号の対応表.md',encoding='utf-8').read()
sec=T[T.index('## 12/24 の振り直し'):]
o2n={}; titles={}
for l in sec.split('\n'):
    m=re.match(r'^\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*([^|]*)\|\s*([^|]*)\|',l)
    if m:
        new,old,cat,title=int(m.group(1)),int(m.group(2)),m.group(3).strip(),m.group(4).strip()
        if '総合演習' in cat or title.startswith('総合演習'): new=279
        o2n[old]=new; titles[old]=title
print(len(o2n), 'old 11 ->', o2n.get(11), titles.get(11)[:20], '| old 2 ->', o2n.get(2))
Z='/tmp/kz/x/パラメータシート'; R='/home/claude/nw-/artifacts/07_お題系/パラメータシート'
repo_nums={int(re.match(r'お題(\d+)_',d).group(1)) for d in os.listdir(R) if d.startswith('お題')}
plan=[]; skip=[]; un=[]
for d in sorted(os.listdir(Z)):
    m=re.match(r'お題(\d+)_(.*)',d)
    if not m: continue
    old=int(m.group(1)); 
    if old not in o2n: un.append(d); continue
    new=o2n[old]
    (skip if new in repo_nums else plan).append((d,old,new,m.group(2)))
print('お題のフォルダ', len(plan)+len(skip)+len(un), 'リポジトリに入れる', len(plan), 'すでにある', len(skip), '対応なし', un)
D='/tmp/kz/x/構成図'; rd={int(re.match(r'お題(\d+)_',f).group(1)) for f in os.listdir('/home/claude/nw-/artifacts/07_お題系/構成図') if f.startswith('お題')}
dp=[];ds=[]
for f in sorted(os.listdir(D)):
    m=re.match(r'お題(\d+)_(.*)\.drawio$',f)
    if not m: continue
    new=o2n[int(m.group(1))]
    (ds if new in rd else dp).append((f,int(m.group(1)),new,m.group(2)))
print('構成図', len(dp)+len(ds), '入れる', len(dp), 'すでにある', len(ds))
json.dump({'o2n':o2n,'plan':plan,'dplan':dp},open('/tmp/kz/work/plan.json','w'),ensure_ascii=False)
print([ (a,b,c) for a,b,c,_ in plan[:6]])
