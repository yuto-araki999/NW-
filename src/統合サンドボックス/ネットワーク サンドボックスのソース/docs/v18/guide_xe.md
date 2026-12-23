## IOS XE のバージョンアップ（お題 224・225）で使うコマンド

Catalyst 9300（スタック）・9200L の IOS XE を、install コマンドであげます。どの機器も、ダブルクリックでコンソールを開いて使います。ファイルの大きさ・MD5・日時・ビルド番号はラボ用の値です（17.12.01 の 9300 用 MD5 は 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91、9200L 用は 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48）。本番では Cisco のダウンロードのページの値と比べます。

| コマンド | わかること・すること |
| --- | --- |
| show version | 版（Cisco IOS XE Software, Version 17.06.04）、ROMMON（BOOTLDR）、System image file（packages.conf なら INSTALL、.bin なら BUNDLE）、Last reload reason（Image Install・Image Install Abort など）、いちばん下の表（台ごとの版と Mode） |
| show install summary（active・inactive・committed・uncommitted） | 入っているイメージと状態。I は広げただけ、U は使いはじめたが未確定、C は確定。Auto abort timer（自動ロールバック）の残り時間 |
| show boot | BOOT 変数（台ごと）。ROMMON は前から順に探して、最初に起動できたもので起動する。Manual Boot は no にしておく |
| dir flash:・dir flash-2:・dir flash:*.bin | ファイルと大きさ、いちばん下の bytes free（空き）。flash-2: はスタックの 2 号機 |
| dir usbflash0: | USB メモリのファイル |
| copy tftp://サーバー/ファイル flash: | TFTP からイメージを入れる。Destination filename はそのまま Enter。Timed out は届いていない（ACL・サーバー）、No space left on device は空きが足りない |
| copy usbflash0:ファイル flash: | USB メモリから入れる |
| verify /md5 flash:ファイル [値] | MD5 を計算する。値を付けると比べて、同じなら Verified、違えば %Error verifying と Computed／Submitted signature |
| install add file flash:ファイル activate commit [prompt-level none] | 広げる・使いはじめる（再起動）・確定する、をまとめて行う。スタックの全台にコピーして同時に再起動する。BUNDLE → INSTALL の切りかえもこれ |
| install add file flash:ファイル | 広げるだけ（I）。BUNDLE モードでは Booted in bundle mode で止まる |
| install activate [auto-abort-timer 分] | I のイメージを使いはじめる（再起動）。commit するまで自動ロールバックのタイマー（初期値 120 分）が動く |
| install commit | U を C にする（タイマーが止まる） |
| install abort | commit の前なら、元の版に戻す（再起動する） |
| install remove inactive | 使っていない古い .pkg・.conf・.bin を消す。File is in use のものは残る。一覧を見てから y |
| delete flash:ファイル | ファイルを 1 つ消す（使っているものも消せてしまうので、イメージは install remove inactive で） |
| boot system flash:ファイル（設定） | BOOT 変数に足す（前のものは消えない）。no boot system で全部消してから入れる。INSTALL モードは boot system flash:packages.conf だけ |

よくあるエラー：

| 表示 | 原因と直し方 |
| --- | --- |
| %Error opening tftp://… (Timed out) | TFTP（UDP）が届かない。途中の ACL・サーバーの TFTP（お題 225-1） |
| %Error writing flash:/… (No space left on device) | フラッシュの空きが足りない。install remove inactive（お題 225-2） |
| Super package already added | 同じイメージを広げたものが残っている。install activate で使うか、install remove inactive で消してからやり直す（お題 225-3） |
| is corrupt or is not a valid package | イメージが壊れている（MD5 を確かめる）か、機種のちがうイメージ（9200L は cat9k_lite_iosxe）（お題 225-5） |
| ERROR: install_add: Booted in bundle mode | BUNDLE モードでは install add だけは使えない。install add file … activate commit で INSTALL モードに切りかえる |
| 再起動しても版が変わらない | BOOT 変数の先頭が古い .bin（no boot system をしていない）（お題 225-4） |
