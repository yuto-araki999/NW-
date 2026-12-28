# Catalyst SD-WAN のソフトウェア更新

Cisco Catalyst SD-WAN の機器を、SD-WAN Manager の画面（Maintenance › Software Upgrade）からあげる練習です。Manager → Validator → Controller → WAN Edge の順にあげます。どの機器も、Upgrade（入れる）・Activate（新しい版で起動する）・Set Default Version（再起動のあとも新しい版で起動する）の 3 つの段階があります。構築のお題 236、障害対応のお題 237（237-1〜237-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。手順・判定基準・切り戻しは「バージョンアップ作業シート.xlsx」（書きこみ用）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 236 Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge） | Manager・Validator・Controller を 20.12.3 から 20.15.1 に、エッジ 3 台を 17.12.03a から 17.15.01a にあげる | SD-WAN Manager、Software Repository、Upgrade・Activate・Set Default Version、あげる順番 | ★★★ | 2.5 時間 |
| 237 障害対応 SD-WAN のソフトウェア更新のトラブル | お題 236 の途中で起きた 5 つの障害を直す | 選べない版、Default の版、/boot の空き、あげる順番、確認（upgrade-confirm）の時間切れ | ★★★ | 2 時間 |

## Catalyst SD-WAN のソフトウェア更新の基本

Catalyst SD-WAN では、Manager（vManage）の画面から、Manager 自身・Validator（vBond）・Controller（vSmart）・WAN Edge（C8300 など）の版をあげます。機器に 1 台ずつ入ってファイルをコピーする必要はありません。

### 順番：Manager → Validator → Controller → WAN Edge

| 順番 | 機器 | 止まるもの | 理由 |
| --- | --- | --- | --- |
| 1 | Manager | Manager の画面（再起動のあいだ。実機では最大 60 分） | 管理する側がいちばん新しい版でないといけない |
| 2 | Validator | 新しくつながる機器の認証（いまつながっている機器はそのまま） |  |
| 3 | Controller | 経路やポリシーの配布。データの通信は止まらない（OMP の graceful restart で、受け取った経路を持ち続ける） | Cisco は、Controller が何台もあるときは半分ずつあげて 24 時間様子を見ることを勧めている |
| 4 | WAN Edge | その拠点の通信（再起動のあいだ） | コントローラーは WAN Edge と同じか新しい版でないといけない（17.15 の WAN Edge には 20.15 以上のコントローラー） |

### 3 つの段階：Upgrade・Activate・Set Default Version

| 段階 | 何が起きる | 再起動 |
| --- | --- | --- |
| Upgrade（install） | Manager からファイルを送り、機器に入れる（まだ使わない） | しない。Activate and Reboot にチェックを入れると、続けて Activate する |
| Activate | 新しい版で再起動する。起動したあと、決まった時間（Cisco の資料では既定 12 分）のうちに Manager とつながると「確定」（CONFIRMED auto）。つながらないと前の版に戻る（upgrade-confirm） | する |
| Set Default Version | 次に再起動したときに使う版を、新しい版にする | しない |

Set Default Version を忘れると、停電などで再起動したとき、前の版で起動してしまいます（お題 237-2）。

### よく使う画面とコマンド

| 見るもの | どこで | 分かること |
| --- | --- | --- |
| Maintenance › Software Repository | Manager | Manager に入れたファイル（版・機種） |
| Maintenance › Software Upgrade（WAN Edge・Controller・Manager） | Manager | 機器ごとの Current Version・Available Versions・Default Version、Tasks（Success・Failure と Log） |
| show version | コントローラー | 動いている版 |
| show software | コントローラー | 入っている版の一覧（VERSION ACTIVE DEFAULT PREVIOUS CONFIRMED TIMESTAMP） |
| show sdwan software | WAN Edge | 同じ一覧と、空き（Available Space） |
| show sdwan control connections | WAN Edge | Manager（vmanage）・Controller（vsmart）とつながっているか |
| request software remove 〈版〉 | コントローラー | 使っていない版を消す（Active と Default は消せない） |
| request nms configuration-db backup path 〈場所〉 | Manager | 設定のデータベースのバックアップ |

### ファイル

| 機器 | ファイル |
| --- | --- |
| Manager | vmanage-20.15.1-x86\_64.tar.gz |
| Validator・Controller（同じファイル） | viptela-20.15.1-x86\_64.tar.gz |
| WAN Edge（C8300・C8200） | c8000be-universalk9.17.15.01a.SPA.bin |
| WAN Edge（Catalyst 8000V） | c8000v-universalk9.17.15.01a.SPA.bin |

WAN Edge のファイルは機種ごとです。違う機種のファイルを入れても、Upgrade の Version の一覧に出てきません（お題 237-1）。

## お題 236 Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge）

テンプレート「Cisco SD-WAN（Manager・Validator・Controller・エッジ 3 台）」と同じ構成の SD-WAN を、20.12.3・17.12.03a から 20.15.1・17.15.01a にあげます。テンプレートは「お題 236 Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge）」です。Manager の GUI とコントローラーのコンソールは admin / Sandbox#1。

### 構成

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| MANAGER | Manager（system-ip 1.1.1.1） | 198.51.100.2 |
| VALIDATOR | Validator（1.1.1.2） | 198.51.100.6 |
| CONTROLLER | Controller（1.1.1.3） | 198.51.100.10 |
| HUB-ED | 本社の WAN Edge（C8300、MPLS とインターネット） | HUB-SRV 192.168.10.10 |
| BR1-ED | 支店 1（MPLS とインターネット） | BR1-PC 192.168.20.10 |
| BR2-ED | 支店 2（インターネットだけ） | BR2-PC 192.168.30.10 |

作業用のパソコンの Downloads に、Cisco のページから落とした 3 つのファイル（上の表の Manager 用・Validator と Controller 用・C8300 用）があります。

### やること

1. **事前確認**：エッジの `show sdwan control connections`（vmanage と vsmart が up）、BR1-PC から `ping 192.168.10.10`、MANAGER のコンソールで `request nms configuration-db backup path /home/admin/db_backup`
2. **ファイル**：Maintenance › Software Repository › Add New Software › Manager で 3 つとも入れる
3. **Manager**：Software Upgrade の Manager タブで MANAGER にチェック → Upgrade（20.15.1。Activate and Reboot はなし）→ Tasks で Success → Activate（20.15.1）。画面が閉じるので、終わってからサインインし直す → Set Default Version（20.15.1）
4. **Validator**：Controller タブで VALIDATOR → Upgrade（Activate and Reboot にチェック）→ Success → Set Default Version
5. **Controller**：CONTROLLER も同じ。再起動のあいだに BR1-PC から `ping 192.168.10.10`、BR1-ED で `show sdwan omp peers`
6. **WAN Edge**：WAN Edge タブで BR2-ED だけ → Upgrade（Activate and Reboot）→ Success を見て Set Default Version。問題がなければ BR1-ED、最後に HUB-ED（1 台ずつ）
7. **事後確認**：6 台の版（`show version`・`show software`・`show sdwan software`）が新しい版で、Default も新しい版。制御接続と ping が戻っている。Monitor › Devices の版
8. **作業シート**：手順・判定基準・切り戻し（前の版を Activate する。Default を前の版に戻す）を書く

### つまずきやすい点

- 順番を守る。Manager より新しい Validator・Controller、コントローラーより新しい WAN Edge にはできない（このサンドボックスでは Upgrade の前に止めます。お題 237-3）
- Upgrade だけでは再起動しない。Activate して初めて新しい版で動く
- Set Default Version を忘れない（お題 237-2）
- Activate のあと、機器は Manager とつながって初めて確定する。Manager を止めている時間に WAN Edge を Activate しない（お題 237-5）
- コントローラーの /boot の空きは小さい。古い版がたまっていると Upgrade が Failure になる（お題 237-4）

### 考えてみよう

答えは「解答例」タブのお題 236 の最後にあります。

1. Controller の再起動のあいだも BR1-PC から HUB-SRV に届きました。なぜですか。そのあいだにできないことは何ですか。
2. WAN Edge を BR2-ED から始めたのはなぜですか。拠点が 100 あるときはどうしますか。
3. 新しい版の WAN Edge で問題が見つかりました。どうやって前の版に戻しますか。
4. upgrade-confirm（決まった時間のうちに Manager とつながらないと戻る）は、どんな失敗から守ってくれますか。

### 変更課題

コントローラーを 2 台（CONTROLLER1・CONTROLLER2）にすることになりました。2 台になったら、Controller のバージョンアップはどう進めますか。

- 考え方：1 台ずつ（Cisco は半分ずつあげて 24 時間様子を見ることを勧めている）。エッジは 2 台の Controller の両方とつながっているので、1 台が再起動しても経路の配布は止まらない
- ヒント：エッジの `show sdwan omp peers` で、Controller が 2 台とも見えるか

### 確かめる項目

確かめる項目は「試験項目一覧\_バージョンアップ.xlsx」の「お題 236」シートにあります。

## お題 237 障害対応 SD-WAN のソフトウェア更新のトラブル

お題 236 の途中で起きた障害です。テンプレートは「お題 237-N …（障害あり）」です。Manager の GUI は admin / Sandbox#1。

SD-WAN の更新の障害では、Software Upgrade の表（Current Version と Default Version）、Tasks の Message と Log、機器の show software（show sdwan software）が大きな手がかりになります。

### 237-1 BR1-ED の Upgrade で 17.15.01a が選べない

> 申告（作業の担当）：コントローラー 3 台は 20.15.1 にした。WAN Edge のファイルも Software Repository に入れたのに、BR1-ED を選んで Upgrade を押すと、Version に 17.15.01a が出てこない。

ヒント：Software Repository の Platform の列。BR1-ED の機種（Device Model）。

### 237-2 VALIDATOR が停電のあと 20.12.3 に戻った

> 申告（監視の担当）：先週、3 台のコントローラーを 20.15.1 にした。昨夜、データセンターで短い停電があった。けさ見ると VALIDATOR だけ 20.12.3 で動いている。MANAGER と CONTROLLER は 20.15.1 のまま。

ヒント：Software Upgrade › Controller の Default Version。VALIDATOR の `show software`（DEFAULT の列）。

### 237-3 WAN Edge の Upgrade が ✖ で止まる

> 申告（作業の担当）：MANAGER は 20.15.1 にした（Default も）。時間がないので、支店の WAN Edge から先にあげようとしたら、BR2-ED の Upgrade でエラーが出て進めない。

ヒント：エラーの中身。Controller タブの Current Version。

### 237-4 VALIDATOR の Upgrade が Failure になる

> 申告（作業の担当）：MANAGER は 20.15.1 にした。VALIDATOR を Upgrade したら、Tasks に Failure と出る。何度やっても同じ。CONTROLLER はまだ。メモ：「VALIDATOR は 2 年前に 20.9.4 から 20.12.3 にあげたきり」。

ヒント：Tasks の Message。VALIDATOR の `show software`。

### 237-5 BR2-ED が新しい版から元に戻った

> 申告（作業の担当）：コントローラー 3 台は 20.15.1 にした。昨夜 BR2-ED を Upgrade（Activate and Reboot）した。そのすぐあと、MANAGER の VM のメンテナンス（再起動）が予定どおり始まった。けさ見ると BR2-ED は 17.12.03a で動いていて、Tasks は Failure。

ヒント：Tasks の BR2-ED の Log（時刻の並び）。BR2-ED の `show sdwan software`。Administration › Audit Log。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_バージョンアップ.xlsx」の「お題 237」シートにあります。
