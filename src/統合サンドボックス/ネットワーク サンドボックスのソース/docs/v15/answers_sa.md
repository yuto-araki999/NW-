## 解答例 お題 213 安全に変更を流す

AUTO1 の \~/netops（/root/netops）で作業します。vault のパスワードは Vault#Pass1 です（入力の行は省いています）。

1. データ（ブランチ add-camera）

```
cd ~/netops
git switch -c add-camera
```

group\_vars/switches/vars.yml（vlans に VLAN 50 を足す）：

```
ansible_connection: ansible.netcommon.network_cli
ansible_network_os: cisco.ios.ios
ansible_user: netadmin
ansible_password: "{{ vault_netadmin_password }}"
vlans:
  - vlan_id: 10
    name: USERS
  - vlan_id: 30
    name: PRINTER
  - vlan_id: 50
    name: CAMERA
  - vlan_id: 99
    name: MGMT
```

host\_vars/acc1.yml（Gi1/0/3 を足す。acc2.yml も同じ形で、説明は PC2・PRINTER2・CAMERA2）：

```
ports:
  - name: GigabitEthernet1/0/1
    description: PC1
  - name: GigabitEthernet1/0/2
    description: PRINTER1
  - name: GigabitEthernet1/0/3
    description: CAMERA1
access:
  - name: GigabitEthernet1/0/1
    mode: access
    access:
      vlan: 10
  - name: GigabitEthernet1/0/2
    mode: access
    access:
      vlan: 30
  - name: GigabitEthernet1/0/3
    mode: access
    access:
      vlan: 50
```

```
git diff
git commit -am 'カメラ用の VLAN 50 と Gi1/0/3 のデータ'
```

2. プレイブック（同じブランチ）

\~/netops/safe\_change.yml：

```
---
- name: 安全に変更を流す（VLAN とアクセスポート）
  hosts: switches
  gather_facts: false
  serial: 1
  max_fail_percentage: 0

  pre_tasks:
    - name: 事前確認 1 つながった機器の情報を読む
      cisco.ios.ios_facts:
        gather_subset: min

    - name: 事前確認 2 インベントリの名前の機器につながっているか
      ansible.builtin.assert:
        that:
          - ansible_net_hostname | lower == inventory_hostname
        fail_msg: "{{ inventory_hostname }} のはずが {{ ansible_net_hostname }} につながっています"

    - name: 事前確認 3 データの VLAN 番号が 2〜1001 か
      ansible.builtin.assert:
        that:
          - vlans | map(attribute='vlan_id') | min >= 2
          - vlans | map(attribute='vlan_id') | max <= 1001
        fail_msg: "使えない VLAN 番号がデータにあります"

    - name: 変更前の設定を backup/ に保存する
      cisco.ios.ios_config:
        backup: true
      changed_when: false

  tasks:
    - name: VLAN を足す・変える（消さない）
      cisco.ios.ios_vlans:
        config: "{{ vlans }}"
        state: merged
      register: r_vlans

    - name: ポートの説明
      cisco.ios.ios_interfaces:
        config: "{{ ports }}"
        state: merged
      register: r_ports
      when: ports is defined

    - name: ポートの VLAN
      cisco.ios.ios_l2_interfaces:
        config: "{{ access }}"
        state: merged
      register: r_access
      when: access is defined

    - name: 送ったコマンド（--check では送る予定のコマンド）
      ansible.builtin.debug:
        msg: "{{ r_vlans.commands + (r_ports.commands | default([])) + (r_access.commands | default([])) }}"

  post_tasks:
    - name: 事後確認 1 機器の VLAN を読む
      cisco.ios.ios_vlans:
        state: gathered
      register: now_vlans
      when: not ansible_check_mode

    - name: 事後確認 2 データの VLAN が機器にそろっているか
      ansible.builtin.assert:
        that:
          - want | difference(have) | length == 0
        fail_msg: "機器にない VLAN があります：{{ want | difference(have) }}"
      vars:
        want: "{{ vlans | map(attribute='vlan_id') | list }}"
        have: "{{ now_vlans.gathered | map(attribute='vlan_id') | list }}"
      when: not ansible_check_mode

    - name: 事後確認 3 機器のポートの VLAN を読む
      cisco.ios.ios_l2_interfaces:
        state: gathered
      register: now_access
      when: access is defined and not ansible_check_mode

    - name: 事後確認 4 データのポートが機器と同じか
      ansible.builtin.assert:
        that:
          - access | difference(now_access.gathered) | length == 0
        fail_msg: "データと違うポートがあります：{{ access | difference(now_access.gathered) }}"
      when: access is defined and not ansible_check_mode

    - name: 事後確認が通ったら設定を保存する
      cisco.ios.ios_config:
        save_when: modified
      when: not ansible_check_mode
```

```
echo 'backup/' >> .gitignore
ansible-playbook safe_change.yml --syntax-check
git add safe_change.yml .gitignore
git commit -m 'safe_change.yml（事前確認・1 台ずつ・事後確認）'
git switch main
git merge add-camera
```

3. 流す

```
ansible-playbook safe_change.yml --ask-vault-pass --check
ls backup
ansible-playbook safe_change.yml --ask-vault-pass --limit acc1
（ACC1 で show interfaces status・show vlan brief）
ansible-playbook safe_change.yml --ask-vault-pass
ansible-playbook safe_change.yml --ask-vault-pass
git status
```

確認（抜粋）：

```
[root@auto1 netops]# ansible-playbook safe_change.yml --ask-vault-pass --check
（core のあと、acc1 の分）
PLAY [安全に変更を流す（VLAN とアクセスポート）] ************************************************

TASK [事前確認 1 つながった機器の情報を読む] ***************************************************
ok: [acc1]

TASK [事前確認 2 インベントリの名前の機器につながっているか] *******************************************
ok: [acc1] => {
    "changed": false,
    "msg": "All assertions passed"
}
（中略）
TASK [送ったコマンド（--check では送る予定のコマンド）] *******************************************
ok: [acc1] => {
    "msg": [
        "vlan 50",
        "name CAMERA",
        "interface GigabitEthernet1/0/3",
        "description CAMERA1",
        "interface GigabitEthernet1/0/3",
        "switchport mode access",
        "switchport access vlan 50"
    ]
}

TASK [事後確認 1 機器の VLAN を読む] ****************************************************
skipping: [acc1]
（中略）
PLAY RECAP ********************************************************************
acc1                       : ok=8    changed=3    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
acc2                       : ok=8    changed=3    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
core                       : ok=6    changed=1    unreachable=0    failed=0    skipped=7    rescued=0    ignored=0
[root@auto1 netops]# ls backup
acc1_config.2026-12-19@13:25:58  acc2_config.2026-12-19@13:26:00  core_config.2026-12-19@13:25:55
[root@auto1 netops]# ansible-playbook safe_change.yml --ask-vault-pass --limit acc1
（中略）
PLAY RECAP ********************************************************************
acc1                       : ok=13   changed=4    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
ACC1#show interfaces status | include Gi1/0/3
Gi1/0/3   CAMERA1            notconnect   50         auto     auto RJ45
ACC1#show vlan brief | include CAMERA
50   CAMERA                           active    Gi1/0/3
[root@auto1 netops]# ansible-playbook safe_change.yml --ask-vault-pass
（中略）
PLAY RECAP ********************************************************************
acc1                       : ok=13   changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
acc2                       : ok=13   changed=4    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
core                       : ok=9    changed=1    unreachable=0    failed=0    skipped=4    rescued=0    ignored=0
[root@auto1 netops]# ansible-playbook safe_change.yml --ask-vault-pass | tail -5
PLAY RECAP ********************************************************************
acc1                       : ok=13   changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
acc2                       : ok=13   changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
core                       : ok=9    changed=0    unreachable=0    failed=0    skipped=4    rescued=0    ignored=0
[root@auto1 netops]# git status
On branch main
nothing to commit, working tree clean
```

（バックアップのファイル名の日付と時刻は、流したときのものになります。）

4. 故障試験

```
sed -i 's/vlan_id: 50/vlan_id: 5000/' group_vars/switches/vars.yml
ansible-playbook safe_change.yml --ask-vault-pass --check
git restore group_vars/switches/vars.yml
```

```
TASK [事前確認 3 データの VLAN 番号が 2〜1001 か] ******************************************
fatal: [core]: FAILED! => {
    "assertion": "vlans | map(attribute='vlan_id') | max <= 1001",
    "changed": false,
    "evaluated_to": false,
    "msg": "使えない VLAN 番号がデータにあります"
}

NO MORE HOSTS LEFT *************************************************************

PLAY RECAP ********************************************************************
core                       : ok=2    changed=0    unreachable=0    failed=1    skipped=0    rescued=0    ignored=0
```

core の事前確認で止まり、acc1・acc2 は流れていません（PLAY RECAP に出ない）。

考え方：safe\_change.yml は、上から「確かめる（pre\_tasks）→ 変える（tasks）→ 確かめて保存する（post\_tasks）」の順に並んでいます。serial: 1 なので、この全部を 1 台ずつ流し、どこかで失敗した機器が出たら max\_fail\_percentage: 0 で残りの機器には流しません。事前確認 2 は「インベントリの名前（acc1）と、実際につながった機器のホスト名（ACC1）が同じか」を見るので、インベントリのアドレスの間違いで別の機器を変えてしまう事故を防ぎます。事後確認は、モジュールが「送った」ことではなく、機器から読み直した結果がデータと同じかを見ます（difference は「データにあって機器にないもの」を出すフィルター）。--check のときは機器を変えないので、事後確認と保存は when: not ansible\_check\_mode で飛ばします。

### 考えてみよう の答え（お題 213）

1. serial を書かないと、Ansible は 1 つのタスクを全台に流してから次のタスクに進みます。acc1 が事前確認で失敗すると acc1 だけが外れ、core と acc2 はそのまま変更まで進みます。事前確認は acc1 を守りますが、「いつもと違うことが起きたら全体を止めて調べる」ことができません。serial: 1 と max\_fail\_percentage: 0 があれば、失敗した時点で残りの機器には流しません。
2. --check は機器にコマンドを送らないので、機器がそのコマンドを受け付けるか（VTP のクライアントモード・ない番号のポート・権限など）、送ったあと本当にそうなったかは分かりません。事後確認は機器から読み直してデータと比べるので、「送ったつもり」ではなく「そうなった」ことを確かめられます。合わなければ fatal になり、serial で残りには広がらず、保存もしません。
3. backup/ のファイルは running-config そのものなので、enable secret やユーザーのパスワードのハッシュ、SNMP のコミュニティなどの秘密が入っています。Git に入れると、リポジトリを見られる人全員に見え、あとで消しても履歴に残ります。変更の記録はデータのコミットで十分です。バックアップを長く残すなら、見られる人を絞った別の場所に置きます。
4. 消えません。merged は「データにあるものを足す・変える」だけで、データにないものは消さないからです。消すには、ios\_vlans を state: deleted で流します（下の例）。ポートは、データで別の VLAN にするか、ios\_l2\_interfaces・ios\_interfaces の deleted で戻します。overridden でもデータに合わせられますが、データにない VLAN をすべて消すので、--check で消えるものを確かめてからにします。切り戻しの手順（プレイブック）は、変更の前に作って --check で確かめておくと安心です。

```
    - name: VLAN 50 を消す（切り戻し）
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 50
        state: deleted
```

### 変更課題の解答例（お題 213）

```
git switch -c add-camera3
（host_vars/acc2.yml の ports と access に Gi1/0/4 を足す）
git diff
git commit -am 'ACC2 の Gi1/0/4 にカメラ 3'
git switch main
git merge add-camera3
ansible-playbook safe_change.yml --ask-vault-pass --check
ansible-playbook safe_change.yml --ask-vault-pass --limit acc2
```

確認（抜粋）：

```
[root@auto1 netops]# git diff
--- a/host_vars/acc2.yml
+++ b/host_vars/acc2.yml
@@ -5,6 +5,8 @@
     description: PRINTER2
   - name: GigabitEthernet1/0/3
     description: CAMERA2
+  - name: GigabitEthernet1/0/4
+    description: CAMERA3
 access:
   - name: GigabitEthernet1/0/1
     mode: access
@@ -18,3 +20,7 @@
     mode: access
     access:
       vlan: 50
+  - name: GigabitEthernet1/0/4
+    mode: access
+    access:
+      vlan: 50
[root@auto1 netops]# ansible-playbook safe_change.yml --ask-vault-pass --check
（acc2 の分）
TASK [送ったコマンド（--check では送る予定のコマンド）] *******************************************
ok: [acc2] => {
    "msg": [
        "interface GigabitEthernet1/0/4",
        "description CAMERA3",
        "interface GigabitEthernet1/0/4",
        "switchport mode access",
        "switchport access vlan 50"
    ]
}
（中略）
PLAY RECAP ********************************************************************
acc1                       : ok=8    changed=0    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
acc2                       : ok=8    changed=2    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
core                       : ok=6    changed=0    unreachable=0    failed=0    skipped=7    rescued=0    ignored=0
[root@auto1 netops]# ansible-playbook safe_change.yml --ask-vault-pass --limit acc2
（中略）
PLAY RECAP ********************************************************************
acc2                       : ok=13   changed=3    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
ACC2#show interfaces status | include Gi1/0/[34]
Gi1/0/3   CAMERA2            notconnect   50         auto     auto RJ45
Gi1/0/4   CAMERA3            notconnect   50         auto     auto RJ45
```

## 解答例 お題 214 障害対応 101 安全な自動化

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 214-1 | 佐藤さんがインベントリにコメントを足したとき、acc1 の ansible\_host を 10.199.99.12（ACC2 のアドレス）にしてしまった。事前確認 2 が「acc1 のはずが ACC2」と止めた | git revert で inventory.ini を戻し、safe\_change.yml を流し直す |
| 214-2 | だれかが ACC2 の Gi1/0/3 を手で VLAN 10 に変えた（データは VLAN 50 のまま）。毎朝の --check が、機器とデータの差（ドリフト）を見つけた | データが正しいので、safe\_change.yml を --limit acc2 で流して機器をデータに戻す |
| 214-3 | snmp.yml のタスクに no\_log がなく、-v で ios\_config の結果（commands・updates）がそのまま画面に出た。vault はファイルを暗号化するだけで、画面に出るものは守らない | no\_log: true を足し、ansible-vault edit で値を Cam#Ro2027 に取りかえて流す。古い値は機器から消す |
| 214-4 | 1 つめ：保守業者が ACC1 を VTP クライアントにしたため、ACC1 では VLAN を作れない。2 つめ：佐藤さんが serial と max\_fail\_percentage を消したため、acc1 の失敗で止まらず core・acc2 に流れた | ACC1 を vtp mode server に戻す。git revert で serial と max\_fail\_percentage を戻して流し直す |

（コミットの番号は、テンプレートを開くたびに変わります。）

### 214-1

切り分け

1. 申告と同じく流すと、core は ok、acc1 の事前確認 2 で止まる

```
TASK [事前確認 2 インベントリの名前の機器につながっているか] *******************************************
fatal: [acc1]: FAILED! => {
    "assertion": "ansible_net_hostname | lower == inventory_hostname",
    "changed": false,
    "evaluated_to": false,
    "msg": "acc1 のはずが ACC2 につながっています"
}

NO MORE HOSTS LEFT *************************************************************

PLAY RECAP ********************************************************************
acc1                       : ok=1    changed=0    unreachable=0    failed=1    skipped=0    rescued=0    ignored=0
core                       : ok=9    changed=0    unreachable=0    failed=0    skipped=4    rescued=0    ignored=0
```

2. acc1 のつもりでつながった先を、手でも確かめる（ssh のパスワードは Minato#Adm1n。初めてのときは鍵の確認に yes）。インベントリと、その変更の記録を見る

```
[root@auto1 netops]# ssh netadmin@10.199.99.12
ACC2#show running-config | include hostname
hostname ACC2
ACC2#exit
[root@auto1 netops]# cat inventory.ini
[switches]
# コア（1 階 サーバー室）
core ansible_host=10.199.99.1
# アクセス（1 階）
acc1 ansible_host=10.199.99.12
# アクセス（2 階）
acc2 ansible_host=10.199.99.12
[root@auto1 netops]# git log --oneline -- inventory.ini
424d2d7 インベントリに設置場所のコメントを追加
12627f4 はじめの状態（VLAN 10・30・99）
[root@auto1 netops]# git show 424d2d7
commit 424d2d7bd641c48def3026999377e2a3d4f8679f
Author: Hanako Sato <hanako@minato.local>
（中略）
 [switches]
+# コア（1 階 サーバー室）
 core ansible_host=10.199.99.1
-acc1 ansible_host=10.199.99.11
+# アクセス（1 階）
+acc1 ansible_host=10.199.99.12
+# アクセス（2 階）
 acc2 ansible_host=10.199.99.12
```

原因：コメントを足したときに、acc1 の行のアドレスを acc2 と同じ 10.199.99.12 にしてしまった。acc1 として ACC2 につながったので、事前確認 2 が止めた。事前確認がなければ、acc1 のデータ（Gi1/0/4 の CAMERA4 など）が ACC2 に入っていた。

対処：インベントリの変更を revert で取り消して（コメントも消える。コメントは正しいアドレスで改めて足す）、流し直す。

```
git revert --no-edit 424d2d7
cat inventory.ini
ansible-playbook safe_change.yml --ask-vault-pass
```

```
PLAY RECAP ********************************************************************
acc1                       : ok=13   changed=3    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
acc2                       : ok=13   changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
core                       : ok=9    changed=0    unreachable=0    failed=0    skipped=4    rescued=0    ignored=0
ACC1#show interfaces status | include Gi1/0/4
Gi1/0/4   CAMERA4            notconnect   50         auto     auto RJ45
```

再発防止：インベントリも機器のデータと同じく、ブランチで直してほかの人に見てもらってからマージする。インベントリを変えたら、--check で流して事前確認 2 が全台で通ることを確かめる。事前確認（ホスト名の確認）は外さない。

### 214-2

切り分け

1. 申告と同じく --check で流す。acc2 の「ポートの VLAN」だけが changed で、送る予定のコマンドは Gi1/0/3 を VLAN 50 にするもの

```
TASK [ポートの VLAN] **************************************************************
changed: [acc2]

TASK [送ったコマンド（--check では送る予定のコマンド）] *******************************************
ok: [acc2] => {
    "msg": [
        "interface GigabitEthernet1/0/3",
        "switchport access vlan 50"
    ]
}
（中略）
PLAY RECAP ********************************************************************
acc1                       : ok=8    changed=0    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
acc2                       : ok=8    changed=1    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
core                       : ok=6    changed=0    unreachable=0    failed=0    skipped=7    rescued=0    ignored=0
```

2. ACC2 の今の設定と、データの記録を見る

```
ACC2#show interfaces status | include Gi1/0/3
Gi1/0/3   CAMERA2            notconnect   10         auto     auto RJ45
[root@auto1 netops]# git log --oneline | head -3
c562821 (HEAD -> main, add-camera) safe_change.yml（事前確認・1 台ずつ・事後確認）
d8dcbc2 カメラ用の VLAN 50 と Gi1/0/3 のデータ
3845e1f Revert "VLAN 40 GUEST を追加"
```

原因：だれかが ACC2 の Gi1/0/3 を手で VLAN 10 に変えた。データ（Git）は変わっておらず VLAN 50 のまま。カメラの VLAN（50）から外れたので映らない。--check は、機器とデータの差（ドリフト）を changed として見せた。

対処：カメラの VLAN は 50 で正しいので、データに合わせて機器を戻す。

```
ansible-playbook safe_change.yml --ask-vault-pass --limit acc2
ansible-playbook safe_change.yml --ask-vault-pass --check | tail -5
```

```
PLAY RECAP ********************************************************************
acc2                       : ok=13   changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
（--check をもう一度）
acc1                       : ok=8    changed=0    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
acc2                       : ok=8    changed=0    unreachable=0    failed=0    skipped=5    rescued=0    ignored=0
core                       : ok=6    changed=0    unreachable=0    failed=0    skipped=7    rescued=0    ignored=0
```

再発防止：Ansible で管理している設定は手で変えない。変える必要があれば、データを直して safe\_change.yml で流す（急ぎで手で変えたときは、すぐにデータにも同じ変更を入れる）。直す前に、手の変更が正しかったのか（データのほうを直すべきか）を、変えた人や関係者に確かめる。毎朝の --check（ドリフトの確認）は続ける。

### 214-3

切り分け

1. snmp.yml を読む。コミュニティを入れるタスクに no\_log がない。vault の中身（ansible-vault view）は暗号化されたファイルの中にある

```
[root@auto1 netops]# cat snmp.yml
---
- name: SNMP（読み取り専用のコミュニティ）
  hosts: switches
  gather_facts: false
  serial: 1
  max_fail_percentage: 0
  tasks:
    - name: コミュニティを入れる（値は vault の vault_snmp_ro）
      cisco.ios.ios_config:
        lines:
          - snmp-server community {{ vault_snmp_ro }} RO
        save_when: modified
[root@auto1 netops]# grep -c no_log snmp.yml
0
```

2. -v は、タスクの結果をそのまま画面に出す。ios\_config の結果には送ったコマンド（commands・updates）が入るので、vault から取り出した値がそのまま見える。vault が暗号化するのはファイル（ディスクの上）だけで、プレイブックを流すときには元の値に戻して使う

原因：秘密を扱うタスクに no\_log: true がなかった。画面共有中に -v を付けて流したので、結果の commands・updates にコミュニティ名が出た。

対処：no\_log を足してから、漏れた値を取りかえる。

snmp.yml（最後の行を足す）：

```
---
- name: SNMP（読み取り専用のコミュニティ）
  hosts: switches
  gather_facts: false
  serial: 1
  max_fail_percentage: 0
  tasks:
    - name: コミュニティを入れる（値は vault の vault_snmp_ro）
      cisco.ios.ios_config:
        lines:
          - snmp-server community {{ vault_snmp_ro }} RO
        save_when: modified
      no_log: true
```

```
ansible-vault edit group_vars/switches/vault.yml
（vi が開く。vault_snmp_ro: Cam#Ro2026 を Cam#Ro2027 に直して保存）
ansible-playbook snmp.yml --ask-vault-pass -v
```

```
TASK [コミュニティを入れる（値は vault の vault_snmp_ro）] ***********************************
changed: [core] => {"censored": "the output has been hidden due to the fact that 'no_log: true' was specified for this result", "changed": true}
（acc1・acc2 も同じ）
PLAY RECAP ********************************************************************
acc1                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
acc2                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
core                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
```

古い値を 3 台から消して（CORE・ACC1・ACC2）、コミットする：

```
configure terminal
 no snmp-server community Cam#Ro2026
end
write memory
```

```
CORE#show running-config | include snmp-server community
snmp-server community Cam#Ro2027 RO
[root@auto1 netops]# git add snmp.yml group_vars/switches/vault.yml
[root@auto1 netops]# git commit -m 'snmp.yml に no_log、コミュニティを取りかえ'
```

再発防止：パスワード・コミュニティ・鍵などを扱うタスクには no\_log: true を付ける（no\_log を付けると、失敗したときの理由も伏せられる。調べるときだけ、人に見えない場所で一時的に外す）。画面共有や録画をしながら -v を付けない。漏れた秘密はすぐに取りかえる。vault のファイルは ansible-vault edit で直し、平文のファイルを作らない。

### 214-4

切り分け

1. 申告と同じく流すと、PLAY が 1 回だけで（1 台ずつになっていない）、VLAN のタスクで core と acc2 は changed、acc1 だけ fatal

```
TASK [VLAN を足す・変える（消さない）] *****************************************************
changed: [core]
fatal: [acc1]: FAILED! => （name MEETING と % Invalid input detected at '^' marker. を含むメッセージ）
changed: [acc2]
（中略）
PLAY RECAP ********************************************************************
acc1                       : ok=4    changed=0    unreachable=0    failed=1    skipped=0    rescued=0    ignored=0
acc2                       : ok=13   changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
core                       : ok=9    changed=1    unreachable=0    failed=0    skipped=4    rescued=0    ignored=0
```

2. acc1：ios\_vlans が送るのは vlan 60 → name MEETING。name MEETING が受け付けられなかったのは、その前の vlan 60 で VLAN の設定モードに入れなかったから。ACC1 で手で入れてみる

```
ACC1#configure terminal
ACC1(config)#vlan 60
VTP VLAN configuration not allowed when device is in CLIENT mode.
ACC1(config)#end
ACC1#show vtp status | include Operating Mode
VTP Operating Mode                : Client
```

3. 止まらなかった理由：safe\_change.yml の記録を見る

```
[root@auto1 netops]# git log --oneline -- safe_change.yml | head -3
94dcc8c 時間短縮のため 1 台ずつ流すのをやめる
c562821 (add-camera) safe_change.yml（事前確認・1 台ずつ・事後確認）
[root@auto1 netops]# git show 94dcc8c
commit 94dcc8c983854aae4026f3a01c307011308b1123
Author: Hanako Sato <hanako@minato.local>
（中略）
   hosts: switches
   gather_facts: false
-  serial: 1
-  max_fail_percentage: 0
   pre_tasks:
```

原因：1 つめ、保守業者が点検のときに ACC1 を VTP クライアントにした（ほかの 2 台はサーバー）。クライアントでは VLAN を作れないので、acc1 だけ失敗した。2 つめ、佐藤さんが serial と max\_fail\_percentage を消したので、全台に同時に流れ、acc1 の失敗で止まらずに core・acc2 は変わった。

対処：ACC1 をほかの 2 台と同じサーバーモードに戻し、safe\_change.yml の変更を revert して流し直す。データは正しいので、core・acc2 は changed=0 で、acc1 にだけ VLAN 60 が入って全台がそろう。

```
ACC1(config)#vtp mode server
Setting device to VTP Server mode for VLANS.
（end → write memory）
git revert --no-edit 94dcc8c
ansible-playbook safe_change.yml --ask-vault-pass
```

```
PLAY RECAP ********************************************************************
acc1                       : ok=13   changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
acc2                       : ok=13   changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
core                       : ok=9    changed=0    unreachable=0    failed=0    skipped=4    rescued=0    ignored=0
ACC1#show vlan brief | include MEETING
60   MEETING                          active
```

（PLAY が 3 回出て、1 台ずつに戻ったことも確かめます。）

再発防止：serial・max\_fail\_percentage・事前確認などの安全装置を外す変更は、レビューで止める（時間を短くしたいなら、serial を 2 にするなど、止まる仕組みを残したまま相談する）。保守業者の作業のあとは --check で差がないか確かめ、作業の内容（設定の変更）を報告してもらう。VTP のモードがそろっているかを事前確認に足すのも一つの方法。
