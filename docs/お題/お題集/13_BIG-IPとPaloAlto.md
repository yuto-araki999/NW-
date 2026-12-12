# BIG-IP と Palo Alto

F5 BIG-IP（仮想サーバー・プール・ヘルスモニター・SSL オフロード・パーシステンス・Active-Standby）と Palo Alto PA-VM（ゾーン・セキュリティポリシー・App-ID・送信元 NAT と宛先 NAT・Commit）のお題です。構築のお題 187〜191、障害対応のお題 192〜194。

確かめる項目は、このタブには書かず「試験項目一覧\_BIG-IPとPaloAlto.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 21・セキュリティ 8・故障試験 10・直したあとの確認 9、合わせて 48 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 187 BIG-IP の基本 | Web サーバー 2 台を 1 つの VIP で公開し、交互に振り分ける | VLAN、Self IP、ヘルスモニター、プール、仮想サーバー、SNAT Auto Map | ★★ | 2 時間 |
| 188 HTTPS とパーシステンス | BIG-IP で HTTPS を終端し、HTTP は HTTPS に転送、同じ利用者は同じサーバーへ | 証明書、Client SSL プロファイル、iRule、Cookie パーシステンス、X-Forwarded-For | ★★★ | 2〜3 時間 |
| 189 Palo Alto の基本 | 社内からインターネットの Web を見られるようにする | L3 インターフェース、ゾーン、仮想ルーター、管理プロファイル、セキュリティポリシー、App-ID、送信元 NAT、Commit | ★★ | 2 時間 |
| 190 Palo Alto で DMZ を公開 | DMZ の Web サーバーをインターネットに公開し、DMZ から社内へは行かせない | 宛先 NAT、アドレスオブジェクト、NAT とポリシーのゾーン・アドレスの考え方、ログ | ★★★ | 2〜3 時間 |
| 191 BIG-IP の冗長化と Palo Alto | BIG-IP を 2 台で Active-Standby にし、Palo Alto の公開と組み合わせる | デバイストラスト、デバイスグループ、ConfigSync、traffic-group-1、Floating Self IP、フェイルオーバー | ★★★★ | 3 時間 |
| 192 障害対応 91 BIG-IP | お題 188 の完成形に入れた 3 つの障害を直す | ヘルスモニター、プールのメンバー、SNAT | ★★ | 1〜2 時間 |
| 193 障害対応 92 Palo Alto | お題 190 の完成形に入れた 3 つの障害を直す | ルールの順番、NAT、Commit | ★★★ | 1〜2 時間 |
| 194 障害対応 93 冗長化と組み合わせ | お題 191 の完成形に入れた 3 つの障害を直す | 同期されない設定、ConfigSync、NAT とポリシー | ★★★ | 1〜2 時間 |

## BIG-IP と Palo Alto のお題（187〜194）の進め方

データセンターやインターネットの出入口でよく使われる 2 つの製品のお題です。F5 の BIG-IP（ロードバランサー）で Web サーバーへの通信を振り分け、Palo Alto Networks の次世代ファイアウォール（PA-VM）でインターネットとの境界を守ります。お題 187〜191 が構築、お題 192〜194 は完成形に入れた障害を直す障害対応です。

BIG-IP は、利用者からの通信を「仮想サーバー」（VIP、例：10.187.30.100:80）でいったん受け止め、後ろの Web サーバー（プールのメンバー）を 1 台選んで、BIG-IP からあらためてつなぎます（フルプロキシ）。サーバーが動いているかはヘルスモニターで確かめ、止まったサーバーには振りません。Palo Alto は、インターフェースを「ゾーン」（trust・untrust・dmz）に入れ、ゾーンからゾーンへの通信を、上から順に並べた「セキュリティポリシー」で許可・拒否します。どのアプリか（App-ID）でも判断できるのが特徴です。

作業は 2 通りでできます。BIG-IP はコンソール（bash から tmsh）と、選ぶと出る「BIG-IP の画面（Configuration Utility）」。Palo Alto はコンソール（運用モード > と設定モード #）と、選ぶと出る「Palo Alto の画面（Web UI）」です。Palo Alto は、設定しただけでは動かず、Commit してはじめて反映されます（画面にも「コミットしていない変更があります」と出ます）。BIG-IP の tmsh の変更はすぐ効きますが、save sys config で保存しないと再起動で消えます（画面での変更はすぐ保存されます）。

アドレスは、お題 187 が 10.187.x.0/24、…、お題 191 が 10.191.x.0/24 です（お題の番号がそのまま第 2 オクテット）。インターネット側は、Palo Alto の外側が 203.0.113.0/28（PA1 が .2、ISP-RTR が .1）、インターネットのサーバーと利用者が 198.51.100.0/24（EXT-WEB .10、EXT-CL .50）です。BIG-IP のユーザーは admin／admin、Palo Alto は admin です。スイッチ・ルーターのコンソールはパスワードなしで開きます。

構築のお題（187〜191）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

### BIG-IP と Palo Alto の考え方

| 言葉 | 意味 |
| --- | --- |
| 仮想サーバー（Virtual Server・VIP） | 利用者がつなぐ先（アドレスとポート）。BIG-IP はここで接続を受け止め、プールから 1 台選んで、あらためてサーバーにつなぐ |
| プールとメンバー | 振り分け先のサーバーの集まり（pool\_web）と、その 1 台（10.187.20.11:80）。振り分け方は Round Robin（交互）など |
| ヘルスモニター | メンバーが動いているかを決まった間隔で確かめる仕組み。HTTP モニターは Send String を送り、応答に Receive String があれば up。down のメンバーには振らない |
| ノード | メンバーのアドレス（サーバーそのもの）。プールにメンバーを足すと自動でできる |
| Self IP | BIG-IP 自身のアドレス（VLAN ごと）。Floating Self IP（traffic-group-1）は冗長化したときに Active の機器だけが持つ |
| Port Lockdown | Self IP で受け付けるポート。Allow None（何も受けない）、Allow Default（管理・同期・冗長化に要るもの）など。外側は None が基本 |
| SNAT（Auto Map） | BIG-IP がサーバーにつなぐときの送信元を、BIG-IP の Self IP に変える。サーバーの戻りが必ず BIG-IP に戻る（サーバーのゲートウェイが BIG-IP でなくてもよい）。代わりにサーバーのログの送信元は BIG-IP になる |
| X-Forwarded-For | 本当の利用者のアドレスを入れる HTTP のヘッダー。HTTP プロファイルで挿入し、サーバーのログの書式（LogFormat）で使う |
| SSL オフロード | HTTPS を BIG-IP で終える（Client SSL プロファイルに証明書と鍵）。サーバーとは HTTP で話すので、サーバーは暗号化の負担がない |
| パーシステンス | 同じ利用者を同じサーバーに振ること。Cookie（BIG-IP が BIGipServer＜プール名＞の Cookie を入れる）や送信元アドレス |
| iRule | 通信の中身を見て動きを変える小さなスクリプト。\_sys\_https\_redirect は最初からある「HTTPS に転送する」iRule |
| デバイスグループと ConfigSync | 冗長化する BIG-IP の組。ConfigSync で LTM の設定（プール・仮想サーバーなど）を同じにする。VLAN と Floating でない Self IP は同期されない（機器ごと） |
| traffic-group-1 とフェイルオーバー | 仮想アドレスと Floating Self IP の持ち主。Active の機器が受け、Active が止まると Standby が引き継ぐ。戻ってきても自動では戻らない |
| ゾーン | Palo Alto でインターフェースをまとめる単位（trust・untrust・dmz）。ポリシーはゾーンからゾーンへの向きで書く |
| セキュリティポリシー | 上から順に見て、最初に一致したルールで許可・拒否。どれにも一致しないとき、同じゾーンの中は intrazone-default（許可）、ゾーンをまたぐと interzone-default（拒否、既定ではログに残らない） |
| App-ID と application-default | 通信をアプリ（web-browsing・ssl・ssh・dns・ping）で見分ける。サービスを application-default にすると、そのアプリの標準のポートだけ許可する |
| 送信元 NAT と宛先 NAT | 送信元 NAT は社内のアドレスを外側のアドレスに変える（dynamic-ip-and-port）。宛先 NAT は公開用のアドレス（203.0.113.10）を DMZ のサーバーに変える |
| NAT とポリシーの書き方 | 宛先 NAT のとき、NAT ルールの to は「変換前の宛先がいるゾーン（untrust）」、セキュリティポリシーの宛先は「変換前のアドレス」で、宛先ゾーンは「変換後のゾーン（dmz）」 |
| 候補の設定と Commit | Palo Alto は set や画面で変えたものは候補（candidate）に入るだけ。Commit すると動いている設定（running）になる |

ポート（このラボで通すもの）：

| ポート | 名前 | 向き |
| --- | --- | --- |
| 80/tcp・443/tcp | HTTP・HTTPS | 利用者 → 仮想サーバー、BIG-IP → サーバー（モニターも） |
| 443/tcp・4353/tcp | BIG-IP の管理・ConfigSync（iQuery） | BIG-IP ⇔ BIG-IP（Self IP、Port Lockdown が Allow Default） |
| 1026/udp | BIG-IP のネットワークフェイルオーバー | BIG-IP ⇔ BIG-IP |
| 22/tcp | SSH | 管理者 → サーバー（Palo Alto で許可したときだけ） |

## お題 187 BIG-IP の基本（VLAN・Self IP・プール・ヘルスモニター・仮想サーバー）

社内の Web（www.minato.local）を 2 台のサーバーで動かし、BIG-IP で 1 つのアドレス（VIP 10.187.30.100）にまとめて公開します。利用者は VIP につなぎ、BIG-IP が動いているサーバーを選んで振り分けます。サーバーが止まっても、ヘルスモニターが気づいて残りのサーバーだけに振ります。

### 機器と配線

機器：CORE（Catalyst 9300、VLAN 10・20・30 の SVI が .1、ルーティング）、BIGIP1（BIG-IP i5800、何も設定していない）、WEB1・WEB2（Rocky Linux、httpd が動いていて、トップページに自分の名前、/health.html に OK）、CL1（Linux、/etc/hosts に www.minato.local → 10.187.30.100）、PC1。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/1・1/0/2 | CL1・PC1 | Ethernet0（VLAN 10） |
| 2 | CORE | GigabitEthernet1/0/3・1/0/4 | WEB1・WEB2 | Ethernet0（VLAN 20） |
| 3 | CORE | GigabitEthernet1/0/5 | BIGIP1 | 1.1（VLAN 30、BIG-IP の外側） |
| 4 | CORE | GigabitEthernet1/0/6 | BIGIP1 | 1.2（VLAN 20、BIG-IP の内側） |

### 要件

1. BIGIP1 に VLAN external（1.1）と internal（1.2）を作り、Self IP（外側 10.187.30.5、内側 10.187.20.5）とデフォルトルート（10.187.30.1）を設定する。外側の Self IP は何も受け付けない（Port Lockdown：Allow None）
2. HTTP のヘルスモニター mon\_web で、/health.html が 200 OK を返すことを確かめる
3. プール pool\_web に WEB1・WEB2 の 80 番を入れ、mon\_web を付ける
4. 仮想サーバー vs\_web（10.187.30.100:80、HTTP プロファイル、SNAT Auto Map）で pool\_web に振り分け、設定を保存する
5. CL1 から http://www.minato.local/ を何度か開くと、WEB1 と WEB2 が交互に答える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| VLAN | external：インターフェース 1.1（untagged）、internal：1.2（untagged） |
| Self IP | 10.187.30.5/24（external、Allow None）、10.187.20.5/24（internal、Allow Default）。どちらも traffic-group-local-only |
| ルート | default：0.0.0.0/0 → 10.187.30.1 |
| モニター | mon\_web（HTTP、親 http、間隔 5 秒・タイムアウト 16 秒）、Send String：GET /health.html HTTP/1.1\\r\\nHost: www.minato.local\\r\\nConnection: close\\r\\n\\r\\n、Receive String：200 OK |
| プール | pool\_web：10.187.20.11:80・10.187.20.12:80、Round Robin、モニター mon\_web |
| 仮想サーバー | vs\_web：10.187.30.100:80、TCP、プロファイル tcp・http、プール pool\_web、SNAT Auto Map |

### 進める順番

1. BIGIP1：Network › VLANs で external（1.1）・internal（1.2）→ Self IPs で 2 つ → Routes で default（tmsh なら create net vlan・net self・net route）
2. BIGIP1 から ping 10.187.20.11（内側から届くか）
3. Local Traffic › Monitors で mon\_web → Pools で pool\_web（メンバー 2 台、モニター mon\_web）→ 10 秒ほどでメンバーが緑（available）
4. Local Traffic › Virtual Servers で vs\_web（宛先 10.187.30.100、ポート 80、HTTP プロファイル http、プール pool\_web、SNAT Auto Map）。tmsh なら最後に save sys config
5. CL1：curl http://www.minato.local/ を何度か。BIGIP1：show sys connection・tail /var/log/ltm

### つまずきやすい点

- VLAN に Self IP を付けないと、その VLAN では通信できない（BIG-IP 自身のアドレスがない）
- Receive String は応答（ステータス行・ヘッダー・本文）に含まれていれば up。応答の中身と合わない文字にすると、サーバーは動いているのに全部 down になる
- SNAT を付けないと、サーバーの戻りは自分のゲートウェイ（CORE）に行き、BIG-IP を通らない。BIG-IP は返事を受け取れず、利用者は RST（Connection reset by peer）になる
- SNAT Auto Map にすると、サーバーのアクセスログの送信元は BIG-IP の Self IP（10.187.20.5）になる（お題 188 で利用者のアドレスを残す）
- tmsh の変更は save sys config をしないと、再起動で消える
- メンバーは「アドレス:ポート」。ポートを間違えるとモニターでそのメンバーだけ down になる

### 考えてみよう

答えは「解答例」タブのお題 187 の最後にあります。

1. SNAT Auto Map を付けないと、WEB1・WEB2 のデフォルトゲートウェイが BIG-IP でないとき、CL1 の curl はどうなりますか。戻りの通信がどこを通るかで考えてください。
2. ヘルスモニターがないと、WEB1 の httpd が止まったときにどうなりますか。モニターが / ではなく /health.html を見るのはなぜですか。
3. 外側の Self IP（10.187.30.5）を Allow None にしたのはなぜですか。利用者が使う仮想サーバー（10.187.30.100:80）には影響しないのはなぜですか。

### 変更課題

WEB1 の OS 更新のため、WEB1 を新しい接続の振り分けから外し（無効にする）、すべて WEB2 に行くことを確かめてください。作業が終わったら WEB1 を戻し、保存します。

- 確かめ方：`tmsh show ltm pool pool_web members` で WEB1（10.187.20.11:80）の Session Status が user-disabled。CL1 から 3 回 curl して全部 WEB2。戻したあとは WEB1 にも振られる
- ヒント：プールのメンバーの session を user-disabled にします（画面ではプールのメンバーの「無効にする」）。「強制オフライン」との違いも考えてください

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 187」シートにあります。

## お題 188 HTTPS とパーシステンス（SSL オフロード・HTTP から HTTPS へ・Cookie・X-Forwarded-For）

お題 187 の www を HTTPS にします。証明書は BIG-IP が持ち、HTTPS は BIG-IP で終えて、サーバーとは今までどおり HTTP で話します（SSL オフロード）。http で来た利用者は https に転送し、ログインしたまま別のサーバーに振られないよう、同じ利用者は同じサーバーに振ります。サーバーのアクセスログには、BIG-IP ではなく本当の利用者のアドレスを残します。

### 機器と配線

お題 187 と同じです（お題 187 の完成形：vs\_web で HTTP を WEB1・WEB2 に振り分け済み）。アドレスは 10.188.x.x で、www.minato.local は 10.188.30.100 です。

### 要件

1. 証明書と鍵 www を作る（自己署名、CN・SAN は www.minato.local、365 日）
2. Client SSL プロファイル cs\_www（証明書と鍵は www）と、X-Forwarded-For を入れる HTTP プロファイル http\_xff を作る
3. 仮想サーバー vs\_web\_https（10.188.30.100:443）で HTTPS を終え、pool\_web の 80 番に振る。パーシステンスは Cookie、SNAT は Auto Map
4. vs\_web（80 番）に来たものは HTTPS に転送する（iRule \_sys\_https\_redirect）
5. WEB1・WEB2 の httpd のアクセスログの先頭を、X-Forwarded-For（利用者のアドレス）にする

### パラメータシート

| 項目 | 値 |
| --- | --- |
| 証明書と鍵 | www（RSA 2048、自己署名）、Common Name www.minato.local、SAN DNS:www.minato.local、有効期間 365 日 |
| プロファイル | cs\_www（Client SSL、親 clientssl、cert-key-chain：www の証明書と鍵）、http\_xff（HTTP、親 http、Insert X-Forwarded-For：Enabled） |
| 仮想サーバー | vs\_web\_https：10.188.30.100:443、プロファイル tcp・http\_xff・cs\_www（clientside）、プール pool\_web、パーシステンス cookie、SNAT Auto Map |
| 転送 | vs\_web（10.188.30.100:80）：iRule \_sys\_https\_redirect（HTTP プロファイルが要る） |
| サーバーのログ | /etc/httpd/conf/httpd.conf の LogFormat … combined の %h を %{X-Forwarded-For}i に → systemctl reload httpd |

### 進める順番

1. BIGIP1：System › Certificate Management で www を自己署名で作る（tmsh：create sys crypto key www … gen-certificate common-name www.minato.local …）
2. Local Traffic › Profiles で cs\_www（証明書 www）と http\_xff（Insert X-Forwarded-For）
3. Virtual Servers で vs\_web\_https（443、HTTP プロファイル http\_xff、SSL cs\_www、プール pool\_web、パーシステンス cookie、SNAT Auto Map）→ CL1：curl -k -i https://www.minato.local/
4. vs\_web に iRule \_sys\_https\_redirect → CL1：curl -I http://www.minato.local/ に 302 と Location
5. CL1：curl -k -i で返る Set-Cookie の値を -b で付けて何度か開く → 同じサーバー
6. WEB1・WEB2：LogFormat を変えて reload → CL1 から開いて、access\_log の先頭が 10.188.10.21

### つまずきやすい点

- 自己署名の証明書は、curl でそのまま開くと「self-signed certificate」で止まる（-k で確かめる。本番は社内 CA や公的 CA の証明書を取り込む）
- HTTPS の仮想サーバーに Client SSL プロファイルがないと、BIG-IP は暗号を解けず、中身（HTTP）を見られない。Cookie パーシステンス・X-Forwarded-For・iRule の HTTP:: には HTTP プロファイルが要る
- http（80）で来たものを https に転送するのは vs\_web 側（iRule）。vs\_web\_https に付けても意味がない
- Cookie の名前は BIGipServer＜プール名＞。値はメンバーのアドレスとポートを数字にしたもの（10.188.20.11:80 なら 185908234.20480.0000）
- X-Forwarded-For は BIG-IP が入れるだけ。サーバーのログに出すには LogFormat を変える（%{X-Forwarded-For}i）

### 考えてみよう

答えは「解答例」タブのお題 188 の最後にあります。

1. Cookie パーシステンスは、BIG-IP が HTTPS を終端（SSL オフロード）していないと使えません。なぜですか。
2. SSL オフロード（BIG-IP で HTTPS を終わらせ、サーバーへは HTTP）にすると、何がよいですか。気をつけることは何ですか。
3. `curl` に -k を付けないと「curl: (60) SSL certificate problem: self-signed certificate」になったのはなぜですか。本番ではどうしますか。

### 変更課題

Cookie を受け付けないアプリ（社内のツールなど）からも使うことになりました。vs\_web\_https のパーシステンスを、送信元アドレス（source\_addr）に変えてください。

- 確かめ方：応答に Set-Cookie が出なくなる。CL1 から何回つないでも同じサーバー。`tmsh show ltm persistence persist-records` に CL1（10.188.10.21）の記録がある
- ヒント：`persist replace-all-with { source_addr }`。Cookie は記録を利用者のブラウザーに持たせますが、source\_addr は BIG-IP の中に「どの送信元をどのメンバーへ」という表を持ちます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 188」シートにあります。

## お題 189 Palo Alto の基本（インターフェース・ゾーン・セキュリティポリシー・送信元 NAT）

本社のインターネットの出口に Palo Alto（PA1）を入れます。社内（trust）からインターネット（untrust）へは、Web（web-browsing・ssl）と DNS・ping だけを許可し、社内のアドレスは PA1 の外側のアドレスに変えて出します（送信元 NAT）。設定は候補に入るだけなので、最後に Commit します。

### 機器と配線

機器：PA1（PA-VM、何も設定していない）、ISP-RTR（インターネット側のルーター、203.0.113.1/28・198.51.100.1/24 設定済み。社内のアドレスは知らない）、SW-INET と EXT-WEB（198.51.100.10、httpd）、SW-TRUST と CL1（Linux）・PC1（10.189.10.21・.22、ゲートウェイ 10.189.10.1）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | PA1 | ethernet1/1 | ISP-RTR | GigabitEthernet0/0 |
| 2 | ISP-RTR | GigabitEthernet0/1 | SW-INET | GigabitEthernet0/1 |
| 3 | SW-INET | FastEthernet0/1 | EXT-WEB | Ethernet0 |
| 4 | PA1 | ethernet1/2 | SW-TRUST | GigabitEthernet0/1 |
| 5 | SW-TRUST | FastEthernet0/1・0/2 | CL1・PC1 | Ethernet0 |

### 要件

1. ethernet1/1 を untrust（203.0.113.2/28）、ethernet1/2 を trust（10.189.10.1/24）の L3 インターフェースにし、仮想ルーター default に入れる。デフォルトルートは 203.0.113.1
2. 社内から PA1（10.189.10.1）に ping できるよう、管理プロファイル allow-ping を ethernet1/2 に付ける
3. セキュリティポリシー allow-out：trust → untrust、送信元 10.189.10.0/24、アプリ web-browsing・ssl・dns・ping、サービス application-default、許可
4. NAT ルール snat-out：trust → untrust、送信元 10.189.10.0/24 を ethernet1/1 のアドレスに変える（dynamic-ip-and-port）
5. Commit して、CL1 から EXT-WEB が見え、ssh などほかの通信は止まる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| インターフェース | ethernet1/1：Layer3、203.0.113.2/28、ゾーン untrust。ethernet1/2：Layer3、10.189.10.1/24、ゾーン trust、管理プロファイル allow-ping |
| 管理プロファイル | allow-ping：ping yes（ssh・https は no） |
| 仮想ルーター | default：ethernet1/1・1/2、スタティックルート default-route 0.0.0.0/0 → 203.0.113.1 |
| セキュリティ | allow-out：from trust to untrust、source 10.189.10.0/24、destination any、application web-browsing・ssl・dns・ping、service application-default、action allow |
| NAT | snat-out：from trust to untrust、source 10.189.10.0/24、destination any、service any、送信元変換 dynamic-ip-and-port（interface-address ethernet1/1） |

### 進める順番

1. PA1：Network › Interface Mgmt で allow-ping → Zones で untrust・trust → Interfaces で ethernet1/1・1/2（IP・ゾーン・仮想ルーター default）→ Virtual Routers でデフォルトルート
2. Commit → CL1：ping 10.189.10.1
3. Policies › Security で allow-out → Commit → CL1：curl http://198.51.100.10/（まだタイムアウト：インターネットは 10.189.x を知らない）
4. Policies › NAT で snat-out → Commit → CL1：curl が表示される
5. Monitor › Traffic（show log traffic）・show session all で、allow-out と NAT 後のアドレス（203.0.113.2）を見る

### つまずきやすい点

- 設定しても Commit するまで動かない。画面の「コミットしていない変更があります」と、CLI の show running … はコミット済みの設定
- L3 のインターフェースは、IP・ゾーン・仮想ルーターの 3 つがそろって使える。どれかが欠けると通らない
- 自分のアドレスへの ping は、インターフェースの管理プロファイルで許可する（セキュリティポリシーではない）
- ゾーンをまたぐ通信は、どのルールにも一致しないと interzone-default で拒否。既定ではログにも残らない（test security-policy-match で確かめる）
- application-default は「そのアプリの標準のポート」だけ。web-browsing を 8080 で通したいなら、サービスを明示する
- 送信元 NAT がないと、行きは出ていくが戻りが来ない（インターネット側は 10.189.x を知らない）

### 考えてみよう

答えは「解答例」タブのお題 189 の最後にあります。

1. allow-out の service を application-default にしたのはなぜですか。any にすると何が変わりますか（たとえば web-browsing を 8080 番で使う通信）。
2. allow-out を入れて Commit しても、snat-out を入れるまで curl がタイムアウトしたのはなぜですか。
3. 設定しても Commit するまで動かないのはなぜですか。候補の設定（candidate）と動いている設定（running）が分かれていると、何がよいですか。

### 変更課題

インターネットの EXT-WEB（198.51.100.10）を保守するため、CL1（10.189.10.21）からだけ ssh を許可してください。アドレスオブジェクト ext-web（198.51.100.10/32）と、セキュリティポリシー allow-ssh-ext（trust → untrust、送信元 10.189.10.21、宛先 ext-web、アプリ ssh、サービス application-default、許可）を作ります。

- 確かめ方：CL1 から `timeout 5 bash -c "</dev/tcp/198.51.100.10/22"; echo rc=$?` が rc=0（前は 5 秒待って rc=124）。`test security-policy-match` で 10.189.10.21 は allow-ssh-ext、10.189.10.22 は interzone-default で deny。show log traffic に allow-ssh-ext
- ヒント：NAT は snat-out（送信元 10.189.10.0/24）がそのまま使えます。設定したら Commit

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 189」シートにあります。

## お題 190 Palo Alto で DMZ を公開（宛先 NAT とゾーンの考え方）

お題 189 の構成に DMZ（ethernet1/3）を作り、DMZ の Web サーバー（DMZ-WEB）を公開用のアドレス 203.0.113.10 でインターネットに公開します。管理者は社内から DMZ-WEB に ssh でき、DMZ のサーバーからは社内に入れないようにします（公開サーバーが乗っ取られても社内を守る）。

### 機器と配線

お題 189 の完成形（社内からインターネットへ出られる）に、DMZ-WEB（10.190.20.10、ゲートウェイ 10.190.20.1、httpd）を PA1 の ethernet1/3 に、インターネットの利用者 EXT-CL（198.51.100.50）を SW-INET の FastEthernet0/2 につなぎました。ethernet1/3 はまだ設定していません。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | PA1 | ethernet1/3 | DMZ-WEB | Ethernet0 |
| 2 | SW-INET | FastEthernet0/2 | EXT-CL | Ethernet0 |
| 3〜 | （お題 189 と同じ） |  |  |  |

### 要件

1. ethernet1/3 を dmz（10.190.20.1/24、管理プロファイル allow-ping）にして仮想ルーター default に入れる
2. アドレスオブジェクト web-public（203.0.113.10）・web-dmz（10.190.20.10）を作る
3. 宛先 NAT dnat-web：インターネットから web-public への HTTP を web-dmz に変える
4. セキュリティポリシー：allow-web-in（untrust → dmz、web-public の web-browsing を許可）、allow-admin-ssh（trust の 10.190.10.0/24 → dmz の web-dmz、ssh を許可）、deny-dmz-to-trust（dmz → trust はすべて拒否）
5. Commit して、EXT-CL から http://203.0.113.10/ が見え、ssh などは届かず、DMZ-WEB から社内へは届かない

### パラメータシート

| 項目 | 値 |
| --- | --- |
| インターフェース | ethernet1/3：Layer3、10.190.20.1/24、ゾーン dmz、管理プロファイル allow-ping、仮想ルーター default |
| アドレス | web-public：203.0.113.10/32、web-dmz：10.190.20.10/32 |
| NAT | dnat-web：from untrust to untrust、source any、destination web-public、service service-http、宛先変換 translated-address web-dmz |
| セキュリティ（上から） | allow-out（お題 189）→ allow-web-in：from untrust to dmz、destination web-public、application web-browsing、service application-default、allow → allow-admin-ssh：from trust to dmz、source 10.190.10.0/24、destination web-dmz、application ssh、allow → deny-dmz-to-trust：from dmz to trust、any、deny |

### 進める順番

1. PA1：Zones で dmz → Interfaces で ethernet1/3（IP・dmz・default・allow-ping）→ Commit → DMZ-WEB：ping 10.190.20.1
2. Objects › Addresses で web-public・web-dmz
3. Policies › NAT で dnat-web（宛先ゾーンは untrust、宛先は web-public）→ Policies › Security で allow-web-in・allow-admin-ssh・deny-dmz-to-trust → Commit
4. EXT-CL：curl http://203.0.113.10/ → show session all（203.0.113.10 → 10.190.20.10 に変換）・show log traffic
5. EXT-CL：ssh root@203.0.113.10（届かない）、DMZ-WEB：ping 10.190.10.21（届かず、ログに deny-dmz-to-trust）

### つまずきやすい点

- NAT ルールの to（宛先ゾーン）は、変換前の宛先 203.0.113.10 がいるゾーン＝untrust。dmz にすると一致しない
- セキュリティポリシーの宛先は変換前のアドレス（web-public）、宛先ゾーンは変換後のゾーン（dmz）。web-dmz にすると一致しない
- 公開用のアドレス 203.0.113.10 は PA1 のインターフェースにないが、PA1 が代わりに ARP に答える（NAT のアドレスが外側のサブネットの中にあるとき）
- サービス service-http は tcp/80・8080。dnat-web を service-http にしたので、ssh（22）は変換されず届かない
- deny-dmz-to-trust がなくても interzone-default で拒否されるが、明示したルールにするとログに残る（調べやすい）

### 考えてみよう

答えは「解答例」タブのお題 190 の最後にあります。

1. 宛先 NAT dnat-web のゾーンが from untrust to untrust（to dmz ではない）なのはなぜですか。セキュリティポリシー allow-web-in は、宛先アドレスが web-public（変換前）なのに、宛先ゾーンが dmz（変換後）なのはなぜですか。
2. deny-dmz-to-trust を書かなくても、最後の interzone-default で拒否されます。それでも書くのはなぜですか。
3. 公開する Web サーバーを社内（trust）ではなく DMZ に置くのはなぜですか。

### 変更課題

DMZ-WEB が OS の更新をするため、インターネットの Web（HTTP・HTTPS）と DNS を使えるようにしてください。セキュリティポリシー allow-dmz-out（dmz → untrust、送信元 10.190.20.0/24、アプリ web-browsing・ssl・dns、サービス application-default、許可）と、送信元 NAT snat-dmz（dmz → untrust、10.190.20.0/24 を ethernet1/1 のアドレスに）を作ります。DMZ から社内へは今までどおり拒否します。

- 確かめ方：DMZ-WEB から `curl http://198.51.100.10/` で EXT-WEB のページ（前は `curl -s -m 3 …; echo rc=$?` で rc=28）。PA1 の show session all で 10.190.20.10 が 203.0.113.2 に変わっている。DMZ-WEB から 10.190.10.21 への ping は 0 received のまま
- ヒント：NAT ルールも上から順に見て、最初に合ったものを使います。snat-out は from trust なので、DMZ からの通信には合いません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 190」シートにあります。

## お題 191 BIG-IP の冗長化と Palo Alto（Active-Standby・ConfigSync・公開の組み合わせ）

インターネットに公開する Web を、DMZ の BIG-IP 2 台（Active-Standby）で受けます。Palo Alto（PA1）が公開用のアドレス 203.0.113.12 を BIG-IP の仮想サーバー（10.191.20.100）に変え、BIG-IP が WEB1・WEB2 に振り分けます。BIG-IP は設定を同期（ConfigSync）し、Active の機器が止まっても Standby の機器が引き継ぎます。

### 機器と配線

機器：PA1（社内⇔インターネットと、DMZ の ethernet1/3＝10.191.20.1/24 は設定済み）、ISP-RTR・SW-INET・EXT-WEB・EXT-CL、SW-TRUST・CL1・PC1（10.191.10.0/24）、SW-DMZ（L2）、BIGIP1・BIGIP2（何も設定していない）、SW-SRV（L2）、WEB1・WEB2（10.191.30.21・.22、ゲートウェイは BIG-IP の Floating Self IP 10.191.30.1）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | PA1 | ethernet1/3 | SW-DMZ | GigabitEthernet0/1 |
| 2 | SW-DMZ | FastEthernet0/1・0/2 | BIGIP1・BIGIP2 | 1.1（external） |
| 3 | BIGIP1 | 1.3 | BIGIP2 | 1.3（HA 用） |
| 4 | SW-SRV | FastEthernet0/1・0/2 | BIGIP1・BIGIP2 | 1.2（internal） |
| 5 | SW-SRV | FastEthernet0/3・0/4 | WEB1・WEB2 | Ethernet0 |
| 6〜 | （PA1 から外側・社内はお題 189・190 と同じ） |  |  |  |

### 要件

1. BIGIP1・BIGIP2 に VLAN external（1.1）・internal（1.2）・ha（1.3）と Self IP、デフォルトルート（10.191.20.1）を作る。ConfigSync と Failover（Unicast）のアドレスは ha の Self IP
2. BIGIP1 で BIGIP2 を信頼し（Device Trust）、デバイスグループ dg\_web（Sync-Failover、Network Failover）を作って、最初の同期をする
3. BIGIP1 で Floating Self IP 10.191.30.1（traffic-group-1）、モニター・プール・仮想サーバー vs\_web（10.191.20.100:80、SNAT Auto Map）を作り、dg\_web に同期する
4. PA1 で宛先 NAT dnat-vip（203.0.113.12 の HTTP → 10.191.20.100）とセキュリティポリシー allow-vip-in（untrust → dmz、宛先 203.0.113.12、web-browsing）を作って Commit
5. EXT-CL から http://203.0.113.12/ が見え、BIGIP1 を Standby にしても（Active が BIGIP2 になっても）見える

### パラメータシート

| 項目 | BIGIP1 | BIGIP2 |
| --- | --- | --- |
| ホスト名（デバイス名） | bigip1.minato.local | bigip2.minato.local |
| Self IP external（1.1、Allow None） | 10.191.20.11/24 | 10.191.20.12/24 |
| Self IP internal（1.2、Allow Default） | 10.191.30.11/24 | 10.191.30.12/24 |
| Self IP ha（1.3、Allow Default） | 10.191.99.1/30 | 10.191.99.2/30 |
| ConfigSync・Failover Unicast | 10.191.99.1 | 10.191.99.2 |
| ルート | default → 10.191.20.1 | default → 10.191.20.1 |

| 項目 | 値 |
| --- | --- |
| Device Trust | BIGIP1 で追加：10.191.99.2、bigip2.minato.local、admin／admin |
| デバイスグループ | dg\_web：Sync-Failover、メンバー bigip1・bigip2、Network Failover 有効、自動同期なし |
| Floating Self IP | 10.191.30.1/24（internal、traffic-group-1、Allow Default）＝WEB1・WEB2 のゲートウェイ |
| LTM（BIGIP1 で作って同期） | モニター mon\_web（GET /health.html、Host www.minato.example、200 OK）、プール pool\_web（10.191.30.21:80・.22:80）、vs\_web 10.191.20.100:80（http、SNAT Auto Map） |
| PA1 | アドレス vip-public 203.0.113.12/32・vip-dmz 10.191.20.100/32、NAT dnat-vip（untrust → untrust、vip-public、service-http → vip-dmz）、セキュリティ allow-vip-in（untrust → dmz、vip-public、web-browsing、application-default、allow） |

### 進める順番

1. BIGIP1・BIGIP2：VLAN・Self IP・ルート → Device Management › Devices で ConfigSync と Failover のアドレス（ha の Self IP）
2. BIGIP1：Device Trust で BIGIP2 を追加 → Device Groups で dg\_web → 同期（Sync）。show cm sync-status が In Sync、BIGIP1 が Active
3. BIGIP1：Floating Self IP・モニター・プール・vs\_web → 状態が Changes Pending になる → dg\_web に同期 → BIGIP2 にも vs\_web がある
4. PA1：アドレス・dnat-vip・allow-vip-in → Commit → EXT-CL：curl http://203.0.113.12/
5. BIGIP1 を Standby にする（画面の「Standby にする」、tmsh の run sys failover standby）→ BIGIP2 が Active → EXT-CL から見える

### つまずきやすい点

- 信頼（Device Trust）は相手の Self IP に HTTPS で問い合わせる。相手の Self IP の Port Lockdown が Allow None だとつながらない（ha は Allow Default）
- デバイスグループを作っただけでは設定は同じにならない。最初の同期と、変えるたびの同期（Changes Pending → Sync）が要る
- 同期されるのは LTM の設定と Floating Self IP。VLAN と Floating でない Self IP、ルート、ConfigSync のアドレスは機器ごと（両方に入れる）
- 仮想アドレスと Floating Self IP は Active の機器だけが受ける。Standby の機器の Self IP（.12）に向けても公開サイトは見えない
- PA1 のセキュリティポリシーの宛先は、変換前の 203.0.113.12（vip-public）。10.191.20.100 にすると一致しない

### 考えてみよう

答えは「解答例」タブのお題 191 の最後にあります。

1. SNAT Auto Map の送信元が、BIGIP1 の 10.191.30.11 ではなく Floating Self IP の 10.191.30.1 になるのはなぜですか。各機器の Self IP を使うと、フェイルオーバーのときに何が困りますか。
2. デバイスグループを auto-sync disabled（手で同期）にしたのはなぜですか。同期する向き（どちらの機器から to-group するか）を間違えると、どうなりますか。
3. ConfigSync と Failover の通信に、専用の ha VLAN（1.3）を使うのはなぜですか。2 台の間の通信が切れると何が起きますか。

### 変更課題

お題の最後で BIGIP2 が Active になっています。BIGIP1 を Active に戻し（フェイルバック）、BIGIP1 で pool\_web の振り分け方を Least Connections（member）に変えて、BIGIP2 に同期してください。

- 確かめ方：BIGIP1 の `tmsh show sys failover` が Failover active。変えた直後の `tmsh show cm sync-status` は Changes Pending、同期のあとは In Sync。BIGIP2 の `tmsh list ltm pool pool_web` に load-balancing-mode least-connections-member。EXT-CL から http://203.0.113.12/ が見える
- ヒント：フェイルバックは、いま Active の BIGIP2 で `run sys failover standby`。設定は Active の機器で変え、変えた機器から to-group で同期します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 191」シートにあります。

## お題 192 障害対応 91 BIG-IP

お題 188 を解答例どおりに仕上げた www（vs\_web で HTTPS に転送、vs\_web\_https で SSL オフロード・Cookie パーシステンス）で起きた障害です。BIG-IP の問い合わせは、まず利用者の端末で「つながらない（タイムアウト）／つながるが切られる（RST）／表示されるが中身がおかしい」に分け、BIG-IP で仮想サーバーとプールのメンバーの状態（緑・赤・青）、/var/log/ltm、show sys connection を見ます。

### 192-1 www が開けない

> 申告（Web 担当）：朝から https://www.minato.local/ も http://www.minato.local/ も開けない（curl は Connection reset by peer）。WEB1・WEB2 にログインすると、httpd は動いていて、自分で curl http://localhost/ すると表示される。作業記録：昨夜、ヘルスチェックの内容を見直した（mon\_web）。

ヒント：show ltm pool pool\_web members の Reason と、/var/log/ltm の monitor status down の last error。サーバーは 200 OK を返している。モニターは何を待っている？

### 192-2 いつも WEB1 しか表示されない

> 申告（Web 担当）：www を何度開いても WEB1 しか出ない（Cookie を消しても同じ）。WEB2 は動いていて、WEB2 で curl http://localhost/ は表示される。作業記録：先週、WEB2 をプールに入れ直した。

ヒント：show ltm pool pool\_web members で、WEB2 のメンバーの「アドレス:ポート」を見る。httpd はどのポートで待っている？

### 192-3 HTTPS だけつながらない

> 申告（Web 担当）：http://www.minato.local/ を開くと https に転送されるが、https のページが表示されない（curl -k https://www.minato.local/ は Connection reset by peer）。プールのメンバーは 2 台とも緑。作業記録：vs\_web\_https の設定を整理した。

ヒント：メンバーは緑（モニターは Self IP から届いている）。利用者の通信のとき、サーバーは誰に返事をする？ WEB1・WEB2 のゲートウェイは CORE。list ltm virtual vs\_web\_https と vs\_web の違い。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 192」シートにあります。

## お題 193 障害対応 92 Palo Alto

お題 190 を解答例どおりに仕上げた PA1（社内からインターネット、DMZ-WEB の公開 203.0.113.10）で起きた障害です。Palo Alto の問い合わせは、show log traffic（どのルールで allow／deny か）、show session all（NAT されたか）、test security-policy-match・test nat-policy-match の順に見ます。動いているのはコミット済みの設定（show running …）です。

### 193-1 公開している Web が見えない

> 申告（Web 担当）：インターネットから http://203.0.113.10/ が見えなくなった（EXT-CL の curl がタイムアウト）。社内からインターネットは見える。作業記録：昨夜、インターネットからの不審な通信を止めるルール（block-untrust）を足した。

ヒント：show log traffic の Rule。ルールは上から順に見て、最初に一致したもので決まる。show running security-policy の index。

### 193-2 社内からインターネットが見えない

> 申告（総務）：社内の CL1・PC1 から、インターネットの Web（198.51.100.10）が見えない（タイムアウト）。PA1 のトラフィックログでは allow-out で allow になっている。作業記録：NAT のルールを見直した（アドレスの表記をそろえた）。

ヒント：ポリシーでは許可されている。show session all の（translated IP）。インターネット側は 10.190.x を知らない。show running nat-policy の source。

### 193-3 DMZ-WEB に ssh できない

> 申告（情報システム）：管理者が CL1 から DMZ-WEB（10.190.20.10）に ssh できない（タイムアウト）。作業記録：昨日、PA1 の画面で allow-admin-ssh のルールを作り直した。画面にはルールが出ている。

ヒント：画面（候補の設定）と、動いている設定（show running security-policy）を比べる。画面の上の「コミットしていない変更があります」。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 193」シートにあります。

## お題 194 障害対応 93 冗長化と組み合わせ

お題 191 を解答例どおりに仕上げた公開サイト（PA1 の 203.0.113.12 → BIG-IP 2 台の vs\_web 10.191.20.100 → WEB1・WEB2）で起きた障害です。冗長化した BIG-IP は、いまどちらが Active か（show sys failover）、設定が同じか（show cm sync-status）を最初に見ます。同期される設定と、機器ごとの設定（VLAN・Floating でない Self IP）を分けて考えます。

### 194-1 BIGIP2 が Active になると Web が見えない

> 申告（情報システム）：フェイルオーバーの試験で BIGIP1 を Standby にした（いまは BIGIP2 が Active）。それからインターネットから http://203.0.113.12/ が見えない（EXT-CL の curl は Connection reset by peer）。BIGIP1 が Active のときは見えていた。作業記録：先月、BIGIP2 のケーブルを差し直した。

ヒント：BIGIP2 で show ltm pool pool\_web members と ping 10.191.30.21。VLAN internal はどのインターフェース？（VLAN は同期されない）。キャンバスの BIGIP2 の配線と比べる。

### 194-2 外したはずの WEB1 にアクセスが来る

> 申告（Web 担当）：WEB1 のメンテナンスのため、BIG-IP の画面で WEB1 をプールから外した（無効にした）はずなのに、WEB1 のアクセスログにまだリクエストが来る。作業記録：BIGIP2 の画面で pool\_web の 10.191.30.21:80 を無効にした。

ヒント：show sys failover（変更した BIGIP2 は Active？）。show cm sync-status の Changes Pending と、どちらの機器の変更か。どちらからどちらへ同期する？

### 194-3 公開サイトが見えない（ルールの見直しのあと）

> 申告（Web 担当）：インターネットから http://203.0.113.12/ が見えない（EXT-CL の curl がタイムアウト）。BIG-IP の vs\_web は緑。作業記録：PA1 のセキュリティポリシーを見直し、allow-vip-in の宛先を「本当の宛先」の vip-dmz（10.191.20.100）に直した。

ヒント：show log traffic に何も出ないのは、どのルールにも一致せず interzone-default（既定でログを残さない）で落ちているから。宛先 NAT のとき、セキュリティポリシーの宛先は変換前・変換後のどちらで書く？

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_BIG-IPとPaloAlto.xlsx」の「お題 194」シートにあります。
