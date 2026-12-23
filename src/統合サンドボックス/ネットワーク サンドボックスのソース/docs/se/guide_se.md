## Cisco Secure Endpoint（お題 243・244）で使う画面とコマンド

SECURE-ENDPOINT（Secure Endpoint のクラウド。APJC）はクラウドのサービスなので、コンソール（CLI）はありません。SECURE-ENDPOINT をクリックすると、右に「Secure Endpoint のコンソール」の画面が出ます（実際のコンソールを簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目はちがいます）。PC（Windows）にはコネクターを入れ、PowerShell で確かめます。

コンソールの画面（SECURE-ENDPOINT）：

| タブ | できること |
| --- | --- |
| 概要 | 組織・クラウド（APJC）・コネクターがつなぐサーバーの名前（TCP 443）・コンピューターの台数・最近のイベント |
| Computers | コンピューターごとの状態（接続中／切断と理由）・グループ・ポリシー・IP・コネクターの版・最後の連絡・Connector GUID。グループを移す・Scan（Flash Scan）・Start Isolation／Stop Isolation（Unlock Code が出る） |
| Groups | グループの追加（名前・Windows のポリシー）・ポリシーを変える |
| Policies | Windows のポリシーの追加（もとにするポリシー）と編集：Files（Quarantine・Audit・Off）・Network（Block・Audit・Disabled）・Custom Detections - Simple・IP Block・IP Allow・Enable Endpoint Isolation と Isolation IP Allow・除外（パス） |
| Outbreak Control | Custom Detections - Simple の一覧（SHA-256）・Network - IP Block & Allow Lists（IP Block・IP Allow・Isolation IP Allow。IP・CIDR・IP:ポート） |
| Download Connector | グループを選んでインストーラー（amp_グループ名.exe）を用意する。取ってくる URL と PowerShell の例 |
| Events | インストール・検知して隔離・検知（Audit）・ネットワークの脅威（DFC）・分離の開始／終了（このラボでは日本語の名前） |
| File Analysis | コネクターが見たファイル（SHA-256・PC・クラウドの判定）。Secure Malware Analytics で解析する → Threat Score と見つかった動き |

覚えておくこと：

- コネクターは APJC のサーバー（cloud-ec-asn・cloud-ec-est・enrolment・console・mgmt・intake・policy の .apjc.amp.cisco.com など）に TCP 443 でつなぎます（Cisco の文書 118121）。会社の FW で許可します
- IP Allow の一覧は IP Block の一覧より優先されます。Isolation IP Allow の一覧にはポートを書けません（Cisco の文書 217750）
- 分離してもクラウドとの通信は止まりません。PC で止めるときは `sfc.exe -n Unlock Code`（5 回まちがえると 30 分待つ。Cisco の文書 218064）

PC（Windows）：

| コマンド | すること・見ること |
| --- | --- |
| Invoke-WebRequest URL -OutFile amp_グループ名.exe | Download Connector のインストーラーを取ってくる |
| .\amp_グループ名.exe /R /S | 画面を出さずに入れる（何も表示しない）。`/R /S /remove 1` で外す |
| Get-Service CiscoAMP | コネクターのサービス（Running か） |
| Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443 | クラウドに TCP 443 で届くか（TcpTestSucceeded） |
| Invoke-WebRequest http://dl.example/tools/ファイル -OutFile パス → Test-Path パス | ファイルを落として、隔離されたか（False なら隔離） |
| Get-FileHash パス \| Format-List | SHA-256（表のままだと途中で切れる） |
| Test-NetConnection IP -Port 443 | DFC・分離で止まるか |
| cd "C:\Program Files\Cisco\AMP\8.4.4.30000" → .\sfc.exe -n Unlock Code | PC で分離を止める（このラボの版は 8.4.4.30000） |

会社の FW（HQ-RT の IOS）：`show access-lists LAN-IN`（クラウドへの許可が deny より前か、matches が増えるか）。`ip access-list extended LAN-IN` → `45 permit …` のように番号を付けて、deny の前に入れます。

サンドボックスの検体は、このラボの架空のファイルです（本物のマルウェアや EICAR の文字列は使っていません）。ポリシーの変更はすぐ届き、Secure Malware Analytics の解析もすぐ終わります（実機は時間がかかります）。Orbital・Device Control・TETRA の細かい設定・プロキシの設定は入れていません。
