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
