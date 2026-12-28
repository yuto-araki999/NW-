# Linux の手順（お題 32・130〜133・162・209）

Linux（Rocky Linux 9）は GUI を使わず、コマンドと設定ファイルで入れます。手順の「＜　＞」はパラシの値に置き換えます。設定ファイルの行は「区分：やること。検査 … 反映 …」の順で、書いたら必ず検査してから反映します。

## お題 32 WAN の QoS（サーバーのアドレス）

対象のパラシ：「お題32\_WANのQoS\_Linuxサーバー」。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。ルーターとスイッチ（IOS）は対象外です。

### 作業の順番

1. **4 台のアドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：BIZ-SRV・FILE-SRV・VC-SRV・HRS-NAS
   - IP アドレス／マスク（BIZ-SRV・FILE-SRV・VC-SRV・HRS-NAS）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（BIZ-SRV・FILE-SRV・VC-SRV・HRS-NAS）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名・タイムゾーンはテンプレートで済んでいる
2. **iperf3 と firewalld を確かめる**（可変\_firewalld）
   - 入れ方：iperf3 のサーバーと firewalld の許可はテンプレートで済んでいる。`firewall-cmd --list-all` に「可変\_firewalld」のポートがあり、`ss -lntu | grep -E "5201|3478"` で待ち受けているかだけ確かめる

### 確認

- 各サーバーから自分のゲートウェイに ping が通る

## お題 209 保護と運用（MON1）

対象のパラシ：「お題209\_保護と運用\_Linuxサーバー」（MON1 だけ）。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。HQ-CORE・EDGE・OSA-RT・ISP（IOS）は対象外です。お題集の「MON1 の設定」と同じ内容を、シートから入れる形にしています。

### 作業の順番

1. **アドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：MON1
   - IP アドレス／マスク（MON1）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（MON1）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名・タイムゾーンはテンプレートで済んでいる
2. **パッケージ**（共通設定のパッケージ・サービス）
   - 対象：MON1
   - 追加するパッケージ（MON1）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
3. **syslog を受ける・SNMP トラップを受ける**（可変\_設定ファイル）
   - 対象：MON1
   - 最初に：`mkdir -p /var/log/network`（機器ごとのログの置き場）
   - `/etc/snmp/snmptrapd.conf`（MON1）：書き換え（全文）：中身をシートの「内容」に置き換える。反映 `systemctl enable --now snmptrapd`（2 回目からは restart）
   - `/etc/rsyslog.d/network.conf`（MON1）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
   - ポイント：送ってきたアドレスで機器ごとのファイルに分ける。送信元のアドレスは機器側で固定する（Loopback0 など）
4. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：MON1
   - 許可を追加（--permanent）（MON1）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
5. **サービスを自動起動にする**（共通設定のパッケージ・サービス）
   - 対象：MON1
   - 自動起動にするサービス（MON1）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）

### 確認

- `tail /var/log/network/edge.log` などに機器のログが届く
- `snmptrapd` のログに SNMPv3 のトラップ（linkDown など）が出る

## お題 130 Linux サーバーの初期構築

対象のパラシ：「お題130\_Linuxサーバーの初期構築\_Linuxサーバー」。SV-RT とスイッチは設定済みです。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。2 台目からは OPS01 から SSH で入って作業します。

### 作業の順番

1. **ホスト名・アドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：WEB01・LOG01
   - ホスト名（WEB01・LOG01）：`hostnamectl set-hostname ＜ホスト名＞`
   - タイムゾーン（WEB01・LOG01）：`timedatectl set-timezone ＜値＞`
   - root パスワード（WEB01・LOG01）：`passwd`（値が既定の password のままなら入れなくてよい）
   - IP アドレス／マスク（WEB01・LOG01）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（WEB01・LOG01）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名は小文字で、DNS に登録する名前と合わせる
2. **時刻（chrony）**（可変\_設定ファイルの /etc/chrony.conf）
   - 対象：WEB01・LOG01
   - `/etc/chrony.conf`（WEB01・LOG01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。反映 `systemctl restart chronyd`。確認 `chronyc sources`（^\* が付けば同期）
   - ポイント：ログの時刻を合わせるため、ほかの設定より先に合わせておく
3. **管理者ユーザー（opsadmin）**（可変\_ユーザーとグループ）
   - 対象：WEB01・LOG01
   - ユーザー opsadmin（WEB01・LOG01）：`useradd -u ＜UID＞ -G ＜補助グループ＞ -s ＜シェル＞ ＜ユーザー＞` → `passwd ＜ユーザー＞`
   - ポイント：root で直接作業しない。管理者は wheel グループに入れて sudo で作業する
4. **OPS01：名前を登録し、鍵を作って配る**（可変\_設定ファイルの /etc/hosts・可変\_Ansible）
   - 対象：OPS01
   - known\_hosts に登録するホスト（OPS01）：相手に初めて ssh したときに出るフィンガープリントを確かめて yes（まとめて登録するなら `ssh-keyscan -t rsa ＜ホスト＞ >> ~/.ssh/known_hosts`）
   - `/etc/hosts`（OPS01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。保存した時点で効く
   - 鍵：`ssh-keygen -t ed25519` → `ssh-copy-id opsadmin@＜相手＞`（WEB01・LOG01 の両方）
   - ポイント：秘密鍵は OPS01 から出さない。公開鍵だけを相手に置く（ssh-copy-id が権限も合わせる）
5. **SSH を締める**（可変\_設定ファイル）
   - 対象：WEB01・LOG01
   - `/etc/ssh/sshd_config.d/10-hardening.conf`（WEB01・LOG01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `sshd -t`。反映 `systemctl reload sshd`。別の端末から入れることを確かめるまで、今の接続を閉じない
   - 確認：OPS01 から `ssh root@web01` が Permission denied（root とパスワードでは入れない）
   - ポイント：設定は /etc/ssh/sshd\_config を直さず、sshd\_config.d/ に自分のファイルを置く（OS の更新で本体が置き換わっても残る）
6. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：WEB01・LOG01
   - 許可を追加（--permanent）（WEB01・LOG01）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - 許可を削除（WEB01・LOG01）：`firewall-cmd --permanent --remove-service=＜名前＞`
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
7. **WEB01：追加ディスクを LVM にしてマウント**（可変\_ディスク（LVM））
   - 対象：WEB01
   - ボリュームグループ vgdata（WEB01）：`pvcreate ＜物理ボリューム＞` → `vgcreate ＜VG＞ ＜物理ボリューム＞`
   - 論理ボリューム vgdata/lvweb（WEB01）：`lvcreate -L ＜サイズ＞G -n ＜LV＞ ＜VG＞` → `mkfs.xfs /dev/＜VG＞/＜LV＞` → `mkdir -p ＜マウント先＞` → /etc/fstab に 1 行足す（下の設定ファイル）
   - `/etc/fstab`（WEB01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。検査 `mount -a`（エラーが出なければよい）。確認 `df -hT`
   - ポイント：/etc/fstab に書いたら必ず `mount -a` で確かめる（書き間違いのまま再起動すると起動しなくなる）
8. **WEB01：httpd（ポートを変えて、中身を /srv/www に置く）**（可変\_パッケージ・サービス・可変\_SELinux・可変\_設定ファイル）
   - 対象：WEB01
   - 追加するパッケージ（WEB01）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - ポートの追加（semanage port -a）（WEB01）：`semanage port -a -t ＜タイプ＞ -p ＜tcp／udp＞ ＜ポート＞`（値は「タイプ プロトコル ポート」の順）
   - ファイルのラベル規則（semanage fcontext -a）（WEB01）：`semanage fcontext -a -t ＜タイプ＞ '＜パターン＞'` → `restorecon -Rv ＜ディレクトリ＞`（値は「パターン → タイプ」）
   - `/etc/httpd/conf/httpd.conf`（WEB01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。検査 `httpd -t`。反映 `systemctl restart httpd`
   - `/srv/www/html/index.html`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `restorecon -Rv ＜ディレクトリ＞`。Web の中身はラベル（httpd\_sys\_content\_t）が合っていないと 403 になる
   - `/etc/httpd/conf.d/site.conf`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `httpd -t`。反映 `systemctl restart httpd`
   - 自動起動にするサービス（WEB01）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - ポイント：SELinux は止めずに、使うポート（semanage port）と置き場所（semanage fcontext → restorecon）を教える。サービスの自動起動は設定を書いてから
9. **WEB01：運用者（webope）と sudo の制限**（可変\_ユーザーとグループ・可変\_設定ファイル）
   - 対象：WEB01
   - グループ webops（WEB01）：`groupadd -g ＜GID＞ ＜グループ＞`
   - ユーザー webope（WEB01）：`useradd -u ＜UID＞ -G ＜補助グループ＞ -s ＜シェル＞ ＜ユーザー＞` → `passwd ＜ユーザー＞`
   - `/etc/sudoers.d/webops`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `visudo -c`。保存した時点で効く。`visudo -f ＜ファイル＞` で編集すると、保存の前に文法を確かめてくれる。権限は 440
   - 確認：webope で `sudo -l` に許可したコマンドだけが出る
   - ポイント：sudo は「グループに、必要なコマンドだけ」を許す。/etc/sudoers は直さず sudoers.d/ にファイルを置く
10. **rsyslog（LOG01 で受け、WEB01 から送る）**（可変\_設定ファイル）
    - 対象：LOG01・WEB01
    - `/etc/rsyslog.d/90-forward.conf`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
    - `/etc/rsyslog.d/10-remote.conf`（LOG01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
    - ポイント：受ける側（LOG01）を先に作り、firewalld で受けるポートを開けてから送る側を設定する
11. **再起動して確かめる**
    - 入れ方：WEB01 を `reboot` し、起動後もディスクのマウント・httpd・ログの転送が戻っていること
    - ポイント：「再起動しても同じ状態に戻る」ことまでが構築。enable と --permanent と fstab の書き忘れはここで見つかる

### 確認

- お題集のお題 130 の確認項目
- OPS01 から opsadmin で鍵だけで入れ、root とパスワードでは入れない

## お題 131 基盤サービス（DNS・DHCP・NTP・syslog）

対象のパラシ：「お題131\_基盤サービス（DNS・DHCP・NTP・syslog）\_Linuxサーバー」。ルーターと PUB-DNS は設定済みです。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。

### 作業の順番

1. **ホスト名・アドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：INF01・INF02・APP01
   - ホスト名（INF01・INF02・APP01）：`hostnamectl set-hostname ＜ホスト名＞`
   - IP アドレス／マスク（INF01・INF02・APP01）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（INF01・INF02・APP01）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - DNS サーバー（INF01・INF02・APP01）：`nmcli connection modify eth0 ipv4.dns "＜1 番目＞ ＜2 番目＞"`（書いた順に問い合わせる）
   - 検索ドメイン（ipv4.dns-search）（INF01・INF02・APP01）：`nmcli connection modify eth0 ipv4.dns-search ＜ドメイン＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名は小文字で、DNS に登録する名前と合わせる
2. **パッケージ**（可変\_パッケージ・サービス）
   - 対象：INF01・INF02・APP01
   - 追加するパッケージ（INF01・INF02・APP01）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
3. **INF01：プライマリ DNS**（可変\_設定ファイル）
   - 対象：INF01
   - `/etc/named.conf`（INF01）：書き換え（全文）：中身をシートの「内容」に置き換える。検査 `named-checkconf`。反映 `systemctl enable --now named`（2 回目からは `rndc reload`）
   - `/var/named/minato.example.zone`（INF01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `named-checkzone ＜ゾーン名＞ ＜ファイル＞`。反映 `rndc reload`。/var/named の中で作る（ほかで作って mv するとラベルが合わない）。`chown root:named`
   - `/var/named/10.88.10.rev`（INF01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `named-checkzone ＜ゾーン名＞ ＜ファイル＞`。反映 `rndc reload`。/var/named の中で作る（ほかで作って mv するとラベルが合わない）。`chown root:named`
   - ポイント：ゾーンを変えたらシリアルを必ず上げる（セカンダリはシリアルが上がったときだけ転送を受ける）
4. **INF02：セカンダリ DNS**（可変\_設定ファイル）
   - 対象：INF02
   - `/etc/named.conf`（INF02）：書き換え（全文）：中身をシートの「内容」に置き換える。検査 `named-checkconf`。反映 `systemctl enable --now named`（2 回目からは `rndc reload`）
   - 確認：INF02 の /var/named/slaves にゾーンが転送されてくる。`dig @＜INF02＞ ＜名前＞` で引ける
5. **時刻（chrony）**（可変\_設定ファイルの /etc/chrony.conf）
   - 対象：INF01・INF02・APP01
   - `/etc/chrony.conf`（INF01・INF02・APP01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。反映 `systemctl restart chronyd`。確認 `chronyc sources`（^\* が付けば同期）
   - ポイント：ログの時刻を合わせるため、ほかの設定より先に合わせておく
6. **INF01：DHCP**（可変\_設定ファイル）
   - 対象：INF01
   - `/etc/dhcp/dhcpd.conf`（INF01）：書き換え（全文）：中身をシートの「内容」に置き換える。検査 `dhcpd -t -cf /etc/dhcp/dhcpd.conf`。反映 `systemctl enable --now dhcpd`
   - ポイント：クライアントのセグメントが別ならルーターにリレー（ip helper-address）が要る。DHCP サーバーには、そのセグメントの subnet 宣言を書く
7. **rsyslog（TCP。INF02 で受け、ほかから送る）**（可変\_設定ファイル）
   - 対象：INF02・INF01・APP01
   - `/etc/rsyslog.d/90-forward.conf`（INF01・APP01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
   - `/etc/rsyslog.d/10-remote.conf`（INF02）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
8. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：INF01・INF02・APP01
   - 許可を追加（--permanent）（INF01・INF02）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
9. **サービスを自動起動にする**（可変\_パッケージ・サービス）
   - 対象：INF01・INF02・APP01
   - 自動起動にするサービス（INF01・INF02）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）

### 確認

- お題集のお題 131 の確認項目
- INF01 を止めても INF02 で名前が引ける

## お題 132 Web・DB の 3 層（nginx・PHP・MariaDB）

対象のパラシ：「お題132\_Web・DBの3層（nginx・PHP・MariaDB）\_Linuxサーバー」。ルーターと利用者側は設定済みです。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。中から外へ（DB01 → AP01 → WEB01）の順に作り、1 段ずつ確かめます。

### 作業の順番

1. **ホスト名・アドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：WEB01・AP01・DB01
   - ホスト名（WEB01・AP01・DB01）：`hostnamectl set-hostname ＜ホスト名＞`
   - タイムゾーン（WEB01・AP01・DB01）：`timedatectl set-timezone ＜値＞`
   - IP アドレス／マスク（WEB01・AP01・DB01）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（WEB01・AP01・DB01）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名は小文字で、DNS に登録する名前と合わせる
2. **時刻（chrony）**（可変\_設定ファイルの /etc/chrony.conf）
   - 対象：WEB01・AP01・DB01
   - `/etc/chrony.conf`（WEB01・AP01・DB01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。反映 `systemctl restart chronyd`。確認 `chronyc sources`（^\* が付けば同期）
   - ポイント：ログの時刻を合わせるため、ほかの設定より先に合わせておく
3. **DB01：MariaDB**（可変\_MariaDB・可変\_設定ファイル）
   - 対象：DB01
   - 順番：`dnf install` → 設定ファイル → `systemctl enable --now mariadb` → root のパスワード → DB・表 → アプリのユーザー
   - 追加するパッケージ（DB01）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - `/etc/my.cnf.d/90-shop.cnf`（DB01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `systemctl restart mariadb`
   - `/root/shop.sql`（DB01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `mysql -u root -p ＜DB＞ < ＜ファイル＞`（DB を作る SQL なら ＜DB＞ は付けない）
   - `/root/shopdb.sql`（DB01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `mysql -u root -p ＜DB＞ < ＜ファイル＞`（DB を作る SQL なら ＜DB＞ は付けない）
   - 自動起動にするサービス（DB01）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - root@localhost のパスワード（DB01）：`mysql` で `ALTER USER 'root'@'localhost' IDENTIFIED BY '＜パスワード＞';`（以後は `mysql -u root -p`）。値が「未設定・unix\_socket のみ」なら何もしない（OS の root で `mysql` だけで入れる）
   - データベース shopdb（DB01）：`CREATE DATABASE ＜名前＞;`。表とデータは SQL ファイル（/root/〇〇.sql）から入れる
   - ユーザー 'shopapp'@'10.89.20.11'（DB01）：`CREATE USER '＜ユーザー＞'@'＜ホスト＞' IDENTIFIED BY '＜パスワード＞';` → `GRANT ＜権限＞ ON ＜DB＞.* TO '＜ユーザー＞'@'＜ホスト＞';`
   - ポイント：アプリのユーザーは「AP01 のアドレスから」「その DB だけ」「必要な権限だけ」に絞る（root は使わせない）
4. **DB01：firewalld（AP01 からだけ）**（可変\_firewalld）
   - 対象：DB01
   - リッチルールを追加（--permanent --add-rich-rule）（DB01）：`firewall-cmd --permanent --add-rich-rule='＜値の 1 行＞'`（1 行ずつ）
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：DB のポートはサービスごと開けずに、リッチルールで AP01 のアドレスからだけ許可する
5. **AP01：httpd と PHP**（可変\_パッケージ・サービス・可変\_SELinux・可変\_設定ファイル）
   - 対象：AP01
   - 追加するパッケージ（AP01）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - ブール値（setsebool -P）（AP01）：`setsebool -P ＜名前＞ on`（-P で再起動後も残る）
   - `/etc/httpd/conf/httpd.conf`（AP01）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。検査 `httpd -t`。反映 `systemctl restart httpd`
   - `/var/www/html/index.php`（AP01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `restorecon -Rv ＜ディレクトリ＞`。Web の中身はラベル（httpd\_sys\_content\_t）が合っていないと 403 になる
   - `/var/www/html/health.html`（AP01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `restorecon -Rv ＜ディレクトリ＞`。Web の中身はラベル（httpd\_sys\_content\_t）が合っていないと 403 になる
   - 自動起動にするサービス（AP01）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - ポイント：httpd から DB へつなぐには SELinux のブール値（httpd\_can\_network\_connect\_db）が要る。SELinux を止めて動かさない
6. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：AP01
   - リッチルールを追加（--permanent --add-rich-rule）（AP01）：`firewall-cmd --permanent --add-rich-rule='＜値の 1 行＞'`（1 行ずつ）
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
7. **WEB01：証明書と nginx**（可変\_パッケージ・サービス・可変\_SELinux・可変\_設定ファイル）
   - 対象：WEB01
   - 追加するパッケージ（WEB01）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - ブール値（setsebool -P）（WEB01）：`setsebool -P ＜名前＞ on`（-P で再起動後も残る）
   - `/etc/pki/tls/certs/shop.crt`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。`openssl req -x509` で作る（中身はパラシと同じにならない）。鍵は `chmod 600`
   - `/etc/pki/tls/private/shop.key`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。`openssl req -x509` で作る（中身はパラシと同じにならない）。鍵は `chmod 600`
   - `/etc/nginx/conf.d/shop.conf`（WEB01）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `nginx -t`。反映 `systemctl reload nginx`
   - 自動起動にするサービス（WEB01）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - ポイント：nginx から AP01 へ中継するには SELinux のブール値（httpd\_can\_network\_connect）が要る。証明書の SAN にアクセスする名前を入れる
8. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：WEB01
   - 許可を追加（--permanent）（WEB01）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
9. **CL01：名前と証明書を信頼する**（可変\_設定ファイル）
   - 対象：CL01
   - known\_hosts に登録するホスト（CL01）：相手に初めて ssh したときに出るフィンガープリントを確かめて yes（まとめて登録するなら `ssh-keyscan -t rsa ＜ホスト＞ >> ~/.ssh/known_hosts`）
   - `/etc/pki/ca-trust/source/anchors/shop.crt`（CL01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `update-ca-trust`
   - 確認：CL01 で `curl https://＜名前＞/` に一覧が出る（-k なしで）

### 確認

- お題集のお題 132 の確認項目
- 3 台を reboot しても CL01 の curl に一覧が出る

## お題 133 冗長化（keepalived・HAProxy・レプリケーション）

対象のパラシ：「お題133\_冗長化（keepalived・HAProxy・レプリケーション）\_Linuxサーバー」。ルーターと利用者側、サーバーのホスト名・アドレス・時刻は設定済みです。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。

### 作業の順番

1. **ホスト名・アドレス・時刻を確かめる**（可変\_基本・可変\_ネットワーク・可変\_設定ファイルの chrony.conf）
   - 入れ方：テンプレートで設定済み。`hostnamectl`・`ip -4 a`・`chronyc sources` がシートと同じか確かめるだけ
2. **AP01・AP02：httpd とページ**（可変\_パッケージ・サービス・可変\_設定ファイル）
   - 対象：AP01・AP02
   - 追加するパッケージ（AP01・AP02）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - `/var/www/html/index.html`（AP01・AP02）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `restorecon -Rv ＜ディレクトリ＞`。Web の中身はラベル（httpd\_sys\_content\_t）が合っていないと 403 になる
   - `/var/www/html/health.html`（AP01・AP02）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `restorecon -Rv ＜ディレクトリ＞`。Web の中身はラベル（httpd\_sys\_content\_t）が合っていないと 403 になる
   - 自動起動にするサービス（AP01・AP02）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - ポイント：health.html はロードバランサーのヘルスチェック専用のページ。消すと「サーバーが落ちた」と判断される
3. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：AP01・AP02
   - リッチルールを追加（--permanent --add-rich-rule）（AP01・AP02）：`firewall-cmd --permanent --add-rich-rule='＜値の 1 行＞'`（1 行ずつ）
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
4. **LB01・LB02：HAProxy**（可変\_パッケージ・サービス・可変\_カーネル（sysctl）・可変\_SELinux・可変\_設定ファイル）
   - 対象：LB01・LB02
   - 追加するパッケージ（LB01・LB02）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - net.ipv4.ip\_nonlocal\_bind（LB01・LB02）：`/etc/sysctl.d/` に「＜項目＞ = ＜値＞」のファイルを作る（下の設定ファイル）→ `sysctl --system`
   - ポートの追加（semanage port -a）（LB01・LB02）：`semanage port -a -t ＜タイプ＞ -p ＜tcp／udp＞ ＜ポート＞`（値は「タイプ プロトコル ポート」の順）
   - `/etc/haproxy/haproxy.cfg`（LB01・LB02）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。検査 `haproxy -c -f /etc/haproxy/haproxy.cfg`。反映 `systemctl restart haproxy`
   - `/etc/sysctl.d/90-haproxy.conf`（LB01・LB02）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `sysctl --system`
   - ポイント：VIP を持っていない側（BACKUP）でも haproxy が VIP で待ち受けられるよう ip\_nonlocal\_bind を 1 にする。2 台は同じ設定にする
5. **LB01・LB02：keepalived（VRRP）**（可変\_パッケージ・サービス・可変\_設定ファイル）
   - 対象：LB01・LB02
   - `/etc/keepalived/keepalived.conf`（LB01・LB02）：書き換え（全文）：中身をシートの「内容」に置き換える。検査 `keepalived -t`。反映 `systemctl restart keepalived`
   - 自動起動にするサービス（LB01・LB02）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - ポイント：優先度（priority）は MASTER を高く。track\_script で haproxy の停止も切り替えの条件にする
6. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：LB01・LB02
   - 許可を追加（--permanent）（LB01・LB02）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - リッチルールを追加（--permanent --add-rich-rule）（LB01・LB02）：`firewall-cmd --permanent --add-rich-rule='＜値の 1 行＞'`（1 行ずつ）
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：VRRP（プロトコル 112）を相手からだけ許可する。止めると両方が MASTER になる（VIP が 2 台に付く）
7. **DB01：プライマリ**（可変\_MariaDB・可変\_設定ファイル）
   - 対象：DB01
   - 追加するパッケージ（DB01）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - `/etc/my.cnf.d/90-repl.cnf`（DB01）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `systemctl restart mariadb`
   - 自動起動にするサービス（DB01）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - root@localhost のパスワード（DB01）：`mysql` で `ALTER USER 'root'@'localhost' IDENTIFIED BY '＜パスワード＞';`（以後は `mysql -u root -p`）。値が「未設定・unix\_socket のみ」なら何もしない（OS の root で `mysql` だけで入れる）
   - ユーザー 'repl'@'10.90.30.12'（DB01）：`CREATE USER '＜ユーザー＞'@'＜ホスト＞' IDENTIFIED BY '＜パスワード＞';` → `GRANT ＜権限＞ ON ＜DB＞.* TO '＜ユーザー＞'@'＜ホスト＞';`
   - ポイント：server-id は 2 台で違う値。log-bin はプライマリに必要
8. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：DB01
   - リッチルールを追加（--permanent --add-rich-rule）（DB01）：`firewall-cmd --permanent --add-rich-rule='＜値の 1 行＞'`（1 行ずつ）
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
9. **DB02：レプリカ**（可変\_MariaDB・可変\_設定ファイル）
   - 対象：DB02
   - 追加するパッケージ（DB02）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - `/etc/my.cnf.d/90-repl.cnf`（DB02）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `systemctl restart mariadb`
   - 自動起動にするサービス（DB02）：`systemctl enable --now ＜サービス＞`（設定ファイルを書き終えてから）
   - root@localhost のパスワード（DB02）：`mysql` で `ALTER USER 'root'@'localhost' IDENTIFIED BY '＜パスワード＞';`（以後は `mysql -u root -p`）。値が「未設定・unix\_socket のみ」なら何もしない（OS の root で `mysql` だけで入れる）
   - レプリケーション（CHANGE MASTER TO）（DB02）：`CHANGE MASTER TO MASTER_HOST=…, MASTER_PORT=…, MASTER_USER=…, MASTER_PASSWORD=…, MASTER_LOG_FILE=…, MASTER_LOG_POS=…;` → `START SLAVE;`（ファイル名と位置はプライマリで `SHOW MASTER STATUS;`）
   - 確認：`SHOW SLAVE STATUS\G` で Slave\_IO\_Running と Slave\_SQL\_Running が Yes
   - ポイント：レプリカは読み取り専用（read\_only）にして、間違って書き込まない
10. **DB01 でデータベースを作って DB02 で見る**（可変\_MariaDB のデータベース）
    - 入れ方：DB01 で `CREATE DATABASE ＜名前＞;` と表・データを作る。DB02 では作らない（レプリケーションで流れてくる）
    - 確認：DB02 で同じ表が SELECT でき、`SELECT @@read_only` が 1

### 確認

- お題集のお題 133 の確認項目（LB01・AP01・DB01 をそれぞれ止めてもページが出る）
- 6 台を reboot しても元どおり

## お題 162 構成管理の自動化

対象のパラシ：「お題162\_構成管理の自動化\_Linuxサーバー」。ANS1 は入れたばかりの Linux です。コンソールに root でログインして（初期パスワードは password）、コマンドで入れます。HQ-ACC1 などの IOS 機器（お題 5 の設定）は対象外です。

### 作業の順番

1. **アドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：ANS1
   - IP アドレス／マスク（ANS1）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（ANS1）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名・タイムゾーンはテンプレートで済んでいる
2. **Ansible を入れる**（共通設定のパッケージ・可変\_Ansible）
   - 対象：ANS1
   - 追加するパッケージ（ANS1）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
   - Ansible コレクション（ANS1）：`ansible-galaxy collection install ＜名前＞`
   - ポイント：コレクション（cisco.ios など）は機器ごとのモジュールの集まり。プレイブックで使うものだけ入れる
3. **作業ディレクトリと設定ファイル**（可変\_設定ファイル）
   - 対象：ANS1
   - 最初に：`mkdir -p /root/netauto/group_vars/ios` → `cd /root/netauto`
   - `/root/netauto/ansible.cfg`（ANS1）：新規：新しく作る（シートの「内容」をそのまま書く）
   - `/root/netauto/inventory.yml`（ANS1）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `ansible-inventory --graph`
   - `/root/netauto/group_vars/ios/vars.yml`（ANS1）：新規：新しく作る（シートの「内容」をそのまま書く）
   - `/root/netauto/group_vars/ios/vault.yml`（ANS1）：新規（暗号化）：「暗号化前の内容」で作ってから `ansible-vault encrypt ＜ファイル＞`
   - `/root/netauto/backup.yml`（ANS1）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `ansible-playbook --syntax-check ＜ファイル＞`
   - `/root/netauto/baseline.yml`（ANS1）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `ansible-playbook --syntax-check ＜ファイル＞`
   - ポイント：パスワードはプレイブックやインベントリに平文で書かず、vault.yml に分けて ansible-vault で暗号化する。暗号化は書いた直後に
4. **機器のホスト鍵を登録する**（可変\_Ansible の known\_hosts）
   - 対象：ANS1
   - known\_hosts に登録するホスト（ANS1）：相手に初めて ssh したときに出るフィンガープリントを確かめて yes（まとめて登録するなら `ssh-keyscan -t rsa ＜ホスト＞ >> ~/.ssh/known_hosts`）
   - ポイント：ansible.cfg の host\_key\_checking は True のまま（なりすました機器に認証情報を送らない）
5. **流す（本番の変更の手順）**（お題集の要件）
   - `ansible-inventory --graph` で機器が並ぶ
   - `ansible-playbook backup.yml --ask-vault-pass`（変更の前にバックアップ）
   - `ansible-playbook baseline.yml --ask-vault-pass --check -v`（何が変わるかを先に見る。-v で送るコマンドが見える。機器は変わらない）
   - `ansible-playbook baseline.yml --ask-vault-pass --limit ＜1 台＞` → 確かめてから全台へ
   - 確認：2 回目に流して PLAY RECAP が全台 changed=0（何度流しても同じ結果になる＝冪等）

### 確認

- お題集のお題 162 の確認項目（backup に 5 台分のファイル、--check では機器が変わらない）
- `cat group_vars/ios/vault.yml` でパスワードが読めず、`ansible-vault view` でだけ見える
