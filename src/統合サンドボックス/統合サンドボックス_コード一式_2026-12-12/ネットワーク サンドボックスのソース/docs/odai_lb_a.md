<!--SEC intro-->
# お題集（BIG-IP と Palo Alto 編）

データセンターやインターネットの出入口でよく使われる 2 つの製品のお題です。F5 の BIG-IP（ロードバランサー）で Web サーバーへの通信を振り分け、Palo Alto Networks の次世代ファイアウォール（PA-VM）でインターネットとの境界を守ります。お題 187〜191 が構築、お題 192〜194 は完成形に入れた障害を直す障害対応です。

BIG-IP は、利用者からの通信を「仮想サーバー」（VIP、例：10.187.30.100:80）でいったん受け止め、後ろの Web サーバー（プールのメンバー）を 1 台選んで、BIG-IP からあらためてつなぎます（フルプロキシ）。サーバーが動いているかはヘルスモニターで確かめ、止まったサーバーには振りません。Palo Alto は、インターフェースを「ゾーン」（trust・untrust・dmz）に入れ、ゾーンからゾーンへの通信を、上から順に並べた「セキュリティポリシー」で許可・拒否します。どのアプリか（App-ID）でも判断できるのが特徴です。

作業は 2 通りでできます。BIG-IP はコンソール（bash から tmsh）と、選ぶと出る「BIG-IP の画面（Configuration Utility）」。Palo Alto はコンソール（運用モード > と設定モード #）と、選ぶと出る「Palo Alto の画面（Web UI）」です。Palo Alto は、設定しただけでは動かず、Commit してはじめて反映されます（画面にも「コミットしていない変更があります」と出ます）。BIG-IP の tmsh の変更はすぐ効きますが、save sys config で保存しないと再起動で消えます（画面での変更はすぐ保存されます）。

| お題 | 内容 | おもな技術 | 難易度 | 目安 |
| --- | --- | --- | --- | --- |
| 187 BIG-IP の基本 | Web サーバー 2 台を 1 つの VIP で公開し、交互に振り分ける | VLAN、Self IP、ヘルスモニター、プール、仮想サーバー、SNAT Auto Map | ★★ | 2 時間 |
| 188 HTTPS とパーシステンス | BIG-IP で HTTPS を終端し、HTTP は HTTPS に転送、同じ利用者は同じサーバーへ | 証明書、Client SSL プロファイル、iRule、Cookie パーシステンス、X-Forwarded-For | ★★★ | 2〜3 時間 |
| 189 Palo Alto の基本 | 社内からインターネットの Web を見られるようにする | L3 インターフェース、ゾーン、仮想ルーター、管理プロファイル、セキュリティポリシー、App-ID、送信元 NAT、Commit | ★★ | 2 時間 |
| 190 Palo Alto で DMZ を公開 | DMZ の Web サーバーをインターネットに公開し、DMZ から社内へは行かせない | 宛先 NAT、アドレスオブジェクト、NAT とポリシーのゾーン・アドレスの考え方、ログ | ★★★ | 2〜3 時間 |
| 191 BIG-IP の冗長化と Palo Alto | BIG-IP を 2 台で Active-Standby にし、Palo Alto の公開と組み合わせる | デバイストラスト、デバイスグループ、ConfigSync、traffic-group-1、Floating Self IP、フェイルオーバー | ★★★★ | 3 時間 |
| 192 障害対応 91 BIG-IP | お題 188 の完成形に入れた 3 つの障害を直す | ヘルスモニター、プールのメンバー、SNAT | ★★ | 1〜2 時間 |
| 193 障害対応 92 Palo Alto | お題 190 の完成形に入れた 3 つの障害を直す | ルールの順番、NAT、Commit | ★★★ | 1〜2 時間 |
| 194 障害対応 93 冗長化と組み合わせ | お題 191 の完成形に入れた 3 つの障害を直す | 同期されない設定、ConfigSync、NAT とポリシー | ★★★ | 1〜2 時間 |

アドレスは、お題 187 が 10.187.x.0/24、…、お題 191 が 10.191.x.0/24 です（お題の番号がそのまま第 2 オクテット）。インターネット側は、Palo Alto の外側が 203.0.113.0/28（PA1 が .2、ISP-RTR が .1）、インターネットのサーバーと利用者が 198.51.100.0/24（EXT-WEB .10、EXT-CL .50）です。BIG-IP のユーザーは admin／admin、Palo Alto は admin です。スイッチ・ルーターのコンソールはパスワードなしで開きます。

### このタブで使う考え方

| 言葉 | 意味 |
| --- | --- |
| 仮想サーバー（Virtual Server・VIP） | 利用者がつなぐ先（アドレスとポート）。BIG-IP はここで接続を受け止め、プールから 1 台選んで、あらためてサーバーにつなぐ |
| プールとメンバー | 振り分け先のサーバーの集まり（pool_web）と、その 1 台（10.187.20.11:80）。振り分け方は Round Robin（交互）など |
| ヘルスモニター | メンバーが動いているかを決まった間隔で確かめる仕組み。HTTP モニターは Send String を送り、応答に Receive String があれば up。down のメンバーには振らない |
| ノード | メンバーのアドレス（サーバーそのもの）。プールにメンバーを足すと自動でできる |
| Self IP | BIG-IP 自身のアドレス（VLAN ごと）。Floating Self IP（traffic-group-1）は冗長化したときに Active の機器だけが持つ |
| Port Lockdown | Self IP で受け付けるポート。Allow None（何も受けない）、Allow Default（管理・同期・冗長化に要るもの）など。外側は None が基本 |
| SNAT（Auto Map） | BIG-IP がサーバーにつなぐときの送信元を、BIG-IP の Self IP に変える。サーバーの戻りが必ず BIG-IP に戻る（サーバーのゲートウェイが BIG-IP でなくてもよい）。代わりにサーバーのログの送信元は BIG-IP になる |
| X-Forwarded-For | 本当の利用者のアドレスを入れる HTTP のヘッダー。HTTP プロファイルで挿入し、サーバーのログの書式（LogFormat）で使う |
| SSL オフロード | HTTPS を BIG-IP で終える（Client SSL プロファイルに証明書と鍵）。サーバーとは HTTP で話すので、サーバーは暗号化の負担がない |
| パーシステンス | 同じ利用者を同じサーバーに振ること。Cookie（BIG-IP が BIGipServer＜プール名＞の Cookie を入れる）や送信元アドレス |
| iRule | 通信の中身を見て動きを変える小さなスクリプト。_sys_https_redirect は最初からある「HTTPS に転送する」iRule |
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
