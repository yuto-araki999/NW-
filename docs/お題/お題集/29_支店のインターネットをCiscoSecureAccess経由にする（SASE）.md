# 支店のインターネットを Cisco Secure Access 経由にする（SASE）

SASE（Secure Access Service Edge）は、拠点や在宅の通信を、クラウドのセキュリティ（SSE：Web のフィルター・DNS のセキュリティ・クラウドのファイアウォール・ゼロトラストのアクセスなど）に通して守る考え方です。拠点のルーターは、インターネットに直接出る代わりに、クラウドのデータセンターに IPsec のトンネルを張り、通信をトンネルに通します。このお題では Cisco Secure Access（Cisco の SSE）を使い、支店のルーターからトンネルを張って、ギャンブルのサイトなどをクラウドのルールで止めます。構築のお題 241、障害対応のお題 242（242-1〜242-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_SASE.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「SASE 設定シート.xlsx」（書きこみ用。シートは 使い方・トンネル・ルール・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 241 支店のインターネットを Cisco Secure Access 経由にする（SASE） | ネットワーク トンネル グループ、IKEv2 の IPsec トンネル（トンネル ID・パスフレーズ）、PBR で LAN の通信をトンネルへ、Internet Access のルール（カテゴリ・宛先リスト・IP とポート）、DNS のブロック ページ | Cisco Secure Access（ダッシュボード）、Catalyst（IOS）の IKEv2・VTI・PBR、Windows の Resolve-DnsName | ★★★ | 2 時間 |
| 242 障害対応 SASE | お題 241 を終えた支店に起きた 5 つの障害 | トンネル ID、パスフレーズ、ip policy route-map、PC の DNS、ルールの順番 | ★★★ | 1.5 時間 |

## Cisco Secure Access のしくみ

### ネットワーク トンネル グループ

- 拠点からのトンネルは、ダッシュボードの Connect → Network Connections → Network Tunnel Groups で作ります。グループには、名前・パスフレーズ（事前共有鍵）・ルーティング（拠点の LAN の IP 範囲）を入れます
- トンネル ID は `名前@組織 ID-sse.cisco.com` の形です（このお題では br-osaka@8195165-622405748-sse.cisco.com）。ルーターは、この ID を IKEv2 の自分の ID（`identity local email`）として送ります。Secure Access は、ID とパスフレーズでどのグループかを見分けます
- トンネルの宛先は、Secure Access のデータセンターの IP です（このお題では東京の 198.18.10.10。ラボ用の値）
- 作ったばかりのグループは、つながるまで「つながっていない」状態です。ルーターの設定ができてトンネルがつながると、ダッシュボードの表示が変わります

### 支店のルーター（IOS）の設定

Cisco の手順（Configure Tunnels with Cisco ISR）の形です。

- IKEv2：proposal（`encryption aes-gcm-256`・`prf sha256`・`group 19 20`）→ policy（`match address local` WAN の IP）→ keyring（peer の address にデータセンターの IP、`pre-shared-key` にパスフレーズ）→ profile（`match identity remote address` データセンターの IP、`identity local email` トンネル ID、`authentication` は pre-share、`dpd 10 2 periodic`）
- IPsec：`crypto ipsec transform-set sse-ts esp-gcm 256`（mode tunnel）→ `crypto ipsec profile sse`（transform-set と ikev2-profile）
- `interface Tunnel1`：`tunnel source` WAN の IF、`tunnel mode ipsec ipv4`、`tunnel destination` データセンターの IP、`tunnel protection ipsec profile sse`、`ip tcp adjust-mss 1350`。トンネルには NAT のコマンドを入れません
- PBR：拡張 ACL（LAN → any）を route-map で `set interface Tunnel1` にして、LAN の IF に `ip policy route-map`。WAN の IF から出るトンネル自体（IKE と ESP）は、ふつうのルーティング（既定ルート）で出ます

### ルール（Internet Access）

- ルールは上から順に見て、最初に当たったルールの動作（Block・Allow）になります。いちばん下に、どれにも当たらないときの既定のルールがあります
- 宛先の種類：カテゴリ（Gambling など）・宛先リスト（ドメインの一覧）・IP とポート（ファイアウォール）・すべて
- カテゴリと宛先リストは DNS で判定します。PC が Secure Access のリゾルバー（208.67.222.222・208.67.220.220）に聞くと、ブロックのときはブロック ページのアドレスが返ります（宛先リスト 146.112.61.104、コンテンツ カテゴリ 146.112.61.106。Cisco の文書の値）
- ルールが当たるのは、トンネルを通ってきた通信（グループの IP 範囲から）だけです。トンネルの外から直接リゾルバーに聞いても、ルールは当たりません
- 結果は Activity Search（記録）で見られます。どの ID（トンネル グループ）・どのドメイン・どのルール・Blocked か Allowed か

### トンネルが落ちたとき

- PBR の `set interface Tunnel1` は、Tunnel1 が down だと使われず、ふつうのルーティング（既定ルート）で出ます。支店はインターネットを使えますが、Secure Access を通らないので、ルールが効きません（フェイル オープン）
- インターネットを止めてでも守りたいときは、トンネルが落ちたら捨てる設定（たとえば route-map で `set interface Tunnel1 Null0`）を考えます（このお題では入れません）

### サンドボックスでの操作

- SSE（Secure Access のデータセンター）をクリックすると、右に「Secure Access のダッシュボード」の画面が出ます。タブは 概要・Network Tunnel Groups・Internet Access のルール・宛先リスト・Activity Search（実際のダッシュボードを簡単にした画面です）
- SSE はクラウドのサービスなので、コンソールはありません。確かめるのは BR-RT（`show crypto ikev2 sa`・`show crypto ipsec sa`・`show ip interface brief`・`show route-map`・`show ip policy`・`show logging`）と PC01（`Resolve-DnsName`・`Invoke-WebRequest`・`Test-NetConnection`）です
- ブロック ページの中身は、サンドボックスの注記です（実機の文は再現していません）。Web のフィルター（プロキシ）・ゼロトラストのアクセス（ZTNA）・BGP のルーティングは入れていません

## お題 241 支店のインターネットを Cisco Secure Access 経由にする（SASE）

大阪支店（BR-RT・PC01）は、インターネットに直接出ています（BR-RT の NAT）。会社は Cisco Secure Access を契約しました（組織 ID 8195165-622405748、東京のデータセンター 198.18.10.10）。支店の通信を Secure Access に通し、ギャンブルのサイトと、会社が決めたサイト（games.example）を止めます。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| BR-RT（支店） | Gi0/0 | INET | 203.0.113.2/30（NAT の外側。既定ルートは 203.0.113.1） |
| BR-RT | Gi0/1 | PC01 | 10.20.10.1/24 |
| PC01 | Ethernet0 | BR-RT | 10.20.10.21（Windows 11。DNS は 208.67.222.222） |
| INET（インターネット） | Gi0/0・Gi0/1・Gi0/2 | BR-RT・SSE・SW-NET | 203.0.113.1/30・198.18.10.1/24・192.0.2.1/24 |
| SSE（Secure Access 東京） | Gi0/0 | INET | 198.18.10.10（データセンターの IP。リゾルバー 208.67.222.222・208.67.220.220） |
| PUB-DNS | — | SW-NET | 192.0.2.53（example.com・casino.example・games.example） |
| WEB・CASINO | — | SW-NET | 192.0.2.80（www.example.com）・192.0.2.81（casino.example・games.example） |

トンネル グループの名前は BR-OSAKA、パスフレーズは Lab2026SseTunnelKey01（ラボ用の値）。BR-RT は enable のパスワードなし。

### 要件

- SSE：ネットワーク トンネル グループ BR-OSAKA（パスフレーズ、ルーティング 10.20.10.0/24）。トンネル ID とデータセンターの IP を控える
- BR-RT：IKEv2 と IPsec と Tunnel1（上の「支店のルーターの設定」の形。Tunnel1 のアドレスは 169.254.0.10/30）。`show crypto ikev2 sa` が READY、ダッシュボードが接続済み
- BR-RT：PBR で、LAN（10.20.10.0/24）からの通信を Tunnel1 に通す
- SSE：ルール「Block Gambling」（カテゴリ Gambling を Block）と「Block Destinations」（宛先リスト Blocked Destinations を Block）。宛先リストに games.example
- PC01：casino.example は 146.112.61.106、games.example は 146.112.61.104 のブロック ページ、www.example.com（192.0.2.80）は見える。Activity Search に Blocked の記録
- BR-RT の設定を保存する

### 進める順番

1. いまを見る：PC01 で `Resolve-DnsName casino.example`・`Invoke-WebRequest http://casino.example`（開ける）
2. SSE の Network Tunnel Groups で BR-OSAKA を追加 → トンネル ID を見る
3. BR-RT に IKEv2・IPsec・Tunnel1 → `show crypto ikev2 sa`・`show crypto ikev2 profile`・`show ip interface brief`、ダッシュボードの状態
4. BR-RT に PBR → `show route-map`・`show ip policy`、PC01 から www.example.com
5. SSE にルールと宛先リスト → PC01 で `Resolve-DnsName`・`Invoke-WebRequest`、SSE の Activity Search
6. BR-RT で `copy running-config startup-config`

### つまずきやすい点

- トンネル ID は 1 文字でもちがうと、IKE が `Auth exchange failed` で止まります。ダッシュボードからコピーして貼ります
- パスフレーズは、ダッシュボードとルーターの keyring で同じにします。ダッシュボードで変えたら、ルーターも変えます
- トンネルができても、PBR（LAN の IF の `ip policy route-map`）がないと、LAN の通信はトンネルを通りません
- トンネルが落ちると、PBR は使われずに直接インターネットに出ます（フェイル オープン）。ダッシュボードの状態を見張ります
- PC の DNS が Secure Access のリゾルバーでないと、DNS のブロック（カテゴリ・宛先リスト）が効きません
- ルールは上から順です。上に Allow（すべて）を置くと、下の Block には届きません

### 考えてみよう

答えは「解答例」タブにあります。

1. ルーターのトンネルの ID を、IP アドレスではなくメールの形（トンネル ID）にするのはなぜでしょう。支店の回線の IP が変わると、どうなるでしょう
2. トンネルが落ちたときに直接インターネットに出る（フェイル オープン）のと、止める（フェイル クローズ）のでは、それぞれ何がよくて、何が困るでしょう
3. DNS のブロックだけでは止められない通信には、どんなものがあるでしょう（IP アドレスで直接つなぐ、など）。何を足すとよいでしょう
4. Tunnel1 に `ip tcp adjust-mss 1350` を入れるのはなぜでしょう

### 変更課題

取引先のサーバー 192.0.2.80 の管理画面（HTTPS、TCP 443）に、支店から入らないようにします（Web の 80 は使います）。

- SSE：ルール「Block WEB 443」（IP とポート：192.0.2.80/32、TCP 443、Block）を足す
- PC01：`Test-NetConnection 192.0.2.80 -Port 443` が失敗し、`-Port 80` は成功する

### 確かめる項目

確かめる項目は「試験項目一覧\_SASE.xlsx」のお題 241 のシートにあります。

## お題 242 障害対応 SASE

お題 241 を終えた支店で、5 つの障害の申告がありました。どれも、お題 241 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

SASE の障害では、まずトンネル（BR-RT の `show crypto ikev2 sa`・`show logging`、ダッシュボードの状態とトンネル ID が合わない接続）、次に通信がトンネルを通っているか（`show ip policy`・`show route-map` のヒット数）、最後に DNS とルール（PC の `Get-DnsClientServerAddress`・`Resolve-DnsName`、Activity Search のルール）を見ます。

### 242-1 支店のトンネルがつながらない（ダッシュボードが未接続）

> 監査から：「大阪支店の PC01 から casino.example が開けた」。ダッシュボードの BR-OSAKA は未接続のまま。前任者のメモ：「BR-RT の設定は、ダッシュボードのトンネル ID を見ながら手で打った」

ヒント：ダッシュボードの Network Tunnel Groups の下に、合わない接続が出ていないか見ます。BR-RT の `show running-config | include identity local` と比べます。

### 242-2 パスフレーズを変えたら、トンネルが落ちた

> 監視から：「ダッシュボードの BR-OSAKA が未接続になった。支店はインターネットを使えているが、ブロックのルールが効いていない」。情報システムのメモ：「定期の作業で、ダッシュボードの BR-OSAKA のパスフレーズを変えた」

ヒント：BR-RT の `show logging` と、keyring のパスフレーズを見ます。新しいパスフレーズは Lab2026SseTunnelKey02 です。

### 242-3 ギャンブルのサイトが、支店から見えてしまう

> 監査から：「大阪支店の PC01 から casino.example が開けた。ブロックのルールは入っているはず」。ダッシュボードの BR-OSAKA は接続済み

ヒント：トンネルはつながっています。LAN の通信がトンネルに入っているかを、BR-RT の `show ip policy` と `show route-map` のヒット数で見ます。

### 242-4 PC01 だけ、ブロックのルールが効かない

> 監査から：「PC01 から casino.example が開ける。同じ支店のほかの PC はブロック ページになる」。PC01 は先週入れ替えたばかり

ヒント：PC01 の `Get-DnsClientServerAddress` と、Activity Search に PC01 の問い合わせがあるかを見ます。

### 242-5 ギャンブルのブロックが効かなくなった

> 監査から：「昨日から、支店で casino.example が開ける。ブロック ページにならない」。セキュリティの担当のメモ：「昨日、新しいサイトの検証のために Allow のルールを足した」

ヒント：ルールの順番と、Activity Search で casino.example がどのルールに当たったかを見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_SASE.xlsx」のお題 242 のシートにあります。どの障害でも、最後に PC01 で `Resolve-DnsName casino.example` がブロック ページ（146.112.61.106）になり、ダッシュボードの BR-OSAKA が接続済みであることを確かめます。
