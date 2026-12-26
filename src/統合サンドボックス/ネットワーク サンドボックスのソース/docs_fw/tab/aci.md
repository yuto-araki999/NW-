# ACI のファームウェア更新

Cisco ACI（データセンターの SDN）のファームウェアを、APIC の画面からあげる練習です。APIC（コントローラー）を先に、スイッチ（スパイン・リーフ）をあとにあげます。スイッチは「同時に止まってもよいもの」ごとの更新グループに分け、1 グループずつ再起動します。業務を止めないグループの分け方と、事前の確認（Fault・バックアップ・イメージの MD5）が大事です。構築のお題 225、障害対応のお題 226（226-1〜226-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。手順・判定基準・切り戻しは「バージョンアップ作業シート.xlsx」（書きこみ用）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 225 ACI のファームウェアを更新する（APIC とスイッチ・更新グループ） | データセンター 3 号の ACI を、APIC 6.0(3e)・スイッチ 16.0(3e) から 6.0(9e)・16.0(9e) にあげる。USER-PC から Web への通信は止めない | APIC、スパイン 2 台・リーフ 4 台、vPC、L3Out、Admin › Firmware、更新グループ、GIR | ★★★ | 3 時間 |
| 226 障害対応 ACI のファームウェア更新のトラブル | お題 225 の途中で起きた 5 つの障害を直す | 壊れたイメージ、GIR、APIC とスイッチの版の順番、更新グループの分け方、バックアップ | ★★★ | 2 時間 |

## ACI のファームウェア更新の基本

ACI は、APIC（コントローラー）と、APIC が管理するスイッチ（スパイン・リーフ）でできています。ファームウェアの更新も APIC の画面（Admin › Firmware）から行います。スイッチに 1 台ずつ入ってコマンドを打つことはしません。

### 順番：APIC が先、スイッチがあと

| 順番 | やること | 画面 | 止まるもの |
| --- | --- | --- | --- |
| 1 | 事前確認：障害（Fault）を見る・設定のバックアップを取る | System › Faults、Admin › Import/Export | なし |
| 2 | イメージを APIC に入れる（APIC 用の .iso とスイッチ用の .bin の 2 つ）。MD5 を Cisco のページの値と比べる | Admin › Firmware › Images › Add Firmware to APIC | なし |
| 3 | APIC を更新する | Admin › Firmware › Controllers › Setup Update | APIC の画面だけ（30〜60 分ほどつながらない）。データの通信は止まらない |
| 4 | スイッチの更新グループを作り、イメージを配る（Begin Download） | Admin › Firmware › Switches › Setup Update | なし（再起動はしない） |
| 5 | グループごとにインストールする（Begin Install） | 更新グループの画面 | そのグループのスイッチ（再起動する） |

スイッチは APIC より新しい版にできません。APIC を先にあげます（お題 226-3）。

### 更新グループ（Upgrade Group）

Begin Install を押すと、同じグループのスイッチは同時に再起動します。だから「同時に止まってもよいもの」だけを同じグループにします。ふつうは 2 つ（奇数のノード ID と偶数のノード ID。ODD と EVEN）に分けます。

| 同じグループにしてはいけない組み合わせ | 理由 |
| --- | --- |
| スパインの全部 | リーフ同士がつながらなくなる。BGP の経路リフレクター（RR）も全部止まる |
| vPC のペアの 2 台 | サーバーがどちらのリーフにもつながらなくなる（同じグループに入れても APIC は 1 台ずつにするが、待つ時間が長くなる） |
| APIC がつながっているリーフの全部 | APIC がファブリックと話せなくなる |
| L3Out のボーダー リーフの全部 | 外（このお題では CORE-RT）との経路が全部なくなる（お題 226-4） |

APIC の Validation（事前の検証）は、イメージや APIC の版のまちがいは止めてくれますが、グループの分け方が業務を止めるかどうかは見てくれません。グループに入れるノードは、人が決めます。

### Begin Download と Begin Install

| ボタン | 何が起きる | 状態の変わり方 |
| --- | --- | --- |
| Begin Download（グループを作ったとき） | APIC からスイッチへイメージを送る。再起動はしない | Downloading → Ready to Install |
| Begin Install（グループの画面） | スイッチにインストールして再起動する | Queued → Upgrading → Rebooting → Completed |

Begin Download は昼のうちにすませておけるので、夜の作業の時間が短くなります（ACI 5.1 からのやり方）。

### Graceful Upgrade と Maintenance (GIR)

Graceful Upgrade にチェックを入れると、スイッチを先にファブリックから外して（通信をほかのスイッチに逃がして）から更新します。同じポッドのスパインを全部 Graceful にはできません。

Fabric › Inventory のノードの画面の Maintenance (GIR) ボタンは、調べもののためにスイッチをファブリックから外すものです。GIR のままのスイッチは更新できません。終わったら Commission で戻します（お題 226-2）。

### よく見る画面とコマンド

| 見るもの | どこで | 分かること |
| --- | --- | --- |
| Admin › Firmware › Dashboard | APIC | 全部のノードの版、更新の記録（Upgrade History） |
| Admin › Firmware › Images | APIC | 入れたイメージ、Download Status（Downloaded・Failed）、MD5 |
| Admin › Firmware › Switches › （グループ名） | APIC | ノードごとの状態（Ready to Install・Upgrading・Rebooting・Completed）と進み具合 |
| System › Faults | APIC | 更新の前に直しておく障害 |
| show version | スイッチ（コンソール） | NXOS: version n9000-16.0(9e) のように、いま動いている版 |
| show vpc | リーフ | vPC のピアがそろっているか |
| show ip ospf neighbor | CORE-RT | L3Out の 2 台（LEAF103・LEAF104）と OSPF がつながっているか |

## お題 225 ACI のファームウェアを更新する（APIC とスイッチ・更新グループ）

データセンター 3 号（MINATO-DC3）の ACI ファブリックを、APIC 6.0(3e)・スイッチ 16.0(3e) から、APIC 6.0(9e)・スイッチ 16.0(9e) にあげます。業務（USER-PC から WEB1・WEB2 の Web）は止めてはいけません。テンプレートは「お題 225 ACI のファームウェアを更新する（APIC とスイッチ・更新グループ）」です。

### 構成

| 機器 | 役割 | つながり |
| --- | --- | --- |
| APIC1 | コントローラー | LEAF101 e1/24・LEAF102 e1/24 |
| SPINE201・SPINE202 | スパイン（2 台とも BGP の経路リフレクター） | 4 台のリーフ（e1/49・e1/50） |
| LEAF101・LEAF102 | vPC のペア（LEAF101-102）。サーバー側 | SRV-SW（Po1、LACP）へ e1/1 |
| LEAF103・LEAF104 | ボーダー リーフ（L3Out L3OUT-CORE、OSPF エリア 0） | CORE-RT へ e1/10（10.20.255.0/30・10.20.255.4/30） |
| SRV-SW | サーバーのスイッチ（Catalyst） | WEB1 10.20.110.11・WEB2 10.20.110.12（VLAN 110） |
| CORE-RT | 利用者側のルーター | USER-PC 10.30.10.21（10.30.10.0/24） |

テナント MINATO-WEB：VRF PROD、BD WEB-BD（10.20.110.1/24、外に広告）、EPG SHOP/WEB（vPC のパス、vlan-110）、コントラクト WEB-SVC（http・https・icmp）、外部 EPG USERS（0.0.0.0/0）。

作業用のパソコン（APIC の画面を開いているパソコン）の Downloads に、Cisco のページから落としたイメージが置いてあります。

| ファイル | 大きさ | Cisco のページの MD5 |
| --- | --- | --- |
| aci-apic-dk9.6.0.9e.iso（APIC 用） | 7.28 GB | 4f1c9a2e7b3d5a60c8e1f2a9b7d4c613 |
| aci-n9000-dk9.16.0.9e.bin（スイッチ用） | 2.25 GB | 9a7e2c41d0b6f35e8c1a4d27b9e0f5c8 |

（大きさと MD5 はラボ用の値です）

### やること

1. **事前確認**：System › Faults に critical・major の障害がないか。USER-PC から `curl http://10.20.110.11` が通るか。スイッチの `show version` で 16.0(3e)
2. **バックアップ**：Admin › Import/Export › Export Policies › Configuration で、名前 BEFORE-UPGRADE・JSON・Snapshot で Submit
3. **イメージ**：Admin › Firmware › Images › Add Firmware to APIC（Local）で 2 つとも取り込む。Downloaded になったら、MD5 Checksum が上の表と同じかを確かめる
4. **APIC**：Controllers › Setup Update → イメージを選ぶ → Validation（✖ がないこと）→ Confirmation → Begin Install。終わるまで画面は使えない。Controllers で Completed・6.0(9e)
5. **更新グループ**：Switches › Setup Update で 2 つ作る。ODD＝101・103・201、EVEN＝102・104・202。それぞれ Version Selection でスイッチのイメージ、Validation、Confirmation で Begin Download。両方 Ready to Install になるまで待つ
6. **1 つ目**：ODD の画面で Begin Install。再起動のあいだに USER-PC から `curl http://10.20.110.11`・`curl http://10.20.110.12`、CORE-RT で `show ip ospf neighbor`（LEAF104 だけになる）
7. **2 つ目**：ODD が Completed になってから、EVEN の画面で Begin Install。同じように確かめる
8. **事後確認**：Dashboard で全部のノードが新しい版。6 台の `show version` で n9000-16.0(9e)。USER-PC から Web。障害がないこと
9. **作業シート**：手順・判定基準・切り戻し（どこまで進んだら戻せないか）を書く

### つまずきやすい点

- APIC より先にスイッチのグループを作ろうとすると、Validation の「APIC との組み合わせ」が ✖ になる（お題 226-3）
- Downloads のイメージが途中までしか落ちていないと、取り込みが Failed になる。大きさと MD5 を Cisco のページの値と比べる（お題 226-1）
- 6 台を 1 つのグループにしても APIC は止めない。押すと、スパインもボーダー リーフも同時に再起動して、業務が止まる
- ODD の再起動が終わる前に EVEN を押さない。EVEN を押すのは、ODD が Completed になって、USER-PC から Web が見えるのを確かめてから
- APIC の更新中は APIC の画面が使えない（実機では 30〜60 分）。データの通信は止まらないので、慌てない

### 考えてみよう

答えは「解答例」タブのお題 225 の最後にあります。

1. このラボの APIC は 1 台ですが、実機では 3 台（クラスター）がふつうです。3 台の APIC は、どんな順番で更新されますか。そのあいだ、画面はどうなりますか。
2. ODD の再起動のあいだ、WEB1 への通信は、どのリーフとスパインを通っていますか。
3. 6.0(3e) から 6.0(9e) は 1 回であがりました。もっと古い版（たとえば 4.2）から 6.0 にあげるときは、何を調べますか。
4. スイッチの更新が途中で失敗したとき、Run Mode の「Pause upon Upgrade Failure」と「Do not pause」では何が変わりますか。

### 変更課題

来年、データセンター 3 号にリーフを 2 台（LEAF105・LEAF106、vPC のペア）足すことになりました。いまの ODD・EVEN のグループに、どちらをどちらに入れますか。足したリーフが 16.0(9e) より古い版で届いたときは、どうしますか。

- 考え方：vPC のペアは別のグループ。ODD に 105、EVEN に 106
- ヒント：ACI 5.2(1) からは、新しく登録したスイッチの版を、登録のときに APIC の決めた版に自動で合わせる機能があります（このサンドボックスにはありません。設定の場所は版で違うので、実機のマニュアルで確かめてください）。版がちがうまま動かしても、ファブリックはつながります（APIC どうしは同じ版でないといけませんが、スイッチは版がちがってもよい）

### 確かめる項目

確かめる項目は「試験項目一覧\_バージョンアップ.xlsx」の「お題 225」シートにあります。

## お題 226 障害対応 ACI のファームウェア更新のトラブル

お題 225 の途中で起きた障害です。テンプレートは「お題 226-N …（障害あり）」です。

ACI の更新の障害では、Admin › Firmware の画面（Images の Download Status、Validation の ✖・⚠ の中身、グループのノードの状態）が大きな手がかりになります。

### 226-1 スイッチのイメージの取り込みが Failed になる

> 申告（作業の担当）：APIC の更新は終わった。スイッチのイメージ（aci-n9000-dk9.16.0.9e.bin）を作業用のパソコンのダウンロードから取り込んだら、Download Status が Failed になる。何度やっても同じ。メモ：「ダウンロードは途中で一度切れたが、ファイルはできていた」。

ヒント：Add Firmware to APIC の画面に、パソコンのファイルの大きさが出ます。Cisco のページの大きさ（2.25 GB）と比べます。同じ名前のファイルが、ほかの場所にもないか見ます。

### 226-2 EVEN の更新グループが Validation で止まる

> 申告（作業の担当）：ODD（101・103・201）は作れた。EVEN（102・104・202）を作ろうとすると Validation に ✖ が出て進めない。前の週のメモ：「LEAF102 の調べもののため、ファブリックから外した」。

ヒント：Fabric › Inventory › Pod 1 › leaf102 (Node-102) の Maintenance。LEAF101 の `show vpc`。

### 226-3 どの更新グループも Validation で止まる

> 申告（作業の担当）：イメージは 2 つとも取り込めた（Downloaded）。スイッチから先に上げようと、ODD を作ろうとしたら Validation に ✖ が出る。EVEN でも同じ。

ヒント：Validation の「APIC との組み合わせ」。Controllers の Current Version。

### 226-4 EVEN を入れる前に、グループの分け方を確かめる

> 申告（作業の担当）：前任者が ODD（101・201）を先に済ませた。残りの 102・103・104・202 を EVEN にまとめて、Begin Download まで終わっている（Ready to Install）。今夜 Begin Install してよいか見てほしい。業務は止められない。

ヒント：Tenants › MINATO-WEB › Networking › L3Outs › L3OUT-CORE のノード。CORE-RT の `show ip ospf neighbor`。Validation に ✖ が出ないからといって、業務が止まらないとは限りません。

### 226-5 APIC の更新の Validation に ⚠ が 2 つ出る

> 申告（作業の担当）：イメージは取り込めた。Controllers の Setup Update で Validation に ⚠ が 2 つ出る。⚠ なので、そのまま Begin Install してよいか？ 前の日のメモ：「ラックの作業で LEAF104 のあたりのケーブルを触った」。

ヒント：⚠ の中身を 1 つずつ読みます。System › Faults。CORE-RT の `show ip ospf neighbor`。LEAF104 の `show lldp neighbors`。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_バージョンアップ.xlsx」の「お題 226」シートにあります。
