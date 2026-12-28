# サーバー（Linux・Windows）

サーバーの構築と運用（Rocky Linux・Ubuntu・Windows Server。基盤サービス・Web と DB・冗長化・AD・ファイル共有・パッチ・クラスター）のお題です。構築のお題 130〜145、障害対応のお題 146〜161。

確かめる項目は、このタブには書かず「試験項目一覧\_サーバー.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 125・セキュリティ 0・故障試験 58・直したあとの確認 57、合わせて 240 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

構築のお題（130〜145）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 130 Linux サーバーの初期構築 | OS を入れた直後の 2 台を、運用できる状態に仕上げる | ユーザーと sudo、SSH 鍵、firewalld、SELinux、LVM、httpd、rsyslog | ★★ | 3〜4 時間 |
| 131 基盤サービス | DNS・DHCP・NTP・syslog を 2 台のサーバーで立てる | BIND（プライマリ・セカンダリ・フォワーダー）、dhcpd とリレー、chrony、rsyslog（TCP） | ★★★ | 3〜4 時間 |
| 132 Web・DB の 3 層 | 利用者は WEB01 にだけつなぎ、WEB → AP → DB の順に中へ取りに行く | nginx（TLS 終端・リバースプロキシ）、httpd＋PHP、MariaDB、SELinux ブール値、firewalld リッチルール、証明書 | ★★★ | 3〜4 時間 |
| 133 冗長化 | どの層も 2 台にし、LB・AP・DB のどれが止まってもページを出し続ける | keepalived（VRRP・VIP・track\_script）、HAProxy（ヘルスチェック・統計）、ip\_nonlocal\_bind、MariaDB のレプリケーション | ★★★★ | 4〜5 時間 |
| 134 Windows Server（AD DS・DNS・DHCP） | 入れたばかりの Windows Server 2 台をドメインコントローラーにし、PC をドメインに参加させる | PowerShell、Install-ADDSForest・Install-ADDSDomainController、AD 統合 DNS・フォワーダー・逆引き、OU・ユーザー・グループ、DHCP スコープと承認、w32tm、Add-Computer | ★★★ | 3〜4 時間 |
| 135 Windows Server（ファイルサーバー・GPO） | メンバーサーバーに部署ごとの共有を作り、PC と利用者に GPO で設定を配る | ディスクの初期化、NTFS と icacls（継承）、SMB 共有とアクセス許可、AGDLP、net use、GPO（New-GPO・New-GPLink・Set-GPRegistryValue）、gpupdate・gpresult、klist | ★★★ | 3〜4 時間 |
| 136 Ubuntu Server の構築 | Ubuntu を運用できる Web サーバーに仕上げる（Rocky との違いを押さえる） | netplan、apt、apache2（a2ensite）、adduser・グループ・2775、SSH の鍵、ufw、cron、grep・awk・sed、journalctl | ★★ | 2〜3 時間 |
| 137 Linux のファイル共有 | FS01 から NFS で Web のコンテンツとバックアップ先を、Samba で部署の共有を出す | LVM、/etc/exports・exportfs、root\_squash・all\_squash、fstab の NFS、httpd\_use\_nfs、smb.conf・testparm・smbpasswd、samba\_share\_t、net use | ★★★ | 3〜4 時間 |
| 138 Linux の AD 参加 | Linux を realm で AD に参加させ、AD のアカウントで SSH と sudo を使う | DNS を DC に、realm discover・join、SSSD、realm permit、%group@domain の sudoers、oddjob-mkhomedir、kinit・klist | ★★★ | 2〜3 時間 |
| 139 運用の仕組み | 性能の記録、ログのローテーション、journald の永続化、容量の監視を作る | sysstat・sar、logrotate（copytruncate・su）、journald.conf.d、bash スクリプト、systemd のサービスとタイマー | ★★★ | 2〜3 時間 |
| 140 パッチ適用 | 社内リポジトリと WSUS を作り、Linux と Windows の更新を段階的に入れる | reposync・httpd、.repo、dnf upgrade --security、カーネルと再起動、versionlock、WSUS、GPO（WindowsUpdate）、承認 | ★★★★ | 3〜4 時間 |
| 141 IIS と AD CS | 社内 CA の証明書で社内ポータルを HTTPS にし、Windows 認証で入れる | エンタープライズ ルート CA、Web 登録、証明書テンプレートの権限、Get-Certificate、IIS のサイトとバインド、Windows 認証、CA 証明書の配布 | ★★★★ | 3〜4 時間 |
| 142 フェイルオーバークラスタ | iSCSI の共有ディスクで WSFC を作り、ファイルサーバーを冗長にする | iSCSI ターゲット・イニシエーター、ディスクの初期化、Test-Cluster・New-Cluster、ディスク監視（クォーラム）、ファイルサーバーの役割、Move-ClusterGroup | ★★★★ | 3〜4 時間 |
| 143 メールとプロキシ | Squid でインターネットへの Web を中継し、Postfix で社内と取引先のメールを配る | squid.conf の acl・http\_access、dnf の proxy=、main.cf（mydestination・mynetworks・relayhost）、aliases、Maildir、null client、mailq | ★★★ | 3〜4 時間 |
| 144 Pacemaker | 2 台で HA クラスターを作り、VIP と Apache を片方で動かす | HighAvailability リポジトリ、pcsd・hacluster、pcs cluster setup、STONITH、IPaddr2・apache、リソースグループ、standby・move | ★★★★ | 2〜3 時間 |
| 145 Java の 3 層 | Apache → Tomcat → PostgreSQL で業務アプリを動かす | postgresql-setup、pg\_hba.conf・listen\_addresses・scram-sha-256、psql、Tomcat と war、設定ファイルの権限、ProxyPass、httpd\_can\_network\_connect | ★★★★ | 3〜4 時間 |
| 146 障害対応 Linux サーバー | お題 130 の完成形に入れた 5 つの障害を直す | ファイルの SELinux ラベル（restorecon）、sshd の鍵の権限、sudoers、firewalld、journalctl | ★★ | 1〜2 時間 |
| 147 障害対応 基盤サービス | お題 131 の完成形に入れた 6 つの障害を直す | ゾーンのシリアル、named-checkzone とファイルの権限、DHCP の予約とリレー、chrony、rsyslog の転送先 | ★★★ | 2〜3 時間 |
| 148 障害対応 Web・DB の 3 層 | お題 132 の完成形に入れた 6 つの障害を直す | nginx の upstream、httpd\_can\_network\_connect、PHP の DB 設定、証明書と SAN、firewalld、MariaDB | ★★★ | 2〜3 時間 |
| 149 障害対応 冗長化 | お題 133 の完成形に入れた 6 つの障害を直す | VRRP とリッチルール、track\_script、HAProxy のヘルスチェック、レプリケーションのエラーとスキップ、ip\_nonlocal\_bind | ★★★★ | 2〜3 時間 |
| 150 障害対応 AD DS・DNS・DHCP | お題 134 の完成形に入れた 6 つの障害を直す | クライアントの DNS、nltest、DHCP スコープの状態、フォワーダー、ロックアウト、逆引きゾーン、コンピューターアカウント | ★★★ | 2〜3 時間 |
| 151 障害対応 ファイルサーバー・GPO | お題 135 の完成形に入れた 6 つの障害を直す | トークンとグループ（klist purge）、共有と NTFS の組み合わせ、継承、GPO のリンク先と状態、Server サービス | ★★★ | 2〜3 時間 |
| 152 障害対応 Ubuntu Server | お題 136 の完成形に入れた 2 つの障害を直す | ufw、apache2ctl configtest | ★★ | 30 分〜1 時間 |
| 153 障害対応 ファイル共有 | お題 137 の完成形に入れた 2 つの障害を直す | exports と exportfs -r、ディレクトリの権限 | ★★ | 1 時間 |
| 154 障害対応 Linux の AD 参加 | お題 138 の完成形に入れた 2 つの障害を直す | sssd.conf の権限、simple\_allow\_groups | ★★ | 1 時間 |
| 155 障害対応 性能・容量 | お題 139 の完成形で、容量と性能の 3 つの問い合わせを切り分ける | 消したのに開いたままのファイル（lsof +L1）、top・sar、logrotate の設定の権限 | ★★★ | 1〜2 時間 |
| 156 障害対応 パッチ適用 | お題 140 の完成形に入れた 2 つの障害を直す | リポジトリのサーバーの firewalld、WSUS のターゲットグループ | ★★ | 1 時間 |
| 157 障害対応 IIS と AD CS | お題 141 の完成形に入れた 2 つの障害を直す | https のバインドと証明書、サイトの状態 | ★★ | 1 時間 |
| 158 障害対応 フェイルオーバークラスタ | お題 142 の完成形に入れた 2 つの障害を直す | クォーラム（監視なしの 2 ノード）、iSCSI の永続的な接続 | ★★★ | 1〜2 時間 |
| 159 障害対応 メールとプロキシ | お題 143 の完成形に入れた 2 つの障害を直す | mynetworks と中継、プロキシの DNS | ★★ | 1 時間 |
| 160 障害対応 Pacemaker | お題 144 の完成形に入れた 2 つの障害を直す | 残った制約（cli-ban）、片方のノードだけの設定漏れ | ★★★ | 1 時間 |
| 161 障害対応 Java の 3 層 | お題 145 の完成形に入れた 3 つの障害を直す | 設定ファイルの権限、DB のパスワード、SELinux のブール値 | ★★★ | 1〜2 時間 |

アドレスは、お題 130 が 10.87.0.0/16、お題 131 が 10.88.0.0/16、お題 132 が 10.89.0.0/16、お題 133 が 10.90.0.0/16、お題 134 が 10.91.0.0/16、お題 135 が 10.92.0.0/16 です。

お題 136 は 10.107.0.0/16 です。

アドレスは、お題 137 が 10.121.0.0/16、…、お題 145 が 10.129.0.0/16 です（お題が 1 つ進むごとに第 2 オクテットが 1 つ増えます）。障害対応 153〜161 は、元のお題のアドレスのままです。ドメインは minato.local、ドメインの Administrator のパスワードは P@ssw0rd、社員のパスワードは Mk#Pass2026 です。

## お題 130 Linux サーバーの初期構築（ユーザーと sudo・SSH 鍵・firewalld・SELinux・LVM・httpd・rsyslog）

ここからはサーバー（SV）のお題です。ネットワーク機器は設定済みで、サーバーは OS を入れた直後の状態（ホスト名もアドレスもない）から始めます。Web サーバー WEB01 とログサーバー LOG01 の 2 台に Rocky Linux 9 の「最初にやること」をひととおり入れ、WEB01 では追加ディスクを LVM で切り出して Web ページを公開し、LOG01 には WEB01 のログを集めます。どの現場でも最初に行う作業なので、コマンドと「なぜそうするか」を対にして覚えます。

*Diagram: OS を入れた直後の 2 台を、運用できるサーバーに仕上げる (お題 130 の構成 · サーバー 2 台と運用端末)*

サーバーセグメント 10.87.10.0/24\
運用セグメント 10.87.99.0/24\
SV-RT（設定済み） · NTP サーバー 10.87.10.1\
WEB01 10.87.10.11 · httpd :8088（/srv/www/html） · LVM：vdb → vgdata → lvweb\
LOG01 10.87.10.12 · rsyslog 受信（UDP 514） · /var/log/remote/web01.log\
OPS01 10.87.99.10 · 鍵（ed25519）を作って配る · ssh opsadmin@web01\
ログ転送（rsyslog）\
SSH は鍵だけ・root 不可\
2 台に共通：ホスト名・固定アドレス・chrony・管理者 opsadmin（wheel）・sshd・firewalld。SELinux は Enforcing のまま\
WEB01：8088 を http\_port\_t に足し、/srv/www に httpd\_sys\_content\_t を付ける。webope は sudo で httpd の再起動だけ\
最後に reboot して、マウント・サービス・ファイアウォールが何もしなくても元どおりになることを確かめる

| 仕組み | 何をするものか | おもなコマンド・ファイル |
| --- | --- | --- |
| ユーザーとグループ | 人ごとにアカウントを分け、root を直接使わない | useradd、passwd、groupadd、usermod -aG、id、/etc/passwd・/etc/group |
| sudo | 必要なコマンドだけを root の権限で実行させ、記録を残す | wheel グループ、visudo、/etc/sudoers.d/、sudo -l、/var/log/secure |
| SSH の公開鍵認証 | パスワードの代わりに鍵のペアでログインする | ssh-keygen、ssh-copy-id、\~/.ssh/authorized\_keys、/etc/ssh/sshd\_config.d/ |
| firewalld | サーバー自身が受け付けるポートを絞る | firewall-cmd --permanent、--reload、--list-all |
| SELinux | プロセスごとに「触れてよいポートとファイル」を決める（ラベル） | getenforce、semanage port、semanage fcontext、restorecon、ls -Z、/var/log/audit/audit.log |
| LVM | ディスクを束ねて、必要な大きさの領域を切り出す | pvcreate → vgcreate → lvcreate → mkfs.xfs → mount、/etc/fstab |
| systemd | サービスの起動と、再起動後の自動起動 | systemctl enable --now、status、is-active、journalctl -u |
| chrony・rsyslog | 時刻合わせと、ログの転送・集約 | /etc/chrony.conf、chronyc sources、/etc/rsyslog.d/、logger |

### サーバーの操作の基本

- 機器をダブルクリックするとコンソールが開きます。コンソールは root で自動ログインします（プロンプトの末尾が #）。一般ユーザーは $ です
- ファイルの編集は vi ファイル名（i で入力、Esc のあと :wq で保存）。数行なら `cat > ファイル <<'EOF'` 〜 `EOF` や `echo '…' | sudo tee ファイル` でも書けます
- 一般ユーザーで root の権限が要るコマンドは、頭に sudo を付けます。`sudo echo … > ファイル` は書き込みがシェル（一般ユーザー）の仕事になるので失敗します。`… | sudo tee ファイル` を使います
- 設定ファイルを変えたら、構文チェック（sshd -t、httpd -t、visudo -c、rsyslogd -N1、findmnt --verify）→ systemctl restart → 状態の確認、の順に進めます

### 機器と配線

機器：SV-RT（ルーター。設定済み。NTP サーバーを兼ねる）、SW-SV・SW-MG（L2 スイッチ。設定不要）、WEB01・LOG01（Rocky Linux 9。OS を入れた直後）、OPS01（Rocky Linux 9。運用端末。アドレスは設定済み）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | SV-RT | GigabitEthernet0/0 | SW-SV | GigabitEthernet0/1 |
| 2 | SV-RT | GigabitEthernet0/1 | SW-MG | GigabitEthernet0/1 |
| 3 | SW-SV | FastEthernet0/1 ・ FastEthernet0/2 | WEB01 ・ LOG01 | Ethernet0 |
| 4 | SW-MG | FastEthernet0/1 | OPS01 | Ethernet0 |

WEB01 には、空の追加ディスク /dev/vdb（10 GB）が付いています。

### 要件

2 台に共通（WEB01・LOG01）

1. root のパスワードを初期値（password）から変える
2. ホスト名は web01・log01。アドレスは固定（パラメータシート）。タイムゾーンは Asia/Tokyo
3. 時刻は SV-RT（10.87.10.1）に合わせる。インターネットの pool は使わない
4. 管理者 opsadmin を作り、wheel グループに入れる（sudo ですべてのコマンドを実行できる）
5. OPS01 の root の鍵（ed25519）で、opsadmin としてパスワードなしで SSH ログインできる
6. SSH は、root の直接ログインとパスワード認証を禁止する。設定は /etc/ssh/sshd\_config.d/10-hardening.conf に書き、sshd\_config 本体は変えない
7. firewalld は必要なものだけを開ける。初期状態の cockpit と dhcpv6-client は閉じる
8. SELinux は Enforcing のまま使う（setenforce 0 や disabled にしない）

WEB01

1. /dev/vdb を LVM にする：VG vgdata、LV lvweb（5 GB）、xfs、/srv/www にマウント。再起動しても自動でマウントされる
2. httpd を入れ、ポート 8088 で /srv/www/html の内容を公開する。80 は使わない。再起動後も自動で起動する
3. 運用者 webope（グループ webops）は、sudo で httpd の restart・reload・status だけをパスワードなしで実行できる。それ以外は実行できない
4. ログをすべて LOG01 に転送する（UDP 514）

LOG01

1. ほかのサーバーから届いたログを、送り元のホスト名ごとに /var/log/remote/ホスト名.log に分けて保存する
2. firewalld は ssh と syslog だけを開ける

### パラメータシート

| 機器 | ホスト名 | アドレス | ゲートウェイ |
| --- | --- | --- | --- |
| WEB01 | web01 | 10.87.10.11/24 | 10.87.10.1 |
| LOG01 | log01 | 10.87.10.12/24 | 10.87.10.1 |
| OPS01 | ops01 | 10.87.99.10/24（設定済み） | 10.87.99.1 |
| SV-RT | SV-RT | Gi0/0 10.87.10.1/24、Gi0/1 10.87.99.1/24（設定済み。ntp master 3） | － |

| 項目 | 値 |
| --- | --- |
| root のパスワード | Sv#Root2026（初期値は password） |
| 管理者 | opsadmin（wheel）、パスワード Ops#Adm1n26 |
| 運用者（WEB01 だけ） | webope（グループ webops）、パスワード Web#0pe2026 |
| sudo の制限（WEB01） | /etc/sudoers.d/webops：%webops に /usr/bin/systemctl restart httpd・reload httpd・status httpd を NOPASSWD で |
| NTP | server 10.87.10.1 iburst（pool の行は消す） |
| SSH の鍵 | OPS01 の root：/root/.ssh/id\_ed25519（パスフレーズなし） |
| sshd | /etc/ssh/sshd\_config.d/10-hardening.conf：PermitRootLogin no、PasswordAuthentication no |
| OPS01 の /etc/hosts | 10.87.10.11 web01、10.87.10.12 log01 |
| firewalld（WEB01） | サービス ssh、ポート 8088/tcp |
| firewalld（LOG01） | サービス ssh・syslog |
| LVM（WEB01） | PV /dev/vdb → VG vgdata → LV lvweb 5G → xfs → /srv/www（/etc/fstab に /dev/mapper/vgdata-lvweb） |
| httpd（WEB01） | Listen 8088、DocumentRoot "/srv/www/html"、/etc/httpd/conf.d/site.conf に Directory "/srv/www/html" の Require all granted |
| SELinux（WEB01） | ポート 8088/tcp を http\_port\_t に追加。/srv/www(/.\*)? を httpd\_sys\_content\_t に |
| ページ | /srv/www/html/index.html：`<h1>web01 - Minato Shoji</h1>` |
| rsyslog（WEB01） | /etc/rsyslog.d/90-forward.conf：`*.* @10.87.10.12:514` |
| rsyslog（LOG01） | /etc/rsyslog.d/10-remote.conf：imudp で 514 を受け、テンプレート /var/log/remote/%HOSTNAME%.log に保存 |

### 進める順番

1. WEB01 のコンソール（root）：passwd → hostnamectl → nmcli でアドレス → ping 10.87.10.1 → timedatectl → chrony → useradd opsadmin。LOG01 も同じ
2. OPS01：/etc/hosts → ssh-keygen → ssh-copy-id opsadmin@web01（log01 も）→ ssh opsadmin@web01 でパスワードを聞かれないことを確かめる
3. ここからは OPS01 から SSH で入り、sudo で作業する。sshd の設定を入れて restart。別のコンソールを開いたまま、新しい接続で入れることを確かめてから閉じる
4. firewalld（2 台）
5. WEB01：LVM → マウント → httpd のインストールと設定 → 起動（SELinux で 2 回つまずく。ログを読んで直す）→ webope と sudoers
6. LOG01 の rsyslog（受信）→ WEB01 の rsyslog（転送）→ logger で確かめる
7. WEB01 を reboot して、何もしなくても元どおり動くことを確かめる

### つまずきやすい点

- nmcli connection modify は設定を書くだけ。nmcli connection up eth0 で反映する
- usermod -G wheel opsadmin は、それまでの補助グループを消して wheel だけにする。足すときは -aG
- sudoers は必ず visudo（または visudo -c で確認）を通す。文法を間違えたファイルが 1 つあるだけで、全員の sudo が動かなくなる
- 鍵でログインできないときは、サーバー側の /var/log/secure を見る。\~/.ssh と authorized\_keys の持ち主が本人でない、ほかの人が書き込める（777 など）と、sshd は鍵を無視する
- sshd の設定は「最初に書かれた値」が使われる。sshd\_config の先頭にある Include で sshd\_config.d が先に読まれるので、そこに書いた値が本体より優先される。sshd -T で実際の値を確かめる
- パスワード認証を止める前に、鍵でログインできることを必ず確かめる。順番を逆にすると締め出される
- firewall-cmd は --permanent を付けると保存だけされ、--reload で反映される。付けないとその場で反映されるが、再起動で消える
- httpd が起動しないとき：systemctl status httpd と journalctl -u httpd、次に /var/log/audit/audit.log。8088 は http\_port\_t に入っていないので、SELinux が bind を止める（name\_bind）
- ページが 403 のとき：/var/log/httpd/error\_log と ls -Z。/srv の下は var\_t になり、httpd は読めない。semanage fcontext で「この場所は httpd\_sys\_content\_t」と登録し、restorecon で付け直す。chcon で直しただけだと、次の restorecon で元に戻る
- mv で持ってきたファイルは元の場所のラベルのまま。cp や新規作成は置いた場所のラベルになる
- mount しただけでは再起動で外れる。/etc/fstab に書き、findmnt --verify と mount -a で確かめてから再起動する。fstab を間違えたまま再起動すると emergency mode で止まる
- systemctl start は今だけ、enable は次の起動から。両方まとめて enable --now

### 考えてみよう

答えは「解答例」タブのお題 130 の最後にあります。

1. SSH の設定を sshd\_config 本体ではなく /etc/ssh/sshd\_config.d/10-hardening.conf に書いたのはなぜですか。
2. SELinux を Enforcing のまま httpd を 8088 番で動かすのに、何が要りましたか。setenforce 0 で済ませると何が困りますか。
3. /srv/www をパーティションに直接作らず LVM にしておくと、何がよいですか。

### 変更課題

Web のコンテンツが増え、/srv/www（lvweb、5 GB）が足りなくなりそうです。vgdata の空きを使って、止めずに 8 GB に広げてください。

- 確かめ方：`df -h /srv/www` が 8.0G、`lvs vgdata` の lvweb が 8.00g。広げている間も Web（8088）は見えたまま
- ヒント：`lvextend -r`（-r でファイルシステムも一緒に広げる）。先に `vgs` で空き（VFree）を見ます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 130」シートにあります。

## お題 131 基盤サービスを立てる（BIND のプライマリとセカンダリ・フォワーダー、dhcpd とリレー、chrony サーバー、rsyslog の TCP 集約）

社内のどのサーバーも端末も頼りにする「基盤サービス」を、何もないところから 2 台のサーバーに立てます。INF01 は社内ドメイン minato.example のプライマリ DNS と DHCP サーバー、INF02 はセカンダリ DNS とログの集約先です。2 台とも社内の NTP サーバーを兼ねます。名前解決が止まるとほかのすべてが止まるので、DNS は必ず 2 台にし、片方を止めても引けることまで確かめます。

*Diagram: 名前解決・アドレス配布・時刻・ログを 2 台のサーバーでまかなう (お題 131 の構成 · 基盤サーバー 2 台とクライアント)*

サーバーセグメント 10.88.10.0/24\
クライアント 10.88.20.0/24\
PUB-DNS 203.0.113.53 · www.example.com を持つ\
SV-RT（設定済み） · NTP 上位・DHCP リレー\
INF01 10.88.10.5 · DNS プライマリ・DHCP · NTP（ntp1）\
INF02 10.88.10.6 · DNS セカンダリ・NTP（ntp2） · ログ集約（TCP 514）\
APP01 10.88.10.21 · DNS・NTP・syslog のクライアント\
PC1：DHCP（.100〜.199） · PC2：予約 10.88.20.50 · DNS 10.88.10.5・ドメイン名\
ゾーン転送・NOTIFY\
ゾーン minato.example と 10.88.10.in-addr.arpa：INF01 で編集し、シリアルを増やして rndc reload すると INF02 に伝わる\
自分のゾーンにない名前（www.example.com）は、フォワーダー PUB-DNS に聞いて答える。問い合わせは社内だけに許す\
PC の DHCP 要求は SV-RT の ip helper-address で INF01 へ。リレーのアドレス 10.88.20.1 から配る subnet が決まる\
APP01 の resolv.conf には 2 台とも書く。INF01 の named を止めても INF02 で引ける

| サービス | 役割 | パッケージ・サービス名 | おもなファイル | 確認コマンド |
| --- | --- | --- | --- | --- |
| BIND（権威 DNS） | 自分が持つゾーンの名前に答える | bind・named | /etc/named.conf、/var/named/ゾーンファイル | named-checkconf、named-checkzone、rndc、dig |
| BIND（フォワーダー） | 自分が持たない名前を外の DNS に聞いて答える | 同上 | named.conf の forwarders | dig（flags に aa が付かない） |
| セカンダリ DNS | プライマリからゾーンを写して同じ答えを返す | 同上 | type slave、masters、/var/named/slaves/ | journalctl -u named、dig @セカンダリ |
| DHCP | 端末にアドレス・ゲートウェイ・DNS を配る | dhcp-server・dhcpd | /etc/dhcp/dhcpd.conf、/var/lib/dhcpd/dhcpd.leases | dhcpd -t、journalctl -u dhcpd |
| NTP | 時刻の配布（上位に合わせ、下位に配る） | chrony・chronyd | /etc/chrony.conf の server と allow | chronyc sources、chronyc tracking |
| syslog（TCP） | ログを取りこぼさずに集める | rsyslog | /etc/rsyslog.d/ の imtcp と @@ | ss -tlnp、/var/log/remote/ |

### DNS の言葉

- ゾーン：1 台の DNS サーバーが責任を持つ名前の範囲。ここでは minato.example（名前 → アドレス。正引き）と 10.88.10.in-addr.arpa（アドレス → 名前。逆引き）
- レコード：SOA（ゾーンの管理情報。シリアル番号を含む）、NS（このゾーンの DNS サーバー）、A（名前 → IPv4）、CNAME（別名）、PTR（アドレス → 名前）
- ゾーンファイルの名前は、最後に「.」を付けると完全な名前、付けないと「ゾーン名を後ろに足す」という意味になる。`ns1` は ns1.minato.example.、`ns1.minato.example`（ドットなし）は ns1.minato.example.minato.example. になる
- シリアル番号：セカンダリは「プライマリのシリアルが自分より大きいとき」だけゾーンを取り直す。ゾーンを変えたら必ず増やす（日付＋連番の 2026111201 の形がよく使われる）
- 権威のある答えには dig の flags に aa が付く。フォワーダー経由で得た答えには付かない

### 機器と配線

機器：SV-RT（ルーター。設定済み。Gi0/1 に ip helper-address 10.88.10.5）、SW-SV・SW-CL（L2 スイッチ。設定不要）、INF01・INF02・APP01（Rocky Linux 9。OS を入れた直後）、PC1・PC2（DHCP クライアント）、PUB-DNS（インターネット側の DNS サーバー。設定済み）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | SV-RT | GigabitEthernet0/0 | SW-SV | GigabitEthernet0/1 |
| 2 | SV-RT | GigabitEthernet0/1 | SW-CL | GigabitEthernet0/1 |
| 3 | SV-RT | GigabitEthernet0/2 | PUB-DNS | Ethernet0 |
| 4 | SW-SV | FastEthernet0/1 ・ FastEthernet0/2 ・ FastEthernet0/3 | INF01 ・ INF02 ・ APP01 | Ethernet0 |
| 5 | SW-CL | FastEthernet0/1 ・ FastEthernet0/2 | PC1 ・ PC2 | Ethernet0 |

### 要件

3 台に共通（INF01・INF02・APP01）

1. ホスト名とアドレスを設定する。DNS サーバーは 10.88.10.5 と 10.88.10.6、検索ドメインは minato.example
2. このお題の作業は、コンソールの root で行ってよい（ユーザーや SSH の設定はお題 130 と同じなので省く）

DNS

1. INF01 は minato.example と 10.88.10.in-addr.arpa のプライマリ。レコードはパラメータシートのとおり
2. INF02 は 2 つのゾーンのセカンダリ。ゾーンファイルは手で書かず、INF01 から転送させる
3. 問い合わせと再帰（自分のゾーン以外の名前の解決）は、社内（10.88.0.0/16）と自分自身にだけ許す
4. 自分のゾーンにない名前は、PUB-DNS（203.0.113.53）に転送して答える
5. ゾーン転送は INF02 にだけ許す。INF02 はどこにも許さない
6. INF01 でレコードを足してシリアルを増やし、rndc reload すると、INF02 にも自動で伝わる（NOTIFY）
7. INF01 の named を止めても、APP01 は名前を引ける

DHCP（INF01）

1. クライアントのセグメント 10.88.20.0/24 に、10.88.20.100〜199 を配る。ゲートウェイは 10.88.20.1、DNS は 10.88.10.5 と 10.88.10.6、ドメイン名は minato.example、リース時間は 8 時間（最大 24 時間）
2. PC2 には、いつも 10.88.20.50 を配る（MAC アドレスで予約）
3. PC は名前だけ（ping app01）でサーバーに届く

NTP

1. INF01・INF02 は SV-RT（10.88.10.1）に同期し、社内（10.88.0.0/16）に時刻を配る
2. APP01 は ntp1.minato.example と ntp2.minato.example に同期する（アドレスではなく名前で書く）

syslog

1. INF02 は TCP 514 でログを受け、/var/log/remote/ホスト名.log に保存する
2. INF01 と APP01 は、すべてのログを log.minato.example に TCP で転送する

firewalld：それぞれのサーバーで、使うサービスだけを開ける。

### パラメータシート

| 機器 | ホスト名 | アドレス | 役割 |
| --- | --- | --- | --- |
| INF01 | inf01.minato.example | 10.88.10.5/24（GW 10.88.10.1） | プライマリ DNS、DHCP、NTP |
| INF02 | inf02.minato.example | 10.88.10.6/24（GW 10.88.10.1） | セカンダリ DNS、NTP、ログ集約 |
| APP01 | app01.minato.example | 10.88.10.21/24（GW 10.88.10.1） | クライアントになるサーバー |
| PC1 ・ PC2 | － | DHCP（PC2 は 10.88.20.50 に予約） | クライアント |
| SV-RT | － | Gi0/0 10.88.10.1/24、Gi0/1 10.88.20.1/24（helper 10.88.10.5）、Gi0/2 203.0.113.1/24。ntp master 3（設定済み） | ルーター |
| PUB-DNS | － | 203.0.113.53（www.example.com → 198.51.100.80 を持つ。設定済み） | 外の DNS |

ゾーン minato.example（TTL 3600、SOA は ns1.minato.example. と hostmaster.minato.example.、シリアル 2026111201、refresh 3600・retry 900・expire 604800・minimum 300）

| 名前 | 種類 | 値 |
| --- | --- | --- |
| @ | NS | ns1.minato.example. ・ ns2.minato.example. |
| ns1 ・ ntp1 | A | 10.88.10.5 |
| ns2 ・ ntp2 ・ log | A | 10.88.10.6 |
| app01 | A | 10.88.10.21 |
| www | CNAME | app01 |
| gw | A | 10.88.10.1 |

ゾーン 10.88.10.in-addr.arpa（SOA と NS は同じ）：1 → gw、5 → ns1、6 → ns2、21 → app01（どれも PTR。値は完全な名前で、最後にドット）

| 項目 | 値 |
| --- | --- |
| named.conf（共通） | acl internal { 127.0.0.1; 10.88.0.0/16; }、listen-on は 127.0.0.1 と自分のアドレス、allow-query と allow-recursion は internal、forwarders 203.0.113.53、dnssec-validation no |
| named.conf（INF01） | allow-transfer { 10.88.10.6; }。zone は type master、file は minato.example.zone と 10.88.10.rev（/var/named の下。持ち主 root:named、640） |
| named.conf（INF02） | allow-transfer { none; }。zone は type slave、masters { 10.88.10.5; }、file は slaves/minato.example.zone と slaves/10.88.10.rev |
| dhcpd.conf | authoritative、default-lease-time 28800、max-lease-time 86400、option domain-name "minato.example"、option domain-name-servers 10.88.10.5, 10.88.10.6。subnet 10.88.10.0/24 は中身なし。subnet 10.88.20.0/24 に range 10.88.20.100 10.88.20.199 と option routers 10.88.20.1。host pc2 に hardware ethernet（PC2 の MAC）と fixed-address 10.88.20.50 |
| chrony（INF01・INF02） | server 10.88.10.1 iburst、allow 10.88.0.0/16 |
| chrony（APP01） | server ntp1.minato.example iburst、server ntp2.minato.example iburst |
| rsyslog（INF02） | /etc/rsyslog.d/10-remote.conf：imtcp で 514、テンプレート /var/log/remote/%HOSTNAME%.log |
| rsyslog（INF01・APP01） | /etc/rsyslog.d/90-forward.conf：`*.* @@log.minato.example:514` |
| firewalld | INF01：dns・dhcp・ntp。INF02：dns・ntp・514/tcp |

### 進める順番

1. 3 台のホスト名とアドレス（nmcli で ipv4.dns と ipv4.dns-search も入れる）
2. INF01：bind を入れる → named.conf → ゾーンファイル 2 つ → named-checkconf と named-checkzone → 起動 → firewalld → dig で確かめる
3. INF02：bind を入れる → named.conf（slave）→ 起動 → ゾーンが転送されたことを journalctl と dig で確かめる
4. INF01 でレコードを 1 つ足し、シリアルを増やして rndc reload。INF02 に伝わることを確かめる
5. chrony（INF01・INF02 はサーバー、APP01 は名前で指定）
6. INF01：dhcp-server を入れる → dhcpd.conf → dhcpd -t → 起動 → PC1 で ipconfig /renew → PC2 の予約
7. rsyslog（INF02 で受け、INF01 と APP01 から名前で送る）
8. INF01 の named を止めて、APP01 から引けることを確かめる。戻す

### つまずきやすい点

- named.conf は、文も波かっこの終わりも「;」で閉じる。1 つ抜けると named は起動しない。起動の前に named-checkconf（何も出なければ正しい）
- 初期の named.conf は listen-on が 127.0.0.1、allow-query が localhost だけ。このままではほかの機器から引けない
- ゾーンファイルで完全な名前の最後のドットを忘れると、ゾーン名が二重に付く。named-checkzone の「NS '…minato.example.minato.example' has no address records」が目印
- SOA のかっこは「(」から「)」までが 1 行の扱い。数字は順にシリアル・refresh・retry・expire・minimum
- ゾーンファイルは /var/named に置き、named ユーザーが読めるようにする（root:named の 640）。/root などで作って mv すると SELinux のラベルが合わず読めない（restorecon で直す）
- セカンダリのゾーンファイルは /var/named/slaves/ の下に書かせる。named はこのディレクトリにしか書き込めない
- レコードを変えたのにセカンダリに伝わらないときは、シリアルを増やし忘れている。journalctl -u named の「serial … is up to date」で分かる
- 逆引きゾーンの名前は、ネットワーク部を逆順に並べて .in-addr.arpa を付ける（10.88.10.0/24 → 10.88.10.in-addr.arpa は、オクテットの順が 10.88.10 → 逆順でも 10.88.10 になる珍しい例。192.168.5.0/24 なら 5.168.192.in-addr.arpa）
- dhcpd は、自分がつながっているセグメントの subnet 宣言がないと起動しない（配らないセグメントでも、中身のない subnet を書く）。ほかのセグメントから届いた要求は、リレーしたルーターのアドレス（giaddr）で、どの subnet から配るかを決める
- DHCP も DNS も、サーバーの firewalld を開け忘れると「設定は正しいのに届かない」になる。dig が timed out ならファイアウォールか経路、connection refused ならサービスが待ち受けていない、status: REFUSED なら allow-query で断られている
- chrony は allow を書かないとクライアントに答えない（クライアントの chronyc sources が ^? のまま）
- rsyslog の @ は UDP、@@ は TCP。受ける側の imudp・imtcp と合わせる

### 考えてみよう

答えは「解答例」タブのお題 131 の最後にあります。

1. ゾーンファイルにレコードを足したのに、シリアルを増やし忘れると何が起きますか。
2. INF02 のゾーンファイルを手で書かずに、INF01 から転送させるのはなぜですか。
3. 再帰（ほかのドメインの名前の解決）を社内だけに許すのはなぜですか。だれにでも許すと何が困りますか。

### 変更課題

メールサーバー mail（10.88.10.25）を立てます。minato.example に MX（優先度 10、mail.minato.example）と mail の A レコードを足し、INF02 にも伝わるようにしてください。

- 確かめ方：INF02（10.88.10.6）に dig すると MX が 10 mail.minato.example.、mail が 10.88.10.25。SOA のシリアルが上がっている。APP01 からも MX を引ける
- ヒント：シリアルを増やす → named-checkzone → rndc reload。INF02 へは NOTIFY で伝わります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 131」シートにあります。

## お題 132 Web・DB の 3 層（nginx の TLS 終端とリバースプロキシ → httpd＋PHP → MariaDB）

社内向けの小さな通販サイトを、Web 層・AP 層・DB 層の 3 台に分けて立てます。利用者がつなぐのは WEB01 の nginx だけで、nginx が HTTPS を受けて（TLS 終端）、中身を AP01 の httpd＋PHP に取りに行き、PHP が DB01 の MariaDB から商品を読みます。層ごとにセグメントを分け、それぞれのサーバーの firewalld で「前の層からしか受けない」ようにします。SELinux は Enforcing のままで、層をまたぐ通信を 2 か所で許可する必要があります。

*Diagram: 利用者は WEB01 にだけつなぎ、各層は前の層からしか受けない (お題 132 の構成 · 3 層（WEB・AP・DB）と利用者)*

USER 10.89.100.0/24\
DMZ 10.89.10.0/24\
AP 10.89.20.0/24\
DB 10.89.30.0/24\
CL01・PC1 · 利用者 · HTTPS で接続\
WEB01 · nginx :80 → 301 · :443 で TLS 終端 · 証明書 shop.crt\
AP01 · httpd :8080 · PHP（php-fpm）\
DB01 · MariaDB :3306 · shopdb.products\
firewalld · http・https\
firewalld · WEB01 からだけ 8080\
firewalld · AP01 からだけ 3306\
SELinux：network\_connect\
SELinux：connect\_db\
nginx は X-Forwarded-For・X-Forwarded-Proto で、利用者のアドレスと HTTPS で来たことを AP01 に伝える\
502 = nginx が AP01 につなげない ／ 503 = php-fpm が止まっている ／ 500 = PHP の中のエラー（DB に入れない など）\
SELinux のブール値は httpd\_can\_network\_connect（WEB01）と httpd\_can\_network\_connect\_db（AP01）

| 層 | サーバー | 役割 | 待ち受け | 受け付ける相手 |
| --- | --- | --- | --- | --- |
| Web 層（DMZ） | WEB01 10.89.10.11 | nginx。HTTP を HTTPS へ転送し、HTTPS を受けて AP01 へ中継 | 80・443 | だれでも |
| AP 層 | AP01 10.89.20.11 | httpd＋php-fpm。PHP で DB を読み、ページを作る | 8080 | WEB01 だけ |
| DB 層 | DB01 10.89.30.11 | MariaDB。商品のデータ | 3306 | AP01 だけ |

### 3 層の言葉

- リバースプロキシ：利用者の代わりに奥のサーバーへ取りに行くサーバー。nginx の proxy\_pass で中継先を書く
- TLS 終端：HTTPS（暗号化）を Web 層で受けて復号し、奥へは HTTP で渡す。証明書と秘密鍵は Web 層だけに置く
- X-Forwarded-For・X-Forwarded-Proto：中継すると AP 層から見た接続元は WEB01 になる。もとの利用者のアドレスと「HTTPS で来た」ことを、nginx がヘッダーで伝える
- 自己署名証明書：自分で自分に署名した証明書。暗号化はできるが、利用者の端末はそのままでは信用しない（curl は SSL certificate problem で止まる）。端末の信頼ストアに入れると信用される
- php-fpm：PHP を動かす常駐プロセス。httpd は .php のリクエストを php-fpm に渡す（/etc/httpd/conf.d/php.conf）

### 機器と配線

機器：GW-RT（ルーター。設定済み。NTP サーバーを兼ねる）、SW-DMZ・SW-AP・SW-DB・SW-USR（L2 スイッチ。設定不要）、WEB01・AP01・DB01（Rocky Linux 9。OS を入れた直後）、CL01（Rocky Linux 9。利用者の端末。設定済み）、PC1（利用者の PC。設定済み）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-DMZ | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/1 | SW-AP | GigabitEthernet0/1 |
| 3 | GW-RT | GigabitEthernet0/2 | SW-DB | GigabitEthernet0/1 |
| 4 | GW-RT | GigabitEthernet0/3 | SW-USR | GigabitEthernet0/1 |
| 5 | SW-DMZ ・ SW-AP ・ SW-DB | FastEthernet0/1 | WEB01 ・ AP01 ・ DB01 | Ethernet0 |
| 6 | SW-USR | FastEthernet0/1 ・ FastEthernet0/2 | CL01 ・ PC1 | Ethernet0 |

### 要件

3 台に共通（WEB01・AP01・DB01）

1. ホスト名・固定アドレス・タイムゾーン Asia/Tokyo・時刻は各セグメントのゲートウェイ（GW-RT）に合わせる
2. 作業はコンソールの root で行ってよい（ユーザーと SSH の設定はお題 130 と同じなので省く）
3. SELinux は Enforcing のまま。firewalld は使うものだけを開ける

DB01

1. MariaDB を入れ、10.89.30.11 でだけ待ち受ける。文字コードは utf8mb4
2. mysql\_secure\_installation で root のパスワードを決め、匿名ユーザーと test データベースを消す
3. データベース shopdb と表 products を作り、商品を 3 件入れる
4. アプリ用のユーザー shopapp は AP01（10.89.20.11）からだけ接続でき、shopdb に SELECT・INSERT・UPDATE だけができる
5. 3306 は AP01 からだけ受ける（firewalld のリッチルール。mysql サービスをゾーン全体には開けない）
6. mysqldump で shopdb のバックアップを /root/shopdb.sql に取る

AP01

1. httpd・PHP・php-mysqlnd を入れ、httpd は 8080 で待ち受ける。php-fpm も起動する
2. /var/www/html/index.php は DB01 の商品一覧を表示し、表示したサーバー名と X-Forwarded-For・X-Forwarded-Proto も出す（パラメータシートのとおり）
3. 8080 は WEB01（10.89.10.11）からだけ受ける

WEB01

1. nginx を入れる。www.minato.example の自己署名証明書（SAN 付き、1 年）を作る
2. http://www.minato.example/ は https:// に 301 で転送する
3. https://www.minato.example/ は AP01 の 8080 に中継し、Host・X-Forwarded-For・X-Forwarded-Proto を渡す
4. firewalld は http と https

利用者側

1. CL01 は WEB01 の証明書を信頼ストアに入れ、curl https://www.minato.example/ が警告なしで通る
2. CL01 から AP01 と DB01 には直接つながらない
3. 3 台を再起動しても、何もしなくてもページが出る

### パラメータシート

| 機器 | ホスト名 | アドレス | ゲートウェイ |
| --- | --- | --- | --- |
| WEB01 | web01 | 10.89.10.11/24 | 10.89.10.1 |
| AP01 | ap01 | 10.89.20.11/24 | 10.89.20.1 |
| DB01 | db01 | 10.89.30.11/24 | 10.89.30.1 |
| CL01 | cl01 | 10.89.100.10/24（設定済み。/etc/hosts に 10.89.10.11 www.minato.example） | 10.89.100.1 |
| PC1 | － | 10.89.100.20/24（設定済み） | 10.89.100.1 |
| GW-RT | GW-RT | Gi0/0 10.89.10.1、Gi0/1 10.89.20.1、Gi0/2 10.89.30.1、Gi0/3 10.89.100.1（すべて /24。設定済み。ntp master 3） | － |

| 項目 | 値 |
| --- | --- |
| MariaDB の設定 | /etc/my.cnf.d/90-shop.cnf：\[mysqld\] の下に bind-address=10.89.30.11、character-set-server=utf8mb4 |
| MariaDB の root | パスワード Db#Root2026（unix\_socket 認証には切り替えない） |
| データベース | shopdb（CHARACTER SET utf8mb4） |
| 表 products | id INT AUTO\_INCREMENT PRIMARY KEY、name VARCHAR(50) NOT NULL、price INT NOT NULL、stock INT NOT NULL DEFAULT 0 |
| 商品 | Notebook A5・320・120 ／ Ballpoint pen・150・300 ／ Desk lamp・4800・15（name・price・stock） |
| アプリのユーザー | 'shopapp'@'10.89.20.11'、パスワード Shop#App26、shopdb.\* に SELECT, INSERT, UPDATE |
| firewalld（DB01） | rule family="ipv4" source address="10.89.20.11/32" service name="mysql" accept |
| httpd（AP01） | Listen 8080 |
| PHP（AP01） | /var/www/html/index.php（下の例のとおり）。/var/www/html/health.html に OK の 1 行 |
| SELinux（AP01） | httpd\_can\_network\_connect\_db を on（-P で永続） |
| firewalld（AP01） | rule family="ipv4" source address="10.89.10.11/32" port port="8080" protocol="tcp" accept |
| 証明書（WEB01） | /etc/pki/tls/certs/shop.crt、秘密鍵 /etc/pki/tls/private/shop.key（パスフレーズなし、600）。サブジェクト /C=JP/O=Minato Shoji/CN=www.minato.example、SAN DNS:www.minato.example、365 日 |
| nginx（WEB01） | /etc/nginx/conf.d/shop.conf：80 は `return 301 https://$host$request_uri`。443 ssl で `proxy_pass http://10.89.20.11:8080`、`proxy_set_header Host $host`、`X-Forwarded-For $proxy_add_x_forwarded_for`、`X-Forwarded-Proto $scheme` |
| SELinux（WEB01） | httpd\_can\_network\_connect を on（-P で永続） |
| firewalld（WEB01） | サービス http・https |
| CL01 の信頼ストア | /etc/pki/ca-trust/source/anchors/shop.crt を置いて update-ca-trust |

index.php の例（PHP の書き方はこのとおりでなくても構いません）：

```
<?php
$db = new mysqli('10.89.30.11', 'shopapp', 'Shop#App26', 'shopdb');
if ($db->connect_error) {
    http_response_code(500);
    die('DB connection failed: ' . $db->connect_error);
}
echo '<h1>Minato Shop</h1>';
echo '<p>served by ' . gethostname() . ' for ' . $_SERVER['HTTP_X_FORWARDED_FOR'] . ' (' . $_SERVER['HTTP_X_FORWARDED_PROTO'] . ')</p>';
$res = $db->query('SELECT name, price FROM products ORDER BY id');
echo '<ul>';
while ($row = $res->fetch_assoc()) {
    echo '<li>' . $row['name'] . ' : ' . $row['price'] . ' yen</li>';
}
echo '</ul>';
?>
```

### 進める順番

1. 3 台のホスト名・アドレス・時刻
2. DB01（奥から作る）：mariadb-server → 設定ファイル → 起動 → mysql\_secure\_installation → データベース・表・ユーザー → firewalld → バックアップ
3. AP01：httpd・php・php-mysqlnd・mariadb（クライアント）を入れる → まず mysql -h 10.89.30.11 -u shopapp で DB に届くことを確かめる → Listen 8080 → index.php → php-fpm と httpd を起動 → curl http://localhost:8080/ で確かめる（ここで SELinux に 1 回止められる）→ firewalld
4. WEB01：nginx → 証明書 → shop.conf → nginx -t → 起動 → curl -k https://localhost/ で確かめる（ここで SELinux にもう 1 回止められる）→ firewalld
5. CL01：curl で 301 と証明書の警告を確かめる → 証明書を scp でもらって信頼ストアへ → curl で警告なし
6. 3 台を reboot して確かめる

### つまずきやすい点

- 奥の層から作り、層ごとにその場で確かめる。WEB01 から作り始めると、ページが出ないときにどの層が悪いのか分からない
- MariaDB のユーザーは「名前@接続元」の組。'shopapp'@'10.89.20.11' は AP01 からしか入れず、DB01 自身から mysql -u shopapp では入れない
- bind-address を 127.0.0.1 にすると、DB01 の外からは Connection refused になる。ss -tlnp でどのアドレスで待ち受けているかを見る
- PHP（php-fpm）は httpd と同じ httpd\_t というラベルで動く。SELinux は httpd\_t が DB のポートにつなぐことを既定で禁じている（mysqli の Permission denied）。httpd\_can\_network\_connect\_db を on にする。-P を付けないと再起動で戻る
- nginx も httpd\_t で動く。中継先へつなぐには httpd\_can\_network\_connect を on にする。止められると 502 Bad Gateway、/var/log/nginx/error.log に「(13: Permission denied) while connecting to upstream」
- 502 は「nginx が奥につなげない」、503 は「奥の httpd は動いているが php-fpm が止まっている」、500 は「PHP は動いたが中でエラー（DB に入れないなど）」。番号で層の見当をつける
- `proxy_set_header Host $host` を書かないと、AP01 には Host: 10.89.20.11:8080 が届く。名前で振り分けるサーバー（バーチャルホスト）だと別のページが出る
- 秘密鍵は 600、/etc/pki/tls/private に置く。/root などで作って mv すると SELinux のラベル（admin\_home\_t）が合わず nginx が読めない。restorecon で直す
- 証明書と秘密鍵の組を間違えると、nginx -t が「key values mismatch」と言う。openssl x509 -noout -modulus と openssl rsa -noout -modulus の値が同じかで確かめられる
- 自己署名証明書は、curl -k で「確かめずに」つなぐと見える。-k は確認用で、本番の確かめ方は信頼ストアに入れてから -k なしで通ること
- 証明書の名前（CN・SAN）と URL のホスト名が違うと、信頼していても「no alternative certificate subject name matches」で止まる。アドレスで curl https://10.89.10.11/ としても通らないのはこのため
- firewalld のリッチルールは送り元を絞れる。--add-service=mysql だとだれからでもつながってしまう

### 考えてみよう

答えは「解答例」タブのお題 132 の最後にあります。

1. nginx で HTTPS を終わらせ、AP01 へは HTTP で中継したのはなぜですか。X-Forwarded-For と X-Forwarded-Proto を渡すのはなぜですか。
2. shopapp を「AP01 のアドレスからだけ」「SELECT・INSERT・UPDATE だけ」にしたのはなぜですか。
3. 3306 を firewalld のリッチルールでも AP01 だけにしました。MariaDB のユーザーのホスト制限があるのに、なぜ両方で絞るのですか。

### 変更課題

商品を削除する画面ができるので、shopapp に DELETE の権限を足してください。表を消す（DROP）などの権限は与えません。

- 確かめ方：`SHOW GRANTS FOR 'shopapp'@'10.89.20.11'` に DELETE。AP01 から shopapp で DELETE ができ、DROP TABLE は「DROP command denied」
- ヒント：`GRANT DELETE ON shopdb.* TO 'shopapp'@'10.89.20.11';`（権限は足すだけで、ほかは変わりません）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 132」シートにあります。

## お題 133 冗長化（keepalived の VIP と HAProxy の負荷分散、MariaDB のレプリケーション）

1 台が止まってもサービスが止まらないように、どの層も 2 台にします。利用者がつなぐのは仮想アドレス（VIP）10.90.10.100 だけで、VIP はふだん LB01 が持ち、LB01 か その HAProxy が止まると LB02 が引き継ぎます（keepalived の VRRP）。HAProxy は受けたリクエストを AP01 と AP02 に順番に振り分け、ヘルスチェックで止まった方を外します。DB は DB01 の変更を DB02 に写し続けます（レプリケーション）。6 台のサーバーはホスト名・アドレス・時刻だけ設定済みで、ソフトウェアは何も入っていません。

*Diagram: 利用者は VIP にだけつなぎ、どの層も 2 台で片方が止まっても続く (お題 133 の構成 · VIP と 2 台ずつの LB・AP・DB)*

USER 10.90.100.0/24\
FRONT 10.90.10.0/24\
AP 10.90.20.0/24\
DB 10.90.30.0/24\
CL01・PC1 · www.minato.example · ＝ VIP 10.90.10.100\
LB01 10.90.10.11 · MASTER（110） · VIP 10.90.10.100 · HAProxy・keepalived\
LB02 10.90.10.12 · BACKUP（100） · HAProxy・keepalived\
AP01 10.90.20.11 · httpd :80 · health.html\
AP02 10.90.20.12 · httpd :80 · health.html\
DB01 10.90.30.11 · プライマリ · log-bin\
DB02 10.90.30.12 · レプリカ · read\_only\
VRRP\
複製\
VIP は MASTER の LB が持つ。LB01 の HAProxy が止まると優先度 110 → 90 で、LB02（100）が引き継ぐ\
HAProxy は AP01・AP02 に順に振り分け、/health.html に答えないサーバーを外す\
AP から見た接続元は LB の実アドレス。AP の firewalld は FRONT セグメントを許す\
LB：ip\_nonlocal\_bind = 1、8404 を http\_port\_t に、firewalld で VRRP（プロトコル 112）を許可\
DB01 の変更はバイナリログで DB02 に写る。DB02 は read\_only（root には効かない）

| 層 | サーバー | 役割 | 待ち受け | 受け付ける相手 |
| --- | --- | --- | --- | --- |
| LB 層（FRONT） | LB01 10.90.10.11・LB02 10.90.10.12、VIP 10.90.10.100 | keepalived で VIP を持ち、HAProxy で AP 層に振り分ける | VIP の 80、8404（統計） | 80 はだれでも、8404 は CL01 だけ |
| AP 層 | AP01 10.90.20.11・AP02 10.90.20.12 | httpd。ページとヘルスチェック用の health.html | 80 | FRONT セグメントだけ |
| DB 層 | DB01 10.90.30.11（プライマリ）・DB02 10.90.30.12（レプリカ） | MariaDB。DB01 の変更を DB02 に写す | 3306 | DB01 は DB02 だけ |

### 冗長化の言葉

- VIP（仮想 IP アドレス）：利用者がつなぐアドレス。サーバー自身のアドレスとは別で、そのとき MASTER のサーバーが eth0 に 2 つ目のアドレスとして持つ
- VRRP と keepalived：2 台が 1 秒ごとに広告（advertisement）を送り合い、優先度（priority）の高い方が MASTER になって VIP を持つ。広告が届かなくなると BACKUP が MASTER になる。VRRP はポートではなく IP のプロトコル番号 112 で、firewalld でも「プロトコル」として許可する
- track\_script：VRRP が見るのは「相手のサーバーが広告を出しているか」だけ。HAProxy が止まっても MASTER のままにならないよう、スクリプトで HAProxy を見張り、失敗したら優先度を下げる（weight -20 で 110 → 90。LB02 の 100 より下がる）
- ロードバランサー（HAProxy）：受けたリクエストを奥の複数のサーバーに振り分ける。roundrobin は順番に。ヘルスチェックで応答しないサーバーを外し、戻ったら入れ直す
- ip\_nonlocal\_bind：自分がまだ持っていないアドレスで待ち受けることを許すカーネルの設定（sysctl）。0 のままだと、VIP を持たない側の HAProxy が起動できない
- レプリケーション：DB01（プライマリ）が変更をバイナリログに書き、DB02（レプリカ）がそれを取りに来て同じ変更を流す。DB02 は read\_only にして、うっかり書き込まないようにする

### 機器と配線

機器：GW-RT（ルーター。設定済み。NTP サーバーを兼ねる）、SW-FRONT・SW-AP・SW-DB・SW-USR（L2 スイッチ。設定不要）、LB01・LB02・AP01・AP02・DB01・DB02（Rocky Linux 9。ホスト名・アドレス・タイムゾーン・chrony だけ設定済み）、CL01（Rocky Linux 9。利用者の端末。設定済み）、PC1（利用者の PC。設定済み）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-FRONT | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/1 | SW-AP | GigabitEthernet0/1 |
| 3 | GW-RT | GigabitEthernet0/2 | SW-DB | GigabitEthernet0/1 |
| 4 | GW-RT | GigabitEthernet0/3 | SW-USR | GigabitEthernet0/1 |
| 5 | SW-FRONT | FastEthernet0/1 ・ FastEthernet0/2 | LB01 ・ LB02 | Ethernet0 |
| 6 | SW-AP | FastEthernet0/1 ・ FastEthernet0/2 | AP01 ・ AP02 | Ethernet0 |
| 7 | SW-DB | FastEthernet0/1 ・ FastEthernet0/2 | DB01 ・ DB02 | Ethernet0 |
| 8 | SW-USR | FastEthernet0/1 ・ FastEthernet0/2 | CL01 ・ PC1 | Ethernet0 |

### 要件

6 台に共通

1. 作業はコンソールの root で行ってよい。ホスト名・アドレス・時刻はできている（お題 130 の初期設定は済んでいるものとする）
2. SELinux は Enforcing のまま。firewalld は使うものだけを開ける

AP01・AP02

1. httpd を入れ、トップページに自分の名前（served by ap01／ap02）を出す。ヘルスチェック用に /var/www/html/health.html を置く
2. 80 は FRONT セグメント（10.90.10.0/24）からだけ受ける

LB01・LB02（同じ設定にする。keepalived の 3 か所だけ違う）

1. haproxy・keepalived を入れる
2. HAProxy は VIP 10.90.10.100 の 80 でだけ受け、AP01・AP02 に roundrobin で振り分ける。/health.html でヘルスチェックし、応答しないサーバーは外す
3. HAProxy の統計ページを 8404 の /stats に出す。SELinux は Enforcing のまま、8404 で待ち受けられるようにする
4. VIP を持っていない側でも HAProxy が起動できるよう、net.ipv4.ip\_nonlocal\_bind を 1 にし、再起動後も残す
5. keepalived で VIP 10.90.10.100/24 を持つ（VRID 90）。ふだんは LB01 が MASTER。LB01 の HAProxy が止まったら優先度を 20 下げて、LB02 に VIP を渡す
6. firewalld：http、VRRP、8404 は CL01（10.90.100.10）からだけ

DB01・DB02

1. MariaDB を入れる。DB01 がプライマリ（バイナリログを書く）、DB02 がレプリカ（read\_only）。どちらも自分のアドレスでだけ待ち受ける
2. レプリケーション用のユーザー repl は DB02 からだけ接続でき、REPLICATION SLAVE だけを持つ
3. DB01 の 3306 は DB02 からだけ受ける
4. レプリケーションを始めてから DB01 にデータベース appdb と表 notes を作り、DB02 に同じものができることを確かめる

利用者側

1. CL01 から http://www.minato.example/ を何回か開くと、ap01 と ap02 が交互に出る
2. LB01 の HAProxy を止めても、AP01 の httpd を止めても、ページは出続ける
3. 6 台を再起動しても、何もしなくても元どおりになる

### パラメータシート

| 機器 | ホスト名 | アドレス | ゲートウェイ |
| --- | --- | --- | --- |
| LB01 | lb01 | 10.90.10.11/24（設定済み） | 10.90.10.1 |
| LB02 | lb02 | 10.90.10.12/24（設定済み） | 10.90.10.1 |
| VIP | － | 10.90.10.100/24（keepalived が持つ。www.minato.example） | － |
| AP01 | ap01 | 10.90.20.11/24（設定済み） | 10.90.20.1 |
| AP02 | ap02 | 10.90.20.12/24（設定済み） | 10.90.20.1 |
| DB01 | db01 | 10.90.30.11/24（設定済み） | 10.90.30.1 |
| DB02 | db02 | 10.90.30.12/24（設定済み） | 10.90.30.1 |
| CL01 | cl01 | 10.90.100.10/24（設定済み。/etc/hosts に 10.90.10.100 www.minato.example） | 10.90.100.1 |
| PC1 | － | 10.90.100.20/24（設定済み） | 10.90.100.1 |
| GW-RT | GW-RT | Gi0/0 10.90.10.1、Gi0/1 10.90.20.1、Gi0/2 10.90.30.1、Gi0/3 10.90.100.1（すべて /24。設定済み。ntp master 3） | － |

| 項目 | 値 |
| --- | --- |
| AP のページ（AP01・AP02） | /var/www/html/index.html に `<h1>served by ap01</h1>`（AP02 は ap02）、/var/www/html/health.html に OK の 1 行 |
| firewalld（AP01・AP02） | rule family="ipv4" source address="10.90.10.0/24" service name="http" accept |
| HAProxy（LB01・LB02） | /etc/haproxy/haproxy.cfg の global・defaults はパッケージのまま。frontend main・backend static・backend app（見本）は消して、下の 3 つを書く |
| frontend web | bind 10.90.10.100:80、default\_backend app |
| backend app | balance roundrobin、option httpchk GET /health.html、server ap01 10.90.20.11:80 check inter 2s fall 3 rise 2、server ap02 10.90.20.12:80 check inter 2s fall 3 rise 2 |
| listen stats | bind \*:8404、stats enable、stats uri /stats、stats refresh 10s |
| sysctl（LB01・LB02） | /etc/sysctl.d/90-haproxy.conf に net.ipv4.ip\_nonlocal\_bind = 1 |
| SELinux（LB01・LB02） | 8404/tcp を http\_port\_t に足す（semanage port。policycoreutils-python-utils に入っている） |
| keepalived（LB01・LB02） | /etc/keepalived/keepalived.conf は見本を消して書き直す（下の例）。router\_id LB01／LB02、state MASTER／BACKUP、priority 110／100。ほかは同じ：virtual\_router\_id 90、advert\_int 1、auth\_type PASS、auth\_pass Mk90vrrp、virtual\_ipaddress 10.90.10.100/24、track\_script chk\_haproxy |
| vrrp\_script chk\_haproxy | script "/usr/bin/systemctl is-active --quiet haproxy"、interval 2、weight -20、fall 2、rise 2 |
| firewalld（LB01・LB02） | サービス http。rule protocol value="vrrp" accept。rule family="ipv4" source address="10.90.100.10/32" port port="8404" protocol="tcp" accept |
| MariaDB（DB01） | /etc/my.cnf.d/90-repl.cnf：\[mysqld\] の下に server-id=1、log-bin=mariadb-bin、bind-address=10.90.30.11 |
| MariaDB（DB02） | /etc/my.cnf.d/90-repl.cnf：\[mysqld\] の下に server-id=2、read\_only=1、relay-log=relay-bin、bind-address=10.90.30.12 |
| レプリケーションのユーザー | 'repl'@'10.90.30.12'、パスワード Repl#2026、REPLICATION SLAVE ON \*.\* |
| firewalld（DB01） | rule family="ipv4" source address="10.90.30.12/32" service name="mysql" accept |
| データベース（DB01 で作る） | appdb。表 notes（id INT AUTO\_INCREMENT PRIMARY KEY、body VARCHAR(100)）。行 first・second |

keepalived.conf の例（LB01。LB02 は router\_id LB02、state BACKUP、priority 100）：

```
global_defs {
    router_id LB01
    enable_script_security
    script_user root
}

vrrp_script chk_haproxy {
    script "/usr/bin/systemctl is-active --quiet haproxy"
    interval 2
    weight -20
    fall 2
    rise 2
}

vrrp_instance VI_1 {
    state MASTER
    interface eth0
    virtual_router_id 90
    priority 110
    advert_int 1
    authentication {
        auth_type PASS
        auth_pass Mk90vrrp
    }
    virtual_ipaddress {
        10.90.10.100/24
    }
    track_script {
        chk_haproxy
    }
}
```

### 進める順番

1. AP01・AP02：httpd とページ → curl http://localhost/ で確かめる → firewalld
2. LB01・LB02：haproxy を入れて haproxy.cfg を書く → haproxy -c → 起動（ここで 2 回止められる：VIP をまだ持っていない／SELinux が 8404 を許さない）→ sysctl と semanage → 起動 → firewalld
3. LB01、LB02 の順に keepalived を起動し、ip -4 addr show eth0 で VIP がどちらにあるかを見る
4. CL01 から VIP に何回か curl。統計ページ（CSV）で ap01・ap02 が UP なのを見る
5. 切り替えの試験：LB01 で haproxy を止める → LB02 が VIP を持つ → 戻す。AP01 で httpd を止める → ap02 だけになる → 戻す
6. DB01・DB02：設定ファイル → 起動 → DB01 に repl ユーザーと firewalld → SHOW MASTER STATUS → DB02 で CHANGE MASTER TO と START SLAVE → SHOW SLAVE STATUS\\G → DB01 で appdb を作り、DB02 で見る
7. 6 台を reboot して確かめる

### つまずきやすい点

- HAProxy を VIP で待ち受けると、VIP を持っていないサーバー（BACKUP 側、keepalived を起動する前の MASTER 側）では「cannot bind socket (Cannot assign requested address)」で起動できない。net.ipv4.ip\_nonlocal\_bind を 1 にする。sysctl -w だけだと再起動で 0 に戻るので、/etc/sysctl.d/ に書く
- 8404 には SELinux のポートの型がないので、haproxy\_t は待ち受けられない（Permission denied）。semanage port で http\_port\_t に足す。setsebool -P haproxy\_connect\_any on でも動くが、HAProxy にすべてのポートを許すので広すぎる
- VRRP はポートではない。--add-port では許可できない。firewalld が相手の広告を捨てると、2 台とも「相手がいない」と思って両方 MASTER になる（スプリットブレイン）。ip a で両方に VIP が出たら、まず firewalld を疑う
- auth\_pass は 8 文字まで。keepalived.conf では # と ! から行末がコメントなので、パスワードに # を入れると途中で切れる。2 台で違うと journal に「received an invalid passwd!」と出て、やはり両方 MASTER
- パッケージの keepalived.conf（見本）には vrrp\_strict がある。これがあると keepalived が VIP あての通信を自分で捨てるので、VIP は付いているのに ping も curl も返らない。見本を残さず書き直す
- track\_script を書かないと、HAProxy が止まっても LB01 が VIP を持ち続け、利用者は Connection refused のまま
- AP から見た接続元は LB の実アドレス（10.90.10.11・10.90.10.12）で、VIP ではない。AP の firewalld を VIP からだけにすると、ヘルスチェックも本番の通信も通らず、利用者には 503
- ヘルスチェックのページ（health.html）を消すと、httpd は動いていても 404 で DOWN（L7STS）になる。チェックのページはサイトと一緒に配る
- HAProxy の 503 は「振り分け先が 1 台も UP でない」。どのサーバーがなぜ DOWN かは journalctl -u haproxy と統計ページの check\_status（L4CON は接続できない、L7STS は応答のステータスが違う）で分かる
- レプリケーションは、SHOW MASTER STATUS のファイル名と位置から先の変更を流す。それより前に DB01 にあったデータは流れないので、あるときは mysqldump で先に写してから始める
- read\_only は SUPER 権限を持つユーザー（root など）には効かない。レプリカで root のまま書き込むとデータがずれ、レプリケーションが止まる原因になる
- Slave\_IO\_Running が Connecting のままなら、DB02 から DB01 につながっていない（パスワード、DB01 の firewalld、bind-address）。Last\_IO\_Error を読む。Slave\_SQL\_Running が No なら、流してきた変更を DB02 で実行できなかった（Last\_SQL\_Error）

### 考えてみよう

答えは「解答例」タブのお題 133 の最後にあります。

1. LB01・LB02 で net.ipv4.ip\_nonlocal\_bind を 1 にしたのはなぜですか。
2. vrrp\_script の weight -20 で、LB01 の haproxy が止まるとどうなりますか。haproxy が戻るとどうなりますか。
3. HAProxy のヘルスチェック（/health.html）がないと、AP02 が止まったときにどうなりますか。

### 変更課題

切り替わるたびに通信が少し途切れるので、LB01 の haproxy が戻っても VIP を取り返さない（nopreempt）ようにしてください。nopreempt は state BACKUP で使うので LB01 も BACKUP にします。また nopreempt では「優先度を下げる」だけでは切り替わらないため、vrrp\_script の weight を外し、haproxy が止まったら FAULT になって VIP を手放すようにします。

- 確かめ方：LB01 の haproxy を止めると LB01 は Entering FAULT STATE、VIP は LB02 へ。haproxy を戻すと LB01 は Entering BACKUP STATE で、VIP は LB02 のまま。CL01 から www は見え続ける
- ヒント：2 台とも vrrp\_instance に nopreempt を足し、`weight -20` の行を消し、LB01 の state を BACKUP に。keepalived の再起動は LB02 から

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 133」シートにあります。

## お題 134 Windows Server の初期構築と AD DS・DNS・DHCP（ドメインコントローラー 2 台とクライアントのドメイン参加）

社内の利用者とパソコンを 1 か所で管理するために、Active Directory のドメイン corp.minato.example を作ります。Windows Server 2022 を入れたばかりの 2 台（名前は自動の WIN-…、アドレスは 169.254 の自動割り当て）を DC01・DC02 に仕上げ、DC01 から順に「最初のドメインコントローラー」「2 台目のドメインコントローラー」にします。ドメインの名前解決は DC の DNS、利用者のパソコンのアドレスは DC01 の DHCP です。最後に Windows 11 の 2 台をドメインに参加させ、ドメインのユーザーでサインインできるところまで確かめます。作業はすべて各機器のコンソール（PowerShell）で行います。

*Diagram: クライアントは DC の DNS で DC を探し、ドメインに参加してサインインする (お題 134 の構成 · DC 2 台とドメインに参加する PC)*

SRV 10.91.10.0/24\
CLIENT 10.91.20.0/24\
EXT 10.91.99.0/24\
DC01 10.91.10.11 · AD DS・DNS・DHCP · PDC（時刻の親）\
DC02 10.91.10.12 · AD DS・DNS · グローバルカタログ\
PC01・PC02 · Windows 11（DHCP） · Add-Computer で参加 · logon MINATO\\tanaka\
EXT-DNS 10.91.99.53 · プロバイダーの DNS · www.example.net\
複製\
フォワーダー\
クライアントの DNS は DC（10.91.10.11・.12）。SRV レコード \_ldap.\_tcp.dc.\_msdcs で DC を見つける\
DC どうしは AD の台帳を複製し合う。AD 統合ゾーンも一緒に写るので、DNS は 2 台とも同じ答えを返す\
インターネットの名前は DC のフォワーダーで EXT-DNS に聞く（フォワーダーはサーバーごとの設定）\
CLIENT の DHCP 要求は GW-RT の ip helper-address で DC01 に届く。ドメインの DHCP は AD の承認が要る\
名前の変更・ドメインの作成・参加は、どれも再起動で効く

| 機器 | 役割 | アドレス | おもな作業 |
| --- | --- | --- | --- |
| DC01 | 最初のドメインコントローラー（フォレストを作る）、DNS、DHCP、PDC（時刻の親） | 10.91.10.11 | 名前・アドレス・時刻、AD DS と DHCP の役割、フォレスト作成、フォワーダー、逆引きゾーン、OU・ユーザー・グループ、DHCP スコープ |
| DC02 | 2 台目のドメインコントローラー、DNS | 10.91.10.12 | 名前・アドレス・時刻、AD DS の役割、既存ドメインへの追加 |
| PC01・PC02 | 利用者のパソコン（Windows 11） | DHCP（10.91.20.110 から） | ドメイン参加、ドメインのユーザーでサインイン |

### AD の言葉

- ドメインとドメインコントローラー（DC）：ユーザー・グループ・コンピューターをまとめて管理する単位がドメイン。その台帳（Active Directory）を持ち、サインインを受け付けるサーバーが DC。DC を 2 台にすると台帳は自動で写し合う（レプリケーション）
- フォレスト：いちばん外側の入れ物。最初の DC はフォレストを作り（Install-ADDSForest）、2 台目以降は既存のドメインに加わる（Install-ADDSDomainController）
- DNS と SRV レコード：クライアントは「このドメインの DC はどれか」を DNS の SRV レコード（\_ldap.\_tcp.dc.\_msdcs.ドメイン名）で探す。だからクライアントの DNS は必ず DC の DNS に向ける。プロバイダーの DNS に向けるとドメインが見つからない
- AD 統合ゾーン：ゾーンを AD の台帳の中に置く。DC どうしのレプリケーションでゾーンも写るので、DNS のプライマリ・セカンダリを別に作らなくてよい。安全な動的更新（Secure）にすると、ドメインに参加したコンピューターだけが自分のレコードを登録できる
- OU（組織単位）：ユーザーやコンピューターを入れるフォルダー。グループポリシーを当てる単位にもなる（お題 135）
- DHCP の承認：ドメインの中の Windows の DHCP サーバーは、AD に承認されていないと配らない（勝手に立てた DHCP サーバーを止める仕組み）
- DSRM パスワード：ディレクトリサービス復元モードの管理者パスワード。DC を復旧するときだけ使う

### 機器と配線

機器：GW-RT（ルーター。設定済み。CLIENT 側に ip helper-address 10.91.10.11、NTP サーバー）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01・DC02（Windows Server 2022。入れたばかり）、PC01・PC02（Windows 11。入れたばかり。DHCP）、EXT-DNS（プロバイダーの DNS 10.91.99.53。www.example.net を引ける）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-SRV | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/1 | SW-CL | GigabitEthernet0/1 |
| 3 | GW-RT | GigabitEthernet0/2 | EXT-DNS | Ethernet0 |
| 4 | SW-SRV | FastEthernet0/1 ・ FastEthernet0/2 | DC01 ・ DC02 | Ethernet0 |
| 5 | SW-CL | FastEthernet0/1 ・ FastEthernet0/2 | PC01 ・ PC02 | Ethernet0 |

### 要件

DC01・DC02 に共通

1. コンピューター名を DC01・DC02 にする（再起動が要る）
2. 固定アドレス、デフォルトゲートウェイ 10.91.10.1、タイムゾーンは東京
3. ローカルの Administrator のパスワードは P@ssw0rd（入れたときのまま。フォレストを作るとドメインの Administrator のパスワードになる）

DC01

1. AD DS と DHCP の役割を管理ツールつきで入れる
2. 新しいフォレスト corp.minato.example（NetBIOS 名 MINATO）を作り、DNS も入れる。DSRM のパスワードは Dsrm#2026
3. ドメインにない名前はプロバイダーの DNS（10.91.99.53）に転送する。逆引きゾーン 10.91.10.0/24 と 10.91.20.0/24 を AD 統合で作る
4. ドメインの時刻の親（PDC）として、GW-RT（10.91.10.1）から時刻を取る
5. OU：Tokyo、その下に Staff と PCs。ユーザー 2 人を Staff に、グループ 2 つを Tokyo に作る（パラメータシート）
6. DHCP：CLIENT セグメントのスコープ。先頭の 10 個は除外。ルーター・DNS サーバー 2 台・DNS ドメイン名を配る。AD で承認する

DC02

1. AD DS の役割を入れ、corp.minato.example の 2 台目のドメインコントローラー（DNS・グローバルカタログつき）にする
2. DNS のフォワーダーは DC01 と同じにする（フォワーダーはサーバーごとの設定で、写らない）

DNS クライアントの設定

1. DC01 は 10.91.10.12 → 127.0.0.1、DC02 は 10.91.10.11 → 127.0.0.1 の順にする（相手を先に、自分を 2 番目に）

PC01・PC02

1. DHCP でアドレスを受け取り、DNS が DC の 2 台になっていることを確かめる
2. 名前を PC01・PC02 にして、ドメインに参加させる。コンピューターのアカウントは OU=PCs に作る
3. PC01 には tanaka、PC02 には sato でサインインし、ドメインのユーザーになっていること、インターネットの名前も引けることを確かめる

### パラメータシート

| 機器 | コンピューター名 | アドレス | ゲートウェイ | DNS サーバー |
| --- | --- | --- | --- | --- |
| DC01 | DC01 | 10.91.10.11/24 | 10.91.10.1 | 10.91.10.12、127.0.0.1 |
| DC02 | DC02 | 10.91.10.12/24 | 10.91.10.1 | 10.91.10.11、127.0.0.1 |
| PC01 | PC01 | DHCP | DHCP | DHCP（10.91.10.11、10.91.10.12） |
| PC02 | PC02 | DHCP | DHCP | DHCP（10.91.10.11、10.91.10.12） |
| EXT-DNS | － | 10.91.99.53/24（設定済み） | 10.91.99.1 | － |
| GW-RT | GW-RT | Gi0/0 10.91.10.1、Gi0/1 10.91.20.1（ip helper-address 10.91.10.11）、Gi0/2 10.91.99.1（すべて /24。設定済み） | － | － |

| 項目 | 値 |
| --- | --- |
| タイムゾーン | Tokyo Standard Time（DC01・DC02。PC は東京で入れてある） |
| 役割（DC01） | AD-Domain-Services、DHCP（-IncludeManagementTools） |
| 役割（DC02） | AD-Domain-Services（-IncludeManagementTools） |
| ドメイン | corp.minato.example、NetBIOS 名 MINATO、DNS を入れる、DSRM パスワード Dsrm#2026 |
| ドメインの管理者 | MINATO\\Administrator、パスワード P@ssw0rd |
| フォワーダー（DC01・DC02） | 10.91.99.53 |
| 逆引きゾーン | 10.91.10.0/24、10.91.20.0/24（ReplicationScope Forest。動的更新は既定の Secure） |
| 時刻（DC01） | w32tm で manualpeerlist 10.91.10.1、syncfromflags manual、reliable yes。DC02 と PC はドメインの階層（DC）から取る |
| OU | OU=Tokyo,DC=corp,DC=minato,DC=example、その下に OU=Staff と OU=PCs |
| ユーザー tanaka | 名前 Tanaka Taro、名 Taro、姓 Tanaka、UPN tanaka@corp.minato.example、部署 Sales、パスワード Mk#Pass2026、有効、OU=Staff |
| ユーザー sato | 名前 Sato Hanako、名 Hanako、姓 Sato、UPN sato@corp.minato.example、部署 IT、パスワード Mk#Pass2026、有効、OU=Staff |
| グループ | GG-Sales（グローバル・セキュリティ、メンバー tanaka）、GG-IT（同、メンバー sato）。どちらも OU=Tokyo |
| DHCP スコープ（DC01） | 名前 CLIENT、10.91.20.100〜10.91.20.199、255.255.255.0、リース 8 日 |
| DHCP 除外範囲 | 10.91.20.100〜10.91.20.109 |
| DHCP オプション | ルーター 10.91.20.1、DNS サーバー 10.91.10.11・10.91.10.12、DNS ドメイン名 corp.minato.example |
| DHCP の承認 | dc01.corp.minato.example（10.91.10.11） |
| ドメイン参加（PC） | 新しい名前 PC01／PC02、OUPath OU=PCs,OU=Tokyo,DC=corp,DC=minato,DC=example、資格情報 MINATO\\Administrator |

### 進める順番

1. DC01：Rename-Computer で名前を変えて再起動 → New-NetIPAddress・Set-DnsClientServerAddress（いったん 127.0.0.1）・Set-TimeZone → ゲートウェイに ping
2. DC01：Install-WindowsFeature で AD DS と DHCP → Install-ADDSForest（DSRM パスワードを 2 回、確認に Y）→ 自動で再起動
3. DC01：Get-ADDomain・Get-DnsServerZone で確かめる → フォワーダー → 逆引きゾーン → ipconfig /registerdns → w32tm
4. DC01：OU → ユーザー → グループとメンバー
5. DC01：DHCP スコープ → 除外範囲 → オプション（DNS サーバーは DC02 ができてから 2 台にする）
6. DC02：名前・アドレス・DNS（DC01 に向ける）・時刻 → SRV レコードが引けるのを確かめる → AD DS → Install-ADDSDomainController（MINATO\\Administrator の資格情報）→ 再起動 → フォワーダー
7. DC01・DC02 の DNS クライアントを「相手 → 自分」にする。DHCP の DNS サーバーを 2 台にして、AD で承認
8. PC01・PC02：ipconfig /renew → Add-Computer（-NewName・-OUPath・-Restart）→ logon でドメインのユーザーとしてサインイン
9. 4 台を Restart-Computer して確かめる

コンソールのサインインをやり直すには、シミュレーター専用の logon コマンドを使います（例：logon MINATO\\tanaka。実機ではサインアウトして入り直す操作）。

### つまずきやすい点

- 名前の変更とドメインの操作は、どれも再起動しないと効かない。名前を変えたまま再起動せずに Install-ADDSForest を実行すると、前提条件の確認で止まる
- Get-ADUser などは、AD DS の役割を入れただけでは使えないことがある。-IncludeManagementTools をつけると、Active Directory モジュール（RSAT-AD-PowerShell）も入る
- ユーザーのパスワードは既定で「7 文字以上・大文字・小文字・数字・記号のうち 3 種類・ユーザー名を含まない」。tanaka に Tanaka2026 は、ユーザー名を含むので通らない
- New-ADUser は -Enabled $true と -AccountPassword を指定しないと、無効のアカウントができる
- 2 台目の DC は、自分の DNS を DC01 に向けていないとドメインが見つからない（SRV レコードを引けない）。Install-ADDSDomainController の前に Resolve-DnsName -Type SRV \_ldap.\_tcp.dc.\_msdcs.corp.minato.example で確かめる
- DHCP のオプションの DNS サーバーは、Set-DhcpServerv4OptionValue が実際に問い合わせて確かめる。まだ DNS が動いていない DC02 を入れると「is not a valid DNS server」で断られる
- ドメインの DHCP サーバーは、Add-DhcpServerInDC で承認しないとアドレスを配らない
- CLIENT セグメントの DHCP の要求（ブロードキャスト）は、ルーターの ip helper-address で DC01 に届く。ヘルパーがないとクライアントは 169.254 のまま
- クライアントの DNS をプロバイダーの DNS（10.91.99.53）にすると、ドメインが見つからず参加できない。インターネットの名前は DC のフォワーダーが引く
- フォワーダーはサーバーごとの設定。DC02 に入れ忘れると、DC01 が止まったときにインターネットの名前だけ引けなくなる
- Windows の既定のファイアウォールは ping（エコー要求）を受けない。DC は AD DS の規則で ping に応答するが、Windows 11 の PC は応答しない

### 考えてみよう

答えは「解答例」タブのお題 134 の最後にあります。

1. DC の DNS クライアントの設定を「相手の DC を先、自分（127.0.0.1）を 2 番目」にしたのはなぜですか。
2. DC を 2 台にすると何がよいですか。DC02 にも DNS とグローバルカタログを入れたのはなぜですか。
3. ドメインに無い名前をプロバイダーの DNS に転送（フォワーダー）するのはなぜですか。PC の DNS にプロバイダーの DNS を直接書くと何が困りますか。

### 変更課題

人事異動です。営業部に suzuki（初期パスワード Minato#2026、OU=Staff、GG-Sales）が入社し、tanaka が退職します。tanaka のアカウントはすぐには消さず、無効にしてください。

- 確かめ方：`Get-ADUser`（OU=Staff）で tanaka が Enabled False、suzuki が True。GG-Sales に suzuki
- ヒント：New-ADUser・Add-ADGroupMember・Disable-ADAccount。消さずに無効にする理由も考えてください

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 134」シートにあります。

## お題 135 Windows Server のファイルサーバーとグループポリシー（ディスク・NTFS・共有・AGDLP・GPO）

お題 134 で作ったのと同じドメイン corp.minato.example に、部署ごとのファイルサーバーを用意します。DC01・PC01・PC02 は設定済み（ドメイン・ユーザー・グループ・DHCP・PC のドメイン参加まで終わっている）で、入れたばかりの Windows Server 2022（名前は WIN-…、アドレスは 169.254、空の 100 GB のディスクつき）を FS01 に仕上げます。アクセス権は「グローバルグループ → ドメインローカルグループ → アクセス許可」の AGDLP で組み、あわせてグループポリシー（GPO）で PC と利用者の設定を配ります。

*Diagram: ファイルは「共有」と「NTFS」を通って届き、設定は OU の GPO で配る (お題 135 の構成：FS01 の共有と NTFS、AGDLP、OU にリンクした GPO)*

SRV 10.92.10.0/24\
CLIENT 10.92.20.0/24\
DC01 10.92.10.11（設定済み） · AD DS・DNS・DHCP · GPO：PC-Security・Staff-Desktop\
FS01 10.92.10.21 · E:\\Shares\\Sales・IT・Public · 共有（入口）＋ NTFS（中身）\
PC01（tanaka） · S: \\\\FS01\\Sales · P: \\\\FS01\\Public\
PC02（sato） · T: \\\\FS01\\IT · P: \\\\FS01\\Public\
AGDLP · tanaka・suzuki → GG-Sales · GG-Sales → DL-FS01-Sales-M · DL-FS01-Sales-M → Sales（M）\
GPO のリンク先 · OU=PCs ← PC-Security · OU=Staff ← Staff-Desktop\
SMB 445\
GPO\
効くのは「共有の許可」と「NTFS の許可」の厳しいほう。共有は Authenticated Users に Change、NTFS で部署ごとに絞る\
部署のフォルダーは継承を切る（icacls /inheritance:r）。切らないと E:\\ から BUILTIN\\Users の読み取りが降りてくる\
グループを変えたらトークンを作り直す（サインインし直す・klist purge）。gpresult /r でグループと GPO を確かめる\
コンピューターの設定（HKLM）は起動時、ユーザーの設定（HKCU）はサインイン時。どちらも gpupdate /force で今すぐ

| 機器 | 役割 | アドレス | おもな作業 |
| --- | --- | --- | --- |
| DC01 | ドメインコントローラー、DNS、DHCP（設定済み） | 10.92.10.11 | OU=Servers、ドメインローカルグループ、GPO の作成とリンク |
| FS01 | ファイルサーバー（メンバーサーバー） | 10.92.10.21 | 名前・アドレス・時刻、ドメイン参加、ファイルサーバーの役割、ディスク、フォルダー・NTFS、共有 |
| PC01・PC02 | 利用者のパソコン（Windows 11。ドメイン参加済み） | DHCP（10.92.20.110 から） | ポリシーの確認、ネットワークドライブ、ファイルの読み書き |

### ファイルサーバーと GPO の言葉

- NTFS のアクセス許可：フォルダーやファイルごとの ACL（アクセス制御リスト）。F（フルコントロール）、M（変更）、RX（読み取りと実行）など。(OI)(CI) をつけると下のファイル・フォルダーに引き継がれる（継承）
- 継承：新しいフォルダーは親（ここではボリュームの E:\\）の ACL を引き継ぐ。E:\\ の既定では BUILTIN\\Users（ドメインのユーザー全員）が読めるので、部署のフォルダーは継承を切って（icacls /inheritance:r）必要な人だけを入れる
- 共有のアクセス許可：ネットワーク越し（\\\\FS01\\Sales）に入るときだけの許可。Full・Change・Read の 3 段階。実際に効くのは「共有」と「NTFS」の厳しいほう。よくある設計は「共有は広く（Authenticated Users に Change）、NTFS で絞る」
- AGDLP：Account（ユーザー）を Global group（部署）に入れ、Global group を Domain Local group（資源ごとの許可）に入れ、Domain Local group に Permission（アクセス許可）を与える。人の出入りは GG、許可の付け外しは DL で済む
- アクセストークン：サインインのときに作られる「自分が入っているグループの一覧」。グループに入れた直後は古いトークンのままなので、サインインし直すか klist purge で Kerberos のチケットを取り直すまで効かない
- GPO（グループポリシーオブジェクト）：レジストリなどの設定をまとめたもの。ドメインや OU にリンクすると、その下のコンピューター（起動時・gpupdate）とユーザー（サインイン時・gpupdate）に配られる。コンピューターの構成は HKLM、ユーザーの構成は HKCU
- 適用の順番：ドメイン → 親の OU → 子の OU の順に当たり、後のもの（近い OU）が勝つ。gpresult /r で「どの GPO が当たったか」、reg query で「実際に入った値」を確かめる

### 機器と配線

機器：GW-RT（ルーター。設定済み。CLIENT 側に ip helper-address 10.92.10.11、NTP サーバー）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01（Windows Server 2022。設定済み）、FS01（Windows Server 2022。入れたばかり。ディスク 2 本）、PC01・PC02（Windows 11。ドメイン参加済み。DHCP）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-SRV | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/1 | SW-CL | GigabitEthernet0/1 |
| 3 | SW-SRV | FastEthernet0/1 ・ FastEthernet0/2 | DC01 ・ FS01 | Ethernet0 |
| 4 | SW-CL | FastEthernet0/1 ・ FastEthernet0/2 | PC01 ・ PC02 | Ethernet0 |

### 設定済みのもの

- ドメイン corp.minato.example（NetBIOS 名 MINATO）、DC01 は DNS・DHCP（CLIENT のスコープ、AD で承認済み）
- OU：Tokyo、その下に Staff と PCs。PC01・PC02 は OU=PCs に参加済み
- ユーザー（OU=Staff、パスワードはどれも Mk#Pass2026）：tanaka（田中、営業）、suzuki（鈴木、営業）、sato（佐藤、情報システム）
- グループ（OU=Tokyo、グローバル）：GG-Sales（tanaka・suzuki）、GG-IT（sato）
- ドメインの管理者は MINATO\\Administrator（パスワード P@ssw0rd）

### 要件

DC01

1. OU=Tokyo の下に OU=Servers を作る（FS01 のコンピューターアカウントを入れる）
2. OU=Tokyo にドメインローカルグループを 3 つ作り、グローバルグループを入れる（AGDLP。パラメータシート）

FS01

1. コンピューター名 FS01、固定アドレス、DNS は DC01、タイムゾーンは東京
2. ドメインに参加する。コンピューターアカウントは OU=Servers に作る
3. ファイルサーバーの役割（FS-FileServer）を入れる
4. 2 本目のディスク（Disk 1、100 GB）を GPT で初期化し、全部を 1 つのパーティションにして E: に割り当て、NTFS（ラベル Data）でフォーマットする
5. E:\\Shares の下に Sales・IT・Public の 3 つのフォルダーを作る
6. 3 つのフォルダーとも継承を切り、Administrators と SYSTEM にフル、部署のドメインローカルグループに変更（M）を与える
7. 3 つのフォルダーを同じ名前で共有する。共有のアクセス許可は Administrators に Full、Authenticated Users に Change

DC01：グループポリシー

1. GPO「PC-Security」を作って OU=PCs にリンクする。ログオン前の注意（タイトルと本文）と、リムーバブル記憶域の禁止（Deny\_All = 1）
2. GPO「Staff-Desktop」を作って OU=Staff にリンクする。スクリーンセーバーを有効にし、10 分（600 秒）でロック

PC01・PC02

1. 再起動して PC-Security を当て、PC01 は tanaka、PC02 は sato でサインインする（注意の画面が出る）
2. gpresult /r と reg query でポリシーが当たったことを確かめる
3. 利用者が自分でネットワークドライブをつなぐ：tanaka は S:（Sales）と P:（Public）、sato は T:（IT）と P:
4. 自分の部署のフォルダーには書けて、ほかの部署のフォルダーは開けないことを確かめる

### パラメータシート

| 機器 | コンピューター名 | アドレス | ゲートウェイ | DNS サーバー |
| --- | --- | --- | --- | --- |
| DC01 | DC01 | 10.92.10.11/24（設定済み） | 10.92.10.1 | 127.0.0.1 |
| FS01 | FS01 | 10.92.10.21/24 | 10.92.10.1 | 10.92.10.11 |
| PC01・PC02 | PC01・PC02 | DHCP（設定済み） | DHCP | DHCP（10.92.10.11） |
| GW-RT | GW-RT | Gi0/0 10.92.10.1、Gi0/1 10.92.20.1（ip helper-address 10.92.10.11）（どちらも /24。設定済み） | － | － |

| 項目 | 値 |
| --- | --- |
| FS01 のタイムゾーン | Tokyo Standard Time |
| FS01 のドメイン参加 | corp.minato.example、OUPath OU=Servers,OU=Tokyo,DC=corp,DC=minato,DC=example、資格情報 MINATO\\Administrator |
| FS01 の役割 | FS-FileServer |
| ディスク | Disk 1、GPT、パーティションは最大サイズ、ドライブ文字 E、NTFS、ラベル Data |
| フォルダー | E:\\Shares\\Sales、E:\\Shares\\IT、E:\\Shares\\Public |
| ドメインローカルグループ（OU=Tokyo） | DL-FS01-Sales-M（メンバー GG-Sales）、DL-FS01-IT-M（GG-IT）、DL-FS01-Public-M（GG-Sales・GG-IT） |
| NTFS（3 つとも） | 継承を削除（/inheritance:r）。BUILTIN\\Administrators (OI)(CI)F、NT AUTHORITY\\SYSTEM (OI)(CI)F、MINATO\\DL-FS01-○○-M (OI)(CI)M |
| 共有 | Sales・IT・Public（パスは上のフォルダー）。Full：BUILTIN\\Administrators、Change：NT AUTHORITY\\Authenticated Users |
| GPO PC-Security（OU=PCs） | HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System の legalnoticecaption = MINATO Corp、legalnoticetext = Authorized users only.（String）。HKLM\\Software\\Policies\\Microsoft\\Windows\\RemovableStorageDevices の Deny\_All = 1（DWord） |
| GPO Staff-Desktop（OU=Staff） | HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop の ScreenSaveActive = 1、ScreenSaverIsSecure = 1、ScreenSaveTimeOut = 600（どれも String） |
| ネットワークドライブ | tanaka：S: = \\\\FS01\\Sales、P: = \\\\FS01\\Public。sato：T: = \\\\FS01\\IT、P: = \\\\FS01\\Public |

### 進める順番

1. DC01：New-ADOrganizationalUnit（Servers）→ New-ADGroup（DomainLocal を 3 つ）→ Add-ADGroupMember（DL に GG を入れる）
2. FS01：Rename-Computer → 再起動 → New-NetIPAddress・Set-DnsClientServerAddress・Set-TimeZone → Add-Computer（-OUPath・-Restart）
3. FS01：Install-WindowsFeature FS-FileServer → Get-Disk → Initialize-Disk → New-Partition → Format-Volume → Get-Volume
4. FS01：New-Item でフォルダー → icacls で今の ACL を見る → icacls /inheritance:r /grant … → icacls でもう一度見る
5. FS01：New-SmbShare（3 つ）→ Get-SmbShare・Get-SmbShareAccess
6. DC01：New-GPO | New-GPLink → Set-GPRegistryValue（PC-Security に 3 つ、Staff-Desktop に 3 つ）→ Get-GPInheritance
7. PC01：Restart-Computer → logon MINATO\\tanaka → gpresult /r・reg query → net use → ファイルの読み書き。PC02 は sato で同じように
8. FS01：Get-SmbSession で 2 人がつながっているのを確かめる

### つまずきやすい点

- 新しいディスクは RAW。Initialize-Disk をしないと New-Partition が「The disk has not been initialized.」で止まる
- New-Item -ItemType Directory で作ったフォルダーは E:\\ の ACL を継承する。BUILTIN\\Users（＝Domain Users）の読み取りが入っているので、継承を切らないと全員が中を見られる
- icacls の /inheritance:r は継承した許可を「消す」。/inheritance:d は「コピーして残す」。r のあとに Administrators と SYSTEM を入れ忘れると、管理者も入れなくなる
- グループ名を打ち間違えると icacls は「No mapping between account names and security IDs was done.」
- net use が成功しても、中が見えるとは限らない。共有のアクセス許可で入口を通っても、NTFS で止まれば「Access to the path … is denied.」
- グループに足した利用者は、その場では新しい許可が効かない。サインインし直すか、klist purge でチケットを取り直す（whoami /groups はサインインし直すまで変わらない）
- GPO はリンクしないと何も起きない。New-GPO だけでは当たらない。また OU=PCs にリンクした GPO は、OU=PCs にあるコンピューターにしか当たらない（CN=Computers のままの PC には当たらない）
- コンピューターの構成（HKLM）は起動時か gpupdate、ユーザーの構成（HKCU）はサインイン時か gpupdate で当たる。ログオン前の注意はコンピューターに当たってから、次のサインインで出る
- 共有は既定で Windows ファイアウォールの「File and Printer Sharing (SMB-In)」（TCP 445）で受ける。止めるとクライアントは「System error 53 … The network path was not found.」

### 考えてみよう

答えは「解答例」タブのお題 135 の最後にあります。

1. AGDLP で、ユーザーをフォルダーのアクセス許可に直接入れず、グローバルグループ → ドメインローカルグループの順に入れるのはなぜですか。
2. 共有のアクセス許可（Authenticated Users に Change）と NTFS（部署の DL に変更）の両方があるとき、実際に使える権限はどう決まりますか。
3. GPO を OU=PCs（コンピューター）と OU=Staff（ユーザー）に分けてリンクしたのはなぜですか。

### 変更課題

IT 部が営業部の資料を見られるようにします（読み取りだけ）。AGDLP どおりに、ドメインローカルグループ DL-FS01-Sales-R を作って GG-IT を入れ、Sales フォルダーに読み取りと実行（RX）を与えてください。

- 確かめ方：PC02 の sato（IT）が S:（`\\FS01\Sales`）の report.txt を読めて、ファイルを作ろうとすると拒否される
- ヒント：グループを変えても、sato のサインイン中の権限（トークン）は古いままです。サインインし直すか、`klist purge` してからつなぎ直します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 135」シートにあります。

## Ubuntu と Rocky Linux の違い（お題 136・152）

| 項目 | Rocky Linux 9 | Ubuntu Server 24.04 |
| --- | --- | --- |
| パッケージ | dnf install | apt update → apt install |
| アドレス | nmcli（NetworkManager） | netplan（/etc/netplan/\*.yaml → netplan apply） |
| ファイアウォール | firewalld（firewall-cmd） | ufw（初期状態は無効） |
| Apache | httpd、/etc/httpd/conf.d/ | apache2、sites-available → a2ensite → sites-enabled |
| sudo のグループ | wheel | sudo |
| ログ | /var/log/messages・secure | /var/log/syslog・auth.log |
| SSH・cron のサービス名 | sshd・crond | ssh・cron |
| 強制アクセス制御 | SELinux | AppArmor |

## お題 136 Ubuntu Server の構築（netplan・apt・apache2・ユーザーと権限・SSH の鍵・ufw・cron・grep/awk/sed）

社内向けポータル（Corp Portal）を Ubuntu Server 24.04 の UBU01 に立てます。お題 130 で Rocky Linux にやったことを、Ubuntu の道具（netplan・apt・apache2・ufw）でやり直し、違いを体で覚えます。サイトの更新は webadmin グループの人ができ、運用者 opsuser だけが sudo を使えます。最後に、バックアップを cron で回し、アクセスログを awk で集計します。

*Diagram: Ubuntu の UBU01 に社内ポータルを立て、SSH は運用セグメントからだけ受ける (お題 136 の構成 · UBU01 に社内ポータル、SSH は運用セグメントからだけ)*

サーバーセグメント 10.107.10.0/24\
運用セグメント 10.107.99.0/24\
GW-RT（設定済み） · 10.107.10.1・10.107.99.1\
UBU01 10.107.10.21 · apache2：サイト corp（:80） · ufw・cron・SSH の鍵\
CL01 10.107.10.50 · 利用者（HTTP）\
OPS01 10.107.99.10 · 鍵で opsuser に SSH\
SSH（鍵だけ・root 不可・10.107.99.0/24 から）\
netplan で固定アドレス、apt で apache2、a2ensite corp。/var/www/corp は root:webadmin の 2775\
ufw：既定は受信拒否、22/tcp は 10.107.99.0/24 から、80/tcp はどこからでも\
backup-web.sh を /etc/cron.d で毎日 2:30。アクセスログは awk で集計する

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-OPS（L2 スイッチ。設定不要）、UBU01（Ubuntu Server 24.04。OS を入れた直後で、仮のアドレス 10.107.10.99）、CL01（利用者。10.107.10.50）、OPS01（Rocky Linux 9。運用端末。10.107.99.10）

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-OPS | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 ・ 0/2 | UBU01 ・ CL01 | Ethernet0 |
| 3 | SW-OPS | FastEthernet0/1 | OPS01 | Ethernet0 |

### 要件

1. UBU01 のアドレスを netplan で 10.107.10.21/24（ゲートウェイ・DNS 10.107.10.1）に固定する
2. apache2 を入れ、サイト corp（ServerName www.corp.example、DocumentRoot /var/www/corp）を有効にし、000-default は無効にする。ログはサイトごとに corp\_access.log・corp\_error.log
3. グループ webadmin を作り、/var/www/corp を root:webadmin・2775 にする（グループの人が書け、新しいファイルもグループ webadmin になる）
4. hanako（webadmin）はサイトを更新できるが sudo は使えない。opsuser は sudo グループ
5. OPS01 の root の鍵で opsuser に入れる。root の SSH ログインとパスワード認証は禁止（/etc/ssh/sshd\_config.d/10-hardening.conf）
6. ufw：既定は受信拒否。SSH は運用セグメント 10.107.99.0/24 からだけ、HTTP はどこからでも
7. /usr/local/bin/backup-web.sh で /var/www/corp を /var/backups/web-日付.tar に固め、新しい 7 個だけ残す。毎日 2:30 に /etc/cron.d/backup-web で root が実行する
8. アクセスログから、クライアントごとの件数と 404 になったパスを awk で数える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| netplan | /etc/netplan/50-cloud-init.yaml（パーミッション 600）：eth0、dhcp4: false、addresses 10.107.10.21/24、routes to default via 10.107.10.1、nameservers 10.107.10.1 |
| サイト | /etc/apache2/sites-available/corp.conf、/var/www/corp/index.html：`<h1>Corp Portal (UBU01)</h1>` |
| ユーザー | hanako（パスワード Hanako#Web26、webadmin）、opsuser（Ops#Ubu2026、sudo） |
| 権限 | /var/www/corp：root:webadmin 2775、index.html 664 |
| SSH | OPS01：ssh-keygen -t ed25519 → ssh-copy-id opsuser@10.107.10.21。UBU01：PermitRootLogin no、PasswordAuthentication no |
| ufw | default deny incoming、allow from 10.107.99.0/24 to any port 22 proto tcp、allow 80/tcp |
| cron | /etc/cron.d/backup-web：`30 2 * * * root /usr/local/bin/backup-web.sh` |

### 進める順番

1. UBU01 のコンソール：netplan の YAML を書いて netplan apply（つながらなくなったら netplan try で戻せる）
2. apt update → apt install apache2 → サイトを書いて a2dissite 000-default・a2ensite corp → apache2ctl configtest → systemctl reload apache2
3. groupadd・adduser・usermod -aG → chown・chmod
4. OPS01 で鍵 → ssh-copy-id → 鍵で入れることを確かめてから sshd の設定 → sshd -t → systemctl restart ssh
5. ufw のルールを入れてから ufw enable（先に enable すると SSH が切れる）
6. スクリプト → 手で実行 → /etc/cron.d に登録 → syslog の CRON で確かめる
7. 何度か curl してから awk で集計する

### つまずきやすい点

- netplan の YAML はインデント（半角スペース）で構造を表す。タブは使えない。netplan apply でエラーの行が出る
- apt install の前に apt update（一覧の更新）
- Ubuntu の apache2 は sites-available に書いただけでは有効にならない。a2ensite が sites-enabled にリンクを作る
- usermod -G は補助グループを置き換える。足すときは -aG。グループの変更はログインし直すと効く
- ufw enable の前に SSH の許可を入れておく。ufw のルールは上から順に評価される（ufw status numbered）
- /etc/cron.d のファイルは「分 時 日 月 曜日 ユーザー コマンド」でユーザーの欄がある（crontab -e にはない）
- Ubuntu のログは /var/log/syslog と auth.log。cron の実行は grep CRON /var/log/syslog

### 考えてみよう

答えは「解答例」タブのお題 136 の最後にあります。

1. /var/www/corp を root:webadmin・2775 にしました。最初の 2（setgid）は何のためですか。
2. ufw で、既定を受信拒否にして、SSH は運用セグメントからだけにしたのはなぜですか。
3. バックアップで「新しい 7 個だけ残す」のはなぜですか。残さず増やし続けると何が困りますか。

### 変更課題

制作会社の taro が加わります。webadmin に入れてサイトを更新できるようにし、sudo は使えないようにしてください（ログインは鍵の設定のあとなので、ここではアカウントと権限だけ）。

- 確かめ方：`id taro` に webadmin。taro が作った /var/www/corp/news.html のグループが webadmin。`sudo -l -U taro` で許可なし。CL01 から news.html が見える
- ヒント：`useradd -m -s /bin/bash -G webadmin taro`。sudo グループには入れません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 136」シートにあります。

## お題 137〜145・153〜161 で使う考え方

サーバー（SV）のお題の続きです。お題 130〜136・163〜168 で覚えた Rocky Linux と Windows Server の基本に、現場のサーバー運用でよく出てくる仕組みを積み上げます。ファイル共有、Linux の AD 参加、運用の仕組み（性能の記録・ログ・容量監視）、パッチ適用、社内 CA と HTTPS、2 種類の HA クラスター、メールとプロキシ、Java の 3 層です。ネットワーク機器は設定済みで、サーバーは OS を入れた直後から始めます。サンドボックスの「開く・新規」→「お題」に、お題ごとの配置テンプレートがあります。解答例は「解答例」タブの末尾です。

| 言葉 | 意味 |
| --- | --- |
| 設定ファイルと「反映」 | /etc/exports・smb.conf・main.cf・squid.conf などは、書いただけでは効かない。exportfs -r・systemctl reload・postfix reload・squid -k reconfigure で読み直させる |
| 検査のコマンド | testparm・postfix check・squid -k parse・httpd -t・visudo -c・logrotate -d。反映の前に通す |
| SELinux | ファイルのラベル（semanage fcontext → restorecon）とブール値（setsebool -P）。拒否は /var/log/audit/audit.log の denied |
| クォーラム | クラスターが「多数派」で動いているかの判定。2 台なら監視（ディスク監視など）か two\_node で決める |
| 仮想 IP（VIP） | クラスターの役割に付く IP。動いているノードが持ち、切り替えると相手に移る |
| 段階的な適用 | パッチは先に試験機（Pilot）に入れ、問題がなければ本番（Production）へ |

## お題 137 Linux のファイル共有（NFS・Samba）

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
| NFS | /srv/nfs/web 10.121.10.0/24(ro,sync,root\_squash)、/srv/nfs/backup 10.121.10.21・.22(rw,sync,all\_squash,anonuid=1500,anongid=1500) |
| ユーザー（FS01） | nfsbackup（UID 1500、ログイン不可）、tanaka・suzuki（グループ sales）、sato |
| Samba のパスワード | tanaka Tanaka#121、suzuki Suzuki#121、sato Sato#121 |
| smb.conf | \[global\] workgroup MINATO、security user、hosts allow 127. 10.121.、\[sales\] path /srv/samba/sales・valid users @sales・writable・create mask 0660・directory mask 2770・force group sales、\[public\] path /srv/samba/public・read only |
| 権限 | /srv/samba/sales：root:sales 2770 |
| SELinux | FS01：semanage fcontext samba\_share\_t '/srv/samba(/.\*)?'。WEB01・WEB02：httpd\_use\_nfs on |
| firewalld | FS01：nfs・mountd・rpc-bind・samba。WEB01・WEB02：http |

### 進める順番

1. FS01：pvcreate → vgcreate → lvcreate → mkfs.xfs → fstab → mount -a → df -hT
2. FS01：nfs-utils、ユーザー nfsbackup、ディレクトリ → /etc/exports → nfs-server を起動 → exportfs -v → firewalld
3. WEB01・WEB02：showmount -e fs01 → fstab に 2 行 → mount -a → setsebool → httpd を起動 → curl
4. FS01：samba、グループとユーザー、ディレクトリと権限 → smb.conf → testparm → smbpasswd -a → SELinux のラベル → smb を起動 → firewalld
5. WEB01 から smbclient、PC01 から net use で確かめる

### つまずきやすい点

- /etc/exports は書いただけでは効かない。nfs-server の起動時と exportfs -r のときに読まれる。exportfs -v でいま出しているものを見る
- exports の「ホスト(オプション)」の間に空白を入れると、別のホスト「\*」に対するオプションになってしまう
- root\_squash では、クライアントの root は nobody 扱いになる。all\_squash は全員を anonuid・anongid にする
- NFS のページを httpd が読むには httpd\_use\_nfs。SELinux が止めると 403 Forbidden
- fstab の NFS には \_netdev を付ける（ネットワークが上がってからマウントする）
- Samba のパスワードは Linux のパスワードと別。smbpasswd -a で登録する
- Samba で共有するディレクトリには samba\_share\_t のラベルが要る。ないと一覧（ls）が NT\_STATUS\_ACCESS\_DENIED
- Windows は同じサーバーに別のユーザーで 2 つ目の接続をすると「システム エラー 1219」。net use \* /delete で切ってからつなぐ

### 考えてみよう

答えは「解答例」タブのお題 137 の最後にあります。

1. NFS の backup で、書いたファイルをすべて nfsbackup（UID・GID 1500）の持ち物にした（all\_squash・anonuid）のはなぜですか。
2. Samba の sales で、create mask 0660 とグループの setgid にしたのはなぜですか。
3. SELinux を有効にしたまま Samba で共有するのに、何が要りましたか。

### 変更課題

IT 部（sato）用の共有 it を足してください。Linux のグループ it の人だけが読み書きでき、新しいファイルは 660 にします（/srv/samba/it）。

- 確かめ方：WEB01 から `smbclient //10.121.10.10/it -U sato` でファイルを置ける。tanaka は NT\_STATUS\_ACCESS\_DENIED
- ヒント：groupadd・usermod -aG、ディレクトリは 2770・グループ it、smb.conf に \[it\]（valid users = @it）、semanage fcontext で samba\_share\_t、restorecon、systemctl reload smb

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 137」シートにあります。

## お題 138 Linux を Active Directory に参加させる（realm・SSSD）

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
| ログイン名 | tanaka@minato.local（use\_fully\_qualified\_names = True）、ホーム /home/tanaka@minato.local |

### 進める順番

1. APP01：DNS を DC01 に → cat /etc/resolv.conf → realm discover minato.local
2. パッケージ → realm join（パスワードを聞かれる）→ realm list → id tanaka@minato.local
3. realm deny --all → realm permit -g …
4. sudoers.d に 1 行 → chmod 440 → visudo -c
5. APP02 も 1〜4 と同じ
6. OPS01 から ssh tanaka@minato.local@app01 → sudo whoami。suzuki・sato でも試す

### つまずきやすい点

- AD の名前（\_ldap.\_tcp の SRV レコード）を引けないと realm discover は「No such realm found」。まず DNS を DC に向ける
- realm discover の required-package に出るパッケージを入れていないと、join は「Necessary packages are not installed」
- /etc/sssd/sssd.conf は root だけが読み書きできる 600 でないと、sssd が起動しない
- 既定ではログイン名にドメインが付く（tanaka@minato.local）。ssh では ssh tanaka@minato.local@app01 のように @ が 2 つになる
- sudoers のグループ名は % を付け、AD のグループは小文字＋@ドメインで書く。書いたら visudo -c
- realm permit で許可されていないユーザーは、パスワードが合っていても Connection closed（/var/log/secure に pam\_sss の Access denied）

### 考えてみよう

答えは「解答例」タブのお題 138 の最後にあります。

1. realm permit でログインできるグループを絞らないと、どうなりますか。
2. sudo を AD のグループ（Linux-Admins）で与えると、Linux のローカルユーザーで与えるのと比べて何がよいですか。
3. APP01 の DNS を DC01 にしないと realm discover・join が失敗するのはなぜですか。

### 変更課題

運用を委託している suzuki のために、AD にグループ Linux-Ops を作って suzuki を入れ、APP01 にログインできるようにしてください（sudo は与えません）。

- 確かめ方：APP01 の `realm list` の permitted-groups に Linux-Ops。`id suzuki@minato.local` に linux-ops@minato.local。OPS01 から suzuki で ssh すると入れる（ホームディレクトリができる）
- ヒント：DC01 で New-ADGroup・Add-ADGroupMember、APP01 で `realm permit -g`

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 138」シートにあります。

## お題 139 運用の仕組み（性能の記録・ログのローテーション・journald・容量の監視）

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
3. /var/log/minato/\*.log を毎日ローテートし、14 日分を圧縮して残す。日付を付け、空なら回さない。minato-app はログを開き直せない（HUP で落ちる）ので、コピーしてから元を空にする
4. journald を永続化し、使う容量の上限を 500M にする。再起動しても前回の起動のログが見られる
5. /usr/local/bin/check\_disk.sh で、使用率 80% 以上のファイルシステムを syslog（タグ diskcheck、warning）に警告する。systemd のサービス check-disk.service とタイマー check-disk.timer で 10 分ごとに動かす
6. /data を埋めて警告が出ることを確かめ、確かめたら消す

### パラメータシート

| 項目 | 値 |
| --- | --- |
| sysstat | dnf install -y sysstat、systemctl enable --now sysstat（sysstat-collect.timer が 10 分ごと） |
| logrotate | /etc/logrotate.d/minato：daily・rotate 14・missingok・notifempty・compress・delaycompress・dateext・copytruncate・su minato minato |
| journald | /etc/systemd/journald.conf.d/persistent.conf：\[Journal\] Storage=persistent、SystemMaxUse=500M |
| スクリプト | /usr/local/bin/check\_disk.sh（755）：THRESHOLD=80、df -P -x tmpfs -x devtmpfs、logger -p user.warning -t diskcheck |
| サービス | /etc/systemd/system/check-disk.service：Type=oneshot、ExecStart=/usr/local/bin/check\_disk.sh |
| タイマー | /etc/systemd/system/check-disk.timer：OnCalendar=\*:0/10、Persistent=true、\[Install\] WantedBy=timers.target |

### 進める順番

1. 見る：df -hT・du -sh /var/log/\*・ls -lh /var/log/minato・systemctl status minato-app・uptime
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
- タイマーに \[Install\] がないと enable できない。ユニットを書き換えたら daemon-reload
- rm したログをアプリが開いたままだと、df は空かない（lsof +L1 で (deleted) が見える）。アプリを再起動すると空く

### 考えてみよう

答えは「解答例」タブのお題 139 の最後にあります。

1. logrotate の copytruncate には、どんな欠点がありますか。
2. journald を永続化しないと、何が困りますか。
3. 10 分ごとの処理を cron ではなく systemd のタイマーで動かすと、何がよいですか。

### 変更課題

監査の求めで、/var/log/minato のログを 30 日残すことになりました。あわせて、容量の監視を 5 分ごとにしてください。

- 確かめ方：/etc/logrotate.d/minato が rotate 30。check-disk.timer が OnCalendar=\*:0/5 で、`systemctl list-timers check-disk.timer` の次回が 5 分刻み
- ヒント：タイマーのファイルを直したら `systemctl daemon-reload` と `systemctl restart check-disk.timer`

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 139」シートにあります。

## お題 140 パッチ適用（社内リポジトリと WSUS）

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
5. WSUS01：WSUS（コンテンツは D:\\WSUS）を入れ、Microsoft Update と同期する。製品は Windows 11 と Server 2022、分類は重要・セキュリティ・定義の更新。グループ Pilot・Production を作り、どのグループに入るかは GPO で決める（クライアント側）
6. DC01：GPO WSUS-Pilot（OU=Pilot → グループ Pilot）と WSUS-Production（OU=Production → グループ Production）で、PC を WSUS に向ける
7. Pilot に Windows 11 のセキュリティ更新を承認し、PC01 で更新して再起動する。PC02 にはまだ入らない

### パラメータシート

| 項目 | 値 |
| --- | --- |
| REPO01 | dnf reposync --repoid=baseos --repoid=appstream --newest-only --download-metadata -p /var/www/html/repos、httpd、firewalld http |
| .repo | /etc/yum.repos.d/internal.repo：\[internal-baseos\] baseurl=http://repo01.minato.local/repos/baseos/、\[internal-appstream\] …/appstream/、gpgcheck=1、gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9 |
| 公開リポジトリ | dnf config-manager --set-disabled baseos appstream extras |
| APP01 | dnf upgrade --security -y → needs-restarting -r → reboot |
| DB01 | python3-dnf-plugin-versionlock、dnf versionlock add mariadb-server mariadb |
| WSUS | wsusutil postinstall CONTENT\_DIR=D:\\WSUS、Set-WsusServerSynchronization -SyncFromMU、TargetingMode Client |
| GPO | HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate：WUServer・WUStatusServer http://wsus01.minato.local:8530、TargetGroupEnabled 1、TargetGroup Pilot／Production。…\\AU：UseWUServer 1、AUOptions 4 |

### 進める順番

1. APP01 で dnf check-update が公開ミラーに届かないことを見る
2. REPO01：httpd → reposync → httpd を起動 → firewalld
3. APP01：internal.repo → 公開リポジトリを無効 → dnf clean all → repolist → updateinfo → upgrade --security → reboot
4. DB01：internal.repo → versionlock → upgrade。APP02：internal.repo → upgrade → reboot
5. WSUS01：機能 → postinstall → 同期の設定 → 製品・分類 → 同期 → グループ → TargetingMode
6. DC01：GPO を 2 つ作って OU にリンクし、レジストリの値を入れる → PC01・PC02 で gpupdate /force → UsoClient StartScan
7. WSUS01 で Pilot に承認 → PC01 で StartScan・StartInstall → Restart-Computer → Get-HotFix

### つまずきやすい点

- 公開リポジトリが有効のままだと、届かないミラーを待ってエラーになる
- --newest-only で取り込んだリポジトリには古い版が無いので、dnf history undo や downgrade はできない
- カーネルの更新は再起動するまで効かない（uname -r は古いまま。needs-restarting -r が Reboot is required）
- versionlock は「その版に固定」。固定したパッケージは check-update にも出てこない
- WSUS はインストールしただけでは動かない。wsusutil postinstall でコンテンツの場所を決める
- TargetingMode が Client のとき、グループは GPO の TargetGroup の名前で決まる。名前が WSUS のグループと違うと Unassigned Computers に入る
- 累積更新は最新の 1 つだけが入る。インストールは再起動で完了する

### 考えてみよう

答えは「解答例」タブのお題 140 の最後にあります。

1. 社内リポジトリを作り、サーバーには公開リポジトリを使わせないのはなぜですか。
2. APP01 で先に更新し、ほかはそのあとにしたのはなぜですか。
3. DB01 で mariadb の版を固定（versionlock）したのはなぜですか。

### 変更課題

アプリの動作確認が終わったので、DB01 の mariadb の固定を外して、新しい版に更新してください。

- 確かめ方：`dnf versionlock list` が空。`rpm -q mariadb-server` が 10.5.27。mariadb が active
- ヒント：`dnf versionlock delete`、更新のあと `systemctl restart mariadb`（実機では、その前にバックアップを取ります）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 140」シートにあります。

## お題 141 IIS と AD CS（社内 CA の証明書で HTTPS）

社内ポータル www.minato.local を IIS で作り、社内の CA が出した証明書で HTTPS にします。CA01 にエンタープライズのルート CA を立てると、ドメインのコンピューターは GPO で自動的にその CA を信頼します。社員は Windows 認証（パスワードを入れずに、サインインした社員として）で入ります。ドメインに入っていない Linux からも、CA 証明書を入れれば証明書のエラーなしで見られます。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01（AD DS・DNS。minato.local。10.125.10.11）、CA01・WEB01（Windows Server 2022。ドメイン参加済み。10.125.10.12・.21）、LNX01（Rocky Linux 9。ドメイン外。10.125.10.31）、PC01（Windows 11。ドメイン参加済み。10.125.20.101）。WEB01 の C:\\Sites\\intranet にポータルのコンテンツ（MINATO Intranet）が置いてあります。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 〜 0/4 | DC01 ・ CA01 ・ WEB01 ・ LNX01 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. CA01：エンタープライズのルート CA MINATO-CA（SHA256・2048 ビット・10 年）を立てる。Web 登録も入れ、http://ca01.minato.local/CertEnroll/ で CA 証明書を配る
2. DNS に www.minato.local（web01.minato.local の別名）を登録する
3. WEB01：IIS を入れ、サイト intranet（C:\\Sites\\intranet、ホスト名 www.minato.local、80 番）を作る
4. WEB01 が WebServer テンプレートで証明書（CN=www.minato.local、SAN に www と web01）を取れるようにし、取った証明書で https（443、SNI）を付ける
5. intranet は匿名をやめて Windows 認証にする
6. PC01：GPO で MINATO-CA を信頼し、社員 tanaka で https://www.minato.local/ が開ける
7. LNX01：MINATO-CA の証明書を信頼ストアに入れ、curl で証明書のエラーが出ない（中身は NTLM で tanaka として見る）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| CA | ADCS-Cert-Authority・ADCS-Web-Enrollment、-CAType EnterpriseRootCA -CACommonName MINATO-CA -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10 |
| 実行するアカウント | MINATO\\Administrator（エンタープライズ CA は Enterprise Admins が要る） |
| DNS | www CNAME web01.minato.local |
| IIS | Web-Server・Web-Windows-Auth。サイト intranet：C:\\Sites\\intranet、http \*:80:www.minato.local、https \*:443:www.minato.local（SslFlags 1） |
| テンプレートの権限 | WebServer に `MINATO\WEB01$` の Enroll（`dsacls … /G "MINATO\WEB01$:CA;Enroll"`） |
| 証明書 | Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\\LocalMachine\\My |
| 認証 | anonymousAuthentication false、windowsAuthentication true（-Location intranet） |
| LNX01 | /etc/pki/ca-trust/source/anchors/minato-ca.crt → update-ca-trust |

### 進める順番

1. CA01：logon MINATO\\Administrator → 機能 → Install-AdcsCertificationAuthority → Install-AdcsWebEnrollment → certutil -CAInfo
2. DC01：CNAME を登録 → Resolve-DnsName
3. WEB01：機能 → New-Website → LNX01 から curl http://www.minato.local/
4. DC01：dsacls で WebServer にコンピューターアカウントの Enroll → WEB01：Get-Certificate → New-WebBinding（https）→ AddSslCertificate
5. WEB01：Set-WebConfigurationProperty で認証を切り替える
6. PC01：gpupdate /force → Cert:\\LocalMachine\\Root に MINATO-CA → logon MINATO\\tanaka → Invoke-WebRequest -UseDefaultCredentials
7. LNX01：CA 証明書を取ってきて update-ca-trust → curl

### つまずきやすい点

- ローカルの Administrator ではエンタープライズ CA を立てられない（AD に書き込む権限が無い）
- WebServer テンプレートは、既定では Domain Admins・Enterprise Admins しか登録できない。コンピューターが自分で取るなら、そのコンピューターアカウント（`WEB01$`）に Enroll を与える
- https のバインドを作っただけで証明書を付けないと、TLS の接続が切れる（curl は rc=35）
- 同じ IP・ポート・ホスト名のバインドを持つサイトを 2 つ作ると、あとのサイトは起動しない（Stopped）
- ホスト名のないバインド（\*:80:）の Default Web Site は、名前が合わないアクセスを全部拾う
- Windows 認証で、サインインしていない（ローカルの）ユーザーは 401。ドメインのユーザーでサインインしてから開く
- Linux は AD の GPO を受け取らないので、CA 証明書を自分で信頼ストアに入れる（curl は rc=60 が「信頼できない」）

### 考えてみよう

答えは「解答例」タブのお題 141 の最後にあります。

1. エンタープライズ CA にして WebServer テンプレートで証明書を出すと、自己署名の証明書と比べて何がよいですか。
2. 証明書の SAN に www.minato.local と web01.minato.local の両方を入れたのはなぜですか。
3. 匿名をやめて Windows 認証にすると、ドメインの PC の利用者からはどう見えますか。

### 変更課題

intranet を https だけにしてください（http のバインドを外す）。外すと http://www.minato.local/ は既定の Web サイト（Default Web Site）の画面になってしまうので、Default Web Site も止めます。

- 確かめ方：`Get-WebBinding -Name intranet` が https だけ。LNX01 から http はつながらない（curl の rc=7）、https は tanaka の Windows 認証で見える
- ヒント：Remove-WebBinding、Stop-Website

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 141」シートにあります。

## お題 142 Windows フェイルオーバークラスタ（iSCSI の共有ディスク）

ファイルサーバーを 2 台の Windows Server でクラスターにして、片方が止まっても共有が使えるようにします。共有ディスクは、STOR01 の iSCSI ターゲットが出す仮想ディスクです。NODE01・NODE02 のどちらからも同じディスクが見え、使うのは役割を持っているノードだけです。クォーラムには小さなディスク（監視ディスク）を使います。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01（AD DS・DNS。10.126.10.11）、STOR01（Windows Server 2022。D: 200 GB。10.126.10.20）、NODE01・NODE02（Windows Server 2022。10.126.10.31・.32）、PC01（Windows 11。10.126.20.101）。STOR01・NODE01・NODE02・PC01 はドメイン参加済みです。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 〜 0/4 | DC01 ・ STOR01 ・ NODE01 ・ NODE02 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. STOR01：iSCSI ターゲット CLUSTER に、仮想ディスク Witness（1 GB）と Data（100 GB、どちらも D:\\iSCSI）を割り当てる。接続できるのは NODE01・NODE02 だけ
2. NODE01・NODE02：iSCSI イニシエーターで接続する（再起動してもつなぎ直す）。フェイルオーバークラスタリングの機能を入れる
3. NODE01：2 つのディスクを初期化して、Q:（Witness）と E:（Data）にフォーマットする
4. 検証してから、クラスター MINATO-CL（10.126.10.50）を作る。クォーラムはディスク監視（Witness）
5. ファイルサーバーの役割 FS-CL（10.126.10.51、Data のディスク）を作り、共有 Data（E:\\Shares\\Data。Domain Admins はフル、Domain Users は変更）を FS-CL の名前で出す
6. PC01（tanaka）から \\FS-CL\\Data に書き込める。役割を NODE02 に移しても、NODE02 が落ちても使える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| iSCSI ターゲット | FS-iSCSITarget-Server。New-IscsiVirtualDisk D:\\iSCSI\\Witness.vhdx 1GB・D:\\iSCSI\\Data.vhdx 100GB、ターゲット CLUSTER（InitiatorIds IQN:iqn.1991-05.com.microsoft:node01.minato.local・node02.minato.local） |
| イニシエーター | MSiSCSI を自動・起動、New-IscsiTargetPortal 10.126.10.20、Connect-IscsiTarget -IsPersistent `$true` |
| ディスク | Disk 1：GPT・Q:・NTFS・Witness。Disk 2：GPT・E:・NTFS・Data |
| クラスター | New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress 10.126.10.50（MINATO\\Administrator） |
| クォーラム | NodeAndDiskMajority（Cluster Disk 1） |
| 役割 | Add-ClusterFileServerRole -Name FS-CL -Storage "Cluster Disk 2" -StaticAddress 10.126.10.51 |
| 共有 | New-SmbShare -Name Data -Path E:\\Shares\\Data -ScopeName FS-CL、NTFS は Domain Users:(OI)(CI)M |

### 進める順番

1. STOR01：機能 → フォルダー → 仮想ディスク 2 つ → ターゲット（InitiatorIds）→ 割り当て
2. NODE01・NODE02：MSiSCSI → ポータル → Connect-IscsiTarget → 機能
3. NODE01：Set-Disk -IsOffline `$false` → Initialize-Disk → New-Partition → Format-Volume（2 つ）
4. NODE01：logon MINATO\\Administrator → Test-Cluster → New-Cluster → Get-ClusterQuorum
5. NODE01：Add-ClusterFileServerRole → フォルダー → New-SmbShare -ScopeName → icacls
6. PC01：logon MINATO\\tanaka → \\FS-CL\\Data に書く → Move-ClusterGroup → NODE02 の電源を切る → 戻す

### つまずきやすい点

- MSiSCSI（イニシエーターのサービス）は既定で止まっている。New-IscsiTargetPortal の前に起動する
- InitiatorIds に入っていないノードからは、ターゲットが見えない（Connect-IscsiTarget は「hidden from login」）
- -IsPersistent `$true` を付けないと、再起動したら iSCSI の接続が戻らない
- ディスクの初期化とフォーマットは 1 台（NODE01）でだけ。もう 1 台では「オフライン」のまま見えていればよい
- ローカルの Administrator では New-Cluster が「Access is denied」（AD にコンピューターオブジェクト MINATO-CL を作れない）
- 監視なしの 2 ノードでは、票を持っているノードが急に落ちるとクォーラムを失ってクラスター全体が止まる
- 共有は -ScopeName FS-CL で出す。\\NODE01 ではなく \\FS-CL で見える

### 考えてみよう

答えは「解答例」タブのお題 142 の最後にあります。

1. クォーラムに監視ディスク（Witness）を使うのはなぜですか。2 ノードだけで多数決をすると何が困りますか。
2. iSCSI ターゲットにつなげるのを NODE01・NODE02 だけにしたのはなぜですか。
3. 共有を NODE01 の名前ではなく、FS-CL（クラスターの役割）の名前で出すのはなぜですか。

### 変更課題

過去の資料を置く共有 Archive（`E:\Shares\Archive`）を FS-CL に足してください。Domain Users は読み取りだけ、Domain Admins はフルです。

- 確かめ方：PC01 の tanaka が `\\FS-CL\Archive` の資料を読めて、書き込みは拒否される。`\\FS-CL\Data` には今までどおり書ける
- ヒント：New-SmbShare に -ScopeName FS-CL と -ReadAccess。フォルダーは E: を持っているノード（いまの所有者）で作ります

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 142」シートにあります。

## お題 143 メールとプロキシ（Postfix・Squid）

社内からインターネットには直接は出られず、出られるのは PROXY01（Web）と MAIL01（メール）だけです。PROXY01 に Squid を立てて PC とサーバーの Web を中継し、ゲームサイトは止めます。MAIL01 に Postfix を立てて、社内あてのメールを配り、取引先（example.net）あてのメールは外へ送ります。業務サーバー APP01 は、アラートのメールを MAIL01 に渡すだけにします。

### 機器と配線

機器：GW-RT（ルーター。インターネット側の Gi0/2 にアクセスリスト TO-INTERNET。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DNS01（DNS サーバー。社内と外の名前、minato.local の MX。10.127.10.53）、MAIL01・PROXY01・APP01（Rocky Linux 9。入れたばかり。10.127.10.25・.30・.21）、PC01（Windows 11。10.127.20.101）、EXT01（インターネット側。www.example.com などの Web と取引先のメールサーバー mail.example.net。203.0.113.10）。MAIL01 にはユーザー ops1（Ops#Mail2026）がいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/2 | EXT01 | Ethernet0 |
| 3 | SW-SRV | FastEthernet0/1 〜 0/4 | DNS01 ・ MAIL01 ・ PROXY01 ・ APP01 | Ethernet0 |
| 4 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. PROXY01：Squid（3128/tcp）を立てる。使えるのは社内の 2 つのセグメント（10.127.10.0/24・10.127.20.0/24）だけ。.games.example は禁止
2. PC01：プロキシを通して Web を見る（直接は出られないことも確かめる）
3. MAIL01・APP01：dnf もプロキシを通す（公開ミラーに届くように）
4. MAIL01：Postfix で minato.local あてのメールを受け取り、ホームの Maildir に配る。admin あては ops1 に配る。中継するのは自分とサーバーのセグメントからだけ
5. APP01：自分ではメールを受け取らず、すべて MAIL01 に渡す（null client）
6. APP01 から取引先 partner@example.net あてのメールが EXT01 に届く。PC01 から社外あての中継は断られる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| squid.conf | acl localnet src 10.127.10.0/24・10.127.20.0/24（既定の localnet は消す）、acl blocked dstdomain .games.example、http\_access deny blocked を allow localnet の前に、http\_port 3128 |
| firewalld | PROXY01：squid。MAIL01：smtp |
| dnf | /etc/dnf/dnf.conf に proxy=http://proxy01.minato.local:3128 |
| MAIL01 main.cf | myhostname mail01.minato.local、mydomain minato.local、myorigin `$mydomain`、inet\_interfaces all、mydestination `$myhostname, localhost.$mydomain, localhost, $mydomain`、mynetworks 127.0.0.0/8, 10.127.10.0/24、home\_mailbox Maildir/ |
| aliases | admin: ops1 → newaliases |
| APP01 main.cf | relayhost \[mail01.minato.local\]、inet\_interfaces loopback-only、mydestination（空）、myorigin `$mydomain` |

### 進める順番

1. PROXY01：squid → squid.conf を直す → squid -k parse → 起動 → firewalld → ss -lntp
2. PC01：直接の Invoke-WebRequest が失敗 → -Proxy で 200、games は Access Denied → access.log
3. MAIL01・APP01：dnf.conf に proxy= → dnf install -y postfix s-nail
4. MAIL01：postconf -e → aliases → newaliases → postfix check → 起動 → firewalld
5. APP01：postconf -e → 起動 → mail で admin@minato.local に送る → MAIL01 の Maildir
6. APP01 から partner@example.net、PC01 から Send-MailMessage で社外あて

### つまずきやすい点

- squid.conf は上から順に評価される。deny blocked を allow localnet より前に置く。書いたら squid -k parse（つづりを間違えると FATAL: Invalid ACL type）
- Squid の既定の localnet は 8 つのプライベートの範囲全部。要件に合わせて消して書き直す
- サーバーの dnf はプロキシの設定がないと、公開ミラーに届かず Curl error (28)
- mydestination に入っているドメインあてだけが「自分あて」。それ以外は中継（relay）になり、mynetworks の外からは「Relay access denied」
- mynetworks にホストのビットを立てて書く（10.127.10.1/24）と postfix check がエラー
- Maildir/ の / を忘れると mbox（1 つのファイル）になる
- null client は inet\_interfaces = loopback-only と mydestination を空に。relayhost の \[ \] は「MX を引かずにその名前へ」

### 考えてみよう

答えは「解答例」タブのお題 143 の最後にあります。

1. メールの中継（relay）を、自分とサーバーのセグメントからだけにしないと、何が起きますか。
2. APP01 を null client（受け取らず、全部 MAIL01 に渡す）にしたのはなぜですか。
3. Squid の禁止先を .games.example と、先頭にドットを付けて書くのはなぜですか。

### 変更課題

運用担当が 2 人になりました。ops2 を作り、admin あてのメールを ops1 と ops2 の両方に配ってください。

- 確かめ方：/etc/aliases の admin が ops1, ops2。APP01 から admin@minato.local に送ると、ops2 の Maildir にも届く
- ヒント：/etc/aliases を直したら newaliases（直しただけでは使われません）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 143」シートにあります。

## お題 144 Pacemaker の HA クラスター（VIP と Apache）

2 台の Linux（NODE1・NODE2）で HA クラスター webcluster を作り、Web（www.minato.local）を片方で動かします。仮想 IP 10.128.10.100 と Apache をまとめたグループを、Pacemaker が動かすノードを決め、止まったら相手に移します。お題 142 の Windows のクラスターと同じ考え方を、Linux の道具（pcs・corosync・pacemaker）でやります。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DNS01（DNS サーバー。www.minato.local は 10.128.10.100。10.128.10.53）、NODE1・NODE2（Rocky Linux 9。入れたばかり。10.128.10.11・.12）、CL01（Rocky Linux 9。確認用。10.128.20.50）。NODE1・NODE2 の /var/www/html/index.html に、それぞれ「served by node1」「served by node2」と書いてあります。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 ・ 0/2 ・ 0/3 | DNS01 ・ NODE1 ・ NODE2 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | CL01 | Ethernet0 |

### 要件

1. NODE1・NODE2：HighAvailability リポジトリを有効にし、pcs・pacemaker・fence-agents-all・httpd を入れる。firewalld で high-availability と http を許可する。hacluster のパスワードを決めて pcsd を動かす
2. NODE1 から 2 台を認証し、クラスター webcluster を作って起動する（再起動しても自動で参加する）
3. STONITH（フェンシング）は演習では無効にする（本番では必ず使う理由を説明できるようにする）
4. Apache の状態を Pacemaker が見られるように、両ノードで server-status をローカルからだけ見せる
5. リソースグループ webgroup = VIP（IPaddr2、10.128.10.100/24）＋ WEB（apache）。httpd は Pacemaker に任せ、systemctl では有効にしない
6. CL01 から http://www.minato.local/ が見える。standby・move・ノードの停止で相手に切り替わる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| リポジトリ | dnf config-manager --set-enabled highavailability |
| パッケージ | pcs・pacemaker・fence-agents-all・httpd |
| hacluster | パスワード Ha#Pass2026（echo 'hacluster:Ha#Pass2026' \| chpasswd） |
| firewalld | high-availability・http |
| クラスター | pcs host auth node1.minato.local node2.minato.local -u hacluster、pcs cluster setup webcluster … --start --enable |
| プロパティ | stonith-enabled=false |
| server-status | /etc/httpd/conf.d/status.conf：`<Location /server-status>` SetHandler server-status・Require local |
| リソース | VIP：ocf:heartbeat:IPaddr2 ip=10.128.10.100 cidr\_netmask=24 op monitor interval=30s。WEB：ocf:heartbeat:apache configfile=/etc/httpd/conf/httpd.conf statusurl="http://127.0.0.1/server-status" op monitor interval=1min。どちらも --group webgroup |

### 進める順番

1. NODE1・NODE2：リポジトリ → パッケージ → chpasswd → pcsd を起動 → firewalld
2. NODE1：pcs host auth → pcs cluster setup → pcs status
3. NODE1：pcs property set stonith-enabled=false
4. NODE1・NODE2：status.conf
5. NODE1：pcs resource create VIP … → WEB … → pcs status resources → ip -4 a
6. CL01 で curl → pcs node standby → curl → unstandby → pcs resource move → NODE1 の電源を切る → 戻す

### つまずきやすい点

- pcs は HighAvailability リポジトリにある（無効のままだと No match for argument: pcs）
- pcs host auth は 2224/tcp。firewalld で high-availability を許可していないと No route to host
- STONITH が有効でフェンスの装置が無いと、リソースは 1 つも起動しない（Stopped のまま）
- apache のリソースは server-status で生きているかを見る。無いと「Failed to access httpd status page.」で失敗し、失敗の記録（fail count）が残る。直したら pcs resource cleanup
- 2 ノードのクラスターは two\_node: 1 で、片方だけでもクォーラムを保つ
- pcs resource move は、移したあと制約（cli-prefer）を残すことがある。pcs constraint で確かめ、要らなければ pcs resource clear
- resource-stickiness が 1 以上だと、戻ったノードに自動では戻らない（いまのノードに居続ける）

### 考えてみよう

答えは「解答例」タブのお題 144 の最後にあります。

1. STONITH（フェンシング）を本番で必ず使うのはなぜですか。
2. httpd を systemctl enable しないのはなぜですか。
3. VIP と WEB を同じリソースグループにしたのはなぜですか。

### 変更課題

ふだんは NODE1 で動かしたいので、webgroup に「NODE1 を好む」場所の制約（スコア 100）を付けてください。NODE1 を保守（standby）して戻すと、NODE1 に戻ることを確かめます。

- 確かめ方：`pcs constraint` に node1.minato.local・score=100。standby で node2 に移り、unstandby で node1 に戻る
- ヒント：`pcs constraint location webgroup prefers node1.minato.local=100`。ノードの名前は pcs status に出る名前（node1.minato.local）で書きます

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 144」シートにあります。

## お題 145 Java の 3 層（Apache → Tomcat → PostgreSQL）

業務アプリ minato-order を 3 層で動かします。入口は DMZ の WEB01（Apache）で、/order/ だけを AP の APP01（Tomcat）に転送します。Tomcat の上のアプリは、DB の DB01（PostgreSQL）に JDBC でつなぎます。層ごとに「誰から受け付けるか」を絞り、DB のパスワードは Tomcat だけが読めるファイルに置きます。

### 機器と配線

機器：GW-RT（ルーター。4 つのセグメントをつなぐ。設定済み）、SW-DMZ・SW-AP・SW-DB・SW-CL（L2 スイッチ。設定不要）、DNS01（DNS サーバー。www.minato.local は WEB01。10.129.10.53）、WEB01（Rocky Linux 9。DMZ。10.129.10.21）、APP01（Rocky Linux 9。AP。10.129.20.21）、DB01（Rocky Linux 9。DB。10.129.30.11）、CL01（Rocky Linux 9。利用者。10.129.100.50）。APP01 の /root に minato-order.war・schema.sql・app.properties.sample が届いています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 ・ 0/2 ・ 0/3 | SW-DMZ ・ SW-AP ・ SW-DB ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-DMZ | FastEthernet0/1 ・ 0/2 | DNS01 ・ WEB01 | Ethernet0 |
| 3 | SW-AP・SW-DB・SW-CL | FastEthernet0/1 | APP01 ・ DB01 ・ CL01 | Ethernet0 |

### 要件

1. DB01：PostgreSQL を入れて初期化する。データベース appdb（所有者 app）とユーザー app を作る。ネットワークから受け付け、APP01 からだけ scram-sha-256 のパスワードで接続できる
2. APP01：psql で schema.sql を流し、表 orders を作る（ユーザー app で）
3. APP01：Tomcat を入れ、minato-order.war を置く。/etc/minato/app.properties に DB の接続先を書き、root と tomcat だけが読める（640・root:tomcat）ようにする。8080/tcp を許可する
4. WEB01：Apache で /order/ を http://app01.minato.local:8080/minato-order/ に転送する。SELinux は有効のまま
5. CL01 から http://www.minato.local/order/ で注文の一覧が見え、注文を追加（POST）できる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| DB01 | postgresql-server、postgresql-setup --initdb、listen\_addresses = '\*'、password\_encryption = scram-sha-256 |
| pg\_hba.conf | `host  appdb  app  10.129.20.21/32  scram-sha-256` を最後に足す |
| DB | CREATE USER app WITH PASSWORD 'App#Db2026'、CREATE DATABASE appdb OWNER app |
| firewalld | DB01：postgresql。APP01：8080/tcp。WEB01：http |
| app.properties | db.url=jdbc:postgresql://db01.minato.local:5432/appdb、db.user=app、db.password=App#Db2026（root:tomcat 640） |
| Tomcat | tomcat、/var/lib/tomcat/webapps/minato-order.war |
| WEB01 | /etc/httpd/conf.d/order.conf：ProxyPass・ProxyPassReverse /order/ http://app01.minato.local:8080/minato-order/、setsebool -P httpd\_can\_network\_connect 1 |

### 進める順番

1. DB01：postgresql-server → initdb → postgresql.conf の 2 行 → pg\_hba.conf → 起動 → sudo -u postgres psql で USER と DATABASE → firewalld
2. APP01：postgresql（クライアント）→ psql -h db01… -f /root/schema.sql → \\dt
3. APP01：tomcat → app.properties（sed で見本を置き換え）→ chown・chmod → war を置く → 起動 → curl localhost:8080 → firewalld
4. WEB01：httpd → order.conf → httpd -t → setsebool → 起動 → firewalld → curl
5. CL01 から一覧と POST → DB01 で件数を確かめる

### つまずきやすい点

- initdb する前の postgresql は起動しない（journalctl に postgresql-setup --initdb の案内）
- 既定の listen\_addresses は localhost だけ。ネットワークからは Connection refused
- pg\_hba.conf に合う行が無いと「no pg\_hba.conf entry for host …」。上から順に見て、最初に合った行で決まる
- password\_encryption を scram-sha-256 にする前に作ったユーザーは md5 で保存されている。ALTER USER でパスワードを入れ直す
- sudo -u postgres psql は peer 認証（OS のユーザー名で入る）。root のまま psql すると role "root" does not exist
- app.properties を 600 にすると tomcat ユーザーが読めず 500（Permission denied）
- SELinux は httpd からほかのサーバーへの接続を止める（503、audit.log に name\_connect の denied）。httpd\_can\_network\_connect

### 考えてみよう

答えは「解答例」タブのお題 145 の最後にあります。

1. pg\_hba.conf で、APP01 からだけ scram-sha-256 で接続できるようにしたのはなぜですか。
2. app.properties を 640・root:tomcat にしたのはなぜですか。
3. Apache から Tomcat（8080）に中継するとき、SELinux で何が要りましたか。

### 変更課題

定期のパスワード変更で、DB のユーザー app のパスワードを Minato#App2027 に変えてください。DB を変えたら、アプリの設定（app.properties）も直して Tomcat を再起動します。

- 確かめ方：DB だけ変えた直後は /order/ が HTTP Status 500。app.properties を直して再起動すると注文の一覧が見える。app.properties は 640・root:tomcat のまま
- ヒント：DB01 で `ALTER ROLE app PASSWORD '…'`。sed で 1 行だけ直すと、持ち主と権限は変わりません

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_サーバー.xlsx」の「お題 145」シートにあります。

## お題 146 障害対応 Linux サーバー（初期構築）

お題 130 を解答例どおりに仕上げた WEB01・LOG01・OPS01 で起きた障害です。テンプレート「お題 146-1 …（障害あり）」などを開くと、申告の原因になった作業がその場で行われた状態になります。Linux の切り分けは「サービスは動いているか（systemctl status・journalctl -u）」「通信が届いているか（firewall-cmd --list-all）」「SELinux が止めていないか（/var/log/audit/audit.log の denied、ls -Z、getsebool、semanage port -l）」「権限はあるか（ls -l、sudo -l）」の順に確かめます。curl がすぐに Couldn't connect（7）ならポートで断られている、403 なら httpd までは届いて中で断られている、と見分けられます。

### 146-1 ページを差し替えたら 403 Forbidden

> 申告（Web 担当）：WEB01 のトップページを新しくしたところ、OPS01 から http://web01:8088/ を開くと 403 Forbidden になった。作業記録：新しい index.html を WEB01 の opsadmin のホームで作り、sudo mv で /srv/www/html/ に移した。

ヒント：403 は httpd が返している。ファイルのアクセス権（ls -l）とラベル（ls -Z）。mv したファイルのラベルはどうなるか。

### 146-2 httpd が起動しない

> 申告（Web 担当）：WEB01 の Web が開けない。WEB01 で systemctl restart httpd を実行しても失敗する。作業記録：昨日、SELinux のポートの設定を棚卸しして、標準にないものを消した。そのあと httpd を再起動した。

ヒント：journalctl -u httpd の Permission denied はどのポートか。semanage port -l で http\_port\_t に入っているポート。

### 146-3 opsadmin の鍵で WEB01 に入れない

> 申告（運用チーム）：OPS01 から ssh opsadmin@web01 を実行すると「Permission denied (publickey…)」で入れなくなった。log01 には同じ鍵で入れる。作業記録：WEB01 で、webope と作業メモを共有するために opsadmin のホームのアクセス権を変えた。

ヒント：SSH で入れないときは、入られる側（WEB01）のコンソールで /var/log/secure を見る。sshd が鍵を受け付けない理由が書いてある。

### 146-4 webope が httpd を再起動できない

> 申告（運用チーム）：WEB01 で運用者 webope が sudo systemctl restart httpd を実行すると「webope is not in the sudoers file.」と表示されて実行できない。作業記録：先週、ほかのサーバーと名前をそろえるため、/etc/sudoers.d のファイル名を変えた。

ヒント：visudo -c は、どのファイルを読んだと表示するか。/etc/sudoers の #includedir が読まないファイル名の決まり。

### 146-5 LOG01 に web01 のログが届かない

> 申告（運用チーム）：LOG01 の /var/log/remote/web01.log に、今朝から WEB01 のログが増えていない。WEB01 の rsyslog は動いている。作業記録：昨日、LOG01 の firewalld の設定を見直して、使っていなさそうなものを閉じた。

ヒント：WEB01 で logger "test" → LOG01 で tail。古いログはあるか。LOG01 の firewall-cmd --list-all と、rsyslog が待っているポート（ss -lnp）。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_サーバー.xlsx」の「お題 146」シートにあります。

## お題 147 障害対応 基盤サービス（DNS・DHCP・NTP・syslog）

お題 131 を解答例どおりに仕上げた INF01・INF02・APP01・PC1・PC2 で起きた障害です。DNS は「どのサーバーに聞いたか」で答えが変わるので、dig @10.88.10.5 と dig @10.88.10.6 で同じ名前を聞き比べ、SOA のシリアルも比べます。DHCP はクライアントの ipconfig /all（MAC）とサーバーの dhcpd.conf・journalctl -u dhcpd、NTP は chronyc sources（^\* が同期中、^? が到達不能）を見ます。

### 147-1 INF02 に聞くと新しいレコードが引けない

> 申告（基盤チーム）：INF01 に mail.minato.example（10.88.10.25）を追加した。dig @10.88.10.5 では引けるが、dig @10.88.10.6（INF02）では NXDOMAIN になる。半日たっても変わらない。作業記録：INF01 のゾーンファイルの末尾に 1 行足して rndc reload した。

ヒント：両方のサーバーの SOA のシリアル。セカンダリーはどんなときにゾーンを取りに来るか。

### 147-2 追加したレコードがどの DNS からも引けない

> 申告（基盤チーム）：ファイルサーバー files.minato.example（10.88.10.40）を DNS に追加したが、INF01 に聞いても INF02 に聞いても NXDOMAIN になる。既存の名前（app01 など）は引ける。作業記録：ゾーンファイルを /root にコピーして編集し、シリアルも増やしてから mv で /var/named に戻し、rndc reload した。

ヒント：INF01 の journalctl -u named。読み込めなかったときの named は、古いゾーンのまま答え続ける。ls -lZ /var/named/。

### 147-3 PC2 のアドレスが予約どおりにならない

> 申告（利用者サポート）：PC2 のアドレスは 10.88.20.50 に予約しているはずだが、アドレスを取り直すと 10.88.20.10x になる。作業記録：昨日、INF01 の dhcpd.conf を見やすく整えて、dhcpd を再起動した。

ヒント：PC2 の ipconfig /all の Physical Address と、dhcpd.conf の host pc2 の hardware ethernet を 1 文字ずつ比べる。

### 147-4 クライアントがアドレスを取れない

> 申告（利用者サポート）：CLIENT セグメントの PC1 で ipconfig /renew をすると「DHCP request failed.」になる。サーバーのセグメントは問題ない。作業記録：INF01 の firewalld を、ほかのサーバーの手順書に合わせて設定し直した。

ヒント：dhcpd は動いているか。DHCP の要求（SV-RT がリレーした UDP 67）は INF01 で受け付けられているか。

### 147-5 APP01 の時刻の参照先 ntp1 が到達不能

> 申告（監視チーム）：監視で「APP01 の NTP の参照先のうち ntp1 が到達不能」と出ている。APP01 は ntp2 には同期している。作業記録：昨日、INF01 の chrony.conf を見直した。

ヒント：chronyd はサーバーとしても動いているが、どこからの問い合わせに答えるかは何で決まるか。INF01 の chronyc clients。

### 147-6 INF02 に APP01 のログが届かない

> 申告（監視チーム）：INF02 の /var/log/remote/ に、INF01 のログは届いているが APP01 のログが今朝から届いていない。作業記録：APP01 のログ転送の設定を、お題 130 の手順書を見ながら書き直した。

ヒント：APP01 の /etc/rsyslog.d/90-forward.conf。@ と @@ の違い。INF02 の rsyslog はどのプロトコルで待っているか（ss -lnp）。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_サーバー.xlsx」の「お題 147」シートにあります。

## お題 148 障害対応 Web・DB の 3 層

お題 132 を解答例どおりに仕上げた WEB01（nginx）・AP01（httpd＋PHP）・DB01（MariaDB）・CL01 で起きた障害です。3 層の切り分けは、利用者の見ているエラーで当たりをつけてから、手前から 1 段ずつ確かめます。502 Bad Gateway は「nginx が後ろ（AP01）とうまく話せない」、503 は「httpd が PHP（php-fpm）に渡せない」、ページに出る DB connection failed は「PHP が DB とうまく話せない」です。各サーバーのログ（/var/log/nginx/error.log、/var/log/httpd/error\_log、/var/log/php-fpm/www-error.log、journalctl -u mariadb）と audit.log を見ます。

### 148-1 https で開くと 502 Bad Gateway

> 申告（EC 担当）：CL01 から https://www.minato.example/ を開くと 502 Bad Gateway になる。AP01 の 8080 に直接つなぐとページは出る。作業記録：WEB01 で、セキュリティ点検の指摘に合わせて SELinux のブール値を既定に戻した。

ヒント：WEB01 の /var/log/nginx/error.log の connect() のエラー番号。audit.log の denied。getsebool -a | grep httpd\_can\_network。

### 148-2 ページに DB connection failed が出る

> 申告（EC 担当）：CL01 で https://www.minato.example/ を開くと「DB connection failed: Access denied…」と表示される。作業記録：パスワードの定期変更で、DB01 の shopapp のパスワードを Shop#App27 に変えた（アプリ側の担当には連絡済み）。

ヒント：DB01 の journalctl -u mariadb の Access denied。PHP（index.php）はどのパスワードで接続しているか。

### 148-3 https で開くと 503 Service Unavailable

> 申告（EC 担当）：CL01 から https://www.minato.example/ を開くと 503 Service Unavailable になる。health.html は表示される。作業記録：AP01 で、使っていないように見えたサービスを止めて自動起動も外した。

ヒント：health.html は出て index.php は出ない。AP01 の /var/log/httpd/error\_log の FCGI。PHP を実行しているサービスはどれか。

### 148-4 証明書を作り直したら CL01 で SSL エラー

> 申告（EC 担当）：CL01 で curl https://www.minato.example/ を実行すると「SSL certificate problem: self-signed certificate」で止まる。先週までは問題なかった。作業記録：WEB01 の証明書の期限が近いので、同じ名前で作り直して nginx を reload した。

ヒント：CL01 が信頼しているのは「どの証明書」か。WEB01 の新しい証明書と、CL01 の /etc/pki/ca-trust/source/anchors/ の証明書を openssl x509 -noout -dates -fingerprint で比べる。

### 148-5 DB に接続できない（No route to host）

> 申告（EC 担当）：CL01 で https://www.minato.example/ を開くと「DB connection failed: No route to host」と表示される。DB01 の mariadb は動いている。作業記録：DB01 の firewalld のリッチルールを、手順書を見ながら入れ直した。

ヒント：AP01 で nc -zv 10.89.30.11 3306。DB01 の firewall-cmd --list-rich-rules の source address。

### 148-6 Web がまったく見えない

> 申告（EC 担当）：CL01 からも PC1 からも、http でも https でも Web が開けない（接続できない）。作業記録：WEB01 の /etc/nginx/conf.d/shop.conf の proxy\_pass の行を書き直して、nginx を再起動した。

ヒント：WEB01 で systemctl status nginx。nginx -t は何行目を指しているか。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_サーバー.xlsx」の「お題 148」シートにあります。

## お題 149 障害対応 冗長化（keepalived・HAProxy・レプリケーション）

お題 133 を解答例どおりに仕上げた LB01・LB02（keepalived・HAProxy）、AP01・AP02、DB01・DB02（レプリケーション）、CL01 で起きた障害です。冗長化の障害は「片方が壊れていても、もう片方で動いているので気づきにくい」のが特徴です。VIP（10.90.10.100）がどちらにあるか（両方の ip -4 addr show eth0）、HAProxy の統計（http://10.90.10.11:8404/stats）の各サーバーの UP・DOWN、DB02 の SHOW SLAVE STATUS を、いつも両方そろって確かめます。

### 149-1 VRRP の MASTER が 2 台になった

> 申告（監視チーム）：監視から「VRRP の MASTER が 2 台ある」と警告が出た。LB01 でも LB02 でも ip a に 10.90.10.100 が付いている。作業記録：LB02 の firewalld のリッチルールを見直して、ポートの指定がないルールを消した。

ヒント：BACKUP は何を受け取って「MASTER がいる」と知るか。LB02 の journalctl -u keepalived と firewall-cmd --list-rich-rules。

### 149-2 LB01 の haproxy が止まっても切り替わらない

> 申告（EC 担当）：LB01 の haproxy が止まったとき、VIP（http://10.90.10.100/）がつながらないままで、LB02 に切り替わらなかった。LB02 は正常に動いている。作業記録：先週、LB01 の keepalived.conf を整理して keepalived を再起動した。

ヒント：keepalived は、何を見て haproxy の停止を知るか。LB01 の keepalived.conf に vrrp\_script はあるか、それを使っているか。

### 149-3 統計ページで ap02 が DOWN

> 申告（監視チーム）：HAProxy の統計ページで ap02 が DOWN（赤）になっている。AP02 の httpd は動いていて、AP02 に直接 http でつなぐとトップページは出る。作業記録：AP02 の /var/www/html から、要らないように見えたファイルを消した。

ヒント：HAProxy は AP02 の何を見て UP・DOWN を決めているか（haproxy.cfg の option httpchk）。LB01 から curl -I でそのページ。

### 149-4 DB02 のレプリケーションが止まった

> 申告（DB 担当）：DB02 の SHOW SLAVE STATUS で Slave\_IO\_Running が Yes でなくなった。DB01 は正常。作業記録：パスワードの定期変更で、DB01 の repl ユーザーのパスワードを Repl#2027 に変えた。そのあと DB02 を再起動した。

ヒント：Last\_IO\_Error。直したあとにもう一度 SHOW SLAVE STATUS\\G を見て、Last\_SQL\_Error も確かめる（パスワードを変えた SQL 文そのものも、バイナリログで DB02 に流れてくる）。

### 149-5 LB02 の haproxy が起動しない

> 申告（監視チーム）：LB02 を再起動したら haproxy が起動しなくなった（LB01 が MASTER なので今はサービスに影響はない）。作業記録：再起動の前に、LB02 の /etc/sysctl.d にあった古そうなファイルを消した。

ヒント：journalctl -u haproxy の cannot bind socket。VIP を持っていない BACKUP の LB が、VIP のアドレスで待てるのはなぜだったか。

### 149-6 VIP の Web が 503 Service Unavailable

> 申告（EC 担当）：CL01 から http://10.90.10.100/ を開くと 503 Service Unavailable になる。AP01・AP02 の httpd は動いている。作業記録：AP01・AP02 の firewalld のリッチルールを、「お客さまの入口は VIP だけ」なので VIP のアドレスだけを許可するように書き換えた。

ヒント：HAProxy が AP にヘルスチェックや転送をするとき、送信元のアドレスは VIP か、LB 自身のアドレスか。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_サーバー.xlsx」の「お題 149」シートにあります。

## お題 150 障害対応 Windows Server の AD DS・DNS・DHCP

お題 134 を解答例どおりに仕上げた DC01・DC02・PC01・PC02 で起きた障害です。AD の障害の多くは DNS が原因です。クライアントが DC を見つけられるか（nltest /dsgetdc、Resolve-DnsName -Type SRV \_ldap.\_tcp.dc.\_msdcs.<ドメイン>）、クライアントの DNS サーバーはどこか（ipconfig /all）を最初に確かめます。アカウントの状態は DC で Get-ADUser・Get-ADComputer（Enabled・LockedOut）を見ます。

### 150-1 PC02 でドメインにサインインできない

> 申告（利用者サポート）：PC02 で佐藤さん（`MINATO\sato`）がサインインしようとすると「your domain isn't available」と出て入れない。インターネットの名前は引ける。作業記録：PC02 の名前解決が遅いと言われたので、PC02 の DNS サーバーをプロバイダーの 10.91.99.53 に手で変えた。

ヒント：PC02 で nltest /dsgetdc:corp.minato.example。プロバイダーの DNS は corp.minato.example の SRV レコードを知っているか。

### 150-2 PC02 がアドレスを取れない

> 申告（利用者サポート）：PC02 で ipconfig /renew をするとアドレスが取れない（169.254 になる）。PC01 はいまのアドレスで使えている。作業記録：昨日、DC01 の DHCP の管理画面でスコープの設定を確認した（変えたつもりはない）。

ヒント：DC01 で Get-DhcpServerv4Scope の State。PC01 が使えているのは、なぜか（リースの期間）。

### 150-3 社外の名前だけ引けない

> 申告（利用者サポート）：PC01・PC02 とも、社内の名前（dc01.corp.minato.example など）は引けるが、www.example.net が引けない。作業記録：DC01・DC02 の DNS の設定を整理して、使っていないように見えた転送先を消した。

ヒント：DC の DNS は、自分の知らない名前をどこに聞くか（Get-DnsServerForwarder）。フォワーダーは DC ごとの設定（AD で複製されない）。

### 150-4 田中さんがサインインできない（ロックアウト）

> 申告（利用者サポート）：田中さん（`MINATO\tanaka`）が PC01 にサインインし直そうとすると「The referenced account is currently locked out」と出る。作業記録：昨日、パスワードポリシーにアカウントのロックアウト（5 回失敗で 30 分）を設定した。田中さんは昨日パスワードを変えたばかりで、古いパスワードを何度か試したらしい。

ヒント：DC01 で Get-ADUser tanaka -Properties LockedOut。30 分待たずに解除するコマンド。

### 150-5 PC のアドレスから名前が引けない

> 申告（監視チーム）：監視ツールで、クライアントのアドレスから名前が引けなくなった（nslookup 10.91.20.110 が Non-existent domain）。名前からアドレスは引ける。作業記録：DC01 の DNS で、レコードの少ないゾーンを整理した。

ヒント：DC01 で Get-DnsServerZone。消したゾーンを作り直したあと、PTR はだれが登録するか。

### 150-6 PC02 で「信頼関係」のエラー

> 申告（利用者サポート）：PC02 で佐藤さんがサインインしようとすると「The trust relationship between this workstation and the primary domain failed.」と出る。PC01 は問題ない。作業記録：先週、AD の棚卸しで、しばらく使われていないコンピューターのアカウントを無効にした。

ヒント：DC01 で Get-ADComputer PC02 の Enabled。コンピューターのアカウントもユーザーと同じように有効・無効がある。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_サーバー.xlsx」の「お題 150」シートにあります。

## お題 151 障害対応 ファイルサーバーと GPO

お題 135 を解答例どおりに仕上げた DC01・FS01・PC01・PC02 で起きた障害です。ファイルの障害は「入口（共有のアクセス許可）」「中身（NTFS のアクセス許可と継承）」「だれとして来ているか（トークン：whoami /groups、klist）」の 3 つに分けて考えます。GPO の障害は gpresult /r で「当たった GPO」「当たらなかった GPO と理由（Filtering）」を見て、reg query で実際の値を確かめます。

### 151-1 異動した鈴木さんが IT の共有を開けない

> 申告（情報システム）：営業の鈴木さん（suzuki）が今日から情報システムに異動した。昨日のうちに AD のグループを変えたが、鈴木さんの PC02 から `\\FS01\IT` を開くと「Access … is denied」になる。反対に、営業の `\\FS01\Sales` はまだ開ける。鈴木さんは昨日からサインインしたまま。

ヒント：AD のグループ（Get-ADPrincipalGroupMembership suzuki）と、PC02 の whoami /groups を比べる。トークンはいつ作られるか。

### 151-2 Sales のファイルを保存できない

> 申告（営業）：営業の人が `\\FS01\Sales` のファイルを開くことはできるが、保存しようとすると「Access … is denied」になる。新しいファイルも作れない。作業記録：FS01 の共有のアクセス許可を見直して、Authenticated Users を読み取り（Read）にした。中身は NTFS で絞ってあるので十分と考えた。

ヒント：効くのは共有と NTFS のどちらの許可か。Get-SmbShareAccess -Name Sales と icacls E:\\Shares\\Sales。

### 151-3 情報システムの人が営業のフォルダーを開ける

> 申告（監査）：監査で、情報システムの佐藤さん（sato）が `\\FS01\Sales` の中を見られることがわかった。営業以外は見られないはずである。作業記録：先週、FS01 で Sales フォルダーのアクセス許可を確認したとき、「継承を有効にする」を押したかもしれない。

ヒント：icacls の (I) は何の印か。E:\\ から降りてくる BUILTIN\\Users にはだれが入っているか。

### 151-4 PC02 だけポリシーが当たらない

> 申告（利用者サポート）：PC02 だけ、サインインの前に注意の画面が出なくなった。リムーバブル記憶域の禁止も効いていないようだ。PC01 は問題ない。作業記録：AD のコンピューターの整理で、PC02 をいったん既定の Computers コンテナーに移した。

ヒント：gpresult /r /scope computer の 1 行目（コンピューターの場所）。PC-Security はどこにリンクしたか。CN=Computers に GPO はリンクできるか。

### 151-5 スクリーンセーバーのロックがかからない

> 申告（情報システム）：全員の PC で、スクリーンセーバー（10 分でロック）がかからなくなった。サインインの前の注意の画面は出る。作業記録：GPO の管理画面で Staff-Desktop の状態を変えた（使っていない「コンピューターの構成」を無効にしたつもり）。

ヒント：gpresult /r /scope user の「filtered out」の理由。Get-GPO Staff-Desktop の GpoStatus。

### 151-6 だれも FS01 につながらない

> 申告（利用者サポート）：PC01・PC02 とも `\\FS01` の共有につながらない（net use が「System error 53」）。FS01 自体は動いていて、名前も引ける。作業記録：FS01 のサービスを見直して、名前から使っていないように見えた「Server」サービスを止めて無効にした。

ヒント：PC01 で Test-NetConnection FS01 -Port 445。445 番で待っているのはどのサービスか。FS01 で Get-Service LanmanServer。

### 直したあとの確認

申告ごとの確認（6 件）は「試験項目一覧\_サーバー.xlsx」の「お題 151」シートにあります。

## お題 152 障害対応 Ubuntu Server

お題 136 を解答例どおりに仕上げた UBU01 で起きた障害です。Ubuntu の切り分けは「apache2 は動いているか（systemctl status apache2・apache2ctl configtest）」「ufw が止めていないか（ufw status numbered・/var/log/ufw.log）」の順に見ます。curl がすぐに Couldn't connect（7）なら断られている、時間切れ（28）なら途中で捨てられている（ufw の deny）と見分けられます。

### 152-1 社内サイトが見えなくなった（SSH は入れる）

> 申告（総務）：CL01 からも OPS01 からも http://10.107.10.21/（Corp Portal）が開けなくなった。OPS01 から UBU01 への SSH はできる。作業記録：UBU01 の ufw のルールを番号付きで確認して、古そうなものを 1 つ消した。

ヒント：curl -m 3 は時間切れか、すぐに断られるか。ufw status numbered と /var/log/ufw.log の DPT=。

### 152-2 設定を足したら apache2 が起動しない

> 申告（総務）：UBU01 の Corp Portal が開けない（接続できない）。作業記録：別名 corp.example でも開けるように、corp.conf の ServerName の下に 1 行足して systemctl restart apache2 した。

ヒント：apache2ctl configtest は、どのファイルの何行目の何を指しているか。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 152」シートにあります。

## お題 153 障害対応 ファイル共有

お題 137 を解答例どおりに仕上げた FS01・WEB01・WEB02 で起きた障害です。NFS は「サーバーがいま何を誰に出しているか（exportfs -v）」「クライアントがマウントできているか（df -hT・mount -a）」の順に、Samba は「Samba の設定（testparm）」「Linux の権限（ls -ld）」「SELinux のラベル（ls -Z）」の順に見ます。

### 153-1 WEB02 だけ社内ページが出ない

> 申告（Web 担当）：WEB02（10.121.10.22）の http://localhost/ が、社内ページ（MINATO）ではなく Apache のテストページになっている。WEB01 は正常。作業記録：昨夜、FS01 の /etc/exports を棚卸しして exportfs -r した。WEB02 は今朝、パッチ適用のあと再起動した。

ヒント：WEB02 の df -hT に /var/www/html の NFS はあるか。mount -a は何と言うか。FS01 の exportfs -v。

### 153-2 営業部の共有に保存できない

> 申告（営業部 田中）：S:（\\10.121.10.10\\sales）のファイルは開けるが、保存しようとすると「アクセスが拒否されました」になる。作業記録：FS01 で、他の部署から中が見えないように /srv/samba/sales の権限を見直した。

ヒント：smb.conf は書けると言っていても、Linux の権限が書けなければ書けない。ls -ld /srv/samba/sales のグループの欄。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 153」シートにあります。

## お題 154 障害対応 Linux の AD 参加

お題 138 を解答例どおりに仕上げた APP01・APP02 で起きた障害です。AD のユーザーで入れないときは「Linux から AD のユーザーが見えるか（id ユーザー@ドメイン）」「sssd は動いているか（systemctl status sssd・journalctl -u sssd）」「ログインの許可（realm list・/var/log/secure）」の順に見ます。

### 154-1 AD のユーザーで APP01 に入れない

> 申告（運用）：OPS01 から tanaka@minato.local で APP01 に ssh すると、パスワードを入れても Permission denied になる。APP02 には入れる。作業記録：APP01 の /etc/sssd/sssd.conf を運用チームも読めるように権限を変え、sssd を再起動した。

ヒント：id tanaka@minato.local は何と言うか。sssd が起動しないときの journalctl -u sssd。

### 154-2 鈴木さんだけ APP02 に入れない

> 申告（業務部 鈴木）：Linux-Users の鈴木さん（suzuki）が APP02 に ssh できなくなった（パスワードのあと Connection closed）。Linux-Admins の田中さんは入れる。作業記録：APP02 の sssd.conf を整理して、ログインできるグループの行を書き直した。

ヒント：realm list の permitted-groups。/var/log/secure の pam\_sss。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 154」シートにあります。

## お題 155 障害対応 性能・容量

お題 139 を解答例どおりに仕上げた APP01 で起きた、性能と容量の問い合わせです。容量は「df（ファイルシステムの使用量）と du（ファイルの合計）が合うか」、性能は「いま重いのは CPU・メモリ・ディスクのどれか（uptime・top・vmstat）」「いつから重いか（sar）」「どのプロセスか（top・ps --sort）」の順に見ます。sysstat の記録（sar）と、お題 139 で作った容量監視（journalctl -t diskcheck）が手がかりになります。

### 155-1 ログを消したのに / が空かない

> 申告（運用）：APP01 の容量監視（diskcheck）が「WARNING: / is 9x% used」を出し続けている。作業記録：昨日、デバッグ出力で大きくなった /var/log/minato/app.log を rm で消した。du で見ると /var/log は小さいのに、df では空いていない。

ヒント：消したファイルを、まだ開いているプロセスはないか（lsof +L1）。そのプロセスが閉じるまで、場所は空かない。

### 155-2 午後から業務アプリが遅い

> 申告（業務部）：今日の午後から、APP01 の業務アプリ（minato-app）の応答が遅い。サービスは動いている。作業記録：昨日の夕方、運用チームが /data のバックアップを圧縮するコマンドを手で流した（終わったかは見ていない）。

ヒント：uptime と top で、いま何が CPU を使っているか。sar -u・sar -q で、いつから重くなったか。

### 155-3 ログがローテートされなくなった

> 申告（運用）：APP01 の /var/log/minato のログが、数日前からローテートされず大きくなり続けている（app.log が 2 GB 超え）。作業記録：数日前、/etc/logrotate.d/minato を運用チームのメンバーなら誰でも編集できるように権限を変えた。

ヒント：logrotate は毎日 logrotate.service で動く。journalctl -u logrotate は何と言っているか。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_サーバー.xlsx」の「お題 155」シートにあります。

## お題 156 障害対応 パッチ適用

お題 140 を解答例どおりに仕上げた環境で起きた障害です。Linux は「どのリポジトリを見ているか（dnf repolist）」「そこに届くか（curl -I）」「サーバー側は動いていて、許可しているか（systemctl・firewall-cmd）」の順に、WSUS は「PC に GPO が入っているか（reg query）」「WSUS のどのグループにいるか（Get-WsusComputer）」の順に見ます。

### 156-1 社内リポジトリから dnf できない

> 申告（運用）：APP02 で dnf check-update を実行すると「Failed to download metadata for repo 'internal-baseos'」で失敗する。APP01・DB01 も同じ。作業記録：REPO01 のファイアウォールで、使っていないサービスの許可を整理した。

ヒント：curl -I http://repo01.minato.local/repos/baseos/ の終了コード（7 は接続できない）。REPO01 の firewall-cmd --list-services。

### 156-2 PC01 が Pilot から外れた

> 申告（情報システム）：WSUS01 で、PC01 が Pilot ではなく Unassigned Computers に入ってしまい、Pilot に承認した更新が配られない。作業記録：DC01 の GPO WSUS-Pilot で、ターゲットグループの値を打ち直した。

ヒント：PC01 の reg query HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate の TargetGroup と、WSUS のグループの名前。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 156」シートにあります。

## お題 157 障害対応 IIS と AD CS

お題 141 を解答例どおりに仕上げた WEB01 で起きた障害です。IIS は「サイトは動いているか（Get-Website）」「どのバインドで受けているか（Get-WebBinding）」「https のバインドに証明書が付いているか」の順に見ます。curl の終了コードは、35 が TLS の接続の失敗、60 が証明書を信頼できない、です。

### 157-1 https で開けなくなった

> 申告（総務）：PC01 から https://www.minato.local/ が開けなくなった（接続が切断される）。LNX01 の curl も「SSL」のエラー。作業記録：WEB01 で、https のバインドのホスト名を見直すため、いったん削除して作り直した。

ヒント：作り直したバインドに証明書は付いているか。証明書そのものは Cert:\\LocalMachine\\My に残っている。

### 157-2 IIS の初期ページが出る

> 申告（総務）：http://www.minato.local/ を開くと、社内ポータルではなく「Internet Information Services」の初期ページが出る。https は開けない。作業記録：昨夜、WEB01 の C:\\Sites\\intranet のコンテンツを入れ替えるため、IIS で作業した。

ヒント：Get-Website の State。どのサイトが \*:80: を持っているか。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 157」シートにあります。

## お題 158 障害対応 フェイルオーバークラスタ

お題 142 を解答例どおりに仕上げたクラスター MINATO-CL で起きた障害です。WSFC は「クラスターは動いているか・クォーラムは何か（Get-ClusterNode・Get-ClusterQuorum）」「役割と所有ノード（Get-ClusterGroup）」「ノードから共有ディスクが見えるか（Get-IscsiSession・Get-Disk）」の順に見ます。イベントログの 1135（ノードが外れた）・1177（クォーラムを失った）・1069（リソースの失敗）が手がかりになります。クラスターの操作は MINATO\\Administrator で行います。

### 158-1 NODE01 が落ちたらクラスターごと止まった

> 申告（情報システム）：NODE01 が電源の故障で落ちたら、\\FS-CL\\Data が使えなくなった。NODE02 は動いている。以前のテストでは NODE02 に切り替わった。作業記録：先週、監視ディスク（Witness）を別の用途に回すため、クラスターのクォーラムの設定を変えた。

ヒント：NODE02 の Get-ClusterGroup と Get-WinEvent。監視のない 2 ノードで、票を持っているのはどちらか。

### 158-2 FS-CL を NODE02 に移せない

> 申告（情報システム）：NODE01 の月例パッチの前に FS-CL を NODE02 に移そうとしたら失敗した（NODE01 で動いたまま）。作業記録：先月、NODE02 で iSCSI の接続をいったん切って、つなぎ直した。そのあと NODE02 は再起動している。

ヒント：NODE02 の Get-IscsiSession と Get-IscsiTarget の IsConnected。つなぎ直したときの -IsPersistent。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 158」シートにあります。

## お題 159 障害対応 メールとプロキシ

お題 143 を解答例どおりに仕上げた環境で起きた障害です。メールは「送った側のキュー（mailq）」「受け取る側のログ（/var/log/maillog の reject・status=）」「Postfix の設定（postconf）」の順に、プロキシは「ブラウザーに出たエラーの種類」「プロキシの access.log」「プロキシ自身の名前解決」の順に見ます。

### 159-1 取引先へのメールが届かない

> 申告（業務部）：APP01 から取引先（partner@example.net）に送った受注メールが届かない。社内あて（admin@minato.local）は届く。作業記録：MAIL01 で、PC のセグメントからもメールを送れるように mynetworks を書き換えた。

ヒント：APP01 の mailq に残っている理由。MAIL01 の maillog の NOQUEUE: reject と postconf mynetworks。

### 159-2 全社でインターネットの Web が見られない

> 申告（全社）：インターネットの Web が見られない。ブラウザーに Squid のエラー（ERR\_DNS\_FAIL：Unable to determine IP address from host name）が出る。作業記録：PROXY01 の DNS サーバーを、新しい DNS サーバー（10.127.10.54、構築中）に切り替えた。

ヒント：名前を引いているのは PC ではなくプロキシ。PROXY01 の /etc/resolv.conf と dig。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 159」シートにあります。

## お題 160 障害対応 Pacemaker

お題 144 を解答例どおりに仕上げた webcluster で起きた障害です。Pacemaker は「pcs status（どこで動いているか・Failed Resource Actions）」「pcs constraint（どこで動いてはいけないか）」「失敗したノードの設定」の順に見ます。確かめるときは pcs node standby で NODE1 を外し、終わったら unstandby で戻します。

### 160-1 NODE1 を standby にしたら Web が止まった

> 申告（運用）：NODE1 の保守のため pcs node standby node1.minato.local をしたら、Web（www.minato.local）が止まった。unstandby で戻すと Web も戻った。作業記録：先月、NODE2 の障害対応をした（そのときは NODE2 にリソースが来ないようにしていた）。

ヒント：pcs constraint に、自分で作った覚えのない制約はないか（cli- で始まる名前）。

### 160-2 NODE2 に切り替わると Web が起動しない

> 申告（運用）：NODE1 の保守で standby にしたら、Web が NODE2 に移らず止まったままになった。NODE1 を unstandby にしたら戻った。作業記録：NODE2 の /etc/httpd/conf.d の中で、要らなさそうなファイルを整理した。

ヒント：pcs status の Failed Resource Actions。apache のリソースは何を見て「動いている」と判断するか。

### 直したあとの確認

申告ごとの確認（2 件）は「試験項目一覧\_サーバー.xlsx」の「お題 160」シートにあります。

## お題 161 障害対応 Java の 3 層

お題 145 を解答例どおりに仕上げた 3 層で起きた障害です。3 層は、利用者に近い側から 1 層ずつ「その層だけで動くか」を確かめます。WEB01 で curl http://localhost/order/、APP01 で curl http://localhost:8080/minato-order/、DB01 で sudo -u postgres psql。エラーの番号は、503 が WEB01 から先へつなげない、500 がアプリの中のエラー（メッセージに原因）です。

### 161-1 注文画面が 500（Permission denied）

> 申告（業務部）：CL01 で http://www.minato.local/order/ を開くと 500 エラー（java.io.FileNotFoundException …(Permission denied)）。作業記録：APP01 で、/etc/minato の設定ファイルの権限をセキュリティ基準に合わせた（root だけが読める）。

ヒント：Tomcat はどのユーザーで動いているか（ps -eo user,comm）。ls -l /etc/minato。

### 161-2 注文画面が 500（password authentication failed）

> 申告（業務部）：注文画面が 500 エラー（PSQLException: FATAL: password authentication failed for user "app"）。作業記録：DB01 で、アプリ用のユーザー app のパスワードを定期変更した（新しいパスワードは App#Db2027）。

ヒント：アプリはどこからパスワードを読んでいるか。APP01 から psql で新しいパスワードを試す。

### 161-3 注文画面が 503

> 申告（業務部）：注文画面（http://www.minato.local/order/）が 503 Service Unavailable になる。APP01 で curl http://localhost:8080/minato-order/ は動く。作業記録：WEB01 で、監査の指摘に合わせて SELinux の設定（ブール値）を見直した。

ヒント：WEB01 の /var/log/audit/audit.log の denied と getsebool。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_サーバー.xlsx」の「お題 161」シートにあります。
