// Deck 3 part B: Phase 7〜9・最終確認・まとめ
const { MX, CW, TOP } = require('./lib');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  // ---------------- 06 Phase 7 ----------------
  d.section('06', 'Phase 7 Policy', 'VN とグループを作り、マトリクスで「通してはいけない組み合わせ」を決めます');

  S.steps('Phase 7 の手順', 'Policy のメニューで、VN → グループ → マトリクス → Deploy の順に進めます', [
    { head: 'Virtual Networks', body: 'CORP と GUEST を作る(この順番で。ハンドオフの番号に影響)' },
    { head: 'Scalable Groups', body: 'Printers(Tag 20)を追加。Employees(4)・Contractors(5)・Guests(6)は既定のものを使う' },
    { head: 'Default Policy', body: 'Permit IP のまま(空のセルは許可)' },
    { head: 'マトリクス', body: 'Contractors → Employees = Deny IP、Contractors → Printers = Deny IP' },
    { head: 'Deploy', body: 'ISE に書き込まれる。Policy の画面で Deployed になったことを確認' },
  ], { headW: 3.1, bs: 13 });

  s = d.content('Phase 7 で作るマトリクス', '縦 = 送信元、横 = 宛先。Deny は 2 セルだけです');
  {
    const g = ['Employees (4)', 'Contractors (5)', 'Guests (6)', 'Printers (20)'];
    const x0 = MX + 2.4, y0 = TOP + 0.55, cw = 1.6, ch = 0.66;
    d.text(s, '送信元 ↓ / 宛先 →', { x: MX, y: TOP, w: 2.3, h: 0.5, fontSize: 12, color: C.accent3 });
    g.forEach((n, i) => { d.node(s, n, { kind: 'sgt', x: x0 + i * (cw + 0.06), y: TOP, w: cw, h: 0.48, fontSize: 11.5 }); d.node(s, n, { kind: 'sgt', x: MX, y: y0 + i * (ch + 0.06), w: 2.3, h: ch, fontSize: 12 }); });
    const cell = { '1,0': 'Deny IP', '1,3': 'Deny IP' };
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = cell[r + ',' + c] || 'Permit'; d.tbox(s, v, { x: x0 + c * (cw + 0.06), y: y0 + r * (ch + 0.06), w: cw, h: ch, fill: v !== 'Permit' ? C.accent5 : C.background2, color: v !== 'Permit' ? C.background1 : C.accent3, fontSize: 12.5, bold: v !== 'Permit' }); }
    d.bullets(s, [
      { head: 'Guests', text: 'そもそも VN が別(GUEST)なので、マトリクス以前に CORP と通信できない' },
      { head: '戻りの通信', text: '社員 → 委託先も、返事(委託先 → 社員)が拒否されるので成り立たない' },
    ], { x: 9.85, y: TOP, w: 2.88, h: 3.6, fontSize: 12.5 });
    d.point(s, '確認(Phase 8 の後):エッジで show cts role-based permissions に 2 つの Deny が出ること');
  }

  // ---------------- 07 Phase 8 ----------------
  d.section('07', 'Phase 8 Fabric', 'ファブリックサイトを作り、ボーダーとエッジに役割を付けます');

  S.steps('Phase 8 の手順', 'Provision → Fabric Sites で、上から順に設定します', [
    { head: 'ファブリックサイト', body: 'Global/JAPAN/TOKYO-HQ をファブリックサイトにする(認証テンプレート:Closed Authentication)' },
    { head: 'Virtual Networks', body: 'CORP → GUEST の順にチェックして追加' },
    { head: 'BORDER1', body: '役割 Control Plane + Border → Layer 3 Handoff を保存' },
    { head: 'BORDER2', body: '同じく Control Plane + Border → Layer 3 Handoff を保存' },
    { head: 'EDGE1・EDGE2', body: '役割 Edge' },
  ], { headW: 3.1, bs: 13, point: '役割の順番は CP+ボーダー → エッジ。VN とボーダーの順番でハンドオフの VLAN・IP が決まります' });

  S.gui('ボーダーの Layer 3 Handoff', 'BORDER1・BORDER2 とも同じ値です', ['Provision', 'Fabric Sites', 'Border', '→', 'External Interface'], ['項目', '値', 'メモ'], [
    ['Local AS', '65001', 'ボーダーの BGP'],
    ['Transit(Remote)AS', '65000', 'FUSION の BGP'],
    ['External Interface', 'GigabitEthernet1/0/2', 'FUSION へのトランク'],
    ['Transit Pool', 'BORDER_HANDOFF(10.10.250.0/24)', 'VN ごとの /30 をここから'],
  ], { colW: [3.2, 4.6, 4.333], fs: 14, point: '保存すると VN ごとの VLAN・SVI・BGP がボーダーに入り、画面に割り当て結果の表が出ます(次のスライド)' });

  S.tbl('自動で割り当てられたハンドオフ', 'Phase 9 で FUSION 側をこの表に合わせて設定します', ['ボーダー', 'VN', 'VLAN', 'ボーダー側', 'FUSION 側', 'FUSION のポート'], [
    ['BORDER1', 'CORP', '3001', '10.10.250.1/30', '10.10.250.2(グローバル)', 'Gi1/0/2'],
    ['BORDER1', 'GUEST', '3002', '10.10.250.5/30', '10.10.250.6(vrf GUEST)', 'Gi1/0/2'],
    ['BORDER2', 'CORP', '3003', '10.10.250.9/30', '10.10.250.10(グローバル)', 'Gi1/0/4'],
    ['BORDER2', 'GUEST', '3004', '10.10.250.13/30', '10.10.250.14(vrf GUEST)', 'Gi1/0/4'],
  ], { colW: [1.7, 1.3, 1.1, 2.4, 3.3, 2.333], fs: 14, point: 'BORDER の生成設定は show running-config | section bgp で確認できます' });

  S.cli('Phase 8 の確認', 'エッジと CP の間に LISP のセッションができ、ポリシーがダウンロードされます',
    'EDGE1#show lisp session\nSessions for VRF default, total: 2, established: 2\nPeer                 State   Up/Down    In/Out   Users\n10.10.255.1:4342     Up      00:00:00   28/25    6\n10.10.255.2:4342     Up      00:00:00   45/42    6\n\nEDGE1#show vrf\n  Name     Default RD   Protocols   Interfaces\n  CORP     1:4099       ipv4\n  GUEST    1:4100       ipv4\n\nEDGE1#show cts role-based permissions\nIPv4 Role-based permissions default:\n        Permit IP-00\nfrom group 5:Contractors to group 4:Employees:\n        Deny IP-00\nfrom group 5:Contractors to group 20:Printers:\n        Deny IP-00',
    [
      { head: 'lisp session', text: 'CP の BORDER1・2 と Up' },
      { head: 'vrf', text: 'VN が VRF として作られた(SVI は Phase 9 で)' },
      { head: 'permissions', text: 'Phase 7 のマトリクスが届いている' },
    ], { label: 'EDGE1', cfs: 11 });

  // ---------------- 08 Phase 9 ----------------
  d.section('08', 'Phase 9 端末と外部接続', 'ゲートウェイを作り、ISE で認可を返し、FUSION で外とつなぎます');

  S.gui('Host Onboarding(エニーキャストゲートウェイ)', 'IP プールを VN に割り当てると、全エッジに SVI ができます', ['Provision', 'Host Onboarding', '→', 'Add'], ['Virtual Network', 'IP Pool', '作られる SVI(全エッジ)'], [
    ['CORP', 'CORP_USERS', 'Vlan1021 10.20.10.1/24・ip helper-address 10.10.100.1'],
    ['GUEST', 'GUEST_USERS', 'Vlan1022 10.20.20.1/24・ip helper-address 10.10.99.1'],
  ], { colW: [2.6, 2.8, 6.733], fs: 14, point: 'この時点ではまだ端末は通信できません(ISE が VLAN と SGT を返していない)。次に ISE の認可を作ります' });

  S.tbl('ISE の認可プロファイルとルール', 'ISE:Policy → Policy Elements → Authorization Profiles / Policy Sets → Default → Authorization Policy', ['ルール(条件)', 'プロファイル', 'VLAN(名前)', 'Security Group'], [
    ['Employees(IdentityGroup EMPLOYEES)', 'EMPLOYEE', 'CORP_USERS', 'Employees'],
    ['Contractors(IdentityGroup CONTRACTORS)', 'CONTRACTOR', 'CORP_USERS', 'Contractors'],
    ['Guests(IdentityGroup GUESTS)', 'GUEST', 'GUEST_USERS', 'Guests'],
    ['Printers(EndPoint IdentityGroup PRINTERS)', 'PRINTER', 'CORP_USERS', 'Printers'],
  ], { colW: [4.6, 2.3, 2.6, 2.633], fs: 13.5, point: 'ルールを保存すると、ラボの端末は自動で認証し直して VLAN と SGT を受け取ります(show access-session で確認)' });

  s = d.content('FUSION の設定(VN の受け口)', 'ボーダーが作ったハンドオフに合わせて、FUSION に VLAN・SVI・BGP を入れます(enable のパスワードは Lab#Admin2026)');
  d.codeBox(s, 'configure terminal\nvlan 3001-3004\ninterface GigabitEthernet1/0/2\n switchport mode trunk\n switchport trunk allowed vlan 3001,3002\ninterface GigabitEthernet1/0/4\n switchport mode trunk\n switchport trunk allowed vlan 3003,3004\ninterface Vlan3001\n ip address 10.10.250.2 255.255.255.252\ninterface Vlan3002\n vrf forwarding GUEST\n ip address 10.10.250.6 255.255.255.252\ninterface Vlan3003\n ip address 10.10.250.10 255.255.255.252\ninterface Vlan3004\n vrf forwarding GUEST\n ip address 10.10.250.14 255.255.255.252',
    { x: MX, y: TOP, w: 5.95, h: 4.05, label: '① VLAN・トランク・SVI', fontSize: 10.5 });
  d.codeBox(s, 'router bgp 65000\n bgp router-id 10.10.255.254\n neighbor 10.10.250.1 remote-as 65001\n neighbor 10.10.250.9 remote-as 65001\n network 10.10.100.0 mask 255.255.255.0\n address-family ipv4 vrf GUEST\n  network 10.10.99.1 mask 255.255.255.255\n  neighbor 10.10.250.5 remote-as 65001\n  neighbor 10.10.250.5 activate\n  neighbor 10.10.250.13 remote-as 65001\n  neighbor 10.10.250.13 activate\n  exit-address-family\nend',
    { x: MX + 6.18, y: TOP, w: 5.953, h: 4.05, label: '② BGP(CORP はグローバル、GUEST は vrf GUEST)', fontSize: 10.5 });
  d.point(s, 'network で共有サービスと GUEST の DHCP をファブリックへ広告。設定後、各 PC のコンソールで ipconfig /renew(実機では SVI の no shutdown も)');

  S.cli('Phase 9 の確認', 'BGP が確立し、PC が ipconfig /renew でアドレスを取り、VLAN と SGT を受け取っていれば完成です',
    'FUSION#show ip bgp summary\nNeighbor      V    AS  ... Up/Down  State/PfxRcd\n10.10.250.1   4 65001 ... 00:44:43        1\n10.10.250.9   4 65001 ... 00:43:51        1\n\nFUSION#show ip route bgp\nB  10.20.10.0/24 [20/0] via 10.10.250.1\n\nEDGE1#show access-session\nInterface  MAC Address     Method  Status\nGi1/0/1    5254.00c8.ee1f  dot1x   Auth\nGi1/0/2    5254.009b.bc43  dot1x   Auth\nGi1/0/3    5254.00dd.dd15  mab     Auth\n\nEDGE1#show cts role-based sgt-map all\nIP Address     SGT   Source\n10.20.10.11    4     LOCAL\n10.20.10.13    20    LOCAL\n10.20.20.11    6     LOCAL',
    [
      { head: 'BGP', text: 'ボーダー 2 台と確立(GUEST は vrf 側で確認)' },
      { head: '経路', text: 'CORP_USERS が BGP で届いている' },
      { head: 'access-session', text: 'PC は dot1x、プリンターは mab で Auth' },
      { head: 'sgt-map', text: '社員 4、プリンター 20、ゲスト 6' },
    ], { label: 'FUSION / EDGE1', cfs: 10.5 });

  // ---------------- 09 最終確認 ----------------
  d.section('09', '最終確認とトラブルシュート', '通信テストで「通るべきものが通り、止めるべきものが止まる」ことを確かめます');

  S.tbl('最終確認:通信テスト', '端末のパネルから ping で確認します。NG の行も「期待どおり」です', ['送信元', '宛先', '結果', '理由'], [
    ['EMP-PC', 'PRN1', 'OK', '同じ VN、Employees → Printers は許可'],
    ['EMP-PC', 'SRV1(10.10.100.30)', 'OK', 'ボーダー → FUSION 経由で共有サービスへ'],
    ['GST-PC', 'FUSION 10.10.99.1', 'OK', 'GUEST の VN から GUEST の DHCP へ'],
    ['CON-PC', 'EMP-PC', 'NG', 'Contractors → Employees が Deny'],
    ['CON-PC', 'PRN1', 'NG', 'Contractors → Printers が Deny'],
    ['EMP-PC', 'CON-PC', 'NG', '戻りの通信(Contractors → Employees)が Deny'],
    ['GST-PC', 'EMP-PC', 'NG', 'VN が違う(GUEST と CORP)'],
  ], { colW: [1.8, 3.0, 1.2, 6.133], fs: 13.5, point: 'ラボの制限:同じエッジにつながる端末どうしの SGACL は再現していません(テストは別のエッジの組み合わせで確認します)' });

  S.tbl('Phase ごとのよくあるトラブル', '症状が出たら、その Phase の確認に戻ります', ['Phase', '症状', 'よくある原因と対処'], [
    ['1', 'CATC から Loopback0 に届かない', 'Gi1/0/1 の IP・no shutdown・既定ルートの打ち間違い'],
    ['3', 'ISE が ACTIVE にならない', 'ISE の ERS が無効 / admin のパスワード違い / pxGrid を承認していない'],
    ['5', 'Managed にならない', 'Design の認証情報とシードの username・SNMPv3 が違う'],
    ['6', 'エッジが見つからない', 'シードのポートの選び忘れ(Gi1/0/3・1/0/4 の両方)/ LAN のプールの Type'],
    ['8', 'LISP セッションが Up しない', 'エッジを Provision していない / CP より先にエッジを追加'],
    ['9', '端末が Auth にならない', 'ISE のルールの条件(グループ)・プロファイルの VLAN 名の打ち間違い'],
    ['9', 'SRV1・DHCP に届かない', 'FUSION の VLAN・vrf・BGP の不足、ハンドオフの番号違い'],
  ], { colW: [1.0, 3.6, 7.533], fs: 12.5 });

  S.steps('調べる順番', '下の層から順に確認すると、原因に早くたどり着けます', [
    { head: 'アンダーレイ', body: 'show isis neighbors / ping <相手の Loopback0> source Loopback0' },
    { head: 'コントロールプレーン', body: 'show lisp session / CP で show lisp instance-id 4099 ipv4 server' },
    { head: '認証', body: 'show access-session interface … details / ISE の Live Logs' },
    { head: 'ポリシー', body: 'show cts role-based permissions / sgt-map all' },
    { head: '外部', body: 'ボーダー・FUSION で show ip bgp summary / show ip route vrf CORP' },
  ], { headW: 3.2, bs: 13 });

  // ---------------- 10 まとめ ----------------
  d.section('10', 'まとめ', 'Phase の流れを振り返り、ラボで実際に動かしてみよう');

  S.tbl('構築の Phase の振り返り', '', ['Phase', 'やったこと', '確認'], [
    ['1', 'シードに Loopback0・リンク・既定ルート・SSH・SNMPv3', 'CATC から Loopback0 に届く'],
    ['2〜3', 'ISE の ERS・グループ・ユーザー、Catalyst Center と連携', 'ACTIVE'],
    ['4', 'サイト・共通設定・認証情報・IP プール 4 つ', 'プールの Type(LAN・Transit・Generic)'],
    ['5〜6', 'シードの Discovery・Provision、LAN Automation、エッジの Provision', 'show isis neighbors'],
    ['7', 'VN・Printers・マトリクス・Deploy', 'show cts role-based permissions'],
    ['8', 'ファブリックサイト・CP+ボーダー(ハンドオフ)・エッジ', 'show lisp session'],
    ['9', 'Host Onboarding・ISE 認可・FUSION の BGP', '通信テスト'],
  ], { colW: [1.2, 6.8, 4.133], fs: 13 });

  S.cards('まとめ', 'この資料で押さえたこと', [
    { num: 1, head: '手で設定するのは 2 か所', body: 'シード(最小限)とファブリックの外(FUSION)だけ' },
    { num: 2, head: 'ISE 連携が先', body: 'ACTIVE にしてから Policy。グループとマトリクスは Catalyst Center で' },
    { num: 3, head: 'アンダーレイは自動', body: 'LAN Automation で PnP・Loopback0・/31・IS-IS' },
    { num: 4, head: '順番が値を決める', body: 'VN とボーダーの追加順でハンドオフの VLAN・IP が決まる' },
    { num: 5, head: '端末は ISE が決める', body: '認可プロファイルの VLAN 名と SGT で、どこにつないでも同じ扱い' },
    { num: 6, head: '確認は下から', body: 'IS-IS → LISP → 認証 → SGACL → BGP' },
  ], { cols: 3, bs: 13 });

  d.end('おつかれさまでした', [
    '統合サンドボックスの「SD-Access」タブで、構築ラボを一から動かしてみましょう',
    '手順は 構築手順書(PDF)、1 行ずつの操作は 詳細手順書(Excel)',
    '値は パラメータシート(Excel)にまとめています',
  ]);
};
