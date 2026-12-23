## お題 243 本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics で解析）

出力はシミュレーターのものです（時刻・カウンター・Connector GUID はラボ用の値です）。Secure Endpoint の操作は、SECURE-ENDPOINT をクリックして右に出る「Secure Endpoint のコンソール」で行います。HQ-RT の設定は、`enable` → `configure terminal` のあとに入れ、最後に `end` です。

### 1. いま

```
PS C:\Users\admin> Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443
WARNING: TCP connect to (198.18.20.10 : 443) failed

ComputerName     : cloud-ec-asn.apjc.amp.cisco.com
RemoteAddress    : 198.18.20.10
RemotePort       : 443
InterfaceAlias   : Ethernet
SourceAddress    : 10.243.10.21
TcpTestSucceeded : False
```

名前は引けます（PUB-DNS）が、HQ-RT の LAN-IN に 198.18.20.0/24 への許可がないので、50 番の deny で捨てられます。

### 2. HQ-RT の LAN-IN

```
ip access-list extended LAN-IN
 45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443
```

```
HQ-RT#show access-lists LAN-IN
Extended IP access list LAN-IN
    10 permit udp 10.243.10.0 0.0.0.255 host 192.0.2.53 eq domain (1 match)
    20 permit tcp 10.243.10.0 0.0.0.255 192.0.2.0 0.0.0.255 eq www
    30 permit tcp 10.243.10.0 0.0.0.255 192.0.2.0 0.0.0.255 eq 443
    40 permit tcp 10.243.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443
    45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443
    50 deny ip any any log (1 match)
```

番号を付けずに `permit …` と打つと 60 番（deny の後ろ）に入り、効きません。PC01 の `Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443` が `TcpTestSucceeded : True` になります。

### 3. Outbreak Control・ポリシー・グループ

コンソールの順番：

1. Outbreak Control：Custom Detections - Simple で一覧「TOKYO-SCD」を作る。Network - IP Block & Allow Lists で「TOKYO-IP-BLOCK」（種類 IP Block）を作って 198.51.100.66 を足し、「TOKYO-ISO-ALLOW」（種類 Isolation IP Allow）を作って 192.0.2.53 を足す
2. Policies：Windows のポリシーの追加で、名前「TOKYO-PC」、もとにするポリシー「Protect」。編集で Files「Quarantine」、Network「Block」、Custom Detections - Simple「TOKYO-SCD」、Block「TOKYO-IP-BLOCK」、Allow「（なし）」、Enable Endpoint Isolation にチェック、Isolation IP Allow「TOKYO-ISO-ALLOW」→［保存］。Exclusions（パス）に C:\BizApp\cache\ →［足す］
3. Groups：名前「TOKYO-PC」、Windows のポリシー「TOKYO-PC」→［追加］

Isolation IP Allow の一覧に 192.0.2.53:53 と入れると「Isolation IP Allow の一覧にはポートを書けません」と出ます。

### 4. コネクターを入れる

Download Connector でグループ「TOKYO-PC」→［インストーラーを用意する］。インストーラー amp_TOKYO-PC.exe と、取ってくる URL が出ます（URL の lab の数字は、組織ごとにちがいます）。

```
PS C:\Users\admin> Invoke-WebRequest https://console.apjc.amp.cisco.com/download/lab155516/TOKYO-PC/amp_TOKYO-PC.exe -OutFile amp_TOKYO-PC.exe
PS C:\Users\admin> .\amp_TOKYO-PC.exe /R /S
PS C:\Users\admin> Get-Service CiscoAMP

Status  Name     DisplayName
------  ----     -----------
Running CiscoAMP Cisco Secure Endpoint
```

`/S` を付けたインストーラーは、何も表示しません。PC02 も同じです。コンソールの Computers に PC01・PC02 が「接続中」、グループ TOKYO-PC・ポリシー TOKYO-PC で出ます。Events に「インストール」が 2 つ出ます。

### 5. 悪いファイル（隔離）

```
PS C:\Users\admin> Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -OutFile C:\Users\admin\Downloads\invoice_2026.exe
PS C:\Users\admin> Test-Path C:\Users\admin\Downloads\invoice_2026.exe
False
PS C:\Users\admin> Invoke-WebRequest http://dl.example/tools/report_q3.pdf -OutFile C:\Users\admin\Downloads\report_q3.pdf
PS C:\Users\admin> Test-Path C:\Users\admin\Downloads\report_q3.pdf
True
```

Events に PC01 の「検知して隔離」（Lab.Trojan.Invoice、SHA-256 d227e365ba0f674b06d4c3ecb60a3f269f2139217a191617cbf098dfe10502c6）が出ます。report_q3.pdf はクラウドの判定が Clean なので残ります。

### 6. 悪い宛先（DFC）

```
PS C:\Users\admin> Test-NetConnection 198.51.100.66 -Port 443
WARNING: TCP connect to (198.51.100.66 : 443) failed

ComputerName     : 198.51.100.66
RemoteAddress    : 198.51.100.66
RemotePort       : 443
InterfaceAlias   : Ethernet
SourceAddress    : 10.243.10.22
TcpTestSucceeded : False
```

HQ-RT の LAN-IN は 198.51.100.0/24 の 443 を通しています。止めたのは PC02 のコネクター（Device Flow Correlation）です。Events に PC02 の「ネットワークの脅威を止めた（Device Flow Correlation）」（宛先 198.51.100.66:443）が出ます。

### 7. Secure Malware Analytics で解析して、一覧に足す

```
PS C:\Users\admin> Invoke-WebRequest http://dl.example/tools/setup_viewer.exe -OutFile C:\Users\admin\Downloads\setup_viewer.exe
PS C:\Users\admin> Test-Path C:\Users\admin\Downloads\setup_viewer.exe
True
PS C:\Users\admin> Get-FileHash C:\Users\admin\Downloads\setup_viewer.exe | Format-List

Algorithm : SHA256
Hash      : 1B7D820C64B8FABE16B2FDD45A944914E7B3481B25B9D60598FF61E15E259D02
Path      : C:\Users\admin\Downloads\setup_viewer.exe
```

setup_viewer.exe はクラウドの判定がない（Unknown）ので残ります。File Analysis に出た setup_viewer.exe の［Secure Malware Analytics で解析する］→ Threat Score 95、見つかった動き（スタートアップに登録・198.51.100.66 に接続・ドキュメントの書き換え。ラボの例）。

Outbreak Control の TOKYO-SCD に SHA-256 1b7d820c64b8fabe16b2fdd45a944914e7b3481b25b9d60598ff61e15e259d02 を足します。この時点では PC01 の `Test-Path` はまだ True です。Computers の PC01 で［Scan（Flash Scan）］→「1 個を検知」、`Test-Path` が False になり、Events に「検知して隔離（Flash Scan）」が出ます。

### 8. 分離

Computers の PC02 で［Start Isolation］→「PC02 を分離しました。Unlock Code は（6 けたの数字）」。

- PC02 の `Test-NetConnection dl.example -Port 80` は失敗（`TcpTestSucceeded : False`）。`Resolve-DnsName dl.example` は 192.0.2.80 が返ります（DNS の 192.0.2.53 は Isolation IP Allow の一覧にある）
- PC01 から `ping -n 1 10.243.10.22` も届きません
- コンソールの PC02 は「接続中」のまま（クラウドとの通信は止まらない）

［Stop Isolation］で元に戻ります。PC で止めるときは：

```
PS C:\Users\admin> cd "C:\Program Files\Cisco\AMP\8.4.4.30000"
PS C:\Program Files\Cisco\AMP\8.4.4.30000> .\sfc.exe -n （Unlock Code）
```

まちがえたコードでは止まらず、「（シミュレーター）Unlock Code がちがいます（1 回目）」と出ます（このラボの表示）。最後に HQ-RT で `copy running-config startup-config`。

### 考えてみよう（答えの例）

1. 新しい悪いファイルの判定がもらえず見逃す、ポリシーの変更が届かない、Events が届かず気づけない、分離などの命令が届かない、など。クラウドのサーバーの IP は変わることがあるので、名前（FQDN）で許可できる FW やプロキシを使うと、IP が変わっても止まりません（このお題は ACL なので、ラボのアドレス帯で許可しています）
2. よいところ：業務のアプリを誤って隔離しないかを、記録だけで先に確かめられる。気をつけること：Audit のあいだは悪いファイルも隔離しないので、期間を決めて、終わったら Protect のグループ（このお題では TOKYO-PC）に移す
3. 分離したあとも、コンソールから様子を見たり、調べたり、分離を止めたりするためです。クラウドとの通信まで止めると、PC の前に行かないと何もできなくなります
4. クラウドがまだそのファイルを知らない（新しい、数が少ない、その会社だけのファイル）からです。社外から来た実行ファイル、メールの添付、ほかの製品が怪しいと言ったファイルなどを送ります。結果を見て、悪ければ一覧に足して止めます

### 変更課題

Outbreak Control で「TOKYO-IP-ALLOW」（種類 IP Allow）を作り、198.51.100.20:443 を足します。Policies の TOKYO-PC の Allow に「TOKYO-IP-ALLOW」を選んで［保存］。PC02 の `Test-NetConnection 198.51.100.66 -Port 443` は引き続き失敗し、Events に DFC の記録が出ます（198.51.100.20 の 443 だけが Block の対象から外れます）。

## お題 244 障害対応 Secure Endpoint

### 244-1 悪いファイルが消えず、コンソールにも何も出ない

原因：LAN-IN を入れ直したとき、クラウドへの許可（198.18.20.0/24 の 443）が deny の後ろ（60 番）に入った。コネクターがクラウドにつながらず、クラウドの判定（invoice_2026.exe は悪い）を聞けない。

```
PS C:\Users\admin> Get-Service CiscoAMP

Status  Name     DisplayName
------  ----     -----------
Running CiscoAMP Cisco Secure Endpoint

PS C:\Users\admin> Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443
WARNING: TCP connect to (198.18.20.10 : 443) failed
（略）
TcpTestSucceeded : False

HQ-RT#show access-lists LAN-IN
Extended IP access list LAN-IN
    10 permit udp 10.243.10.0 0.0.0.255 host 192.0.2.53 eq domain (22 matches)
    20 permit tcp 10.243.10.0 0.0.0.255 192.0.2.0 0.0.0.255 eq www (1 match)
    30 permit tcp 10.243.10.0 0.0.0.255 192.0.2.0 0.0.0.255 eq 443
    40 permit tcp 10.243.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443
    50 deny ip any any log (1 match)
    60 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443
```

コンソールの Computers では、2 台とも「切断」（TCP 443 で届かない）。直す：

```
ip access-list extended LAN-IN
 no 60
 45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443
```

2 台が「接続中」に戻り、もう一度落とした invoice_2026.exe は隔離されます（`Test-Path` が False）。報告：ACL を入れ直すときは、クラウドへの許可を deny より前に入れる。

### 244-2 PC02 だけ、悪いファイルが隔離されない

原因：PC02 を入れ直したとき、Audit のグループのインストーラー（amp_Audit.exe）を使った。PC02 は Audit のグループ（ポリシー Audit：Files が Audit）なので、検知しても隔離しない。

Computers の PC02：グループ Audit、ポリシー Audit。Events の PC02 は「検知（Audit：隔離しない）」。直す：Computers の PC02 で、移すグループに「TOKYO-PC」→［グループを移す］。もう一度落とすと `Test-Path` が False になります。報告：入れ直すときは、Download Connector で TOKYO-PC のインストーラーを使う。

### 244-3 一覧に足したのに、Scan しても消えない

原因：ポリシー TOKYO-PC の Custom Detections - Simple が「（なし）」で、TOKYO-SCD を使っていない。一覧に SHA-256 があっても、ポリシーで選ばないと効かない。

Outbreak Control の TOKYO-SCD には 1b7d820c… がある。Policies の TOKYO-PC の表示は「Simple Custom Detection：なし」。Scan をしても「0 個を検知」です。直す：TOKYO-PC の編集で Custom Detections - Simple に「TOKYO-SCD」→［保存］→ Computers の PC01 で［Scan］→「1 個を検知」、`Test-Path C:\Users\admin\Downloads\setup_viewer.exe` が False。

### 244-4 どの PC でも、悪いファイルが検知されない

原因：誤検知の対策で、ポリシー TOKYO-PC の除外に C:\Users\ が足された。ユーザーのフォルダー（ダウンロードを含む）にできたファイルを、全部調べていない。

Policies の TOKYO-PC の除外（パス）：C:\BizApp\cache\、C:\Users\。直す：C:\Users\ を外す（業務アプリの誤検知は C:\BizApp\cache\ の除外で足りる）。もう一度落とすと隔離されます。C:\BizApp\cache\ にできたファイルは、除外のとおり調べません。報告：除外は、誤検知したアプリのフォルダーだけにする。

### 244-5 198.51.100.66 につながってしまう

原因：IP Allow の一覧 TOKYO-IP-ALLOW に 198.51.100.0/24 が入っていて、ポリシーで選ばれている。IP Allow は IP Block より優先されるので、198.51.100.66 も止まらない。

```
PS C:\Users\admin> Test-NetConnection 198.51.100.66 -Port 443

ComputerName     : 198.51.100.66
RemoteAddress    : 198.51.100.66
RemotePort       : 443
InterfaceAlias   : Ethernet
SourceAddress    : 10.243.10.22
TcpTestSucceeded : True
```

直す：Outbreak Control の TOKYO-IP-ALLOW から 198.51.100.0/24 を外し、SaaS の本当の宛先 198.51.100.10 だけを足す。PC02 の `Test-NetConnection 198.51.100.66 -Port 443` が失敗し、Events に DFC の記録が出ます。報告：Allow の一覧は、止められて困る宛先だけを狭く入れる。
