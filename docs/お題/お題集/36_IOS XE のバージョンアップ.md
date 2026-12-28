# IOS XE のバージョンアップ

Catalyst 9300・9200L の IOS XE を、新しい版にあげる練習です。脆弱性の修正や保守の期限で、バージョンアップは毎年のようにやってきます。コマンドは数行ですが、事前の確認（空き・モード・BOOT 変数）、イメージが壊れていないかの確認、切り戻し（戻し方）を先に決めておくことが大事です。構築のお題 264、障害対応のお題 265（265-1〜265-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。調べた結果や手順は「バージョンアップ作業シート.xlsx」（書きこみ用。シートは 事前確認・手順・事後確認・切り戻し）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 264 IOS XE のバージョンアップ（Catalyst 9300・9200L） | 本社 3 階のアクセススイッチ 3 台を 17.06.04 から 17.12.01 にあげる。1 台は BUNDLE モードなので、INSTALL モードに切りかえながらあげる | Catalyst 9300（2 台のスタック・1 台）・9200L、IOS XE 17.6 → 17.12、install コマンド、TFTP、MD5 | ★★ | 2 時間 |
| 265 障害対応 バージョンアップのトラブル | お題 264 の土台に入れた 5 つの障害を直す | ACL と TFTP、フラッシュの空き、自動ロールバックのタイマー、BOOT 変数の順番、壊れたイメージ | ★★ | 2 時間 |

## バージョンアップの基本

### INSTALL モードと BUNDLE モード

Catalyst 9000 は、2 つの動かし方のどちらかで動いています。いまどちらかは `show version` のいちばん下の表（Mode の列）で分かります。

|  | INSTALL モード（おすすめ） | BUNDLE モード（昔のやり方） |
| --- | --- | --- |
| 起動のしかた | フラッシュに広げた .pkg ファイルと、その一覧の packages.conf から起動する | .bin ファイル（1 つの大きなファイル）から、そのまま起動する |
| show version の System image file | "flash:packages.conf" | "flash:cat9k\_iosxe.17.06.04.SPA.bin" など |
| BOOT 変数 | flash:packages.conf だけ | その .bin |
| 版のあげ方 | install add file … activate commit（1 回でまとめて） | 新しい .bin をコピーして、boot system を書きかえて reload |
| よいところ | メモリーを使う量が少ない・起動が速い。戻し方（install abort・自動ロールバック）がある | 手順が単純 |

Cisco は INSTALL モードをすすめています。BUNDLE モードのスイッチは、バージョンアップのときに INSTALL モードに切りかえるとよい機会です（お題 264 の ACC-SW2）。

### ファイルの名前と版の読み方

| もの | 例 | 説明 |
| --- | --- | --- |
| イメージ（.bin） | cat9k\_iosxe.17.12.01.SPA.bin | Catalyst 9300 用。9200 は cat9k\_lite\_iosxe.…（軽い版）で、まちがえると入らない |
| 広げたファイル（.pkg） | cat9k-rpbase.17.12.01.SPA.pkg など 11 個 | install add で .bin から広げる |
| 一覧（.conf） | packages.conf と cat9k\_iosxe.17.12.01.SPA.conf | どの .pkg で起動するかの一覧。packages.conf がいま使うもの |
| 版 | 17.12.01（17.12.1） | 17 が大きな版、12 が列車（リリースの系統）、01 が何回目の修正か。17.12 は長く保守される版（EM）の 1 つ |
| ROMMON（ブートローダー） | 17.12.1r | 電源を入れて最初に動く小さなプログラム。新しい版を入れると、必要なら自動であがる（戻らない） |

### install の状態（I・U・C）と自動ロールバック

`show install summary` で、入っているイメージと状態が分かります。

| 状態 | 意味 | どうなる |
| --- | --- | --- |
| I（Inactive） | install add で広げただけ。まだ使っていない | install activate で使いはじめる。install remove inactive で消せる |
| U（Activated & Uncommitted） | 使いはじめた（再起動して新しい版で動いている）が、まだ確定していない | install commit で確定する。確定しないままタイマーが切れると、元の版に戻って再起動する |
| C（Activated & Committed） | 確定した版 | 再起動してもこの版で起動する |

install activate（commit なし）を実行すると、自動ロールバックのタイマー（初期値 120 分）が動きます。新しい版で困ったことが起きて、スイッチに入れなくなっても、タイマーが切れれば元の版に戻る、という安全装置です。`install add file … activate commit` のように commit までまとめて実行すると、タイマーは動きません。

| やり方 | コマンド | 向いているとき |
| --- | --- | --- |
| 1 回でまとめて | install add file flash:… activate commit | ふつうのバージョンアップ。BUNDLE から INSTALL への切りかえはこれしか使えない |
| 3 段階 | install add file flash:… → install activate → （確認して）install commit | 新しい版で動作を確かめてから確定したいとき。commit を忘れると、タイマーが切れて元に戻る |

### よく使うコマンド

| コマンド | 何をする |
| --- | --- |
| show version | 版・モード・ROMMON・最後に再起動した理由（Last reload reason） |
| show install summary | 入っているイメージと状態（I・U・C）、自動ロールバックのタイマー |
| show boot | BOOT 変数（次に起動するファイル。前から順に探す） |
| dir flash: | フラッシュのファイルと空き（いちばん下の bytes free）。スタックの 2 台目は dir flash-2: |
| copy tftp://サーバー/ファイル flash: | TFTP サーバーからイメージをコピーする |
| verify /md5 flash:ファイル 値 | MD5 を計算して、Cisco のサイトの値と比べる（Verified なら同じ） |
| install add file flash:ファイル activate commit | 広げる・使いはじめる・確定する、をまとめて行う。途中で再起動する |
| install remove inactive | 使っていない古いファイル（古い版の .pkg や .bin）を消す |
| install abort | commit する前なら、元の版に戻す（再起動する） |
| boot system flash:ファイル | （設定）BOOT 変数に足す。足すだけで、前のものは消えない。消すのは no boot system |

> このラボの値：17.12.01 の MD5（9300 用 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91、9200L 用 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48）、ファイルの大きさの一部、日時、ビルド番号は、ラボ用の値です。本番では、Cisco のソフトウェアのダウンロードのページ（software.cisco.com）に載っている MD5（または SHA512）と比べます。コマンドと表示の形は、Cisco のリリースノート（Catalyst 9300 17.12.x の Upgrading in Install Mode）と技術資料に合わせてあります。

## お題 264 IOS XE のバージョンアップ（Catalyst 9300・9200L）

本社 3 階のアクセススイッチ 3 台を、IOS XE 17.06.04 から 17.12.01 にあげます。17.06 の保守が終わるので、会社の推奨版の 17.12.01 にそろえることになりました。テンプレートは「お題 264 IOS XE のバージョンアップ（Catalyst 9300・9200L）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| CORE-SW | Catalyst 9300（1 台）。VLAN の間のルーティング。今回はあげない（変更課題であげる） | VLAN 10 10.224.10.1・VLAN 99 10.224.99.1・VLAN 100 10.224.100.1 |
| ACC-SW1 | Catalyst 9300 の 2 台のスタック（1 号機・2 号機）。INSTALL モードの 17.06.04 | 管理（VLAN 99）10.224.99.11 |
| ACC-SW2 | Catalyst 9300（1 台）。BUNDLE モードの 17.06.04（前の担当者が .bin で起動するようにした） | 10.224.99.12 |
| ACC-SW3 | Catalyst 9200L（1 台）。INSTALL モードの 17.06.04 | 10.224.99.13 |
| TFTP-SRV | イメージ置き場（サーバー VLAN 100）。cat9k\_iosxe.17.12.01.SPA.bin と cat9k\_lite\_iosxe.17.12.01.SPA.bin を置いてある | 10.224.100.10 |
| PC1・PC2 | ACC-SW1 の PC（PC1 は 1 号機の Gi1/0/1、PC2 は 2 号機の Gi2/0/1） | 10.224.10.11・10.224.10.12 |
| PC3・PC4 | ACC-SW2・ACC-SW3 の PC | 10.224.10.13・10.224.10.14 |

VLAN は 10（USER）・99（MGMT）・100（SERVER）です。アクセススイッチのアップリンクは、CORE-SW へのトランク（VLAN 10・99）です。

### 要件

- 3 台とも 17.12.01 の INSTALL モードにする（ACC-SW2 は BUNDLE から INSTALL に切りかえる）
- イメージは TFTP-SRV から入れる。入れる前に MD5 を、Cisco のサイトの値（このラボでは上の値）と比べる
- 1 台ずつ作業する。スイッチの再起動のあいだ（1 台あたり 10 分ほど）、そのスイッチの PC は使えない。作業は夜間の 2 時間
- あげたあと、PC から TFTP-SRV（10.224.100.10）に ping が届くこと、管理の SSH（ユーザー netadmin）で入れること
- 終わったら、使っていない古いファイルを片づける
- パスワード（ラボ用の値）：enable secret は Minato#En4ble、netadmin は Minato#Adm1n

### 進める順番

1. **事前確認**：3 台それぞれで、版・モード・スタックの台数・BOOT 変数・フラッシュの空きを調べ、バージョンアップ作業シートの「事前確認」に書く。空きは、.bin の大きさの 2 倍より多いとよい（.bin と、広げた .pkg の分）

```
ACC-SW1：show version（いちばん下の表：台数・版・Mode）
         show switch
         show install summary
         show boot
         dir flash:（いちばん下の bytes free）
         dir flash-2:（2 号機）
```

2. **切りかえ前の確認**：PC1〜PC4 から ping 10.224.100.10。結果を残す
3. **イメージのコピー**：`copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:`。終わったら `dir flash:*.bin` で大きさを見る
4. **MD5 の確認**：`verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91`。Verified と出れば同じ
5. **バージョンアップ**：`install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit`。This operation may require a reload of the system. と聞かれたら y。スタックの 2 号機にも自動でコピーされ、2 台とも再起動する
6. **事後確認**：再起動が終わったら、show version（2 台とも 17.12.01・INSTALL）・show install summary（C）・PC からの ping・SSH
7. **片づけ**：`install remove inactive`。消すファイルの一覧を見て、使っているもの（File is in use）が残ることを確かめてから y
8. **ACC-SW2（BUNDLE → INSTALL）**：先に BOOT 変数を packages.conf だけにする（`no boot system`・`boot system flash:packages.conf`・`write memory`）。そのあと手順 3〜7 と同じ
9. **ACC-SW3（9200L）**：イメージは cat9k\_lite\_iosxe.17.12.01.SPA.bin（MD5 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48）。ほかは同じ
10. **手順書**：作業シートの「手順」と「切り戻し」に、当日の順番・判定基準（何が確かめられたら成功か）・切り戻しの方法と時刻を書く

### つまずきやすい点

- copy の Destination filename \[ … \]? は、そのまま Enter でよい（同じ名前で保存）。ここで別の文字を入れると、その名前で保存される
- 9300 のイメージ（cat9k\_iosxe）を 9200L に入れると、install add で is corrupt or is not a valid package と出て止まる。9200L は cat9k\_lite\_iosxe
- BUNDLE モードのスイッチで install add file …（activate commit なし）だけを実行すると、Booted in bundle mode と出て止まる。BUNDLE から INSTALL への切りかえは、1 回でまとめて行う形だけが使える
- boot system は「足す」コマンド。no boot system をせずに boot system flash:packages.conf を足すと、BOOT 変数が「古い .bin;packages.conf」になり、前にある古い .bin から起動してしまう（お題 265-4）
- install add … activate（commit なし）で終わると、2 時間後に元の版に戻る（お題 265-3）
- 一度 install add したイメージは、もう一度 install add できない（Super package already added）。install activate で使いはじめるか、install remove inactive で消してからやり直す
- MD5 を確かめずに入れると、壊れたイメージで止まったり（お題 265-5）、もっと悪いと起動しなくなったりする

### 考えてみよう

答えは「解答例」タブのお題 264 の最後にあります。

1. 2 台のスタックは、install add … activate commit で 2 台とも同時に再起動します。1 台ずつ再起動して止まる時間を短くする方法（ISSU）は、Catalyst 9300 のスタックでは使えません。止まる時間を利用者にどう知らせますか。
2. install add … activate commit のあとで「新しい版に問題があった」と分かったら、どうやって 17.06.04 に戻しますか。そのために、片づけ（install remove inactive）の前に何をしておくとよいですか。
3. 事前確認で、フラッシュの空きが足りなかったらどうしますか。消してよいファイルと、消してはいけないファイルは、どう見分けますか。
4. ROMMON（17.6.1r → 17.12.1r）は、版を戻しても戻りません。困ることはありますか。

### 変更課題

次の保守の窓で、CORE-SW も 17.12.01 にあげることになりました。CORE-SW は 1 台しかなく、止まると 3 階全体が止まります。今回は 3 段階で行い、新しい版で動作を確かめてから確定します。自動ロールバックのタイマーは 30 分にします。

- 手順：イメージのコピーと MD5 の確認 → `install add file flash:cat9k_iosxe.17.12.01.SPA.bin` → `install activate auto-abort-timer 30` → 再起動のあと、PC1 から ping 10.224.100.10 → `install commit`
- 確かめ方：activate のあとの show install summary で U と Auto abort timer: active … 00:2x:xx、commit のあとで C と Auto abort timer: inactive
- ヒント：確認でおかしければ、commit せずに `install abort` で戻せる

### 確かめる項目

確かめる項目は「試験項目一覧\_バージョンアップ.xlsx」の「お題 264」シートにあります。

## お題 265 障害対応 バージョンアップのトラブル

お題 264 のバージョンアップで起きた障害です。テンプレートは「お題 265-N …（障害あり）」です。申告だけを手がかりに、原因を見つけて直してください。障害対応の進め方と報告書のひな形は はじめに タブにあります。

バージョンアップの障害では、show version（いま何で起動しているか、最後に再起動した理由）・show install summary（I・U・C）・show boot（次に何で起動するか）・dir flash:（何が、どれだけあるか）の 4 つが大きな手がかりになります。

### 265-1 イメージのコピーが Timed out で止まる

> 申告（情報システム部）：週末のバージョンアップに向けて、ACC-SW1 に 17.12.01 のイメージを入れておこうとしたら、copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash: が Timed out で止まる。ACC-SW1 から TFTP-SRV への ping は通る。作業記録：先週、セキュリティの監査を受けて、CORE-SW のサーバー VLAN（VLAN 100）の手前にフィルターを入れた（サーバーへの管理の通信だけ通す）。

ヒント：TFTP は UDP の 69 番を使います（ファイルを送るときは、別の番号に変わります）。CORE-SW で show ip interface Vlan100（Outgoing access list）と show access-lists。

### 265-2 ACC-SW3（9200L）にイメージが入らない

> 申告（情報システム部）：ACC-SW3（Catalyst 9200L）に 17.12.01 のイメージ（cat9k\_lite\_iosxe.17.12.01.SPA.bin）を入れようとしたら、copy の途中で No space left on device と出て止まった。ACC-SW1・ACC-SW2 では同じ手順で入った。作業記録：このスイッチは 2 年前に 17.3 から 17.6 にあげたきり、フラッシュの片づけはしていない。

ヒント：9200L のフラッシュは 9300 より小さい（約 2 GB）。dir flash: で、版ごとのファイルを数えます。いま使っている版（show version）のファイルは消してはいけません。

### 265-3 あげたはずの版が、朝には戻っていた

> 申告（監視の担当）：昨夜 22 時、ACC-SW1 を 17.12.01 にあげた。作業した山田さんは install add file flash:cat9k\_iosxe.17.12.01.SPA.bin activate を実行し、再起動のあと show version で 17.12.01 になったのを確かめて帰った。けさ、監視の担当から「ACC-SW1 が深夜に再起動して、版が 17.06.04 に戻っている」と連絡があった。

ヒント：show version の Last reload reason。show install summary（17.12.01 の状態は？）。show logging | include INSTALL。

### 265-4 再起動したのに版があがらない

> 申告（情報システム部）：ACC-SW2（BUNDLE モード）を、前の担当者のやり方であげようとした。17.12.01 の .bin を flash: にコピーし（MD5 も確認ずみ）、boot system flash:cat9k\_iosxe.17.12.01.SPA.bin を設定して write memory し、reload した。ところが show version は 17.06.04 のまま。

ヒント：show version の System image file（どのファイルで起動した？）。show boot の BOOT variable（並び順）。ROMMON は BOOT 変数の前から順に探して、最初に起動できたもので起動します。

### 265-5 install add で「is corrupt」と出て止まる

> 申告（情報システム部）：ACC-SW1 で install add file flash:cat9k\_iosxe.17.12.01.SPA.bin activate commit を実行したら、is corrupt or is not a valid package と出て止まった。イメージは 3 時間前に TFTP-SRV から copy で入れた（エラーは出なかった）。Cisco のサイトに載っている MD5 は 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91。作業記録：TFTP-SRV のイメージは、ダウンロードが途中で一度切れたのを、そのまま使った。情報システム部が、正しいイメージを入れた USB メモリを ACC-SW1 の 1 号機に差してくれた。

ヒント：dir flash:\*.bin の大きさを、Cisco のサイトの大きさ（601216545 バイト）と比べる。verify /md5。USB メモリは usbflash0:。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_バージョンアップ.xlsx」の「お題 265」シートにあります。
