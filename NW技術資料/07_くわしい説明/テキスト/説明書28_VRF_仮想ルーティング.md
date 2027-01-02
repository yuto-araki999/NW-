# 説明書 28 VRF 仮想ルーティング

パワーポイント資料「28 VRF 仮想ルーティング」を、1枚ずつくわしく説明したもの。

## スライド2 まずここだけ: たとえと考える順番

### このページで言いたいこと

ルータやL3スイッチは、ふつう、経路表を1つだけ持っています。VRFを使うと、経路表を何枚も持てます。1枚が1つの部屋です。部屋が違えば、お互いの番号を知りません。

### VLANとの違い

VLANを分けても、L3スイッチが両方のGWなら、そこを通って行き来できます。L3スイッチが、両方の番号を知っているからです。VRFで部屋を分けると、L3スイッチの中でも知らない同士になります。

### 既定の部屋

VRFを何も作らないときに使っている部屋を、global と呼びます。VRFの名前を付けずにコマンドを打つと、いつもglobalを見ます。

## スライド3 結論と要点

### 6つの結論を、言葉を足して説明します

1. **1台の中に、いくつもの部屋**: 経路表、ARPの表、転送の表が、部屋ごとに別です。
2. **同じ番号があってもよい**: 合併した会社が、同じ10.1.0.0を使っていても、部屋が違えば共存できます。
3. **端から端まで通す**: スライド6で説明します。
4. **つなぐのは最小限**: スライド7で説明します。
5. **管理は別の部屋**: スライド9で説明します。
6. **数が増えたら方式を替える**: スライド10で説明します。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| ARP | IPから、相手のMACアドレスを調べる呼びかけ |

## スライド4 VLANを分けただけでは、L3スイッチで混ざる

### このページで言いたいこと

ACLでも、VRFでも、正しく設定すれば結果は同じです。違いは、**まちがえたとき**に出ます。

### くわしい表・設定・補足 (パワポから移した物)

| 観点 | ACLで制御 | VRFで分離 |
| --- | --- | --- |
| 既定の状態 | 通る。止めるルールを書く | **届かない**。通すルールを書く |
| ルール漏れの影響 | 意図しない通信が通る | 通信できないだけ |
| 増設時 | 全SVIのACLを見直す | 所属VRFを決めるだけ |
| アドレス重複 | 不可 | 可能 |
| 負荷 | TCAMを消費 | 経路表・ライセンスを消費 |

### 例

来客のVLANに「10.0.0.0/8 あては止める」というACLを付けた。数年後、合併で 172.16.0.0/16 の番号が社内に増えた。ACLを直し忘れ、**来客から、新しい社内が見えていた**。

VRFなら、来客の部屋の経路表に 172.16 は載りません。だれかが、わざわざ載せない限り、届きません。

### どちらを選ぶか

- 分けたい物が1つ、機器が数台: ACLでも足ります。
- 来客、工場、委託先など、性質の違う物が複数: VRFを考えます。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| VRF | 1台の中で、経路表を部屋ごとに分けること |

## スライド5 部屋を作る: 名前を付けて、口を部屋に入れる

### このページで言いたいこと

設定の順番を書きます。

```
vrf definition GUEST
 address-family ipv4
 exit-address-family
!
interface Vlan50
 vrf forwarding GUEST
 ip address 10.50.1.1 255.255.255.0
```

vrf forwarding を入れると、次のような知らせが出て、IPアドレスが消えます。

```
% Interface Vlan50 IPv4 disabled and address(es) removed
```

故障ではありません。そういう決まりです。IPを書き写しておき、すぐに入れ直します。

### くわしい表・設定・補足 (パワポから移した物)

| 要素 | 役割 | 設計 |
| --- | --- | --- |
| VRF名 | 装置内の識別 | 全台で同じ名前。大文字統一 |
| RD | 重複アドレスを区別する番号 | ASN:番号。装置ごとに変えると経路を複数保持できる |
| RT | どのVRFに入れるかの印 | 同じ番号でexport/import |
| IF | VRFへの所属 | 1つのIFは1つのVRFだけ |
| アドレスファミリ | IPv4/IPv6の有効化 | 使わないものは定義しない |

```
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

**注意**: 既存のIFに vrf forwarding を設定すると、そのIFのIPアドレスが消える。遠隔作業では自分の接続が切れるため、コンソールか別経路から実施し、IPを再投入する手順を1つにまとめて流す

### address-family ipv4 を忘れると

部屋はできても、IPv4が使えません。口にIPを付けるときに、断られます。

## スライド6 機器の間も、部屋ごとに道を通す

### このページで言いたいこと

部屋は、その機器の中だけの物です。隣の機器は、こちらの部屋分けを知りません。だから、部屋ごとに別の通り道 (VLANやサブインターフェース) を作り、隣でも同じ部屋につなぎます。

### くわしい表・設定・補足 (パワポから移した物)

```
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

### 表の例

| 部屋 | L3SW-A | コア | L3SW-B | FW |
| --- | --- | --- | --- | --- |
| 業務 | ○ | ○ | ○ | ○ |
| 来客 | ○ | ○ | ○ | ○ |
| 工場 | ○ | ○ | (なし) | ○ |

空いている所が、わざとなのか、忘れたのかを、書き添えます。

## スライド7 部屋と部屋をつなぐ: 場所を1か所に絞る

### このページで言いたいこと

どこかでは、つなぐことになります。来客にもDNSは要り、工場のデータを業務で見たいこともあります。

### くわしい表・設定・補足 (パワポから移した物)

| 方法 | 内容 | 検査 | 向く場面 |
| --- | --- | --- | --- |
| **FWを経由** | 各VRFをFWの別ゾーンに接続 | あり | **標準。業務〜OTなど信頼度が違う場合** |
| 共有サービスVRF | DNS・DHCP・NTP等を専用VRFに置き、RTで一部だけ交換 | なし(ACL追加) | 信頼できる基盤サービス |
| 経路リーク(静的) | 次ホップを別VRFに向ける | なし | 少数の宛先、期間限定 |
| 経路リーク(BGP) | import/export mapで選択的に交換 | なし | 多数の経路、動的に変わる |
| 外部ループ配線 | 2ポートを物理的につなぐ | なし | 検証。本番では避ける |

- **FW側の構成**: FWもVRF(仮想ルータ)を持つなら、VRFごとにサブIFで接続し、FWで相互の経路を制御する
- **デフォルト経路**: 各VRFのデフォルトをFWへ向けると、VRF間もインターネットも同じ場所で検査できる
- **性能**: VRF間の通信がすべてFWに乗る。大容量のバックアップ通信などは別経路にする

### 直接つなぐ (リーク) の困る所

- だれが、何を通ったかが残らない。
- 1つの番号だけのつもりが、帰りの道のために、もう1つ教える。それを繰り返すうちに、ほとんど全部つながる。
- 経路表を見ても、なぜ見えるのかが分かりにくい。

### 頼まれたときの答え方

「できます」の前に、「何番のポートで、どちらから始める通信ですか」と聞きます。答えられる通信なら、門番 (FW) の規則として書けます。

## スライド8 共通の部屋だけを見せる設定

### いつ読むページか

DNSやDHCPを、複数の部屋から使わせたいときです。

### くわしい表・設定・補足 (パワポから移した物)

```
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

### 部屋どうしは、見えないまま

業務と来客の両方が「共通」とつながっても、業務と来客はつながりません。経路は、共通の部屋を通り抜けて伝わらないからです。

### VRF-Liteでも、BGPを動かす

1台の中で部屋の間の経路を渡すのに、BGPの仕組みを使います。隣の機器がいなくても、router bgp の設定が要ります。「BGPは使っていないのに、なぜ」と思ったら、このためです。

## スライド9 管理の部屋: 業務が壊れても、機器に入れる道を残す

### このページで言いたいこと

経路の設定をまちがえて、業務の通信が全部止まったとします。管理も同じ道を使っていると、直すための接続もできません。現地へ行くしかなくなります。

### くわしい表・設定・補足 (パワポから移した物)

```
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

### 書き忘れが起きやすい所

| 仕組み | 書き方の例 |
| --- | --- |
| 時刻 | ntp server vrf Mgmt-vrf 10.1.1.5 |
| ログ | logging host 10.1.1.6 vrf Mgmt-vrf |
| ファイルのコピー | copy tftp: flash: vrf Mgmt-vrf |
| 確認 | ping vrf Mgmt-vrf 10.1.1.5 |

書き方は、コマンドごとに少しずつ違います。「?」で確かめます。

### 管理の口は、速くない

ファームウェアの大きなファイルを送るときは、時間がかかります。作業の時間に入れておきます。

## スライド10 部屋が増えたら: 途中の機器に書かない方式へ

### いつ読むページか

部屋を増やす話が続き、設定の量がつらくなってきたときです。

### くわしい表・設定・補足 (パワポから移した物)

| 方式 | VRFの運び方 | 中継機器の設定 | 規模 | 必要な技術 |
| --- | --- | --- | --- | --- |
| VRF-Lite | VLAN/サブIFを1本ずつ | 全機器に必要 | 〜5VRF | OSPF/BGP |
| GRE/DMVPN + VRF | トンネルごとにVRF | 端だけ | WAN越し拠点 | GRE、IPsec |
| MPLS L3VPN | ラベル | 端(PE)だけ | 数百VRF | LDP/SR、MP-BGP |
| VXLAN EVPN | VNI | 端(リーフ)だけ | 数百VRF | MP-BGP EVPN |
| SD-Access | VXLAN+SGT | 端だけ(自動設定) | キャンパス | Catalyst Center、ISE |
| SD-WAN | サービスVPN番号 | エッジだけ | 多拠点 | コントローラ |

**設計**: WANがIP-VPNの場合、事業者側で複数VRFを契約するか、GRE/DMVPNで自前のVRFを通す。どちらかを決めないと、拠点で分離しても回線で合流してしまう

### 「端だけに書く」とは

途中の機器は、荷物に付いた札 (ラベルやVNI) だけを見て運びます。中の番号も、部屋の名前も知りません。新しい部屋を足しても、途中の機器は触りません。

それぞれの方式は、説明書55 (VXLANとEVPN) と、説明書60 (SD-Access) で説明します。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| EVPN | MACやIPの場所を、BGPで教え合う仕組み |
| VRF | 1台の中で、経路表を部屋ごとに分けること |

## スライド11 調べ方: 部屋の名前を付け忘れない

### このページで言いたいこと

VRFの障害調査で、一番多いまちがいは、**調べる側の打ち忘れ**です。

### くわしい表・設定・補足 (パワポから移した物)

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

### 口から部屋を探す

「このVLANは、どの部屋か」が分からないときは、次で見ます。

```
show vrf
show run interface Vlan50
```

show vrf には、部屋の名前と、入っている口の一覧が出ます。

### 引き継ぎに残すこと

確認コマンドの控えに、初めから vrf の名前を入れておきます。障害の夜に、思い出さなくて済みます。

## スライド12 部屋を分ける前に、自分へ問うこと



### くわしい表・設定・補足 (パワポから移した物)

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| VRF一覧 | 名前、番号、用途、範囲 | CORP10/GUEST50/OT70/MGMT |
| 分離の理由 | 信頼度、重複、規制 | OTは業務網から独立 |
| VRF間通信 | 経路、検査の場所 | FW経由、共有サービスのみ |
| WAN | VRFの運び方 | 拠点DMVPNで2VRF |
| 管理 | 管理VRFと対象サービス | SSH/SNMP/syslog/AAA/NTP |
| 容量 | 経路表、IF数、ライセンス | Network Advantage確認 |
| 分離試験 | 拒否の確認表 | 全組み合わせ |

### 参考規格・資料

- **RFC 4364**: BGP/MPLS IP VPN(RD・RTの定義)
- **Cisco**: VRF-lite / Easy Virtual Network設定ガイド
- **Cisco**: Catalyst 9000 IP Routing設定ガイド
- **NIST SP 800-82**: OT網の分離

### 使い方

部屋ごとに、次の4つを1行で書きます。

- 名前と、だれが使うか
- 使う番号の範囲
- 出口 (インターネット、WAN) はどこか
- 要る共通の物 (DNSなど) は、どう届くか

4つ目を忘れると、「部屋は分かれたが、名前が引けないので何も使えない」となります。

対応する機種と契約は、メーカーの資料で確かめます (要確認)。
