## 自動化サーバー（Rocky Linux 9 の Python・Ansible・Git）

パレットの「サーバー」の Linux（Rocky Linux 9）には、Python 3.9（python3）が入っています。pip（python3-pip）を dnf で入れると、pip3 install で Python のライブラリを足せます。このシミュレーターの Python は、ネットワークの自動化で使う範囲（文法・標準ライブラリの一部・Netmiko・TextFSM・Jinja2・PyYAML・requests・ncclient・xmltodict）を動かします。Ansible（ansible-core）と Git も dnf で入れて使えます。

| 機器 | 開く画面 | 役割 |
| --- | --- | --- |
| 自動化サーバー（AUTO1、Rocky Linux 9） | ダブルクリックでコンソール（[root@auto1 ~]#） | スクリプト（Python）・データ（YAML）・テンプレート（Jinja2）を置き、スイッチに SSH・HTTPS（RESTCONF）・830 番（NETCONF）でつないで情報を集め、設定を配る |
| Catalyst 9300・9200L（IOS XE 17.6） | ダブルクリックでコンソール | 自動化される側。SSH（vty）、RESTCONF（restconf）、NETCONF（netconf-yang）で外から操作される |

### Python とパッケージ

| コマンド | 意味・使い方 |
| --- | --- |
| `dnf install -y python3-pip` | pip を入れる（python3-setuptools もいっしょに） |
| `pip3 install netmiko`・`pip3 install jinja2 requests ncclient xmltodict`・`pip3 install -r requirements.txt` | ライブラリを入れる。依存するものも入る。-q で表示を減らす。root で入れると WARNING が出る |
| `pip3 list`・`pip3 show netmiko`・`pip3 freeze`・`pip3 uninstall -y 名前` | 入っているもの、1 つの詳しい情報、requirements.txt の形、外す |
| `python3 -V`・`python3 -c 'print(1+1)'`・`python3 -m json.tool ファイル` | 版、1 行だけ動かす、JSON を整形して表示 |
| `python3 スクリプト.py 引数`・`./スクリプト.py` | スクリプトを動かす。./ で動かすには 1 行目に #!/usr/bin/env python3 と chmod +x |
| `python3`（引数なし） | 対話モード（>>>）。exit() か Ctrl+D で出る |

使えるもの（このシミュレーター）：文法（変数・if・for・while・def・class・try／except／finally・with・lambda・内包表記・f 文字列・*args／**kwargs）、組み込み（print・len・range・enumerate・zip・sorted・min・max・sum・int・str・float・list・dict・set・tuple・isinstance・open・input など）、標準ライブラリ（os・os.path・sys・json・csv・re・datetime・time・getpass・argparse・difflib・ipaddress・collections・pprint・logging・subprocess・shutil・pathlib・copy・math・random・string・textwrap・xml.dom.minidom）。

### Netmiko（SSH で CLI を自動に）

| 書き方 | 意味・使い方 |
| --- | --- |
| `from netmiko import ConnectHandler` → `conn = ConnectHandler(device_type="cisco_xe", host="10.195.99.1", username="netadmin", password=pw)` | つなぐ。device_type は cisco_xe（IOS XE）・cisco_ios（IOS）。secret=（enable のパスワード）、port=、conn_timeout=（秒）も |
| `with ConnectHandler(**params) as conn:` | with で使うと、抜けるときに必ず切断する |
| `conn.send_command("show version")` | show の出力を文字で返す。use_textfsm=True で辞書のリスト（下の TextFSM）。read_timeout=（秒） |
| `conn.send_config_set(["vlan 30", " name PRINTER"])`・`conn.send_config_from_file("cfg.txt")` | 設定モードに入って行を送り、end で出る。返り値は画面の出力 |
| `conn.save_config()` | write memory |
| `conn.enable()`・`conn.find_prompt()`・`conn.disconnect()` | 特権モードへ（secret が要る）、今のプロンプト、切断 |
| 例外 `NetmikoTimeoutException`・`NetmikoAuthenticationException`（from netmiko.exceptions import …） | TCP でつながらない（アドレス・ポート・ACL・SSH が動いていない）／認証できない（ユーザー・パスワード・login local） |
| 例外 `ValueError: Failed to enter configuration mode.`・`Failed to enter enable mode. …` | 権限が足りない（privilege 15 でない、secret を渡していない） |
| 例外 `ReadTimeout`（Pattern not detected） | コマンドのあとプロンプトが戻らない（確認の質問が出るコマンドなど）。send_command_timing を使うか、質問に答える |

### TextFSM（ntc-templates）

send_command(…, use_textfsm=True) で、出力を辞書のリストにします。このシミュレーターで型紙があるのは次のコマンドです（ほかのコマンドは、実機で型紙がないときと同じく文字のまま返ります）。

| コマンド | おもな項目（キー） |
| --- | --- |
| show version | hostname・version（17.6.4）・hardware（機種のリスト）・serial（シリアルのリスト）・uptime・software_image・mac_address・reload_reason |
| show ip interface brief | interface・ip_address・status・proto |
| show vlan brief | vlan_id・vlan_name・status・interfaces（リスト） |
| show interfaces status | port・name（説明）・status（connected・notconnect）・vlan_id・duplex・speed・type |
| show interfaces description | port・status・protocol・description |
| show cdp neighbors | neighbor_name・local_interface・capability・platform・neighbor_interface |

### Jinja2・YAML

| 書き方 | 意味・使い方 |
| --- | --- |
| `yaml.safe_load(f)`・`yaml.safe_dump(data)` | YAML のファイルを辞書・リストに／その逆 |
| `Environment(loader=FileSystemLoader("templates"), trim_blocks=True, lstrip_blocks=True, undefined=StrictUndefined)` → `env.get_template("switch.j2").render(**data)` | テンプレートを読んでデータを流し込む。trim_blocks・lstrip_blocks で {% %} の行の空白を消す。StrictUndefined でデータにない名前をエラーに |
| `{{ v.name }}`・`{% for v in vlans %}…{% endfor %}`・`{% if x %}…{% endif %}` | 値・繰り返し・条件 |
| フィルター：`map(attribute='id')`・`join(',')`・`default('なし')`・`upper`・`length` | 値を加工する（値のあとに縦棒で続ける） |

### requests（RESTCONF）

| 書き方 | 意味・使い方 |
| --- | --- |
| `requests.get(url, headers={"Accept": "application/yang-data+json"}, auth=("netadmin", pw), verify=False, timeout=10)` | GET。verify=False は自己署名の証明書を確かめない（InsecureRequestWarning が出るので urllib3.disable_warnings で消す） |
| `requests.put／patch／post(url, json=データ, headers=…)`・`requests.delete(url, …)` | 書く・消す。json= で辞書を JSON にして送る |
| `r.status_code`・`r.ok`・`r.json()`・`r.text`・`r.raise_for_status()` | 応答のコード、200〜399 なら True、JSON を辞書に、本文の文字、400 以上なら HTTPError |
| 例外 `requests.exceptions.ConnectionError`・`HTTPError`・`Timeout` | つながらない（443 で待っていない・ACL）／4xx・5xx／時間切れ |

### ncclient・xmltodict（NETCONF）

| 書き方 | 意味・使い方 |
| --- | --- |
| `manager.connect(host=…, port=830, username=…, password=…, hostkey_verify=False, device_params={"name": "iosxe"})` | つなぐ（with で使う）。m.server_capabilities・m.session_id |
| `m.get_config(source="running", filter=("subtree", XML))`・`m.get(filter=…)` | 設定を読む（running・candidate）／状態も含めて読む。.data_xml が <data>…</data> |
| `m.edit_config(target="running", config=XML)` | 書く。target を書かないと candidate。nc:operation="delete"・"replace"・"create" で操作を変える |
| `with m.locked(target="candidate"):` → `m.commit()`・`m.discard_changes()` | lock して下書きに書き、反映／捨てる（candidate があるとき） |
| 例外 `RPCError`（e.tag・e.message）・`SSHError`・`AuthenticationError` | 機器が断った（data-missing・unknown-namespace など）／830 番につながらない／認証できない |
| `xmltodict.parse(xml)`・`xml.dom.minidom.parseString(xml).toprettyxml(indent="  ")` | XML を辞書に（1 件だと辞書、2 件以上でリスト）／XML を字下げして整形 |

### Ansible のリソースモジュール（cisco.ios）

| モジュール | config の形と使い方 |
| --- | --- |
| `cisco.ios.ios_vlans` | [{vlan_id: 30, name: PRINTER}]。overridden で「データにない VLAN を消す」（1 と 1002〜1005 は残す） |
| `cisco.ios.ios_interfaces` | [{name: GigabitEthernet1/0/2, description: PRINTER1, enabled: true}] |
| `cisco.ios.ios_l2_interfaces` | [{name: …, mode: access, access: {vlan: 30}}]、トランクは trunk: {allowed_vlans: …, native_vlan: …} |
| `cisco.ios.ios_l3_interfaces` | [{name: Vlan30, ipv4: [{address: 10.196.30.1/24}]}] |
| state | merged（足す・変える）・replaced（書いた項目を置きかえる）・overridden（全体をデータどおり）・deleted（消す）・gathered（読むだけ、結果は gathered）・rendered（機器につながずコマンドだけ作る） |
| 結果 | before・after・commands（流したコマンド）。-v で表示。--check では流さずに changed だけ |
| 接続 | ansible_connection: ansible.netcommon.network_cli、ansible_network_os: cisco.ios.ios、ansible_user・ansible_password。権限 1 のユーザーなら ansible_become: true と ansible_become_method: enable |

### Git

| コマンド | 意味・使い方 |
| --- | --- |
| `git config --global user.name "名前"`・`user.email メール` | コミットに書く名前（最初に一度） |
| `git init -b main` | 今のディレクトリーをリポジトリーにする（-b で最初のブランチの名前） |
| `git status`・`git status -s` | 変えたファイル・まだ記録していないファイル |
| `git add ファイル`・`git add .`・`git commit -m "メッセージ"`・`git commit -am "…"` | 次のコミットに入れる・記録する（-a で変えたファイルをまとめて add） |
| `git log`・`git log --oneline`・`git show HEAD`・`git show HEAD --stat`・`git show HEAD~1:ファイル` | 記録の一覧、1 つのコミットの中身、そのときのファイル |
| `git diff`・`git diff --staged`・`git diff HEAD~2 HEAD --stat` | まだ add していない変更、add した変更、コミットどうしの差 |
| `git switch -c ブランチ`・`git switch main`・`git branch`・`git merge ブランチ`・`git branch -d ブランチ` | ブランチを作って移る、戻る、一覧、取り込む、消す |
| `git restore ファイル`・`git restore --staged ファイル` | 作業中の変更を捨てて最後のコミットに戻す、add を取り消す |
| `git revert --no-edit HEAD`・`git reset --hard HEAD~1` | コミットを打ち消す新しいコミットを作る（共有しているときはこちら）、最後のコミットごと消す（手元だけのとき） |

使えないもの（このシミュレーター）：git clone・push・pull・fetch・remote・stash（手元のリポジトリーだけ）。

## Catalyst 9000（IOS XE）の API の設定

### RESTCONF・NETCONF を使うための設定

| コマンド | 意味・使い方 |
| --- | --- |
| `aaa new-model`・`aaa authentication login default local`・`aaa authorization exec default local` | AAA を使う。ログインはローカルユーザー、ログインしたときの権限もローカルユーザーの privilege（RESTCONF・NETCONF は 15 が要る）。入れるとコンソールもログインが要る |
| `ip http secure-server`・`ip http authentication local`・`restconf` | HTTPS サーバー（443、自己署名の証明書）、HTTP の認証をローカルユーザーで、RESTCONF を有効に |
| `ip http access-class ipv4 ACL` | HTTPS につないでよい送信元を ACL で絞る |
| `netconf-yang`・`netconf-yang feature candidate-datastore` | NETCONF（830 番）を有効に、candidate を使う |
| `netconf-yang ssh ipv4 access-list name ACL` | 830 番につないでよい送信元を ACL で絞る |
| `username 名前 privilege 15 secret パスワード`・`line vty 0 4` → `login local`・`transport input ssh` | 自動化のユーザー、SSH（Netmiko・Ansible）でのログイン |
| `ip domain name minato.local`・`crypto key generate rsa modulus 2048`・`ip ssh version 2` | SSH のサーバーに要る（鍵がないと SSH も NETCONF も動かない） |

### 確かめるコマンド

| コマンド | 意味・使い方 |
| --- | --- |
| `show platform software yang-management process` | API の部品（confd・nesd・syncfd・ncsshd・dmiauthd・nginx など）が Running か |
| `show netconf-yang status`・`show netconf-yang sessions` | NETCONF が有効か、candidate、ポート、つないでいるセッション |
| `show running-config \| include ^aaa\|ip http\|restconf\|netconf` | API の設定の行 |
| `show logging \| include DMI` | API で設定を変えたとき %DMI-5-CONFIG_I（Configured from NETCONF/RESTCONF by ユーザー） |
| `show users`・`show ip ssh`・`show crypto key mypubkey rsa` | ログインしている人、SSH が動いているか、鍵 |

### 自動化の調べ方

- まず最後に出たもの（Traceback のいちばん下、HTTP のステータス、Ansible の fatal と PLAY RECAP）を読む。「つながらない」（Timeout・ConnectionError・SSHError・Connection refused）と「つながったが断られた」（Authentication・401・RPCError・ValueError）で見る所が変わる
- スクリプトと同じことを手でやる：ssh netadmin@機器 → show privilege、curl -k -v -u … https://機器/restconf、ping
- 機器側：show running-config | section line vty、show running-config | include ^aaa|ip http|netconf、show access-lists（ACL はワイルドカードマスク）
- データの変更：git status・git log --oneline・git show・git diff。Ansible は -v で commands、--check で先に確かめる
