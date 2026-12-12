"""AWS 編の解答例（docs/answers_aws.md）を、t139〜t149 を RUNLOG 付きで流したログ（out/runlog/tNNN.jsonl）から作る。
各お題の手順は SPEC（タイトルと、使う run の番号・機器名の上書き・行の範囲）。テストのための値（インスタンス ID など）は SUBS で変数や説明に置き換える。
python3 gen_answers_aws.py  → docs/answers_aws.md
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))


def runs(t):
    out = []
    for line in open(os.path.join(HERE, "out/runlog/t%d.jsonl" % t), encoding="utf8"):
        r = json.loads(line)
        if "cmds" in r:
            out.append(r)
    return out


# 1 ブロック = (run 番号, 機器名（None は run のまま）, 始め, 終わり) または ("lit", 機器名, [コマンド])
def R(i, label=None, a=None, b=None):
    return (i, label, a, b)


def L(label, cmds):
    return ("lit", label, cmds)


INST = {  # テンプレートのインスタンス ID（決まった値）→ 変数
    "i-04d8942154c894082": "$W1", "i-0d7a8d1c9d6a8d036": "$W2", "i-02fd6cc912ed6cafe": "$BASTION", "i-02d04fb442e04fcd7": "$BATCH1",
}
DEF = {
    "$W1": "W1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web1 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
    "$W2": "W2=$(aws ec2 describe-instances --filters Name=tag:Name,Values=web2 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
    "$BASTION": "BASTION=$(aws ec2 describe-instances --filters Name=tag:Name,Values=bastion Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
    "$BATCH1": "BATCH1=$(aws ec2 describe-instances --filters Name=tag:Name,Values=batch1 Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)",
}

SPEC = {
139: dict(title="お題 139 VPC の設計と EC2", intro="ADMIN の AWS CLI（IAM ユーザー minato-admin の資格情報）で作る例です。シェル変数（$VPC など）は同じ端末で続けて使います。コンソールで作るときの画面の流れは手順書の「AWS 編」にあります。サンドボックスでは web1 が 10.139.11.10、web2 が 10.139.12.10 になります。",
  subs=[("52.68.74.34", "$BIP")],
  steps=[
    ("ADMIN の AWS CLI と資格情報を確かめる", [R(0)]),
    ("VPC 10.139.0.0/16・サブネット 4 つ・IGW・NAT ゲートウェイ 2 つ・ルートテーブル 3 つ・S3 のゲートウェイ型エンドポイント", [R(1)]),
    ("セキュリティグループ bastion-sg・web-sg、ネットワーク ACL private-acl、キーペア minato-key", [R(2)]),
    ("IAM ロール web-role（インスタンスプロファイル）、ユーザーデータ、最新の AMI", [R(3)]),
    ("bastion（Elastic IP）・web1（1a）・web2（1c）を起動する", [R(4)]),
    ("ADMIN → bastion → web1・web2 の HTTP を確かめる", [L("ADMIN", ["BIP=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=bastion-eip --query 'Addresses[0].PublicIp' --output text)"]), R(5), R(6, "bastion")]),
    ("鍵を bastion に送り、web1 の中から確かめる（NAT 経由の dnf・ロール・IMDSv2・S3 エンドポイント）", [R(7), R(8, "bastion"), R(9, "web1")]),
  ]),
140: dict(title="お題 140 ALB と Auto Scaling", intro="お題 139 の VPC に、ALB・ターゲットグループ・起動テンプレート・Auto Scaling グループを ADMIN の AWS CLI で作る例です。",
  steps=[
    ("alb-sg を作り、web-sg の 80 番を alb-sg からだけにする。ターゲットグループ web-tg・ALB web-alb・リスナー・/admin/* のルール", [R(0)]),
    ("起動テンプレート web-lt（ユーザーデータで httpd と /health）、Auto Scaling グループ web-asg（2 AZ・2〜4 台・ELB のヘルスチェック）、CPU 50% のターゲット追跡", [R(1)]),
    ("ターゲットの状態と振り分け、/admin/* の 403 を確かめる", [R(2), R(3, "web-asg のインスタンス")]),
    ("1 台の httpd を止めて、ELB のヘルスチェックで入れ替わるのを確かめる", [R(4, "web-asg のインスタンス"), R(5), R(6)]),
    ("負荷をかけて 4 台に増えるのを確かめる", [R(7, "web-asg のインスタンス（1 台目）"), R(8, "web-asg のインスタンス（2 台目）"), R(9)]),
  ]),
141: dict(title="お題 141 RDS（Multi-AZ）", intro="DB 用のサブネット・サブネットグループ・SG を作り、RDS for MySQL を Multi-AZ で作る例です。エンドポイント（minato-db.＜ID＞.ap-northeast-1.rds.amazonaws.com）は describe-db-instances で確かめて使います（下では `$DBH`・`$ROH`）。",
  subs=[("'echo > /dev/tcp/minato-db.c9ed41fcc9fd.ap-northeast-1.rds.amazonaws.com/3306'", "\"echo > /dev/tcp/$DBH/3306\""), ("minato-db.c9ed41fcc9fd.ap-northeast-1.rds.amazonaws.com", "$DBH"), ("minato-db-ro.cfe9f5de4ff9.ap-northeast-1.rds.amazonaws.com", "$ROH"), ("minato-pg.c2a579acf295.ap-northeast-1.rds.amazonaws.com", "$PGH")],
  steps=[
    ("DB 用サブネット db-a・db-c と db-rt、DB サブネットグループ、rds-sg、Multi-AZ の MySQL minato-db", [R(0)]),
    ("web1 に mariadb105 を入れ、エンドポイントでつないでテーブルを作る（間違ったパスワードは拒否）", [L("ADMIN", ["aws rds describe-db-instances --db-instance-identifier minato-db --query 'DBInstances[0].Endpoint.Address' --output text"]),
        L("web1", ["DBH=minato-db.＜ID＞.ap-northeast-1.rds.amazonaws.com   # ＜ID＞は ADMIN で確かめたエンドポイントのとおり"]), R(1)]),
    ("bastion（bastion-sg）からは 3306 に届かないことを確かめる", [L("bastion", ["DBH=minato-db.＜ID＞.ap-northeast-1.rds.amazonaws.com"]), R(2)]),
    ("フェイルオーバーを伴う再起動。同じエンドポイントのまま IP と AZ が変わり、データは残る", [R(3), R(4)]),
    ("リードレプリカ minato-db-ro・手動スナップショット・削除保護", [R(6), R(7), L("web1", ["ROH=minato-db-ro.＜ID＞.ap-northeast-1.rds.amazonaws.com"]), R(8)]),
    ("（発展）PostgreSQL の RDS も作って psql でつなぐ", [R(10), L("web1", ["PGH=minato-pg.＜ID＞.ap-northeast-1.rds.amazonaws.com   # describe-db-instances で確かめたエンドポイント"]), R(11)]),
  ]),
142: dict(title="お題 142 S3 と IAM", intro="バケットを作り、web-role の権限・バケットポリシー・エンドポイントのポリシー・IAM ユーザーで「だれが・どこから・何を」できるかを絞る例です（ADMIN の /root/site がサイトの中身）。",
  steps=[
    ("バケット minato-assets-123456789012（パブリックアクセスはすべてブロック・バージョニング）、site を web/ に、report.txt を share/ に", [R(0)]),
    ("web-role の S3 を web/ の読み取りだけに、バケットポリシー（web/ はエンドポイント経由だけ・HTTP は拒否）、エンドポイントのポリシー（このバケットと Amazon Linux のリポジトリ）", [R(1)]),
    ("グループ developers と IAM ユーザー dev-tanaka（dev/ だけ）", [R(2)]),
    ("ADMIN から：web/ は外から読めない（明示的な拒否）、署名付き URL", [R(3)]),
    ("web1 から：エンドポイント経由で web/ だけ読める、dnf も動く", [R(4, "web1")]),
    ("エンドポイントのポリシーからリポジトリのバケットを外すと dnf が止まる（確かめたら戻す）", [R(5), R(6, "web1"), R(7)]),
    ("バージョニングで古い版が残る", [R(8)]),
  ]),
143: dict(title="お題 143 Route 53", intro="登録済みのドメイン minato-shop.jp のパブリックホストゾーンに、ヘルスチェック付きのフェイルオーバー・エイリアス・MX・TXT を作り、プライベートホストゾーン minato.internal も作る例です。",
  steps=[
    ("ヘルスチェック web-alb-hc（ALB の /health）、www のフェイルオーバー（プライマリ＝ALB、セカンダリ＝sorry）、頂点のエイリアス、MX・TXT", [R(0)]),
    ("dig と curl で確かめる。頂点の CNAME は作れない", [R(1), R(2)]),
    ("web-asg を 0 台にして sorry に切り替わるのを確かめ、戻す", [R(3), R(4), R(5)]),
    ("プライベートホストゾーン minato.internal（minato-vpc）と bastion・web のレコード", [R(6), R(7, "bastion")]),
  ]),
144: dict(title="お題 144 CloudWatch・CloudTrail・VPC フローログ", intro="SNS で通知を受け、アラーム・CloudWatch エージェント・メトリクスフィルター・VPC フローログ・CloudTrail の証跡を作る例です。メールはコンソールの SNS ›「メールの受信トレイ」で見て、確認のリンクを開きます。",
  subs=[("10.139.11.10", "＜web1 の IP＞")],
  steps=[
    ("SNS トピック ops-alerts とメールの購読（受信トレイで確認のリンクを開く）", [R(0), R(1)]),
    ("アラーム web1-cpu-high（CPUUtilization > 70、1 分 × 2 回）", [R(2), R(3)]),
    ("web1 に負荷をかけて ALARM とメールを確かめ、止めて OK に戻る。set-alarm-state で通知だけ試す", [R(4, "web1"), R(5), R(6), R(7, "web1"), R(8)]),
    ("エージェントの設定をパラメータストアに置き、web-role に CloudWatchAgentServerPolicy", [R(9)]),
    ("web1 にエージェントを入れて設定を読む（web2 も同じ）", [R(10, "web1")]),
    ("アクセスログとメモリのメトリクスが届くのを確かめる", [R(11, "bastion"), R(12)]),
    ("メトリクスフィルター http-404 とアラーム web-404", [R(13), R(14), R(15, "bastion"), R(16)]),
    ("VPC フローログ（/minato/vpc/flowlogs）と Logs Insights で REJECT を調べる", [R(17), R(18), R(19)]),
    ("CloudTrail の証跡 minato-trail（S3 と CloudWatch Logs）。バケットポリシーが要る", [R(20), R(21)]),
    ("SG の変更を検知するアラーム sg-changed を確かめ、S3 の証跡ファイルも読む", [R(22), R(23), R(24)]),
  ]),
145: dict(title="お題 145 Systems Manager", intro="SSH を使わずに Systems Manager でノードを管理する例です。インスタンス ID は変数（$W1 など）で扱います。",
  steps=[
    ("マネージドノードの一覧（web1・web2 だけ）。bastion にロール bastion-ssm-role を付けてオンラインにする", [R(0), R(1), R(2, "bastion")]),
    ("ADMIN に session-manager-plugin を入れて、セッションマネージャーで web1 に入る（ssm-user・sudo）", [R(3, None, 0, 4), R(3, "web1（セッションマネージャーの中）", 4), R(4)]),
    ("Run Command（AWS-RunShellScript）を web1・web2 へ、出力は S3 バケット minato-ssm-out-123456789012", [R(5), R(6), R(7), R(8)]),
    ("パラメータストア：/minato/web/message（String）と /minato/db/password（SecureString）を web1 から読む", [R(9), R(10, "web1")]),
    ("isolated-a の batch1：インターフェイス型エンドポイント ssm・ssmmessages・ec2messages と vpce-sg（443 を VPC から）", [R(11), R(12, "batch1"), R(13), R(14, "batch1")]),
    ("Patch Manager：Scan → 欠けているパッチ → Install（RebootIfNeeded）", [R(15), R(16), R(17, "web1"), R(18), R(19), R(20), R(21, "web1")]),
  ]),
146: dict(title="お題 146 VPC 間と社内をつなぐ", intro="minato-vpc・dev-vpc・shared-vpc と社内（R1・DNS1・ADMIN）を、ピアリング・Transit Gateway・Site-to-Site VPN・Direct Connect・Route 53 Resolver でつなぐ例です。R1 の VPN の設定は、AWS が出すサンプル設定（get-vpn-connection-device-sample-configuration）の値（事前共有鍵・トンネルの IP）を使います。DNS1 の forwarders は、インバウンドエンドポイントの 2 つの IP（list-resolver-endpoint-ip-addresses の出力）です。",
  subs=[("vL6Vc4mBJj2arRhGY9cBb3SsHi.ZzQGr", "＜トンネル 1 の事前共有鍵＞"), ("2arRhGY9cBg8XxNoDeHiPyEp7fwWnMGh", "＜トンネル 2 の事前共有鍵＞"), ("vpn-06cc5f0b66dc5f249", "＜VPN 接続の ID＞")],
  steps=[
    ("ID を変数に入れる", [R(0)]),
    ("ピアリング minato-vpc ↔ dev-vpc：作成・承認・両側のルート・web-sg・private-acl のルール 120", [R(1), R(2, "dev1"), R(3), R(4, "dev1"), R(5), R(6, "dev1")]),
    ("Transit Gateway minato-tgw：アタッチメント 2 つ、ルートテーブル rt-prod・rt-shared（関連付けと伝播）、VPC のルート", [R(7), R(8, "web1"), R(9, "dev1")]),
    ("Site-to-Site VPN（CGW 198.51.100.2・AS 65000）を TGW に。サンプル設定を R1 に入れて BGP", [R(10), R(11, "R1", 1), R(12), R(13)]),
    ("Direct Connect：DX ゲートウェイ（AS 64513）・トランジット VIF（VLAN 100）・TGW と関連付け、R1 に BGP", [R(14), R(15, "R1"), R(16)]),
    ("Route 53 Resolver のインバウンド：DNS1 から minato.internal を転送する", [R(17), R(18, "DNS1"), R(19)]),
    ("Resolver のアウトバウンドとルール：VPC から corp.minato.local を DNS1 に聞く", [R(20), R(21, "web1"), R(22, "dev1")]),
  ]),
147: dict(title="お題 147 ACM・HTTPS・AWS WAF", intro="ACM の公開証明書（DNS 検証）で ALB を HTTPS にし、AWS WAF の Web ACL で守る例です。ATTACKER はインターネットにいる試験用の端末です。",
  steps=[
    ("ID を変数に入れる。証明書を要求し、検証用の CNAME を確かめる（内部の名前は拒否）", [R(0), R(1)]),
    ("検証用の CNAME を Route 53 に作り、ISSUED を待つ", [R(2)]),
    ("alb-sg に 443、HTTPS:443 のリスナー、80 は HTTPS へ 301、頂点のエイリアス", [R(3)]),
    ("インターネットから HTTPS と証明書を確かめる。ALB の名前そのものは証明書にない", [R(4, "ATTACKER"), R(5)]),
    ("IP セット blocklist と Web ACL minato-web-acl（共通・SQLi（カウント）・既知の不正な入力・レート制限）、ログ、ALB に関連付け", [R(6)]),
    ("ATTACKER から攻撃を試す", [R(7, "ATTACKER")]),
    ("SQLi をカウントからブロックに（ロックトークン）", [R(8), R(9, "ATTACKER"), R(10)]),
    ("レート制限を確かめる", [R(11, "ATTACKER"), R(12)]),
    ("WAF のログとメトリクス", [R(13)]),
    ("ATTACKER を blocklist に入れる", [R(14), R(15, "ATTACKER"), R(16)]),
  ]),
148: dict(title="お題 148 Amazon EFS と AWS Backup", intro="EFS を作って web1・web2 で同じファイルを使い、AWS Backup でバックアップと項目単位の復元をする例です。web1・web2 では、ADMIN で作ったファイルシステムの ID（fs-…）を FS に入れて使います。",
  subs=[("echo 'fs-0246467ad2364661a:/ /var/www/html/shared efs _netdev,tls 0 0' >> /etc/fstab", 'echo "$FS:/ /var/www/html/shared efs _netdev,tls 0 0" >> /etc/fstab'), ("fs-0246467ad2364661a", "$FS"), ("fsap-06fb4d41470b4d5a7", "$AP"), ("10.139.12.10", "＜web2 の IP＞")],
  steps=[
    ("ID を変数に入れる。efs-sg（2049 を web-sg から）、暗号化した minato-efs、マウントターゲットを private-a・private-c に", [R(0), R(1)]),
    ("web1 に amazon-efs-utils を入れ、TLS でマウントして fstab にも書く", [L("web1", ["FS=fs-＜ID＞   # ADMIN の echo $FS のとおり"]), R(2)]),
    ("web2 も fstab でマウントし、web1 のファイルが見えることを確かめる", [L("web2", ["FS=fs-＜ID＞"]), R(3), R(4, "web1")]),
    ("bastion からはマウントできない（efs-sg）。ファイルシステムの最上位は root の持ち物", [L("bastion", ["FS=fs-＜ID＞"]), R(5), R(6, "web1")]),
    ("再起動しても fstab（_netdev）でマウントされる", [R(7, "web1"), R(8, "web1（再起動のあと、入り直して）")]),
    ("アクセスポイント app-ap（/app、UID・GID 1000）", [R(9), L("web1", ["AP=fsap-＜ID＞   # ADMIN の echo $AP のとおり"]), R(10, "web1")]),
    ("ファイルシステムポリシー（TLS なしを拒否）とライフサイクル", [R(11), R(12, "web2")]),
    ("AWS Backup：ロール minato-backup-role・ボールト minato-vault・プラン minato-daily（毎日 2:00 JST、35 日）・タグで選択", [R(13)]),
    ("オンデマンドで EFS をバックアップ（backup.amazonaws.com を信頼しないロールは失敗）", [R(14)]),
    ("消したファイルを項目単位で復元する", [R(15, "web1"), R(16), R(17, "web2")]),
    ("EC2（web1）のバックアップ（AMI）と保護されたリソース。復旧ポイントのあるボールトは消せない", [R(18)]),
  ]),
149: dict(title="お題 149 AWS CloudFormation", intro="ADMIN の /root/cfn にある network.yaml・app.yaml で、スタックの作成・変更セット・ドリフト検出・削除をする例です。",
  steps=[
    ("テンプレートを検査し、スタック minato-network を作る（イベント・リソース・出力とエクスポート）", [R(0)]),
    ("スタック minato-app（IAM があるので CAPABILITY_IAM）、WebUrl に curl", [R(1), R(2)]),
    ("変更セット v2：InstanceType を t3.small、SG に SSH（198.51.100.2/32）→ 置き換えの有無を見て実行", [R(3)]),
    ("SG に手で 8080 を足してドリフト検出（DRIFTED）、戻して IN_SYNC", [R(4)]),
    ("VpcCidr を間違えたスタックはロールバック（ROLLBACK_COMPLETE）。削除してから作り直す", [R(5)]),
    ("終了保護・エクスポートの使用中・DeletionPolicy: Retain を確かめながら app → network の順に削除", [R(6)]),
  ]),
}


def render_one(t, sp):
    rs = runs(t)
    subs = list(sp.get("subs", []))
    defined = set()
    out = ["<!--SEC a%d-->" % t, "## 解答例 %s" % sp["title"], "", sp["intro"], ""]
    for n, (title, blocks) in enumerate(sp["steps"], 1):
        out.append("%d. %s" % (n, title))
        out.append("")
        groups = []  # [label, cmds]
        for b in blocks:
            if b[0] == "lit":
                lab, cmds = b[1], list(b[2])
            else:
                i, lab, a, z = b
                r = rs[i]
                lab = lab or r["label"]
                cmds = r["cmds"][a:z]
            if groups and groups[-1][0] == lab:
                groups[-1][1].extend(cmds)
            else:
                groups.append([lab, list(cmds)])
        for lab, cmds in groups:
            txt = "\n".join(cmds)
            for a, b in subs:
                txt = txt.replace(a, b)
            need = [v for k, v in INST.items() if k in txt and v not in defined]
            defined.update(need)
            for k, v in INST.items():
                txt = txt.replace(k, v)
            pre = [DEF[v] for v in dict.fromkeys(need)]
            txt = "\n".join(pre + [txt]) if pre else txt
            txt = txt.strip("\n")
            out += ["%s：" % lab, "", "```", txt, "```", ""]
    return out


def main():
    md = []
    for t in sorted(SPEC):
        if not os.path.exists(os.path.join(HERE, "out/runlog/t%d.jsonl" % t)):
            continue
        md += render_one(t, SPEC[t])
    ts = open(os.path.join(HERE, "docs/answers_aws_ts.md"), encoding="utf8").read()
    open(os.path.join(HERE, "docs/answers_aws.md"), "w", encoding="utf8").write("\n".join(md) + "\n" + ts)
    print("docs/answers_aws.md", len(md), "lines")


if __name__ == "__main__":
    main()
