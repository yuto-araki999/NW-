# Catalyst Center の SWIM

Catalyst Center（旧 DNA Center）の SWIM（Software Image Management）で、何台もの Catalyst スイッチの IOS XE をまとめてあげる練習です。イメージを Image Repository に入れて golden（会社の標準の版）に決め、準備の確認（Readiness check）を通してから、Image Update でイメージを配って有効にします。CLI で 1 台ずつ install コマンドを打つやり方（お題 229）とのちがいも見えてきます。構築のお題 233、障害対応のお題 234（234-1〜234-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。手順・判定基準・切り戻しは「バージョンアップ作業シート.xlsx」（書きこみ用）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 233 Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update） | 本社 4 階のアクセススイッチ 3 台（9300 の 2 台のスタック・9300・9200L）を、SWIM で 17.06.04 から 17.12.01 にあげる | Catalyst Center、Image Repository、golden、Readiness check、Image Update、INSTALL モード | ★★★ | 2 時間 |
| 234 障害対応 SWIM のトラブル | お題 233 の途中で起きた 5 つの障害を直す | golden の付け忘れ、startup-config、フラッシュの空き、配っただけの更新、残った install | ★★★ | 2 時間 |

## Catalyst Center の SWIM の基本

SWIM（Software Image Management）は、Catalyst Center の「ソフトウェアの版をそろえる」しくみです。お題 229 では 1 台ずつ CLI で copy・verify・install add … activate commit をしましたが、SWIM では、画面で「この会社の標準の版」（golden）を決めると、違う版の機器が一覧で分かり、何台でもまとめて同じ手順であげられます。

### 流れ

| 順番 | やること | 画面 | 機器で起きること |
| --- | --- | --- | --- |
| 1 | イメージを Catalyst Center に入れる（Import Image）。MD5 を Cisco のページの値と比べる | Design › Image Repository | なし |
| 2 | 機器のシリーズに割り当てる（Assign）。☆ で golden にする | Design › Image Repository | なし |
| 3 | golden と違う版の機器（Outdated）と、準備の確認（Readiness）を見る | Provision › Inventory（Focus：Software Images） | Catalyst Center が SSH などで確かめる |
| 4 | 機器を選んで Image Update | Actions › Software Images › Image Update | Distribution：.bin を flash: に置く（再起動しない）。Activation：install add file … activate commit を実行して再起動 |
| 5 | 結果を見る | Actions › Software Images › Image Update Status | — |

golden は「シリーズごと」です。Catalyst 9300 と 9200 はイメージが違う（cat9k\_iosxe と cat9k\_lite\_iosxe）ので、それぞれに golden が要ります（お題 234-1）。

### 準備の確認（Device Upgrade Readiness Prechecks）

Image Update の前に、Catalyst Center が機器を確かめます。✖（赤）が 1 つでもある機器は更新できません。⚠（黄）は進めます。名前は Catalyst Center 2.3.7 のユーザーガイドのものです。

| 項目 | 確かめること | ✖ のときの直し方 |
| --- | --- | --- |
| File transfer check | Catalyst Center から機器にイメージを送れるか（HTTPS、だめなら SCP） | 途中の ACL・機器の SSH・HTTPS を見る |
| NTP clock check | 機器と Catalyst Center の時刻の差 | NTP を設定する |
| Flash check | flash: に空きがあるか（.bin と、広げたあとの .pkg の分）。足りなければ、使っていない .bin・.pkg・.conf を自動で消す（Auto Flash Cleanup） | それ以外のファイルを手で消す（お題 234-3） |
| Config register check | config-register の値 | — |
| Crypto RSA check | RSA の鍵があるか | crypto key generate rsa |
| Crypto TLS check | TLS 1.2 を使えるか | — |
| IP Domain name check | ip domain name があるか | ip domain name … |
| Startup config check | startup-config があるか（再起動で設定が消えないか） | write memory（お題 234-2） |
| Service Entitlement check | ライセンス | — |
| Image Compatibility Check | golden のイメージがその機器に使えるか | 正しいシリーズのイメージを golden にする |

（実機にはほかにも Weak Crypto Check・ISSU Compatibility などがあります。このサンドボックスは、上の 10 項目を、確かめられる範囲で本当に確かめます）

### Image Update のウィザード

| 手順 | 決めること |
| --- | --- |
| Task Name | タスクの名前（あとで Image Update Status で探す） |
| Software Distribution Checks | 配る前の確認の結果（✖ があると進めない） |
| Software Activation Checks | Skip Activation：配るだけで有効にしない（昼に配って、夜に有効にするとき） |
| Device Activation Order | Parallel（全部そろって再起動）か Sequential（上から 1 台ずつ）。Abort on Update Failure（失敗したら残りをやめる） |
| Schedule Task and Clean Up | 今すぐ（Now）か予約（Later）。Initiate Flash Cleanup After Activation（有効にしたあと古い版のファイルを消す） |
| Summary | 確かめて Submit |

### SWIM と CLI の対応

| SWIM | お題 229 の CLI |
| --- | --- |
| Import Image・MD5 の確認 | copy tftp: flash:・verify /md5 |
| Flash check | dir flash:（スタックは flash-2: も） |
| Distribution | copy（全部の台の flash: に .bin を置く） |
| Activation | install add file flash:… activate commit（prompt-level none） |
| Initiate Flash Cleanup After Activation | install remove inactive |

BUNDLE モードの機器は、SWIM の対象外です（Cisco の資料）。先に CLI で INSTALL モードにしておきます（お題 229 の ACC-SW2）。

## お題 233 Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update）

本社 4 階のアクセススイッチ 3 台を、Catalyst Center（CATC1）の SWIM で 17.06.04 から 17.12.01 にあげます。テンプレートは「お題 233 Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update）」です。

### 構成

| 機器 | 役割 | 管理のアドレス |
| --- | --- | --- |
| CORE-SW（Catalyst 9300） | 4 階のゲートウェイ（VLAN 10・99・100） | 10.227.99.1 |
| ACC-SW1（9300 の 2 台のスタック） | アクセス（PC1・PC2） | 10.227.99.11 |
| ACC-SW2（9300） | アクセス（PC3） | 10.227.99.12 |
| ACC-SW3（9200L） | アクセス（PC4） | 10.227.99.13 |
| CATC1（Catalyst Center 2.3.7） | 管理。サインインは admin / Minato#Cc2026 | 10.227.100.20 |

4 台は Discovery 済み（Provision › Inventory で Managed）。どれも 17.06.04・INSTALL モード。作業用のパソコンの Downloads に、Cisco のページから落としたイメージがあります。

| ファイル | 大きさ | Cisco のページの MD5 |
| --- | --- | --- |
| cat9k\_iosxe.17.12.01.SPA.bin（9300 用） | 601216545 バイト | 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91 |
| cat9k\_lite\_iosxe.17.12.01.SPA.bin（9200 用） | 483417231 バイト | 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48 |

（MD5 はラボ用の値です）

### やること

1. **事前確認**：3 台の `show version`（17.06.04・INSTALL）。PC1〜PC4 から `ping 10.227.10.1`
2. **イメージ**：Design › Image Repository › Import Image（Select from computer）で 2 つ取り込む。Imported Images の MD5 Checksum を上の表と比べる
3. **golden**：Imported Images で、9300 用を Cisco Catalyst 9300 Series Switches に、9200 用を Cisco Catalyst 9200 Series Switches に Assign。シリーズごとの表で ☆ を押して golden（★）にする
4. **準備の確認**：Provision › Inventory を Focus：Software Images に。4 台が Outdated になる。ACC-SW1〜3 の Outdated を押して、準備の確認に ✖ がないことを見る
5. **Image Update**：ACC-SW1〜3 にチェックを入れて Actions › Software Images › Image Update。Skip Activation はしない、Device Activation Order は Sequential、Summary を確かめて Submit
6. **見守る**：Image Update Status で Distribution Success → Activation in Progress → Activation Success。1 台ずつ再起動するので、そのあいだもほかの台の PC は使える
7. **事後確認**：See Details で機器の出力を見る。3 台の `show version`（17.12.01・INSTALL）・`show install summary`（17.12.01 が C）。Inventory で 3 台が golden の版になり、CORE-SW だけ Outdated のまま
8. **作業シート**：手順・判定基準・切り戻し（golden を前の版に戻して、もう一度 Image Update する方法）を書く

### つまずきやすい点

- golden はシリーズごと。9300 用だけ golden にすると、9200L は Outdated にならない（お題 234-1）
- Assign する前のイメージ（Imported Images）は golden にできない
- Skip Activation のまま Submit すると、Success でも版は変わらない（配っただけ。お題 234-4）
- Flash check は、スタックの全部の台を見る。dir flash: だけでなく dir flash-2: も（お題 234-3）
- 前に CLI で install add だけして止めたイメージ（show install summary で I）が残っていると、Activation が Super package already added で止まる（お題 234-5）
- Parallel で選ぶと 3 台が同時に再起動する。どの PC が止まるかを利用者に知らせてから

### 考えてみよう

答えは「解答例」タブのお題 233 の最後にあります。

1. CLI で 1 台ずつあげる（お題 229）のと SWIM とでは、何がよくて、何に気をつけますか。100 台あるときはどうですか。
2. 17.12.01 で困ったことが分かり、17.06.04 に戻したくなりました。SWIM ではどうしますか。そのために何を残しておきますか。
3. 昼に Distribution だけ（Skip Activation）、夜に Activation、と分けるのはなぜですか。
4. CORE-SW も 17.12.01 にあげます。ACC-SW1〜3 と同じタスクに入れて Parallel にすると、何が起きますか。

### 変更課題

CORE-SW も 17.12.01 にあげます。CORE-SW が止まると、4 階の全部と CATC1 の通信が止まります。

- 手順：ACC-SW1〜3 が終わってから、CORE-SW だけで Image Update（別のタスク）
- 確かめ方：Image Update Status で Activation Success。CORE-SW の show version が 17.12.01、PC1〜PC4 から ping 10.227.10.1
- ヒント：CORE-SW の再起動のあいだは CATC1 から機器が見えなくなります。終わってから Inventory の Reachability を確かめます

### 確かめる項目

確かめる項目は「試験項目一覧\_バージョンアップ.xlsx」の「お題 233」シートにあります。

## お題 234 障害対応 SWIM のトラブル

お題 233 の途中で起きた障害です。テンプレートは「お題 234-N …（障害あり）」です。CATC1 のサインインは admin / Minato#Cc2026。

SWIM の障害では、Inventory の Software Images（Outdated・準備の確認の ✔・✖）、Image Update Status の See Details（機器で実行したコマンドの出力）、機器の show version・show install summary・dir flash: が手がかりになります。

### 234-1 ACC-SW3 だけ Outdated にならない

> 申告（作業の担当）：Image Repository で 2 つのイメージ（9300 用と 9200 用）を取り込んで、17.12.01 を golden にした（☆）。Inventory の Software Images で、ACC-SW1・ACC-SW2 は Outdated になったが、ACC-SW3（9200L）だけ Outdated にならず、Image Update で選べない。

ヒント：Image Repository のシリーズごとの表（Images Marked Golden）と、Imported Images。

### 234-2 ACC-SW2 の準備の確認に ✖ が出る

> 申告（作業の担当）：イメージは golden にした。ACC-SW2 の Outdated を押すと、準備の確認（Readiness）に ✖ が 1 つあって、Image Update に進めない。メモ：「ACC-SW2 は先月入れかえた機器。設定は前の機器の設定を流しこんだ（保存したかは覚えていない）」。

ヒント：✖ の項目の名前。ACC-SW2 の `show startup-config`。この ✖ を無視して再起動すると、何が起きますか。

### 234-3 ACC-SW1 の Flash check に ✖ が出る

> 申告（作業の担当）：ACC-SW1 の準備の確認で Flash check が ✖。でも ACC-SW1 で dir flash: を見ると 9 GB くらい空いている。なぜ足りないのか分からない。メモ：「先週、TAC に頼まれてパケットキャプチャーを取った（2 号機のポートで）」。

ヒント：Flash check の中身（どの台？）。ACC-SW1 はスタック。`dir flash-2:`。自動の片づけ（Auto Flash Cleanup）で消せるのは、使っていない .bin・.pkg・.conf だけです。

### 234-4 Image Update は Success なのに版が変わっていない

> 申告（作業の担当）：昨夜、3 台を選んで Image Update を実行し、Image Update Status は Success になった。けさ show version を見たら 3 台とも 17.06.04 のまま。PC からの苦情もなく、夜中に再起動した様子もない。

ヒント：Image Update Status の Distribution と Activation の列。`dir flash:*.bin`。

### 234-5 ACC-SW1 の Activation が Failed になる

> 申告（作業の担当）：3 台で Image Update を実行した。ACC-SW2・ACC-SW3 は Activation Success になったが、ACC-SW1 だけ Activation Failed。もう一度やっても同じ。メモ：「先月、別の担当者が ACC-SW1 で 17.12.01 を試そうとして、途中でやめた」。

ヒント：Image Update Status の ACC-SW1 の See Details（機器で実行したコマンドの出力の FAILED の行）。ACC-SW1 の `show install summary`。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_バージョンアップ.xlsx」の「お題 234」シートにあります。
