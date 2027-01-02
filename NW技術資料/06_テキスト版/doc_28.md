# 資料28 VRF　仮想ルーティング

VRF-Lite・経路リーク・共有サービス・管理VRF・FW連携・運用

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: VRFは「経路表を分ける」仕組み。VLANがL2の分離なら、VRFはL3の分離

- **1台を複数の仮想ルータに**: 経路表・ARP・CEFがVRFごとに独立する
- **アドレスが重複してもよい**: 合併・委託先・検証環境の同居に使える
- **端から端まで通す**: 途中の1台でも抜けると分離が切れる
- **リークは最小限に**: 共有サービスだけを明示的に交換する。できればFWを通す
- **管理VRFを標準に**: 業務通信と管理通信を分け、障害時の接続を守る
- **規模で方式を選ぶ**: VRF-Lite → MPLS/EVPN/SD-Access

**※ 用語**: EVPN = MACやIPの場所を、BGPで教え合う仕組み / MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド3: VLANだけでは分離できない: L3スイッチで混ざる

**要旨**: 同じL3スイッチにSVIがある限り、VLAN間は経路表でつながってしまう

**VRFなし: ACLだけが頼り**

【構成図】
- 箱: 業務 VLAN10、来訪者 VLAN50、工場 VLAN70、経路表は1つ (global)
- 線: 業務 VLAN10 — 経路表は1つ (global)
- 線: 来訪者 VLAN50 — 経路表は1つ (global)
- 線: 工場 VLAN70 — 経路表は1つ (global)

**VRFあり: 経路自体が存在しない**

【構成図】
- 箱: 業務 VLAN10、来訪者 VLAN50、工場 VLAN70、VRF CORP、VRF GUEST、VRF OT
- 線: 業務 VLAN10 — VRF CORP
- 線: 来訪者 VLAN50 — VRF GUEST
- 線: 工場 VLAN70 — VRF OT

| 観点 | ACLで制御 | VRFで分離 |
| --- | --- | --- |
| 既定の状態 | 通る。止めるルールを書く | **届かない**。通すルールを書く |
| ルール漏れの影響 | 意図しない通信が通る | 通信できないだけ |
| 増設時 | 全SVIのACLを見直す | 所属VRFを決めるだけ |
| アドレス重複 | 不可 | 可能 |
| 負荷 | TCAMを消費 | 経路表・ライセンスを消費 |

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド4: VRFの構成要素: 名前・RD・RT・所属IF

**要旨**: VRF-LiteだけならRDは識別用。RTはMP-BGPで経路を交換するときに意味を持つ

```text
vrf definition GUEST
 description Visitor network
 rd 65010:50
 address-family ipv4
  route-target export 65010:50
  route-target import 65010:50
 exit-address-family
 address-family ipv6
 exit-address-family
!
interface Vlan50
 ! 先にVRF、後からIPを設定
 vrf forwarding GUEST
 ip address 10.50.0.1 255.255.255.0
!
ip route vrf GUEST 0.0.0.0 0.0.0.0 192.0.2.1
```

| 要素 | 役割 | 設計 |
| --- | --- | --- |
| VRF名 | 装置内の識別 | 全台で同じ名前。大文字統一 |
| RD | 重複アドレスを区別する番号 | ASN:番号。装置ごとに変えると経路を複数保持できる |
| RT | どのVRFに入れるかの印 | 同じ番号でexport/import |
| IF | VRFへの所属 | 1つのIFは1つのVRFだけ |
| アドレスファミリ | IPv4/IPv6の有効化 | 使わないものは定義しない |

> **注意**: 既存のIFに vrf forwarding を設定すると、そのIFのIPアドレスが消える。遠隔作業では自分の接続が切れるため、コンソールか別経路から実施し、IPを再投入する手順を1つにまとめて流す

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド5: VRF-Lite: 装置間はサブIFやVLANで1本ずつ通す

**要旨**: VRFの数だけ中継リンクと経路制御の設定が要る。数が増えると管理が追いつかない

【構成図】
- 箱: L3SW-A CORP/GUEST/OT、コア CORP/GUEST/OT、L3SW-B CORP/GUEST/OT
- 線: L3SW-A CORP/GUEST/OT — コア CORP/GUEST/OT (VLAN 901/902/903)
- 線: コア CORP/GUEST/OT — L3SW-B CORP/GUEST/OT (VLAN 911/912/913)

```text
interface TenGig1/1/1.901
 encapsulation dot1Q 901
 vrf forwarding CORP
 ip address 10.255.1.0 255.255.255.254
interface TenGig1/1/1.902
 encapsulation dot1Q 902
 vrf forwarding GUEST
 ip address 10.255.1.0 255.255.255.254
!
router ospf 50 vrf GUEST
 router-id 10.255.50.1
 capability vrf-lite
 network 10.50.0.0 0.0.255.255 area 0
 network 10.255.1.0 0.0.0.1 area 0
```

- **同じIPを再利用**: VRFが違うので機器間/31は同じ番号でよい。設定テンプレートが単純になる。監視上の混同を避けるなら分ける
- **設定量**: VRF数×リンク数。3VRF×20リンクで60組のサブIF・隣接
- **限界の目安**: VRFが5、経由機器が10台を超えたらMPLS VPNやVXLAN EVPN/SD-Accessを検討
- **capability vrf-lite**: OSPFのDNビット確認を無効化。PEでない装置で必要になる
- **機種差**: Catalystではルーテッドポートのサブ IF対応が異なる。SVI+トランクで代替

**※ 用語**: VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / MPLS = 札を付けて運ぶ、主に事業者の網の方式 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド6: VRF間の通信: 4つの方法と安全性

**要旨**: 分離したものをつなぐのだから、通す場所は1か所に絞り記録を残す

| 方法 | 内容 | 検査 | 向く場面 |
| --- | --- | --- | --- |
| **FWを経由** | 各VRFをFWの別ゾーンに接続 | あり | **標準。業務〜OTなど信頼度が違う場合** |
| 共有サービスVRF | DNS・DHCP・NTP等を専用VRFに置き、RTで一部だけ交換 | なし(ACL追加) | 信頼できる基盤サービス |
| 経路リーク(静的) | 次ホップを別VRFに向ける | なし | 少数の宛先、期間限定 |
| 経路リーク(BGP) | import/export mapで選択的に交換 | なし | 多数の経路、動的に変わる |
| 外部ループ配線 | 2ポートを物理的につなぐ | なし | 検証。本番では避ける |

【構成図】
- 箱: VRF CORP、VRF OT、FW、共有サービス DNS/NTP/AD
- 線: VRF CORP — FW (ゾーンA)
- 線: VRF OT — FW (ゾーンB)
- 線: FW — 共有サービス DNS/NTP/AD (ゾーンC)

- **FW側の構成**: FWもVRF(仮想ルータ)を持つなら、VRFごとにサブIFで接続し、FWで相互の経路を制御する
- **デフォルト経路**: 各VRFのデフォルトをFWへ向けると、VRF間もインターネットも同じ場所で検査できる
- **性能**: VRF間の通信がすべてFWに乗る。大容量のバックアップ通信などは別経路にする

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド7: 経路リークの設定例: 共有サービスだけを交換する

**要旨**: エクスポートする経路を絞り、相互の全面交換を防ぐ

```text
ip prefix-list SHARED permit 10.1.1.0/24
ip prefix-list CORP-NETS permit 10.10.0.0/16
!
route-map SHARED-OUT permit 10
 match ip address prefix-list SHARED
!
vrf definition SHARED
 rd 65010:900
 address-family ipv4
  export map SHARED-OUT
  route-target export 65010:900
  route-target import 65010:10
vrf definition CORP
 rd 65010:10
 address-family ipv4
  route-target export 65010:10
  route-target import 65010:10
  route-target import 65010:900
!
router bgp 65010
 address-family ipv4 vrf CORP
  redistribute connected
 address-family ipv4 vrf SHARED
  redistribute connected
```

- **BGPが必要な理由**: RTによる交換はBGPの表の中で行われる。隣接がなくても装置内で動く
- **結果**: CORPは10.1.1.0/24だけを見え、SHAREDはCORPの経路へ戻せる。GUESTはどちらにも含めないため届かない
- **中継にならない**: CORPとOTの両方がSHAREDと交換しても、CORP↔OTは通じない(importの印が違うため)
- **確認**: # show ip route vrf CORP bgp # show bgp vpnv4 unicast vrf CORP # show ip cef vrf CORP 10.1.1.53
- **重複の注意**: アドレスが重複するVRF同士は経路リークできない。NATを挟む

**※ 用語**: ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド8: 管理VRF: 障害時でも装置に入れる道を残す

**要旨**: 業務の経路表が壊れても、管理通信は影響を受けない

【構成図】
- 箱: 運用端末・監視・認証・syslog、管理スイッチ (OOB)、L3SW Gi0/0、FW 管理ポート、AP制御装置
- 線: 運用端末・監視・認証・syslog — 管理スイッチ (OOB)
- 線: 管理スイッチ (OOB) — L3SW Gi0/0 (Mgmt-vrf)
- 線: 管理スイッチ (OOB) — FW 管理ポート
- 線: 管理スイッチ (OOB) — AP制御装置

```text
interface GigabitEthernet0/0
 vrf forwarding Mgmt-vrf
 ip address 10.254.1.11 255.255.255.0
ip route vrf Mgmt-vrf 0.0.0.0 0.0.0.0
  10.254.1.1
!
ip ssh source-interface Gi0/0
ntp server vrf Mgmt-vrf 10.254.0.123
logging host 10.254.0.20 vrf Mgmt-vrf
snmp-server host 10.254.0.30 vrf Mgmt-vrf
  version 3 priv NMSUSER
aaa group server tacacs+ TAC
 server name ISE1
 ip vrf forwarding Mgmt-vrf
 ip tacacs source-interface Gi0/0
!
line vty 0 15
 access-class MGMT-IN in vrf-also
```

- **よくある漏れ**: vrf指定を忘れると、管理通信が業務側の経路で送られるか届かない。SSH・SNMP・NTP・syslog・TACACS+・DNS・ソフト更新(copy)のすべてで指定する
- **vrf-also**: access-classはこの指定がないと、VRF経由のSSHを拒否する
- **小規模拠点**: OOB網がない場合は業務回線上の管理VLAN+VRFで代用し、モバイル回線のコンソールサーバで補う

**※ 用語**: OOB = 本番とは別に用意した、管理専用の道 / TAC = Ciscoの技術の問い合わせ窓口 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド9: 拡張方式の比較: VRF-Liteの次に何を選ぶか

**要旨**: VRFを「機器ごとに手で通す」か「下位網を通り抜けさせる」かの違い

| 方式 | VRFの運び方 | 中継機器の設定 | 規模 | 必要な技術 |
| --- | --- | --- | --- | --- |
| VRF-Lite | VLAN/サブIFを1本ずつ | 全機器に必要 | 〜5VRF | OSPF/BGP |
| GRE/DMVPN + VRF | トンネルごとにVRF | 端だけ | WAN越し拠点 | GRE、IPsec |
| MPLS L3VPN | ラベル | 端(PE)だけ | 数百VRF | LDP/SR、MP-BGP |
| VXLAN EVPN | VNI | 端(リーフ)だけ | 数百VRF | MP-BGP EVPN |
| SD-Access | VXLAN+SGT | 端だけ(自動設定) | キャンパス | Catalyst Center、ISE |
| SD-WAN | サービスVPN番号 | エッジだけ | 多拠点 | コントローラ |

> **設計**: WANがIP-VPNの場合、事業者側で複数VRFを契約するか、GRE/DMVPNで自前のVRFを通す。どちらかを決めないと、拠点で分離しても回線で合流してしまう

**※ 用語**: VNI = VXLANの中の、部屋の番号 / SGT = 利用者や端末に付ける、グループの札 / VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド10: 運用と切り分け: 「vrf」を付け忘れない

**要旨**: コマンドにVRF名がないとglobalを見てしまい、誤った結論になる

| 目的 | コマンド |
| --- | --- |
| VRF一覧と所属IF | show vrf / show ip vrf interfaces |
| 経路 | show ip route vrf GUEST |
| ARP | show ip arp vrf GUEST |
| 疎通 | ping vrf GUEST 10.50.1.1 source Vlan50 |
| 経路追跡 | traceroute vrf GUEST … |
| OSPF | show ip ospf 50 neighbor |
| CEF | show ip cef vrf GUEST … |
| VRFを固定して作業 | routing-context vrf GUEST |

| 症状 | 原因 |
| --- | --- |
| 装置からpingできない | vrf指定なし |
| 端末は同じVLANだけ通信可 | 途中の機器にVRFのサブIF・隣接がない |
| 分離したはずが通信できる | globalに残ったIF、FWでの合流、リーク |
| DHCPが取れない | 中継の送信VRF違い。helper-address vrf 指定 |
| 増設後に経路表あふれ | VRFごとに同じ経路を保持 |

- **監視**: 装置単位でなくVRF単位の到達性監視(IP SLA vrf指定)を用意する
- **命名の統一**: VRF名、RD、RT、VLAN、OSPFプロセス番号を同じ番号体系にそろえる(例 GUEST=50)
- **分離試験**: 「届かないこと」の試験を行う。全VRFの組み合わせ表を作り、許可・拒否の両方を確認

**※ 用語**: IP SLA = 機器が自分で、到達性や遅れを測る機能 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| VRF一覧 | 名前、番号、用途、範囲 | CORP10/GUEST50/OT70/MGMT |
| 分離の理由 | 信頼度、重複、規制 | OTは業務網から独立 |
| VRF間通信 | 経路、検査の場所 | FW経由、共有サービスのみ |
| WAN | VRFの運び方 | 拠点DMVPNで2VRF |
| 管理 | 管理VRFと対象サービス | SSH/SNMP/syslog/AAA/NTP |
| 容量 | 経路表、IF数、ライセンス | Network Advantage確認 |
| 分離試験 | 拒否の確認表 | 全組み合わせ |

**参考規格・資料**

- **RFC 4364**: BGP/MPLS IP VPN(RD・RTの定義)
- **Cisco**: VRF-lite / Easy Virtual Network設定ガイド
- **Cisco**: Catalyst 9000 IP Routing設定ガイド
- **NIST SP 800-82**: OT網の分離

**※ 用語**: MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること
