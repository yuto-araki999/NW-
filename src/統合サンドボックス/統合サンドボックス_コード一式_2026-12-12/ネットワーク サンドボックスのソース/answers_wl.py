"""お題 179〜183（無線 LAN）の解答例（サンドボックスで実際に通る手順）。形式は answers.py と同じ。
端末（ノート PC）の Wi-Fi の接続と ISE の設定は画面の操作なので、同じことをする JS（J）で書く。W(秒) は待つ（AP の DHCP のやり直し）。"""
from answers import D, C, J


def W(sec, desc=""):
    return {"k": "wait", "s": sec, "desc": desc}


MAC = {"ap1": "00a2.ee7b.48c5", "ap2": "00a2.ee41.3204", "ap3": "00a2.ee99.04ab", "bap1": "00a2.ee66.4765", "bap2": "00a2.eeed.b1a4",
       "pc1": "8c8d.28f1.9755", "pc2": "8c8d.289a.8cd4", "pg1": "8c8d.28fe.d581", "ps1": "8c8d.280f.b605", "pd1": "8c8d.288d.4312",
       "pb1": "8c8d.2844.60a4", "pb2": "8c8d.28bc.f665"}
EN = ["", "enable", "configure terminal"]


def wifi(dev_id, ssid, prof, desc):
    import json
    return J("wifiConnect(App.net,%s,%s,%s),1" % (json.dumps(dev_id), json.dumps(ssid), json.dumps(prof)), desc)


ANS = {}
# ---------------------------------------------------------------- 179
ANS[179] = {"tpl": "odai179", "title": "無線 LAN の基本", "secs": [
    {"t": "① ACC-1F：AP のポートを VLAN 11 に", "do": [
        D("ACC-1F", EN + ["interface range GigabitEthernet1/0/1 - 2", "description AP", "switchport mode access", "switchport access vlan 11", "spanning-tree portfast", "end"])],
     "check": [C("ACC-1F", ["show running-config interface GigabitEthernet1/0/2"], ["switchport access vlan 11", "spanning-tree portfast"])]},
    {"t": "② CORE：AP 用の DHCP に option 43（WLC1 10.179.10.5）", "do": [
        D("CORE", EN + ["ip dhcp pool AP-POOL", "option 43 hex f104.0ab3.0a05", "end"]), W(10, "AP が DHCP をやり直すまで待つ")],
     "check": [C("CORE", ["show ip dhcp binding"], ["10.179.11.11", "10.179.11.12"])]},
    {"t": "③ WLC1：管理インターフェース → AP が登録される。AP の名前を変える", "do": [
        D("WLC1", EN + ["wireless management interface Vlan10", "end"]),
        D("WLC1", ["ap name AP00A2.EE7B.48C5 name AP-1F-01", "ap name AP00A2.EE41.3204 name AP-1F-02"])],
     "check": [C("WLC1", ["show ap summary"], ["Number of APs: 2", "AP-1F-01", "AP-1F-02", "Registered", "C9120AXI-Q", "JP"]),
               C("WLC1", ["show wireless interface summary"], ["Vlan10", "Management", "10.179.10.5"])]},
    {"t": "④ WLC1：WLAN・ポリシープロファイル・ポリシータグ・AP のタグ", "do": [
        D("WLC1", ["configure terminal", "wlan STAFF 1 MINATO-STAFF", "no security wpa akm dot1x", "security wpa akm psk", "security wpa psk set-key ascii 0 Minato#Staff179", "no shutdown", "exit",
                   "wireless profile policy PP-STAFF", "vlan 20", "no shutdown", "exit", "wireless tag policy PT-HQ", "wlan STAFF policy PP-STAFF", "exit",
                   "ap " + MAC["ap1"], "policy-tag PT-HQ", "exit", "ap " + MAC["ap2"], "policy-tag PT-HQ", "end"])],
     "check": [C("WLC1", ["show wlan summary"], ["Number of WLANs: 1", "MINATO-STAFF", "UP", "[WPA2][PSK][AES]"]),
               C("WLC1", ["show ap tag summary"], ["AP-1F-01", "AP-1F-02", "PT-HQ", "Static"]),
               C("WLC1", ["show wireless tag policy detailed PT-HQ"], ["STAFF", "PP-STAFF"])]},
    {"t": "⑤ NOTE1・NOTE2 を MINATO-STAFF につなぐ", "do": [
        wifi("pc1", "MINATO-STAFF", {"key": "Minato#Staff179"}, "NOTE1 の Wi-Fi で MINATO-STAFF を選び、キー Minato#Staff179 で接続"),
        wifi("pc2", "MINATO-STAFF", {"key": "Minato#Staff179"}, "NOTE2 も同じ"), W(3)],
     "check": [C("NOTE1", ["ipconfig", "ping 10.179.100.10"], ["Wireless0 Connection", "10.179.20.", "Reply from 10.179.100.10"]),
               C("NOTE2", ["netsh wlan show interfaces"], ["State                  : connected", "MINATO-STAFF", "WPA2-Personal"]),
               C("WLC1", ["show wireless client summary"], ["Number of Clients: 2", MAC["pc1"], MAC["pc2"], "Run"])]},
]}

# ---------------------------------------------------------------- 180
ANS[180] = {"tpl": "odai180", "title": "社員とゲストの SSID", "secs": [
    {"t": "① CORE：ゲストの VLAN 30・DHCP・ACL、WLC へのトランクに 30", "do": [
        D("CORE", EN + ["vlan 30", "name GUEST", "exit", "ip access-list extended GUEST-IN", "permit udp any any eq bootps", "deny ip any 10.0.0.0 0.255.255.255", "permit ip any any", "exit",
                        "interface Vlan30", "ip address 10.180.30.1 255.255.255.0", "ip access-group GUEST-IN in", "no shutdown", "exit",
                        "ip dhcp excluded-address 10.180.30.1 10.180.30.10", "ip dhcp pool GUEST-POOL", "network 10.180.30.0 255.255.255.0", "default-router 10.180.30.1", "exit",
                        "interface GigabitEthernet1/0/1", "switchport trunk allowed vlan add 30", "end"])],
     "check": [C("CORE", ["show ip interface brief | include Vlan30", "show access-lists GUEST-IN"], ["Vlan30", "10.180.30.1", "permit udp any any eq bootps", "deny ip any 10.0.0.0 0.255.255.255"])]},
    {"t": "② WLC1：VLAN 30 とトランク", "do": [
        D("WLC1", EN + ["vlan 30", "name GUEST", "exit", "interface TenGigabitEthernet0/0/0", "switchport trunk allowed vlan add 30", "end"])],
     "check": [C("WLC1", ["show interfaces trunk"], ["10,20,30"])]},
    {"t": "③ WLC1：ゲストの WLAN（オープン）とポリシープロファイル、PT-HQ に追加", "do": [
        D("WLC1", ["configure terminal", "wlan GUEST 2 MINATO-GUEST", "no security wpa akm dot1x", "no security wpa wpa2 ciphers aes", "no security wpa wpa2", "no security wpa", "no shutdown", "exit",
                   "wireless profile policy PP-GUEST", "vlan 30", "no shutdown", "exit", "wireless tag policy PT-HQ", "wlan GUEST policy PP-GUEST", "end"])],
     "check": [C("WLC1", ["show wlan summary"], ["Number of WLANs: 2", "MINATO-GUEST", "[open]"]),
               C("WLC1", ["show wireless tag policy detailed PT-HQ"], ["GUEST", "PP-GUEST", "PP-STAFF"])]},
    {"t": "④ GUEST1 をつないで確かめる", "do": [wifi("pg1", "MINATO-GUEST", {"open": True}, "GUEST1 の Wi-Fi で MINATO-GUEST（オープン）に接続"), W(3)],
     "check": [C("GUEST1", ["ipconfig", "ping 198.51.100.10"], ["10.180.30.", "Reply from 198.51.100.10"]),
               C("GUEST1", ["ping 10.180.100.10"], ["Lost = 4"]),
               C("NOTE1", ["ping 198.51.100.10", "ping 10.180.100.10"], ["Reply from 198.51.100.10", "Reply from 10.180.100.10"]),
               C("WLC1", ["show wireless client summary"], ["Number of Clients: 2", MAC["pg1"], "WLAN 2"])]},
]}

# ---------------------------------------------------------------- 181
ISE_JS = r"""(function(){ const N=App.net, S=N.dev('ise').sda.ise;
  S.nads.push({name:'WLC1',ip:'10.181.10.5',secret:'Minato#Rad181',ts:false,by:'手動',at:Date.now()});
  S.users.push({name:'sales01',pw:'Minato#Sales1',group:'SALES'},{name:'dev01',pw:'Minato#Dev01',group:'DEV'});
  S.profiles.push({name:'WL-SALES',vlan:'SALES',sgt:null},{name:'WL-DEV',vlan:'DEV',sgt:null});
  S.rules.push({name:'WL-SALES',kind:'user',group:'SALES',prof:'WL-SALES'},{name:'WL-DEV',kind:'user',group:'DEV',prof:'WL-DEV'});
  N.recompute(); return 1; })()"""
ANS[181] = {"tpl": "odai181", "title": "802.1X と ISE", "secs": [
    {"t": "① WLC1：RADIUS（ISE1）と 802.1X の認証リスト", "do": [
        D("WLC1", EN + ["aaa new-model", "radius server ISE1", "address ipv4 10.181.100.20 auth-port 1812 acct-port 1813", "key Minato#Rad181", "exit",
                        "aaa group server radius ISE-GRP", "server name ISE1", "exit", "aaa authentication dot1x WLAN-DOT1X group ISE-GRP", "end"])],
     "check": [C("WLC1", ["show running-config | include aaa|radius"], ["aaa new-model", "aaa group server radius ISE-GRP", "aaa authentication dot1x WLAN-DOT1X group ISE-GRP", "radius server ISE1"])]},
    {"t": "② ISE1：ネットワークデバイス・ユーザー・認可プロファイル・認可ルール", "do": [J(ISE_JS, "ISE1 の画面で WLC1（10.181.10.5・Minato#Rad181）、sales01（SALES）・dev01（DEV）、WL-SALES（VLAN SALES）・WL-DEV（VLAN DEV）、ルール 2 つ")],
     "check": []},
    {"t": "③ WLC1：VLAN 40・50、WLAN CORP（802.1X）と PP-CORP（aaa-override）", "do": [
        D("WLC1", ["configure terminal", "vlan 40", "name SALES", "exit", "vlan 50", "name DEV", "exit",
                   "wlan CORP 3 MINATO-CORP", "security dot1x authentication-list WLAN-DOT1X", "no shutdown", "exit",
                   "wireless profile policy PP-CORP", "vlan 40", "aaa-override", "no shutdown", "exit", "wireless tag policy PT-HQ", "wlan CORP policy PP-CORP", "end"])],
     "check": [C("WLC1", ["show wlan summary"], ["MINATO-CORP", "[WPA2][802.1x][AES]"]),
               C("WLC1", ["show wireless profile policy detailed PP-CORP"], ["VLAN                                : 40", "AAA Override                      : ENABLED"]),
               C("WLC1", ["show vlan brief"], ["SALES", "DEV"])]},
    {"t": "④ SALES1（sales01）と DEV1（dev01）をつなぐ", "do": [
        wifi("ps1", "MINATO-CORP", {"user": "sales01", "pw": "Minato#Sales1"}, "SALES1 の Wi-Fi で MINATO-CORP を選び、sales01／Minato#Sales1"),
        wifi("pd1", "MINATO-CORP", {"user": "dev01", "pw": "Minato#Dev01"}, "DEV1 は dev01／Minato#Dev01"), W(3)],
     "check": [C("SALES1", ["ipconfig", "ping 10.181.100.10"], ["10.181.40.", "Reply from 10.181.100.10"]),
               C("DEV1", ["ipconfig", "netsh wlan show interfaces"], ["10.181.50.", "WPA2-Enterprise"]),
               C("WLC1", ["show wireless client mac-address " + MAC["pd1"] + " detail"], ["Client Username : dev01", "VLAN : DEV", "Policy Manager State: Run", "Authentication Key Management : 802.1x"])]},
    {"t": "⑤ パスワードを間違えるとつながらない", "do": [
        wifi("pd1", "MINATO-CORP", {"user": "dev01", "pw": "wrong-pass"}, "DEV1 でパスワードを間違えて接続し直す"), W(1)],
     "check": [C("DEV1", ["netsh wlan show interfaces"], ["State                  : disconnected"]),
               C("WLC1", ["show wireless client summary"], ["Number of Clients: 2"])]},
    {"t": "⑥ 正しいパスワードに戻す", "do": [wifi("pd1", "MINATO-CORP", {"user": "dev01", "pw": "Minato#Dev01"}, "DEV1 を正しいパスワードで接続し直す"), W(3)],
     "check": [C("DEV1", ["ipconfig"], ["10.181.50."]), C("WLC1", ["show wireless client summary"], ["Number of Clients: 3"])]},
]}

# ---------------------------------------------------------------- 182
ANS[182] = {"tpl": "odai182", "title": "拠点の FlexConnect", "secs": [
    {"t": "① BR-SW：AP のポートをトランク（ネイティブ VLAN 110）→ AP が本社の WLC1 に登録", "do": [
        D("BR-SW", EN + ["interface range FastEthernet0/1 - 2", "description AP", "switchport mode trunk", "switchport trunk native vlan 110", "switchport trunk allowed vlan 110,120", "end"]),
        W(10, "AP が DHCP をやり直すまで待つ")],
     "check": [C("BR-RTR", ["", "show ip dhcp binding"], ["10.182.110.11", "10.182.110.12"]),
               C("WLC1", ["", "show ap summary"], ["Number of APs: 2", "AP-BR-01", "AP-BR-02", "Registered"])]},
    {"t": "② WLC1：Flex プロファイル・サイトタグ・ポリシープロファイル・ポリシータグ", "do": [
        D("WLC1", EN + ["wireless profile flex FP-BRANCH", "native-vlan-id 110", "vlan-name BR-STAFF", "vlan-id 120", "exit", "exit",
                        "wireless tag site ST-BRANCH", "flex-profile FP-BRANCH", "no local-site", "exit",
                        "wireless profile policy PP-BR-STAFF", "no central switching", "no central dhcp", "no central association", "vlan BR-STAFF", "no shutdown", "exit",
                        "wireless tag policy PT-BRANCH", "wlan STAFF policy PP-BR-STAFF", "exit",
                        "ap " + MAC["bap1"], "policy-tag PT-BRANCH", "site-tag ST-BRANCH", "exit", "ap " + MAC["bap2"], "policy-tag PT-BRANCH", "site-tag ST-BRANCH", "end"])],
     "check": [C("WLC1", ["show ap tag summary"], ["ST-BRANCH", "PT-BRANCH"]),
               C("WLC1", ["show ap name AP-BR-01 config general"], ["AP Mode                                         : FlexConnect", "Flex Profile                                    : FP-BRANCH"]),
               C("WLC1", ["show wireless profile flex detailed FP-BRANCH"], ["BR-STAFF", "120", "Native VLAN ID                  : 110"]),
               C("WLC1", ["show ap name AP-BR-02 tag info"], ["PP-BR-STAFF", "ENABLED"])]},
    {"t": "③ 拠点の端末をつなぐ（ローカルスイッチング）", "do": [
        wifi("pb1", "MINATO-STAFF", {"key": "Minato#Staff182"}, "NOTE-BR1 で MINATO-STAFF に接続（キー Minato#Staff182）"),
        wifi("pb2", "MINATO-STAFF", {"key": "Minato#Staff182"}, "NOTE-BR2 も同じ"), W(3)],
     "check": [C("NOTE-BR1", ["ipconfig", "ping 10.182.120.50"], ["10.182.120.1", "Reply from 10.182.120.50"]),
               C("NOTE-BR2", ["tracert 10.182.100.10"], ["10.182.120.1", "10.182.255.1", "10.182.100.10"]),
               C("WLC1", ["show wireless client mac-address " + MAC["pb1"] + " detail"], ["FlexConnect Data Switching : Local", "Flex Profile : FP-BRANCH", "VLAN : BR-STAFF"])]},
]}

# ---------------------------------------------------------------- 183
ANS[183] = {"tpl": "odai183", "title": "電波の設計とローミング", "secs": [
    {"t": "① 今の電波を見る（全部 ch36 で混んでいる）", "do": [],
     "check": [C("WLC1", ["", "show ap dot11 5ghz summary"], ["AP-2F-01", "(36)", "1/8 (20 dBm)"]),
               C("NOTE2", ["ping 10.183.100.10"], ["Request timed out"]),
               C("WLC1", ["show ap auto-rf dot11 5ghz"], ["Load Profile                : Failed", "on  36"])]},
    {"t": "② 5 GHz と 2.4 GHz のチャネルと出力を設計どおりに", "do": [
        D("WLC1", ["enable", "ap name AP-2F-01 dot11 5ghz channel 36", "ap name AP-2F-02 dot11 5ghz channel 44", "ap name AP-2F-03 dot11 5ghz channel 52",
                   "ap name AP-2F-01 dot11 5ghz txpower 2", "ap name AP-2F-02 dot11 5ghz txpower 2", "ap name AP-2F-03 dot11 5ghz txpower 2",
                   "ap name AP-2F-01 dot11 24ghz channel 1", "ap name AP-2F-02 dot11 24ghz channel 6", "ap name AP-2F-03 dot11 24ghz channel 11",
                   "ap name AP-2F-01 dot11 24ghz txpower 3", "ap name AP-2F-02 dot11 24ghz txpower 3", "ap name AP-2F-03 dot11 24ghz txpower 3"])],
     "check": [C("WLC1", ["show ap dot11 5ghz summary"], ["(36)", "(44)", "(52)", "2/8 (17 dBm)"]),
               C("WLC1", ["show ap dot11 24ghz summary"], ["(1)", "(6)", "(11)", "3/8 (11 dBm)"]),
               C("WLC1", ["show ap auto-rf dot11 5ghz"], ["Load Profile                : Passed"])]},
    {"t": "③ 設置場所を書く", "do": [D("WLC1", ["ap name AP-2F-01 location 2F-West", "ap name AP-2F-02 location 2F-Center", "ap name AP-2F-03 location 2F-East"])],
     "check": [C("WLC1", ["show ap summary"], ["2F-West", "2F-Center", "2F-East"])]},
    {"t": "④ 速くなったことを確かめる", "do": [],
     "check": [C("NOTE2", ["ping 10.183.100.10"], ["Lost = 0", "Average = "]), C("NOTE2", ["netsh wlan show interfaces"], ["Channel                : 44"])]},
    {"t": "⑤ NOTE1 を AP-2F-03 の近くへ動かす（ローミング）", "do": [
        J("(function(){ const d=App.net.dev('pc1'); d.x=690; d.y=520; App.net.recompute(); return 1; })()", "キャンバスで NOTE1 を AP-2F-03 の下（右端）までドラッグする")],
     "check": [C("WLC1", ["show wireless client mac-address " + MAC["pc1"] + " detail"], ["AP Name: AP-2F-03", "Move Count                  : 1", "Client IPv4 Address : 10.183.20.11"]),
               C("NOTE1", ["ping 10.183.100.10"], ["Reply from 10.183.100.10"])]},
]}
