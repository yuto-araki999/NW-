"""お題 194〜198（ネットワークの自動化）の解答例。run_answers_auto.py でサンドボックスに流して確かめる。
ファイルの中身は auto_files.py（後のお題のテンプレートにも同じものを置く）。"""
from answers import D, C, heredoc
import auto_files as F

PW = "Minato#Adm1n"
EN = "Minato#En4ble"
VP = "Vault#Pass1"


def hd(path, text):
    """heredoc で書く（中身の最後の改行は EOF の前）"""
    return heredoc(path, text.rstrip("\n").split("\n"))


def sw_cli(dev, lines, login=False):
    """スイッチのコンソールで設定する。login=True は aaa new-model のあと（コンソールでもログインがいる）"""
    ans = ([("netadmin"), PW] if login else []) + [EN]
    return D(dev, ["", "enable", "configure terminal"] + lines + ["end", "write memory"], ans)


ANS = {}

# ---------------------------------------------------------------- 195 Netmiko で情報を集める
ANS[195] = {"tpl": "odai195", "title": "Python と Netmiko で情報を集める", "secs": [
    {"t": "① AUTO1：pip と Netmiko を入れる", "do": [
        D("AUTO1", ["dnf install -y python3-pip", "pip3 install netmiko"])],
     "check": [C("AUTO1", ["pip3 list | grep -i -E 'netmiko|textfsm|ntc'", "python3 -c 'import netmiko; print(netmiko.__version__)'"],
                 ["netmiko           4.5.0", "ntc_templates     7.5.0", "textfsm           1.1.3"])]},
    {"t": "② まず手で SSH して、ユーザーと権限を確かめる", "do": [],
     "check": [C("AUTO1", ["ssh netadmin@acc1", "show privilege", "exit"], ["Current privilege level is 15", "Connection to acc1 closed."], ["yes", PW])]},
    {"t": "③ 機器の一覧（devices.yaml）とスクリプト（collect.py）を書く", "do": [
        D("AUTO1", ["mkdir -p /root/netauto", "cd /root/netauto"] + hd("devices.yaml", F.devices_yaml(195)) + hd("collect.py", F.COLLECT_PY)
          + ["chmod +x collect.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "ls -l", "python3 -c 'import yaml; print(yaml.safe_load(open(\"devices.yaml\")))'"],
                 ["collect.py", "devices.yaml", "'name': 'ACC3'"])]},
    {"t": "④ collect.py を流す（ACC3 はまだないので NG、ほかは続ける）", "do": [],
     "check": [C("AUTO1", ["cd /root/netauto", "./collect.py", "echo $?"],
                 ["OK  C9300-24T 17.6.4 -> backups/CORE_", "OK  C9200L-24T-4G 17.6.4 -> backups/ACC1_", "NG  NetmikoTimeoutException",
                  "成功 3 台・失敗 1 台 ['ACC3']"], [PW])]},
    {"t": "⑤ CSV とバックアップを確かめる", "do": [],
     "check": [C("AUTO1", ["cd /root/netauto", "cat inventory.csv", "grep -c notconnect ports.csv", "grep ACC1 ports.csv | head -3", "ls backups", "grep -E '^hostname|^username' backups/ACC2_*.cfg"],
                 ["name,hostname,model,serial,version,uptime", "CORE,CORE,C9300-24T,FOC", "ACC1,ACC1,C9200L-24T-4G,JAE", "ACC1,Gi1/0/1,connected,10,PC1",
                  "hostname ACC2", "username netadmin privilege 15 secret 5"])]},
]}

# ---------------------------------------------------------------- 196 Jinja2 と Netmiko で設定を配る
ANS[196] = {"tpl": "odai196", "title": "Jinja2 と Netmiko で設定を配る", "secs": [
    {"t": "① AUTO1：Jinja2 を入れる", "do": [D("AUTO1", ["pip3 install jinja2"])],
     "check": [C("AUTO1", ["python3 -c 'import jinja2; print(jinja2.__version__)'"], ["3.1.4"])]},
    {"t": "② データ（vars/switches.yaml）とテンプレート（templates/switch.j2）を書く", "do": [
        D("AUTO1", ["cd /root/netauto", "mkdir -p vars templates"] + hd("vars/switches.yaml", F.switches_yaml(196)) + hd("templates/switch.j2", F.SWITCH_J2))],
     "check": [C("AUTO1", ["cd /root/netauto", "ls vars templates"], ["switches.yaml", "switch.j2"])]},
    {"t": "③ deploy.py を書き、--dry-run で作った設定を目で確かめる", "do": [
        D("AUTO1", ["cd /root/netauto"] + hd("deploy.py", F.DEPLOY_PY) + ["chmod +x deploy.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./deploy.py --help", "./deploy.py --dry-run --limit ACC1", "./deploy.py --dry-run --limit CORE"],
                 ["--dry-run", "===== ACC1 (10.196.99.11)", " name PRINTER", "ntp server 10.196.99.10", "logging host 10.196.99.10",
                  " switchport trunk allowed vlan 10,30,99", " description PRINTER1", " switchport access vlan 30",
                  "interface Vlan30", " ip address 10.196.30.1 255.255.255.0"])]},
    {"t": "④ 機器に入れて保存し、差分を見る", "do": [],
     "check": [C("AUTO1", ["cd /root/netauto", "./deploy.py"],
                 ["===== CORE", "+ntp server 10.196.99.10", "+logging host 10.196.99.10", "- switchport trunk allowed vlan 10,99", "+ switchport trunk allowed vlan 10,30,99",
                  "+interface Vlan30", "===== ACC2", "+ description PRINTER2"], [PW])]},
    {"t": "⑤ もう一度流すと（変更なし）。スイッチ側でも確かめる", "do": [],
     "check": [C("AUTO1", ["cd /root/netauto", "./deploy.py", "ls logs"], ["（変更なし）", "ACC1_", "CORE_"], [PW]),
               C("ACC1", ["", "enable", "show vlan brief", "show interfaces status", "show running-config | include ntp|logging host", "show startup-config | include ntp"],
                 ["30   PRINTER                          active    Gi1/0/2", "Gi1/0/2   PRINTER1", "ntp server 10.196.99.10", "logging host 10.196.99.10"], [EN]),
               C("CORE", ["", "enable", "show ip interface brief | include Vlan"], ["Vlan30                     10.196.30.1     YES manual up                    up"], [EN])]},
]}

# ---------------------------------------------------------------- 197 RESTCONF
R = ["aaa new-model", "aaa authentication login default local", "aaa authorization exec default local",
     "ip http secure-server", "ip http authentication local", "restconf"]
U = "-u 'netadmin:%s'" % PW
J = "-H 'Accept: application/yang-data+json'"
B197 = "https://10.197.99.1/restconf/data"
LO0 = '{"Cisco-IOS-XE-native:Loopback": {"name": 0, "description": "RESTCONF", "ip": {"address": {"primary": {"address": "10.255.197.1", "mask": "255.255.255.255"}}}}}'
ANS[197] = {"tpl": "odai197", "title": "RESTCONF", "secs": [
    {"t": "① 3 台で RESTCONF を有効にする（aaa new-model・exec の権限・HTTPS サーバー）", "do": [
        sw_cli("CORE", R), sw_cli("ACC1", R), sw_cli("ACC2", R)],
     "check": [C("CORE", ["show platform software yang-management process", "show running-config | include ^aaa|^ip http|^restconf"],
                 ["dmiauthd         : Running", "nginx            : Running", "aaa authorization exec default local", "ip http secure-server", "restconf"])]},
    {"t": "② curl で読む（GET）：hostname・VLAN・インターフェース", "do": [],
     "check": [C("AUTO1", ["curl -k -s %s %s/Cisco-IOS-XE-native:native/hostname" % (U, B197),
                           "curl -k -s %s %s %s/Cisco-IOS-XE-native:native/hostname" % (U, J, B197),
                           "curl -k -s %s %s %s/Cisco-IOS-XE-native:native/vlan" % (U, J, B197),
                           "curl -k -s %s %s %s/ietf-interfaces:interfaces/interface=GigabitEthernet1%%2F0%%2F2" % (U, J, B197),
                           "curl -k -s -i -u netadmin:wrong %s/Cisco-IOS-XE-native:native/hostname" % B197],
                 ['<hostname xmlns="http://cisco.com/ns/yang/Cisco-IOS-XE-native">CORE</hostname>', '"Cisco-IOS-XE-native:hostname": "CORE"',
                  '"name": "PRINTER"', '"name": "GigabitEthernet1/0/2"', '"description": "ACC1"', "HTTP/1.1 401 Unauthorized"])]},
    {"t": "③ curl で書く：PUT（Loopback0 を作る）→ GET → DELETE", "do": [
        D("AUTO1", ["cd /root/netauto"] + hd("lo0.json", LO0))],
     "check": [C("AUTO1", ["cd /root/netauto",
                           "curl -k -s -i %s -X PUT -H 'Content-Type: application/yang-data+json' -d @lo0.json %s/Cisco-IOS-XE-native:native/interface/Loopback=0" % (U, B197),
                           "curl -k -s %s %s %s/Cisco-IOS-XE-native:native/interface/Loopback=0" % (U, J, B197)],
                 ["HTTP/1.1 201 Created", '"description": "RESTCONF"', '"address": "10.255.197.1"']),
               C("CORE", ["show running-config interface Loopback0", "show logging | include DMI-5-CONFIG_I"],
                 [" description RESTCONF", " ip address 10.255.197.1 255.255.255.255", "Configured from NETCONF/RESTCONF by netadmin"]),
               C("AUTO1", ["curl -k -s -i %s -X DELETE %s/Cisco-IOS-XE-native:native/interface/Loopback=0" % (U, B197)], ["HTTP/1.1 204 No Content"])]},
    {"t": "④ Python（requests）でインターフェースの一覧を出す", "do": [
        D("AUTO1", ["pip3 install requests", "cd /root/netauto"] + hd("restconf_if.py", F.restconf_if_py(197)) + ["chmod +x restconf_if.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./restconf_if.py", "./restconf_if.py 10.197.99.11"],
                 ["10.197.99.1  HTTP 200", "GigabitEthernet1/0/2    True     -                             ACC1", "Vlan99                  True     10.197.99.1/255.255.255.0",
                  "10.197.99.11  HTTP 200", "GigabitEthernet1/0/2    True     -                             PRINTER1"], [PW, PW])]},
    {"t": "⑤ restconf_vlan.py で 3 台に VLAN 40 を足して、消す", "do": [
        D("AUTO1", ["cd /root/netauto"] + hd("restconf_vlan.py", F.restconf_vlan_py(197)) + ["chmod +x restconf_vlan.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./restconf_vlan.py", "./restconf_vlan.py add 40 GUEST"],
                 ["使い方: restconf_vlan.py add", "CORE  add VLAN 40: HTTP 204 OK", "ACC2  add VLAN 40: HTTP 204 OK"], [PW]),
               C("ACC2", ["", "show vlan brief | include GUEST"], ["40   GUEST"], ["netadmin", PW]),
               C("AUTO1", ["cd /root/netauto", "./restconf_vlan.py delete 40", "./restconf_vlan.py delete 40"],
                 ["CORE  delete VLAN 40: HTTP 204 OK", "CORE  delete VLAN 40: HTTP 404"], [PW, PW])]},
]}

# ---------------------------------------------------------------- 198 NETCONF
LOGIN = ["netadmin", PW]
ANS[198] = {"tpl": "odai198", "title": "NETCONF", "secs": [
    {"t": "① 3 台で NETCONF（netconf-yang）を有効にする", "do": [
        sw_cli("CORE", ["netconf-yang"], True), sw_cli("ACC1", ["netconf-yang"], True), sw_cli("ACC2", ["netconf-yang"], True)],
     "check": [C("CORE", ["show netconf-yang status", "show platform software yang-management process | include ncsshd"],
                 ["netconf-yang: enabled", "netconf-yang candidate-datastore: disabled", "netconf-yang ssh port: 830", "ncsshd           : Running"])]},
    {"t": "② AUTO1：ncclient と xmltodict を入れ、capability を確かめる", "do": [
        D("AUTO1", ["pip3 install ncclient xmltodict", "cd /root/netauto"] + hd("nc_caps.py", F.nc_caps_py(198)) + ["chmod +x nc_caps.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./nc_caps.py"], ["10.198.99.1: session-id", ":candidate               なし", "Cisco-IOS-XE-native?     あり"], [PW])]},
    {"t": "③ nc_vlan.py：subtree で VLAN を読み、VLAN 50 を足して消す", "do": [
        D("AUTO1", ["cd /root/netauto"] + hd("nc_vlan.py", F.nc_vlan_py(198)) + ["chmod +x nc_vlan.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./nc_vlan.py list", "./nc_vlan.py add 50 CAMERA"],
                 ["CORE  10:USERS, 30:PRINTER, 99:MGMT", "ACC2  add: OK", "ACC2  10:USERS, 30:PRINTER, 50:CAMERA, 99:MGMT"], [PW, PW]),
               C("ACC1", ["", "show vlan brief | include CAMERA", "show logging | include DMI-5-CONFIG_I"], ["50   CAMERA", "Configured from NETCONF/RESTCONF by netadmin"], LOGIN),
               C("AUTO1", ["cd /root/netauto", "./nc_vlan.py delete 50", "./nc_vlan.py delete 50"],
                 ["CORE  delete: OK", "CORE  delete: RPCError data-missing"], [PW, PW])]},
    {"t": "④ CORE：candidate を有効にし、lock → candidate に書く → commit", "do": [
        sw_cli("CORE", ["netconf-yang feature candidate-datastore"], True),
        D("AUTO1", ["cd /root/netauto"] + hd("nc_candidate.py", F.nc_candidate_py(198)) + ["chmod +x nc_candidate.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./nc_caps.py", "./nc_candidate.py"], [":candidate               あり", "commit しました"], [PW, PW]),
               C("CORE", ["show running-config interface Loopback0"], [" description NETCONF-CANDIDATE", " ip address 10.255.198.1 255.255.255.255"])]},
    {"t": "⑤ nc_backup.py：running を XML で保存する", "do": [
        D("AUTO1", ["cd /root/netauto"] + hd("nc_backup.py", F.nc_backup_py(198)) + ["chmod +x nc_backup.py"])],
     "check": [C("AUTO1", ["cd /root/netauto", "./nc_backup.py", "ls backups", "grep -c '<' backups/CORE_*.xml", "grep hostname backups/ACC1_*.xml"],
                 ["CORE  -> backups/CORE_", "ACC2  -> backups/ACC2_", "<hostname>ACC1</hostname>"], [PW])]},
]}

# ---------------------------------------------------------------- 199 Ansible と Git
N = "/root/netops"
ANS[199] = {"tpl": "odai199", "title": "Ansible のリソースモジュールと Git", "secs": [
    {"t": "① AUTO1：Ansible と Git、cisco.ios コレクションを入れる", "do": [
        D("AUTO1", ["dnf install -y ansible-core git", "ansible-galaxy collection install cisco.ios"])],
     "check": [C("AUTO1", ["ansible --version | head -1", "git --version", "ansible-galaxy collection list | grep -E 'cisco.ios|netcommon'"],
                 ["ansible [core 2.14", "git version 2.43.5", "cisco.ios"])]},
    {"t": "② ~/netops：ansible.cfg・インベントリー・group_vars・host_vars、パスワードは vault で暗号化", "do": [
        D("AUTO1", ["mkdir -p %s/group_vars/switches %s/host_vars" % (N, N), "cd %s" % N]
          + hd("ansible.cfg", F.ANSIBLE_CFG) + hd("inventory.ini", F.inventory_ini(199)) + hd("group_vars/switches/vars.yml", F.GROUP_VARS)
          + hd("group_vars/switches/vault.yml", "vault_netadmin_password: %s\n" % PW)
          + hd("host_vars/acc1.yml", F.host_vars(199, "acc1")) + hd("host_vars/acc2.yml", F.host_vars(199, "acc2"))
          + ["ansible-vault encrypt group_vars/switches/vault.yml"], [VP, VP])],
     "check": [C("AUTO1", ["cd %s" % N, "head -1 group_vars/switches/vault.yml", "ansible-inventory --graph"],
                 ["$ANSIBLE_VAULT;1.1;AES256", "@switches:", "|--core", "|--acc2"])]},
    {"t": "③ プレイブックを書き、gathered で今の状態を見る（何も変えない）", "do": [
        D("AUTO1", ["cd %s" % N] + hd("gather.yml", F.GATHER_YML) + hd("vlans.yml", F.VLANS_YML) + hd("ports.yml", F.PORTS_YML))],
     "check": [C("AUTO1", ["cd %s" % N, "ansible-playbook gather.yml --ask-vault-pass"],
                 ['"msg": [', "        10,", "        30,", "        99", "core                       : ok=2    changed=0"], [VP])]},
    {"t": "④ Git で記録を始め、--check で確かめてから流す（2 回目は changed=0）", "do": [
        D("AUTO1", ["cd %s" % N] + hd(".gitignore", F.GITIGNORE)
          + ["git config --global user.name 'Taro Minato'", "git config --global user.email taro@minato.local", "git init -b main", "git add .", "git commit -m 'はじめの状態（VLAN 10・30・99）'"])],
     "check": [C("AUTO1", ["cd %s" % N, "git status", "git log --oneline", "ansible-playbook vlans.yml --ask-vault-pass --check", "ansible-playbook ports.yml --ask-vault-pass"],
                 ["On branch main", "nothing to commit, working tree clean", "(HEAD -> main) はじめの状態", "core                       : ok=1    changed=0",
                  "acc1                       : ok=2    changed=0"], [VP, VP])]},
    {"t": "⑤ ブランチで VLAN 40 を足し、マージして流す。まちがいは revert で戻す", "do": [
        D("AUTO1", ["cd %s" % N, "git switch -c add-vlan40", "cat >> group_vars/switches/vars.yml <<'EOF'", "  - vlan_id: 40", "    name: GUEST", "EOF",
                    "git diff", "git commit -am 'VLAN 40 GUEST を追加'", "git switch main", "git merge add-vlan40"])],
     "check": [C("AUTO1", ["cd %s" % N, "git log --oneline", "ansible-playbook vlans.yml --ask-vault-pass --check", "ansible-playbook vlans.yml --ask-vault-pass"],
                 ["(HEAD -> main, add-vlan40) VLAN 40 GUEST を追加", "changed: [core]", "acc2                       : ok=1    changed=1"], [VP, VP]),
               C("CORE", ["", "enable", "show vlan brief | include GUEST"], ["40   GUEST"], [EN]),
               C("AUTO1", ["cd %s" % N, "git revert --no-edit HEAD", "git log --oneline", "cat group_vars/switches/vars.yml | tail -4", "ansible-playbook vlans.yml --ask-vault-pass -v"],
                 ['Revert "VLAN 40 GUEST を追加"', '"no vlan 40"', "core                       : ok=1    changed=1"], [VP]),
               C("ACC1", ["", "enable", "show vlan brief | include GUEST|PRINTER"], ["30   PRINTER"], [EN])]},
]}
