## Cisco Secure Web Appliance（お題 247・248）で使う画面とコマンド

WSA（Cisco Secure Web Appliance。前の名前は Web Security Appliance）をクリックすると、右に「Secure Web Appliance の GUI」の画面が出ます（実際の GUI を簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目はちがいます）。WSA をダブルクリックすると CLI です。

GUI の画面（WSA）：

| タブ | できること |
| --- | --- |
| 上の帯 | Uncommitted Changes（反映していない変更がある）／No Changes Pending。Commit Changes で反映、Abandon Changes で取り消す |
| 概要 | ホスト名・IP・DNS・Web Proxy（HTTP Ports to Proxy）・処理したリクエストの数 |
| Network | Web Proxy Settings の HTTP Ports to Proxy（初めは 80, 3128） |
| Identification Profiles | 送信元のサブネットで「だれか」を決める。足す（いちばん上にも）・メンバーを変える・上へ／下へ・消す。どれにも当たらないと Global Identification Profile |
| Access Policies | メンバー（Identification Profile）、URL Filtering（定義済みの URL カテゴリーの Monitor・Block、Custom URL Category の Block・Allow・Monitor）、Web Reputation と AMP（Use Global Policy settings・Enabled・Disabled）。上へ／下へ。どれにも当たらないと Global Policy |
| Custom URL Categories | 自分で作るサイトの一覧（ホスト名か、.vendor.example のようなドメイン） |
| Web Tracking | リクエストごとの 送信元・URL・Identification Profile・Access Policy・URL カテゴリー・WBRS・判定（ACL タグ）・AMP |
| Talos | サイトごとの URL カテゴリーと WBRS（このラボの値） |

覚えておくこと：

- 設定は Commit するまで動きに反映されません
- Identification Profile も Access Policy も上から順に見て、最初に当たったものを使います
- Access Policy の中は URL Filtering（Custom → 定義済み）→ Web Reputation → AMP の順です。Custom URL Category の Allow は、そのあとのフィルターとマルウェアのスキャンを飛ばします。Monitor は、そのあとも調べます（Cisco の文書 220557）
- Web Reputation の初めの範囲：-10〜-6.0 Block、-5.9〜5.9 Scan、6.0〜10 Allow
- https は復号しないと、CONNECT のホスト名しか見えません（中のファイルは AMP で調べられない）
- PC からインターネットへの Web は、会社の FW で止めます（プロキシを通らない抜け道をなくす）

CLI（WSA）：

| コマンド | すること・見ること |
| --- | --- |
| tail accesslogs [行数] | accesslogs の最後の行（実機は Ctrl-C まで出し続ける。このラボは最後の行を出して止まる） |
| grep "文字" accesslogs | accesslogs から探す。`grep "AP.HQ" accesslogs`・`grep "BLOCK_" accesslogs`・`grep "10.247.10.21" accesslogs` |
| commit | 変更を反映する（GUI の Commit Changes と同じ） |
| clearchanges | 反映していない変更を取り消す |
| status | Web Proxy のポート・Identification Profile と Access Policy の並び・反映していない変更があるか |
| version・help | 版・このラボで使えるコマンドの一覧 |

accesslogs の読み方（Cisco の文書 225832・221974 の形）：

- `時刻 経過(ms) 送信元 結果/コード バイト メソッド URL - 階層/サーバー MIME ACLタグ-Access Policy-Identification Profile-NONE-NONE-NONE-DefaultGroup-NONE <略号,WBRS,…> -`
- 結果/コード：TCP_DENIED/403（止めた）・TCP_MISS/200（取ってきた）・CONNECT tunnel://ホスト:443/（https）
- ACL タグ：BLOCK_WEBCAT（URL カテゴリー）・BLOCK_CUSTOMCAT・BLOCK_WBRS（評価）・BLOCK_AMP_RESP（AMP）・ALLOW_CUSTOMCAT・ALLOW_WBRS・DEFAULT_CASE（どの機能も止めなかった）。タグのあとの数字は気にしなくてよい
- `< >` の最初は URL カテゴリーの略号（IW_news・IW_game など。C_ で始まるのは Custom URL Category）、次が WBRS（ns は評価なし）

PC（Windows の PowerShell）：

| コマンド | すること・見ること |
| --- | --- |
| Invoke-WebRequest URL -Proxy http://10.247.10.30:3128 -UseBasicParsing \| Select-Object StatusCode | WSA 経由で見る（200 なら見られた。止められると This Page Cannot Be Displayed の文がエラーに出る） |
| Invoke-WebRequest https://… -Proxy … | https。止められると The remote server returned an error: (403) Forbidden. |
| Invoke-WebRequest URL -Proxy … -OutFile パス → Test-Path パス | ファイルを落として、できたか（False なら止まった） |
| Invoke-WebRequest URL -UseBasicParsing（-Proxy なし） | 直接出られるか（FW の抜け道がないか） |
| curl.exe -x http://10.247.10.30:3128 URL | WSA 経由。返ってきた HTML（ブロックの画面）をそのまま見る |

HQ-RT（IOS）：`show access-lists LAN-IN`（WSA の行の matches・PC の行が残っていないか）。行を消すのは `ip access-list extended LAN-IN` → `no 番号`、間に足すのは `15 permit …` のように番号を付けます。

（シミュレーター）Talos の URL カテゴリーと WBRS はこのラボの値です。AMP は Secure Endpoint のお題と同じ架空の検体で判定します（本物のマルウェアや EICAR の文字列は使っていません）。ブロックの画面の文言は実機の End-User Notification の画面をまねたものです。accesslogs の < > の中は最初の 2 つだけを入れています。Decryption Policies（https の復号）・認証（ユーザー名でのポリシー）・WCCP や PAC での自動の転送・Application Visibility and Control・Data Security は入れていません。
