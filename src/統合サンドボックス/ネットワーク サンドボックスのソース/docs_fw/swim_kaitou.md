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
