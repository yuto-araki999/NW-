<!--SEC 208-->
## お題 208 障害対応 97 NSG・ロード バランサー・NAT ゲートウェイ

お題 204 を解答例どおりに仕上げた環境（lb-web で vm-web1・vm-web2 に振り分け、NAT ゲートウェイで送信、nsg-web で HTTP と事務所の SSH を許可）で起きた障害です。クラウドの通信の障害は「どこで捨てられているか」を、部品の順に確かめます。タイムアウト（応答がない）は途中で捨てられていて、拒否・403・470 などは相手まで届いて断られています。ポータルの Network Watcher（IP フローの確認・次ホップ）、ロード バランサーの分析情報、アクティビティ ログ（だれが何を変えたか）を使います。

### 208-1 ロード バランサーの IP に届かない

> 申告（Web 担当）：社内（ADMIN）からロード バランサー lb-web のパブリック IP（pip-lb）に curl するとタイムアウトする。ssh -p 50001 では vm-web1 に入れて、vm-web1 の中で curl -s localhost すると「vm-web1」が返る。作業記録：昨夜、不審なアクセスがあったので、ネットワーク セキュリティ グループに一時的な遮断の規則を入れた（いまはもう要らない）。その際、ほかの規則の優先度も入れ替えた。

- [ ] ADMIN：curl http://＜pip-lb＞/ を繰り返すと vm-web1・vm-web2 が返る

ヒント：IP フローの確認（vm-web1、受信、TCP 80、リモート 198.51.100.2）はどの規則で決まる？ NSG の規則は名前ではなく優先度の数字の順。

### 208-2 Web だけ全部つながらない

> 申告（Web 担当）：社内からロード バランサー lb-web のパブリック IP に curl するとタイムアウトする（どちらの VM にも振り分けられない）。ssh -p 50001・50002 ではどちらの VM にも入れて、nginx は動いている（systemctl status nginx は active）。作業記録：昨日、正常性プローブの設定を見直した。

- [ ] 分析情報（バックエンドの正常性）で 2 台とも正常、curl で両方が返る

ヒント：インバウンド NAT 規則（SSH）は正常性プローブと関係なく転送される。HTTP の負荷分散規則は？ プローブはどのポートに何を送っている？ VM の中でそのポートに curl すると？

### 208-3 VM から apt update ができない

> 申告（Web 担当）：vm-web1 で apt update が失敗する（Could not connect to azure.archive.ubuntu.com:80 … connection timed out）。ロード バランサー経由の Web はふつうに見える。作業記録：先週、コスト見直しのため NAT ゲートウェイの設定を変えた。

- [ ] vm-web1・vm-web2 で apt update が成功し、curl -s ifconfig.me が pip-natgw の IP

ヒント：snet-web はプライベート サブネット。インターネットへの出口（NAT ゲートウェイ・パブリック IP・ロード バランサーの送信規則）は何が残っている？ 負荷分散規則のアウトバウンド SNAT は？

<!--SEC 209-->
## お題 209 障害対応 98 ルート・ピアリング・Azure Firewall

お題 205 を解答例どおりに仕上げた環境（スポーク間とインターネットへの通信は rt-spoke で fw-odai205 を通り、ポリシーで許可したものだけ通る）で起きた障害です。ファイアウォールを通す構成では「行きと戻りの両方が同じファイアウォールを通るか」「ルートのネクスト ホップがファイアウォールのプライベート IP か」「規則に合うか（ログ）」を確かめます。

### 209-1 スポーク間の ping が通らない

> 申告（アプリ担当）：vm-spoke1 から vm-spoke2（10.225.1.4）に ping が通らない（以前は通った）。ファイアウォールのログ（AZFWNetworkRule）には vm-spoke1 → vm-spoke2 の ICMP が許可（Allow）で出ている。作業記録：vnet-spoke2 のサブネットの設定を見直した。

- [ ] vm-spoke1 → vm-spoke2 の ping が通る

ヒント：行きはファイアウォールで許可されて vm-spoke2 に届いている。vm-spoke2 から 10.215.1.4 への戻りは、どのルートで送られる？（vm-spoke2 の有効なルート）

### 209-2 スポークから外にも隣にも出られない

> 申告（アプリ担当）：両方のスポークの VM で apt update が失敗し、VM 同士の ping も通らなくなった。ファイアウォールのログには、そのころから何も出ていない。作業記録：昨日、ルート テーブル rt-spoke のルートを入れ直した。

- [ ] 両方のスポークで apt update が成功、スポーク間の ping が通る

ヒント：ログに何も出ない＝ファイアウォールまで届いていない。次ホップ（vm-spoke1 → 8.8.8.8）は何を指している？ ファイアウォールのプライベート IP は？

### 209-3 vm-spoke2 だけ apt が 470

> 申告（アプリ担当）：vm-spoke2 で apt update すると「470  status code 470」で失敗する（vm-spoke1 はできる）。作業記録：先週、ファイアウォール ポリシーのアプリケーション規則を整理した。

- [ ] vm-spoke2 で apt update が成功する

ヒント：470 はファイアウォールが返している（届いているが拒否）。vm-spoke2 から curl -s http://azure.archive.ubuntu.com/ の本文と、ファイアウォールのログ（AZFWApplicationRule）。アプリケーション規則の送信元は？

<!--SEC 210-->
## お題 210 障害対応 99 VPN・ゲートウェイ転送・プライベート DNS

お題 206・207 を解答例どおりに仕上げた環境（R1 ⇔ vgw-odai206 の IPsec と BGP、スポークはゲートウェイ転送、ストレージはプライベート エンドポイントだけ、ADMIN の DNS は受信エンドポイント 10.206.3.4）で起きた障害です。VPN は「IKE と IPsec（トンネル）→ BGP（経路）→ ルート（両側）」の順に、名前を使う通信は「名前解決の答え（nslookup）」から確かめます。

### 210-1 社内から Azure に届かない

> 申告（社内の利用者）：社内（ADMIN）から vm-app1（10.206.1.4）に ping が通らない。ポータルで接続 cn-office の状態を見ると「接続済み」ではない。R1 の設定は変えていない。作業記録：昨日、セキュリティ点検で接続の共有キーを変えた。

- [ ] 接続 cn-office が 接続済み、R1 で show crypto ikev2 sa が READY、ADMIN から vm-app1・vm-spoke1 に ping が通る

ヒント：R1 の show crypto ikev2 sa は？ 共有キーは両側で同じでなければならない。R1 の設定（変えていない）と Azure の接続の共有キーを比べる。

### 210-2 社内からスポークにだけ届かない

> 申告（社内の利用者）：社内（ADMIN）から vm-spoke1（10.216.1.4）にだけ ping が通らない（vm-app1 10.206.1.4 には通る）。作業記録：昨日、スポーク側のピアリングを作り直した。

- [ ] R1 の show ip bgp に 10.216.0.0/16、ADMIN から vm-spoke1 に ping が通る

ヒント：R1 は 10.216.0.0/16 を BGP で受け取っている？ VPN ゲートウェイがスポークの経路を広告するのは、どんなピアリングのとき？ vm-spoke1 の有効なルートに 192.168.1.0/24 はある？

### 210-3 ストレージに AuthorizationFailure

> 申告（社内の利用者）：社内の ADMIN で az storage blob list --account-name stminato207lab -c docs --auth-mode key を実行すると「This request is not authorized to perform this operation.（AuthorizationFailure）」になる。先週はできた。VPN（接続 cn-office）は接続済み。作業記録：昨日、使っていないプライベート DNS ゾーンのリンクを整理した。

- [ ] ADMIN：nslookup stminato207lab.blob.core.windows.net が 10.206.2.4、az storage blob list で hello.txt

ヒント：AuthorizationFailure は、パブリックのエンドポイントに届いて断られている（パブリック ネットワーク アクセス無効）。名前はプライベート IP になっている？ 受信エンドポイントが答えるのは、vnet-odai206 から見えるゾーンだけ。
