"""障害対応のお題 192〜194（BIG-IP と Palo Alto 編）：テンプレートを開くと申告どおりの症状が出て、解答例どおりに直すと戻ることを確かめる。
python3 test_tshoot_lb.py [ts192_1 ...]"""
import sys, time
from harness import H

T = {}


def t(f):
    T[f.__name__[1:]] = f
    return f


def W(s):
    time.sleep(s)


CK1 = "BIGipServerpool_web=185908234.20480.0000"


# ---------------- 192（188）
@t
def tts192_1(h):
    W(7)
    o = h.run("CL1", ["curl -k https://www.minato.local/", "curl -k -L http://www.minato.local/"]); h.ok(o.count("Connection reset by peer") == 2, "both http (redirected) and https are reset", o)
    o = h.run("BIGIP1", ["tmsh show ltm pool pool_web members", "tail -n 6 /var/log/ltm"]); h.ok("Pool member has been marked down by a monitor" in o and "Response Code: 200 (OK)" in o and "01010028:3: No members available for pool /Common/pool_web" in o, "members down by monitor, last error shows 200 OK", o)
    o = h.run("BIGIP1", ["tmsh list ltm monitor http mon_web"]); h.ok('recv "Welcome"' in o, "recv string is Welcome", o)
    h.run("BIGIP1", ["tmsh modify ltm monitor http mon_web recv \"200 OK\"", "tmsh save sys config"]); W(7)
    o = h.run("BIGIP1", ["tmsh show ltm pool pool_web members"]); h.ok("Current Active Members : 2" in o, "fix: members up", o)
    o = h.run("CL1", ["curl -k https://www.minato.local/"]); h.ok("<h1>WEB" in o, "fix: https works", o)


@t
def tts192_2(h):
    W(7)
    o = h.run("CL1", ["curl -k https://www.minato.local/", "curl -k https://www.minato.local/", "curl -k https://www.minato.local/"]); h.ok("WEB1" in o and "WEB2" not in o, "always WEB1", o)
    o = h.run("BIGIP1", ["tmsh show ltm pool pool_web members"]); h.ok("Ltm::Pool Member: 10.188.20.12:8080" in o and "Pool member has been marked down by a monitor" in o, "WEB2 member on 8080 is down", o)
    h.run("BIGIP1", ["tmsh modify ltm pool pool_web members delete { 10.188.20.12:8080 }", "tmsh modify ltm pool pool_web members add { 10.188.20.12:80 }", "tmsh save sys config"]); W(7)
    o = h.run("CL1", ["curl -k https://www.minato.local/", "curl -k https://www.minato.local/"]); h.ok("WEB1" in o and "WEB2" in o, "fix: both servers", o)


@t
def tts192_3(h):
    W(6)
    o = h.run("CL1", ["curl -I http://www.minato.local/", "curl -k https://www.minato.local/"]); h.ok("302 Found" in o and "Connection reset by peer" in o, "redirect ok, https reset", o)
    o = h.run("BIGIP1", ["tmsh show ltm pool pool_web members", "tmsh list ltm virtual vs_web_https"]); h.ok("Current Active Members : 2" in o and "type automap" not in o, "members up, no SNAT on vs_web_https", o)
    h.run("BIGIP1", ["tmsh modify ltm virtual vs_web_https source-address-translation { type automap }", "tmsh save sys config"])
    o = h.run("CL1", ["curl -k -L http://www.minato.local/"]); h.ok("<h1>WEB" in o, "fix: https works", o)


# ---------------- 193（190）
@t
def tts193_1(h):
    o = h.run("EXT-CL", ["curl -m 3 http://203.0.113.10/"]); h.ok("timed out" in o, "public web times out", o)
    o = h.run("PA1", ["show log traffic", "show running security-policy"]); h.ok("block-untrust" in o and "deny" in o and '"block-untrust; index: 1"' in o, "denied by block-untrust at the top", o)
    h.run("PA1", ["configure", "move rulebase security rules block-untrust bottom", "commit", "exit"])
    o = h.run("EXT-CL", ["curl http://203.0.113.10/"]); h.ok("DMZ-WEB" in o, "fix: public web reachable", o)
    o = h.run("PA1", ["test security-policy-match from untrust to dmz source 198.51.100.50 destination 203.0.113.10 protocol 6 destination-port 22"]); h.ok("block-untrust" in o, "other traffic still blocked by block-untrust", o)


@t
def tts193_2(h):
    o = h.run("CL1", ["curl -m 3 http://198.51.100.10/"]); h.ok("timed out" in o, "internet times out", o)
    o = h.run("PA1", ["show log traffic", "show session all"]); h.ok("allow-out" in o and "(10.190.10.21[" in o, "allowed but not NATed", o)
    o = h.run("PA1", ["show running nat-policy"]); h.ok("source 10.190.100.0/24;" in o, "snat-out source is 10.190.100.0/24", o)
    h.run("PA1", ["configure", "delete rulebase nat rules snat-out source", "set rulebase nat rules snat-out source 10.190.10.0/24", "commit", "exit"])
    o = h.run("CL1", ["curl http://198.51.100.10/"]); h.ok("EXT-WEB" in o, "fix: internet reachable", o)


@t
def tts193_3(h):
    o = h.run("CL1", ["ssh -o ConnectTimeout=3 root@10.190.20.10"]); h.ok("timed out" in o, "ssh times out", o)
    o = h.run("PA1", ["test security-policy-match from trust to dmz source 10.190.10.21 destination 10.190.20.10 protocol 6 destination-port 22 application ssh", "show running security-policy"]); h.ok("interzone-default" in o and "allow-admin-ssh" not in o, "running config lacks allow-admin-ssh", o)
    o = h.run("PA1", ["configure", "show rulebase security"]); h.ok("allow-admin-ssh" in o, "candidate has allow-admin-ssh", o)
    o = h.run("PA1", ["commit", "exit"]); h.ok("Configuration committed successfully" in o, "commit", o)
    o = h.run("PA1", ["test security-policy-match from trust to dmz source 10.190.10.21 destination 10.190.20.10 protocol 6 destination-port 22 application ssh"]); h.ok("allow-admin-ssh" in o, "fix: allowed", o)


# ---------------- 194（191）
@t
def tts194_1(h):
    W(7)
    o = h.run("EXT-CL", ["curl http://203.0.113.12/"]); h.ok("Connection reset by peer" in o, "web reset while BIGIP2 active", o)
    o = h.run("BIGIP2", ["tmsh show sys failover", "tmsh show ltm pool pool_web members", "ping -c 1 10.191.30.21"]); h.ok("Failover active" in o and "Current Active Members : 0" in o and "0 received" in o, "BIGIP2 active, members down, no reach", o)
    o = h.run("BIGIP2", ["tmsh list net vlan internal"]); h.ok("1.4 {" in o, "internal VLAN on 1.4", o)
    h.run("BIGIP2", ["tmsh modify net vlan internal interfaces replace-all-with { 1.2 { untagged } }", "tmsh save sys config"]); W(7)
    o = h.run("EXT-CL", ["curl http://203.0.113.12/"]); h.ok("<h1>WEB" in o, "fix: web works on BIGIP2", o)


@t
def tts194_2(h):
    W(7)
    o = h.run("EXT-CL", ["curl http://203.0.113.12/", "curl http://203.0.113.12/"]); h.ok("WEB1" in o and "WEB2" in o, "WEB1 still used", o)
    o = h.run("BIGIP1", ["tmsh show sys failover", "tmsh show cm sync-status"]); h.ok("Failover active" in o and "Changes Pending" in o and "bigip2.minato.local: Changes Pending" in o, "BIGIP1 active, bigip2 has pending changes", o)
    h.run("BIGIP2", ["tmsh run cm config-sync to-group dg_web"])
    o = h.run("BIGIP1", ["tmsh show cm sync-status", "tmsh show ltm pool pool_web members"]); h.ok("In Sync" in o and "user-disabled" in o, "fix: synced, WEB1 disabled on active", o)
    o = h.run("EXT-CL", ["curl http://203.0.113.12/", "curl http://203.0.113.12/"]); h.ok("WEB1" not in o and "WEB2" in o, "fix: only WEB2", o)


@t
def tts194_3(h):
    W(6)
    o = h.run("EXT-CL", ["curl -m 3 http://203.0.113.12/"]); h.ok("timed out" in o, "public site times out", o)
    o = h.run("PA1", ["test security-policy-match from untrust to dmz source 198.51.100.50 destination 203.0.113.12 protocol 6 destination-port 80 application web-browsing"]); h.ok("interzone-default" in o, "no rule matches the pre-NAT destination", o)
    h.run("PA1", ["configure", "delete rulebase security rules allow-vip-in destination", "set rulebase security rules allow-vip-in destination vip-public", "commit", "exit"])
    o = h.run("EXT-CL", ["curl http://203.0.113.12/"]); h.ok("<h1>WEB" in o, "fix: public site reachable", o)


def main():
    ids = sys.argv[1:] or list(T)
    h = H()
    cons = []
    h.pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    for i in ids:
        print("==", i)
        n = len(cons)
        h.tpl(i)
        h.js("__T.sh={},1")
        h.ok(len(cons) == n, i + ": template opens without console errors", "\n".join(cons[n:]))
        T[i](h)
    h.done()


if __name__ == "__main__":
    main()
