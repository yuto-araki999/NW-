<!--SEC intro-->
# お題集（サーバー編 3）

サーバー（SV）のお題の続きです。お題 87〜92・107〜113 で覚えた Rocky Linux と Windows Server の基本に、現場のサーバー運用でよく出てくる仕組みを積み上げます。ファイル共有、Linux の AD 参加、運用の仕組み（性能の記録・ログ・容量監視）、パッチ適用、社内 CA と HTTPS、2 種類の HA クラスター、メールとプロキシ、Java の 3 層です。ネットワーク機器は設定済みで、サーバーは OS を入れた直後から始めます。サンドボックスの「開く・新規」→「お題」に、お題ごとの配置テンプレートがあります。解答例は「解答例」タブの末尾です。

| お題 | 内容 | おもな技術 | 難易度 | 目安 |
| --- | --- | --- | --- | --- |
| 121 Linux のファイル共有 | FS01 から NFS で Web のコンテンツとバックアップ先を、Samba で部署の共有を出す | LVM、/etc/exports・exportfs、root_squash・all_squash、fstab の NFS、httpd_use_nfs、smb.conf・testparm・smbpasswd、samba_share_t、net use | ★★★ | 3〜4 時間 |
| 122 Linux の AD 参加 | Linux を realm で AD に参加させ、AD のアカウントで SSH と sudo を使う | DNS を DC に、realm discover・join、SSSD、realm permit、%group@domain の sudoers、oddjob-mkhomedir、kinit・klist | ★★★ | 2〜3 時間 |
| 123 運用の仕組み | 性能の記録、ログのローテーション、journald の永続化、容量の監視を作る | sysstat・sar、logrotate（copytruncate・su）、journald.conf.d、bash スクリプト、systemd のサービスとタイマー | ★★★ | 2〜3 時間 |
| 124 パッチ適用 | 社内リポジトリと WSUS を作り、Linux と Windows の更新を段階的に入れる | reposync・httpd、.repo、dnf upgrade --security、カーネルと再起動、versionlock、WSUS、GPO（WindowsUpdate）、承認 | ★★★★ | 3〜4 時間 |
| 125 IIS と AD CS | 社内 CA の証明書で社内ポータルを HTTPS にし、Windows 認証で入れる | エンタープライズ ルート CA、Web 登録、証明書テンプレートの権限、Get-Certificate、IIS のサイトとバインド、Windows 認証、CA 証明書の配布 | ★★★★ | 3〜4 時間 |
| 126 フェイルオーバークラスタ | iSCSI の共有ディスクで WSFC を作り、ファイルサーバーを冗長にする | iSCSI ターゲット・イニシエーター、ディスクの初期化、Test-Cluster・New-Cluster、ディスク監視（クォーラム）、ファイルサーバーの役割、Move-ClusterGroup | ★★★★ | 3〜4 時間 |
| 127 メールとプロキシ | Squid でインターネットへの Web を中継し、Postfix で社内と取引先のメールを配る | squid.conf の acl・http_access、dnf の proxy=、main.cf（mydestination・mynetworks・relayhost）、aliases、Maildir、null client、mailq | ★★★ | 3〜4 時間 |
| 128 Pacemaker | 2 台で HA クラスターを作り、VIP と Apache を片方で動かす | HighAvailability リポジトリ、pcsd・hacluster、pcs cluster setup、STONITH、IPaddr2・apache、リソースグループ、standby・move | ★★★★ | 2〜3 時間 |
| 129 Java の 3 層 | Apache → Tomcat → PostgreSQL で業務アプリを動かす | postgresql-setup、pg_hba.conf・listen_addresses・scram-sha-256、psql、Tomcat と war、設定ファイルの権限、ProxyPass、httpd_can_network_connect | ★★★★ | 3〜4 時間 |
| 130 障害対応 59 ファイル共有 | お題 121 の完成形に入れた 2 つの障害を直す | exports と exportfs -r、ディレクトリの権限 | ★★ | 1 時間 |
| 131 障害対応 60 Linux の AD 参加 | お題 122 の完成形に入れた 2 つの障害を直す | sssd.conf の権限、simple_allow_groups | ★★ | 1 時間 |
| 132 障害対応 61 性能・容量 | お題 123 の完成形で、容量と性能の 3 つの問い合わせを切り分ける | 消したのに開いたままのファイル（lsof +L1）、top・sar、logrotate の設定の権限 | ★★★ | 1〜2 時間 |
| 133 障害対応 62 パッチ適用 | お題 124 の完成形に入れた 2 つの障害を直す | リポジトリのサーバーの firewalld、WSUS のターゲットグループ | ★★ | 1 時間 |
| 134 障害対応 63 IIS と AD CS | お題 125 の完成形に入れた 2 つの障害を直す | https のバインドと証明書、サイトの状態 | ★★ | 1 時間 |
| 135 障害対応 64 フェイルオーバークラスタ | お題 126 の完成形に入れた 2 つの障害を直す | クォーラム（監視なしの 2 ノード）、iSCSI の永続的な接続 | ★★★ | 1〜2 時間 |
| 136 障害対応 65 メールとプロキシ | お題 127 の完成形に入れた 2 つの障害を直す | mynetworks と中継、プロキシの DNS | ★★ | 1 時間 |
| 137 障害対応 66 Pacemaker | お題 128 の完成形に入れた 2 つの障害を直す | 残った制約（cli-ban）、片方のノードだけの設定漏れ | ★★★ | 1 時間 |
| 138 障害対応 67 Java の 3 層 | お題 129 の完成形に入れた 3 つの障害を直す | 設定ファイルの権限、DB のパスワード、SELinux のブール値 | ★★★ | 1〜2 時間 |

アドレスは、お題 121 が 10.121.0.0/16、…、お題 129 が 10.129.0.0/16 です（お題の番号がそのまま第 2 オクテット）。障害対応 130〜138 は、元のお題のアドレスのままです。ドメインは minato.local、ドメインの Administrator のパスワードは P@ssw0rd、社員のパスワードは Mk#Pass2026 です。

### このタブで使う考え方

| 言葉 | 意味 |
| --- | --- |
| 設定ファイルと「反映」 | /etc/exports・smb.conf・main.cf・squid.conf などは、書いただけでは効かない。exportfs -r・systemctl reload・postfix reload・squid -k reconfigure で読み直させる |
| 検査のコマンド | testparm・postfix check・squid -k parse・httpd -t・visudo -c・logrotate -d。反映の前に通す |
| SELinux | ファイルのラベル（semanage fcontext → restorecon）とブール値（setsebool -P）。拒否は /var/log/audit/audit.log の denied |
| クォーラム | クラスターが「多数派」で動いているかの判定。2 台なら監視（ディスク監視など）か two_node で決める |
| 仮想 IP（VIP） | クラスターの役割に付く IP。動いているノードが持ち、切り替えると相手に移る |
| 段階的な適用 | パッチは先に試験機（Pilot）に入れ、問題がなければ本番（Production）へ |

<!--SEC 121-->
## お題 121 Linux のファイル共有（NFS・Samba）

ファイルサーバー FS01（Rocky Linux 9）を作ります。追加ディスクを LVM で /srv にし、NFS で Web サーバー 2 台に「コンテンツ（読み取り専用）」と「バックアップ先」を出します。Web サーバーは NFS をマウントして、httpd でそのまま公開します。同じ FS01 から、Samba で営業部の共有 sales と全員向けの public を Windows に出します。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、FS01（Rocky Linux 9。10.121.10.10、追加ディスク /dev/vdb 50 GB）、WEB01・WEB02（Rocky Linux 9。10.121.10.21・.22）、PC01（Windows 11。営業部。10.121.20.31）。FS01・WEB01・WEB02 の /etc/hosts に、3 台の名前（fs01・web01・web02）が入っています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 ・ 0/2 ・ 0/3 | FS01 ・ WEB01 ・ WEB02 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. FS01：/dev/vdb から VG vgdata・LV lvshare（40 GB、XFS）を作り、/srv に常にマウントする
2. FS01：NFS で 2 つ出す。/srv/nfs/web（index.html に `<h1>MINATO</h1>`）はサーバーのセグメントに読み取り専用。/srv/nfs/backup は WEB01・WEB02 だけに読み書きで、書いたファイルはすべて nfsbackup（UID・GID 1500）の持ち物にする
3. WEB01・WEB02：/srv/nfs/web を /var/www/html に、/srv/nfs/backup を /backup に、再起動しても自動でマウントする（fstab）。httpd で NFS のページを公開する
4. FS01：Samba で sales（営業部 sales グループだけが読み書き、新しいファイルは 660・グループ sales）と public（全員が読み取りだけ）を出す。tanaka・suzuki は営業部、sato は営業部ではない
5. 共有は社内（10.121.0.0/16）からだけ。SELinux は有効のまま使う
6. WEB01 から smbclient で、PC01 から net use で、要件どおりに使えることを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| LVM | PV /dev/vdb、VG vgdata、LV lvshare 40G、XFS、/srv（/etc/fstab） |
| NFS | /srv/nfs/web 10.121.10.0/24(ro,sync,root_squash)、/srv/nfs/backup 10.121.10.21・.22(rw,sync,all_squash,anonuid=1500,anongid=1500) |
| ユーザー（FS01） | nfsbackup（UID 1500、ログイン不可）、tanaka・suzuki（グループ sales）、sato |
| Samba のパスワード | tanaka Tanaka#121、suzuki Suzuki#121、sato Sato#121 |
| smb.conf | [global] workgroup MINATO、security user、hosts allow 127. 10.121.、[sales] path /srv/samba/sales・valid users @sales・writable・create mask 0660・directory mask 2770・force group sales、[public] path /srv/samba/public・read only |
| 権限 | /srv/samba/sales：root:sales 2770 |
| SELinux | FS01：semanage fcontext samba_share_t '/srv/samba(/.*)?'。WEB01・WEB02：httpd_use_nfs on |
| firewalld | FS01：nfs・mountd・rpc-bind・samba。WEB01・WEB02：http |

### 進める順番

1. FS01：pvcreate → vgcreate → lvcreate → mkfs.xfs → fstab → mount -a → df -hT
2. FS01：nfs-utils、ユーザー nfsbackup、ディレクトリ → /etc/exports → nfs-server を起動 → exportfs -v → firewalld
3. WEB01・WEB02：showmount -e fs01 → fstab に 2 行 → mount -a → setsebool → httpd を起動 → curl
4. FS01：samba、グループとユーザー、ディレクトリと権限 → smb.conf → testparm → smbpasswd -a → SELinux のラベル → smb を起動 → firewalld
5. WEB01 から smbclient、PC01 から net use で確かめる

### つまずきやすい点

- /etc/exports は書いただけでは効かない。nfs-server の起動時と exportfs -r のときに読まれる。exportfs -v でいま出しているものを見る
- exports の「ホスト(オプション)」の間に空白を入れると、別のホスト「*」に対するオプションになってしまう
- root_squash では、クライアントの root は nobody 扱いになる。all_squash は全員を anonuid・anongid にする
- NFS のページを httpd が読むには httpd_use_nfs。SELinux が止めると 403 Forbidden
- fstab の NFS には _netdev を付ける（ネットワークが上がってからマウントする）
- Samba のパスワードは Linux のパスワードと別。smbpasswd -a で登録する
- Samba で共有するディレクトリには samba_share_t のラベルが要る。ないと一覧（ls）が NT_STATUS_ACCESS_DENIED
- Windows は同じサーバーに別のユーザーで 2 つ目の接続をすると「システム エラー 1219」。net use * /delete で切ってからつなぐ

### 確認項目

- [ ] FS01：df -hT /srv が /dev/mapper/vgdata-lvshare xfs。exportfs -v に 2 つの共有
- [ ] WEB01・WEB02：df -hT に fs01:/srv/nfs/web（/var/www/html）と fs01:/srv/nfs/backup（/backup）。curl http://localhost/ に MINATO
- [ ] WEB01：touch /var/www/html/x は Read-only file system。/backup に書いたファイルは、FS01 で nfsbackup の持ち物
- [ ] WEB01：smbclient -L //fs01 に sales・public。tanaka は sales に put できる。sato は sales で NT_STATUS_ACCESS_DENIED
- [ ] PC01：net use S: \\10.121.10.10\sales /user:tanaka で保存したファイルが、FS01 で tanaka sales・-rw-rw----
- [ ] WEB01・WEB02 を再起動しても、NFS が自動でマウントされて社内ページが出る

<!--SEC 122-->
## お題 122 Linux を Active Directory に参加させる（realm・SSSD）

業務サーバー APP01・APP02（Rocky Linux 9）を、AD のドメイン minato.local に参加させます。Linux にローカルのユーザーを作らずに、AD のユーザーで SSH に入り、AD のグループで sudo の権限を決めます。ログインできるのは Linux-Admins と Linux-Users のメンバーだけにします。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-OPS（L2 スイッチ。設定不要）、DC01（Windows Server 2022。AD DS と DNS。10.122.10.11）、APP01・APP02（Rocky Linux 9。入れたばかり。10.122.10.21・.22、DNS は GW-RT の 10.122.10.1 のまま）、OPS01（Rocky Linux 9。運用端末。10.122.20.31）。AD には OU Staff・LinuxServers、ユーザー tanaka（Linux-Admins）・suzuki（Linux-Users）・sato（どちらでもない）が作ってあります。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-OPS | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 ・ 0/2 ・ 0/3 | DC01 ・ APP01 ・ APP02 | Ethernet0 |
| 3 | SW-OPS | FastEthernet0/1 | OPS01 | Ethernet0 |

### 要件

1. APP01・APP02 の DNS を DC01（10.122.10.11）にし、realm discover でドメインが見えることを確かめる
2. 必要なパッケージを入れ、コンピューターアカウントを OU=LinuxServers に作って参加する（ドメインの Administrator を使う）
3. AD のユーザーとグループが Linux から見える（id tanaka@minato.local）。DC01 の DNS に APP01・APP02 の A レコードが自動で入る
4. ログインできるのは Linux-Admins と Linux-Users だけ
5. Linux-Admins は sudo ですべてのコマンドを実行できる
6. OPS01 から AD のユーザーで ssh できる。初めて入ったときにホームディレクトリが自動でできる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| DNS | APP01・APP02：nmcli con mod eth0 ipv4.dns 10.122.10.11 |
| パッケージ | realmd・sssd・oddjob・oddjob-mkhomedir・adcli・samba-common-tools・krb5-workstation |
| 参加 | realm join --computer-ou="OU=LinuxServers,DC=minato,DC=local" -U Administrator minato.local（P@ssw0rd） |
| ログインの許可 | realm deny --all → realm permit -g linux-admins@minato.local linux-users@minato.local |
| sudo | /etc/sudoers.d/ad-admins（440）：`%linux-admins@minato.local ALL=(ALL) ALL` |
| ログイン名 | tanaka@minato.local（use_fully_qualified_names = True）、ホーム /home/tanaka@minato.local |

### 進める順番

1. APP01：DNS を DC01 に → cat /etc/resolv.conf → realm discover minato.local
2. パッケージ → realm join（パスワードを聞かれる）→ realm list → id tanaka@minato.local
3. realm deny --all → realm permit -g …
4. sudoers.d に 1 行 → chmod 440 → visudo -c
5. APP02 も 1〜4 と同じ
6. OPS01 から ssh tanaka@minato.local@app01 → sudo whoami。suzuki・sato でも試す

### つまずきやすい点

- AD の名前（_ldap._tcp の SRV レコード）を引けないと realm discover は「No such realm found」。まず DNS を DC に向ける
- realm discover の required-package に出るパッケージを入れていないと、join は「Necessary packages are not installed」
- /etc/sssd/sssd.conf は root だけが読み書きできる 600 でないと、sssd が起動しない
- 既定ではログイン名にドメインが付く（tanaka@minato.local）。ssh では ssh tanaka@minato.local@app01 のように @ が 2 つになる
- sudoers のグループ名は % を付け、AD のグループは小文字＋@ドメインで書く。書いたら visudo -c
- realm permit で許可されていないユーザーは、パスワードが合っていても Connection closed（/var/log/secure に pam_sss の Access denied）

### 確認項目

- [ ] APP01：realm list に configured: kerberos-member、login-policy: allow-permitted-logins、permitted-groups の 2 つ
- [ ] DC01：Get-ADComputer で APP01・APP02 が OU=LinuxServers。Resolve-DnsName app01.minato.local が 10.122.10.21
- [ ] APP01：id tanaka@minato.local に linux-admins@minato.local
- [ ] OPS01 から tanaka で入るとホームができ、sudo whoami が root
- [ ] suzuki は入れるが sudo は「is not in the sudoers file」。sato は Connection closed
- [ ] APP02 でも同じ。klist -k に APP01$@MINATO.LOCAL

<!--SEC 123-->
## お題 123 運用の仕組み（性能の記録・ログのローテーション・journald・容量の監視）

業務サーバー APP01 では、Java の業務アプリ minato-app が 17 日間動き続け、/var/log/minato のログが 2 GB を超えています。運用に入る前の「仕組み」を作ります。性能を 10 分ごとに記録し、ログを毎日ローテートし、journald を再起動しても消えないようにし、容量が 80% を超えたら syslog に警告を出します。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV（L2 スイッチ。設定不要）、APP01（Rocky Linux 9。10.123.10.21。minato-app（ユーザー minato、/etc/systemd/system/minato-app.service）が動いている。/dev/vdb 10 GB を LVM で /data にマウント済み）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-SRV | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 | APP01 | Ethernet0 |

### 要件

1. いまの状態を見る（df・du・ls -lh・systemctl status・ps・uptime）
2. sysstat を入れ、10 分ごとに性能を記録する。sar で CPU・メモリ・ロード・ディスクの記録を見られる
3. /var/log/minato/*.log を毎日ローテートし、14 日分を圧縮して残す。日付を付け、空なら回さない。minato-app はログを開き直せない（HUP で落ちる）ので、コピーしてから元を空にする
4. journald を永続化し、使う容量の上限を 500M にする。再起動しても前回の起動のログが見られる
5. /usr/local/bin/check_disk.sh で、使用率 80% 以上のファイルシステムを syslog（タグ diskcheck、warning）に警告する。systemd のサービス check-disk.service とタイマー check-disk.timer で 10 分ごとに動かす
6. /data を埋めて警告が出ることを確かめ、確かめたら消す

### パラメータシート

| 項目 | 値 |
| --- | --- |
| sysstat | dnf install -y sysstat、systemctl enable --now sysstat（sysstat-collect.timer が 10 分ごと） |
| logrotate | /etc/logrotate.d/minato：daily・rotate 14・missingok・notifempty・compress・delaycompress・dateext・copytruncate・su minato minato |
| journald | /etc/systemd/journald.conf.d/persistent.conf：[Journal] Storage=persistent、SystemMaxUse=500M |
| スクリプト | /usr/local/bin/check_disk.sh（755）：THRESHOLD=80、df -P -x tmpfs -x devtmpfs、logger -p user.warning -t diskcheck |
| サービス | /etc/systemd/system/check-disk.service：Type=oneshot、ExecStart=/usr/local/bin/check_disk.sh |
| タイマー | /etc/systemd/system/check-disk.timer：OnCalendar=*:0/10、Persistent=true、[Install] WantedBy=timers.target |

### 進める順番

1. 見る：df -hT・du -sh /var/log/*・ls -lh /var/log/minato・systemctl status minato-app・uptime
2. sysstat → enable --now → systemctl list-timers → sar -u 1 2
3. logrotate.d/minato を書く → logrotate -d（ドライラン）→ logrotate -vf で 1 回回す → ls -lh
4. journald.conf.d → systemctl restart systemd-journald → reboot → journalctl --list-boots
5. スクリプト → chmod +x → サービス → タイマー → daemon-reload → systemctl start check-disk.service → enable --now check-disk.timer
6. fallocate -l 8.5G /data/fill.img → サービスを動かす → journalctl -t diskcheck → rm

### つまずきやすい点

- 親ディレクトリがグループ書き込み可（775）だと、logrotate は「parent directory has insecure permissions」で止まる。su minato minato を書く
- copytruncate は、アプリがファイルを開いたままでも使える（コピーしてから 0 バイトにする）。HUP でログを開き直せるアプリなら create と postrotate
- 同じ日に 2 回目の logrotate -f は、dateext の名前が重なるので「already exists, skipping rotation」
- journald は /var/log/journal が無いと再起動で消える（volatile）。Storage=persistent か mkdir /var/log/journal
- スクリプトに実行権（+x）がないと、サービスは 203/EXEC で失敗する
- タイマーに [Install] がないと enable できない。ユニットを書き換えたら daemon-reload
- rm したログをアプリが開いたままだと、df は空かない（lsof +L1 で (deleted) が見える）。アプリを再起動すると空く

### 確認項目

- [ ] systemctl list-timers に sysstat-collect.timer と check-disk.timer
- [ ] sar -u・sar -r・sar -q・sar -d に 10 分ごとの記録
- [ ] logrotate -vf のあと、/var/log/minato に app.log-日付 と access.log-日付。minato-app は active のまま
- [ ] 再起動後の journalctl --list-boots に 2 つの起動。journalctl -b -1 で前回のログ
- [ ] /data を 87% まで埋めると journalctl -t diskcheck に WARNING: /data is 87% used
- [ ] 再起動しても minato-app と check-disk.timer が動いている

<!--SEC 124-->
## お題 124 パッチ適用（社内リポジトリと WSUS）

業務サーバーと PC はインターネットに出られません。インターネットに出られる REPO01 に社内リポジトリを、WSUS01 に WSUS を作り、Linux は dnf で、Windows は GPO で更新を受け取るようにします。いきなり全台には入れず、APP01 と OU=Pilot の PC01 で先に試します。DB01 の MariaDB は、アプリの検証が終わった版に固定します。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01（AD DS・DNS。minato.local。10.124.10.11）、WSUS01（Windows Server 2022。D: 100 GB。10.124.10.12）、REPO01（Rocky Linux 9。/var/www/html/repos に 60 GB。10.124.10.30）、APP01・APP02・DB01（Rocky Linux 9。10.124.10.21・.22・.31。DB01 に MariaDB 10.5.22）、PC01（Windows 11。OU=Pilot。10.124.20.101）、PC02（Windows 11。OU=Production。10.124.20.102）。インターネットに出られるのは REPO01 と WSUS01 だけです。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 〜 0/6 | DC01 ・ WSUS01 ・ REPO01 ・ APP01 ・ APP02 ・ DB01 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 ・ 0/2 | PC01 ・ PC02 | Ethernet0 |

### 要件

1. REPO01：BaseOS と AppStream を、最新版だけ・メタデータ付きで /var/www/html/repos に取り込み、httpd で公開する
2. APP01・APP02・DB01：社内リポジトリ（internal-baseos・internal-appstream、GPG の検査あり）を使い、公開リポジトリは無効にする
3. APP01 で先に、セキュリティ更新だけを入れる。カーネルが更新されたら再起動して新しいカーネルで動かす
4. DB01：mariadb-server と mariadb を今の版に固定してから、ほかの更新を入れる。APP02 は全部更新して再起動する
5. WSUS01：WSUS（コンテンツは D:\WSUS）を入れ、Microsoft Update と同期する。製品は Windows 11 と Server 2022、分類は重要・セキュリティ・定義の更新。グループ Pilot・Production を作り、どのグループに入るかは GPO で決める（クライアント側）
6. DC01：GPO WSUS-Pilot（OU=Pilot → グループ Pilot）と WSUS-Production（OU=Production → グループ Production）で、PC を WSUS に向ける
7. Pilot に Windows 11 のセキュリティ更新を承認し、PC01 で更新して再起動する。PC02 にはまだ入らない

### パラメータシート

| 項目 | 値 |
| --- | --- |
| REPO01 | dnf reposync --repoid=baseos --repoid=appstream --newest-only --download-metadata -p /var/www/html/repos、httpd、firewalld http |
| .repo | /etc/yum.repos.d/internal.repo：[internal-baseos] baseurl=http://repo01.minato.local/repos/baseos/、[internal-appstream] …/appstream/、gpgcheck=1、gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9 |
| 公開リポジトリ | dnf config-manager --set-disabled baseos appstream extras |
| APP01 | dnf upgrade --security -y → needs-restarting -r → reboot |
| DB01 | python3-dnf-plugin-versionlock、dnf versionlock add mariadb-server mariadb |
| WSUS | wsusutil postinstall CONTENT_DIR=D:\WSUS、Set-WsusServerSynchronization -SyncFromMU、TargetingMode Client |
| GPO | HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate：WUServer・WUStatusServer http://wsus01.minato.local:8530、TargetGroupEnabled 1、TargetGroup Pilot／Production。…\AU：UseWUServer 1、AUOptions 4 |

### 進める順番

1. APP01 で dnf check-update が公開ミラーに届かないことを見る
2. REPO01：httpd → reposync → httpd を起動 → firewalld
3. APP01：internal.repo → 公開リポジトリを無効 → dnf clean all → repolist → updateinfo → upgrade --security → reboot
4. DB01：internal.repo → versionlock → upgrade。APP02：internal.repo → upgrade → reboot
5. WSUS01：機能 → postinstall → 同期の設定 → 製品・分類 → 同期 → グループ → TargetingMode
6. DC01：GPO を 2 つ作って OU にリンクし、レジストリの値を入れる → PC01・PC02 で gpupdate /force → UsoClient StartScan
7. WSUS01 で Pilot に承認 → PC01 で StartScan・StartInstall → Restart-Computer → Get-HotFix

### つまずきやすい点

- 公開リポジトリが有効のままだと、届かないミラーを待ってエラーになる（skip_if_unavailable も無い）
- --newest-only で取り込んだリポジトリには古い版が無いので、dnf history undo や downgrade はできない
- カーネルの更新は再起動するまで効かない（uname -r は古いまま。needs-restarting -r が Reboot is required）
- versionlock は「その版に固定」。固定したパッケージは check-update にも出てこない
- WSUS はインストールしただけでは動かない。wsusutil postinstall でコンテンツの場所を決める
- TargetingMode が Client のとき、グループは GPO の TargetGroup の名前で決まる。名前が WSUS のグループと違うと Unassigned Computers に入る
- 累積更新は最新の 1 つだけが入る。インストールは再起動で完了する

### 確認項目

- [ ] REPO01：du -sh /var/www/html/repos/* に baseos・appstream
- [ ] APP01：dnf repolist が internal-baseos・internal-appstream だけ。再起動後の uname -r が新しいカーネル
- [ ] DB01：dnf upgrade のあとも rpm -q mariadb-server が 10.5.22。dnf versionlock list に 2 つ
- [ ] WSUS01：同期が Succeeded。Get-WsusComputer で PC01 が Pilot、PC02 が Production
- [ ] PC01：reg query …\WindowsUpdate に WUServer と TargetGroup Pilot。再起動後の Get-HotFix に承認した KB
- [ ] PC02：同じ更新はまだ入っていない
