# JP1 編：構築手順書とパラメータシートの中身
MGR, AGTS, NNM = "jp1mgr01", ["ap01", "ap02", "db01"], "nnmi01"
UL = "/etc/opt/jp1base/conf/user_acl/JP1_UserLevel"
UM = "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf"
ENV = "JP1 演習ラボ（jp1mgr01・ap01・ap02・db01・nnmi01・運用 PC opepc01、RHEL 9.4、JP1 Version 13）"

# ================= パラメータシート =================
P_COLS = ["ID", "分類", "対象ホスト", "設定項目", "設定値", "設定箇所（ファイル・画面）", "設定方法（コマンド・操作）", "説明・決め方", "手順書"]
P_W = [12, 14, 14, 24, 30, 36, 34, 40, 10]

HOSTS = {
    "name": "ホスト一覧", "desc": "JP1 の各サーバー・運用 PC・周辺のサーバーとネットワーク機器。JP1 は相手をホスト名で指定するので、名前と IP の対応がすべての土台になります。",
    "cols": ["ID", "ホスト名", "IP アドレス", "サブネット", "ゲートウェイ", "DNS", "役割", "OS・機種", "導入する JP1 製品", "備考"],
    "widths": [12, 13, 14, 9, 12, 12, 26, 20, 40, 28], "value_cols": (2, 3, 4, 5, 6), "center": (1, 4),
    "rows": [
        "JP1 のサーバー（VLAN 10：10.10.10.0/24）",
        ["PS-HOST-01", MGR, "10.10.10.11", "/24", "10.10.10.1", "10.10.10.53", "JP1 マネージャー（統合管理・ジョブ管理・性能管理）、認証サーバ", "RHEL 9.4（メモリー 16GB）", "JP1/Base、AJS3 - Manager、IM3 - Manager、PFM - Manager、PFM - Web Console、PFM - Agent Option for Platform", "認証サーバ・イベントの集約先・ジョブの管理元"],
        ["PS-HOST-02", "ap01", "10.10.10.21", "/24", "10.10.10.1", "10.10.10.53", "業務サーバー（AP）", "RHEL 9.4（8GB）", "JP1/Base、AJS3 - Agent、PFM - Base、PFM - Agent Option for Platform", "ジョブ実行 OS ユーザー batch あり"],
        ["PS-HOST-03", "ap02", "10.10.10.22", "/24", "10.10.10.1", "10.10.10.53", "業務サーバー（AP）", "RHEL 9.4（8GB）", "同上", "同上"],
        ["PS-HOST-04", "db01", "10.10.10.31", "/24", "10.10.10.1", "10.10.10.53", "業務サーバー（DB）", "RHEL 9.4（16GB）", "同上", "同上"],
        ["PS-HOST-05", NNM, "10.10.10.41", "/24", "10.10.10.1", "10.10.10.53", "ネットワーク監視サーバー", "RHEL 9.4（16GB）", "JP1/Base、JP1/NNMi、IM3 - EG for NNMi", ""],
        "運用 PC（VLAN 20：10.10.20.0/24）",
        ["PS-HOST-06", "opepc01", "10.10.20.100", "/24", "10.10.20.1", "10.10.10.53", "運用端末（View・ブラウザで操作）", "Windows 11（LAB\\operator でログオン）", "JP1/AJS3 - View、JP1/IM - View", "ブラウザで IOV・PFM・NNMi を開く"],
        "周辺のサーバー",
        ["PS-HOST-07", "dns1", "10.10.10.53", "/24", "10.10.10.1", "－", "DNS（lab.local）", "", "－", "全サーバーの名前解決"],
        ["PS-HOST-08", "ntp1.lab.local", "10.10.10.123", "/24", "10.10.10.1", "－", "NTP", "", "－", "全サーバーの時刻同期（JP1 は時刻のずれに弱い）"],
        ["PS-HOST-09", "mail.lab.local", "10.10.10.25", "/24", "10.10.10.1", "－", "メール（SMTP 25/tcp）", "", "－", "自動アクションの通知メールの送信先"],
        "ネットワーク機器（NNMi の監視対象）",
        ["PS-HOST-10", "core-sw01", "10.10.10.1", "/24", "－", "－", "L3 スイッチ（各 VLAN のゲートウェイ）", "Cisco Catalyst 9500", "－（SNMP で監視）", "NNMi の検出のシード"],
        ["PS-HOST-11", "acc-sw01", "10.10.10.2", "/24", "10.10.10.1", "－", "L2 スイッチ", "Cisco Catalyst 9300", "－", "Gi1/0/3 に無線 AP"],
        ["PS-HOST-12", "acc-sw02", "10.10.10.3", "/24", "10.10.10.1", "－", "L2 スイッチ", "Cisco Catalyst 9300", "－", ""],
        ["PS-HOST-13", "fw01", "10.10.10.254", "/24", "－", "－", "ファイアウォール", "ファイアウォール装置", "－", ""],
    ],
}

def prow(i, cat, host, key, val, where, how, desc, proc):
    return [i, cat, host, key, val, where, how, desc, proc]

OS = {
    "name": "OS共通", "desc": "全サーバー共通の OS の設定と、JP1 を入れる前に決めておく値。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        prow("PS-OS-01", "OS", "全サーバー", "OS とバージョン", "Red Hat Enterprise Linux 9.4", "/etc/redhat-release", "cat /etc/redhat-release", "JP1 V13 の対応 OS であることを事前に確認する", "PRE"),
        prow("PS-OS-02", "OS", "全サーバー", "root のパスワード", "Passw0rd!", "－", "－", "演習環境の値。本番では保管場所だけを書く", "PRE"),
        prow("PS-OS-03", "OS", "全サーバー", "タイムゾーン", "Asia/Tokyo", "timedatectl", "timedatectl", "全サーバーで揃える。ジョブの開始時刻やイベントの時刻の基準", "PRE"),
        prow("PS-OS-04", "OS", "全サーバー", "NTP サーバー", "ntp1.lab.local（10.10.10.123）", "/etc/chrony.conf の server 行", "chronyc sources", "時刻がずれると、イベントの順番やジョブの予定が狂う", "PRE"),
        prow("PS-OS-05", "OS", "全サーバー", "DNS サーバー", "10.10.10.53（ドメイン lab.local）", "NetworkManager の接続（ens192）", "getent hosts ホスト名", "JP1 は相手をホスト名で指定する。全ホストを正引きできること", "PRE"),
        prow("PS-OS-06", "OS", "ap01・ap02・db01", "ジョブを実行する OS ユーザー", "batch", "/etc/passwd", "id batch", "ジョブはこのユーザーの権限で動く（root では動かさない）", "PRE / S"),
        prow("PS-OS-07", "媒体", "全サーバー", "JP1 の提供媒体", "/media/jp1（インストーラー /media/jp1/X64LIN/setup）", "－", "cat /media/jp1/README.txt", "本番は DVD・ISO をマウントしたパス", "B"),
        prow("PS-OS-08", "OS", "全サーバー", "JP1 コマンドの PATH（本番のみ）", "/opt/jp1base/bin:/opt/jp1ajs2/bin:/opt/jp1cons/bin:/opt/jp1imm/bin:/opt/jp1pc/tools:/opt/jp1pcwebcon/tools:/opt/OV/bin", "root の ~/.bash_profile", "echo 'export PATH=$PATH:…' >> ~/.bash_profile", "演習環境ではコマンド名だけで動くので不要", "PRE"),
    ],
}

PP = {
    "name": "導入製品", "desc": "どのサーバーに、どの製品を入れるか。インストーラーで入力する番号も載せています。",
    "cols": ["ID", "ホスト", "製品名", "版", "インストーラーの番号", "前提となる製品", "備考"],
    "widths": [12, 13, 44, 9, 14, 28, 44], "value_cols": (4, 5), "center": (1, 4, 5),
    "rows": [
        "jp1mgr01（入力する番号：1,2,4,5,6,8）",
        ["PS-PP-01", MGR, "JP1/Base", "13-50", "1", "－", "すべての JP1 製品の土台（認証・イベント・ユーザーマッピング）"],
        ["PS-PP-02", MGR, "JP1/AJS3 - Manager", "13-50", "2", "JP1/Base", "AJS3 - Agent と同じホストには入れない（Manager 自身でもジョブを実行できる）"],
        ["PS-PP-03", MGR, "JP1/IM3 - Manager", "13-50", "4", "JP1/Base", ""],
        ["PS-PP-04", MGR, "JP1/PFM - Manager", "13-00", "5", "－", "PFM - Base と同じホストには入れない（Manager に Base の機能が含まれる）"],
        ["PS-PP-05", MGR, "JP1/PFM - Web Console", "13-00", "6", "－", ""],
        ["PS-PP-06", MGR, "JP1/PFM - Agent Option for Platform（UNIX）", "13-00", "8", "PFM - Manager または PFM - Base", "任意。マネージャー自身の性能も見る場合"],
        "ap01・ap02・db01（入力する番号：1,3,7,8）",
        ["PS-PP-07", "ap01・ap02・db01", "JP1/Base", "13-50", "1", "－", ""],
        ["PS-PP-08", "ap01・ap02・db01", "JP1/AJS3 - Agent", "13-50", "3", "JP1/Base", ""],
        ["PS-PP-09", "ap01・ap02・db01", "JP1/PFM - Base", "13-00", "7", "－", ""],
        ["PS-PP-10", "ap01・ap02・db01", "JP1/PFM - Agent Option for Platform（UNIX）", "13-00", "8", "PFM - Base", "CPU・メモリー・ディスクなどを集める"],
        "nnmi01（入力する番号：1,9,10）",
        ["PS-PP-11", NNM, "JP1/Base", "13-50", "1", "－", ""],
        ["PS-PP-12", NNM, "JP1/Network Node Manager i（NNMi）", "13-00", "9", "－", "インストール中に system ユーザーのパスワードを入れる（PS-NNM-01）"],
        ["PS-PP-13", NNM, "JP1/IM3 - EG for NNMi", "13-00", "10", "NNMi、JP1/Base", "NNMi のインシデントを JP1 イベントに変換する"],
        "運用 PC opepc01（プログラムのインストール）",
        ["PS-PP-14", "opepc01", "JP1/AJS3 - View", "13-50", "－", "－", "ジョブの定義と監視（Windows の画面）"],
        ["PS-PP-15", "opepc01", "JP1/IM - View", "13-00", "－", "－", "イベントコンソール・自動アクション・IM 構成管理"],
    ],
}

FW = {
    "name": "ポート", "desc": "firewalld で受信を許可するポート（受信する側のサーバーで開ける）。本番では送信元も絞る（リッチルール・FW 装置）。",
    "cols": ["ID", "受信するホスト", "ポート/プロトコル", "サービス名", "製品", "通信の向き（送信元 → 受信側）", "用途", "手順書"],
    "widths": [12, 18, 18, 28, 16, 34, 40, 10], "value_cols": (3,), "center": (1, 8), "code": (3, 4),
    "rows": [
        "jp1mgr01（マネージャー）",
        ["PS-FW-01", MGR, "20098-20099/tcp", "jp1imevt（20098）\njp1imevtapi（20099）", "JP1/Base", "各サーバー → jp1mgr01", "JP1 イベントの転送・受信", "B-07"],
        ["PS-FW-02", MGR, "20238-20246/tcp", "jp1imcmda（20238）\njp1imcmdc（20239）\njp1bsuser（20240）\njp1ajs2qman（20241）\njp1ajs2qagt（20242）\njp1ajs2qnfy（20243）\njp1ajs2monitor（20244）\njp1ajs2report（20245）\njp1ajs2eamgr（20246）", "JP1/Base\nJP1/AJS3", "各サーバー → jp1mgr01（認証 20240・ジョブ終了の通知 20243）\n運用 PC → jp1mgr01（AJS3 - View 20244）", "認証サーバ、コマンド実行、AJS3 のジョブ管理と View の接続", "B-07"],
        ["PS-FW-03", MGR, "20115/tcp", "jp1imevtcon", "JP1/IM", "運用 PC → jp1mgr01", "IM - View のイベントコンソール", "B-07"],
        ["PS-FW-04", MGR, "20305-20306/tcp", "jp1imcss（20305）\njp1bsplugin（20306）", "JP1/IM\nJP1/Base", "運用 PC → jp1mgr01", "IM - View の接続、IM 構成管理", "B-07"],
        ["PS-FW-05", MGR, "20600/tcp", "jp1bscom", "JP1/Base", "マネージャー間・IM 構成管理", "構成情報のやり取り", "B-07"],
        ["PS-FW-06", MGR, "20702-20703/tcp", "jp1imcf（20702）\njddmain（20703）", "JP1/IM", "運用 PC → jp1mgr01", "IM 構成管理、統合オペレーション・ビューアー（ブラウザ）", "B-07"],
        ["PS-FW-07", MGR, "22285-22286/tcp", "jp1pcnsvr（22285）\njp1pcvsvr（22286）", "JP1/PFM", "PFM エージェント → jp1mgr01\nWeb Console → PFM - Manager", "PFM のネームサーバー・ビューサーバー", "B-07"],
        ["PS-FW-08", MGR, "22350/tcp", "jp1pcstatsvr", "JP1/PFM", "PFM の各サービス → jp1mgr01", "PFM のステータス管理", "B-07"],
        ["PS-FW-09", MGR, "20358/tcp", "pfm-webconsole", "JP1/PFM", "運用 PC（ブラウザ） → jp1mgr01", "PFM - Web Console の画面", "B-07"],
        "ap01・ap02・db01（エージェント）",
        ["PS-FW-10", "ap01・ap02・db01", "20098/tcp", "jp1imevt", "JP1/Base", "jp1mgr01 ⇔ エージェント", "JP1 イベント", "B-08"],
        ["PS-FW-11", "ap01・ap02・db01", "20238/tcp", "jp1imcmda", "JP1/Base", "jp1mgr01 → エージェント", "自動アクションなどのコマンド実行", "B-08"],
        ["PS-FW-12", "ap01・ap02・db01", "20242/tcp", "jp1ajs2qagt", "JP1/AJS3", "jp1mgr01 → エージェント", "ジョブの投入（マネージャーから実行の指示を受ける）", "B-08"],
        ["PS-FW-13", "ap01・ap02・db01", "20306/tcp", "jp1bsplugin", "JP1/Base", "jp1mgr01 → エージェント", "IM 構成管理（システム構成の反映）", "B-08"],
        ["PS-FW-14", "ap01・ap02・db01", "20600/tcp", "jp1bscom", "JP1/Base", "jp1mgr01 → エージェント", "IM 構成管理（転送設定の配布）", "B-08"],
        "nnmi01（ネットワーク監視サーバー）",
        ["PS-FW-15", NNM, "20098/tcp", "jp1imevt", "JP1/Base", "jp1mgr01 ⇔ nnmi01", "JP1 イベント", "B-09"],
        ["PS-FW-16", NNM, "20238/tcp", "jp1imcmda", "JP1/Base", "jp1mgr01 → nnmi01", "コマンド実行", "B-09"],
        ["PS-FW-17", NNM, "20306/tcp", "jp1bsplugin", "JP1/Base", "jp1mgr01 → nnmi01", "IM 構成管理", "B-09"],
        ["PS-FW-18", NNM, "20600/tcp", "jp1bscom", "JP1/Base", "jp1mgr01 → nnmi01", "IM 構成管理", "B-09"],
        ["PS-FW-19", NNM, "80/tcp", "nnm-http", "JP1/NNMi", "運用 PC（ブラウザ） → nnmi01", "NNMi コンソールの画面", "B-09"],
    ],
}

BASE = {
    "name": "JP1Base", "desc": "認証サーバ・JP1 ユーザー・権限・ユーザーマッピング・イベント転送・ログファイルトラップ。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        "認証サーバと JP1 ユーザー",
        prow("PS-BASE-01", "認証", "全サーバー", "認証サーバ", MGR, "JP1/Base の共通定義", "jbssetusrsrv jp1mgr01", "ホスト名で指定（IP アドレスは不可）。JP1 ユーザーは認証サーバにだけ登録する", "S-03 / S-09"),
        prow("PS-BASE-02", "JP1 ユーザー", MGR, "管理者の JP1 ユーザー", "jp1admin（パスワード jp1pass）", "認証サーバ", "jbsadduser -p jp1pass jp1admin", "View・ブラウザのログイン、ジョブの登録に使う", "S-04"),
        prow("PS-BASE-03", "JP1 ユーザー", MGR, "オペレーターの JP1 ユーザー", "ope01（パスワード jp1pass）", "認証サーバ", "jbsadduser -p jp1pass ope01", "監視と実行操作だけを行う人（任意）", "S-05"),
        prow("PS-BASE-04", "権限", MGR, "jp1admin の権限", "*=JP1_AJS_Admin,JP1_Console_Admin", UL, "echo 行を追記 → jbsaclreload", "書式「ユーザー名:資源グループ=権限,権限」。* はすべての資源グループ", "S-06"),
        prow("PS-BASE-05", "権限", MGR, "ope01 の権限", "*=JP1_AJS_Operator,JP1_Console_Operator", UL, "echo 行を追記 → jbsaclreload", "定義の変更はできず、実行・監視だけができる", "S-06"),
        "ユーザーマッピング（JP1 ユーザー → OS ユーザー）",
        prow("PS-BASE-06", "マッピング", "ap01・ap02・db01", "jp1admin のマッピング", "jp1admin:jp1mgr01:batch", UM, "echo 行を追記 → jbsmkumap", "書式「JP1ユーザー:要求元ホスト:OSユーザー」。jp1mgr01 から来た jp1admin のジョブを batch で動かす", "S-11"),
        prow("PS-BASE-07", "マッピング", MGR, "jp1admin のマッピング", "jp1admin:*:root", UM, "echo 行を追記 → jbsmkumap", "View のログイン・自動アクションで使う。* はすべての要求元ホスト", "S-13"),
        prow("PS-BASE-08", "マッピング", MGR, "ope01 のマッピング", "ope01:*:root", UM, "echo 行を追記 → jbsmkumap", "ope01 で View にログインするため", "S-13"),
        "イベント転送（IM 構成管理の反映で自動作成）",
        prow("PS-BASE-09", "イベント転送", "ap01・ap02・db01・nnmi01", "転送先", "to-upper jp1mgr01", "/etc/opt/jp1base/conf/event/servers/default/forward", "IM 構成管理の「システム構成を反映」", "手で書かない。反映すると各エージェントに自動で入る", "I-08"),
        prow("PS-BASE-10", "イベント転送", "ap01・ap02・db01・nnmi01", "転送する条件", "E.SEVERITY IN Emergency Alert Critical Error Warning", "同上", "同上", "重要イベント（警告以上）だけを転送する", "I-08"),
        "ログファイルトラップ（ap01 の業務アプリのログ）",
        prow("PS-BASE-11", "ログトラップ", "ap01", "動作定義ファイル", "/etc/opt/jp1base/conf/logtrap/shop.conf", "sample.conf.model をコピーして作る", "cp sample.conf.model shop.conf", "どのログの、どの文字を、どのイベントにするか", "I-12"),
        prow("PS-BASE-12", "ログトラップ", "ap01", "ファイルの種類", "FILETYPE=SEQ", "shop.conf", "－", "追記型のログ（1 つのファイルに書き足していく形式）", "I-12"),
        prow("PS-BASE-13", "ログトラップ", "ap01", "抽出条件（エラー）", 'ACTDEF=<Error>00000111 "ERROR"', "shop.conf", "－", "ERROR を含む行 → 重大度 Error・ID 00000111 のイベント", "I-12"),
        prow("PS-BASE-14", "ログトラップ", "ap01", "抽出条件（警告）", 'ACTDEF=<Warning>00000112 "WARN"', "shop.conf", "－", "WARN を含む行 → Warning・ID 00000112", "I-12"),
        prow("PS-BASE-15", "ログトラップ", "ap01", "監視するログ", "/var/log/shop/app.log", "jevlogstart の引数", "jevlogstart -f /etc/opt/jp1base/conf/logtrap/shop.conf /var/log/shop/app.log", "本番では起動時の定義にも登録し、再起動後も自動で監視を始める", "I-13"),
    ],
}

AJS = {
    "name": "AJS3_基本", "desc": "JP1/AJS3 の起動・実行エージェント・View 接続・カレンダー・スケジュール。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        prow("PS-AJS-01", "起動", "jp1mgr01・ap01・ap02・db01", "自動起動", "/opt/jp1ajs2/bin/jajs_spmd の行を有効（先頭の # を外す）", "/etc/opt/jp1ajs2/jajs_start", "sed -i 's|^#/opt/jp1ajs2/bin/jajs_spmd|/opt/jp1ajs2/bin/jajs_spmd|' /etc/opt/jp1ajs2/jajs_start", "初期状態は自動起動しない。再起動で止まったままになるのを防ぐ", "J-01"),
        prow("PS-AJS-02", "スケジューラー", MGR, "スケジューラーサービス", "AJSROOT1", "AJS3 - View のツリーの一番上", "－", "既定のまま使う", "J-07"),
        prow("PS-AJS-03", "実行エージェント", MGR, "実行エージェント AP01", "AP01 → ap01", "AJS3 - Manager", "ajsagtadd -a AP01 -s ap01", "ジョブには実行先を「実行エージェント名」で書く。ホストを入れ替えても定義を直さずに済む", "J-04"),
        prow("PS-AJS-04", "実行エージェント", MGR, "実行エージェント AP02", "AP02 → ap02", "AJS3 - Manager", "ajsagtadd -a AP02 -s ap02", "", "J-04"),
        prow("PS-AJS-05", "実行エージェント", MGR, "実行エージェント DB01", "DB01 → db01", "AJS3 - Manager", "ajsagtadd -a DB01 -s db01", "@SYSTEM は最初からある、マネージャー自身を表す実行エージェント", "J-04"),
        prow("PS-AJS-06", "View", "opepc01", "AJS3 - View のログイン", "JP1 ユーザー名 jp1admin／接続ホスト名 jp1mgr01", "AJS3 - View のログイン画面", "－", "jp1mgr01 の 20244/tcp に接続する", "J-08"),
        prow("PS-AJS-07", "ユニット", MGR, "ジョブグループ", "SALES（コメント：営業）", "AJS3 - View：AJSROOT1 → 新規作成", "－", "業務ごとにまとめる入れ物", "J-09"),
        prow("PS-AJS-08", "カレンダー", MGR, "SALES のカレンダー", "運用日：月・火・水・木・金／休業日：日・土", "SALES の画面 →「カレンダー（このジョブグループの運用日・休業日）」", "－", "下位のジョブネットのスケジュールはこのカレンダーを基準に決まる", "J-21"),
        prow("PS-AJS-09", "カレンダー", MGR, "休業日にする日付（任意）", "2026-12-31,2027-01-01", "同上「休業日にする日付（, 区切り）」", "－", "年末年始など、曜日以外の休み", "J-21"),
        prow("PS-AJS-10", "ユニット", MGR, "ルートジョブネット（日次売上）", "/SALES/DAILY_SALES（コメント：日次売上）", "AJS3 - View：SALES → 新規作成", "－", "ジョブの中身は「AJS3_ジョブ定義」シート", "J-10"),
        prow("PS-AJS-11", "スケジュール", MGR, "DAILY_SALES の開始時刻", "22:00", "DAILY_SALES →「スケジュール」タブ", "－", "", "J-22"),
        prow("PS-AJS-12", "スケジュール", MGR, "DAILY_SALES の処理サイクル", "1 日ごと", "同上", "－", "", "J-22"),
        prow("PS-AJS-13", "スケジュール", MGR, "DAILY_SALES の休業日の扱い", "休業日は実行しない", "同上", "－", "土日はスキップされる", "J-22"),
        prow("PS-AJS-14", "スケジュール", MGR, "DAILY_SALES の実行登録", "計画実行", "「監視（ジョブネットモニター）」タブ", "ajsentry /SALES/DAILY_SALES", "計画実行で登録すると、スケジュールどおりに毎日動く", "J-24"),
        prow("PS-AJS-15", "ユニット", MGR, "ルートジョブネット（受注取込）", "/SALES/ORDER_IMPORT", "AJS3 - View：SALES → 新規作成", "－", "ファイルが届いたら動く", "J-27"),
    ],
}

JOBS = {
    "name": "AJS3_ジョブ定義", "desc": "ジョブネットの中のジョブ。AJS3 - View のジョブネットエディターで「＋ ジョブを追加」から 1 行ずつ作ります。",
    "cols": ["ID", "ジョブネット", "ジョブ名\n（ユニット名）", "種類", "実行エージェント", "スクリプトファイル名\n／監視するファイル", "先行ジョブ", "実行ユーザー", "役割"],
    "widths": [12, 24, 16, 20, 14, 34, 14, 18, 34], "value_cols": (3, 4, 5, 6, 7), "center": (1, 5, 7), "code": (6,),
    "rows": [
        "/SALES/DAILY_SALES（平日 22:00）",
        ["PS-JOB-01", "/SALES/DAILY_SALES", "EXTRACT", "UNIX ジョブ", "AP01", "/opt/batch/extract.sh", "（なし）", "（空＝マッピング先 batch）", "売上データの抽出"],
        ["PS-JOB-02", "/SALES/DAILY_SALES", "AGGREGATE", "UNIX ジョブ", "AP02", "/opt/batch/aggregate.sh", "EXTRACT", "（空）", "集計。設定ファイル /etc/batch/aggregate.conf を読む"],
        ["PS-JOB-03", "/SALES/DAILY_SALES", "REPORT", "UNIX ジョブ", "AP01", "/opt/batch/report.sh", "AGGREGATE", "（空）", "帳票の作成"],
        ["PS-JOB-04", "/SALES/DAILY_SALES", "BACKUP", "UNIX ジョブ", "DB01", "/opt/batch/backup_db.sh", "（なし）", "（空）", "DB のバックアップ。ほかと並行して動く"],
        "/SALES/ORDER_IMPORT（即時実行して、ファイルを待つ）",
        ["PS-JOB-05", "/SALES/ORDER_IMPORT", "WAIT_ORDER", "ファイル監視ジョブ", "AP01", "/data/in/order.csv", "（なし）", "－", "ファイルができるまで「実行中」で待つ"],
        ["PS-JOB-06", "/SALES/ORDER_IMPORT", "IMPORT", "UNIX ジョブ", "AP01", "/opt/batch/import.sh", "WAIT_ORDER", "（空）", "受注データの取り込み"],
        ["PS-JOB-07", "/SALES/ORDER_IMPORT", "RECOVER", "リカバリー UNIX ジョブ", "AP01", "/opt/batch/notify_fail.sh", "IMPORT", "（空）", "IMPORT が異常終了したときだけ動く（正常時は「未実行終了」）"],
    ],
}

IM = {
    "name": "IM3", "desc": "JP1/IM3 - Manager のデータベース、IM 構成管理、統合オペレーション・ビューアー、自動アクションとメール通知。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        "データベース（セットアップ情報ファイル）",
        prow("PS-IM-01", "DB", MGR, "セットアップ情報ファイル", "/etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf", "－", "cat で確認", "統合監視 DB の作成先・ポート・規模を書いたファイル", "I-01"),
        prow("PS-IM-02", "DB", MGR, "IMDBDIR（DB の場所）", "/var/opt/jp1imm/database", "jimdbsetupinfo.conf", "－", "", "I-01"),
        prow("PS-IM-03", "DB", MGR, "IMDBPORT（DB のポート）", "20700", "jimdbsetupinfo.conf", "－", "自ホスト内だけで使う", "I-01"),
        prow("PS-IM-04", "DB", MGR, "IMDBSIZE（規模）", "S", "jimdbsetupinfo.conf", "－", "イベント量に合わせて S・M・L から選ぶ", "I-01"),
        prow("PS-IM-05", "DB", MGR, "統合監視 DB", "ON", "IM - Manager の定義", "jcoimdef -db ON", "", "I-03"),
        prow("PS-IM-06", "DB", MGR, "IM 構成管理", "ON", "IM - Manager の定義", "jcoimdef -cf ON", "", "I-05"),
        "IM - View と IM 構成管理",
        prow("PS-IM-07", "View", "opepc01", "IM - View のログイン", "ユーザー名 jp1admin／接続ホスト jp1mgr01", "IM - View のログイン画面", "－", "", "I-07"),
        prow("PS-IM-08", "構成管理", MGR, "システム階層", "統合マネージャー jp1mgr01 ／ エージェント ap01・ap02・db01・nnmi01", "IM - View →「IM 構成管理」タブ", "「システム構成を反映」", "反映すると、各エージェントにイベント転送の設定（PS-BASE-09）が入る", "I-08"),
        prow("PS-IM-09", "IOV", "opepc01", "統合オペレーション・ビューアーの URL", "http://jp1mgr01:20703/login", "運用 PC のブラウザ", "－", "ツリーは jddcreatetree → jddupdatetree で作る", "I-16"),
        "メール通知（jimmail）と自動アクション",
        prow("PS-IM-10", "メール", MGR, "SMTPServer", "mail.lab.local", "/etc/opt/jp1imm/conf/jimmail/jimmail.conf", "sed -i 's/^SMTPServer=$/SMTPServer=mail.lab.local/' …", "", "I-18"),
        prow("PS-IM-11", "メール", MGR, "SMTPPort", "25", "jimmail.conf", "－", "既定のまま", "I-18"),
        prow("PS-IM-12", "メール", MGR, "FromMailAddress（送信元）", "jp1-alert@lab.local", "jimmail.conf", "－", "既定のまま", "I-18"),
        prow("PS-IM-13", "自動アクション", MGR, "名前", "異常時にメール", "IM - View →「自動アクション」→「自動アクションを追加」", "－", "", "I-20"),
        prow("PS-IM-14", "自動アクション", MGR, "条件：イベント ID", "00004107", "同上「イベント ID（空ならすべて）」", "－", "00004107 ＝ AJS3 のジョブの異常終了（16 進で書く）", "I-20"),
        prow("PS-IM-15", "自動アクション", MGR, "実行ホスト", MGR, "同上「実行ホスト」", "－", "", "I-20"),
        prow("PS-IM-16", "自動アクション", MGR, "実行する JP1 ユーザー", "jp1admin", "同上「実行する JP1 ユーザー」", "－", "jp1mgr01 で root にマッピング済み（PS-BASE-07）", "I-20"),
        prow("PS-IM-17", "自動アクション", MGR, "コマンド", 'jimmail -to ops@lab.local -s "JP1 障害通知 $EVHOST" -b "$EVMSG"', "同上「コマンド」", "－", "$EVHOST・$EVMSG はイベントのホスト名・メッセージに置き換わる", "I-20"),
        prow("PS-IM-18", "自動アクション", MGR, "通知先メールアドレス", "ops@lab.local", "PS-IM-17 のコマンドの -to", "－", "", "I-20"),
    ],
}

PFM = {
    "name": "PFM", "desc": "JP1/PFM の起動・接続先・アラームテーブル（しきい値）・バインド。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        prow("PS-PFM-01", "Web Console", "opepc01", "Web Console の URL", "http://jp1mgr01:20358/PFMWebConsole/login.do", "運用 PC のブラウザ", "－", "", "P-04"),
        prow("PS-PFM-02", "Web Console", MGR, "ログインユーザー", "ADMINISTRATOR（パスワードなし）", "Web Console のログイン画面", "－", "初期状態の値。本番では必ずパスワードを設定する", "P-04"),
        prow("PS-PFM-03", "接続", "ap01・ap02・db01", "接続先の PFM - Manager", MGR, "PFM - Base の設定", "jpcconf mgrhost define -host jp1mgr01", "PFM のサービスを止めてから設定する。違うとスタンドアロンになり画面に出ない", "P-06"),
        prow("PS-PFM-04", "エージェント", "ap01・ap02・db01", "エージェントのサービス ID", "UA1ap01・UA1ap02・UA1db01", "Web Console の「エージェント」", "－", "U＝Agent Option for Platform（UNIX）、A＝エージェント", "P-08"),
        prow("PS-PFM-05", "アラーム", MGR, "コピー元のテンプレート", "PFM UNIX Template Alarms 09.10", "Web Console の「アラーム」", "－", "テンプレートは編集できないのでコピーして使う", "P-09"),
        prow("PS-PFM-06", "アラーム", MGR, "アラームテーブル名", "LAB_UNIX", "同上「コピーして作るテーブル名」", "－", "英数字・_・- だけを使う", "P-09"),
        prow("PS-PFM-07", "アラーム", MGR, "CPU Usage（CPU 使用率）", "警告 80 ／ 異常 90（%）", "LAB_UNIX の監視項目", "－", "", "P-10"),
        prow("PS-PFM-08", "アラーム", MGR, "Memory Used（メモリー使用率）", "警告 85 ／ 異常 95（%）", "同上", "－", "", "P-10"),
        prow("PS-PFM-09", "アラーム", MGR, "Disk Space（ディスク使用率）", "警告 85 ／ 異常 95（%）", "同上", "－", "", "P-10"),
        prow("PS-PFM-10", "アラーム", MGR, "JP1 イベントの発行", "有効", "同上「アラームの状態が変わったら JP1 イベントを発行する」", "－", "有効にすると JP1/IM のイベントコンソールで受け取れる（ID 00004840）", "P-11"),
        prow("PS-PFM-11", "アラーム", MGR, "バインドするエージェント", "UA1ap01・UA1ap02・UA1db01", "同上「バインドするエージェント」", "「保存してバインド」", "", "P-12"),
    ],
}

NNMS = {
    "name": "NNMi", "desc": "JP1/NNMi の画面・SNMP・検出・EG for NNMi（JP1 イベントへの変換）。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        prow("PS-NNM-01", "画面", NNM, "system ユーザーのパスワード", "nnmpass", "インストール時に入力（6 文字以上）", "setup の途中で入力", "NNMi コンソールのログインに使う", "B-05"),
        prow("PS-NNM-02", "画面", "opepc01", "NNMi コンソールの URL", "http://nnmi01/nnm/", "運用 PC のブラウザ", "－", "80/tcp（PS-FW-19）", "N-03"),
        prow("PS-NNM-03", "SNMP", NNM, "SNMP コミュニティ文字列", "jp1-ro（読み取り専用）", "NNMi「設定」→「通信の設定（SNMP コミュニティ文字列）」", "「追加」", "機器側の設定と同じ値をネットワーク担当から聞く", "N-04"),
        prow("PS-NNM-04", "検出", NNM, "検出のシード", "core-sw01", "NNMi「設定」→「検出の設定」", "「追加」", "検出を始める起点。つながる機器を順にたどる", "N-05"),
        prow("PS-NNM-05", "検出", NNM, "自動検出", "有効", "同上「自動検出を有効にする（シードとつながる機器も探す）」", "「設定を保存して、いま検出する」", "", "N-05"),
        prow("PS-NNM-06", "検出", NNM, "検出される機器", "core-sw01・acc-sw01・acc-sw02・fw01（4 台）", "NNMi「ノード」", "－", "", "N-06"),
        prow("PS-NNM-07", "EG", NNM, "JP1 イベントへの変換", "有効", "「JP1/IM3 - EG for NNMi」の画面", "「保存」", "", "N-07"),
        prow("PS-NNM-08", "EG", NNM, "変換する重大度", "Critical・Major・Minor", "同上「変換する重大度」", "「保存」", "既定は Critical・Major。インターフェイス障害（Minor）も対象に入れる", "N-07"),
    ],
}

OPS = {
    "name": "運用", "desc": "バックアップと停止・起動の順番。", "cols": P_COLS, "widths": P_W, "value_cols": (5,), "code": (7,),
    "rows": [
        prow("PS-OPS-01", "バックアップ", MGR, "保存先", "/root/backup", "－", "mkdir -p /root/backup", "本番では別サーバー・バックアップ製品に退避する", "F-01"),
        prow("PS-OPS-02", "バックアップ", MGR, "ジョブ定義", "/root/backup/ajs_SALES.txt", "－", "ajsprint /SALES > /root/backup/ajs_SALES.txt", "ajsdefine でそのまま戻せる", "F-02"),
        prow("PS-OPS-03", "バックアップ", MGR, "共通定義", "/root/backup/jbsgetcnf.txt", "－", "jbsgetcnf > /root/backup/jbsgetcnf.txt", "戻すときは jbssetcnf", "F-03"),
        prow("PS-OPS-04", "バックアップ", MGR, "権限・マッピング", "/root/backup/JP1_UserLevel、/root/backup/jp1BsUmap.conf", "－", f"cp {UL} {UM} /root/backup/", "", "F-04"),
        prow("PS-OPS-05", "停止", MGR, "停止の順番", "jco_spmd_stop → jajs_spmd_stop → jpcwstop → jpcspm stop -key all → jbs_spmd_stop", "－", "－", "上位の製品から止め、最後に JP1/Base", "F-06"),
        prow("PS-OPS-06", "起動", MGR, "起動の順番（自動起動）", "JP1/Base → AJS3・IM - Manager → PFM - Manager → Web Console", "各製品の自動起動スクリプト", "－", "再起動後、すべて起動しているかを確認する", "F-08"),
    ],
}

PARAM_SPEC = {
    "title": "JP1編 パラメータシート", "subtitle": "JP1 演習ラボの設定値の一覧。構築手順書の「パラメータ参照」列の ID と対応しています。", "env": ENV,
    "howto": "1. まず「ホスト一覧」「ポート」で全体を確認する。\n2. 環境に合わせて黄色の列を書き換える（演習環境ではそのまま）。\n3. 構築手順書の「パラメータ参照」列の ID で、この表の値を引く。",
    "related": "JP1編_構築手順書.xlsx／JP1①〜④の解説資料／JP1 演習サンドボックス", "idex": "PS-BASE-04",
    "sheets": [HOSTS, OS, PP, FW, BASE, AJS, JOBS, IM, PFM, NNMS, OPS],
}
for sh in PARAM_SPEC["sheets"]:
    sh.setdefault("center", (1, 9) if sh.get("cols") == P_COLS else (1,))

# ================= 構築手順書 =================
def S(item, host, kind, op, where="", key="", val="", ref="", check="", expect="", note="", user="root", run=None, inp=None, notest=False, valcode=False):
    d = dict(item=item, host=host, kind=kind, op=op, where=where, key=key, val=val, ref=ref, check=check, expect=expect, note=note, user=user, valcode=valcode)
    if run is not None: d["run"] = run
    if inp is not None: d["inp"] = inp
    if notest: d["notest"] = True
    return d

A3 = "ap01\nap02\ndb01"
FWMGR = ["20098-20099", "20238-20246", "20115", "20305-20306", "20600", "20702-20703", "22285-22286", "22350", "20358"]

PRE = {
    "id": "PRE", "sheet": "00_事前確認", "name": "事前確認（OS・名前解決・時刻）",
    "summary": "JP1 を入れる前に、OS・ホスト名・名前解決・時刻・ジョブ用の OS ユーザーが揃っているかを確認します。ここで問題があると、あとの工程で原因の切り分けが難しくなります。",
    "missions": "（B-1 の前）", "hosts": "jp1mgr01・ap01・ap02・db01・nnmi01", "pre": "全サーバーに RHEL 9.4 が入り、ネットワークにつながっていること。",
    "after": "全サーバーで、お互いのホスト名が引け、時刻が同期している。", "rollback": "確認だけなので不要。",
    "steps": [
        "サーバーへのログイン",
        S("サーバーに root でログイン", "全サーバー", "画面", "演習環境：ターミナル上部のボタンでサーバーを切り替える\n本番：ssh で各サーバーに接続し、sudo -i で root になる", key="ユーザー", val="root", ref="PS-OS-02", check="プロンプトを見る", expect="[root@jp1mgr01 ~]# のように # で終わる", notest=True),
        S("OS のバージョンを確認", "全サーバー", "確認", "cat /etc/redhat-release", ref="PS-OS-01", check="表示を見る", expect="Red Hat Enterprise Linux release 9.4", run=[MGR] + AGTS + [NNM]),
        S("ホスト名と IP アドレスを確認", "全サーバー", "確認", "hostnamectl\nip -br a", ref="PS-HOST-01〜05", check="Static hostname と ens192 の IP", expect="ホスト一覧の値と同じ（例：jp1mgr01／10.10.10.11/24）", run=[MGR] + AGTS + [NNM]),
        "名前解決と時刻",
        S("全ホストの名前を引けるか確認", "全サーバー", "確認", "getent hosts jp1mgr01\ngetent hosts ap01\ngetent hosts ap02\ngetent hosts db01\ngetent hosts nnmi01", ref="PS-OS-05\nPS-HOST-01〜05\nPS-HOST-07", check="表示された IP", expect="5 台ともホスト一覧の IP が返る", note="JP1 は通信相手をホスト名で指定する。引けないと認証・転送・ジョブ投入がすべて失敗する", run=[MGR] + AGTS + [NNM]),
        S("タイムゾーンを確認", "全サーバー", "確認", "timedatectl", ref="PS-OS-03", check="Time zone の行", expect="Asia/Tokyo (JST, +0900)", run=[MGR]),
        S("NTP と同期しているか確認", "全サーバー", "確認", "chronyc sources", where="/etc/chrony.conf", key="server", val="ntp1.lab.local iburst", ref="PS-OS-04\nPS-HOST-08", check="行頭の記号", expect="^* の行がある（同期中）", note="ずれていると、イベントの時刻やジョブの予定時刻が狂う", run=[MGR]),
        "ジョブ用の OS ユーザーと媒体",
        S("ジョブ実行用の OS ユーザーを確認", A3, "確認", "id batch", ref="PS-OS-06", check="表示を見る", expect="uid=…(batch) が表示される", note="ない場合は useradd batch で作る（本番では業務ごとにユーザーを分ける）", run=AGTS),
        S("提供媒体の場所と手順を確認", "jp1mgr01", "確認", "cat /media/jp1/README.txt", ref="PS-OS-07", check="表示を見る", expect="インストール方法（/media/jp1/X64LIN/setup /media/jp1）が書かれている", run=[MGR]),
        S("（本番のみ）JP1 のコマンドに PATH を通す", "全サーバー", "編集", "echo 'export PATH=$PATH:/opt/jp1base/bin:/opt/jp1ajs2/bin:/opt/jp1cons/bin:/opt/jp1imm/bin:/opt/jp1pc/tools:/opt/jp1pcwebcon/tools:/opt/OV/bin' >> ~/.bash_profile\nsource ~/.bash_profile", where="~/.bash_profile", key="PATH", val="（左のパスを追加）", ref="PS-OS-08", check="which jbs_spmd_status", expect="/opt/jp1base/bin/jbs_spmd_status", note="演習環境ではコマンド名だけで動くので不要。インストール後に実施してもよい", notest=True),
    ],
}

B = {
    "id": "B", "sheet": "01_B_インストール", "name": "製品のインストールとファイアウォール",
    "summary": "マネージャー・エージェント・NNMi サーバーに JP1 の製品を入れ、firewalld で JP1 のポートを開けます。",
    "missions": "B-1〜B-4", "hosts": "jp1mgr01・ap01・ap02・db01・nnmi01", "pre": "00_事前確認がすべて OK。", "dep": "PRE",
    "after": "全サーバーに製品が入り、JP1 のポートが開いている（製品はまだ起動していない）。", "rollback": "製品：インストーラーでアンインストール。FW：firewall-cmd --permanent --remove-port=… → --reload",
    "steps": [
        "マネージャー（jp1mgr01）",
        S("インストーラーを起動", MGR, "コマンド", "/media/jp1/X64LIN/setup /media/jp1", ref="PS-OS-07", check="画面を見る", expect="製品の一覧（番号・製品名・版）が表示され、番号の入力を求められる", run=[MGR], inp=["1,2,4,5,6,8"]),
        S("インストールする製品の番号を入力", MGR, "コマンド", "1,2,4,5,6,8", key="製品の番号", val="1,2,4,5,6,8", ref="PS-PP-01〜06", check="完了メッセージ", expect="Base・AJS3 - Manager・IM3 - Manager・PFM - Manager・Web Console・Agent Option for Platform がインストールされる", note="前の手順の入力として実行する（演習環境では 1 行前の setup に続けて入力）", notest=True),
        S("インストール結果を確認", MGR, "確認", "/media/jp1/X64LIN/setup /media/jp1", check="一覧の右端", expect="入れた 6 製品に「インストール済み」と出る（確認したら何も入れずに終える）", notest=True),
        "業務サーバー（ap01・ap02・db01）",
        S("エージェントの製品をインストール", A3, "コマンド", "/media/jp1/X64LIN/setup /media/jp1\n（番号の入力で）1,3,7,8", key="製品の番号", val="1,3,7,8", ref="PS-PP-07〜10", check="完了メッセージ", expect="Base・AJS3 - Agent・PFM - Base・Agent Option for Platform がインストールされる", note="3 台とも同じ作業", run=AGTS, inp=["1,3,7,8"]),
        "ネットワーク監視サーバー（nnmi01）",
        S("NNMi 関連の製品をインストール", NNM, "コマンド", "/media/jp1/X64LIN/setup /media/jp1\n（番号の入力で）1,9,10\n（system のパスワードの入力で）nnmpass", key="製品の番号\nsystem のパスワード", val="1,9,10\nnnmpass", ref="PS-PP-11〜13\nPS-NNM-01", check="完了メッセージ", expect="Base・NNMi・EG for NNMi がインストールされる", note="EG for NNMi は NNMi と Base が前提。パスワードは 6 文字以上", run=[NNM], inp=["1,9,10", "nnmpass"]),
        "ファイアウォール",
        S("マネージャーのポートを開ける", MGR, "コマンド", "\n".join(f"firewall-cmd --permanent --add-port={p}/tcp" for p in FWMGR) + "\nfirewall-cmd --reload", where="firewalld（public ゾーン）", key="許可するポート", val="20098-20099, 20238-20246, 20115, 20305-20306, 20600, 20702-20703, 22285-22286, 22350, 20358（tcp）", ref="PS-FW-01〜09", check="firewall-cmd --list-ports", expect="左の 9 つがすべて表示される", note="--permanent だけでは反映されない。最後に --reload", run=[MGR]),
        S("業務サーバーのポートを開ける", A3, "コマンド", "\n".join(f"firewall-cmd --permanent --add-port={p}/tcp" for p in ["20098", "20238", "20242", "20306", "20600"]) + "\nfirewall-cmd --reload", where="firewalld（public ゾーン）", key="許可するポート", val="20098, 20238, 20242, 20306, 20600（tcp）", ref="PS-FW-10〜14", check="firewall-cmd --list-ports", expect="20098/tcp 20238/tcp 20242/tcp 20306/tcp 20600/tcp", note="3 台とも", run=AGTS),
        S("NNMi サーバーのポートを開ける", NNM, "コマンド", "\n".join(f"firewall-cmd --permanent --add-port={p}/tcp" for p in ["20098", "20238", "20306", "20600", "80"]) + "\nfirewall-cmd --reload", where="firewalld（public ゾーン）", key="許可するポート", val="20098, 20238, 20306, 20600, 80（tcp）", ref="PS-FW-15〜19", check="firewall-cmd --list-ports", expect="5 つが表示される", run=[NNM]),
    ],
}

SB = {
    "id": "S", "sheet": "02_S_JP1Base", "name": "JP1/Base（認証サーバ・JP1 ユーザー・ユーザーマッピング）",
    "summary": "jp1mgr01 を認証サーバにして JP1 ユーザーと権限を登録し、ほかのサーバーから認証サーバを指します。最後に、ジョブを動かす OS ユーザーへのマッピングを設定します。",
    "missions": "S-1〜S-3", "hosts": "jp1mgr01・ap01・ap02・db01・nnmi01", "pre": "01_B が完了（製品とポート）。", "dep": "B",
    "after": "JP1 ユーザー jp1admin・ope01 で認証でき、ジョブを batch（業務サーバー）・root（マネージャー）で実行できる。", "rollback": "ユーザー：jbsrmuser。マッピング：該当行を消して jbsmkumap。",
    "steps": [
        "認証サーバ（jp1mgr01）",
        S("JP1/Base を起動", MGR, "コマンド", "/etc/opt/jp1base/jbs_start\njbs_spmd_status", check="jbs_spmd_status の表示", expect="JP1/Base の各プロセスが「稼働中」（KAVB3690-I など）", run=[MGR]),
        S("認証サーバを自分自身に設定", MGR, "コマンド", "jbssetusrsrv jp1mgr01", where="JP1/Base の共通定義", key="認証サーバ", val=MGR, ref="PS-BASE-01", check="jbslistsrv", expect="jp1mgr01 が「稼働中」", note="ホスト名で指定（IP アドレスは不可）", run=[MGR]),
        S("管理者の JP1 ユーザーを登録", MGR, "コマンド", "jbsadduser -p jp1pass jp1admin", where="認証サーバ", key="JP1 ユーザー名／パスワード", val="jp1admin／jp1pass", ref="PS-BASE-02", check="jbslistuser", expect="jp1admin が一覧に出る", note="-p を付けないとパスワードを 2 回聞かれる。本番ではコマンド履歴に残さないよう -p は使わない", run=[MGR]),
        S("オペレーターの JP1 ユーザーを登録（任意）", MGR, "コマンド", "jbsadduser -p jp1pass ope01", where="認証サーバ", key="JP1 ユーザー名／パスワード", val="ope01／jp1pass", ref="PS-BASE-03", check="jbslistuser", expect="ope01 が一覧に出る", run=[MGR]),
        S("JP1 ユーザーの権限を書く", MGR, "編集", f'echo "jp1admin:*=JP1_AJS_Admin,JP1_Console_Admin" >> {UL}\necho "ope01:*=JP1_AJS_Operator,JP1_Console_Operator" >> {UL}', where=UL, key="追記する行", val="jp1admin:*=JP1_AJS_Admin,JP1_Console_Admin\nope01:*=JP1_AJS_Operator,JP1_Console_Operator", valcode=True, ref="PS-BASE-04\nPS-BASE-05", check=f"cat {UL}", expect="末尾に 2 行が入っている", note="vi で書いてもよい。書式「ユーザー名:資源グループ=権限,権限」", run=[MGR]),
        S("権限を反映", MGR, "コマンド", "jbsaclreload\njbslistacl", check="jbslistacl の表示", expect="jp1admin に JP1_AJS_Admin・JP1_Console_Admin が付いている", note="書いただけでは反映されない", run=[MGR]),
        "ほかのサーバー（ap01・ap02・db01・nnmi01）",
        S("JP1/Base を起動", "ap01\nap02\ndb01\nnnmi01", "コマンド", "/etc/opt/jp1base/jbs_start", check="jbs_spmd_status", expect="稼働中", run=AGTS + [NNM]),
        S("認証サーバに jp1mgr01 を指定", "ap01\nap02\ndb01\nnnmi01", "コマンド", "jbssetusrsrv jp1mgr01\njbslistsrv", key="認証サーバ", val=MGR, ref="PS-BASE-01", check="jbslistsrv", expect="jp1mgr01 が「稼働中」", note="「接続できません」なら jp1mgr01 の 20240/tcp（PS-FW-02）と名前解決を確認", run=AGTS + [NNM]),
        "ユーザーマッピング",
        S("業務サーバーのマッピングを書く", A3, "編集", f'echo "jp1admin:jp1mgr01:batch" >> {UM}', where=UM, key="追記する行", val="jp1admin:jp1mgr01:batch", valcode=True, ref="PS-BASE-06", check=f"cat {UM}", expect="末尾に 1 行入っている", note="書式「JP1ユーザー:要求元ホスト:OSユーザー」。3 台とも", run=AGTS),
        S("業務サーバーのマッピングを反映", A3, "コマンド", "jbsmkumap\njbsgetumap", check="jbsgetumap", expect="jp1admin:jp1mgr01:batch が表示される", run=AGTS),
        S("マネージャーのマッピングを書く", MGR, "編集", f'echo "jp1admin:*:root" >> {UM}\necho "ope01:*:root" >> {UM}', where=UM, key="追記する行", val="jp1admin:*:root\nope01:*:root", valcode=True, ref="PS-BASE-07\nPS-BASE-08", check=f"cat {UM}", expect="末尾に 2 行入っている", note="View のログインと自動アクションに必要", run=[MGR]),
        S("マネージャーのマッピングを反映", MGR, "コマンド", "jbsmkumap\njbsgetumap", check="jbsgetumap", expect="jp1admin:*:root と ope01:*:root が表示される", run=[MGR]),
    ],
}

JB = {
    "id": "J", "sheet": "03_J_AJS3", "name": "JP1/AJS3（ジョブ管理）",
    "summary": "AJS3 を自動起動にし、実行エージェントを登録します。運用 PC の AJS3 - View でジョブネットを定義し、即時実行で動作を確かめてから、平日 22:00 の計画実行で登録します。",
    "missions": "J-1〜J-6、J-8", "hosts": "jp1mgr01・ap01・ap02・db01・運用 PC", "pre": "02_S が完了（認証・マッピング）。", "dep": "S",
    "after": "DAILY_SALES が平日 22:00 に自動で実行され、ORDER_IMPORT はファイルが届いたら動く。", "rollback": "ジョブネット：登録解除 → 削除。実行エージェント：ajsagtdel。",
    "steps": [
        "起動と自動起動",
        S("自動起動を有効にする", "jp1mgr01\nap01\nap02\ndb01", "編集", "sed -i 's|^#/opt/jp1ajs2/bin/jajs_spmd|/opt/jp1ajs2/bin/jajs_spmd|' /etc/opt/jp1ajs2/jajs_start", where="/etc/opt/jp1ajs2/jajs_start", key="起動の行", val="/opt/jp1ajs2/bin/jajs_spmd（先頭の # を外す）", valcode=True, ref="PS-AJS-01", check="grep jajs_spmd /etc/opt/jp1ajs2/jajs_start", expect="行頭に # がない /opt/jp1ajs2/bin/jajs_spmd の行がある", note="vi で # を消してもよい", run=[MGR] + AGTS),
        S("AJS3 を起動", "jp1mgr01\nap01\nap02\ndb01", "コマンド", "jajs_spmd\njajs_spmd_status", check="jajs_spmd_status", expect="すべてのプロセスが稼働中", note="JP1/Base が先に起動している必要がある", run=[MGR] + AGTS),
        "実行エージェント（jp1mgr01）",
        S("実行エージェントを登録", MGR, "コマンド", "ajsagtadd -a AP01 -s ap01\najsagtadd -a AP02 -s ap02\najsagtadd -a DB01 -s db01", key="実行エージェント名 → ホスト", val="AP01 → ap01\nAP02 → ap02\nDB01 → db01", ref="PS-AJS-03〜05", check="ajsagtshow", expect="3 つが登録されている", run=[MGR]),
        S("実行エージェントの状態を確認", MGR, "確認", "ajsagtshow", check="状態の列", expect="AP01・AP02・DB01 が Normal", note="Disconnect なら、エージェントの AJS3 の起動と 20242/tcp（PS-FW-12）を確認", run=[MGR]),
        "AJS3 - View（運用 PC）",
        S("AJS3 - View をインストール", "opepc01", "画面", "デスクトップ →「プログラムのインストール」→ JP1/AJS3 - View を選んで「インストール」", key="製品", val="JP1/AJS3 - View", ref="PS-PP-14\nPS-HOST-06", check="「運用 PC のアプリ」", expect="AJS3 - View が「インストール済み」", user="operator"),
        S("AJS3 - View にログイン", "opepc01", "画面", "AJS3 - View を開く →「JP1/AJS3 - View ログイン」画面で入力 →「ログイン」", where="ログイン画面", key="JP1 ユーザー名\nパスワード\n接続ホスト名", val="jp1admin\njp1pass\njp1mgr01", ref="PS-AJS-06\nPS-BASE-02", check="画面", expect="左に「ユニットのツリー」（AJSROOT1）が表示される", note="失敗したらメッセージを読む：接続できない（20244/ポート・名前解決）／パスワード違い／権限なし（JP1_UserLevel）／マッピングなし", user="operator"),
        "ジョブネットの定義（DAILY_SALES）",
        S("ジョブグループを作成", "opepc01", "画面", "ツリーで AJSROOT1 を選ぶ →「新規作成」→ 種類「ジョブグループ」→ 入力 →「作成」", where="AJSROOT1 の画面", key="ユニット名\nコメント", val="SALES\n営業", ref="PS-AJS-02\nPS-AJS-07", check="ツリー", expect="AJSROOT1 の下に SALES ができる", user="operator"),
        S("ルートジョブネットを作成", "opepc01", "画面", "ツリーで SALES を選ぶ →「新規作成」→ 種類「ジョブネット」→ 入力 →「作成」", where="SALES の画面", key="ユニット名\nコメント", val="DAILY_SALES\n日次売上", ref="PS-AJS-10", check="ツリー", expect="SALES の下に DAILY_SALES ができる", user="operator"),
        S("ジョブ EXTRACT を追加", "opepc01", "画面", "DAILY_SALES →「定義（ジョブネットエディター）」→「＋ ジョブを追加」→ 入力 →「保存」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\nスクリプトファイル名\n先行ジョブ", val="EXTRACT\nUNIX ジョブ\nAP01\n/opt/batch/extract.sh\n（なし）", ref="PS-JOB-01", check="ジョブの一覧", expect="EXTRACT が追加される", note="スクリプトは実行先のフルパス。実行ユーザーは空（マッピング先 batch で動く）", user="operator"),
        S("ジョブ AGGREGATE を追加", "opepc01", "画面", "「＋ ジョブを追加」→ 入力 →「保存」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\nスクリプトファイル名\n先行ジョブ", val="AGGREGATE\nUNIX ジョブ\nAP02\n/opt/batch/aggregate.sh\nEXTRACT", ref="PS-JOB-02", check="図", expect="EXTRACT → AGGREGATE の矢印が引かれる", user="operator"),
        S("ジョブ REPORT を追加", "opepc01", "画面", "「＋ ジョブを追加」→ 入力 →「保存」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\nスクリプトファイル名\n先行ジョブ", val="REPORT\nUNIX ジョブ\nAP01\n/opt/batch/report.sh\nAGGREGATE", ref="PS-JOB-03", check="図", expect="AGGREGATE → REPORT の矢印", user="operator"),
        S("ジョブ BACKUP を追加", "opepc01", "画面", "「＋ ジョブを追加」→ 入力 →「保存」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\nスクリプトファイル名\n先行ジョブ", val="BACKUP\nUNIX ジョブ\nDB01\n/opt/batch/backup_db.sh\n（なし）", ref="PS-JOB-04", check="図", expect="BACKUP が矢印なしで並ぶ（ほかと並行して動く）", note="先行ジョブは前に作ったジョブが初期選択されるので、必ず（なし）に直す", user="operator"),
        "即時実行で動作確認",
        S("即時実行で登録", "opepc01", "画面", "DAILY_SALES →「監視（ジョブネットモニター）」→「実行登録（即時実行）」", key="実行登録", val="即時実行", check="ジョブネットモニター", expect="ジョブが順に「実行中」→「正常終了」（緑）に変わる", note="コマンドなら jp1mgr01 で ajsentry -n /SALES/DAILY_SALES。演習環境は「+10 分」で時計を進める", user="operator"),
        S("4 つのジョブの正常終了を確認", "opepc01", "確認", "ジョブネットモニターで各ジョブを押す →「実行結果詳細」", check="状態・戻り値・標準出力", expect="4 ジョブとも「正常終了」・戻り値 0", note="起動失敗はマッピング・ポート、異常終了はスクリプトの中身を疑う", user="operator"),
        "カレンダーとスケジュール",
        S("運用日・休業日を設定", "opepc01", "画面", "ツリーで SALES を選ぶ →「カレンダー（このジョブグループの運用日・休業日）」を開く → 曜日をチェック →「カレンダーを保存」", where="SALES のカレンダー", key="運用日（チェックする曜日）\n休業日にする日付", val="月・火・水・木・金（日・土は外す）\n（任意）2026-12-31,2027-01-01", ref="PS-AJS-08\nPS-AJS-09", check="カレンダーの表示", expect="日・土のチェックが外れている", user="operator"),
        S("スケジュールを定義", "opepc01", "画面", "DAILY_SALES →「スケジュール」タブ → 入力 →「スケジュールを保存」", where="スケジュール定義", key="開始日\n開始時刻\n処理サイクル\n休業日の扱い", val="（今日の日付）\n22:00\n1 日ごと\n休業日は実行しない", ref="PS-AJS-11〜13", check="「この先の実行予定（シミュレーション）」", expect="平日の 22:00 だけが並び、土日が飛ばされている", user="operator"),
        S("即時実行の登録を解除", "opepc01", "画面", "「監視（ジョブネットモニター）」→「登録解除」", check="表示", expect="「登録を解除しました」", note="即時実行で登録したままだと計画実行で登録できない", user="operator"),
        S("計画実行で登録", "opepc01", "画面", "「監視（ジョブネットモニター）」→「実行登録（計画実行）」", key="実行登録", val="計画実行", ref="PS-AJS-14", check="ツリーの「次回の予定」", expect="次の平日 22:00 が表示される", note="コマンドなら ajsentry /SALES/DAILY_SALES（-n なし）", user="operator"),
        S("22:00 に自動で始まるか確認", "opepc01", "確認", "演習環境：「次の予定まで」で時計を進める\n本番：翌朝に実行結果を確認する", check="ジョブネットモニターの世代", expect="開始 22:00 の世代が「正常終了」", user="operator"),
        "ファイル監視とリカバリー（ORDER_IMPORT）",
        S("ジョブネット ORDER_IMPORT を作成", "opepc01", "画面", "ツリーで SALES →「新規作成」→「ジョブネット」→ ユニット名を入力 →「作成」", key="ユニット名", val="ORDER_IMPORT", ref="PS-AJS-15", check="ツリー", expect="SALES の下に ORDER_IMPORT", user="operator"),
        S("ファイル監視ジョブを追加", "opepc01", "画面", "ORDER_IMPORT →「定義（ジョブネットエディター）」→「＋ ジョブを追加」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\n監視するファイル\n先行ジョブ", val="WAIT_ORDER\nファイル監視ジョブ\nAP01\n/data/in/order.csv\n（なし）", ref="PS-JOB-05", check="ジョブの一覧", expect="WAIT_ORDER（ファイル監視ジョブ）", user="operator"),
        S("取込ジョブを追加", "opepc01", "画面", "「＋ ジョブを追加」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\nスクリプトファイル名\n先行ジョブ", val="IMPORT\nUNIX ジョブ\nAP01\n/opt/batch/import.sh\nWAIT_ORDER", ref="PS-JOB-06", check="図", expect="WAIT_ORDER → IMPORT", user="operator"),
        S("リカバリージョブを追加", "opepc01", "画面", "「＋ ジョブを追加」", where="ジョブの定義", key="ユニット名\n種類\n実行エージェント\nスクリプトファイル名\n先行ジョブ", val="RECOVER\nリカバリー UNIX ジョブ\nAP01\n/opt/batch/notify_fail.sh\nIMPORT", ref="PS-JOB-07", check="図", expect="IMPORT → RECOVER", note="先行ジョブが異常終了したときだけ動く", user="operator"),
        S("即時実行して、ファイルを置く", "opepc01\nap01", "コマンド", "（View）ORDER_IMPORT を「実行登録（即時実行）」\n（ap01 で）\necho \"100231,3\" > /data/in/order.csv", key="置くファイル", val="/data/in/order.csv", check="ジョブネットモニター", expect="WAIT_ORDER が「実行中」で待ち、ファイルを置くと正常終了 → IMPORT 正常終了 → RECOVER は「未実行終了」", user="operator / root", notest=True),
    ],
}

IB = {
    "id": "I", "sheet": "04_I_IM3", "name": "JP1/IM3（統合管理・イベント監視・自動アクション）",
    "summary": "IM - Manager のデータベースを作って起動し、IM 構成管理で各サーバーのイベントを集めます。ログの監視、統合オペレーション・ビューアー、ジョブ異常時の自動メールまで設定します。",
    "missions": "I-1〜I-5", "hosts": "jp1mgr01・ap01・運用 PC", "pre": "02_S が完了。I-5 は 03_J の即時実行まで完了。", "dep": "S（I-5 は J も）",
    "after": "全サーバーの重要イベントが jp1mgr01 のイベントコンソールに集まり、ジョブ異常でメールが届く。", "rollback": "自動アクション：無効化・削除。システム階層：外して再反映。",
    "steps": [
        "データベースのセットアップ（jp1mgr01）",
        S("セットアップ情報ファイルを確認", MGR, "確認", "cat /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf", where="/etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf", key="IMDBDIR\nIMDBPORT\nIMDBSIZE", val="/var/opt/jp1imm/database\n20700\nS", ref="PS-IM-01〜04", check="表示", expect="左の 3 項目の値", run=[MGR]),
        S("統合監視 DB を作成", MGR, "コマンド", "/opt/jp1imm/bin/imdb/jcodbsetup -f /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf -q", check="終了メッセージ", expect="正常終了（KNAN11044-I など）", run=[MGR]),
        S("統合監視 DB を有効にする", MGR, "コマンド", "jcoimdef -db ON", key="-db", val="ON", ref="PS-IM-05", check="jcoimdef", expect="統合監視 DB が ON", run=[MGR]),
        S("IM 構成管理 DB を作成", MGR, "コマンド", "/opt/jp1imm/bin/imdb/jcfdbsetup -s -q", check="終了メッセージ", expect="正常終了", note="IM - Manager が停止しているときに実行する", run=[MGR]),
        S("IM 構成管理を有効にする", MGR, "コマンド", "jcoimdef -cf ON", key="-cf", val="ON", ref="PS-IM-06", check="jcoimdef", expect="IM 構成管理が ON", run=[MGR]),
        S("インテリジェント統合管理 DB を作成", MGR, "コマンド", "jimgndbsetup", check="終了メッセージ", expect="正常終了", note="統合オペレーション・ビューアーで使う", run=[MGR]),
        S("IM - Manager を起動", MGR, "コマンド", "/etc/opt/jp1cons/jco_start\njco_spmd_status", check="jco_spmd_status", expect="すべてのプロセスが稼働中", run=[MGR]),
        "IM 構成管理でイベントを集める",
        S("IM - View を入れてログイン", "opepc01", "画面", "「プログラムのインストール」で JP1/IM - View を入れる → 開く →「JP1/IM - View ログイン」で入力 →「ログイン」", key="ユーザー名\nパスワード\n接続ホスト", val="jp1admin\njp1pass\njp1mgr01", ref="PS-PP-15\nPS-IM-07", check="画面", expect="「イベントコンソール」「自動アクション」「IM 構成管理」のタブが出る", user="operator"),
        S("エージェントをシステム階層に追加して反映", "opepc01", "画面", "「IM 構成管理」タブ →「追加するホスト名」に入力 →「エージェントとして追加」を 4 回 →「システム構成を反映」", where="IM 構成管理 → システム階層", key="追加するホスト名", val="ap01\nap02\ndb01\nnnmi01", ref="PS-IM-08\nPS-BASE-09〜10", check="反映結果", expect="4 台とも反映に成功", note="失敗したホストは、JP1/Base の起動と 20306・20600/tcp（PS-FW-13〜14）を確認", user="operator"),
        S("転送設定が入ったか確認", "ap01", "確認", "cat /etc/opt/jp1base/conf/event/servers/default/forward", where="/etc/opt/jp1base/conf/event/servers/default/forward", key="転送先・条件", val="to-upper jp1mgr01\nE.SEVERITY IN Emergency Alert Critical Error Warning", ref="PS-BASE-09〜10", check="表示", expect="左の内容が自動で書かれている", run=["ap01"]),
        S("テストイベントを送る", "ap01", "コマンド", 'jevsend -i 100 -m "転送テスト" -e SEVERITY=Error', check="IM - View の「イベントコンソール」", expect="登録ホスト ap01・重大度 エラー・「転送テスト」のイベントが出る", note="重大度が警告以上のものだけが転送される", run=["ap01"]),
        "ログファイルトラップ（ap01）",
        S("動作定義ファイルを作る", "ap01", "コマンド", "cp /etc/opt/jp1base/conf/logtrap/sample.conf.model /etc/opt/jp1base/conf/logtrap/shop.conf\ncat /etc/opt/jp1base/conf/logtrap/shop.conf", where="/etc/opt/jp1base/conf/logtrap/shop.conf", key="FILETYPE\nACTDEF（エラー）\nACTDEF（警告）", val='SEQ\n<Error>00000111 "ERROR"\n<Warning>00000112 "WARN"', valcode=True, ref="PS-BASE-11〜14", check="cat の表示", expect="左の 3 行がある（必要なら vi で直す）", run=["ap01"]),
        S("ログファイルトラップを起動", "ap01", "コマンド", "jevlogstart -f /etc/opt/jp1base/conf/logtrap/shop.conf /var/log/shop/app.log\njevlogstat", key="監視するログ", val="/var/log/shop/app.log", ref="PS-BASE-15", check="jevlogstat", expect="監視中のトラップが表示される", note="本番では起動時の定義にも登録して、再起動後も自動で監視を始める", run=["ap01"]),
        S("ERROR の行を書いて確認", "ap01", "コマンド", 'echo "2026-11-30 10:12:03 ERROR payment timeout id=100245" >> /var/log/shop/app.log', check="イベントコンソール", expect="ID 00000111・重大度 エラーのイベントが届く", run=["ap01"]),
        S("対処状況を「処理済み」にする", "opepc01", "画面", "イベントコンソールでそのイベントのメッセージを押す →「イベント詳細」→ 対処状況「処理済み」", key="対処状況", val="処理済み", check="一覧", expect="対処状況が「処理済み」になる", user="operator"),
        "統合オペレーション・ビューアー",
        S("ツリーを作る", MGR, "コマンド", "jddcreatetree\njddupdatetree", check="終了メッセージ", expect="正常終了", note="IM 構成管理の反映が終わってから", run=[MGR]),
        S("ブラウザでログイン", "opepc01", "画面", "ブラウザで URL を開く → ユーザー名・パスワードを入力 →「ログイン」", key="URL\nユーザー名\nパスワード", val="http://jp1mgr01:20703/login\njp1admin\njp1pass", ref="PS-IM-09", check="画面", expect="「システムの構成」ツリーと「重要イベント」が表示される", note="開けないときは 20703/tcp（PS-FW-06）と IM - Manager の起動を確認", user="operator"),
        "ジョブ異常時の自動メール",
        S("SMTP サーバーを設定", MGR, "編集", "sed -i 's/^SMTPServer=$/SMTPServer=mail.lab.local/' /etc/opt/jp1imm/conf/jimmail/jimmail.conf\ngrep ^SMTP /etc/opt/jp1imm/conf/jimmail/jimmail.conf", where="/etc/opt/jp1imm/conf/jimmail/jimmail.conf", key="SMTPServer\nSMTPPort\nFromMailAddress", val="mail.lab.local\n25（既定）\njp1-alert@lab.local（既定）", ref="PS-IM-10〜12\nPS-HOST-09", check="grep の表示", expect="SMTPServer=mail.lab.local", run=[MGR]),
        S("テストメールを送る", MGR, "コマンド", "jimmail -to ops@lab.local -s テスト -b テスト", check="受信箱（ops@lab.local）", expect="件名「テスト」が届く", run=[MGR]),
        S("自動アクションを追加", "opepc01", "画面", "IM - View →「自動アクション」→「自動アクションを追加」→ 入力 →「追加」", where="自動アクションの定義", key="名前\nイベント ID\n実行ホスト\n実行する JP1 ユーザー\nコマンド", val='異常時にメール\n00004107\njp1mgr01\njp1admin\njimmail -to ops@lab.local -s "JP1 障害通知 $EVHOST" -b "$EVMSG"', ref="PS-IM-13〜18", check="一覧", expect="「有効」で 1 行追加される", note="00004107 はジョブの異常終了。イベント ID は 16 進で書く", user="operator"),
        S("ジョブを異常終了させて確認", "ap02\nopepc01", "コマンド", "（ap02 で）mv /etc/batch/aggregate.conf /tmp/\n（View）DAILY_SALES を即時実行\n（確認後、ap02 で）mv /tmp/aggregate.conf /etc/batch/", check="受信箱・「アクション結果」", expect="件名「JP1 障害通知 …」のメールが届く。アクション結果が正常", note="確認が終わったら必ず設定ファイルを戻す", user="root / operator", notest=True),
    ],
}

PB = {
    "id": "P", "sheet": "05_P_PFM", "name": "JP1/PFM（性能監視）",
    "summary": "PFM - Manager と Web Console を起動し、業務サーバーのエージェントをつなぎます。アラームテーブルで CPU・メモリー・ディスクのしきい値を決めて割り当て、高負荷で JP1 イベントが出ることを確かめます。",
    "missions": "P-1〜P-4", "hosts": "jp1mgr01・ap01・ap02・db01・運用 PC", "pre": "01_B が完了。P-4 は 04_I の反映まで完了。", "dep": "B（P-4 は I も）",
    "after": "3 台の性能が Web Console で見え、しきい値を超えると JP1/IM にイベントが届く。", "rollback": "バインド解除、テーブル削除。接続先は jpcconf mgrhost define で戻す。",
    "steps": [
        "マネージャー（jp1mgr01）",
        S("PFM - Manager を起動", MGR, "コマンド", "jpcspm start -key all", check="jpctool service list", expect="PFM のサービスが Active", run=[MGR]),
        S("Web Console を起動", MGR, "コマンド", "jpcwstart", check="ブラウザで開けるか（次の手順）", expect="エラーなく戻る", run=[MGR]),
        S("サービスの一覧を確認", MGR, "確認", "jpctool service list", check="Status の列", expect="Active", run=[MGR]),
        S("Web Console にログイン", "opepc01", "画面", "ブラウザで URL を開く → ユーザー名を入力 →「ログイン」", key="URL\nユーザー名\nパスワード", val="http://jp1mgr01:20358/PFMWebConsole/login.do\nADMINISTRATOR\n（空）", ref="PS-PFM-01〜02", check="画面", expect="「エージェント」「アラーム」「イベント」「レポート」が出る", note="本番では ADMINISTRATOR に必ずパスワードを設定する", user="operator"),
        "エージェント（ap01・ap02・db01）",
        S("PFM のサービスを止める", A3, "コマンド", "jpcspm stop -key all", check="終了メッセージ", expect="停止した", note="接続先は止めた状態でないと変えられない", run=AGTS),
        S("接続先のマネージャーを設定", A3, "コマンド", "jpcconf mgrhost define -host jp1mgr01\njpcconf mgrhost display", key="接続先", val=MGR, ref="PS-PFM-03", check="jpcconf mgrhost display", expect="jp1mgr01", run=AGTS),
        S("PFM のサービスを起動", A3, "コマンド", "jpcspm start -key all", check="Web Console の「エージェント」", expect="エラーなく起動する", run=AGTS),
        S("エージェントがつながったか確認", "opepc01", "確認", "Web Console →「エージェント」", key="サービス ID", val="UA1ap01・UA1ap02・UA1db01", ref="PS-PFM-04", check="状態の列", expect="3 つとも「稼働中」", note="「接続なし」なら接続先の設定と 22285/tcp（PS-FW-07）を確認", user="operator"),
        "アラームテーブル",
        S("テンプレートをコピー", "opepc01", "画面", "Web Console →「アラーム」→ テンプレートを選ぶ →「コピーして作るテーブル名」に入力 →「コピー」", key="コピー元\nテーブル名", val="PFM UNIX Template Alarms 09.10\nLAB_UNIX", ref="PS-PFM-05〜06", check="アラームテーブルの一覧", expect="LAB_UNIX ができる", note="テンプレートそのものは編集できない", user="operator"),
        S("しきい値を確認・設定", "opepc01", "画面", "LAB_UNIX を選ぶ → 監視項目ごとに警告・異常を入力", where="LAB_UNIX の監視項目", key="CPU Usage\nMemory Used\nDisk Space", val="警告 80／異常 90\n警告 85／異常 95\n警告 85／異常 95", ref="PS-PFM-07〜09", check="表示", expect="左の値", user="operator"),
        S("JP1 イベントの発行を有効にする", "opepc01", "画面", "「アラームの状態が変わったら JP1 イベントを発行する」にチェック", key="JP1 イベントの発行", val="有効", ref="PS-PFM-10", check="チェック", expect="チェックが入っている", user="operator"),
        S("エージェントにバインド", "opepc01", "画面", "「バインドするエージェント」で 3 つをチェック →「保存してバインド」", key="バインドするエージェント", val="UA1ap01\nUA1ap02\nUA1db01", ref="PS-PFM-11", check="エージェントの一覧", expect="3 つのアラームテーブルの列が LAB_UNIX", user="operator"),
        "高負荷の検知（db01）",
        S("負荷ツールを入れて CPU に負荷をかける", "db01", "コマンド", "dnf install -y stress-ng\nstress-ng --cpu 2 --timeout 10m", check="Web Console の「イベント」", expect="db01 の CPU Usage が警告 → 異常（EXCEPTION）", note="性能データは 1 分ごと。演習環境は「+10 分」で時計を進める", run=["db01"]),
        S("JP1/IM で受け取ったか確認", "opepc01", "確認", "IM - View →「イベントコンソール」", check="一覧", expect="db01 から ID 00004840・重大度 エラーのイベント", note="届かないときは「JP1 イベントを発行する」と、db01 の転送設定（I-08 の反映）を確認", user="operator"),
    ],
}

NB = {
    "id": "N", "sheet": "06_N_NNMi", "name": "JP1/NNMi（ネットワーク監視）",
    "summary": "NNMi を起動し、SNMP でスイッチやファイアウォールを検出します。EG for NNMi で、インシデントを JP1 イベントに変えて JP1/IM に送ります。",
    "missions": "N-1・N-2", "hosts": "nnmi01・運用 PC", "pre": "01_B が完了。N-2 は 04_I の反映まで完了。", "dep": "B（N-2 は I も）",
    "after": "4 台の機器が検出され、ポート障害が JP1/IM のイベントコンソールに出る。", "rollback": "変換を無効にする。シード・コミュニティを削除。",
    "steps": [
        S("NNMi を起動", NNM, "コマンド", "ovstart\novstatus -c", check="ovstatus -c", expect="各プロセスが RUNNING", run=[NNM]),
        S("NNMi コンソールにログイン", "opepc01", "画面", "ブラウザで URL を開く → 入力 →「ログイン」", key="URL\nユーザー名\nパスワード", val="http://nnmi01/nnm/\nsystem\nnnmpass", ref="PS-NNM-01〜02", check="画面", expect="「ノード」「インシデント」「設定」が出る", note="開けないときは nnmi01 の 80/tcp（PS-FW-19）", user="operator"),
        S("SNMP コミュニティ文字列を登録", "opepc01", "画面", "「設定」→「通信の設定（SNMP コミュニティ文字列）」→「追加するコミュニティ文字列」に入力 →「追加」", key="コミュニティ文字列", val="jp1-ro", ref="PS-NNM-03", check="一覧", expect="jp1-ro が表示される", user="operator"),
        S("シードを登録して検出", "opepc01", "画面", "「検出の設定」→「シードにするホスト名または IP」に入力 → 追加 →「自動検出を有効にする」にチェック →「設定を保存して、いま検出する」", key="シード\n自動検出", val="core-sw01\n有効", ref="PS-NNM-04〜05", check="「ノード」", expect="core-sw01・acc-sw01・acc-sw02・fw01 の 4 台", note="検出できないときはコミュニティ文字列とシードを確認", user="operator"),
        S("検出された機器を確認", "opepc01", "確認", "「ノード」→ 各ノードのインターフェイス", ref="PS-NNM-06\nPS-HOST-10〜13", check="状態", expect="4 台とも「正常」", user="operator"),
        S("JP1 イベントへの変換を設定", "opepc01", "画面", "「JP1/IM3 - EG for NNMi」の画面 → 変換を有効 →「変換する重大度」をチェック →「保存」", key="変換\n変換する重大度", val="有効\nCritical・Major・Minor", ref="PS-NNM-07〜08", check="表示", expect="「JP1 イベントへの変換を有効にしました」", note="既定は Critical・Major。インターフェイス障害は Minor なので追加する", user="operator"),
        S("ポート障害で確認", "opepc01", "確認", "演習環境：「障害を発生させる」（acc-sw01 Gi1/0/3 のケーブルが抜けた状態）→ 時計を進める\n本番：保守時間に検証用ポートを shutdown する", check="NNMi「インシデント」と IM - View「イベントコンソール」", expect="acc-sw01 の InterfaceDown が両方に出る。戻すと InterfaceUp", note="NNMi は 5 分ごとに機器を確認する", user="operator"),
    ],
}

FB = {
    "id": "F", "sheet": "07_F_運用", "name": "運用（バックアップと停止・起動）",
    "summary": "JP1 の定義をテキストでバックアップし、正しい順番で止めてから再起動し、すべてが自動で上がることを確かめます。構築の最後に実施します。",
    "missions": "F-1・F-2", "hosts": "jp1mgr01", "pre": "03〜06 が完了。", "dep": "J・I・P",
    "after": "定義のバックアップがあり、再起動後に全製品が自動で起動する。", "rollback": "－",
    "steps": [
        "バックアップ",
        S("保存先を作る", MGR, "コマンド", "mkdir -p /root/backup", key="保存先", val="/root/backup", ref="PS-OPS-01", check="ls -ld /root/backup", expect="ディレクトリがある", run=[MGR]),
        S("ジョブ定義を書き出す", MGR, "コマンド", "ajsprint /SALES > /root/backup/ajs_SALES.txt", key="出力先", val="/root/backup/ajs_SALES.txt", ref="PS-OPS-02", check="head /root/backup/ajs_SALES.txt", expect="unit=/SALES… で始まる定義", note="戻すときは ajsdefine", run=[MGR]),
        S("共通定義を書き出す", MGR, "コマンド", "jbsgetcnf > /root/backup/jbsgetcnf.txt", key="出力先", val="/root/backup/jbsgetcnf.txt", ref="PS-OPS-03", check="head /root/backup/jbsgetcnf.txt", expect="[JP1_DEFAULT\\JP1BASE…] などの行", run=[MGR]),
        S("権限とマッピングのファイルをコピー", MGR, "コマンド", f"cp {UL} {UM} /root/backup/\nls -l /root/backup", ref="PS-OPS-04", check="ls -l", expect="4 つのファイルが並ぶ", run=[MGR]),
        "停止と再起動",
        S("上位の製品から止める", MGR, "コマンド", "jco_spmd_stop\njajs_spmd_stop\njpcwstop\njpcspm stop -key all", key="停止の順番", val="IM → AJS3 → Web Console → PFM", ref="PS-OPS-05", check="各コマンドのメッセージ", expect="それぞれ停止した", run=[MGR]),
        S("最後に JP1/Base を止める", MGR, "コマンド", "jbs_spmd_stop", check="メッセージ", expect="「JP1/Base を停止しました」", note="上位が動いていると停止を断られる（順番の確認）", run=[MGR]),
        S("OS を再起動", MGR, "コマンド", "reboot", check="ログインし直す", expect="再起動して戻ってくる", run=[MGR]),
        S("自動で起動したか確認", MGR, "確認", "jbs_spmd_status\njajs_spmd_status\njco_spmd_status\njpctool service list", ref="PS-OPS-06", check="各表示", expect="Base・AJS3・IM - Manager・PFM（と Web Console）がすべて稼働中", run=[MGR]),
        S("ジョブの予定が残っているか確認", "opepc01", "確認", "AJS3 - View でログイン → DAILY_SALES の「次回の予定」", check="表示", expect="次の平日 22:00", user="operator"),
    ],
}

PHASES = [PRE, B, SB, JB, IB, PB, NB, FB]

TEST = {
    "sheet": "08_結合テスト", "title": "結合テスト（通しで確かめる項目）",
    "sub": "構築の最後に、製品をまたいだ流れが通るかを確かめます。結果の列はプルダウンで選びます。",
    "cols": ["No", "観点", "操作", "期待結果", "関連する手順", "結果", "備考"],
    "widths": [8, 22, 48, 44, 14, 8, 30], "result_col": 6, "center": (1, 5, 6), "code": (),
    "rows": [
        "認証と権限",
        ["ST-01", "管理者でログイン", "運用 PC の AJS3 - View・IM - View に jp1admin でログインする", "どちらもログインでき、定義の変更ができる", "J-06、I-08"],
        ["ST-02", "オペレーターの権限", "ope01 で AJS3 - View にログインし、ジョブネットの定義を変えようとする", "ログインはできるが、定義の変更は「権限がありません」で断られる", "S-04〜06"],
        "ジョブ",
        ["ST-03", "日次バッチの通し実行", "DAILY_SALES を即時実行する", "4 ジョブが正常終了し、AGGREGATE は ap02、BACKUP は db01 で動いている", "J-13〜14"],
        ["ST-04", "休業日のスキップ", "スケジュールの「この先の実行予定」を見る", "土日に予定がない", "J-16"],
        ["ST-05", "ファイル待ち", "ORDER_IMPORT を即時実行し、ap01 に /data/in/order.csv を置く", "置くまで待ち、置いたら IMPORT が動いて正常終了。RECOVER は未実行終了", "J-24"],
        "イベントと通知",
        ["ST-06", "イベント転送", 'ap01・ap02・db01 で jevsend -i 100 -m "結合テスト" -e SEVERITY=Error', "3 台分のイベントがイベントコンソールに届く", "I-09〜11"],
        ["ST-07", "警告未満は転送しない", 'ap01 で jevsend -i 100 -m "情報テスト" -e SEVERITY=Information', "マネージャーには届かない（ap01 のイベント DB には残る）", "I-09"],
        ["ST-08", "ログ監視", "ap01 の /var/log/shop/app.log に ERROR の行を書く", "ID 00000111 のイベントが届く", "I-12〜14"],
        ["ST-09", "ジョブ異常のメール", "AGGREGATE を異常終了させる（設定ファイルを退避）", "通知メールが ops@lab.local に届く。戻したあと再実行で正常終了", "I-20〜21"],
        "性能とネットワーク",
        ["ST-10", "性能アラーム", "db01 で stress-ng をかける", "Web Console で異常、イベントコンソールに 00004840", "P-13〜14"],
        ["ST-11", "ネットワーク障害", "acc-sw01 のポート障害を起こす", "NNMi のインシデントと JP1 イベント（InterfaceDown）。戻すと InterfaceUp", "N-07"],
        "運用",
        ["ST-12", "再起動後の自動起動", "jp1mgr01 を正しい順で止めて再起動する", "全製品が自動で起動し、ジョブの予定が残っている", "F-05〜09"],
        ["ST-13", "定義の復元（任意）", "テスト用に ajsprint の出力を別名のジョブグループへ ajsdefine で入れる", "同じ定義のジョブネットができる", "F-02"],
    ],
}

TROUBLE = {
    "sheet": "09_障害対応", "title": "障害対応の手順（よくある 4 つの症状）",
    "sub": "サンドボックスの J-7・T-1〜T-3 と同じ症状です。上から順に確認し、原因が見つかったら「対処」を行います。",
    "cols": ["No", "症状", "確認する順番（コマンド・画面）", "原因の例", "対処（コマンド・操作）", "対処後の確認", "関連"],
    "widths": [8, 24, 44, 28, 44, 30, 12], "center": (1, 7), "code": (3, 5),
    "rows": [
        ["TR-01", "ジョブが異常終了した（AGGREGATE が赤）", "1. View で赤いジョブを押し、標準エラー出力を読む\n2. ap02 で ls -l /etc/batch", "設定ファイル /etc/batch/aggregate.conf の名前が変わっていた（.old）", "mv /etc/batch/aggregate.conf.old /etc/batch/aggregate.conf\n（View）「再実行（異常終了したジョブから）」\nまたは ajsrerun /SALES/DAILY_SALES", "ジョブネットが正常終了。最初から全部やり直すと二重処理になるので注意", "J-7"],
        ["TR-02", "ap02 のジョブだけが「起動失敗」", "1. View で起動失敗のジョブのメッセージを読む\n2. ap02 で jbsgetumap", "ap02 のユーザーマッピングから jp1admin の行が消えていた", f'echo "jp1admin:jp1mgr01:batch" >> {UM}\njbsmkumap\n（View）再実行', "jbsgetumap に行が出る。ジョブネットが正常終了", "T-1"],
        ["TR-03", "ap01 のイベントがマネージャーに届かない", "1. ap01 で jevstat（転送待ちの件数）\n2. ap01 から nc -zv jp1mgr01 20098\n3. jp1mgr01 で firewall-cmd --list-ports", "jp1mgr01 のファイアウォールから 20098/tcp が消えていた", "（jp1mgr01）\nfirewall-cmd --permanent --add-port=20098/tcp\nfirewall-cmd --reload", "たまっていたイベントが自動で送られ、イベントコンソールに届く", "T-2"],
        ["TR-04", "ap02 の性能データが Web Console に出ない", "1. Web Console の「エージェント」で状態を見る\n2. ap02 で jpcconf mgrhost display", "接続先が jp1mgr1（綴り違い）になっていて、スタンドアロンで動いていた", "jpcspm stop -key all\njpcconf mgrhost define -host jp1mgr01\njpcspm start -key all", "「エージェント」で UA1ap02 が稼働中", "T-3"],
        "切り分けの基本",
        ["TR-05", "（共通）つながらない", "1. 名前が引けるか：getent hosts 相手\n2. 相手の製品が動いているか：各 _status コマンド\n3. ポートが開いているか：nc -zv 相手 ポート、相手で firewall-cmd --list-ports", "名前解決・製品の停止・ポートの閉鎖のどれか", "原因に合わせて直す", "同じ操作が成功する", "－"],
    ],
}

CMDS = {
    "sheet": "10_確認コマンド", "title": "状態を確認するコマンドの一覧",
    "sub": "構築中・障害時によく使う確認用のコマンド。どれも設定を変えません。",
    "cols": ["No", "製品", "確認したいこと", "コマンド", "実行するホスト", "正常のとき"],
    "widths": [8, 16, 30, 44, 22, 40], "center": (1,), "code": (4,),
    "rows": [
        ["CK-01", "JP1/Base", "プロセスの状態", "jbs_spmd_status", "全サーバー", "稼働中"],
        ["CK-02", "JP1/Base", "認証サーバへの接続", "jbslistsrv", "全サーバー", "jp1mgr01 が稼働中"],
        ["CK-03", "JP1/Base", "JP1 ユーザーの一覧", "jbslistuser", "jp1mgr01", "jp1admin・ope01"],
        ["CK-04", "JP1/Base", "権限", "jbslistacl", "jp1mgr01", "PS-BASE-04〜05 のとおり"],
        ["CK-05", "JP1/Base", "ユーザーマッピング", "jbsgetumap", "全サーバー", "PS-BASE-06〜08 のとおり"],
        ["CK-06", "JP1/Base", "イベントの転送待ち", "jevstat", "エージェント", "転送待ち 0"],
        ["CK-07", "JP1/Base", "ログファイルトラップ", "jevlogstat", "ap01", "shop.conf のトラップが動作中"],
        ["CK-08", "JP1/AJS3", "プロセスの状態", "jajs_spmd_status", "jp1mgr01・ap01・ap02・db01", "稼働中"],
        ["CK-09", "JP1/AJS3", "実行エージェント", "ajsagtshow", "jp1mgr01", "AP01・AP02・DB01 が Normal"],
        ["CK-10", "JP1/AJS3", "ジョブネットの状態", "ajsshow /SALES/DAILY_SALES", "jp1mgr01", "直近の世代が正常終了"],
        ["CK-11", "JP1/IM", "プロセスの状態", "jco_spmd_status", "jp1mgr01", "稼働中"],
        ["CK-12", "JP1/IM", "DB・構成管理の有効化", "jcoimdef", "jp1mgr01", "-db ON・-cf ON"],
        ["CK-13", "JP1/PFM", "サービスの状態", "jpctool service list", "jp1mgr01", "Active"],
        ["CK-14", "JP1/PFM", "エージェントの接続先", "jpcconf mgrhost display", "ap01・ap02・db01", "jp1mgr01"],
        ["CK-15", "JP1/NNMi", "プロセスの状態", "ovstatus -c", "nnmi01", "RUNNING"],
        ["CK-16", "OS", "開いているポート", "firewall-cmd --list-ports", "全サーバー", "PS-FW のとおり"],
        ["CK-17", "OS", "待ち受けているポート", "ss -tln", "全サーバー", "製品のポートが LISTEN"],
    ],
}

PROC_SPEC = {
    "title": "JP1編 構築手順書", "subtitle": "JP1 演習ラボを一から構築する手順。どのサーバーの、どのファイル・画面の、どの項目に、何を設定するかを 1 行ずつ書いています。",
    "env": ENV, "code": "JP1",
    "purpose": "JP1/Base・AJS3・IM3・PFM・NNMi を、マネージャー 1 台・業務サーバー 3 台・ネットワーク監視サーバー 1 台の構成で構築し、ジョブ・イベント・性能・ネットワークの監視を動かす。",
    "pre": "・全サーバーに RHEL 9.4 が入り、IP アドレス・DNS・NTP が設定済み（ホスト一覧のとおり）\n・提供媒体が /media/jp1 にある\n・設定値はすべて「JP1編_パラメータシート.xlsx」に従う（参照列の ID）\n・root のプロンプトは「#」。運用 PC の作業は Windows の画面（LAB\\operator）",
    "related": "JP1編_パラメータシート.xlsx／JP1①〜④の解説資料／JP1 演習サンドボックス（ミッション B-1〜F-2）",
    "phases": PHASES, "extra": [TEST, TROUBLE, CMDS],
}
