## 解答例 お題 211 キャプチャで通信を読む

1. SPAN（ACC1）

```
monitor session 1 source interface FastEthernet0/1 both
monitor session 1 destination interface FastEthernet0/8
```

```
ACC1#show monitor session 1
Session 1
---------
Type                     : Local Session
Source Ports             : 
    Both                 : Fa0/1
Destination Ports        : Fa0/8
```

2. ANA1 で tcpdump -nn -e を動かしたまま、PC1 で ipconfig /renew → arp -d → ping 10.211.100.80 → nslookup www.minato.local → curl http://10.211.100.80 → curl http://10.211.100.80:8080。止めると、次のように出ます（時刻と番号は毎回変わります。MAC アドレスの部分は短くしています）。

```
[root@ana1 ~]# tcpdump -nn -e
52:54:00:0a:f4:c5 > ff:ff:ff:ff:ff:ff, ethertype IPv4 (0x0800), length 342: IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request from 52:54:00:0a:f4:c5, length 300
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype IPv4 (0x0800), length 342: IP 10.211.10.1.67 > 10.211.10.11.68: BOOTP/DHCP, Reply, length 300
52:54:00:0a:f4:c5 > ff:ff:ff:ff:ff:ff, ethertype IPv4 (0x0800), length 342: IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request from 52:54:00:0a:f4:c5, length 300
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype IPv4 (0x0800), length 342: IP 10.211.10.1.67 > 10.211.10.11.68: BOOTP/DHCP, Reply, length 300
52:54:00:0a:f4:c5 > ff:ff:ff:ff:ff:ff, ethertype ARP (0x0806), length 42: Request who-has 10.211.10.1 tell 10.211.10.11, length 28
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype ARP (0x0806), length 42: Reply 10.211.10.1 is-at 52:54:00:b9:b0:a5, length 28
52:54:00:0a:f4:c5 > 52:54:00:b9:b0:a5, ethertype IPv4 (0x0800), length 74: IP 10.211.10.11 > 10.211.100.80: ICMP echo request, id 2, seq 1, length 40
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype IPv4 (0x0800), length 74: IP 10.211.100.80 > 10.211.10.11: ICMP echo reply, id 2, seq 1, length 40
（echo request と echo reply が 4 回）
52:54:00:0a:f4:c5 > 52:54:00:b9:b0:a5, ethertype IPv4 (0x0800), length 62: IP 10.211.10.11.51705 > 10.211.100.53.53: 8253+ A? www.minato.local. (34)
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype IPv4 (0x0800), length 62: IP 10.211.100.53.53 > 10.211.10.11.51705: 8253* 1/0/0 A 10.211.100.80 (50)
52:54:00:0a:f4:c5 > 52:54:00:b9:b0:a5, ethertype IPv4 (0x0800), length 74: IP 10.211.10.11.49159 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype IPv4 (0x0800), length 74: IP 10.211.100.80.80 > 10.211.10.11.49159: Flags [S.], seq 4585, ack 1126, win 64240, …, length 0
52:54:00:0a:f4:c5 > 52:54:00:b9:b0:a5, ethertype IPv4 (0x0800), length 74: IP 10.211.10.11.49166 > 10.211.100.80.8080: Flags [S], seq 1125, win 64240, …, length 0
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype IPv4 (0x0800), length 74: IP 10.211.100.80.8080 > 10.211.10.11.49166: Flags [R.], seq 0, ack 1126, win 0, length 0
```

3. WEB1 の tcpdump -nn port 80 には、80 番の [S] と [S.] が同じように出ます。ANA1 と WEB1 の両方に同じ行が出るので、PC1 から WEB1 までの区間で落ちていないことが分かります。

問いの答え

1. Reply は 10.211.10.1（HQ-CORE の Vlan10）から来ています。DHCP サーバーは DHCP1（10.211.100.67）ですが、PC1 の Discover はブロードキャストなのでルーターを越えられません。HQ-CORE が ip helper-address で DHCP1 に中継し、DHCP1 の答えを自分のアドレス（ゲートウェイのアドレス）から PC1 に渡しています。PC1 の ipconfig /all の DHCP Server が 10.211.10.1 になるのも同じ理由です
2. 52:54:00:b9:b0:a5（ARP の Reply の is-at）。ping の echo request の宛先 MAC（> の右）も同じです。別のサブネットの相手（10.211.100.80）に送るときも、宛先 MAC はゲートウェイの MAC で、宛先 IP が相手のアドレスです
3. DNS1（10.211.100.53）が A 10.211.100.80 と答えています（8253* の * は正式な持ち主の答え、1/0/0 は答えが 1 件）
4. 80 番は [S.]（受け付け）、8080 番は [R.]（RST）。[R.] は「WEB1 までは届いたが、8080 番で待ち受けているプログラムがない」という意味で、ネットワークではなくサーバー側の問題です
5. tcpdump -nn arp は ARP だけ、tcpdump -nn port 53 は DNS だけを出します。調べたい通信だけに絞ると、行が多いときに見落としが減ります。tcpdump -nn -w /tmp/pc1.pcap で保存し、tcpdump -nn -r /tmp/pc1.pcap で読み直せます（現場では保存したファイルを Wireshark で開きます）

### 考えてみよう の答え（お題 211）

1. 端末にキャプチャのツールを入れなくてよく、利用者の PC や業務のサーバーに手を加えずに調べられます。端末の中で動くもの（ファイアウォールやドライバー）の影響も受けません。気をつけることは、写す先のポートは写されたパケットを受けるだけで普通の通信には使えないこと、写す元を増やしすぎると写す先のポートの帯域を超えて取りこぼすこと、写したパケットには利用者の通信の中身が含まれるので、取り扱いに決まりが要ることです。
2. [R.] が返るなら、パケットは相手の機器まで届いていて、相手が「そのポートでは受けていない」と答えています。ネットワークの経路やフィルターではなく、相手のサーバーのサービス（起動しているか、ポート番号、待ち受けのアドレス）を調べます。返事がなく [S] がくり返すなら、途中で捨てられているか、相手の返事が戻れていません。途中の ACL・ファイアウォールや、相手のサーバーの戻りの経路（デフォルトゲートウェイ）を、区間を分けて調べます。
3. 「端末からは出ている／サーバーには届いていない」「サーバーには届いて返事も出ている／端末には戻っていない」のように、止まっている区間が分かります。1 か所だけだと、返事が来ない理由が「行き」で止まったのか「帰り」で止まったのか区別できません。

### 変更課題の解答例（お題 211）

ACC1：

```
monitor session 1 source interface FastEthernet0/2 both
```

```
ACC1#show monitor session 1
Session 1
---------
Type                     : Local Session
Source Ports             : 
    Both                 : Fa0/1,Fa0/2
Destination Ports        : Fa0/8
```

ANA1 で tcpdump -nn icmp を動かして PC2 から ping 10.211.100.80 をすると、PC2（10.211.10.12 など）の echo request と echo reply が出ます。monitor session 1 source interface FastEthernet0/1 - 2 both と範囲で書いても同じです。

## 解答例 お題 212 障害対応 100 パケットで切り分ける

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 212-1 | 複合機 PRN1 に、ゲートウェイと同じ 10.211.10.1 を入れた。PC1 の ARP に HQ-CORE と PRN1 の 2 台が答え、PC1 は PRN1 に送ってしまう | PRN1 のアドレスを 10.211.10.20（ゲートウェイ 10.211.10.1）に直す |
| 212-2 | 持ち込みの無線ルーター（ROGUE）が DHCP サーバーとして答え、同じセグメントにいるので中継された正規の答えより先に PC1 に採られた | ACC1 の Fa0/4 を shutdown。DHCP スヌーピング（vlan 10、Gi0/1 だけ trust、no ip dhcp snooping information option） |
| 212-3 | 追加した DNS2 の www.minato.local が古いアドレス（10.211.100.81）のまま。DHCP で配る DNS を DNS2 に変えたので、DHCP の PC だけ古いアドレスに行く | DNS2 のレコードを 10.211.100.80 に直す |
| 212-4 | WEB1 の httpd が自動起動になっておらず、再起動のあと止まったまま。80 番で待ち受けていないので RST を返す | systemctl enable --now httpd |
| 212-5 | WEB1 のデフォルトゲートウェイを 10.211.100.254（存在しない）にした。要求は届くが、ほかのセグメントへの返事を出せない | nmcli で ipv4.gateway を 10.211.100.1 に戻す |
| 212-6 | HQ-CORE の ACL-TO-SERVER（Vlan100 の out）に、利用者から WEB1 への HTTP の許可がない。最後の deny で止まり、HQ-CORE が ICMP で知らせている | ACL-TO-SERVER に 35 permit tcp 10.211.10.0 0.0.0.255 host 10.211.100.80 eq www |

### 212-1

切り分け

1. PC1 で ping 10.211.100.80 → Request timed out。DNS1 にも届かない。どの宛先でもだめなので、PC1 の近く（ゲートウェイまで）を疑う
2. ANA1 で tcpdump -nn -e arp or icmp、PC1 で arp -d → ping -n 2 10.211.100.80

```
52:54:00:0a:f4:c5 > ff:ff:ff:ff:ff:ff, ethertype ARP (0x0806), length 42: Request who-has 10.211.10.1 tell 10.211.10.11, length 28
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, ethertype ARP (0x0806), length 42: Reply 10.211.10.1 is-at 52:54:00:b9:b0:a5, length 28
52:54:00:dd:dd:15 > 52:54:00:0a:f4:c5, ethertype ARP (0x0806), length 42: Reply 10.211.10.1 is-at 52:54:00:dd:dd:15, length 28
52:54:00:0a:f4:c5 > 52:54:00:dd:dd:15, ethertype IPv4 (0x0800), length 74: IP 10.211.10.11 > 10.211.100.80: ICMP echo request, id 2, seq 1, length 40
```

3. 10.211.10.1 に Reply が 2 つ。echo request の宛先 MAC は 2 つ目（52:54:00:dd:dd:15）で、HQ-CORE ではない。ACC1 で show mac address-table address 5254.00dd.dd15 → Fa0/3（PRN1）
4. PRN1 の ipconfig → 10.211.10.1（ゲートウェイと同じ）

原因：PRN1 にゲートウェイと同じアドレスを入れたため、10.211.10.1 の ARP に 2 台が答え、PC1 は後から来た PRN1 の MAC を使った。PRN1 はルーターではないので、届いたパケットを捨てる。

対処：PRN1 のアドレスを 10.211.10.20 / 255.255.255.0、ゲートウェイ 10.211.10.1 に直す。PC1 で arp -d → ping 10.211.100.80 が通る。ARP の Reply は HQ-CORE の 1 つだけになる。

再発防止：手でアドレスを入れる機器は、アドレスの台帳で空いている番号を確かめてから入れる（利用者の VLAN のゲートウェイと DHCP の範囲は使わない）。つないだあとに、同じアドレスの ARP の返事が 2 つないかを確かめる。スイッチで DHCP スヌーピングと DAI（ARP の検査）を使うと、不正な ARP の返事を止められる。

### 212-2

切り分け

1. PC1 の ipconfig → 192.168.1.2、ゲートウェイ 192.168.1.1。社内の範囲（10.211.10.0/24）ではない。PC2 は 10.211.10.x
2. ANA1 で tcpdump -nn -e port 67 or port 68、PC1 で ipconfig /renew

```
52:54:00:0a:f4:c5 > ff:ff:ff:ff:ff:ff, …: IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request from 52:54:00:0a:f4:c5, length 300
52:54:00:16:2f:9f > 52:54:00:0a:f4:c5, …: IP 192.168.1.1.67 > 192.168.1.2.68: BOOTP/DHCP, Reply, length 300
52:54:00:b9:b0:a5 > 52:54:00:0a:f4:c5, …: IP 10.211.10.1.67 > 10.211.10.12.68: BOOTP/DHCP, Reply, length 300
52:54:00:0a:f4:c5 > ff:ff:ff:ff:ff:ff, …: IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request from 52:54:00:0a:f4:c5, length 300
52:54:00:16:2f:9f > 52:54:00:0a:f4:c5, …: IP 192.168.1.1.67 > 192.168.1.2.68: BOOTP/DHCP, Reply, length 300
```

3. Offer（Reply）が 2 台から来ている。正規の答えは HQ-CORE（10.211.10.1、DHCP1 を中継）。もう 1 台は 192.168.1.1。PC1 は 192.168.1.1 の Offer を選び、ACK も 192.168.1.1 から
4. ACC1 で show cdp neighbors → Fa0/4 に ROGUE。show mac address-table interface FastEthernet0/4 にも 5254.0016.2f9f

原因：持ち込まれた無線ルーターの DHCP サーバーが、同じセグメントで直接答えた。中継された正規の答えより早く届くので、PC1 は不正な方を採った。ACC1 に DHCP スヌーピングがなく、利用者のポートから来た DHCP の答えを止められなかった。

対処（ACC1）：

```
interface FastEthernet0/4
 shutdown
exit
ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option
interface GigabitEthernet0/1
 ip dhcp snooping trust
```

PC1 で ipconfig /renew → 10.211.10.x、ping 10.211.100.80 が通る。no ip dhcp snooping information option を入れないと、スヌーピングが要求に option 82 を足し、中継する HQ-CORE がそれを捨てるので、正規の DHCP も取れなくなる（HQ-CORE 側で ip dhcp relay information trust-all を入れる方法もある）。

再発防止：利用者のスイッチは DHCP スヌーピングを有効にし、DHCP の答えを受けてよいポート（上り）だけを trust にする。持ち込み機器の接続のルールを決め、使っていないポートは shutdown にしておく。

### 212-3

切り分け

1. PC1 で ping www.minato.local → 10.211.100.81 に送って Request timed out。ping 10.211.100.80（アドレス）は通る。ADM-PC の ping www.minato.local は 10.211.100.80 で通る
2. 名前からアドレスへの変換（DNS）を疑う。ANA1 で tcpdump -nn port 53、PC1 で nslookup www.minato.local

```
IP 10.211.10.11.51705 > 10.211.100.54.53: 47828+ A? www.minato.local. (34)
IP 10.211.100.54.53 > 10.211.10.11.51705: 47828* 1/0/0 A 10.211.100.81 (50)
```

3. PC1 は DNS2（10.211.100.54）に聞き、DNS2 は 10.211.100.81 と答えている。ADM-PC は DNS1（10.211.100.53）を使い、DNS1 は 10.211.100.80 と答える。PC1 の DNS が DNS2 なのは、DHCP1 の pool USER の dns-server が 10.211.100.54 だから（show running-config | section dhcp）

原因：追加した DNS2 に、Web サーバーを移す前の古いアドレス（10.211.100.81）が入っていた。DHCP で配る DNS を DNS2 に変えたので、DHCP の PC だけが古いアドレスに行く。

対処：DNS2 の www.minato.local と web1.minato.local を 10.211.100.80 に直す（DNS2 を選び、サーバーの DNS のレコード）。PC1 で ping www.minato.local → 10.211.100.80 で通る。

再発防止：DNS を複数台にするときは、レコードを 1 か所で管理して残りに写す（ゾーン転送）か、変更の手順に全台を直すことを書く。DHCP で配る DNS は 2 台とも入れる（dns-server 10.211.100.53 10.211.100.54）。変更のあとは、各 DNS サーバーに nslookup 名前 サーバーのアドレス で聞き比べる。

### 212-4

切り分け

1. PC1 で ping 10.211.100.80 は通る。curl http://10.211.100.80 はすぐ curl: (7) … Couldn't connect to server
2. WEB1 で tcpdump -nn port 80、PC1 で curl

```
IP 10.211.10.11.49166 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
IP 10.211.100.80.80 > 10.211.10.11.49166: Flags [R.], seq 0, ack 1126, win 0, length 0
```

3. SYN は WEB1 に届き、WEB1 自身が RST を返している。ネットワークは問題なく、80 番で待ち受けていない
4. WEB1 で systemctl status httpd → Loaded: …; disabled、Active: inactive (dead)。ss -tlnp に :80 がない

原因：httpd が自動起動（enable）になっておらず、再起動のあと起動していなかった。

対処（WEB1）：

```
systemctl enable --now httpd
```

PC1 の curl http://10.211.100.80 でページが返る。ss -tlnp に :80 が出る。

再発防止：サービスは起動（start）だけでなく自動起動（enable）も確かめる（systemctl is-enabled httpd）。再起動を伴う作業の確認項目に、サービスの状態と、外からのポートの確認（curl）を入れる。

### 212-5

切り分け

1. PC1・PC2 から WEB1 に届かない。同じセグメントの ADM-PC からは届く → WEB1 と同じセグメントの中は通る。ほかのセグメントとの間だけがだめ
2. WEB1 で tcpdump -nn、PC1 で curl http://10.211.100.80

```
ARP, Request who-has 10.211.100.254 tell 10.211.100.80, length 28
IP 10.211.10.11.49159 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
ARP, Request who-has 10.211.100.254 tell 10.211.100.80, length 28
IP 10.211.10.11.49159 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
ARP, Request who-has 10.211.100.254 tell 10.211.100.80, length 28
IP 10.211.10.11.49159 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
```

3. SYN は WEB1 に届いている（行きは通っている）。WEB1 は [S.] を出さず、10.211.100.254 の MAC アドレスを聞き続け、答えがない。返事を渡す相手（ゲートウェイ）が見つからない
4. WEB1 で ip route → default via 10.211.100.254。サーバーの VLAN のゲートウェイは 10.211.100.1

原因：WEB1 のデフォルトゲートウェイを、存在しない 10.211.100.254 にした。同じセグメントの ADM-PC にはゲートウェイなしで返せるが、ほかのセグメントへの返事はゲートウェイに渡せず出せない（片方向の障害）。

対処（WEB1）：

```
nmcli connection modify eth0 ipv4.gateway 10.211.100.1
nmcli connection up eth0
```

ip route → default via 10.211.100.1。PC1 から ping と curl が通る。

再発防止：サーバーのネットワークの設定を変えたら、同じセグメントからだけでなく、ほかのセグメント（利用者の VLAN）からも確かめる。アドレスとゲートウェイは台帳の値と見比べる。

### 212-6

切り分け

1. PC1 で ping 10.211.100.80 と nslookup www.minato.local はできる。curl http://10.211.100.80 は失敗する → Web（TCP 80）だけが止まっている
2. ANA1 と WEB1 で tcpdump -nn、PC1 で curl

ANA1（PC1 の近く）：

```
IP 10.211.10.11.49166 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
IP 10.211.10.1 > 10.211.10.11: ICMP host 10.211.100.80 unreachable - admin prohibited filter, length 36
IP 10.211.10.11.49166 > 10.211.100.80.80: Flags [S], seq 1125, win 64240, …, length 0
IP 10.211.10.1 > 10.211.10.11: ICMP host 10.211.100.80 unreachable - admin prohibited filter, length 36
```

WEB1：何も出ない（SYN が届いていない）

3. 10.211.10.1（HQ-CORE）が「ACL で止めた（admin prohibited filter）」と知らせている。止めた場所は HQ-CORE
4. HQ-CORE で show ip interface Vlan100 → Outgoing access list is ACL-TO-SERVER。show access-lists ACL-TO-SERVER

```
Extended IP access list ACL-TO-SERVER
    10 permit icmp any any (4 matches)
    20 permit udp any host 10.211.100.53 eq domain (1 match)
    30 permit udp any host 10.211.100.54 eq domain
    40 permit tcp 10.211.100.0 0.0.0.255 any
    100 deny ip any any (2 matches)
```

原因：サーバー VLAN へ出ていく通信を絞る ACL-TO-SERVER に、利用者から WEB1 への HTTP の許可がなく、100 の deny で止まった。ping（10）と DNS（20）は許可しているので、そこだけは通る。

対処（HQ-CORE）：

```
ip access-list extended ACL-TO-SERVER
 35 permit tcp 10.211.10.0 0.0.0.255 host 10.211.100.80 eq www
```

PC1 の curl http://10.211.100.80 でページが返る。show access-lists ACL-TO-SERVER の 35 にヒットが付く。

再発防止：ACL を入れる前に、そのセグメントに必要な通信（宛先・ポート）を一覧にして、許可の行と突き合わせる。入れたあとは、ping だけでなく実際の業務の通信（curl など）で確かめ、deny のヒットの数を見る。IOS は ACL で止めたときに ICMP（admin prohibited）を返すので、キャプチャでその送り元を見ると止めた機器が分かる。
