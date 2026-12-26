## お題 229 Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge）

出力はシミュレーターのものです（日時・ファイルの大きさはラボ用の値）。Manager の操作は、メニューの場所 › ボタンの名前で書いています。

### 1. 事前確認とバックアップ

```
BR1-ED#show sdwan control connections
（略）
vmanage dtls 1.1.1.1         1     0      198.51.100.2    12346 198.51.100.2    12346 SANDBOX-SDWAN       biz-internet     No    up     0:00:00:00  0
vsmart  dtls 1.1.1.3         1     1      198.51.100.10   12346 198.51.100.10   12346 SANDBOX-SDWAN       biz-internet     No    up     0:00:00:00  0
BR1-ED#show sdwan software
VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP
----------------------------------------------------------------------------------
17.12.03a  true    true     false     auto       2026-09-30T02:10:00-00:00
（略）
MANAGER# request nms configuration-db backup path /home/admin/db_backup
Starting backup of configuration-db
config-db backup logs are available in /var/log/nms/neo4j-backup.log file
Successfully saved database to /home/admin/db_backup.tar.gz
```

BR1-PC から ping 192.168.10.10 が届く。

### 2. ファイル

Maintenance › Software Repository › Add New Software › Manager で、Downloads の 3 つのファイルを 1 つずつ選んで Upload。

| Software Version | Platform | File Name |
| --- | --- | --- |
| 20.15.1 | Manager | vmanage-20.15.1-x86\_64.tar.gz |
| 20.15.1 | Validator・Controller（vEdge Cloud） | viptela-20.15.1-x86\_64.tar.gz |
| 17.15.01a | C8300・C8200（c8000be） | c8000be-universalk9.17.15.01a.SPA.bin |

### 3. Manager

Maintenance › Software Upgrade › Manager。MANAGER にチェック → Upgrade → Version 20.15.1（Activate and Reboot はなし）→ Upgrade。Tasks の Software Install が Success（Message：Installed 20.15.1）。Available Versions に 20.15.1 が出る。

MANAGER にチェック → Activate → 20.15.1 → Activate。画面が閉じる（Manager が再起動している。実機では最大 60 分）。このあいだも BR1-PC から HUB-SRV に届く（Manager はデータの通り道ではない）。起動したらサインインし直し、Current Version が 20.15.1、Default Version が 20.12.3（≠）。MANAGER にチェック → Set Default Version → 20.15.1。

### 4. Validator と Controller

Controller タブ。VALIDATOR にチェック → Upgrade → 20.15.1、Activate and Reboot にチェック → Upgrade。Tasks が In progress（インストール中 → 再起動中・Manager とつながるのを待っています）→ Success（Activated 20.15.1（confirmed: auto））。Set Default Version → 20.15.1。

CONTROLLER も同じ。再起動のあいだに確かめる。

```
C:\>ping 192.168.10.10
Reply from 192.168.10.10: bytes=32 time=2ms TTL=126
（略）
BR1-ED#show sdwan omp peers
（略）
（Controller との接続が切れています。graceful-restart で受け取った経路を保持しています）
```

Controller が止まっていても、エッジは受け取った経路を持ち続ける（OMP の graceful restart）ので、データの通信は止まらない。

```
CONTROLLER# show software
VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP
----------------------------------------------------------------------------------
20.12.3    false   false    true      -          2026-09-30T02:10:00-00:00
20.15.1    true    true     false     auto       2026-12-24T13:57:24-00:00
```

### 5. WAN Edge

WAN Edge タブ。BR2-ED だけにチェック → Upgrade → 17.15.01a、Activate and Reboot → Upgrade。再起動のあいだ BR2-PC は使えないが、BR1-PC から HUB-SRV には届く。Success になったら Set Default Version → 17.15.01a。続けて BR1-ED、最後に HUB-ED を同じように 1 台ずつ。

（コントローラーより先に WAN Edge を Upgrade しようとすると「（シミュレーター）VALIDATOR（20.12.3）・CONTROLLER（20.12.3） より新しい版の WAN Edge は使えません」と出て止まる）

### 6. 事後確認

```
HUB-ED#show sdwan software
VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP
----------------------------------------------------------------------------------
17.12.03a  false   false    true      -          2026-09-30T02:10:00-00:00
17.15.01a  true    true     false     auto       2026-12-24T13:58:31-00:00

Total Space:7.3G Used Space:3.0G Available Space:4.3G
HUB-ED#show version | include IOS XE Software
Cisco IOS XE Software, Version 17.15.01a
```

6 台とも Current Version と Default Version が新しい版（20.15.1・17.15.01a）。エッジの制御接続（vmanage・vsmart）が up、BR1-PC から ping 192.168.10.10 が届く。Monitor › Devices の版も新しい版。

### 考えてみよう（答え）

1. エッジは Controller から受け取った経路（OMP）を、graceful restart の時間（このラボでは 12 時間）のあいだ持ち続けるので、データの通信（IPsec のトンネル）は続きます。できないのは、新しい経路やポリシーの配布、拠点の追加などです。だから Controller の再起動は短く、1 台ずつにします。
2. 1 台目で、新しい版でも制御接続・トンネル・アプリが問題なく動くかを確かめるためです（カナリア）。影響の小さい拠点を選びます。100 拠点なら、何拠点かずつのグループ（たとえば地域ごと）に分けて、1 つ終わって様子を見てから次に進みます。
3. その WAN Edge で Activate を前の版（17.12.03a。PREVIOUS の版）にして再起動し、Set Default Version も前の版に戻します。前の版のファイルを消していなければ、すぐに戻せます。
4. 新しい版で起動したけれど、Manager とつながれない（設定や証明書の問題、回線の問題など）ときに、人が拠点に行かなくても、機器が自分で前の版に戻ってつながれる状態に戻ります。遠くの拠点の機器を、画面から安全にあげられるのはこのしくみのおかげです。

## お題 230 障害対応 SD-WAN のソフトウェア更新のトラブル

### 230-1 BR1-ED の Upgrade で 17.15.01a が選べない

**原因**：Software Repository に入れたのは c8000v-universalk9.17.15.01a.SPA.bin（Catalyst 8000V 用）。BR1-ED は C8300（c8000be 用のファイルが要る）。Upgrade の Version の一覧には、その機種のファイルの版だけが出る。

**確かめ方**：Software Repository の Platform が「Catalyst 8000V（c8000v）」。Software Upgrade › WAN Edge の BR1-ED の Device Model が C8300-1N1S-6T。Upgrade の Version が「（選べる版がありません）」。

**直し方**：Add New Software › Manager で c8000be-universalk9.17.15.01a.SPA.bin を入れる。BR1-ED の Upgrade に 17.15.01a が出るので、Activate and Reboot → Success → Set Default Version。使わない c8000v のファイルは消しておく。

**再発防止**：Cisco のページから落とすときに、機種（c8000be・c8000v など）を確かめる。

### 230-2 VALIDATOR が停電のあと 20.12.3 に戻った

**原因**：先週 VALIDATOR を Activate したあと、Set Default Version をしていなかった。Default が 20.12.3 のままなので、停電で再起動したとき 20.12.3 で起動した。

**確かめ方**：Software Upgrade › Controller の VALIDATOR の Default Version が 20.12.3。

```
VALIDATOR# show software
VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP
----------------------------------------------------------------------------------
20.12.3    true    true     false     auto       2026-09-30T02:10:00-00:00
20.15.1    false   false    true      -          2026-12-17T13:56:40-00:00
```

**直し方**：VALIDATOR を Activate（20.15.1）→ Success → Set Default Version（20.15.1）。CLI なら `request software activate 20.15.1`（yes）、起動したら `request software set-default 20.15.1`（yes → status mkdefault 20.15.1: successful）。MANAGER と CONTROLLER の Default Version も新しい版かを見る。

**再発防止**：手順書の各機器の最後に Set Default Version を入れ、Current と Default が同じかを確かめる。

### 230-3 WAN Edge の Upgrade が ✖ で止まる

**原因**：VALIDATOR と CONTROLLER がまだ 20.12.3。コントローラーは WAN Edge と同じか新しい版でないといけないので、17.15.01a の WAN Edge は使えない（順番は Manager → Validator → Controller → WAN Edge）。

**確かめ方**：エラーの中身「（シミュレーター）VALIDATOR（20.12.3）・CONTROLLER（20.12.3） より新しい版の WAN Edge は使えません」。Controller タブの Current Version。

**直し方**：先に VALIDATOR、次に CONTROLLER を 20.15.1 にする（Activate and Reboot → Set Default Version）。そのあと BR2-ED の Upgrade ができる。

**再発防止**：作業の日を分けても、順番は変えない。時間が足りないときは、Controller までで止めて、WAN Edge は次の窓にする。

### 230-4 VALIDATOR の Upgrade が Failure になる

**原因**：VALIDATOR の /boot に、使っていない 20.9.4 が残っていて、20.15.1 を入れる空きがない。

**確かめ方**：Tasks の Message「（シミュレーター）Failed to install 20.15.1：/boot の空きが足りません（空き 255 MB・必要 304 MB）…」。

```
VALIDATOR# show software
VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP
----------------------------------------------------------------------------------
20.9.4     false   false    true      -          2024-11-12T01:00:00-00:00
20.12.3    true    true     false     auto       2024-12-03T01:00:00-00:00
```

**直し方**：VALIDATOR で `request software remove 20.9.4`（status remove 20.9.4: successful）か、Software Upgrade の Delete Available Software で 20.9.4。もう一度 Upgrade（Activate and Reboot）→ Success → Set Default Version。Active・Default の 20.12.3 は消せない（消すと戻せなくなるので、新しい版で落ち着いてから）。

**再発防止**：あげたあと、しばらくして問題がなければ、古い版を消しておく。事前確認で /boot の空きを見る。

### 230-5 BR2-ED が新しい版から元に戻った

**原因**：BR2-ED が 17.15.01a で起動したとき、MANAGER は VM のメンテナンスで止まっていた。BR2-ED は upgrade-confirm の時間（12 分）のうちに Manager とつながれなかったので、自分で 17.12.03a に戻った。新しい版そのものに問題があったわけではない。

**確かめ方**：Tasks の BR2-ED の Log の時刻：再起動 → 17.15.01a で起動（Manager とつながるのを待つ）→ 12 分後に「upgrade-confirm timer expired. Reverting to 17.12.03a」。Audit Log に Manager の再起動。

```
BR2-ED#show sdwan software
VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP
----------------------------------------------------------------------------------
17.12.03a  true    true     false     auto       2026-09-30T02:10:00-00:00
17.15.01a  false   false    true      -          2026-12-24T04:57:42-00:00
```

**直し方**：MANAGER が動いていることを確かめてから、BR2-ED を Activate（17.15.01a）。ファイルはもう入っているので、すぐ再起動に進む。Manager とつながって Success（confirmed: auto）→ Set Default Version。

**再発防止**：Manager の再起動（更新・メンテナンス）と、WAN Edge の Activate を同じ時間に重ねない。作業の予定表に Manager の止まる時間を入れる。
