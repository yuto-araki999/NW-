## お題 247 本社の Web を Cisco Secure Web Appliance で守る（Talos の URL カテゴリーと評価・Secure Malware Analytics）

出力はシミュレーターのものです（時刻・経過の時間・バイト数はラボ用の値です）。WSA の設定は、WSA をクリックして右に出る GUI の画面で行い、CLI は WSA をダブルクリックして使います。PC のコマンドは PowerShell で、`Invoke-WebRequest URL -Proxy http://10.247.10.30:3128 -UseBasicParsing | Select-Object StatusCode` の形で試しています。

### 1. いま

```
PS C:\Users\admin> Invoke-WebRequest http://www.games.example -UseBasicParsing | Select-Object StatusCode

StatusCode
----------
200
```

HQ-RT の LAN-IN が PC の Web を許しているので、PC01 から直接ゲームのサイトが見られます。

### 2. WSA の設定と Commit

GUI の順番：

1. Identification Profiles：名前 ID.HQ、サブネット 10.247.10.0/24 →［足す］
2. Custom URL Categories：名前 ALLOW-VENDOR、サイト www.vendor.example →［足す］
3. Access Policies：名前 AP.HQ、メンバー ID.HQ →［足す］。AP.HQ の URL Filtering を「このポリシーで決める」にして Games を Block、Custom の ALLOW-VENDOR を Allow。Web Reputation と AMP は Use Global Policy settings →［保存］

画面の上に Uncommitted Changes と出ます。このまま PC01 から WSA 経由でゲームのサイトを見ると、まだ見られます（Web Tracking では Access Policy が DefaultGroup＝Global Policy）。Commit Changes を押すか、CLI で：

```
wsa.minato.example> commit
Please enter some comments describing your changes:
[]>
Changes committed: Thu Dec 24 07:31:51 2026
```

（このラボではコメントの入力を省略しています。）

### 3. WSA 経由で試す

ニュース（WBRS 7.4）と取引先（5.2）、業者のサイト（-6.4、ALLOW-VENDOR）は見られます：

```
PS C:\Users\admin> Invoke-WebRequest http://www.news.example -Proxy http://10.247.10.30:3128 -UseBasicParsing | Select-Object StatusCode

StatusCode
----------
200
```

ゲームのサイトは URL カテゴリーで止まります：

```
PS C:\Users\admin> Invoke-WebRequest http://www.games.example -Proxy http://10.247.10.30:3128 -UseBasicParsing | Select-Object StatusCode
Invoke-WebRequest :
This Page Cannot Be Displayed
Based on your organization's access policies, access to this web site ( http://www.games.example/ ) has been blocked because the web category "Games" is not allowed.
（略）
Category: Games
Reason: BLOCK-WEBCAT
```

https のゲームのサイトは CONNECT のところで止まります（中身は復号しないので、ホスト名で判定）：

```
PS C:\Users\admin> Invoke-WebRequest https://www.games.example -Proxy http://10.247.10.30:3128 -UseBasicParsing | Select-Object StatusCode
Invoke-WebRequest : The remote server returned an error: (403) Forbidden.
```

www.bad.example（WBRS -8.7）は Web Reputation で止まります（Reason: BLOCK-WBRS）。dl.example の悪いファイルは AMP で止まり、ファイルはできません：

```
PS C:\Users\admin> Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -Proxy http://10.247.10.30:3128 -OutFile C:\Users\admin\Downloads\invoice_2026.exe
Invoke-WebRequest :
This Page Cannot Be Displayed
This file has been blocked because it was found to contain malware.（シミュレーター：AMP の File Reputation が Malicious。invoice_2026.exe・SHA-256 d227e365ba0f674b…）
（略）
Reason: BLOCK-AMP-RESP
PS C:\Users\admin> Test-Path C:\Users\admin\Downloads\invoice_2026.exe
False
```

report_q3.pdf は落とせます（`Test-Path` が True。Web Tracking の AMP は Unknown）。ブロックの画面の文言は、このラボでは実機の End-User Notification の画面をまねたものです。

### 4. accesslogs と Web Tracking

```
wsa.minato.example> grep "AP.HQ" accesslogs
1798065110.751 171 10.247.10.21 TCP_MISS/200 379 GET http://www.news.example/ - DIRECT/www.news.example text/html ALLOW_WBRS_11-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_news,7.4,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065111.072 149 10.247.10.21 TCP_MISS/200 390 GET http://www.partner.example/ - DIRECT/www.partner.example text/html DEFAULT_CASE_12-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_busi,5.2,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065111.389 111 10.247.10.21 TCP_DENIED/403 1678 GET http://www.games.example/ - NONE/- - BLOCK_WEBCAT_11-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_game,3.1,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065111.707 33 10.247.10.21 TCP_DENIED/403 0 CONNECT tunnel://www.games.example:443/ - NONE/- - BLOCK_WEBCAT_11-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_game,3.1,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065112.027 69 10.247.10.21 TCP_DENIED/403 1678 GET http://www.bad.example/ - NONE/- - BLOCK_WBRS_11-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_comp,-8.7,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065112.347 129 10.247.10.21 TCP_MISS/200 401 GET http://www.vendor.example/ - DIRECT/www.vendor.example text/html ALLOW_CUSTOMCAT_11-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <C_ALLO,-6.4,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065112.672 27 10.247.10.21 TCP_DENIED/403 344 GET http://dl.example/tools/invoice_2026.exe - DIRECT/dl.example application/octet-stream BLOCK_AMP_RESP_12-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_comp,-2.3,-,-,-,-,-,-,-,-,-,-,-,-,-> -
1798065113.005 51 10.247.10.21 TCP_MISS/200 333 GET http://dl.example/tools/report_q3.pdf - DIRECT/dl.example application/pdf DEFAULT_CASE_12-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <IW_comp,-2.3,-,-,-,-,-,-,-,-,-,-,-,-,-> -
```

読み方：TCP_DENIED/403 は止めた、TCP_MISS/200 は取ってきた。タグのあとの AP.HQ-ID.HQ が、当たった Access Policy と Identification Profile。< > の最初が URL カテゴリーの略号（IW_game など。C_ で始まるのは Custom URL Category）、次が WBRS です。ALLOW-VENDOR の行は WBRS が -6.4 でも ALLOW_CUSTOMCAT で通っています。

### 5. HQ-RT の LAN-IN を WSA だけにする

```
no ip access-list extended LAN-IN
ip access-list extended LAN-IN
 permit udp host 10.247.10.30 host 192.0.2.53 eq domain
 permit tcp host 10.247.10.30 any eq www
 permit tcp host 10.247.10.30 any eq 443
 deny ip any any log
```

PC01 から直接は名前も引けなくなります（`The remote name could not be resolved: 'www.games.example'`）。WSA 経由は見られます。

```
HQ-RT#show access-lists LAN-IN
Extended IP access list LAN-IN
    10 permit udp host 10.247.10.30 host 192.0.2.53 eq domain (8 matches)
    20 permit tcp host 10.247.10.30 any eq www (8 matches)
    30 permit tcp host 10.247.10.30 any eq 443
    40 deny ip any any log (1 match)
```

40 の 1 match は、PC01 が直接 DNS を引こうとしたものです。最後に `copy running-config startup-config`。

### 6. 故障試験（インターネットが切れる）

HQ-RT の Gi0/0 を shutdown にすると、WSA は名前を引けず、PC には「This Page Cannot Be Displayed」と「The host name resolution (DNS lookup) for this host name ( www.news.example ) has failed. …」が出ます（Web Tracking はエラー（503））。no shutdown で戻すと見られます。

### 考えてみよう（答えの例）

1. https は PC とサイトのあいだで暗号化されていて、WSA は CONNECT のホスト名しか見えないからです。中のファイルまで調べるには、Decryption Policy で復号します（WSA の証明書を PC に信頼させる、復号しないサイト（銀行など）を決める、といった準備がいります）
2. よくありません。Block の範囲を変えると、評価が -6.0〜-7.0 のほかの悪いサイトもすべて通ります。仕事で使うサイトだけを Custom URL Category に入れて Allow にします
3. プロキシを設定していない端末やアプリ（設定を外した PC、持ち込みの機器）は、WSA を通らずにインターネットに出られます。WSA の記録にも残りません
4. 調べられません。Allow は、そのあとのフィルターとマルウェアのスキャンを飛ばします（Cisco の文書 220557）。だから Allow にするのは、信頼できるサイトだけにします

### 変更課題

Identification Profile ID.IT（10.247.10.22、いちばん上に）、Access Policy AP.IT（メンバー ID.IT、いちばん上に。Games は Monitor、ALLOW-VENDOR は Allow）を足して Commit。PC02 のゲームのサイトは見られ（Web Tracking で ID.IT・AP.IT・DEFAULT_CASE_12）、PC01 は止まったまま（ID.HQ・AP.HQ・BLOCK_WEBCAT_11）です。

## お題 248 障害対応 Secure Web

### 248-1 営業の PC からも、ゲームのサイトが見られる

原因：ID.IT のメンバーが 10.247.10.0/24（本社の PC 全部）になっていて、いちばん上にあるので、PC01 も ID.IT に当たり AP.IT（Games は Monitor）になっていた。

Web Tracking で PC01 のリクエストが ID.IT・AP.IT。直す：ID.IT のサブネットを 10.247.10.22 にして Commit。PC01 は BLOCK_WEBCAT_11（AP.HQ）、PC02 は見られる（AP.IT）。報告：上に置くプロファイルのメンバーは狭くする。

### 248-2 業者のサポートのサイトが見られない

原因：AP.HQ の Custom URL Category ALLOW-VENDOR の動作が Monitor。Monitor は許可を決めないので、そのあとの Web Reputation（WBRS -6.4）で止まっていた。

```
wsa.minato.example> grep "vendor" accesslogs
… TCP_DENIED/403 1678 GET http://www.vendor.example/ - NONE/- - BLOCK_WBRS_11-AP.HQ-ID.HQ-NONE-NONE-NONE-DefaultGroup-NONE <C_ALLO,-6.4,-,-,-,-,-,-,-,-,-,-,-,-,-> -
```

URL カテゴリーは C_ALLO（ALLOW-VENDOR）に当たっているのに、タグは BLOCK_WBRS です。直す：AP.HQ で ALLOW-VENDOR を Allow にして Commit → ALLOW_CUSTOMCAT_11 で見られる。

### 248-3 WSA に記録がないのに、ゲームのサイトを見ている PC がある

原因：HQ-RT の LAN-IN に、PC の DNS と Web（10.247.10.0/24 → any eq www・443）の行が残っていて、PC がプロキシを通らずに出られた。

```
HQ-RT#show access-lists LAN-IN
Extended IP access list LAN-IN
    10 permit udp host 10.247.10.30 host 192.0.2.53 eq domain
    20 permit tcp host 10.247.10.30 any eq www
    30 permit tcp host 10.247.10.30 any eq 443
    40 permit udp 10.247.10.0 0.0.0.255 host 192.0.2.53 eq domain (1 match)
    50 permit tcp 10.247.10.0 0.0.0.255 any eq www (1 match)
    60 permit tcp 10.247.10.0 0.0.0.255 any eq 443
    70 deny ip any any log
```

直す：`ip access-list extended LAN-IN` → `no 40`・`no 50`・`no 60`。PC01 から直接はつながらず、WSA 経由は BLOCK_WEBCAT_11 で止まる。

### 248-4 評価の悪いサイトが見られ、悪いファイルも落とせる

原因：AP.HQ の Web Reputation と AMP が Disabled（前に、見られないサイトの対処として外していた）。

Web Tracking で www.bad.example（WBRS -8.7）が DEFAULT_CASE_12 で通り、invoice_2026.exe も `Test-Path` が True。直す：落ちたファイルを消し、AP.HQ の Web Reputation と AMP を Use Global Policy settings に戻して Commit → BLOCK_WBRS_11、invoice_2026.exe は BLOCK_AMP_RESP_12。報告：見られないサイトは、Web Reputation を外すのではなく Custom URL Category で個別に許す。

### 248-5 http のサイトだけ見られない

原因：HQ-RT の LAN-IN から、WSA の www（TCP 80）の行が消されていた。WSA は https（443）では外に出られるが、http のサイトに取りに行けない。

```
HQ-RT#show access-lists LAN-IN
Extended IP access list LAN-IN
    10 permit udp host 10.247.10.30 host 192.0.2.53 eq domain (2 matches)
    20 permit tcp host 10.247.10.30 any eq 443 (1 match)
    30 deny ip any any log (1 match)
```

PC には「The system cannot communicate with the external server ( www.news.example ). …」、Web Tracking はエラー（504）。直す：`ip access-list extended LAN-IN` → `15 permit tcp host 10.247.10.30 any eq www`。http のサイトも見られる。報告：PC が使わない行に見えても、WSA が外に出るための行は消さない。
