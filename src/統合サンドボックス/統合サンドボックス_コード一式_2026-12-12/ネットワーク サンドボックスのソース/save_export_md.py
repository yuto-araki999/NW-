import json,base64,sys
# Docs の export（markdown/text）の結果ファイルから本文を取り出す: python3 save_export_md.py 結果.txt 出力.md
src,dst=sys.argv[1],sys.argv[2]
arr=json.load(open(src))
for a in arr:
    t=a.get('text','')
    if t.lstrip().startswith('{'):
        d=json.loads(t)['data']
        md=base64.b64decode(d['bytes_b64']).decode('utf8') if d.get('bytes_b64') else d.get('text') or d.get('content')
        open(dst,'w',encoding='utf8').write(md)
        print(d.get('name'), len(md))
