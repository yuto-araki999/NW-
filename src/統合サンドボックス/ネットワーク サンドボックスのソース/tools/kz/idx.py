# 12/28 構成図.zip（利用者の PC の NW検証環境）を今の番号に直して取り込んだときのスクリプト（/tmp のパスは作業用）
import json, os, re, openpyxl, glob
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill
from copy import copy
P=json.load(open('/tmp/kz/work/plan.json')); o2n={int(k):v for k,v in P['o2n'].items()}
R='/home/claude/nw-/artifacts/07_お題系/パラメータシート'; O='/tmp/kz/out/パラメータシート'
have=set()
for base in (R,O):
    for p in glob.glob(base+'/*/*.xlsx'): have.add(os.path.relpath(p,base))
tdirs=[d for d in os.listdir(O) if 'テンプレート' in d]
wb=openpyxl.load_workbook(R+'/00_一覧.xlsx'); ws=wb['一覧']
hdr=ws.cell(4,5); ws.cell(4,6).value='備考'; ws.cell(4,6)._style=copy(hdr._style); ws.column_dimensions['F'].width=40
fixed=0; missing=[]
for r in range(5, ws.max_row+1):
    b,c=ws.cell(r,2).value, ws.cell(r,3).value
    if not (b and c): continue
    if f'{b}/{c}' in have: continue
    m=re.match(r'お題(\d+)_(.*)',b)
    if m:
        new=o2n[int(m.group(1))]; nb='お題%02d_%s'%(new,m.group(2)); nc='お題%02d_'%new+c.split('_',1)[1]
    else:
        nd=[d for d in tdirs if d.endswith(b)]; nb=nd[0] if nd else b; nc=c
    ws.cell(r,2).value=nb; ws.cell(r,3).value=nc; fixed+=1
    if f'{nb}/{nc}' not in have:
        missing.append(nc); ws.cell(r,6).value='ファイルがない（作った記録だけが残っている）'
    ws.cell(r,6)._style=copy(ws.cell(r,5)._style)
ws['A2'].value=('構成ごとのフォルダに、機種ごとのファイルがあります。各ファイルは「表紙」「共通設定」「可変_…」のシートで構成しています。'
 'フォルダ名・ファイル名・表紙のお題の番号は、今のお題集の番号です（12/24 より前の番号で作ったものも、12/28 に今の番号に直しました）。'
 'F 列に「ファイルがない」とあるものは、一覧にだけ残っていて、ファイルが見つからなかったものです。')
ws.row_dimensions[2].height=48
os.makedirs('/tmp/kz/out/パラメータシート',exist_ok=True)
wb.save('/tmp/kz/out/パラメータシート/00_一覧.xlsx')
print('直した行', fixed, 'ない', len(missing)); print(missing)
rows=[[c.value for c in r][:3] for r in ws.iter_rows(min_row=5) if r[1].value]
print('一覧の行', len(rows), 'ファイルあり', sum(1 for r in rows if f'{r[1]}/{r[2]}' in have))
