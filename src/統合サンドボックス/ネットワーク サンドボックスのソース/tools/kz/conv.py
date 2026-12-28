# 12/28 構成図.zip（利用者の PC の NW検証環境）を今の番号に直して取り込んだときのスクリプト（/tmp のパスは作業用）
import json, os, re, shutil, openpyxl, collections
P=json.load(open('/tmp/kz/work/plan.json'))
o2n={int(k):v for k,v in P['o2n'].items()}
Z='/tmp/kz/x'; O='/tmp/kz/out'; shutil.rmtree(O,ignore_errors=True)
unmapped=collections.Counter(); changed=collections.Counter()
rx=re.compile(r'お題( ?)(\d+)(?!\d)')
def sub(s, where):
    def f(m):
        n=int(m.group(2))
        if n not in o2n: unmapped[(where,m.group(0))]+=1; return m.group(0)
        changed[where]+=1
        return 'お題%s%d'%(m.group(1),o2n[n])
    return rx.sub(f,s)
def conv_xlsx(src,dst,where):
    wb=openpyxl.load_workbook(src)
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                if isinstance(c.value,str) and 'お題' in c.value and not c.value.startswith('='):
                    c.value=sub(c.value,where)
    os.makedirs(os.path.dirname(dst),exist_ok=True); wb.save(dst)
fmt=lambda n: '%02d'%n
for d,old,new,suf in P['plan']:
    nd='お題%s_%s'%(fmt(new),suf)
    for f in sorted(os.listdir(os.path.join(Z,'パラメータシート',d))):
        assert f.startswith('お題%s_'%d.split('_')[0][2:]) or f.startswith(d.split('_')[0]+'_'), f
        nf='お題%s_'%fmt(new)+f.split('_',1)[1]
        conv_xlsx(os.path.join(Z,'パラメータシート',d,f), os.path.join(O,'パラメータシート',nd,nf), nd)
for d in sorted(os.listdir(os.path.join(Z,'パラメータシート'))):
    if 'テンプレート' in d:
        for f in os.listdir(os.path.join(Z,'パラメータシート',d)):
            conv_xlsx(os.path.join(Z,'パラメータシート',d,f), os.path.join(O,'パラメータシート',d,f), d)
for f,old,new,suf in P['dplan']:
    s=open(os.path.join(Z,'構成図',f),encoding='utf-8').read()
    nf='お題%s_%s.drawio'%(fmt(new),suf)
    os.makedirs(os.path.join(O,'構成図'),exist_ok=True)
    open(os.path.join(O,'構成図',nf),'w',encoding='utf-8').write(sub(s,nf))
shutil.copytree(os.path.join(Z,'構成図','draw.io で開く設定'), os.path.join(O,'構成図','draw.io で開く設定'))
shutil.copy2(os.path.join(Z,'構成図','draw.io.url'), os.path.join(O,'構成図','draw.io.url'))
print('置きかえた数', sum(changed.values()), '対応なし', dict(unmapped))
print('出力', sum(len(fs) for _,_,fs in os.walk(O)))
