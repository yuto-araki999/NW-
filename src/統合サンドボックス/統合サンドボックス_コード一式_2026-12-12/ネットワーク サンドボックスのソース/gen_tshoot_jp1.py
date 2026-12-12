#!/usr/bin/env python3
"""add_tshoot_jp1.js：障害対応（JP1 編）お題 170〜178。お題 161〜169 を解答例どおりに仕上げた状態
（run_answers_jp1.py が書く out/snap/odaiNNN.json）に、問い合わせ 1 件分の障害を入れたテンプレート。
python3 gen_tshoot_jp1.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(D, "out", "snap")


def js(s):
    return json.dumps(s, ensure_ascii=False)


def LX(dev, cmds): return ("lx", dev, cmds)
def PS(dev, cmds): return ("ps", dev, cmds)
def JS(code): return ("js", code)
def WAIT(sec): return ("w", sec)


def HEREDOC(path, lines):
    return ["cat > %s <<'EOF'" % path] + lines + ["EOF"]


def PSARR(lines):
    return "@(" + ",".join("'" + l.replace("'", "''") + "'" for l in lines) + ")"


def PLANNOW(dev, path):
    """計画実行の次の世代を「いま」の予定にする（夜間の実行が起きたことにする）"""
    return JS("const A=ajsOf(N.dev(%s)), R=A.reg[%s]; const G=R&&R.gens.filter(function(g){ return g.st==='開始時刻待ち'; })[0]; if(G) G.plan=ajsNow()-1000;" % (js(dev), js(path)))


def OFF(dev, off=True):
    return JS("N.dev(%s).off=%s; N.recompute();" % (js(dev), "true" if off else "false"))


UMAP = "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf"
FWDP = "/etc/opt/jp1base/conf/event/servers/default/forward"
CONFP = "/etc/opt/jp1base/conf/event/servers/default/conf"
WFWD = r"C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward"
UMAP_HEAD = ["; JP1/Base - User Mapping Definition File", "; JP1ユーザー名:サーバーホスト名:OSユーザー名[,OSユーザー名...]", "; サーバーホスト名の * はすべてのホスト"]
ACT_RESTART = ["act RESTART-HTTPD", "    cmt httpd が止まったら登録ホストで再起動する", "    aid 1", "    eid 00000141", "    cnd", "        B.SOURCESERVER IN web01 web02", "    end-cnd",
               "    usr jp1admin", "    hst $EVHOST", "    cmd systemctl restart httpd; systemctl is-active httpd", "    det 300", "end-act"]
ACT_MAIL_DET = ["act MAIL-OPS", "    prm 1", "    cmt Error 以上を運用担当にメール（同じ障害のメールが続かないように 1 時間抑止）", "    aid 2", "    eid *", "    cnd", "        E.SEVERITY IN Emergency Alert Critical Error", "    end-cnd",
                "    usr jp1admin", '    cmd echo "$EVMSG" | mail -s "[JP1] $EVSEV $EVHOST $EVID" ops', "    det 3600", "end-act"]
CHSEV_BAD = ["DESC_VERSION=2", "def ORDER-EXPORT", "    cmt 受注の出力の失敗は致命的にする（間違えてほかのイベントを変えないように重大度でも絞る）", "    cnd", "        B.ID IN 00000131", "        B.MESSAGE SUBSTR OrderExport", "        E.SEVERITY IN Critical", "    end-cnd", "    sev Critical", "end-def"]
SALES_J = ["unit=SALES,,jp1admin,;", "{", "    ty=n;", "    ar=(f=IMPORT,t=NOTIFY);", "    ar=(f=IMPORT,t=RECOVER);",
           "    unit=.CONDITION,,jp1admin,;", "    {", "        ty=rc;", "        unit=WATCH,,jp1admin,;", "        {", "            ty=flwj;", '            flwf="/data/in/sales.csv";', "            flwc=c;", "            flwi=10;", '            ex="DB01";', "        }", "    }",
           "    unit=IMPORT,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/import.sh";', '        ex="DB01";', '        un="batch";', "    }",
           "    unit=NOTIFY,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/notify.sh";', '        ex="WEB01";', "    }",
           "    unit=RECOVER,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/recover.sh";', '        ex="DB01";', '        un="batch";', "    }", "}"]


def cal166(closed_last="2027/1/3"):
    cl = ("2026/12/29", "2026/12/30", "2026/12/31", "2027/1/1", "2027/1/2", closed_last)
    return (["unit=MINATO,,jp1admin,;", "{", "    ty=g;", "    cl=sa;", "    cl=su;"] + ["    cl=%s;" % d for d in cl] + ["    op=2026/12/26;",
            "    unit=DAILY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,en;", "        st=1,07:00;", "        cy=1,(1,d);", "        sh=1,ca;", "        unit=DJOB,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="daily";', '            ex="WEBGRP";', "        }", "    }",
            "    unit=MONTHLY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,*1;", "        st=1,06:00;", "        unit=MJOB,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="monthly";', '            ex="WEBGRP";', "        }", "    }",
            "    unit=WEEKLY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,fr;", "        st=1,18:00;", "        sh=1,be;", "        shd=1,3;", "        unit=WJOB,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="weekly";', '            ex="WEBGRP";', "        }", "    }",
            "    unit=REPORT,,jp1admin,;", "    {", "        ty=n;"] + sum([["        unit=R%d,,jp1admin,;" % i, "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="part%d";' % i, '            ex="WEBGRP";', "        }"] for i in (1, 2, 3)], []) + ["    }", "}"])


NIGHTLY169_WEB01 = ["unit=NIGHTLY,,jp1admin,;", "{", "    ty=n;", "    sd=1,en;", "    st=1,02:00;", "    cy=1,(1,d);", "    ar=(f=DBBKUP,t=REPORT);",
                    "    unit=DBBKUP,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/db_backup.sh";', '        ex="DB01";', '        un="batch";', "    }",
                    "    unit=REPORT,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/report.sh";', '        ex="WEB01";', "    }", "}"]
FWD_STD = ["to-upper", "E.SEVERITY IN Emergency Alert Critical Error Warning", "OR", "B.ID IN 00000201", "end-to"]

SCEN = [
    # ---------------- お題 170 JP1/Base と JP1/IM3 の基本（お題 161）
    dict(id="ts170_1", no="170-1", base=161, title="WEB02 のイベントが JP1/IM3 に出ない",
         ticket="WEB02 で jevsend で出した Error のイベントが、JP1IM1 の IM - View に出ない。WEB01・AP01 のイベントは出る。作業記録：WEB02 は先週ディスクを交換したので、OS と JP1/Base を入れなおした（転送設定 forward は控えから戻した）。",
         steps=[LX("web2", ["jbsrt_del", "firewall-cmd --remove-port=20306/tcp --remove-port=20238/tcp --permanent", "firewall-cmd --reload",
                            "jevsend -i 102 -m 'httpd error (after reinstall)' -e SEVERITY=Error"])],
         note=["WEB02 のイベントだけ届かない", "", "", "WEB02 で jbsrt_get（上位はだれ？）", "→ JP1IM1 で jbsrt_distrib の結果と、WEB02 のポート"]),
    dict(id="ts170_2", no="170-2", base=161, title="AP01 の Warning が届かない",
         ticket="AP01（Windows）で出る Warning のイベントが IM - View に出ない。Error は出る。作業記録：AP01 の転送設定ファイル（forward）を、テストのイベントが多すぎるので見直して jevreload した。",
         steps=[PS("ap1", ["Set-Content -Path '" + WFWD + "' -Value " + PSARR(["to-upper", "E.SEVERITY IN Emergency Alert Critical Error", "OR", "B.ID IN 00000201", "end-to"]), "jevreload",
                           "jevsend -i 104 -m 'order queue is growing' -e SEVERITY=Warning", "jevsend -i 103 -m 'order service error' -e SEVERITY=Error"])],
         note=["AP01 の Warning だけ届かない", "（Error は届く）", "", "AP01 で jevexport（AP01 自身には出ている？）", "→ forward の条件"]),
    dict(id="ts170_3", no="170-3", base=161, title="WEB01 のイベントが朝から届かない",
         ticket="今朝から WEB01 のイベントが IM - View に 1 件も出ない。WEB02・AP01 のイベントは出る。作業記録：WEB01 の /etc/hosts を整理して、古い行を消した。",
         steps=[LX("web1", ["sed -i '/jp1im1/d' /etc/hosts", "jevsend -i 101 -m 'disk usage 88%' -e SEVERITY=Warning"])],
         note=["WEB01 のイベントが届かない", "", "", "WEB01 で統合トレースログ", "/var/opt/hitachi/HNTRLib2/spool/hntr21.log", "→ 名前解決（getent hosts jp1im1）"]),
    # ---------------- お題 171 ログの監視（お題 162）
    dict(id="ts171_1", no="171-1", base=162, title="アプリの ERROR がイベントにならない",
         ticket="WEB01 のアプリ（/opt/minato/logs/app.log）に ERROR が出ているのに、JP1/IM3 に Error のイベント（00000111）が来ない。WARN（00000112）は来る。作業記録：applog.conf に FATAL の条件（Critical 00000113）を足して、jevlogreload で読み込みなおした。",
         steps=[LX("web1", HEREDOC("/etc/opt/jp1base/conf/event/applog.conf", ["FILETYPE=SEQ", 'MARKSTR="DEBUG"', 'ACTDEF=<Critical>00000113 "FATAL"', 'ACTDEF=<Error>00000111 "error"', 'ACTDEF=<Warning>00000112 "WARN"']) +
                    ["jevlogreload -a APPLOG", "echo '2026-11-29 09:10:01 ERROR payment api timeout' >> /opt/minato/logs/app.log", "echo '2026-11-29 09:10:05 WARN  slow response 4100ms' >> /opt/minato/logs/app.log"]), WAIT(12)],
         note=["ERROR がイベントにならない", "（WARN はなる）", "", "WEB01 で jevlogstat と applog.conf", "→ ログの行と ACTDEF の正規表現を見比べる"]),
    dict(id="ts171_2", no="171-2", base=162, title="DB01 の再起動のあと、DB のエラーが来ない",
         ticket="DB01 を再起動（カーネルの更新）してから、minato-db の ERROR が JP1/IM3 に来ない。作業記録：再起動の前に、jevlog_start.conf の見た目を整えた（コメントを足した）。",
         steps=[LX("db1", HEREDOC("/etc/opt/jp1base/conf/event/jevlog_start.conf", ["# JP1/Base 起動時に始めるログファイルトラップ", "# DB のログ（minato-db の ERROR）", "START_OPT=DBLOG:-f /etc/opt/jp1base/conf/event/dblog.conf /var/log/message"]) +
                    ["reboot"]), WAIT(2), LX("db1", ["logger -t minato-db 'ERROR deadlock detected on table orders'"])],
         note=["再起動のあと DB のエラーが来ない", "", "", "DB01 で jevlogstat", "→ 統合トレースログと jevlog_start.conf"]),
    dict(id="ts171_3", no="171-3", base=162, title="AP01 の再起動のあと、MinatoApp のエラーが来ない",
         ticket="AP01（Windows）を Windows Update で再起動してから、MinatoApp のエラー（00000131）が JP1/IM3 に来ない。作業記録：再起動の前に、使っていないサービスを「手動」にする整理をした。",
         steps=[PS("ap1", ["Set-Service JP1_Base_Evtrap -StartupType Manual", "Restart-Computer -Force"]), WAIT(2),
                PS("ap1", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: timeout'"])],
         note=["AP01 の再起動のあと届かない", "", "", "AP01 で Get-Service JP1_Base*", "→ スタートアップの種類"]),
    # ---------------- お題 172 JP1/IM3 の統合監視（お題 163）
    dict(id="ts172_1", no="172-1", base=163, title="WEB02 の httpd が自動で再起動されない",
         ticket="WEB02 の httpd が止まって、停止のイベント（00000141）も出たのに、自動で再起動されなかった（WEB01 では再起動される）。作業記録：WEB02 のユーザーマッピング（jp1BsUmap.conf）を、ほかのサーバーに合わせて書き直して jbsmkumap した。",
         steps=[LX("web2", HEREDOC(UMAP, UMAP_HEAD + ["jp1admin:ajs01:root"]) + ["jbsmkumap", "systemctl stop httpd", "jevsend -i 141 -m 'httpd stopped' -e SEVERITY=Error"]), WAIT(3)],
         note=["WEB02 だけ自動で再起動されない", "", "", "JP1IM1 で jcashowa（アクションの結果）", "→ WEB02 の jbsgetumap"]),
    dict(id="ts172_2", no="172-2", base=163, title="OrderExport の失敗が Critical にならない",
         ticket="AP01 の受注データの出力の失敗（OrderExport、00000131）が、IM - View で Critical にならず Error のまま。作業記録：重大度変更の定義（jcochsev.conf）に、間違えてほかのイベントを変えないように条件を 1 つ足して jco_spmd_reload した。",
         steps=[LX("im", HEREDOC("/etc/opt/jp1cons/conf/chsev/jcochsev.conf", CHSEV_BAD) + ["jco_spmd_reload"]),
                PS("ap1", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: timeout'"]), WAIT(3)],
         note=["重大度が変わらない", "", "", "JP1IM1 で jcoevtreport（変更前の重大度）", "→ jcochsev.conf の条件"]),
    dict(id="ts172_3", no="172-3", base=163, title="Critical のメールが来なかった",
         ticket="運用担当（ops）に、WEB01 の httpd 停止（Error）のメールは来たが、そのすぐあとの AP01 の受注データの出力の失敗（Critical）のメールが来なかった。作業記録：同じ障害でメールが何通も来ると言われたので、MAIL-OPS に抑止時間を入れて jcachange した。",
         steps=[LX("im", HEREDOC("/etc/opt/jp1cons/conf/action/actdef.conf", ["DESC_VERSION=4"] + ACT_RESTART + ACT_MAIL_DET) + ["jcamakea", "jcachange"]),
                LX("web1", ["systemctl stop httpd", "jevsend -i 141 -m 'httpd stopped' -e SEVERITY=Error"]), WAIT(3),
                PS("ap1", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: disk full'"]), WAIT(3)],
         note=["Critical のメールが来ない", "（Error のメールは来た）", "", "JP1IM1 で jcashowa", "→ actdef.conf の MAIL-OPS"]),
    # ---------------- お題 173 JP1/AJS3 の基本（お題 164）
    dict(id="ts173_1", no="173-1", base=164, title="夜間バッチの DBBKUP が起動失敗",
         ticket="夜間バッチ /MINATO/NIGHTLY が異常終了した（DBBKUP が起動失敗、LOGARC・EXPORT は動いていない）。作業記録：昨日、DB01 のユーザーマッピングを見直して、root だけにして jbsmkumap した。",
         steps=[LX("db1", HEREDOC(UMAP, UMAP_HEAD + ["jp1admin:ajs01:root"]) + ["jbsmkumap"]), PLANNOW("ajs", "/MINATO/NIGHTLY"), WAIT(4)],
         note=["DBBKUP が起動失敗", "", "", "AJS01 で ajsshow -R（状態）", "→ AJS3 - View の実行結果詳細、DB01 の jbsgetumap"]),
    dict(id="ts173_2", no="173-2", base=164, title="パッチ適用のあと LOGARC が起動失敗",
         ticket="WEB01 のパッチ適用（再起動）のあとの夜間バッチで、LOGARC（WEB01）が起動失敗になった。DBBKUP と EXPORT は正常終了。作業記録：WEB01 は再起動の前に、AJS3 のポート（20242/tcp）を firewall-cmd で開けなおしておいた。",
         steps=[LX("web1", ["firewall-cmd --remove-port=20242/tcp --permanent", "firewall-cmd --reload", "reboot"]), WAIT(2), PLANNOW("ajs", "/MINATO/NIGHTLY"), WAIT(5)],
         note=["WEB01 のジョブが起動失敗", "", "", "AJS01 で ajsagtshow -a WEB01（CONNECT）", "→ WEB01 の firewall-cmd --list-ports"]),
    dict(id="ts173_3", no="173-3", base=164, title="AP01 の EXPORT だけ起動失敗",
         ticket="夜間バッチの EXPORT（AP01 の PC ジョブ）だけ起動失敗になった。作業記録：AP01 の Administrator のパスワードを、定期変更の手順で P@ssw0rd2027 に変えた。",
         steps=[JS("const W=winOf(N.dev('ap1')); W.pw='P@ssw0rd2027'; const H=jbsOf(N.dev('ap1')); H.pw.administrator='P@ssw0rd';"), PLANNOW("ajs", "/MINATO/NIGHTLY"), WAIT(5)],
         note=["AP01 の PC ジョブが起動失敗", "", "", "AJS3 - View の実行結果詳細", "→ AP01 の統合トレースログと jbsmkpass"]),
    # ---------------- お題 174 起動条件・リカバリー・再実行（お題 165）
    dict(id="ts174_1", no="174-1", base=165, title="売上ファイルを置いても SALES が動かない",
         ticket="DB01 の /data/in に売上ファイル（sales.csv）を置いたのに、/MINATO/SALES が動かない（10 分たってもファイルがそのまま）。作業記録：昨日、SALES が動くかを確かめるため、いったん登録解除して（ajsleave）、ajsentry -n で登録しなおした。",
         steps=[LX("ajs", ["ajsleave -F AJSROOT1 /MINATO/SALES", "ajsentry -F AJSROOT1 -n /MINATO/SALES"]), WAIT(5), LX("db1", ["echo 2026-11-29,1500 > /data/in/sales.csv", "chown batch:batch /data/in/sales.csv"]), WAIT(3)],
         note=["ファイルを置いても動かない", "", "", "AJS01 で ajsshow -R（起動条件は監視中？）", "→ 登録のしかた（ajsentry のオプション）"]),
    dict(id="ts174_2", no="174-2", base=165, title="NG のファイルが /data/error によけられない",
         ticket="NG の行が入った売上ファイルが /data/error によけられず、/data/in に残ったまま（IMPORT は異常検出終了で、JP1/IM3 に 00004107 は出ている）。作業記録：先週、SALES の定義を ajsprint で出して直し、ajsdefine -f で上書きした。",
         steps=[LX("ajs", ["ajsleave -F AJSROOT1 /MINATO/SALES"] + HEREDOC("/root/ajs/sales_new.txt", SALES_J) + ["ajsdefine -F AJSROOT1 -d /MINATO -f /root/ajs/sales_new.txt", "ajsentry -F AJSROOT1 -c /MINATO/SALES"]), WAIT(4),
                LX("db1", ["echo NG,9999 > /data/in/sales.csv", "chown batch:batch /data/in/sales.csv"]), WAIT(16)],
         note=["リカバリーが動かない", "", "", "AJS01 で ajsshow -R（RECOVER の状態）", "→ ajsprint の ty"]),
    dict(id="ts174_3", no="174-3", base=165, title="SALES が実行中のまま終わらない",
         ticket="売上ファイルを置いてから 1 時間たっても、/MINATO/SALES が「実行中」のまま（DB01 では取り込みが終わっていて、ファイルは /data/done に移っている）。作業記録：AJS01 の firewalld を見直して、使っていないと思ったポートを閉じた。",
         steps=[LX("ajs", ["firewall-cmd --remove-port=20243/tcp --permanent", "firewall-cmd --reload"]), LX("db1", ["echo 2026-11-29,1600 > /data/in/sales.csv", "chown batch:batch /data/in/sales.csv"]), WAIT(16)],
         note=["実行中のまま", "（ジョブは DB01 で終わっている）", "", "AJS01 で ajsshow -R と firewall-cmd --list-ports", "→ 終わったことを知らせる通信の向き"]),
    # ---------------- お題 175 カレンダーと実行エージェントグループ（お題 166）
    dict(id="ts175_1", no="175-1", base=166, title="1 月の月次処理が 1/5 になっている",
         ticket="月次処理 /MINATO/MONTHLY の 1 月の実行予定が 2027/01/05（火）になっている。1 月の最初の営業日は 1/4（月）のはず。作業記録：年末年始のカレンダーを見直して、ジョブグループ MINATO を定義しなおした（ajsdefine -f）。",
         steps=[LX("ajs", ["ajsleave -F AJSROOT1 /MINATO/DAILY", "ajsleave -F AJSROOT1 /MINATO/MONTHLY", "ajsleave -F AJSROOT1 /MINATO/WEEKLY", "ajsleave -F AJSROOT1 /MINATO/REPORT"] + HEREDOC("/root/ajs/cal.txt", cal166("2027/1/4")) +
                    ["ajsdefine -F AJSROOT1 -f /root/ajs/cal.txt", "ajsentry -F AJSROOT1 /MINATO/DAILY", "ajsentry -F AJSROOT1 /MINATO/MONTHLY", "ajsentry -F AJSROOT1 /MINATO/WEEKLY"])],
         note=["月次の予定が 1 日ずれた", "", "", "AJS01 で ajsshow -s /MINATO/MONTHLY", "→ ajsprint /MINATO の cl（休業日）"]),
    dict(id="ts175_2", no="175-2", base=166, title="REPORT がいつもの 3 倍かかる",
         ticket="/MINATO/REPORT（R1〜R3）が、いつもより 3 倍近く時間がかかる。WEB02 ではジョブが動いていないように見える。作業記録：先週の WEB02 のメンテナンスのとき、ジョブが WEB02 に配られないように設定を変えた（メンテナンスは終わっている）。",
         steps=[LX("ajs", ["ajsagtalt -a WEB02 -c 00:00-00:00=0", "ajsentry -F AJSROOT1 -n /MINATO/REPORT"]), WAIT(3)],
         note=["REPORT が遅い", "（WEB02 で動いていない）", "", "AJS01 で ajsagtshow -a WEB02", "→ JOBLMT（同時実行数）"]),
    dict(id="ts175_3", no="175-3", base=166, title="年始の週次処理が予定にない",
         ticket="経理部から：1/1（金・休業日）の週の週次処理 /MINATO/WEEKLY が実行予定に出ていない。休業日の金曜は前の営業日に振り替える約束のはず（12/28（月）に動いてほしい）。",
         steps=[],
         note=["年始の週の週次がない", "", "", "AJS01 で ajsshow -s /MINATO/WEEKLY", "→ 振り替えの方向（sh）と最大振替日数（shd）"]),
    # ---------------- お題 176 JP1/PFM の性能監視（お題 167）
    dict(id="ts176_1", no="176-1", base=167, title="DB01 の性能データが来ない",
         ticket="PFM - Web Console で DB01（UA1db01）の性能データが更新されず、DB01 のアラームも来ない。作業記録：DB01 の JP1/PFM - Agent を入れなおして、接続先の PFM - Manager を設定しなおした。",
         steps=[LX("db1", ["jpcspm stop -key all", "jpcconf mgrhost define -host pfm1 -y", "jpcspm start -key all"]), WAIT(8)],
         note=["DB01 のデータが来ない", "", "", "PFM01 で jpctool service list", "→ DB01 で jpcconf mgrhost display"]),
    dict(id="ts176_2", no="176-2", base=167, title="ディスクが少ないのに通知が来ない",
         ticket="DB01 の / の空きが 5 GB を切ったのに、JP1/IM3 にディスクのイベント（00000302）が来ない。作業記録：先週、ディスクの作業のときにアラームが鳴りやまないので、アラームを 1 つ止めた（作業は終わっている）。",
         steps=[LX("pfm", ["jpctool alarm inactive -key UNIX -table \"MINATO UNIX\" -alarm \"Disk Free\""]), LX("db1", ["fallocate -l 12G /var/tmp/big"]), WAIT(8)],
         note=["ディスクのアラームが来ない", "", "", "PFM01 で jpctool alarm list -key UNIX", "→ active / inactive"]),
    dict(id="ts176_3", no="176-3", base=167, title="CPU が正常に戻った通知が来ない",
         ticket="WEB01 の CPU が高い（Error）ときのイベントは IM - View に来るが、正常に戻ったときのイベント（Information）が来ないので、回復したかどうかがわからない。作業記録：WEB01 の転送設定（forward）を、ほかのサーバーの標準の設定で上書きした。",
         steps=[LX("web1", HEREDOC(FWDP, FWD_STD) + ["jevreload", "stress-ng --cpu 2 --timeout 25s &"]), WAIT(40)],
         note=["回復の通知が来ない", "（異常の通知は来る）", "", "PFM - Web Console のイベントモニター", "→ WEB01 の jevexport と forward"]),
    # ---------------- お題 177 JP1/NNMi の応用（お題 168）
    dict(id="ts177_1", no="177-1", base=168, title="SW-FL2 が止まったのに何も出ない",
         ticket="2F のスイッチ SW-FL2 が止まって 2F の PC（PC-FL2）が使えなかったのに、NNMi にも JP1/IM3 にも何も出なかった。作業記録：先週の SW-FL2 の保守のとき、NNMi で保守中（サービス停止中）にした。",
         steps=[LX("nnm", ["nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode OUTOFSERVICE"]), OFF("sw2"), WAIT(35)],
         note=["SW-FL2 のダウンが出ない", "", "", "NNMi コンソールのノードの画面（管理モード）", "→ nnmtopodump.ovpl"]),
    dict(id="ts177_2", no="177-2", base=168, title="SW-FL1 のダウンが JP1/IM3 に来ない",
         ticket="1F のスイッチ SW-FL1 が止まったとき、NNMi にはインシデントが出たが、JP1/IM3 にはイベントが来なかった。作業記録：NNMi のノードグループ「ネットワーク機器」の条件を整理した（スイッチはあとで別のグループにするつもりだった）。",
         steps=[JS("const M=nnmNg(nnmDb(lxOf(N.dev('nnm')))); M.ngs.forEach(function(g){ if(g.name==='ネットワーク機器') g.cond.cat=['ルーター']; });"), OFF("sw1"), WAIT(35)],
         note=["NNMi にはあるが JP1 に来ない", "", "", "NNMi の［JP1 イベント転送］の設定", "→ ノードグループのメンバー"]),
    dict(id="ts177_3", no="177-3", base=168, title="SW-FL1 のダウンが Warning で来た",
         ticket="SW-FL1 のダウンが、IM - View で Warning（黄色）として出ていて見落とした。いつもは Critical（赤）。作業記録：夜間の電話が多いので、NNMi のインシデントの設定でいくつかの重大度を下げた。",
         steps=[JS("const M=nnmNg(nnmDb(lxOf(N.dev('nnm')))); M.icfg.NodeDown={sev:2}; M.icfg.InterfaceDown={sev:2};"), OFF("sw1"), WAIT(35)],
         note=["ノードのダウンが Warning", "", "", "NNMi のインシデント（重大度）", "→［インシデントの設定］"]),
    # ---------------- お題 178 総合演習（お題 169）
    dict(id="ts178_1", no="178-1", base=169, title="保守中に出た WEB01 のイベントが消えた",
         ticket="JP1IM1 を止めた保守（20 分）のあいだに WEB01 で出たエラーのイベントが、保守のあとも IM - View に出ていない（同じ時間に WEB02 で出たイベントは届いた）。作業記録：WEB01 は先月、イベントサーバーの設定ファイル（conf）を別のシステムの設定に合わせた。",
         steps=[LX("web1", ["sed -i 's/^forward-limit .*/forward-limit 10/' " + CONFP, "jevreload"]), LX("im", ["/etc/opt/jp1base/jbs_stop"]),
                LX("web1", ["jevsend -i 160 -m 'payment api error during maintenance' -e SEVERITY=Error"]), LX("web2", ["jevsend -i 160 -m 'web02 error during maintenance' -e SEVERITY=Error"]), WAIT(16),
                LX("im", ["/etc/opt/jp1base/jbs_start", "/etc/opt/jp1cons/jco_start"]), WAIT(5)],
         note=["保守中のイベントが WEB01 だけ消えた", "", "", "WEB01 の統合トレースログ", "→ conf の forward-limit"]),
    dict(id="ts178_2", no="178-2", base=169, title="WEB01 が止まった夜、REPORT が失敗",
         ticket="WEB01 が止まっていた夜、/MINATO/NIGHTLY の REPORT が WEB02 に回らずに起動失敗した（自動の再実行も失敗）。作業記録：先週、NIGHTLY の定義を見直した（ajsdefine -f で上書き）。",
         steps=[LX("ajs", ["ajsleave -F AJSROOT1 /MINATO/NIGHTLY"] + HEREDOC("/root/ajs/nightly_new.txt", NIGHTLY169_WEB01) + ["ajsdefine -F AJSROOT1 -d /MINATO -f /root/ajs/nightly_new.txt", "ajsentry -F AJSROOT1 /MINATO/NIGHTLY"]),
                OFF("web1"), PLANNOW("ajs", "/MINATO/NIGHTLY"), WAIT(14)],
         note=["REPORT が WEB02 に回らない", "", "", "AJS01 で ajsprint /MINATO/NIGHTLY", "→ ex（実行先）"]),
    dict(id="ts178_3", no="178-3", base=169, title="DBBKUP の失敗が自動で再実行されない",
         ticket="DBBKUP が一時的に失敗したとき、いつもなら JP1/IM3 の自動アクションで再実行されて正常に終わるのに、今回は異常のまま残った。作業記録：AJS01 のユーザーマッピングを整理して、ジョブ用の行だけ残して jbsmkumap した。",
         steps=[LX("ajs", HEREDOC(UMAP, UMAP_HEAD + ["jp1admin:ajs01:root"]) + ["jbsmkumap"]), LX("db1", ["touch /backup/STOP", "chown batch:batch /backup/STOP"]), PLANNOW("ajs", "/MINATO/NIGHTLY"), WAIT(10)],
         note=["自動の再実行が動かない", "", "", "JP1IM1 で jcashowa", "→ AJS01 の jbsgetumap"]),
]

BASES = {161: "JP1/Base と JP1/IM3 の基本", 162: "ログの監視", 163: "JP1/IM3 の統合監視", 164: "JP1/AJS3 の基本", 165: "起動条件・リカバリー・再実行",
         166: "カレンダーと実行エージェントグループ", 167: "JP1/PFM の性能監視", 168: "JP1/NNMi の応用", 169: "JP1 の総合演習"}


def strip(snap):
    """シェルの履歴と、解答の手順で出したイベント・トレースは消す（実行の記録は残す）"""
    for d in snap["devs"]:
        c = d.get("cfg") or {}
        L = c.get("lx")
        if isinstance(L, dict):
            L.pop("hist", None)
            J = L.get("jp1")
            if isinstance(J, dict):
                J["ev"] = []
                J["log"] = []
                J["q"] = []
                J["adet"] = {}
                if isinstance(J.get("storm"), dict):
                    J["storm"]["grp"] = {}
            H = L.get("jbs")
            if isinstance(H, dict):
                H["log"] = []
                H["q"] = []
        W = c.get("win")
        if isinstance(W, dict):
            W.pop("hist", None)
            H = W.get("jbs")
            if isinstance(H, dict):
                H["log"] = []
                H["q"] = []
    snap.pop("notes", None)
    return snap


def main():
    out = ["/* =====================================================================",
           "   Sandbox — 障害対応のお題（JP1 編：170〜178）：お題 161〜169 を解答例どおりに仕上げた状態に、問い合わせ 1 件分の障害を入れたテンプレート",
           "   generated by gen_tshoot_jp1.py — do not edit by hand",
           "   ===================================================================== */"]
    snaps = {}
    for n in sorted(set(s["base"] for s in SCEN)):
        snaps[str(n)] = strip(json.load(open(os.path.join(SNAP, "odai%d.json" % n))))
    out.append("const JP1_SNAP=%s;" % json.dumps(snaps, ensure_ascii=False, separators=(",", ":")))
    out.append(r"""function tsJp1Base(B,k){ const S=JSON.parse(JSON.stringify(JP1_SNAP[k])), D=B.net.data;
  S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); });
  Object.keys(S).forEach(function(x){ if(x==="devs"||x==="links") return; if(x==="seq") D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; });
  B.net.recompute(); }
/* 障害を入れる手順は順番に（コマンドが非同期でも次を待つ）。w は秒数だけ待つ（イベントやジョブが動くのを待つ） */
function tsJp1Do(N,steps){ const B=new Builder(N); steps.forEach(function(st){ TS_SV3_Q=TS_SV3_Q.then(function(){ try{
      if(st.w) return new Promise(function(r){ setTimeout(function(){ r(true); },st.w*1000); });
      if(st.lx) return tsSv3Lx(N,st.lx,st.c); if(st.ps) return tsSv3Win(N,st.ps,st.c); st.js(N,B); N.recompute(); return true; }catch(e){ if(typeof console!=="undefined") console.error(e); return false; } }); }); }
/* the guide for these tickets */
(function(){ const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return JP1_TS.find(function(T){ return T.name===n||(n.length>=20&&T.name.indexOf(n)===0); })||null; };
  GUIDES.unshift({k:"tsjp1",t:"障害対応（JP1）",has:function(){ return !!cur(); },
    get h(){ const T=cur(); if(!T) return ""; return '<p><b>お題 '+esc(T.tsNo)+' の申告</b></p><p>'+esc(T.tsTicket)+'</p><ol class="steps"><li>申告どおりに症状を出してみる（イベントを出す・ジョブを動かす・ファイルを置く）</li><li>イベントなら通り道を順に：発生したサーバーのイベント DB（jevexport）→ 転送設定（forward）→ 上位（jbsrt_get）→ 名前解決とポート → マネージャー（jcoevtreport）</li><li>ジョブなら：ajsshow の状態 → 実行結果の詳細（AJS3 - View）→ 実行先（エージェント・ユーザーマッピング・パスワード）</li><li>JP1/Base の記録：統合トレースログ（/var/opt/hitachi/HNTRLib2/spool/hntr21.log、Windows は C:\\Program Files\\HITACHI\\HNTRLib2\\spool\\hntr21.log）</li><li>作業記録で変えたファイルを見る → 直したら申告どおりに確かめる</li></ol><p>確かめ方とヒントはお題集の「お題 '+esc(T.tsNo)+'」、答えは「解答例」タブ。</p>'; }}); })();""")
    rows = []
    for s in SCEN:
        live = []
        for st in s["steps"]:
            if st[0] == "lx":
                live.append("{lx:%s,c:%s}" % (js(st[1]), js(st[2])))
            elif st[0] == "ps":
                live.append("{ps:%s,c:%s}" % (js(st[1]), js(st[2])))
            elif st[0] == "w":
                live.append("{w:%d}" % st[1])
            else:
                live.append("{js:function(N,B){ %s }}" % st[1])
        fn = ",tsLiveFn:function(N){ tsJp1Do(N,[%s]); }" % ",".join(live)
        desc = "お題集のお題 %s。%s［お題 %d（%s）の完成形に、この申告の原因となる障害を入れてあります］" % (s["no"], s["ticket"], s["base"], BASES[s["base"]])
        note = ["お題 %s %s" % (s["no"], s["title"]), "障害対応：お題集の「お題 %s」" % s["no"], ""] + s["note"]
        rows.append("{id:%s,name:%s,tag:\"障害対応\",desc:%s,saved:true,tsNo:%s,tsTicket:%s,tsLive:[]%s,\n  build:function(B){ tsJp1Base(B,%s); },\n  notes:odaiNote(-280,40,%s)}"
                    % (js(s["id"]), js("お題 %s %s（障害あり）" % (s["no"], s["title"])), js(desc), js(s["no"]), js(s["ticket"]), fn, js(str(s["base"])), js(note)))
    out.append("const JP1_TS=[\n" + ",\n".join(rows) + "\n];")
    out.append("TS_TPL.push.apply(TS_TPL,JP1_TS); TEMPLATES.push.apply(TEMPLATES,JP1_TS);")
    p = os.path.join(D, "add_tshoot_jp1.js")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("wrote add_tshoot_jp1.js", len(SCEN), "scenarios", os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
