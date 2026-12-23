# 本社の Web を Cisco Secure Web Appliance で守る（Talos・Secure Malware Analytics）

Cisco Secure Web Appliance（前の名前は Web Security Appliance、WSA）は、社内の PC とインターネットの Web サイトのあいだに置く「プロキシ」の機器です。PC の Web のリクエストを WSA が代わりに受け取り、URL カテゴリー（サイトの種類）や Talos の Web の評価（WBRS）を見て止めたり、落とすファイルを AMP で調べたりしてから、インターネットに取りに行きます。このお題では、Identification Profile・Custom URL Category・Access Policy を設定し、PC の Web を WSA だけに通します。構築のお題 247、障害対応のお題 248（248-1〜248-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_SecureWeb.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「Secure Web 設定シート.xlsx」（書きこみ用。シートは 使い方・ポリシー・ACL とプロキシ・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 247 本社の Web を Cisco Secure Web Appliance で守る（Talos の URL カテゴリーと評価・Secure Malware Analytics） | 明示プロキシ、Identification Profile、Access Policy（URL カテゴリー・Custom URL Category・Web Reputation・AMP）、Commit、Web Tracking、accesslogs、FW で WSA だけに Web を許す | Secure Web Appliance（GUI と CLI）、Talos の評価、Catalyst（IOS）の ACL と NAT、Windows の PowerShell | ★★★ | 2 時間 |
| 248 障害対応 Secure Web | お題 247 を終えた本社に起きた 5 つの障害 | Identification Profile の並び、Custom URL Category の動作、FW の抜け道、Web Reputation と AMP、FW の ACL | ★★★ | 1.5 時間 |

## Cisco Secure Web Appliance のしくみ

### 明示プロキシ

- PC のブラウザーに「プロキシ サーバー：WSA の IP とポート（このお題では 10.247.10.30:3128）」を設定すると、PC は Web のリクエストをすべて WSA に送ります（明示プロキシ）。WSA が代わりに名前を引き、サイトに取りに行きます
- https のサイトは、PC が WSA に「CONNECT ホスト名:443」と頼み、WSA が中継します。このお題では https の中身は復号しないので、WSA が見られるのはホスト名だけです（URL カテゴリーと WBRS はホスト名で決まる。中のファイルは調べられない）
- PC からインターネットに直接出られると、プロキシを通らない抜け道になります。会社の FW では、インターネットへの Web を WSA だけに許します
- このラボでは、ブラウザーの代わりに PowerShell の `Invoke-WebRequest URL -Proxy http://10.247.10.30:3128` や `curl.exe -x http://10.247.10.30:3128 URL` を使います

### Identification Profile と Access Policy

- Identification Profile は「だれのリクエストか」を決めます。このお題では送信元のサブネットで決めます。上から順に見て、最初に当たったものになります。どれにも当たらないと Global Identification Profile です
- Access Policy は「何を許すか」です。メンバーに Identification Profile を選びます。上から順に見て、最初に当たった Access Policy の設定を使います。どれにも当たらないと Global Policy です
- Access Policy の中で見る順番は、URL Filtering（Custom URL Category → 定義済みの URL カテゴリー）→ Web Reputation → AMP です
- Custom URL Category は、自分で作るサイトの一覧です。Access Policy で Block（止める）・Allow（許す。そのあとの Web Reputation や AMP も調べない）・Monitor（決めずに、そのあとの Web Reputation なども調べる）を選びます（Cisco の文書 220557）。作っただけでは何もしません

### Web Reputation（WBRS）と AMP

- WBRS（Web-Based Reputation Score）は、Talos（Cisco の脅威インテリジェンス）がサイトにつけた評価で、-10〜+10 です。Access Policy の初めの設定は、-10〜-6.0 が Block、-5.9〜5.9 が Scan、6.0〜10 が Allow です（ユーザー ガイドの Web Reputation Filters）
- Scan のサイトから落とすファイルは、AMP（Advanced Malware Protection。File Reputation）で調べます。悪いと判定されたファイルは止まります
- 評価が低いが仕事で使うサイトは、Custom URL Category を作って Allow にします（広く入れると、本当に悪いサイトも通るので、ホスト名を狭く入れます）

### Commit

- GUI や CLI で変えた設定は、Commit するまで動きに反映されません。GUI の右上の Commit Changes（CLI の `commit`）で反映します

### 記録

- Web Tracking（GUI）：リクエストごとに、送信元・URL・Identification Profile・Access Policy・URL カテゴリー・WBRS・判定を見ます
- accesslogs（CLI の `tail accesslogs`・`grep "文字" accesslogs`）：1 行が 1 つのリクエストです。形は「時刻 経過 送信元 結果/コード バイト メソッド URL - 階層/サーバー MIME ACLタグ-Access Policy-Identification Profile-… <URL カテゴリーの略号,WBRS,…> -」（Cisco の文書 225832・221974）。ACL タグの例：BLOCK_WEBCAT（URL カテゴリーで止めた）・BLOCK_WBRS（評価で止めた）・BLOCK_CUSTOMCAT・ALLOW_CUSTOMCAT・ALLOW_WBRS・BLOCK_AMP_RESP（AMP で止めた）・DEFAULT_CASE（どの機能も止めなかった）

### サンドボックスでの操作

- WSA をクリックすると、右に「Secure Web Appliance の GUI」の画面が出ます。上に Commit Changes、タブは 概要・Network・Identification Profiles・Access Policies・Custom URL Categories・Web Tracking・Talos（実際の GUI を簡単にした画面です）
- WSA をダブルクリックすると CLI です。使えるのは `tail accesslogs`・`grep "文字" accesslogs`・`status`・`commit`・`clearchanges`・`help` だけです
- （シミュレーター）Talos の URL カテゴリーと WBRS はこのラボの値です（Talos タブ）。AMP は Secure Endpoint のお題と同じ架空の検体（invoice_2026.exe が悪い）で判定します。ブロックの画面の文言は実機の End-User Notification の画面をまねたものです。accesslogs の < > の中は最初の 2 つ（URL カテゴリーの略号・WBRS）だけを入れています

## お題 247 本社の Web を Cisco Secure Web Appliance で守る（Talos の URL カテゴリーと評価・Secure Malware Analytics）

本社（東京）の PC は、いまはインターネットの Web サイトに直接つないでいます（HQ-RT の ACL LAN-IN が PC の Web を許している）。この間に Cisco Secure Web Appliance（WSA）を入れ、PC の Web はすべて WSA を通します。WSA は初期設定のウィザードを終えたところで、ホスト名 wsa.minato.example、IP 10.247.10.30、DNS は 192.0.2.53、HTTP Ports to Proxy は 80 と 3128 です。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| HQ-RT（本社） | Gi0/0 | INET | 203.0.113.2/30（NAT の外側。既定ルートは 203.0.113.1） |
| HQ-RT | Gi0/1 | SW1 | 10.247.10.1/24（NAT の内側。ACL LAN-IN を in に） |
| PC01・PC02 | Ethernet0 | SW1 | 10.247.10.21（営業）・10.247.10.22（情報システムの管理者）。DNS は 192.0.2.53 |
| WSA | P1 | SW1 | 10.247.10.30（プロキシのポート 3128） |
| PUB-DNS | Ethernet0 | INET 側 | 192.0.2.53（news・partner・games・bad・vendor・dl の .example のゾーン） |
| WEB | Ethernet0 | INET 側 | 198.51.100.80（インターネットの Web サイトの代わり。名前ごとに別のサイト） |

### Web サイト（Talos の値はこのラボのもの）

| サイト | URL カテゴリー | WBRS | 期待する結果 |
| --- | --- | --- | --- |
| www.news.example | News | 7.4 | 見られる（Allow） |
| www.partner.example | Business and Industry | 5.2 | 見られる（Scan） |
| www.games.example | Games | 3.1 | 止まる（URL カテゴリー） |
| www.bad.example | Computers and Internet | -8.7 | 止まる（Web Reputation） |
| www.vendor.example | Business and Industry | -6.4 | 見られる（業者のサポートのサイト。Custom URL Category で Allow） |
| dl.example | Computers and Internet | -2.3 | invoice_2026.exe は止まる（AMP）、report_q3.pdf は落とせる |

### 要件

- WSA：Identification Profile ID.HQ（メンバー 10.247.10.0/24）
- WSA：Custom URL Category ALLOW-VENDOR（www.vendor.example）
- WSA：Access Policy AP.HQ（メンバー ID.HQ）。URL Filtering は Games を Block、ALLOW-VENDOR を Allow。Web Reputation と AMP は Global Policy のまま（使う）
- WSA：Commit Changes
- PC：Web は WSA を通す（このラボでは `-Proxy http://10.247.10.30:3128`）
- HQ-RT：LAN-IN で、インターネットへの Web（www・443）と DNS は WSA（10.247.10.30）だけに許す。PC から直接は出さない
- 上の表の「期待する結果」になる。Web Tracking と accesslogs で、どのポリシーのどの判定かを確かめる

### 進める順番

1. いまを見る：PC01 で `Invoke-WebRequest http://www.games.example -UseBasicParsing | Select-Object StatusCode`（直接見られる）
2. WSA の GUI：Identification Profiles → Custom URL Categories → Access Policies（AP.HQ を足して保存）
3. Commit の前に、PC01 から WSA 経由でゲームのサイトを見る（まだ見られる：Global Policy）→ Commit Changes
4. PC01 から WSA 経由で、表のサイトとファイルを試す（`-Proxy http://10.247.10.30:3128`。ファイルは `-OutFile` と `Test-Path`）
5. WSA：Web Tracking・CLI の `grep "AP.HQ" accesslogs`
6. HQ-RT：LAN-IN を作り直す（WSA だけ）→ PC01 から直接は出られない・WSA 経由は見られる・`show access-lists LAN-IN` の matches
7. HQ-RT：`copy running-config startup-config`

### つまずきやすい点

- GUI で設定しても、Commit するまでは動きが変わりません
- Identification Profile や Access Policy は上から順です。広いメンバーのものを上に置くと、下のものに当たらなくなります
- Custom URL Category を作っただけでは何もしません。Access Policy で Allow（や Block）を選びます。Monitor だと、そのあと Web Reputation で止まります
- FW で PC の Web を許したままだと、プロキシを通らない抜け道になります
- WSA 自身がインターネットに出られないと（FW・DNS）、WSA は「This Page Cannot Be Displayed」を返します

### 考えてみよう

答えは「解答例」タブにあります。

1. https のサイトで、WSA がホスト名しか見られないのはなぜでしょう。中のファイルまで調べるには、何が必要でしょう
2. 評価の低い業者のサイトを、Web Reputation の範囲を変えて（Block を -7.0 にするなど）通すのは、よい方法でしょうか
3. PC のプロキシの設定だけで、FW の ACL を変えないと、何が困るでしょう
4. Access Policy の Custom URL Category を Allow にすると、そのサイトから落とすファイルは AMP で調べられるでしょうか

### 変更課題

情報システムの管理者の PC02（10.247.10.22）だけは、ゲームのサイトを見られるようにすることになりました（調べもののため）。

- WSA：Identification Profile ID.IT（メンバー 10.247.10.22）を ID.HQ より上に足す
- WSA：Access Policy AP.IT（メンバー ID.IT）を AP.HQ より上に足す。URL Filtering は Games を Monitor、ALLOW-VENDOR を Allow
- Commit。PC02 はゲームのサイトが見られ（AP.IT）、PC01 は止まったまま（AP.HQ）

### 確かめる項目

確かめる項目は「試験項目一覧\_SecureWeb.xlsx」のお題 247 のシートにあります。

## お題 248 障害対応 Secure Web

お題 247 を終えた本社で、5 つの障害の申告がありました。どれも、お題 247 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

Web の障害では、まず PC で WSA 経由のリクエストを試し、WSA の Web Tracking（または accesslogs）で「どの Identification Profile・Access Policy に当たり、どのタグで決まったか」を見ます。記録がなければ、WSA を通っていません。

### 248-1 営業の PC からも、ゲームのサイトが見られる

> 営業部から：「PC01 でゲームのサイトが見られてしまう。先週までは止まっていた」。情報システムのメモ：「先週、管理者の PC02 だけゲームのサイトを見られるようにした（ID.IT と AP.IT を足した）」

ヒント：Web Tracking で PC01 のリクエストの Identification Profile と Access Policy を見ます。

### 248-2 業者のサポートのサイトが見られない

> 購買部から：「業者のサポートのサイト（www.vendor.example）が This Page Cannot Be Displayed になる」。情報システムのメモ：「ALLOW-VENDOR は作ってある。Access Policy の設定も見直した」

ヒント：`grep "vendor" accesslogs` の ACL タグと、AP.HQ の Custom URL Category の動作を見ます。

### 248-3 WSA に記録がないのに、ゲームのサイトを見ている PC がある

> セキュリティの担当から：「ファイアウォールのログで、PC01 からゲームのサイトへの通信が見つかった。WSA の Web Tracking には記録がない」。ネットワークの担当のメモ：「先月、HQ-RT の ACL を作り直した」

ヒント：PC01 から `-Proxy` を付けずに試し、HQ-RT の `show access-lists LAN-IN` を見ます。

### 248-4 評価の悪いサイトが見られ、悪いファイルも落とせる

> セキュリティの担当から：「PC02 が www.bad.example につながっていた。dl.example から invoice_2026.exe も落とせた」。情報システムのメモ：「前に AP.HQ でサイトが見られないと言われ、AP.HQ の設定をいくつか変えた」

ヒント：Web Tracking の判定のタグと WBRS、AP.HQ の Web Reputation と AMP を見ます。

### 248-5 http のサイトだけ見られない

> 社員から：「https のサイトは見られるが、http のサイトは全部 This Page Cannot Be Displayed になる」。ネットワークの担当のメモ：「HQ-RT の ACL を見直して、使っていない行を消した」

ヒント：accesslogs の結果のコードと、HQ-RT の LAN-IN の WSA の行を見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_SecureWeb.xlsx」のお題 248 のシートにあります。どの障害でも、最後に PC01 から WSA 経由でニュースが見られ、ゲームのサイトが止まり、PC から直接は出られないことを確かめます。
