"""故障試験：お題 99〜102（Firepower。完成形は障害対応のお題の build を借りる。入っている障害はログの設定だけなので、ここで確かめる動きには影響しない）"""
import sys; sys.path.insert(0, '.')
from ftlib import *
SRC = {99: 'ts103_5', 100: 'ts104_5', 101: 'ts105_4', 102: 'ts106_5'}
nos = [int(x) for x in sys.argv[1:]] or [99, 100, 101, 102]
for no in nos:
    h = H(); open_tpl_build(h, SRC[no], 'ft%d' % no); t = T(h, no); R = h.run
    if no == 99:
        power(h, 'FTD1', False)
        o = R('CL01', ['curl -s -m 5 -k -o /dev/null https://teams.microsoft.com/; echo rc=$?', 'ping -c 1 -W 1 10.99.10.1; echo rc=$?'])
        power(h, 'FTD1', True)
        o2 = R('CL01', ['curl -s -m 5 http://www.youtube.com/ | grep -o "Access Denied" | head -1', 'curl -s -m 5 -k https://teams.microsoft.com/ | head -1']) + R('CL02', ['curl -s -m 5 http://www.youtube.com/ | grep -c "Access Denied"'])
        t.add('FTD の停止と再起動', 'FTD1 の電源を切る → CL01 で curl -k https://teams.microsoft.com/ と ping 10.99.10.1（FTD の内側）→ 電源を戻して CL01・CL02 で YouTube と Teams',
              '止めている間は名前も引けず（curl の rc=6。DNS も FTD を通る）、ゲートウェイにも ping が届かない（FTD 1 台なので全部止まる）。戻すと配備し直さなくても同じポリシーで動き、CL01 の YouTube は Access Denied、Teams は表示、CL02 の YouTube は表示（設定は FTD に保存されている）',
              'rc=6' in o and 'rc=1' in o and 'Access Denied' in o2 and 'INET-WEB' in o2 and '\n0' in o2, o + o2)
    if no == 100:
        power(h, 'PUB-DNS', False)
        o = R('CL01', ['dig +short c2-beacon.example; echo rc=$?', 'dig free-prize.example | grep status', 'dig +short news.example-press.jp; echo rc=$?'])
        power(h, 'PUB-DNS', True)
        o2 = R('CL01', ['dig +short news.example-press.jp'])
        t.add('DNS サーバーの停止', 'PUB-DNS の電源を切る → CL01 で dig c2-beacon.example・free-prize.example・news.example-press.jp → 電源を戻す',
              'c2-beacon.example は 192.0.2.254（シンクホール）、free-prize.example は NXDOMAIN のまま（DNS ポリシーの答えは FTD が返すので、DNS サーバーがなくても出る）。ふつうの名前は connection timed out（rc=9）。戻すと 198.51.100.10',
              '192.0.2.254' in o and 'NXDOMAIN' in o and 'rc=9' in o and '198.51.100.10' in o2, o + o2)
        power(h, 'FTD1', False); power(h, 'FTD1', True)
        o = R('CL01', ['dig +short c2-beacon.example', 'curl -s -m 5 -o /dev/null http://198.51.100.166/; echo rc=$?', 'curl -s -m 5 http://www.minato-partner.co.jp/ | head -1'])
        t.add('FTD の再起動', 'FTD1 の電源を切って戻す → CL01 で dig c2-beacon.example、curl http://198.51.100.166/ と http://www.minato-partner.co.jp/',
              'シンクホール（192.0.2.254）と CnC の IP のブロック（curl が時間切れ rc=28）が続き、取引先のページ（Do-Not-Block）は出る',
              '192.0.2.254' in o and 'rc=28' in o and 'Minato Partner portal' in o, o)
    if no == 101:
        R('CL01', ['cd /tmp'])
        power(h, 'FTD1', False)
        o = R('CL01', ['curl -s -m 5 -O http://dl.example-soft.net/files/setup_tool.exe; echo rc=$?'])
        power(h, 'FTD1', True)
        o2 = R('CL01', ['rm -f setup_tool.exe invoice_viewer.exe', 'curl -s -m 10 -O http://dl.example-soft.net/files/setup_tool.exe; echo rc=$?', 'curl -s -m 10 -O http://cdn-patch.example/files/invoice_viewer.exe; echo rc=$?', 'ls'])
        t.add('FTD の再起動', 'FTD1 の電源を切る → CL01 で curl -O http://dl.example-soft.net/files/setup_tool.exe → 電源を戻して setup_tool.exe と invoice_viewer.exe をもう一度',
              '止めている間は落とせない（rc=6）。戻すとファイルポリシーがそのまま効き、setup_tool.exe は rc=0、invoice_viewer.exe は rc=56 でファイルが残らない',
              'rc=6' in o and 'rc=0' in o2 and 'rc=56' in o2 and 'invoice_viewer.exe' not in o2.rstrip().split('\n')[-1], o + o2)
    if no == 102:
        power(h, 'FTD1', False)
        o = R('ATTACKER', ['curl -s -m 5 -o /dev/null http://203.0.113.80/; echo rc=$?'])
        power(h, 'FTD1', True)
        o2 = R('ATTACKER', ['curl -s -m 5 http://203.0.113.80/ | head -1', 'attack Bash.Function.Remote.Code.Execution 203.0.113.80 80', 'attack HTTP.URI.SQL.Injection 203.0.113.80 80'])
        t.add('FTD の停止と再起動', 'FTD1 の電源を切る → ATTACKER で curl http://203.0.113.80/ → 電源を戻して curl と attack（Bash の RCE・SQL インジェクション）',
              '止めている間は公開サーバーに届かない（rc=28）。戻すと WEB01 のページが出て、攻撃は 2 つとも blocked by IPS（Prevention のまま）',
              'rc=28' in o and 'WEB01 - Minato Shoji' in o2 and o2.count('blocked by IPS') >= 2, o + o2)
    t.save()
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
