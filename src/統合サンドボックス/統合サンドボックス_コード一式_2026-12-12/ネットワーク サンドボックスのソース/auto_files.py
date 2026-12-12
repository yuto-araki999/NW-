"""お題 195〜202（ネットワークの自動化）で AUTO1 に置くファイルの中身。
解答例（answers_auto.py）はこれを heredoc で書き、後のお題のテンプレート（gen_tpl_auto.py → add_odai_tpl_auto.js）は
完成形として最初から置いておく。n はお題の番号（アドレスの 10.n.）。"""

PW = "Minato#Adm1n"


def devices_yaml(n, acc3=True):
    s = "# 管理する機器の一覧\ndevices:\n"
    for name, h in (("CORE", 1), ("ACC1", 11), ("ACC2", 12)):
        s += "  - name: %s\n    host: 10.%d.99.%d\n" % (name, n, h)
    if acc3:
        s += "  - name: ACC3   # 来月設置の予定\n    host: 10.%d.99.13\n" % n
    return s


COLLECT_PY = '''#!/usr/bin/env python3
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
                f.write(config + "\\n")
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

print(f"\\n成功 {len(inventory)} 台・失敗 {len(failed)} 台 {failed}")
sys.exit(1 if failed else 0)
'''


def switches_yaml(n):
    return '''# 196：全スイッチに入れる設定のデータ
common:
  ntp_server: 10.%(n)d.99.10
  syslog_server: 10.%(n)d.99.10
  vlans:
    - id: 10
      name: USERS
    - id: 30
      name: PRINTER
    - id: 99
      name: MGMT
devices:
  - name: CORE
    host: 10.%(n)d.99.1
    trunks:
      - GigabitEthernet1/0/2
      - GigabitEthernet1/0/3
    svis:
      - vlan: 30
        ip: 10.%(n)d.30.1
        mask: 255.255.255.0
    ports: []
  - name: ACC1
    host: 10.%(n)d.99.11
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
    host: 10.%(n)d.99.12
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
''' % {"n": n}


SWITCH_J2 = '''{% for v in vlans %}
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
'''

DEPLOY_PY = '''#!/usr/bin/env python3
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
        f.write(output + "\\n")
    diff = list(difflib.unified_diff(before, after, "before", "after", lineterm=""))
    print("\\n".join(diff) if diff else "（変更なし）")
'''


def restconf_if_py(n):
    return '''#!/usr/bin/env python3
"""RESTCONF でインターフェースの一覧を表示する（ietf-interfaces）"""
import sys
from getpass import getpass

import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
HOST = sys.argv[1] if len(sys.argv) > 1 else "10.%d.99.1"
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
''' % n


def restconf_vlan_py(n):
    return '''#!/usr/bin/env python3
"""RESTCONF で 3 台のスイッチに VLAN を足す／消す（Cisco-IOS-XE-native）
  python3 restconf_vlan.py add 40 GUEST
  python3 restconf_vlan.py delete 40"""
import sys
from getpass import getpass

import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
SWITCHES = {"CORE": "10.%(n)d.99.1", "ACC1": "10.%(n)d.99.11", "ACC2": "10.%(n)d.99.12"}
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
''' % {"n": n}


def nc_caps_py(n):
    return '''#!/usr/bin/env python3
"""NETCONF でつないで、機器が対応している機能（capability）を確かめる"""
import sys
from getpass import getpass

from ncclient import manager

HOST = sys.argv[1] if len(sys.argv) > 1 else "10.%d.99.1"
with manager.connect(host=HOST, port=830, username="netadmin", password=getpass("netadmin のパスワード: "),
                     hostkey_verify=False, device_params={"name": "iosxe"}) as m:
    caps = list(m.server_capabilities)
    print(f"{HOST}: session-id {m.session_id}, capability {len(caps)} 個")
    for key in (":candidate", ":rollback-on-error", ":validate", "Cisco-IOS-XE-native?", "ietf-interfaces?"):
        print(f"  {key:<24}", "あり" if any(key in c for c in caps) else "なし")
''' % n


def nc_vlan_py(n):
    return '''#!/usr/bin/env python3
"""NETCONF で 3 台のスイッチの VLAN を見る／足す／消す
  python3 nc_vlan.py list
  python3 nc_vlan.py add 50 CAMERA
  python3 nc_vlan.py delete 50"""
import sys
from getpass import getpass

import xmltodict
from ncclient import manager
from ncclient.operations import RPCError

SWITCHES = {"CORE": "10.%(n)d.99.1", "ACC1": "10.%(n)d.99.11", "ACC2": "10.%(n)d.99.12"}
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
''' % {"n": n}


def nc_candidate_py(n):
    return '''#!/usr/bin/env python3
"""candidate（下書き）に書いてから commit する。途中で失敗したら下書きを捨てる"""
from getpass import getpass

from ncclient import manager
from ncclient.operations import RPCError

HOST = "10.%d.99.1"
NATIVE = "http://cisco.com/ns/yang/Cisco-IOS-XE-native"
CONFIG = f"""<config><native xmlns="{NATIVE}">
  <interface><Loopback><name>0</name><description>NETCONF-CANDIDATE</description>
    <ip><address><primary><address>10.255.%d.1</address><mask>255.255.255.255</mask></primary></address></ip>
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
''' % (n, n)


def nc_backup_py(n):
    return '''#!/usr/bin/env python3
"""NETCONF で running の設定を XML で取り出して backups/ に保存する"""
import os
from datetime import datetime
from getpass import getpass
from xml.dom.minidom import parseString

from ncclient import manager

SWITCHES = {"CORE": "10.%(n)d.99.1", "ACC1": "10.%(n)d.99.11", "ACC2": "10.%(n)d.99.12"}
NATIVE = "http://cisco.com/ns/yang/Cisco-IOS-XE-native"
password = getpass("netadmin のパスワード: ")
os.makedirs("backups", exist_ok=True)
today = datetime.now().strftime("%%Y%%m%%d")

for name, host in SWITCHES.items():
    with manager.connect(host=host, port=830, username="netadmin", password=password,
                         hostkey_verify=False, device_params={"name": "iosxe"}) as m:
        reply = m.get_config(source="running", filter=("subtree", f'<native xmlns="{NATIVE}"/>'))
        path = f"backups/{name}_{today}.xml"
        with open(path, "w") as f:
            f.write(parseString(reply.data_xml).toprettyxml(indent="  "))
        print(f"{name:<5} -> {path}")
''' % {"n": n}


# ---------------------------------------------------------------- 199 Ansible と Git
ANSIBLE_CFG = '''[defaults]
inventory = inventory.ini
host_key_checking = False
'''


def inventory_ini(n):
    return '''[switches]
core ansible_host=10.%(n)d.99.1
acc1 ansible_host=10.%(n)d.99.11
acc2 ansible_host=10.%(n)d.99.12
''' % {"n": n}


GROUP_VARS = '''ansible_connection: ansible.netcommon.network_cli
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
'''

VLANS_YML = '''---
- name: VLAN をデータどおりにする（ないものは消す）
  hosts: switches
  gather_facts: false
  tasks:
    - name: VLAN
      cisco.ios.ios_vlans:
        config: "{{ vlans }}"
        state: overridden
'''

PORTS_YML = '''---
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
'''

GATHER_YML = '''---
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
'''


def host_vars(n, name):
    pc = {"acc1": ("PC1", "PRINTER1"), "acc2": ("PC2", "PRINTER2")}[name]
    return '''ports:
  - name: GigabitEthernet1/0/1
    description: %s
  - name: GigabitEthernet1/0/2
    description: %s
access:
  - name: GigabitEthernet1/0/1
    mode: access
    access:
      vlan: 10
  - name: GigabitEthernet1/0/2
    mode: access
    access:
      vlan: 30
''' % pc


GITIGNORE = '''*.retry
backups/
'''
