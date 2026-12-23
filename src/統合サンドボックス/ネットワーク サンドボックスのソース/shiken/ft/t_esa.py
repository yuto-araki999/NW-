"""お題 245・246（Cisco Secure Email Gateway ＋ Talos の評価 ＋ AMP）の確認。出力は out/esa/t_esa_NNN.txt
   python3 t_esa.py [245 246-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/esa'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_esa_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(esaAct(App.net,__T.dev('ESA'),%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    h.js("App.net.recompute(),1"); L('ESA ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def TRK(): return json.loads(h.js("JSON.stringify(ESAC(__T.dev('ESA').cfg).trk.slice(0,10))"))
def ESA(t, c): return L(t, h.run('ESA', [''] + c, []))
def pane(): return h.js("(function(){ var d=__T.dev('ESA'); App.sel=d.id; var s=''; ['ov','net','hat','rat','pol','trk','quar','talos'].forEach(function(t){ (App.esatab||(App.esatab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()")
def send(dev, frm, to, subj, body='hello', att=None):
    a = (' -a %s' % att) if att else ''
    return P('%s → %s「%s」' % (dev, to, subj), dev, ['echo "%s" | mail -r %s -s "%s"%s %s' % (body, frm, subj, a, to), 'grep -E "postfix/smtp\\[" /var/log/maillog | tail -1'])
def mbox(user, n=6): return P('MAIL01 の %s のメールボックス' % user, 'MAIL01', ['grep -E "^(From |Subject:|Received: from|（シミュレーター）添付)" /var/spool/mail/%s | tail -%d' % (user, n)])
def cnt(user): o = h.run('MAIL01', ['', 'grep -c "^From " /var/spool/mail/%s' % user], []); m = re.findall(r'^(\d+)\s*$', o, re.M); return int(m[-1]) if m else 0
def setup_esa():
    A('ratAdd', dom='minato.example'); A('routeAdd', dom='minato.example', dest='10.245.10.25'); A('sndAdd', group='RELAYLIST', snd='10.245.10.25')
    return A('polSet', **{'as': True, 'asAct': 'quarantine', 'av': True, 'amp': True, 'ampAct': 'drop'})

if want('245'):
    h.tpl('odai245')
    o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'before')
    h.ok('relay=mail.minato.example[203.0.113.4]:25' in o and 'status=sent' in o and cnt('yamada') == 1, '245 前：外からのメールは MAIL01（203.0.113.4）に直接届いている')
    o = CF('245① HQ-RT 静的 NAT', 'HQ-RT', ['ip nat inside source static 10.245.10.10 203.0.113.3'])
    o2 = P('245② PUB-DNS の MX', 'PUB-DNS', ['Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -Force', 'Add-DnsServerResourceRecordMX -ZoneName minato.example -Name "@" -MailExchange esa.minato.example -Preference 10', 'Resolve-DnsName minato.example -Type MX'])
    h.ok('%' not in o and re.search(r'minato\.example MX\s+\d+\s+Answer\s+esa\.minato\.example\s+10', o2), '245①②：ESA の静的 NAT（203.0.113.3）、MX を esa.minato.example に')
    o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'no-rat')
    h.ok('550 #5.1.0 Address rejected.' in o and 'status=bounced' in o, '245③ 前：ESA の RAT が空（既定は Reject）なので 550 #5.1.0 Address rejected.')
    setup_esa()
    o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'staged')
    h.ok('550 #5.1.0 Address rejected.' in o, '245③：画面で設定しただけ（Commit 前）では、まだ断られる')
    o = ESA('245③ ESA commit', ['commit'])
    h.ok('Changes committed:' in o, '245③：CLI の commit（または画面の Commit Changes）で反映')
    o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'Q3 meeting')
    m = mbox('yamada'); t = TRK()
    h.ok('relay=esa.minato.example[203.0.113.3]:25' in o and 'status=sent (250 ok:  Message' in o and 'Received: from mail.partner' not in m and 'esa.minato.example' in m and t[0]['status'].startswith('配送した') and t[0]['sg'] == 'UNKNOWNLIST' and t[0]['sbrs'] == '3.5',
         '245④：取引先のメールは ESA（UNKNOWNLIST・SBRS 3.5）を通って MAIL01 の yamada に届く')
    o = send('SPAMMER', 'promo@cheap-deals.example', 'yamada@minato.example', 'Big sale')
    h.ok("554 Your access to this mail system has been rejected due to the sending MTA's poor reputation." in o and 'status=bounced' in o and TRK()[0]['status'] == '接続を拒否（HAT）', '245④：SPAMMER（SBRS -7.8）は BLOCKED_LIST → 554 で断られる')
    n0 = cnt('yamada')
    o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'Invoice', att='/home/tanaka/invoice_2026.exe')
    t = TRK()
    h.ok('status=sent' in o and cnt('yamada') == n0 and 'MALICIOUS' in t[0]['ver']['amp'] and t[0]['status'].startswith('捨てた（AMP'), '245④：悪い添付（invoice_2026.exe）は AMP で MALICIOUS → 捨てる（送った側には受け付けた返事）')
    o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'Report', att='/home/tanaka/report_q3.pdf'); m = mbox('yamada', 3)
    h.ok(cnt('yamada') == n0 + 1 and '添付ファイル：report_q3.pdf' in m, '245④：ふつうの添付（report_q3.pdf）は届く')
    n1 = cnt('yamada')
    o = send('STARTUP', 'sales@startup.example', 'yamada@minato.example', '当選のお知らせ', body='今すぐクリック')
    t = TRK(); q = A('quarRel', mid=str(t[0]['mid']))
    h.ok(t[0]['status'] == 'Spam Quarantine に入れた' and t[0]['sbrs'] == 'None' and t[0]['sg'] == 'ALL' and q['ok'] and cnt('yamada') == n1 + 1, '245④：STARTUP（SBRS None → ALL）のスパムは Spam Quarantine。Release で届く')
    P('245⑥ MAIL01 relayhost', 'MAIL01', ["postconf -e 'relayhost = [10.245.10.10]'", 'systemctl reload postfix'])
    o = send('MAIL01', 'yamada@minato.example', 'tanaka@partner.example', 'Re: Q3 meeting')
    o2 = P('PARTNER の tanaka', 'PARTNER', ['grep -E "^(From |Subject:|Received: from)" /var/spool/mail/tanaka | tail -3'])
    t = TRK()
    h.ok('relay=10.245.10.10[10.245.10.10]:25' in o and 'Re: Q3 meeting' in o2 and t[0]['sg'] == 'RELAYLIST' and t[0]['pol'] == 'RELAYED', '245⑥：MAIL01 → ESA（RELAYLIST・$RELAYED）→ 取引先に届く')
    o = ESA('245⑤ ESA mail_logs', ['grep "SG" mail_logs'])
    h.ok('REJECT SG BLOCKED_LIST match sbrs[-10.0:-3.0] SBRS -7.8' in o and 'RELAY SG RELAYLIST match 10.245.10.25 SBRS rfc1918' in o and 'ACCEPT SG UNKNOWNLIST match sbrs[-1.0:10.0] SBRS 3.5' in o and 'ACCEPT SG None match ALL SBRS None' in o,
         '245⑤：mail_logs に ICID の SG と SBRS（BLOCKED_LIST -7.8・RELAYLIST rfc1918・UNKNOWNLIST 3.5・ALL None）')
    CF('245⑦ MAIL01 の NAT を外す', 'HQ-RT', ['no ip nat inside source static 10.245.10.25 203.0.113.4'])
    P('SPAMMER が 203.0.113.4 を狙う', 'SPAMMER', ["postconf -e 'relayhost = [203.0.113.4]'", 'systemctl reload postfix'])
    o = send('SPAMMER', 'promo@cheap-deals.example', 'yamada@minato.example', 'direct')
    h.ok('status=deferred' in o and '203.0.113.4' in o, '245⑦：MAIL01 の公開の NAT を外す → 直接 203.0.113.4 には届かない（ESA を通るしかない）')
    A('sndAdd', group='ALLOWED_LIST', snd='mx.partner.example'); ESA('変更課題 commit', ['commit'])
    n2 = cnt('yamada'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'FREE GIFT campaign'); t = TRK()
    h.ok(t[0]['sg'] == 'ALLOWED_LIST' and t[0]['pol'] == 'TRUSTED' and 'skipped' in t[0]['ver']['as'] and cnt('yamada') == n2 + 1, '245 変更課題：ALLOWED_LIST に mx.partner.example → $TRUSTED でアンチスパムを通さずに届く')
    s = pane()
    h.ok(all(k in s for k in ['RELAYLIST', 'minato.example', '10.245.10.25', 'No Changes Pending', 'Talos', 'Spam Quarantine']), '245：GUI（概要・Network・HAT・RAT・Incoming Mail Policies・Message Tracking・Spam Quarantine・Talos）')
    o = ESA('ESA status・tail', ['status', 'tail mail_logs 8'])
    h.ok('System status: Online' in o and 'Info:' in o, '245：CLI の status・tail mail_logs')
    o = N('HQ-RT 保存', 'HQ-RT', ['copy running-config startup-config', ''])
    h.ok('[OK]' in o, '245：HQ-RT の保存')
    P('MAIL01 postfix を止める', 'MAIL01', ['systemctl stop postfix'])
    n3 = cnt('yamada'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 'while down')
    st = ESA('ESA status（MAIL01 停止中）', ['status']); t = TRK()
    h.ok('status=sent (250 ok:  Message' in o and re.search(r'Messages in delivery queue\s+1', st) and cnt('yamada') == n3, '245 故障試験：MAIL01 の postfix を止める → ESA は受け取り、配送待ちに 1 通（yamada には届かない）')
    P('MAIL01 postfix を戻す', 'MAIL01', ['systemctl start postfix'])
    o = ESA('ESA deliverynow', ['deliverynow'])
    h.ok(cnt('yamada') == n3 + 1, '245 故障試験：戻して deliverynow → yamada に届く')
    save('245')
if want('246-1'):
    h.tpl('ts246_1'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 't1')
    p = pane(); g = ESA('grep RAT', ['grep "Rejected by RAT" mail_logs'])
    h.ok('550 #5.1.0 Address rejected.' in o and 'Uncommitted Changes' in p and 'Rejected by RAT' in g, '246-1 前：RAT に足したが Commit していない → 550 #5.1.0 Address rejected.（画面に Uncommitted Changes）')
    A('commit'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 't1b')
    h.ok('status=sent (250 ok:  Message' in o and cnt('yamada') >= 1, '246-1 後：Commit Changes → 届く')
    save('246-1')
if want('246-2'):
    h.tpl('ts246_2'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 't2'); t = TRK()
    h.ok('status=sent' in o and t[0]['status'].startswith('配送待ち') and cnt('yamada') == 0, '246-2 前：SMTP Routes が 10.245.10.52（タイプミス）→ 配送待ち（送った側にはエラーが返らない）')
    A('routeAdd', dom='minato.example', dest='10.245.10.25'); A('commit'); o = ESA('deliverynow', ['deliverynow'])
    h.ok('届いたもの 1' in o and cnt('yamada') == 1, '246-2 後：10.245.10.25 に直して Commit → deliverynow で届く')
    save('246-2')
if want('246-3'):
    h.tpl('ts246_3'); o = send('MAIL01', 'yamada@minato.example', 'tanaka@partner.example', 't3'); g = ESA('grep SG', ['grep "SG" mail_logs'])
    h.ok('550 #5.1.0 Address rejected.' in o and 'ACCEPT SG None match ALL SBRS rfc1918' in g, '246-3 前：RELAYLIST が空 → MAIL01 は ALL（$ACCEPTED）→ RAT で partner.example が断られる')
    A('sndAdd', group='RELAYLIST', snd='10.245.10.25'); A('commit'); o = send('MAIL01', 'yamada@minato.example', 'tanaka@partner.example', 't3b')
    h.ok('status=sent (250 ok:  Message' in o, '246-3 後：RELAYLIST に MAIL01 → 中継される')
    save('246-3')
if want('246-4'):
    h.tpl('ts246_4'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 't4'); g = ESA('grep SG', ['grep "SG" mail_logs'])
    h.ok("554 Your access" in o and 'REJECT SG BLOCKED_LIST match 198.51.100.0/24 SBRS 3.5' in g, '246-4 前：BLOCKED_LIST に 198.51.100.0/24 → SBRS 3.5 の取引先も断られる')
    A('sndDel', group='BLOCKED_LIST', snd='198.51.100.0/24'); A('commit'); o = send('PARTNER', 'tanaka@partner.example', 'yamada@minato.example', 't4b')
    h.ok('status=sent (250 ok:  Message' in o, '246-4 後：広い範囲を外す（評価の悪い送信元は sbrs[-10.0:-3.0] で止まる）→ 届く')
    save('246-4')
if want('246-5'):
    h.tpl('ts246_5'); o = send('SPAMMER', 'promo@cheap-deals.example', 'yamada@minato.example', 'Big sale 5'); t = TRK()
    o2 = P('PUB-DNS MX', 'PUB-DNS', ['Resolve-DnsName minato.example -Type MX'])
    h.ok('relay=mail.minato.example[203.0.113.4]:25' in o and 'status=sent' in o and cnt('yamada') == 1 and not any(x.get('from') == 'promo@cheap-deals.example' for x in t) and 'mail.minato.example' in o2,
         '246-5 前：予備の MX（mail.minato.example・20）と MAIL01 の公開の NAT が残っていて、スパムが ESA を通らずに届く')
    P('PUB-DNS 予備の MX を消す', 'PUB-DNS', ['Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -RecordData "20 mail.minato.example." -Force'])
    CF('HQ-RT NAT を外す', 'HQ-RT', ['no ip nat inside source static 10.245.10.25 203.0.113.4'])
    o = send('SPAMMER', 'promo@cheap-deals.example', 'yamada@minato.example', 'Big sale 6')
    h.ok('status=deferred' in o and cnt('yamada') == 1, '246-5 後：MAIL01 の公開の NAT を外す → 直接は届かない')
    save('246-5')
h.done()
