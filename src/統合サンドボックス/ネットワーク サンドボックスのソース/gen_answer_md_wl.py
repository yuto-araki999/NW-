"""answers_wl.py から、お題集の「解答例」タブに足す markdown を作る（docs/answers_wl.md）。
手順は run_answers_wl.py でサンドボックスに流して確かめたもの。画面の操作（J）は「画面：…」、待ち（W）は「（N 秒ほど待つ）」で書く。"""
import re
from answers_wl import ANS

NOTE = {
 179: "考え方：AP は「アドレスを取る → WLC を見つける（option 43・同じサブネット・primary-base）→ 管理インターフェースに CAPWAP で登録 → タグに従って SSID を出す」の順に動きます。止まったら、どの段で止まったかを AP の画面（理由）と show ap summary で見分けます。WLAN・ポリシープロファイル・ポリシータグ・AP のタグの 4 つがそろってはじめて、決めた VLAN に端末が入ります。画面なら、WLC1 を選んで「ワイヤレス」の欄（全般・WLAN・ポリシープロファイル・ポリシータグ・AP のタグ）で同じ設定ができます。",
 180: "考え方：SSID を分けるのは入口だけで、本当に分けるのは VLAN です。ローカルモードでは端末の通信は WLC から出るので、WLC にその VLAN があり、上のトランクで通っていること。ゲストを社内に入れない仕切りは、ゲストの VLAN の出口（CORE の SVI）の ACL で作ります。",
 181: "考え方：802.1X では、WLC は「認証する人（ISE）に聞く係」です。WLC の認証リスト → サーバーグループ → RADIUS サーバー（鍵）とたどり、ISE は登録したネットワークデバイス（鍵）からの問い合わせにだけ答えます。ISE が返す VLAN を使うのは WLC のポリシープロファイルの aaa-override です。ISE の設定は、ISE1 をダブルクリックして画面で入れます（解答例のコマンドは同じ内容を入れたもの）。",
 182: "考え方：FlexConnect は「AP をどこで動かすか（サイトタグ）」と「どの WLAN を拠点で折り返すか（ポリシープロファイルの no central switching）」の 2 つで決まります。折り返した通信は AP のスイッチのポートから、Flex プロファイルで決めた VLAN のタグを付けて出るので、拠点のスイッチのトランクとそろえます。",
 183: "考え方：AP を近くに並べるほど電波は強くなりますが、同じチャネルだとお互いが邪魔をして遅くなります。チャネルを分け、出力を少し下げて、隣の AP とほどよく重なる（-67〜-72 dBm くらいで乗り換えられる）ように設計します。ふだんは RRM（DCA・TPC）に任せ、固定するのは理由があるときだけです。",
}

TS = [
 ("184-1", "ACC-1F の Gi1/0/3 を VLAN 20（社員の有線）にしていた。ACC-1F の上りは VLAN 11 しか通さないので、AP は DHCP が取れず 169.254 のまま WLC を探せない", "Gi1/0/3 を switchport access vlan 11 → AP が 10.179.11.x を取り登録 → ap name … name AP-1F-03、ap <新しい AP の MAC> に policy-tag PT-HQ"),
 ("184-2", "CORE の Vlan11 の入りに ACL AP-IN（DHCP と ICMP だけ許可）を入れた。CAPWAP（UDP 5246・5247）が止まり、AP が WLC から外れた", "ip access-list extended AP-IN で no deny ip any any → permit udp any host 10.179.10.5 range 5246 5247 → deny ip any any"),
 ("184-3", "交換した AP は MAC が違うので、ap 00a2.ee41.3204 のタグが当たらず default-policy-tag。MINATO-STAFF が default-policy-profile（VLAN 1）で出て、VLAN 1 には DHCP がない", "no ap 00a2.ee41.3204 → ap <新しい MAC>（policy-tag PT-HQ）→ ap name <新しい AP の名前> name AP-1F-02"),
 ("185-1", "PP-CORP を shutdown にした。WLAN CORP は UP でも、組になるポリシープロファイルが無効なので AP が MINATO-CORP を出さない", "wireless profile policy PP-CORP → no shutdown"),
 ("185-2", "ISE1 の WLC1 の共有シークレットだけ Minato#Rad185 に変えた。WLC1 は古い鍵のまま（Live Logs に 11036）", "WLC1 の radius server ISE1 で key Minato#Rad185（または ISE1 を戻す。そろえるのが大事）"),
 ("185-3", "PP-CORP の aaa-override がない。ISE1 が VLAN DEV を返しても使わず、PP-CORP の VLAN 40 になる", "wireless profile policy PP-CORP → aaa-override → DEV1 をつなぎ直す（wireless client mac-address 8c8d.288d.4312 deauthenticate でも）"),
 ("186-1", "BR-SW の Fa0/1 のトランクを allowed vlan 110 だけにした。AP-BR-01 自身（ネイティブ 110）は登録できるが、端末の VLAN 120 が通らない", "interface Fa0/1 → switchport trunk allowed vlan add 120"),
 ("186-2", "AP-BR-01・02 の 5 GHz を両方 ch36（2.4 GHz も ch1）に固定した。お互いが強く聞こえて同一チャネル干渉、使用率が 50% を超えて遅い", "ap name AP-BR-01 dot11 5ghz channel global（02 も、24ghz も）で RRM に任せる（または 36 と 44 のように別のチャネルに固定）"),
 ("186-3", "AP-BR-02 の 5 GHz を出力レベル 8（-1 dBm）にし、2.4 GHz を止めた。倉庫まで電波が届かない", "ap name AP-BR-02 dot11 5ghz txpower auto → ap name AP-BR-02 no dot11 24ghz shutdown"),
]


def block(dev, cmds):
    return "%s：\n\n```\n%s\n```\n" % (dev, "\n".join(cmds))


def main():
    md = []
    for n in sorted(ANS):
        A = ANS[n]
        md.append("<!--SEC a%d-->" % n)
        md.append("## 解答例 お題 %d %s\n" % (n, A["title"]))
        for i, s in enumerate(A["secs"], 1):
            t = re.sub(r"^[①-⑩]+\s*", "", s["t"])
            md.append("%d. %s\n" % (i, t))
            grp = []
            for st in s["do"]:
                if st["k"] == "wait":
                    grp.append(["wait", st["s"]]); continue
                if st["k"] == "js":
                    grp.append(["js", st["desc"]]); continue
                cmds = [c for c in st["cmds"] if c != ""]
                grp.append(["do", [st["dev"]], cmds])
            for g in grp:
                if g[0] == "wait":
                    md.append("（%d 秒ほど待つ）\n" % g[1])
                elif g[0] == "js":
                    md.append("画面：%s\n" % g[1])
                else:
                    md.append(block(g[1][0], g[2]))
            parts = []
            for c in s["check"]:
                if c["k"] == "js":
                    parts.append("# ── %s" % c["desc"]); continue
                pc = c["dev"].startswith(("NOTE", "GUEST", "SALES", "DEV"))
                for x in c["cmds"]:
                    if x == "":
                        continue
                    parts.append(("%s C:\\> %s" if pc else "%s# %s") % (c["dev"], x))
            if parts:
                md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
        if n in NOTE:
            md.append(NOTE[n] + "\n")
    md.append("<!--SEC a184-->")
    md.append("## 解答例 お題 184〜186 障害対応（無線 LAN 編）\n")
    md.append("| 件 | 原因 | 直し方 |\n| --- | --- | --- |")
    for k, c, f in TS:
        md.append("| %s | %s | %s |" % (k, c.replace("|", "\\|"), f.replace("|", "\\|")))
    open("docs/answers_wl.md", "w", encoding="utf8").write("\n".join(md) + "\n")
    print(len("\n".join(md)))


if __name__ == "__main__":
    main()
