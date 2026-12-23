## Cisco Nexus 9000（お題 238・239）で使うコマンド

Nexus 9000 は NX-OS で動きます。コンソールに入ると、すぐ `LEAF1#` です（enable はありません）。`configure terminal` で設定し、入れた設定はすぐ動きます。`copy running-config startup-config` で保存します。使う機能は `feature` で先に入れます。工場出荷のポートはレイヤー 3 で、止まっています（L2 にするポートは `switchport` と `no shutdown`）。show は設定のモードのままでも使えます。

モードと保存：

| コマンド | すること |
| --- | --- |
| configure terminal | 設定モード（「Enter configuration commands, one per line. End with CNTL/Z.」） |
| end・exit | 設定モードを出る・1 つ上のモードに戻る |
| copy running-config startup-config | 保存（「Copy complete.」） |
| reload | 再起動（「This command will reboot the system. (y/n)?  [n]」）。保存した設定で起動する |
| show running-config・show running-config interface e1/1・show running-config bgp | 設定。一部だけも見られる |
| show … \| include 文字・\| section 文字 | 出力のしぼりこみ（section は、その行から始まるかたまり） |

機能・ポート・アドレス：

| コマンド | すること |
| --- | --- |
| feature lacp・vpc・bgp・ospf・interface-vlan・vn-segment-vlan-based・nv overlay・fabric forwarding | 機能を入れる（入れていない機能のコマンドは使えない） |
| nv overlay evpn | VXLAN のコントロールプレーンに BGP EVPN を使う |
| interface ethernet1/1・interface ethernet1/53-54 | ポートの設定（範囲でもよい） |
| switchport・no switchport | L2 にする・L3（ルーテッド）にする。工場出荷は L3 |
| switchport mode trunk・switchport trunk allowed vlan 10,500・… allowed vlan add 20 | トランクと通す VLAN |
| switchport access vlan 10 | アクセスポート |
| channel-group 11 mode active | LACP の port-channel11 に入れる（port-channel の設定はメンバーにも入る） |
| no shutdown | ポートを使う（ポート・SVI・nve1 は止まった状態から始まる） |
| ip address 10.1.1.1/31・ip address 10.0.1.112/32 secondary | アドレス（長さで書く）・追加のアドレス |
| router ospf UNDERLAY → router-id・インタフェースで ip router ospf UNDERLAY area 0.0.0.0・ip ospf network point-to-point | OSPF（インタフェースごとに入れる） |

vPC：

| コマンド | すること |
| --- | --- |
| vpc domain 10 | vPC のドメイン（2 台で同じ番号） |
| role priority 10 | 役割の優先度（小さいほうが primary） |
| peer-keepalive destination 172.16.0.2 source 172.16.0.1 vrf management | キープアライブ（mgmt0 どうし） |
| peer-switch・peer-gateway | 2 台を 1 つのスイッチ（STP）・1 つのゲートウェイに見せる |
| interface port-channel1 → vpc peer-link | ピアリンク（2 台をつなぐ port-channel） |
| interface port-channel11 → vpc 11 | 相手への port-channel（2 台で同じ番号） |
| show vpc brief | Peer status・keep-alive・役割・vPC ごとの状態（down* はこちら側だけ止まっている） |
| show vpc consistency-parameters vpc 11・global | 2 台の設定の比較（Allowed VLANs など） |
| show port-channel summary | port-channel とメンバー（P 束ねている・s 止まっている・D ダウン） |

VXLAN EVPN：

| コマンド | すること |
| --- | --- |
| vlan 10 → vn-segment 10010 | VLAN を VNI に対応させる |
| vrf context TENANT-A → vni 50000・rd auto・address-family ipv4 unicast → route-target both auto・route-target both auto evpn | VRF と L3VNI |
| fabric forwarding anycast-gateway-mac 2020.0000.00aa | エニーキャスト ゲートウェイの MAC（全リーフで同じ） |
| interface Vlan10 → vrf member TENANT-A・ip address 192.168.10.1/24・fabric forwarding mode anycast-gateway | エニーキャスト ゲートウェイの SVI |
| interface Vlan500 → vrf member TENANT-A・ip forward | L3VNI の SVI |
| interface nve1 → host-reachability protocol bgp・source-interface loopback1 | VTEP（BGP EVPN で学ぶ、loopback1 のアドレスを使う） |
| member vni 10010 → ingress-replication protocol bgp | L2VNI（BUM は BGP で知った相手にコピー） |
| member vni 50000 associate-vrf | L3VNI |
| evpn → vni 10010 l2 → rd auto・route-target import auto・route-target export auto | L2VNI の EVPN（auto は AS 番号:VNI） |
| router bgp 65000 → neighbor 10.0.0.1 → remote-as 65000・update-source loopback0・address-family l2vpn evpn → send-community・send-community extended | スパイン（ルートリフレクター）と EVPN をつなぐ。extended がないと route-target が付かない |
| router bgp 65000 → vrf TENANT-A → address-family ipv4 unicast → advertise l2vpn evpn | VRF の経路を EVPN へ |
| （スパイン）template peer VTEP → … → route-reflector-client・neighbor 10.0.0.11 → inherit peer VTEP | ルートリフレクター（テンプレートで共通の設定） |

調べる：

| コマンド | わかること |
| --- | --- |
| show interface brief | ポート・port-channel・SVI・loopback・nve1 の状態（Status・Reason） |
| show ip interface brief・… vrf all | アドレスのあるインタフェース（VRF ごと） |
| show ip route・show ip route vrf TENANT-A・show ip route 10.0.1.13 | 経路（ospf-UNDERLAY、VRF の /32 は「segid: 50000 … encap: VXLAN」） |
| show ip ospf neighbors | OSPF の隣（FULL/ -） |
| show vlan brief | VLAN とポート（nve1 も出る） |
| show bgp l2vpn evpn summary | BGP EVPN の相手と、受けた経路の数（State/PfxRcd） |
| show bgp l2vpn evpn | EVPN の経路（[2] MAC・IP、[3] VTEP。RD ごと。* が付かない経路は使われていない） |
| show nve peers | VXLAN の相手の VTEP（CP＝BGP で学んだ） |
| show nve vni | VNI の状態（L2 [VLAN]・L3 [VRF]） |
| show nve interface nve1 detail | nve1 の詳しい状態（source-interface のアドレス、vPC の VIP） |
| show l2route evpn mac all | EVPN の MAC（Local・BGP） |
| show mac address-table | MAC アドレスの表（C は BGP で学んだもの、ポートは nve1(VTEP)） |
| show vrf・show ip arp vrf TENANT-A | VRF・ARP |
| ping 10.0.0.1・ping 192.168.20.13 vrf TENANT-A・… source-interface loopback0 | ping（回数は count。既定は 5 回） |

よくある表示：

| 表示 | 意味 |
| --- | --- |
| % Invalid command at '^' marker. | コマンドがない・つづりがちがう（機能を入れていないときも） |
| Peer status : peer link is down | ピアリンクが落ちている。secondary は vPC を止める |
| vPC keep-alive status : peer is not reachable through peer-keepalive | キープアライブが届かない（通信は続くが、ピアリンクが落ちたときの判断ができない） |
| 11 Po11 down* | こちら側の vPC が止まっていて、相手のリーフで動いている（お題 239-1） |
| Eth1/1(s) | LACP の相手が来ないので止めている |
| Active vlans が足りない | 2 台で許可した VLAN がちがう（両方にある VLAN だけが動く） |
| show nve peers に相手が出ない | 相手の経路を取りこんでいない。VNI・route-target・send-community extended・VTEP への経路を見る（お題 239-2〜4） |
| show nve vni に 50000 がない | L3VNI（associate-vrf）がない（お題 239-5） |
