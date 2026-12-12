p='v2.js'; s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a[:80]
    s=s.replace(a,b)
rep('"電源の入ったVMは、ホストから見ると**1つのプロセス**。vCPUはそのプロセスの中のスレッドとしてスケジュールされる"','"動いているVMは、ホストから見ると**1つのプロセス**。vCPUはその中のスレッドとして動く"')
rep('D.rect(s, 0.6, 1.85, 6.3, 3.2, { fill: "bg2", round: true });\n  D.text(s, "ホスト（KVM）"','D.rect(s, 0.6, 1.85, 6.3, 3.0, { fill: "bg2", round: true });\n  D.text(s, "ホスト（KVM）"')
rep('D.box(s, 0.8, 4.5, 5.9, 0.4, "Linuxのスケジューラが物理CPUへ割り当てる"','D.box(s, 0.8, 4.35, 5.9, 0.4, "Linuxのスケジューラが物理CPUへ割り当てる"')
rep('{ x: 7.2, y: 1.85, w: 5.53, h: 3.2, size: 13, title: "ホスト側から見る" });','{ x: 7.2, y: 1.85, w: 5.53, h: 3.0, size: 13, title: "ホスト側から見る" });')
rep('''D.code(s, "$ top\\n%Cpu(s): 12.0 us, 3.0 sy, 0.0 ni, 70.0 id, 0.0 wa, 0.0 hi, 0.0 si, 15.0 st\\n                                                                ↑ steal：ホストに順番を待たされた時間", { x: 0.6, y: 5.25, w: 12.13, h: 1.0, size: 12, title: "ゲストOSの中から見る" });
  await D.callout(s, "**st が常に数%以上**ならホストのCPUが取り合いになっている。VMの中をいくら調べても原因は見つからない", { x: 0.6, y: 6.35, w: 12.13, h: 0.5, kind: "warn", size: 13 });''',
'''D.code(s, "$ top\\n%Cpu(s): 12.0 us, 3.0 sy, 0.0 ni, 70.0 id, 0.0 wa, 0.0 hi, 0.0 si, 15.0 st\\n                                                                 ↑ steal", { x: 0.6, y: 5.0, w: 7.6, h: 1.85, size: 12, title: "ゲストOSの中から見る" });
  await D.callout(s, "**st（steal）が常に数%以上**ならホストのCPUが取り合いになっている。VMの中をいくら調べても原因は見つからない", { x: 8.45, y: 5.0, w: 4.28, h: 1.85, kind: "warn", size: 13 });''')
rep('"物理編②の6段の上に、**データストアと仮想ディスク**が挟まる。どこで容量が減り、どこで遅くなるかを追えるようにする"','"物理編②の6段の上に、**データストアと仮想ディスク**が挟まる。どこで容量が減るかを追えるようにする"')
# datastore table
rep('], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 3.4, 3.0, 3.53], size: 13, rowH: 0.66, boldFirst: true });\n  await D.callout(s, "**vMotion・HAには共有ストレージが前提**','], { x: 0.6, y: 1.85, w: 12.13, colW: [2.3, 3.5, 2.9, 3.43], size: 13, rowH: 0.56, boldFirst: true });\n  await D.callout(s, "**vMotion・HAには共有ストレージが前提**')
rep('["VMFS", "ブロック（LUNの上に作るVMware専用FS）", "ローカル・FC・iSCSI", "複数ホストで同時に使えるクラスタ用FS。vSphereの標準"],','["VMFS", "ブロック（VMware専用FS）", "ローカル・FC・iSCSI", "複数ホストで同時に使えるクラスタ用FS"],')
rep('["NFS", "ファイル（NASの共有フォルダ）", "IPネットワーク（NFS v3 / v4.1）", "設定が簡単。容量の拡張や管理をNAS側で行う"],','["NFS", "ファイル（NASの共有）", "IP（NFS v3 / v4.1）", "設定が簡単。容量管理はNAS側"],')
rep('["vSAN", "各ホストの内蔵ディスクを束ねる（HCI）", "ホスト間のネットワーク", "専用のストレージ装置が不要。データを複数ホストに複製"],','["vSAN", "内蔵ディスクを束ねる（HCI）", "ホスト間のネットワーク", "ストレージ装置が不要。複数ホストに複製"],')
rep('["CSV（Hyper-V）", "クラスタ共有ボリューム（NTFS/ReFS）", "FC・iSCSI・記憶域スペース ダイレクト", "フェールオーバークラスタの全ノードから同時に使える"],','["CSV（Hyper-V）", "クラスタ共有ボリューム", "FC・iSCSI・S2D", "クラスタの全ノードから同時に使える"],')
rep('["KVMのストレージプール", "ディレクトリ・LVM・NFS・iSCSI・Ceph RBD", "いろいろ", "virsh pool-list で確認。Proxmoxでも同様の考え方"],','["KVM（プール）", "ディレクトリ・LVM・Ceph RBD", "ローカル・NFS・iSCSI", "virsh pool-list で確認"],')
rep('{ x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "point", size: 13 });\n\n  s = D.slide("シン と シック','{ x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "point", size: 13 });\n\n  s = D.slide("シン と シック')
# thin thick
rep('const y = 2.35 + i * 1.05;\n    D.text(s, ty.t,','const y = 2.3 + i * 0.88;\n    D.text(s, ty.t,')
rep('D.text(s, ty.d, { x: 0.6, y: y + 0.4, w: 3.4, h: 0.55, size: 12, margin: 0 });','D.text(s, ty.d, { x: 0.6, y: y + 0.38, w: 3.5, h: 0.48, size: 11, margin: 0 });')
rep('], { x: 0.6, y: 5.55 - 0.05, w: 12.13, colW: [1.6, 5.0, 5.53], size: 12, rowH: 0.27, boldFirst: true });','], { x: 0.6, y: 4.95, w: 12.13, colW: [1.6, 5.0, 5.53], size: 12, rowH: 0.36, boldFirst: true });')
# vSwitch label
rep('D.text(s, "仮想スイッチ（vSwitch0）", { x: 1.0, y: 3.4, w: 4, h: 0.3, size: 12, bold: true, margin: 0 });','D.text(s, "↑ 仮想スイッチ\\n（vSwitch0）", { x: 7.2, y: 5.0, w: 1.75, h: 0.65, size: 11, bold: true, margin: 0 });')
# teaming
rep('], { x: 0.6, y: 1.85, w: 12.13, colW: [3.8, 2.8, 3.1, 2.43], size: 13, rowH: 0.6, boldFirst: true });','], { x: 0.6, y: 1.85, w: 12.13, colW: [3.9, 2.8, 3.1, 2.33], size: 13, rowH: 0.52, boldFirst: true });')
rep('["発信元の仮想ポートIDに基づくルート（既定）", "VMごとに使うNICを割り振る", "設定不要（各ポートはトランク）", "ほとんどの環境の標準"],','["発信元の仮想ポートID（既定）", "VMごとに使うNICを割り振る", "設定不要（各ポートはトランク）", "ほとんどの環境の標準"],')
rep('], { x: 0.6, y: 5.65, w: 12.13, colW: [2.2, 9.93], size: 13, rowH: 0.4, boldFirst: true });','], { x: 0.6, y: 5.55, w: 12.13, colW: [2.2, 9.93], size: 13, rowH: 0.4, boldFirst: true });')
# vswitch types
rep('], { x: 0.6, y: 1.85, w: 12.13, colW: [1.9, 3.5, 6.73], size: 14, rowH: 0.62, boldFirst: true });\n  await D.callout(s, "学習環境で','], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 3.9, 6.43], size: 13, rowH: 0.52, boldFirst: true });\n  await D.callout(s, "学習環境で')
rep('["", "分散スイッチ（vDS）", "vCenterで一元設定し全ホストに配る。LACP・NetFlow・ポートミラーなど"],','["", "分散スイッチ（vDS）", "vCenterで一元設定し全ホストに配る。LACP・NetFlowなど"],')
rep('["Hyper-V", "外部 / 内部 / プライベート", "外部＝物理NICとつながる、内部＝ホストとVMだけ、プライベート＝VM同士だけ"],','["Hyper-V", "外部 / 内部 / プライベート", "外部＝物理NIC、内部＝ホストとVM、プライベート＝VM同士"],')
rep('["KVM", "Linuxブリッジ（br0）/ Open vSwitch", "ブリッジは nmcli で作る。OVSは高機能（OpenStackなど）"],','["KVM", "Linuxブリッジ（br0）/ OVS", "ブリッジは nmcli で作る。OVSは高機能"],')
rep('["デスクトップ型", "NAT / ブリッジ / ホストオンリー", "NAT＝PC経由で外へ、ブリッジ＝LANに直接参加、ホストオンリー＝PCとVMだけ"],','["デスクトップ型", "NAT / ブリッジ / ホストオンリー", "NAT＝PC経由、ブリッジ＝LANに参加、ホストオンリー＝PCとVM"],')
# CPU slide cards
rep('{ title: "CPU Ready（vSphere）", body: "動きたいのに待たされた時間。vCPUあたり **5%超で注意、10%超で問題**が目安", color: "accent4" },','{ title: "CPU Ready（vSphere）", body: "待たされた時間。vCPUあたり**5%超で注意**", color: "accent4" },')
rep('{ title: "steal（Linuxゲスト）", body: "ゲストの top の st。ホストに順番を待たされた時間", color: "accent5" },','{ title: "steal（Linuxゲスト）", body: "top の st。ホストに待たされた時間", color: "accent5" },')
rep('{ title: "vCPUは少なめから", body: "必要以上に増やすと待ちが増える。監視を見て足りなければ追加", color: "accent1" },','{ title: "vCPUは少なめから", body: "増やしすぎると待ちが増える", color: "accent1" },')
# memory staircase
rep('const x = 0.6 + i * 3.08, y = 1.9 + i * 0.35;\n    D.rect(s, x, y, 2.85, 3.0 - i * 0.35,','const x = 0.6 + i * 3.08, y = 1.9 + i * 0.2;\n    D.rect(s, x, y, 2.85, 2.95 - i * 0.2,')
# DB design cards
rep('{ title: "ディスクを分ける", body: "OS・データ・ログ・バックアップを別の仮想ディスク＆コントローラに。ログは低遅延のデータストアへ", color: "accent1" },','{ title: "ディスクを分ける", body: "用途ごとに別ディスク・別コントローラ", color: "accent1" },')
rep('{ title: "メモリは予約", body: "バッファプール分を予約し、バルーニングやスワップの対象から外す", color: "accent2" },','{ title: "メモリは予約", body: "バルーニング・スワップの対象から外す", color: "accent2" },')
rep('{ title: "vCPUとNUMA", body: "1つのNUMAノードに収まる大きさに。CPU Ready を監視", color: "accent5" },','{ title: "vCPUとNUMA", body: "1つのNUMAノードに収まる大きさに", color: "accent5" },')
rep('{ title: "スナップショットは短く", body: "差分があるとI/Oが遅くなる。取ったらすぐ消す", color: "accent4" },','{ title: "スナップショットは短く", body: "差分があるとI/Oが遅くなる", color: "accent4" },')
rep('{ title: "ライセンスを確認", body: "製品によってはホスト・クラスタ全体の物理コアが対象になる", color: "accent3" },','{ title: "ライセンスを確認", body: "ホスト全体のコアが対象の製品もある", color: "accent3" },')
# backup table
rep('], { x: 0.6, y: 4.45, w: 8.6, colW: [2.2, 4.0, 2.4], size: 12, rowH: 0.47, boldFirst: true });','], { x: 0.6, y: 4.45, w: 8.6, colW: [2.1, 4.1, 2.4], size: 12, rowH: 0.42, boldFirst: true });')
rep('["VMごと復元", "VMを丸ごと取得時点に戻す（別名で戻すことも）", "OSが壊れた・ランサムウェア"],','["VMごと復元", "VMを丸ごと取得時点に戻す", "OS破損・ランサムウェア"],')
rep('["ファイル単位の復元", "バックアップの中から必要なファイルだけ取り出す", "誤削除・設定ファイルの破損"],','["ファイル単位の復元", "必要なファイルだけ取り出す", "誤削除・設定の破損"],')
rep('["インスタントリカバリ", "バックアップ先から直接VMを起動し、裏で本番へ戻す", "すぐに業務を再開したいとき"],','["インスタントリカバリ", "バックアップ先から直接VMを起動", "すぐに業務を再開したい"],')
rep('["アプリ単位の復元", "DBのテーブル、ADのオブジェクトなどを戻す", "対応製品で整合性を取って取得した場合"],','["アプリ単位の復元", "DBのテーブルやADのオブジェクト", "対応製品で整合取得した場合"],')
# container
rep('], { x: 0.6, y: 1.9, w: 5.6, h: 2.9, size: 13, gap: 0.08 });\n  D.box(s, 0.6, 4.95, 5.6, 0.6, "ボリューム','], { x: 0.6, y: 1.9, w: 5.6, h: 2.4, size: 13, gap: 0.08 });\n  D.box(s, 0.6, 4.4, 5.6, 0.55, "ボリューム')
rep('], { x: 0.6, y: 5.7, w: 5.6, colW: [2.2, 3.4], size: 11, rowH: 0.23, boldFirst: true });','], { x: 0.6, y: 5.1, w: 5.6, colW: [2.0, 3.6], size: 12, rowH: 0.34, boldFirst: true });')
open(p,'w').write(s); print('ok')
