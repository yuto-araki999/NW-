#!/usr/bin/env python3
"""障害対応 199〜201 の解答（原因・直し方）。python3 ts_auto.py [200-1 …] で、再現 → 直す → 確かめる をサンドボックスで流す。
gen_answer_md_auto.py もこれを読む。"""
import sys
from harness import H

PW, EN, VP = "Minato#Adm1n", "Minato#En4ble", "Vault#Pass1"
LOGIN = ["netadmin", PW, EN]   # aaa new-model のあと（お題 197 の土台）のコンソール


def cli(dev, lines, ans):
    return (dev, ["", "enable", "configure terminal"] + lines + ["end", "write memory"], ans)


TS = [
    dict(no="200-1", tpl="ts200_1",
         cause="ACC2 の vty が transport input telnet になっていた（ssh が消えた）。22 番で待っていないので、Netmiko は TCP の接続に失敗する（NetmikoTimeoutException）。手の ssh でも Connection refused",
         fixs="ACC2：line vty 0 4 → transport input ssh → write memory",
         repro=[("AUTO1", ["cd /root/netauto", "./collect.py", "ssh netadmin@acc2"], [PW], ["--- ACC2", "NG  NetmikoTimeoutException", "port 22: Connection refused"]),
                ("ACC2", ["", "enable", "show running-config | section line vty"], [EN], [" transport input telnet"])],
         fix=[cli("ACC2", ["line vty 0 4", "transport input ssh"], [EN])],
         verify=[("AUTO1", ["cd /root/netauto", "./collect.py"], [PW], ["OK  C9200L-24T-4G 17.6.4 -> backups/ACC2_", "成功 3 台・失敗 1 台 ['ACC3']"])]),
    dict(no="200-2", tpl="ts200_2",
         cause="ACC1 の netadmin が privilege 1 で作り直されていた。ログインはできるが ACC1> のままで、configure terminal が使えない（Netmiko の send_config_set が ValueError: Failed to enter configuration mode.）。show running-config も使えない",
         fixs="ACC1：username netadmin privilege 15 secret Minato#Adm1n → write memory（スクリプトに secret を渡して enable() する手もあるが、ほかのスイッチとそろえる）",
         repro=[("AUTO1", ["cd /root/netauto", "./deploy.py", "ssh netadmin@acc1", "show privilege", "exit"], [PW, "yes", PW], ["===== ACC1", "ValueError: Failed to enter configuration mode.", "Current privilege level is 1"]),
                ("ACC1", ["", "enable", "show running-config | include username"], [EN], ["username netadmin secret 5"])],
         fix=[cli("ACC1", ["username netadmin privilege 15 secret Minato#Adm1n"], [EN])],
         verify=[("AUTO1", ["cd /root/netauto", "./deploy.py"], [PW], ["===== ACC1", "===== ACC2", "（変更なし）"])]),
    dict(no="200-3", tpl="ts200_3",
         cause="CORE の vty が login（vty のパスワード）になっていた。login local でないとローカルユーザー（netadmin）で認証しないので、正しいパスワードでも NetmikoAuthenticationException",
         fixs="CORE：line vty 0 4 → login local（no password で vty のパスワードも消す）→ write memory",
         repro=[("AUTO1", ["cd /root/netauto", "./collect.py"], [PW], ["--- CORE", "NG  NetmikoAuthenticationException"]),
                ("CORE", ["", "enable", "show running-config | section line vty"], [EN], [" password Vty#Pass1", " login"])],
         fix=[cli("CORE", ["line vty 0 4", "login local", "no password"], [EN])],
         verify=[("AUTO1", ["cd /root/netauto", "./collect.py"], [PW], ["OK  C9300-24T 17.6.4 -> backups/CORE_", "成功 3 台・失敗 1 台 ['ACC3']"]),
                 ("CORE", ["show running-config | section line vty"], [], [" login local"])]),
    dict(no="201-1", tpl="ts201_1",
         cause="CORE から aaa authorization exec default local が消えていた。aaa new-model のもとでは、これがないとローカルユーザーの privilege 15 が効かず権限 1 になる。RESTCONF・NETCONF は権限 15 が要るので 401（access-denied）。ssh でも CORE> になる",
         fixs="CORE：aaa authorization exec default local → write memory",
         repro=[("AUTO1", ["cd /root/netauto", "./restconf_if.py", "curl -k -s -u 'netadmin:%s' https://10.198.99.1/restconf/data/Cisco-IOS-XE-native:native/hostname" % PW],
                 [PW], ["10.198.99.1  HTTP 401", "requests.exceptions.HTTPError: 401 Client Error: Unauthorized", '"error-tag": "access-denied"']),
                ("CORE", ["", "enable", "show running-config | include ^aaa"], LOGIN, ["aaa authentication login default local"])],
         fix=[cli("CORE", ["aaa authorization exec default local"], [])],
         verify=[("AUTO1", ["cd /root/netauto", "./restconf_if.py", "./nc_caps.py"], [PW, PW], ["10.198.99.1  HTTP 200", "Vlan99", "10.198.99.1: session-id"])]),
    dict(no="201-2", tpl="ts201_2",
         cause="ACC1 の ip http access-class ipv4 RESTCONF-ACL が 10.198.99.20 だけ許可していた（AUTO1 は .10）。HTTPS（443）の接続が受け付けられず、requests は ConnectionError、curl は接続できない",
         fixs="ACC1：ip access-list standard RESTCONF-ACL → permit 10.198.99.10（AUTO1 を足す。まちがえた .20 は消してよい）→ write memory",
         repro=[("AUTO1", ["cd /root/netauto", "./restconf_vlan.py add 60 LAB", "curl -k -s -o /dev/null -w '%{http_code}\\n' https://10.198.99.11/restconf", "echo $?"], [PW],
                 ["CORE  add VLAN 60: HTTP 204 OK", "requests.exceptions.ConnectionError"]),
                ("ACC1", ["", "enable", "show running-config | include ip http", "show access-lists"], LOGIN, ["ip http access-class ipv4 RESTCONF-ACL", "10 permit 10.198.99.20"])],
         fix=[cli("ACC1", ["ip access-list standard RESTCONF-ACL", "no permit 10.198.99.20", "permit 10.198.99.10"], [])],
         verify=[("AUTO1", ["cd /root/netauto", "./restconf_vlan.py add 60 LAB", "./restconf_vlan.py delete 60"], [PW, PW],
                  ["ACC1  add VLAN 60: HTTP 204 OK", "ACC2  add VLAN 60: HTTP 204 OK", "ACC2  delete VLAN 60: HTTP 204 OK"])]),
    dict(no="201-3", tpl="ts201_3",
         cause="ACC2 の NETCONF-ACL を permit 10.198.99.0 255.255.255.0 と書いていた。ACL はサブネットマスクではなくワイルドカードマスクなので、「最後のオクテットが 0 のアドレスだけ」の意味になる（show access-lists では permit 0.0.0.0, wildcard bits 255.255.255.0）。AUTO1（.10）は 830 番につながらない",
         fixs="ACC2：no ip access-list standard NETCONF-ACL → ip access-list standard NETCONF-ACL → permit 10.198.99.0 0.0.0.255 → write memory",
         repro=[("AUTO1", ["cd /root/netauto", "./nc_vlan.py list"], [PW], ["ACC1  10:USERS", "ncclient.transport.errors.SSHError: Could not open socket to 10.198.99.12:830"]),
                ("ACC2", ["", "enable", "show running-config | include netconf", "show access-lists"], LOGIN, ["netconf-yang ssh ipv4 access-list name NETCONF-ACL", "permit 0.0.0.0, wildcard bits 255.255.255.0"])],
         fix=[cli("ACC2", ["no ip access-list standard NETCONF-ACL", "ip access-list standard NETCONF-ACL", "permit 10.198.99.0 0.0.0.255"], [])],
         verify=[("AUTO1", ["cd /root/netauto", "./nc_vlan.py list"], [PW], ["ACC2  10:USERS, 30:PRINTER, 99:MGMT"]),
                 ("ACC2", ["show access-lists"], [], ["permit 10.198.99.0, wildcard bits 0.0.0.255"])]),
    dict(no="202-1", tpl="ts202_1",
         cause="ACC2 の RSA の鍵が消えていた（crypto key zeroize rsa）。鍵がないと SSH のサーバーが止まるので、22 番につながらない（Ansible の network_cli は ssh connect failed: Connection refused で fatal）",
         fixs="ACC2：crypto key generate rsa modulus 2048 → write memory（ip ssh version 2 はそのまま）",
         repro=[("AUTO1", ["cd /root/netops", "ansible-playbook gather.yml --ask-vault-pass", "ssh netadmin@acc2"], [VP], ["fatal: [acc2]: FAILED!", "ssh connect failed: Connection refused", "port 22: Connection refused"]),
                ("ACC2", ["", "enable", "show ip ssh", "show crypto key mypubkey rsa"], [EN], ["SSH Disabled"])],
         fix=[cli("ACC2", ["crypto key generate rsa modulus 2048"], [EN])],
         verify=[("AUTO1", ["cd /root/netops", "ansible-playbook gather.yml --ask-vault-pass"], [VP], ["acc2                       : ok=2    changed=0    unreachable=0"])]),
    dict(no="202-2", tpl="ts202_2",
         cause="佐藤さんのコミット「使っていない VLAN を整理」で group_vars/switches/vars.yml から VLAN 30（PRINTER）が消え、vlans.yml（state: overridden）で全スイッチから VLAN 30 が消えた。Gi1/0/2 は access vlan 30 のまま（VLAN がないので通信できない）",
         fixs="AUTO1：git log・git show でコミットを見つける → git revert --no-edit HEAD → ansible-playbook vlans.yml --ask-vault-pass（機器を手で直すと、次に流したときにまた消える。直すのはデータ）",
         repro=[("ACC1", ["", "enable", "show vlan brief", "show interfaces status"], [EN], ["Gi1/0/2   PRINTER1           notconnect   30"]),
                ("AUTO1", ["cd /root/netops", "git log --oneline", "git show HEAD --stat", "git show HEAD"], [], ["使っていない VLAN を整理", "Author: Hanako Sato <hanako@minato.local>", "-  - vlan_id: 30", "-    name: PRINTER"])],
         fix=[("AUTO1", ["cd /root/netops", "git revert --no-edit HEAD", "ansible-playbook vlans.yml --ask-vault-pass"], [VP])],
         verify=[("AUTO1", ["cd /root/netops", "git log --oneline -3"], [], ['Revert "使っていない VLAN を整理"']),
                 ("ACC1", ["show vlan brief | include PRINTER", "show interfaces status | include Gi1/0/2"], [], ["30   PRINTER", "Gi1/0/2   PRINTER1           notconnect   30"])]),
    dict(no="202-3", tpl="ts202_3",
         cause="host_vars/acc1.yml の Gi1/0/2 の description の行の字下げが 1 つ少なかった（スペース 3 つ）。YAML として読めないので、プレイブックは最初に ERROR! で止まる。コミットされていない変更（git status で modified）",
         fixs="AUTO1：git status・git diff で変更を見る → git restore host_vars/acc1.yml で戻す（説明を変えたいなら、字下げを直してからコミット）",
         repro=[("AUTO1", ["cd /root/netops", "ansible-playbook ports.yml --ask-vault-pass", "git status", "git diff"], [VP], ["ERROR!", "acc1.yml", "modified:   host_vars/acc1.yml", "+   description: PRINTER1-2F"])],
         fix=[("AUTO1", ["cd /root/netops", "git restore host_vars/acc1.yml"], [])],
         verify=[("AUTO1", ["cd /root/netops", "git status", "ansible-playbook ports.yml --ask-vault-pass"], [VP], ["nothing to commit, working tree clean", "acc1                       : ok=2    changed=0"])]),
]


def run(t):
    h = H()
    h.tpl(t["tpl"])
    log = []
    for stage in ("repro", "fix", "verify"):
        for st in t[stage]:
            dev, cmds, ans = st[0], st[1], st[2]
            o = h.run(dev, cmds, ans)
            log.append("### %s %s\n%s" % (stage, dev, o))
            if len(st) > 3:
                miss = [e for e in st[3] if e not in o]
                h.ok(not miss, "%s %s %s" % (t["no"], stage, dev), (o + "\nMISSING: %r" % miss) if miss else None)
    import os
    os.makedirs("out/log", exist_ok=True)
    open("out/log/ts%s.txt" % t["no"], "w").write("\n".join(log))
    h.done()


if __name__ == "__main__":
    want = sys.argv[1:]
    for t in TS:
        if not want or t["no"] in want:
            run(t)
