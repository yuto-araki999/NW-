<!--SEC intro-->
# お題集（ネットワークの自動化編）

スイッチの設定を 1 台ずつ手で入れる代わりに、自動化サーバー（AUTO1、Rocky Linux 9）からまとめて操作するお題です。Python のライブラリ Netmiko で SSH の操作を自動にし（お題 195・196）、機器の API（RESTCONF・NETCONF）で設定をデータとして読み書きし（お題 197・198）、Ansible のリソースモジュールと Git で「データのとおりに機器を合わせ、変更の記録を残す」やり方を学びます（お題 199）。お題 195〜199 が構築、お題 200〜202 は完成形に入れた障害を直す障害対応です。

手でやるときとの違いは 3 つです。①やることをファイル（スクリプト・テンプレート・データ）に書くので、何台でも同じことができ、あとから見直せる。②まず「確かめるだけ」の実行（--dry-run・--check・GET）をしてから変える。③エラーは画面の最後に出る例外（Traceback の最後の行）や HTTP のステータス、Ansible の failed／UNREACHABLE で知らされるので、それを読んで切り分ける。

作業はコンソールだけです。AUTO1 ではファイルを vi で書くか、解答例の「cat > ファイル名 <<'EOF' … EOF」の塊をそのまま貼り付けます（貼り付けた行は 1 行ずつ実行され、EOF までがファイルになります）。Python のスクリプトは ./collect.py のように実行します（1 行目の #!/usr/bin/env python3 で python3 が動きます。先に chmod +x）。スイッチは Catalyst 9300（CORE）と 9200L（ACC1・ACC2）で、どちらも IOS XE 17.6 です。

| お題 | 内容 | おもな技術 | 難易度 | 目安 |
| --- | --- | --- | --- | --- |
| 195 Python と Netmiko で情報を集める | 機器の一覧から、機種・版・シリアル・ポートの状態を CSV に、設定をファイルに集める。つながらない機器があっても止めない | pip、YAML、Netmiko（ConnectHandler・send_command）、TextFSM、例外処理、CSV | ★★ | 2 時間 |
| 196 Jinja2 と Netmiko で設定を配る | データとテンプレートから設定を作り、確かめてから全スイッチに入れ、差分を表示する | Jinja2（for・フィルター）、argparse（--dry-run）、send_config_set、save_config、difflib | ★★★ | 2〜3 時間 |
| 197 RESTCONF | HTTPS の API で設定を読み書きする（curl と Python） | YANG（Cisco-IOS-XE-native・ietf-interfaces）、GET・PUT・PATCH・DELETE、JSON、requests、aaa new-model | ★★★ | 2〜3 時間 |
| 198 NETCONF | SSH（830 番）の API で設定を読み書きする。candidate に書いてから commit する | capability、get_config と subtree フィルター、edit_config、nc:operation、lock、candidate と commit、ncclient、xmltodict | ★★★★ | 3 時間 |
| 199 Ansible のリソースモジュールと Git | VLAN とポートをデータで持ち、リソースモジュールで機器を合わせる。変更は Git で記録し、ブランチ・マージ・revert | cisco.ios.ios_vlans・ios_interfaces・ios_l2_interfaces、state（merged・overridden・gathered）、--check、ansible-vault、git | ★★★ | 3 時間 |
| 200 障害対応 94 Python と Netmiko | お題 196 の完成形に入れた 3 つの障害を直す | vty の transport、ユーザーの権限、login と login local | ★★ | 1〜2 時間 |
| 201 障害対応 95 RESTCONF と NETCONF | お題 198 の完成形に入れた 3 つの障害を直す | exec の権限（AAA）、ip http access-class、ワイルドカードマスク | ★★★ | 1〜2 時間 |
| 202 障害対応 96 Ansible と Git | お題 199 の完成形に入れた 3 つの障害を直す | SSH の鍵、git log・git show・git revert、YAML のインデント、git restore | ★★★ | 1〜2 時間 |

アドレスは、お題 195 が 10.195.x.0/24、…、お題 202 の土台（お題 199）が 10.199.x.0/24 です（お題の番号がそのまま第 2 オクテット。障害対応は土台のお題の番号）。VLAN 99（管理）が 10.N.99.0/24 で、CORE が .1、AUTO1 が .10、ACC1 が .11、ACC2 が .12（ACC3 は来月設置の予定で .13）。VLAN 10（USERS）は 10.N.10.0/24 で PC1 が .21、PC2 が .22、VLAN 30（PRINTER、お題 196 で作る）は 10.N.30.0/24 です。

スイッチのユーザーは netadmin（権限 15、パスワード Minato#Adm1n）、enable のパスワードは Minato#En4ble です。コンソールは、aaa new-model を入れるまで（お題 197 の途中まで）はパスワードなしで開き、そのあとは netadmin でログインします（ログインしたあと enable が要ります）。AUTO1 は root でログインした状態です。お題 199 の ansible-vault のパスワードは Vault#Pass1 にします。

### このタブで使う考え方

| 言葉 | 意味 |
| --- | --- |
| pip とパッケージ | Python のライブラリを入れる道具（pip3 install netmiko）。依存するライブラリ（paramiko・textfsm・ntc-templates など）もいっしょに入る。dnf は OS の、pip は Python の |
| YAML | 人が読み書きしやすいデータの書き方。字下げ（スペース 2 つ）で入れ子、「- 」で並び（リスト）、「キー: 値」で組。タブは使えない。Python では yaml.safe_load で辞書・リストになる |
| Netmiko | SSH でつないでコマンドを送り、プロンプトが戻るまで待って出力を返すライブラリ。ConnectHandler(device_type="cisco_xe", host=…, username=…, password=…) でつなぎ、send_command（show）・send_config_set（設定）・save_config（write memory）を使う |
| TextFSM と ntc-templates | コマンドの出力（文字の表）を、決まった項目名の辞書のリストにする仕組みと、その型紙集。send_command(…, use_textfsm=True) で使う（show version なら hostname・hardware・serial・version など） |
| 例外（Exception）と Traceback | Python でエラーが起きると例外が投げられる。try / except で受け止めれば続けられ、受け止めないとスクリプトが止まって Traceback が出る。いちばん下の行が「何の例外か: 説明」 |
| Jinja2 | 文字のひな型（テンプレート）に、データを流し込んで文章（ここでは設定）を作る仕組み。{{ 値 }}、{% for %}〜{% endfor %}、フィルター（値のあとに縦棒を書いて join などで加工する） |
| dry-run・check | 「機器は変えずに、何をするかだけ見せる」実行。自動化では、まずこれで確かめる |
| 冪等性（べきとうせい） | 何回流しても結果が同じになること。2 回目は「変更なし」（changed=0）になるのがよい自動化 |
| YANG とデータモデル | 機器の設定や状態を木の形で決めたもの。Cisco-IOS-XE-native（Cisco の CLI に近い形）や ietf-interfaces（どのメーカーでも同じ形）など |
| RESTCONF | YANG のデータを HTTPS で読み書きする API。URL が木の道（/restconf/data/Cisco-IOS-XE-native:native/hostname）。GET（読む）・PUT（置きかえる）・PATCH（足す・変える）・POST（作る）・DELETE（消す）。中身は JSON か XML |
| NETCONF | YANG のデータを SSH（830 番）で読み書きする API。中身は XML。get_config（設定を読む）・edit_config（書く）・lock・commit など。最初に capability（できること）を交換する |
| running と candidate | running は動いている設定。candidate は下書き。candidate に書いて commit すると running になる（まとめて反映、だめなら discard で捨てる） |
| aaa new-model と exec の権限 | RESTCONF・NETCONF は権限 15 のユーザーでないと使えない。ローカルユーザーの権限（privilege 15）を効かせるのが aaa authorization exec default local |
| Ansible のリソースモジュール | ios_vlans・ios_interfaces・ios_l2_interfaces などの「何をどうしたいか（状態）」を書くモジュール。今の設定を読んで、足りないところだけコマンドにする |
| state | merged（データを足す・変える。ほかは残す）、replaced（書いた項目はデータどおりに置きかえる）、overridden（データにないものは消して、全体をデータどおりにする）、deleted（消す）、gathered（今の設定を読むだけ） |
| ansible-vault | パスワードなど秘密のデータを暗号化したファイルにする。Git に入れても中身は読めない。実行するときに --ask-vault-pass でパスワードを入れる |
| Git | ファイルの変更の記録（コミット）を残す道具。git add で次のコミットに入れるものを選び、git commit で記録。ブランチで試してマージ、まちがいは git revert（打ち消すコミットを作る）で戻す |

ポート（このラボで使うもの）：

| ポート | 名前 | 向き |
| --- | --- | --- |
| 22/tcp | SSH（Netmiko・Ansible・手の ssh） | AUTO1 → スイッチ |
| 443/tcp | HTTPS（RESTCONF） | AUTO1 → スイッチ |
| 830/tcp | NETCONF（SSH の上） | AUTO1 → スイッチ |
| 123/udp・514/udp | NTP・syslog | スイッチ → AUTO1（お題 196 で設定するだけ。AUTO1 では受けていない） |
