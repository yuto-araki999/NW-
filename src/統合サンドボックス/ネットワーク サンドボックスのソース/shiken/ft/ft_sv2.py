"""故障試験：お題 98・125〜130（完成形は SV2_SNAP）"""
import sys, re; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(107, 114))
EN = ['', 'enable', 'configure terminal']
for no in nos:
    h = H(); open_snap(h, 'tsSv2Base', str(no)); t = T(h, no); R = h.run
    if no == 107:
        R('UBU01', ['reboot'])
        o = R('UBU01', ['ip -4 addr show | grep 10.107', 'systemctl is-active apache2', 'ufw status | head -3'], fresh=True) + R('CL01', ['curl -s http://10.107.10.21/ | head -2'])
        t.add('サーバーの再起動', 'UBU01 で reboot → 起動したら ip -4 addr・systemctl is-active apache2・ufw status → CL01 で curl http://10.107.10.21/',
              '再起動のあとも 10.107.10.21/24 が付き（netplan）、apache2 は active（enable 済み）、ufw は Status: active のまま。CL01 に Corp Portal',
              '10.107.10.21/24' in o and '\nactive' in o and 'Status: active' in o and 'Corp Portal' in o, o)
        o = R('UBU01', ['systemctl stop apache2']) + R('CL01', ['curl -s -m 3 http://10.107.10.21/; echo rc=$?']) + R('OPS01', ['ssh opsuser@10.107.10.21 hostname'])
        o2 = R('UBU01', ['systemctl start apache2']) + R('CL01', ['curl -s http://10.107.10.21/ | head -2'])
        t.add('Web サービスの停止', 'UBU01 で systemctl stop apache2 → CL01 で curl、OPS01 から ssh opsuser@10.107.10.21 hostname → systemctl start apache2',
              '止めている間 curl は接続できない（rc=7）が、SSH は使える（OS は生きていてサービスだけ落ちた状態）。start で Corp Portal に戻る',
              'rc=7' in o and 'ubu01' in o.lower() and 'Corp Portal' in o2, o + o2)
    if no == 108:
        o = R('CORE-SW', EN + ['interface range GigabitEthernet1/0/1 - 2', 'shutdown', 'end']) + R('ADM01', ['ping -c 2 -W 1 10.108.20.11; echo rc=$?'])
        o2 = R('CORE-SW', ['configure terminal', 'interface range GigabitEthernet1/0/1 - 2', 'no shutdown', 'end']) + R('ADM01', ['ping -c 2 -W 1 10.108.20.11; echo rc=$?'])
        t.add('アップリンク 2 本とも停止', 'CORE-SW で interface range GigabitEthernet1/0/1 - 2 → shutdown → ADM01 から ping 10.108.20.11 → no shutdown → もう一度 ping',
              '2 本とも止めると web01 に届かない（rc=1。VLAN 20 のポートがなくなる）。no shutdown で ping が通る（rc=0）。冗長化は 1 本の障害までで、2 本同時は守れない',
              'rc=1' in o and 'rc=0' in o2, o + o2)
    if no == 109:
        o = R('CORE-SW', EN + ['interface GigabitEthernet1/0/1', 'shutdown', 'end']) + R('ADM01', ['ping -c 2 -W 1 10.109.20.11; echo rc=$?', 'ping -c 1 -W 1 10.109.10.20; echo rc=$?'])
        o2 = R('CORE-SW', ['configure terminal', 'interface GigabitEthernet1/0/1', 'no shutdown', 'end']) + R('ADM01', ['ping -c 2 -W 1 10.109.20.11; echo rc=$?'])
        t.add('ホストの上りの停止', 'CORE-SW で interface GigabitEthernet1/0/1 → shutdown → ADM01 から ping 10.109.20.11（web01）と 10.109.10.20（PVE01）→ no shutdown → もう一度 ping',
              'VM にも PVE01 の管理画面にも届かない（どちらも rc=1。vmbr0 の bridge-ports は eno1 だけなので、この 1 本が単一障害点）。no shutdown で戻る（rc=0）',
              o.count('rc=1') >= 2 and 'rc=0' in o2, o + o2)
    if no == 110:
        o = R('DK01', ['docker stop blog-db-1']) + R('CL01', ['curl -s http://10.110.10.10/ | head -5'])
        o2 = R('DK01', ['docker start blog-db-1', 'sleep 2']) + R('CL01', ['curl -s http://10.110.10.10/ | grep -o "DK01 Blog" | head -1'])
        t.add('DB のコンテナの停止', 'DK01 で docker stop blog-db-1 → CL01 で curl http://10.110.10.10/ → docker start blog-db-1 → もう一度 curl',
              '止めている間は WordPress が Error establishing a database connection を返す（Web は生きていて DB だけ落ちた状態）。start すると DK01 Blog に戻り、記事も消えていない（ボリューム blog_dbdata）',
              'Error establishing a database connection' in o and 'DK01 Blog' in o2, o + o2)
    if no == 111:
        o = R('WEB01', ['systemctl stop sshd crond', '/usr/local/bin/svc-check.sh; echo rc=$?', 'tail -2 /var/log/svc-check.log', 'systemctl is-active sshd crond'])
        t.add('2 つのサービスが同時に落ちる', 'WEB01 で systemctl stop sshd crond → svc-check.sh を手で実行 → tail /var/log/svc-check.log → systemctl is-active sshd crond',
              '終了コード 1、ログに NG sshd -> start と NG crond -> start の 2 行。どちらも active に戻る（for の中で 1 つずつ起動する）',
              'rc=1' in o and 'NG sshd -> start' in o and 'NG crond -> start' in o and o.count('\nactive') >= 2, o)
    if no == 112:
        o0 = R('K8S-CP', ['kubectl -n shop get pods'])
        pod = re.findall(r'(shop-web-\S+)\s+1/1', o0)[0]
        o = R('K8S-CP', ['kubectl -n shop delete pod ' + pod, 'kubectl -n shop get pods'])
        ages = re.findall(r'shop-web-\S+\s+1/1\s+Running\s+\d+\s+(\S+)', o)
        o = o0 + o
        if len(re.findall(r'shop-web-\S+\s+1/1', o0)) != len(ages): ages = []
        t.add('Pod を消す', 'K8S-CP で kubectl -n shop delete pod ＜shop-web の 1 つ＞ → kubectl -n shop get pods',
              'deleted のあとすぐ新しい Pod（AGE が数秒）ができ、shop-web の数は変わらない（ReplicaSet が数を保つ）',
              'deleted' in o and any(a.endswith('s') and not a.endswith('ms') and len(a) <= 3 for a in ages), o)
        power(h, 'K8S-W1', False)
        o = R('K8S-CP', ['kubectl get nodes', 'kubectl -n shop get pods -o wide']) + R('CL01', ['curl -s -m 3 http://10.112.10.12:30080/ | head -1; echo rc=$?', 'curl -s -m 3 http://10.112.10.11:30080/ ; echo rc=$?'])
        power(h, 'K8S-W1', True)
        o2 = R('K8S-CP', ['kubectl get nodes'])
        t.add('ワーカー ノードの電源断', 'K8S-W1 の電源を切る → K8S-CP で kubectl get nodes と get pods -o wide → CL01 で curl http://10.112.10.12:30080/ と .11 → 電源を戻して get nodes',
              'k8s-w1 が NotReady、Pod は k8s-cp・k8s-w2 で動き続ける（作り直された分は AGE が新しい）。.12:30080 は Minato Shop、止まった .11 はタイムアウト（rc=28。NodePort は生きているノードの IP で使う）。戻すと Ready',
              'k8s-w1   NotReady' in o and 'k8s-w1' not in o.split('get pods -o wide')[1].split('curl')[0] and 'Minato Shop' in o and 'rc=28' in o and 'k8s-w1   Ready' in o2, o + o2)
    if no == 113:
        R('OPS01', ['cd /root/ansible'])
        power(h, 'WEB02', False)
        o = R('OPS01', ['ansible-playbook site.yml | tail -6'])
        power(h, 'WEB02', True)
        o2 = R('OPS01', ['ansible-playbook site.yml | tail -4'])
        t.add('対象サーバーの 1 台が停止', 'WEB02 の電源を切る → OPS01 で ansible-playbook site.yml → WEB02 を戻してもう一度',
              'web02 は UNREACHABLE（PLAY RECAP で unreachable=1）、web01 は ok で最後まで進む（1 台の失敗でほかは止まらない）。戻して流すと 2 台とも failed=0・unreachable=0',
              re.search(r'web02\s*:.*unreachable=1', o) is not None and re.search(r'web01\s*:.*failed=0', o) is not None and re.search(r'web02\s*:.*unreachable=0', o2) is not None, o + o2)
    t.save()
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
