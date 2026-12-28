# Nexus の NX-OS の更新

Cisco Nexus の NX-OS を、CLI の install all であげる練習です。イメージを bootflash に入れて MD5 を確かめ、show install all impact で「止まるかどうか」を見てから、vPC のペアを 1 台ずつあげます。構築のお題 240、障害対応のお題 241（241-1〜241-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。手順・判定基準・切り戻しは「バージョンアップ作業シート.xlsx」（書きこみ用）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 240 Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ） | データセンターの SPINE1・LEAF1〜LEAF3 を、NX-OS 10.3(4a) から 10.4(4) にあげる。vPC のペアは 1 台ずつ | Nexus 9000、install all、show install all impact、bootflash、MD5、vPC | ★★★ | 2 時間 |
| 241 障害対応 Nexus の NX-OS の更新のトラブル | お題 240 の途中で起きた 5 つの障害を直す | bootflash の空き、イメージの確認、vPC の相手の状態、boot 変数の保存、ちがう種類のイメージ | ★★★ | 2 時間 |

## Nexus（NX-OS）のソフトウェア更新の基本

Nexus 9000 は、イメージを bootflash: に置いて `install all nxos bootflash:〈ファイル〉` を打つと、確認・boot の変数の設定・設定の保存・再起動までを 1 つのコマンドでやってくれます。Catalyst（お題 230）の install add … activate commit にあたるものです。

### 流れ

| 順番 | コマンド | 分かること・起きること |
| --- | --- | --- |
| 1 | `show version`・`show vpc`・`dir bootflash:` | いまの版、vPC がそろっているか、空き |
| 2 | `copy usb1:〈ファイル〉 bootflash:` | イメージを置く（USB メモリ。実機では scp・tftp なども） |
| 3 | `show file bootflash:〈ファイル〉 md5sum` | Cisco のページの MD5 と比べる |
| 4 | `show install all impact nxos bootflash:〈ファイル〉` | 何が起きるか（Impact：disruptive＝再起動、Install-type：reset）。まだ何も変えない |
| 5 | `install all nxos bootflash:〈ファイル〉` → y | Setting boot variables → Performing configuration copy（設定の保存）→ 再起動 |
| 6 | `show version`・`show boot`・`show install all status` | 新しい版で動いているか、次の起動も新しいファイルか |

### ファイル

| ファイル | 機種 |
| --- | --- |
| nxos64-cs.10.4.4.M.bin | Cloud Scale の機種（N9K-C93180YC-FX・N9K-C9336C-FX2 など）。このお題で使う |
| nxos64-msll.10.4.4.M.bin | Silicon One の機種用。Cloud Scale の機種には入らない（お題 241-5） |

NX-OS 10.1 から、64 ビットのイメージが機種の系統ごとに分かれました。ダウンロードのときに、機種に合うファイルを選びます。

### vPC のペアは 1 台ずつ

LEAF1 と LEAF2 は vPC のペアです。1 台が再起動しているあいだ、もう 1 台が vPC（ACC1 への Po11）を引き受けるので、サーバーの通信は止まりません。2 台を同時に再起動すると止まります（お題 241-3）。

| 状態 | もう 1 台の show vpc | サーバー |
| --- | --- | --- |
| ふだん | peer adjacency formed ok・vPC 11 up | 2 本で通信 |
| 1 台が再起動中 | peer link is down・keep-alive も届かない・自分が primary・vPC 11 up | 残った 1 本で通信 |
| 2 台とも再起動中 | — | 止まる |

### reload と install all のちがい

|  | reload | install all |
| --- | --- | --- |
| 起動するファイル | boot の変数（`show boot` の Boot Variables on next reload）のファイル | 新しいファイル（boot の変数を自動で変える） |
| 設定の保存 | しない（保存していない設定は消える） | する（Performing configuration copy） |

新しいファイルを置いて reload しただけでは、古い版で起動します（お題 241-4）。手で変えるなら `boot nxos bootflash:〈ファイル〉` と `copy running-config startup-config` のあとに reload です。

### ISSU（install all … non-disruptive）

Nexus 9000 には、データの転送を止めずにコントロール プレーンだけを入れかえる ISSU（In-Service Software Upgrade）もあります（使える機種・版の組み合わせ・設定に条件があります）。このサンドボックスでは ISSU はまねしていません。`non-disruptive` を付けると、そのことを知らせて、disruptive として扱います。

## お題 240 Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ）

お題 254 でつくったデータセンターの Nexus（SPINE1・LEAF1〜LEAF3）を、NX-OS 10.3(4a) から 10.4(4) にあげます。テンプレートは「お題 240 Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ）」です。

### 構成

| 機器 | 役割 | 止まると |
| --- | --- | --- |
| SPINE1（N9K-C9336C-FX2） | スパイン・BGP のルートリフレクター | リーフどうしの通信（VXLAN）が止まる |
| LEAF1・LEAF2（N9K-C93180YC-FX） | vPC のペア（ドメイン 10）。ACC1 へ vPC 11 | 片方なら止まらない。両方だと SRV1・SRV4 が止まる |
| LEAF3 | SRV2・SRV3 がつながる | SRV2・SRV3 が止まる |

各スイッチの usb1: に nxos64-cs.10.4.4.M.bin（2363031552 バイト、Cisco のページの MD5 6b3e9f0c2a71d58e4c09ab7f13d2e865）があります（大きさと MD5 はラボ用の値）。

### やること

1. **事前確認**：4 台で `show version`（10.3(4a)）・`dir bootflash:`（空き）。LEAF1・LEAF2 で `show vpc`（peer adjacency formed ok・consistency success）。SRV1 から `ping -c 3 192.168.10.12`（SRV2）・`ping -c 3 192.168.20.13`（SRV3）
2. **コピー**：4 台で `copy usb1:nxos64-cs.10.4.4.M.bin bootflash:`、`show file bootflash:nxos64-cs.10.4.4.M.bin md5sum`
3. **影響**：LEAF1 で `show install all impact nxos bootflash:nxos64-cs.10.4.4.M.bin`（disruptive・reset、10.3(4a) → 10.4(4)）
4. **LEAF1**：`install all nxos bootflash:nxos64-cs.10.4.4.M.bin` → y。再起動のあいだに LEAF2 の `show vpc brief`（自分が primary・vPC 11 up）と SRV1 から ping
5. **LEAF2**：LEAF1 が戻り、`show vpc` で peer adjacency formed ok になってから、同じように
6. **LEAF3・SPINE1**：止まる時間がある（LEAF3：SRV2・SRV3、SPINE1：リーフどうしの通信）ので、作業の窓で 1 台ずつ
7. **事後確認**：4 台の `show version`（10.4(4)）・`show boot`（新しいファイル）・`show install all status`。vPC と ping が戻っている
8. **作業シート**：手順・判定基準・切り戻し（古いファイルを残しておき、install all nxos bootflash:nxos64-cs.10.3.4a.M.bin で戻す）を書く

### つまずきやすい点

- bootflash の空きが足りないとコピーできない。古いイメージを消す（いま動いているファイルは消さない。お題 241-1）
- コピーのあとに MD5 を比べる（お題 241-2）
- LEAF2 は、LEAF1 が戻って vPC がそろってから（お題 241-3）
- 新しいファイルを置いて reload しただけでは版は変わらない（お題 241-4）
- ファイルの名前の版だけでなく、機種の系統（nxos64-cs）も確かめる（お題 241-5）

### 考えてみよう

答えは「解答例」タブのお題 240 の最後にあります。

1. LEAF1 の再起動のあいだ、SRV1 から SRV2 への通信は、どこを通っていますか。
2. SPINE1 が 1 台しかないことは、更新のときに何が困りますか。どう変えるとよいですか。
3. 古いイメージ（nxos64-cs.10.3.4a.M.bin）は、すぐに消してよいですか。
4. install all が設定を保存してくれるのは、なぜ大事ですか。

### 変更課題

スパインを 2 台（SPINE1・SPINE2）にすることになりました。2 台になったら、スパインの更新はどう進めますか。

- 考え方：1 台ずつ。リーフはどちらのスパインともつながっているので、1 台が止まってもアンダーレイ（OSPF）と BGP（ルートリフレクターも 2 台）が残る
- ヒント：リーフの `show ip ospf neighbors`・`show bgp l2vpn evpn summary` で、スパインが 2 台とも見えるか

### 確かめる項目

確かめる項目は「試験項目一覧\_バージョンアップ.xlsx」の「お題 240」シートにあります。

## お題 241 障害対応 Nexus の NX-OS の更新のトラブル

お題 240 の途中で起きた障害です。テンプレートは「お題 241-N …（障害あり）」です。

NX-OS の更新の障害では、`dir bootflash:`（ファイルと空き）、`show file … md5sum`、install all の出力の FAIL の行、`show boot`、`show vpc` が手がかりになります。

### 241-1 LEAF1 にイメージをコピーできない

> 申告（データセンターの運用）：LEAF2 にはコピーできた。LEAF1 で copy usb1:nxos64-cs.10.4.4.M.bin bootflash: をすると、途中でエラーになる。メモ：「LEAF1 は 2 年前から何度か版をあげている」。

ヒント：LEAF1 と LEAF2 の `dir bootflash:` を比べる。`show boot`（いま動いているファイル）。

### 241-2 install all が最初の確認で止まる

> 申告（データセンターの運用）：LEAF1 にイメージをコピーして install all をしたら、最初の確認で FAIL になって止まる。コピーのときにエラーは出なかった。USB メモリは、別の担当者がダウンロードして作ったもの。その担当者から：「1 回目のダウンロードは途中で切れたので、やり直した」。

ヒント：install all の FAIL の行。`show file bootflash:nxos64-cs.10.4.4.M.bin md5sum`・`dir bootflash:`・`dir usb1:`。

### 241-3 LEAF2 の install all を、いま始めてよいか

> 申告（データセンターの運用）：LEAF1 で install all を始めて、y を押した。待ち時間がもったいないので、LEAF2 も今すぐ install all したい。始めてよいか見てほしい。

ヒント：LEAF2 の `show vpc`。LEAF1 の状態。

### 241-4 reload したのに版が変わらない

> 申告（データセンターの運用）：LEAF1 に新しいイメージ（nxos64-cs.10.4.4.M.bin）をコピーして、昨夜 reload した。けさ show version を見たら 10.3(4a) のまま。

ヒント：`show boot`（Boot Variables on next reload）。

### 241-5 install all が Verifying image type で止まる

> 申告（データセンターの運用）：USB メモリのイメージを LEAF1 にコピーして install all をしたら、Verifying image type で FAIL になった。ファイルの名前に 10.4.4 とあるので、版はまちがっていないはず。

ヒント：ファイルの名前の nxos64- のあと。`dir usb1:`。`show version` の Hardware。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_バージョンアップ.xlsx」の「お題 241」シートにあります。
