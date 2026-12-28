# サーバー編 2（お題 136・163〜168）

Ubuntu Server・VMware ESXi・Proxmox VE・Docker・シェルスクリプト・Kubernetes（k3s）・Ansible の手順です。Linux はコマンドと設定ファイル、ESXi と Proxmox は GUI（Host Client・Web UI）で入れます。手順の「＜　＞」はパラシの値に置き換えます。設定ファイルは「書く → 検査 → 反映」の順で、検査で通らないうちは反映しません。

| 道具 | Rocky Linux 9（お題 130〜133） | Ubuntu Server 24.04（このタブ） |
| --- | --- | --- |
| アドレス | `nmcli connection modify …` → `nmcli connection up eth0` | /etc/netplan/50-cloud-init.yaml を書く → `netplan apply` |
| パッケージ | `dnf install -y ＜名前＞` | `apt update` → `apt install -y ＜名前＞` |
| ファイアウォール | `firewall-cmd --permanent …` → `--reload` | `ufw allow …` → `ufw enable` |
| Apache | /etc/httpd/conf.d/＜名前＞.conf → `httpd -t` | /etc/apache2/sites-available/＜名前＞.conf → `a2ensite` → `apache2ctl configtest` |
| サービス名 | sshd・crond | ssh・cron |

## お題 136 Ubuntu Server の構築

対象のパラシ：「お題136\_UbuntuServerの構築\_Ubuntuサーバー」（UBU01）。UBU01 のコンソールに root で入って作業します。GW-RT（ルーター）とスイッチは設定済みです。OPS01 の SSH の鍵は「お題136\_…\_Linuxサーバー」の OPS01 の列です。

### 作業の順番

1. **アドレス（netplan）**（可変\_ネットワーク・可変\_設定ファイルの /etc/netplan/50-cloud-init.yaml）
   - 対象：UBU01
   - `/etc/netplan/50-cloud-init.yaml`：変更（差分）：「削除：」の行を消し「追加：」の行を足す。YAML は半角スペースで字下げ（タブは使えない）
   - 権限：`chmod 600 /etc/netplan/50-cloud-init.yaml`
   - 反映：`netplan apply`（つながらなくなりそうなときは `netplan try`。120 秒以内に Enter を押さないと元に戻る）
   - 確認：`ip -4 addr show eth0`・`ip route` に IP アドレス／マスクとデフォルトゲートウェイ
2. **パッケージ**（共通設定のパッケージ・サービス）
   - 追加するパッケージ：`apt update` → `apt install -y ＜パッケージ＞`
   - 自動起動にするサービス：apache2 は入れると自動で起動・自動起動になる。ufw は手順 6 の `ufw enable` で有効になる
3. **Web サイト**（可変\_設定ファイルの /etc/apache2/sites-available/corp.conf・/var/www/corp/index.html）
   - `/etc/apache2/sites-available/corp.conf`：新規：シートの「内容」をそのまま書く
   - `/var/www/corp/index.html`：新規（最初に `mkdir -p /var/www/corp`）
   - 有効にする：`a2dissite 000-default` → `a2ensite corp`
   - 検査：`apache2ctl configtest`（Syntax OK）→ 反映：`systemctl reload apache2`
   - ポイント：sites-available に書いただけでは効かない。a2ensite が sites-enabled にリンクを作る
4. **ユーザーとグループ・権限**（可変\_ユーザーとグループ・お題集のパラメータシートの権限）
   - グループ：`groupadd ＜グループ＞`
   - ユーザー：`adduser ＜ユーザー＞`（パスワードと氏名を聞かれる）→ 補助グループ：`usermod -aG ＜グループ＞ ＜ユーザー＞`
   - 権限：`chown -R root:webadmin /var/www/corp` → `chmod 2775 /var/www/corp` → `chmod 664 /var/www/corp/index.html`
   - ポイント：`-G` だけだと補助グループが置き換わる。足すときは `-aG`。2775 の 2（setgid）で、新しいファイルもグループ webadmin になる
5. **SSH の鍵と設定**（OPS01 の可変\_Ansible の known\_hosts・UBU01 の可変\_設定ファイルの /etc/ssh/sshd\_config.d/10-hardening.conf）
   - OPS01：`ssh-keygen -t ed25519 -N "" -f /root/.ssh/id_ed25519` → `ssh-copy-id opsuser@＜UBU01 の IP＞` → `ssh opsuser@＜UBU01 の IP＞` でパスワードなしで入れることを確かめる
   - UBU01：`/etc/ssh/sshd_config.d/10-hardening.conf`：新規。検査 `sshd -t`。反映 `systemctl restart ssh`
   - ポイント：鍵で入れることを確かめてからパスワード認証を止める。順番を逆にすると入れなくなる
6. **ufw**（可変\_ufw）
   - 既定のポリシー：`ufw default deny incoming`
   - ルール：上から 1 行ずつ。送信元の付いたものは `ufw allow from ＜送信元＞ to any port 22 proto tcp`、付いていないものは `ufw allow 80/tcp`
   - 状態：`ufw enable`（最後に）
   - 確認：`ufw status numbered`
   - ポイント：SSH の許可を入れてから enable する。逆だと今の SSH が切れる
7. **バックアップと cron**（可変\_設定ファイルの /usr/local/bin/backup-web.sh・/etc/cron.d/backup-web）
   - `/usr/local/bin/backup-web.sh`：新規 → `chmod 755` → 手で 1 回実行して /var/backups に .tar ができることを確かめる
   - `/etc/cron.d/backup-web`：新規。ユーザーの欄（root）がある書き方
   - 確認：時刻のあとに `grep CRON /var/log/syslog`

### 確認

- お題集のお題 136 の確認項目（OPS01・CL01 から Corp Portal、ssh root は Permission denied、ufw status numbered）
- `ls -ld /var/www/corp` が drwxrwsr-x root webadmin

## お題 163 VMware ESXi

対象のパラシ：「お題163\_VMwareESXiの構築\_VMware\_ESXi」（ESXI01）と「…\_Linuxサーバー」（web01・web02 の OS の中身と ADM01）。ESXI01 をクリックして［Host Client を開く］で作業します。管理 IP（可変\_管理ネットワーク）は DCUI で設定済みなので、入れるのはそのほかです。CORE-SW は設定済みです。

### 作業の順番

1. **SSH**（可変\_サービス）
   - ホスト →［Secure Shell (SSH) の有効化］（SSH が有効という警告が出る）
   - 確認：ADM01 から `ssh root@＜vmk0 の IP＞` → `esxcli system version get`
2. **仮想スイッチ**（可変\_仮想スイッチ）
   - vSwitch0：ネットワーク → 仮想スイッチ → vSwitch0 →［設定の編集］→ アップリンクを足し、スタンバイのアップリンクを「スタンバイ」に → 保存
   - vSwitch1（アップリンクなし）：［標準仮想スイッチの追加］→ 名前だけ入れて、アップリンクは「使用しない」
   - 確認：`esxcli network vswitch standard policy failover get -v vSwitch0` の Standby Adapters
3. **ポート グループ**（可変\_ポートグループ。Management Network・VM Network は最初からある）
   - ネットワーク → ポート グループ →［ポート グループの追加］→ 名前・VLAN ID・仮想スイッチ（1 行ずつ）
   - 確認：`esxcli network vswitch standard portgroup list`
   - ポイント：VLAN ID 20・30 はタグを付けて出す。CORE-SW のトランクの許可 VLAN に入っていないと届かない。0 はタグなし（ネイティブ VLAN）
4. **ISO**（可変\_データストア）
   - ストレージ →［データストア ブラウザー］→［ディレクトリの作成］iso → iso を開いて［アップロード］
5. **仮想マシン**（可変\_仮想マシンの web01）
   - 仮想マシン →［仮想マシンの作成/登録］→ 新規仮想マシンの作成 → 名前・ゲスト OS → データストア → CPU・メモリ・ディスク（シン）・ネットワーク アダプタ（ポート グループ）・CD/DVD（ISO、パワーオン時に接続）→ 完了
   - パワーオン → コンソールでインストーラーに答える（ホスト名・IP・ゲートウェイ・DNS・root パスワードは「…\_Linuxサーバー」の web01 の列）
   - 確認：ADM01 から ping・ssh。Host Client に VMware Tools と IP
6. **スナップショット**（可変\_仮想マシンのスナップショット）
   - web01 →［スナップショット］→［スナップショットの取得］→ 名前（メモリは含めない）
   - お題の手順どおりに httpd を入れてから［スナップショットの管理］→［復元］で戻ることを確かめる
7. **複製**（可変\_仮想マシンの web02）
   - web01 をパワーオフ → データストア ブラウザーで web02 フォルダーを作り、web01.vmx と web01.vmdk をコピー → コピーした .vmx を選んで［仮想マシンの登録］（名前 web02）
   - web02 →［設定の編集］でネットワーク アダプタの「接続」を外す → パワーオン →［コピーしました］
   - コンソールで `hostnamectl set-hostname web02`・`nmcli con mod eth0 ipv4.addresses ＜IP＞/24` → `nmcli con up eth0` → 「接続」に戻す
   - ポイント：複製した VM は中身も同じ。同じ IP のまま 2 台をつなぐと、両方が通信できなくなる
8. **自動起動**（可変\_システム・可変\_仮想マシンの自動起動）
   - 管理 → システム（自動起動）→［自動起動を有効にする］→ 仮想マシンごとに［有効にする］（番号の小さい順）
   - 確認：ホストを再起動すると、番号の順に起動する
9. **NIC の冗長とメンテナンス モード**（お題集の要件）
   - CORE-SW で Gi1/0/1 を shutdown しても ping が通る（`esxcfg-vswitch -l` で Uplinks が vmnic1）→ no shutdown
   - VM をすべて止めてから［メンテナンス モード］→ 終わったら［メンテナンス モードの終了］→ VM を起動

### 確認

- お題集のお題 163 の確認項目
- パラシの可変\_ポートグループと `esxcli network vswitch standard portgroup list` が同じ

## お題 164 Proxmox VE

対象のパラシ：「お題164\_ProxmoxVEの構築\_ProxmoxVE」（PVE01）と「…\_Ubuntuサーバー」（VM の中身）。PVE01 をクリックして［Web UI を開く］で作業します。vmbr0 のアドレスは設定済みです。

### 作業の順番

1. **ブリッジ**（可変\_ネットワーク）
   - ノード pve01 → ネットワーク → vmbr0 を選んで［編集］→「VLAN 対応」にチェック → OK
   - 「保留中の変更」と差分を確かめて［設定を適用］
   - 確認：SSH で `cat /etc/network/interfaces` に bridge-vlan-aware yes と bridge-vids
   - ポイント：［設定を適用］を押すまで効かない（/etc/network/interfaces.new に残る）
2. **ISO**（可変\_ストレージ）
   - local (pve01) → ISO イメージ →［アップロード］
3. **ひな形の VM**（可変\_仮想マシンの種類「テンプレート」の行）
   - ［VM を作成］→ 全般（ID・名前）→ OS（ISO）→ システム（QEMU エージェントにチェック）→ ディスク → CPU → メモリ → ネットワーク（ブリッジ・VLAN タグ）→ 確認（作成後に開始）
   - コンソールでインストール（IP・ユーザーは「…\_Ubuntuサーバー」の ubuntu-tpl の列）→ `apt install -y qemu-guest-agent`
   - 停止 → ノードのシェルで `qm set ＜ID＞ --ide0 local-lvm:cloudinit` → `qm set ＜ID＞ --ide2 none,media=cdrom` → `qm template ＜ID＞`
4. **クローンと cloud-init**（可変\_仮想マシンのリンク クローンの行）
   - テンプレートの VM を選んで［クローン］→ VM ID・名前・モード「リンク クローン」
   - Cloud-Init タブ：ユーザー・パスワード・DNS・IP 構成（net0 の IP とゲートウェイ）
   - オプション：「起動時に開始」と順序 → 開始
   - 確認：概要に IP（ゲスト エージェント）。ADM01 から ping・ssh
5. **スナップショット**（可変\_仮想マシンのスナップショット）
   - web01 → スナップショット →［スナップショットを作成］→ 名前（RAM は含めない）→ 変更 → ［ロールバック］で戻ることを確かめる
6. **VLAN の付け替え**（可変\_仮想マシンの web02 のネットワーク・cloud-init）
   - web02 → ハードウェア → ネットワーク デバイス →［編集］で VLAN タグ → Cloud-Init の IP 構成を直す → 再起動

### 確認

- お題集のお題 164 の確認項目
- ノードを再起動すると、「起動時に開始」の VM だけが起動する

## お題 165 Docker

対象のパラシ：「お題165\_Docker\_Ubuntuサーバー」（DK01）。DK01 のコンソールに root で入って作業します。アドレスは設定済みです。

### 作業の順番

1. **Docker を入れる**（共通設定のパッケージ・サービス・可変\_ユーザーとグループ）
   - `apt install -y ＜パッケージ＞`（docker.io と docker-compose-v2）→ `systemctl is-active docker`
   - `usermod -aG docker ＜ユーザー＞` → `su - ＜ユーザー＞` で `docker ps` が使える
2. **静的サイト**（可変\_Docker のコンテナ web・可変\_設定ファイルの /srv/www/index.html）
   - `/srv/www/index.html`：新規（最初に `mkdir -p /srv/www`）
   - `docker run -d --name web --restart ＜再起動ポリシー＞ -p ＜ホスト＞:＜コンテナ＞ -v ＜ホストのパス＞:＜コンテナのパス＞:ro ＜イメージ＞`
   - 確認：`docker ps` の PORTS、CL01 から `curl http://＜DK01＞:8080/`
3. **compose**（可変\_設定ファイルの /opt/blog/compose.yaml・可変\_Docker の blog-\*）
   - `/opt/blog/compose.yaml`：新規。YAML は半角スペースで字下げ
   - 検査：`cd /opt/blog` → `docker compose config`
   - 反映：`docker compose up -d` → `docker compose ps`・`docker logs blog-db-1`
   - ポイント：ネットワーク blog\_backend とボリューム blog\_dbdata は compose が作る（自分で docker network create しない）。DB のパスワードはボリュームが空の最初の起動でだけ使われる
4. **確かめる**（お題集の要件）
   - CL01 から WordPress の初期設定 → `docker compose down` → `up -d` でもサイトが残る
   - `reboot` のあと、再起動ポリシーのあるコンテナだけが戻る

### 確認

- お題集のお題 165 の確認項目
- パラシの可変\_Docker と `docker ps -a`・`docker inspect ＜コンテナ＞` の RestartPolicy・Mounts が同じ

## お題 166 シェルスクリプト

対象のパラシ：「お題166\_シェルスクリプト\_Linuxサーバー」（WEB01）。WEB01（Rocky Linux 9）のコンソールに root で入って作業します。httpd は動いています。

### 作業の順番

1. **スクリプトを書く**（可変\_設定ファイルの /usr/local/bin/\*.sh）
   - 4 本とも `cat > /usr/local/bin/＜名前＞ <<'EOF'` 〜 `EOF` で書く（EOF を ' で囲むと $ がそのまま入る）
   - `chmod 755 /usr/local/bin/*.sh`
   - 検査：`for f in /usr/local/bin/*.sh; do bash -n "$f" && echo "syntax ok: $f"; done`
   - ポイント：1 行目は `#!/bin/bash`。Windows で書いたファイルは改行（CRLF）を直してから置く（`cat -A` で行末が $ だけなら LF）
2. **手で動かす**（お題集の要件）
   - 1 本ずつ実行して `echo $?` で終了コードを見る。おかしいときは `bash -x ＜スクリプト＞` で 1 行ずつ追う
   - add-users.sh は `/root/work/users.csv`（可変\_設定ファイル）を作ってから
3. **ユーザーの確認**（可変\_ユーザーとグループ）
   - add-users.sh で作られたグループとユーザーが、シートの GID・UID・補助グループと同じ（`id ＜ユーザー＞`・`getent group ＜グループ＞`）
4. **cron**（可変\_設定ファイルの /var/spool/cron/root と /root/work/crontab.txt）
   - `/root/work/crontab.txt` に書いて `crontab /root/work/crontab.txt`（`crontab -e` で直接書いてもよい）
   - 確認：`crontab -l`。時刻のあとに `grep CMD /var/log/cron`
   - ポイント：cron の中ではコマンドをフルパスで。% は改行の意味になるので date +%F は `\%F`

### 確認

- お題集のお題 166 の確認項目

## お題 167 Kubernetes（k3s）

対象のパラシ：「お題167\_Kubernetes（k3s）\_Ubuntuサーバー」（K8S-CP・K8S-W1・K8S-W2）。3 台のコンソールで作業します。アドレスは設定済みです。

### 作業の順番

1. **サーバー**（可変\_Kubernetes（k3s）のサーバーの行・K8S-CP の列）
   - K8S-CP：`curl -sfL https://get.k3s.io | sh -` → `systemctl is-active k3s` → `cat /var/lib/rancher/k3s/server/node-token`
2. **エージェント**（可変\_Kubernetes（k3s）のエージェントの行・K8S-W1・W2 の列）
   - `curl -sfL https://get.k3s.io | K3S_URL=https://＜K8S-CP の IP＞:6443 K3S_TOKEN=＜node-token の値＞ sh -`
   - 確認：K8S-CP で `kubectl get nodes -o wide` が 3 台とも Ready
3. **アプリ**（可変\_Kubernetes（k3s）の ConfigMap・Secret・Deployment・Service・可変\_設定ファイルの /root/k8s/\*.yaml）
   - `kubectl create namespace shop`
   - `/root/k8s/shop.yaml`：新規 → 反映 `kubectl apply -f /root/k8s/shop.yaml`（YAML の誤りはここでエラーになる）
   - `/root/k8s/hello.yaml`：同じ
   - 確認：`kubectl -n shop get deploy,svc,pods -o wide`・`kubectl -n shop get endpoints`
   - ポイント：Service の selector と Pod のラベルが合わないと Endpoints が空になる。-n shop を忘れると default を見てしまう
4. **入れ替えと保守**（シートの Deployment の replicas・イメージは仕上がりの値）
   - `kubectl -n shop set image deployment/hello hello=＜イメージ＞` → `rollout status`・`rollout history`
   - `kubectl -n shop scale deployment shop-web --replicas=＜数＞`
   - `kubectl drain ＜ノード＞ --ignore-daemonsets` → `kubectl uncordon ＜ノード＞`

### 確認

- お題集のお題 167 の確認項目
- CL01 から、どのノードの NodePort でも同じページ

## お題 168 Ansible でサーバーを構築する

対象のパラシ：「お題168\_Ansibleでサーバー構築\_Linuxサーバー」（OPS01・WEB01・WEB02）。作業は OPS01 だけです。WEB01・WEB02 の列は Ansible が入れた結果（ansible ユーザーと sudo は設定済み）。

### 作業の順番

1. **Ansible と鍵**（OPS01 の可変\_パッケージ・サービス・可変\_Ansible）
   - `dnf install -y ansible-core` → `ssh-keygen -t ed25519 -N "" -f /root/.ssh/id_ed25519`
   - `ssh-copy-id ansible@＜WEB01＞`・`＜WEB02＞`（known\_hosts に登録するホストの値）
   - `ansible-galaxy collection install ansible.posix`（Ansible コレクションの値）
2. **ファイル**（OPS01 の可変\_設定ファイルの /root/ansible/…）
   - `mkdir -p /root/ansible/group_vars` → `cd /root/ansible` → `ansible-galaxy init roles/web`（骨組み）
   - ansible.cfg・inventory.ini・group\_vars/web.yml・roles/web/defaults・tasks・handlers・templates・site.yml を、シートの「内容」どおりに書く（vars/main.yml・meta/main.yml・README.md は init が作るもの）
   - 検査：`ansible web -m ping` → `ansible-playbook site.yml --syntax-check`
3. **流す**（WEB01・WEB02 の列が仕上がり）
   - `ansible-playbook site.yml` → もう一度流して changed=0（冪等性）
   - group\_vars の http\_port を変えて流すと RUNNING HANDLER \[web : restart httpd\]
   - ポイント：WEB01・WEB02 の可変\_firewalld・可変\_設定ファイル（httpd.conf の Listen・index.html）は手で入れない。Ansible が入れたものと同じになっていることを確かめる

### 確認

- お題集のお題 168 の確認項目
- WEB01・WEB02 で `grep ^Listen /etc/httpd/conf/httpd.conf`・`firewall-cmd --list-ports` がシートと同じ
