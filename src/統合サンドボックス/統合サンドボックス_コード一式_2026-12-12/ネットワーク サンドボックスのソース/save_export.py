import json,base64,sys
src,dst=sys.argv[1],sys.argv[2]
arr=json.load(open(src))
for a in arr:
    t=a.get('text','')
    if t.startswith('{'):
        d=json.loads(t)
        b=base64.b64decode(d['data']['bytes_b64'])
        open(dst,'wb').write(b)
        print(d['data']['name'], d['data'].get('pages'), len(b), d['data'].get('notes'))
