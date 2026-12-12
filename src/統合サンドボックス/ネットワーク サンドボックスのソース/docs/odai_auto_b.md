<!--SEC 195-->
## お題 195 Python と Netmiko で情報を集める（pip・YAML・TextFSM・例外処理）

スイッチが増えてきたので、機種・ソフトウェアの版・シリアル番号・ポートの状態を 1 台ずつ show で見て表にするのをやめ、自動化サーバー AUTO1 の Python スクリプトで集めます。機器の一覧はファイル（devices.yaml）に書き、そこに載っている機器に順に SSH でつないで、結果を CSV（Excel で開ける表）に、設定をバックアップのファイルにします。

### 機器と配線

機器：AUTO1（Rocky Linux 9、Python 3.9 は入っているが pip はない）、CORE（Catalyst 9300 を 2 台スタック、VLAN 10・99 の SVI）、ACC1・ACC2（Catalyst 9200L、VLAN 99 に管理アドレス）、PC1・PC2。スイッチは SSH でログインできる（netadmin、権限 15）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/1 | AUTO1 | Ethernet0（VLAN 99） |
| 2 | CORE | GigabitEthernet1/0/2 | ACC1 | GigabitEthernet1/1/1（トランク：10・99） |
| 3 | CORE | GigabitEthernet1/0/3 | ACC2 | GigabitEthernet1/1/1（トランク：10・99） |
| 4 | ACC1・ACC2 | GigabitEthernet1/0/1 | PC1・PC2 | Ethernet0（VLAN 10） |

### 要件

1. AUTO1 に pip（python3-pip）と Netmiko を入れる（TextFSM と ntc-templates もいっしょに入る）
2. まず手で ssh netadmin@acc1 し、ログインできることと権限（show privilege が 15）を確かめる
3. /root/netauto/devices.yaml に CORE・ACC1・ACC2・ACC3（来月設置の予定、10.195.99.13）を書く
4. collect.py：devices.yaml の機器に順につなぎ、show version と show interfaces status を TextFSM で読んで inventory.csv・ports.csv に、show running-config を backups/＜ホスト名＞_＜日付＞.cfg に書く。パスワードは getpass で聞く（ファイルに書かない）
5. つながらない機器（ACC3）があっても止めずに次へ進み、最後に「成功 N 台・失敗 N 台」と失敗した機器を表示する。失敗があれば終了コード 1

### パラメータシート

| 項目 | 値 |
| --- | --- |
| 作業ディレクトリー | /root/netauto（devices.yaml・collect.py・inventory.csv・ports.csv・backups/） |
| パッケージ | dnf：python3-pip。pip：netmiko 4.5.0（paramiko・textfsm 1.1.3・ntc-templates 7.5.0・pyyaml などが依存で入る） |
| 接続 | device_type cisco_xe、ユーザー netadmin（パスワードは getpass）、conn_timeout 5 秒 |
| devices.yaml | devices: のリストに name・host（CORE 10.195.99.1、ACC1 .11、ACC2 .12、ACC3 .13） |
| inventory.csv の列 | name, hostname, model, serial, version, uptime（show version の hostname・hardware[0]・serial[0]・version・uptime） |
| ports.csv の列 | name, port, status, vlan, description（show interfaces status の port・status・vlan_id・name） |
| 受け止める例外 | NetmikoTimeoutException（つながらない）、NetmikoAuthenticationException（認証できない） |

### 進める順番

1. AUTO1：dnf install -y python3-pip → pip3 install netmiko → pip3 list で netmiko・textfsm・ntc_templates
2. ssh netadmin@acc1（初めては yes）→ show privilege → exit
3. mkdir -p /root/netauto → cd → devices.yaml と collect.py を書く（解答例の cat > … <<'EOF' を貼り付けるか vi）→ chmod +x collect.py
4. ./collect.py（パスワードを入れる）→ echo $? で終了コード
5. cat inventory.csv、grep notconnect ports.csv、ls backups

### つまずきやすい点

- pip3 install は root で入れると WARNING（root で入れると OS のパッケージとぶつかることがある）が出る。この演習ではそのままでよい（本番は仮想環境 venv を使うことが多い）
- YAML の字下げはスペース。タブを入れると読めない。「- name: CORE」と「  host: …」の字下げをそろえる
- use_textfsm=True の結果は「辞書のリスト」。show version は 1 台分なので [0] で取り出す。hardware と serial はスタックの台数分のリスト
- 例外を受け止めないと、ACC3 のところで Traceback が出てスクリプトが止まる（ACC3 より後ろの機器は調べられない）
- with ConnectHandler(...) as conn: にすると、途中で例外が起きても必ず切断される
- スクリプトを ./collect.py で動かすには、1 行目の #!/usr/bin/env python3 と chmod +x が要る（python3 collect.py でもよい）

### 確認項目

- [ ] pip3 list に netmiko 4.5.0・textfsm 1.1.3・ntc_templates 7.5.0
- [ ] ./collect.py で CORE・ACC1・ACC2 が OK（機種と版）、ACC3 が NG  NetmikoTimeoutException、最後に「成功 3 台・失敗 1 台 ['ACC3']」、echo $? が 1
- [ ] inventory.csv に CORE（C9300-24T、FOC…）、ACC1・ACC2（C9200L-24T-4G、JAE…）、版 17.6.4
- [ ] ports.csv に ACC1,Gi1/0/1,connected,10,PC1 などポートごとの行。notconnect のポートが数えられる
- [ ] backups/ に CORE_・ACC1_・ACC2_＜日付＞.cfg、中身が show running-config（hostname ACC2 など）

### セキュリティ試験

- [ ] パスワードがスクリプトにもファイルにも残っていない：grep -r Minato /root/netauto で何も出ない（backups の secret は暗号化された 5 $1$…）
- [ ] まちがったパスワードを入れると、3 台とも NG  NetmikoAuthenticationException になり、スクリプトは最後まで進む

<!--SEC 196-->
## お題 196 Jinja2 と Netmiko で設定を配る（テンプレート・dry-run・差分）

プリンター用の VLAN 30（PRINTER）を全スイッチに作り、アクセスポートの説明をそろえ、NTP と syslog の宛先を AUTO1 にします。設定を手で 3 台に入れる代わりに、「データ（YAML）」と「設定のひな型（Jinja2 のテンプレート）」から各スイッチの設定を作り、まず表示だけして（--dry-run）確かめてから、Netmiko で入れて保存し、入れる前と後の running-config の差分を表示します。

### 機器と配線

お題 195 の完成形です（AUTO1 に Netmiko と collect.py、devices.yaml）。プリンターは ACC1・ACC2 の GigabitEthernet1/0/2 につなぐ予定です（いまは何もつながっていない）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/1 | AUTO1 | Ethernet0（VLAN 99） |
| 2 | CORE | GigabitEthernet1/0/2・1/0/3 | ACC1・ACC2 | GigabitEthernet1/1/1（トランク） |
| 3 | ACC1・ACC2 | GigabitEthernet1/0/1 | PC1・PC2 | Ethernet0（VLAN 10） |
| 4 | ACC1・ACC2 | GigabitEthernet1/0/2 | （プリンター） | VLAN 30 |

### 要件

1. AUTO1 に Jinja2 を入れる
2. vars/switches.yaml：全スイッチ共通（VLAN 10 USERS・30 PRINTER・99 MGMT、NTP と syslog は 10.196.99.10）と、スイッチごと（host、トランクのポート、CORE は VLAN 30 の SVI 10.196.30.1/24、ACC はアクセスポートの説明と VLAN）
3. templates/switch.j2：VLAN、ntp server、logging host、トランクの許可 VLAN（VLAN の id を並べる）、SVI、アクセスポート（description・switchport mode access・access vlan）
4. deploy.py：--dry-run で作った設定を表示するだけ、--limit で 1 台だけ。ふつうに流すと、入れる前の running-config を取り、send_config_set で入れて save_config で保存し、後の running-config との差分（unified diff）を表示、送ったときの出力を logs/ に残す
5. 2 回目に流すと、どのスイッチも（変更なし）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ファイル | /root/netauto/vars/switches.yaml、templates/switch.j2、deploy.py、logs/＜名前＞_＜日時＞.log |
| VLAN | 10 USERS、30 PRINTER、99 MGMT（全スイッチ） |
| トランクの許可 VLAN | 10,30,99（CORE の Gi1/0/2・1/0/3、ACC の Gi1/1/1） |
| CORE の SVI | interface Vlan30：10.196.30.1 255.255.255.0 |
| アクセスポート | ACC1：Gi1/0/1 PC1（VLAN 10）、Gi1/0/2 PRINTER1（VLAN 30）。ACC2：Gi1/0/1 PC2、Gi1/0/2 PRINTER2 |
| NTP・syslog | ntp server 10.196.99.10、logging host 10.196.99.10（全スイッチ） |
| Jinja2 の環境 | FileSystemLoader("templates")、trim_blocks=True、lstrip_blocks=True、undefined=StrictUndefined（データにない名前を使うとエラー） |

### 進める順番

1. pip3 install jinja2
2. mkdir -p vars templates → switches.yaml・switch.j2 を書く
3. deploy.py を書く → ./deploy.py --help → ./deploy.py --dry-run --limit ACC1、--limit CORE で設定を目で確かめる
4. ./deploy.py（パスワード）→ 3 台の差分を読む
5. もう一度 ./deploy.py →（変更なし）。ACC1：show vlan brief・show interfaces status。CORE：show ip interface brief

### つまずきやすい点

- trim_blocks・lstrip_blocks を付けないと、{% for %} の行が空行や余計なスペースになって設定に混ざる
- StrictUndefined にしておくと、データの書きまちがい（desc を descr と書いたなど）がすぐエラーで分かる。付けないと空のまま設定になってしまう
- send_config_set は configure terminal と end を自分で入れる。保存（write memory）は save_config で別に
- トランクの許可 VLAN を足し忘れると、VLAN 30 はスイッチの中にあっても CORE までとどかない（CORE の Vlan30 も down のまま）
- running-config の先頭（Current configuration : … bytes）や「!」の行は毎回変わるので、差分から外す
- VLAN はスイッチの中の vlan.dat に入る（VTP がサーバーモードの既定では running-config に出ない）。show vlan brief で確かめる

### 確認項目

- [ ] --dry-run --limit ACC1 で vlan 30 / name PRINTER、ntp server・logging host、Gi1/1/1 の allowed vlan 10,30,99、Gi1/0/2 の description PRINTER1 と access vlan 30
- [ ] ./deploy.py の差分に +ntp server 10.196.99.10、+logging host、- … allowed vlan 10,99 と + … 10,30,99、CORE は +interface Vlan30
- [ ] 2 回目は 3 台とも（変更なし）、logs/ に台数分のログ
- [ ] ACC1 の show vlan brief で 30 PRINTER に Gi1/0/2、show interfaces status で Gi1/0/2 PRINTER1、show startup-config に ntp server（保存されている）
- [ ] CORE の show ip interface brief で Vlan30 10.196.30.1 up/up

### セキュリティ試験

- [ ] --dry-run では機器につながない（パスワードを聞かれない、機器の設定は変わらない）
- [ ] テンプレートにない名前をデータで使う（例：switches.yaml の desc を descr にする）と、--dry-run の段階で jinja2.exceptions.UndefinedError で止まり、機器には何も入らない（確かめたら元に戻す）

<!--SEC 197-->
## お題 197 RESTCONF（YANG・curl・requests）

CLI の画面を読み取る代わりに、スイッチの API（RESTCONF）で設定をデータ（JSON・XML）として読み書きします。URL で「設定の木のどこか」を指し、HTTP のメソッドで操作を決めます。まず curl で 1 つずつ試し、次に Python（requests）でインターフェースの一覧を表にし、3 台に VLAN を足したり消したりします。

### 機器と配線

お題 196 の完成形です（VLAN 10・30・99、NTP・syslog、AUTO1 に deploy.py）。配線はお題 196 と同じです。

### 要件

1. CORE・ACC1・ACC2 で RESTCONF を有効にする：aaa new-model、ログインはローカルユーザー、exec の権限もローカル（netadmin の privilege 15 を効かせる）、HTTPS サーバー（ip http secure-server、ip http authentication local）、restconf
2. curl で GET：hostname（XML と JSON）、VLAN の一覧、ietf-interfaces の GigabitEthernet1/0/2。パスワードをまちがえると 401
3. curl で PUT して Loopback0（10.255.197.1/32、説明 RESTCONF）を作り、GET で確かめて、DELETE で消す
4. restconf_if.py：ietf-interfaces を GET して、名前・有効か・IPv4・説明を表にする（引数でアドレスを変えられる）
5. restconf_vlan.py：3 台に VLAN 40 GUEST を PATCH で足し、DELETE で消す。もう一度消すと 404

### パラメータシート

| 項目 | 値 |
| --- | --- |
| スイッチの設定 | aaa new-model、aaa authentication login default local、aaa authorization exec default local、ip http secure-server、ip http authentication local、restconf |
| URL | https://＜スイッチ＞/restconf/data/＜モジュール＞:＜木の道＞（例：Cisco-IOS-XE-native:native/hostname、ietf-interfaces:interfaces/interface=GigabitEthernet1%2F0%2F2） |
| ヘッダー | Accept: application/yang-data+json（ないと XML）、書くときは Content-Type: application/yang-data+json |
| 認証 | Basic 認証（netadmin）。証明書は自己署名なので curl -k・requests の verify=False |
| Loopback0 | PUT …/native/interface/Loopback=0、本文 {"Cisco-IOS-XE-native:Loopback": {"name": 0, "description": "RESTCONF", "ip": {"address": {"primary": {"address": "10.255.197.1", "mask": "255.255.255.255"}}}}} |
| VLAN | PATCH …/native/vlan に {"Cisco-IOS-XE-native:vlan": {"Cisco-IOS-XE-vlan:vlan-list": [{"id": 40, "name": "GUEST"}]}}、DELETE …/native/vlan/vlan-list=40 |
| 応答 | 200 OK（読めた）、201 Created（作った）、204 No Content（変えた・消した）、401（認証・権限）、404（ない） |

### 進める順番

1. 3 台のコンソール：enable → configure terminal → 6 行 → end → write memory（aaa new-model のあとは、コンソールも netadmin でログイン）
2. CORE：show platform software yang-management process（nginx・dmiauthd が Running になるまで少し待つ）
3. AUTO1：curl -k -s -u 'netadmin:Minato#Adm1n' …/hostname、-H 'Accept: application/yang-data+json' を付けて JSON、vlan、ietf-interfaces
4. lo0.json を書く → curl -X PUT -d @lo0.json … → GET → CORE で show running-config interface Loopback0 → curl -X DELETE
5. pip3 install requests → restconf_if.py → restconf_vlan.py add 40 GUEST → ACC2 で show vlan brief → delete 40 を 2 回

### つまずきやすい点

- aaa new-model を入れると、コンソールと vty のログインが AAA になる。aaa authentication login default local を入れ忘れると、ローカルユーザーでログインできない
- aaa authorization exec default local がないと、netadmin の privilege 15 が効かず権限 1 になる。RESTCONF は権限 15 が要るので 401（error-tag access-denied）
- URL の中のスラッシュ（GigabitEthernet1/0/2）は %2F にする。キーは「リスト名=値」（Loopback=0、vlan-list=40）
- PUT は「そこを丸ごと置きかえる」、PATCH は「足す・変える」。VLAN の親（native/vlan）に PUT すると、書かなかった VLAN が消える
- パスワードに # があるので、curl の -u は '…' でくくる

### 確認項目

- [ ] CORE の show platform software yang-management process で dmiauthd・nginx などが Running
- [ ] curl の GET で "Cisco-IOS-XE-native:hostname": "CORE"、VLAN に PRINTER、Gi1/0/2 の description ACC1。まちがったパスワードは HTTP/1.1 401 Unauthorized
- [ ] PUT が HTTP/1.1 201 Created、CORE の show running-config interface Loopback0 に description RESTCONF、show logging に %DMI-5-CONFIG_I（NETCONF/RESTCONF by netadmin）。DELETE は 204
- [ ] ./restconf_if.py で HTTP 200 とインターフェースの表（Vlan99 10.197.99.1/255.255.255.0 など）、10.197.99.11 を指定すると ACC1 の表（Gi1/0/2 PRINTER1）
- [ ] ./restconf_vlan.py add 40 GUEST で 3 台とも HTTP 204 OK、ACC2 の show vlan brief に 40 GUEST。delete 40 で 204、もう一度で 404

### セキュリティ試験

- [ ] http（80 番）では使えない：curl http://10.197.99.1/restconf/… → つながらないか 404（ip http server は入れない）
- [ ] 権限 1 のユーザーは使えない：試しに username viewer privilege 1 secret View#1234 を作り、curl -u viewer:… で 401。確かめたら no username viewer

<!--SEC 198-->
## お題 198 NETCONF（capability・subtree・edit_config・candidate）

もう 1 つの API、NETCONF を使います。SSH（830 番）の上で XML のメッセージをやりとりします。Python の ncclient でつなぎ、最初に機器ができること（capability）を確かめ、subtree フィルターで欲しい所だけ読み、edit_config で書きます。CORE では candidate（下書き）を有効にし、lock → 下書きに書く → commit でまとめて反映する流れを試します。最後に設定を XML で保存します。

### 機器と配線

お題 197 の完成形です（3 台で RESTCONF が動いている。aaa new-model なので、コンソールも netadmin でログインし、enable）。配線はお題 196 と同じです。

### 要件

1. CORE・ACC1・ACC2 で netconf-yang を有効にし、show netconf-yang status で enabled と 830 番を確かめる
2. AUTO1 に ncclient と xmltodict を入れ、nc_caps.py で capability の数と、:candidate・:rollback-on-error・:validate・Cisco-IOS-XE-native・ietf-interfaces があるかを表示する
3. nc_vlan.py：list（3 台の VLAN を subtree フィルターで読み、xmltodict で「id:名前」に並べる）、add 50 CAMERA（edit_config で足す）、delete 50（nc:operation="delete" で消す。ないものを消すと RPCError data-missing）
4. CORE で candidate を有効にし（netconf-yang feature candidate-datastore）、nc_candidate.py：candidate を lock → Loopback0（10.255.198.1/32、説明 NETCONF-CANDIDATE）を candidate に書く → commit。失敗したら discard_changes
5. nc_backup.py：3 台の running の native を get_config し、整形した XML を backups/＜名前＞_＜日付＞.xml に保存する

### パラメータシート

| 項目 | 値 |
| --- | --- |
| スイッチの設定 | netconf-yang（3 台）、netconf-yang feature candidate-datastore（CORE だけ） |
| 接続 | manager.connect(host=…, port=830, username="netadmin", password=…, hostkey_verify=False, device_params={"name": "iosxe"}) |
| 名前空間 | native：http://cisco.com/ns/yang/Cisco-IOS-XE-native、VLAN：http://cisco.com/ns/yang/Cisco-IOS-XE-vlan、NETCONF：urn:ietf:params:xml:ns:netconf:base:1.0 |
| VLAN のフィルター | <native xmlns="…native"><vlan><vlan-list xmlns="…vlan"/></vlan></native> |
| VLAN 50 | <config><native …><vlan><vlan-list …><id>50</id><name>CAMERA</name></vlan-list></vlan></native></config>（消すときは vlan-list に nc:operation="delete"） |
| candidate | m.locked(target="candidate") の中で edit_config(target="candidate") → commit() |
| パッケージ | pip：ncclient 0.6.16（lxml・paramiko）、xmltodict 0.14.2 |

### 進める順番

1. 3 台：netconf-yang → write memory。CORE：show netconf-yang status、show platform software yang-management process | include ncsshd
2. pip3 install ncclient xmltodict → nc_caps.py（:candidate はまだ「なし」）
3. nc_vlan.py list → add 50 CAMERA → ACC1 で show vlan brief → delete 50 を 2 回
4. CORE：netconf-yang feature candidate-datastore → nc_caps.py で :candidate「あり」→ nc_candidate.py → CORE で show running-config interface Loopback0
5. nc_backup.py → ls backups → grep hostname backups/ACC1_＜日付＞.xml

### つまずきやすい点

- XML の名前空間（xmlns）をまちがえると、機器は「知らないもの」として RPCError（unknown-namespace）を返す。VLAN の vlan-list だけ名前空間が別（Cisco-IOS-XE-vlan）
- ncclient の edit_config は target を書かないと candidate になる。candidate がない機器では running を指定する
- candidate を有効にしていない機器で candidate を使うと RPCError（Unsupported capability :candidate）
- lock は「ほかの人に同時に変えさせない」ため。with m.locked(...) を抜けると自動で unlock
- get_config の答えに 1 件しかないと、xmltodict はリストでなく辞書を返す（isinstance で確かめてリストにする）
- running を書きかえると、機器の CLI の running-config もすぐ変わる（%DMI-5-CONFIG_I がログに出る）。保存（write memory）は別。この演習では、確かめたら write memory する

### 確認項目

- [ ] show netconf-yang status で netconf-yang: enabled、ssh port: 830、ncsshd が Running
- [ ] ./nc_caps.py で session-id と capability の数、:candidate なし（4 の前）、Cisco-IOS-XE-native あり
- [ ] ./nc_vlan.py list で 3 台とも 10:USERS, 30:PRINTER, 99:MGMT。add 50 CAMERA で 3 台に 50:CAMERA、ACC1 の show vlan brief に 50 CAMERA、ログに %DMI-5-CONFIG_I。delete 50 で消え、2 回目は RPCError data-missing
- [ ] candidate を有効にすると :candidate あり、./nc_candidate.py で「commit しました」、CORE の show running-config interface Loopback0 に description NETCONF-CANDIDATE と 10.255.198.1
- [ ] ./nc_backup.py で backups/ に 3 台の XML、ACC1 の XML に <hostname>ACC1</hostname>

### セキュリティ試験

- [ ] 830 番は管理 VLAN からだけ：PC1（10.198.10.21）からは使えないことを、ACL で絞るなら netconf-yang ssh ipv4 access-list name … で（この演習では入れない。障害対応 201 で ACL の書きまちがいを扱う）
- [ ] まちがったパスワードでは ncclient.transport.errors.AuthenticationError になり、何も変わらない

<!--SEC 199-->
## お題 199 Ansible のリソースモジュールと Git（データで機器を合わせ、変更を記録する）

VLAN とポートの設定を「データ（YAML）」として ~/netops に持ち、Ansible の cisco.ios のリソースモジュールで機器をデータのとおりに合わせます。リソースモジュールは機器の今の設定を読んで、足りない・余計なところだけをコマンドにするので、何回流しても同じ結果になります。データは Git で記録し、新しい VLAN はブランチで試してからマージ、まちがいは revert で戻します。

### 機器と配線

お題 196 の完成形です（VLAN 10・30・99、ACC1・ACC2 の Gi1/0/1・1/0/2 に説明と VLAN）。AUTO1 には Ansible も Git もまだ入っていません。配線はお題 196 と同じです。

### 要件

1. AUTO1 に ansible-core と git を入れ、cisco.ios のコレクションを入れる
2. ~/netops（/root/netops）に ansible.cfg、inventory.ini（グループ switches：core・acc1・acc2）、group_vars/switches/vars.yml（接続のしかたと VLAN のデータ）、group_vars/switches/vault.yml（netadmin のパスワード、ansible-vault で暗号化）、host_vars/acc1.yml・acc2.yml（ポートの説明とアクセス VLAN）を作る
3. gather.yml（ios_vlans の gathered で VLAN の番号を表示するだけ）、vlans.yml（ios_vlans の overridden：データにない VLAN は消す）、ports.yml（ios_interfaces と ios_l2_interfaces の merged）を書き、gather.yml を流す
4. .gitignore を書き、git init -b main → 最初のコミット。vlans.yml を --check で確かめ（changed=0）、ports.yml を流す（changed=0）
5. ブランチ add-vlan40 で VLAN 40 GUEST をデータに足してコミット → main にマージ → vlans.yml で 3 台に入る。そのあと revert で取り消し → vlans.yml でまた消える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| パッケージ | dnf：ansible-core 2.14、git 2.43。ansible-galaxy collection install cisco.ios（ansible.netcommon・ansible.utils も入る） |
| ansible.cfg | inventory = inventory.ini、host_key_checking = False |
| 接続（vars.yml） | ansible_connection: ansible.netcommon.network_cli、ansible_network_os: cisco.ios.ios、ansible_user: netadmin、ansible_password: "{{ vault_netadmin_password }}" |
| VLAN のデータ（vars.yml の vlans） | 10 USERS、30 PRINTER、99 MGMT（ios_vlans の config の形：vlan_id・name） |
| ポートのデータ（host_vars） | ports（name・description）と access（name・mode: access・access.vlan） |
| vault | group_vars/switches/vault.yml に vault_netadmin_password、パスワード Vault#Pass1、実行は --ask-vault-pass |
| Git | ユーザー Taro Minato <taro@minato.local>、ブランチ main、.gitignore に *.retry と backups/ |

### 進める順番

1. dnf install -y ansible-core git → ansible-galaxy collection install cisco.ios
2. mkdir -p ~/netops/group_vars/switches ~/netops/host_vars → 各ファイル → ansible-vault encrypt group_vars/switches/vault.yml → ansible-inventory --graph
3. gather.yml・vlans.yml・ports.yml → ansible-playbook gather.yml --ask-vault-pass
4. .gitignore → git config --global user.name・user.email → git init -b main → git add . → git commit → vlans.yml --check、ports.yml
5. git switch -c add-vlan40 → vars.yml に VLAN 40 → git diff → git commit -am → git switch main → git merge add-vlan40 → vlans.yml → CORE で show vlan brief → git revert --no-edit HEAD → vlans.yml -v（commands に no vlan 40）

### つまずきやすい点

- network_cli の接続には ansible_network_os が要る。グループ名と group_vars のディレクトリー名（switches）がちがうと読み込まれない
- overridden は「データにないものは消す」。データに書き忘れた VLAN は消えるので、まず --check で changed を見る（どれが消えるかは -v の commands で分かる）
- merged は「書いたものを足す・変える」だけで、書いていないものは残る。ポートは merged、VLAN の一覧は overridden、と使い分ける
- vault のファイルを暗号化する前に git add すると、平文のパスワードが Git の記録に残る。暗号化してからコミット
- git commit の前に git config で名前とメールを入れないと Author identity unknown で止まる
- revert は「取り消すコミットを新しく作る」。過去を書きかえないので、ほかの人と共有したブランチでも安全

### 確認項目

- [ ] ansible --version が core 2.14、git --version が 2.43.5、ansible-galaxy collection list に cisco.ios
- [ ] vault.yml の 1 行目が $ANSIBLE_VAULT;1.1;AES256、ansible-inventory --graph に @switches と core・acc1・acc2
- [ ] gather.yml で 3 台とも [1, 10, 30, 99]（1002〜1005 は出ない）、changed=0
- [ ] git log --oneline に最初のコミット、git status で clean。vlans.yml --check と ports.yml が changed=0
- [ ] マージ後の vlans.yml で 3 台とも changed=1、CORE の show vlan brief に 40 GUEST。revert のあとの vlans.yml -v に "no vlan 40"、3 台から GUEST が消える

### セキュリティ試験

- [ ] Git にパスワードの平文がない：git show HEAD:group_vars/switches/vault.yml が $ANSIBLE_VAULT で始まる
- [ ] vault のパスワードをまちがえると、何もつながずに ERROR! Decryption failed で止まる
