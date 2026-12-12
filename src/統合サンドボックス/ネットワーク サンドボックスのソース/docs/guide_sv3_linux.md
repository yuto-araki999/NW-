### ファイル共有（NFS・Samba）（お題 121・130）

| コマンド | 意味・使い方 |
| --- | --- |
| /etc/exports → exportfs -r → exportfs -v | NFS で出すディレクトリと相手（ro・rw・sync・root_squash・all_squash・anonuid）。書き換えたら exportfs -r。サービスは nfs-server |
| showmount -e ＜サーバー＞ | サーバーが出している共有と相手を、クライアントから見る |
| mount -t nfs ＜サーバー＞:＜パス＞ ＜マウント先＞・/etc/fstab（_netdev）→ mount -a | NFS をマウントする。df -hT で nfs4 と出る。nfsstat -m でマウントのオプション |
| /etc/samba/smb.conf → testparm -s | Samba の設定（[global] の workgroup・hosts allow、共有ごとの path・valid users・writable・create mask・force group）。サービスは smb |
| smbpasswd -a ＜ユーザー＞・pdbedit -L | Samba 用のパスワードを登録する（Linux のユーザーが先に要る）。pdbedit -L で登録済みの一覧 |
| smbclient -L //＜サーバー＞ -U ＜ユーザー＞・smbclient //＜サーバー＞/＜共有＞ -U ＜ユーザー＞ -c 'put ＜ファイル＞' | 共有の一覧、ファイルの出し入れ。権限が無いと NT_STATUS_ACCESS_DENIED |
| smbstatus | いまつながっている人と開いているファイル |
| semanage fcontext -a -t samba_share_t '＜パス＞(/.\*)?' → restorecon -Rv ＜パス＞ | Samba で出すディレクトリの SELinux のラベル。NFS を httpd で出すときは setsebool -P httpd_use_nfs on |

### AD 参加（realm・SSSD）（お題 122・131）

| コマンド | 意味・使い方 |
| --- | --- |
| realm discover ＜ドメイン＞ | DNS で DC を探し、種類と必要なパッケージ（required-package）を出す。何も出ないときは DNS を疑う |
| realm join --computer-ou="＜OU＞" -U ＜管理者＞ ＜ドメイン＞ | ドメインに参加する（コンピューターアカウント、/etc/krb5.keytab、sssd.conf、authselect を作る）。realm leave で抜ける |
| realm list | 参加の状態（configured: kerberos-member）、login-policy、permitted-groups |
| realm deny --all → realm permit -g ＜グループ＞ | ログインできるグループを決める（sssd.conf の simple_allow_groups） |
| id ＜ユーザー＞@＜ドメイン＞・getent passwd ＜ユーザー＞@＜ドメイン＞ | AD のユーザーとグループが見えるか |
| sssctl domain-status ＜ドメイン＞・sss_cache -E | SSSD がオンラインか。キャッシュを消す |
| klist -k・kinit ＜ユーザー＞・klist・kdestroy | keytab の中身（コンピューターの鍵）、Kerberos のチケット |
| journalctl -u sssd・/var/log/secure | sssd が起動しない理由（sssd.conf は 600 でないと起動しない）、ログインを断った理由（pam_sss の Access denied） |
| /etc/sudoers.d/＜名前＞ → visudo -c | AD のグループに sudo を許す（%＜グループ＞@＜ドメイン＞ ALL=(ALL) ALL）。440 にする |

### 運用の仕組み（sysstat・logrotate・journald・タイマー）と性能の調べ方（お題 123・132）

| コマンド | 意味・使い方 |
| --- | --- |
| systemctl enable --now sysstat → sar -u・-r・-q・-d・-n DEV | 10 分ごとの記録（sysstat-collect.timer）。-u CPU、-r メモリ、-q ロードアベレージ、-d ディスク、-n DEV ネットワーク。-s・-e で時刻、-f /var/log/sa/saDD で前の日 |
| top・ps aux --sort=-%cpu・pidstat・mpstat・vmstat・iostat -x・free -h・uptime | いま重いもの。top の %CPU はコア 1 つで 100% |
| /etc/logrotate.d/＜名前＞ → logrotate -d ＜ファイル＞・logrotate -vf /etc/logrotate.conf | ローテーションの設定（daily・rotate・compress・delaycompress・dateext・copytruncate・missingok・notifempty・su）。-d は試すだけ、-f は今すぐ。グループやほかの人が書ける設定は読まない |
| /etc/systemd/journald.conf.d/＜名前＞.conf（Storage=persistent・SystemMaxUse）→ systemctl restart systemd-journald | ジャーナルを /var/log/journal に残す。journalctl --list-boots・journalctl -b -1・journalctl --disk-usage |
| journalctl -u ＜サービス＞・-t ＜タグ＞・-p warning・--since | ログを絞って見る。logger -t ＜タグ＞ -p user.warning ＜文＞ で書き込む |
| ＜名前＞.service（Type=oneshot）＋ ＜名前＞.timer（OnCalendar・Persistent）→ systemctl daemon-reload → systemctl enable --now ＜名前＞.timer | 決まった時刻に動かす（cron の代わり）。systemctl list-timers で次の時刻 |
| df -h・du -sh ＜パス＞/\*・lsof +L1 | 容量。消したのに空かないときは lsof +L1 に (deleted)。開いているプロセスを再起動するか : > /proc/＜PID＞/fd/＜番号＞ |
| kill ＜PID＞・nice -n 19 ＜コマンド＞・renice | プロセスを止める、優先度を下げる |

### パッチ適用（dnf・社内リポジトリ）（お題 124・133）

| コマンド | 意味・使い方 |
| --- | --- |
| dnf reposync --repoid=＜ID＞ --newest-only --download-metadata -p ＜置き場所＞ | 公開リポジトリを手元に写す（社内リポジトリ）。httpd で公開する |
| /etc/yum.repos.d/＜名前＞.repo・dnf config-manager --set-disabled ＜ID＞・--set-enabled ＜ID＞ | リポジトリの追加と無効化。dnf repolist で確かめる。dnf clean all でキャッシュを消す |
| dnf check-update --security・dnf updateinfo list・dnf upgrade --security -y・dnf upgrade -y | セキュリティ更新だけ、またはすべて更新する |
| dnf needs-restarting -r・grubby --default-kernel・uname -r・rpm -q kernel | 再起動が要るか、次に起動するカーネル、いまのカーネル |
| dnf versionlock add ＜パッケージ＞・dnf versionlock list・dnf versionlock delete ＜パッケージ＞ | 版を固定する（python3-dnf-plugin-versionlock） |
| dnf history・dnf history info ＜番号＞・dnf history undo ＜番号＞ | いつ何を入れたか、取り消す |
| /etc/dnf/dnf.conf の proxy= | dnf をプロキシ経由にする |

### メール（Postfix）とプロキシ（Squid）（お題 127・136）

| コマンド | 意味・使い方 |
| --- | --- |
| postconf -e '＜名前＞ = ＜値＞'・postconf -n・postconf ＜名前＞ | main.cf を書き換える、既定から変えた行だけ出す。myhostname・mydomain・myorigin・inet_interfaces・mydestination・mynetworks・relayhost・home_mailbox |
| postfix check → systemctl reload postfix | 設定の検査と反映 |
| /etc/aliases → newaliases・postalias -q ＜名前＞ hash:/etc/aliases | 転送先の別名 |
| mail -s ＜件名＞ ＜あて先＞（s-nail）・sendmail | メールを送る。Windows は Send-MailMessage -SmtpServer |
| /var/log/maillog（status=sent・deferred・bounced、Relay access denied）・mailq・postqueue -f・postsuper -d ALL | 送った結果、たまったキュー、今すぐ送り直す、キューを消す |
| /etc/squid/squid.conf（acl・http_access・http_port）→ squid -k parse → squid -k reconfigure | プロキシの設定。http_access は上から見て最初に合った行で決まる |
| /var/log/squid/access.log（TCP_MISS/200・TCP_DENIED/403）・journalctl -u squid | プロキシを通った記録。名前が引けないと ERR_DNS_FAIL |
| curl -x http://＜プロキシ＞:3128 ＜URL＞ | プロキシ経由で試す。Windows は Invoke-WebRequest -Proxy |

### HA クラスター（Pacemaker・pcs）（お題 128・137）

| コマンド | 意味・使い方 |
| --- | --- |
| pcs host auth ＜ノード＞… -u hacluster -p ＜パスワード＞ | ノード同士の認証（pcsd・2224/tcp） |
| pcs cluster setup ＜名前＞ ＜ノード＞… --start --enable・pcs cluster start --all・pcs cluster stop ＜ノード＞ | クラスターを作る（corosync.conf と authkey を配る）、動かす、止める |
| pcs status・pcs status resources・pcs status nodes・crm_mon -1 | 全体の状態、リソースがどこで動いているか、失敗した操作（Failed Resource Actions） |
| pcs quorum status・corosync-quorumtool・corosync-cfgtool -s | クォーラム（Quorate・2Node）、リングの状態 |
| pcs property set stonith-enabled=false・pcs property | クラスターの設定。STONITH は本番では有効にする |
| pcs resource create ＜名前＞ ocf:heartbeat:IPaddr2 ip=＜VIP＞ cidr_netmask=＜長さ＞ --group ＜グループ＞ | VIP のリソース。ocf:heartbeat:apache（configfile・statusurl）で Apache |
| pcs resource config・pcs resource enable / disable ＜名前＞ | リソースの設定を見る、止める |
| pcs node standby ＜ノード＞・pcs node unstandby ＜ノード＞ | ノードを空ける（リソースが移る） |
| pcs resource move ＜リソース＞ ＜ノード＞・pcs resource ban ＜リソース＞ ＜ノード＞・pcs resource clear ＜リソース＞ | 移す、そのノードで動かさない。どちらも cli- の制約が残るので clear で消す |
| pcs constraint・pcs constraint location | 制約（location・order・colocation）の一覧 |
| pcs resource cleanup ＜リソース＞ | 失敗の記録を消して、もう一度動かす。原因を直してから |

### Java の 3 層（PostgreSQL・Tomcat・Apache の中継）（お題 129・138）

| コマンド | 意味・使い方 |
| --- | --- |
| postgresql-setup --initdb → systemctl enable --now postgresql | データベースを初期化して動かす（/var/lib/pgsql/data） |
| postgresql.conf（listen_addresses・password_encryption）・pg_hba.conf（TYPE DATABASE USER ADDRESS METHOD） | どこで待つか、誰をどの方法で通すか。pg_hba.conf は上から見る。合う行が無いと no pg_hba.conf entry |
| sudo -u postgres psql -c '＜SQL＞'・psql -l | 管理ユーザーで SQL（CREATE USER … WITH PASSWORD・CREATE DATABASE … OWNER・ALTER USER）。-l でデータベースの一覧 |
| psql -h ＜ホスト＞ -U ＜ユーザー＞ -d ＜DB＞ -c '＜SQL＞'・-f ＜ファイル＞ | ネットワーク越しにつなぐ。PGPASSWORD=＜パスワード＞ psql … で聞かれない。中では \dt・\du・\l・\conninfo・\q |
| /var/lib/pgsql/data/log/ | PostgreSQL のログ（password authentication failed・no pg_hba.conf entry など） |
| /var/lib/tomcat/webapps/＜名前＞.war → systemctl restart tomcat | アプリを置くと展開される（/＜名前＞/ で開く）。ログは /var/log/tomcat/ の catalina.日付.log と localhost_access_log |
| ProxyPass・ProxyPassReverse（/etc/httpd/conf.d/）→ httpd -t | Apache から Tomcat へ中継する |
| setsebool -P httpd_can_network_connect 1・getsebool -a | httpd がほかのサーバーへつなぐのを SELinux で許す。止められると audit.log に denied（ausearch -m avc） |
