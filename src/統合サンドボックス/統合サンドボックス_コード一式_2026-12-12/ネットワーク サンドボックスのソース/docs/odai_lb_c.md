<!--SEC 192-->
## お題 192 障害対応 91 BIG-IP

お題 188 を解答例どおりに仕上げた www（vs_web で HTTPS に転送、vs_web_https で SSL オフロード・Cookie パーシステンス）で起きた障害です。BIG-IP の問い合わせは、まず利用者の端末で「つながらない（タイムアウト）／つながるが切られる（RST）／表示されるが中身がおかしい」に分け、BIG-IP で仮想サーバーとプールのメンバーの状態（緑・赤・青）、/var/log/ltm、show sys connection を見ます。

### 192-1 www が開けない

> 申告（Web 担当）：朝から https://www.minato.local/ も http://www.minato.local/ も開けない（curl は Connection reset by peer）。WEB1・WEB2 にログインすると、httpd は動いていて、自分で curl http://localhost/ すると表示される。作業記録：昨夜、ヘルスチェックの内容を見直した（mon_web）。

- [ ] プールのメンバーが 2 台とも緑（available）になり、CL1 から https://www.minato.local/ が表示される（http は https に転送される）

ヒント：show ltm pool pool_web members の Reason と、/var/log/ltm の monitor status down の last error。サーバーは 200 OK を返している。モニターは何を待っている？

### 192-2 いつも WEB1 しか表示されない

> 申告（Web 担当）：www を何度開いても WEB1 しか出ない（Cookie を消しても同じ）。WEB2 は動いていて、WEB2 で curl http://localhost/ は表示される。作業記録：先週、WEB2 をプールに入れ直した。

- [ ] WEB2 もプールで緑になり、Cookie なしで何度か開くと WEB1・WEB2 の両方が出る

ヒント：show ltm pool pool_web members で、WEB2 のメンバーの「アドレス:ポート」を見る。httpd はどのポートで待っている？

### 192-3 HTTPS だけつながらない

> 申告（Web 担当）：http://www.minato.local/ を開くと https に転送されるが、https のページが表示されない（curl -k https://www.minato.local/ は Connection reset by peer）。プールのメンバーは 2 台とも緑。作業記録：vs_web_https の設定を整理した。

- [ ] CL1 から curl -k -L http://www.minato.local/ で表示される。Cookie パーシステンスと X-Forwarded-For はそのまま

ヒント：メンバーは緑（モニターは Self IP から届いている）。利用者の通信のとき、サーバーは誰に返事をする？ WEB1・WEB2 のゲートウェイは CORE。list ltm virtual vs_web_https と vs_web の違い。

<!--SEC 193-->
## お題 193 障害対応 92 Palo Alto

お題 190 を解答例どおりに仕上げた PA1（社内からインターネット、DMZ-WEB の公開 203.0.113.10）で起きた障害です。Palo Alto の問い合わせは、show log traffic（どのルールで allow／deny か）、show session all（NAT されたか）、test security-policy-match・test nat-policy-match の順に見ます。動いているのはコミット済みの設定（show running …）です。

### 193-1 公開している Web が見えない

> 申告（Web 担当）：インターネットから http://203.0.113.10/ が見えなくなった（EXT-CL の curl がタイムアウト）。社内からインターネットは見える。作業記録：昨夜、インターネットからの不審な通信を止めるルール（block-untrust）を足した。

- [ ] EXT-CL から http://203.0.113.10/ が見える。block-untrust は残し、公開している HTTP 以外のインターネットからの通信は block-untrust で止まる（ログに残る）

ヒント：show log traffic の Rule。ルールは上から順に見て、最初に一致したもので決まる。show running security-policy の index。

### 193-2 社内からインターネットが見えない

> 申告（総務）：社内の CL1・PC1 から、インターネットの Web（198.51.100.10）が見えない（タイムアウト）。PA1 のトラフィックログでは allow-out で allow になっている。作業記録：NAT のルールを見直した（アドレスの表記をそろえた）。

- [ ] CL1 から curl http://198.51.100.10/ が表示され、show session all で送信元が 203.0.113.2 に変わっている

ヒント：ポリシーでは許可されている。show session all の（translated IP）。インターネット側は 10.190.x を知らない。show running nat-policy の source。

### 193-3 DMZ-WEB に ssh できない

> 申告（情報システム）：管理者が CL1 から DMZ-WEB（10.190.20.10）に ssh できない（タイムアウト）。作業記録：昨日、PA1 の画面で allow-admin-ssh のルールを作り直した。画面にはルールが出ている。

- [ ] test security-policy-match（trust → dmz、10.190.10.21 → 10.190.20.10、ssh）で allow-admin-ssh になる

ヒント：画面（候補の設定）と、動いている設定（show running security-policy）を比べる。画面の上の「コミットしていない変更があります」。

<!--SEC 194-->
## お題 194 障害対応 93 冗長化と組み合わせ

お題 191 を解答例どおりに仕上げた公開サイト（PA1 の 203.0.113.12 → BIG-IP 2 台の vs_web 10.191.20.100 → WEB1・WEB2）で起きた障害です。冗長化した BIG-IP は、いまどちらが Active か（show sys failover）、設定が同じか（show cm sync-status）を最初に見ます。同期される設定と、機器ごとの設定（VLAN・Floating でない Self IP）を分けて考えます。

### 194-1 BIGIP2 が Active になると Web が見えない

> 申告（情報システム）：フェイルオーバーの試験で BIGIP1 を Standby にした（いまは BIGIP2 が Active）。それからインターネットから http://203.0.113.12/ が見えない（EXT-CL の curl は Connection reset by peer）。BIGIP1 が Active のときは見えていた。作業記録：先月、BIGIP2 のケーブルを差し直した。

- [ ] BIGIP2 が Active のまま、EXT-CL から http://203.0.113.12/ が見え、BIGIP2 のプールのメンバーが 2 台とも緑

ヒント：BIGIP2 で show ltm pool pool_web members と ping 10.191.30.21。VLAN internal はどのインターフェース？（VLAN は同期されない）。キャンバスの BIGIP2 の配線と比べる。

### 194-2 外したはずの WEB1 にアクセスが来る

> 申告（Web 担当）：WEB1 のメンテナンスのため、BIG-IP の画面で WEB1 をプールから外した（無効にした）はずなのに、WEB1 のアクセスログにまだリクエストが来る。作業記録：BIGIP2 の画面で pool_web の 10.191.30.21:80 を無効にした。

- [ ] Active の BIG-IP で WEB1（10.191.30.21:80）が無効になり、EXT-CL から開くと WEB2 だけが出る。2 台は In Sync

ヒント：show sys failover（変更した BIGIP2 は Active？）。show cm sync-status の Changes Pending と、どちらの機器の変更か。どちらからどちらへ同期する？

### 194-3 公開サイトが見えない（ルールの見直しのあと）

> 申告（Web 担当）：インターネットから http://203.0.113.12/ が見えない（EXT-CL の curl がタイムアウト）。BIG-IP の vs_web は緑。作業記録：PA1 のセキュリティポリシーを見直し、allow-vip-in の宛先を「本当の宛先」の vip-dmz（10.191.20.100）に直した。

- [ ] EXT-CL から http://203.0.113.12/ が見える。test security-policy-match（untrust → dmz、宛先 203.0.113.12、web-browsing）で allow-vip-in

ヒント：show log traffic に何も出ないのは、どのルールにも一致せず interzone-default（既定でログを残さない）で落ちているから。宛先 NAT のとき、セキュリティポリシーの宛先は変換前・変換後のどちらで書く？
