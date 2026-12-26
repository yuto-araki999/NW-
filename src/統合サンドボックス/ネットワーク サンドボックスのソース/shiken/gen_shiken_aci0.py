"""試験項目一覧_ACI入門.xlsx をつくる（12/26 V37、V38 で 71 REST API と 72-6〜8 を足した）。ACI 入門のお題 66〜72。
   書式は 試験項目一覧_バージョンアップ.xlsx（お題 223＝構築・224＝障害対応のシート）を借りる。期待結果は shiken/ft/t_aci0.py・g_aci0.py で流した出力から"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_バージョンアップ.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v38/試験項目一覧_ACI入門.xlsx'
S = {}
S[66] = ('ACI 入門 ① ファブリックを立ち上げる', [
 ('正常系', '登録待ちの順番', 'APIC1：Fabric › Inventory › Fabric Membership › Nodes Pending Registration', '最初は LEAF101・LEAF102 の 2 台だけ（APIC につながっているリーフ）。2 台を登録すると SPINE201・SPINE202 が現れる'),
 ('正常系', 'スイッチの登録', 'LEAF101＝101 leaf101、LEAF102＝102 leaf102、SPINE201＝201 spine201、SPINE202＝202 spine202 で Register → Registered Nodes', 'Registered Nodes (4)。4 台とも Active、TEP は 10.0.101.64・10.0.102.64・10.0.201.64・10.0.202.64'),
 ('正常系', 'BGP ルートリフレクター', 'System › System Settings › BGP Route Reflector：Autonomous System Number 65060、Route Reflector Nodes 201・202 → Submit', '状態の表で spine201・spine202 が Route Reflector yes'),
 ('正常系', 'Topology', 'Fabric › Inventory › Topology', '上段にスパイン 2 台、中段にリーフ 2 台、下段に APIC。すべてのリーフがすべてのスパインに線でつながる'),
 ('正常系', 'LLDP の相手', 'LEAF101：show lldp neighbors', 'apic1（Eth1/24）、spine201（Eth1/49）、spine202（Eth1/50）の 3 つ'),
 ('正常系', 'IS-IS の隣接', 'LEAF101：show isis adjacency vrf overlay-1', '2 つとも UP（eth1/49.1・eth1/50.1）'),
 ('正常系', 'TEP のアドレス', 'LEAF102：show ip interface brief vrf overlay-1', 'lo0 が 10.0.102.64、eth1/49.1・eth1/50.1 は unnumbered (lo0)'),
 ('正常系', 'フォルト', 'System › Faults', 'フォルトが 0 件'),
 ('正常系', 'サーバーはまだつながらない', 'WEB1：ping -c 2 -W 1 10.60.10.1', '100% packet loss（テナントも EPG もまだない）'),
])
S[67] = ('ACI 入門 ② 論理の部品をつくる（Tenant・VRF・BD・AP・EPG）', [
 ('正常系', 'テナントと VRF', 'Tenants › Add Tenant：Name TENANT01、VRF も作る VRF01 → Submit。Networking › VRFs', 'TENANT01 ができ、VRF01 の Policy Control Enforcement が enforced'),
 ('正常系', 'BD', 'Networking › Bridge Domains', 'BD-WEB・BD-AP・BD-DB の 3 つ。VRF は VRF01、サブネットは 10.60.10.1/24・10.60.20.1/24・10.60.30.1/24'),
 ('正常系', 'Application Profile と EPG', 'Application Profiles › AP-PROFILE01 › Application EPGs', 'EPG-WEB（BD-WEB）・EPG-AP（BD-AP）・EPG-DB（BD-DB）の 3 つ'),
 ('正常系', 'フォルト', 'System › Faults', 'フォルトが 0 件（ポートを付けていないので、展開の失敗もない）'),
 ('正常系', 'まだゲートウェイに届かない', 'WEB1：ping -c 2 -W 1 10.60.10.1', '100% packet loss'),
 ('正常系', 'リーフに EPG がない', 'LEAF101：show vlan extended', 'infra:default（Eth1/24）だけ。EPG-WEB などの行がない（EPG がどのポートにも結びついていない）'),
 ('正常系', 'エンドポイントがない', 'LEAF101：show endpoint／Operations › EP Tracker で 10.60.10.11', 'WEB1 が出てこない（学習していない）'),
])
S[68] = ('ACI 入門 ③ サーバーをつなぐ（アクセスポリシーと EPG のポート）', [
 ('正常系', 'アクセスポリシー', 'Fabric › Access Policies：Pools › VLAN、Physical Domains、Attachable Access Entity Profiles、Policy Groups、Profiles（インターフェースセレクタ）', 'VLAN-POOL01（static、100〜199）→ PHYS-DOM01 → AAEP01 → IPG-SRV（Access）→ LEAF101-SRV（101、1-3）・LEAF102-SRV（102、1-3）'),
 ('正常系', 'EPG のドメインとポート', '各 EPG の Domains と Static Ports', 'どの EPG も PHYS-DOM01。EPG-WEB は 101 eth1/1・102 eth1/1（vlan-110）、EPG-AP は 101 eth1/2（vlan-120）、EPG-DB は 102 eth1/2（vlan-130）、どれも Access (Untagged)・deployed'),
 ('正常系', 'フォルト', 'System › Faults', 'フォルトが 0 件'),
 ('正常系', 'ゲートウェイに届く', 'WEB1：ping -c 2 -W 1 10.60.10.1、AP1：ping -c 2 -W 1 10.60.20.1', 'どちらも 0% packet loss'),
 ('正常系', '同じ EPG のサーバーどうし', 'WEB1：ping -c 2 -W 1 10.60.10.12（WEB2、別のリーフ）', '0% packet loss（同じ EPG の中はコントラクトなしで通る）'),
 ('正常系', 'リーフの VLAN', 'LEAF101：show vlan extended', 'TENANT01:AP-PROFILE01:EPG-WEB（vlan-110、Eth1/1）と TENANT01:AP-PROFILE01:EPG-AP（vlan-120、Eth1/2）の行がある'),
 ('正常系', 'エンドポイント', 'LEAF101：show endpoint', '10.60.10.11（vlan-110、eth1/1）と 10.60.20.11（vlan-120、eth1/2）が L（ローカル）で載る'),
 ('正常系', 'スパインの COOP', 'SPINE201：show coop internal info ip-db', '4 台のサーバー（10.60.10.11・10.60.10.12・10.60.20.11・10.60.30.11）が載り、Tunnel nh がサーバーのいるリーフの TEP（10.0.101.64 か 10.0.102.64）'),
 ('セキュリティ', '別の EPG には届かない', 'WEB1：ping -c 2 -W 1 10.60.20.11、curl -s -m 3 -o /dev/null -w "%{http_code}\\n" http://10.60.20.11/', 'ping は 100% packet loss、curl は 000（コントラクトがないので VRF01 の中でも EPG の間は通らない）'),
 ('故障試験', 'スパインを 1 台止める', 'SPINE201 の電源を切る → WEB1：ping 10.60.10.12、LEAF101：show isis adjacency vrf overlay-1 → 電源を戻す', 'WEB2 に届く。IS-IS の隣接は SPINE202 の 1 つだけ UP'),
 ('故障試験', 'リーフを 1 台止める', 'LEAF102 の電源を切る → WEB1：ping 10.60.10.12、AP1：ping 10.60.20.1、System › Faults → 電源を戻す', 'WEB2 には届かない（サーバーは 1 本の線）。AP1 はゲートウェイに届く。フォルト F0103 major「ノード leaf102（102）がファブリックにいません（電源オフ）」。戻すと WEB2 に届く'),
])
S[69] = ('ACI 入門 ④ コントラクトで EPG の間を開ける（Filter・Subject・Provider と Consumer）', [
 ('正常系', 'フィルターとコントラクト', 'Contracts › Filters、Contracts › Standard', 'HTTP（tcp 80）・MYSQL（tcp 3306）。AP-SVC（Filters は HTTP）・DB-SVC（Filters は MYSQL）。Scope はどちらも VRF'),
 ('正常系', 'Provided と Consumed', '各 EPG の Contracts', 'EPG-AP：Provided AP-SVC・Consumed DB-SVC。EPG-WEB：Consumed AP-SVC。EPG-DB：Provided DB-SVC'),
 ('正常系', 'WEB → AP の HTTP', 'WEB1：curl -s -m 3 http://10.60.20.11/', 'AP1（ACI 入門のサーバー）が返る（-w "%{http_code}" なら 200）'),
 ('正常系', 'AP → DB の MySQL', 'AP1：timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?', 'rc=0'),
 ('正常系', 'リーフのルール', 'LEAF101：show zoning-rule', 'Name が AP-SVC の permit の行がある（いちばん上の 2 行は implicit の deny）'),
 ('セキュリティ', 'WEB → DB は止まる', 'WEB1：timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?', 'rc=124（時間切れ）'),
 ('セキュリティ', '逆向きは始められない', 'DB1：curl -s -m 3 -o /dev/null -w "%{http_code}\\n" http://10.60.20.11/', '000（DB は AP-SVC の Consumer ではない）'),
 ('セキュリティ', 'ping は通らない', 'WEB1：ping -c 2 -W 1 10.60.20.11', '100% packet loss（icmp を開けていない）'),
 ('故障試験', 'Consumed を外す', 'EPG-WEB の Consumed から AP-SVC を消す → WEB1 から curl http://10.60.20.11、LEAF101：show zoning-rule → 元に戻す', 'curl は 000。zoning-rule から AP-SVC の行が消える。戻すと 200'),
])
S[70] = ('ACI 入門 ⑤ BD と EPG のちがいを確かめる（1 つの BD に 2 つの EPG・Intra EPG Isolation）', [
 ('正常系', 'EPG-MNT', 'EPG-MNT（BD-WEB、PHYS-DOM01、101 eth1/3 vlan-150 Access (Untagged)）を作る → MNT1：ping -c 2 -W 1 10.60.10.1', '0% packet loss（同じ BD のゲートウェイ）'),
 ('セキュリティ', '同じサブネットでも別の EPG', 'MNT1：ping -c 2 -W 1 10.60.10.11', '100% packet loss（同じサブネット・同じ BD でも、EPG がちがえば止まる）'),
 ('正常系', 'MNT-SVC', 'フィルター SSH（tcp 22）、コントラクト MNT-SVC（Filters は SSH と icmp）、EPG-WEB が Provided・EPG-MNT が Consumed → MNT1：ping 10.60.10.11、timeout 3 bash -c "</dev/tcp/10.60.10.12/22"; echo rc=$?', 'ping は 0% packet loss、SSH は rc=0'),
 ('セキュリティ', 'WEB から MNT へは開けていない', 'WEB1：timeout 3 bash -c "</dev/tcp/10.60.10.50/22"; echo rc=$?', 'rc=124'),
 ('正常系', '同じ EPG の中', '（Isolation の前に）WEB1：ping -c 2 -W 1 10.60.10.12', '0% packet loss'),
 ('セキュリティ', 'Intra EPG Isolation', 'EPG-WEB の Intra EPG Isolation を Enforced → WEB1：ping -c 2 -W 1 10.60.10.12', '100% packet loss（同じ EPG の中が止まる）'),
 ('正常系', 'Isolation のあと', 'MNT1：ping -c 2 -W 1 10.60.10.12、WEB1：curl -s -m 3 http://10.60.20.11/', 'MNT1 から WEB2 に届く。WEB1 から AP1 の HTTP も今までどおり'),
])
S[71] = ('ACI 入門 ⑥ APIC の REST API を Python で使う（ログイン・読む・作る・消す）', [
 ('正常系', 'OOB に届く', 'AUTO1：ping -c 2 -W 1 10.60.99.1、curl -sk -o /dev/null -w "%{http_code}\\n" https://10.60.99.1/', 'ping は 0% packet loss、curl は 200'),
 ('セキュリティ', '証明書を確かめると止まる', 'AUTO1：curl -s -m 5 -o /dev/null -w "%{http_code}\\n" https://10.60.99.1/; echo rc=$?', '000・rc=60（APIC の証明書は自己署名。ラボでは curl -k・Python の verify=False で進める）'),
 ('正常系', 'curl でログイン', 'AUTO1：curl -sk -X POST https://10.60.99.1/api/aaaLogin.json -d \'{"aaaUser":{"attributes":{"name":"admin","pwd":"ApicLab#2026"}}}\' -c cookie.txt -o /dev/null -w "%{http_code}\\n"、grep APIC-cookie cookie.txt', '200。cookie.txt に APIC-cookie の行がある'),
 ('正常系', 'フィルターで 1 つにしぼる', 'AUTO1：curl -sk -b cookie.txt \'https://10.60.99.1/api/class/fvTenant.json?query-target-filter=eq(fvTenant.name,"TENANT01")\' | python3 -m json.tool', 'totalCount が "1"、dn が uni/tn-TENANT01'),
 ('セキュリティ', 'トークンなしは断られる', 'AUTO1：curl -sk https://10.60.99.1/api/class/fvTenant.json', '403。text は Need a valid webtoken cookie (named APIC-Cookie) or a signed request …'),
 ('セキュリティ', 'パスワードがちがう', 'AUTO1：curl -sk -X POST https://10.60.99.1/api/aaaLogin.json（pwd をちがう値にする）', '401。text は User credential is incorrect - FAILED local authentication'),
 ('正常系', 'login_test.py', 'AUTO1：cd /root/aci; python3 login_test.py', "Cookie : ['APIC-cookie']、ユーザー : admin、有効期限 : 600 秒"),
 ('正常系', 'list_epg.py', 'AUTO1：python3 list_epg.py', 'TENANT01 の EPG 4 つ（EPG-AP・EPG-DB・EPG-MNT・EPG-WEB）と BD・コントラクト・ポート（EPG-WEB は 101 eth1/1 vlan-110, 102 eth1/1 vlan-110）、4 件'),
 ('正常系', 'faults.py', 'AUTO1：python3 faults.py; echo rc=$?', 'ノード 5 台（1 apic1 controller commissioned、101・102・201・202 は active）、フォルト 0 件、rc=0'),
 ('正常系', 'EPG-BATCH を作る', 'AUTO1：python3 add_epg.py epg_batch.json', 'HTTP 200 {"totalCount":"0","imdata":[]}、作りました：uni/tn-TENANT01/ap-AP-PROFILE01/epg-EPG-BATCH'),
 ('正常系', '画面とリストに出る', 'AUTO1：python3 list_epg.py、APIC1：Tenants › TENANT01 › EPG-BATCH の Static Ports、System › History', 'EPG-BATCH・BD-AP・DB-SVC・102 eth1/3 vlan-160。Static Ports は deployed。History に「REST API（admin・10.60.99.10）：created …」の行'),
 ('正常系', 'BATCH1 がつながる', 'BATCH1：ping -c 2 -W 1 10.60.20.1、timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?', '0% packet loss、rc=0'),
 ('セキュリティ', '同じ BD でも別の EPG', 'BATCH1：curl -s -m 3 -o /dev/null -w "%{http_code}\\n" http://10.60.20.11/', '000（AP1 は同じ BD-AP だが EPG がちがう）'),
 ('正常系', '消す', 'AUTO1：python3 add_epg.py epg_batch.json --delete → python3 list_epg.py、BATCH1：ping -c 2 -W 1 10.60.20.1', 'HTTP 200・消しました。EPG-BATCH がリストから消えて 4 件。BATCH1 は 100% packet loss'),
 ('正常系', '作り直す・もう一度送る', 'AUTO1：python3 add_epg.py epg_batch.json を 2 回', 'どちらも HTTP 200（2 回目は同じ値なので何も変わらない）。BATCH1 から 10.60.20.1 に届く'),
])
S[72] = ('障害対応 ACI 入門', [
 ('復旧確認', '72-1 WEB2 だけがゲートウェイにも届かない', 'EPG-WEB の 102 eth1/1 の Port Encap を 110 にする（行を消して足し直す）。F0467 invalid-vlan が消え、WEB2 から 10.60.10.1 に届く'),
 ('復旧確認', '72-2 DB1 がゲートウェイにも届かない', 'EPG-DB の Domains に PHYS-DOM01 を足す。F0467 invalid-path が消え、AP1 から DB1 の 3306 に届く（rc=0）'),
 ('復旧確認', '72-3 AP1 からどこにも届かない', 'BD-AP の Subnets に 10.60.20.1/24 を足す。LEAF101 の show ip interface brief vrf TENANT01:VRF01 に 10.60.20.1/24 が出て、AP1 から DB1 の 3306 に届く'),
 ('復旧確認', '72-4 WEB1 から AP1 の Web が見えない', 'AP-SVC を EPG-AP が Provided、EPG-WEB が Consumed に直す。WEB1 から curl http://10.60.20.11 が 200、AP1 から WEB1 の HTTP は 000'),
 ('復旧確認', '72-5 LEAF101 の WEB1 だけがつながらない', 'LEAF101-SRV のポートを 1-3 に戻す。F0467 invalid-path が消え、WEB1 から 10.60.10.1 に届き、MNT1 から WEB1 の SSH が rc=0'),
 ('復旧確認', '72-6 毎朝のスクリプトが 403 で止まる', 'apic.py を毎回ログインする形に戻し、token.txt を消す。list_epg.py と faults.py が rc=0'),
 ('復旧確認', '72-7 読むスクリプトだけが 403 で止まる', 'apic.py の get() を s.get（Session）に戻す。list_epg.py と faults.py が rc=0'),
 ('復旧確認', '72-8 スクリプトは成功と出たのに BATCH1 がつながらない', 'epg_batch.json の encap を vlan-160 に直して add_epg.py をもう一度実行する。faults.py が 0 件・rc=0、BATCH1 から 10.60.20.1 と DB1 の 3306 に届く'),
])
NOS = sorted(S)
wb = openpyxl.load_workbook(SRC)
_os = [n for n in wb.sheetnames if n.startswith('お題 ')]; m_build, m_ts = wb[_os[0]], wb[_os[1]]   # 1 つ目＝構築、2 つ目＝障害対応のひな形
def fill(ws, title, note, rows, ts):
    st = [copy.copy(ws.cell(row=5, column=c)._style) for c in range(1, 10)]
    hgt = ws.row_dimensions[5].height
    for mr in list(ws.merged_cells.ranges):
        if mr.min_row >= 5: ws.unmerge_cells(str(mr))
    for r in range(5, ws.max_row + 1):
        for c in range(1, 10): ws.cell(row=r, column=c).value = None
    ws['A1'] = title; ws['A2'] = note
    for i, x in enumerate(rows):
        r = 5 + i
        vals = [i + 1, x[0], x[1], x[2], None] if ts else [i + 1, x[0], x[1], x[2], x[3]]
        for c in range(1, 10):
            cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[c - 1])
            if c <= 5: cell.value = vals[c - 1]
        ws.row_dimensions[r].height = max(hgt or 0, 16 * (1 + max(len(x[2]) // 27, len(x[-1]) // 30))) if not ts else max(hgt or 0, 16 * (1 + len(x[2]) // 45))
        if ts: ws.merge_cells('D%d:E%d' % (r, r))
    n = 4 + len(rows)
    ws.data_validations.dataValidation = []
    dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
    dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
    new = type(ws.conditional_formatting)()
    for rng in (m_ts if ts else m_build).conditional_formatting:
        for rule in rng.rules: new.add('F5:F%d' % n, rule)
    ws.conditional_formatting = new
    ws.auto_filter.ref = 'A4:I%d' % n
def kc(R, k): return sum(1 for x in R if x[0] == k)
NOTE = '黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ'
for no in NOS:
    T, R = S[no]; ts = (no == 72)
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else:
        parts = ['%s %d' % (k, kc(R, k)) for k in ('正常系', 'セキュリティ', '故障試験') if kc(R, k)]
        note = '構築のお題（%d 件：%s）。' % (len(R), '・'.join(parts)) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for nm in [x for x in wb.sheetnames if x.startswith('お題 ') and int(x.split()[1]) not in NOS]:
    del wb[nm]
# 一覧
L = wb['一覧']
st_d = [copy.copy(L.cell(row=5, column=k)._style) for k in range(1, 15)]
st_t = [copy.copy(L.cell(row=L.max_row, column=k)._style) for k in range(1, 15)]
for r in [r for r in range(1, L.max_row + 1) if L.cell(row=r, column=1).value == '合計']: st_t = [copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None; L.cell(row=r, column=k).hyperlink = None; L.cell(row=r, column=k)._style = copy.copy(L.cell(row=1, column=20)._style)
data = []
for no in NOS:
    T, R = S[no]
    data.append(('お題 %d' % no, T, '障害対応' if no == 72 else '構築', kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験'), kc(R, '復旧確認')))
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st_d[k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
    L.cell(row=r, column=1).hyperlink = "#'%s'!A1" % d[0]
    L.cell(row=r, column=13).value = '=H%d-SUM(I%d:L%d)' % (r, r, r); L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
rt = 5 + len(data); last = rt - 1
for k in range(1, 15): L.cell(row=rt, column=k)._style = copy.copy(st_t[k - 1])
L.cell(row=rt, column=1).value = '合計'
for k in range(4, 14):
    col = openpyxl.utils.get_column_letter(k); L.cell(row=rt, column=k).value = '=SUM(%s5:%s%d)' % (col, col, last)
L.cell(row=rt, column=14).value = '=IF(H{0}=0,0,(H{0}-M{0})/H{0})'.format(rt)
# 表紙
c = wb['表紙']
tot = {k: sum(kc(S[no][1], k) for no in NOS) for k in ('正常系', 'セキュリティ', '故障試験', '復旧確認')}
c['A1'] = '試験項目一覧（ACI 入門）'
c['B3'] = 'ACI 入門（ファブリックの立ち上げ・論理の部品・アクセスポリシー・コントラクト・BD と EPG・REST API・障害対応）'
c['B4'] = '構築 66〜71／障害対応 72'
c['B6'] = '2026/12/26'
c['B7'] = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (sum(tot.values()), tot['正常系'], tot['セキュリティ'], tot['故障試験'], tot['復旧確認'])
c['B16'] = '結果：OK\u3000実施日：2026/12/01\u3000実施者：山田\u3000備考：SPINE201 を止めている間も WEB1 から WEB2 に届いた'
r0 = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート'][0]
sa = [copy.copy(c.cell(row=r0 + 1, column=k)._style) for k in (1, 2)]
for r in range(r0 + 1, c.max_row + 1):
    for k in (1, 2): c.cell(row=r, column=k).value = None
rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）')] + [('お題 %d' % no, S[no][0]) for no in NOS]
for i, (a, b) in enumerate(rows):
    for k, v in ((1, a), (2, b)):
        cell = c.cell(row=r0 + 1 + i, column=k); cell._style = copy.copy(sa[k - 1]); cell.value = v
order = ['表紙', '一覧'] + ['お題 %d' % n for n in NOS]
wb._sheets = [wb[n] for n in order]
wb.active = 0
wb.save(OUT); print(OUT, tot, sum(tot.values()))
