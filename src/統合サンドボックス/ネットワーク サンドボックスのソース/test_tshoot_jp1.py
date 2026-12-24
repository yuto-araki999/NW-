"""障害対応のお題 169〜177（JP1 編）：テンプレートを開くと申告どおりの症状が出て、解答例どおりに直すと戻ることを確かめる。
python3 test_tshoot_jp1.py [ts170_1 ...]"""
import sys, re, time
from harness import H

T = {}
UMAP = "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf"
FWDP = "/etc/opt/jp1base/conf/event/servers/default/forward"
WFWD = r"C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward"
TRACE = "/var/opt/hitachi/HNTRLib2/spool/hntr21.log"


def t(f):
    T[f.__name__[1:]] = f
    return f


def W(s):
    time.sleep(s)


def evs(h, pat):
    o = h.run("JP1IM1", ["jcoevtreport | grep -v ^通番 | grep -E '%s'" % pat])
    return o.split("\n", 1)[1] if "\n" in o else ""


# ---------------- 170（161）
@t
def tts170_1(h):
    o = evs(h, "web02"); h.ok("after reinstall" not in o, "WEB02's event is not at the manager", o)
    o = h.run("WEB02", ["jbsrt_get"]); h.ok("[jp1im1]" not in o, "WEB02 has no configuration (no upper manager)", o)
    o = h.run("JP1IM1", ["jbsrt_distrib"], ["y"]); h.ok("web02" in o and ("失敗" in o or "できません" in o), "distribution fails for web02", o)
    h.run("WEB02", ["firewall-cmd --add-port=20306/tcp --add-port=20238/tcp --permanent", "firewall-cmd --reload"])
    o = h.run("JP1IM1", ["jbsrt_distrib"], ["y"]); h.ok("失敗" not in o, "fix: distribution succeeds", o)
    o = h.run("WEB02", ["jbsrt_get", "jevsend -i 102 -m 'httpd error (check)' -e SEVERITY=Error"]); W(2)
    h.ok("[jp1im1]" in o, "WEB02 now has the manager", o)
    o = evs(h, "web02"); h.ok("httpd error (check)" in o, "fix: WEB02's event arrives", o)


@t
def tts170_2(h):
    o = evs(h, "ap01"); h.ok("order service error" in o and "order queue" not in o, "AP01: Error arrives, Warning does not", o)
    o = h.run("AP01", ["jevexport | Select-String 'order queue'", "Get-Content '" + WFWD + "'"]); h.ok("order queue" in o and "Critical Error\r" not in o and "Warning" not in o.split("Get-Content")[1], "AP01 has the event locally; forward lacks Warning", o)
    h.run("AP01", ["Set-Content -Path '" + WFWD + "' -Value @('to-upper','E.SEVERITY IN Emergency Alert Critical Error Warning','OR','B.ID IN 00000201','end-to')", "jevreload",
                   "jevsend -i 104 -m 'order queue check' -e SEVERITY=Warning"]); W(2)
    o = evs(h, "ap01"); h.ok("order queue check" in o, "fix: Warning arrives", o)


@t
def tts170_3(h):
    o = evs(h, "web01"); h.ok("disk usage 88%" not in o, "WEB01's event is not at the manager", o)
    o = h.run("WEB01", ["getent hosts jp1im1; echo rc=$?", "tail -3 " + TRACE]); h.ok("rc=2" in o and "jp1im1" in o.split("tail")[1], "WEB01 cannot resolve jp1im1; the trace log says so", o)
    h.run("WEB01", ["echo '10.161.10.10  jp1im1' >> /etc/hosts"]); W(5)
    o = evs(h, "web01"); h.ok("disk usage 88%" in o, "fix (hosts): the queued event is resent and arrives", o)
    o = h.run("WEB01", ["tail -2 " + TRACE]); h.ok("再送しました" in o, "the trace log shows the resend", o)


# ---------------- 171（162）
@t
def tts171_1(h):
    o = evs(h, "web01"); h.ok("payment api timeout" not in o and "slow response 4100ms" in o, "ERROR not trapped, WARN trapped", o)
    o = h.run("WEB01", ["jevlogstat", "cat /etc/opt/jp1base/conf/event/applog.conf"]); h.ok("APPLOG" in o and '"error"' in o, "trap running, ACTDEF uses lowercase", o)
    h.run("WEB01", ["sed -i 's/00000111 \"error\"/00000111 \"ERROR\"/' /etc/opt/jp1base/conf/event/applog.conf", "jevlogreload -a APPLOG", "echo '2026-11-29 09:20:01 ERROR payment api timeout again' >> /opt/minato/logs/app.log"]); W(12)
    o = evs(h, "web01"); h.ok("00000111,Error" in o and "timeout again" in o, "fix: ERROR becomes 00000111", o)


@t
def tts171_2(h):
    o = evs(h, "db01"); h.ok("deadlock" not in o, "DB error not trapped", o)
    o = h.run("DB01", ["jevlogstat", "tail -3 " + TRACE, "cat /etc/opt/jp1base/conf/event/jevlog_start.conf"]); h.ok("DBLOG" not in o.split("jevlogstat")[1].split("tail -3")[0] and "開始できませんでした" in o and "/var/log/message\n" in o + "\n", "trap not running; trace log and start conf show the bad path", o)
    h.run("DB01", ["sed -i 's#/var/log/message$#/var/log/messages#' /etc/opt/jp1base/conf/event/jevlog_start.conf",
                   "jevlogstart -a DBLOG -f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages"]); W(1)
    h.run("DB01", ["logger -t minato-db 'ERROR deadlock detected again'"]); W(12)
    o = evs(h, "db01"); h.ok("deadlock detected again" in o, "fix: DB error trapped", o)
    h.run("DB01", ["reboot"]); W(2)
    o = h.run("DB01", ["jevlogstat"], fresh=True); h.ok("DBLOG" in o, "after reboot the trap starts", o)


@t
def tts171_3(h):
    o = evs(h, "ap01"); h.ok("OrderExport failed: timeout" not in o, "AP01 event log not trapped", o)
    o = h.run("AP01", ["Get-Service JP1_Base*", "Get-Service JP1_Base_Evtrap | Select-Object Name,StartType,Status"]); h.ok("Stopped" in o and "Manual" in o, "Evtrap is Manual and stopped", o)
    h.run("AP01", ["Set-Service JP1_Base_Evtrap -StartupType Automatic", "Start-Service JP1_Base_Evtrap", "eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: retry'"]); W(3)
    o = evs(h, "ap01"); h.ok("OrderExport failed: retry" in o, "fix: event log trapped", o)


# ---------------- 172（163）
@t
def tts172_1(h):
    o = h.run("WEB02", ["systemctl is-active httpd"]); h.ok("inactive" in o, "WEB02 httpd stays down", o)
    o = h.run("JP1IM1", ["jcashowa"]); h.ok("RESTART-HTTPD" in o and "マッピング" in o, "the action failed on mapping", o)
    o = h.run("WEB02", ["jbsgetumap"]); h.ok("jp1admin:ajs01:root" in o and "jp1im1" not in o, "WEB02 maps only ajs01", o)
    h.run("WEB02", ["echo 'jp1admin:jp1im1:root' >> " + UMAP, "jbsmkumap", "systemctl start httpd"])
    h.js("(function(){ const J=jimOf(__T.dev('JP1IM1')); Object.keys(J.adet).forEach(function(k){ J.adet[k]-=400000; }); return 1; })()")
    h.run("WEB02", ["systemctl stop httpd", "jevsend -i 141 -m 'httpd stopped (check)' -e SEVERITY=Error"]); W(3)
    o = h.run("WEB02", ["systemctl is-active httpd"]); h.ok("active" in o and "inactive" not in o, "fix (mapping): restarted automatically", o)


@t
def tts172_2(h):
    o = evs(h, "00000131"); h.ok("00000131,Error,," in o, "OrderExport stays Error", o)
    o = h.run("JP1IM1", ["cat /etc/opt/jp1cons/conf/chsev/jcochsev.conf"]); h.ok("E.SEVERITY IN Critical" in o, "chsev has a severity condition", o)
    h.run("JP1IM1", ["sed -i '/E.SEVERITY IN Critical/d' /etc/opt/jp1cons/conf/chsev/jcochsev.conf", "jco_spmd_reload"])
    h.run("AP01", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: check'"]); W(3)
    o = evs(h, "00000131"); h.ok("00000131,Critical,Error" in o, "fix: becomes Critical", o)


@t
def tts172_3(h):
    o = h.run("JP1IM1", ["mail -H -f /var/spool/mail/ops | tail -3", "jcashowa"]); h.ok("Error web01 00000141" in o and "抑止" in o, "web01 mail sent, the Critical one suppressed", o)
    h.run("JP1IM1", ["sed -i '/det 3600/d' /etc/opt/jp1cons/conf/action/actdef.conf", "jcamakea", "jcachange"])
    h.run("AP01", ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: check'"]); W(3)
    o = h.run("JP1IM1", ["mail -H -f /var/spool/mail/ops | tail -2"]); h.ok("Critical ap01 00000131" in o, "fix: the Critical mail arrives", o)


# ---------------- 173（164）
def ajs_rerun_ok(h, root="/MINATO/NIGHTLY", wait=6):
    h.run("AJS01", ["ajsrerun -F AJSROOT1 " + root]); W(wait)
    return h.run("AJS01", ["ajsshow -F AJSROOT1 -R " + root])


@t
def tts173_1(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"]); h.ok("起動失敗" in o and "DBBKUP" in o, "DBBKUP failed to start", o)
    o = h.run("DB01", ["jbsgetumap"]); h.ok("root" in o and "batch" not in o, "DB01 maps only root", o)
    h.run("DB01", ["sed -i 's/^jp1admin:ajs01:root$/jp1admin:ajs01:root,batch/' " + UMAP, "jbsmkumap"])
    o = ajs_rerun_ok(h); h.ok(re.search(r"/MINATO/NIGHTLY\s+@A\d+.*正常終了", o), "fix (batch mapped): rerun ends normally", o)


@t
def tts173_2(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY", "ajsagtshow -a WEB01"]); h.ok("LOGARC" in o and "起動失敗" in o and "Uc" in o, "LOGARC failed, WEB01 unconnectable", o)
    o = h.run("WEB01", ["firewall-cmd --list-ports"]); h.ok("20242" not in o, "20242 is not open", o)
    h.run("WEB01", ["firewall-cmd --add-port=20242/tcp --permanent", "firewall-cmd --reload"]); W(11)
    o = ajs_rerun_ok(h); h.ok(re.search(r"/MINATO/NIGHTLY\s+@A\d+.*正常終了", o), "fix (20242 permanent): rerun ends normally", o)


@t
def tts173_3(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"]); h.ok("EXPORT" in o and "起動失敗" in o, "EXPORT failed to start", o)
    o = h.run("AP01", ["Get-Content 'C:\\Program Files\\HITACHI\\HNTRLib2\\spool\\hntr21.log' -Tail 2"]); h.ok("パスワード" in o, "the trace log says the password is wrong", o)
    h.run("AP01", ["jbsmkpass -u Administrator -p P@ssw0rd2027"])
    o = ajs_rerun_ok(h); h.ok(re.search(r"/MINATO/NIGHTLY\s+@A\d+.*正常終了", o), "fix (jbsmkpass): rerun ends normally", o)


# ---------------- 174（165）
@t
def tts174_1(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES"]); h.ok("監視中" not in o and "異常検出終了" in o, "SALES ran once (-n, no file) and does not watch", o)
    o = h.run("DB01", ["ls /data/in"]); h.ok("sales.csv" in o, "the file stays", o)
    h.run("AJS01", ["ajsleave -F AJSROOT1 /MINATO/SALES", "ajsentry -F AJSROOT1 -c /MINATO/SALES"]); W(4)
    h.run("DB01", ["mv /data/in/sales.csv /tmp/sales.csv"]); W(12); h.run("DB01", ["mv /tmp/sales.csv /data/in/sales.csv"]); W(16)
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES"]); h.ok("監視中" in o and "/MINATO/SALES/IMPORT" in o and "正常終了" in o, "fix (ajsentry -c): SALES runs", o)


@t
def tts174_2(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES", "ajsprint -F AJSROOT1 /MINATO/SALES"]); h.ok("異常検出終了" in o and re.search(r"RECOVER[^\n]*未実行終了", o) and "ty=j;" in o.split("unit=RECOVER")[1][:80], "IMPORT failed, RECOVER (ty=j) did not run", o)
    o = h.run("DB01", ["ls /data/in /data/error"]); h.ok("sales.csv" in o, "the NG file stays", o)
    h.run("AJS01", ["ajsleave -F AJSROOT1 /MINATO/SALES", "ajsprint -F AJSROOT1 /MINATO/SALES > /root/ajs/sales_fix.txt",
                    "sed -i '/unit=RECOVER/,/}/s/ty=j;/ty=rj;/' /root/ajs/sales_fix.txt", "ajsdefine -F AJSROOT1 -d /MINATO -f /root/ajs/sales_fix.txt", "ajsentry -F AJSROOT1 -c /MINATO/SALES"]); W(4)
    h.run("DB01", ["mv /data/in/sales.csv /tmp/s.csv"]); W(12); h.run("DB01", ["mv /tmp/s.csv /data/in/sales.csv"]); W(16)
    o = h.run("DB01", ["ls /data/in /data/error"]); h.ok("sales_" in o and "/data/in:\n\n" in o + "\n", "fix (ty=rj): the NG file moves to /data/error", o)


@t
def tts174_3(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES", "firewall-cmd --list-ports"]); h.ok(re.search(r"IMPORT[^\n]*実行中", o) and "20243" not in o, "IMPORT stays running, 20243 closed", o)
    o = h.run("DB01", ["ls /data/done"]); h.ok("sales_" in o, "the job did finish on DB01", o)
    h.run("AJS01", ["firewall-cmd --add-port=20243/tcp --permanent", "firewall-cmd --reload"]); W(5)
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/SALES"]); h.ok(re.search(r"IMPORT[^\n]*正常終了", o) and re.search(r"NOTIFY[^\n]*正常終了", o), "fix (20243): the end is reported, NOTIFY runs", o)


# ---------------- 175（166）
@t
def tts175_1(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/MONTHLY", "ajsprint -F AJSROOT1 /MINATO | grep cl="]); h.ok("2027/01/05" in o and "cl=2027/1/4" in o, "MONTHLY moved to 1/5 by cl=2027/1/4", o)
    h.run("AJS01", ["ajsleave -F AJSROOT1 /MINATO/DAILY", "ajsleave -F AJSROOT1 /MINATO/MONTHLY", "ajsleave -F AJSROOT1 /MINATO/WEEKLY", "ajsleave -F AJSROOT1 /MINATO/REPORT", "ajsprint -F AJSROOT1 /MINATO > /root/ajs/cal_fix.txt",
                    "sed -i 's#cl=2027/1/4;#cl=2027/1/3;#' /root/ajs/cal_fix.txt", "ajsdefine -F AJSROOT1 -f /root/ajs/cal_fix.txt",
                    "ajsentry -F AJSROOT1 /MINATO/DAILY", "ajsentry -F AJSROOT1 /MINATO/MONTHLY", "ajsentry -F AJSROOT1 /MINATO/WEEKLY"])
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/MONTHLY"]); h.ok("2027/01/04 06:00（月）" in o, "fix: MONTHLY on 1/4", o)


@t
def tts175_2(h):
    o = h.run("AJS01", ["ajsagtshow -a WEB02", "ajsshow -F AJSROOT1 -R /MINATO/REPORT"]); h.ok("=0" in o and "JOB         0" in o, "WEB02 limit 0, no jobs there", o)
    h.run("AJS01", ["ajsagtalt -a WEB02 -c 00:00-00:00=5"]); W(4)
    o = h.run("AJS01", ["ajsagtshow -a WEB02"]); h.ok(re.search(r"JOB\s+[1-5]（実行中）", o), "fix: waiting jobs go to WEB02", o)


@t
def tts175_3(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/WEEKLY"]); h.ok("2026/12/25" in o and "2026/12/28" not in o and "2027/01/08" in o, "no run for the 1/1 week", o)
    h.run("AJS01", ["ajsleave -F AJSROOT1 /MINATO/WEEKLY", "ajsprint -F AJSROOT1 /MINATO/WEEKLY > /root/ajs/weekly.txt", "sed -i 's/shd=1,3;/shd=1,4;/' /root/ajs/weekly.txt",
                    "ajsdefine -F AJSROOT1 -d /MINATO -f /root/ajs/weekly.txt", "ajsentry -F AJSROOT1 /MINATO/WEEKLY"])
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -s /MINATO/WEEKLY"]); h.ok("2026/12/28 18:00（月）" in o, "fix (shd=4): moved to 12/28", o)


# ---------------- 176（167）
@t
def tts176_1(h):
    o = h.run("PFM01", ["jpctool service list -id \"UA*\""]); h.ok("UA1db01" not in o or re.search(r"UA1db01[^\n]*(Inactive|Unknown|-)", o), "UA1db01 not active", o)
    o = h.run("DB01", ["jpcconf mgrhost display"]); h.ok("pfm1" in o, "DB01 points at pfm1", o)
    h.run("DB01", ["jpcspm stop -key all", "jpcconf mgrhost define -host pfm01 -y", "jpcspm start -key all"]); W(8)
    o = h.run("PFM01", ["jpctool service list -id \"UA*\""]); h.ok(re.search(r"UA1db01[^\n]*Active", o), "fix: UA1db01 active", o)


@t
def tts176_2(h):
    o = evs(h, "00000302"); h.ok("00000302," not in o, "no disk event", o)
    o = h.run("PFM01", ["jpctool alarm list -key UNIX -table \"MINATO UNIX\""]); h.ok(re.search(r"Disk Free\s+inactive", o), "Disk Free inactive", o)
    h.run("PFM01", ["jpctool alarm active -key UNIX -table \"MINATO UNIX\" -alarm \"Disk Free\""]); W(8)
    o = evs(h, "00000302"); h.ok("00000302,Error" in o, "fix: disk event arrives", o)
    h.run("DB01", ["rm -f /var/tmp/big"])


@t
def tts176_3(h):
    o = evs(h, "00000301"); h.ok("00000301,Error" in o and "00000301,Information" not in o, "CPU Error arrives, Information does not", o)
    o = h.run("WEB01", ["jevexport | grep 00000301", "cat " + FWDP]); h.ok("00000301" in o and "B.ID IN 00000201" in o and "00000301 00000302" not in o, "WEB01 has the recovery event locally; forward lacks 301", o)
    h.run("WEB01", ["sed -i 's/^B.ID IN 00000201$/B.ID IN 00000201 00000301 00000302/' " + FWDP, "jevreload", "stress-ng --cpu 2 --timeout 25s &"]); W(42)
    o = evs(h, "00000301"); h.ok("00000301,Information" in o, "fix: recovery event arrives", o)


# ---------------- 177（168）
def nnm(h, js):
    return h.js("(function(){ const M=nnmNg(nnmDb(lxOf(__T.dev('NNMI1')))); %s })()" % js)


@t
def tts177_1(h):
    o = evs(h, "SW-FL2"); h.ok("SW-FL2" not in o, "no SW-FL2 event", o)
    o = h.run("NNMI1", ["nnmtopodump.ovpl -type node -u system -p system | grep SW-FL2"]); h.ok("無効" in o, "SW-FL2 status Disabled (out of service)", o)
    h.run("NNMI1", ["nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode MANAGED"]); W(35)
    o = evs(h, "SW-FL2"); h.ok("00004100,Critical" in o, "fix (MANAGED): NodeDown reaches JP1", o)
    h.js("(function(){ __T.dev('SW-FL2').off=false; App.net.recompute(); return 1; })()")


@t
def tts177_2(h):
    o = evs(h, "SW-FL1"); h.ok("SW-FL1" not in o, "no SW-FL1 event at JP1", o)
    o = nnm(h, "return JSON.stringify(M.inc.filter(function(i){ return i.nodeName==='SW-FL1'; }).map(function(i){ return i.name; }))"); h.ok("NodeDown" in o, "NNMi has the incident", o)
    h.js("(function(){ __T.dev('SW-FL1').off=false; App.net.recompute(); return 1; })()"); W(35)
    nnm(h, "M.ngs.forEach(function(g){ if(g.name==='ネットワーク機器') g.cond.cat=['ルーター','スイッチ']; }); return 1;")
    h.js("(function(){ __T.dev('SW-FL1').off=true; App.net.recompute(); return 1; })()"); W(35)
    o = evs(h, "SW-FL1"); h.ok("00004100,Critical" in o, "fix (group includes switches): forwarded", o)
    h.js("(function(){ __T.dev('SW-FL1').off=false; App.net.recompute(); return 1; })()")


@t
def tts177_3(h):
    o = evs(h, "SW-FL1"); h.ok("00004100,Warning" in o, "SW-FL1 down arrives as Warning", o)
    h.js("(function(){ __T.dev('SW-FL1').off=false; App.net.recompute(); return 1; })()"); W(35)
    nnm(h, "delete M.icfg.NodeDown; delete M.icfg.InterfaceDown; return 1;")
    h.js("(function(){ __T.dev('SW-FL1').off=true; App.net.recompute(); return 1; })()"); W(35)
    o = evs(h, "SW-FL1"); h.ok("00004100,Critical" in o, "fix (default severity): Critical", o)
    h.js("(function(){ __T.dev('SW-FL1').off=false; App.net.recompute(); return 1; })()")


# ---------------- 178（169）
@t
def tts178_1(h):
    o = evs(h, "00000160"); h.ok("web02 error during maintenance" in o and "payment api error" not in o, "WEB02's event resent, WEB01's dropped", o)
    o = h.run("WEB01", ["grep forward-limit /etc/opt/jp1base/conf/event/servers/default/conf", "tail -3 " + TRACE]); h.ok("forward-limit 10" in o and "破棄" in o, "forward-limit 10, the trace log says discarded", o)
    h.run("WEB01", ["sed -i 's/^forward-limit .*/forward-limit 86400/' /etc/opt/jp1base/conf/event/servers/default/conf", "jevreload"])
    h.run("JP1IM1", ["/etc/opt/jp1base/jbs_stop"]); h.run("WEB01", ["jevsend -i 160 -m 'payment api error (check)' -e SEVERITY=Error"]); W(16)
    h.run("JP1IM1", ["/etc/opt/jp1base/jbs_start", "/etc/opt/jp1cons/jco_start"]); W(5)
    o = evs(h, "00000160"); h.ok("payment api error (check)" in o, "fix: the event survives the maintenance", o)


@t
def tts178_2(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY", "ajsprint -F AJSROOT1 /MINATO/NIGHTLY"]); h.ok(re.search(r"REPORT[^\n]*起動失敗", o) and 'ex="WEB01"' in o, "REPORT failed on WEB01 (ex=WEB01)", o)
    h.run("AJS01", ["ajsleave -F AJSROOT1 /MINATO/NIGHTLY", "ajsprint -F AJSROOT1 /MINATO/NIGHTLY > /root/ajs/n.txt", "sed -i 's/ex=\"WEB01\";/ex=\"WEBGRP\";/' /root/ajs/n.txt",
                    "ajsdefine -F AJSROOT1 -d /MINATO -f /root/ajs/n.txt", "ajsentry -F AJSROOT1 /MINATO/NIGHTLY"])
    h.js("(function(){ const A=ajsOf(__T.dev('AJS01')), R=A.reg['/MINATO/NIGHTLY']; const G=R.gens.filter(function(g){ return g.st==='開始時刻待ち'; })[0]; G.plan=ajsNow()-1000; return 1; })()"); W(12)
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"]); h.ok(re.search(r"/MINATO/NIGHTLY\s+@A\d+.*正常終了", o), "fix (ex=WEBGRP): NIGHTLY ends normally with WEB01 down", o)
    o = h.run("WEB02", ["tail -1 /opt/batch/report.log"]); h.ok("web02" in o, "REPORT ran on WEB02", o)
    h.js("(function(){ __T.dev('WEB01').off=false; App.net.recompute(); return 1; })()")


@t
def tts178_3(h):
    o = h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"]); h.ok("異常検出終了" in o, "NIGHTLY stays abnormal", o)
    o = h.run("JP1IM1", ["jcashowa"]); h.ok("RERUN-NIGHTLY" in o and "マッピング" in o, "the rerun action failed on mapping", o)
    h.run("AJS01", ["echo 'jp1admin:jp1im1:root' >> " + UMAP, "jbsmkumap"])
    o = ajs_rerun_ok(h, wait=8); h.ok(re.search(r"/MINATO/NIGHTLY\s+@A\d+.*正常終了", o), "manual rerun after the fix", o)
    h.js("(function(){ const J=jimOf(__T.dev('JP1IM1')); Object.keys(J.adet).forEach(function(k){ J.adet[k]-=700000; }); return 1; })()")
    h.run("DB01", ["touch /backup/STOP", "chown batch:batch /backup/STOP"])
    h.js("(function(){ const A=ajsOf(__T.dev('AJS01')), R=A.reg['/MINATO/NIGHTLY']; const G=R.gens.filter(function(g){ return g.st==='開始時刻待ち'; })[0]; G.plan=ajsNow()-1000; return 1; })()"); W(12)
    o = h.run("JP1IM1", ["jcashowa"]) + h.run("AJS01", ["ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY"])
    h.ok(o.count("RERUN-NIGHTLY") >= 2 and re.search(r"\d\d:\d\d:\d\d  終了", o) and re.search(r"/MINATO/NIGHTLY\s+@A\d+.*正常終了", o), "fix: the next failure is rerun automatically", o)


def main():
    ids = sys.argv[1:] or list(T)
    h = H()
    cons = []
    h.pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    for i in ids:
        print("==", i)
        n = len(cons)
        h.tpl(i)
        h.pg.evaluate("()=>__T.ev('TS_SV3_Q.then(function(){ App.net.recompute(); return 1; })')")
        h.js("__T.sh={},1")
        h.ok(len(cons) == n, i + ": template opens without console errors", "\n".join(cons[n:]))
        T[i](h)
    h.done()


if __name__ == "__main__":
    main()
