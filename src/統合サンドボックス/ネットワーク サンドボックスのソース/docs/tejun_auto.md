「お題集（ネットワークの自動化編）」のお題 195〜199 を進める手順です。この分野の機器には画面（GUI）がないので、すべてコンソールです。自動化サーバー AUTO1 でファイルを書いてスクリプトやプレイブックを流し、スイッチのコンソールでは API を使うための設定と、結果の確認をします。パラシ（パラメータシート）のどのシートの値を、どこで使うかを、作る順に並べました。

### コンソールの使い方

- AUTO1：ダブルクリックでコンソール（[root@auto1 ~]#、root）。ファイルは vi で書くか、お題集の解答例の「cat > ファイル名 <<'EOF' … EOF」の塊を貼り付けます（1 行ずつ実行され、EOF までがファイルになります。Python は字下げが意味を持つので、行頭のスペースを消さない）
- Python のスクリプトは chmod +x してから ./名前.py（1 行目の #!/usr/bin/env python3 で python3 が動く）。止めるときは Ctrl+C
- パスワードを聞かれたら：スクリプトの「netadmin のパスワード:」は Minato#Adm1n、Ansible の「Vault password:」は Vault#Pass1（お題 199）。入れた文字は表示されません
- スイッチ：aaa new-model を入れるまでは、コンソールはパスワードなしで開き、enable のパスワードは Minato#En4ble。入れたあと（お題 197 の途中から）は、Username: netadmin・Password: Minato#Adm1n でログインしてから enable
- 確かめるとき：スクリプトの最後の行（成功 N 台・HTTP 204 OK・commit しました）と、スイッチの show（show vlan brief・show running-config | include …・show logging | include DMI）の両方を見る

| お題 | パラシ（フォルダ） | おもに使うもの |
| --- | --- | --- |
| 195 | お題195\_PythonとNetmikoで情報を集める | AUTO1（dnf・pip・vi・python3）、スイッチは確認だけ |
| 196 | お題196\_Jinja2とNetmikoで設定を配る | AUTO1（YAML・Jinja2・deploy.py）、スイッチは確認だけ |
| 197 | お題197\_RESTCONF | スイッチ（aaa・ip http・restconf）、AUTO1（curl・requests） |
| 198 | お題198\_NETCONF | スイッチ（netconf-yang・candidate）、AUTO1（ncclient・xmltodict） |
| 199 | お題199\_AnsibleのリソースモジュールとGit | AUTO1（ansible-core・ansible-vault・git） |

## お題 195 Python と Netmiko で情報を集める

対象のパラシ：「お題195\_PythonとNetmikoで情報を集める\_自動化」（自動化の値・AUTO1\_パッケージ・AUTO1\_ファイル）。

### 作業の順番

1. **pip と Netmiko**（AUTO1\_パッケージ）
    - AUTO1：dnf install -y python3-pip → pip3 install netmiko
    - 確認：pip3 list | grep -i -E 'netmiko|textfsm|ntc'（netmiko 4.5.0・textfsm 1.1.3・ntc\_templates 7.5.0）
2. **手で SSH**（自動化の値の「接続」）
    - ssh netadmin@acc1（初めては yes、パスワード）→ show privilege で 15 → exit
3. **機器の一覧**（AUTO1\_ファイル の devices.yaml）
    - mkdir -p /root/netauto → cd /root/netauto → devices.yaml（CORE・ACC1・ACC2・ACC3、字下げはスペース 2 つ）
4. **スクリプト**（AUTO1\_ファイル の collect.py）
    - collect.py を書く → chmod +x collect.py
5. **流して確かめる**
    - ./collect.py → パスワード → OK が 3 台、ACC3 が NG（NetmikoTimeoutException）、「成功 3 台・失敗 1 台」→ echo $? で 1
    - cat inventory.csv・grep notconnect ports.csv・ls backups

## お題 196 Jinja2 と Netmiko で設定を配る

対象のパラシ：「お題196\_Jinja2とNetmikoで設定を配る\_自動化」（自動化の値・VLAN・インターフェース・スイッチ\_管理・AUTO1\_ファイル）。

### 作業の順番

1. **Jinja2**（AUTO1\_パッケージ）
    - pip3 install jinja2
2. **データ**（VLAN・インターフェース・スイッチ\_管理 の NTP・syslog → AUTO1\_ファイル の vars/switches.yaml）
    - cd /root/netauto → mkdir -p vars templates → vars/switches.yaml（common に VLAN 10・30・99 と ntp\_server・syslog\_server、devices に CORE・ACC1・ACC2 の host・trunks・svis・ports）
3. **テンプレート**（templates/switch.j2）
    - VLAN → ntp server・logging host → トランクの allowed vlan → SVI → アクセスポート の順
4. **スクリプトと dry-run**（deploy.py）
    - deploy.py を書く → chmod +x → ./deploy.py --dry-run --limit ACC1（設定を目で確かめる。VLAN 30・PRINTER1・allowed vlan 10,30,99）→ --limit CORE（interface Vlan30）
5. **入れる**
    - ./deploy.py → パスワード → 3 台の差分（+ntp server・+logging host・allowed vlan の - と +・+ description）
    - もう一度 ./deploy.py → 3 台とも（変更なし）
6. **スイッチで確かめる**
    - ACC1：show vlan brief（30 PRINTER に Gi1/0/2）・show interfaces status・show startup-config | include ntp
    - CORE：show ip interface brief | include Vlan（Vlan30 up/up）

## お題 197 RESTCONF

対象のパラシ：「お題197\_RESTCONF\_自動化」（自動化の値・スイッチ\_管理・AUTO1\_ファイル）。

### 作業の順番

1. **AAA と HTTPS と RESTCONF**（スイッチ\_管理 の新規の行）
    - CORE・ACC1・ACC2 それぞれ：enable → configure terminal → aaa new-model → aaa authentication login default local → aaa authorization exec default local → ip http secure-server → ip http authentication local → restconf → end → write memory
    - このあとコンソールを開き直すとログインが要る（netadmin）
    - 確認：CORE で show platform software yang-management process（nginx・dmiauthd が Running）
2. **curl で読む**（自動化の値の URL・ヘッダー）
    - AUTO1：curl -k -s -u 'netadmin:Minato#Adm1n' https://10.197.99.1/restconf/data/Cisco-IOS-XE-native:native/hostname（XML）→ -H 'Accept: application/yang-data+json' を付けて JSON → …/native/vlan → …/ietf-interfaces:interfaces/interface=GigabitEthernet1%2F0%2F2
    - パスワードをまちがえて -i を付け、HTTP/1.1 401 を見る
3. **curl で書く**（AUTO1\_ファイル の lo0.json）
    - lo0.json を書く → curl -k -s -i -u … -X PUT -H 'Content-Type: application/yang-data+json' -d @lo0.json …/native/interface/Loopback=0（201 Created）→ GET → CORE で show running-config interface Loopback0・show logging | include DMI → curl -X DELETE（204）
4. **Python で一覧**（restconf\_if.py）
    - pip3 install requests → restconf\_if.py → chmod +x → ./restconf\_if.py、./restconf\_if.py 10.197.99.11
5. **Python で VLAN**（restconf\_vlan.py）
    - restconf\_vlan.py → chmod +x → ./restconf\_vlan.py add 40 GUEST（3 台とも 204）→ ACC2 で show vlan brief → ./restconf\_vlan.py delete 40（204）→ もう一度（404）

## お題 198 NETCONF

対象のパラシ：「お題198\_NETCONF\_自動化」（自動化の値・スイッチ\_管理・AUTO1\_ファイル）。

### 作業の順番

1. **NETCONF**（スイッチ\_管理 の netconf-yang）
    - 3 台：Username: netadmin でログイン → enable → configure terminal → netconf-yang → end → write memory
    - 確認：CORE で show netconf-yang status（enabled・830）、show platform software yang-management process | include ncsshd
2. **ncclient と capability**（AUTO1\_パッケージ・nc\_caps.py）
    - pip3 install ncclient xmltodict → nc\_caps.py → ./nc\_caps.py（:candidate はなし）
3. **VLAN を読む・足す・消す**（nc\_vlan.py）
    - ./nc\_vlan.py list → ./nc\_vlan.py add 50 CAMERA → ACC1 で show vlan brief | include CAMERA と show logging | include DMI → ./nc\_vlan.py delete 50 → もう一度（RPCError data-missing）
4. **candidate と commit**（スイッチ\_管理 の candidate-datastore、nc\_candidate.py）
    - CORE：configure terminal → netconf-yang feature candidate-datastore → end → write memory
    - AUTO1：./nc\_caps.py（:candidate あり）→ ./nc\_candidate.py（commit しました）→ CORE で show running-config interface Loopback0
5. **XML のバックアップ**（nc\_backup.py）
    - ./nc\_backup.py → ls backups → grep hostname backups/ACC1\_＜日付＞.xml

## お題 199 Ansible のリソースモジュールと Git

対象のパラシ：「お題199\_AnsibleのリソースモジュールとGit\_自動化」（自動化の値・VLAN・インターフェース・AUTO1\_パッケージ・AUTO1\_ファイル・Git）。

### 作業の順番

1. **Ansible と Git**（AUTO1\_パッケージ）
    - dnf install -y ansible-core git → ansible-galaxy collection install cisco.ios
2. **ファイル**（AUTO1\_ファイル）
    - mkdir -p ~/netops/group\_vars/switches ~/netops/host\_vars → cd ~/netops → ansible.cfg・inventory.ini・group\_vars/switches/vars.yml・vault.yml（平文で書く）・host\_vars/acc1.yml・acc2.yml
    - ansible-vault encrypt group\_vars/switches/vault.yml（New Vault password: Vault#Pass1 を 2 回）→ head -1 で $ANSIBLE\_VAULT → ansible-inventory --graph
3. **プレイブック**（gather.yml・vlans.yml・ports.yml）
    - 3 つを書く → ansible-playbook gather.yml --ask-vault-pass（3 台とも [1, 10, 30, 99]）
4. **Git で記録を始める**（Git のシート）
    - .gitignore → git config --global user.name 'Taro Minato' → user.email taro@minato.local → git init -b main → git add . → git commit -m 'はじめの状態（VLAN 10・30・99）'
    - ansible-playbook vlans.yml --ask-vault-pass --check（changed=0）→ ansible-playbook ports.yml --ask-vault-pass（changed=0）
5. **ブランチ・マージ・revert**
    - git switch -c add-vlan40 → vars.yml の vlans に vlan\_id 40・name GUEST を足す → git diff → git commit -am 'VLAN 40 GUEST を追加' → git switch main → git merge add-vlan40
    - vlans.yml を --check → 本番（3 台とも changed=1）→ CORE で show vlan brief | include GUEST
    - git revert --no-edit HEAD → git log --oneline → ansible-playbook vlans.yml --ask-vault-pass -v（commands に no vlan 40）
