"""変更課題：お題 161〜169（JP1）。完成形（out/snap/odaiNNN.json）から流して確かめる。出力は out/henkou/<お題>.txt"""
import sys, os, time, json; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(161, 170))
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
FWDP = "/etc/opt/jp1base/conf/event/servers/default/forward"
WFWD = r"C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward"
FWD = ["to-upper", "E.SEVERITY IN Emergency Alert Critical Error Warning", "OR", "B.ID IN 00000201 00000210", "end-to"]


def hd(path, lines):
    return ["cat > %s <<'EOF'" % path] + lines + ["EOF"]


def psarr(lines):
    return "@(" + ",".join("'" + l.replace("'", "''") + "'" for l in lines) + ")"


for no in nos:
    h = H(); open_json_snap(h, "/home/claude/lab/out/snap/odai%d.json" % no); R = h.run
    log = []; ok = False
    if no == 161:
        o = R('WEB01', hd(FWDP, FWD) + ['jevreload', 'cat ' + FWDP])
        R('WEB02', hd(FWDP, FWD) + ['jevreload'])
        o1 = R('AP01', ["Set-Content -Path '" + WFWD + "' -Value " + psarr(FWD), 'jevreload', "Get-Content '" + WFWD + "'"])
        o2 = R('WEB02', ["jevsend -i 210 -m 'maintenance 2026-12-20 22:00-24:00' -e SEVERITY=Information", "jevsend -i 211 -m 'cache cleared' -e SEVERITY=Information"])
        o3 = R('AP01', ["jevsend -i 210 -m 'windows update tonight' -e SEVERITY=Information"])
        time.sleep(3)
        o4 = R('JP1IM1', ['jcoevtreport | grep -E "0000021[01]"', 'jcoevtreport | grep -c 00000211'])
        log += [o, o1, o2, o3, o4]
        ok = '00000210,Information' in o4 and 'web02' in o4 and 'ap01' in o4 and o4.rstrip().endswith('0')
    if no == 162:
        o = R('WEB01', ["sed -i 's/^MARKSTR=\"DEBUG\"/MARKSTR=\"DEBUG\"\\nACTDEF=<Critical>00000113 \"FATAL\"/' /etc/opt/jp1base/conf/event/applog.conf",
                        'cat /etc/opt/jp1base/conf/event/applog.conf', 'jevlogreload -a APPLOG', 'jevlogstat',
                        "echo '2026-12-12 21:00:01 FATAL payment db connection lost' >> /opt/minato/logs/app.log",
                        "echo '2026-12-12 21:00:02 DEBUG FATAL simulated' >> /opt/minato/logs/app.log"])
        time.sleep(4)
        o2 = R('JP1IM1', ['jcoevtreport | grep 00000113', 'jcoevtreport | grep -c simulated'])
        log += [o, o2]
        ok = '00000113,Critical' in o2 and 'connection lost' in o2 and o2.rstrip().endswith('0')
    if no == 163:
        o = R('JP1IM1', ["sed -i 's/        B.SOURCESERVER IN web01 web02/        B.SOURCESERVER IN web01/' /etc/opt/jp1cons/conf/action/actdef.conf",
                         "grep -n SOURCESERVER /etc/opt/jp1cons/conf/action/actdef.conf", 'jcamakea', 'jcachange'])
        o1 = R('WEB02', ['systemctl stop httpd', "jevsend -i 141 -m 'httpd stopped (maintenance)' -e SEVERITY=Error"])
        o1b = R('WEB01', ['systemctl stop httpd', "jevsend -i 141 -m 'httpd stopped' -e SEVERITY=Error"])
        time.sleep(4)
        o2 = R('WEB02', ['systemctl is-active httpd'])
        o3 = R('WEB01', ['systemctl is-active httpd'])
        o4 = R('JP1IM1', ['jcashowa'])
        R('WEB02', ['systemctl start httpd'])
        log += [o, o1, o1b, o2, o3, o4]
        ok = 'inactive' in o2 and '\nactive' in o3 and 'RESTART-HTTPD' in o4 and 'web02 00000141' in o4 and o4.count('RESTART-HTTPD') == 1 and '実行ホスト: web02' not in o4
    if no == 164:
        o = R('AJS01', ["sed -i 's/st=1,02:00;/st=1,03:30;/' /root/ajs/nightly.txt", 'grep st= /root/ajs/nightly.txt',
                        'ajsleave -F AJSROOT1 /MINATO/NIGHTLY', 'ajsdefine -F AJSROOT1 -f /root/ajs/nightly.txt', 'ajsentry -F AJSROOT1 /MINATO/NIGHTLY',
                        'ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY', 'ajsprint -F AJSROOT1 /MINATO/NIGHTLY | head -8'])
        log += [o]
        ok = '03:30' in o.split('ajsshow')[-1] and 'st=1,03:30' in o.split('ajsprint')[-1]
    if no == 165:
        o0 = R('DB01', ["sed -i 's#/data/in/sales.csv#/data/in/sales_jp.csv#' /opt/batch/import.sh /opt/batch/recover.sh", 'grep -n sales_jp /opt/batch/import.sh /opt/batch/recover.sh'])
        o = R('AJS01', ['ajsprint -F AJSROOT1 /MINATO/SALES > /root/ajs/sales_jp.txt',
                        "sed -i 's#flwf=\"/data/in/sales.csv\"#flwf=\"/data/in/sales_jp.csv\"#' /root/ajs/sales_jp.txt", 'grep flwf /root/ajs/sales_jp.txt',
                        'ajsleave -F AJSROOT1 /MINATO/SALES', 'ajsdefine -F AJSROOT1 -f -d /MINATO /root/ajs/sales_jp.txt', 'ajsentry -F AJSROOT1 -c /MINATO/SALES',
                        'ajsprint -F AJSROOT1 /MINATO/SALES | grep flwf'])
        time.sleep(3)
        R('DB01', ['echo 2026-12-12,1500 > /data/in/sales_jp.csv', 'chown batch:batch /data/in/sales_jp.csv'])
        time.sleep(16)
        o2 = R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/SALES'])
        o3 = R('DB01', ['ls /data/in /data/done'])
        log += [o0, o, o2, o3]
        ok = 'flwf="/data/in/sales_jp.csv"' in o.split('grep flwf')[-1] and '正常終了' in o2 and 'sales_jp.csv' not in o3.split('/data/done')[0].split('ls /data/in')[-1]
    if no == 166:
        o = R('AJS01', ['ajsshow -F AJSROOT1 -s /MINATO/MONTHLY', "sed -i 's#^    cl=2027/1/3;#    cl=2027/1/3;\\n    cl=2027/1/4;#' /root/ajs/cal.txt", 'grep cl= /root/ajs/cal.txt',
                        'ajsleave -F AJSROOT1 /MINATO/DAILY', 'ajsleave -F AJSROOT1 /MINATO/MONTHLY', 'ajsleave -F AJSROOT1 /MINATO/WEEKLY', 'ajsleave -F AJSROOT1 /MINATO/REPORT',
                        'ajsdefine -F AJSROOT1 -f /root/ajs/cal.txt',
                        'ajsentry -F AJSROOT1 /MINATO/DAILY', 'ajsentry -F AJSROOT1 /MINATO/MONTHLY', 'ajsentry -F AJSROOT1 /MINATO/WEEKLY',
                        'ajsshow -F AJSROOT1 -s /MINATO/MONTHLY', 'ajsshow -F AJSROOT1 -s /MINATO/WEEKLY', 'ajsshow -F AJSROOT1 -s /MINATO/DAILY'])
        log += [o]
        ok = '2027/01/05 06:00' in o.split('ajsdefine')[-1]
    if no == 167:
        o = R('PFM01', ["sed -i 's/PI_KERNELMODE_USERMODE_PERCENT>=90,70/PI_KERNELMODE_USERMODE_PERCENT>=80,60/' /root/pfm/minato_unix.txt", 'grep PERCENT /root/pfm/minato_unix.txt',
                        'jpctool alarm check -f /root/pfm/minato_unix.txt', 'jpctool alarm import -f /root/pfm/minato_unix.txt -y',
                        'jpctool alarm list -key UNIX -table "MINATO UNIX"'])
        log += [o]
        ok = '80' in o.split('alarm list')[-1] and '関連付け' in o.split('alarm list')[-1]
    if no == 168:
        h.js("(function(){ const N=nnmNg(nnmDb(lxOf(__T.dev('NNMI1')))); N.fwd.ng=''; return 1; })()")
        h.js("(function(){ __T.dev('DB01').off=true; App.net.recompute(); return 1; })()")
        time.sleep(35)
        o = R('JP1IM1', ['jcoevtreport | grep db01'])
        h.js("(function(){ __T.dev('DB01').off=false; App.net.recompute(); return 1; })()")
        time.sleep(35)
        o2 = R('JP1IM1', ['jcoevtreport | grep db01'])
        log += [o, o2]
        ok = 'NodeDown' in o and '00004101,Information' in o2
    if no == 169:
        o = R('AJS01', ['ajsagtshow -g WEBGRP', 'ajsagtalt -g WEBGRP -l WEB01:8,WEB02:16', 'ajsagtshow -g WEBGRP',
                        'ajsleave -F AJSROOT1 /MINATO/NIGHTLY', 'ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY'])
        time.sleep(10)
        o2 = R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY'])
        o3 = R('WEB02', ['tail -1 /opt/batch/report.log'])
        o4 = R('AJS01', ['ajsleave -F AJSROOT1 /MINATO/NIGHTLY', 'ajsentry -F AJSROOT1 /MINATO/NIGHTLY', 'ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY'])
        log += [o, o2, o3, o4]
        ok = '正常終了' in o2 and 'web02' in o3 and '02:00' in o4
    print(no, 'OK' if ok else 'NG')
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
