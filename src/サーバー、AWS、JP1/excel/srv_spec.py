# サーバー編：構築手順書とパラメータシートの中身
ENV = "サーバー演習ラボ（物理サーバー tky-web01・ESXi ホスト esx01・VM db01、Rocky Linux 9.4、ドメイン lab.local）"
P_COLS = ["ID", "分類", "対象", "設定項目", "設定値", "設定箇所（画面・ファイル）", "設定方法（項目名・コマンド）", "説明・決め方", "手順書"]
P_W = [12, 12, 14, 24, 30, 34, 34, 40, 12]
PW = "Passw0rd#2026"

def pr(i, cat, tgt, key, val, where, how, desc):
    return [i, cat, tgt, key, val, where, how, desc, ""]

def psheet(name, desc, rows):
    return {"name": name, "desc": desc, "cols": P_COLS, "widths": P_W, "value_cols": (5,), "center": (1, 9), "code": (7,), "rows": rows}

HOSTS = {
    "name": "ホスト一覧", "desc": "ラボの機器と IP アドレス。名前は DNS（lab.local）で引けます。",
    "cols": ["ID", "名前（FQDN）", "IP アドレス", "VLAN", "ゲートウェイ", "DNS", "種類", "役割", "手順書"],
    "widths": [12, 24, 16, 8, 14, 22, 16, 36, 12], "value_cols": (2, 3, 5, 6), "center": (1, 4, 9),
    "rows": [
        "今回構築するもの",
        ["PS-HOST-01", "tky-web01.lab.local", "192.168.10.11/24", "10", "192.168.10.1", "192.168.10.53", "物理サーバー", "Web サーバー（Apache）。Rocky Linux 9.4", ""],
        ["PS-HOST-02", "bmc-web01.lab.local", "192.168.99.11/24", "99", "192.168.99.1", "－", "BMC", "tky-web01 の遠隔管理（電源・コンソール・仮想メディア）", ""],
        ["PS-HOST-03", "esx01.lab.local", "192.168.99.21/24", "99", "192.168.99.1", "192.168.10.53、192.168.10.54", "仮想化ホスト", "VMware ESXi 8.0 Update 3", ""],
        ["PS-HOST-04", "esx01（vmk1）", "192.168.97.21/24", "97", "－", "－", "VMkernel", "iSCSI 用", ""],
        ["PS-HOST-05", "db01.lab.local", "192.168.20.31/24", "20", "192.168.20.1", "192.168.10.53", "VM（esx01 上）", "DB サーバー（MariaDB）。Rocky Linux 9.4", ""],
        "既にあるもの",
        ["PS-HOST-06", "dns1.lab.local／dns2.lab.local", "192.168.10.53／.54", "10", "－", "－", "サーバー", "DNS", "－"],
        ["PS-HOST-07", "ntp1.lab.local", "192.168.10.123", "10", "－", "－", "サーバー", "NTP", "－"],
        ["PS-HOST-08", "storage01.lab.local", "192.168.97.10", "97", "－", "－", "ストレージ", "iSCSI ターゲット（2TB の LUN）", "－"],
        ["PS-HOST-09", "client-pc", "192.168.10.100", "10", "192.168.10.1", "192.168.10.53", "PC", "動作確認用のクライアント", "－"],
        ["PS-HOST-10", "gw-vlan10／20／97／99", "192.168.10.1／20.1／97.1／99.1", "各", "－", "－", "L3 スイッチ", "各 VLAN のゲートウェイ", "－"],
    ],
}

VLANS = {
    "name": "VLAN・配線", "desc": "VLAN の一覧と、サーバー・ESXi ホストの物理配線。冗長にするため、電源は別系統、NIC は別スイッチにつなぎます。",
    "cols": ["ID", "機器", "ポート（機器側）", "つなぐ先", "VLAN", "用途", "冗長化の考え方", "手順書"],
    "widths": [12, 14, 26, 22, 14, 26, 40, 12], "value_cols": (4, 5), "center": (1, 5, 8),
    "rows": [
        "VLAN",
        ["PS-VL-01", "－", "VLAN 10", "192.168.10.0/24", "10", "業務（Web・共通サービス）", "", "－"],
        ["PS-VL-02", "－", "VLAN 20", "192.168.20.0/24", "20", "DB", "", "－"],
        ["PS-VL-03", "－", "VLAN 97", "192.168.97.0/24", "97", "iSCSI ストレージ", "業務の通信と分ける", "－"],
        ["PS-VL-04", "－", "VLAN 99", "192.168.99.0/24", "99", "管理（BMC・ESXi）", "業務の通信と分ける", "－"],
        "tky-web01（物理サーバー）",
        ["PS-CB-01", "tky-web01", "ラックの位置", "空いている U（例：U20）", "－", "搭載", "スライドレールで固定する", ""],
        ["PS-CB-02", "tky-web01", "PSU1（電源ユニット 1）", "PDU-A", "－", "電源", "PSU1 と PSU2 は別の PDU（A 系統・B 系統）", ""],
        ["PS-CB-03", "tky-web01", "PSU2（電源ユニット 2）", "PDU-B", "－", "電源", "片方の系統が止まっても動き続ける", ""],
        ["PS-CB-04", "tky-web01", "NIC1 = ens1f0（25GbE）", "SW1 Gi1/0/11", "10", "業務", "NIC1 と NIC2 は別のスイッチ", ""],
        ["PS-CB-05", "tky-web01", "NIC2 = ens1f1（25GbE）", "SW2 Gi1/0/11", "10", "業務（bond0 の待機側）", "スイッチ 1 台の故障で切れない", ""],
        ["PS-CB-06", "tky-web01", "BMC 専用ポート（1GbE）", "管理SW Gi1/0/5", "99", "遠隔管理", "業務スイッチにはつながない", ""],
        "esx01（ESXi ホスト）",
        ["PS-CB-07", "esx01", "vmnic0", "管理SW Gi1/0/1", "99", "管理ネットワーク", "vmnic0・vmnic1 の 2 本で管理", ""],
        ["PS-CB-08", "esx01", "vmnic1", "管理SW Gi1/0/2", "99", "管理ネットワーク", "", ""],
        ["PS-CB-09", "esx01", "vmnic2", "SW1 Gi1/0/21（トランク）", "10・20・97", "VM・iSCSI（vSwitch1）", "vmnic2・vmnic3 で別のスイッチ", ""],
        ["PS-CB-10", "esx01", "vmnic3", "SW2 Gi1/0/21（トランク）", "10・20・97", "VM・iSCSI（vSwitch1）", "", ""],
    ],
}

PHYS = psheet("物理（BMC・BIOS・RAID）", "tky-web01 の BMC・BIOS（UEFI）・RAID の設定値。", [
    "BMC",
    pr("PS-BMC-01", "BMC", "tky-web01", "root のパスワード", f"{PW}（初期値 calvin から変更）", "BMC Web コンソール →「初期設定」", "root の新しいパスワード（8 文字以上）／もう一度", "初期パスワードは機種ごとに公開されているので必ず変える"),
    pr("PS-BMC-02", "BMC", "tky-web01", "IP アドレス ／ マスク", "192.168.99.11 ／ 255.255.255.0", "同上「ネットワーク設定（IPv4・固定）」", "IP アドレス／サブネットマスク", "管理セグメント（VLAN 99）"),
    pr("PS-BMC-03", "BMC", "tky-web01", "ゲートウェイ", "192.168.99.1", "同上", "ゲートウェイ", ""),
    pr("PS-BMC-04", "BMC", "tky-web01", "NTP サーバー", "192.168.10.123", "同上", "NTP サーバー", "ハードウェアのログの時刻をそろえる"),
    "BIOS（System Setup）",
    pr("PS-BIOS-01", "BIOS", "tky-web01", "起動モード", "UEFI", "System Setup ─ システム BIOS 設定", "起動モード", ""),
    pr("PS-BIOS-02", "BIOS", "tky-web01", "セキュアブート", "有効", "同上", "セキュアブート", "UEFI でのみ有効にできる"),
    pr("PS-BIOS-03", "BIOS", "tky-web01", "起動順序（最初のデバイス）", "仮想メディア（BMC）→ OS 導入後は 内蔵ディスク（RAID）", "同上", "起動順序（最初のデバイス）", "入れたままだと再起動でまたインストーラーが起動する"),
    pr("PS-BIOS-04", "BIOS", "tky-web01", "システムプロファイル（電源）", "パフォーマンス", "同上", "システムプロファイル（電源）", "省電力だと応答が遅くなることがある"),
    pr("PS-BIOS-05", "BIOS", "tky-web01", "AC 電源復旧時の動作", "前回の状態に戻す", "同上", "AC 電源復旧時の動作", "停電から戻ったとき、動いていたサーバーは自動で起動する"),
    pr("PS-BIOS-06", "BIOS", "tky-web01", "仮想化テクノロジー（VT-x）", "有効", "同上", "仮想化テクノロジー（VT-x）", "KVM などを動かすなら必須（任意）"),
    "RAID（PERC H965i）",
    pr("PS-RAID-01", "RAID", "tky-web01", "VD0（OS 用）", "RAID1：ディスク 0・1（480GB SATA SSD）", "PERC H965i ─ 構成ユーティリティ", "選択／RAID レベル／仮想ディスク（VD）を作成", "OS は 2 本のミラーで守る"),
    pr("PS-RAID-02", "RAID", "tky-web01", "VD1（データ用）", "RAID5：ディスク 2・3・4（1.92TB SAS SSD）", "同上", "同上", "容量の効率と冗長性のバランス"),
    pr("PS-RAID-03", "RAID", "tky-web01", "書き込みポリシー", "ライトバック（キャッシュ保護あり）", "同上", "書き込みポリシー", "VD0・VD1 とも"),
    pr("PS-RAID-04", "RAID", "tky-web01", "グローバルホットスペア", "ディスク 5", "同上", "グローバルホットスペア", "故障時に自動で再構築が始まる"),
    pr("PS-RAID-05", "RAID", "tky-web01", "起動デバイス", "VD0", "同上", "起動デバイス", "VD1 を選ばない"),
])

OSI = psheet("OSインストール", "tky-web01 の Rocky Linux 9.4 のインストーラーで入れる値（db01 もほぼ同じ）。", [
    pr("PS-OS-01", "インストーラー", "tky-web01", "インストール媒体", "Rocky-9.4-x86_64-minimal.iso（BMC の仮想メディア）", "BMC 仮想コンソール", "ISO を仮想メディアにマウント／F11：ワンタイムブート", ""),
    pr("PS-OS-02", "インストーラー", "tky-web01・db01", "言語 ／ タイムゾーン", "日本語 ／ Asia/Tokyo", "インストールの概要 →「時刻と日付（タイムゾーン）」", "地域設定", ""),
    pr("PS-OS-03", "インストーラー", "tky-web01・db01", "ソフトウェアの選択", "最小限のインストール", "インストールの概要 →「ソフトウェアの選択」", "ソフトウェア", "GUI なし。必要なものだけ後から dnf で入れる"),
    pr("PS-OS-04", "インストーラー", "tky-web01", "インストール先", "VD0（OS 用）", "インストールの概要 →「ストレージの構成」", "インストール先", "容量の大きい VD1 を選ばない"),
    pr("PS-OS-05", "インストーラー", "tky-web01", "パーティション", "/boot/efi 0.6 ／ /boot 1 ／ / 50 ／ /var 20 ／ /home 10 ／ swap 8（GiB）", "同上「カスタム」", "マウントポイント／サイズ（GiB）／＋ 行を追加", "/var を分けて、ログがあふれても / が埋まらないようにする"),
    pr("PS-OS-06", "インストーラー", "db01", "パーティション", "自動構成（sda）", "同上「自動構成」", "－", ""),
    pr("PS-OS-07", "インストーラー", "tky-web01・db01", "ホスト名", "tky-web01 ／ db01", "インストールの概要 →「ネットワークとホスト名」", "ホスト名", "tky-web01 は L-1 でも設定する"),
    pr("PS-OS-08", "インストーラー", "tky-web01・db01", "root アカウント", "ロックする", "インストールの概要 →「ユーザーの設定」", "root アカウントをロック", "パスワードによる root SSH ログインは許可しない"),
    pr("PS-OS-09", "インストーラー", "tky-web01・db01", "管理者ユーザー", f"admin01（パスワード {PW}・wheel）", "同上", "ユーザー名／パスワード（8 文字以上）／このユーザーを管理者にする（wheel）", "sudo で root の操作をする"),
])

VIRT = psheet("仮想化（ESXi・VM）", "esx01 の管理ネットワーク・仮想スイッチ・iSCSI・データストアと、VM db01 の設定。", [
    "管理ネットワーク（DCUI）",
    pr("PS-ESX-01", "DCUI", "esx01", "Network Adapters", "vmnic0、vmnic1", "DCUI → Configure Management Network", "Network Adapters", "管理スイッチにつながる 2 本"),
    pr("PS-ESX-02", "DCUI", "esx01", "VLAN (optional)", "99", "同上", "VLAN (optional)", "スイッチ側がトランクで VLAN 99 を通している"),
    pr("PS-ESX-03", "DCUI", "esx01", "IPv4 Configuration", "固定：192.168.99.21 ／ 255.255.255.0 ／ GW 192.168.99.1", "同上", "Set static IPv4 address and network configuration", ""),
    pr("PS-ESX-04", "DCUI", "esx01", "DNS Configuration", "192.168.10.53 ／ 192.168.10.54 ／ ホスト名 esx01", "同上", "DNS Configuration", ""),
    pr("PS-ESX-05", "Host Client", "esx01", "NTP", "192.168.10.123（サービスを起動）", "Host Client：管理 → システム → 時刻と日付", "NTP サーバー／NTP サービスを起動", ""),
    "仮想スイッチとポートグループ",
    pr("PS-ESX-06", "ネットワーク", "esx01", "仮想スイッチ", "vSwitch1（アップリンク vmnic2・vmnic3）", "Host Client：ネットワーク →「仮想スイッチ」", "標準仮想スイッチの追加／名前／アップリンク", ""),
    pr("PS-ESX-07", "ネットワーク", "esx01", "ポートグループ（業務）", "VM-VLAN10（VLAN 10・vSwitch1）", "Host Client：ネットワーク →「ポートグループ」", "ポートグループの追加／名前／VLAN ID", ""),
    pr("PS-ESX-08", "ネットワーク", "esx01", "ポートグループ（DB）", "VM-VLAN20（VLAN 20・vSwitch1）", "同上", "同上", "db01 をつなぐ"),
    pr("PS-ESX-09", "ネットワーク", "esx01", "ポートグループ（iSCSI）", "IP-Storage（VLAN 97・vSwitch1）", "同上", "同上", ""),
    pr("PS-ESX-10", "ネットワーク", "esx01", "VMkernel NIC", "vmk1：IP-Storage ／ 192.168.97.21 ／ 255.255.255.0", "Host Client：ネットワーク →「VMkernel NIC」", "VMkernel NIC の追加／IPv4 アドレス／サブネットマスク", ""),
    "iSCSI とデータストア",
    pr("PS-ESX-11", "ストレージ", "esx01", "ソフトウェア iSCSI アダプタ", "有効（vmhba65）", "Host Client：ストレージ →「ストレージアダプタ」", "－", ""),
    pr("PS-ESX-12", "ストレージ", "esx01", "動的ターゲット", "192.168.97.10:3260", "同上「動的ターゲット」", "アドレス／ポート／ターゲットを追加／アダプタの再スキャン", ""),
    pr("PS-ESX-13", "ストレージ", "esx01", "データストア", "DS-GEN01（VMFS6・2TB の LUN naa.600a098038304131）", "Host Client：ストレージ →「データストア」", "新しいデータストア／名前／ファイルシステム", ""),
    "VM db01",
    pr("PS-VM-01", "VM", "db01", "ISO", "[DS-GEN01] iso/Rocky-9.4-x86_64-minimal.iso", "データストア DS-GEN01", "Rocky-9.4-x86_64-minimal.iso をアップロード", ""),
    pr("PS-VM-02", "VM", "db01", "名前 ／ 置き場所 ／ ゲスト OS", "db01 ／ DS-GEN01 ／ Red Hat Enterprise Linux 9 (64 ビット)", "Host Client：仮想マシン →「仮想マシンの作成」", "名前／ストレージ（データストア）／ゲスト OS のバージョン", "Rocky Linux は RHEL 互換"),
    pr("PS-VM-03", "VM", "db01", "CPU ／ メモリ ／ ディスク", "2 vCPU ／ 4 GB ／ 40 GB（シン プロビジョニング）", "同上", "CPU／メモリ（GB）／ハードディスク（GB）／ディスクのプロビジョニング", ""),
    pr("PS-VM-04", "VM", "db01", "SCSI ／ NIC", "VMware 準仮想化 ／ VMXNET 3（VM-VLAN20）", "同上", "SCSI コントローラ／ネットワーク アダプタ／接続先ポートグループ", "性能のよい準仮想化デバイスを使う"),
    pr("PS-VM-05", "VM", "db01", "ファームウェア ／ CD/DVD", "EFI ／ [DS-GEN01] iso/Rocky-9.4-x86_64-minimal.iso", "同上", "ファームウェア（起動オプション）／CD/DVD ドライブ", "インストール後は CD/DVD を外す"),
    pr("PS-VM-06", "VM", "db01", "スナップショット", "before-change（メモリを含めない）", "仮想マシン db01 →「スナップショット」", "スナップショットの作成／仮想マシンのメモリを含める", "作業が終わったら削除する（残すと性能と容量に響く）"),
])

LNX = psheet("Linux設定", "tky-web01・db01 の OS 設定（ネットワーク・時刻・ユーザー・SSH・ファイアウォール・LVM）。", [
    "ネットワーク",
    pr("PS-LX-01", "ネットワーク", "tky-web01", "ホスト名", "tky-web01", "/etc/hostname", "hostnamectl set-hostname tky-web01", ""),
    pr("PS-LX-02", "ネットワーク", "tky-web01", "IP ／ GW ／ DNS（ens1f0）", "192.168.10.11/24 ／ 192.168.10.1 ／ 192.168.10.53", "NetworkManager の接続プロファイル ens1f0", "nmcli con mod ens1f0 ipv4.method manual ipv4.addresses … ipv4.gateway … ipv4.dns …", ""),
    pr("PS-LX-03", "ネットワーク", "tky-web01", "bond0（任意）", "active-backup・miimon=100、メンバー ens1f0・ens1f1", "接続プロファイル bond0・bond0-p1・bond0-p2", "nmcli con add type bond …", "片方の NIC・スイッチが切れても通信を続ける"),
    pr("PS-LX-04", "ネットワーク", "db01", "IP ／ GW ／ DNS（ens192）", "192.168.20.31/24 ／ 192.168.20.1 ／ 192.168.10.53", "接続プロファイル ens192", "nmcli con mod ens192 …", ""),
    "時刻",
    pr("PS-LX-05", "時刻", "tky-web01", "タイムゾーン", "Asia/Tokyo", "－", "timedatectl set-timezone Asia/Tokyo", ""),
    pr("PS-LX-06", "時刻", "tky-web01", "NTP サーバー", "server 192.168.10.123 iburst", "/etc/chrony.conf", "echo 'server 192.168.10.123 iburst' >> /etc/chrony.conf", "届かないインターネットの pool 行はコメントアウトする"),
    "ユーザーと SSH",
    pr("PS-LX-07", "ユーザー", "tky-web01", "運用ユーザー", f"ops01（パスワード {PW}・wheel）", "/etc/passwd・/etc/group", "useradd ops01 → passwd ops01 → usermod -aG wheel ops01", "sudo でだれが何をしたか /var/log/secure に残る"),
    pr("PS-LX-08", "SSH", "tky-web01", "PermitRootLogin", "no", "/etc/ssh/sshd_config（ドロップイン 01-permitrootlogin.conf は削除）", "sed -i … ／ sshd -t ／ systemctl restart sshd", "/etc/ssh/sshd_config.d/ のファイルが先に読まれ、最初の値が勝つ"),
    "ファイアウォール",
    pr("PS-LX-09", "firewalld", "tky-web01", "許可するサービス", "ssh・http・https（cockpit は外す）", "firewalld（public ゾーン）", "firewall-cmd --permanent --add-service=… → --reload", "ssh を消して自分を締め出さない"),
    pr("PS-LX-10", "firewalld", "db01", "MySQL の許可", "rule family=\"ipv4\" source address=\"192.168.10.0/24\" service name=\"mysql\" accept", "firewalld（public ゾーン）", "firewall-cmd --permanent --add-rich-rule='…' → --reload", "Web 層（VLAN 10）からだけ 3306 を受け付ける"),
    "ディスク（LVM）",
    pr("PS-LX-11", "LVM", "tky-web01", "PV ／ VG ／ LV", "/dev/sdb ／ datavg ／ datalv（100%FREE）", "－", "pvcreate → vgcreate → lvcreate", ""),
    pr("PS-LX-12", "LVM", "tky-web01", "ファイルシステム ／ マウント先", "XFS ／ /data", "/etc/fstab", "/dev/mapper/datavg-datalv /data xfs defaults 0 0", "fstab を間違えると起動しなくなる（T-3）。mount -a で必ず確かめる"),
])

APP = psheet("アプリ（Web・DB）", "Apache と MariaDB、Web から DB への接続。", [
    pr("PS-AP-01", "Web", "tky-web01", "パッケージ ／ サービス", "httpd（起動・自動起動）", "－", "dnf install -y httpd ／ systemctl enable --now httpd", ""),
    pr("PS-AP-02", "Web", "tky-web01", "トップページ", "<h1>tky-web01</h1>", "/var/www/html/index.html", "echo '<h1>tky-web01</h1>' > /var/www/html/index.html", "SELinux のラベルは httpd_sys_content_t（mv で持ってくると変わる → restorecon）"),
    pr("PS-AP-03", "DB", "db01", "パッケージ ／ サービス", "mariadb-server（起動・自動起動）", "－", "dnf install -y mariadb-server ／ systemctl enable --now mariadb", ""),
    pr("PS-AP-04", "DB", "db01", "DB の root パスワード", "DbRoot#2026", "mysql_secure_installation", "－", "匿名ユーザー・test DB は削除、リモートの root ログインは禁止"),
    pr("PS-AP-05", "DB", "db01", "データベース", "shop", "MariaDB", "CREATE DATABASE shop;", ""),
    pr("PS-AP-06", "DB", "db01", "アプリ用ユーザー", "'app'@'192.168.10.%'（パスワード AppPass#2026・shop.* の全権限）", "MariaDB", "CREATE USER … ／ GRANT ALL PRIVILEGES ON shop.* …", "接続元を Web 層に限る"),
    pr("PS-AP-07", "DB", "db01", "テーブル ／ データ", "items（id・name・price）／ keyboard 4800・mouse 2200", "shop", "CREATE TABLE … ／ INSERT …", ""),
    pr("PS-AP-08", "Web→DB", "tky-web01", "クライアント", "mariadb", "－", "dnf install -y mariadb", ""),
    pr("PS-AP-09", "Web→DB", "tky-web01", "SELinux", "httpd_can_network_connect_db = on（永続）", "SELinux のブール値", "setsebool -P httpd_can_network_connect_db on", "Apache（PHP など）から DB へつなぐのを許可する"),
])

PARAM_SPEC = {
    "title": "サーバー編 パラメータシート", "subtitle": "サーバー演習ラボの設定値の一覧。構築手順書の「パラメータ参照」列の ID と対応しています。", "env": ENV,
    "howto": "1. 「ホスト一覧」「VLAN・配線」で全体を確認する。\n2. 環境に合わせて黄色の列を書き換える（演習環境ではそのまま）。\n3. 構築手順書の「パラメータ参照」列の ID で、この表の値を引く。",
    "related": "サーバー編_構築手順書.xlsx／サーバー①〜⑥の解説資料／サーバー演習サンドボックス", "idex": "PS-LX-02",
    "sheets": [HOSTS, VLANS, PHYS, OSI, VIRT, LNX, APP],
}

# ================= 構築手順書 =================
def S(item, host, kind, op, where="", key="", val="", ref="", check="", expect="", note="", user="root", run=None, inp=None, valcode=False):
    d = dict(item=item, host=host, kind=kind, op=op, where=where, key=key, val=val, ref=ref, check=check, expect=expect, note=note, user=user, valcode=valcode)
    if run is not None: d["run"] = run
    if inp is not None: d["inp"] = inp
    return d

WEB, DB = "tky-web01", "db01"

P = {
    "id": "P", "sheet": "01_P_物理", "name": "物理サーバーの準備（搭載・配線・BMC・BIOS・RAID・OS インストール）",
    "summary": "tky-web01 をラックに載せて冗長に配線し、BMC で遠隔管理できるようにします。BIOS と RAID を設定してから、BMC の仮想メディアで Rocky Linux 9 を入れます。",
    "missions": "P-1〜P-5", "hosts": "tky-web01（現地・BMC）", "pre": "ラックの空き・PDU・スイッチのポート（VLAN 設定済み）が用意されている。",
    "after": "tky-web01 が内蔵ディスク（VD0）から Rocky Linux で起動し、BMC に管理 PC から届く。", "rollback": "RAID の作り直しはデータが消えるので、OS を入れる前に確定させる。",
    "steps": [
        "搭載と配線（現地）",
        S("ラックに搭載", WEB, "物理", "空いている U を選び、スライドレールで固定して前面のネジを締める", key="ラックの位置", val="U20（例）", ref="PS-CB-01", check="ラック（前面）の図", expect="tky-web01 が選んだ U に入っている", user="－"),
        S("電源ケーブルをつなぐ", WEB, "物理", "PSU1・PSU2 を別々の PDU につなぐ", key="PSU1\nPSU2", val="PDU-A\nPDU-B", ref="PS-CB-02〜03", check="配線（背面）の図", expect="2 本が別の系統", note="同じ PDU だと、その系統の停電で両方止まる", user="－"),
        S("LAN ケーブルをつなぐ", WEB, "物理", "業務 NIC を 2 台の業務スイッチに、BMC を管理スイッチにつなぐ", key="NIC1（ens1f0）\nNIC2（ens1f1）\nBMC 専用ポート", val="SW1 Gi1/0/11\nSW2 Gi1/0/11\n管理SW Gi1/0/5", ref="PS-CB-04〜06\nPS-VL-01\nPS-VL-04", check="配線の図のリンク表示", expect="3 本とも「リンクアップ」", user="－"),
        S("電源を入れて POST を確認", WEB, "物理", "「電源ボタンを押す」", check="表示", expect="「POST が完了しました」。電源冗長性の警告が出ていない", user="－"),
        "BMC（管理 PC のブラウザ）",
        S("初期パスワードを変更", "BMC 画面", "画面", "BMC Web コンソール →「初期設定（前面の管理 LCD／ローカルコンソールから）」→ 入力 →「パスワードを変更」", key="root の新しいパスワード\nもう一度", val=f"{PW}\n{PW}", ref="PS-BMC-01", check="表示", expect="「パスワードを変更しました」", note="初期パスワード calvin のまま運用しない"),
        S("BMC の管理 IP を設定", "BMC 画面", "画面", "同じ画面の「ネットワーク設定（IPv4・固定）」→ 入力 →「適用」", key="IP アドレス\nサブネットマスク\nゲートウェイ\nNTP サーバー", val="192.168.99.11\n255.255.255.0\n192.168.99.1\n192.168.10.123", ref="PS-BMC-02〜04\nPS-HOST-02", check="表示", expect="「適用しました。管理 PC から BMC に届きます。」", note="届かないなら BMC のケーブルが管理SW か確認"),
        "BIOS（BMC の仮想コンソールで F2）",
        S("BIOS の項目を設定", WEB, "画面", "POST 中に F2 →「System Setup ─ システム BIOS 設定」で各項目を選ぶ", where="システム BIOS 設定", key="起動モード\nセキュアブート\n起動順序（最初のデバイス）\nシステムプロファイル（電源）\nAC 電源復旧時の動作\n仮想化テクノロジー（VT-x）", val="UEFI\n有効\n仮想メディア（BMC）\nパフォーマンス\n前回の状態に戻す\n有効", ref="PS-BIOS-01〜06", check="画面の下", expect="「未保存の変更があります」", user="－"),
        S("保存して再起動", WEB, "画面", "「F10：保存して再起動」", check="表示", expect="「保存して再起動しました」", user="－"),
        "RAID（PERC H965i の構成ユーティリティ）",
        S("OS 用の VD0 を作る", WEB, "画面", "ディスク 0・1 の「選択」にチェック → RAID レベル・書き込みポリシーを選ぶ →「仮想ディスク（VD）を作成」", key="ディスク\nRAID レベル\n書き込みポリシー", val="0・1\nRAID1\nライトバック（キャッシュ保護あり）", ref="PS-RAID-01\nPS-RAID-03", check="仮想ディスクの一覧", expect="VD0・RAID1・約 447GiB", user="－"),
        S("データ用の VD1 を作る", WEB, "画面", "ディスク 2・3・4 を選んで同様に作成", key="ディスク\nRAID レベル\n書き込みポリシー", val="2・3・4\nRAID5\nライトバック（キャッシュ保護あり）", ref="PS-RAID-02〜03", check="仮想ディスクの一覧", expect="VD1・RAID5・約 3.5TiB", user="－"),
        S("ホットスペアと起動デバイス", WEB, "画面", "「グローバルホットスペア」と「起動デバイス」を選ぶ", key="グローバルホットスペア\n起動デバイス", val="ディスク 5\nVD0", ref="PS-RAID-04〜05", check="表示", expect="ディスク 5 が「ホットスペア」、VD0 に ★起動", user="－"),
        S("（任意）故障と再構築を試す", WEB, "確認", "「★ ディスク 1 を故障させる」→ 状態を見る →「故障ディスクを交換する」", check="ディスクと VD の状態", expect="ホットスペアで自動的に再構築され、冗長性が戻る", user="－"),
        "OS のインストール（BMC 仮想コンソール）",
        S("ISO をマウントして起動", "BMC 画面", "画面", "BMC 仮想コンソール →「ISO を仮想メディアにマウント」→「サーバーを再起動」（または F11：ワンタイムブート）", key="仮想メディア", val="Rocky-9.4-x86_64-minimal.iso", ref="PS-OS-01", check="画面", expect="インストーラー（インストールの概要）が開く"),
        S("地域とソフトウェア", WEB, "画面", "「インストールの概要」で各項目を設定", key="言語\nタイムゾーン\nソフトウェアの選択", val="日本語\nAsia/Tokyo\n最小限のインストール", ref="PS-OS-02〜03", check="概要の表示", expect="左の値", user="－"),
        S("インストール先とパーティション", WEB, "画面", "「ストレージの構成」→ インストール先 VD0 →「カスタム」→ マウントポイントを「＋ 行を追加」で入力", key="インストール先\n/boot/efi\n/boot\n/\n/var\n/home\nswap", val="VD0\n0.6\n1\n50\n20\n10\n8（GiB）", ref="PS-OS-04〜05", check="一覧", expect="/var が別パーティション", note="容量の大きい VD1（データ用）を選ばない", user="－"),
        S("ホスト名とユーザー", WEB, "画面", "「ネットワークとホスト名」「ユーザーの設定」を設定 →「インストールの開始」", key="ホスト名\nroot アカウントをロック\n管理者ユーザー\nパスワード\nこのユーザーを管理者にする（wheel）", val=f"tky-web01\nチェックする\nadmin01\n{PW}\nチェックする", ref="PS-OS-07〜09", check="画面", expect="「インストールが完了しました」", user="－"),
        S("ISO を外して内蔵ディスクから起動", "BMC 画面", "画面", "「ISO をアンマウント」→ BIOS の起動順序を「内蔵ディスク（RAID）」に戻す →「サーバーを再起動」", ref="PS-BIOS-03", check="コンソール", expect="「内蔵ディスク（VD0）から Rocky Linux が起動しました」→ ログイン画面", note="ISO・起動順序がそのままだと、またインストーラーが起動する"),
    ],
}

V = {
    "id": "V", "sheet": "02_V_仮想化", "name": "仮想化（ESXi の設定・iSCSI・VM 作成・スナップショット）",
    "summary": "ESXi ホスト esx01 の管理ネットワークを DCUI で設定し、Host Client で仮想スイッチ・iSCSI・データストアを作ります。DB 用の VM db01 を作って OS を入れ、スナップショットの使い方を確かめます。",
    "missions": "V-1〜V-6", "hosts": "esx01（DCUI・Host Client）・db01", "pre": "esx01 に ESXi 8.0 U3 が入り、配線（PS-CB-07〜10）が済んでいる。",
    "after": "db01 が DS-GEN01 上で Rocky Linux 9 として動き、VM-VLAN20 につながっている。", "rollback": "VM は削除、データストアはアンマウント → 削除。",
    "steps": [
        "管理ネットワーク（DCUI：サーバーのコンソールで F2）",
        S("管理用 NIC を選ぶ", "esx01\n（DCUI）", "画面", "Configure Management Network →「Network Adapters」で 2 本にチェック", key="Network Adapters", val="vmnic0\nvmnic1", ref="PS-ESX-01\nPS-CB-07〜08", check="表示", expect="2 本が選ばれている"),
        S("VLAN・IP・DNS を設定", "esx01\n（DCUI）", "画面", "VLAN (optional)・IPv4 Configuration・DNS Configuration を入力 →「Apply changes and restart management network」", key="VLAN\nIPv4\nサブネットマスク\nゲートウェイ\nDNS\nホスト名", val="99\n192.168.99.21（Set static …）\n255.255.255.0\n192.168.99.1\n192.168.10.53、192.168.10.54\nesx01", ref="PS-ESX-02〜04\nPS-HOST-03", check="表示", expect="管理ネットワークが再起動する"),
        S("管理ネットワークをテスト", "esx01\n（DCUI）", "確認", "「Test Management Network」", check="結果の一覧", expect="ゲートウェイ・DNS・名前解決がすべて OK", note="NG ならメッセージの理由（VLAN・NIC の先のスイッチポート）を読む"),
        S("NTP を設定", "esx01\n（Host Client）", "画面", "ブラウザで https://192.168.99.21/ → 管理 → システム → 時刻と日付 → NTP サーバーを入力 →「NTP サービスを起動」", key="NTP サーバー", val="192.168.10.123", ref="PS-ESX-05", check="表示", expect="ntpd：実行中"),
        "仮想スイッチとポートグループ（Host Client：ネットワーク）",
        S("vSwitch1 を作る", "esx01\n（Host Client）", "画面", "「仮想スイッチ」→「標準仮想スイッチの追加」→ 入力 →「追加」", key="名前\nアップリンク", val="vSwitch1\nvmnic2、vmnic3", ref="PS-ESX-06\nPS-CB-09〜10", check="一覧", expect="vSwitch1（vmnic2・vmnic3）"),
        S("業務・DB のポートグループを作る", "esx01\n（Host Client）", "画面", "「ポートグループ」→「ポートグループの追加」を 2 回", key="名前／VLAN ID／仮想スイッチ", val="VM-VLAN10／10／vSwitch1\nVM-VLAN20／20／vSwitch1", ref="PS-ESX-07〜08\nPS-VL-01〜02", check="一覧", expect="2 つのポートグループ"),
        "iSCSI ストレージ（Host Client：ネットワーク・ストレージ）",
        S("iSCSI 用のポートグループを作る", "esx01\n（Host Client）", "画面", "「ポートグループの追加」", key="名前／VLAN ID／仮想スイッチ", val="IP-Storage／97／vSwitch1", ref="PS-ESX-09\nPS-VL-03", check="一覧", expect="IP-Storage"),
        S("VMkernel NIC を作る", "esx01\n（Host Client）", "画面", "「VMkernel NIC」→「VMkernel NIC の追加」→ 入力 →「作成」", key="ポートグループ\nIPv4 アドレス\nサブネットマスク", val="IP-Storage\n192.168.97.21\n255.255.255.0", ref="PS-ESX-10\nPS-HOST-04", check="表示", expect="「vmk1 を作成しました。」"),
        S("ソフトウェア iSCSI を有効にする", "esx01\n（Host Client）", "画面", "ストレージ →「ストレージアダプタ」→ ソフトウェア iSCSI を有効にする", ref="PS-ESX-11", check="表示", expect="「ソフトウェア iSCSI アダプタ vmhba65 を有効にしました。」"),
        S("ターゲットを追加して再スキャン", "esx01\n（Host Client）", "画面", "「動的ターゲット」→ 入力 →「ターゲットを追加」→「アダプタの再スキャン」", key="アドレス\nポート", val="192.168.97.10\n3260", ref="PS-ESX-12\nPS-HOST-08", check="「デバイス」", expect="2TB の LUN（naa.600a098038304131）が見える", note="見えないときは vmk1 の IP と VLAN 97 を確認"),
        S("データストアを作る", "esx01\n（Host Client）", "画面", "「データストア」→「新しいデータストア」→ 入力 →「作成」", key="名前\nデバイス\nファイルシステム", val="DS-GEN01\nnaa.600a098038304131\nVMFS6", ref="PS-ESX-13", check="データストアの一覧", expect="DS-GEN01（約 2TB 空き）"),
        "VM db01 の作成とゲスト OS",
        S("ISO をアップロード", "esx01\n（Host Client）", "画面", "データストア DS-GEN01 →「Rocky-9.4-x86_64-minimal.iso をアップロード」", key="置き場所", val="[DS-GEN01] iso/Rocky-9.4-x86_64-minimal.iso", ref="PS-VM-01", check="データストアの中", expect="ISO がある"),
        S("仮想マシンを作る", "esx01\n（Host Client）", "画面", "仮想マシン →「仮想マシンの作成」→ 入力 →「完了（仮想マシンを作成）」", key="名前\nストレージ\nゲスト OS のバージョン\nCPU／メモリ／ディスク\nディスクのプロビジョニング\nSCSI コントローラ\nネットワーク アダプタ／接続先\nファームウェア\nCD/DVD ドライブ", val="db01\nDS-GEN01\nRed Hat Enterprise Linux 9 (64 ビット)\n2／4 GB／40 GB\nシン プロビジョニング\nVMware 準仮想化\nVMXNET 3／VM-VLAN20\nEFI\n[DS-GEN01] iso/Rocky-9.4-x86_64-minimal.iso", ref="PS-VM-02〜05", check="仮想マシンの一覧", expect="db01（電源オフ）"),
        S("電源を入れて OS を入れる", "db01\n（コンソール）", "画面", "「パワーオン」→ コンソールでインストーラーを操作 →「インストールの開始」", key="ホスト名\nタイムゾーン\nソフトウェア\nインストール先\n管理者ユーザー", val=f"db01\nAsia/Tokyo\n最小限のインストール\nsda（自動構成）\nadmin01（{PW}・wheel）", ref="PS-OS-02〜03\nPS-OS-06〜09", check="コンソール", expect="「インストール完了。再起動してください。」"),
        S("CD/DVD を外して再起動", "db01\n（コンソール）", "画面", "CD/DVD の接続を外す →「再起動」", check="コンソール", expect="ログイン画面（またインストーラーが出たら CD/DVD を外し忘れ）"),
        "スナップショット",
        S("スナップショットを取る", "esx01\n（Host Client）", "画面", "db01 →「スナップショット」→「スナップショットの作成」", key="名前\n仮想マシンのメモリを含める", val="before-change\nチェックしない", ref="PS-VM-06", check="一覧", expect="before-change"),
        S("変更してから戻す", "db01", "コマンド", "touch /root/test.txt\nls /root\n（Host Client で before-change に「戻す」→ パワーオン）\nls /root", check="ls の表示", expect="戻したあとは test.txt がない", note="メモリを含めないスナップショットに戻すと、VM は電源オフになる"),
        S("スナップショットを削除", "esx01\n（Host Client）", "画面", "before-change の「削除」", check="表示", expect="「スナップショットを削除しました（差分をベースディスクに統合）」", note="残したままにすると、差分ファイルが増えて性能と容量に響く"),
    ],
}

L = {
    "id": "L", "sheet": "03_L_Linux", "name": "Linux の設定（ネットワーク・時刻・ユーザー・SSH・FW・LVM・Web・DB）",
    "summary": "tky-web01 と db01 に、ホスト名・固定 IP・時刻同期・運用ユーザー・SSH の制限・ファイアウォール・データ用ディスクを設定します。Apache と MariaDB を入れて 3 層構成にし、最後に再起動して設定が残るかを確かめます。",
    "missions": "L-1〜L-10", "hosts": "tky-web01・db01", "pre": "01_P と 02_V が完了し、admin01 でログインできる。", "dep": "P・V",
    "after": "クライアント PC から tky-web01 の Web が見え、tky-web01 から db01 の shop に接続できる。再起動後も同じ。", "rollback": "各設定ファイルの元の内容を cp でとっておき、戻すときは書き戻して再起動・再読み込みする。",
    "steps": [
        "ホスト名と固定 IP（tky-web01）",
        S("root になる", WEB, "コマンド", "sudo -i", check="プロンプト", expect="[root@… ~]#", user="admin01", run=["web"]),
        S("ホスト名を設定", WEB, "コマンド", "hostnamectl set-hostname tky-web01\ncat /etc/hostname", where="/etc/hostname", key="ホスト名", val="tky-web01", ref="PS-LX-01", check="cat の表示", expect="tky-web01", run=["web"]),
        S("接続プロファイルを確認", WEB, "確認", "nmcli con show", check="一覧", expect="ens1f0・ens1f1 のプロファイルがある", run=["web"]),
        S("固定 IP を設定", WEB, "コマンド", "nmcli con mod ens1f0 ipv4.method manual ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53", where="接続プロファイル ens1f0", key="ipv4.method\nipv4.addresses\nipv4.gateway\nipv4.dns", val="manual\n192.168.10.11/24\n192.168.10.1\n192.168.10.53", ref="PS-LX-02\nPS-HOST-01\nPS-HOST-06", check="nmcli con show ens1f0 | grep ipv4", expect="左の値", note="mod だけでは反映されない（次の手順で up）", run=["web"]),
        S("プロファイルを有効にする", WEB, "コマンド", "nmcli con up ens1f0\nip -br a\nip r", check="ip -br a・ip r", expect="ens1f0 に 192.168.10.11/24、default via 192.168.10.1", note="SSH で作業しているとつながり直しになる。BMC のコンソールで行うと安全", run=["web"]),
        S("ゲートウェイへの疎通", WEB, "確認", "ping -c 3 192.168.10.1", ref="PS-HOST-10", check="結果", expect="3 packets transmitted, 3 received", run=["web"]),
        S("（任意）bond0 で NIC を冗長化", WEB, "コマンド", 'nmcli con add type bond con-name bond0 ifname bond0 bond.options "mode=active-backup,miimon=100" ipv4.method manual ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53\nnmcli con add type ethernet con-name bond0-p1 ifname ens1f0 master bond0\nnmcli con add type ethernet con-name bond0-p2 ifname ens1f1 master bond0\nnmcli con up bond0\ncat /proc/net/bonding/bond0', key="モード\nメンバー", val="active-backup（miimon=100）\nens1f0・ens1f1", ref="PS-LX-03", check="cat /proc/net/bonding/bond0", expect="Bonding Mode: fault-tolerance (active-backup)、2 本とも MII Status: up", note="IP は bond0 に移る。本番ではコンソールから作業し、終わったら古い ens1f0 のプロファイルを消す"),
        "時刻（tky-web01）",
        S("タイムゾーンを設定", WEB, "コマンド", "timedatectl set-timezone Asia/Tokyo\ntimedatectl", key="Time zone", val="Asia/Tokyo", ref="PS-LX-05", check="timedatectl", expect="Time zone: Asia/Tokyo (JST, +0900)", run=["web"]),
        S("NTP サーバーを書く", WEB, "編集", "sed -i 's/^pool /#pool /' /etc/chrony.conf\necho 'server 192.168.10.123 iburst' >> /etc/chrony.conf\ngrep -E '^(server|pool|#pool)' /etc/chrony.conf", where="/etc/chrony.conf", key="追記する行\nコメントにする行", val="server 192.168.10.123 iburst\npool 2.rocky.pool.ntp.org iburst", valcode=True, ref="PS-LX-06\nPS-HOST-07", check="grep の表示", expect="#pool … と server 192.168.10.123 iburst", note="vi で書いてもよい", run=["web"]),
        S("chronyd を再起動して同期を確認", WEB, "コマンド", "systemctl restart chronyd\nchronyc sources", check="chronyc sources", expect="192.168.10.123 の行頭が ^*", run=["web"]),
        "運用ユーザー（tky-web01）",
        S("ユーザーを作る", WEB, "コマンド", "useradd ops01\npasswd ops01", key="ユーザー名\nパスワード", val=f"ops01\n{PW}（2 回入力）", ref="PS-LX-07", check="id ops01", expect="uid=…(ops01)", run=["web"], inp=[PW, PW]),
        S("wheel に入れる", WEB, "コマンド", "usermod -aG wheel ops01\nid ops01", key="グループ", val="wheel", ref="PS-LX-07", check="id ops01", expect="groups=…,10(wheel)", run=["web"]),
        S("sudo できるか確認", WEB, "確認", "su - ops01\nsudo whoami\nexit", check="sudo whoami の表示", expect="root（ops01 のパスワードを聞かれる）", note="ログは sudo tail /var/log/secure で見られる", user="root → ops01"),
        "SSH の root ログイン禁止（tky-web01）",
        S("いまの設定を調べる", WEB, "確認", "ls /etc/ssh/sshd_config.d/\ngrep -i permitrootlogin /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf", check="grep の表示", expect="01-permitrootlogin.conf に PermitRootLogin yes がある（インストーラーが作ったもの）", note="sshd_config.d/ のファイルが先に読まれ、最初に出てきた値が使われる", run=["web"]),
        S("設定を直す", WEB, "編集", "rm -f /etc/ssh/sshd_config.d/01-permitrootlogin.conf\nsed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config", where="/etc/ssh/sshd_config\n/etc/ssh/sshd_config.d/01-permitrootlogin.conf", key="PermitRootLogin", val="no（ドロップインは削除）", ref="PS-LX-08", check="grep -i permitrootlogin /etc/ssh/sshd_config", expect="PermitRootLogin no", note="vi で直してもよい", run=["web"]),
        S("文法チェックと有効な値の確認", WEB, "確認", "sshd -t\nsshd -T | grep -i permitrootlogin", check="表示", expect="sshd -t は何も出ない（OK）、permitrootlogin no", note="sshd -t でエラーが出たまま再起動すると、SSH で入れなくなる", run=["web"]),
        S("sshd を再起動して確認", WEB, "コマンド", "systemctl restart sshd\nssh root@localhost", check="ssh の結果", expect="Permission denied（root で入れない）", note="作業中の SSH セッションは閉じずに、別の画面で admin01 で入れることも確認する", run=["web"]),
        "ファイアウォール（tky-web01）",
        S("いまの設定を確認", WEB, "確認", "firewall-cmd --list-all", check="services の行", expect="cockpit dhcpv6-client ssh", run=["web"]),
        S("http・https を開け、cockpit を閉じる", WEB, "コマンド", "firewall-cmd --permanent --add-service=http --add-service=https\nfirewall-cmd --permanent --remove-service=cockpit\nfirewall-cmd --reload\nfirewall-cmd --list-services", where="firewalld（public ゾーン）", key="追加\n削除", val="http、https\ncockpit", ref="PS-LX-09", check="--list-services", expect="dhcpv6-client http https ssh", note="ssh は消さない。--permanent のあと --reload を忘れない", run=["web"]),
        "データ用ディスク（tky-web01）",
        S("ディスクを確認", WEB, "確認", "lsblk", check="一覧", expect="何も使っていない sdb がある", run=["web"]),
        S("PV・VG・LV を作る", WEB, "コマンド", "pvcreate /dev/sdb\nvgcreate datavg /dev/sdb\nlvcreate -n datalv -l 100%FREE datavg", key="PV\nVG\nLV", val="/dev/sdb\ndatavg\ndatalv（100%FREE）", ref="PS-LX-11", check="lvs", expect="datavg の中に datalv", run=["web"]),
        S("フォーマットしてマウント先を作る", WEB, "コマンド", "mkfs.xfs /dev/datavg/datalv\nmkdir /data", key="ファイルシステム", val="XFS", ref="PS-LX-12", check="blkid /dev/datavg/datalv", expect="TYPE=\"xfs\"", run=["web"]),
        S("fstab に書いてマウント", WEB, "編集", "echo '/dev/mapper/datavg-datalv /data xfs defaults 0 0' >> /etc/fstab\nsystemctl daemon-reload\nmount -a\ndf -h /data", where="/etc/fstab", key="追記する行", val="/dev/mapper/datavg-datalv /data xfs defaults 0 0", valcode=True, ref="PS-LX-12", check="df -h /data", expect="/dev/mapper/datavg-datalv が /data にマウント", note="mount -a でエラーが出たら、再起動する前に必ず直す（T-3 の原因）", run=["web"]),
        "Web サーバー（tky-web01）",
        S("Apache を入れて起動", WEB, "コマンド", "dnf install -y httpd\nsystemctl enable --now httpd", ref="PS-AP-01", check="systemctl is-enabled httpd・is-active httpd", expect="enabled・active", run=["web"]),
        S("トップページを置く", WEB, "編集", "echo '<h1>tky-web01</h1>' > /var/www/html/index.html\ncurl -I http://localhost/", where="/var/www/html/index.html", key="内容", val="<h1>tky-web01</h1>", valcode=True, ref="PS-AP-02", check="curl -I", expect="HTTP/1.1 200 OK", run=["web"]),
        S("クライアント PC から確認", "client-pc", "確認", "「クライアント PC から確認」（curl http://tky-web01.lab.local/ と同じ）", ref="PS-HOST-09", check="結果", expect="200 OK・tky-web01 が表示される", note="見えないときはファイアウォール（L-19）", user="－"),
        "DB サーバー（db01）",
        S("db01 の固定 IP を設定", DB, "コマンド", "nmcli con mod ens192 ipv4.method manual ipv4.addresses 192.168.20.31/24 ipv4.gateway 192.168.20.1 ipv4.dns 192.168.10.53\nnmcli con up ens192\nip -br a", where="接続プロファイル ens192", key="ipv4.addresses\nipv4.gateway\nipv4.dns", val="192.168.20.31/24\n192.168.20.1\n192.168.10.53", ref="PS-LX-04\nPS-HOST-05", check="ip -br a", expect="ens192 に 192.168.20.31/24", note="ここから db01 で作業（sudo -i で root）", run=["db"]),
        S("MariaDB を入れて起動", DB, "コマンド", "dnf install -y mariadb-server\nsystemctl enable --now mariadb", ref="PS-AP-03", check="systemctl is-active mariadb", expect="active", run=["db"]),
        S("初期のセキュリティ設定", DB, "コマンド", "mysql_secure_installation", key="質問への答え（順に）", val="現在の root パスワード：（空で Enter）\nunix_socket に切り替え：n\nroot のパスワードを変える：Y\n新しいパスワード：DbRoot#2026（2 回）\n匿名ユーザーを消す：Y\nリモートの root を禁止：Y\ntest DB を消す：Y\n権限を再読み込み：Y", ref="PS-AP-04", check="終了メッセージ", expect="Thanks for using MariaDB!", run=["db"], inp=["", "n", "Y", "DbRoot#2026", "DbRoot#2026", "Y", "Y", "Y", "Y"]),
        S("DB とアプリ用ユーザーを作る", DB, "コマンド", "mysql\nCREATE DATABASE shop;\nCREATE USER 'app'@'192.168.10.%' IDENTIFIED BY 'AppPass#2026';\nGRANT ALL PRIVILEGES ON shop.* TO 'app'@'192.168.10.%';\nFLUSH PRIVILEGES;", key="DB\nユーザー\n権限", val="shop\n'app'@'192.168.10.%'（AppPass#2026）\nshop.* の全権限", ref="PS-AP-05〜06", check="SELECT user,host FROM mysql.user;", expect="app・192.168.10.% がある", note="OS の root なら mysql だけで入れる（入れないときは mysql -u root -p で DbRoot#2026）"),
        S("テーブルとデータを入れる", DB, "コマンド", "USE shop;\nCREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT);\nINSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);\nSELECT * FROM items;\nexit", ref="PS-AP-07", check="SELECT の結果", expect="keyboard 4800・mouse 2200 の 2 行"),
        S("3306 番を Web 層からだけ許可", DB, "コマンド", "firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"192.168.10.0/24\" service name=\"mysql\" accept'\nfirewall-cmd --reload\nfirewall-cmd --list-rich-rules", where="firewalld（public ゾーン）", key="リッチルール", val='rule family="ipv4" source address="192.168.10.0/24" service name="mysql" accept', valcode=True, ref="PS-LX-10", check="--list-rich-rules", expect="左のルールが表示される", note="--add-service=mysql だと、どこからでも受け付けてしまう", run=["db"]),
        "Web から DB へ（tky-web01）",
        S("MariaDB クライアントを入れる", WEB, "コマンド", "dnf install -y mariadb", ref="PS-AP-08", check="終了メッセージ", expect="完了しました", run=["web"]),
        S("app ユーザーで接続", WEB, "コマンド", "mysql -h 192.168.20.31 -u app -p shop\n（パスワード AppPass#2026）\nSELECT * FROM items;\nexit", ref="PS-AP-06〜07", check="SELECT の結果", expect="2 行が表示される", note="つながらないときは db01 のリッチルール（L-32）と、app の接続元（192.168.10.%）"),
        S("SELinux で Web→DB を許可", WEB, "コマンド", "setsebool -P httpd_can_network_connect_db on\ngetsebool httpd_can_network_connect_db", key="ブール値", val="httpd_can_network_connect_db = on（-P で永続）", ref="PS-AP-09", check="getsebool", expect="httpd_can_network_connect_db --> on", run=["web"]),
        "再起動の確認（両方）",
        S("両方を再起動", "tky-web01\ndb01", "コマンド", "reboot", check="ログインし直す", expect="2 台とも起動して戻る", run=["web", "db"]),
        S("失敗したサービスがないか確認", "tky-web01\ndb01", "確認", "systemctl list-units --failed\njournalctl -b -p err", check="表示", expect="0 loaded units listed。重大なエラーがない", run=["web", "db"]),
        S("設定が残っているか確認", WEB, "確認", "ip -br a\nchronyc sources\ndf -h /data\nsystemctl is-active httpd", check="表示", expect="IP・^*・/data・active がそろっている", run=["web"]),
        S("クライアントと DB を確認", "client-pc\ntky-web01", "確認", "「クライアント PC から確認」\n（tky-web01 で）mysql -h 192.168.20.31 -u app -p shop -e 'SELECT COUNT(*) FROM items;'", check="結果", expect="Web が見える。DB に届く（2）", user="－"),
    ],
}

TEST = {
    "sheet": "04_結合テスト", "title": "結合テスト（通しで確かめる項目）",
    "sub": "構築の最後に、物理・仮想・OS・アプリをまたいだ動きを確かめます。結果の列はプルダウンで選びます。",
    "cols": ["No", "観点", "操作", "期待結果", "関連する手順", "結果", "備考"],
    "widths": [8, 22, 48, 44, 14, 8, 30], "result_col": 6, "center": (1, 5, 6),
    "rows": [
        "冗長化",
        ["ST-01", "電源の冗長", "PSU を 1 本だけ抜いた状態を想定し、配線が別の PDU か確かめる", "PSU1＝PDU-A、PSU2＝PDU-B", "P-02"],
        ["ST-02", "ディスクの冗長", "RAID でディスク 1 を故障させる", "ホットスペアで再構築され、OS は動き続ける", "P-12"],
        ["ST-03", "NIC の冗長（任意）", "bond0 の片方のケーブルを抜いた想定で cat /proc/net/bonding/bond0", "もう片方で通信が続く", "L-07"],
        "管理",
        ["ST-04", "遠隔管理", "管理 PC から BMC と esx01 の Host Client を開く", "どちらも開ける（VLAN 99）", "P-06、V-03"],
        ["ST-05", "時刻", "tky-web01・esx01・BMC の時刻を比べる", "数秒以内でそろっている（NTP 192.168.10.123）", "L-10、V-04"],
        "セキュリティ",
        ["ST-06", "root の SSH 禁止", "別の PC から ssh root@tky-web01", "拒否される。admin01・ops01 では入れる", "L-17"],
        ["ST-07", "不要なポート", "client-pc から tky-web01 の 9090（cockpit）につなぐ", "つながらない", "L-19"],
        ["ST-08", "DB の接続元制限", "VLAN 10 以外（例：管理セグメント 192.168.99.x）から db01 の 3306 につなぐ", "つながらない（192.168.10.0/24 からだけ届く）", "L-32"],
        "サービス",
        ["ST-09", "Web の表示", "クライアント PC から http://tky-web01.lab.local/", "tky-web01 のページ", "L-26"],
        ["ST-10", "Web→DB", "tky-web01 から app で SELECT", "2 行が返る", "L-34"],
        ["ST-11", "再起動後", "両方を再起動する", "すべての設定とサービスが残っている", "L-36〜39"],
        ["ST-12", "スナップショット", "db01 で変更 → スナップショットに戻す", "変更が消える", "V-16〜18"],
    ],
}

TROUBLE = {
    "sheet": "05_障害対応", "title": "障害対応の手順（よくある 3 つの症状）",
    "sub": "サンドボックスの T-1〜T-3 と同じ症状です。上から順に確認し、原因が見つかったら「対処」を行います。",
    "cols": ["No", "症状", "確認する順番（コマンド）", "原因の例", "対処（コマンド）", "対処後の確認", "関連"],
    "widths": [8, 22, 44, 30, 44, 28, 10], "center": (1, 7), "code": (3, 5),
    "rows": [
        ["TR-01", "Web ページが見えない", "systemctl status httpd\nsystemctl is-enabled httpd\nfirewall-cmd --list-services\nls -Z /var/www/html/", "httpd が止まり自動起動も無効／http がファイアウォールから消えた／index.html の SELinux ラベルが admin_home_t（mv で持ってきた）", "systemctl enable --now httpd\nfirewall-cmd --permanent --add-service=http\nfirewall-cmd --reload\nrestorecon -Rv /var/www/html", "クライアント PC から表示できる", "T-1"],
        ["TR-02", "/var がいっぱい", "df -h\ndu -sh /var/* | sort -h\ndu -sh /var/log/*\nls -lh /var/log/app/\nlsof | grep deleted", "業務アプリ appd が開いている /var/log/app/debug.log が巨大", "truncate -s 0 /var/log/app/debug.log\n（再発防止）vgs\nlvextend -r -L +10G /dev/rl/var", "/var の使用率が 80% 未満、appd は動いたまま", "T-2"],
        ["TR-03", "再起動したら起動しない（緊急モード）", "（緊急モードで root のパスワードを入れる）\ncat /etc/fstab\nlvs\njournalctl -b -p err", "/etc/fstab の LV 名が datalvv（綴り違い）", "sed -i 's/datalvv/datalv/' /etc/fstab\nsystemctl daemon-reload\nmount -a\nsystemctl default\nsystemctl enable --now httpd", "通常起動し、/data がマウントされ、httpd が動いている", "T-3"],
        "切り分けの基本",
        ["TR-04", "（共通）サービスがつながらない", "1. 動いているか：systemctl status サービス\n2. 待ち受けているか：ss -tlnp\n3. FW：firewall-cmd --list-all\n4. SELinux：ausearch -m avc -ts recent", "停止・FW・SELinux・設定ミスのどれか", "原因に合わせて直す", "同じ操作が成功する", "－"],
    ],
}

CHK = {
    "sheet": "06_確認コマンド", "title": "状態を確認するコマンドの一覧",
    "sub": "構築中・障害時によく使う確認用のコマンド。どれも設定を変えません。",
    "cols": ["No", "分類", "確認したいこと", "コマンド", "正常のとき"],
    "widths": [8, 14, 30, 50, 44], "center": (1,), "code": (4,),
    "rows": [
        ["CK-01", "ネットワーク", "IP アドレス", "ip -br a", "ens1f0（または bond0）に 192.168.10.11/24"],
        ["CK-02", "ネットワーク", "経路", "ip r", "default via 192.168.10.1"],
        ["CK-03", "ネットワーク", "名前解決", "getent hosts db01.lab.local", "192.168.20.31"],
        ["CK-04", "時刻", "同期の状態", "chronyc sources", "^* の行がある"],
        ["CK-05", "ユーザー", "所属グループ", "id ops01", "wheel を含む"],
        ["CK-06", "SSH", "有効な設定", "sshd -T | grep -i permitrootlogin", "permitrootlogin no"],
        ["CK-07", "FW", "許可しているもの", "firewall-cmd --list-all", "services・rich rules が想定どおり"],
        ["CK-08", "ディスク", "使用率", "df -h", "80% 未満"],
        ["CK-09", "ディスク", "LVM", "lvs ／ vgs", "datavg/datalv がある"],
        ["CK-10", "サービス", "失敗したユニット", "systemctl list-units --failed", "0 loaded units listed"],
        ["CK-11", "サービス", "待ち受けポート", "ss -tlnp", "httpd が 80、mariadb が 3306"],
        ["CK-12", "ログ", "今回の起動のエラー", "journalctl -b -p err", "重大なエラーがない"],
        ["CK-13", "SELinux", "ファイルのラベル", "ls -Z /var/www/html/", "httpd_sys_content_t"],
        ["CK-14", "SELinux", "ブール値", "getsebool httpd_can_network_connect_db", "on"],
    ],
}

PROC_SPEC = {
    "title": "サーバー編 構築手順書", "subtitle": "物理サーバー・ESXi・VM・Linux を一から構築する手順。どの機器の、どの画面・ファイルの、どの項目に、何を設定するかを 1 行ずつ書いています。",
    "env": ENV, "code": "SRV",
    "purpose": "物理サーバー tky-web01 を冗長に設置して Rocky Linux を入れ、ESXi 上に DB の VM db01 を作り、Web（Apache）と DB（MariaDB）の 3 層構成を動かす。",
    "pre": "・ラック・PDU・スイッチ（VLAN 10/20/97/99）・DNS・NTP・iSCSI ストレージは用意済み\n・esx01 に ESXi 8.0 U3 が入っている\n・設定値はすべて「サーバー編_パラメータシート.xlsx」に従う（参照列の ID）\n・root のプロンプトは「#」。admin01 でログインして sudo -i で root になる",
    "related": "サーバー編_パラメータシート.xlsx／サーバー①〜⑥の解説資料／サーバー演習サンドボックス（ミッション P-1〜T-3）",
    "phases": [P, V, L], "extra": [TEST, TROUBLE, CHK],
}
