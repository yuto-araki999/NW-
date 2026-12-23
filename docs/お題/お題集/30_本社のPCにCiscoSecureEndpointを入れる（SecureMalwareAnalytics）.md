# 本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics）

Cisco Secure Endpoint（前の名前は AMP for Endpoints）は、PC やサーバーに入れる「コネクター」と、クラウドの「コンソール」で動く、端末のセキュリティ（EDR）です。コネクターは、PC にできたファイルの SHA-256 をクラウドに問い合わせて、悪いファイルを隔離し、悪い宛先への接続を止め、何が起きたかをコンソールに送ります。Cisco Secure Malware Analytics（前の名前は Threat Grid）は、怪しいファイルを安全な場所で動かして、どんな動きをするかを調べるサービスです。このお題では、本社の PC にコネクターを入れ、会社の FW の許可、ポリシー、分離までを作ります。構築のお題 243、障害対応のお題 244（244-1〜244-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_SecureEndpoint.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「Secure Endpoint 設定シート.xlsx」（書きこみ用。シートは 使い方・FW の許可・ポリシーと一覧・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 243 本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics で解析） | 会社の FW（ACL）でクラウドへの TCP 443 を許可、Outbreak Control の一覧、Windows のポリシー（Files・Network・除外・分離）、グループ、コネクターのインストール、隔離・DFC・ファイル解析・分離 | Secure Endpoint（コンソール）、Secure Malware Analytics、Catalyst（IOS）の拡張 ACL、Windows の PowerShell（Invoke-WebRequest・Get-Service・Get-FileHash・Test-NetConnection） | ★★★ | 2 時間 |
| 244 障害対応 Secure Endpoint | お題 243 を終えた本社に起きた 5 つの障害 | ACL の順番、グループとポリシー、一覧の選び忘れ、除外、IP Allow の一覧 | ★★★ | 1.5 時間 |

## Cisco Secure Endpoint のしくみ

### コネクターとクラウド

- コネクターは、クラウドのいくつかのサーバーに TCP 443 でつなぎます。アジア太平洋・日本・中国（APJC）の組織では、cloud-ec-asn.apjc.amp.cisco.com・cloud-ec-est.apjc.amp.cisco.com・enrolment.apjc.amp.cisco.com（ファイルの判定と登録）、console・mgmt・intake（イベント）・policy（ポリシー）の .apjc.amp.cisco.com などです（Cisco の文書 118121「Required Server Addresses for Proper Cisco Secure Endpoint & Malware Analytics Operations」）。会社の FW では、これらへの TCP 443 を許可します
- コネクターがクラウドに届かないと、コンソールには「つながっていない」と出ます。PC は最後に受け取ったポリシーで動き続けますが、クラウドに判定を聞けないので、クラウドだけが知っている悪いファイルは見逃します。イベントは PC にためておき、つながったときに送ります
- Windows のサービスの名前は CiscoAMP です（コネクターの 7.4.1 から、名前に版の数字が付かなくなりました。Cisco の文書 217139）。`Get-Service CiscoAMP` で動いているかを見ます

### ポリシー・グループ・インストーラー

- Windows のポリシーには、Modes and Engines・Exclusions・Proxy・Outbreak Control・Product Updates・Advanced Settings などの項目があります（Cisco の文書 215385）
- Modes and Engines の Files は、ファイルの SHA-256 を調べるいちばん大事なしくみです。Quarantine（隔離する）か Audit（記録だけ）を選びます。Network は Device Flow Correlation（DFC）で、PC の接続を見張ります。Block（止める）か Audit（記録だけ）を選びます
- コンピューターは 1 つのグループに入り、グループごとに Windows のポリシーを 1 つ決めます。初めからある Audit のグループは、記録だけのポリシーです
- インストーラーは、コンソールの Management → Download Connector で、グループを選んで取ってきます。ファイルの名前は amp_グループ名.exe の形で、入れた PC はそのグループに入ります。画面を出さずに入れるときは `/S` を付けます（Cisco の文書の例は `/R /S`。文書 213690・215704）

### Outbreak Control の一覧

- Custom Detections - Simple：SHA-256 の一覧。ここに入れたファイルは、クラウドの判定に関係なく悪いファイルとして扱います
- Network - IP Block & Allow Lists：DFC で使う IP の一覧。IP・CIDR・ポート付き（192.0.2.15:80 など）で書けます。IP Allow の一覧に入れた宛先は、IP Block の一覧より優先して止めません。Isolation IP Allow の一覧は、分離中にも通す宛先で、ポートは書けません（Cisco の文書 217750）
- 一覧は作っただけでは効きません。ポリシーの Outbreak Control で、使う一覧を選びます

### 分離（Endpoint Isolation）

- コンソールの Computers で Start Isolation を押すと、その PC はネットワークから切り離されます。クラウドとの通信は止まらないので、コンソールから見張り、止めることができます（ポリシーの Advanced Settings → Endpoint Isolation で有効にしておきます）
- 分離中でも通したい宛先は、Isolation IP Allow の一覧に入れます
- PC がクラウドとつながらなくなって、コンソールから止められないときは、コンソールの Computers に出る Unlock Code を使い、PC で `sfc.exe -n Unlock Code`（C:\Program Files\Cisco\AMP\版 のフォルダー）を実行します。5 回まちがえると 30 分待ちます（Cisco の文書 218064）

### Secure Malware Analytics でファイルを調べる

- クラウドの判定がまだない（Unknown）ファイルは、そのまま残ります。怪しいときは、コンソールの File Analysis から Secure Malware Analytics に送り、どんな動きをするか（Threat Score と見つかった動き）を見ます
- 悪いと判断したら、SHA-256 を Custom Detections - Simple の一覧に足します。すでに PC にあるファイルは、Computers の Scan（Flash Scan）で見つけて隔離します

### サンドボックスでの操作

- SECURE-ENDPOINT（クラウド）をクリックすると、右に「Secure Endpoint のコンソール」の画面が出ます。タブは 概要・Computers・Groups・Policies・Outbreak Control・Download Connector・Events・File Analysis（実際のコンソールを簡単にした画面です）
- クラウドなのでコンソール（CLI）はありません。確かめるのは HQ-RT（`show access-lists`）と PC（`Get-Service CiscoAMP`・`Test-NetConnection`・`Invoke-WebRequest`・`Test-Path`・`Get-FileHash`）です
- 検体は、このラボの架空のファイルです（dl.example の invoice_2026.exe・setup_viewer.exe・report_q3.pdf）。本物のマルウェアや EICAR の文字列は使っていません
- （シミュレーター）コネクターは、ポリシーの変更を次の通信のときにすぐ受け取ります（実機は決まった間隔か、手で同期します）。Secure Malware Analytics の解析もすぐ終わります。イベントの名前は日本語にしています。ダウンロードの URL はこのラボの形です

## お題 243 本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics で解析）

本社（東京）の PC01・PC02 に、Cisco Secure Endpoint のコネクターを入れます。組織のクラウドは APJC です（このラボでは 198.18.20.10。名前は PUB-DNS に登録済み）。本社の出口の HQ-RT は、ACL LAN-IN で業務で使う宛先だけを通しています。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| HQ-RT（本社） | Gi0/0 | INET | 203.0.113.2/30（NAT の外側。既定ルートは 203.0.113.1） |
| HQ-RT | Gi0/1 | SW1 | 10.243.10.1/24（ACL LAN-IN が in） |
| PC01・PC02 | Ethernet0 | SW1 | 10.243.10.21・10.243.10.22（Windows 11。DNS は 192.0.2.53） |
| INET（インターネット） | Gi0/0〜Gi0/3 | HQ-RT・SECURE-ENDPOINT・SW-NET・C2 | 203.0.113.1/30・198.18.20.1/24・192.0.2.1/24・198.51.100.1/24 |
| SECURE-ENDPOINT（クラウド） | Ethernet0 | INET | 198.18.20.10（APJC のサーバーの名前はすべてこのアドレス。ラボの値） |
| PUB-DNS・DL | Ethernet0 | SW-NET | 192.0.2.53（apjc.amp.cisco.com・dl.example）・192.0.2.80（dl.example。ファイルの置き場） |
| C2 | Ethernet0 | INET | 198.51.100.66（SaaS のアドレス帯にまぎれた、攻撃者のサーバー） |

いまの LAN-IN：10 DNS（192.0.2.53）、20・30 192.0.2.0/24 の 80・443、40 198.51.100.0/24 の 443、50 deny ip any any log。

### 要件

- HQ-RT：LAN-IN に、10.243.10.0/24 から 198.18.20.0/24 への TCP 443 を、deny（50 番）の前に足す
- コンソール（Outbreak Control）：Custom Detections - Simple の一覧 TOKYO-SCD、IP Block の一覧 TOKYO-IP-BLOCK（198.51.100.66）、Isolation IP Allow の一覧 TOKYO-ISO-ALLOW（192.0.2.53）
- コンソール（Policies）：Windows のポリシー TOKYO-PC（Protect をもとに）。Files は Quarantine、Network は Block、Custom Detections - Simple は TOKYO-SCD、IP Block は TOKYO-IP-BLOCK、Endpoint Isolation を有効（Isolation IP Allow は TOKYO-ISO-ALLOW）、除外（パス）C:\BizApp\cache\（業務アプリのキャッシュ）
- コンソール（Groups）：グループ TOKYO-PC（Windows のポリシー TOKYO-PC）
- PC01・PC02：Download Connector の TOKYO-PC のインストーラーを入れる。`Get-Service CiscoAMP` が Running、Computers に 2 台（接続中・TOKYO-PC）
- PC01：dl.example の invoice_2026.exe を落とすと、すぐ隔離される（report_q3.pdf は残る）
- PC02：`Test-NetConnection 198.51.100.66 -Port 443` が失敗し、Events に DFC の記録
- setup_viewer.exe（クラウドの判定なし）を Secure Malware Analytics で解析し、TOKYO-SCD に足して、PC01 の Scan で隔離する
- PC02 を分離して dl.example に届かないことを見て、分離を止める

### 進める順番

1. いまを見る：PC01 で `Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443`（失敗）、HQ-RT で `show access-lists LAN-IN`
2. HQ-RT：`ip access-list extended LAN-IN` → `45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443` → もう一度 PC01 から確かめる
3. コンソール：Outbreak Control の一覧 → Policies（TOKYO-PC）→ Groups（TOKYO-PC）
4. コンソール：Download Connector で TOKYO-PC → PC01・PC02 で `Invoke-WebRequest URL -OutFile amp_TOKYO-PC.exe`・`.\amp_TOKYO-PC.exe /R /S`・`Get-Service CiscoAMP` → Computers
5. PC01：`Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -OutFile C:\Users\admin\Downloads\invoice_2026.exe`・`Test-Path`、コンソールの Events
6. PC02：`Test-NetConnection 198.51.100.66 -Port 443`、Events
7. PC01：setup_viewer.exe を落とす・`Get-FileHash … | Format-List` → File Analysis で解析 → TOKYO-SCD に SHA-256 → Computers の Scan → `Test-Path`
8. Computers：PC02 を Start Isolation → PC02 で `Test-NetConnection dl.example -Port 80`（失敗）→ Stop Isolation
9. HQ-RT で `copy running-config startup-config`

### つまずきやすい点

- ACL は上から順です。許可を deny の後ろに足すと、効きません（番号を付けて前に入れます）
- インストーラーはグループごとです。ちがうグループのインストーラーを使うと、そのグループのポリシーで動きます
- 一覧は作っただけでは効きません。ポリシーで選びます
- 一覧に SHA-256 を足しても、PC にすでにあるファイルはすぐには消えません。Scan で見つけます
- 除外を広くすると（たとえば C:\Users\）、そこにできたファイルを全部見逃します
- IP Allow の一覧は IP Block の一覧より強いです。広い範囲を Allow に入れると、Block が効かなくなります
- Get-FileHash の表は長い SHA-256 を途中で切ります。`| Format-List` で全部を見ます

### 考えてみよう

答えは「解答例」タブにあります。

1. コネクターがクラウドにつながらないと、どんな困ったことが起きるでしょう。会社の FW の許可を、宛先の IP ではなく名前で決めたいのはなぜでしょう
2. 新しく入れる PC は、まず Audit のグループで様子を見ることがあります。よいところと、気をつけることは何でしょう
3. Endpoint Isolation で PC を切り離しても、クラウドとの通信は止めないのはなぜでしょう
4. 「クラウドの判定がない」ファイルが残るのは、なぜでしょう。どんなときに Secure Malware Analytics に送るとよいでしょう

### 変更課題

業務アプリのベンダーから、更新のファイルを置くサーバー 198.51.100.20 の TCP 443 だけは、どんな判定でも止めないでほしいと言われました。

- コンソール：IP Allow の一覧 TOKYO-IP-ALLOW（198.51.100.20:443）を作り、ポリシー TOKYO-PC の IP Allow に選ぶ
- 198.51.100.66 への接続は、引き続き止まる

### 確かめる項目

確かめる項目は「試験項目一覧\_SecureEndpoint.xlsx」のお題 243 のシートにあります。

## お題 244 障害対応 Secure Endpoint

お題 243 を終えた本社で、5 つの障害の申告がありました。どれも、お題 243 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

Secure Endpoint の障害では、まずコネクターがクラウドとつながっているか（コンソールの Computers、PC の `Get-Service CiscoAMP`・`Test-NetConnection 名前 -Port 443`、会社の FW）、次にその PC のグループとポリシー（Files・Network のモード、選んだ一覧、除外）、最後に一覧の中身と Events を見ます。

### 244-1 悪いファイルが消えず、コンソールにも何も出ない

> 利用者から：「PC01 で、取引先から来たリンクの invoice_2026.exe を落としたら、そのまま残っている」。コンソールの Events には何も出ていない。ネットワークの担当のメモ：「昨日、HQ-RT の LAN-IN を整理して入れ直した」

ヒント：Computers の「最後の連絡」と、PC01 からクラウドの名前への TCP 443 を見ます。HQ-RT の `show access-lists LAN-IN` で、許可の行の位置を見ます。

### 244-2 PC02 だけ、悪いファイルが隔離されない

> 利用者から：「PC02 で invoice_2026.exe を落としたら、そのまま残った。PC01 では消えた」。コンソールの Events には PC02 の検知が出ている。PC02 は先週、入れ直したばかり

ヒント：Computers で PC02 のグループとポリシーを見ます。Events の検知が「隔離」か「記録だけ」かも見ます。

### 244-3 一覧に足したのに、Scan しても消えない

> セキュリティの担当から：「setup_viewer.exe の SHA-256 を TOKYO-SCD に足して、PC01 を Scan したが、ファイルが消えない」。Secure Malware Analytics の Threat Score は 95

ヒント：TOKYO-SCD の中身と、ポリシー TOKYO-PC の Custom Detections - Simple を見ます。

### 244-4 どの PC でも、悪いファイルが検知されない

> 監査から：「PC01・PC02 とも、invoice_2026.exe を落としても残り、Events にも出ない。コンソールでは 2 台とも接続中」。業務アプリの担当のメモ：「先週、業務アプリの誤検知の対策で、ポリシーに除外を足してもらった」

ヒント：ポリシー TOKYO-PC の Exclusions を見ます。業務アプリのフォルダーだけを除外できているかを考えます。

### 244-5 198.51.100.66 につながってしまう

> セキュリティの担当から：「PC02 から 198.51.100.66 の 443 につながる。Device Flow Correlation で止めていたはず」。SaaS の担当のメモ：「SaaS（198.51.100.0/24）がときどき止められるので、IP Allow の一覧を作ってポリシーに入れた」

ヒント：ポリシーの IP Allow と、その一覧の中身を見ます。IP Allow と IP Block のどちらが優先されるかを思い出します。SaaS の本当の宛先は 198.51.100.10 です。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_SecureEndpoint.xlsx」のお題 244 のシートにあります。どの障害でも、最後にコンソールの Computers で 2 台が接続中、PC01 で invoice_2026.exe が隔離され、PC02 から 198.51.100.66:443 が止まることを確かめます。
