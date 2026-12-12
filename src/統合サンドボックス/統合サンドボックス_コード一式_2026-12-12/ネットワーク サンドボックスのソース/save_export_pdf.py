import json,base64,sys
# Docs の export（pdf）の結果ファイルから PDF を取り出す: python3 save_export_pdf.py 結果.txt 出力.pdf
src,dst=sys.argv[1],sys.argv[2]
for a in json.load(open(src)):
    t=a.get('text','')
    if t.lstrip().startswith('{') and 'bytes_b64' in t:
        d=json.loads(t)['data']
        open(dst,'wb').write(base64.b64decode(d['bytes_b64']))
        print(dst.split('/')[-1], d.get('pages'), 'pages', d.get('notes'))
