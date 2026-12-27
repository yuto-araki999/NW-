import sys,json; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
print(J("JSON.stringify(TEMPLATES.filter(function(T){ return /^お題 (69|70|71|72|73|271|272)\\b/.test(T.name); }).map(function(T){ return T.id+' '+T.name.slice(0,24); }))"))
h.tpl('ts3016_6')
print(h.run('AUTO1',['cd /root/aci','cat token.txt | wc -c','curl -sk -H "Cookie: APIC-cookie=$(cat token.txt)" https://10.60.99.1/api/class/fvTenant.json; echo','curl -sk -b "APIC-cookie=$(cat token.txt)" https://10.60.99.1/api/class/fvTenant.json; echo',
  "curl -sk -X POST https://10.60.99.1/api/aaaLogin.json -d '{\"aaaUser\":{\"attributes\":{\"name\":\"admin\",\"pwd\":\"ApicLab#2026\"}}}' -c cookie.txt -o /dev/null -w '%{http_code}\\n'", 'ls']))
