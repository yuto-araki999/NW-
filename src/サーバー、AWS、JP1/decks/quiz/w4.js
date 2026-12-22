// Windows Server 編④ の章末の確認問題
module.exports = {
  "01": [
    { q: "構築を始める前に、まずそろえるものは？", ok: "パラメータ シート（ドメイン名・IP・OU などの値）", ng: ["本番の利用者のパスワード", "完成した GPO のバックアップ"], e: "値が決まっていない項目があれば作り始めない。" },
    { q: "ドメインに参加できない Windows 11 のエディションは？", ok: "Home", ng: ["Pro", "Enterprise"], e: "Pro・Enterprise・Education は参加できる。" },
    { q: "DSRM のパスワードについて正しいものは？", ok: "AD を修復するときに使うので安全に保管する", ng: ["一度使えば捨ててよい", "社員全員に知らせる"], e: "ディレクトリ サービス復元モードの管理者のパスワード。" },
  ],
  "02": [
    { q: "Install-WindowsFeature で管理ツールも一緒に入れるパラメーターは？", ok: "-IncludeManagementTools", ng: ["-Restart", "-Force"], e: "付けないと Get-ADUser や New-GPO が使えない。" },
    { q: "1 台目の DC でフォレストを作るコマンドは？", ok: "Install-ADDSForest", ng: ["Install-ADDSDomainController", "Add-Computer"], e: "2 台目以降は Install-ADDSDomainController。" },
    { q: "DC02 の昇格が「ドメインの DC に接続できませんでした」で失敗。まず見るのは？", ok: "DC02 の DNS が DC01 を向いているか", ng: ["DC02 の壁紙", "DC01 の DHCP のリース"], e: "ipconfig /all で DNS サーバーを確かめる。" },
  ],
  "03": [
    { q: "New-ADUser で -Enabled $true を付けないと？", ok: "無効のアカウントで作られる", ng: ["作られない", "管理者になる"], e: "パスワードを設定してから有効にする。" },
    { q: "OU を作る順番として正しいのは？", ok: "親の OU から順に作る", ng: ["子の OU から先に作る", "順番は関係ない"], e: "親がないと「ディレクトリ オブジェクトが見つかりません」。" },
    { q: "redircmp で変えるものは？", ok: "新しいコンピューターの既定の置き場所", ng: ["ドメイン名", "DNS のフォワーダー"], e: "参加した PC が最初から PCs OU に入るようになる。" },
  ],
  "04": [
    { q: "PC の参加で「指定されたドメインが存在しないか、またはアクセスできません」。原因として多いのは？", ok: "PC の DNS が DC を向いていない", ng: ["ユーザーのパスワードの期限切れ", "OU の保護"], e: "DHCP のオプション 006 や ipconfig /all を確かめる。" },
    { q: "参加と同時にコンピューター名も変える Add-Computer のパラメーターは？", ok: "-NewName", ng: ["-OUPath", "-Restart"], e: "-Restart を付けると、そのまま再起動して反映する。" },
    { q: "ファイル サーバーで、継承を切るときの icacls のオプションは？", ok: "/inheritance:r", ng: ["/grant:r", "/remove"], e: "継承された許可を外し、明示した許可だけにする。" },
  ],
  "05": [
    { q: "PC でグループ ポリシーをすぐに読み直すコマンドは？", ok: "gpupdate /force", ng: ["gpresult /r", "ipconfig /flushdns"], e: "gpresult /r は、届いた GPO を見るコマンド。" },
    { q: "gpresult で「フィルター: 拒否 (不明な理由)」の意味は？", ok: "コンピューターが GPO を読めない", ng: ["GPO に設定がない", "ユーザーがロックされている"], e: "Domain Computers などに読み取りを付ける（MS16-072）。" },
    { q: "Windows LAPS の準備で、フォレストで 1 回だけ実行するのは？", ok: "Update-LapsADSchema", ng: ["Get-LapsADPassword", "Reset-LapsPassword"], e: "続いて PC の OU に Set-LapsADComputerSelfPermission を実行する。" },
  ],
  "06": [
    { q: "冗長化のテストとして正しいものは？", ok: "DC01 を止めて PC にサインインできるか確かめる", ng: ["DC を 1 台にしてみる", "DNS を止めてサインインする"], e: "DC02 でサインインできれば合格。" },
    { q: "「信頼関係に失敗しました」と出た PC を直すコマンドは？", ok: "Test-ComputerSecureChannel -Repair", ng: ["Unlock-ADAccount", "Restore-ADObject"], e: "ローカルの管理者（LAPS のパスワード）でサインインして実行する。" },
    { q: "ロックアウトの原因の PC を調べるとき見るイベント ID は？", ok: "PDC エミュレーターの 4740", ng: ["PC の 1502", "DC の 9389"], e: "「呼び出し元コンピューター名」に失敗した PC が書かれている。" },
  ],
};
