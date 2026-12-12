"""answers_lb.py から、お題集の「解答例」タブに足す markdown を作る（docs/answers_lb.md）。
手順は run_answers_lb.py でサンドボックスに流して確かめたもの。待ち（W）は「（N 秒ほど待つ）」で書く。"""
import re
from answers_lb import ANS

NOTE = {
 187: "考え方：BIG-IP は利用者の接続を仮想サーバーでいったん受け止め、プールから 1 台選んで、あらためて自分からサーバーにつなぎます（フルプロキシ）。サーバーの返事は BIG-IP に戻らないといけないので、サーバーのゲートウェイが BIG-IP でないときは SNAT（Auto Map）で送信元を BIG-IP の Self IP にします。ヘルスモニターは「動いているか」を決まった間隔で確かめ、down のメンバーには振りません。",
 188: "考え方：HTTPS を BIG-IP で終えると、BIG-IP は HTTP の中身（ヘッダー・Cookie・URL）を見られるようになり、Cookie パーシステンス・X-Forwarded-For・iRule が使えます。証明書と鍵は Client SSL プロファイルにまとめて仮想サーバーに付けます。SNAT でサーバーのログの送信元が BIG-IP になる代わりに、X-Forwarded-For で本当の利用者を伝えます。",
 189: "考え方：Palo Alto は「インターフェースをゾーンに入れる → ゾーンの向きでポリシーを書く」の順です。L3 のインターフェースは IP・ゾーン・仮想ルーターの 3 つがそろって使えます。ポリシーはアプリ（App-ID）で書き、サービスは application-default（そのアプリの標準のポート）が基本です。設定は Commit してはじめて動きます。",
 190: "考え方：宛先 NAT では、NAT ルールとセキュリティポリシーで見るものが違います。NAT ルールは「変換前」で一致させます（宛先ゾーンは 203.0.113.10 がいる untrust）。セキュリティポリシーは、宛先アドレスは変換前（web-public）、宛先ゾーンは変換後（dmz）で書きます。DMZ から社内への拒否は明示しておくと、ログで見つけやすくなります。",
 191: "考え方：冗長化した BIG-IP は、デバイストラスト（信頼）→ デバイスグループ（Sync-Failover）→ 同期 の順で組みます。同期されるのは LTM の設定と Floating Self IP で、VLAN や Floating でない Self IP は機器ごとに入れます。仮想アドレスと Floating Self IP は traffic-group-1 に入り、Active の機器だけが受けます。設定を変えたら、変えた機器からグループに同期します。",
}

TS = [
 ("192-1", "モニター mon_web の Receive String を Welcome にした。サーバーの応答（HTTP/1.1 200 OK … OK）に Welcome がないので、2 台とも down（No members available）", "modify ltm monitor http mon_web recv \"200 OK\" → save sys config"),
 ("192-2", "WEB2 のメンバーを 10.188.20.12:8080 で入れ直した。httpd は 80 番なのでモニターで down になり、WEB1 だけに振られる", "members delete { 10.188.20.12:8080 } → members add { 10.188.20.12:80 } → save sys config"),
 ("192-3", "vs_web_https の SNAT を none にした。サーバーは利用者（10.188.10.21）に直接返そうとして CORE に送り、BIG-IP に戻らない（BIG-IP は RST）", "modify ltm virtual vs_web_https source-address-translation { type automap } → save sys config"),
 ("193-1", "block-untrust（untrust → any を拒否）をいちばん上に入れた。公開の HTTP も先に block-untrust に一致して拒否される", "move rulebase security rules block-untrust bottom（allow-web-in より下へ）→ commit"),
 ("193-2", "snat-out の source を 10.190.100.0/24 にした。社内（10.190.10.x）は NAT されずに出ていき、インターネット側から戻れない", "set rulebase nat rules snat-out source 10.190.10.0/24（古い source は delete）→ commit"),
 ("193-3", "allow-admin-ssh は画面（候補）で作り直したが Commit していない。動いている設定には allow-admin-ssh がなく、interzone-default で拒否", "内容を確かめて commit（画面なら Commit ボタン）"),
 ("194-1", "BIGIP2 の VLAN internal を 1.4 にしていた（1.2 につながっている）。VLAN は同期されないので BIGIP2 だけおかしく、Active になるとメンバーに届かない", "BIGIP2：modify net vlan internal interfaces replace-all-with { 1.2 { untagged } } → save sys config"),
 ("194-2", "WEB1 の無効化を Standby の BIGIP2 でしただけで同期していない。Active の BIGIP1 は WEB1 に振り続けている（Changes Pending）", "BIGIP2 から run cm config-sync to-group dg_web（または BIGIP1 で無効にして同期）"),
 ("194-3", "allow-vip-in の宛先を vip-dmz（変換後 10.191.20.100）にした。ポリシーの宛先は変換前で見るので一致せず、interzone-default（ログなし）で拒否", "set rulebase security rules allow-vip-in destination vip-public（古い destination は delete）→ commit"),
]


def block(dev, cmds):
    return "%s：\n\n```\n%s\n```\n" % (dev, "\n".join(cmds))


def prompt(dev):
    return {"PA1": "admin@PA1>", "BIGIP1": "[root@bigip1] config #", "BIGIP2": "[root@bigip2] config #"}.get(dev, "%s#" % dev)


def main():
    md = []
    for n in sorted(ANS):
        A = ANS[n]
        md.append("<!--SEC a%d-->" % n)
        md.append("## 解答例 お題 %d %s\n" % (n, A["title"]))
        for i, s in enumerate(A["secs"], 1):
            t = re.sub(r"^[①-⑩]+\s*", "", s["t"])
            md.append("%d. %s\n" % (i, t))
            for st in s["do"]:
                if st["k"] == "wait":
                    md.append("（%d 秒ほど待つ）\n" % st["s"]); continue
                md.append(block(st["dev"], [c for c in st["cmds"] if c != ""]))
            parts = []
            for c in s["check"]:
                for x in c["cmds"]:
                    if x:
                        parts.append("%s %s" % (prompt(c["dev"]), x))
            if parts:
                md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
        if n in NOTE:
            md.append(NOTE[n] + "\n")
    md.append("<!--SEC a192-->")
    md.append("## 解答例 お題 192〜194 障害対応（BIG-IP と Palo Alto 編）\n")
    md.append("| 件 | 原因 | 直し方 |\n| --- | --- | --- |")
    for k, c, f in TS:
        md.append("| %s | %s | %s |" % (k, c.replace("|", "\\|"), f.replace("|", "\\|")))
    open("docs/answers_lb.md", "w", encoding="utf8").write("\n".join(md) + "\n")
    print(len("\n".join(md)))


if __name__ == "__main__":
    main()
