"""変更課題：お題 195〜199（ネットワークの自動化）。完成形（out/snap/odaiNNN.json）から解答例を流して確かめる。出力は out/henkou/<お題>.txt"""
import sys, os, time; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(195, 200))
PW, EN, VP = "Minato#Adm1n", "Minato#En4ble", "Vault#Pass1"
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
U = "-u 'netadmin:%s'" % PW
J = "-H 'Accept: application/yang-data+json'"
CT = "-H 'Content-Type: application/yang-data+json'"
B197 = "https://10.197.99.1/restconf/data"


def hd(path, text):
    return ["cat > %s <<'EOF'" % path] + text.split("\n") + ["EOF"]


UNUSED_PY = '''#!/usr/bin/env python3
"""ports.csv から使っていないポート（notconnect）を機器ごとに数え、unused.csv に書く"""
import csv
from collections import Counter

with open("ports.csv", newline="") as f:
    unused = [r for r in csv.DictReader(f) if r["status"] == "notconnect"]

with open("unused.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["name", "port", "vlan"])
    w.writeheader()
    for r in unused:
        w.writerow({"name": r["name"], "port": r["port"], "vlan": r["vlan"]})

for name, n in Counter(r["name"] for r in unused).items():
    print(f"{name:<5} 未使用 {n} ポート")'''

res = {}
for no in nos:
    h = H(); open_json_snap(h, "/home/claude/lab/out/snap/odai%d.json" % no); R = h.run
    log = []; ok = False
    if no == 195:
        o0 = R('AUTO1', ['cd /root/netauto', './collect.py'], [PW])
        o = R('AUTO1', hd('unused.py', UNUSED_PY) + ['chmod +x unused.py', './unused.py', 'head -4 unused.csv', 'grep -c notconnect ports.csv', 'tail -n +2 unused.csv | wc -l'])
        log += [o0, o]
        tail = o.split('./unused.py')[-1]
        ok = 'CORE  未使用' in tail and 'ACC1  未使用' in tail and 'name,port,vlan' in tail
    if no == 196:
        o = R('AUTO1', ['cd /root/netauto', "python3 - <<'EOF'",
                        "import yaml",
                        "d = yaml.safe_load(open('vars/switches.yaml'))",
                        "print([p['port'] for p in d['devices'][2]['ports']])",
                        "EOF"])
        add = ["cd /root/netauto"] + ["cat >> vars/switches.yaml <<'EOF'", "      - port: GigabitEthernet1/0/3", "        desc: PRINTER3", "        vlan: 30", "EOF"] + [
               "tail -10 vars/switches.yaml", "./deploy.py --dry-run --limit ACC2 | tail -8"]
        o1 = R('AUTO1', add)
        o2 = R('AUTO1', ['./deploy.py --limit ACC2'], [PW])
        o3 = R('ACC2', ['', 'enable', 'show vlan brief | include PRINTER', 'show interfaces status | include Gi1/0/3'], [EN])
        log += [o, o1, o2, o3]
        ok = 'desc: PRINTER3' in o1 and '+ description PRINTER3' in o2 and '+ switchport access vlan 30' in o2 and 'Gi1/0/3' in o3.split('show vlan brief')[-1].split('show interfaces')[0]
    if no == 197:
        lo0 = '{"Cisco-IOS-XE-native:Loopback": {"name": 0, "description": "RESTCONF", "ip": {"address": {"primary": {"address": "10.255.197.1", "mask": "255.255.255.255"}}}}}'
        desc = '{"Cisco-IOS-XE-native:Loopback": {"name": 0, "description": "RESTCONF-UPDATED"}}'
        o = R('AUTO1', ['cd /root/netauto'] + hd('lo0.json', lo0) + hd('lo0-desc.json', desc) + [
            "curl -k -s -o /dev/null -w '%%{http_code}\\n' %s -X PUT %s -d @lo0.json %s/Cisco-IOS-XE-native:native/interface/Loopback=0" % (U, CT, B197),
            "curl -k -s -i %s -X PATCH %s -d @lo0-desc.json %s/Cisco-IOS-XE-native:native/interface/Loopback=0 | head -1" % (U, CT, B197),
            "curl -k -s %s %s %s/Cisco-IOS-XE-native:native/interface/Loopback=0" % (U, J, B197)])
        o2 = R('CORE', ['', 'enable', 'show running-config interface Loopback0'], ['netadmin', PW, EN])
        log += [o, o2]
        ok = 'HTTP/1.1 204' in o and '"description": "RESTCONF-UPDATED"' in o and '"address": "10.255.197.1"' in o and ' ip address 10.255.197.1 255.255.255.255' in o2
    if no == 198:
        o = R('AUTO1', ['cd /root/netauto', './nc_vlan.py add 30 PRINTERS'], [PW])
        o2 = R('ACC1', ['', 'show vlan brief | include PRINTER'], ['netadmin', PW])
        log += [o, o2]
        ok = 'ACC2  10:USERS, 30:PRINTERS, 99:MGMT' in o and '30   PRINTERS' in o2
    if no == 199:
        N = "/root/netops"
        o = R('AUTO1', ['cd %s' % N, 'git switch -c rename-mgmt', "sed -i 's/name: MGMT/name: MANAGEMENT/' group_vars/switches/vars.yml", 'git diff', "git commit -qam 'VLAN 99 の名前を MANAGEMENT に'",
                        'ansible-playbook vlans.yml --ask-vault-pass --check -v'], [VP])
        o2 = R('AUTO1', ['git switch main', 'git merge rename-mgmt', 'ansible-playbook vlans.yml --ask-vault-pass', 'git log --oneline | head -3'], [VP])
        o3 = R('ACC1', ['', 'enable', 'show vlan brief | include 99'], [EN])
        log += [o, o2, o3]
        ok = '+    name: MANAGEMENT' in o and 'name MANAGEMENT' in o.split('--check -v')[-1] and 'changed=1' in o2 and 'MANAGEMENT' in o3.split('show vlan brief')[-1]
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
    res[no] = ok
    print(no, 'OK' if ok else 'NG')
print(res)
