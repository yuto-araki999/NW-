### 社内の DNS（DNS1）

DNS1（Windows Server）の PowerShell で：

```
New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.1.100.10 -PrefixLength 24 -DefaultGateway 10.1.100.1
Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 127.0.0.1
Install-WindowsFeature DNS -IncludeManagementTools
Add-DnsServerPrimaryZone -Name minato.local -ZoneFile minato.local.dns
Add-DnsServerResourceRecordA -ZoneName minato.local -Name dns1 -IPv4Address 10.1.100.10
Add-DnsServerResourceRecordA -ZoneName minato.local -Name mail1 -IPv4Address 10.1.100.25
Add-DnsServerResourceRecordA -ZoneName minato.local -Name wsa -IPv4Address 10.1.100.40
Add-DnsServerResourceRecordA -ZoneName minato.local -Name sna -IPv4Address 10.1.100.50
Add-DnsServerResourceRecordA -ZoneName minato.local -Name te-agt-hq -IPv4Address 10.1.100.60
Set-DnsServerForwarder -IPAddress 198.18.53.53
```

HQ-SRVSW（サーバーを足すポート）：

```
interface range FastEthernet0/5 - 8 , GigabitEthernet0/2
 description SERVERS (DNS1 / MAIL1 / WSA / SNA / TE-AGT-HQ)
 switchport mode access
 switchport access vlan 100
 switchport port-security
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
```

FL-STK（PC2 のポート。PC2 はここで DHCP のアドレスと DNS1 を受け取る）：

```
interface GigabitEthernet1/0/6
 description PC2
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 ip dhcp snooping limit rate 15
 no shutdown
```

### メール（MAIL1・Cisco Secure Email Gateway）

MAIL1（社内のメールサーバー。Postfix）：

```
nmcli connection modify eth0 ipv4.addresses 10.1.100.25/24 ipv4.gateway 10.1.100.1 ipv4.dns 10.1.100.10 ipv4.method manual
nmcli connection up eth0
dnf install -y postfix s-nail
useradd -m yamada
postconf -e 'inet_interfaces = all'
postconf -e 'mydomain = minato.example'
postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, minato.example'
postconf -e 'mynetworks = 127.0.0.0/8, 10.1.0.0/16'
postconf -e 'relayhost = [172.16.20.25]'
systemctl enable --now postfix
firewall-cmd --permanent --add-service=smtp
firewall-cmd --reload
```

HQ-FW（メール用の DMZ。enable のあと）：

```
configure terminal
interface Ethernet1/4
 nameif maildmz
 security-level 50
 ip address 172.16.20.1 255.255.255.0
 no shutdown
object network ESA-PUB
 host 172.16.20.25
 nat (maildmz,outside) static 203.0.113.6
access-list OUTSIDE_IN extended permit tcp any host 172.16.20.25 eq smtp
access-list MAILDMZ_IN extended permit tcp host 172.16.20.25 host 10.1.100.25 eq smtp
access-list MAILDMZ_IN extended deny ip any 10.0.0.0 255.0.0.0
access-list MAILDMZ_IN extended permit ip host 172.16.20.25 any
access-group MAILDMZ_IN in interface maildmz
end
write memory
```

ESA をクリックして、右の画面（Secure Email Gateway）で：

1. Mail Policies › Recipient Access Table（RAT）：Add Entry で minato.example を Accept
2. Network › SMTP Routes：minato.example の送り先を 10.1.100.25（MAIL1）
3. Mail Policies › HAT Overview：送信者グループ RELAYLIST に 10.1.100.25（MAIL1 が外へ出すメールを中継させる）
4. Mail Policies › Incoming Mail Policies › Default Policy：Anti-Spam を有効（スパムは Spam Quarantine）、Anti-Virus を有効、Advanced Malware Protection を有効（悪い添付は Drop）
5. 画面の上の Commit Changes を押す（押すまで効かない）

### Web のプロキシ（Cisco Secure Web Appliance）

WSA をクリックして、右の画面（Secure Web Appliance）で：

1. Web Security Manager › Identification Profiles：Add Profile で ID.HQ（Subnets に 10.1.10.0/24）
2. Web Security Manager › Access Policies：Add Policy で AP.HQ（Identification Profile は ID.HQ）
3. AP.HQ の URL Filtering：定義済みのカテゴリー Games を Block
4. AP.HQ の Web Reputation と Anti-Malware：Use Global Settings（WBRS と AMP を使う）
5. Commit Changes を押す

PC2 からは、プロキシ 10.1.100.40:3128 を通して Web を見ます（このラボのコマンドでは、Invoke-WebRequest の -Proxy http://10.1.100.40:3128）。

### 端末の守り（Cisco Secure Endpoint）

SE-CLOUD をクリックして、Secure Endpoint のコンソールで：

1. Management › Policies：Protect をもとに TOKYO-PC を作る（Files は Quarantine）
2. Management › Groups：TOKYO-PC を作り、ポリシーは TOKYO-PC
3. Management › Download Connector：グループ TOKYO-PC →［インストーラーを用意する］。出てきた URL を控える

PC2（DHCP で 10.1.10.x を取ったあと）の PowerShell で：

```
Invoke-WebRequest https://console.apjc.amp.cisco.com/download/＜コンソールに出た番号＞/TOKYO-PC/amp_TOKYO-PC.exe -OutFile amp_TOKYO-PC.exe
.\amp_TOKYO-PC.exe /R /S
```

コンソールの Management › Computers に PC2 が、グループ TOKYO-PC・ポリシー TOKYO-PC で出れば完成です。

### 名古屋営業所（Cisco Meraki）

CORE-9400（HQ-MX につなぐポートと、名古屋への経路）：

```
interface GigabitEthernet1/0/3
 description to HQ-MX (Meraki Auto VPN hub)
 no switchport
 ip address 10.0.6.2 255.255.255.248
 no shutdown
ip route 10.3.0.0 255.255.0.0 10.0.6.1
router ospf 1
 redistribute static subnets
```

MK-CLOUD をクリックして、Meraki のダッシュボードで：

1. Organization › Inventory：Claim で 3 台のシリアル（HQ-MX・NGY-MX・NGY-MS。機器のローカルの画面か、機器をクリックして見る）を入れ、HQ-MX は Tokyo-HQ、NGY-MX と NGY-MS は Nagoya-Branch に入れる
2. Tokyo-HQ › Addressing & VLANs：VLAN 1 を Subnet 10.0.6.0/29・MX IP 10.0.6.1
3. Tokyo-HQ › Addressing & VLANs › Static routes：HQ-LAN（10.1.0.0/16 → 10.0.6.2、In VPN）と DC（10.10.0.0/16 → 10.0.6.2、In VPN）
4. Tokyo-HQ › Site-to-site VPN：Hub
5. Nagoya-Branch › Addressing & VLANs：VLAN 1（Default）を Subnet 10.3.99.0/24・MX IP 10.3.99.1、VLAN 10（Users）を Subnet 10.3.10.0/24・MX IP 10.3.10.1
6. Nagoya-Branch › Site-to-site VPN：Spoke、Hubs に Tokyo-HQ。VLAN 10 を VPN に入れる（Yes）
7. Nagoya-Branch › Switch ports：NGY-MS の 1〜2 を Access・VLAN 10

NGY-PC1（Command Prompt）：

```
ipconfig 10.3.10.21 255.255.255.0 10.3.10.1
```

### 通信の分析（Cisco Secure Network Analytics）

CORE-9400（NetFlow の送り先を足す）：

```
flow exporter EXP-SNA
 destination 10.1.100.50
 source Loopback0
 transport udp 2055
flow monitor MON-USER
 exporter EXP-SNA
```

SNA をクリックして、Manager の画面で：

1. Host Groups：Inside Hosts の下に HQ-Users（10.1.10.0/24）と DC-Servers（10.10.10.0/24）を足す
2. Custom Security Events：SSH-to-DC（Subject は HQ-Users、Peer は DC-Servers、TCP 22）を足す
3. Network Devices：CORE-9400（10.0.255.11）からフローが届いていることを確かめる

### 見え方の監視（Cisco ThousandEyes）

TE-AGT-HQ：

```
nmcli connection modify eth0 ipv4.addresses 10.1.100.60/24 ipv4.gateway 10.1.100.1 ipv4.dns 10.1.100.10 ipv4.method manual
nmcli connection up eth0
curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
chmod +x install_thousandeyes.sh
sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

NGY-AGT：

```
nmcli connection modify eth0 ipv4.addresses 10.3.10.31/24 ipv4.gateway 10.3.10.1 ipv4.dns 198.18.53.53 ipv4.method manual
nmcli connection up eth0
curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
chmod +x install_thousandeyes.sh
sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

（トークンは TE-CLOUD の Agent Settings › Enterprise Agents › + Add New Enterprise Agent に出ているもの。このラボの値は架空です）

TE-CLOUD をクリックして、ThousandEyes の画面で：

1. Agent Settings：te-agt-hq と ngy-agt が Online になったのを確かめる
2. Test Settings › Add New Test：DC-APP（Agent to Server、Target 10.10.10.11、Port 443、Agents は te-agt-hq と ngy-agt）
3. Test Settings › Add New Test：PUBLIC-WEB（HTTP Server、URL https://www.minato.example/、Agents は Tokyo, Japan）
4. Alerts のチェックは初めのまま（Default のルール）。Views で結果と Path Visualization を見る
