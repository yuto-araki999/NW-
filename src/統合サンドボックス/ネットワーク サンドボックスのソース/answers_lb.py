"""お題 186〜190（F5 BIG-IP と Palo Alto）の解答例（サンドボックスで実際に通る手順）。形式は answers.py と同じ。
BIG-IP は tmsh、Palo Alto は CLI の設定モード（set … と commit）で書く。W(秒) はヘルスモニターなどを待つ。"""
from answers import D, C, J


def W(sec, desc=""):
    return {"k": "wait", "s": sec, "desc": desc}


def base187(n):
    return ["create net vlan external interfaces add { 1.1 { untagged } }",
            "create net vlan internal interfaces add { 1.2 { untagged } }",
            "create net self 10.%d.30.5 address 10.%d.30.5/24 vlan external allow-service none" % (n, n),
            "create net self 10.%d.20.5 address 10.%d.20.5/24 vlan internal allow-service default" % (n, n),
            "create net route default network default gw 10.%d.30.1" % n]


MON = 'create ltm monitor http mon_web defaults-from http send "GET /health.html HTTP/1.1\\r\\nHost: %s\\r\\nConnection: close\\r\\n\\r\\n" recv "200 OK"'
ANS = {}
# ---------------------------------------------------------------- 187
ANS[187] = {"tpl": "odai187", "title": "BIG-IP の基本", "secs": [
    {"t": "① VLAN・Self IP・デフォルトルート", "do": [D("BIGIP1", ["tmsh"] + base187(187) + ["quit"])],
     "check": [C("BIGIP1", ["tmsh list net self", "tmsh show net route"], ["address 10.187.30.5/24", "vlan external", "address 10.187.20.5/24", "vlan internal", "default", "10.187.30.1"]),
               C("BIGIP1", ["ping -c 2 10.187.20.11"], ["2 received"])]},
    {"t": "② ヘルスモニター mon_web", "do": [D("BIGIP1", ["tmsh", MON % "www.minato.local", "quit"])],
     "check": [C("BIGIP1", ["tmsh list ltm monitor http mon_web"], ["defaults-from /Common/http", "recv \"200 OK\"", "GET /health.html"])]},
    {"t": "③ プール pool_web（WEB1・WEB2 の 80 番）", "do": [D("BIGIP1", ["tmsh", "create ltm pool pool_web members add { 10.187.20.11:80 10.187.20.12:80 } monitor mon_web", "quit"]), W(4, "モニターが確かめるまで待つ")],
     "check": [C("BIGIP1", ["tmsh show ltm pool pool_web members"], ["Availability   : available", "Current Active Members : 2", "Ltm::Pool Member: 10.187.20.11:80", "Ltm::Pool Member: 10.187.20.12:80", "Monitor Status : up"]),
               C("BIGIP1", ["tail -n 5 /var/log/ltm"], ["01070638:5: Pool /Common/pool_web member /Common/10.187.20.11:80 monitor status up"])]},
    {"t": "④ 仮想サーバー vs_web（10.187.30.100:80、SNAT Auto Map）と保存", "do": [D("BIGIP1", ["tmsh", "create ltm virtual vs_web destination 10.187.30.100:80 ip-protocol tcp profiles add { http } pool pool_web source-address-translation { type automap }", "save sys config", "quit"])],
     "check": [C("BIGIP1", ["tmsh show ltm virtual vs_web", "tmsh list ltm virtual vs_web"], ["Availability   : available", "The virtual server is available", "destination 10.187.30.100:http", "type automap", "pool pool_web"])]},
    {"t": "⑤ CL1 から www に何度かアクセス → WEB1・WEB2 に交互", "do": [],
     "check": [C("CL1", ["ping -c 2 10.187.30.100", "curl http://www.minato.local/", "curl http://www.minato.local/"], ["2 received", "<h1>WEB1</h1>", "<h1>WEB2</h1>"]),
               C("BIGIP1", ["tmsh show sys connection"], ["10.187.10.21:", "10.187.30.100:80", "10.187.20.5:", "10.187.20.11:80"]),
               C("WEB1", ["grep 'GET / HTTP' /var/log/httpd/access_log | tail -n 1"], ["10.187.20.5 - -", "\"GET / HTTP/1.1\" 200"])]},
]}
# ---------------------------------------------------------------- 188
CK1 = "BIGipServerpool_web=185908234.20480.0000"
ANS[188] = {"tpl": "odai188", "title": "HTTPS とパーシステンス", "secs": [
    {"t": "① 証明書と鍵 www（自己署名）", "do": [W(4, "開いた直後はモニターが確かめ直すので待つ"), D("BIGIP1", ["tmsh", "create sys crypto key www key-size 2048 gen-certificate common-name www.minato.local subject-alternative-name \"DNS:www.minato.local\" lifetime 365", "quit"])],
     "check": [C("BIGIP1", ["tmsh list sys crypto cert www"], ["subject \"CN=www.minato.local\""])]},
    {"t": "② Client SSL プロファイル cs_www と HTTP プロファイル http_xff", "do": [D("BIGIP1", ["tmsh",
        "create ltm profile client-ssl cs_www defaults-from clientssl cert-key-chain replace-all-with { www { cert www key www } }",
        "create ltm profile http http_xff defaults-from http insert-xforwarded-for enabled", "quit"])],
     "check": [C("BIGIP1", ["tmsh list ltm profile client-ssl cs_www", "tmsh list ltm profile http http_xff"], ["cert /Common/www", "key /Common/www", "insert-xforwarded-for enabled"])]},
    {"t": "③ vs_web_https（443、SSL オフロード・Cookie パーシステンス）", "do": [D("BIGIP1", ["tmsh",
        "create ltm virtual vs_web_https destination 10.188.30.100:443 ip-protocol tcp profiles add { http_xff cs_www { context clientside } } pool pool_web persist replace-all-with { cookie } source-address-translation { type automap }", "quit"])],
     "check": [C("BIGIP1", ["tmsh show ltm virtual vs_web_https"], ["Availability   : available", "Destination    : 10.188.30.100:443"]),
               C("CL1", ["curl -k -i https://www.minato.local/"], ["HTTP/1.1 200 OK", "Set-Cookie: BIGipServerpool_web=", "<h1>WEB"]),
               C("CL1", ["curl https://www.minato.local/"], ["curl: (60) SSL certificate problem: self-signed certificate"])]},
    {"t": "④ vs_web（80）は HTTPS に転送（_sys_https_redirect）と保存", "do": [D("BIGIP1", ["tmsh", "modify ltm virtual vs_web rules { _sys_https_redirect }", "save sys config", "quit"])],
     "check": [C("CL1", ["curl -I http://www.minato.local/"], ["HTTP/1.1 302 Found", "Location: https://www.minato.local/"]),
               C("CL1", ["curl -k -L http://www.minato.local/"], ["<h1>WEB"])]},
    {"t": "⑤ Cookie で同じサーバーに", "do": [],
     "check": [C("CL1", ["curl -k -b '%s' https://www.minato.local/" % CK1, "curl -k -b '%s' https://www.minato.local/" % CK1, "curl -k -b '%s' https://www.minato.local/" % CK1], ["<h1>WEB1</h1>"]),
               C("CL1", ["curl -k -s -b '%s' https://www.minato.local/ | grep -c WEB2" % CK1], ["\n0"])]},
    {"t": "⑥ WEB1・WEB2：アクセスログに利用者のアドレス（X-Forwarded-For）", "do": [
        D("WEB1", ["sed -i 's/LogFormat \"%h /LogFormat \"%{X-Forwarded-For}i /' /etc/httpd/conf/httpd.conf", "systemctl reload httpd"]),
        D("WEB2", ["sed -i 's/LogFormat \"%h /LogFormat \"%{X-Forwarded-For}i /' /etc/httpd/conf/httpd.conf", "systemctl reload httpd"])],
     "check": [C("CL1", ["curl -k -s -b '%s' https://www.minato.local/" % CK1], ["<h1>WEB1</h1>"]),
               C("WEB1", ["grep 'X-Forwarded-For' /etc/httpd/conf/httpd.conf", "grep 'GET / HTTP' /var/log/httpd/access_log | tail -n 1"], ["LogFormat \"%{X-Forwarded-For}i", "10.188.10.21 - -"])]},
]}
# ---------------------------------------------------------------- 189
P189 = ["configure",
        "set network profiles interface-management-profile allow-ping ping yes",
        "set network interface ethernet ethernet1/1 layer3 ip 203.0.113.2/28",
        "set network interface ethernet ethernet1/2 layer3 ip 10.189.10.1/24",
        "set network interface ethernet ethernet1/2 layer3 interface-management-profile allow-ping",
        "set zone untrust network layer3 ethernet1/1", "set zone trust network layer3 ethernet1/2",
        "set network virtual-router default interface [ ethernet1/1 ethernet1/2 ]",
        "set network virtual-router default routing-table ip static-route default-route destination 0.0.0.0/0 nexthop ip-address 203.0.113.1"]
ANS[189] = {"tpl": "odai189", "title": "Palo Alto の基本", "secs": [
    {"t": "① インターフェース・ゾーン・仮想ルーター・管理プロファイル → コミット", "do": [D("PA1", P189 + ["commit", "exit"])],
     "check": [C("PA1", ["show interface all"], ["ethernet1/1         16    1    untrust          vr:default", "203.0.113.2/28", "ethernet1/2         17    1    trust            vr:default", "10.189.10.1/24"]),
               C("PA1", ["show routing route"], ["0.0.0.0/0", "203.0.113.1", "A S", "10.189.10.0/24"]),
               C("CL1", ["ping -c 2 10.189.10.1"], ["2 received"])]},
    {"t": "② セキュリティポリシー allow-out（trust → untrust）", "do": [D("PA1", ["configure",
        "set rulebase security rules allow-out from trust to untrust source 10.189.10.0/24 destination any application [ web-browsing ssl dns ping ] service application-default action allow", "commit", "exit"])],
     "check": [C("PA1", ["show running security-policy"], ["\"allow-out; index: 1\"", "web-browsing/tcp/any/80", "ssl/tcp/any/443", "action allow"]),
               C("PA1", ["test security-policy-match from trust to untrust source 10.189.10.21 destination 198.51.100.10 protocol 6 destination-port 80 application web-browsing"], ["allow-out; index: 1"])]},
    {"t": "③ 送信元 NAT snat-out → インターネットへ出られる", "do": [D("PA1", ["configure",
        "set rulebase nat rules snat-out from trust to untrust source 10.189.10.0/24 destination any service any source-translation dynamic-ip-and-port interface-address interface ethernet1/1", "commit", "exit"])],
     "check": [C("CL1", ["curl http://198.51.100.10/", "ping -c 2 198.51.100.10"], ["<h1>EXT-WEB (internet)</h1>", "2 received"]),
               C("PA1", ["show session all"], ["web-browsing", "10.189.10.21[", "/trust/6  (203.0.113.2[", "198.51.100.10[80]/untrust"]),
               C("PA1", ["show log traffic"], ["web-browsing", "allow-out", "allow", "198.51.100.10"])]},
    {"t": "④ 許可していない通信（ssh）は拒否", "do": [],
     "check": [C("CL1", ["ssh -o ConnectTimeout=3 root@198.51.100.10"], ["Connection timed out"]),
               C("PA1", ["test security-policy-match from trust to untrust source 10.189.10.21 destination 198.51.100.10 protocol 6 destination-port 22"], ["interzone-default", "deny"])]},
]}
# ---------------------------------------------------------------- 190
ANS[190] = {"tpl": "odai190", "title": "Palo Alto で DMZ を公開", "secs": [
    {"t": "① DMZ のインターフェース ethernet1/3 とゾーン dmz", "do": [D("PA1", ["configure",
        "set network interface ethernet ethernet1/3 layer3 ip 10.190.20.1/24", "set network interface ethernet ethernet1/3 layer3 interface-management-profile allow-ping",
        "set zone dmz network layer3 ethernet1/3", "set network virtual-router default interface ethernet1/3", "commit", "exit"])],
     "check": [C("PA1", ["show interface ethernet1/3"], ["Zone: dmz", "Virtual router default", "10.190.20.1/24"]), C("DMZ-WEB", ["ping -c 2 10.190.20.1"], ["2 received"])]},
    {"t": "② アドレスと宛先 NAT dnat-web（203.0.113.10 → DMZ-WEB）", "do": [D("PA1", ["configure",
        "set address web-public ip-netmask 203.0.113.10/32", "set address web-dmz ip-netmask 10.190.20.10/32",
        "set rulebase nat rules dnat-web from untrust to untrust source any destination web-public service service-http destination-translation translated-address web-dmz", "commit", "exit"])],
     "check": [C("PA1", ["show running nat-policy"], ["\"dnat-web; index: 2\"", "translate-to \"dst: web-dmz\""]),
               C("PA1", ["test nat-policy-match from untrust to untrust source 198.51.100.50 destination 203.0.113.10 protocol 6 destination-port 80"], ["dnat-web"])]},
    {"t": "③ セキュリティポリシー：公開・管理の ssh・DMZ から社内は拒否", "do": [D("PA1", ["configure",
        "set rulebase security rules allow-web-in from untrust to dmz source any destination web-public application web-browsing service application-default action allow",
        "set rulebase security rules allow-admin-ssh from trust to dmz source 10.190.10.0/24 destination web-dmz application ssh service application-default action allow",
        "set rulebase security rules deny-dmz-to-trust from dmz to trust source any destination any application any service any action deny", "commit", "exit"])],
     "check": [C("EXT-CL", ["curl http://203.0.113.10/"], ["<h1>DMZ-WEB www.minato.example</h1>"]),
               C("PA1", ["show session all"], ["198.51.100.50[", "/untrust/6", "203.0.113.10[80]/dmz  (10.190.20.10[80])"]),
               C("PA1", ["show log traffic"], ["allow-web-in", "203.0.113.10"]),
               C("PA1", ["test security-policy-match from trust to dmz source 10.190.10.21 destination 10.190.20.10 protocol 6 destination-port 22 application ssh"], ["allow-admin-ssh"])]},
    {"t": "④ 公開していないもの・DMZ から社内は届かない", "do": [],
     "check": [C("EXT-CL", ["ssh -o ConnectTimeout=3 root@203.0.113.10"], ["Connection timed out"]),
               C("DMZ-WEB", ["ping -c 1 -W 2 10.190.10.21"], ["0 received"]),
               C("PA1", ["show log traffic"], ["deny-dmz-to-trust", "deny"]),
               C("CL1", ["curl http://198.51.100.10/"], ["<h1>EXT-WEB (internet)</h1>"])]},
]}
# ---------------------------------------------------------------- 191
def b191(me, other, a, b, h):
    return ["tmsh", "create net vlan external interfaces add { 1.1 { untagged } }", "create net vlan internal interfaces add { 1.2 { untagged } }", "create net vlan ha interfaces add { 1.3 { untagged } }",
            "create net self 10.191.20.%d address 10.191.20.%d/24 vlan external allow-service none" % (a, a),
            "create net self 10.191.30.%d address 10.191.30.%d/24 vlan internal allow-service default" % (b, b),
            "create net self 10.191.99.%d address 10.191.99.%d/30 vlan ha allow-service default" % (h, h),
            "create net route default network default gw 10.191.20.1",
            "modify cm device %s configsync-ip 10.191.99.%d unicast-address { { ip 10.191.99.%d } }" % (me, h, h), "save sys config", "quit"]


ANS[191] = {"tpl": "odai191", "title": "BIG-IP の冗長化と Palo Alto", "secs": [
    {"t": "① BIGIP1・BIGIP2：VLAN・Self IP・ルート・ConfigSync と Failover のアドレス", "do": [
        D("BIGIP1", b191("bigip1.minato.local", "bigip2", 11, 11, 1)), D("BIGIP2", b191("bigip2.minato.local", "bigip1", 12, 12, 2))],
     "check": [C("BIGIP1", ["ping -c 2 10.191.99.2", "ping -c 2 10.191.30.21"], ["2 received"]), C("BIGIP2", ["tmsh list cm device"], ["configsync-ip 10.191.99.2", "ip 10.191.99.2"])]},
    {"t": "② BIGIP1：信頼・デバイスグループ dg_web・最初の同期", "do": [D("BIGIP1", ["tmsh",
        "modify cm trust-domain Root ca-devices add { 10.191.99.2 } name bigip2.minato.local username admin password admin",
        "create cm device-group dg_web devices add { bigip1.minato.local bigip2.minato.local } type sync-failover network-failover enabled auto-sync disabled",
        "run cm config-sync to-group dg_web", "quit"])],
     "check": [C("BIGIP1", ["tmsh show cm sync-status", "tmsh show cm failover-status"], ["Status  : In Sync", "bigip1.minato.local: active for traffic-group-1", "bigip2.minato.local: standby"]),
               C("BIGIP2", ["tmsh show sys failover"], ["Failover standby"])]},
    {"t": "③ BIGIP1：Floating Self IP・モニター・プール・仮想サーバー → 同期", "do": [D("BIGIP1", ["tmsh",
        "create net self 10.191.30.1 address 10.191.30.1/24 vlan internal allow-service default traffic-group traffic-group-1",
        MON % "www.minato.example", "create ltm pool pool_web members add { 10.191.30.21:80 10.191.30.22:80 } monitor mon_web",
        "create ltm virtual vs_web destination 10.191.20.100:80 ip-protocol tcp profiles add { http } pool pool_web source-address-translation { type automap }",
        "show cm sync-status", "run cm config-sync to-group dg_web", "save sys config", "quit"]), W(4, "モニターを待つ")],
     "check": [C("BIGIP2", ["tmsh list ltm virtual vs_web", "tmsh show cm sync-status"], ["destination 10.191.20.100:http", "Status  : In Sync"]),
               C("BIGIP1", ["tmsh show ltm pool pool_web members"], ["Current Active Members : 2"]),
               C("WEB1", ["ping -c 2 10.191.30.1"], ["2 received"])]},
    {"t": "④ PA1：宛先 NAT dnat-vip とセキュリティポリシー allow-vip-in", "do": [D("PA1", ["configure",
        "set address vip-public ip-netmask 203.0.113.12/32", "set address vip-dmz ip-netmask 10.191.20.100/32",
        "set rulebase nat rules dnat-vip from untrust to untrust source any destination vip-public service service-http destination-translation translated-address vip-dmz",
        "set rulebase security rules allow-vip-in from untrust to dmz source any destination vip-public application web-browsing service application-default action allow", "commit", "exit"])],
     "check": [C("EXT-CL", ["curl http://203.0.113.12/", "curl http://203.0.113.12/"], ["<h1>WEB1</h1>", "<h1>WEB2</h1>"]),
               C("BIGIP1", ["tmsh show sys connection"], ["198.51.100.50:", "10.191.20.100:80", "10.191.30.1:"])]},
    {"t": "⑤ フェイルオーバー：BIGIP1 を Standby に → BIGIP2 が受ける", "do": [D("BIGIP1", ["tmsh run sys failover standby"]), W(2)],
     "check": [C("BIGIP2", ["tmsh show sys failover"], ["Failover active"]),
               C("EXT-CL", ["curl http://203.0.113.12/"], ["<h1>WEB"]),
               C("BIGIP2", ["tmsh show sys connection"], ["198.51.100.50:", "10.191.20.100:80"]),
               C("WEB2", ["ping -c 2 10.191.30.1"], ["2 received"])]},
]}
