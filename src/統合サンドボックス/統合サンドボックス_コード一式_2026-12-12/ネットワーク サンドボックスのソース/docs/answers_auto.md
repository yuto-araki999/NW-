<!--SEC a195-->
## 解答例 お題 195 Python と Netmiko で情報を集める

1. AUTO1：pip と Netmiko を入れる

AUTO1：

```
dnf install -y python3-pip
pip3 install netmiko
```

確認：

```
[root@auto1]# pip3 list | grep -i -E 'netmiko|textfsm|ntc'
[root@auto1]# python3 -c 'import netmiko; print(netmiko.__version__)'
```

2. まず手で SSH して、ユーザーと権限を確かめる

確認：

```
[root@auto1]# ssh netadmin@acc1
ACC1# show privilege
ACC1# exit
```

3. 機器の一覧（devices.yaml）とスクリプト（collect.py）を書く

AUTO1：

```
mkdir -p /root/netauto
cd /root/netauto
cat > devices.yaml <<'EOF'
# 管理する機器の一覧
devices:
  - name: CORE
    host: 10.195.99.1
  - name: ACC1
    host: 10.195.99.11
  - name: ACC2
    host: 10.195.99.12
  - name: ACC3   # 来月設置の予定
    host: 10.195.99.13
EOF
cat > collect.py <<'EOF'
#!/usr/bin/env python3
"""機器の情報を集める：inventory.csv（機種・版・シリアル）、ports.csv（ポートの状態）、backups/（設定）"""
import csv
import os
import sys
from datetime import datetime
from getpass import getpass

import yaml
from netmiko import ConnectHandler
from netmiko.exceptions import NetmikoAuthenticationException, NetmikoTimeoutException

USER = "netadmin"
PASSWORD = getpass("netadmin のパスワード: ")
TODAY = datetime.now().strftime("%Y%m%d")

with open("devices.yaml") as f:
    devices = yaml.safe_load(f)["devices"]

os.makedirs("backups", exist_ok=True)
inventory = []
ports = []
failed = []

for d in devices:
    print(f"--- {d['name']} ({d['host']})")
    params = {
        "device_type": "cisco_xe",
        "host": d["host"],
        "username": USER,
        "password": PASSWORD,
        "conn_timeout": 5,
    }
    try:
        with ConnectHandler(**params) as conn:
            ver = conn.send_command("show version", use_textfsm=True)[0]
            inventory.append({
                "name": d["name"],
                "hostname": ver["hostname"],
                "model": ver["hardware"][0],
                "serial": ver["serial"][0],
                "version": ver["version"],
                "uptime": ver["uptime"],
            })
            for p in conn.send_command("show interfaces status", use_textfsm=True):
                ports.append({"name": d["name"], "port": p["port"], "status": p["status"],
                              "vlan": p["vlan_id"], "description": p["name"]})
            config = conn.send_command("show running-config")
            path = f"backups/{ver['hostname']}_{TODAY}.cfg"
            with open(path, "w") as f:
                f.write(config + "\n")
            print(f"OK  {ver['hardware'][0]} {ver['version']} -> {path}")
    except (NetmikoTimeoutException, NetmikoAuthenticationException) as e:
        print(f"NG  {type(e).__name__}")
        failed.append(d["name"])

with open("inventory.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["name", "hostname", "model", "serial", "version", "uptime"])
    w.writeheader()
    w.writerows(inventory)
with open("ports.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["name", "port", "status", "vlan", "description"])
    w.writeheader()
    w.writerows(ports)

print(f"\n成功 {len(inventory)} 台・失敗 {len(failed)} 台 {failed}")
sys.exit(1 if failed else 0)
EOF
chmod +x collect.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ls -l
[root@auto1]# python3 -c 'import yaml; print(yaml.safe_load(open("devices.yaml")))'
```

4. collect.py を流す（ACC3 はまだないので NG、ほかは続ける）

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./collect.py
[root@auto1]# echo $?
```

5. CSV とバックアップを確かめる

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# cat inventory.csv
[root@auto1]# grep -c notconnect ports.csv
[root@auto1]# grep ACC1 ports.csv | head -3
[root@auto1]# ls backups
[root@auto1]# grep -E '^hostname|^username' backups/ACC2_*.cfg
```

考え方：Netmiko は「SSH でつなぐ → コマンドを送る → プロンプトが戻るまで待つ → 出力を返す」を代わりにやってくれるライブラリです。TextFSM（ntc-templates）で表の形の出力を辞書のリストにすると、列の位置を気にせず ver["serial"] のように取り出せます。台数が増えると、つながらない機器が必ず出てきます。try / except で例外を受け止めて記録し、残りの機器を続けるのが基本です。パスワードを聞かれたら Minato#Adm1n。

<!--SEC a196-->
## 解答例 お題 196 Jinja2 と Netmiko で設定を配る

1. AUTO1：Jinja2 を入れる

AUTO1：

```
pip3 install jinja2
```

確認：

```
[root@auto1]# python3 -c 'import jinja2; print(jinja2.__version__)'
```

2. データ（vars/switches.yaml）とテンプレート（templates/switch.j2）を書く

AUTO1：

```
cd /root/netauto
mkdir -p vars templates
cat > vars/switches.yaml <<'EOF'
# 196：全スイッチに入れる設定のデータ
common:
  ntp_server: 10.196.99.10
  syslog_server: 10.196.99.10
  vlans:
    - id: 10
      name: USERS
    - id: 30
      name: PRINTER
    - id: 99
      name: MGMT
devices:
  - name: CORE
    host: 10.196.99.1
    trunks:
      - GigabitEthernet1/0/2
      - GigabitEthernet1/0/3
    svis:
      - vlan: 30
        ip: 10.196.30.1
        mask: 255.255.255.0
    ports: []
  - name: ACC1
    host: 10.196.99.11
    trunks:
      - GigabitEthernet1/1/1
    svis: []
    ports:
      - port: GigabitEthernet1/0/1
        desc: PC1
        vlan: 10
      - port: GigabitEthernet1/0/2
        desc: PRINTER1
        vlan: 30
  - name: ACC2
    host: 10.196.99.12
    trunks:
      - GigabitEthernet1/1/1
    svis: []
    ports:
      - port: GigabitEthernet1/0/1
        desc: PC2
        vlan: 10
      - port: GigabitEthernet1/0/2
        desc: PRINTER2
        vlan: 30
EOF
cat > templates/switch.j2 <<'EOF'
{% for v in vlans %}
vlan {{ v.id }}
 name {{ v.name }}
{% endfor %}
ntp server {{ ntp_server }}
logging host {{ syslog_server }}
{% for t in trunks %}
interface {{ t }}
 switchport trunk allowed vlan {{ vlans | map(attribute='id') | join(',') }}
{% endfor %}
{% for s in svis %}
interface Vlan{{ s.vlan }}
 ip address {{ s.ip }} {{ s.mask }}
 no shutdown
{% endfor %}
{% for p in ports %}
interface {{ p.port }}
 description {{ p.desc }}
 switchport mode access
 switchport access vlan {{ p.vlan }}
{% endfor %}
EOF
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ls vars templates
```

3. deploy.py を書き、--dry-run で作った設定を目で確かめる

AUTO1：

```
cd /root/netauto
cat > deploy.py <<'EOF'
#!/usr/bin/env python3
"""vars/switches.yaml と templates/switch.j2 から設定を作って機器に入れる
  python3 deploy.py --dry-run     作った設定を表示するだけ（機器にはつながない）
  python3 deploy.py [--limit ACC1] 機器に入れて保存し、running-config の差分を表示する"""
import argparse
import difflib
import os
from datetime import datetime
from getpass import getpass

import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined
from netmiko import ConnectHandler

parser = argparse.ArgumentParser(description="スイッチに設定を配る")
parser.add_argument("--dry-run", action="store_true", help="設定を表示するだけ")
parser.add_argument("--limit", help="この名前の機器だけ")
args = parser.parse_args()

with open("vars/switches.yaml") as f:
    data = yaml.safe_load(f)
env = Environment(loader=FileSystemLoader("templates"), trim_blocks=True,
                  lstrip_blocks=True, undefined=StrictUndefined)
template = env.get_template("switch.j2")


def running(conn):
    """running-config の行（先頭の 2 行・空行・! の行は比べない）"""
    text = conn.send_command("show running-config")
    return [l for l in text.splitlines()
            if l.strip() and not l.startswith(("Building", "Current configuration", "!"))]


password = None if args.dry_run else getpass("netadmin のパスワード: ")
stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
os.makedirs("logs", exist_ok=True)

for d in data["devices"]:
    if args.limit and d["name"] != args.limit:
        continue
    config = template.render(**data["common"], **d)
    lines = [l for l in config.splitlines() if l.strip()]
    print(f"===== {d['name']} ({d['host']}) {len(lines)} 行")
    if args.dry_run:
        print(config)
        continue
    with ConnectHandler(device_type="cisco_xe", host=d["host"],
                        username="netadmin", password=password) as conn:
        before = running(conn)
        output = conn.send_config_set(lines)
        conn.save_config()
        after = running(conn)
    with open(f"logs/{d['name']}_{stamp}.log", "w") as f:
        f.write(output + "\n")
    diff = list(difflib.unified_diff(before, after, "before", "after", lineterm=""))
    print("\n".join(diff) if diff else "（変更なし）")
EOF
chmod +x deploy.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./deploy.py --help
[root@auto1]# ./deploy.py --dry-run --limit ACC1
[root@auto1]# ./deploy.py --dry-run --limit CORE
```

4. 機器に入れて保存し、差分を見る

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./deploy.py
```

5. もう一度流すと（変更なし）。スイッチ側でも確かめる

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./deploy.py
[root@auto1]# ls logs
ACC1# enable
ACC1# show vlan brief
ACC1# show interfaces status
ACC1# show running-config | include ntp|logging host
ACC1# show startup-config | include ntp
CORE# enable
CORE# show ip interface brief | include Vlan
```

考え方：設定を「データ（何を）」と「テンプレート（どう書くか）」に分けると、機器が増えてもデータを足すだけで済み、まちがいも見つけやすくなります。いきなり入れずに --dry-run で目で確かめ、入れたら前後の差分で「何が変わったか」を残します。2 回目に（変更なし）になれば、何回流しても同じ（冪等）です。

<!--SEC a197-->
## 解答例 お題 197 RESTCONF

1. 3 台で RESTCONF を有効にする（aaa new-model・exec の権限・HTTPS サーバー）

CORE：

```
enable
configure terminal
aaa new-model
aaa authentication login default local
aaa authorization exec default local
ip http secure-server
ip http authentication local
restconf
end
write memory
```

ACC1：

```
enable
configure terminal
aaa new-model
aaa authentication login default local
aaa authorization exec default local
ip http secure-server
ip http authentication local
restconf
end
write memory
```

ACC2：

```
enable
configure terminal
aaa new-model
aaa authentication login default local
aaa authorization exec default local
ip http secure-server
ip http authentication local
restconf
end
write memory
```

確認：

```
CORE# show platform software yang-management process
CORE# show running-config | include ^aaa|^ip http|^restconf
```

2. curl で読む（GET）：hostname・VLAN・インターフェース

確認：

```
[root@auto1]# curl -k -s -u 'netadmin:Minato#Adm1n' https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/hostname
[root@auto1]# curl -k -s -u 'netadmin:Minato#Adm1n' -H 'Accept: application/yang-data+json' https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/hostname
[root@auto1]# curl -k -s -u 'netadmin:Minato#Adm1n' -H 'Accept: application/yang-data+json' https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/vlan
[root@auto1]# curl -k -s -u 'netadmin:Minato#Adm1n' -H 'Accept: application/yang-data+json' https://10.197.99.1/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet1%2F0%2F2
[root@auto1]# curl -k -s -i -u netadmin:wrong https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/hostname
```

3. curl で書く：PUT（Loopback0 を作る）→ GET → DELETE

AUTO1：

```
cd /root/netauto
cat > lo0.json <<'EOF'
{"Cisco-IOS-XE-native:Loopback": {"name": 0, "description": "RESTCONF", "ip": {"address": {"primary": {"address": "10.255.197.1", "mask": "255.255.255.255"}}}}}
EOF
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# curl -k -s -i -u 'netadmin:Minato#Adm1n' -X PUT -H 'Content-Type: application/yang-data+json' -d @lo0.json https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/interface/Loopback=0
[root@auto1]# curl -k -s -u 'netadmin:Minato#Adm1n' -H 'Accept: application/yang-data+json' https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/interface/Loopback=0
CORE# show running-config interface Loopback0
CORE# show logging | include DMI-5-CONFIG_I
[root@auto1]# curl -k -s -i -u 'netadmin:Minato#Adm1n' -X DELETE https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/interface/Loopback=0
```

4. Python（requests）でインターフェースの一覧を出す

AUTO1：

```
pip3 install requests
cd /root/netauto
cat > restconf_if.py <<'EOF'
#!/usr/bin/env python3
"""RESTCONF でインターフェースの一覧を表示する（ietf-interfaces）"""
import sys
from getpass import getpass

import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
HOST = sys.argv[1] if len(sys.argv) > 1 else "10.197.99.1"
URL = f"https://{HOST}/restconf/data/ietf-interfaces:interfaces"
HEADERS = {"Accept": "application/yang-data+json"}
AUTH = ("netadmin", getpass("netadmin のパスワード: "))

r = requests.get(URL, headers=HEADERS, auth=AUTH, verify=False, timeout=10)
print(f"{HOST}  HTTP {r.status_code}")
r.raise_for_status()
print(f"{'NAME':<24}{'ENABLED':<9}{'IPv4':<30}DESCRIPTION")
for i in r.json()["ietf-interfaces:interfaces"]["interface"]:
    addrs = i.get("ietf-ip:ipv4", {}).get("address", [])
    ip = f"{addrs[0]['ip']}/{addrs[0]['netmask']}" if addrs else "-"
    print(f"{i['name']:<24}{str(i['enabled']):<9}{ip:<30}{i.get('description', '')}")
EOF
chmod +x restconf_if.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./restconf_if.py
[root@auto1]# ./restconf_if.py 10.197.99.11
```

5. restconf_vlan.py で 3 台に VLAN 40 を足して、消す

AUTO1：

```
cd /root/netauto
cat > restconf_vlan.py <<'EOF'
#!/usr/bin/env python3
"""RESTCONF で 3 台のスイッチに VLAN を足す／消す（Cisco-IOS-XE-native）
  python3 restconf_vlan.py add 40 GUEST
  python3 restconf_vlan.py delete 40"""
import sys
from getpass import getpass

import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
SWITCHES = {"CORE": "10.197.99.1", "ACC1": "10.197.99.11", "ACC2": "10.197.99.12"}
HEADERS = {"Accept": "application/yang-data+json", "Content-Type": "application/yang-data+json"}

if len(sys.argv) < 3 or sys.argv[1] not in ("add", "delete"):
    sys.exit("使い方: restconf_vlan.py add <ID> <名前> ／ restconf_vlan.py delete <ID>")
action, vid = sys.argv[1], int(sys.argv[2])
auth = ("netadmin", getpass("netadmin のパスワード: "))

for name, host in SWITCHES.items():
    base = f"https://{host}/restconf/data/Cisco-IOS-XE-native:native/vlan"
    if action == "add":
        body = {"Cisco-IOS-XE-native:vlan": {"Cisco-IOS-XE-vlan:vlan-list": [{"id": vid, "name": sys.argv[3]}]}}
        r = requests.patch(base, json=body, headers=HEADERS, auth=auth, verify=False)
    else:
        r = requests.delete(f"{base}/vlan-list={vid}", headers=HEADERS, auth=auth, verify=False)
    result = "OK" if r.ok else r.json()["errors"]["error"][0]["error-message"]
    print(f"{name:<5} {action} VLAN {vid}: HTTP {r.status_code} {result}")
EOF
chmod +x restconf_vlan.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./restconf_vlan.py
[root@auto1]# ./restconf_vlan.py add 40 GUEST
ACC2# show vlan brief | include GUEST
[root@auto1]# cd /root/netauto
[root@auto1]# ./restconf_vlan.py delete 40
[root@auto1]# ./restconf_vlan.py delete 40
```

考え方：RESTCONF は「URL で設定の木の場所を指し、HTTP のメソッドで操作する」API です。画面の文字を読み取る Netmiko と違い、答えが JSON・XML のデータなので、Python でそのまま使えます。RESTCONF を使うユーザーは権限 15 が要り、そのために aaa new-model と aaa authorization exec default local を入れます。

<!--SEC a198-->
## 解答例 お題 198 NETCONF

1. 3 台で NETCONF（netconf-yang）を有効にする

CORE：

```
enable
configure terminal
netconf-yang
end
write memory
```

ACC1：

```
enable
configure terminal
netconf-yang
end
write memory
```

ACC2：

```
enable
configure terminal
netconf-yang
end
write memory
```

確認：

```
CORE# show netconf-yang status
CORE# show platform software yang-management process | include ncsshd
```

2. AUTO1：ncclient と xmltodict を入れ、capability を確かめる

AUTO1：

```
pip3 install ncclient xmltodict
cd /root/netauto
cat > nc_caps.py <<'EOF'
#!/usr/bin/env python3
"""NETCONF でつないで、機器が対応している機能（capability）を確かめる"""
import sys
from getpass import getpass

from ncclient import manager

HOST = sys.argv[1] if len(sys.argv) > 1 else "10.198.99.1"
with manager.connect(host=HOST, port=830, username="netadmin", password=getpass("netadmin のパスワード: "),
                     hostkey_verify=False, device_params={"name": "iosxe"}) as m:
    caps = list(m.server_capabilities)
    print(f"{HOST}: session-id {m.session_id}, capability {len(caps)} 個")
    for key in (":candidate", ":rollback-on-error", ":validate", "Cisco-IOS-XE-native?", "ietf-interfaces?"):
        print(f"  {key:<24}", "あり" if any(key in c for c in caps) else "なし")
EOF
chmod +x nc_caps.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./nc_caps.py
```

3. nc_vlan.py：subtree で VLAN を読み、VLAN 50 を足して消す

AUTO1：

```
cd /root/netauto
cat > nc_vlan.py <<'EOF'
#!/usr/bin/env python3
"""NETCONF で 3 台のスイッチの VLAN を見る／足す／消す
  python3 nc_vlan.py list
  python3 nc_vlan.py add 50 CAMERA
  python3 nc_vlan.py delete 50"""
import sys
from getpass import getpass

import xmltodict
from ncclient import manager
from ncclient.operations import RPCError

SWITCHES = {"CORE": "10.198.99.1", "ACC1": "10.198.99.11", "ACC2": "10.198.99.12"}
NATIVE = "http://cisco.com/ns/yang/Cisco-IOS-XE-native"
VLAN = "http://cisco.com/ns/yang/Cisco-IOS-XE-vlan"
FILTER = f'<native xmlns="{NATIVE}"><vlan><vlan-list xmlns="{VLAN}"/></vlan></native>'

action = sys.argv[1] if len(sys.argv) > 1 else "list"
password = getpass("netadmin のパスワード: ")

for name, host in SWITCHES.items():
    with manager.connect(host=host, port=830, username="netadmin", password=password,
                         hostkey_verify=False, device_params={"name": "iosxe"}) as m:
        if action == "add":
            vid, vname = sys.argv[2], sys.argv[3]
            cfg = (f'<config><native xmlns="{NATIVE}"><vlan><vlan-list xmlns="{VLAN}">'
                   f"<id>{vid}</id><name>{vname}</name></vlan-list></vlan></native></config>")
        elif action == "delete":
            cfg = (f'<config><native xmlns="{NATIVE}"><vlan><vlan-list xmlns="{VLAN}" '
                   f'xmlns:nc="urn:ietf:params:xml:ns:netconf:base:1.0" nc:operation="delete">'
                   f"<id>{sys.argv[2]}</id></vlan-list></vlan></native></config>")
        if action in ("add", "delete"):
            try:
                print(f"{name:<5} {action}:", "OK" if m.edit_config(target="running", config=cfg).ok else "NG")
            except RPCError as e:
                print(f"{name:<5} {action}: RPCError {e.tag} {e.message}")
        reply = m.get_config(source="running", filter=("subtree", FILTER))
        data = xmltodict.parse(reply.data_xml)["data"]
        vlans = data["native"]["vlan"]["vlan-list"] if data else []
        if isinstance(vlans, dict):
            vlans = [vlans]
        print(f"{name:<5}", ", ".join(f"{v['id']}:{v.get('name', '-')}" for v in vlans))
EOF
chmod +x nc_vlan.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./nc_vlan.py list
[root@auto1]# ./nc_vlan.py add 50 CAMERA
ACC1# show vlan brief | include CAMERA
ACC1# show logging | include DMI-5-CONFIG_I
[root@auto1]# cd /root/netauto
[root@auto1]# ./nc_vlan.py delete 50
[root@auto1]# ./nc_vlan.py delete 50
```

4. CORE：candidate を有効にし、lock → candidate に書く → commit

CORE：

```
enable
configure terminal
netconf-yang feature candidate-datastore
end
write memory
```

AUTO1：

```
cd /root/netauto
cat > nc_candidate.py <<'EOF'
#!/usr/bin/env python3
"""candidate（下書き）に書いてから commit する。途中で失敗したら下書きを捨てる"""
from getpass import getpass

from ncclient import manager
from ncclient.operations import RPCError

HOST = "10.198.99.1"
NATIVE = "http://cisco.com/ns/yang/Cisco-IOS-XE-native"
CONFIG = f"""<config><native xmlns="{NATIVE}">
  <interface><Loopback><name>0</name><description>NETCONF-CANDIDATE</description>
    <ip><address><primary><address>10.255.198.1</address><mask>255.255.255.255</mask></primary></address></ip>
  </Loopback></interface>
</native></config>"""

with manager.connect(host=HOST, port=830, username="netadmin", password=getpass("netadmin のパスワード: "),
                     hostkey_verify=False, device_params={"name": "iosxe"}) as m:
    with m.locked(target="candidate"):
        try:
            m.edit_config(target="candidate", config=CONFIG)
            m.commit()
            print("commit しました")
        except RPCError as e:
            m.discard_changes()
            print(f"失敗したので下書きを捨てました: {e.message}")
EOF
chmod +x nc_candidate.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./nc_caps.py
[root@auto1]# ./nc_candidate.py
CORE# show running-config interface Loopback0
```

5. nc_backup.py：running を XML で保存する

AUTO1：

```
cd /root/netauto
cat > nc_backup.py <<'EOF'
#!/usr/bin/env python3
"""NETCONF で running の設定を XML で取り出して backups/ に保存する"""
import os
from datetime import datetime
from getpass import getpass
from xml.dom.minidom import parseString

from ncclient import manager

SWITCHES = {"CORE": "10.198.99.1", "ACC1": "10.198.99.11", "ACC2": "10.198.99.12"}
NATIVE = "http://cisco.com/ns/yang/Cisco-IOS-XE-native"
password = getpass("netadmin のパスワード: ")
os.makedirs("backups", exist_ok=True)
today = datetime.now().strftime("%Y%m%d")

for name, host in SWITCHES.items():
    with manager.connect(host=host, port=830, username="netadmin", password=password,
                         hostkey_verify=False, device_params={"name": "iosxe"}) as m:
        reply = m.get_config(source="running", filter=("subtree", f'<native xmlns="{NATIVE}"/>'))
        path = f"backups/{name}_{today}.xml"
        with open(path, "w") as f:
            f.write(parseString(reply.data_xml).toprettyxml(indent="  "))
        print(f"{name:<5} -> {path}")
EOF
chmod +x nc_backup.py
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./nc_backup.py
[root@auto1]# ls backups
[root@auto1]# grep -c '<' backups/CORE_*.xml
[root@auto1]# grep hostname backups/ACC1_*.xml
```

考え方：NETCONF は SSH の上で XML の RPC をやりとりする API です。subtree フィルターで欲しい所だけ読み、edit_config で書きます。candidate（下書き）を使うと、複数の変更をまとめて commit でき、途中で失敗したら discard_changes で捨てられます。lock は、ほかの人や別のスクリプトと同時に変えないためのものです。

<!--SEC a199-->
## 解答例 お題 199 Ansible のリソースモジュールと Git

1. AUTO1：Ansible と Git、cisco.ios コレクションを入れる

AUTO1：

```
dnf install -y ansible-core git
ansible-galaxy collection install cisco.ios
```

確認：

```
[root@auto1]# ansible --version | head -1
[root@auto1]# git --version
[root@auto1]# ansible-galaxy collection list | grep -E 'cisco.ios|netcommon'
```

2. ~/netops：ansible.cfg・インベントリー・group_vars・host_vars、パスワードは vault で暗号化

AUTO1：

```
mkdir -p /root/netops/group_vars/switches /root/netops/host_vars
cd /root/netops
cat > ansible.cfg <<'EOF'
[defaults]
inventory = inventory.ini
host_key_checking = False
EOF
cat > inventory.ini <<'EOF'
[switches]
core ansible_host=10.199.99.1
acc1 ansible_host=10.199.99.11
acc2 ansible_host=10.199.99.12
EOF
cat > group_vars/switches/vars.yml <<'EOF'
ansible_connection: ansible.netcommon.network_cli
ansible_network_os: cisco.ios.ios
ansible_user: netadmin
ansible_password: "{{ vault_netadmin_password }}"
vlans:
  - vlan_id: 10
    name: USERS
  - vlan_id: 30
    name: PRINTER
  - vlan_id: 99
    name: MGMT
EOF
cat > group_vars/switches/vault.yml <<'EOF'
vault_netadmin_password: Minato#Adm1n
EOF
cat > host_vars/acc1.yml <<'EOF'
ports:
  - name: GigabitEthernet1/0/1
    description: PC1
  - name: GigabitEthernet1/0/2
    description: PRINTER1
access:
  - name: GigabitEthernet1/0/1
    mode: access
    access:
      vlan: 10
  - name: GigabitEthernet1/0/2
    mode: access
    access:
      vlan: 30
EOF
cat > host_vars/acc2.yml <<'EOF'
ports:
  - name: GigabitEthernet1/0/1
    description: PC2
  - name: GigabitEthernet1/0/2
    description: PRINTER2
access:
  - name: GigabitEthernet1/0/1
    mode: access
    access:
      vlan: 10
  - name: GigabitEthernet1/0/2
    mode: access
    access:
      vlan: 30
EOF
ansible-vault encrypt group_vars/switches/vault.yml
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# head -1 group_vars/switches/vault.yml
[root@auto1]# ansible-inventory --graph
```

3. プレイブックを書き、gathered で今の状態を見る（何も変えない）

AUTO1：

```
cd /root/netops
cat > gather.yml <<'EOF'
---
- name: 今の VLAN とポートを見る（何も変えない）
  hosts: switches
  gather_facts: false
  tasks:
    - name: VLAN
      cisco.ios.ios_vlans:
        state: gathered
      register: v
    - name: 表示
      ansible.builtin.debug:
        msg: "{{ v.gathered | map(attribute='vlan_id') | list }}"
EOF
cat > vlans.yml <<'EOF'
---
- name: VLAN をデータどおりにする（ないものは消す）
  hosts: switches
  gather_facts: false
  tasks:
    - name: VLAN
      cisco.ios.ios_vlans:
        config: "{{ vlans }}"
        state: overridden
EOF
cat > ports.yml <<'EOF'
---
- name: アクセスポート（説明と VLAN）
  hosts: switches
  gather_facts: false
  tasks:
    - name: 説明
      cisco.ios.ios_interfaces:
        config: "{{ ports }}"
        state: merged
      when: ports is defined
    - name: VLAN
      cisco.ios.ios_l2_interfaces:
        config: "{{ access }}"
        state: merged
      when: access is defined
EOF
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# ansible-playbook gather.yml --ask-vault-pass
```

4. Git で記録を始め、--check で確かめてから流す（2 回目は changed=0）

AUTO1：

```
cd /root/netops
cat > .gitignore <<'EOF'
*.retry
backups/
EOF
git config --global user.name 'Taro Minato'
git config --global user.email taro@minato.local
git init -b main
git add .
git commit -m 'はじめの状態（VLAN 10・30・99）'
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# git status
[root@auto1]# git log --oneline
[root@auto1]# ansible-playbook vlans.yml --ask-vault-pass --check
[root@auto1]# ansible-playbook ports.yml --ask-vault-pass
```

5. ブランチで VLAN 40 を足し、マージして流す。まちがいは revert で戻す

AUTO1：

```
cd /root/netops
git switch -c add-vlan40
cat >> group_vars/switches/vars.yml <<'EOF'
  - vlan_id: 40
    name: GUEST
EOF
git diff
git commit -am 'VLAN 40 GUEST を追加'
git switch main
git merge add-vlan40
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# git log --oneline
[root@auto1]# ansible-playbook vlans.yml --ask-vault-pass --check
[root@auto1]# ansible-playbook vlans.yml --ask-vault-pass
CORE# enable
CORE# show vlan brief | include GUEST
[root@auto1]# cd /root/netops
[root@auto1]# git revert --no-edit HEAD
[root@auto1]# git log --oneline
[root@auto1]# cat group_vars/switches/vars.yml | tail -4
[root@auto1]# ansible-playbook vlans.yml --ask-vault-pass -v
ACC1# enable
ACC1# show vlan brief | include GUEST|PRINTER
```

考え方：リソースモジュールは「どうなっていてほしいか（データ）」を渡すと、今の設定を読んで差だけをコマンドにします。merged は足す・変えるだけ、overridden はデータにないものを消します。データは Git で記録し、変更はブランチで試してマージ、まちがいは revert で取り消します。vault のパスワードは Vault#Pass1、netadmin のパスワードは vault の中です。

<!--SEC a200-->
## 解答例 お題 200〜202 障害対応（ネットワークの自動化編）

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 200-1 | ACC2 の vty が transport input telnet になっていた（ssh が消えた）。22 番で待っていないので、Netmiko は TCP の接続に失敗する（NetmikoTimeoutException）。手の ssh でも Connection refused | ACC2：line vty 0 4 → transport input ssh → write memory |
| 200-2 | ACC1 の netadmin が privilege 1 で作り直されていた。ログインはできるが ACC1> のままで、configure terminal が使えない（Netmiko の send_config_set が ValueError: Failed to enter configuration mode.）。show running-config も使えない | ACC1：username netadmin privilege 15 secret Minato#Adm1n → write memory（スクリプトに secret を渡して enable() する手もあるが、ほかのスイッチとそろえる） |
| 200-3 | CORE の vty が login（vty のパスワード）になっていた。login local でないとローカルユーザー（netadmin）で認証しないので、正しいパスワードでも NetmikoAuthenticationException | CORE：line vty 0 4 → login local（no password で vty のパスワードも消す）→ write memory |
| 201-1 | CORE から aaa authorization exec default local が消えていた。aaa new-model のもとでは、これがないとローカルユーザーの privilege 15 が効かず権限 1 になる。RESTCONF・NETCONF は権限 15 が要るので 401（access-denied）。ssh でも CORE> になる | CORE：aaa authorization exec default local → write memory |
| 201-2 | ACC1 の ip http access-class ipv4 RESTCONF-ACL が 10.198.99.20 だけ許可していた（AUTO1 は .10）。HTTPS（443）の接続が受け付けられず、requests は ConnectionError、curl は接続できない | ACC1：ip access-list standard RESTCONF-ACL → permit 10.198.99.10（AUTO1 を足す。まちがえた .20 は消してよい）→ write memory |
| 201-3 | ACC2 の NETCONF-ACL を permit 10.198.99.0 255.255.255.0 と書いていた。ACL はサブネットマスクではなくワイルドカードマスクなので、「最後のオクテットが 0 のアドレスだけ」の意味になる（show access-lists では permit 0.0.0.0, wildcard bits 255.255.255.0）。AUTO1（.10）は 830 番につながらない | ACC2：no ip access-list standard NETCONF-ACL → ip access-list standard NETCONF-ACL → permit 10.198.99.0 0.0.0.255 → write memory |
| 202-1 | ACC2 の RSA の鍵が消えていた（crypto key zeroize rsa）。鍵がないと SSH のサーバーが止まるので、22 番につながらない（Ansible の network_cli は ssh connect failed: Connection refused で fatal） | ACC2：crypto key generate rsa modulus 2048 → write memory（ip ssh version 2 はそのまま） |
| 202-2 | 佐藤さんのコミット「使っていない VLAN を整理」で group_vars/switches/vars.yml から VLAN 30（PRINTER）が消え、vlans.yml（state: overridden）で全スイッチから VLAN 30 が消えた。Gi1/0/2 は access vlan 30 のまま（VLAN がないので通信できない） | AUTO1：git log・git show でコミットを見つける → git revert --no-edit HEAD → ansible-playbook vlans.yml --ask-vault-pass（機器を手で直すと、次に流したときにまた消える。直すのはデータ） |
| 202-3 | host_vars/acc1.yml の Gi1/0/2 の description の行の字下げが 1 つ少なかった（スペース 3 つ）。YAML として読めないので、プレイブックは最初に ERROR! で止まる。コミットされていない変更（git status で modified） | AUTO1：git status・git diff で変更を見る → git restore host_vars/acc1.yml で戻す（説明を変えたいなら、字下げを直してからコミット） |

200-1 の直し方と確かめ方：

ACC2：

```
enable
configure terminal
line vty 0 4
transport input ssh
end
write memory
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./collect.py
```

200-2 の直し方と確かめ方：

ACC1：

```
enable
configure terminal
username netadmin privilege 15 secret Minato#Adm1n
end
write memory
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./deploy.py
```

200-3 の直し方と確かめ方：

CORE：

```
enable
configure terminal
line vty 0 4
login local
no password
end
write memory
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./collect.py
CORE# show running-config | section line vty
```

201-1 の直し方と確かめ方：

CORE：

```
enable
configure terminal
aaa authorization exec default local
end
write memory
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./restconf_if.py
[root@auto1]# ./nc_caps.py
```

201-2 の直し方と確かめ方：

ACC1：

```
enable
configure terminal
ip access-list standard RESTCONF-ACL
no permit 10.198.99.20
permit 10.198.99.10
end
write memory
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./restconf_vlan.py add 60 LAB
[root@auto1]# ./restconf_vlan.py delete 60
```

201-3 の直し方と確かめ方：

ACC2：

```
enable
configure terminal
no ip access-list standard NETCONF-ACL
ip access-list standard NETCONF-ACL
permit 10.198.99.0 0.0.0.255
end
write memory
```

確認：

```
[root@auto1]# cd /root/netauto
[root@auto1]# ./nc_vlan.py list
ACC2# show access-lists
```

202-1 の直し方と確かめ方：

ACC2：

```
enable
configure terminal
crypto key generate rsa modulus 2048
end
write memory
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# ansible-playbook gather.yml --ask-vault-pass
```

202-2 の直し方と確かめ方：

AUTO1：

```
cd /root/netops
git revert --no-edit HEAD
ansible-playbook vlans.yml --ask-vault-pass
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# git log --oneline -3
ACC1# show vlan brief | include PRINTER
ACC1# show interfaces status | include Gi1/0/2
```

202-3 の直し方と確かめ方：

AUTO1：

```
cd /root/netops
git restore host_vars/acc1.yml
```

確認：

```
[root@auto1]# cd /root/netops
[root@auto1]# git status
[root@auto1]# ansible-playbook ports.yml --ask-vault-pass
```

