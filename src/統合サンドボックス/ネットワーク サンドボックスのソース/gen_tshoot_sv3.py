#!/usr/bin/env python3
"""add_tshoot_sv3.js：障害対応（サーバー編 3）お題 130〜138。お題 121〜129 を解答例どおりに仕上げた状態
（run_answers.py が書く out/snap/odaiNNN.json）に、問い合わせ 1 件分の障害を入れたテンプレート。
python3 gen_tshoot_sv3.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(D, "out", "snap")


def js(s):
    return json.dumps(s, ensure_ascii=False)


def LX(dev, cmds): return ("lx", dev, cmds)
def PS(dev, cmds): return ("ps", dev, cmds)
def JS(code): return ("js", code)


TGT = "iqn.1991-05.com.microsoft:stor01-cluster-target"
WU = "HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate"

SCEN = [
    # ---------------- お題 130 ファイル共有（お題 121）
    dict(id="ts130_1", no="130-1", base=121, title="WEB02 だけ社内ページが出ない",
         ticket="WEB02（10.121.10.22）の http://localhost/ が、社内ページ（MINATO）ではなく Apache のテストページになっている。WEB01 は正常。作業記録：昨夜、FS01 の /etc/exports を棚卸しして exportfs -r した。WEB02 は今朝、パッチ適用のあと再起動した。",
         steps=[LX("fs", ["sed -i 's#^/srv/nfs/web     10.121.10.0/24(#/srv/nfs/web     10.121.10.21(#' /etc/exports", "exportfs -r"]), LX("web2", ["reboot"])],
         note=["WEB02 だけ社内ページが出ない", "（WEB01 は正常）", "", "WEB02 で df -hT と mount -a", "→ FS01 の exportfs -v と /etc/exports"]),
    dict(id="ts130_2", no="130-2", base=121, title="営業部の共有に保存できない",
         ticket="営業部の田中さんから：S:（\\\\10.121.10.10\\sales）のファイルは開けるが、保存しようとすると「アクセスが拒否されました」になる。作業記録：FS01 で、他の部署から中が見えないように /srv/samba/sales の権限を見直した。",
         steps=[LX("fs", ["chmod 2750 /srv/samba/sales"])],
         note=["sales に保存できない（開くことはできる）", "", "", "FS01 で ls -ld /srv/samba/sales", "→ smb.conf の設定と Linux の権限の両方"]),
    # ---------------- お題 131 AD 参加（お題 122）
    dict(id="ts131_1", no="131-1", base=122, title="AD のユーザーで APP01 に入れない",
         ticket="OPS01 から tanaka@minato.local で APP01 に ssh すると、パスワードを入れても Permission denied になる。APP02 には入れる。作業記録：APP01 の /etc/sssd/sssd.conf を運用チームも読めるように権限を変え、sssd を再起動した。",
         steps=[LX("app1", ["chmod 644 /etc/sssd/sssd.conf", "systemctl restart sssd"])],
         note=["APP01 に AD のユーザーで入れない", "（APP02 には入れる）", "", "APP01 で id tanaka@minato.local", "→ systemctl status sssd と journalctl -u sssd"]),
    dict(id="ts131_2", no="131-2", base=122, title="鈴木さんだけ APP02 に入れない",
         ticket="Linux-Users の鈴木さん（suzuki）が APP02 に ssh できなくなった（パスワードのあと Connection closed）。Linux-Admins の田中さんは入れる。作業記録：APP02 の sssd.conf を整理して、ログインできるグループの行を書き直した。",
         steps=[LX("app2", ["sed -i 's/^simple_allow_groups = .*/simple_allow_groups = linux-admins@minato.local/' /etc/sssd/sssd.conf", "systemctl restart sssd"])],
         note=["suzuki だけ APP02 に入れない", "", "", "APP02 で realm list と /var/log/secure", "→ sssd.conf の simple_allow_groups"]),
    # ---------------- お題 132 運用（お題 123）：性能・容量
    dict(id="ts132_1", no="132-1", base=123, title="ログを消したのに / が空かない",
         ticket="APP01 の容量監視（diskcheck）が「WARNING: / is 9x% used」を出し続けている。作業記録：昨日、デバッグ出力で大きくなった /var/log/minato/app.log を rm で消した。du で見ると /var/log は小さいのに、df では空いていない。",
         steps=[JS("const dv=N.dev('app'), L=opsL(dv); L.fsz['/var/log/minato/app.log']=12.2*1073741824; L.fmt['/var/log/minato/app.log']=Date.now();"),
                LX("app", ["rm -f /var/log/minato/app.log", "systemctl start check-disk.service"])],
         note=["/ が空かない（ログは消した）", "", "", "APP01 で df -h / と du -sh /var/log", "→ lsof +L1（消したのに開いたまま）"]),
    dict(id="ts132_2", no="132-2", base=123, title="午後から業務アプリが遅い",
         ticket="今日の午後から、APP01 の業務アプリ（minato-app）の応答が遅いと問い合わせがあった。サービスは動いている。作業記録：昨日の夕方、運用チームが /data のバックアップを圧縮するコマンドを手で流した（終わったかは見ていない）。",
         steps=[JS("const dv=N.dev('app'), P=perfOf(dv), now=Date.now(); P.hist=P.hist||{}; P.hist.since=Math.min(P.hist.since||now,now-9*3600000); "
                   "P.ev.push({start:now-3*3600000-17*60000,cmd:'pigz -9 -p 2 /data/backup/minato-20261120.tar',comm:'pigz',usr:91,sys:4,iow:3,pcpu:189.6,procKB:6200,rkB:5200,wkB:1900,tps:42,runq:2});")],
         note=["午後から業務アプリが遅い", "", "", "APP01 で uptime と top", "→ sar -u・sar -q で始まった時刻"]),
    dict(id="ts132_3", no="132-3", base=123, title="ログがローテートされなくなった",
         ticket="APP01 の /var/log/minato のログが、数日前からローテートされず大きくなり続けている（app.log が 2 GB 超え）。作業記録：数日前、/etc/logrotate.d/minato を運用チームのメンバーなら誰でも編集できるように権限を変えた。",
         steps=[JS("const dv=N.dev('app'), L=opsL(dv); L.fsz['/var/log/minato/app.log']=2.3*1073741824; L.fmt['/var/log/minato/app.log']=Date.now();"),
                LX("app", ["chmod 666 /etc/logrotate.d/minato", "systemctl start logrotate.service"])],
         note=["ログがローテートされない", "", "", "APP01 で journalctl -u logrotate", "→ logrotate -d /etc/logrotate.conf"]),
    # ---------------- お題 133 パッチ適用（お題 124）
    dict(id="ts133_1", no="133-1", base=124, title="社内リポジトリから dnf できない",
         ticket="APP02 で dnf check-update を実行すると「Failed to download metadata for repo 'internal-baseos'」で失敗する。APP01・DB01 も同じ。作業記録：REPO01 のファイアウォールで、使っていないサービスの許可を整理した。",
         steps=[LX("repo", ["firewall-cmd --permanent --remove-service=http", "firewall-cmd --reload"])],
         note=["dnf が社内リポジトリに届かない", "", "", "APP02 で dnf check-update と curl -I", "→ REPO01 の firewall-cmd --list-all"]),
    dict(id="ts133_2", no="133-2", base=124, title="PC01 が Pilot から外れた",
         ticket="WSUS01 で、PC01 が Pilot ではなく Unassigned Computers に入ってしまい、Pilot に承認した更新が配られない。作業記録：DC01 の GPO WSUS-Pilot で、ターゲットグループの値を打ち直した。",
         steps=[PS("dc", ["Set-GPRegistryValue -Name WSUS-Pilot -Key '%s' -ValueName TargetGroup -Type String -Value 'Pilots'" % WU]),
                PS("pc1", ["gpupdate /force", "UsoClient StartScan"])],
         note=["PC01 が Unassigned Computers にいる", "", "", "PC01 で reg query …\\WindowsUpdate", "→ DC01 で Get-GPRegistryValue"]),
    # ---------------- お題 134 IIS・AD CS（お題 125）
    dict(id="ts134_1", no="134-1", base=125, title="https で開けなくなった",
         ticket="PC01 から https://www.minato.local/ が開けなくなった（接続が切断される）。LNX01 の curl も「SSL」のエラー。作業記録：WEB01 で、https のバインドのホスト名を見直すため、いったん削除して作り直した。",
         steps=[PS("web", ["Remove-WebBinding -Name intranet -Protocol https -Port 443 -HostHeader www.minato.local",
                           "New-WebBinding -Name intranet -Protocol https -Port 443 -HostHeader www.minato.local -SslFlags 1"])],
         note=["https で開けない", "", "", "WEB01 で Get-WebBinding -Name intranet", "→ 証明書がバインドに付いているか"]),
    dict(id="ts134_2", no="134-2", base=125, title="IIS の初期ページが出る",
         ticket="http://www.minato.local/ を開くと、社内ポータルではなく「Internet Information Services」の初期ページが出る。https は開けない。作業記録：昨夜、WEB01 の C:\\Sites\\intranet のコンテンツを入れ替えるため、IIS で作業した。",
         steps=[PS("web", ["Stop-Website -Name intranet"])],
         note=["IIS の初期ページが出る", "", "", "WEB01 で Get-Website", "→ どのサイトが応えているか（バインド）"]),
    # ---------------- お題 135 フェイルオーバークラスタ（お題 126）
    dict(id="ts135_1", no="135-1", base=126, title="NODE01 が落ちたらクラスターごと止まった",
         ticket="NODE01 が電源の故障で落ちたら、\\\\FS-CL\\Data が使えなくなった。NODE02 は動いている。以前のテストでは NODE02 に切り替わった。作業記録：先週、監視ディスク（Witness）を別の用途に回すため、クラスターのクォーラムの設定を変えた。",
         steps=[JS("Object.keys(N.data.wsfc).forEach(function(k){ const CL=N.data.wsfc[k], q=CL.quorum; if(q.type==='NodeAndDiskMajority'&&q.witness){ const g=CL.groups['Cluster Group']; g.disks=g.disks.filter(function(x){ return x!==q.witness; }); CL.groups['Available Storage'].disks.push(q.witness); } CL.quorum={type:'NodeMajority'}; wfEval(N,CL,true); });"),
                JS("N.powerOff('n1'); N.recompute();")],
         note=["NODE01 が落ちたらクラスターが止まった", "", "", "NODE02 で Get-ClusterGroup と Get-WinEvent", "→ Get-ClusterQuorum（NODE01 を戻してから）"]),
    dict(id="ts135_2", no="135-2", base=126, title="FS-CL を NODE02 に移せない",
         ticket="NODE01 の月例パッチの前に FS-CL を NODE02 に移そうとしたら失敗した（NODE01 で動いたまま）。作業記録：先月、NODE02 で iSCSI の接続をいったん切って、つなぎ直した。そのあと NODE02 は再起動している。",
         steps=[PS("n2", ["Disconnect-IscsiTarget -NodeAddress %s -Confirm:$false" % TGT, "Connect-IscsiTarget -NodeAddress %s" % TGT, "Restart-Computer"])],
         note=["FS-CL を NODE02 に移せない", "", "", "NODE02 で Get-IscsiSession と Get-Disk", "→ IsPersistent"]),
    # ---------------- お題 136 メール・プロキシ（お題 127）
    dict(id="ts136_1", no="136-1", base=127, title="取引先へのメールが届かない",
         ticket="APP01 から取引先（partner@example.net）に送った受注メールが届かない。社内あて（admin@minato.local）は届く。作業記録：MAIL01 で、PC のセグメントからもメールを送れるように mynetworks を書き換えた。",
         steps=[LX("mail", ["postconf -e 'mynetworks = 127.0.0.0/8, 10.127.20.0/24'", "postfix reload"]),
                LX("app", ["echo 'order 124' | mail -s 'Order 124' partner@example.net"])],
         note=["社外あてのメールが届かない", "（社内あては届く）", "", "APP01 で mailq と /var/log/maillog", "→ MAIL01 の postconf mynetworks"]),
    dict(id="ts136_2", no="136-2", base=127, title="全社でインターネットの Web が見られない",
         ticket="全社でインターネットの Web が見られない。ブラウザに Squid のエラー（ERR_DNS_FAIL：Unable to determine IP address from host name）が出る。作業記録：PROXY01 の DNS サーバーを、新しい DNS サーバー（10.127.10.54、構築中）に切り替えた。",
         steps=[LX("proxy", ["nmcli con mod eth0 ipv4.dns 10.127.10.54", "nmcli con up eth0"])],
         note=["プロキシが ERR_DNS_FAIL", "", "", "PROXY01 で cat /etc/resolv.conf", "→ dig と access.log"]),
    # ---------------- お題 137 Pacemaker（お題 128）
    dict(id="ts137_1", no="137-1", base=128, title="NODE1 を standby にしたら Web が止まった",
         ticket="NODE1 の保守のため pcs node standby node1.minato.local をしたら、Web（www.minato.local）が止まった。unstandby で戻すと Web も戻った。作業記録：先月、NODE2 の障害対応をした（そのときは NODE2 にリソースが来ないようにしていた）。",
         steps=[LX("n1", ["pcs resource ban webgroup node2.minato.local"])],
         note=["standby にしたら Web が止まった", "", "", "NODE1 で pcs status と pcs constraint", "→ cli-ban の制約"]),
    dict(id="ts137_2", no="137-2", base=128, title="NODE2 に切り替わると Web が起動しない",
         ticket="NODE1 の保守で standby にしたら、Web が NODE2 に移らず止まったままになった。NODE1 を unstandby にしたら戻った。作業記録：NODE2 の /etc/httpd/conf.d の中で、要らなさそうなファイルを整理した。",
         steps=[LX("n2", ["rm -f /etc/httpd/conf.d/status.conf"])],
         note=["NODE2 で Web が起動しない", "", "", "pcs status の Failed Resource Actions", "→ NODE2 の /etc/httpd/conf.d"]),
    # ---------------- お題 138 3 層（お題 129）
    dict(id="ts138_1", no="138-1", base=129, title="注文画面が 500（Permission denied）",
         ticket="CL01 で http://www.minato.local/order/ を開くと 500 エラー（java.io.FileNotFoundException …(Permission denied)）。作業記録：APP01 で、/etc/minato の設定ファイルの権限をセキュリティ基準に合わせた（root だけが読める）。",
         steps=[LX("app", ["chown root:root /etc/minato/app.properties", "chmod 600 /etc/minato/app.properties"])],
         note=["注文画面が 500（Permission denied）", "", "", "APP01 で ls -l /etc/minato", "→ Tomcat はどのユーザーで動くか"]),
    dict(id="ts138_2", no="138-2", base=129, title="注文画面が 500（password authentication failed）",
         ticket="注文画面が 500 エラー（PSQLException: FATAL: password authentication failed for user \"app\"）。作業記録：DB01 で、アプリ用のユーザー app のパスワードを定期変更した（新しいパスワードは App#Db2027）。",
         steps=[LX("db", ["sudo -u postgres psql -c \"ALTER USER app WITH PASSWORD 'App#Db2027';\""])],
         note=["DB の認証エラーで 500", "", "", "APP01 の /etc/minato/app.properties", "→ psql で新しいパスワードを試す"]),
    dict(id="ts138_3", no="138-3", base=129, title="注文画面が 503",
         ticket="注文画面（http://www.minato.local/order/）が 503 Service Unavailable になる。APP01 で curl http://localhost:8080/minato-order/ は動く。作業記録：WEB01 で、監査の指摘に合わせて SELinux の設定（ブール値）を見直した。",
         steps=[LX("web", ["setsebool -P httpd_can_network_connect 0"])],
         note=["/order/ が 503", "（Tomcat は動いている）", "", "WEB01 で curl -I http://localhost/order/", "→ /var/log/audit/audit.log と getsebool"]),
]

BASES = {121: "ファイル共有（NFS・Samba）", 122: "Linux の AD 参加", 123: "運用の仕組み", 124: "パッチ適用", 125: "IIS と AD CS",
         126: "フェイルオーバークラスタ", 127: "メールとプロキシ", 128: "Pacemaker", 129: "Java の 3 層"}


def strip(snap):
    """シェルの履歴（解答の手順が残る）は消す"""
    for d in snap["devs"]:
        L = (d.get("cfg") or {}).get("lx")
        if isinstance(L, dict):
            L.pop("hist", None)
    snap.pop("notes", None)
    return snap


def main():
    out = ["/* =====================================================================",
           "   Sandbox — 障害対応のお題（サーバー編 3：130〜138）：お題 121〜129 を解答例どおりに仕上げた状態に、問い合わせ 1 件分の障害を入れたテンプレート",
           "   generated by gen_tshoot_sv3.py — do not edit by hand",
           "   ===================================================================== */"]
    snaps = {}
    for n in sorted(set(s["base"] for s in SCEN)):
        snaps[str(n)] = strip(json.load(open(os.path.join(SNAP, "odai%d.json" % n))))
    out.append("const SV3_SNAP=%s;" % json.dumps(snaps, ensure_ascii=False, separators=(",", ":")))
    out.append(r"""function tsSv3Base(B,k){ const S=JSON.parse(JSON.stringify(SV3_SNAP[k])), D=B.net.data;
  S.devs.forEach(function(d){ const L=d.cfg&&d.cfg.lx; if(L&&L.apps) Object.keys(L.apps).forEach(function(s){ const f=L.apps[s].fd; if(f) f.t=Date.now(); }); /* ログを書き続けるアプリの時計は開いた時刻から（完成形を作った日からの分を一度に書かない） */ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); });
  Object.keys(S).forEach(function(x){ if(x==="devs"||x==="links") return; if(x==="seq") D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; });
  B.net.recompute(); }
/* 障害を入れる手順は順番に（コマンドが非同期でも次を待つ）。cron やタイマーの追いつきは止めておく */
var TS_SV3_Q=Promise.resolve(true);
function tsSv3Lx(N,id,cmds){ return new Promise(function(done){ const s=new LxShell(N,id,{remote:true}); s.silent=true; s.noHist=true; let i=0, g=0;
  const idle=function(){ return !s.busy&&!(s.remote&&s.remote.busy); };
  const sub=function(c){ const ct=lxCronTick; lxCronTick=function(){ return []; }; try{ s.submit(c); } finally{ lxCronTick=ct; } };
  const step=function(){ for(;;){ if(!idle()){ if(g++>4000){ done(false); return; } setTimeout(step,5); return; } const cur=s.remote||s; if(cur.pend){ sub("y"); continue; } if(i>=cmds.length) break; sub(cmds[i++]); }
    try{ N.recompute(); }catch(e){} done(true); };
  step(); }); }
function tsSv3Win(N,id,cmds){ return new Promise(function(done){ const s=new PcShell(N,id); s.silent=true; let i=0, g=0;
  const idle=function(){ return !s.busy&&!(s.remote&&s.remote.busy); };
  const step=function(){ for(;;){ if(!idle()){ if(g++>4000){ done(false); return; } setTimeout(step,5); return; } const cur=s.remote||s; if(cur.pend){ s.submit("y"); continue; } if(i>=cmds.length) break; s.submit(cmds[i++]); }
    try{ N.recompute(); }catch(e){} done(true); };
  step(); }); }
function tsSv3Do(N,steps){ const B=new Builder(N); steps.forEach(function(st){ TS_SV3_Q=TS_SV3_Q.then(function(){ try{
      if(st.lx) return tsSv3Lx(N,st.lx,st.c); if(st.ps) return tsSv3Win(N,st.ps,st.c); st.js(N,B); N.recompute(); return true; }catch(e){ if(typeof console!=="undefined") console.error(e); return false; } }); }); }""")
    rows = []
    for s in SCEN:
        live = []
        for st in s["steps"]:
            if st[0] == "lx":
                live.append("{lx:%s,c:%s}" % (js(st[1]), js(st[2])))
            elif st[0] == "ps":
                live.append("{ps:%s,c:%s}" % (js(st[1]), js(st[2])))
            else:
                live.append("{js:function(N,B){ %s }}" % st[1])
        fn = ",tsLiveFn:function(N){ tsSv3Do(N,[%s]); }" % ",".join(live)
        desc = "お題集のお題 %s。%s［お題 %d（%s）の完成形に、この申告の原因となる障害を入れてあります］" % (s["no"], s["ticket"], s["base"], BASES[s["base"]])
        note = ["お題 %s %s" % (s["no"], s["title"]), "障害対応：お題集の「お題 %s」" % s["no"], ""] + s["note"]
        rows.append("{id:%s,name:%s,tag:\"障害対応\",desc:%s,saved:true,tsNo:%s,tsTicket:%s,tsLive:[]%s,\n  build:function(B){ tsSv3Base(B,%s); },\n  notes:odaiNote(-280,40,%s)}"
                    % (js(s["id"]), js("お題 %s %s（障害あり）" % (s["no"], s["title"])), js(desc), js(s["no"]), js(s["ticket"]), fn, js(str(s["base"])), js(note)))
    out.append("const SV3_TS=[\n" + ",\n".join(rows) + "\n];")
    out.append("TS_TPL.push.apply(TS_TPL,SV3_TS); TEMPLATES.push.apply(TEMPLATES,SV3_TS);")
    p = os.path.join(D, "add_tshoot_sv3.js")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("wrote add_tshoot_sv3.js", len(SCEN), "scenarios", os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
