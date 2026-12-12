"""故障試験：お題 121〜129（完成形は SV3_SNAP）"""
import sys; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(121, 130))
for no in nos:
    h = H(); open_snap(h, 'tsSv3Base', str(no)); t = T(h, no); R = h.run
    if no == 121:
        power(h, 'FS01', False)
        o = R('WEB01', ['reboot']) + R('WEB01', ['df -hT | grep -c fs01', 'mount -a; echo rc=$?', 'curl -s -m 5 http://localhost/ | grep -o "Test Page" | head -1'], fresh=True)
        power(h, 'FS01', True)
        o2 = R('WEB01', ['mount -a; echo rc=$?', 'df -hT | grep fs01', 'curl -s http://localhost/'])
        t.add('ファイルサーバーの停止', 'FS01 の電源を切ったまま WEB01 を reboot する。起動したら mount -a。FS01 の電源を戻して、もう一度 mount -a',
              'WEB01 は起動する（fstab の _netdev）が NFS はマウントされず、mount -a は Connection timed out（rc=32）。httpd はローカルのテストページを出す。FS01 を戻すと mount -a でマウントされ、社内ページ（MINATO）に戻る',
              'Connection timed out' in o and 'rc=32' in o and 'Test Page' in o and 'fs01:/srv/nfs/web' in o2 and 'MINATO' in o2, o + o2)
        o = R('FS01', ['systemctl stop smb']) + R('PC01', ['net use T: \\\\10.121.10.10\\sales /user:tanaka Tanaka#121'])
        o2 = R('FS01', ['systemctl start smb']) + R('PC01', ['net use T: \\\\10.121.10.10\\sales /user:tanaka Tanaka#121', 'net use T: /delete'])
        t.add('Samba の停止', 'FS01 で systemctl stop smb → PC01 で net use T: \\\\10.121.10.10\\sales → FS01 で systemctl start smb → もう一度 net use',
              '止めている間は System error 53（The network path was not found）。start すると The command completed successfully でつながる',
              'System error 53' in o and 'completed successfully' in o2, o + o2)
    if no == 122:
        power(h, 'DC01', False)
        o = R('APP01', ['sssctl domain-status minato.local | head -1', 'id tanaka@minato.local'])
        o += R('OPS01', ['ssh tanaka@minato.local@app01'], ['Mk#Pass2026']) + R('OPS01', ['whoami', 'exit'])
        t.add('DC の停止（キャッシュでのログイン）', 'DC01 の電源を切る → APP01 で sssctl domain-status minato.local と id tanaka@minato.local → OPS01 から ssh tanaka@minato.local@app01（パスワード）',
              'SSSD は Online status: Offline になるが、前にログインしたことのある tanaka は id が引け、キャッシュした資格情報で ssh ログインできる（cache_credentials = True）',
              'Offline' in o and 'linux-admins@minato.local' in o and 'tanaka@minato.local\n' in o.replace('\r', ''), o)
        o = R('OPS01', ['ssh suzuki@minato.local@app01'], ['Mk#Pass2026', 'Mk#Pass2026', 'Mk#Pass2026']) + R('OPS01', ['whoami'])
        t.add('DC の停止（初めてのユーザー）', 'DC01 を止めたまま、APP01 に一度もログインしていない suzuki で ssh suzuki@minato.local@app01',
              'Permission denied（キャッシュがないユーザーは、DC が戻るまでログインできない）', 'Permission denied' in o, o)
        power(h, 'DC01', True)
        o = R('APP01', ['systemctl restart sssd', 'sssctl domain-status minato.local | head -1', 'id suzuki@minato.local'])
        t.add('DC の復旧', 'DC01 の電源を戻し、APP01 で systemctl restart sssd → sssctl domain-status minato.local と id suzuki@minato.local',
              'Online status: Online に戻り、suzuki も引ける（linux-users@minato.local）', 'Online status: Online' in o and 'linux-users@minato.local' in o, o)
    if no == 123:
        R('APP01', ['systemctl restart minato-app'])
        o = R('APP01', ['kill -9 $(pgrep -f minato)', 'systemctl is-active minato-app', 'systemctl status minato-app | head -3'])
        o2 = R('APP01', ['systemctl start minato-app', 'systemctl is-active minato-app', 'journalctl -u minato-app | tail -3'])
        t.add('アプリのプロセスが落ちる', 'APP01 で kill -9 $(pgrep -f minato)（プロセスを強制終了）→ systemctl is-active minato-app → systemctl start minato-app',
              'failed のまま止まる（ユニットに Restart= がないので自動では戻らない）。start で active に戻り、journalctl -u minato-app に停止と起動の記録が残る',
              '\nfailed' in o and '\nactive' in o2, o + o2)
        o = R('APP01', ['fallocate -l 9.6G /data/fill.img', 'df -h /data | tail -1', 'systemctl start check-disk.service', 'journalctl -t diskcheck | tail -1', 'rm -f /data/fill.img'])
        t.add('ディスクがほぼ満杯', 'APP01 で fallocate -l 9.6G /data/fill.img（98%）→ systemctl start check-disk.service → journalctl -t diskcheck → ファイルを消す',
              'journalctl -t diskcheck に WARNING: /data is 98% used（しきい値 85% を超えると記録）', 'WARNING: /data is 98% used' in o, o)
    if no == 124:
        power(h, 'REPO01', False)
        o = R('APP01', ['dnf clean all >/dev/null', 'dnf check-update; echo rc=$?'])
        power(h, 'REPO01', True)
        o2 = R('APP01', ['dnf check-update >/dev/null; echo rc=$?'])
        t.add('社内リポジトリの停止', 'REPO01 の電源を切る → APP01 で dnf clean all → dnf check-update → REPO01 を戻してもう一度',
              '止めている間は Curl error (28)・Cannot download repomd.xml で rc=1（インターネットには出ないので代わりはない）。戻すと rc=100（更新あり）で読める',
              'Curl error (28)' in o and 'rc=1' in o and 'rc=100' in o2, o + o2)
    if no == 125:
        power(h, 'CA01', False)
        o = R('PC01', ['(Invoke-WebRequest -Uri https://www.minato.local/ -UseBasicParsing -UseDefaultCredentials).StatusCode'])
        o += R('LNX01', ["curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato.local/"])
        power(h, 'CA01', True)
        t.add('CA の停止', 'CA01 の電源を切る → PC01 で Invoke-WebRequest https://www.minato.local/、LNX01 で curl https://www.minato.local/',
              '発行済みの証明書で HTTPS は続く（PC01 は 200、LNX01 は 401 で証明書のエラーなし）。CA が止まって困るのは、新しい発行と更新',
              '\n200' in o and '\n401' in o, o)
        o = R('WEB01', ['Stop-Website -Name intranet']) + R('LNX01', ["curl -s -m 5 -o /dev/null -w '%{http_code}\\n' https://www.minato.local/; echo rc=$?"])
        o2 = R('WEB01', ['Start-Website -Name intranet']) + R('LNX01', ["curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato.local/"])
        t.add('Web サイトの停止', 'WEB01 で Stop-Website -Name intranet → LNX01 で curl → Start-Website -Name intranet → もう一度 curl',
              '止めている間は接続できない（curl の rc=7）。開始すると 401（認証の要求）に戻る', 'rc=7' in o and '\n401' in o2, o + o2)
    if no == 126:
        o0 = R('NODE01', ['Get-ClusterGroup'])
        owner = 'NODE01' if 'FS-CL             NODE01' in o0 else 'NODE02'
        other = 'NODE02' if owner == 'NODE01' else 'NODE01'
        power(h, owner, False)
        o = R(other, ['Get-ClusterNode', 'Get-ClusterGroup']) + R('PC01', ['Get-Content \\\\FS-CL\\Data\\report.txt'])
        power(h, owner, True)
        o += R(other, ['Get-ClusterNode'])
        t.add('所有ノードの電源断', 'FS-CL を持っているノード（%s）の電源を切る → もう一方で Get-ClusterNode・Get-ClusterGroup、PC01 で \\\\FS-CL\\Data\\report.txt を読む → 電源を戻す' % owner,
              '%s が Down、FS-CL が %s で Online になり、PC01 から report.txt（Q3 report）が読める。電源を戻すと 2 台とも Up' % (owner, other),
              ('FS-CL             %s    Online' % other) in o and 'Q3 report' in o and ('%s 1  Up' % 'NODE01' in o[-300:] or 'Up' in o[-200:]), o0 + o)
        power(h, 'STOR01', False)
        o = R(other, ['Get-ClusterGroup']) + R('PC01', ['Test-Path \\\\FS-CL\\Data\\report.txt'])
        power(h, 'STOR01', True)
        o2 = R(other, ['Get-ClusterGroup']) + R('PC01', ['Get-Content \\\\FS-CL\\Data\\report.txt'])
        t.add('共有ディスク（iSCSI）の停止', 'STOR01 の電源を切る → Get-ClusterGroup と PC01 の \\\\FS-CL\\Data → STOR01 を戻す',
              'ディスクがなくなり FS-CL が Failed、PC01 から使えない（ストレージは 1 台なので単一障害点）。戻すと FS-CL が Online に戻り、report.txt が読める',
              'Failed' in o and 'Online' in o2.split('FS-CL')[-2] if o2.count('FS-CL') > 1 else ('Failed' in o and 'Q3 report' in o2), o + o2)
    if no == 127:
        o = R('MAIL01', ['systemctl stop postfix']) + R('APP01', ["echo 'queued' | mail -s 'while down' admin@minato.local", 'sleep 1', 'mailq | tail -1'])
        o2 = R('MAIL01', ['systemctl start postfix']) + R('APP01', ['postqueue -f', 'sleep 1', 'mailq']) + R('MAIL01', ['grep -c "while down" /home/ops1/Maildir/new/*  | grep -c ":1"'])
        t.add('メールサーバーの停止', 'MAIL01 で systemctl stop postfix → APP01 から admin あてに送る → mailq → MAIL01 で start → APP01 で postqueue -f',
              '止めている間、メールは APP01 のキューに残る（-- 1 Kbytes in 1 Request.）。start して postqueue -f で送られ、Mail queue is empty、ops1 の Maildir に届く',
              '1 Request' in o and 'Mail queue is empty' in o2, o + o2)
        power(h, 'PROXY01', False)
        o = R('PC01', ['(Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128 -TimeoutSec 5).StatusCode', '(Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -TimeoutSec 5).StatusCode'])
        power(h, 'PROXY01', True)
        o2 = R('PC01', ['(Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128).StatusCode'])
        t.add('プロキシの停止', 'PROXY01 の電源を切る → PC01 で -Proxy あり・なしの Invoke-WebRequest → 電源を戻す',
              'どちらも Unable to connect to the remote server（直接は GW-RT の TO-INTERNET で止まるので、プロキシが単一障害点）。戻すと 200',
              o.count('Unable to connect') >= 2 and '\n200' in o2, o + o2)
    if no == 128:
        power(h, 'NODE1', False)
        o = R('NODE2', ['pcs status | grep -E "OFFLINE|Online"', 'pcs status resources']) + R('CL01', ['curl -s http://www.minato.local/'])
        power(h, 'NODE1', True)
        o2 = R('NODE2', ['pcs status | grep -E "Online"'])
        t.add('稼働ノードの電源断', 'NODE1（webgroup が動いている）の電源を切る → NODE2 で pcs status、CL01 で curl → NODE1 を戻す',
              'NODE2 で OFFLINE: [ node1.minato.local ]、VIP・WEB が Started node2、CL01 に served by node2。戻すと Online に 2 台',
              'Started node2.minato.local' in o and 'served by node2' in o and 'node1.minato.local node2.minato.local' in o2, o + o2)
        o0 = R('NODE1', ['pcs status resources'])
        run_on = 'node1' if 'Started node1' in o0 else 'node2'
        stand = 'NODE2' if run_on == 'node1' else 'NODE1'
        power(h, stand, False)
        o = R(run_on.upper(), ['pcs status resources']) + R('CL01', ['curl -s http://www.minato.local/'])
        power(h, stand, True)
        t.add('待機ノードの電源断', '待機側のノード（%s）の電源を切る → 動いている側で pcs status resources、CL01 で curl → 電源を戻す' % stand,
              'リソースは %s のまま動き続け、CL01 の curl に served by %s（2Node のクォーラムなので 1 台でも止まらない）' % (run_on, run_on),
              ('Started %s.minato.local' % run_on) in o and ('served by %s' % run_on) in o, o0 + o)
    if no == 129:
        o = R('APP01', ['systemctl stop tomcat']) + R('CL01', ["curl -s -o /dev/null -w '%{http_code}\\n' http://www.minato.local/order/"])
        o2 = R('APP01', ['systemctl start tomcat']) + R('CL01', ['curl -s http://www.minato.local/order/ | grep orders'])
        t.add('AP サーバー（Tomcat）の停止', 'APP01 で systemctl stop tomcat → CL01 で curl http://www.minato.local/order/ → start',
              '止めている間は 503（Apache が中継先に届かない）。start すると orders: の件数が出る', '\n503' in o and 'orders:' in o2, o + o2)
        o = R('DB01', ['systemctl stop postgresql']) + R('APP01', ['curl -s http://localhost:8080/minato-order/health | grep -o "Connection to db01.minato.local:5432 refused" | head -1'])
        o2 = R('DB01', ['systemctl start postgresql']) + R('APP01', ['curl -s http://localhost:8080/minato-order/health'])
        t.add('DB サーバーの停止', 'DB01 で systemctl stop postgresql → APP01 で curl http://localhost:8080/minato-order/health → start',
              '止めている間は 500 で PSQLException（Connection to db01.minato.local:5432 refused）。start すると OK db=appdb user=app に戻る',
              '5432 refused' in o and 'OK db=appdb' in o2, o + o2)
        o = R('APP01', ['reboot']) + R('APP01', ['systemctl is-active tomcat', 'curl -s http://localhost:8080/minato-order/health'], fresh=True)
        t.add('AP サーバーの再起動', 'APP01 を reboot → systemctl is-active tomcat と health',
              'tomcat は自動で起動し（enable）、OK db=appdb user=app', '\nactive' in o and 'OK db=appdb' in o, o)
    t.save()
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
