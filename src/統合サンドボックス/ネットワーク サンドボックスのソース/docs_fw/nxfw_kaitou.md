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
