<!--SEC 130-->
## お題 130 障害対応 59 ファイル共有

お題 121 を解答例どおりに仕上げた FS01・WEB01・WEB02 で起きた障害です。NFS は「サーバーがいま何を誰に出しているか（exportfs -v）」「クライアントがマウントできているか（df -hT・mount -a）」の順に、Samba は「Samba の設定（testparm）」「Linux の権限（ls -ld）」「SELinux のラベル（ls -Z）」の順に見ます。

### 130-1 WEB02 だけ社内ページが出ない

> 申告（Web 担当）：WEB02（10.121.10.22）の http://localhost/ が、社内ページ（MINATO）ではなく Apache のテストページになっている。WEB01 は正常。作業記録：昨夜、FS01 の /etc/exports を棚卸しして exportfs -r した。WEB02 は今朝、パッチ適用のあと再起動した。

- [ ] WEB02 で社内ページ（MINATO）が出て、再起動しても戻る

ヒント：WEB02 の df -hT に /var/www/html の NFS はあるか。mount -a は何と言うか。FS01 の exportfs -v。

### 130-2 営業部の共有に保存できない

> 申告（営業部 田中）：S:（\\10.121.10.10\sales）のファイルは開けるが、保存しようとすると「アクセスが拒否されました」になる。作業記録：FS01 で、他の部署から中が見えないように /srv/samba/sales の権限を見直した。

- [ ] PC01（tanaka）から S: に保存できる。sato は今までどおり入れない

ヒント：smb.conf は書けると言っていても、Linux の権限が書けなければ書けない。ls -ld /srv/samba/sales のグループの欄。

<!--SEC 131-->
## お題 131 障害対応 60 Linux の AD 参加

お題 122 を解答例どおりに仕上げた APP01・APP02 で起きた障害です。AD のユーザーで入れないときは「Linux から AD のユーザーが見えるか（id ユーザー@ドメイン）」「sssd は動いているか（systemctl status sssd・journalctl -u sssd）」「ログインの許可（realm list・/var/log/secure）」の順に見ます。

### 131-1 AD のユーザーで APP01 に入れない

> 申告（運用）：OPS01 から tanaka@minato.local で APP01 に ssh すると、パスワードを入れても Permission denied になる。APP02 には入れる。作業記録：APP01 の /etc/sssd/sssd.conf を運用チームも読めるように権限を変え、sssd を再起動した。

- [ ] tanaka で APP01 に入れて、sudo も使える

ヒント：id tanaka@minato.local は何と言うか。sssd が起動しないときの journalctl -u sssd。

### 131-2 鈴木さんだけ APP02 に入れない

> 申告（業務部 鈴木）：Linux-Users の鈴木さん（suzuki）が APP02 に ssh できなくなった（パスワードのあと Connection closed）。Linux-Admins の田中さんは入れる。作業記録：APP02 の sssd.conf を整理して、ログインできるグループの行を書き直した。

- [ ] suzuki と tanaka が APP02 に入れる。sato は今までどおり入れない

ヒント：realm list の permitted-groups。/var/log/secure の pam_sss。

<!--SEC 132-->
## お題 132 障害対応 61 性能・容量

お題 123 を解答例どおりに仕上げた APP01 で起きた、性能と容量の問い合わせです。容量は「df（ファイルシステムの使用量）と du（ファイルの合計）が合うか」、性能は「いま重いのは CPU・メモリ・ディスクのどれか（uptime・top・vmstat）」「いつから重いか（sar）」「どのプロセスか（top・ps --sort）」の順に見ます。sysstat の記録（sar）と、お題 123 で作った容量監視（journalctl -t diskcheck）が手がかりになります。

### 132-1 ログを消したのに / が空かない

> 申告（運用）：APP01 の容量監視（diskcheck）が「WARNING: / is 9x% used」を出し続けている。作業記録：昨日、デバッグ出力で大きくなった /var/log/minato/app.log を rm で消した。du で見ると /var/log は小さいのに、df では空いていない。

- [ ] / の使用率が 30% 未満に戻り、minato-app は新しい app.log に書いている

ヒント：消したファイルを、まだ開いているプロセスはないか（lsof +L1）。そのプロセスが閉じるまで、場所は空かない。

### 132-2 午後から業務アプリが遅い

> 申告（業務部）：今日の午後から、APP01 の業務アプリ（minato-app）の応答が遅い。サービスは動いている。作業記録：昨日の夕方、運用チームが /data のバックアップを圧縮するコマンドを手で流した（終わったかは見ていない）。

- [ ] CPU を使い続けているプロセスがなくなり、ロードアベレージが下がる

ヒント：uptime と top で、いま何が CPU を使っているか。sar -u・sar -q で、いつから重くなったか。

### 132-3 ログがローテートされなくなった

> 申告（運用）：APP01 の /var/log/minato のログが、数日前からローテートされず大きくなり続けている（app.log が 2 GB 超え）。作業記録：数日前、/etc/logrotate.d/minato を運用チームのメンバーなら誰でも編集できるように権限を変えた。

- [ ] logrotate が minato の設定を読み、app.log が日付付きの名前に回る

ヒント：logrotate は毎日 logrotate.service で動く。journalctl -u logrotate は何と言っているか。

<!--SEC 133-->
## お題 133 障害対応 62 パッチ適用

お題 124 を解答例どおりに仕上げた環境で起きた障害です。Linux は「どのリポジトリを見ているか（dnf repolist）」「そこに届くか（curl -I）」「サーバー側は動いていて、許可しているか（systemctl・firewall-cmd）」の順に、WSUS は「PC に GPO が入っているか（reg query）」「WSUS のどのグループにいるか（Get-WsusComputer）」の順に見ます。

### 133-1 社内リポジトリから dnf できない

> 申告（運用）：APP02 で dnf check-update を実行すると「Failed to download metadata for repo 'internal-baseos'」で失敗する。APP01・DB01 も同じ。作業記録：REPO01 のファイアウォールで、使っていないサービスの許可を整理した。

- [ ] APP01・APP02・DB01 で dnf check-update が成功する

ヒント：curl -I http://repo01.minato.local/repos/baseos/ の終了コード（7 は接続できない）。REPO01 の firewall-cmd --list-services。

### 133-2 PC01 が Pilot から外れた

> 申告（情報システム）：WSUS01 で、PC01 が Pilot ではなく Unassigned Computers に入ってしまい、Pilot に承認した更新が配られない。作業記録：DC01 の GPO WSUS-Pilot で、ターゲットグループの値を打ち直した。

- [ ] PC01 が WSUS の Pilot に戻る

ヒント：PC01 の reg query HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate の TargetGroup と、WSUS のグループの名前。

<!--SEC 134-->
## お題 134 障害対応 63 IIS と AD CS

お題 125 を解答例どおりに仕上げた WEB01 で起きた障害です。IIS は「サイトは動いているか（Get-Website）」「どのバインドで受けているか（Get-WebBinding）」「https のバインドに証明書が付いているか」の順に見ます。curl の終了コードは、35 が TLS の接続の失敗、60 が証明書を信頼できない、です。

### 134-1 https で開けなくなった

> 申告（総務）：PC01 から https://www.minato.local/ が開けなくなった（接続が切断される）。LNX01 の curl も「SSL」のエラー。作業記録：WEB01 で、https のバインドのホスト名を見直すため、いったん削除して作り直した。

- [ ] PC01（tanaka）と LNX01 から https で開ける

ヒント：作り直したバインドに証明書は付いているか。証明書そのものは Cert:\LocalMachine\My に残っている。

### 134-2 IIS の初期ページが出る

> 申告（総務）：http://www.minato.local/ を開くと、社内ポータルではなく「Internet Information Services」の初期ページが出る。https は開けない。作業記録：昨夜、WEB01 の C:\Sites\intranet のコンテンツを入れ替えるため、IIS で作業した。

- [ ] http・https で社内ポータル（MINATO Intranet）が開ける

ヒント：Get-Website の State。どのサイトが *:80: を持っているか。

<!--SEC 135-->
## お題 135 障害対応 64 フェイルオーバークラスタ

お題 126 を解答例どおりに仕上げたクラスター MINATO-CL で起きた障害です。WSFC は「クラスターは動いているか・クォーラムは何か（Get-ClusterNode・Get-ClusterQuorum）」「役割と所有ノード（Get-ClusterGroup）」「ノードから共有ディスクが見えるか（Get-IscsiSession・Get-Disk）」の順に見ます。イベントログの 1135（ノードが外れた）・1177（クォーラムを失った）・1069（リソースの失敗）が手がかりになります。クラスターの操作は MINATO\Administrator で行います。

### 135-1 NODE01 が落ちたらクラスターごと止まった

> 申告（情報システム）：NODE01 が電源の故障で落ちたら、\\FS-CL\Data が使えなくなった。NODE02 は動いている。以前のテストでは NODE02 に切り替わった。作業記録：先週、監視ディスク（Witness）を別の用途に回すため、クラスターのクォーラムの設定を変えた。

- [ ] NODE01 を戻してクラスターを動かし、次に NODE01 が落ちても NODE02 で使える

ヒント：NODE02 の Get-ClusterGroup と Get-WinEvent。監視のない 2 ノードで、票を持っているのはどちらか。

### 135-2 FS-CL を NODE02 に移せない

> 申告（情報システム）：NODE01 の月例パッチの前に FS-CL を NODE02 に移そうとしたら失敗した（NODE01 で動いたまま）。作業記録：先月、NODE02 で iSCSI の接続をいったん切って、つなぎ直した。そのあと NODE02 は再起動している。

- [ ] FS-CL を NODE02 に移せて、NODE02 を再起動しても移せる

ヒント：NODE02 の Get-IscsiSession と Get-IscsiTarget の IsConnected。つなぎ直したときの -IsPersistent。

<!--SEC 136-->
## お題 136 障害対応 65 メールとプロキシ

お題 127 を解答例どおりに仕上げた環境で起きた障害です。メールは「送った側のキュー（mailq）」「受け取る側のログ（/var/log/maillog の reject・status=）」「Postfix の設定（postconf）」の順に、プロキシは「ブラウザーに出たエラーの種類」「プロキシの access.log」「プロキシ自身の名前解決」の順に見ます。

### 136-1 取引先へのメールが届かない

> 申告（業務部）：APP01 から取引先（partner@example.net）に送った受注メールが届かない。社内あて（admin@minato.local）は届く。作業記録：MAIL01 で、PC のセグメントからもメールを送れるように mynetworks を書き換えた。

- [ ] 届いていなかった受注メールが EXT01 に届き、PC01 からの社外あての中継は今までどおり断られる

ヒント：APP01 の mailq に残っている理由。MAIL01 の maillog の NOQUEUE: reject と postconf mynetworks。

### 136-2 全社でインターネットの Web が見られない

> 申告（全社）：インターネットの Web が見られない。ブラウザーに Squid のエラー（ERR_DNS_FAIL：Unable to determine IP address from host name）が出る。作業記録：PROXY01 の DNS サーバーを、新しい DNS サーバー（10.127.10.54、構築中）に切り替えた。

- [ ] PC01 からプロキシ経由で www.example.com が開ける

ヒント：名前を引いているのは PC ではなくプロキシ。PROXY01 の /etc/resolv.conf と dig。

<!--SEC 137-->
## お題 137 障害対応 66 Pacemaker

お題 128 を解答例どおりに仕上げた webcluster で起きた障害です。Pacemaker は「pcs status（どこで動いているか・Failed Resource Actions）」「pcs constraint（どこで動いてはいけないか）」「失敗したノードの設定」の順に見ます。確かめるときは pcs node standby で NODE1 を外し、終わったら unstandby で戻します。

### 137-1 NODE1 を standby にしたら Web が止まった

> 申告（運用）：NODE1 の保守のため pcs node standby node1.minato.local をしたら、Web（www.minato.local）が止まった。unstandby で戻すと Web も戻った。作業記録：先月、NODE2 の障害対応をした（そのときは NODE2 にリソースが来ないようにしていた）。

- [ ] NODE1 を standby にすると NODE2 で Web が動く

ヒント：pcs constraint に、自分で作った覚えのない制約はないか（cli- で始まる名前）。

### 137-2 NODE2 に切り替わると Web が起動しない

> 申告（運用）：NODE1 の保守で standby にしたら、Web が NODE2 に移らず止まったままになった。NODE1 を unstandby にしたら戻った。作業記録：NODE2 の /etc/httpd/conf.d の中で、要らなさそうなファイルを整理した。

- [ ] NODE1 を standby にすると NODE2 で Web が動き、pcs status に失敗の記録が残っていない

ヒント：pcs status の Failed Resource Actions。apache のリソースは何を見て「動いている」と判断するか。

<!--SEC 138-->
## お題 138 障害対応 67 Java の 3 層

お題 129 を解答例どおりに仕上げた 3 層で起きた障害です。3 層は、利用者に近い側から 1 層ずつ「その層だけで動くか」を確かめます。WEB01 で curl http://localhost/order/、APP01 で curl http://localhost:8080/minato-order/、DB01 で sudo -u postgres psql。エラーの番号は、503 が WEB01 から先へつなげない、500 がアプリの中のエラー（メッセージに原因）です。

### 138-1 注文画面が 500（Permission denied）

> 申告（業務部）：CL01 で http://www.minato.local/order/ を開くと 500 エラー（java.io.FileNotFoundException …(Permission denied)）。作業記録：APP01 で、/etc/minato の設定ファイルの権限をセキュリティ基準に合わせた（root だけが読める）。

- [ ] 注文の一覧が出て、app.properties は root と tomcat だけが読める

ヒント：Tomcat はどのユーザーで動いているか（ps -eo user,comm）。ls -l /etc/minato。

### 138-2 注文画面が 500（password authentication failed）

> 申告（業務部）：注文画面が 500 エラー（PSQLException: FATAL: password authentication failed for user "app"）。作業記録：DB01 で、アプリ用のユーザー app のパスワードを定期変更した（新しいパスワードは App#Db2027）。

- [ ] 新しいパスワードのまま、注文の一覧と追加ができる

ヒント：アプリはどこからパスワードを読んでいるか。APP01 から psql で新しいパスワードを試す。

### 138-3 注文画面が 503

> 申告（業務部）：注文画面（http://www.minato.local/order/）が 503 Service Unavailable になる。APP01 で curl http://localhost:8080/minato-order/ は動く。作業記録：WEB01 で、監査の指摘に合わせて SELinux の設定（ブール値）を見直した。

- [ ] 注文の一覧が出て、SELinux は Enforcing のまま

ヒント：WEB01 の /var/log/audit/audit.log の denied と getsebool。
