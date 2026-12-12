"""JP1 の作り直し（Phase 48）で、V38 からある運用監視のテンプレート（mon）が前と同じに動くこと"""
import sys, time
from harness import H
h = H(); h.tpl("mon"); R = h.run
o = R("JP1IM1", ["jevlogstat", "jbs_spmd_status", "jco_spmd_status"])
h.ok("logtrap_network.conf" in o and "すべてのプロセスが稼働中" in o, "mon: log file trap and JP1 running", o)
R("R1", ["", "enable", "cisco123", "configure terminal", "interface GigabitEthernet0/1", "description changed", "end"], ["cisco123"])
time.sleep(4)
ev = h.js("JSON.stringify(jp1Db(lxOf(__T.dev('JP1IM1'))).ev.map(function(e){return [e.id,e.sev,e.host,e.msg]}))")
h.ok("00000103" in ev and "CONFIG_I" in ev, "mon: syslog → log file trap → JP1 event", ev)
h.js("__T.dev('R2').off=true; App.net.recompute(); 1")
for i in range(40):
    time.sleep(1)
    ev = h.js("JSON.stringify(jp1Db(lxOf(__T.dev('JP1IM1'))).ev.map(function(e){return [e.id,e.sev,e.host,e.msg]}))")
    if "00004100" in ev: break
h.ok("00004100" in ev, "mon: NNMi incident forwarded to JP1/IM", ev)
time.sleep(1.5)
o = R("JP1IM1", ["jcashowa"])
h.ok("エラー以上を記録" in o and "終了" in o, "mon: the automatic action ran", o)
o = R("JP1IM1", ["jcamakea", "cat /etc/opt/jp1cons/conf/action/actdef.conf"])
h.ok("誤りはありません" in o and "act " in o, "mon: actdef.conf made from the old actions", o)
h.done()
