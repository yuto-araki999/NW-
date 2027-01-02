# 資料67 ネットワーク自動化

目的と順番・台帳・Ansible・Python・API/YANG・CI/CD・試験・安全対策・体制

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 13枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 自動化は「速く打つ」ためではなく「同じ結果を確実に出す」ため。読み取りから始め、書き込みは後にする

- **読むだけから始める**: 設定保存・情報収集・差分確認は、失敗しても止まらない
- **正の台帳を1つに**: 台帳から設定を作る。装置を見て台帳を直す運用から卒業する
- **テンプレート化が先**: 設定がばらばらのままでは自動化できない
- **人の確認を残す**: 実行前に差分を見て、段階的に広げる
- **小さく速く戻せるように**: 1回の変更を小さく、戻し方も自動に
- **道具より習慣**: 履歴管理と手順の共有が定着しないと、属人化が進むだけ

## スライド3: どこから始めるか: 効果と危険の地図

**要旨**: 最初の3か月は「読み取り専用」だけで十分な成果が出る

| 段階 | 内容 | 効果 | 危険 | 目安 |
| --- | --- | --- | --- | --- |
| 1 保存 | 全機器の設定を毎日取得し履歴を残す | 障害時の復元、変更の発見 | ほぼなし | 1か月目 |
| 2 収集 | 版数、製造番号、IFの状態、光レベル | 棚卸し、脆弱性の対象確認 | ほぼなし | 2か月目 |
| 3 検査 | 標準設定との差、作業前後の比較 | 設定漏れの防止、試験時間の短縮 | なし | 3か月目 |
| 4 定型変更 | ポートのVLAN、説明文、ACLの追加 | 問い合わせ対応の短縮 | **あり**: 範囲を限定 | 4〜6か月目 |
| 5 構築 | 新拠点・新機器の設定生成 | 品質の均一化 | あり: 検証環境 | 6か月目〜 |
| 6 自動対処 | 障害時の情報採取、決まった復旧 | 初動の短縮 | **高い**: 条件を厳格に | 1年〜 |

> **設計**: 優先順位の決め方: 「回数 × 1回の時間 × ミスしたときの影響」が大きいものから。年に数回しかない作業の自動化は、作る時間のほうが長くなる

## スライド4: 全体の構成: 台帳を中心に置く

**要旨**: 人は台帳とテンプレートだけを変更し、装置へは仕組みを通して反映する

【構成図】
- 箱: 担当者、台帳 (NetBox等)、Git テンプレート・手順、実行基盤 (CI / AWX)、機器、監視・ログ
- 線: 担当者 — 台帳 (NetBox等) (登録)
- 線: 担当者 — Git テンプレート・手順 (変更提案)
- 線: 台帳 (NetBox等) → 実行基盤 (CI / AWX) (変数)
- 線: Git テンプレート・手順 → 実行基盤 (CI / AWX) (ひな形)
- 線: 実行基盤 (CI / AWX) → 機器 (設定投入)
- 線: 機器 — 監視・ログ
- 線: 実行基盤 (CI / AWX) — 監視・ログ (結果)

| 要素 | 役割 | 代表例 |
| --- | --- | --- |
| 台帳 (正の情報) | 機器、IP、VLAN、接続、担当 | NetBox、Nautobot |
| 履歴管理 | 誰がいつ何を変えたか、承認 | Git (GitHub、GitLab) |
| 実行 | 順番、並列、権限、記録 | Ansible + AWX、CI |
| 接続の部品 | 機器ごとの差を吸収 | Netmiko、NAPALM、Scrapli |
| 秘密情報 | パスワード、鍵 | Vault、CIの秘密変数 |
| 試験 | 投入前後の確認 | pyATS/Genie、Batfish |

- **台帳の精度が全て**: 最初に実機から自動で取り込み、差をなくしてから運用を始める
- **秘密情報**: 台帳・Git・手順書に平文で書かない

## スライド5: 機器との会話方法: CLI・NETCONF・RESTCONF・gNMI

**要旨**: 画面の文字を読み取る方法は手軽だが壊れやすい。新しい機器はAPIを使う

| 方式 | 輸送 | データ | 長所 | 短所 |
| --- | --- | --- | --- | --- |
| CLI (SSH) | TCP22 | 画面の文字 | 全機種で使える | 版数で表示が変わる、途中失敗で中途半端に |
| NETCONF | SSH 830 | XML / YANG | **検証・一括反映・取り消し** | 学習が必要 |
| RESTCONF | HTTPS 443 | JSON / YANG | Webと同じ感覚 | 複数変更の一括処理が弱い |
| gNMI | gRPC | YANG | 大量・高速の取得 | 対応機種 |
| コントローラAPI | HTTPS | 製品独自 | 全体を一度に操作 | 製品依存 |

```text
! 機器側の準備 (IOS XE)
aaa new-model
username auto privilege 15 algorithm-type scrypt secret <値>
netconf-yang
netconf-yang ssh ipv4 access-list name MGMT-SRC
restconf
ip http secure-server
ip http access-class ipv4 MGMT-SRC
!
# show platform software yang-management process
```

- **YANG**: 設定・状態の「型」の定義。機器独自と、共通のOpenConfigがある
- **調べ方**: YANG Suite、pyangで構造を確認
- **冪等性**: 同じ手順を何度流しても結果が同じになること。APIやAnsibleの部品はこれを満たすよう作られている
- **接続元の制限**: 自動化サーバのIPだけに許可

**※ 用語**: べき等 = 何回実行しても、同じ結果になる性質 / YANG = 設定や状態の、項目の様式 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド6: Ansibleの実例: 設定の保存と標準設定の検査

**要旨**: YAMLで「あるべき状態」を書く。--check --diff で実行前に差分を確認できる

```text
# inventory.yml
all:
  children:
    access:
      hosts:
        tyo-acc-01: {ansible_host: 10.254.20.11}
        tyo-acc-02: {ansible_host: 10.254.20.12}
      vars:
        ansible_network_os: cisco.ios.ios
        ansible_connection: network_cli
        ansible_user: auto
        ansible_password: "{{ vault_pw }}"
# backup.yml
- hosts: access
  gather_facts: false
  tasks:
    - name: Backup config
      cisco.ios.ios_config:
        backup: true
        backup_options:
          dir_path: "./backup"
          filename: "{{ inventory_hostname }}.cfg"
```

```text
# baseline.yml  標準設定の検査・適用
- hosts: access
  gather_facts: false
  serial: ["1", "10%", "50%"]
  max_fail_percentage: 0
  tasks:
    - name: NTP / Syslog / SSH
      cisco.ios.ios_config:
        lines:
          - ntp server vrf Mgmt-vrf 10.254.0.123
          - logging host 10.254.0.20 vrf Mgmt-vrf
          - ip ssh version 2
          - no ip http server
        save_when: modified
      register: r
    - name: Show diff
      ansible.builtin.debug: {var: r.commands}
# 差分だけ確認
# ansible-playbook baseline.yml --check --diff
```

> **設計**: serial で「1台 → 10% → 50%」と段階的に広げ、1台でも失敗したら止める。全台同時の実行を初期設定にしない

## スライド7: Pythonの実例: 情報収集と作業前後の比較

**要旨**: コードは短くてよい。結果を表にし、差分だけを人が見る形にする

```text
# collect.py  全台の版数・稼働時間・隣接数を一覧にする
import csv, os
from concurrent.futures import ThreadPoolExecutor
from netmiko import ConnectHandler

HOSTS = [l.strip() for l in open("hosts.txt") if l.strip()]

def get(host):
    dev = dict(device_type="cisco_ios", host=host,
               username=os.environ["NET_USER"],
               password=os.environ["NET_PASS"], conn_timeout=10)
    try:
        with ConnectHandler(**dev) as c:
            v = c.send_command("show version", use_genie=True)["version"]
            n = c.send_command("show ip ospf neighbor").count("FULL")
            return [host, v["version"], v["uptime"], n, "OK"]
    except Exception as e:
        return [host, "", "", "", type(e).__name__]

with ThreadPoolExecutor(max_workers=10) as ex:
    rows = list(ex.map(get, HOSTS))
with open("result.csv", "w", newline="") as f:
    csv.writer(f).writerows([["host","version","uptime","ospf","result"], *rows])
```

- **パスワード**: コードに書かず、環境変数や秘密管理から読む
- **並列数**: 認証サーバと機器の負荷を見て10台程度から
- **use_genie**: 画面の文字を項目に分解する。pyATS/Genieの導入が必要
- **失敗した機器を記録**: 「取れなかった」ことが重要な情報
- **作業前後の比較**: 隣接数、経路数、IFの状態、MAC数、エラーを前後で保存し、差だけ表示
- **応用**: CSVを台帳と突き合わせ、登録漏れを検出

## スライド8: テンプレート: 設定を「型」と「変数」に分ける

**要旨**: 拠点ごとの差は変数だけにする。差が大きいなら、自動化より先に標準化する

**型 (Jinja2)**

```text
{# access.j2 #}
hostname {{ name }}
{% for v in vlans %}
vlan {{ v.id }}
 name {{ v.name }}
{% endfor %}
!
{% for p in ports %}
interface {{ p.name }}
 description {{ p.desc }}
 switchport access vlan {{ p.vlan }}
{% if p.voice is defined %}
 switchport voice vlan {{ p.voice }}
{% endif %}
 spanning-tree portfast
 spanning-tree bpduguard enable
{% endfor %}
```

**変数 (台帳から生成)**

```text
# tyo-acc-01.yml
name: tyo-acc-01
vlans:
  - {id: 120, name: TYO-3F-PC}
  - {id: 130, name: TYO-3F-VOICE}
ports:
  - name: Gi1/0/1
    desc: PC-3F-001
    vlan: 120
    voice: 130
  - name: Gi1/0/48
    desc: PRINTER-3F-01
    vlan: 160
```

- **標準化の手順**: 既存設定を集めて比較 → 差の理由を分類(必要な差/惰性の差) → 型を3〜5種類に絞る
- **例外の扱い**: 型に条件分岐を増やしすぎない。例外は別の型にするか、例外そのものをなくす
- **版数の管理**: 型をGitで管理し、どの機器がどの版の型で作られたかを記録

## スライド9: CI/CD: 変更を「提案 → 自動検査 → 承認 → 段階適用」に

**要旨**: ソフト開発の仕組みを借りる。人のレビューと機械の検査を両方通す

【流れ図】
1. **1 変更提案**: 台帳・型を修正し、理由を書く
2. **2 書式検査**: YAML、命名、IP重複
3. **3 設定生成**: 差分を自動で表示
4. **4 事前検証**: Batfish、仮想環境(CML等) (強調)
5. **5 承認**: 別の担当者が確認
6. **6 段階適用**: 1台 → 一部 → 全体
7. **7 事後検査**: 隣接・経路・疎通。失敗なら戻す

| 検査の種類 | 例 |
| --- | --- |
| 書式・規則 | VLANが範囲内か、説明文があるか、禁止コマンドがないか |
| 重複・整合 | IP、VLAN、AS番号、対向のIFの説明 |
| 論理の検証 (Batfish) | このACLで基幹が通るか、経路の抜け、片側だけの設定 |
| 仮想環境での試験 | OSPFの隣接、切替、性能以外の動作 |
| 本番の事後検査 | 作業前と同じ数の隣接・経路、主要な宛先への疎通 |

- **最初は1〜3だけでよい**: 書式検査と差分表示だけで、ミスの多くは防げる
- **緊急変更**: 障害時は手作業を認め、24時間以内に台帳と型へ反映する決まりに
- **記録**: 誰が承認し、何が変わったかが自動で残る。監査資料になる

## スライド10: 安全対策: 自動化は間違いも全台に広げる

**要旨**: 1台なら1台の障害、自動化なら全社の障害。止める仕組みを最初に作る

| 危険 | 対策 |
| --- | --- |
| 全台に誤設定 | 段階適用、1台失敗で停止、同時実行数の上限 |
| 管理接続を自分で切る | commit confirmed / configure revert timer、管理網の分離、対象から管理IFを除外 |
| 途中で失敗し中途半端 | 一括反映(NETCONF)、適用前の設定を保存し自動で戻す |
| 権限の悪用 | 専用ID、接続元の制限、実行できる手順の限定、短期の認証情報 |
| 秘密情報の漏えい | 秘密管理、Gitの検査、ログへの出力抑止 |
| 想定外の機器に実行 | 対象の一覧を実行前に表示し確認、冗長ペアを同時に触らない |
| 台帳の誤り | 入力の検査、実機との日次照合 |
| 作成者しか直せない | 2人以上で保守、説明書、部品は一般的なものに |

- **止めるボタン**: 実行中の処理を誰でも止められる手段と、その連絡先を手順に書く
- **変更可能な時間帯**: 自動化にも作業時間の制約をかける
- **生成AIの利用**: 設定案や手順の下書きには有効。**実行前に人が差分を確認し、検証環境で試す**。機密の設定を外部へ送らない規則を決める

**※ 用語**: NETCONF = 設定をまとめて安全に入れる、機械用の窓口

## スライド11: 機器内の自動化とゼロタッチ配備

**要旨**: 管理サーバに届かない状況でも動く仕組みと、現地作業を減らす仕組み

```text
! EEM: 主回線断を検知し状態を保存・通知
event manager applet WAN-DOWN
 event track 10 state down
 action 1.0 cli command "enable"
 action 2.0 cli command "show tech-support | redirect flash:t.txt"
 action 3.0 syslog priority critical msg "WAN down captured"
!
! 毎日2:00に設定を保存
event manager applet DAILY-BACKUP
 event timer cron cron-entry "0 2 * * *"
 action 1.0 cli command "enable"
 action 2.0 cli command "copy run scp://bk@10.254.0.20/"
           pattern "\\["
 action 3.0 cli command ""
```

| 方式 | 内容 |
| --- | --- |
| PnP | 新品を起動すると管理装置へ自動接続 |
| ZTP | DHCPで手順の場所を渡し、機器が自分で取得・実行 |
| Guest Shell | 機器内のLinuxでPythonを実行 |
| EEM | 出来事をきっかけに動作 |

- **ゼロタッチの前提**: DHCP、管理装置への到達、製造番号の事前登録、正しい時刻
- **現地の作業**: 電源と配線だけ。配線表と写真で確認

- **向く場面**: 拠点数が多い、専門家を派遣できない
- **注意**: 初期化した機器が勝手に設定を取りに行かないよう、対象を番号で限定

## スライド12: 体制と効果測定: 続けるための決まり

**要旨**: 道具の導入で終わらせない。「使われ続けているか」を数字で見る

| 役割 | 内容 |
| --- | --- |
| 推進役 | 優先順位、標準の決定、他部門との調整 |
| 開発・保守 | 型・手順・試験の作成 (2名以上) |
| 利用者 | 画面から実行するだけ。中身を知らなくてよい |
| 承認者 | 差分を読んで判断できる人 |

| 指標 | 例 |
| --- | --- |
| 作業時間 | VLAN変更 30分 → 3分 |
| 変更の失敗率 | 5% → 1%以下 |
| 標準からの逸脱 | 全台の適合率 98%以上 |
| 台帳と実機の差 | 週10件以下 |
| 自動化経由の割合 | 定型変更の80% |

- **学習の順番**: ①Gitの基本 ②YAMLとAnsible ③Pythonの基礎(読めて直せる) ④API/YANG ⑤CI。各1〜2か月
- **練習環境**: DevNet Sandbox、CML、containerlab。本番機で練習しない

- **よくある失敗**: 最初から全部を自動化しようとする、台帳が不正確なまま始める、1人だけで作る
- **やめどき**: 保守の時間が節約した時間を上回ったら、その自動化は廃止する

**※ 用語**: YANG = 設定や状態の、項目の様式

## スライド13: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 対象作業 | 回数×時間×影響 | 設定保存、ポート変更 |
| 台帳 | 製品、正とする項目 | NetBox、IP/VLAN/接続 |
| 方式 | 道具、接続方法 | Ansible+SSH、新機種はNETCONF |
| 権限 | ID、接続元、秘密管理 | 専用ID、Vault |
| 適用 | 段階、停止条件、戻し方 | 1台→10%→全体 |
| 検査 | 事前・事後の項目 | 隣接、経路、疎通 |
| 体制 | 人数、学習計画 | 保守2名以上 |

**参考規格・資料**

- **RFC 6241 / 8040**: NETCONF / RESTCONF
- **RFC 7950**: YANG 1.1
- **OpenConfig**: 共通モデル、gNMI
- **Ansible**: cisco.iosコレクション
- **Cisco DevNet**: pyATS、Sandbox、YANG Suite
- **Batfish**: 設定の検証ツール

**※ 用語**: YANG = 設定や状態の、項目の様式 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口
