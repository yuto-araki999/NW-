# 安全な自動化

自動化は、一度にたくさんの機器を変えられます。そのぶん、間違いも一度に広がります。このタブでは、変更を「安全に流す型」をプレイブックに組み込み、間違いを小さいうちに止める練習をします。構築のお題 213、障害対応のお題 214（214-1〜214-4）。

確かめる項目は、このタブには書かず「試験項目一覧\_安全な自動化.xlsx」（Excel、お題ごとのシート）にまとめています。

進め方・アドレス設計・障害対応の進め方と報告書のひな形は はじめに タブ、答えは 解答例 タブにあります。お題 199（ネットワークの自動化 タブ）を先に終えておきます。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 213 安全に変更を流す | お題 199 の \~/netops に、事前確認・バックアップ・1 台ずつ・事後確認・保存をそなえたプレイブック safe\_change.yml を作り、防犯カメラ用の VLAN 50 とポートを流す | Ansible（serial・max\_fail\_percentage・assert・ios\_facts・ios\_config の backup と save\_when・--check・--limit）、Git | ★★★ | 2〜3 時間 |
| 214 障害対応 101 安全な自動化 | お題 213 の完成形に入れた 4 つの障害を直す | 接続先の取り違え、手作業でできた差（ドリフト）、画面に出た秘密（no\_log）、1 台ずつをやめた変更の広がり | ★★★ | 2 時間 |

## 安全な自動化のお題（213〜214）の進め方

お題 199 では、データ（YAML）とリソースモジュールで機器を合わせ、Git で変更を記録しました。でも、データの書き間違いやインベントリの間違いがあると、プレイブックはそのまま全台に流れてしまいます。お題 213 では、次の「型」をプレイブックと手順に入れます。

| 型 | 何をするか | お題 213 での書き方 |
| --- | --- | --- |
| 事前確認 | 変える前に、つながった先とデータが正しいかを確かめ、おかしければ止める | ios\_facts で機器のホスト名を読み、assert でインベントリの名前と比べる。データの VLAN 番号の範囲も assert |
| バックアップ | 変える前の設定を残す | ios\_config の backup: true（backup/ に機器ごとのファイル） |
| 試し流し | 機器を変えずに、何を送るかを見る | --check。送る予定のコマンドを debug で表示 |
| 小さく始める | まず 1 台だけで流して確かめる | --limit acc1 |
| 1 台ずつ・失敗したら止める | 1 台ずつ流し、1 台でも失敗したら残りには流さない | serial: 1 と max\_fail\_percentage: 0 |
| 事後確認 | 変えたあと、機器がデータどおりになったかを確かめる | gathered で機器から読み直し、assert でデータと比べる |
| 保存 | 確かめてから保存する（再起動で消えないように） | ios\_config の save\_when: modified |
| 記録 | だれが、いつ、何を変えたかを残す | Git のブランチ・コミット・マージ |

はじめに タブの「変更作業の計画と切り戻し」のひな形（事前確認・作業・事後確認・切り戻し）と同じ考え方です。プレイブックにしておくと、毎回同じ確認を抜けなく行えます。

### Ansible の表示の読み方

| 表示 | 意味 |
| --- | --- |
| PLAY [安全に変更を流す…] が 3 回出る | serial: 1 で、1 台ずつ順に流している |
| ok: [core] => {"changed": false, "msg": "All assertions passed"}（4 行に分かれて出る） | assert の確認が通った |
| fatal: [acc1]: FAILED! => {"assertion": "…", "changed": false, "evaluated_to": false, "msg": "…"}（数行に分かれて出る） | assert の確認で止めた。assertion は通らなかった条件、msg は fail\_msg に書いた文 |
| NO MORE HOSTS LEFT | 流せるホストがなくなった（失敗したので、残りには流さない） |
| skipping: [acc1] | when の条件に合わないので飛ばした（--check のときの事後確認など） |
| PLAY RECAP | ホストごとの結果。名前の順に並び、流れなかったホストは出ない |
| -v を付けたとき | タスクごとの結果を 1 行の JSON で出す（送ったコマンドも、そのまま出る） |

## お題 213 安全に変更を流す（事前確認・1 台ずつ・事後確認）

防犯カメラを各階に置くことになりました。カメラ用の VLAN 50（CAMERA）を全スイッチに作り、ACC1・ACC2 の Gi1/0/3 をカメラのポートにします。今回から、変更は決めた型のプレイブック safe\_change.yml で流します。テンプレートは「お題 213 安全に変更を流す（お題 199 の完成形から）」です。

### 機器と配線

お題 199 の完成形です（VLAN 10・30・99、ACC1・ACC2 の Gi1/0/1 に PC、Gi1/0/2 にプリンター）。AUTO1 の \~/netops（/root/netops）には Git の記録（main）があり、vault のパスワードは Vault#Pass1 です。配線はお題 199 と同じで、カメラは ACC1・ACC2 の GigabitEthernet1/0/3 につなぐ予定です（いまは何もつながっていない）。

| 機器 | 役割 | 管理アドレス（VLAN 99） |
| --- | --- | --- |
| CORE | コアスイッチ（VLAN の SVI、トランク） | 10.199.99.1 |
| ACC1 | 1 階のアクセススイッチ（Gi1/0/1 PC1、Gi1/0/2 PRINTER1、Gi1/0/3 カメラの予定） | 10.199.99.11 |
| ACC2 | 2 階のアクセススイッチ（Gi1/0/1 PC2、Gi1/0/2 PRINTER2、Gi1/0/3 カメラの予定） | 10.199.99.12 |
| AUTO1 | 自動化のサーバー（Rocky Linux 9、Ansible・Git） | 10.199.99.10 |

### 要件

1. ブランチ add-camera で、データに VLAN 50 CAMERA と、ACC1・ACC2 の Gi1/0/3（説明 CAMERA1・CAMERA2、アクセス VLAN 50）を足してコミットする
2. 同じブランチで、プレイブック safe\_change.yml を作る。満たすこと
   - 1 台ずつ流し、1 台でも失敗したら残りには流さない
   - 変える前に、つながった機器のホスト名がインベントリの名前と同じか（大文字と小文字は区別しない）、データの VLAN 番号がすべて 2〜1001 か、を確かめ、違えば止める
   - 変える前の設定を backup/ に保存する（この保存では changed にしない）
   - VLAN は merged で足す・変える（消さない）。ポートの説明と VLAN も merged
   - 送ったコマンド（--check のときは送る予定のコマンド）を画面に出す
   - 変えたあと、機器から読み直して、データの VLAN がすべて機器にあるか、データのポートが機器と同じかを確かめる（--check のときは飛ばす）
   - 確かめたら設定を保存する（--check のときは飛ばす）
3. backup/ を Git に入れないよう、.gitignore に足す
4. main にマージしてから、--syntax-check → --check → --limit acc1 → 全台 → もう一度 の順に流す（もう一度のときは全台 changed=0）
5. 故障試験：データの VLAN 50 を 5000 に書きかえて（コミットしない）--check を流し、core の事前確認で止まって acc1・acc2 には流れないことを確かめてから、git restore で戻す

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ブランチ | add-camera（作業したら main にマージ） |
| VLAN | 50 CAMERA（全スイッチ。vars.yml の vlans に足す） |
| ポート（host\_vars） | ACC1 Gi1/0/3：説明 CAMERA1・アクセス VLAN 50。ACC2 Gi1/0/3：説明 CAMERA2・アクセス VLAN 50 |
| プレイブック | \~/netops/safe\_change.yml（hosts: switches、gather\_facts: false） |
| 1 台ずつ | serial: 1、max\_fail\_percentage: 0 |
| 事前確認（pre\_tasks） | cisco.ios.ios\_facts（gather\_subset: min）→ ansible.builtin.assert（ansible\_net\_hostname と inventory\_hostname、vlans の vlan\_id の min と max） |
| バックアップ | cisco.ios.ios\_config の backup: true と changed\_when: false。ファイルは backup/＜ホスト名＞\_config.＜年-月-日＞@＜時:分:秒＞ |
| 変更（tasks） | ios\_vlans・ios\_interfaces・ios\_l2\_interfaces の state: merged。結果を register して、commands を debug で表示 |
| 事後確認（post\_tasks） | ios\_vlans・ios\_l2\_interfaces の state: gathered → assert（difference でデータと機器の差を見る）。when: not ansible\_check\_mode |
| 保存 | ios\_config の save\_when: modified、when: not ansible\_check\_mode |
| .gitignore | \*.retry・backups/ に backup/ を足す |
| vault のパスワード | Vault#Pass1（--ask-vault-pass） |

### 進める順番

1. git switch -c add-camera → vars.yml・host\_vars/acc1.yml・acc2.yml を直す → git diff → git commit -am
2. safe\_change.yml を書く → .gitignore に backup/ → ansible-playbook safe\_change.yml --syntax-check → git add → git commit
3. git switch main → git merge add-camera
4. ansible-playbook safe\_change.yml --ask-vault-pass --check（PLAY が 3 回、送る予定のコマンド、事後確認は skipping）→ ls backup
5. --limit acc1 で流す → ACC1 で show vlan brief・show interfaces status
6. 全台で流す（acc1 は changed=0）→ もう一度（全台 changed=0）→ git status（backup/ が出ない）
7. 故障試験（VLAN 5000）→ git restore

### つまずきやすい点

- ios\_facts の ansible\_net\_hostname は機器のホスト名（ACC1）、inventory\_hostname はインベントリの名前（acc1）。大文字と小文字が違うので、| lower でそろえて比べる
- --check では機器を変えないので、事後確認で読み直すと変える前の設定が返ってくる。事後確認と保存には when: not ansible\_check\_mode を付ける
- ios\_config の backup は、ファイルを書くと changed になる（機器を変えていなくても）。changed\_when: false にしておくと、もう一度流したときに changed=0 で「何も変えていない」と分かる。backup は --check のときも取られる
- タスクの結果を register しておくと、r\_vlans.commands のように送ったコマンドを使える。when で飛ばしたタスクの結果には commands がないので、| default(\[\]) を付ける
- core は VLAN だけが変わる。VTP のサーバーモードでは VLAN は running-config ではなく vlan.dat に書かれるので、core の保存のタスクは changed にならない
- PLAY RECAP には、流れたホストだけが名前の順（acc1・acc2・core）に出る。途中で止まって流れなかったホストは出ない

### 考えてみよう

答えは「解答例」タブのお題 213 の最後にあります。

1. serial: 1 と max\_fail\_percentage: 0 を書かずに流して、acc1 の事前確認が失敗したら、core と acc2 はどうなりますか。
2. --check で問題がなさそうでも、本番で失敗したり、思ったとおりにならなかったりすることがあるのはなぜですか。事後確認はそれをどう補いますか。
3. backup/ を Git に入れないのはなぜですか。
4. カメラをやめることになったとき、データから VLAN 50 を消して safe\_change.yml を流すと、機器から VLAN 50 は消えますか。消すにはどうしますか。

### 変更課題

3 台目のカメラ（CAMERA3）を ACC2 の Gi1/0/4（VLAN 50）につなぐことになりました。ブランチ add-camera3 でデータを直し、safe\_change.yml で流してください。

- 確かめ方：--check で acc2 だけ changed になり、送る予定のコマンドが Gi1/0/4 の分だけ。--limit acc2 で流したあと、ACC2 の show interfaces status で Gi1/0/4 が CAMERA3・VLAN 50
- ヒント：プレイブックは変えません。host\_vars/acc2.yml の ports と access に 1 つずつ足すだけです

### 確かめる項目

確かめる項目は「試験項目一覧\_安全な自動化.xlsx」の「お題 213」シートにあります。

## お題 214 障害対応 101 安全な自動化

お題 213 を仕上げた \~/netops で起きた障害です。safe\_change.yml の安全装置が止めてくれたもの、安全装置が外されていたもの、自動化の外で起きたものがあります。まず申告と同じプレイブックを流して表示を読み、次に機器（CLI）と Git の記録で原因を確かめます。直したあとは同じプレイブックをもう一度流して、全台がそろったことを確かめます。vault のパスワードはどれも Vault#Pass1 です。

### 214-1 safe\_change.yml が acc1 で「接続先が違う」と止まる

> 申告（ネットワーク担当）：ACC1 の Gi1/0/4 に防犯カメラ 4（説明 CAMERA4・VLAN 50）をつなぐため、データを main に入れて \~/netops で ansible-playbook safe\_change.yml --ask-vault-pass を流した。core は ok だったが、acc1 のところで fatal になって止まり、acc2 も流れなかった。カメラ 4 はまだ映らない。作業記録：きのう、佐藤さんがインベントリにコメントを足した。

ヒント：fatal の assertion と msg を読みます。acc1 のつもりで、どの機器につながりましたか（AUTO1 から ssh netadmin@＜そのアドレス＞）。inventory.ini はだれがいつ変えましたか（git log --oneline -- inventory.ini → git show）。事前確認がなかったら、acc1 のデータ（Gi1/0/4 の CAMERA4）はどの機器に入っていたでしょうか。

### 214-2 毎朝の --check で acc2 だけ changed、カメラ 2 が映らない

> 申告（ネットワーク担当）：毎朝 9 時に、AUTO1 の \~/netops で ansible-playbook safe\_change.yml --ask-vault-pass --check を流して、機器がデータどおりか確かめている（いつもは全台 changed=0）。今朝は acc2 だけ changed=1 だった。2 階の防犯カメラ（CAMERA2）が映らないという連絡も来ている。きのうから今日にかけて、変更作業の予定は入っていない。

ヒント：--check の「送ったコマンド（--check では送る予定のコマンド）」で、acc2 に何を送ろうとしていますか。ACC2 の今の設定（show interfaces status）と比べます。データ（Git の記録）は変わっていますか。直すのは機器とデータのどちらですか。

### 214-3 -v を付けて流したら SNMP のコミュニティ名が画面に出た

> 申告（情報セキュリティ担当）：きのうの定例会で、画面を共有しながら佐藤さんが新しいプレイブック snmp.yml を初めて流した（ansible-playbook snmp.yml --ask-vault-pass -v）。あとで録画を見ると、画面に changed: \[acc1\] => {"banners": {}, "changed": true, "commands": \["snmp-server community Cam#Ro2026 RO"\], …} のような行が出ていた。コミュニティ名は vault（group\_vars/switches/vault.yml の vault\_snmp\_ro）で暗号化しているのに、なぜ見えたのか。直して、漏れた値は取りかえたい（新しい値は Cam#Ro2027）。

ヒント：-v は、タスクの結果をそのまま画面に出します。ios\_config の結果には何が入っていますか。vault が守っているのはどこ（ファイル・画面）ですか。snmp.yml のタスクに足りないものを足してから、ansible-vault edit で値を取りかえ、機器から古い値を消します。

### 214-4 acc1 で失敗したのに、core と acc2 は変わってしまった

> 申告（ネットワーク担当）：会議室用に VLAN 60（MEETING）を全スイッチに足すため、データを main に入れて ansible-playbook safe\_change.yml --ask-vault-pass を流した。acc1 で fatal になったが、core と acc2 は changed になって VLAN 60 が入ってしまった（acc1 だけない、中途半端な状態）。前は 1 台で失敗したら残りには流れなかったはず。作業記録：先週、保守業者が ACC1 の点検作業をした。きのう、佐藤さんが safe\_change.yml を「時間短縮」のために直した。

ヒント：原因は 2 つです。1 つめ：acc1 の fatal のメッセージに出ているコマンドの 1 つ前（vlan 60）を、ACC1 で手で入れてみます（configure terminal → vlan 60）。2 つめ：前は 1 台で止まったのに、今回はなぜ残りにも流れたのか（git log --oneline -- safe\_change.yml → git show）。

### 直したあとの確認

申告ごとの確認（4 件）は「試験項目一覧\_安全な自動化.xlsx」の「お題 214」シートにあります。
