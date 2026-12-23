## 解答例 お題 224 IOS XE のバージョンアップ（Catalyst 9300・9200L）

出力はシミュレーターのものです（日時・MD5・ファイルの大きさの一部はラボ用の値）。長い出力は（略）で省いています。

### 1. 事前確認

ACC-SW1 は 2 台のスタック。2 台とも 17.06.04・INSTALL モード、BOOT 変数は packages.conf、フラッシュの空きは約 9.7 GB（.bin は約 600 MB なので十分）。

```
ACC-SW1#show version
Cisco IOS XE Software, Version 17.06.04
Cisco IOS Software [Bengaluru], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.6.4, RELEASE SOFTWARE (fc1)
（略）
BOOTLDR: System Bootstrap, Version 17.6.1r[FC2], RELEASE SOFTWARE (P)
（略）
System image file is "flash:packages.conf"
（略）
Switch Ports Model              SW Version        SW Image              Mode   
------ ----- -----              ----------        ----------            ----   
*    1 41    C9300-24T          17.06.04          CAT9K_IOSXE           INSTALL
     2 41    C9300-24T          17.06.04          CAT9K_IOSXE           INSTALL
ACC-SW1#show install summary
[ Switch 1 2 ] Installed Package(s) Information:
State (St): I - Inactive, U - Activated & Uncommitted,
            C - Activated & Committed, D - Deactivated & Uncommitted
--------------------------------------------------------------------------------
Type  St   Filename/Version
--------------------------------------------------------------------------------
IMG   C    17.06.04.0.5410

--------------------------------------------------------------------------------
Auto abort timer: inactive
--------------------------------------------------------------------------------
ACC-SW1#show boot
---------------------------
Switch 1
---------------------------
Current Boot Variables:
BOOT variable = flash:packages.conf;

Boot Variables on next reload:
BOOT variable = flash:packages.conf;
Manual Boot = no
Enable Break = yes
Boot Mode = DEVICE
iPXE Timeout = 0
（Switch 2 も同じ）
ACC-SW1#dir flash:
Directory of flash:/

284832  -rw-             7398  Oct 14 2025 11:10:17 +09:00  packages.conf
244614  -rw-             7398  Oct 14 2025 11:10:16 +09:00  cat9k_iosxe.17.06.04.SPA.conf
261668  -rw-         23986043  Oct 14 2025 11:10:13 +09:00  cat9k-rpboot.17.06.04.SPA.pkg
（略）
285343  -rw-        340931524  Oct 14 2025 11:10:05 +09:00  cat9k-rpbase.17.06.04.SPA.pkg
（略）

11353194496 bytes total (9692735845 bytes free)
```

ACC-SW2 は BUNDLE モード（.bin から起動）。設定に boot system flash:cat9k_iosxe.17.06.04.SPA.bin がある。ACC-SW3（9200L）は INSTALL モード、空きは約 1.3 GB。

```
ACC-SW2#show version | include image|BUNDLE|INSTALL
System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"
*    1 41    C9300-24T          17.06.04          CAT9K_IOSXE           BUNDLE
ACC-SW2#show running-config | include boot system
boot system flash:cat9k_iosxe.17.06.04.SPA.bin
ACC-SW3#show version | include INSTALL
*    1 28    C9200L-24T-4G      17.06.04          CAT9K_LITE_IOSXE      INSTALL
ACC-SW3#dir flash: | include bytes
1957167104 bytes total (1332417919 bytes free)
```

切りかえ前の確認：PC1〜PC4 から ping 10.224.100.10 が届く（結果を作業シートの「事前確認」に残す）。

### 2. イメージのコピーと MD5

```
ACC-SW1#copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:
Destination filename [cat9k_iosxe.17.12.01.SPA.bin]? 
Accessing tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin...
Loading cat9k_iosxe.17.12.01.SPA.bin from 10.224.100.10 (via Vlan99): !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
（略）
[OK - 601216545 bytes]

601216545 bytes copied in 50.067 secs (12008333 bytes/sec)
ACC-SW1#verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
...............................................................................
（略）
................................................................Done!
Verified (flash:cat9k_iosxe.17.12.01.SPA.bin) = 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
```

Verified と出たので、Cisco のサイトの値と同じ（壊れていない）。値を付けずに verify /md5 flash:… だけを実行すると、計算した値だけが出るので、目で比べる。

### 3. バージョンアップ（ACC-SW1）

```
ACC-SW1#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit
install_add_activate_commit: START Wed Dec 23 12:54:26 JST 2026
install_add: START Wed Dec 23 12:54:26 JST 2026
install_add: Adding IMG
--- Starting initial file syncing ---
Copying flash:cat9k_iosxe.17.12.01.SPA.bin from Switch 1 to Switch 1 2
Info: Finished copying to the selected Switch
Finished initial file syncing

--- Starting Add ---
Performing Add on all members
 [1] Finished Add package(s) on Switch 1
 [2] Finished Add package(s) on Switch 2
Checking status of Add on [1 2]
Add: Passed on [1 2]
Finished Add

Image added. Version: 17.12.01.0
Warning: ISSU compatibility check failed for 17.12.01.0
install_activate: START Wed Dec 23 12:54:26 JST 2026
install_activate: Activating IMG
Following packages shall be activated:
/flash/cat9k-cc_srdriver.17.12.01.SPA.pkg
（略）
/flash/cat9k-rpboot.17.12.01.SPA.pkg

This operation may require a reload of the system. Do you want to proceed? [y/n]y
--- Starting Activate ---
Performing Activate on all members
 [1] Activate package(s) on Switch 1
 [2] Activate package(s) on Switch 2
 [2] Finished Activate on Switch 2
 [1] Finished Activate on Switch 1
Checking status of Activate on [1 2]
Activate: Passed on [1 2]
Finished Activate

--- Starting Commit ---
Performing Commit on all members
（略）
Commit: Passed on [1 2]
Finished Commit operation

*Dec 23 12:54:26.731 JST: %IOSXEBOOT-4-BOOTLOADER_UPGRADE: (rp/0): Starting boot preupgrade
### Wed Dec 23 12:54:26 JST 2026 PLEASE DO NOT POWER CYCLE ### BOOT LOADER UPGRADING
（略）
*Dec 23 12:55:21.831 JST: %IOSXEBOOT-4-BOOTLOADER_UPGRADE: (rp/0): boot loader upgrade successful

SUCCESS: install_add_activate_commit Wed Dec 23 12:54:26 JST 2026
Chassis 2 reloading, reason - Reload command
Chassis 1 reloading, reason - Reload command
```

読み方：

- Copying … to Switch 1 2：2 号機にも .bin が自動でコピーされる
- Warning: ISSU compatibility check failed：Catalyst 9300 のスタックは ISSU（止めずにあげる方法）が使えない、という知らせ。今回は再起動であげるので問題ない
- BOOT LOADER UPGRADING：ROMMON（ブートローダー）も 17.12 用にあがる。PLEASE DO NOT POWER CYCLE のあいだは電源を切らない
- 2 台とも同時に再起動する。PC1・PC2 はこのあいだ使えない

### 4. 事後確認

```
ACC-SW1#show version
Cisco IOS XE Software, Version 17.12.01
Cisco IOS Software [Dublin], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.12.1, RELEASE SOFTWARE (fc1)
（略）
BOOTLDR: System Bootstrap, Version 17.12.1r, RELEASE SOFTWARE (P)
（略）
System returned to ROM by Image Install
System image file is "flash:packages.conf"
Last reload reason: Image Install
（略）
*    1 41    C9300-24T          17.12.01          CAT9K_IOSXE           INSTALL
     2 41    C9300-24T          17.12.01          CAT9K_IOSXE           INSTALL
ACC-SW1#show install summary
（略）
IMG   C    17.12.01.0.1452

--------------------------------------------------------------------------------
Auto abort timer: inactive
--------------------------------------------------------------------------------
ACC-SW1#dir flash:*.conf
（略）
247962  -rw-             7406  Dec 23 2026 12:54:42 +09:00  cat9k_iosxe.17.12.01.SPA.conf
284832  -rw-             7406  Dec 23 2026 12:54:26 +09:00  packages.conf
244614  -rw-             7398  Oct 14 2025 11:10:16 +09:00  cat9k_iosxe.17.06.04.SPA.conf
```

PC1・PC2 から ping 10.224.100.10 が届く。PC1 から ssh -l netadmin 10.224.99.11 で入れる（設定はそのまま残っている）。

判定基準（例）：2 台とも 17.12.01・INSTALL、show install summary が C、PC1・PC2 から TFTP-SRV に届く、SSH で入れる。ここまでを再起動の開始から 30 分以内に確かめる。

### 5. 片づけ

```
ACC-SW1#install remove inactive
install_remove: START Wed Dec 23 12:55:00 JST 2026
install_remove: Removing IMG
Cleaning up unnecessary package files
No path specified, will use booted path /flash/packages.conf
Cleaning /flash
  Scanning boot directory for packages ... done.
  Preparing packages list to delete ...
    [R0]: /flash/packages.conf File is in use, will not delete.
    [R1]: /flash/packages.conf File is in use, will not delete.
    [R0]: /flash/cat9k-cc_srdriver.17.12.01.SPA.pkg File is in use, will not delete.
（略：17.12.01 のファイルは使っているので残る）

  The following files will be deleted:
    [R0]: /flash/cat9k_iosxe.17.12.01.SPA.bin
    [R1]: /flash/cat9k_iosxe.17.12.01.SPA.bin
    [R0]: /flash/cat9k-cc_srdriver.17.06.04.SPA.pkg
    [R1]: /flash/cat9k-cc_srdriver.17.06.04.SPA.pkg
（略：17.06.04 のファイル）

Do you want to remove the above files? [y/n]y
Deleting file /flash/cat9k_iosxe.17.12.01.SPA.bin ... done.
（略）
SUCCESS: Files deleted.
--- Starting Post_Remove_Cleanup ---
Performing REMOVE_POSTCHECK on all members
Finished Post_Remove_Cleanup

SUCCESS: install_remove Wed Dec 23 12:55:00 JST 2026
```

[R0] は 1 号機（Active）、[R1] は 2 号機（Standby）。広げたあとの .bin と、古い 17.06.04 のファイルが両方の台から消える。片づけたあとは、17.06.04 に戻すには、もう一度 17.06.04 の .bin を入れる必要がある（考えてみよう の 2）。

### 6. ACC-SW2（BUNDLE → INSTALL）

先に BOOT 変数を packages.conf だけにする。boot system は足すコマンドなので、no boot system で前のものを消してから入れる。

```
ACC-SW2(config)#no boot system
ACC-SW2(config)#boot system flash:packages.conf
ACC-SW2(config)#no boot manual
ACC-SW2(config)#end
ACC-SW2#write memory
ACC-SW2#show boot
（略）
BOOT variable = flash:packages.conf;
（略）
ACC-SW2#copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:
（略）
ACC-SW2#verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
（略）
Verified (flash:cat9k_iosxe.17.12.01.SPA.bin) = 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
ACC-SW2#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit
（略：ACC-SW1 と同じ。1 台なので Switch 1 だけ）
```

再起動のあと：

```
ACC-SW2#show version | include image|INSTALL|BUNDLE
System image file is "flash:packages.conf"
*    1 41    C9300-24T          17.12.01          CAT9K_IOSXE           INSTALL
ACC-SW2#show running-config | include boot system
boot system flash:packages.conf
```

PC3 から ping 10.224.100.10 が届く。最後に install remove inactive で、17.06.04 の .bin を片づける。

### 7. ACC-SW3（9200L）

9300 のイメージは入らない。9200L は cat9k_lite_iosxe。

```
ACC-SW3#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit
install_add_activate_commit: START Wed Dec 23 12:55:01 JST 2026
install_add: START Wed Dec 23 12:55:01 JST 2026
install_add: Adding IMG
Error: Failed to install_add_activate_commit package flash:cat9k_iosxe.17.12.01.SPA.bin, Error: File flash:cat9k_iosxe.17.12.01.SPA.bin is corrupt or is not a valid package
FAILED: install_add_activate_commit exit(1) Wed Dec 23 12:55:01 JST 2026
ACC-SW3#delete flash:cat9k_iosxe.17.12.01.SPA.bin
Delete filename [cat9k_iosxe.17.12.01.SPA.bin]? 
Delete flash:/cat9k_iosxe.17.12.01.SPA.bin? [confirm]
ACC-SW3#copy tftp://10.224.100.10/cat9k_lite_iosxe.17.12.01.SPA.bin flash:
（略）
[OK - 483417231 bytes]
ACC-SW3#verify /md5 flash:cat9k_lite_iosxe.17.12.01.SPA.bin 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48
（略）
Verified (flash:cat9k_lite_iosxe.17.12.01.SPA.bin) = 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48
ACC-SW3#install add file flash:cat9k_lite_iosxe.17.12.01.SPA.bin activate commit
（略）
```

再起動のあと：show version | include INSTALL で `17.12.01  CAT9K_LITE_IOSXE  INSTALL`。PC4 から ping 10.224.100.10 が届く。

### 8. 手順書（例）

| 時刻 | すること | 確認（判定基準） |
| --- | --- | --- |
| 前日まで | 3 台にイメージをコピーし、MD5 を確認しておく（コピーは止めずにできる） | Verified |
| 22:00 | 開始の連絡。事前確認（版・install summary・boot・空き）と PC からの ping を記録 | 作業シート「事前確認」 |
| 22:10 | ACC-SW1：install add file … activate commit | SUCCESS、再起動が始まる |
| 22:25 | ACC-SW1 の事後確認 | 2 台とも 17.12.01・INSTALL・C、PC1・PC2 から ping、SSH |
| 22:30 | ACC-SW2：no boot system → boot system flash:packages.conf → write → install add … activate commit | show boot が packages.conf だけ |
| 22:45 | ACC-SW2 の事後確認 | 17.12.01・INSTALL、PC3 から ping |
| 22:50 | ACC-SW3（lite のイメージ）：install add … activate commit | — |
| 23:05 | ACC-SW3 の事後確認 | 17.12.01・CAT9K_LITE_IOSXE・INSTALL、PC4 から ping |
| 23:10 | 片づけ（install remove inactive）、終了の連絡 | 空きが増えた |

切り戻し（例）：判定基準を満たさず、23:30 までに直せなければ戻す。

- commit の前（3 段階で行っているとき）：install abort（元の版で再起動する）
- commit のあと：17.06.04 の .bin を入れて install add file flash:cat9k_iosxe.17.06.04.SPA.bin activate commit（版を下げるのも同じコマンド）。片づけの前なら、古いファイルが残っているので早い
- BUNDLE に戻すとき（ACC-SW2）：no boot system → boot system flash:cat9k_iosxe.17.06.04.SPA.bin → write → reload（.bin を消していないことが条件）

### 考えてみよう の答え（お題 224）

1. Catalyst 9300 のスタックは ISSU が使えないので、install add … activate commit で全台が同時に再起動し、そのスイッチの配下は 10 分ほど止まります（条件がそろえば、止まる時間を短くする xFSU という方法もありますが、対応する版や構成に制限があります）。利用者には、作業の日時と「何時から何分ほど、どの階の有線 LAN が使えない」を前もって知らせます。止まると困る機器（電話・カメラ・サーバー）がつながっていないかも、事前に確かめます。
2. commit のあとは install abort では戻せません。17.06.04 の .bin を入れて、install add file flash:cat9k_iosxe.17.06.04.SPA.bin activate commit で戻します（版を下げるのも同じ手順）。そのために、片づけ（install remove inactive）は事後確認がすべて終わってから行い、17.06.04 の .bin を TFTP-SRV に残しておきます。片づける前なら 17.06.04 の .pkg がフラッシュに残っています。
3. まず install remove inactive の一覧で確かめます。File is in use と出るもの（いま動いている版の .pkg と packages.conf）は消しません。古い版の .pkg・.conf、使い終わった .bin は消してかまいません。delete で 1 つずつ消すより、install remove inactive のほうが、使っているものを消すまちがいが起きません。
4. ROMMON は新しい版でも古い版でも動くので、ふつうは困りません。ただし「ROMMON の版が台ごとにちがう」と、あとで調べるときにまぎらわしいので、作業記録に残しておきます（お題 225-3 の手がかりにもなります）。

### 変更課題の解答例（お題 224）

```
CORE-SW#copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:
（略）
CORE-SW#verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
（略）
CORE-SW#install add file flash:cat9k_iosxe.17.12.01.SPA.bin
（略）
Image added. Version: 17.12.01.0
SUCCESS: install_add Wed Dec 23 12:55:02 JST 2026
CORE-SW#show install summary
（略）
IMG   I    17.12.01.0.1452
IMG   C    17.06.04.0.5410
CORE-SW#install activate auto-abort-timer 30
（略）
This operation may require a reload of the system. Do you want to proceed? [y/n]y
（略）
SUCCESS: install_activate Wed Dec 23 12:55:02 JST 2026
Chassis 1 reloading, reason - Reload command
```

再起動のあと、PC1 から ping 10.224.100.10 が届くことを確かめてから commit する。

```
CORE-SW#show install summary
（略）
IMG   U    17.12.01.0.1452

--------------------------------------------------------------------------------
Auto abort timer: active on install_activate, time before rollback - 00:29:59
--------------------------------------------------------------------------------
CORE-SW#install commit
install_commit: START Wed Dec 23 12:55:03 JST 2026
--- Starting Commit ---
（略）
Commit: Passed on [1]
Finished Commit operation

SUCCESS: install_commit Wed Dec 23 12:55:03 JST 2026
CORE-SW#show install summary
（略）
IMG   C    17.12.01.0.1452

--------------------------------------------------------------------------------
Auto abort timer: inactive
--------------------------------------------------------------------------------
```

確認でおかしければ、commit せずに install abort（This install abort would require a reload. と聞かれたら y）。元の 17.06.04 で再起動し、17.12.01 は I に戻る。

## 解答例 お題 225 障害対応 バージョンアップのトラブル

どの障害も、show version・show install summary・show boot・dir flash: の 4 つで、いまの状態と次に起動するものを先に確かめると、早く原因にたどりつけます。

### 225-1

切り分け

1. ACC-SW1 から TFTP-SRV への ping は届くのに、copy は Timed out。アドレスや経路ではなく、TFTP（UDP）だけが止められている

```
ACC-SW1#ping 10.224.100.10
（略）
Success rate is 80 percent (4/5), round-trip min/avg/max = 1/3/6 ms
ACC-SW1#copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:
Destination filename [cat9k_iosxe.17.12.01.SPA.bin]? 
Accessing tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin...
%Error opening tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin (Timed out)
```

2. CORE-SW の Vlan100 の外向き（サーバー VLAN に出ていく向き）に SRV-PROTECT。TCP の 22・443 と ICMP だけを通していて、TFTP（UDP 69）は最後の deny ip any any に当たっている

```
CORE-SW#show ip interface Vlan100 | include access list
（略）
  Outgoing access list is SRV-PROTECT
CORE-SW#show access-lists SRV-PROTECT
Extended IP access list SRV-PROTECT
    20 permit tcp 10.224.0.0 0.0.255.255 host 10.224.100.10 eq 22
    30 permit tcp 10.224.0.0 0.0.255.255 host 10.224.100.10 eq 443
    40 permit icmp any any (5 matches)
    50 deny ip any any (1 match)
```

原因：監査のときに入れた ACL が、イメージの配布に使う TFTP を考えていなかった。

対処：管理 VLAN（10.224.99.0/24）から TFTP-SRV への UDP を通す行を、deny の前に入れる。TFTP は最初の要求だけ 69 番で、ファイルを送るときはサーバー側の番号が変わるので、eq tftp（69 番）だけを許すと本物の機器では途中で止まることがある。管理 VLAN からサーバーへの UDP をまとめて許す。

```
CORE-SW(config)#ip access-list extended SRV-PROTECT
CORE-SW(config-ext-nacl)# 35 permit udp 10.224.99.0 0.0.0.255 host 10.224.100.10
CORE-SW(config-ext-nacl)#end
CORE-SW#write memory
ACC-SW1#copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:
（略）
[OK - 601216545 bytes]
ACC-SW1#verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
（略）
Verified (flash:cat9k_iosxe.17.12.01.SPA.bin) = 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
```

再発防止：ACL を入れるときに、サーバーを使う通信（運用で使う TFTP・SCP・syslog・NTP など）を一覧にしてから行を決める。大きなファイルは TFTP より SCP や HTTP のほうが速く確実なので、イメージ置き場をそちらに移すことも考える。

### 225-2

切り分け

1. 空きが約 430 MB しかないのに、.bin は約 480 MB

```
ACC-SW3#dir flash:
Directory of flash:/

284832  -rw-             4936  Oct 14 2025 11:10:17 +09:00  packages.conf
（略：17.06.04 のファイル）
247604  -rw-        452112937  Oct 14 2025 10:10:00 +09:00  cat9k_lite_iosxe.17.06.04.SPA.bin
（略）
288169  -rw-             4910  Nov 14 2023 11:10:16 +09:00  cat9k_lite_iosxe.17.03.03.SPA.conf
286287  -rw-         40648801  Nov 14 2023 11:10:03 +09:00  cat9k_lite-rpboot.17.03.03.SPA.pkg
258463  -rw-         11031572  Nov 14 2023 11:10:02 +09:00  cat9k_lite-webui.17.03.03.SPA.pkg
289724  -rw-          4133912  Nov 14 2023 11:10:01 +09:00  cat9k_lite-srdriver.17.03.03.SPA.pkg
256760  -rw-        392126464  Nov 14 2023 11:10:00 +09:00  cat9k_lite-rpbase.17.03.03.SPA.pkg

1957167104 bytes total (432359323 bytes free)
ACC-SW3#copy tftp://10.224.100.10/cat9k_lite_iosxe.17.12.01.SPA.bin flash:
（略）
Loading cat9k_lite_iosxe.17.12.01.SPA.bin from 10.224.100.10 (via Vlan99): !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
（略）
%Error writing flash:/cat9k_lite_iosxe.17.12.01.SPA.bin (No space left on device)
```

2. 2 年前の 17.3 の .pkg（約 450 MB）と、17.6 にあげたときの .bin（約 450 MB）が残っている。show install summary では 17.06.04 だけが C

原因：前回のバージョンアップのあと、片づけ（install remove inactive）をしていなかった。9200L のフラッシュは約 2 GB しかない。

対処：install remove inactive。使っている 17.06.04 のファイルが File is in use で残ることを確かめてから y。

```
ACC-SW3#install remove inactive
（略）
  Preparing packages list to delete ...
    [R0]: /flash/packages.conf File is in use, will not delete.
    [R0]: /flash/cat9k_lite-rpbase.17.06.04.SPA.pkg File is in use, will not delete.
（略）
  The following files will be deleted:
    [R0]: /flash/cat9k_lite_iosxe.17.06.04.SPA.bin
    [R0]: /flash/cat9k_lite-rpbase.17.03.03.SPA.pkg
（略）
Do you want to remove the above files? [y/n]y
（略）
SUCCESS: Files deleted.
（略）
ACC-SW3#dir flash: | include bytes
1957167104 bytes total (1332417919 bytes free)
```

そのあと、お題 224 の手順どおり（copy → verify /md5 → install add … activate commit）で 17.12.01 にあがる。

再発防止：バージョンアップの手順書の最後に「片づけ（install remove inactive）」と「空きの記録」を入れる。事前確認に「空きが .bin の 2 倍あるか」を入れる。

### 225-3

切り分け

1. 最後の再起動の理由が Image Install Abort（install が取り消されて戻った）。ROMMON は 17.12.1r なので、一度は 17.12.01 で起動している

```
ACC-SW1#show version | include Version 17|reason|BOOTLDR|uptime is
Cisco IOS XE Software, Version 17.06.04
Cisco IOS Software [Bengaluru], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.6.4, RELEASE SOFTWARE (fc1)
BOOTLDR: System Bootstrap, Version 17.12.1r, RELEASE SOFTWARE (P)
ACC-SW1 uptime is 12 hours, 48 minutes
Last reload reason: Image Install Abort
ACC-SW1#show install summary
（略）
IMG   I    17.12.01.0.1452
IMG   C    17.06.04.0.5410
```

2. ログに、自動ロールバックのタイマーが切れた記録

```
ACC-SW1#show logging | include INSTALL
*Dec 22 22:07:27.318 JST: %INSTALL-5-INSTALL_AUTO_ABORT_TIMER_PROGRESS: Switch 1 R0/0: rollback_timer: Install auto abort timer will expire in 6800 seconds
*Dec 23 00:00:47.318 JST: %INSTALL-5-INSTALL_AUTO_ABORT: Switch 1 R0/0: rollback_timer: Install auto abort timer expired: initiating abort
*Dec 23 00:00:50.118 JST: %INSTALL-5-INSTALL_START_INFO: Switch 1 R0/0: install_engine: Started install abort
```

原因：install add file … activate で終わり、install commit をしなかった。activate から 2 時間（初期値）でタイマーが切れ、元の 17.06.04 に戻って再起動した。17.12.01 は広げたまま（I）残っている。

対処：もう一度 install add … activate commit を実行すると、Super package already added で止まる。広げたものが残っているので、install activate で使いはじめ、再起動のあとで確認して install commit。

```
ACC-SW1#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit
install_add_activate_commit: START Wed Dec 23 12:55:08 JST 2026
FAILED: install_add_activate_commit : Super package already added. Add operation not allowed. 'install remove inactive' can be used to discard added packages
ACC-SW1#install activate
（略）
This operation may require a reload of the system. Do you want to proceed? [y/n]y
（略）
SUCCESS: install_activate Wed Dec 23 12:55:08 JST 2026
Chassis 2 reloading, reason - Reload command
Chassis 1 reloading, reason - Reload command
```

再起動のあと：

```
ACC-SW1#show install summary
（略）
IMG   U    17.12.01.0.1452

--------------------------------------------------------------------------------
Auto abort timer: active on install_activate, time before rollback - 01:59:59
--------------------------------------------------------------------------------
ACC-SW1#install commit
（略）
SUCCESS: install_commit Wed Dec 23 12:55:09 JST 2026
ACC-SW1#show install summary
（略）
IMG   C    17.12.01.0.1452

--------------------------------------------------------------------------------
Auto abort timer: inactive
--------------------------------------------------------------------------------
```

別の直し方：install remove inactive で 17.12.01 を消してから、お題 224 の手順（イメージのコピーから）をやり直す。

再発防止：手順書の事後確認に show install summary（C になっているか、Auto abort timer: inactive か）を入れる。show version だけでは「確定したか」は分からない。

### 225-4

切り分け

1. 古い .bin で起動している。BOOT 変数の先頭が古い .bin で、新しい .bin は後ろに足されているだけ

```
ACC-SW2#show version | include image|BUNDLE|INSTALL
System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"
*    1 41    C9300-24T          17.06.04          CAT9K_IOSXE           BUNDLE
ACC-SW2#show boot
（略）
BOOT variable = flash:cat9k_iosxe.17.06.04.SPA.bin;flash:cat9k_iosxe.17.12.01.SPA.bin;
（略）
ACC-SW2#show running-config | include boot system
boot system flash:cat9k_iosxe.17.06.04.SPA.bin
boot system flash:cat9k_iosxe.17.12.01.SPA.bin
```

原因：boot system は「足す」コマンド。前の行を no boot system で消さずに新しい行を足したので、ROMMON は前にある古い .bin を見つけて、そのまま起動した。

対処（おすすめ）：INSTALL モードに切りかえる。

```
ACC-SW2(config)#no boot system
ACC-SW2(config)#boot system flash:packages.conf
ACC-SW2(config)#end
ACC-SW2#write memory
ACC-SW2#show boot | include BOOT
BOOT variable = flash:packages.conf;
BOOT variable = flash:packages.conf;
ACC-SW2#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit
（略）
ACC-SW2#show version | include image|INSTALL|BUNDLE
System image file is "flash:packages.conf"
*    1 41    C9300-24T          17.12.01          CAT9K_IOSXE           INSTALL
```

BUNDLE モードのまま直すなら：no boot system → boot system flash:cat9k_iosxe.17.12.01.SPA.bin → write memory → reload。System image file が新しい .bin になり、17.12.01（BUNDLE）で起動する。

再発防止：boot system を変えるときは、先に no boot system。変えたあとと reload の前に show boot で BOOT variable の並びを確かめる。

### 225-5

切り分け

1. フラッシュの .bin が、Cisco のサイトの大きさ（601216545 バイト）より小さい。MD5 も合わない。USB メモリのものは正しい大きさ

```
ACC-SW1#dir flash:*.bin
（略）
323333  -rw-        601142817  Dec 23 2026 09:51:49 +09:00  cat9k_iosxe.17.12.01.SPA.bin
ACC-SW1#verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
（略）
%Error verifying flash:cat9k_iosxe.17.12.01.SPA.bin
Computed signature = f6b1f3847a8a45a4e094c9d588b3acd7
Submitted signature = 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
ACC-SW1#dir usbflash0:
（略）
     103  -rw-    601216545  Dec 23 2026 10:55:04 +09:00  cat9k_iosxe.17.12.01.SPA.bin
```

原因：TFTP-SRV のイメージが、ダウンロードの途中で切れたもの（壊れている）だった。TFTP のコピーは、送られてきたものをそのまま受け取るので、元が壊れていてもエラーにならない。

対処：壊れたファイルを消して、USB メモリから入れなおす。MD5 が合ってから install。

```
ACC-SW1#delete flash:cat9k_iosxe.17.12.01.SPA.bin
Delete filename [cat9k_iosxe.17.12.01.SPA.bin]? 
Delete flash:/cat9k_iosxe.17.12.01.SPA.bin? [confirm]
ACC-SW1#copy usbflash0:cat9k_iosxe.17.12.01.SPA.bin flash:
Destination filename [cat9k_iosxe.17.12.01.SPA.bin]? 
Copy in progress...CCCCCCCC（略）
601216545 bytes copied in 27.695 secs (21708333 bytes/sec)
ACC-SW1#verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
（略）
Verified (flash:cat9k_iosxe.17.12.01.SPA.bin) = 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91
ACC-SW1#install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit
（略）
SUCCESS: install_add_activate_commit Wed Dec 23 12:55:10 JST 2026
```

TFTP-SRV のイメージも、正しいものに置きかえておく（ほかのスイッチで同じことが起きないように）。

再発防止：ダウンロードしたら、サーバーに置く前に、パソコンで MD5（または SHA512）を Cisco のサイトの値と比べる。スイッチに入れたあとも verify /md5 をする。手順書に「MD5 の確認」を、install の前の必ずする手順として入れる。
