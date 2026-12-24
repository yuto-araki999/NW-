"""お題 239・240（Microsoft 365・Entra ID）の確認。出力は out/m365/t_m365_NNN.txt
   python3 t_m365.py [240 241-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/m365'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_m365_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
PW = 'Mk#Pass2026'
STAFF = 'OU=Staff,OU=Tokyo,DC=minato,DC=local'
def P(t, d, c): return L(t, h.run(d, [''] + c, []))                       # PowerShell（Windows）
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))             # Catalyst（HQ-RT。enable secret なし）
def A(act, **o):                                                          # 管理センターの操作（画面のボタンと同じ入口）
    r = json.loads(h.js("JSON.stringify(m365Act(App.net,__T.dev('M365'),%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    L('M365 ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False, indent=1)); return r
def SI(pc, upn, pw=PW):                                                   # PC のブラウザーでサインイン
    r = json.loads(h.js("JSON.stringify(m365SignIn(App.net,__T.dev(%s),%s,%s))" % (json.dumps(pc), json.dumps(upn), json.dumps(pw))))
    L('%s サインイン %s' % (pc, upn), '\n'.join(r['page'])); return r
def T(expr): return json.loads(h.js("JSON.stringify((function(T){ return %s; })(M365C(__T.dev('M365').cfg)))" % expr))
def users(): return T("T.users.map(function(u){ return u.upn+'|'+u.src+'|'+(u.lic?'lic':'-'); })")
def lastlog(): return T("T.log[0]")
def pane(): return h.js("(function(){ var d=__T.dev('M365'); App.sel=d.id; var s=''; ['ov','dom','usr','ca','log'].forEach(function(t){ (App.m3tab||(App.m3tab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()")
def pcpane(pc): return h.js("(function(){ var d=__T.dev(%s); return powerHtml(d).replace(/<[^>]+>/g,' '); })()" % json.dumps(pc))
PUBDNS_FIX = ['Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -Force',
              'Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -MX -MailExchange minato-example.mail.protection.outlook.com -Preference 0',
              'Add-DnsServerResourceRecord -ZoneName minato.example -Name autodiscover -CName -HostNameAlias autodiscover.outlook.com',
              'Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType Txt -RecordData "v=spf1 ip4:198.51.100.2 -all" -Force',
              'Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -Txt -DescriptiveText "v=spf1 include:spf.protection.outlook.com -all"']
ACL_FIX = ['configure terminal', 'ip access-list extended ACL-PC-OUT', 'permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443', 'permit tcp 10.1.20.0 0.0.0.255 40.126.0.0 0.0.63.255 eq 443', 'end']

if want('240'):
    h.tpl('odai240')
    r1 = SI('PC01', 'tanaka@minato.example'); r2 = SI('PC02', 'tanaka@minato.example')
    h.ok(r1['page'][-1] == 'ERR_CONNECTION_TIMED_OUT' and r2.get('code') == 50034 and 'This username may be incorrect' in r2['page'][-1],
         '240 前：PC01 は ACL で止まる（ERR_CONNECTION_TIMED_OUT）、PC02 は届くがユーザーがいない（50034）')
    o = P('240 前 DC01', 'DC01', ['Start-ADSyncSyncCycle -PolicyType Delta'])
    h.ok('SyncCycleEnabled : False' in o and 'Result' not in o.split('Start-ADSyncSyncCycle')[-1], '240 前：スケジューラーが無効の間は同期しない（シミュレーターの注記）')
    # ① ドメイン
    r = A('domAdd', name='minato.example'); txt = T("T.domains[1].txt")
    v0 = A('domVerify', name='minato.example')
    o = P('240① PUB-DNS に TXT', 'PUB-DNS', ['Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -Txt -DescriptiveText "%s"' % txt, 'Get-DnsServerResourceRecord -ZoneName minato.example -RRType Txt'])
    v1 = A('domVerify', name='minato.example')
    h.ok(r['ok'] and re.match(r'^MS=ms\d{8}$', txt) and not v0['ok'] and '見つかりません' in v0['msg'] and txt in o and v1['ok'], '240①：ドメインを追加 → TXT（MS=ms…）がないと確認できない → PUB-DNS に登録して確認済み')
    # ② メールの DNS レコード
    h0 = A('health', name='minato.example')
    o = P('240② PUB-DNS', 'PUB-DNS', PUBDNS_FIX)
    o2 = P('240② PC01 で確かめる', 'PC01', ['Resolve-DnsName minato.example -Type MX', 'Resolve-DnsName autodiscover.minato.example -Type CNAME', 'Resolve-DnsName minato.example -Type TXT'])
    h1 = A('health', name='minato.example')
    h.ok(not h0['ok'] and sum(1 for x in h0['rows'] if not x['ok']) == 3 and h1['ok'] and re.search(r'minato\.example\s+MX\s+3600\s+Answer\s+minato-example\.mail\.protection\.outlook\.com\s+0', o2)
         and 'NameHost' in o2 and 'autodiscover.outlook.com' in o2 and 'include:spf.protection.outlook.com' in o2 and 'ip4:198.51.100.2' not in o2.split('-Type TXT')[-1] and 'Exception' not in o,
         '240②：MX・CNAME・SPF の 3 件がエラー → PUB-DNS を直すと OK。Resolve-DnsName の MX・CNAME・TXT は実機の列（NameExchange・NameHost・Strings）')
    # ③ UPN
    o = P('240③ DC01 UPN', 'DC01', ['Set-ADForest -Identity minato.local -UPNSuffixes @{Add="minato.example"}', 'Get-ADForest | Select-Object Name,UPNSuffixes',
         'Get-ADUser -Filter * -SearchBase "%s" | ForEach-Object { Set-ADUser $_ -UserPrincipalName "$($_.SamAccountName)@minato.example" }' % STAFF,
         'Get-ADUser -Filter * -SearchBase "%s" | Select-Object SamAccountName,UserPrincipalName' % STAFF])
    h.ok('{minato.example}' in o and o.count('@minato.example') >= 4 and 'tanaka@minato.local' not in o.split('Select-Object SamAccountName')[-1], '240③：UPN サフィックスを足して、Staff の 3 人を @minato.example に')
    # ④ 同期
    o = P('240④ DC01 同期', 'DC01', ['Set-ADSyncScheduler -SyncCycleEnabled $true', 'Start-ADSyncSyncCycle -PolicyType Initial', 'Get-ADSyncScheduler'])
    u = users()
    h.ok(re.search(r'Result\s*\n-+\s*\nSuccess', o) and 'SyncCycleEnabled                    : True' in o and 'NextSyncCyclePolicyType             : Delta' in o
         and sorted(u) == sorted(['admin@minato.onmicrosoft.com|cloud|-', 'tanaka@minato.example|ad|-', 'sato@minato.example|ad|-', 'suzuki@minato.example|ad|-']),
         '240④：スケジューラーを有効にして初回の同期 → Result Success、3 人が @minato.example で同期される')
    # ⑤ ライセンス
    x0 = A('lic', upn='tanaka@minato.example')
    for n in ('tanaka', 'sato', 'suzuki'): A('lic', upn=n + '@minato.example', loc='JP')
    h.ok(not x0['ok'] and '利用場所' in x0['msg'] and users().count('tanaka@minato.example|ad|lic') == 1 and T("T.users.filter(function(u){ return u.lic; }).length") == 3, '240⑤：利用場所がないとライセンスは割り当てられない → 日本にして 3 人に割り当て')
    # ⑥ ACL
    o = N('240⑥ HQ-RT', 'HQ-RT', ACL_FIX + ['show access-lists ACL-PC-OUT'])
    o2 = P('240⑥ PC01', 'PC01', ['Test-NetConnection login.microsoftonline.com -Port 443'])
    h.ok('20.190.128.0 0.0.63.255 eq 443' in o and 'TcpTestSucceeded : True' in o2, '240⑥：ACL-PC-OUT に Microsoft 365 のサインイン先を足すと PC01 から TCP 443 がつながる')
    r = SI('PC01', 'tanaka@minato.example'); e = lastlog()
    h.ok(r['ok'] and e['ip'] == '198.51.100.2' and e['st'] == '成功', '240⑥：PC01 からサインインできる（公開アドレスは NAT 後の 198.51.100.2）')
    # ⑦ 条件付きアクセス
    b1 = A('locAdd', name='本社', ranges='10.1.20.0/24', trusted=True); b2 = A('locAdd', name='本社', ranges='198.51.100.1/30', trusted=True)
    A('locAdd', name='本社', ranges='198.51.100.2/32', trusted=True); A('locAdd', name='支店', ranges='203.0.113.2/32', trusted=True)
    c = A('caAdd', name='社外からのサインインをブロック', exc=['admin@minato.onmicrosoft.com'], locExc=['本社', '支店'], grant='block', state='on')
    w1 = A('whatIf', upn='tanaka@minato.example', ip='192.0.2.200'); w2 = A('whatIf', upn='tanaka@minato.example', ip='198.51.100.2'); w3 = A('whatIf', upn='admin@minato.onmicrosoft.com', ip='192.0.2.200')
    h.ok(not b1['ok'] and '公開アドレス' in b1['msg'] and not b2['ok'] and '198.51.100.0/30' in b2['msg'] and c['ok'] and w1['res'][0]['applies'] and not w2['res'][0]['applies'] and 'ネットワーク' in w2['res'][0]['why'][0]
         and not w3['res'][0]['applies'] and 'ユーザー' in w3['res'][0]['why'][0], '240⑦：ネームド ロケーションは公開アドレスの CIDR。What If：社外の IP はブロックがかかり、本社の IP と緊急用の管理者はかからない')
    # ⑧ サインインとログ
    r1 = SI('PC01', 'tanaka@minato.example'); e1 = lastlog(); r2 = SI('PC02', 'sato@minato.example'); e2 = lastlog(); r3 = SI('PC02', 'sato@minato.example', 'wrong')
    e3 = lastlog()
    h.ok(r1['ok'] and e1['loc'] == '本社' and e1['ca'][0]['result'] == '適用されていません' and r2['ok'] and e2['loc'] == '支店' and r3.get('code') == 50126 and e3['code'] == 50126 and 'InvalidUserNameOrPassword' in e3['reason'],
         '240⑧：本社・支店からサインインでき、ログの場所は本社・支店（ポリシーは「適用されていません」）。パスワード違いは 50126')
    o = P('240 DC01 無効にする', 'DC01', ['Disable-ADAccount -Identity suzuki', 'Start-ADSyncSyncCycle -PolicyType Delta'])
    r = SI('PC01', 'suzuki@minato.example')
    o2 = P('240 DC01 戻す', 'DC01', ['Enable-ADAccount -Identity suzuki', 'Start-ADSyncSyncCycle -PolicyType Delta']); r2 = SI('PC01', 'suzuki@minato.example')
    h.ok(r.get('code') == 50057 and 'Your account has been locked' in r['page'][0] and r2['ok'], '240：AD で無効にして同期すると 50057（Your account has been locked…）、有効に戻すとサインインできる')
    s = pane(); p1 = pcpane('PC01')
    h.ok('確認済み' in s and 'minato-example.mail.protection.outlook.com' in s and 'ネームド ロケーション' in s and '社外からのサインインをブロック' in s and '198.51.100.2' in s and 'ブラウザー（Microsoft Edge）' in p1 and 'ブラウザー（Microsoft Edge）' not in pcpane('DC01'),
         '240：管理センターの画面（概要・ドメイン・ユーザー・条件付きアクセス・ログ）が出る。ブラウザーは Windows の PC だけ')
    o = P('240 ping', 'PC01', ['ping -n 2 login.microsoftonline.com'])
    h.ok('Request timed out' in o or '(100% loss)' in o, '240：login.microsoftonline.com は ping に答えない（TCP 443 で確かめる）')
    save('240')

if want('240c'):   # 変更課題：社外は多要素認証に
    h.tpl('ts241_1'); A('locEdit', name='支店', ranges='203.0.113.2/32', trusted=True)
    c = A('caAdd', name='社外からのサインインに多要素認証', exc=['admin@minato.onmicrosoft.com'], locExc=['本社', '支店'], grant='mfa', state='report')
    w1 = A('whatIf', upn='tanaka@minato.example', ip='192.0.2.200')
    A('caState', name='社外からのサインインに多要素認証', state='on'); A('caState', name='社外からのサインインをブロック', state='off')
    w2 = A('whatIf', upn='tanaka@minato.example', ip='192.0.2.200'); r = SI('PC01', 'tanaka@minato.example'); e = lastlog()
    m = {x['name']: x for x in w2['res']}
    h.ok(c['ok'] and 'レポート専用' in c['msg'] and all(x['applies'] for x in w1['res']) and m['社外からのサインインに多要素認証']['state'] == 'on' and m['社外からのサインインに多要素認証']['grant'] == 'mfa' and m['社外からのサインインをブロック']['state'] == 'off'
         and r['ok'] and not r['mfa'] and [x['name'] for x in e['ca']] == ['社外からのサインインに多要素認証'],
         '240 変更課題：MFA のポリシーをレポート専用で作り What If で確かめてからオン、ブロックはオフ。本社からはどちらもかからない（オフのポリシーはログに出ない）')
    save('240c')
if want('240f'):   # 故障試験
    h.tpl('ts241_1'); A('locEdit', name='支店', ranges='203.0.113.2/32', trusted=True)
    t0 = T("T.sync.last")
    N('240f HQ-RT 外を止める', 'HQ-RT', ['configure terminal', 'interface GigabitEthernet0/0', 'shutdown', 'end'])
    o = P('240f DC01 同期', 'DC01', ['Set-ADUser -Identity sato -DisplayName "佐藤 花子（IT）"', 'Start-ADSyncSyncCycle -PolicyType Delta'])
    t1 = T("T.sync.last"); nm = T("T.users.filter(function(u){ return u.upn==='sato@minato.example'; })[0].name")
    N('240f HQ-RT 戻す', 'HQ-RT', ['configure terminal', 'interface GigabitEthernet0/0', 'no shutdown', 'end'])
    P('240f DC01 もう一度', 'DC01', ['Start-ADSyncSyncCycle -PolicyType Delta']); nm2 = T("T.users.filter(function(u){ return u.upn==='sato@minato.example'; })[0].name")
    h.ok('Success' in o and t1 == t0 and nm == '佐藤 花子' and nm2 == '佐藤 花子（IT）', '240 故障：本社のインターネットが止まると、Start-ADSyncSyncCycle は Success でもテナントは変わらない（前回の同期の時刻が進まない）。戻して同期すると反映')
    power(h, 'PUB-DNS', False)
    r = SI('PC02', 'sato@minato.example'); x = A('health', name='minato.example')
    power(h, 'PUB-DNS', True); r2 = SI('PC02', 'sato@minato.example')
    h.ok(not r['ok'] and r['why'] == 'dns' and '答えがありません' in r['page'][-1] and not x['ok'] and 'DNS サーバー' in x['msg'] and r2['ok'], '240 故障：PUB-DNS を止めると、PC02 は名前が引けずサインインできない。テナントの DNS の確認もできない。戻すと元どおり')
    save('240f')

def ts(n): h.tpl('ts241_%d' % n)
if want('241-1'):
    ts(1)
    r = SI('PC02', 'tanaka@minato.example'); e = lastlog(); r0 = SI('PC01', 'tanaka@minato.example')
    h.ok(r.get('code') == 53003 and 'IP address: 203.0.113.2' in r['page'] and e['ca'][0]['result'] == '失敗' and e['loc'] == 'JP' and r0['ok'], '241-1 前：PC02 は 53003（IP address 203.0.113.2）。ネームド ロケーションに入らず、ポリシーが「失敗」。PC01 は使える')
    w = A('whatIf', upn='tanaka@minato.example', ip='203.0.113.2'); x = T("T.named.filter(function(L){ return L.name==='支店'; })[0].ranges")
    A('locEdit', name='支店', ranges='203.0.113.2/32', trusted=True)
    r = SI('PC02', 'tanaka@minato.example'); e = lastlog()
    h.ok(w['res'][0]['applies'] and x == ['203.0.113.6/32'] and r['ok'] and e['loc'] == '支店', '241-1：支店の場所が古い回線の 203.0.113.6/32 のまま → 203.0.113.2/32 に直すとサインインできる')
    save('241-1')
if want('241-2'):
    ts(2)
    r = SI('PC01', 'takahashi@minato.example')
    o = P('241-2 DC01', 'DC01', ['Get-ADUser -Identity takahashi | Select-Object DistinguishedName,UserPrincipalName,Enabled'])
    h.ok(r.get('code') == 50034 and 'CN=Takahashi Ken,CN=Users,DC=minato,DC=local' in o and 'takahashi@minato.example' not in json.dumps(users()), '241-2 前：高橋さんは CN=Users にいて同期の範囲（OU=Staff）の外。テナントにいないので 50034')
    o = P('241-2 直す', 'DC01', ['Move-ADObject -Identity "CN=Takahashi Ken,CN=Users,DC=minato,DC=local" -TargetPath "%s"' % STAFF, 'Start-ADSyncSyncCycle -PolicyType Delta'])
    r = SI('PC01', 'takahashi@minato.example'); A('lic', upn='takahashi@minato.example', loc='JP'); r2 = SI('PC01', 'takahashi@minato.example')
    h.ok('Success' in o and r['ok'] and any('ライセンス' in l for l in r['page']) and r2['ok'] and not any('ライセンスが割り当てられていない' in l for l in r2['page']),
         '241-2：OU=Staff に移して差分の同期 → サインインできる（ライセンスを割り当てて Outlook・Teams も使える）')
    save('241-2')
if want('241-3'):
    ts(3)
    r = SI('PC01', 'suzuki@minato.example'); u = users()
    h.ok(r.get('code') == 50034 and 'suzuki@minato.onmicrosoft.com|ad|lic' in u, '241-3 前：鈴木さんは suzuki@minato.onmicrosoft.com で同期されている（AD の UPN の @minato.local は確認済みのドメインではない）')
    o = P('241-3 直す', 'DC01', ['Get-ADUser -Identity suzuki | Select-Object UserPrincipalName', 'Set-ADUser -Identity suzuki -UserPrincipalName suzuki@minato.example', 'Start-ADSyncSyncCycle -PolicyType Delta'])
    r = SI('PC01', 'suzuki@minato.example')
    h.ok('suzuki@minato.local' in o and r['ok'] and 'suzuki@minato.example|ad|lic' in users(), '241-3：AD の UPN を suzuki@minato.example にして同期すると、クラウドのユーザー名も変わり、ライセンスもそのまま')
    save('241-3')
if want('241-4'):
    ts(4)
    h0 = A('health', name='minato.example'); o = P('241-4 PC02', 'PC02', ['Resolve-DnsName minato.example -Type MX'])
    h.ok(not h0['ok'] and [x['ok'] for x in h0['rows']] == [False, True, True] and 'mail.minato.example' in o, '241-4 前：MX だけがエラー（前のメール サーバー mail.minato.example を向いたまま）')
    o0 = P('241-4 PC01（DC01 経由）直す前', 'PC01', ['Resolve-DnsName minato.example -Type MX'])
    P('241-4 直す', 'PUB-DNS', PUBDNS_FIX[:2]); h1 = A('health', name='minato.example')
    o1 = P('241-4 PC01（DC01 経由）直したあと', 'PC01', ['Resolve-DnsName minato.example -Type MX'])
    o2 = P('241-4 DC01 キャッシュを消す', 'DC01', ['Clear-DnsServerCache -Force']); o3 = P('241-4 PC01 もう一度', 'PC01', ['Clear-DnsClientCache', 'Resolve-DnsName minato.example -Type MX'])
    o4 = P('241-4 PC02', 'PC02', ['Resolve-DnsName minato.example -Type MX'])
    h.ok(h1['ok'] and 'minato-example.mail.protection.outlook.com' in o4 and 'minato-example.mail.protection.outlook.com' in o3.split('Resolve-DnsName')[-1], '241-4：MX を minato-example.mail.protection.outlook.com（優先度 0）にすると OK（PC02・DC01 経由の PC01 でも新しい MX）')
    save('241-4')
if want('241-5'):
    ts(5)
    r = SI('PC01', 'tanaka@minato.example'); r2 = SI('PC02', 'sato@minato.example')
    o = P('241-5 PC01', 'PC01', ['Resolve-DnsName login.microsoftonline.com', 'Test-NetConnection login.microsoftonline.com -Port 443'])
    o2 = N('241-5 HQ-RT', 'HQ-RT', ['show access-lists ACL-PC-OUT'])
    h.ok(r['page'][-1] == 'ERR_CONNECTION_TIMED_OUT' and r2['ok'] and '20.190.151.68' in o and 'TcpTestSucceeded : False' in o and '40.126.0.0 0.0.63.255' in o2 and '20.190.128.0' not in o2,
         '241-5 前：PC01 は名前は引けるが TCP 443 がつながらない。ACL に 20.190.128.0/18 の行がない')
    N('241-5 直す', 'HQ-RT', ['configure terminal', 'ip access-list extended ACL-PC-OUT', 'permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443', 'end'])
    r = SI('PC01', 'tanaka@minato.example')
    h.ok(r['ok'], '241-5：20.190.128.0/18 の TCP 443 を足すと PC01 からサインインできる')
    save('241-5')
h.done()
