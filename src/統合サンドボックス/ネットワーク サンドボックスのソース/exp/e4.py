import sys,json; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
h.tpl('odai3015')
print(J("""(function(){ const N=App.net, B=new Builder(N); a0Pol(N,5); B.apicOob('apic1','10.60.99.1','255.255.255.0');
 B.linux('auto1','AUTO1',300,560,'10.60.99.10','255.255.255.0',''); B.link('auto1','Ethernet0','apic1','eth1-1'); B.lxPkg('auto1',['python3-pip']); autoPip(B,'auto1',['requests']);
 N.recompute(); N.recompute(); return 'ok'; })()"""))
def put(path, text):
    J("(function(){ const L=lxOf(App.net.dev('auto1')); L.fs[%s]=%s; return 1; })()" % (json.dumps(path), json.dumps(text)))
put('/root/t1.py', '''import requests, urllib3, json
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
APIC = "https://10.60.99.1"
s = requests.Session()
s.verify = False
r = s.post(f"{APIC}/api/aaaLogin.json", json={"aaaUser": {"attributes": {"name": "admin", "pwd": "ApicLab#2026"}}})
print(r.status_code, list(s.cookies.keys()))
tok = r.json()["imdata"][0]["aaaLogin"]["attributes"]
print(tok["refreshTimeoutSeconds"], tok["userName"], len(tok["token"]))
r = s.get(f"{APIC}/api/class/fvAEPg.json", params={"rsp-subtree": "children", "rsp-subtree-class": "fvRsBd"})
d = r.json()
print(r.status_code, d["totalCount"])
for mo in d["imdata"]:
    a = mo["fvAEPg"]["attributes"]
    bd = [c["fvRsBd"]["attributes"]["tnFvBDName"] for c in mo["fvAEPg"].get("children", [])]
    print(a["dn"], bd)
r = s.get(f"{APIC}/api/class/fvAEPg.json", params={"query-target-filter": 'eq(fvAEPg.name,"EPG-WEB")'})
print(r.json()["totalCount"])
r = s.get(f"{APIC}/api/mo/uni/tn-TENANT01.json", params={"query-target": "children", "target-subtree-class": "fvBD"})
print([x["fvBD"]["attributes"]["name"] for x in r.json()["imdata"]])
r = s.get(f"{APIC}/api/class/fabricNode.json")
for x in r.json()["imdata"]:
    a = x["fabricNode"]["attributes"]; print(a["id"], a["name"], a["role"], a["fabricSt"])
r = s.get(f"{APIC}/api/class/faultInst.json"); print("faults", r.json()["totalCount"])
body = {"fvAEPg": {"attributes": {"dn": "uni/tn-TENANT01/ap-AP-PROFILE01/epg-EPG-BATCH", "name": "EPG-BATCH"}, "children": [
  {"fvRsBd": {"attributes": {"tnFvBDName": "BD-AP"}}},
  {"fvRsDomAtt": {"attributes": {"tDn": "uni/phys-PHYS-DOM01"}}},
  {"fvRsPathAtt": {"attributes": {"tDn": "topology/pod-1/paths-102/pathep-[eth1/3]", "encap": "vlan-160", "mode": "untagged"}}},
  {"fvRsCons": {"attributes": {"tnVzBrCPName": "DB-SVC"}}}]}}
r = s.post(f"{APIC}/api/mo/uni/tn-TENANT01/ap-AP-PROFILE01/epg-EPG-BATCH.json", json=body)
print("post", r.status_code, r.text)
r = s.get(f"{APIC}/api/mo/uni/tn-TENANT01/ap-AP-PROFILE01/epg-EPG-BATCH.json", params={"rsp-subtree": "full"})
print(json.dumps(r.json())[:600])
r = requests.get(f"{APIC}/api/class/fvTenant.json", verify=False)
print("nocookie", r.status_code, r.json()["imdata"][0]["error"]["attributes"]["text"])
r = requests.get(f"{APIC}/api/class/fvTenant.json", verify=False, cookies={"APIC-cookie": "abc"})
print("bad", r.status_code, r.json()["imdata"][0]["error"]["attributes"]["text"])
r = s.get(f"{APIC}/api/class/fvAepg.json"); print("badcls", r.status_code, r.text[:200])
r = requests.post(f"{APIC}/api/aaaLogin.json", json={"aaaUser": {"attributes": {"name": "admin", "pwd": "x"}}}, verify=False)
print("login ng", r.status_code, r.text)
r = s.delete(f"{APIC}/api/mo/uni/tn-TENANT01/ap-AP-PROFILE01/epg-EPG-BATCH.json"); print("del", r.status_code)
r = s.get(f"{APIC}/api/mo/uni/tn-TENANT01/ap-AP-PROFILE01/epg-EPG-BATCH.json"); print("after del", r.json()["totalCount"])
''')
print(h.run('AUTO1',['ping -c 1 -W 1 10.60.99.1','python3 /root/t1.py']))
print(J("JSON.stringify(App.net.dev('apic1').aci.pol.audit.slice(0,4))"))
