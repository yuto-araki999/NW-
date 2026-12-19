// 仮想サーバー編 ③ 作り方（基盤設計・VM構築・運用）
const { seriesMap } = require("./common");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "仮想サーバー編 ③",
    title: "仮想基盤とVMの作り方",
    subtitle: "基盤設計・VM構築・運用 ── ホストのサイジング、ESXi・KVM・Hyper-Vでの構築、テンプレートによる量産、テストと運用まで",
  });

  s = D.slide("このシリーズの全体像", "仮想編③は**物理編③の延長**。違うのは「基盤を作る」工程と「VMを量産する」工程が加わること");
  await seriesMap(D, s, "v3");

  s = D.slide("全体の流れ：基盤とVMの2段構え", "まず**仮想化基盤（ホスト・ストレージ・NW）**を作り、その上で**VMを量産**する。VMの中は物理編③と同じ",
    "仮想化基盤は一度作ると多くのVMが長く乗り続けるため、後から変えにくい。ホストの台数・ネットワークの分け方・データストアの構成は、将来のVM増加も見込んで設計する。VMの中のOS設定やミドルウェア構築は、物理編③の手順をそのまま使える。");
  D.text(s, "基盤", { x: 0.6, y: 1.9, w: 1.0, h: 0.5, size: 18, bold: true, color: "accent1", margin: 0 });
  await D.flow(s, [
    { t: "要件の整理", d: "載せるVMの一覧と将来の増加", color: "accent1" },
    { t: "基盤設計", d: "ホスト台数・ストレージ・NW・VLAN", color: "accent1" },
    { t: "ESXi等の導入", d: "BIOS設定→ハイパーバイザーのインストール", color: "accent1" },
    { t: "クラスタ化", d: "管理サーバー・HA・DRS・データストア", color: "accent1" },
    { t: "基盤テスト", d: "vMotion・HA・冗長の試験", color: "accent1" },
  ], { x: 1.6, y: 1.85, w: 11.13, h: 2.1, size: 12, gap: 0.26, titleH: 0.42 });
  D.text(s, "VM", { x: 0.6, y: 4.45, w: 1.0, h: 0.5, size: 18, bold: true, color: "accent2", margin: 0 });
  await D.flow(s, [
    { t: "VM設計", d: "vCPU・メモリ・ディスク・NW", color: "accent2" },
    { t: "テンプレート", d: "共通設定済みのひな形", color: "accent2" },
    { t: "VM作成", d: "テンプレートから展開", color: "accent2" },
    { t: "ゲスト構築", d: "OS初期設定・ミドル（物理編③）", color: "accent2" },
    { t: "テスト・運用", d: "スナップショット・監視・バックアップ", color: "accent2" },
  ], { x: 1.6, y: 4.4, w: 11.13, h: 2.1, size: 12, gap: 0.26, titleH: 0.42 });
  D.line(s, 7.15, 3.95, 7.15, 4.4, { color: "accent3", width: 2 });
  D.text(s, "基盤ができたらVMを載せる", { x: 7.3, y: 3.98, w: 3.5, h: 0.4, size: 12, bold: true, color: "accent3", margin: 0 });

  // ========== 1 ==========
  D.section("1", "仮想化基盤の設計", "「何台のホストで、どのストレージに、どのネットワークで」を、載せるVMから逆算して決める");

  s = D.slide("要件の整理：載せるVMの一覧から始める", "基盤の設計は**VM一覧（どんなVMを何台載せるか）**が出発点。将来の増加分も見込む",
    "VMのスペックは、既存システムの実績値（CPU使用率・メモリ使用量・ディスク使用量）から見積もるのが確実。新規システムなら、ミドルウェアやアプリの推奨値を参考にする。重要度（HAの再起動優先度やバックアップの頻度）もこの段階で決めておくと、後の設計がぶれない。");
  D.table(s, [
    ["VM名", "役割", "台数", "vCPU", "メモリ", "ディスク", "重要度"],
    ["web01-02", "Webサーバー", "2", "2", "4GB", "40GB", "高"],
    ["ap01-02", "APサーバー", "2", "4", "8GB", "60GB", "高"],
    ["db01-02", "DBサーバー", "2", "8", "32GB", "600GB", "最高"],
    ["ad01-02", "AD・DNS", "2", "2", "8GB", "60GB", "最高"],
    ["mon01", "監視（Zabbix）", "1", "4", "8GB", "200GB", "中"],
    ["bk01", "バックアップ管理", "1", "4", "16GB", "100GB", "中"],
    ["その他（業務・検証）", "", "20", "計 60", "計 360GB", "計 4.0TB", "低〜中"],
    [{ t: "合計", b: true }, "", { t: "30台", b: true }, { t: "約120", b: true }, { t: "約640GB", b: true }, { t: "約6TB", b: true }, ""],
  ], { x: 0.6, y: 1.85, w: 8.4, colW: [2.0, 1.9, 0.75, 0.9, 1.05, 1.0, 0.8], size: 13, rowH: 0.52, boldFirst: true });
  await D.cards(s, [
    { title: "実績値で見積もる", body: "既存なら監視のグラフ（ピーク時）から。新規ならミドルウェアの推奨値", color: "accent1" },
    { title: "増加分を見込む", body: "3〜5年の利用を前提に、VM台数・データ量の伸びを足す", color: "accent2" },
    { title: "重要度を決める", body: "HAの再起動順、バックアップ頻度、置くデータストアに効く", color: "accent5" },
  ], { x: 9.3, y: 1.85, w: 3.43, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("ホストのサイジング（N+1）", "必要な台数を計算し、**1台壊れても残りで全VMを動かせる**ように1台足す（N+1）",
    "HAでVMを再起動するには、残ったホストに空きが必要。N+1の考え方では、必要台数Nに1台を加えておく。ハイパーバイザー自身もメモリを使うため、ホストの物理メモリの全量をVMに使えるわけではない（ここでは9割で計算）。CPUは一般的な業務VMを想定して vCPU：物理コア ＝ 3：1 で見積もっている。");
  const steps = [
    ["前提", "ホスト1台＝16コア×2CPU＝32コア、メモリ512GB", "VMの合計：vCPU 120、メモリ 640GB（＋3年で30%増）"],
    ["CPU", "120 × 1.3 ＝ 156 vCPU ÷ 3（比率3：1）＝ 52コア", "52 ÷ 32 ＝ 1.6 → 2台"],
    ["メモリ", "640GB × 1.3 ＝ 832GB ÷（512GB × 0.9）", "832 ÷ 460 ＝ 1.8 → 2台"],
    ["N+1", "CPU・メモリの多い方（2台）＋ 1台", "→ 3台構成"],
  ];
  steps.forEach(([t, a, b], i) => {
    const y = 1.9 + i * 0.95;
    const c = ["accent3", "accent1", "accent2", "accent4"][i];
    D.chip(s, 0.6, y, 1.4, 0.8, t, c, { size: 16 });
    D.box(s, 2.15, y, 5.9, 0.8, a, { fill: "bg2", size: 14, align: "left", margin: [0.04, 0.15, 0.04, 0.15] });
    D.box(s, 8.2, y, 4.53, 0.8, b, { fill: i === 3 ? "accent4" : "bg1", line: c, color: i === 3 ? "bg1" : c, bold: true, size: 15 });
  });
  await D.callout(s, "**本番のメモリはオーバーコミットしない**前提で計算する。CPUは比率でオーバーコミットしてよいが、DBなど重要VMは 1：1 に近づける", { x: 0.6, y: 5.85, w: 12.13, h: 1.0, kind: "point", size: 14 });

  s = D.slide("ストレージの設計", "容量は**VMのディスク＋スナップショット＋スワップ＋空き**で考える。性能は**IOPSとレイテンシ**で分ける",
    "VMの電源を入れると、メモリ予約をしていない分の大きさのスワップファイル（.vswp）がデータストアに作られる。シンプロビジョニングを使う場合は割り当ての合計ではなく実使用量の伸びで見積もり、データストアの使用率を常時監視する。DBのように遅延に敏感なVMは、別のデータストア（速いSSD・別のRAIDグループ）に分ける。");
  D.rect(s, 0.6, 1.85, 6.0, 5.0, { fill: "bg2", round: true });
  D.text(s, "容量の見積もり例", { x: 0.8, y: 1.95, w: 5.6, h: 0.4, size: 16, bold: true, margin: 0 });
  const cap = [["VMのディスク合計", "6.0TB"], ["＋ スナップショット・作業用の余裕（10%）", "0.6TB"], ["＋ スワップ（メモリ 640GB、予約なし分）", "0.64TB"], ["÷ 0.75（空き25%を残す）", "≒ 9.7TB"]];
  cap.forEach(([a, b], i) => {
    const y = 2.5 + i * 0.85;
    D.text(s, a, { x: 0.8, y, w: 3.6, h: 0.7, size: 13, bold: i === 3, valign: "middle", margin: 0 });
    D.box(s, 4.5, y, 1.9, 0.7, b, { fill: i === 3 ? "accent1" : "bg1", line: "accent1", color: i === 3 ? "bg1" : "accent1", bold: true, size: 15 });
  });
  D.text(s, "▶ 実効 10TB 以上のストレージを用意", { x: 0.8, y: 5.95, w: 5.6, h: 0.5, size: 15, bold: true, color: "accent2", margin: 0 });
  D.table(s, [
    ["決めること", "例"],
    ["方式", "iSCSI SAN（中規模）／ FC（大規模）／ NFS ／ vSAN（HCI）"],
    ["データストアの分け方", "DS-GEN01（一般VM）、DS-DB01（DB専用・低遅延）"],
    ["1つの大きさ", "数TB程度に分け、障害時の影響と運用のしやすさを両立"],
    ["プロビジョニング", "一般VMはシン、DBのデータ・ログはシック（Eager）"],
    ["監視", "使用率 80%で警告、90%で重大。レイテンシも監視"],
    ["経路", "マルチパス（2経路以上）、iSCSIは専用VLAN・専用NIC"],
  ], { x: 6.9, y: 1.85, w: 5.83, colW: [1.9, 3.93], size: 12, rowH: 0.7, boldFirst: true });

  s = D.slide("ネットワークの設計", "通信の**種類ごとにVLANを分け**、物理NICを用途で振り分ける。どのNICが1本壊れても全部の通信が続くように",
    "vMotionは大量のメモリを短時間で転送するため、業務の通信に影響しないよう専用のVLANにし、10Gbps以上を確保する。iSCSIはストレージへのI/Oそのものなので、遅延や輻輳を避けるため専用のVLAN・NICにする。管理用のネットワーク（ESXiの管理・vCenter・BMC）は、業務ネットワークから直接届かないように分ける。");
  D.table(s, [
    ["通信の種類", "VLAN", "サブネット", "ESXi側", "アップリンク"],
    ["管理", "99", "192.168.99.0/24", "vmk0", "vmnic0・1"],
    ["vMotion", "98", "192.168.98.0/24", "vmk1", "vmnic0・1"],
    ["iSCSI", "97", "192.168.97.0/24", "vmk2・3", "vmnic2・3"],
    ["VM：Web", "10", "192.168.10.0/24", "PG", "vmnic2・3"],
    ["VM：DB", "20", "192.168.20.0/24", "PG", "vmnic2・3"],
  ], { x: 0.6, y: 1.85, w: 7.6, colW: [1.7, 0.8, 2.2, 1.2, 1.7], size: 13, rowH: 0.52 });
  D.rect(s, 8.5, 1.85, 4.23, 3.3, { fill: "bg2", round: true });
  D.text(s, "ESXiホスト（NIC×4）", { x: 8.65, y: 1.92, w: 4, h: 0.35, size: 13, bold: true, margin: 0 });
  D.box(s, 8.65, 2.35, 3.95, 0.75, "vSwitch0：管理・vMotion", { fill: "accent5", color: "bg1", bold: true, size: 12 });
  D.box(s, 8.65, 3.25, 3.95, 0.75, "vSwitch1：VM・iSCSI", { fill: "accent1", color: "bg1", bold: true, size: 12 });
  ["vmnic0", "vmnic1", "vmnic2", "vmnic3"].forEach((n, i) => D.chip(s, 8.65 + i * 1.0, 4.2, 0.92, 0.45, n, "text2", { size: 10 }));
  D.text(s, "0・2 → SW1、1・3 → SW2 に分けて挿す", { x: 8.65, y: 4.7, w: 4.0, h: 0.35, size: 12, bold: true, color: "accent1", margin: 0 });
  await D.cards(s, [
    { title: "物理スイッチ側", body: "ESXi向けポートはトランク＋必要なVLANだけ許可＋portfast edge trunk（仮想編②）", color: "accent2" },
    { title: "MTU", body: "iSCSI・vMotionでジャンボフレーム（9000）を使うなら、経路上の全機器でそろえる", color: "accent4" },
    { title: "チーミング", body: "既定の「発信元の仮想ポートID」なら物理側にEtherChannel不要", color: "accent5" },
  ], { x: 0.6, y: 5.35, w: 12.13, h: 1.5, cols: 3, size: 12, titleSize: 14 });

  s = D.slide("基盤のパラメータシートの例", "物理編③と同じく、**すべての設定値を表に**。ホストは3台分を横に並べると抜け漏れに気づきやすい");
  D.table(s, [
    ["項目", "esx01", "esx02", "esx03"],
    ["BMC", "192.168.99.11", "192.168.99.12", "192.168.99.13"],
    ["管理（vmk0）", "192.168.99.21", "192.168.99.22", "192.168.99.23"],
    ["vMotion（vmk1）", "192.168.98.21", "192.168.98.22", "192.168.98.23"],
    ["iSCSI（vmk2 / vmk3）", "192.168.97.21 / .31", "192.168.97.22 / .32", "192.168.97.23 / .33"],
    [{ t: "共通項目", fill: "accent1", fillT: 85, b: true }, { t: "設定値", fill: "accent1", fillT: 85, b: true, colspan: 3 }],
    ["ハイパーバイザー", { t: "VMware ESXi 8.0（各ホスト共通のビルド）", colspan: 3 }],
    ["DNS / NTP", { t: "192.168.10.53、192.168.10.54 ／ 192.168.10.123", colspan: 3 }],
    ["管理サーバー", { t: "vCenter：vc01（192.168.99.20）", colspan: 3 }],
    ["クラスタ", { t: "CL-PROD：HA 有効（許容するホスト障害 1）、DRS 完全自動化、EVC 有効", colspan: 3 }],
    ["データストア", { t: "DS-GEN01（6TB・シン中心）、DS-DB01（4TB・低遅延）", colspan: 3 }],
    ["SSH / ロックダウン", { t: "SSH 無効（作業時のみ一時的に有効）、ロックダウンモード：標準", colspan: 3 }],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 3.18, 3.18, 3.17], size: 13, rowH: 0.42, firstColFill: "accent1", firstColT: 88 });

  // ========== 2 ==========
  D.section("2", "仮想化基盤の構築", "VMware vSphere を例に流れをつかみ、KVM・Hyper-V ではどう書くかも並べて見る");

  s = D.slide("構築ステップ（vSphere の例）", "物理作業（物理編③）の後は、**ESXi → 管理サーバー → クラスタ → NW・ストレージ → テンプレート**の順");
  await D.steps(s, [
    { t: "ハードウェア準備", d: "BIOS：VT-x / VT-d 有効、電源はパフォーマンス重視。メーカーの互換性リスト（HCL）を確認" },
    { t: "ESXiインストール", d: "BMCの仮想メディアでISOを起動し、起動用のSSD（M.2 など）へ" },
    { t: "管理ネットワーク", d: "コンソール画面（DCUI）でNIC選択・VLAN・IP・DNS・ホスト名を設定" },
    { t: "ホストの初期設定", d: "Host Client（ブラウザ）でNTP、SSH無効化、ライセンス、パスワードポリシー" },
    { t: "vCenter の展開", d: "vCenter Server Appliance（VM）を展開し、データセンター・クラスタを作成、ホストを追加" },
    { t: "NWとストレージ", d: "仮想スイッチ・ポートグループ・VMkernel、iSCSI接続とデータストア作成" },
    { t: "HA / DRS の有効化", d: "アドミッションコントロール、再起動の優先度、DRSの自動化レベル" },
    { t: "テンプレート作成", d: "OS・共通設定済みのVMをテンプレート化（このあとVMを量産）" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.55, gap: 0.08, titleW: 2.6, size: 13 });

  s = D.slide("ESXi の導入と初期設定", "最初はコンソール画面（DCUI）で**管理ネットワーク**だけ設定し、あとはブラウザやコマンドで行う",
    "DCUIではF2キーでシステムのカスタマイズ画面に入り、Configure Management Networkで管理用のNIC・VLAN・IPアドレス・DNS・ホスト名を設定する。Test Management Networkでゲートウェイや DNS への到達を確認できる。SSHやESXi Shellは作業時だけ有効にし、終わったら無効に戻す。");
  await D.flow(s, [
    { t: "DCUI（F2）", d: "Configure Management Network：NIC・VLAN 99・IP・DNS・ホスト名" },
    { t: "Test Management Network", d: "GW・DNS への ping と名前解決を確認" },
    { t: "Host Client", d: "https://192.168.99.21/ui で NTP・サービス・ライセンス" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 1.85, size: 13, gap: 0.3, titleH: 0.42 });
  D.code(s, "# ESXi Shell / SSH で（作業時のみ有効化）\nesxcli system hostname set --fqdn=esx01.corp.example.local\nesxcli network ip interface ipv4 get              # vmk0 のIPを確認\nesxcli network ip dns server add --server=192.168.10.53\nesxcli system ntp set -s 192.168.10.123 -e true    # 7.0U1 以降\nesxcli system ntp get\nesxcli hardware cpu global get                     # CPU・HT の状態\nesxcli storage core device list | grep -i display  # 見えているディスク\nvim-cmd vmsvc/getallvms                            # このホストのVM一覧", { x: 0.6, y: 3.9, w: 12.13, h: 2.95, size: 13, title: "esxcli でよく使う確認・設定" });

  s = D.slide("ネットワークとストレージの作成", "画面（vCenter）でもコマンドでも同じことができる。**手順書にはコマンドで残す**と再現しやすい",
    "VMkernelポートにはサービスのタグ（管理・vMotion など）を付けて用途を指定する。iSCSIはソフトウェアiSCSIアダプターを有効にし、ターゲット（ストレージ装置）のアドレスを登録して再スキャンすると、LUNがデバイスとして見える。データストア（VMFS）の作成は画面から行うのが一般的。");
  D.code(s, "# 仮想スイッチとアップリンク\nesxcli network vswitch standard add -v vSwitch1\nesxcli network vswitch standard uplink add -u vmnic2 -v vSwitch1\nesxcli network vswitch standard uplink add -u vmnic3 -v vSwitch1\n\n# VM用ポートグループ（VLAN 10）\nesxcli network vswitch standard portgroup add -p VM-VLAN10 -v vSwitch1\nesxcli network vswitch standard portgroup set -p VM-VLAN10 --vlan-id 10\n\n# vMotion 用 VMkernel（vSwitch0 に PG vMotion を作成済みとして）\nesxcli network ip interface add -i vmk1 -p vMotion\nesxcli network ip interface ipv4 set -i vmk1 -t static \\\n  -I 192.168.98.21 -N 255.255.255.0\nesxcli network ip interface tag add -i vmk1 -t VMotion", { x: 0.6, y: 1.85, w: 7.0, h: 5.0, size: 12, title: "ネットワーク" });
  D.code(s, "# ソフトウェア iSCSI\nesxcli iscsi software set -e true\nesxcli iscsi adapter list          # vmhba64 など\nesxcli iscsi adapter discovery \\\n  sendtarget add -A vmhba64 \\\n  -a 192.168.97.10:3260\nesxcli storage core adapter rescan --all\nesxcli storage core path list      # 経路が2本あるか\n\n# データストア作成は画面で\n# 新しいデータストア → VMFS → LUN を選択", { x: 7.9, y: 1.85, w: 4.83, h: 5.0, size: 12, title: "ストレージ（iSCSI）" });

  s = D.slide("vCenter とクラスタの設定", "クラスタの設定は**壊れたときの動き**を決めるもの。既定値のままにせず、要件に合わせて意図して決める",
    "アドミッションコントロールは、HAでVMを再起動するための空きを常に残すための仕組み。「許容するホスト障害数1」にすると、1台分の資源が予約され、それを超えるVMの電源投入が拒否される。分離応答は、ホストが管理ネットワークから切り離されたときにVMをどうするかの設定で、ストレージの構成に合わせて選ぶ。");
  D.table(s, [
    ["設定", "選択肢・推奨例", "意味"],
    ["HA：ホストの監視", "有効", "ホストの故障を検知してVMを他ホストで再起動"],
    ["HA：アドミッションコントロール", "許容するホスト障害数 1（N+1）", "1台壊れても再起動できる空きを常に確保"],
    ["HA：VMの再起動優先度", "AD・DB＝高、AP＝中、Web＝低", "依存される側から先に起動させる"],
    ["HA：データストアハートビート", "2つ以上のデータストア", "管理NWが切れても生存を判断できる"],
    ["HA：分離応答", "無効 / シャットダウン / 電源オフ", "管理NWから孤立したホストのVMの扱い"],
    ["DRS：自動化レベル", "完全自動化（しきい値は標準）", "負荷の偏りをvMotionで自動調整"],
    ["DRS：ルール", "web01 と web02 は別ホスト（非アフィニティ）", "冗長ペアが同じホストに載らないように"],
    ["EVC", "クラスタ内で最も古いCPU世代", "世代の違うホスト間でもvMotionできる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.4, 4.3, 4.43], size: 13, rowH: 0.55, boldFirst: true });

  s = D.slide("KVM（Rocky Linux）で作る", "Rocky Linux に**パッケージを入れるだけ**でハイパーバイザーになる。VMは virt-install で作り virsh で操作する",
    "virt-install の --os-variant はゲストOSに合わせた既定値（ディスクやNICの種類）を選ぶための指定。--graphics none と --extra-args 'console=ttyS0' を付けると、シリアルコンソールで文字だけのインストールができる。Proxmox VE は、この KVM を Web 画面（8006番ポート）や qm コマンドで扱えるようにしたもの。");
  D.code(s, "# 準備（CPUの仮想化支援を確認）\ngrep -E -c 'vmx|svm' /proc/cpuinfo\ndnf -y install qemu-kvm libvirt virt-install\nsystemctl enable --now libvirtd\n\n# ブリッジ br0（VMをLANに直接つなぐ）\nnmcli con add type bridge con-name br0 ifname br0 \\\n  ipv4.method manual ipv4.addresses 192.168.10.5/24 \\\n  ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53\nnmcli con add type ethernet con-name br0-p1 ifname eno1 master br0\nnmcli con up br0\n\n# VMの作成\nvirt-install --name web01 --vcpus 2 --memory 4096 \\\n  --disk size=40,bus=virtio \\\n  --network bridge=br0,model=virtio \\\n  --os-variant rocky9 \\\n  --location /var/lib/libvirt/images/Rocky-9-x86_64-dvd.iso \\\n  --graphics none --extra-args 'console=ttyS0,115200n8'", { x: 0.6, y: 1.85, w: 7.4, h: 5.0, size: 11, title: "ホストの準備とVM作成" });
  D.code(s, "virsh list --all      # VM 一覧\nvirsh start web01\nvirsh shutdown web01  # 正常終了\nvirsh destroy web01   # 強制停止\nvirsh console web01   # Ctrl+] で抜ける\nvirsh autostart web01 # 自動起動\nvirsh setvcpus web01 4 --config\n# スナップショット\nvirsh snapshot-create-as \\\n  web01 before-patch\nvirsh snapshot-revert \\\n  web01 before-patch", { x: 8.3, y: 1.85, w: 4.43, h: 3.85, size: 11, title: "virsh でよく使う操作" });
  await D.callout(s, "**Proxmox VE** なら同じことを Web 画面か `qm create` / `qm start` で行える", { x: 8.3, y: 5.85, w: 4.43, h: 1.0, kind: "info", size: 12 });

  s = D.slide("Hyper-V で作る", "Windows Server に**役割を追加するだけ**でハイパーバイザーになる。PowerShell でVMの作成から操作までできる",
    "第2世代のVMはUEFIで起動し、セキュアブートが既定で有効になる。LinuxをゲストにするときはセキュアブートのテンプレートをMicrosoft UEFI Certificate Authorityに変更する。複数台をまとめるときはフェールオーバークラスタリングの機能を追加し、Test-Clusterで検証してからクラスタを作る。");
  D.code(s, "# 役割の追加（再起動あり）\nInstall-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart\n# 仮想スイッチ（2本のNICで SET チーミング）\nNew-VMSwitch -Name \"vSW-Ext\" -NetAdapterName \"NIC1\",\"NIC2\" `\n  -EnableEmbeddedTeaming $true -AllowManagementOS $true\n# VMの作成（第2世代 = UEFI）\nNew-VM -Name web01 -Generation 2 -MemoryStartupBytes 4GB -Path \"D:\\VMs\" `\n  -NewVHDPath \"D:\\VMs\\web01\\web01.vhdx\" -NewVHDSizeBytes 40GB -SwitchName \"vSW-Ext\"\nSet-VMProcessor -VMName web01 -Count 2\nSet-VMNetworkAdapterVlan -VMName web01 -Access -VlanId 10\nSet-VMFirmware -VMName web01 -SecureBootTemplate \"MicrosoftUEFICertificateAuthority\"  # Linuxの場合\nAdd-VMDvdDrive -VMName web01 -Path \"D:\\ISO\\Rocky-9-x86_64-dvd.iso\"\nSet-VMFirmware -VMName web01 -FirstBootDevice (Get-VMDvdDrive -VMName web01)\nStart-VM -Name web01\n# チェックポイント（スナップショット）\nCheckpoint-VM -Name web01 -SnapshotName \"before-patch\"\n# クラスタ化\nInstall-WindowsFeature -Name Failover-Clustering -IncludeManagementTools\nTest-Cluster -Node hv01,hv02\nNew-Cluster -Name HVCL01 -Node hv01,hv02 -StaticAddress 192.168.99.30", { x: 0.6, y: 1.85, w: 12.13, h: 5.0, size: 11, title: "PowerShell（管理者）" });

  // ========== 3 ==========
  D.section("3", "VMの作成と量産", "1台目は丁寧に作ってテンプレートにし、2台目からはひな形から展開する");

  s = D.slide("VMの設計（パラメータ）", "VMにもパラメータシートを作る。**仮想ハードウェアの選び方**で性能と運用のしやすさが変わる");
  D.table(s, [
    ["項目", "web01", "db01", "選び方のポイント"],
    ["ゲストOS", "Rocky Linux 9", "Rocky Linux 9", "正しく選ぶ（既定のデバイスが変わる）"],
    ["vCPU / メモリ", "2 / 4GB", "8 / 32GB（予約 32GB）", "少なめから。DBはメモリ予約"],
    ["ディスク", "40GB シン", "OS 40GB＋データ500GB＋ログ100GB", "DBは用途ごとに分ける"],
    ["コントローラ", "PVSCSI × 1", "PVSCSI × 3（OS / データ / ログ）", "準仮想化。I/Oの待ち行列を分ける"],
    ["NIC", "VMXNET3：VM-VLAN10", "VMXNET3：VM-VLAN20", "準仮想化NIC"],
    ["ファームウェア", "UEFI・セキュアブート", "UEFI・セキュアブート", "作成後に変えるとOSが起動しない"],
    ["配置", "DS-GEN01", "DS-DB01", "重要度・性能で分ける"],
    ["HA優先度 / DRSルール", "低 / web02 と別ホスト", "高 / db02 と別ホスト", "冗長ペアは別ホストに"],
    ["スナップ／バックアップ", "作業前のみ / 日次", "作業前のみ / 日次＋DB側", "スナップショットは残さない"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 2.5, 3.7, 3.33], size: 13, rowH: 0.47, boldFirst: true });

  s = D.slide("VMの作成からOSインストールまで", "物理サーバーの「ラッキング〜RAID〜BMCの仮想メディア」が、VMでは**数クリック**になる",
    "ISOファイルをあらかじめデータストアにアップロードしておくと、VMのCD/DVDドライブにマウントしてインストールできる。インストール後はゲストツール（open-vm-tools など）が入って動いていることを確認する。Rocky Linuxでは最小インストールでも open-vm-tools が自動で入ることが多い。");
  await D.flow(s, [
    { t: "ISOを置く", d: "データストアにISOをアップロード", color: "accent3" },
    { t: "VM作成", d: "ウィザードでパラメータシートどおりに", color: "accent1" },
    { t: "ISO 接続", d: "CD/DVD に ISO をつなぎ、電源 ON", color: "accent1" },
    { t: "OS導入", d: "Webコンソールで物理編③と同じ手順", color: "accent2" },
    { t: "ゲストツール", d: "open-vm-tools 等の動作を確認", color: "accent2" },
    { t: "初期設定", d: "物理編③の14項目", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.3, size: 13, gap: 0.24, titleH: 0.42 });
  D.table(s, [
    ["物理サーバーでは", "VMでは"],
    ["ラッキング・配線・電源", "不要（ホストの構築時に済んでいる）"],
    ["BIOS設定", "VMの設定画面（ファームウェア・起動順序）"],
    ["RAID構成", "不要（データストア側で冗長化済み）"],
    ["BMCの仮想メディア・リモートコンソール", "VMのCD/DVDドライブ・Webコンソール"],
    ["NICのボンディング", "通常は不要（仮想スイッチ側で冗長化）"],
  ], { x: 0.6, y: 4.35, w: 8.0, colW: [3.8, 4.2], size: 13, rowH: 0.42 });
  await D.callout(s, "**VMの中ではボンディングしない**のが基本。冗長化はホストのアップリンク（チーミング）に任せる", { x: 8.9, y: 4.35, w: 3.83, h: 2.5, kind: "point", size: 13 });

  s = D.slide("テンプレートとクローンで量産する", "1台目を**一般化**してテンプレートにすれば、何台でも同じ品質で作れる。固有の情報は必ず消してから",
    "VMを単純にコピーすると、ホスト名・IPアドレス・SSHのホスト鍵・machine-id（システムの固有ID）・WindowsのSIDなどが重複し、通信や管理ツール、ADへの参加でトラブルになる。テンプレートを作る前に一般化し、展開時にカスタマイズ仕様（vSphere）や cloud-init でホスト名やIPを設定する。");
  await D.flow(s, [
    { t: "ひな形VMを作る", d: "OS・更新・共通設定（chrony・監視エージェント等）", color: "accent3" },
    { t: "一般化", d: "固有の情報を消す（下のコマンド）", color: "accent4" },
    { t: "テンプレート化", d: "電源を切ってテンプレートに変換", color: "accent1" },
    { t: "展開", d: "名前・IPを指定して新しいVMを作る", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.1, size: 13, gap: 0.3, titleH: 0.42 });
  D.code(s, "# Rocky Linux のひな形を一般化\ndnf -y update && dnf clean all\nrm -f /etc/ssh/ssh_host_*                        # 次回起動時に再生成\ntruncate -s 0 /etc/machine-id                    # 固有IDを消す\nrm -f /etc/NetworkManager/system-connections/*   # 固定IPを消す\nhostnamectl set-hostname localhost.localdomain\nhistory -c && poweroff", { x: 0.6, y: 4.15, w: 7.0, h: 2.7, size: 12, title: "Linux" });
  D.table(s, [
    ["環境", "一般化の道具"],
    ["Windows", "sysprep /generalize /oobe /shutdown"],
    ["KVM", "virt-sysprep -d <VM名>"],
    ["vSphere", "ゲストのカスタマイズ仕様"],
    ["クラウド", "cloud-init（ユーザーデータ）"],
  ], { x: 7.9, y: 4.15, w: 4.83, colW: [1.4, 3.43], size: 12, rowH: 0.54 });

  s = D.slide("クラウドでVMを作る（AWS EC2）", "クラウドでも**考え方は同じ**。オンプレの部品がどのサービスに置き換わるかを対応づけて覚える",
    "セキュリティグループはインスタンス単位のファイアウォールで、許可したい通信だけを書く。EC2のパブリックIPは停止・起動で変わるため、固定したい場合はElastic IPを使う。AWSでは物理サーバーやハイパーバイザーの管理はAWSの責任で、OSから上が利用者の責任になる（仮想編①の責任分担）。");
  D.table(s, [
    ["オンプレの部品", "AWSでは", "メモ"],
    ["データセンター・ホスト・ハイパーバイザー", "AWSが管理（リージョン・AZ）", "AZ＝独立したデータセンター群。2つ以上に分けて冗長化"],
    ["VLAN・サブネット", "VPC・サブネット", "パブリック／プライベートに分ける"],
    ["ファイアウォール", "セキュリティグループ・ネットワークACL", "SGはインスタンス単位、ACLはサブネット単位"],
    ["テンプレート", "AMI（マシンイメージ）", "Rocky Linux のAMIも公開されている"],
    ["vCPU・メモリ", "インスタンスタイプ（t3.medium など）", "後から変更できる（停止が必要）"],
    ["仮想ディスク・データストア", "EBS（gp3 など）", "スナップショットでバックアップ"],
    ["SSHの鍵", "キーペア", "秘密鍵は自分で保管"],
    ["固定IP", "Elastic IP", "パブリックIPを固定"],
    ["監視・ロードバランサー", "CloudWatch・ELB", "DBは RDS（PaaS）も選べる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.6, 3.8, 4.73], size: 13, rowH: 0.5, boldFirst: true });

  s = D.slide("コンテナでサーバーを作る（Dockerfile）", "コンテナは**手順書の代わりにファイル（Dockerfile）**でサーバーの中身を書き、同じものを何度でも作る",
    "Dockerfileは「どのイメージをもとに、何を入れて、どう起動するか」を書いたもの。docker build でイメージを作り、docker run でコンテナとして起動する。Rocky Linuxでは Podman（dnf install podman）が標準で、ほぼ同じコマンドで使える。DBのデータはボリュームに置く（仮想編②）。");
  D.code(s, "FROM rockylinux/rockylinux:9\nRUN dnf -y install httpd && dnf clean all\nCOPY index.html /var/www/html/\nEXPOSE 80\nCMD [\"/usr/sbin/httpd\", \"-DFOREGROUND\"]\n\n# ビルドと起動\ndocker build -t myweb:1.0 .\ndocker run -d --name web -p 8080:80 myweb:1.0\ncurl http://localhost:8080/", { x: 0.6, y: 1.85, w: 6.6, h: 5.0, size: 14, title: "Dockerfile（Web サーバーのイメージ）" });
  D.table(s, [
    ["命令", "意味"],
    ["FROM", "もとにするイメージ"],
    ["RUN", "イメージを作るときに実行するコマンド"],
    ["COPY", "ファイルをイメージに入れる"],
    ["EXPOSE", "使うポートの目印"],
    ["CMD", "コンテナを起動したときに動かすコマンド"],
  ], { x: 7.45, y: 1.85, w: 5.28, colW: [1.35, 3.93], size: 14, rowH: 0.5, boldFirst: true });
  await D.callout(s, "Rocky Linux では **Podman** が標準。`dnf install podman` で入り、`podman build` ・ `podman run` と、ほぼ同じコマンドで使える", { x: 7.45, y: 5.1, w: 5.28, h: 1.75, kind: "info", size: 14 });

  s = D.slide("複数のコンテナをまとめる（docker compose）", "compose は Web と DB などを**1 つのファイルで定義**し、まとめて起動・停止する。**DB の準備ができるまで待つ**設定も入れる",
    "docker compose は複数のコンテナ（WebとDBなど）をまとめて定義し、一度に起動・停止できる。depends_on は起動の順番を決めるだけで、DB が接続を受け付けられる状態になるまでは待たない（Docker の公式資料）。そこで DB に healthcheck を書き、web 側の depends_on に condition: service_healthy を付けて、DB が healthy になってから web を起動する。MariaDB の公式イメージには healthcheck.sh が入っている。それでも DB が一時的に止まることはあるので、アプリ側も接続に失敗したら再接続する作りにしておく。MARIADB_ROOT_PASSWORD: example はデモ専用の値で、本番ではパスワードを直書きせず、secrets や .env ファイル（Git には入れない）を使う。");
  D.code(s, "services:\n  web:\n    image: myweb:1.0\n    ports: [\"8080:80\"]\n    depends_on:\n      db:\n        condition: service_healthy  # 準備完了まで待つ\n  db:\n    image: mariadb:10.11\n    environment:\n      MARIADB_ROOT_PASSWORD: example  # デモ専用\n      MARIADB_DATABASE: shop\n    healthcheck:\n      test: [\"CMD\", \"healthcheck.sh\", \"--connect\",\n             \"--innodb_initialized\"]\n      interval: 10s\n    volumes: [\"dbdata:/var/lib/mysql\"]\nvolumes:\n  dbdata:", { x: 0.6, y: 1.85, w: 7.0, h: 5.0, size: 14, title: "compose.yaml（Web＋DB）" });
  await D.callout(s, "**depends_on は起動の順番だけ**。DB が接続を受け付けるまでは待たない", { x: 7.85, y: 1.85, w: 4.88, h: 0.95, kind: "warn", size: 14 });
  await D.callout(s, "**healthcheck** と **condition: service_healthy** で、DB の準備ができてから Web を起動する。アプリ側の再接続も用意する", { x: 7.85, y: 2.9, w: 4.88, h: 1.4, kind: "tip", size: 14 });
  await D.callout(s, "**パスワードはデモ専用**。本番では直書きせず、secrets や .env を使い、Git に入れない", { x: 7.85, y: 4.4, w: 4.88, h: 1.15, kind: "warn", size: 14 });
  D.code(s, "docker compose up -d\ndocker compose ps    # healthy を確認\ndocker compose down", { x: 7.85, y: 5.65, w: 4.88, h: 1.2, size: 14 });

  // ========== 4 ==========
  D.section("4", "テストと運用", "仮想化基盤のテストは「止めずに動かせるか」「壊れても立て直せるか」を本番前に確かめること");

  s = D.slide("仮想化基盤のテスト項目", "物理編③のテストに加えて、**仮想化の機能そのもの**を試験する。結果と所要時間を記録する");
  D.table(s, [
    ["No", "項目", "手順", "期待結果"],
    ["1", "vMotion", "VMへ ping を打ち続けながら別ホストへ移動", "ロスなし〜1回程度、セッションが切れない"],
    ["2", "HA", "ホストの電源をBMCから強制OFF", "他ホストでVMが優先度順に再起動（所要時間を記録）"],
    ["3", "アップリンク冗長", "vmnic0 のケーブルを抜く", "通信継続、vCenterにアラーム"],
    ["4", "ストレージ経路冗長", "iSCSIの経路を1本切る", "I/O継続、経路の状態が Dead に"],
    ["5", "管理サーバー停止", "vCenter を停止", "VMは動き続ける（vMotion・DRSは止まる）"],
    ["6", "データストア容量", "使用率をしきい値まで上げる", "80%で警告、90%で重大の通知"],
    ["7", "スナップショット", "取得 → 変更 → 復元 → 削除", "取得時点に戻る、削除後に差分が残らない"],
    ["8", "テンプレート展開", "テンプレートから新規VM", "ホスト名・IP・固有IDが正しく設定される"],
    ["9", "バックアップ／リストア", "VMごと・ファイル単位で戻す", "戻したVMが起動し、データが一致する"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [0.55, 2.4, 4.3, 4.88], size: 13, rowH: 0.49 });

  s = D.slide("運用で気をつけること", "仮想化基盤は**作った後の手入れ**で寿命と安定性が決まる。定期作業に組み込む");
  await D.cards(s, [
    { icon: "FaCamera", title: "スナップショットの放置", body: "週次で一覧を確認し、古いものを削除", color: "accent4" },
    { icon: "FaDatabase", title: "データストア容量", body: "シンの実使用量の伸びを監視。80%で対処", color: "accent1" },
    { icon: "FaGaugeHigh", title: "リソース競合", body: "CPU Ready・バルーン・スワップを監視", color: "accent5" },
    { icon: "FaCubes", title: "VMスプロール", body: "作成は申請制、台帳で所有者と期限を管理", color: "accent2" },
    { icon: "FaScrewdriverWrench", title: "ホストのパッチ", body: "メンテナンスモードで1台ずつ（次のページ）", color: "accent1" },
    { icon: "FaBoxArchive", title: "バックアップの確認", body: "成功の確認と、定期的なリストア訓練", color: "accent4" },
    { icon: "FaFileContract", title: "ライセンス・EOL", body: "サブスクリプション期限、ハード保守、OSサポート", color: "accent5" },
    { icon: "FaClock", title: "時刻とDNS", body: "基盤の前提。ずれると認証・HA・ログが狂う", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 4, size: 13, titleSize: 15 });

  s = D.slide("ホストの保守（パッチ適用）の流れ", "**VMを止めずに**ホストを1台ずつ更新する。N+1で設計しておくのはこのためでもある",
    "メンテナンスモードにすると、DRSがそのホストのVMを他のホストへvMotionで退避させる。全VMがいなくなったことを確認してからパッチを適用し、再起動後にメンテナンスモードを解除する。これを1台ずつ繰り返す。vSphereではvSphere Lifecycle Manager（vLCM）でまとめて行える。Hyper-Vではクラスタ対応更新（CAU）が同じ役割を持つ。");
  await D.flow(s, [
    { t: "事前確認", d: "互換性・リリースノート、バックアップ、空き資源", color: "accent3" },
    { t: "保守モード", d: "メンテナンスモードでVMが他ホストへ自動退避", color: "accent1" },
    { t: "パッチ適用", d: "vLCM または esxcli software", color: "accent5" },
    { t: "再起動・確認", d: "ホストの状態・ログ・経路", color: "accent2" },
    { t: "解除", d: "メンテナンスモードを解除、VMが戻る", color: "accent1" },
    { t: "次のホストへ", d: "1台ずつ繰り返す", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.4, size: 13, gap: 0.24, titleH: 0.42 });
  D.table(s, [
    ["環境", "保守モード・退避", "まとめて更新"],
    ["VMware vSphere", "メンテナンスモード（DRSが退避）", "vSphere Lifecycle Manager（vLCM）"],
    ["Hyper-V", "ノードの一時停止とロールのドレイン", "クラスタ対応更新（CAU）"],
    ["KVM / Proxmox VE", "virsh migrate / ノードのVMを一括移行", "dnf update / apt で1台ずつ"],
  ], { x: 0.6, y: 4.5, w: 12.13, colW: [2.6, 4.9, 4.63], size: 13, rowH: 0.52, boldFirst: true });

  s = D.slide("障害の切り分け（仮想環境）", "「どこまで同じ症状が広がっているか」で層を絞る。**1台だけ → ゲスト、ホスト全体 → ホスト**",
    "仮想環境では、症状の広がり方が原因の場所を教えてくれる。同じデータストアに乗っているVMだけが遅いならストレージ、同じポートグループのVMだけが通信できないなら仮想ネットワークや物理スイッチのVLAN設定を疑う。ホストのイベントや vmware.log、BMCのハードウェアログも合わせて確認する。");
  D.box(s, 0.6, 1.9, 2.4, 0.9, "VMが遅い・\n止まった・つながらない", { fill: "accent4", color: "bg1", bold: true, size: 13 });
  const qs = [
    ["その1台だけ？", "ゲストOSの中", "top・df・ログ（物理編③の切り分け）、VMの制限設定・スナップショット", "accent1"],
    ["同じホストの全VM？", "ホスト", "CPU Ready・メモリ回収、ハードウェア障害（BMCログ）", "accent5"],
    ["同じデータストアのVM？", "ストレージ", "レイテンシ、容量満杯、経路（パス）の状態", "accent2"],
    ["同じポートグループのVM？", "仮想NW・物理SW", "VLAN許可・アップリンク・物理スイッチのポート", "accent3"],
  ];
  qs.forEach(([q, w, d, c], i) => {
    const y = 1.9 + i * 1.22;
    D.box(s, 3.4, y, 2.7, 0.9, q, { fill: "bg2", line: c, bold: true, size: 14 });
    D.line(s, 6.15, y + 0.45, 6.75, y + 0.45, { color: c, width: 2 });
    D.text(s, "はい", { x: 6.15, y: y + 0.05, w: 0.6, h: 0.3, size: 11, bold: true, color: c, align: "center", margin: 0 });
    D.box(s, 6.8, y, 1.9, 0.9, w, { fill: c, color: "bg1", bold: true, size: 14 });
    D.text(s, d, { x: 8.85, y, w: 3.88, h: 0.9, size: 12, valign: "middle", margin: 0 });
    if (i < qs.length - 1) { D.line(s, 4.75, y + 0.9, 4.75, y + 1.22, { color: "accent3", width: 1.5 }); D.text(s, "いいえ", { x: 4.85, y: y + 0.92, w: 0.8, h: 0.28, size: 11, bold: true, color: "accent3", margin: 0 }); }
  });
  D.line(s, 3.0, 2.35, 3.4, 2.35, { color: "accent4", width: 2 });

  s = D.slide("学習環境の作り方", "お金をかけずに始められる。**メモリの量**が一番効くので、手持ちのPCに合わせて選ぶ");
  await D.cards(s, [
    { icon: "FaLaptop", title: "A：PC＋デスクトップ型", body: ["VMware Workstation Pro / VirtualBox", "Rocky Linux のVMを2〜3台（Web・DB）", "メモリ 16GB あれば始められる"], color: "accent1" },
    { icon: "FaServer", title: "B：ミニPC＋Proxmox", body: ["ハイパーバイザー型を実機で", "3台そろえればクラスタ・HAも", "ネストでESXiやHyper-Vも試せる"], color: "accent2" },
    { icon: "FaCloud", title: "C：クラウド", body: ["EC2で VPC・SG・AMI を体験", "無料枠・停止忘れに注意", "請求アラートを先に設定"], color: "accent5" },
    { icon: "FaTerminal", title: "D：ブラウザの演習環境", body: ["サーバー構築サンドボックス", "物理・仮想の構築手順を安全に練習", "お題と自動採点つき"], color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.4, cols: 4, size: 13, titleSize: 15, gapP: 5 });
  D.table(s, [
    ["PCの目安", "最低限", "あると快適"],
    ["メモリ", "16GB", "32GB以上（VMを5台以上・ネスト）"],
    ["CPU", "4コア・仮想化支援（VT-x / AMD-V）を BIOS で有効", "8コア以上"],
    ["ディスク", "SSD 空き100GB", "SSD 500GB以上"],
  ], { x: 0.6, y: 5.45, w: 12.13, colW: [2.0, 5.0, 5.13], size: 13, rowH: 0.35, boldFirst: true });

  s = D.slide("演習環境（サンドボックス）との対応", "仮想ラボでは、**ESXi風のホスト画面**で仮想スイッチ・データストア・VMを作り、そのVMの中でLinuxを構築できる");
  D.table(s, [
    ["お題", "内容", "この資料・シリーズの該当ページ"],
    ["V-1", "ESXiホストの管理ネットワーク設定", "ESXi の導入と初期設定"],
    ["V-2", "仮想スイッチとポートグループ（VLAN）", "ネットワークの設計・作成（仮想編②③）"],
    ["V-3", "iSCSIのLUNからデータストアを作成", "ストレージの設計・作成"],
    ["V-4", "VMの作成（vCPU・メモリ・シン／シック・NIC）", "VMの設計（パラメータ）"],
    ["V-5", "ゲストOSのインストール", "VMの作成からOSインストールまで"],
    ["V-6", "スナップショットの取得と復元", "スナップショットの内部（仮想編②）"],
    ["L-1〜L-10", "VMの中で Linux 初期設定・LVM・Web・DB・3層接続・再起動テスト", "物理編③（VMの中は同じ）"],
    ["T-1〜T-3", "障害対応", "障害の切り分け"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.6, 6.0, 4.53], size: 14, rowH: 0.55, boldFirst: true });

  s = D.slide("まとめ", "これで物理3本・仮想3本の完結。あとは**演習環境で手を動かして**、知識をつなげていく");
  await D.cards(s, [
    { icon: "FaListCheck", title: "VM一覧から逆算", body: "載せるVMと増加分から、ホスト台数（N+1）・容量・NWを決める", color: "accent1" },
    { icon: "FaNetworkWired", title: "通信ごとにVLAN", body: "管理・vMotion・ストレージ・VMを分け、NICは別スイッチへ", color: "accent2" },
    { icon: "FaGears", title: "クラスタは意図して設定", body: "アドミッションコントロール・再起動優先度・非アフィニティ", color: "accent5" },
    { icon: "FaStamp", title: "テンプレートで量産", body: "一般化（固有情報を消す）→ テンプレート → 展開時に名前とIP", color: "accent4" },
    { icon: "FaVial", title: "止めずに動かせるか試す", body: "vMotion・HA・経路冗長・リストアを本番前に", color: "accent1" },
    { icon: "FaScrewdriverWrench", title: "運用は手入れ", body: "スナップショット棚卸し・容量・競合・1台ずつのパッチ適用", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });
};
