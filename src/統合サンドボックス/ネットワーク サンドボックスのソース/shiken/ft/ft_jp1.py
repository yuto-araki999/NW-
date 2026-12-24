"""故障試験：お題 160〜168（完成形は JP1_SNAP）"""
import sys, re, time; sys.path.insert(0, '.')
from ftlib import *
TRACE = "/var/opt/hitachi/HNTRLib2/spool/hntr21.log"
nos = [int(x) for x in sys.argv[1:]] or list(range(161, 170))


def W(s):
    time.sleep(s)


def planow(h, path="/MINATO/NIGHTLY"):
    h.js("(function(){ const A=ajsOf(__T.dev('AJS01')), R=A.reg['%s']; const G=R&&R.gens.filter(function(g){ return g.st==='開始時刻待ち'; })[0]; if(G) G.plan=ajsNow()-1000; return G?1:0; })()" % path)


for no in nos:
    h = H(); open_snap(h, 'tsJp1Base', str(no)); t = T(h, no); R = h.run
    ev = lambda pat: R('JP1IM1', ["jcoevtreport | grep -v ^通番 | grep -E '%s'" % pat])
    if no == 161:
        o = R('JP1IM1', ['/etc/opt/jp1base/jbs_stop']) + R('WEB01', ["jevsend -i 101 -m 'disk usage 90% (manager down)' -e SEVERITY=Warning"]); W(2)
        o += R('WEB01', ['tail -1 ' + TRACE])
        o2 = R('JP1IM1', ['/etc/opt/jp1base/jbs_start', '/etc/opt/jp1cons/jco_start']); W(5)
        o2 += ev('manager down') + R('WEB01', ['tail -1 ' + TRACE])
        t.add('マネージャーの停止と再送', 'JP1IM1 で /etc/opt/jp1base/jbs_stop → WEB01 で jevsend（Warning）→ WEB01 の統合トレースログ（' + TRACE + '）→ JP1IM1 で jbs_start・jco_start → jcoevtreport',
              '止めている間は WEB01 のトレースログに「転送できませんでした（転送先 jp1im1）…あとで再送します」。JP1IM1 を起動すると数秒で再送され、jcoevtreport にそのイベントが出る（トレースログに「再送しました」）',
              '転送できませんでした' in o and 'manager down' in o2.split('jcoevtreport')[1] and '再送しました' in o2, o + o2)
        power(h, 'WEB02', False)
        o = R('WEB01', ["jevsend -i 102 -m 'web01 error while web02 down' -e SEVERITY=Error"]) + R('AP01', ["jevsend -i 103 -m 'ap01 error while web02 down' -e SEVERITY=Error"]); W(2)
        o += ev('while web02 down')
        power(h, 'WEB02', True); W(2)
        o2 = R('WEB02', ['jbsrt_get', "jevsend -i 102 -m 'web02 is back' -e SEVERITY=Error"]); W(2)
        o2 += ev('web02 is back')
        t.add('エージェント 1 台の停止', 'WEB02 の電源を切る → WEB01・AP01 で jevsend（Error）→ jcoevtreport → WEB02 の電源を戻し、jbsrt_get と jevsend',
              'WEB01・AP01 のイベントはそのまま届く（ほかのサーバーに影響しない）。WEB02 は起動後も上位（jp1im1）を覚えていて、イベントが届く',
              'web01 error while web02 down' in o and 'ap01 error while web02 down' in o and '[jp1im1]' in o2 and 'web02 is back' in o2.split('jcoevtreport')[1], o + o2)
    if no == 162:
        o = R('WEB01', ['reboot']); W(2)
        o += R('WEB01', ['jevlogstat', "echo '2026-11-29 11:00:01 ERROR payment api timeout after reboot' >> /opt/minato/logs/app.log"], fresh=True); W(12)
        o += ev('after reboot')
        t.add('WEB01 の再起動', 'WEB01 で reboot → jevlogstat → app.log に ERROR の行を足す → JP1IM1 の jcoevtreport',
              'jevlog_start.conf で APPLOG が自動で始まり、再起動のあとの ERROR が 00000111 Error で届く',
              'APPLOG' in o and '00000111,Error' in o and 'after reboot' in o.split('jcoevtreport')[-1], o)
        o = R('DB01', ['/etc/opt/jp1base/jbs_stop', '/etc/opt/jp1base/jbs_start', 'jevlogstat']); W(1)
        o += R('DB01', ["logger -t minato-db 'ERROR checkpoint failed after restart'"]); W(12)
        o += ev('after restart')
        t.add('JP1/Base の再起動（DB01）', 'DB01 で /etc/opt/jp1base/jbs_stop → jbs_start → jevlogstat → logger -t minato-db \'ERROR …\'',
              'JP1/Base の起動で DBLOG が始まり（jevlogstat）、DB のエラーが 00000121 Error で届く',
              'DBLOG' in o and '00000121,Error' in o and 'after restart' in o.split('jcoevtreport')[-1], o)
        o = R('AP01', ['Restart-Computer -Force']); W(2)
        o += R('AP01', ['Get-Service JP1_Base_Evtrap', "eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed after restart'"], fresh=True); W(3)
        o += ev('after restart')
        t.add('AP01 の再起動', 'AP01 で Restart-Computer -Force → Get-Service JP1_Base_Evtrap → eventcreate /t ERROR /so MinatoApp …',
              'JP1/Base EventlogTrap は自動で Running になり、MinatoApp のエラーが 00000131 で届く', 'Running' in o and '00000131' in o.split('jcoevtreport')[-1], o)
    if no == 163:
        o = R('JP1IM1', ['/etc/opt/jp1cons/jco_stop', '/etc/opt/jp1cons/jco_start', 'jcastatus', 'jcoimdef'])
        o += R('AP01', ["eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed after im restart'"]); W(3)
        o += ev('im restart')
        t.add('JP1/IM3 の再起動', 'JP1IM1 で jco_stop → jco_start → jcastatus・jcoimdef → AP01 で OrderExport の失敗のイベント',
              '再起動しても自動アクションは稼働中（2 件）、重大度変更（-chsev）は ON のまま。OrderExport の失敗は Critical（変更前 Error）',
              '稼働中' in o and ': ON' in o and '00000131,Critical,Error' in o, o)
        o = R('WEB01', ['systemctl stop httpd', "jevsend -i 141 -m 'httpd stopped (web01)' -e SEVERITY=Error"]); W(1)
        o += R('WEB02', ['systemctl stop httpd', "jevsend -i 141 -m 'httpd stopped (web02)' -e SEVERITY=Error"]); W(3)
        o += R('WEB01', ['systemctl is-active httpd']) + R('WEB02', ['systemctl is-active httpd']) + R('JP1IM1', ['jcashowa | grep -A1 RESTART-HTTPD | tail -4', 'jcashowa | grep -c 抑止'])
        o2 = R('WEB02', ['systemctl start httpd', 'systemctl is-active httpd'])
        t.add('Web サーバー 2 台の httpd が続けて止まる', 'WEB01 と WEB02 で続けて systemctl stop httpd と 00000141 → 両方の systemctl is-active httpd → jcashowa',
              'WEB01 は自動で再起動されるが、WEB02 の分は RESTART-HTTPD の抑止（det 300 秒。アクションの定義ごと）に当たって動かない（jcashowa に「抑止」）。2 台目は手で起動する（同時の障害に備えるなら、ホストごとにアクションを分ける）',
              '抑止' in o and 'inactive' in o.split('[root@web02')[-1].split('jcashowa')[0] and '\nactive' in o2, o + o2)
    if no == 164:
        power(h, 'DB01', False); planow(h); W(6)
        o = R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY']) + ev('0000410[47]')
        power(h, 'DB01', True); W(12)
        o2 = R('AJS01', ['ajsrerun -F AJSROOT1 /MINATO/NIGHTLY']); W(8)
        o2 += R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY', 'ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY'])
        t.add('実行先（DB01）の停止', 'DB01 の電源を切った状態で NIGHTLY が動く（2:00 の計画実行）→ ajsshow -R と JP1IM1 の jcoevtreport → DB01 を戻して ajsrerun',
              'DBBKUP は起動失敗（DB01 に接続できない）、LOGARC・EXPORT は動かず、NIGHTLY は異常検出終了。JP1IM1 に 00004104・00004107（Error）。戻して ajsrerun で正常終了、次の 02:00 の予定もそのまま',
              '起動失敗' in o and '00004107,Error' in o and re.search(r'/MINATO/NIGHTLY\s+@A\d+[^\n]*正常終了', o2) and '02:00' in o2, o + o2)
        o = R('JP1IM1', ['/etc/opt/jp1base/jbs_stop']); planow(h); W(8)
        o += R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY'])
        o2 = R('JP1IM1', ['/etc/opt/jp1base/jbs_start', '/etc/opt/jp1cons/jco_start']); W(5)
        o2 += ev('00004102|00004106')
        t.add('JP1/IM3 の停止中の夜間バッチ', 'JP1IM1 の JP1/Base を止めた状態で NIGHTLY が動く → ajsshow -R → JP1IM1 を起動して jcoevtreport',
              'バッチは JP1/IM3 がなくても正常終了する（JP1/AJS3 だけで動く）。止まっている間のジョブのイベントは AJS01 から再送され、起動後に届く',
              re.search(r'/MINATO/NIGHTLY\s+@A\d+[^\n]*正常終了', o) and '00004102' in o2.split('jcoevtreport')[-1], o + o2)
    if no == 165:
        power(h, 'DB01', False); W(14)
        o = R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/SALES | head -2'])
        power(h, 'DB01', True); W(14)
        o2 = R('DB01', ['echo 2026-11-29,1700 > /data/in/sales.csv', 'chown batch:batch /data/in/sales.csv']); W(16)
        o2 += R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/SALES']) + R('DB01', ['ls /data/in'])
        t.add('監視先（DB01）の停止', 'DB01 の電源を切る → AJS01 で ajsshow -R（起動条件の行）→ DB01 を戻して売上ファイルを置く',
              '止まっている間は「起動条件 監視中（…・監視先 db01 に接続できません…）」。戻すと見張りが続き、置いたファイルで SALES が動く（成立の回数が増え、ファイルは /data/done へ）',
              '接続できません' in o and re.search(r'IMPORT[^\n]*正常終了', o2) and 'sales.csv' not in o2.split('ls /data/in')[-1], o + o2)
    if no == 166:
        power(h, 'WEB01', False)
        o = R('AJS01', ['ajsentry -F AJSROOT1 -n /MINATO/REPORT']); W(4)
        o += R('AJS01', ['ajsagtshow -a WEB01', 'ajsagtshow -a WEB02'])
        power(h, 'WEB01', True); W(40)
        o2 = R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/REPORT'])
        t.add('WEB01 の停止', 'WEB01 の電源を切る → ajsentry -n /MINATO/REPORT → ajsagtshow -a WEB01・WEB02 → WEB01 を戻す',
              'WEB01 は CONNECT Uc（接続できない）で飛ばされ、R1〜R3 の 3 つとも WEB02 で実行中（WEB02 の同時実行数 5）。REPORT は正常終了',
              'Uc' in o and 'JOB         3（実行中）' in o and re.search(r'/MINATO/REPORT\s+@A\d+[^\n]*正常終了', o2), o + o2)
    if no == 167:
        o = R('PFM01', ['jpcspm stop -key all']); W(3); o += R('PFM01', ['jpcspm start -key all']); W(17)
        o += R('PFM01', ['jpctool service list -id "*"'])
        t.add('PFM - Manager の再起動', 'PFM01 で jpcspm stop -key all → jpcspm start -key all → 20 秒ほど待って jpctool service list -id "*"',
              'エージェント（UA1web01・UA1db01・TA1ap01）は自分からつながりなおし、すべて Active に戻る',
              all(re.search(x + r'[^\n]*Active', o) for x in ('UA1web01', 'UA1db01', 'TA1ap01')), o)
        power(h, 'DB01', False); W(12)
        o = R('PFM01', ['jpctool service list -id "UA1db01"'])
        power(h, 'DB01', True); W(17)
        o2 = R('PFM01', ['jpctool service list -id "UA1db01"'])
        t.add('エージェントのサーバー（DB01）の停止', 'DB01 の電源を切る → PFM01 で jpctool service list -id "UA1db01" → 戻す',
              '止まっている間は UA1db01 が Active ではなくなる（PFM - Web Console のエージェント階層でも状態が変わる）。戻すとつながりなおして Active',
              not re.search(r'UA1db01[^\n]*\bActive', o) and re.search(r'UA1db01[^\n]*Active', o2), o + o2)
    if no == 168:
        o = R('GW-RT', ['', 'enable', 'configure terminal', 'interface GigabitEthernet0/1', 'shutdown', 'end']); W(36)
        o += ev('GW-RT|SW-FL1') + R('NNMI1', ['nnmtopodump.ovpl -type node -u system -p system | grep -E "GW-RT|SW-FL1"'])
        o2 = R('GW-RT', ['configure terminal', 'interface GigabitEthernet0/1', 'no shutdown', 'end']); W(36)
        o2 += ev('GW-RT|SW-FL1')
        t.add('1F へのリンクの障害', 'GW-RT で interface GigabitEthernet0/1 を shutdown → 35 秒ほど待って JP1IM1 の jcoevtreport と nnmtopodump.ovpl → no shutdown',
              'SW-FL1（1F）に届かなくなり、NNMi のインシデント（SW-FL1 の NodeDown など）が JP1IM1 に Critical で届く（ネットワーク機器のグループなので転送される）。戻すと回復（Information）が届く',
              'Critical' in o and 'SW-FL1' in o and 'Information' in o2.split('jcoevtreport')[-1], o + o2)
    if no == 169:
        o = R('JP1IM1', ['/etc/opt/jp1base/jbs_stop']) + R('WEB01', ["jevsend -i 150 -m 'event while manager is down' -e SEVERITY=Error"]); W(4)
        o += R('JP1IM1', ['/etc/opt/jp1base/jbs_start', '/etc/opt/jp1cons/jco_start']); W(5)
        o += ev('00000150')
        t.add('JP1IM1 の停止中のイベント', 'JP1IM1 で jbs_stop → WEB01 で jevsend -i 150（Error）→ jbs_start・jco_start → jcoevtreport',
              '再開後、WEB01 の JP1/Base が再送して届く（forward-limit の 86400 秒のうちなら）', 'while manager is down' in o.split('jcoevtreport')[-1], o)
        power(h, 'WEB01', False); planow(h); W(14)
        o = R('AJS01', ['ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY', 'ajsagtshow -a WEB01']) + R('WEB02', ['tail -1 /opt/batch/report.log'])
        power(h, 'WEB01', True)
        t.add('WEB01 の停止と夜間バッチ', 'WEB01 の電源を切った状態で NIGHTLY が動く → ajsshow -R・ajsagtshow -a WEB01 → WEB02 の /opt/batch/report.log',
              'WEB01 は CONNECT Uc で飛ばされ、REPORT は WEB02 で動いて NIGHTLY は正常終了（report.log に daily report on web02）',
              re.search(r'/MINATO/NIGHTLY\s+@A\d+[^\n]*正常終了', o) and 'Uc' in o and 'daily report on web02' in o, o)
        W(5)
        o = R('PFM01', ['jpcspm stop -key all']); W(3); o += R('PFM01', ['jpcspm start -key all']); W(17)
        o += R('PFM01', ['jpctool service list -id "UA*"'])
        t.add('PFM01 の停止と再開', 'PFM01 で jpcspm stop -key all → start → jpctool service list -id "UA*"',
              'UA1web01・UA1web02・UA1db01 がつながりなおして Active', all(re.search(x + r'[^\n]*Active', o) for x in ('UA1web01', 'UA1web02', 'UA1db01')), o)
        power(h, 'GW-RT', False); W(36)
        o = ev('GW-RT')
        power(h, 'GW-RT', True); W(36)
        o2 = ev('GW-RT')
        t.add('GW-RT の停止', 'GW-RT の電源を切る → 35 秒ほど待って JP1IM1 の jcoevtreport → 戻す',
              'NNMi が GW-RT の NodeDown を見つけ、JP1IM1 に 00004100 Critical（GW-RT）。戻すと 00004101 Information',
              '00004100,Critical' in o and '00004101,Information' in o2, o + o2)
    t.save()
    for f in h.fails: print('  - ' + f)
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
