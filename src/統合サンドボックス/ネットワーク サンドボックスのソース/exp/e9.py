import sys,json; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
h.tpl('odai3016')
print(h.run('AUTO1',["curl -sk -X POST https://10.60.99.1/api/aaaLogin.json -d '{\"aaaUser\":{\"attributes\":{\"name\":\"admin\",\"pwd\":\"ApicLab#2026\"}}}' -c cookie.txt -o /dev/null -w '%{http_code}\\n'",'cat cookie.txt | cut -c1-80',
  "curl -sk -b cookie.txt 'https://10.60.99.1/api/class/fvTenant.json?query-target-filter=eq(fvTenant.name,\"TENANT01\")' | python3 -m json.tool | head -20",
  "curl -sk -b cookie.txt https://10.60.99.1/api/class/fvBD.json | python3 -c 'import json,sys; print([x[\"fvBD\"][\"attributes\"][\"name\"] for x in json.load(sys.stdin)[\"imdata\"]])'"]))
