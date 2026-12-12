<!--SEC 200-->
## お題 200 障害対応 94 Python と Netmiko

お題 196 を解答例どおりに仕上げた環境（AUTO1 の /root/netauto に collect.py・deploy.py、3 台に VLAN 10・30・99）で起きた障害です。自動化のスクリプトが止まったら、まず最後に出た例外の種類を読みます。NetmikoTimeoutException（TCP でつながらない）、NetmikoAuthenticationException（つながったが認証できない）、ValueError など（ログインできたあとの操作で失敗）で、見る所が変わります。次に、スクリプトと同じことを手でやってみます（ssh netadmin@＜機器＞）。

### 200-1 collect.py で ACC2 だけ NG

> 申告（ネットワーク担当）：AUTO1 で ./collect.py を流すと、ACC2 だけ「NG  NetmikoTimeoutException」になる（CORE・ACC1 は OK）。AUTO1 から ACC2（10.196.99.12）に ping は通り、PC2 もふつうに使えている。作業記録：先週、古い監視ツールからもつなげるように ACC2 の vty の設定を変えた。

- [ ] ./collect.py で ACC2 も OK になり、最後が「成功 3 台・失敗 1 台 ['ACC3']」

ヒント：ssh netadmin@acc2 はどう失敗する？（Connection refused は「その番号で待っていない」）。ACC2 の vty の transport input は何になっている？

### 200-2 deploy.py が ACC1 で止まる

> 申告（ネットワーク担当）：データを変えずに ./deploy.py を流したら、CORE は（変更なし）だったが、ACC1 のところで Traceback が出て止まった（ValueError: Failed to enter configuration mode.）。ACC2 には進まない。作業記録：ACC1 のローカルユーザー netadmin を作り直した（パスワードの再設定のため）。

- [ ] ./deploy.py が ACC2 まで進み、3 台とも（変更なし）

ヒント：ssh netadmin@acc1 でログインして show privilege。設定モードに入るにはいくつの権限が要る？ ユーザーの権限はどこで決まる？

### 200-3 collect.py で CORE だけ認証エラー

> 申告（ネットワーク担当）：./collect.py を流すと、CORE だけ「NG  NetmikoAuthenticationException」になる。パスワードは ACC1・ACC2 と同じで、ACC1・ACC2 は OK。CORE のコンソールにはつながる。作業記録：昨日、CORE の vty にパスワードを付けた（念のため）。

- [ ] ./collect.py で CORE も OK（C9300-24T）、show running-config | section line vty が login local

ヒント：パスワードは合っているのに認証できない。CORE の vty は、だれのパスワードで認証している？（login と login local のちがい）

<!--SEC 201-->
## お題 201 障害対応 95 RESTCONF と NETCONF

お題 198 を解答例どおりに仕上げた環境（3 台で RESTCONF と NETCONF、CORE は candidate も有効、aaa new-model なのでコンソールは netadmin でログイン）で起きた障害です。API の問い合わせは「つながらない（ConnectionError・SSHError）」と「つながるが断られる（401・RPCError）」に分け、curl -k -v や手の ssh で同じことを試し、機器の aaa・ip http・netconf-yang の行と ACL を見ます。

### 201-1 CORE の RESTCONF が 401

> 申告（ネットワーク担当）：./restconf_if.py を流すと「HTTP 401」と出て Traceback（requests.exceptions.HTTPError: 401 Client Error: Unauthorized）。パスワードは合っている。ssh netadmin@core ではログインできるが、プロンプトが CORE>（前は CORE#）。作業記録：CORE の AAA の設定を整理した。

- [ ] ./restconf_if.py が HTTP 200 で表を出し、./nc_caps.py もつながる。ssh netadmin@core で CORE#

ヒント：curl -k -i -u … の error-tag は？ ssh でログインしたときのプロンプトが > なのはなぜ？ aaa の 3 行のうち、足りないのはどれ？

### 201-2 restconf_vlan.py が ACC1 で止まる

> 申告（ネットワーク担当）：./restconf_vlan.py add 60 LAB を流すと、CORE は HTTP 204 OK のあと、ACC1 で Traceback（requests.exceptions.ConnectionError）が出て止まる。ACC1 には ping も ssh も通る。作業記録：セキュリティ点検の指摘で、ACC1 の HTTPS に接続元の制限を入れた（AUTO1 だけ許可したつもり）。

- [ ] ./restconf_vlan.py add 60 LAB が 3 台とも HTTP 204 OK（確かめたら delete 60）

ヒント：ACC1 の HTTPS に「どこから」の制限がある。show running-config | include ip http と show access-lists。AUTO1 のアドレスは？

### 201-3 nc_vlan.py が ACC2 で止まる

> 申告（ネットワーク担当）：./nc_vlan.py list を流すと、CORE・ACC1 は VLAN が出るが、ACC2 で Traceback（ncclient.transport.errors.SSHError: Could not open socket to 10.198.99.12:830）が出る。RESTCONF（./restconf_if.py 10.198.99.12）は動く。作業記録：ACC2 の NETCONF を管理 VLAN（10.198.99.0/24）からだけにした。

- [ ] ./nc_vlan.py list で ACC2 も VLAN が出る。show access-lists が permit 10.198.99.0, wildcard bits 0.0.0.255

ヒント：show access-lists NETCONF-ACL の表示は、書いたとおりになっている？ ACL の 2 つ目の数字はサブネットマスク？ ワイルドカードマスク？

<!--SEC 202-->
## お題 202 障害対応 96 Ansible と Git

お題 199 を解答例どおりに仕上げた環境（AUTO1 の ~/netops を Git で管理、vault のパスワードは Vault#Pass1）で起きた障害です。Ansible の失敗は、PLAY RECAP と fatal の行の msg を読みます。機器の設定がおかしいときも、データ（Git の記録）がおかしいときもあります。データで機器を合わせているので、機器だけ手で直しても次に流すと戻ってしまいます。git status・git log・git show・git diff で「いつ・だれが・何を変えたか」を確かめます。

### 202-1 acc2 だけ fatal（Connection refused）

> 申告（ネットワーク担当）：~/netops で ansible-playbook gather.yml --ask-vault-pass（vault のパスワードは Vault#Pass1）を流すと、acc2 だけ fatal: [acc2]: FAILED!（ssh connection failed: ssh connect failed: Connection refused）になる。AUTO1 から ACC2 に ping は通る。作業記録：ACC2 の SSH の鍵を作り直そうとして、古い鍵を消したところで時間切れになった。

- [ ] ansible-playbook gather.yml で acc2 も ok（changed=0）

ヒント：ssh netadmin@acc2 も Connection refused。ACC2 で show ip ssh。SSH のサーバーが動くには何が要る？（お題 195 の前にスイッチに入っていた設定を思い出す）

### 202-2 プリンターの VLAN 30 がない

> 申告（ネットワーク担当）：プリンターの設置業者から連絡：「ACC1・ACC2 の Gi1/0/2（説明 PRINTER1・PRINTER2）にプリンターをつなぐ準備をしたが、スイッチに VLAN 30 がないようだ」。作業記録：昨日の夕方、佐藤さんが Ansible のデータ（~/netops）を整理して、vlans.yml を流した。vault のパスワードは Vault#Pass1。

- [ ] 3 台の show vlan brief に 30 PRINTER、Git の記録に取り消しのコミット（Revert）

ヒント：機器に vlan 30 を手で作っても、次に vlans.yml を流すとまた消える。だれがいつデータを変えた？ git log と git show HEAD。過去を書きかえずに取り消すには？

### 202-3 ports.yml がすぐエラー

> 申告（ネットワーク担当）：~/netops で ansible-playbook ports.yml --ask-vault-pass（Vault#Pass1）を流すと、すぐ ERROR! で止まる（acc1.yml のことが出る）。おとといまでは動いていた。作業記録：昨日、ACC1 のプリンターのポートの説明を変えようとして、途中で帰った（コミットはしていない）。

- [ ] ansible-playbook ports.yml が 3 台とも ok、git status が clean

ヒント：ERROR! の説明に出るファイルと行。git status と git diff で、昨日の書きかけの変更を見る。YAML の字下げはそろっている？
