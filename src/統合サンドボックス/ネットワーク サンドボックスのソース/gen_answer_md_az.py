#!/usr/bin/env python3
"""answers_az.py と ts_az.py から、お題集の「解答例」タブに足す markdown を作る（docs/answers_az.md）。
手順は run_answers_az.py・ts_az.py でサンドボックスに流して確かめたもの。ポータルの手順は手順書（docs/tejun_az.md）。"""
import re
from answers_az import ANS, R1VPN
import ts_az

NOTE = {
 203: "考え方：VNet の中は、ルーターを置かなくても Azure がパケットを運びます。通信を絞るのはサブネット（か NIC）に付けた NSG で、優先度の数字が小さい規則から順に見て、最初に合ったもので決まります。新しいサブネットはプライベート サブネット（既定の送信アクセスなし）なので、パブリック IP のない vm-db1 はインターネットに出られません。Bastion（Developer）は、パブリック IP のない VM にブラウザーから入る方法です（接続はポータルの VM →「接続」→ Bastion、ユーザー azureuser・パスワード Minato#Azure2026）。",
 204: "考え方：NAT ゲートウェイはサブネットの「出口」、ロード バランサーは「入口」です。ロード バランサーは正常性プローブ（168.63.129.16 から HTTP 80）で応答する VM にだけ新しい接続を送ります。負荷分散規則の暗黙の SNAT（アウトバウンド SNAT）は使わず、送信は NAT ゲートウェイに任せます。実行コマンドは、VM エージェントが root でスクリプトを流す仕組みで、SSH できない VM の設定にも使えます。",
 205: "考え方：ピアリングは隣どうしだけで推移しないので、スポーク間の通信はハブのファイアウォールを経由させます。スポークのサブネットに 0.0.0.0/0 → ファイアウォールのプライベート IP（ユーザー定義ルート）を入れると、インターネット向けもスポーク間も、行きも戻りもファイアウォールを通ります。ファイアウォールは既定で拒否で、DNAT → ネットワーク → アプリケーションの順に規則を見ます。シェル変数（`$FW`・`$FWPIP`）は同じ端末で続けて使います。",
 206: "考え方：Azure の VPN ゲートウェイの BGP の相手は GatewaySubnet の中の IP（10.206.255.30）で、トンネルの中に共通のサブネットはありません。そこで R1 は、相手の IP へのスタティック ルート（Tunnel1）と ebgp-multihop を使い、自分の BGP の住所（192.168.255.1、ローカル ネットワーク ゲートウェイに書いた IP）をトンネルに付けて update-source にします。R1 の設定の {PIP} は pip-vgw の IP（`$VGWIP`、ポータルでは vgw-odai206 の概要のパブリック IP アドレス）に置きかえます。スポークは、ハブの「ゲートウェイ転送を許可」とスポークの「リモート ゲートウェイを使用」で、ハブの VPN ゲートウェイを使えます。",
 207: "考え方：プライベート エンドポイントは「ストレージにプライベート IP を付ける」もので、名前がその IP に解決されて初めて使われます。Azure はストレージの名前を ＜名前＞.privatelink.blob.core.windows.net への CNAME にしていて、リンクした VNet では privatelink のプライベート DNS ゾーンの A レコード（10.206.2.4）が答えになります。社内からは、DNS Private Resolver の受信エンドポイント（10.206.3.4）に問い合わせると、VNet から見た答えが返ります。",
}

CAUSE = {
 "ts208_1": ("nsg-web に優先度 200 の Deny-Internet-Temp（Internet からすべて拒否）が入り、Allow-HTTP が優先度 300 に下げられていた（SSH の Allow-SSH-Office 110 は遮断より先なので通る）", "Deny-Internet-Temp を削除（Allow-HTTP は 300 のままでも効く。100 に戻してもよい）"),
 "ts208_2": ("正常性プローブ hp-http のポートが 8080 に変わり、nginx（80）が応答しないので 2 台とも異常 → 新しい接続を送らない。インバウンド NAT 規則はプローブと関係ないので SSH は通る", "hp-http のポートを 80 に戻す"),
 "ts208_3": ("snet-web から NAT ゲートウェイの関連付けが外れていた。プライベート サブネットで、負荷分散規則のアウトバウンド SNAT も無効なので出口がない", "snet-web に natgw-odai204 を関連付ける"),
 "ts209_1": ("vnet-spoke2 の snet-app から rt-spoke の関連付けが外れていた。vm-spoke2 から 10.215.1.4 への戻りは 10.0.0.0/8 None（ピアリング先でない）で捨てられる", "vnet-spoke2/snet-app に rt-spoke を関連付ける"),
 "ts209_2": ("ルート default-to-fw のネクスト ホップが 10.205.1.5（存在しない IP）になっていた。ファイアウォールの IP は 10.205.1.4", "ネクスト ホップ アドレスを 10.205.1.4 に直す"),
 "ts209_3": ("アプリケーション規則 allow-ubuntu の送信元が 10.215.0.0/16 だけになり、vm-spoke2（10.225.1.4）の HTTP はどの規則にも合わず 470", "allow-ubuntu の送信元に 10.225.0.0/16 を戻す"),
 "ts210_1": ("接続 cn-office の共有キーが MinatoVpnKey2027 に変わり、R1（MinatoVpnKey2026）と合わないので IKE が成立しない", "接続の共有キーを MinatoVpnKey2026 に戻す（R1 と同じに）"),
 "ts210_2": ("スポーク側のピアリング peer-spoke-hub の「リモート ゲートウェイを使用」が無効。VPN ゲートウェイがスポーク（10.216.0.0/16）を広告せず、スポークにも社内へのルートがない", "peer-spoke-hub でリモート ゲートウェイを使用する"),
 "ts210_3": ("privatelink.blob.core.windows.net の vnet-odai206 へのリンクが消されていた。受信エンドポイントが VNet から見た名前を引いても privatelink のゾーンが見えず、パブリック IP（20.60.172.4）を返す → パブリック ネットワーク アクセス無効で AuthorizationFailure", "privatelink.blob.core.windows.net に vnet-odai206 へのリンクを作り直す（自動登録なし）"),
}


def prompt(dev, inner=None):
    return {"ADMIN": "[root@admin ~]#", "R1": "R1#"}.get(inner or dev, "%s:~$" % (inner or dev))


def lines(dev, cmds):
    out, inner = [], None
    for x in cmds:
        if not x:
            continue
        out.append("%s %s" % ("azureuser@%s:~$" % inner if inner else prompt(dev), x))
        m = re.match(r"ssh (?:-p \d+ )?azureuser@\S+$", x)
        if m:
            inner = "（VM）"
        elif x == "exit" and inner:
            inner = None
    return out


def block(dev, cmds):
    cmds = [c for c in cmds if c != ""]
    return "%s：\n\n```\n%s\n```\n" % (dev, "\n".join(cmds))


def main():
    md = []
    for n in sorted(ANS):
        A = ANS[n]
        md.append("<!--SEC a%d-->" % n)
        md.append("## 解答例 お題 %d %s\n" % (n, A["title"]))
        if n == 203:
            md.append("ADMIN の Azure CLI（az コマンド、サインイン済み）で作る例です。ポータルで作るときは手順書（Azure 編）を見てください。同じリソースができます。\n")
        for i, s in enumerate(A["secs"], 1):
            t = re.sub(r"^[①-⑩]+\s*", "", s["t"])
            md.append("%d. %s\n" % (i, t))
            for st in s["do"]:
                if st.get("k") == "r1vpn":
                    md.append(block("R1（{PIP} は pip-vgw の IP）", [c.replace("{PIP}", "{PIP}") for c in R1VPN]))
                else:
                    md.append(block(st["dev"], st["cmds"]))
            parts = []
            for c in s["check"]:
                parts += lines(c["dev"], c["cmds"])
            if parts:
                md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
        if n in NOTE:
            md.append(NOTE[n] + "\n")
    md.append("<!--SEC a208-->")
    md.append("## 解答例 お題 208〜210 障害対応（Azure 編）\n")
    md.append("| 件 | 原因 | 直し方 |\n| --- | --- | --- |")
    for tid in ts_az.T:
        c, f = CAUSE[tid]
        md.append("| %s | %s | %s |" % (tid[2:].replace("_", "-"), c.replace("|", "\\|"), f.replace("|", "\\|")))
    md.append("")
    md.append("ポータルでは：208-1 nsg-web → 受信セキュリティ規則 → Deny-Internet-Temp → 削除／208-2 lb-web → 正常性プローブ → hp-http → ポート 80／208-3 vnet-odai204 → サブネット → snet-web → NAT ゲートウェイ／209-1 rt-spoke → サブネット → ＋関連付け／209-2 rt-spoke → ルート → default-to-fw → ネクスト ホップ アドレス／209-3 fwp-odai205 → アプリケーション規則 → app-web → 編集 → 送信元／210-1 cn-office → 共有キー／210-2 vnet-odai206-spoke → ピアリング → peer-spoke-hub → リモート ゲートウェイ／210-3 privatelink.blob.core.windows.net → 仮想ネットワーク リンク → ＋追加。\n")
    for tid, (rep, rexp, fix, cmd, cexp) in ts_az.T.items():
        md.append("%s の確かめ方と直し方（az コマンド）：\n" % tid[2:].replace("_", "-"))
        md.append("再現：\n\n```\n%s\n```\n" % "\n".join(lines("ADMIN", rep)))
        md.append(block("ADMIN（直す）", fix))
        md.append("確認：\n\n```\n%s\n```\n" % "\n".join(lines("ADMIN", cmd)))
    open("docs/answers_az.md", "w", encoding="utf8").write("\n".join(md) + "\n")
    print(len("\n".join(md)))


if __name__ == "__main__":
    main()
