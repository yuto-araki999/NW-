## お題 225 ACI のファームウェアを更新する（APIC とスイッチ・更新グループ）

出力はシミュレーターのものです（日時・MD5・ファイルの大きさはラボ用の値）。APIC の画面の操作は、メニューの場所 › ボタンの名前で書いています。

### 1. 事前確認

- System › Faults：critical・major の障害はない
- Admin › Firmware › Dashboard：APIC1 は apic-6.0(3e)、6 台のスイッチは n9000-16.0(3e)・Active
- USER-PC から Web が見える

```
C:\>curl http://10.20.110.11
<!DOCTYPE html>
<html><head><title>WEB1</title></head>
<body><h1>WEB1</h1><p>Cisco Packet Tracer 風の Web サーバーです。</p></body></html>
leaf101# show version
（略）
Software
  BIOS: version 05.47
  NXOS: version n9000-16.0(3e)
  BIOS compile time:  04/05/2022
  NXOS image file is: bootflash:///aci-n9000-dk9.16.0.3e.bin
（略）
CORE-RT#show ip ospf neighbor

Neighbor ID     Pri   State           Dead Time   Address         Interface
10.20.254.103     1   FULL/BDR        00:00:37    10.20.255.1     GigabitEthernet0/0
10.20.254.104     1   FULL/BDR        00:00:38    10.20.255.5     GigabitEthernet0/1
```

### 2. バックアップ

Admin › Import/Export › Export Policies › Configuration で、Name に BEFORE-UPGRADE、Format JSON、Snapshot にチェックで Submit。一覧に Success と ce2\_BEFORE-UPGRADE-（日時）.tar.gz が出る。

### 3. イメージの取り込みと MD5

Admin › Firmware › Images › Add Firmware to APIC で Local を選び、C:\Users\admin\Downloads\aci-apic-dk9.6.0.9e.iso を選んで Submit。もう一度 Add Firmware to APIC で aci-n9000-dk9.16.0.9e.bin も入れる。しばらくすると両方とも Downloaded になる。

| Name | Type | Version | Size | MD5 Checksum | Download Status |
| --- | --- | --- | --- | --- | --- |
| aci-apic-dk9.6.0.9e | controller | 6.0(9e) | 7.28 GB | 4f1c9a2e7b3d5a60c8e1f2a9b7d4c613 | Downloaded |
| aci-n9000-dk9.16.0.9e | switch | 16.0(9e) | 2.25 GB | 9a7e2c41d0b6f35e8c1a4d27b9e0f5c8 | Downloaded |

MD5 が Cisco のページの値と同じなので、壊れていない。

### 4. APIC の更新

Admin › Firmware › Controllers › Setup Update。

1. Version Selection：Update Type は Regular Upgrade。Select Firmware で aci-apic-dk9.6.0.9e を選んで Next
2. Validation：5 つとも ✔（イメージ・アップグレードの経路・APIC クラスターの状態・障害・設定のバックアップ）。Next
3. Confirmation：APIC1 6.0(3e) → 6.0(9e)。Begin Install

画面が「APIC を更新しています」に変わり、再起動のあいだは使えない（実機では 30〜60 分。APIC が 3 台なら 1 台ずつ順に）。このあいだも USER-PC から Web は見える（APIC は通信の通り道ではない）。終わると Controllers の Upgrade Status が Completed、Current Version が 6.0(9e)。

### 5. 更新グループを作る

Admin › Firmware › Switches › Setup Update を 2 回。

| グループ | Nodes | 考え方 |
| --- | --- | --- |
| ODD | 101・103・201 | vPC のペア（101・102）、ボーダー リーフ（103・104）、スパイン（201・202）、APIC がつながるリーフ（101・102）を、それぞれ片方ずつ |
| EVEN | 102・104・202 | 残りの片方 |

1. Upgrade Group：Upgrade Group Name に ODD、Nodes で 101・103・201 にチェック。Next
2. Version Selection：aci-n9000-dk9.16.0.9e。Graceful Upgrade は使わない、Run Mode は Do not pause のまま。Next
3. Validation：イメージ ✔、APIC との組み合わせ ✔（APIC 6.0(9e) でスイッチ 16.0(9e) を使えます）。Next
4. Confirmation：Begin Download

EVEN も同じ。少しすると、両方とも Overall Status が Ready to Install になる（イメージがスイッチに届いた。まだ再起動していない）。

### 6. ODD のインストール

Switches › ODD の画面で Begin Install。3 台が Upgrading → Rebooting になる。再起動のあいだに確かめる。

```
C:\>curl http://10.20.110.11
<!DOCTYPE html>
<html><head><title>WEB1</title></head>
（略）
CORE-RT#show ip ospf neighbor

Neighbor ID     Pri   State           Dead Time   Address         Interface
10.20.254.104     1   FULL/BDR        00:00:37    10.20.255.5     GigabitEthernet0/1
```

LEAF103 が再起動中なので、CORE-RT の OSPF は LEAF104 だけ。Web は LEAF104 → SPINE202 → LEAF102 → SRV-SW（Po1 の Gi2/0/1）→ WEB1 の道で届いている。ODD の 3 台が Completed になったら次へ。

### 7. EVEN のインストール

Switches › EVEN の画面で Begin Install。同じように、再起動のあいだも USER-PC から Web が見えること、CORE-RT の OSPF が LEAF103 だけになることを確かめる。

### 8. 事後確認

Admin › Firmware › Dashboard で、APIC1 が apic-6.0(9e)、6 台が n9000-16.0(9e)・Active。Upgrade History に、APIC の更新・ODD と EVEN のノードごとの更新が残る。

```
leaf104# show version
（略）
Software
  BIOS: version 05.47
  NXOS: version n9000-16.0(9e)
  BIOS compile time:  04/05/2022
  NXOS image file is: bootflash:///aci-n9000-dk9.16.0.9e.bin
（略）
Kernel uptime is 0 minutes
```

Kernel uptime が 0 minutes なのは、いま再起動したから。LEAF101〜104・SPINE201・202 の 6 台とも 16.0(9e)。CORE-RT の OSPF は 2 つとも FULL に戻り、USER-PC から WEB1・WEB2 の Web が見える。

### だめな例：6 台を 1 つのグループにする

ALL（101〜104・201・202）で Begin Install すると、Validation は止めない（ℹ「vPC のペア（101・102）が同じグループにあります。APIC は 1 台ずつ更新します」が出るだけ）が、スパイン 2 台とボーダー リーフ 2 台が同時に再起動して、業務が止まる。

```
C:\>curl http://10.20.110.11
curl: (28) Failed to connect to 10.20.110.11 port 80 after 21046 ms: Timed out
```

### 考えてみよう（答え）

1. 3 台の APIC は、同時には再起動せず 1 台ずつ順に更新されます（クラスターを壊さないため）。ログインしている APIC が再起動すると画面が切れるので、終わってからログインし直します。全部の APIC が Fully Fit に戻ってからスイッチに進みます。どの APIC から順に進むかの細かいところは版で違うので、実機のマニュアルで確かめてください（要確認）。
2. LEAF103・LEAF101・SPINE201 が止まっているので、CORE-RT → LEAF104 → SPINE202 → LEAF102 → SRV-SW → WEB1 です。vPC のペアとボーダー リーフを片方ずつに分けたので、どちらのグループのときも道が 1 本残ります。
3. Cisco の APIC Upgrade/Downgrade Support Matrix で、今の版から目当ての版まで 1 回であがれるか（途中の版を経由するか）を調べます。APIC のサーバー（CIMC）の版が、新しい版に合っているかも確かめます。
4. Pause upon Upgrade Failure は、1 台でも失敗したらグループの残りを止めます（原因を見てから進められる）。Do not pause は、失敗した台を残して次のスイッチを進めます。業務を止めたくないときは、どこで止まったかが分かりやすい Pause を選ぶことが多いです。

## お題 226 障害対応 ACI のファームウェア更新のトラブル

### 226-1 スイッチのイメージの取り込みが Failed になる

**原因**：Downloads の aci-n9000-dk9.16.0.9e.bin は、ダウンロードが途中で切れたもの（1.22 GB。Cisco のページでは 2.25 GB）。APIC はイメージの検証に失敗して Failed にする。

**確かめ方**：Images の Download Status の下に「イメージの検証に失敗しました…受け取った大きさ 1.22 GB」。Add Firmware to APIC の一覧で、C:\Users\admin\Downloads\aci-n9000-dk9.16.0.9e.bin は 1.22 GB、D:\ACI\images\aci-n9000-dk9.16.0.9e.bin は 2.25 GB。

**直し方**：Failed のイメージを × で消し（そのままでも上書きされる）、Add Firmware to APIC で D:\ACI\images\aci-n9000-dk9.16.0.9e.bin を選んで Submit。Downloaded になり、MD5 が 9a7e2c41d0b6f35e8c1a4d27b9e0f5c8（Cisco のページと同じ）。壊れたファイルは消しておく（まちがえて使わないように）。

**再発防止**：落としたら、パソコンでも大きさと MD5 を Cisco のページと比べてから使う。

### 226-2 EVEN の更新グループが Validation で止まる

**原因**：LEAF102 が先週の調べもののあと、Maintenance (GIR) のまま。GIR のスイッチは更新できない。LEAF102 はファブリックから外れていて、vPC のピアもそろっていない（業務は LEAF101 だけで動いている）。

**確かめ方**：Validation の ✖「メンテナンス モード（GIR）のノードがあります：102」。Fabric › Inventory › Pod 1 › leaf102 (Node-102) の Maintenance Mode が Maintenance (GIR)。

**直し方**：leaf102 の画面で Commission。Maintenance Mode が Normal になり、LEAF101 の show vpc で peer adjacency formed ok。そのあと EVEN を作り直すと Validation に ✖ が出ない。

**再発防止**：GIR にしたら、戻すことを作業の記録に残す。更新の事前確認に「GIR のノードがないこと」を入れる。

### 226-3 どの更新グループも Validation で止まる

**原因**：APIC がまだ 6.0(3e)。スイッチは APIC より新しい版にできない。

**確かめ方**：Validation の ✖「APIC との組み合わせ」。Controllers の Current Version が 6.0(3e)。

**直し方**：先に Controllers › Setup Update で APIC を 6.0(9e) にする。Completed になってから、ODD・EVEN を作る。

**再発防止**：順番は APIC → スイッチ。手順書の最初に書いておく。

### 226-4 EVEN を入れる前に、グループの分け方を確かめる

**原因**：EVEN に、L3Out L3OUT-CORE のボーダー リーフ 103・104 が両方入っている。このまま Begin Install すると、CORE-RT との OSPF が 2 本とも切れて、USER-PC から Web が見えなくなる（Validation は ✖ を出さない）。

**確かめ方**：Switches › EVEN の Nodes が 102・103・104・202。L3OUT-CORE のノードが 103・104。CORE-RT の show ip ospf neighbor に 2 台とも出ている（どちらも止めてはいけない）。

**直し方**：EVEN を Delete し、2 つに分けて作り直す。たとえば EVEN-A＝102・103、EVEN-B＝104・202（102 と 104、103 と 104、201 と 202 が同時に止まらない）。EVEN-A を Begin Install して Completed になってから EVEN-B。どちらのときも USER-PC から Web が見える。

**再発防止**：グループを作るときは、vPC のペア・スパイン・APIC がつながるリーフ・ボーダー リーフの表を作って、片方ずつになっているかを確かめる。

### 226-5 APIC の更新の Validation に ⚠ が 2 つ出る

**原因**：1 つ目の ⚠ は障害（Fault）。LEAF104 のファブリックのケーブル（e1/49・e1/50）が 2 本とも抜けていて、LEAF104 がファブリックにいない（ラックの作業のとき）。CORE-RT とは LEAF103 だけでつながっている（片肺）。2 つ目の ⚠ は、24 時間以内のバックアップがないこと。

**確かめ方**：⚠ の中身「critical・major のフォルトが 1 件あります…leaf104（104）がファブリックにいません」と「24 時間以内の設定のバックアップ（Configuration Export）がありません」。CORE-RT の show ip ospf neighbor が 10.20.254.103 だけ。LEAF104 の show lldp neighbors に何も出ない。

**直し方**：LEAF104 の e1/49・e1/50 のケーブルを挿し直す（構成図のケーブルをクリック）。LEAF104 が Active に戻り、CORE-RT の OSPF が 2 つとも FULL。Import/Export でバックアップを取る。Validation の ⚠ が消えてから Begin Install。

**再発防止**：⚠ は「進めてもよい」ではなく「確かめてから進める」。片肺のまま更新に入ると、ODD（103 を含む）の再起動のときに L3Out が 2 台とも使えなくなり、業務が止まる。

## お題 227 Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update）

出力はシミュレーターのものです（日時・MD5 の一部はラボ用の値）。Catalyst Center の操作は、メニューの場所 › ボタンの名前で書いています。

### 1. 事前確認

```
ACC-SW1#show version | include Cisco IOS XE Software|System image|INSTALL
Cisco IOS XE Software, Version 17.06.04
System image file is "flash:packages.conf"
*    1 41    C9300-24T          17.06.04          CAT9K_IOSXE           INSTALL
     2 41    C9300-24T          17.06.04          CAT9K_IOSXE           INSTALL
```

ACC-SW2・ACC-SW3（C9200L-24T-4G・CAT9K\_LITE\_IOSXE）も 17.06.04・INSTALL。PC1〜PC4 から ping 10.227.10.1 が届く。Provision › Inventory で 4 台とも Reachable・Managed、Version 17.06.04。

### 2. イメージの取り込み

Design › Image Repository › Import Image で Select from computer を選び、C:\Users\admin\Downloads\cat9k\_iosxe.17.12.01.SPA.bin を選んで Import。もう一度 Import Image で cat9k\_lite\_iosxe.17.12.01.SPA.bin も。少しすると Imported Images に 2 つ並ぶ。

| Image Name | Version | Size | MD5 Checksum | Status |
| --- | --- | --- | --- | --- |
| cat9k\_iosxe.17.12.01.SPA.bin | 17.12.01 | 573 MB | 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91 | Imported |
| cat9k\_lite\_iosxe.17.12.01.SPA.bin | 17.12.01 | 461 MB | 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48 | Imported |

MD5 が Cisco のページの値と同じ。

### 3. Assign と golden

Imported Images で、cat9k\_iosxe… の右の選択を Cisco Catalyst 9300 Series Switches にして Assign。cat9k\_lite\_iosxe… は Cisco Catalyst 9200 Series Switches にして Assign。それぞれのシリーズの表の Golden Image の ☆ を押すと ★ になる。いちばん上の表の Images Marked Golden が、2 つのシリーズとも 17.12.01。

（9200 用を 9300 に割り当てようとすると「（シミュレーター）cat9k\_lite\_iosxe.17.12.01.SPA.bin は Cisco Catalyst 9300 Series Switches のイメージではありません」と断られる）

### 4. 準備の確認

Provision › Inventory で Focus を Software Images にする。4 台とも Software Image が Outdated、Readiness が ✔。ACC-SW1 の Outdated を押すと、10 項目が出る。

| 項目 | 結果 |
| --- | --- |
| File transfer check | ✔ Catalyst Center から機器にイメージを送れます |
| NTP clock check | ✔ |
| Flash check | ✔ どの台にも空きが十分あります（Switch 1：9.03 GB、Switch 2：9.03 GB） |
| Config register check | ✔ Configuration register is 0x102 |
| Crypto RSA check | ✔ RSA の鍵があります（ACC-SW1.minato.local） |
| Crypto TLS check | ✔ |
| IP Domain name check | ✔ ip domain name minato.local |
| Startup config check | ✔ startup-config があります |
| Service Entitlement check | ✔ |
| Image Compatibility Check | ✔ cat9k\_iosxe.17.12.01.SPA.bin は Cisco Catalyst 9300 Series Switches に使えます |

### 5. Image Update

ACC-SW1・ACC-SW2・ACC-SW3 にチェックを入れて Actions › Software Images › Image Update。

1. Task Name：Image Update 4F アクセス（名前は自由）。3 台の golden が出ることを確かめて Next
2. Software Distribution Checks：3 台とも ✔。Next
3. Software Activation Checks：Skip Activation のチェックは入れない。Next
4. Device Activation Order：Sequential。Next
5. Schedule Task and Clean Up：Distribution は Now、Activation は After Distribution。Next
6. Summary：Skip Activation No・Sequential を確かめて Submit

### 6. 見守る

Image Update Status に移る。3 台が Distribution in Progress → Distribution Success。そのあと 1 台目（ACC-SW1）が Activation in Progress（再起動中）。そのあいだも PC3・PC4 から ping 10.227.10.1 は届く。ACC-SW1 が Activation Success になると ACC-SW2、ACC-SW3 と進み、タスクが Success になる。

ACC-SW2 の See Details（抜粋）：

```
2026-12-24 22:42:32 Distribution Success：cat9k_iosxe.17.12.01.SPA.bin を flash: に置きました（MD5 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91 を確かめました）
ACC-SW2#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit prompt-level none
install_add_activate_commit: START Thu Dec 24 22:42:24 JST 2026
install_add: START Thu Dec 24 22:42:24 JST 2026
install_add: Adding IMG
（略）
Image added. Version: 17.12.01.0
install_activate: START Thu Dec 24 22:42:24 JST 2026
install_activate: Activating IMG
（略）
SUCCESS: install_add_activate_commit Thu Dec 24 22:42:24 JST 2026
Chassis 1 reloading, reason - Reload command
（略）
Activation Success：show version で 17.12.01（INSTALL モード）
```

Catalyst Center が機器で実行しているのは、お題 223 で手で打った install add … activate commit と同じコマンドです。

### 7. 事後確認

```
ACC-SW1#show install summary
[ Switch 1 2 ] Installed Package(s) Information:
State (St): I - Inactive, U - Activated & Uncommitted,
            C - Activated & Committed, D - Deactivated & Uncommitted
--------------------------------------------------------------------------------
Type  St   Filename/Version
--------------------------------------------------------------------------------
IMG   C    17.12.01.0.1452

--------------------------------------------------------------------------------
Auto abort timer: inactive
--------------------------------------------------------------------------------
ACC-SW3#show version | include Cisco IOS XE Software|System image|INSTALL
Cisco IOS XE Software, Version 17.12.01
System image file is "flash:packages.conf"
*    1 28    C9200L-24T-4G      17.12.01          CAT9K_LITE_IOSXE      INSTALL
```

Inventory（Software Images）で、ACC-SW1〜3 が「17.12.01（golden）」、Latest Update Status が Activation Success。CORE-SW だけ Outdated のまま（このお題ではあげない）。PC1〜PC4 から ping 10.227.10.1 が届く。

### 考えてみよう（答え）

1. SWIM は、golden と違う機器が一覧で分かり、何台でも同じ手順・同じ確認（Readiness）でそろえられます。手で打つまちがい（9200 に 9300 のイメージ、commit の忘れ）も減ります。気をつけるのは、まとめて動くこと（Parallel で全部が同時に再起動する）、Catalyst Center から機器への通り道（ACL・SSH）、機器の側の準備（保存・空き）です。100 台なら、Sequential か、何台かずつのタスクに分けて、止まる範囲を小さくします。
2. Image Repository で 17.06.04 のイメージを golden に付けかえ（☆）、もう一度 Image Update します（17.12.01 の機器が Outdated になる）。そのために、17.06.04 のイメージを Image Repository に残しておきます。機器の flash: に 17.06.04 のファイルを残しておけば、CLI で戻すこともできます（Initiate Flash Cleanup After Activation を使うと消えるので、戻す可能性があるうちは使わない）。
3. Distribution はファイルを送るだけで再起動しないので、昼の業務中にできます。夜の作業の窓では Activation（再起動）だけになり、時間が短くなります。送るのに失敗した機器を、夜までに直す時間もできます。
4. CORE-SW が再起動するあいだ、ACC-SW1〜3 と CATC1 の通信が切れます。アクセススイッチの再起動と重なるので 4 階の全部が止まり、Catalyst Center は機器の様子が分からなくなります（終わったことの確かめが遅れる）。CORE-SW は別のタスクで、アクセスの 3 台が終わってからにします。

## お題 228 障害対応 SWIM のトラブル

### 228-1 ACC-SW3 だけ Outdated にならない

**原因**：9200 用のイメージ（cat9k\_lite\_iosxe.17.12.01.SPA.bin）が、取り込んだだけで Imported Images に残っている（シリーズに割り当てていない・golden でもない）。golden は 9300 のシリーズにしかない。

**確かめ方**：Image Repository のいちばん上の表で、Cisco Catalyst 9200 Series Switches の Images Marked Golden が「—」。Imported Images に cat9k\_lite\_iosxe…。Inventory（Software Images）の ACC-SW3 の Software Image が「golden なし」。

**直し方**：Imported Images で cat9k\_lite\_iosxe… を Cisco Catalyst 9200 Series Switches に Assign し、☆ で golden にする。ACC-SW3 が Outdated になり、Image Update で選べる。

**再発防止**：golden はシリーズごと。Image Repository のいちばん上の表で、更新する機器のシリーズに全部 golden があるかを確かめる。

### 228-2 ACC-SW2 の準備の確認に ✖ が出る

**原因**：ACC-SW2 に startup-config がない（入れかえたときに設定を流しこんだが、write memory していない）。このまま再起動すると、設定が全部消えた状態で起動して、管理の VLAN もなくなる（Catalyst Center からも見えなくなる）。

**確かめ方**：準備の確認の ✖ が Startup config check（startup-config がありません）。

```
ACC-SW2#show startup-config
startup-config is not present
```

**直し方**：ACC-SW2 で `write memory`。Inventory の Recheck（または Check Image Update Readiness）で ✔ になる。そのあと Image Update。

**再発防止**：設定を変えたら保存する。SWIM の前に、Startup config check が ✔ かを確かめる。

### 228-3 ACC-SW1 の Flash check に ✖ が出る

**原因**：ACC-SW1 の 2 号機の flash（flash-2:）に、TAC のために取ったパケットキャプチャー（cap\_gi2-0-1\_1217.pcap、約 9.1 GB）が残っていて、空きが 540 MB しかない。.bin と広げたあとの .pkg で 1.18 GB 要る。自動の片づけは .bin・.pkg・.conf しか消さないので、足りない。1 号機（dir flash:）は空いているので気づきにくい。

**確かめ方**：Flash check の中身「Switch 2 の flash の空きが足りません（必要 1.18 GB・空き 540 MB…）」。

```
ACC-SW1#dir flash-2:
Directory of flash-2:/

388985  -rw-       9126805504  Dec 18 2026 22:42:27 +09:00  cap_gi2-0-1_1217.pcap
（略）
11353194496 bytes total (565930341 bytes free)
```

**直し方**：TAC に渡したことを確かめてから `delete flash-2:cap_gi2-0-1_1217.pcap`（Delete filename と [confirm] は Enter）。Recheck で Flash check が ✔。

**再発防止**：キャプチャーやログは、取ったら外に出して消す。スタックの空きは台ごとに見る（dir flash:・dir flash-2:）。

### 228-4 Image Update は Success なのに版が変わっていない

**原因**：昨夜のタスクは Skip Activation（配るだけ）。Distribution は Success で .bin は 3 台に届いているが、Activation は Skipped なので、有効にも再起動もしていない。

**確かめ方**：Image Update Status で、3 台とも Distribution Success・Activation Skipped。`dir flash:*.bin` に cat9k\_iosxe.17.12.01.SPA.bin がある。show version は 17.06.04。

**直し方**：作業の窓で、3 台を選んでもう一度 Image Update（Skip Activation のチェックを外す）。.bin はもうあるので、Distribution はすぐ終わり、Activation に進む。3 台とも Activation Success・17.12.01。

**再発防止**：タスクの Success は「タスクが最後まで動いた」こと。版があがったかは、Activation の列と show version で確かめる。

### 228-5 ACC-SW1 の Activation が Failed になる

**原因**：先月、別の担当者が ACC-SW1 で 17.12.01 を install add だけして止めていた（show install summary で 17.12.01 が I＝Inactive）。Catalyst Center が実行する install add file … activate commit は、同じ版がもう add されていると止まる。

**確かめ方**：ACC-SW1 の See Details の FAILED の行「FAILED: install\_add\_activate\_commit : Super package already added. Add operation not allowed. 'install remove inactive' can be used to discard added packages」。

```
ACC-SW1#show install summary
（略）
Type  St   Filename/Version
--------------------------------------------------------------------------------
IMG   I    17.12.01.0.1452
IMG   C    17.06.04.0.5410
```

**直し方**：ACC-SW1 で `install remove inactive`（消すファイルの一覧を見て y）。I の 17.12.01 が消える（配った .bin も消えるので、もう一度配り直しになる）。そのあと ACC-SW1 だけで Image Update。Activation Success・17.12.01。

**再発防止**：CLI で途中までやった作業は、最後まで終えるか、install remove inactive で片づけておく。SWIM の前に show install summary に I が残っていないかを見る。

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

## お題 231 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）

画面の動きはシミュレーターのものです（日時・版の番号はラボ用の値）。MERAKI をクリックして、ダッシュボードの Firmware upgrades タブで操作します。

### 1. Overview

| Network | Product | Current version | Status |
| --- | --- | --- | --- |
| Tokyo-HQ | Security appliance（MX） | MX 18.107.2（Stable） | Upgrade available |
| Osaka-Branch | Security appliance（MX） | MX 18.107.2（Stable） | Upgrade available |
| Osaka-Branch | Switch（MS） | MS 15.21.1（Stable） | Upgrade available |

PC01 から ping 10.249.10.10 が届く（Auto VPN で本社へ）。

### 2. Upgrade window

Upgrade window で Tokyo-HQ を Sun 02:00、Osaka-Branch を Sun 03:00 にして、それぞれ保存。Event log に「Upgrade window を Sun 03:00 にしました」。

### 3. 支店の MX の予定

Schedule Upgrades で Product を Security appliance（MX）→ 選ぶ。Networks で Osaka-Branch だけにチェック →「選んだネットワークで版を見直す」。Target version の MX 18.107.8（Stable）を選び、Upgrade time は Schedule the upgrade for（次の Upgrade window）→ Submit。

Scheduled changes：

| Network | Product | Change | Time | Status |
| --- | --- | --- | --- | --- |
| Osaka-Branch | Security appliance（MX） | MX 18.107.2 → MX 18.107.8 | 2026-12-27 03:00（Sun） | Scheduled |

### 4. 予定の時刻

（シミュレーター）「予定の時刻まで時計を進める」を押す。Status が In progress、BR-MX が Rebooting になる。そのあいだ PC01 から ping 10.249.10.10 は届かない（BR-MX が止まっているので、支店はインターネットにも VPN にも出られない）。少しすると BR-MX が MX 18.107.8 で起動し、Status が Completed、ping も届く。

Event log：

```
Security appliance（MX） のファームウェアの更新を始めました（MX 18.107.2 → MX 18.107.8）
BR-MX（Q2KN-7MXB-R249）が MX 18.107.8 を受け取り、再起動しています
BR-MX（Q2KN-7MXB-R249）がオフラインになった：クラウドがない
BR-MX（Q2KN-7MXB-R249）が MX 18.107.8 で起動しました
BR-MX（Q2KN-7MXB-R249）がオンラインになった
Security appliance（MX） が MX 18.107.8 になりました
```

### 5〜6. 本社の MX・支店の MS

支店で問題がないのを確かめてから、Tokyo-HQ の MX を MX 18.107.8 に（本社が止まるあいだ、支店から本社に届かない）。Product を Switch（MS）にして、Osaka-Branch を MS 16.9 に。BR-MS の再起動のあいだは PC01・PC02 が使えない。

### 7. 事後確認

Overview で 3 つとも Up to date（MX 18.107.8・MX 18.107.8・MS 16.9）。PC01 から ping 10.249.10.10 が届く。Rollbacks に 3 つの更新が出て、Rollback ボタンがある（14 日以内）。

### 考えてみよう（答え）

1. ファイルを探して入れる・MD5 を比べる・install のコマンドを打つ、がいりません。予定を入れれば、機器が自分で受け取って再起動し、たくさんの拠点をまとめてあげられます。気をつけるのは、再起動で拠点が止まること（とくに MX）、予定の時刻（Upgrade window）、Hub を止める影響、機器がオンラインでないと受け取れないことです。
2. Meraki が新しい版の予定を自動で入れるとき、Upgrade window の時間（業務時間かもしれない）に入ります。メールで知らせが来ても、見落とすと業務中に拠点が止まります。
3. まず影響の小さい 1〜2 拠点であげて様子を見ます。次に何拠点かずつ（地域ごとなど）を、それぞれの Upgrade window で。Hub（本社やデータセンター）は最後に、別の日に。
4. 長くたつと、そのあいだに設定が新しい版の機能に合わせて変わっていたり、古い版がサポートから外れたりして、前の版に戻すと困ることがあるからだと考えられます（Meraki の資料に理由は書かれていないので、要確認）。

## お題 232 障害対応 Meraki のファームウェア更新のトラブル

### 232-1 支店の MX だけ MX 18.107.8 が選べない

**原因**：倉庫にあった MX に入れかえたので、Osaka-Branch の MX は MX 17.10.2（古いメジャー）。メジャーをまたぐときは、決まった版（MX 18.107.2）を経由しないとあげられない。

**確かめ方**：Overview の Osaka-Branch の Current version が MX 17.10.2。Schedule Upgrades の MX 18.107.8 の下に「（シミュレーター）MX 17.10.2 から MX 18.107.8 へは、先に MX 18.107.2（MX 18 の決まった版）にします」。

**直し方**：まず MX 18.107.2 にあげる（Upgrade window で）。終わったら、もう一度 Schedule Upgrades で MX 18.107.8 にあげる。2 回再起動するので、2 回ぶんの止まる時間を見込む。

**再発防止**：倉庫の予備の機器は、ときどき電源を入れて版をそろえておく。入れかえの手順書に「版の確認」を入れる。

### 232-2 Meraki から「水曜 10:00 に支店の MX をあげる」とメールが来た

**原因**：Osaka-Branch の Upgrade window が Wed 10:00（営業時間）になっていた。Meraki が新しい版の予定を自動で入れるとき、Upgrade window の時刻に入れる。誰かが手で入れた予定ではない（Event log に「Meraki が … 予定を入れました」）。

**確かめ方**：Scheduled changes に Osaka-Branch・MX 18.107.8・2026-12-30 10:00（Wed）。Upgrade window の Osaka-Branch が Wed 10:00。

**直し方**：Upgrade window を Sun 03:00 にして保存し、Scheduled changes の予定を「次の window」にする（日曜 03:00 になる）。いまあげたくないなら Cancel。

**再発防止**：全部のネットワークの Upgrade window を業務の外にそろえる。Meraki からのお知らせのメールを受け取る人を決めておく。

### 232-3 支店のスイッチの更新が終わらない

**原因**：BR-MS のアップリンク（BR-MX とのケーブル）が抜けていて、BR-MS がオフライン。オフラインの機器はファームウェアを受け取れないので、予定の時刻を過ぎても Waiting のまま（PC がつながらないのも同じ原因）。

**確かめ方**：Scheduled changes の MS の行に「Q2HP-3MSW-B249：Waiting（オフラインなので、ファームウェアを受け取れません）」。Overview・Event log で BR-MS がオフライン。構成図で BR-MX Gi0/1 と BR-MS Gi0/1 のケーブルが down。

**直し方**：ケーブルをつなぐ（構成図のケーブルをクリック）。BR-MS がオンラインになると、ファームウェアを受け取って再起動し、MS 16.9 になる。業務時間なら、先に予定を「次の window」にしてからつなぐ。

**再発防止**：予定を入れる前に、Overview で機器がオンラインかを見る。

### 232-4 支店のスイッチが Beta の版になっていた

**原因**：「いちばん新しい版」の MS 17.1.3 は Release type が Beta。

**確かめ方**：Overview の Osaka-Branch・Switch（MS）が MS 17.1.3（Beta）。Rollbacks に MS 15.21.1 → MS 17.1.3（おとといあげた）。

**直し方**：Rollbacks で Reason を Wrong version、Description に「Beta だった」、時刻を選んで Rollback。BR-MS が再起動して MS 15.21.1 に戻る。そのあと、あげるなら Stable の MS 16.9 を選ぶ。

**再発防止**：Schedule Upgrades では版の番号だけでなく Release type を見る。本番は Stable だけ、と手順書に書く。

### 232-5 支店のスイッチを前の版に戻せない

**原因**：MS 17.1.3 にあげてから 14 日を過ぎている（2026-12-06 にあげた）。Rollback は 14 日以内だけ。

**確かめ方**：Rollbacks に「14 日を過ぎたので Rollback はできません」。

**直し方**：（シミュレーター）Schedule Upgrades で Switch（MS）の Stable の版（MS 16.9）を選んで予定を入れる。前の版（MS 15.21.1）より新しい Stable にするのがよい。実機で古い版を選べるかは、そのときのダッシュボードの一覧で確かめる（要確認）。

**再発防止**：あげたら、14 日以内に様子を見て、戻すかどうかを決める。

## お題 233 Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ）

出力はシミュレーターのものです（日時・大きさ・MD5 はラボ用の値）。

### 1. 事前確認

```
LEAF1# show version
（略）
Software
  BIOS: version 05.47
  NXOS: version 10.3(4a)
  NXOS image file is: bootflash:///nxos64-cs.10.3.4a.M.bin
（略）
LEAF1# dir bootflash:
       4096    Oct 01 02:10:00 2026  .rpmstore/
 2198766080    Oct 01 02:10:00 2026  nxos64-cs.10.3.4a.M.bin

Usage for bootflash://sup-local
 2198770176 bytes used
 5301229824 bytes free
 7500000000 bytes total
```

LEAF1・LEAF2 の `show vpc` で peer adjacency formed ok、vPC 11 は up・success。SRV1 から SRV2・SRV3 に ping が届く。

### 2. コピーと MD5

```
LEAF1# copy usb1:nxos64-cs.10.4.4.M.bin bootflash:
Copy progress 100% 2254MB
Copy complete, now saving to disk (please wait)...
Copy complete.
LEAF1# show file bootflash:nxos64-cs.10.4.4.M.bin md5sum
6b3e9f0c2a71d58e4c09ab7f13d2e865
```

Cisco のページの MD5 と同じ。LEAF2・LEAF3・SPINE1 も同じ。

### 3. 影響

```
LEAF1# show install all impact nxos bootflash:nxos64-cs.10.4.4.M.bin
Installer will perform impact only check. Please wait.

Verifying image bootflash:/nxos64-cs.10.4.4.M.bin for boot variable "nxos".
[####################] 100% -- SUCCESS

Verifying image type.
[####################] 100% -- SUCCESS
（略）
Compatibility check is done:
Module  bootable          Impact  Install-type  Reason
------  --------  --------------  ------------  ------
     1       yes      disruptive         reset  Default upgrade is not hitless

Images will be upgraded according to following table:
Module       Image                  Running-Version(pri:alt)           New-Version  Upg-Required
------  ----------  ----------------------------------------  --------------------  ------------
     1        nxos                                  10.3(4a)               10.4(4)           yes
     1        bios       v05.47(04/28/2022):v05.43(11/22/2020)    v05.47(04/28/2022)            no
```

disruptive（再起動する）。BIOS はあげなくてよい（Upg-Required no）。

### 4. LEAF1

```
LEAF1# install all nxos bootflash:nxos64-cs.10.4.4.M.bin
（確認は 3 と同じ）
Switch will be reloaded for disruptive upgrade.
Do you want to continue with the installation (y/n)?  [n] y
Install is in progress, please wait.

Performing runtime checks.
[####################] 100% -- SUCCESS

Setting boot variables.
[####################] 100% -- SUCCESS

Performing configuration copy.
[####################] 100% -- SUCCESS
（略）
Finishing the upgrade, switch will reboot in 10 seconds.
```

再起動のあいだの LEAF2：

```
LEAF2# show vpc brief
（略）
Peer status                       : peer link is down
vPC keep-alive status             : peer is not reachable through peer-keepalive
（略）
vPC role                          : primary
（略）
11    Po11          up     success     success               10,20
```

LEAF2 が primary になり、vPC 11 を 1 台で動かしている。SRV1 から SRV2 への ping は届く。

### 5. LEAF2

LEAF1 が起動したら、LEAF1 の `show version` が 10.4(4)、`show boot` の Current と next reload が nxos64-cs.10.4.4.M.bin、`show vpc` が peer adjacency formed ok に戻ったのを見てから、LEAF2 で同じように install all。再起動のあいだは LEAF1 が vPC を引き受ける。

### 6. LEAF3・SPINE1

LEAF3 の再起動のあいだは SRV2・SRV3 に届かない（1 台にしかつながっていない）。SPINE1 の再起動のあいだは、リーフどうしの通信が止まる。どちらも作業の窓で、1 台ずつ。

### 7. 事後確認

4 台の `show version` が NXOS: version 10.4(4)、`show boot` が新しいファイル、`show install all status` に Install has been successful。LEAF1・LEAF2 の vPC がそろい、SRV1 から SRV2・SRV3 に届く。もう一度 reload しても 10.4(4) で起動する（boot の変数が新しいファイル）。

### 考えてみよう（答え）

1. SRV1 → ACC1 → Po11 のうち LEAF2 へのリンク → LEAF2 → SPINE1 → LEAF3 → SRV2 です（VXLAN のトンネルは LEAF2 から LEAF3）。vPC のペアの片方が残っているので止まりません。
2. スパインが止まると、リーフどうしのアンダーレイと BGP（EVPN の経路）がなくなり、データセンターの中の通信がほぼ止まります。スパインを 2 台にして、1 台ずつあげられるようにします（変更課題）。
3. しばらく残しておきます。新しい版で困ったことが起きたら、install all nxos bootflash:nxos64-cs.10.3.4a.M.bin で戻せます。落ち着いてから消して、空きを作ります（消さずにためると、次の更新でお題 234-1 になる）。
4. 再起動すると startup-config で起動します。保存していない設定（その日に変えた設定など）があると、更新のついでに消えてしまうからです。

## お題 234 障害対応 Nexus の NX-OS の更新のトラブル

### 234-1 LEAF1 にイメージをコピーできない

**原因**：LEAF1 の bootflash に、前の版のイメージ（nxos.9.3.12.bin・nxos64-cs.10.2.5.M.bin）と show tech のファイルが残っていて、空きが足りない。

**確かめ方**：

```
LEAF1# copy usb1:nxos64-cs.10.4.4.M.bin bootflash:
Copy progress  31% 677MB
%Error: No space left on device（シミュレーター：bootflash の空きは 710301952 バイト、ファイルは 2363031552 バイト）
LEAF1# dir bootflash:
（略）
 1987051520    Mar 10 10:00:00 2024  nxos.9.3.12.bin
 2093219840    Apr 06 10:00:00 2025  nxos64-cs.10.2.5.M.bin
 2198766080    Oct 01 02:10:00 2026  nxos64-cs.10.3.4a.M.bin
  510656512    Nov 20 14:00:00 2026  showtech_LEAF1_20261120.tar.gz
```

`show boot` で、いま動いているのは nxos64-cs.10.3.4a.M.bin。

**直し方**：`delete bootflash:nxos.9.3.12.bin` と `delete bootflash:nxos64-cs.10.2.5.M.bin`（Enter で y）。show tech も、TAC に渡したなら消す。いま動いているファイル（10.3(4a)）は消さない（消そうとすると断られる）。そのあとコピーし直す。

**再発防止**：更新が落ち着いたら古いイメージを消す。事前確認で `dir bootflash:` の空きを見る。

### 234-2 install all が最初の確認で止まる

**原因**：USB メモリの nxos64-cs.10.4.4.M.bin は、途中で切れた 1 回目のダウンロード（1287651328 バイト）。やり直した正しいファイルは nxos64-cs.10.4.4.M\_1.bin という名前で入っていた。

**確かめ方**：install all の「Verifying image bootflash:/… for boot variable "nxos". … FAIL」。`show file bootflash:nxos64-cs.10.4.4.M.bin md5sum` が c5d81e0f3a7b2964e1f0d8a3b6c7e252（Cisco の値とちがう）。`dir usb1:` に nxos64-cs.10.4.4.M\_1.bin（2363031552 バイト）。

**直し方**：`delete bootflash:nxos64-cs.10.4.4.M.bin`、`copy usb1:nxos64-cs.10.4.4.M_1.bin bootflash:nxos64-cs.10.4.4.M.bin`、`show file … md5sum` が 6b3e9f0c2a71d58e4c09ab7f13d2e865 なのを見てから install all。

**再発防止**：コピーのあと、必ず MD5 を比べる。USB メモリに壊れたファイルを残さない。

### 234-3 LEAF2 の install all を、いま始めてよいか

**答え**：まだ始めない。LEAF1 は再起動中で、LEAF2 が 1 台で vPC 11 を動かしている（LEAF2 の show vpc：peer link is down・keep-alive も届かない・自分が primary）。いま LEAF2 も再起動すると、ACC1 の先の SRV1・SRV4 が通信できなくなる。

**確かめ方**：LEAF2 の `show vpc`。LEAF1 のコンソールが反応しない（再起動中）。

**直し方**：LEAF1 が起動して、`show version` が 10.4(4)、LEAF2 の `show vpc` で peer adjacency formed ok・vPC 11 が success になってから、LEAF2 の install all を始める。

**再発防止**：手順書に「LEAF1 の vPC がそろったのを見てから LEAF2」と、確かめるコマンドを書く。

### 234-4 reload したのに版が変わらない

**原因**：新しいファイルを置いただけで、boot の変数は古いファイル（nxos64-cs.10.3.4a.M.bin）のまま。reload は boot の変数のファイルで起動する。

**確かめ方**：`show boot` の Boot Variables on next reload が bootflash:/nxos64-cs.10.3.4a.M.bin。`dir bootflash:` に新しいファイルはある。

**直し方**：作業の窓で `install all nxos bootflash:nxos64-cs.10.4.4.M.bin`（boot の変数の設定と設定の保存もしてくれる）。手でやるなら `configure terminal` → `boot nxos bootflash:nxos64-cs.10.4.4.M.bin` → `end` → `copy running-config startup-config` → `reload`。

**再発防止**：NX-OS の更新は install all を使う。

### 234-5 install all が Verifying image type で止まる

**原因**：コピーしたのは nxos64-msll.10.4.4.M.bin（Silicon One の機種用）。LEAF1（N9K-C93180YC-FX）は Cloud Scale の機種なので、nxos64-cs のイメージが要る。

**確かめ方**：install all の「Verifying image type. … FAIL」と「（シミュレーター）Image type check failed: この機種（N9K-C93180YC-FX）のイメージではありません」。`dir usb1:` に nxos64-cs.10.4.4.M.bin もある。

**直し方**：`delete bootflash:nxos64-msll.10.4.4.M.bin`、`copy usb1:nxos64-cs.10.4.4.M.bin bootflash:`、MD5 を比べて install all。

**再発防止**：ダウンロードのときに、版だけでなく機種（Cloud Scale か Silicon One か）を確かめる。

