"""お題 161〜169（JP1）の解答例（サンドボックスで実際に通る手順）。形式は answers.py と同じ。
W(秒) は待つ（JP1 の転送・ログの監視・ジョブ・PFM の収集は少し時間がかかる）。"""
from answers import D, C, J, heredoc


def W(sec, desc=""):
    return {"k": "wait", "s": sec, "desc": desc}


ANS = {}
FWD = ["to-upper", "E.SEVERITY IN Emergency Alert Critical Error Warning", "OR", "B.ID IN 00000201", "end-to"]
FWDP = "/etc/opt/jp1base/conf/event/servers/default/forward"
WFWD = r"C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward"
WUMAP = r"C:\Program Files\HITACHI\JP1Base\conf\user_acl\jp1BsUmap.conf"
WNTEV = r"C:\Program Files\HITACHI\JP1Base\conf\event\ntevent.conf"
UMAP = "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf"


def psarr(lines):
    return "@(" + ",".join("'" + l.replace("'", "''") + "'" for l in lines) + ")"


# ---------------------------------------------------------------- 161
ANS[161] = {"tpl": "odai161", "title": "JP1/Base と JP1/IM3 の基本", "secs": [
    {"t": "① ポートを開ける（JP1IM1：20098/tcp、WEB01・WEB02：20306・20238/tcp）", "do": [
        D("JP1IM1", ["firewall-cmd --add-port=20098/tcp --permanent", "firewall-cmd --reload"]),
        D("WEB01", ["firewall-cmd --add-port=20306/tcp --add-port=20238/tcp --permanent", "firewall-cmd --reload"]),
        D("WEB02", ["firewall-cmd --add-port=20306/tcp --add-port=20238/tcp --permanent", "firewall-cmd --reload"])],
     "check": [C("JP1IM1", ["firewall-cmd --list-ports"], ["20098/tcp"]), C("WEB01", ["firewall-cmd --list-ports"], ["20306/tcp", "20238/tcp"])]},
    {"t": "② 構成定義（jbs_route.conf）を作って配る", "do": [
        D("JP1IM1", heredoc("/etc/opt/jp1base/conf/route/jbs_route.conf", ["[jp1im1]", "web01", "web02", "ap01"]) + ["jbsrt_distrib"], ans=["y"])],
     "check": [C("JP1IM1", ["jbsrt_get"], ["[jp1im1]", "web01", "web02", "ap01"]), C("WEB01", ["jbsrt_get"], ["[jp1im1]", "web01"]), C("AP01", ["jbsrt_get"], ["[jp1im1]", "ap01"])]},
    {"t": "③ エージェントの転送設定（Warning 以上と 00000201 を上位へ）", "do": [
        D("WEB01", heredoc(FWDP, FWD) + ["jevreload"]), D("WEB02", heredoc(FWDP, FWD) + ["jevreload"]),
        D("AP01", ["Set-Content -Path '" + WFWD + "' -Value " + psarr(FWD), "jevreload"])],
     "check": [C("WEB01", ["cat " + FWDP], ["B.ID IN 00000201"]), C("AP01", ["Get-Content '" + WFWD + "'"], ["B.ID IN 00000201"])]},
    {"t": "④ jevsend で確かめる", "do": [
        D("WEB01", ["jevsend -i 201 -m 'nightly batch started' -e SEVERITY=Information", "jevsend -i 999 -m 'debug message' -e SEVERITY=Information", "jevsend -i 101 -m 'disk usage 85%' -e SEVERITY=Warning"]),
        D("WEB02", ["jevsend -i 102 -m 'httpd error' -e SEVERITY=Error"]), D("AP01", ["jevsend -i 103 -m 'order service error' -e SEVERITY=Error"]), W(2)],
     "check": [C("JP1IM1", ["jcoevtreport | grep -v ^通番"], ["00000201,Information", "00000101,Warning", "00000102,Error", "00000103,Error", "web02", "ap01"]),
               C("JP1IM1", ["jcoevtreport | grep -c 00000999"], ["0"])]},
    {"t": "⑤ 対処状況（IM - View と jcochstat）", "do": [D("JP1IM1", ["jcochstat -k PROCESSING -n 1", "jcochstat -k PROCESSED -n 2,3"])],
     "check": [C("JP1IM1", ["jcoevtreport | grep -E '^(1|2|3),'"], ["処理中", "対処済み"])]},
]}

# ---------------------------------------------------------------- 162
APPLOG = ["FILETYPE=SEQ", 'MARKSTR="DEBUG"', 'ACTDEF=<Error>00000111 "ERROR"', 'ACTDEF=<Warning>00000112 "WARN"']
ANS[162] = {"tpl": "odai162", "title": "ログの監視（ログファイルトラップとイベントログトラップ）", "secs": [
    {"t": "① WEB01：アプリのログを監視する（APPLOG）", "do": [
        D("WEB01", heredoc("/etc/opt/jp1base/conf/event/applog.conf", APPLOG) + ["jevlogstart -a APPLOG -f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log"])],
     "check": [C("WEB01", ["jevlogstat"], ["APPLOG", "/opt/minato/logs/app.log"])]},
    {"t": "② 再起動しても続くように（jevlog_start.conf）", "do": [
        D("WEB01", ["echo 'START_OPT=APPLOG:-f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log' >> /etc/opt/jp1base/conf/event/jevlog_start.conf", "reboot"]), W(2)],
     "check": [C("WEB01", ["jevlogstat"], ["APPLOG"], fresh=True)]},
    {"t": "③ DB01：/var/log/messages の minato-db の ERROR", "do": [
        D("DB01", heredoc("/etc/opt/jp1base/conf/event/dblog.conf", ["FILETYPE=SEQ", 'ACTDEF=<Error>00000121 "minato-db.*ERROR"']) + [
            "jevlogstart -a DBLOG -f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages",
            "echo 'START_OPT=DBLOG:-f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages' >> /etc/opt/jp1base/conf/event/jevlog_start.conf"])],
     "check": [C("DB01", ["jevlogstat"], ["DBLOG", "/var/log/messages"])]},
    {"t": "④ AP01：イベントログトラップ（MinatoApp のエラー → 00000131）", "do": [
        D("AP01", ["Set-Content -Path '" + WNTEV + "' -Value " + psarr(["retry-times 3", "retry-interval 3", 'filter "Application" id=00000131', "type Error", "source 'MinatoApp'", "end-filter"]),
                   "Set-Service JP1_Base_Evtrap -StartupType Automatic", "Start-Service JP1_Base_Evtrap"])],
     "check": [C("AP01", ["Get-Service JP1_Base_Evtrap"], ["Running"])]},
    {"t": "⑤ 確かめる（4 種類のイベントが JP1/IM3 に届き、DEBUG と情報は届かない）", "do": [
        D("WEB01", ["echo '2026-11-29 10:00:01 ERROR payment api timeout' >> /opt/minato/logs/app.log", "echo '2026-11-29 10:00:02 WARN  slow response 3200ms' >> /opt/minato/logs/app.log", "echo '2026-11-29 10:00:03 DEBUG ERROR retry=1' >> /opt/minato/logs/app.log"]),
        D("DB01", ["logger -t minato-db 'ERROR tablespace USERS is 95% full'", "logger -t minato-db 'INFO checkpoint done'"]),
        D("AP01", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: timeout'", "eventcreate /t ERROR /id 501 /so OtherApp /l APPLICATION /d 'other app error'"]), W(4)],
     "check": [C("JP1IM1", ["jcoevtreport | grep -v ^通番"], ["00000111,Error", "payment api timeout", "00000112,Warning", "00000121,Error", "tablespace", "00000131,Error", "OrderExport"]),
               C("JP1IM1", ["jcoevtreport | grep -c 'retry=1'", "jcoevtreport | grep -c 'other app'"], ["0"])]},
]}

# ---------------------------------------------------------------- 163
ACT163 = ["DESC_VERSION=4", "act RESTART-HTTPD", "    cmt httpd が止まったら登録ホストで再起動する", "    aid 1", "    eid 00000141", "    cnd", "        B.SOURCESERVER IN web01 web02", "    end-cnd",
          "    usr jp1admin", "    hst $EVHOST", "    cmd systemctl restart httpd; systemctl is-active httpd", "    det 300", "end-act",
          "act MAIL-OPS", "    prm 1", "    cmt Error 以上を運用担当にメール", "    aid 2", "    eid *", "    cnd", "        E.SEVERITY IN Emergency Alert Critical Error", "    end-cnd",
          "    usr jp1admin", '    cmd echo "$EVMSG" | mail -s "[JP1] $EVSEV $EVHOST $EVID" ops', "end-act"]
CHSEV163 = ["DESC_VERSION=2", "def ORDER-EXPORT", "    cmt 受注の出力の失敗は致命的にする", "    cnd", "        B.ID IN 00000131", "        B.MESSAGE SUBSTR OrderExport", "    end-cnd", "    sev Critical", "end-def"]
ANS[163] = {"tpl": "odai163", "title": "JP1/IM3 の統合監視", "secs": [
    {"t": "① ユーザーマッピング（WEB01・WEB02・JP1IM1）", "do": [
        D(w, ["echo 'jp1admin:jp1im1:root' >> " + UMAP, "jbsmkumap"]) for w in ("WEB01", "WEB02", "JP1IM1")],
     "check": [C("WEB01", ["jbsgetumap"], ["jp1admin:jp1im1:root"]), C("JP1IM1", ["jbsgetumap"], ["jp1admin:jp1im1:root"])]},
    {"t": "②③ 自動アクション（httpd の再起動とメール）", "do": [D("JP1IM1", heredoc("/etc/opt/jp1cons/conf/action/actdef.conf", ACT163) + ["jcamakea", "jcachange"])],
     "check": [C("JP1IM1", ["jcastatus"], ["稼働中", "2 件"])]},
    {"t": "②③ 確かめる（WEB01 の httpd を止めて 00000141）", "do": [
        D("WEB01", ["systemctl stop httpd", "jevsend -i 141 -m 'httpd stopped' -e SEVERITY=Error"]), W(3)],
     "check": [C("WEB01", ["systemctl is-active httpd"], ["active"]), C("JP1IM1", ["jcashowa"], ["RESTART-HTTPD", "web01", "MAIL-OPS"]),
               C("JP1IM1", ["mail -H -f /var/spool/mail/ops"], ["[JP1] Error web01 00000141"])]},
    {"t": "④ 重大度変更（AP01 の OrderExport を Critical に）", "do": [
        D("JP1IM1", ["jcoimdef -chsev ON", "/etc/opt/jp1cons/jco_stop", "/etc/opt/jp1cons/jco_start"] + heredoc("/etc/opt/jp1cons/conf/chsev/jcochsev.conf", CHSEV163) + ["jco_spmd_reload"]),
        D("AP01", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: disk full'", "eventcreate /t ERROR /id 502 /so MinatoApp /l APPLICATION /d 'Invoice print failed'"]), W(3)],
     "check": [C("JP1IM1", ["jcoimdef", "jcoevtreport | grep 00000131"], ["重大度変更機能（-chsev）          : ON", "00000131,Critical,Error", "00000131,Error,,"])]},
    {"t": "⑤ 繰り返しイベント（WEB01 の 00000112 をまとめる）", "do": [
        D("JP1IM1", ["jcoimdef -storm ON", "/etc/opt/jp1cons/jco_stop", "/etc/opt/jp1cons/jco_start"]),
        J("(function(){ const J=jimOf(__T.dev('JP1IM1')); J.storm.conds.push({id:J.storm.seq++,name:'WEB01-WARN',on:true,cnd:[[{a:'B.ID',op:'IN',v:['00000112']},{a:'B.SOURCESERVER',op:'IN',v:['web01']}]],same:['B.ID','B.SOURCESERVER'],end:300,act:true}); return 1; })()", "IM - View の［繰り返しイベント］で条件 WEB01-WARN（ID 00000112・登録ホスト web01・終了監視時間 300 秒）を追加"),
        D("WEB01", ["for i in 1 2 3 4 5; do echo \"2026-11-29 10:1$i:00 WARN slow response\" >> /opt/minato/logs/app.log; done"]), W(4)],
     "check": [C("JP1IM1", ["jcoevtreport | grep 00000112"], ["5 件", "集約"])]},
    {"t": "⑥ 監視ツリーと対処状況", "do": [
        J("(function(){ jimTreeGen(App.net,__T.dev('JP1IM1')); return 1; })()", "IM - View の［監視ツリー］で「構成情報からツリーを生成」"),
        J("(function(){ const J=jimOf(__T.dev('JP1IM1')); J.ev.forEach(function(e){ if(e.host==='web01'&&e.st===0) e.st=3; }); return 1; })()", "監視ツリーの web01 を押してモニタに出し、全部選んで［対処済み］"),
        D("JP1IM1", ["jcochstat -k PROCESSED -n 1"])],
     "check": [C("JP1IM1", ["jcoevtreport | grep web01 | grep -c 未対処"], ["0"]), C("JP1IM1", ["jcoevtreport | grep '^1,'"], ["対処済み"])]},
]}

# ---------------------------------------------------------------- 164
NIGHTLY = ["unit=MINATO,,jp1admin,;", "{", "    ty=g;", "    unit=NIGHTLY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,en;", "        st=1,02:00;", "        cy=1,(1,d);",
           "        ar=(f=DBBKUP,t=LOGARC);", "        ar=(f=DBBKUP,t=EXPORT);",
           "        unit=DBBKUP,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/db_backup.sh";', '            ex="DB01";', '            un="batch";', "        }",
           "        unit=LOGARC,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/log_archive.sh";', '            ex="WEB01";', "        }",
           "        unit=EXPORT,,jp1admin,;", "        {", "            ty=pj;", '            sc="C:\\Jobs\\export.bat";', '            ex="AP01";', "        }", "    }", "}"]
ANS[164] = {"tpl": "odai164", "title": "JP1/AJS3 の基本", "secs": [
    {"t": "① 実行先：ユーザーマッピングとポート", "do": [
        D("DB01", ["echo 'jp1admin:ajs01:root,batch' >> " + UMAP, "jbsmkumap", "firewall-cmd --add-port=20242/tcp --add-port=20306/tcp --permanent", "firewall-cmd --reload"]),
        D("WEB01", ["echo 'jp1admin:ajs01:root' >> " + UMAP, "jbsmkumap", "firewall-cmd --add-port=20242/tcp --add-port=20306/tcp --permanent", "firewall-cmd --reload"]),
        D("AP01", ["jbsmkpass -u Administrator -p P@ssw0rd", "Add-Content -Path '" + WUMAP + "' -Value 'jp1admin:ajs01:Administrator'", "jbsmkumap"]),
        D("AJS01", ["echo 'jp1admin:*:root' >> " + UMAP, "jbsmkumap", "firewall-cmd --add-port=20241/tcp --add-port=20243/tcp --add-port=20306/tcp --permanent", "firewall-cmd --reload",
                    "ajsagtadd -a DB01 -s db01", "ajsagtadd -a WEB01 -s web01", "ajsagtadd -a AP01 -s ap01"])],
     "check": [C("DB01", ["jbsgetumap"], ["jp1admin:ajs01:root,batch"]), C("AP01", ["jbsgetumap"], ["jp1admin:ajs01:Administrator"]), C("AJS01", ["ajsagtshow -a AP01"], ["HOST        ap01", "STATUS      Ef"])]},
    {"t": "②③ ユニット定義と即時実行", "do": [
        D("AJS01", ["mkdir -p /root/ajs"] + heredoc("/root/ajs/nightly.txt", NIGHTLY) + ["ajsdefine -F AJSROOT1 /root/ajs/nightly.txt", "ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY"]), W(4)],
     "check": [C("AJS01", ["ajsname -F AJSROOT1 -R /MINATO", "ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"], ["/MINATO/NIGHTLY/EXPORT", "正常終了"]),
               C("DB01", ["ls -l /backup"], ["batch batch", "db_"]), C("AP01", ["Get-Content C:\\Export\\sales.csv"], ["date"])]},
    {"t": "④ 毎日 2:00 の計画実行", "do": [D("AJS01", ["ajsentry -F AJSROOT1 /MINATO/NIGHTLY"])],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY"], ["計画実行", "02:00"])]},
    {"t": "⑤ JP1 イベントを JP1/IM3 へ（構成定義）", "do": [
        D("JP1IM1", ["firewall-cmd --add-port=20098/tcp --permanent", "firewall-cmd --reload"] + heredoc("/etc/opt/jp1base/conf/route/jbs_route.conf", ["[jp1im1]", "ajs01", "db01", "web01", "ap01"]) + ["jbsrt_distrib -f"]),
        D("DB01", ["mv /opt/batch/db_backup.sh /opt/batch/db_backup.sh.org"]),
        D("AJS01", ["ajsleave -F AJSROOT1 /MINATO/NIGHTLY", "ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY"]), W(4)],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"], ["異常検出終了", "起動失敗", "未実行終了"]),
               C("JP1IM1", ["jcoevtreport | grep 0000410"], ["00004107,Error", "DBBKUP", "00004104,Error"])]},
    {"t": "⑤ 直して再実行し、計画実行に戻す", "do": [
        D("DB01", ["mv /opt/batch/db_backup.sh.org /opt/batch/db_backup.sh"]), D("AJS01", ["ajsrerun -F AJSROOT1 /MINATO/NIGHTLY"]), W(4), D("AJS01", ["ajsleave -F AJSROOT1 /MINATO/NIGHTLY", "ajsentry -F AJSROOT1 /MINATO/NIGHTLY"])],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY"], ["02:00"])]},
]}

# ---------------------------------------------------------------- 165
SALES = ["unit=SALES,,jp1admin,;", "{", "    ty=n;", "    ar=(f=IMPORT,t=NOTIFY);", "    ar=(f=IMPORT,t=RECOVER);",
         "    unit=.CONDITION,,jp1admin,;", "    {", "        ty=rc;", "        unit=WATCH,,jp1admin,;", "        {", "            ty=flwj;", '            flwf="/data/in/sales.csv";', "            flwc=c;", "            flwi=10;", '            ex="DB01";', "        }", "    }",
         "    unit=IMPORT,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/import.sh";', '        ex="DB01";', '        un="batch";', "    }",
         "    unit=NOTIFY,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/notify.sh";', '        ex="WEB01";', "    }",
         "    unit=RECOVER,,jp1admin,;", "    {", "        ty=rj;", '        sc="/opt/batch/recover.sh";', '        ex="DB01";', '        un="batch";', "    }", "}"]
LONG = ["unit=LONGJOB,,jp1admin,;", "{", "    ty=n;", "    unit=SUM,,jp1admin,;", "    {", "        ty=j;", '        sc="/opt/batch/long.sh";', '        ex="DB01";', '        un="batch";', "    }", "}"]
ANS[165] = {"tpl": "odai165", "title": "JP1/AJS3 の起動条件・リカバリー・再実行", "secs": [
    {"t": "① 起動条件付きのジョブネット SALES を定義する", "do": [
        D("AJS01", ["mkdir -p /root/ajs"] + heredoc("/root/ajs/sales.txt", ["unit=MINATO,,jp1admin,;", "{", "    ty=g;"] + ["    " + l for l in SALES] + ["}"]) + ["ajsdefine -F AJSROOT1 /root/ajs/sales.txt", "ajsprint -F AJSROOT1 /MINATO/SALES"])],
     "check": [C("AJS01", ["ajsname -F AJSROOT1 -R /MINATO"], ["/MINATO/SALES/IMPORT", "/MINATO/SALES/RECOVER"])]},
    {"t": "② 起動条件付きで登録して、ファイルを置く", "do": [
        D("AJS01", ["ajsentry -F AJSROOT1 -c /MINATO/SALES"]), W(4),
        D("DB01", ["echo 2026-11-29,1200 > /data/in/sales.csv", "chown batch:batch /data/in/sales.csv"]), W(16)],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES"], ["起動条件 監視中（成立 1 回", "/MINATO/SALES/IMPORT", "正常終了", "未実行終了"]), C("DB01", ["ls /data/done"], ["sales_"])]},
    {"t": "③ NG の入ったファイル → IMPORT が異常 → RECOVER", "do": [
        D("DB01", ["echo NG,9999 > /data/in/sales.csv", "chown batch:batch /data/in/sales.csv"]), W(16)],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES"], ["異常検出終了", "1"]), C("DB01", ["ls /data/error"], ["sales_"]),
               C("JP1IM1", ["jcoevtreport | grep 00004107"], ["IMPORT"])]},
    {"t": "④ 直してから再実行する（ajsrerun）", "do": [
        D("DB01", ["echo 2026-11-29,1300 > /data/in/sales.csv", "chown batch:batch /data/in/sales.csv"]), D("AJS01", ["ajsrerun -F AJSROOT1 /MINATO/SALES"]), W(4)],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES"], ["正常終了"])]},
    {"t": "⑤ 時間のかかるジョブを強制終了（ajskill）", "do": [
        D("AJS01", heredoc("/root/ajs/long.txt", LONG) + ["ajsdefine -F AJSROOT1 -d /MINATO /root/ajs/long.txt", "ajsentry -F AJSROOT1 -n /MINATO/LONGJOB"]), W(3),
        D("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/LONGJOB", "ajskill -F AJSROOT1 /MINATO/LONGJOB"]), W(3)],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/LONGJOB"], ["強制終了"])]},
]}

# ---------------------------------------------------------------- 166
CAL = ["unit=MINATO,,jp1admin,;", "{", "    ty=g;", "    cl=sa;", "    cl=su;"] + ["    cl=%s;" % d for d in ("2026/12/29", "2026/12/30", "2026/12/31", "2027/1/1", "2027/1/2", "2027/1/3")] + ["    op=2026/12/26;",
       "    unit=DAILY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,en;", "        st=1,07:00;", "        cy=1,(1,d);", "        sh=1,ca;", "        unit=DJOB,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="daily";', '            ex="WEBGRP";', "        }", "    }",
       "    unit=MONTHLY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,*1;", "        st=1,06:00;", "        unit=MJOB,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="monthly";', '            ex="WEBGRP";', "        }", "    }",
       "    unit=WEEKLY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,fr;", "        st=1,18:00;", "        sh=1,be;", "        shd=1,3;", "        unit=WJOB,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="weekly";', '            ex="WEBGRP";', "        }", "    }",
       "    unit=REPORT,,jp1admin,;", "    {", "        ty=n;"] + sum([["        unit=R%d,,jp1admin,;" % i, "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            prm="part%d";' % i, '            ex="WEBGRP";', "        }"] for i in (1, 2, 3)], []) + ["    }", "}"]
ANS[166] = {"tpl": "odai166", "title": "JP1/AJS3 のカレンダーと実行エージェントグループ", "secs": [
    {"t": "③ 実行エージェントグループ WEBGRP と WEB01 の同時実行数", "do": [
        D("AJS01", ["ajsagtalt -a WEB01 -c 00:00-00:00=1", "ajsagtadd -g WEBGRP -l WEB01:16,WEB02:8"])],
     "check": [C("AJS01", ["ajsagtshow -g WEBGRP", "ajsagtshow -a WEB01"], ["AGENT WEB01", "PRIORITY 16", "PRIORITY 8", "00:00-00:00=1"])]},
    {"t": "①② カレンダーとスケジュール", "do": [
        D("AJS01", ["mkdir -p /root/ajs"] + heredoc("/root/ajs/cal.txt", CAL) + ["ajsdefine -F AJSROOT1 /root/ajs/cal.txt", "ajsentry -F AJSROOT1 /MINATO/DAILY", "ajsentry -F AJSROOT1 /MINATO/MONTHLY", "ajsentry -F AJSROOT1 /MINATO/WEEKLY"])],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/MONTHLY", "ajsshow -F AJSROOT1 -s /MINATO/WEEKLY"], ["2027/01/04 06:00（月）", "2027/01/08 18:00（金）"])]},
    {"t": "④ REPORT を WEBGRP で動かして振り分けを見る", "do": [D("AJS01", ["ajsentry -F AJSROOT1 -n /MINATO/REPORT"]), W(3)],
     "check": [C("AJS01", ["ajsagtshow -a WEB01", "ajsagtshow -a WEB02"], ["JOB         1（実行中）", "JOB         2（実行中）"])]},
    {"t": "⑤ WEB01 を保留にすると WEB02 だけ", "do": [W(32), D("AJS01", ["ajsagtalt -a WEB01 -t h", "ajsentry -F AJSROOT1 -n /MINATO/REPORT"]), W(3)],
     "check": [C("AJS01", ["ajsagtshow -a WEB01", "ajsagtshow -a WEB02"], ["STATUS      Hd", "JOB         0（実行中）", "JOB         3（実行中）"])]},
    {"t": "⑤ 保留を戻す", "do": [W(32), D("AJS01", ["ajsagtalt -a WEB01 -t e"])], "check": [C("AJS01", ["ajsagtshow -a WEB01", "ajsshow -F AJSROOT1 -R /MINATO/REPORT"], ["STATUS      Ef", "正常終了"])]},
]}

# ---------------------------------------------------------------- 167
MINATO_UNIX = ["Alarm Definition File Version=0002", "Alarm Definition File Code=UTF-8", "[Alarm Data]", "[[General]]", "Product=U8.0", "Alarm Table Name=MINATO UNIX", 'Alarm Name="CPU High"',
               'Message Text="CPU is at %CVS% utilization"', "Check Value Exist=N", "[[Advanced Setting]]", "Active Alarm=Y", "Regular Alarm=N", "Evaluate All Data=N", "Notify State=Alarm", "Monitoring Regularly=Y",
               "Damping=Y", "Damping Count=2/3", "[[Alarm Condition Expressions]]", "Condition=PI_KERNELMODE_USERMODE_PERCENT>=90,70", "[[Actions]]", "E-mail=None", "Command=None", "SNMP=None", "JP1 Event=Y",
               "[[Action Definition JP1 Event]]", "Event ID=301", "Action Handler=LOCAL", "Message=%MTS", "Switch Alarm Level=Y",
               "[[General]]", "Product=U8.0", "Alarm Table Name=MINATO UNIX", 'Alarm Name="Disk Free"', 'Message Text="Disk Space(%CVS1) = %CVS2 MB"', "Check Value Exist=N", "[[Advanced Setting]]", "Active Alarm=Y", "Regular Alarm=N",
               "Evaluate All Data=N", "Notify State=Alarm", "Monitoring Regularly=Y", "Damping=N", "[[Alarm Condition Expressions]]", "Condition=PD_FSL_FILESYSTEM_NAME<>/boot,/boot", "Condition=PD_FSL_TOTAL_MBYTES_FREE<5120,10240",
               "[[Actions]]", "E-mail=None", "Command=None", "SNMP=None", "JP1 Event=Y", "[[Action Definition JP1 Event]]", "Event ID=302", "Action Handler=LOCAL", "Message=%MTS", "Switch Alarm Level=Y"]
FWD167 = ["to-upper", "E.SEVERITY IN Emergency Alert Critical Error Warning", "OR", "B.ID IN 00000301 00000302", "end-to"]
ANS[167] = {"tpl": "odai167", "title": "JP1/PFM の性能監視", "secs": [
    {"t": "① PFM01 のポート", "do": [D("PFM01", ["firewall-cmd --add-port=22285/tcp --permanent", "firewall-cmd --reload"])], "check": [C("PFM01", ["firewall-cmd --list-ports"], ["22285/tcp"])]},
    {"t": "② エージェントをマネージャーにつなぐ", "do": [
        D(x, ["jpcspm stop -key all", "jpcconf mgrhost define -host pfm01 -y", "jpcspm start -key all"]) for x in ("WEB01", "DB01")] + [
        D("AP01", ["jpcspm stop -key all", "jpcconf mgrhost define -host pfm01", "jpcspm start -key all"]), W(7)],
     "check": [C("PFM01", ["jpctool service list -id \"*\""], ["UA1web01", "UA1db01", "TA1ap01", "Active"])]},
    {"t": "④ 自分のアラームテーブル MINATO UNIX（CPU と /boot 以外のディスク）", "do": [
        D("PFM01", heredoc("/root/pfm/minato_unix.txt", MINATO_UNIX) + ["jpctool alarm check -f /root/pfm/minato_unix.txt", "jpctool alarm import -f /root/pfm/minato_unix.txt -y"])],
     "check": [C("PFM01", ["jpctool alarm list -key UNIX -table \"MINATO UNIX\""], ["CPU High", "Disk Free", "JP1 イベント 00000301"])]},
    {"t": "③④ 関連付け（UNIX は MINATO UNIX、AP01 は Windows のテンプレート）", "do": [
        D("PFM01", ["jpctool alarm bind -key UNIX -table \"MINATO UNIX\" -id UA1web01", "jpctool alarm bind -key UNIX -table \"MINATO UNIX\" -id UA1db01",
                    "jpctool alarm bind -key UNIX -table \"PFM UNIX Template Alarms [CPU] 09.00\" -id UA1db01 -add",
                    "jpctool alarm bind -key Windows -table \"PFM Windows Template Alarms [CPU] 09.00\" -id TA1ap01"])],
     "check": [C("PFM01", ["jpctool alarm list -key UNIX"], ["関連付け: UA1web01, UA1db01", "関連付け: UA1db01"])]},
    {"t": "⑤ JP1/IM3 へ（構成定義と forward）", "do": [
        D(x, ["firewall-cmd --add-port=20306/tcp --permanent", "firewall-cmd --reload"]) for x in ("PFM01", "WEB01", "DB01")] + [
        D("JP1IM1", ["firewall-cmd --add-port=20098/tcp --permanent", "firewall-cmd --reload"] + heredoc("/etc/opt/jp1base/conf/route/jbs_route.conf", ["[jp1im1]", "pfm01", "web01", "db01", "ap01"]) + ["jbsrt_distrib -f"])] +
        [D(x, heredoc(FWDP, FWD167) + ["jevreload"]) for x in ("WEB01", "DB01")],
     "check": [C("WEB01", ["jbsrt_get"], ["[jp1im1]"])]},
    {"t": "⑥ stress-ng で CPU を試す（異常 → 正常に戻る）", "do": [D("WEB01", ["stress-ng --cpu 2 --timeout 25s &"]), W(40)],
     "check": [C("JP1IM1", ["jcoevtreport | grep 00000301"], ["00000301,Error", "CPU is at", "00000301,Information"])]},
    {"t": "⑥ fallocate でディスクを試す", "do": [D("DB01", ["fallocate -l 12G /var/tmp/big"]), W(8)],
     "check": [C("JP1IM1", ["jcoevtreport | grep 00000302"], ["00000302,Error", "Disk Space(/)"])]},
    {"t": "⑥ 片付け（ファイルを消すと正常に戻る）", "do": [D("DB01", ["rm -f /var/tmp/big"]), W(8)],
     "check": [C("JP1IM1", ["jcoevtreport | grep 00000302"], ["00000302,Information"])]},
]}

# ---------------------------------------------------------------- 168
ANS[168] = {"tpl": "odai168", "title": "JP1/NNMi の応用", "secs": [
    {"t": "①② ノードグループと、JP1 イベント転送の絞り込み", "do": [
        J("(function(){ const N=nnmNg(nnmDb(lxOf(__T.dev('NNMI1')))); N.ngs.push({name:'ネットワーク機器',cond:{cat:['ルーター','スイッチ'],name:'',ip:''}}); N.ngs.push({name:'サーバー',cond:{cat:['サーバー'],name:'',ip:'10.168.10.0/24'}}); N.fwd.ng='ネットワーク機器'; return 1; })()",
          "NNMi コンソールの［ノードグループ］で ネットワーク機器（カテゴリ ルーター・スイッチ）と サーバー（カテゴリ サーバー・10.168.10.0/24）を追加、［JP1 イベント転送］で ネットワーク機器 に絞って保存")],
     "check": [C("NNMI1", ["nnmtopodump.ovpl -type node -u system -p system"], ["GW-RT", "SW-FL2", "web01"])]},
    {"t": "③ インシデントの設定", "do": [
        J("(function(){ const N=nnmNg(nnmDb(lxOf(__T.dev('NNMI1')))); N.icfg.CiscoConfigManEvent={off:true}; N.icfg.SNMPLinkDown={sev:3}; return 1; })()", "［インシデントの設定］で CiscoConfigManEvent の有効を外し、SNMPLinkDown を 重要警戒域 に")],
     "check": []},
    {"t": "②③ 確かめる：サーバーの障害は転送しない、設定変更はインシデントにならない", "do": [
        J("(function(){ __T.dev('DB01').off=true; App.net.recompute(); return 1; })()", "DB01 の電源を切る"), W(35),
        D("SW-FL1", ["", "enable", "configure terminal", "interface FastEthernet0/24", "description spare", "end"]), W(2)],
     "check": [C("NNMI1", ["nnmtopodump.ovpl -type node -u system -p system | grep db01"], ["db01"]),
               C("JP1IM1", ["jcoevtreport | grep -c db01"], ["0"]), C("NNMI1", ["nnmtrapdump.ovpl | tail -3"], ["インシデントの設定で無効（CiscoConfigManEvent）"])]},
    {"t": "④ SW-FL2 の保守（サービス停止中）", "do": [
        J("(function(){ __T.dev('DB01').off=false; App.net.recompute(); return 1; })()", "DB01 の電源を戻す"),
        D("NNMI1", ["nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode OUTOFSERVICE"]),
        J("(function(){ const N=nnmNg(nnmDb(lxOf(__T.dev('NNMI1')))); const g=Object.values(N.nodes).filter(function(n){ return n.name==='GW-RT'; })[0]; N.ifoff=N.ifoff||{}; N.ifoff[g.id+'|Gi0/2']=true; return 1; })()", "GW-RT のノードの画面で、インタフェース Gi0/2 を管理対象外に"),
        J("(function(){ __T.dev('SW-FL2').off=true; App.net.recompute(); return 1; })()", "SW-FL2 の電源を切る（保守）"), W(35),
        J("(function(){ __T.dev('SW-FL2').off=false; App.net.recompute(); return 1; })()", "SW-FL2 の電源を戻す"),
        D("NNMI1", ["nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode MANAGED"]),
        J("(function(){ const N=nnmNg(nnmDb(lxOf(__T.dev('NNMI1')))); N.ifoff={}; return 1; })()", "GW-RT の Gi0/2 を管理対象に戻す")],
     "check": [C("JP1IM1", ["jcoevtreport | grep -c 'SW-FL2\\|Gi0/2'"], ["0"])]},
    {"t": "⑤ JP1/IM3：監視ツリーと、対処済みで NNMi も解決済みに", "do": [
        J("(function(){ __T.dev('SW-FL1').off=true; App.net.recompute(); return 1; })()", "SW-FL1 の電源を切る（障害）"), W(35),
        J("(function(){ jimTreeGen(App.net,__T.dev('JP1IM1')); return 1; })()", "IM - View の［監視ツリー］で生成（NNMi が監視するノードも出る）"),
        J("(function(){ __T.dev('SW-FL1').off=false; App.net.recompute(); return 1; })()", "SW-FL1 の電源を戻す"), W(35)],
     "check": [C("JP1IM1", ["jcoevtreport | grep 'SW-FL1'"], ["00004100,Critical", "NodeDown", "00004101,Information"]),
               C("NNMI1", ["nnmtopodump.ovpl -type node -u system -p system | grep SW-FL1"], ["正常域"])]},
]}

# ---------------------------------------------------------------- 169
N169 = ["unit=MINATO,,jp1admin,;", "{", "    ty=g;", "    unit=NIGHTLY,,jp1admin,;", "    {", "        ty=n;", "        sd=1,en;", "        st=1,02:00;", "        cy=1,(1,d);", "        ar=(f=DBBKUP,t=REPORT);",
        "        unit=DBBKUP,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/db_backup.sh";', '            ex="DB01";', '            un="batch";', "        }",
        "        unit=REPORT,,jp1admin,;", "        {", "            ty=j;", '            sc="/opt/batch/report.sh";', '            ex="WEBGRP";', "        }", "    }", "}"]
ACT169 = ["DESC_VERSION=4", "act RERUN-NIGHTLY", "    cmt 夜間バッチの異常は AJS01 で 1 回だけ再実行", "    aid 1", "    eid 00004107", "    cnd", "        E.ROOT_OBJECT_NAME IN /MINATO/NIGHTLY", "    end-cnd", "    usr jp1admin", "    hst ajs01",
          "    cmd /opt/jp1ajs2/bin/ajsrerun -F AJSROOT1 /MINATO/NIGHTLY", "    det 600", "end-act"]
FWD169 = ["to-upper", "E.SEVERITY IN Emergency Alert Critical Error Warning", "OR", "B.ID IN 00000301", "end-to"]
ANS[169] = {"tpl": "odai169", "title": "JP1 の総合演習と冗長化の確認", "secs": [
    {"t": "① AJS3：WEBGRP と NIGHTLY", "do": [
        D("AJS01", ["ajsagtadd -g WEBGRP -l WEB01:16,WEB02:8", "mkdir -p /root/ajs"] + heredoc("/root/ajs/nightly.txt", N169) + ["ajsdefine -F AJSROOT1 /root/ajs/nightly.txt", "ajsentry -F AJSROOT1 /MINATO/NIGHTLY"])],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY"], ["02:00"])]},
    {"t": "② PFM：MINATO UNIX を関連付け、正常に戻った通知も転送", "do": [W(6),
        D("PFM01", ["jpctool alarm import -f /root/pfm/minato_unix.txt -y"] + ["jpctool alarm bind -key UNIX -table \"MINATO UNIX\" -id UA1%s" % h for h in ("web01", "web02", "db01")])] +
        [D(x, heredoc(FWDP, FWD169) + ["jevreload"]) for x in ("WEB01", "WEB02", "DB01")],
     "check": [C("PFM01", ["jpctool service list -id \"UA*\"", "jpctool alarm list -key UNIX -table \"MINATO UNIX\""], ["UA1web02", "Active", "関連付け: UA1web01, UA1web02, UA1db01"])]},
    {"t": "③ JP1/IM3 の自動アクション（夜間バッチの異常 → AJS01 で再実行）", "do": [
        D("AJS01", ["echo 'jp1admin:jp1im1:root' >> " + UMAP, "jbsmkumap"]), D("JP1IM1", heredoc("/etc/opt/jp1cons/conf/action/actdef.conf", ACT169) + ["jcamakea", "jcachange"])],
     "check": [C("AJS01", ["jbsgetumap"], ["jp1admin:jp1im1:root"])]},
    {"t": "③ 確かめる：DBBKUP を 1 回失敗させる → 自動で再実行して正常終了", "do": [
        D("DB01", ["touch /backup/STOP", "chown batch:batch /backup/STOP"]), D("AJS01", ["ajsleave -F AJSROOT1 /MINATO/NIGHTLY", "ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY"]), W(12)],
     "check": [C("JP1IM1", ["jcashowa"], ["RERUN-NIGHTLY", "ajs01"]), C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"], ["正常終了"])]},
    {"t": "④ 監視ツリー", "do": [J("(function(){ jimTreeGen(App.net,__T.dev('JP1IM1')); return 1; })()", "IM - View の［監視ツリー］で生成")],
     "check": [C("JP1IM1", ["jbsrt_get"], ["ajs01", "pfm01", "db01"])]},
    {"t": "⑤ 冗長化：JP1IM1 が止まっている間のイベントは、再開後に届く", "do": [
        D("JP1IM1", ["/etc/opt/jp1base/jbs_stop"]), D("WEB01", ["jevsend -i 150 -m 'event while manager is down' -e SEVERITY=Error"]), W(4),
        D("JP1IM1", ["/etc/opt/jp1base/jbs_start", "/etc/opt/jp1cons/jco_start"]), W(5)],
     "check": [C("JP1IM1", ["jcoevtreport | grep 00000150"], ["while manager is down"])]},
    {"t": "⑤ 冗長化：WEB01 が止まっても REPORT は WEB02 で", "do": [
        J("(function(){ __T.dev('WEB01').off=true; App.net.recompute(); return 1; })()", "WEB01 の電源を切る"),
        D("AJS01", ["ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY"]), W(10)],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY", "ajsagtshow -a WEB01"], ["正常終了", "CONNECT     Uc"]),
               C("WEB02", ["tail -1 /opt/batch/report.log"], ["daily report on web02"])]},
    {"t": "⑤ 冗長化：PFM01 の停止と再開", "do": [
        J("(function(){ __T.dev('WEB01').off=false; App.net.recompute(); App.net.reloadDev(__T.dev('WEB01').id); return 1; })()", "WEB01 の電源を戻す"),
        D("PFM01", ["jpcspm stop -key all"]), W(3), D("PFM01", ["jpcspm start -key all"]), W(17)],
     "check": [C("PFM01", ["jpctool service list -id \"UA*\""], ["UA1web01", "Active"])]},
    {"t": "⑥ 夜間バッチを計画実行に戻す", "do": [D("AJS01", ["ajsentry -F AJSROOT1 /MINATO/NIGHTLY"])],
     "check": [C("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY"], ["計画実行", "02:00"])]},
]}
