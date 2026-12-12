"""answers.py から、お題集の「解答例」タブに足す markdown を作る（docs/answers_sv3.md）"""
import re
from answers import ANS
PROMPTS = [(r"^smbpasswd -a", 2), (r"^realm join", 1), (r"^logon ", 1), (r"^psql .* -f ", 1), (r"^ssh ", 2), (r"^sudo whoami", 1)]
NOTE = {
 121: "考え方：NFS の権限は「exports のオプション（ro・root_squash・all_squash）」と「サーバーのファイルの持ち主・モード」の両方で決まります。Samba も同じで、smb.conf が書けると言っても Linux の権限が書けなければ書けません。どちらも SELinux（httpd_use_nfs・samba_share_t）がさらに上から絞ります。",
 122: "考え方：realm join は、コンピューターアカウントの作成（adcli）・keytab・sssd.conf・PAM と NSS の設定（authselect）をまとめてやります。ログインの許可（realm permit）は sssd の access_provider = simple、sudo は sudoers の %グループ@ドメイン で決まります。",
 123: "考え方：copytruncate は「コピーしてから元を 0 バイトに」なので、ログを開き直せないアプリにも使えます（切り詰める瞬間のログは少し失われることがある）。容量監視のスクリプトは、サービス（oneshot）とタイマーに分けると、手で systemctl start して試せます。",
 124: "考え方：社内リポジトリは「インターネットに出られる 1 台が取り込み、ほかはそこを見る」形です。dnf の公開リポジトリを無効にしないと、届かないミラーを待って失敗します。WSUS もクライアント側ターゲットなら、どのグループに入るかを GPO の TargetGroup で決めます。",
 125: "考え方：エンタープライズ CA は AD に自分を登録し、ドメインのコンピューターは GPO（自動登録の仕組み）でその CA を「信頼されたルート」に入れます。ドメインの外の Linux には自分で入れます。https のバインドは「IP:ポート:ホスト名」と証明書の組で、証明書を付けないと TLS が始まりません。",
 126: "考え方：共有ディスクは 2 台のどちらからも見えますが、使う（オンラインにする）のは役割を持っているノードだけです。2 ノードではディスク監視が 3 つめの票になり、どちらか 1 台が急に落ちてもクォーラムを保てます。",
 127: "考え方：Postfix は mydestination に入っているドメインを「自分あて」として配り、それ以外は中継します。中継してよい相手が mynetworks です。APP01 のような null client は、自分では何も受け取らず relayhost に渡すだけにします。",
 128: "考え方：Pacemaker はリソース（VIP・apache）を「どこで動かすか」を、ノードの状態・制約・stickiness・失敗の記録から決めます。httpd を systemctl で有効にすると、Pacemaker の知らないところで両方のノードで動いてしまうので、Pacemaker に任せます。",
 129: "考え方：層ごとに「誰から受け付けるか」を絞ります。DB01 は APP01 だけ（pg_hba.conf）、APP01 の 8080 は WEB01 から、WEB01 は利用者から。パスワードはアプリの設定ファイルに置き、そのファイルを読めるのは Tomcat を動かす tomcat ユーザーだけにします。",
}
TS = [
 ("130-1", "FS01 の /etc/exports で /srv/nfs/web を 10.121.10.21（WEB01）だけにして exportfs -r した。再起動した WEB02 は /var/www/html をマウントできず（access denied by server）、ローカルの空のディレクトリを httpd が見ていた", "exports を 10.121.10.0/24 に戻して exportfs -r → WEB02 で mount -a → curl"),
 ("130-2", "/srv/samba/sales を 2750 にした。smb.conf は writable でも、グループ sales に書き込みの権限が無い", "chmod 2770 /srv/samba/sales（他の部署から見えないのは 2770 の「その他 0」で足りている）"),
 ("131-1", "sssd.conf を 644 にした。sssd は 600 でないと起動しない（journalctl に permissions check failed）ので、AD のユーザーが見えない", "chmod 600 /etc/sssd/sssd.conf → systemctl restart sssd → id tanaka@minato.local"),
 ("131-2", "sssd.conf の simple_allow_groups から linux-users@minato.local が消えた（/var/log/secure に pam_sss の Access denied）", "realm permit -g linux-users@minato.local（または sssd.conf の行を直して systemctl restart sssd）"),
 ("132-1", "minato-app が開いたままの app.log（12 GB）を rm した。名前は消えても、java が閉じるまで場所は空かない（lsof +L1 に (deleted)）", "systemctl restart minato-app（再起動できないときは : > /proc/＜PID＞/fd/＜番号＞ で空にする）。以後は logrotate に任せる"),
 ("132-2", "バックアップを圧縮する pigz -9 -p 2 が 3 時間以上 2 つの CPU を使い続けている（top の %CPU 約 190、sar -u の %user がその時刻から高い）", "kill ＜PID＞。夜間に nice -n 19 で流すか、cron で時間を決める"),
 ("132-3", "/etc/logrotate.d/minato を 666 にした。logrotate はグループやほかの人が書ける設定を「Ignoring minato because it is writable by group or others」で読まない", "chmod 644 /etc/logrotate.d/minato → logrotate -v /etc/logrotate.conf（または次の日の logrotate.service を待つ）"),
 ("133-1", "REPO01 の firewalld から http を外した（curl -I が rc=7、No route to host）", "firewall-cmd --permanent --add-service=http → firewall-cmd --reload → APP02 で dnf check-update"),
 ("133-2", "GPO WSUS-Pilot の TargetGroup を Pilots（WSUS に無い名前）にした。PC01 は Unassigned Computers に入る", "Set-GPRegistryValue … -ValueName TargetGroup -Value 'Pilot' → PC01 で gpupdate /force → UsoClient StartScan"),
 ("134-1", "https のバインドを作り直し、証明書を付けていない（LNX01 の curl が rc=35）", "`$t = (Get-ChildItem Cert:\\LocalMachine\\My | Where-Object { $_.Subject -eq 'CN=www.minato.local' }).Thumbprint` → `(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')`"),
 ("134-2", "サイト intranet を止めたまま（Stopped）。ホスト名のないバインドを持つ Default Web Site が、www.minato.local あての http を拾っている", "Start-Website -Name intranet"),
 ("135-1", "クォーラムを監視なし（NodeMajority）にした。2 ノードでは票は 1 台（NODE01）だけが持つので、NODE01 が急に落ちるとクォーラムを失う（イベント 1177）", "NODE01 の電源を入れてクラスターを動かす → Set-ClusterQuorum -DiskWitness \"Cluster Disk 1\""),
 ("135-2", "NODE02 の iSCSI を -IsPersistent なしでつなぎ直し、再起動で接続が消えた。NODE02 から Data のディスクが見えないので役割を移せない（イベント 1069）", "NODE02 で `Connect-IscsiTarget -NodeAddress iqn.1991-05.com.microsoft:stor01-cluster-target -IsPersistent $true` → Move-ClusterGroup"),
 ("136-1", "MAIL01 の mynetworks を 127.0.0.0/8, 10.127.20.0/24 にした。APP01 からの社外あてが Relay access denied（454）で、APP01 のキューに残っている。しかも PC からの中継が許されてしまった", "postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24' → postfix reload → APP01 で postqueue -f"),
 ("136-2", "PROXY01 の DNS を、まだ動いていない 10.127.10.54 にした。名前を引くのはプロキシなので ERR_DNS_FAIL", "nmcli con mod eth0 ipv4.dns 10.127.10.53 → nmcli con up eth0 → squid -k reconfigure"),
 ("137-1", "先月の pcs resource ban webgroup node2.minato.local の制約（cli-ban-webgroup-on-node2.minato.local）が残っていて、NODE2 で動けない", "pcs resource clear webgroup（ban・move のあとは pcs constraint で確かめる）"),
 ("137-2", "NODE2 の /etc/httpd/conf.d/status.conf を消した。NODE2 の apache の監視が「Failed to access httpd status page.」で失敗する", "NODE2 に status.conf を戻す → pcs resource cleanup WEB → もう一度 standby で確かめる"),
 ("138-1", "app.properties を root:root 600 にした。Tomcat は tomcat ユーザーで動くので読めない", "chown root:tomcat /etc/minato/app.properties → chmod 640"),
 ("138-2", "DB のパスワードを App#Db2027 に変えたが、app.properties は App#Db2026 のまま", "app.properties の db.password を App#Db2027 に → systemctl restart tomcat（パスワードの変更は、アプリの設定と同時に）"),
 ("138-3", "WEB01 の httpd_can_network_connect を off にした。httpd から 8080 への接続を SELinux が止める（audit.log に name_connect の denied）", "setsebool -P httpd_can_network_connect 1"),
]


def annotate(cmds, ans):
    out, a = [], list(ans)
    for c in cmds:
        line = c
        for pat, k in PROMPTS:
            if re.search(pat, c) and a:
                got = a[:k] if k <= len(a) else a[:]
                if k == 2 and len(got) == 2 and got[0] == got[1]:
                    note = "%s（2 回）" % got[0]
                elif pat == r"^ssh " and got and got[0] == "yes":
                    note = "yes → %s" % got[1] if len(got) > 1 else "yes"
                else:
                    note = " → ".join(got)
                del a[:len(got)]
                line = "%s      # パスワード %s" % (c, note) if pat != r"^ssh " else "%s      # %s" % (c, note)
                break
        out.append(line)
    return out


def block(dev, cmds, ans, multi):
    lines = annotate(cmds, ans)
    return "%s：\n\n```\n%s\n```\n" % (dev, "\n".join(lines))


def main():
    md = []
    for n in sorted(ANS):
        A = ANS[n]
        md.append("<!--SEC a%d-->" % n)
        md.append("## 解答例 お題 %d %s\n" % (n, A["title"]))
        for i, s in enumerate(A["secs"], 1):
            t = re.sub(r"^[①-⑩]\s*", "", s["t"])
            md.append("%d. %s\n" % (i, t))
            grp = []
            for st in s["do"]:
                if grp and grp[-1][1] == st["cmds"] and grp[-1][2] == st["ans"]:
                    grp[-1][0].append(st["dev"])
                else:
                    grp.append([[st["dev"]], st["cmds"], st["ans"]])
            for devs, cmds, ans in grp:
                md.append(block("・".join(devs) + ("（どちらも同じ）" if len(devs) == 2 else "（すべて同じ）" if len(devs) > 2 else ""), cmds, ans, True))
            chk = [c for c in s["check"]]
            if chk:
                parts = []
                remote = None
                for c in chk:
                    if c["k"] == "js":
                        parts.append("# ── %s" % c["desc"])
                        continue
                    for raw, x in zip(c["cmds"], annotate(c["cmds"], c["ans"])):
                        parts.append(("%s$ %s" % (remote, x)) if remote else ("%s# %s" % (c["dev"], x)))
                        if remote and raw == "exit":
                            remote = None
                        elif not remote and raw.startswith("ssh ") and "@" in raw and "Connection closed" not in " ".join(c["expect"]):
                            remote = raw.split()[1].split("@")[0] + "@" + raw.split()[1].rsplit("@", 1)[1]
                md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
        if n in NOTE:
            md.append(NOTE[n] + "\n")
    md.append("<!--SEC a130-->")
    md.append("## 解答例 お題 130〜138 障害対応（サーバー編 3）\n")
    md.append("| 件 | 原因 | 直し方 |\n| --- | --- | --- |")
    for k, c, f in TS:
        md.append("| %s | %s | %s |" % (k, c.replace("|", "\\|"), f.replace("|", "\\|")))
    open("docs/answers_sv3.md", "w", encoding="utf8").write("\n".join(md) + "\n")
    print(len("\n".join(md)))


if __name__ == "__main__":
    main()
