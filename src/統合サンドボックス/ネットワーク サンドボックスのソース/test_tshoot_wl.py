"""障害対応のお題 183〜185（無線 LAN 編）：テンプレートを開くと申告どおりの症状が出て、解答例どおりに直すと戻ることを確かめる。
python3 test_tshoot_wl.py [ts184_1 ...]"""
import sys, time, json
from harness import H

T = {}


def t(f):
    T[f.__name__[1:]] = f
    return f


def W(s):
    time.sleep(s)


def cli(h, i):
    return json.loads(h.js("JSON.stringify(App.net.wl.cli[%s]||null)" % json.dumps(i)))


def ap(h, i):
    return json.loads(h.js("JSON.stringify(App.net.wl.aps[%s]||null)" % json.dumps(i)))


def kick(h):
    """AP と端末の DHCP のやり直しを待たずに進める（画面では 10 秒ほど待つのと同じ）"""
    h.js("Object.keys(App.net.wlMem||{}).forEach(function(k){ App.net.wlMem[k].dhcpAt=0; }); wlTick(App.net); wlTick(App.net); 1")


EN = ["", "enable", "configure terminal"]


# ---------------- 184（179）
@t
def tts184_1(h):
    W(2); kick(h)
    a = ap(h, "ap3"); h.ok(not a["joined"] and a["why"] == "noip", "AP3 has no address (wrong VLAN)", a)
    o = h.run("WLC1", ["", "show ap summary"]); h.ok("Number of APs: 2" in o, "WLC sees only 2 APs", o)
    o = h.run("ACC-1F", ["", "enable", "show running-config interface GigabitEthernet1/0/3"]); h.ok("switchport access vlan 20" in o, "port is in VLAN 20", o)
    c = cli(h, "pc3"); h.ok(c["assoc"] and c["ap"] == "ap2" and c["rssi"] < -72, "NOTE3 is on AP-1F-02 with a weak signal", c)
    h.run("ACC-1F", ["configure terminal", "interface GigabitEthernet1/0/3", "switchport access vlan 11", "end"]); kick(h)
    a = ap(h, "ap3"); h.ok(a["joined"] and a["ptag"] == "default-policy-tag", "fix 1: AP3 joins with the default tag", a)
    mac = h.js("wlApMac('ap3')"); dn = h.js("wlApDefName('ap3')")
    h.run("WLC1", ["enable", "ap name %s name AP-1F-03" % dn, "configure terminal", "ap " + mac, "policy-tag PT-HQ", "end"]); kick(h)
    o = h.run("WLC1", ["show ap tag summary"]); h.ok("AP-1F-03" in o and o.count("PT-HQ") >= 3, "fix 2: AP-1F-03 named and tagged", o)
    c = cli(h, "pc3"); h.ok(c["assoc"] and c["ap"] == "ap3" and c["st"] == "Run", "NOTE3 roams to AP-1F-03 and runs", c)
    o = h.run("NOTE3", ["ping 10.179.100.10"]); h.ok("Reply from 10.179.100.10" in o, "NOTE3 reaches SRV1", o)


@t
def tts184_2(h):
    W(2)
    o = h.run("WLC1", ["", "show ap summary"]); h.ok("Number of APs: 0" in o, "no AP is joined", o)
    c = cli(h, "pc1"); h.ok(not c["assoc"] and c["why"] == "notfound", "NOTE1 does not see the SSID", c)
    a = ap(h, "ap1"); h.ok(a["why"] == "timeout", "AP1: CAPWAP times out", a)
    o = h.run("AP-1F-01", ["Cisco", "ping 10.179.10.5", "show capwap client rcb"], ["Cisco"]); h.ok("!!!!!" in o and "OperationState              : DOWN" in o, "AP can ping the WLC but CAPWAP is down", o)
    h.run("CORE", EN + ["ip access-list extended AP-IN", "no deny ip any any", "permit udp any host 10.179.10.5 range 5246 5247", "deny ip any any", "end"])
    o = h.run("WLC1", ["show ap summary"]); h.ok("Number of APs: 2" in o and "AP-1F-01" in o, "fix: both APs join", o)
    kick(h)
    c = cli(h, "pc1"); h.ok(c["assoc"] and c["st"] == "Run", "NOTE1 is back", c)


@t
def tts184_3(h):
    W(2); kick(h); W(1); kick(h)
    a = ap(h, "ap2n"); h.ok(a["joined"] and a["tagSrc"] == "Default" and a["name"].startswith("AP00A2"), "replacement AP joined with default name and tags", a)
    c = cli(h, "pc2"); h.ok(c["assoc"] and c["ap"] == "ap2n" and c["vid"] == 1 and c["st"] == "IP Learn", "NOTE2 lands in VLAN 1 (default-policy-profile)", c)
    o = h.run("NOTE2", ["ipconfig"]); h.ok("169.254." in o, "NOTE2 has an APIPA address", o)
    mac = h.js("wlApMac('ap2n')"); dn = h.js("wlApDefName('ap2n')")
    h.run("WLC1", ["", "enable", "configure terminal", "no ap 00a2.ee41.3204", "ap " + mac, "policy-tag PT-HQ", "end", "ap name %s name AP-1F-02" % dn]); kick(h)
    c = cli(h, "pc2"); h.ok(c["vid"] == 20 and c["st"] == "Run", "fix: NOTE2 in VLAN 20 and runs", c)
    o = h.run("NOTE2", ["ipconfig", "ping 10.179.100.10"]); h.ok("10.179.20." in o and "Reply from 10.179.100.10" in o, "NOTE2 gets an address and reaches SRV1", o)
    o = h.run("WLC1", ["show ap summary"]); h.ok("AP-1F-02" in o, "renamed", o)


# ---------------- 185（181）
@t
def tts185_1(h):
    W(2)
    c = cli(h, "ps1"); h.ok(not c["assoc"] and c["why"] == "notfound" and not any(n["ssid"] == "MINATO-CORP" for n in c["nets"]), "MINATO-CORP is not visible", c)
    o = h.run("WLC1", ["", "show wlan summary", "show wireless profile policy summary"]); h.ok("MINATO-CORP                      UP" in o and "DISABLED" in o, "WLAN UP but policy profile DISABLED", o)
    h.run("WLC1", ["enable", "configure terminal", "wireless profile policy PP-CORP", "no shutdown", "end"]); kick(h)
    c = cli(h, "ps1"); h.ok(c["assoc"] and c["st"] == "Run" and c["vid"] == 40, "fix: SALES1 is back in VLAN 40", c)
    c = cli(h, "pd1"); h.ok(c["assoc"] and c["vid"] == 50, "DEV1 is back in VLAN 50", c)


@t
def tts185_2(h):
    W(2)
    c = cli(h, "ps1"); h.ok(not c["assoc"] and c["why"] == "radius", "SALES1 fails: RADIUS does not answer", c)
    live = json.loads(h.js("JSON.stringify(App.net.dev('ise').sda.ise.live.slice(0,3))")); h.ok(any(x.get("code") == "11036" for x in live), "ISE live log 11036", live)
    c = cli(h, "pc1"); h.ok(c["assoc"] and c["st"] == "Run", "MINATO-STAFF still works", c)
    h.run("WLC1", EN + ["radius server ISE1", "key Minato#Rad185", "end"]); kick(h)
    c = cli(h, "ps1"); h.ok(c["assoc"] and c["st"] == "Run" and c["vid"] == 40, "fix: SALES1 connects", c)
    c = cli(h, "pd1"); h.ok(c["assoc"] and c["vid"] == 50, "DEV1 connects in VLAN 50", c)


@t
def tts185_3(h):
    W(2); kick(h)
    c = cli(h, "pd1"); h.ok(c["assoc"] and c["vid"] == 40 and c.get("aaaVlan") == "DEV", "DEV1 is in VLAN 40 though ISE returned DEV", c)
    o = h.run("DEV1", ["ipconfig"]); h.ok("10.181.40." in o, "DEV1 has a 10.181.40.x address", o)
    o = h.run("WLC1", ["", "show wireless profile policy detailed PP-CORP"]); h.ok("AAA Override                      : DISABLED" in o, "AAA override disabled", o)
    h.run("WLC1", ["enable", "configure terminal", "wireless profile policy PP-CORP", "aaa-override", "end", "wireless client mac-address 8c8d.288d.4312 deauthenticate"]); W(2); kick(h)
    c = cli(h, "pd1"); h.ok(c["assoc"] and c["vid"] == 50 and c["st"] == "Run", "fix: DEV1 in VLAN 50", c)
    o = h.run("DEV1", ["ipconfig"]); h.ok("10.181.50." in o, "DEV1 has 10.181.50.x", o)


# ---------------- 186（182）
@t
def tts186_1(h):
    W(2); kick(h)
    c = cli(h, "pb1"); h.ok(c["assoc"] and c["ap"] == "bap1" and c["node"] is None and c["st"] == "IP Learn", "NOTE-BR1 cannot reach VLAN 120 via AP-BR-01", c)
    c2 = cli(h, "pb2"); h.ok(c2["st"] == "Run", "NOTE-BR2 is fine", c2)
    o = h.run("BR-SW", ["", "show interfaces trunk"]); h.ok("Fa0/1       110\n" in o or "Fa0/1       110\r" in o, "Fa0/1 allows only 110", o)
    h.run("BR-SW", ["enable", "configure terminal", "interface FastEthernet0/1", "switchport trunk allowed vlan add 120", "end"]); kick(h)
    c = cli(h, "pb1"); h.ok(c["st"] == "Run", "fix: NOTE-BR1 runs", c)
    o = h.run("NOTE-BR1", ["ipconfig", "ping 10.182.120.50"]); h.ok("10.182.120." in o and "Reply from 10.182.120.50" in o, "NOTE-BR1 reaches BR-PRN", o)


@t
def tts186_2(h):
    W(2)
    c = cli(h, "pb1"); h.ok(c["assoc"] and c["util"] >= 50, "channel utilization is high", c)
    o = h.run("NOTE-BR1", ["ping 10.182.120.50"]); h.ok("Request timed out" in o and "Lost = 0" not in o, "ping drops", o)
    o = h.run("WLC1", ["", "show ap dot11 5ghz summary", "show ap auto-rf dot11 5ghz"]); h.ok("(36)  " in o and "Load Profile                : Failed" in o, "both on ch36, load failed", o)
    h.run("WLC1", ["enable", "ap name AP-BR-01 dot11 5ghz channel global", "ap name AP-BR-02 dot11 5ghz channel global", "ap name AP-BR-01 dot11 24ghz channel global", "ap name AP-BR-02 dot11 24ghz channel global"])
    c = cli(h, "pb1"); h.ok(c["util"] < 50, "fix: utilization is low", c)
    o = h.run("NOTE-BR1", ["ping 10.182.120.50", "ping 10.182.120.50"]); h.ok(o.rstrip().endswith("Average = " + o.rstrip().split("Average = ")[-1]) and "Lost = 0" in o.split("ping 10.182.120.50")[-1], "ping is clean", o)
    o = h.run("WLC1", ["show ap dot11 5ghz summary"]); h.ok(o.count(")*") >= 2, "channels chosen by RRM", o)


@t
def tts186_3(h):
    W(2)
    c = cli(h, "pb2"); h.ok(not c["assoc"] and not c["nets"], "NOTE-BR2 sees no network in the warehouse", c)
    o = h.run("WLC1", ["", "show ap dot11 5ghz summary", "show ap dot11 24ghz summary"]); h.ok("8/8 (-1 dBm)" in o and "Disabled" in o, "AP-BR-02 at level 8, 2.4 GHz disabled", o)
    h.run("WLC1", ["enable", "ap name AP-BR-02 dot11 5ghz txpower auto", "ap name AP-BR-02 no dot11 24ghz shutdown"]); kick(h)
    c = cli(h, "pb2"); h.ok(c["assoc"] and c["ap"] == "bap2" and c["st"] == "Run", "fix: NOTE-BR2 connects in the warehouse", c)
    o = h.run("NOTE-BR2", ["ping 10.182.120.50"]); h.ok("Reply from 10.182.120.50" in o, "NOTE-BR2 reaches BR-PRN", o)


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
