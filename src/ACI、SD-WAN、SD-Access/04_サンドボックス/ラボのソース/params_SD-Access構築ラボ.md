# SD-Access 構築ラボ — パラメーター(ラボ・スライド③・構築手順書・Excel で共通)

対象: Catalyst Center 2.3.7.6 (DN3-HW-APL-L) / ISE 3.3 patch 2 (SNS-3715-K9) / Catalyst 9000 (IOS XE)
テンプレート id: sdalabnew 「SD-Access 構築ラボ(一から・LAN Automation と ISE 連携・2.3.7)」
統合サンドボックスの SD-Access タブ = lab.html#k=sda (クラウド保存 data/users/<uid>/sb/sda/)

## 機器
| ホスト名 | 種類 | 役割 | 管理 IP | 備考 |
|---|---|---|---|---|
| CATC | Catalyst Center | SDN コントローラー | 10.10.100.10/24 gw .1 | admin / Lab#Admin2026(機器のパネルで初期設定) |
| ISE | ISE 3.3 | 認証・ポリシー | 10.10.100.20/24 gw .1 | admin / Lab#Admin2026 |
| SRV1 | サーバー | DNS | 10.10.100.30/24 gw .1 | |
| FUSION | C9407R(L3) | フュージョン(ファブリック外・設定済み/Phase 9 で VN の受け口を追加) | Lo0 10.10.255.254 | AS 65000 / DHCP サーバー(CORP_USERS, GUEST_USERS) |
| BORDER1 | C9407R(Catalyst 9400) | コントロールプレーン+ボーダー/シード(Primary) | Lo0 10.10.255.1/32 | Phase 1 で CLI |
| BORDER2 | C9407R | コントロールプレーン+ボーダー/シード(Peer) | Lo0 10.10.255.2/32 | Phase 1 で CLI |
| EDGE1 | C9300-48P ×2 スタック | エッジ(LAN Automation で参加) | Lo0 10.10.240.1/32 | 工場出荷 SN FOC2716Y0R2 |
| EDGE2 | C9300-48P ×2 スタック | エッジ(LAN Automation で参加) | Lo0 10.10.240.2/32 | 工場出荷 SN FOC2716Y0S9 |
| EMP-PC | PC | 社員(802.1X emp01) | DHCP 10.20.10.x | EDGE1 Gi1/0/1 |
| GST-PC | PC | ゲスト(802.1X guest01) | DHCP 10.20.20.x | EDGE1 Gi1/0/2 |
| CON-PC | PC | 委託先(802.1X con01) | DHCP 10.20.10.x | EDGE2 Gi1/0/1 |
| PRN1 | PC(プリンター) | MAB | DHCP 10.20.10.x | EDGE1 Gi1/0/3 |

## 配線
- FUSION Gi1/0/1 — BORDER1 Gi1/0/1 : 10.10.254.1/30 — 10.10.254.2/30(アンダーレイ・グローバル)
- FUSION Gi1/0/2 — BORDER1 Gi1/0/2 : トランク(ハンドオフ。VLAN/IP は Catalyst Center が生成)
- FUSION Gi1/0/3 — BORDER2 Gi1/0/1 : 10.10.254.5/30 — 10.10.254.6/30
- FUSION Gi1/0/4 — BORDER2 Gi1/0/2 : トランク(ハンドオフ)
- FUSION Gi1/0/5,6,7 — CATC, ISE, SRV1 (VLAN 100, Vlan100 10.10.100.1/24)
- BORDER1 Gi1/0/3 — EDGE1 Gi1/0/8 / BORDER1 Gi1/0/4 — EDGE2 Gi1/0/8
- BORDER2 Gi1/0/3 — EDGE1 Gi2/0/8 / BORDER2 Gi1/0/4 — EDGE2 Gi2/0/8(エッジのアップリンクはスタックの 1 台目・2 台目に分散)
- EDGE1 Gi1/0/1 EMP-PC, Gi1/0/2 GST-PC, Gi1/0/3 PRN1 / EDGE2 Gi1/0/1 CON-PC

## Phase 1 シード(BORDER1/2)の CLI
hostname / ip routing / username admin privilege 15 secret Lab#Admin2026 / enable secret Lab#Admin2026 /
ip domain-name lab.local / crypto key generate rsa modulus 2048 / ip ssh version 2 / line vty 0 4 → login local, transport input ssh /
snmp-server group DNAC v3 priv / snmp-server user dnac DNAC v3 auth sha Lab#Snmp2026 priv aes 128 Lab#Priv2026 /
interface Loopback0 ip 10.10.255.1(2)/32 / interface Gi1/0/1 no switchport, ip 10.10.254.2(6)/30 / ip route 0.0.0.0 0.0.0.0 10.10.254.1(5)
FUSION(設定済み): static 10.10.255.1/32→.2, 10.10.255.2/32→.6, 10.10.240.0/24→.2 と .6(ECMP)

## Phase 2 ISE
- 初期設定 admin / Lab#Admin2026、ERS(読み書き)を有効、pxGrid(Catalyst Center を承認)
- Identity Groups: EMPLOYEES / CONTRACTORS / GUESTS(ユーザー) , PRINTERS(エンドポイント)
- Users: emp01 / con01 / guest01(パスワード Lab#User2026)
- Endpoint: PRN1 の MAC → PRINTERS

## Phase 3 Catalyst Center
- 初期設定 admin / Lab#Admin2026
- System > Settings > Authentication and Policy Servers: ISE 10.10.100.20, Shared Secret Lab#Radius26, Username admin / Password Lab#Admin2026 → ISE で pxGrid 承認 → ACTIVE

## Phase 4 Design
- Network Hierarchy: Area JAPAN / Building TOKYO-HQ → Global/JAPAN/TOKYO-HQ
- Network Settings: AAA 10.10.100.20(ISE) / DHCP 10.10.100.1 / DNS 10.10.100.30
- Device Credentials: CLI admin / Lab#Admin2026, enable Lab#Admin2026, SNMPv3 dnac / auth Lab#Snmp2026 / priv Lab#Priv2026
- IP Address Pools:
  - LAN_POOL 10.10.240.0/24 種類 LAN(LAN Automation 用)
  - BORDER_HANDOFF 10.10.250.0/24 種類 Transit(IP トランジット)
  - CORP_USERS 10.20.10.0/24 GW 10.20.10.1 DHCP 10.10.100.1 DNS 10.10.100.30
  - GUEST_USERS 10.20.20.0/24 GW 10.20.20.1 DHCP 10.10.99.1(FUSION Loopback1 vrf GUEST)

## Phase 5 Discovery / Provision(シード)
- Discovery: 10.10.255.1 – 10.10.255.2 → BORDER1, BORDER2 Managed
- Provision → サイト Global/JAPAN/TOKYO-HQ

## Phase 6 LAN Automation
- Primary Site: Global/JAPAN/TOKYO-HQ / Primary Device: BORDER1(Gi1/0/3, Gi1/0/4) / Peer Device: BORDER2(Gi1/0/3, Gi1/0/4)
- Discovered Device Site: 同じ / Main IP Pool: LAN_POOL / IS-IS Domain Password: Lab#Isis2026 / Discovery Depth 2
- Hostname Map(シリアル,ホスト名): FOC2716Y0R2,EDGE1 / FOC2716Y0S9,EDGE2
- 割り当て: Loopback0 EDGE1 10.10.240.1 / EDGE2 10.10.240.2 ;
  p2p /31(シード側, エッジ側): B1-E1 .128/.129, B2-E1 .130/.131, B1-E2 .132/.133, B2-E2 .134/.135
- IS-IS: level-2-only, metric-style wide, domain-password, NET 49.0000.<Lo0 12 桁>.00、シードは default-information originate
- Stop → エッジを Provision(サイト)

## Phase 7 Policy
- Virtual Networks: CORP, GUEST
- Scalable Group 追加: Printers(SGT 20)
- Policy Matrix: Contractors → Employees = deny / Contractors → Printers = deny(既定 permit)→ Deploy

## Phase 8 Fabric
- Fabric Site: Global/JAPAN/TOKYO-HQ / 認証テンプレート Closed Authentication / VN: CORP, GUEST
- BORDER1, BORDER2: Control Plane + Border。Layer 3 Handoff: Local AS 65001 / Remote AS 65000 / IF Gi1/0/2 / Pool BORDER_HANDOFF
- EDGE1, EDGE2: Edge

## Phase 9 Host Onboarding / ISE 認可 / FUSION
- Anycast Gateways: CORP_USERS → CORP、GUEST_USERS → GUEST
- ISE 認可プロファイル: EMPLOYEE(VLAN CORP_USERS, SGT Employees) / CONTRACTOR(CORP_USERS, Contractors) / GUEST(GUEST_USERS, Guests) / PRINTER(CORP_USERS, Printers)
- ISE 認可ルール: EMPLOYEES→EMPLOYEE / CONTRACTORS→CONTRACTOR / GUESTS→GUEST / PRINTERS(エンドポイント)→PRINTER
- FUSION: ボーダーの生成設定に合わせて VLAN・SVI・vrf GUEST・BGP(AS 65000) を追加

## 確認
- EMP-PC → PRN1 ping OK / EMP-PC → SRV1 10.10.100.30 OK
- CON-PC → EMP-PC NG(SGACL) / CON-PC → PRN1 NG / GST-PC → CORP NG(別 VN)
- EDGE: show lisp session / show access-session / show cts role-based permissions / show isis neighbors

## 追加メモ
- シリアル: BORDER1 FXS2613Q1AB / BORDER2 FXS2613Q1AC / EDGE1 FOC2716Y0R2 / EDGE2 FOC2716Y0S9
- PRN1 の MAC: 52:54:00:DD:DD:15(ISE のエンドポイント)
- ハンドオフ(Catalyst Center が生成。VN の追加順 CORP→GUEST、ボーダーの追加順 BORDER1→BORDER2):
  BORDER1 CORP Vlan3001 10.10.250.1/30 ↔ FUSION .2 / GUEST Vlan3002 .5 ↔ .6
  BORDER2 CORP Vlan3003 .9 ↔ .10 / GUEST Vlan3004 .13 ↔ .14
