"""answers_jp1.py から、お題集の「解答例」タブに足す markdown を作る（docs/answers_jp1.md）。
手順は run_answers_jp1.py でサンドボックスに流して確かめたもの。画面の操作（J）は「画面：…」、待ち（W）は「（N 秒ほど待つ）」で書く。"""
import re
from answers_jp1 import ANS

NOTE = {
 161: "考え方：イベントは「発生したサーバー → 転送設定（forward）→ 構成定義で決めた上位」の順に流れます。構成定義はマネージャーで書いて配り、転送の条件は各サーバーで決めます。届かないときは、発生したサーバーの jevexport（自分の DB にある？）→ forward → jbsrt_get の順に見ます。",
 162: "考え方：ログファイルトラップは「始めてからあとに書かれた行」だけを見ます。ACTDEF は上から順に比べ、最初に合った行の ID と重大度になります。MARKSTR に合う行は捨てます。再起動しても続けるものは jevlog_start.conf、Windows のイベントログトラップはサービスのスタートアップの種類に気をつけます。",
 163: "考え方：自動アクションは「マネージャーが依頼 → 実行するサーバーの JP1/Base がマッピングで OS ユーザーに置き換えて動かす」の 2 段です。マッピングは実行する側に書きます。抑止（det）はアクションの定義ごとなので、ホストごとに分けたいときは定義を分けます。重大度変更の条件は、変える前のイベントで判定します。",
 164: "考え方：ジョブは AJS01 → 実行エージェント（20242）で渡し、実行エージェント → AJS01（20243）で終わりを知らせます。どの OS ユーザーで動くかは、実行先のユーザーマッピング（un= を書いたらその OS ユーザーも）で決まります。PC ジョブは OS ユーザーのパスワードを JP1/Base に登録しておきます。",
 165: "考え方：起動条件は ajsentry -c で登録したときだけ見張ります。ファイルの作成の監視は、見張り始めたあとに作られたファイルで成立します。リカバリージョブ（rj）は前のジョブが異常のときだけ動き、ajsrerun は失敗したジョブから動かしなおします。",
 166: "考え方：休業日はジョブグループのカレンダー（cl・op）で決め、休業日に当たったときの扱いはジョブネットの sh（ca 動かさない・be 前・af 後）と shd（何日までずらすか）で決めます。グループは優先度の高い順に、同時実行数が空いているエージェントへ配ります。",
 167: "考え方：エージェントは自分から PFM - Manager（22285/tcp）につながり、性能データを渡します。アラームはアラームテーブルにまとめてエージェントに関連付けると見張り始めます。JP1 イベントはエージェントのサーバー（Action Handler=LOCAL）から出るので、forward もエージェントのサーバーで書きます。",
 168: "考え方：NNMi の JP1 への転送は「最小の重大度」と「ノードグループ」で絞ります。保守で止める機器は管理モードを OUTOFSERVICE にし、隣の機器のインタフェースも管理対象外にします。終わったら必ず MANAGED に戻します。",
 169: "考え方：冗長化は「止まったときに何が代わりをするか」を決めておくことです。イベントは再送（forward-limit のあいだ）、ジョブは実行エージェントグループ、一時的な失敗は自動アクションの再実行。自動アクションを動かすサーバー（AJS01）には、依頼元 jp1im1 のマッピングが要ります。",
}

TS = [
 ("170-1", "WEB02 を入れなおして構成定義がなくなり（jbsrt_get に上位がない）、しかも firewalld の 20306・20238/tcp が閉じている。jbsrt_distrib も web02 だけ失敗する", "WEB02 で firewall-cmd --add-port=20306/tcp --add-port=20238/tcp --permanent → --reload → JP1IM1 で jbsrt_distrib（y）→ WEB02 で jbsrt_get"),
 ("170-2", "AP01 の forward の E.SEVERITY から Warning を消した（Emergency Alert Critical Error だけ）", "forward を E.SEVERITY IN Emergency Alert Critical Error Warning に戻す（Set-Content）→ jevreload"),
 ("170-3", "WEB01 の /etc/hosts から jp1im1 の行を消した。上位の名前が引けず転送に失敗し、イベントは再送待ちでたまっている（統合トレースログ）", "echo '10.161.10.10  jp1im1' >> /etc/hosts（数秒で、たまっていたイベントも再送されて届く）"),
 ("171-1", "applog.conf の ERROR の ACTDEF を \"error\"（小文字）に書き換えた。正規表現は大文字と小文字を区別するので ERROR の行に合わない", "ACTDEF=<Error>00000111 \"ERROR\" に戻す → jevlogreload -a APPLOG"),
 ("171-2", "jevlog_start.conf の監視ファイルを /var/log/message（s が抜けた）にした。再起動のとき DBLOG が始まらない（統合トレースログに「監視するファイルがありません」）", "/var/log/messages に直す → jevlogstart -a DBLOG -f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages（または JP1/Base の再起動）"),
 ("171-3", "JP1_Base_Evtrap のスタートアップの種類を Manual にした。再起動で止まったまま", "Set-Service JP1_Base_Evtrap -StartupType Automatic → Start-Service JP1_Base_Evtrap"),
 ("172-1", "WEB02 の jp1BsUmap.conf を jp1admin:ajs01:root にした（依頼元の jp1im1 の行がない）。RESTART-HTTPD が「ユーザーマッピングが定義されていません」で実行できない", "jp1admin:jp1im1:root を足す → jbsmkumap → systemctl start httpd（すぐに試すと det 300 の抑止に当たる）"),
 ("172-2", "jcochsev.conf に E.SEVERITY IN Critical を足した。条件は変える前のイベント（Error）で判定するので、合わなくなった", "その行を消す → jco_spmd_reload"),
 ("172-3", "MAIL-OPS に det 3600 を入れた。抑止はアクションの定義ごとなので、1 時間のあいだほかの Error 以上のメールも止まる（jcashowa に「抑止」）", "det の行を消す → jcamakea → jcachange（数を減らしたいなら繰り返しイベントでまとめる）"),
 ("173-1", "DB01 のユーザーマッピングを jp1admin:ajs01:root にした（batch がない）。un=batch の DBBKUP が起動失敗", "jp1admin:ajs01:root,batch に戻す → jbsmkumap → ajsrerun -F AJSROOT1 /MINATO/NIGHTLY"),
 ("173-2", "WEB01 の 20242/tcp が --permanent なしで開けてあり、再起動で閉じた（ajsagtshow の CONNECT が Uc）", "firewall-cmd --add-port=20242/tcp --permanent → --reload → ajsrerun"),
 ("173-3", "Administrator のパスワードを変えたが、JP1/Base に登録したパスワード（jbsmkpass）は古いまま。PC ジョブがログオンできずに起動失敗", "jbsmkpass -u Administrator -p P@ssw0rd2027 → ajsrerun"),
 ("174-1", "SALES を ajsentry -n（即時実行）で登録しなおした。1 回だけ動いて（ファイルがないので IMPORT は異常）終わり、起動条件を見張っていない", "ajsleave → ajsentry -F AJSROOT1 -c /MINATO/SALES → sales.csv をいったんよけて、10 秒以上たってから置きなおす"),
 ("174-2", "定義を上書きしたとき RECOVER を ty=j（ふつうのジョブ）にした。IMPORT が異常のときに動かない", "ajsleave → ajsprint で出して RECOVER を ty=rj に → ajsdefine -F AJSROOT1 -d /MINATO -f → ajsentry -c → NG のファイルは手で /data/error へ（または置きなおして確かめる）"),
 ("174-3", "AJS01 の 20243/tcp（終了の通知）を閉じた。DB01 でジョブは終わっても、AJS01 に知らせが届かず実行中のまま", "firewall-cmd --add-port=20243/tcp --permanent → --reload（たまっていた知らせが届き、NOTIFY へ進む）"),
 ("175-1", "カレンダーを定義しなおしたとき cl=2027/1/3 を cl=2027/1/4 と書いた。1/4 が休業日になり、第 1 運用日が 1/5", "DAILY・MONTHLY・WEEKLY・REPORT を ajsleave → ajsprint /MINATO で出して cl=2027/1/3 に → ajsdefine -F AJSROOT1 -f → 3 つを ajsentry"),
 ("175-2", "WEB02 の同時実行数を 0（00:00-00:00=0）にしたまま。グループの中で WEB02 にはジョブが配られず、WEB01（同時実行数 1）で 1 つずつ動く", "ajsagtalt -a WEB02 -c 00:00-00:00=5（メンテナンスは保留 -t h／-t e を使うと戻し忘れに気づきやすい）"),
 ("175-3", "WEEKLY の shd=3。1/1（金）から前の運用日（12/28（月））までは 4 日なので、ずらせずに実行しない", "ajsleave → shd=1,4 にして ajsdefine -d /MINATO -f → ajsentry"),
 ("176-1", "DB01 の接続先を pfm1（存在しない名前）にした。エージェントが PFM01 に登録されない", "jpcspm stop -key all → jpcconf mgrhost define -host pfm01 -y → jpcspm start -key all"),
 ("176-2", "MINATO UNIX の Disk Free を inactive にしたまま", "jpctool alarm active -key UNIX -table \"MINATO UNIX\" -alarm \"Disk Free\""),
 ("176-3", "WEB01 の forward を標準（Warning 以上と 00000201）にした。回復の 00000301 Information が送られない（PFM の JP1 イベントは WEB01 から出る）", "B.ID IN 00000201 00000301 00000302 に足す → jevreload"),
 ("177-1", "保守のあと SW-FL2 を OUTOFSERVICE のままにした（状態は無効、ポーリングしない）", "nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode MANAGED"),
 ("177-2", "ノードグループ「ネットワーク機器」の条件をルーターだけにした。SW-FL1 がグループから外れ、JP1 に転送されない", "［ノードグループ］で条件のカテゴリにスイッチを戻す"),
 ("177-3", "［インシデントの設定］で NodeDown・InterfaceDown を警戒域にした。JP1 には Warning で届く", "［インシデントの設定］で NodeDown・InterfaceDown の重大度を既定に戻す"),
 ("178-1", "WEB01 の conf の forward-limit を 10 秒にした。マネージャーが止まっている間のイベントを 10 秒で捨てる（統合トレースログに「破棄しました」）", "forward-limit 86400 に戻す → jevreload（またはイベントサービスの再起動）"),
 ("178-2", "NIGHTLY を上書きしたとき REPORT を ex=\"WEB01\" にした。WEB01 が止まると WEB02 に回らない", "ajsleave → ex=\"WEBGRP\" にして ajsdefine -d /MINATO -f → ajsentry"),
 ("178-3", "AJS01 のマッピングから jp1admin:jp1im1:root を消した。RERUN-NIGHTLY が「ユーザーマッピングが定義されていません」で実行できない", "jp1admin:jp1im1:root を足す → jbsmkumap → 残っている NIGHTLY は ajsrerun で手で動かす"),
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
                if grp and grp[-1][0] == "do" and grp[-1][2] == st["cmds"]:
                    grp[-1][1].append(st["dev"])
                else:
                    cmds = [c + ("      # 「Do you want to distribute …? [Y/N]」に " + st["ans"][0] if c == "jbsrt_distrib" and st.get("ans") else "") for c in st["cmds"]]
                    grp.append(["do", [st["dev"]], cmds])
            for g in grp:
                if g[0] == "wait":
                    md.append("（%d 秒ほど待つ）\n" % g[1])
                elif g[0] == "js":
                    md.append("画面：%s\n" % g[1])
                else:
                    devs = g[1]
                    md.append(block("・".join(devs) + ("（どちらも同じ）" if len(devs) == 2 else "（すべて同じ）" if len(devs) > 2 else ""), g[2]))
            parts = []
            for c in s["check"]:
                if c["k"] == "js":
                    parts.append("# ── %s" % c["desc"]); continue
                for x in c["cmds"]:
                    parts.append(("%s> %s" % (c["dev"], x)) if c["dev"] == "AP01" else ("%s# %s" % (c["dev"], x)))
            if parts:
                md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
        if n in NOTE:
            md.append(NOTE[n] + "\n")
    md.append("<!--SEC a170-->")
    md.append("## 解答例 お題 170〜178 障害対応（JP1 編）\n")
    md.append("| 件 | 原因 | 直し方 |\n| --- | --- | --- |")
    for k, c, f in TS:
        md.append("| %s | %s | %s |" % (k, c.replace("|", "\\|"), f.replace("|", "\\|")))
    open("docs/answers_jp1.md", "w", encoding="utf8").write("\n".join(md) + "\n")
    print(len("\n".join(md)))


if __name__ == "__main__":
    main()
