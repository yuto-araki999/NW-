### 安全に流すための書き方（お題 213）

| 書き方 | 意味・使い方 |
| --- | --- |
| `serial: 1`・`max_fail_percentage: 0`（プレイ） | 1 台ずつ流し、1 台でも失敗したら残りには流さない（NO MORE HOSTS LEFT）。書かないと、1 つのタスクを全台に流してから次へ進み、失敗した機器だけが外れる |
| `pre_tasks`・`tasks`・`post_tasks` | 事前確認 → 変更 → 事後確認の順に並べる（serial のときは、この全部を 1 台ずつ） |
| `cisco.ios.ios_facts`（gather\_subset: min） | 機器のホスト名（ansible\_net\_hostname）・型番・バージョンを読む。インベントリの名前（inventory\_hostname）と比べて、つながった先が正しいか確かめる |
| `ansible.builtin.assert`（that・fail\_msg・quiet） | 条件が成り立たなければ fatal で止める。結果はいつも表示される（成功は All assertions passed、失敗は assertion・evaluated\_to・msg）。quiet: true で成功の表示を短くする |
| `cisco.ios.ios_config`（backup: true） | running-config を backup/＜ホスト名＞\_config.＜年-月-日＞@＜時:分:秒＞ に保存する。--check でも取られ、書くと changed になる（changed\_when: false で消す） |
| `cisco.ios.ios_config`（save\_when: modified） | running-config と startup-config が違うときだけ保存する（保存したら changed）。VTP サーバーモードの VLAN は running-config ではなく vlan.dat に書かれる（その場で保存される）ので、VLAN だけの変更では changed にならない |
| `register`・`when: not ansible_check_mode` | 結果を変数に残す。--check のときは飛ばす（事後確認・保存） |
| フィルター default(\[\])・min・max・difference(…)・lower（「変数 \| フィルター」と書く） | 飛ばしたタスクの結果に値がないときの代わり、リストの最小・最大、片方にしかないもの、小文字に |
| `no_log: true`（タスク） | 結果を伏せる（-v でも censored）。パスワード・コミュニティ・鍵を扱うタスクに付ける。失敗の理由も伏せられる |
| `ansible-vault edit ファイル`・`ansible-vault view ファイル` | 暗号化したまま vi で直す（保存すると暗号化し直す）・中を見る。平文のファイルを作らない |
| `--check`・`--limit acc1`・`-v`・`--syntax-check` | 変えずに試す、1 台だけ、結果をくわしく（1 行の JSON）、書き方だけ確かめる |
