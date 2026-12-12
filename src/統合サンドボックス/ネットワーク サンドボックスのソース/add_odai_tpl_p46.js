/* サーバー編 3：お題 121〜129（配置のみ） */
var ODAI_TPL_P46=[
{id:"odai121",name:"お題 121 Linux のファイル共有 NFS・Samba（配置のみ）",tag:"お題",desc:"お題集のお題 121 の構成です。構成：ファイルサーバー FS01（Rocky Linux 9・追加ディスク /dev/vdb 50 GB）、Web サーバー WEB01・WEB02、営業部の PC01（Windows 11）、GW-RT。FS01 から NFS で Web のコンテンツとバックアップ先を、Samba で部署の共有フォルダーを出します。",
  build:function(B){
    B.dev("router","rt","GW-RT",420,40); B.dev("switch","sw1","SW-SRV",220,200); B.dev("switch","sw2","SW-CL",640,200);
    B.linux("fs","FS01",80,360,"10.121.10.10","255.255.255.0","10.121.10.1"); B.lxDisk("fs","vdb",50);
    B.linux("web1","WEB01",240,360,"10.121.10.21","255.255.255.0","10.121.10.1"); B.linux("web2","WEB02",400,360,"10.121.10.22","255.255.255.0","10.121.10.1");
    B.win("pc","PC01",640,360,"10.121.20.31","255.255.255.0","10.121.20.1","cli");
    B.link("rt","GigabitEthernet0/0","sw1","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","sw2","GigabitEthernet0/1");
    B.link("sw1","FastEthernet0/1","fs","Ethernet0"); B.link("sw1","FastEthernet0/2","web1","Ethernet0"); B.link("sw1","FastEthernet0/3","web2","Ethernet0"); B.link("sw2","FastEthernet0/1","pc","Ethernet0");
    B.conf("rt","hostname GW-RT\ninterface GigabitEthernet0/0\n ip address 10.121.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n ip address 10.121.20.1 255.255.255.0\n no shutdown");
    ["fs","web1","web2"].forEach(function(id){ B.lxFile(id,"/etc/hosts","127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n10.121.10.10  fs01.minato.local fs01\n10.121.10.21  web01.minato.local web01\n10.121.10.22  web02.minato.local web02\n"); });
    B.net.recompute(); },
  notes:odaiNote(-280,40,["お題 121 Linux のファイル共有","","① FS01：/dev/vdb を LVM（40 GB）→ /srv","② NFS：/srv/nfs/web（読み取り専用）と","   /srv/nfs/backup（all_squash）","③ WEB01・WEB02 が NFS をマウント（fstab）","   httpd でそのまま公開（SELinux に注意）","④ Samba：営業部の sales と全員の public","⑤ PC01 から net use、WEB01 から smbclient"])},
{id:"odai122",name:"お題 122 Linux を Active Directory に参加させる（配置のみ）",tag:"お題",desc:"お題集のお題 122 の構成です。構成：DC01（Windows Server 2022・AD DS と DNS、ドメイン minato.local は作成済み）、業務サーバー APP01・APP02（Rocky Linux 9、入れたばかり）、運用端末 OPS01（Rocky Linux 9）、GW-RT。AD のユーザーとグループ（tanaka・suzuki・sato、Linux-Admins・Linux-Users）は作成済みです。APP01・APP02 を realm（SSSD）でドメインに参加させ、AD のアカウントで SSH と sudo ができるようにします。",
  build:function(B){
    B.dev("router","rt","GW-RT",420,40); B.dev("switch","sw1","SW-SRV",220,200); B.dev("switch","sw2","SW-OPS",640,200);
    B.win("dc","DC01",60,360,"10.122.10.11","255.255.255.0","10.122.10.1","srv",["127.0.0.1"]);
    B.linux("app1","APP01",220,360,"10.122.10.21","255.255.255.0","10.122.10.1"); B.linux("app2","APP02",380,360,"10.122.10.22","255.255.255.0","10.122.10.1");
    B.linux("ops","OPS01",640,360,"10.122.20.31","255.255.255.0","10.122.20.1");
    B.link("rt","GigabitEthernet0/0","sw1","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","sw2","GigabitEthernet0/1");
    B.link("sw1","FastEthernet0/1","dc","Ethernet0"); B.link("sw1","FastEthernet0/2","app1","Ethernet0"); B.link("sw1","FastEthernet0/3","app2","Ethernet0"); B.link("sw2","FastEthernet0/1","ops","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.122.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description OPS segment\n ip address 10.122.20.1 255.255.255.0\n no shutdown\nntp master 3\n");
    B.lxSet("app1",{host:"app01.minato.local"}); B.lxSet("app2",{host:"app02.minato.local"}); B.lxSet("ops",{host:"ops01.minato.local"});
    ["app1","app2"].forEach(function(id){ B.net.dev(id).cfg.dns=["10.122.10.1"]; }); B.net.dev("ops").cfg.dns=["10.122.10.11"];
    B.winSet("dc",{host:"DC01",tz:"Tokyo Standard Time"}); B.net.recompute(); B.winForest("dc","minato.local","MINATO");
    const pw=" -AccountPassword (ConvertTo-SecureString \"Mk#Pass2026\" -AsPlainText -Force) -Enabled $true", ou="OU=Staff,DC=minato,DC=local";
    B.winPs("dc",["New-ADOrganizationalUnit -Name Staff","New-ADOrganizationalUnit -Name LinuxServers",
      "New-ADUser -Name \"Tanaka Taro\" -SamAccountName tanaka -UserPrincipalName tanaka@minato.local -Path \""+ou+"\""+pw,
      "New-ADUser -Name \"Suzuki Ichiro\" -SamAccountName suzuki -UserPrincipalName suzuki@minato.local -Path \""+ou+"\""+pw,
      "New-ADUser -Name \"Sato Hanako\" -SamAccountName sato -UserPrincipalName sato@minato.local -Path \""+ou+"\""+pw,
      "New-ADGroup -Name Linux-Admins -GroupScope Global -Path \""+ou+"\"","New-ADGroup -Name Linux-Users -GroupScope Global -Path \""+ou+"\"",
      "Add-ADGroupMember -Identity Linux-Admins -Members tanaka","Add-ADGroupMember -Identity Linux-Users -Members suzuki",
      "Add-DnsServerPrimaryZone -NetworkId 10.122.10.0/24 -ReplicationScope Forest"]);
    B.lxFile("ops","/etc/hosts","127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n10.122.10.21  app01.minato.local app01\n10.122.10.22  app02.minato.local app02\n");
    B.net.recompute(); },
  notes:odaiNote(-280,40,["お題 122 Linux を AD に参加させる","","① APP01・APP02 の DNS を DC01 に向ける","② realm discover → 必要なパッケージを入れる","③ realm join（OU=LinuxServers に作る）","④ ログインできるのは Linux-Admins と","   Linux-Users だけ（realm permit）","⑤ Linux-Admins は sudo できる","⑥ OPS01 から AD のユーザーで ssh","   （ホームは自動で作られる）"])},
{id:"odai123",name:"お題 123 運用の仕組み（性能の記録・ログのローテーション・journald・容量の監視）（配置のみ）",tag:"お題",desc:"お題集のお題 123 の構成です。業務サーバー APP01（Rocky Linux 9）では Java の業務アプリ minato-app（systemd のサービス、ユーザー minato）が動いていて、/var/log/minato にログを書き続けています（ローテーションの設定はまだありません）。追加ディスク /dev/vdb は LVM で /data にマウント済みです。性能の記録（sysstat）、ログのローテーション（logrotate）、journald の永続化、容量の監視（スクリプトと systemd のタイマー）を作ります。",
  build:function(B){
    B.dev("router","rt","GW-RT",420,40); B.dev("switch","sw1","SW-SRV",420,200);
    B.linux("app","APP01",420,360,"10.123.10.21","255.255.255.0","10.123.10.1"); B.lxDisk("app","vdb",10);
    B.link("rt","GigabitEthernet0/0","sw1","GigabitEthernet0/1"); B.link("sw1","FastEthernet0/1","app","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n ip address 10.123.10.1 255.255.255.0\n no shutdown\nntp master 3\n");
    B.lxSet("app",{host:"app01.minato.local"}); B.lxPkgs("app",["java-17-openjdk-headless"]);
    B.lx("app",["groupadd -g 980 minato","useradd -r -u 980 -g minato -d /opt/minato -s /sbin/nologin minato","mkdir -p /opt/minato /var/log/minato","chown -R minato:minato /opt/minato /var/log/minato","chmod 775 /var/log/minato",
      "pvcreate /dev/vdb","vgcreate vgdata /dev/vdb","lvcreate -l 100%FREE -n lvdata vgdata","mkfs.xfs /dev/vgdata/lvdata","mkdir /data","echo '/dev/vgdata/lvdata  /data  xfs  defaults  0 0' >> /etc/fstab","mount -a"]);
    const net=B.net, dv=net.dev("app"), L=lxOf(dv), now=Date.now();
    L.fs["/opt/minato/app.jar"]="PK\u0003\u0004（Java のアプリ本体）\n"; svSetMeta(L,"/opt/minato/app.jar",{o:"minato",g:"minato",m:"644"});
    L.fs["/etc/systemd/system/minato-app.service"]="[Unit]\nDescription=Minato order application\nAfter=network-online.target\n\n[Service]\nType=simple\nUser=minato\nGroup=minato\nWorkingDirectory=/opt/minato\nExecStart=/usr/bin/java -Xms256m -Xmx512m -jar /opt/minato/app.jar\nSuccessExitStatus=143\n\n[Install]\nWantedBy=multi-user.target\n";
    L.apps={"minato-app":{log:"/var/log/minato/app.log",rate:420,user:"minato",group:"minato",comm:"java",hup:"exit",cmdline:"/usr/bin/java -Xms256m -Xmx512m -jar /opt/minato/app.jar",cpu:2.4,memKB:430000,
      lines:["INFO  [http-nio-8080-exec-#] c.m.order.web.OrderController - GET /api/orders/# 200 #ms","INFO  [http-nio-8080-exec-#] c.m.order.web.OrderController - POST /api/orders 201 #ms","INFO  [http-nio-8080-exec-#] c.m.stock.StockService - stock checked: item=A-# qty=#","WARN  [scheduling-1] c.m.batch.SyncJob - upstream slow: # ms (retry #)","DEBUG [http-nio-8080-exec-#] c.m.order.repo.OrderRepository - select took #ms"]}};
    unitLoad(net,dv,"minato-app.service"); L.en["minato-app"]=true;
    opsL(dv); L.fs["/var/log/minato/app.log"]=""; svSetMeta(L,"/var/log/minato/app.log",{o:"minato",g:"minato",m:"644"}); net.lxStart("app","minato-app",true); opsFlush(net,dv);
    L.fsz["/var/log/minato/app.log"]=1503238553; L.fmt["/var/log/minato/app.log"]=now;
    L.fs["/var/log/minato/access.log"]=["10.123.20.15","10.123.20.18","10.123.20.22"].map(function(ip,i){ return ip+" - - [15/Nov/2026:0"+(8+i)+":0"+i+":12 +0900] \"GET /api/orders HTTP/1.1\" 200 "+(812+i*37); }).join("\n")+"\n"; L.fsz["/var/log/minato/access.log"]=644245094; L.fmt["/var/log/minato/access.log"]=now-120000; svSetMeta(L,"/var/log/minato/access.log",{o:"minato",g:"minato",m:"644"});
    L.perf=L.perf||{}; L.perf.bootT=now-17*86400000-3*3600000;
    B.net.recompute(); },
  notes:odaiNote(-280,40,["お題 123 運用の仕組み","","① sysstat：10 分ごとに性能を記録（sar）","② /var/log/minato/*.log を毎日ローテート","   14 日分・圧縮。アプリはログを開き直せない","③ journald を永続化（上限 500M）","   再起動しても前回の起動のログが見られる","④ 容量の監視：使用率 80% 以上で syslog に警告","   スクリプト＋systemd のタイマー（10 分ごと）","⑤ /data を埋めて警告が出ることを確かめる"])},
{id:"odai124",name:"お題 124 パッチ適用（社内リポジトリ・dnf・カーネル・WSUS と GPO）（配置のみ）",tag:"お題",desc:"お題集のお題 124 の構成です。業務サーバー（APP01・APP02・DB01、Rocky Linux 9）と PC01・PC02（Windows 11）はインターネットに出られません。インターネットに出られるのは REPO01（Rocky Linux 9、/var/www/html/repos に 60 GB のディスク）と WSUS01（Windows Server 2022、D: に 100 GB）だけです。REPO01 に社内リポジトリを、WSUS01 に WSUS を作り、Linux は dnf で、Windows は GPO で WSUS を向けて更新します。DC01（AD DS・DNS、minato.local）は構築済み、PC01 は OU=Pilot、PC02 は OU=Production にあります。",
  build:function(B){ const N=B.net;
    B.dev("router","rt","GW-RT",520,40); B.dev("switch","sws","SW-SRV",300,200); B.dev("switch","swc","SW-CL",820,200);
    B.win("dc","DC01",60,370,"10.124.10.11","255.255.255.0","10.124.10.1","srv",["127.0.0.1"]); B.win("wsus","WSUS01",190,370,"10.124.10.12","255.255.255.0","10.124.10.1","srv",["10.124.10.11"]); B.winDisk("wsus",100);
    B.linux("repo","REPO01",320,370,"10.124.10.30","255.255.255.0","10.124.10.1"); B.lxDisk("repo","vdb",60);
    B.linux("app1","APP01",440,370,"10.124.10.21","255.255.255.0","10.124.10.1"); B.linux("app2","APP02",560,370,"10.124.10.22","255.255.255.0","10.124.10.1"); B.linux("db","DB01",680,370,"10.124.10.31","255.255.255.0","10.124.10.1");
    B.win("pc1","PC01",780,370,"10.124.20.101","255.255.255.0","10.124.20.1","cli",["10.124.10.11"]); B.win("pc2","PC02",900,370,"10.124.20.102","255.255.255.0","10.124.20.1","cli",["10.124.10.11"]);
    B.link("rt","GigabitEthernet0/0","sws","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","swc","GigabitEthernet0/1");
    ["dc","wsus","repo","app1","app2","db"].forEach(function(id,i){ B.link("sws","FastEthernet0/"+(i+1),id,"Ethernet0"); }); B.link("swc","FastEthernet0/1","pc1","Ethernet0"); B.link("swc","FastEthernet0/2","pc2","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.124.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description CLIENT segment\n ip address 10.124.20.1 255.255.255.0\n no shutdown\nntp master 3\n");
    [["repo","repo01"],["app1","app01"],["app2","app02"],["db","db01"]].forEach(function(x){ B.lxSet(x[0],{host:x[1]+".minato.local"}); N.dev(x[0]).cfg.dns=["10.124.10.11"]; });
    ["app1","app2","db"].forEach(function(id){ lxOf(N.dev(id)).noInternet=true; }); ["pc1","pc2"].forEach(function(id){ winOf(N.dev(id)).noInternet=true; });
    B.lx("repo",["pvcreate /dev/vdb","vgcreate vgrepo /dev/vdb","lvcreate -l 100%FREE -n lvrepo vgrepo","mkfs.xfs /dev/vgrepo/lvrepo","mkdir -p /var/www/html/repos","echo '/dev/vgrepo/lvrepo  /var/www/html/repos  xfs  defaults  0 0' >> /etc/fstab","mount -a"]);
    B.lxPkgs("app2",["httpd"]); B.lx("app2",["systemctl enable --now httpd","firewall-cmd --permanent --add-service=http","firewall-cmd --reload"]);
    B.lxPkgs("db",["mariadb-server"]); B.lx("db",["systemctl enable --now mariadb","firewall-cmd --permanent --add-service=mysql","firewall-cmd --reload"]);
    B.winSet("dc",{host:"DC01",tz:"Tokyo Standard Time"}); B.winSet("wsus",{host:"WSUS01",tz:"Tokyo Standard Time"}); B.winSet("pc1",{host:"PC01"}); B.winSet("pc2",{host:"PC02"});
    N.recompute(); B.winForest("dc","minato.local","MINATO");
    B.winPs("dc",["New-ADOrganizationalUnit -Name Servers","New-ADOrganizationalUnit -Name PCs","New-ADOrganizationalUnit -Name Pilot -Path \"OU=PCs,DC=minato,DC=local\"","New-ADOrganizationalUnit -Name Production -Path \"OU=PCs,DC=minato,DC=local\"",
      "Add-DnsServerResourceRecordA -ZoneName minato.local -Name repo01 -IPv4Address 10.124.10.30","Add-DnsServerResourceRecordA -ZoneName minato.local -Name app01 -IPv4Address 10.124.10.21","Add-DnsServerResourceRecordA -ZoneName minato.local -Name app02 -IPv4Address 10.124.10.22","Add-DnsServerResourceRecordA -ZoneName minato.local -Name db01 -IPv4Address 10.124.10.31"]);
    N.recompute(); B.winJoin("wsus","dc","OU=Servers,DC=minato,DC=local"); B.winJoin("pc1","dc","OU=Pilot,OU=PCs,DC=minato,DC=local"); B.winJoin("pc2","dc","OU=Production,OU=PCs,DC=minato,DC=local");
    B.winPs("wsus",["Initialize-Disk -Number 1 -PartitionStyle GPT","New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter D","Format-Volume -DriveLetter D -FileSystem NTFS -NewFileSystemLabel WSUS -Confirm:$false"]);
    N.recompute(); },
  notes:odaiNote(-280,40,["お題 124 パッチ適用","","Linux","① REPO01 に社内リポジトリ（reposync・httpd）","② APP・DB を社内リポジトリに向ける","③ APP01 で先に試す（--security・カーネル）","④ DB01 の MariaDB は版を固定（versionlock）","","Windows","⑤ WSUS01 に WSUS（D:\\WSUS、同期）","⑥ GPO で PC を WSUS へ（Pilot・Production）","⑦ Pilot に承認 → PC01 で更新・再起動"])},
{id:"odai125",name:"お題 125 IIS と AD CS（社内 CA と HTTPS）（配置のみ）",tag:"お題",desc:"お題集のお題 125 の構成です。DC01（AD DS・DNS、minato.local）は構築済みで、CA01・WEB01（Windows Server 2022）と PC01（Windows 11）はドメインに参加済みです。CA01 にエンタープライズのルート CA を、WEB01 に IIS で社内ポータル（www.minato.local、コンテンツは C:\\Sites\\intranet）を作り、CA が出した証明書で HTTPS にします。社員は Windows 認証で入ります。LNX01（Rocky Linux 9）からも証明書のエラーなしで見られるようにします。社員 tanaka のパスワードは Mk#Pass2026、ドメインの Administrator は P@ssw0rd です。",
  build:function(B){ const N=B.net;
    B.dev("router","rt","GW-RT",460,40); B.dev("switch","sws","SW-SRV",260,200); B.dev("switch","swc","SW-CL",720,200);
    B.win("dc","DC01",60,370,"10.125.10.11","255.255.255.0","10.125.10.1","srv",["127.0.0.1"]); B.win("ca","CA01",200,370,"10.125.10.12","255.255.255.0","10.125.10.1","srv",["10.125.10.11"]);
    B.win("web","WEB01",340,370,"10.125.10.21","255.255.255.0","10.125.10.1","srv",["10.125.10.11"]); B.linux("lnx","LNX01",480,370,"10.125.10.31","255.255.255.0","10.125.10.1");
    B.win("pc","PC01",720,370,"10.125.20.101","255.255.255.0","10.125.20.1","cli",["10.125.10.11"]);
    B.link("rt","GigabitEthernet0/0","sws","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","swc","GigabitEthernet0/1");
    ["dc","ca","web","lnx"].forEach(function(id,i){ B.link("sws","FastEthernet0/"+(i+1),id,"Ethernet0"); }); B.link("swc","FastEthernet0/1","pc","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.125.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description CLIENT segment\n ip address 10.125.20.1 255.255.255.0\n no shutdown\nntp master 3\n");
    B.lxSet("lnx",{host:"lnx01.minato.local"}); N.dev("lnx").cfg.dns=["10.125.10.11"];
    B.winSet("dc",{host:"DC01",tz:"Tokyo Standard Time"}); B.winSet("ca",{host:"CA01",tz:"Tokyo Standard Time"}); B.winSet("web",{host:"WEB01",tz:"Tokyo Standard Time"}); B.winSet("pc",{host:"PC01"});
    N.recompute(); B.winForest("dc","minato.local","MINATO");
    const pw=" -AccountPassword (ConvertTo-SecureString \"Mk#Pass2026\" -AsPlainText -Force) -Enabled $true", ou="OU=Staff,DC=minato,DC=local";
    B.winPs("dc",["New-ADOrganizationalUnit -Name Servers","New-ADOrganizationalUnit -Name PCs","New-ADOrganizationalUnit -Name Staff",
      "New-ADUser -Name \"Tanaka Taro\" -SamAccountName tanaka -UserPrincipalName tanaka@minato.local -Path \""+ou+"\""+pw,"New-ADUser -Name \"Suzuki Ichiro\" -SamAccountName suzuki -UserPrincipalName suzuki@minato.local -Path \""+ou+"\""+pw,
      "Add-DnsServerResourceRecordA -ZoneName minato.local -Name lnx01 -IPv4Address 10.125.10.31"]);
    N.recompute(); B.winJoin("ca","dc","OU=Servers,DC=minato,DC=local"); B.winJoin("web","dc","OU=Servers,DC=minato,DC=local"); B.winJoin("pc","dc","OU=PCs,DC=minato,DC=local");
    B.winPs("web",["New-Item -ItemType Directory -Path C:\\Sites\\intranet","Set-Content -Path C:\\Sites\\intranet\\index.html -Value '<h1>MINATO Intranet</h1><p>社内ポータル</p>'"]);
    N.recompute(); },
  notes:odaiNote(-280,40,["お題 125 IIS と AD CS","","① CA01 にエンタープライズのルート CA","   MINATO-CA（SHA256・2048 ビット・10 年）","   Web 登録（/CertEnroll で CA 証明書を配る）","② WEB01 に IIS（サイト intranet）","   www.minato.local（DNS に登録）","③ WebServer テンプレートで証明書を取り HTTPS に","   WEB01 に登録の権限を与える","④ 匿名をやめて Windows 認証","⑤ PC01：GPO で CA を信頼 → https で開ける","⑥ LNX01：CA 証明書を入れて curl で開ける"])},
{id:"odai126",name:"お題 126 Windows フェイルオーバークラスタ（iSCSI の共有ディスク）（配置のみ）",tag:"お題",desc:"お題集のお題 126 の構成です。DC01（AD DS・DNS、minato.local）は構築済みで、STOR01・NODE01・NODE02（Windows Server 2022）と PC01（Windows 11）はドメインに参加済みです。STOR01 の D:（200 GB）に iSCSI ターゲットを作り、NODE01・NODE02 で共有ディスクとして使ってフェイルオーバークラスタ MINATO-CL（10.126.10.50）を作ります。その上にクラスター化したファイルサーバー FS-CL（10.126.10.51）を作り、共有 Data を出します。社員 tanaka のパスワードは Mk#Pass2026、ドメインの Administrator は P@ssw0rd です。",
  build:function(B){ const N=B.net;
    B.dev("router","rt","GW-RT",460,40); B.dev("switch","sws","SW-SRV",260,200); B.dev("switch","swc","SW-CL",720,200);
    B.win("dc","DC01",60,370,"10.126.10.11","255.255.255.0","10.126.10.1","srv",["127.0.0.1"]); B.win("stor","STOR01",200,370,"10.126.10.20","255.255.255.0","10.126.10.1","srv",["10.126.10.11"]); B.winDisk("stor",200);
    B.win("n1","NODE01",340,370,"10.126.10.31","255.255.255.0","10.126.10.1","srv",["10.126.10.11"]); B.win("n2","NODE02",480,370,"10.126.10.32","255.255.255.0","10.126.10.1","srv",["10.126.10.11"]);
    B.win("pc","PC01",720,370,"10.126.20.101","255.255.255.0","10.126.20.1","cli",["10.126.10.11"]);
    B.link("rt","GigabitEthernet0/0","sws","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","swc","GigabitEthernet0/1");
    ["dc","stor","n1","n2"].forEach(function(id,i){ B.link("sws","FastEthernet0/"+(i+1),id,"Ethernet0"); }); B.link("swc","FastEthernet0/1","pc","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.126.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description CLIENT segment\n ip address 10.126.20.1 255.255.255.0\n no shutdown\nntp master 3\n");
    B.winSet("dc",{host:"DC01",tz:"Tokyo Standard Time"}); B.winSet("stor",{host:"STOR01",tz:"Tokyo Standard Time"}); B.winSet("n1",{host:"NODE01",tz:"Tokyo Standard Time"}); B.winSet("n2",{host:"NODE02",tz:"Tokyo Standard Time"}); B.winSet("pc",{host:"PC01"});
    N.recompute(); B.winForest("dc","minato.local","MINATO");
    const pw=" -AccountPassword (ConvertTo-SecureString \"Mk#Pass2026\" -AsPlainText -Force) -Enabled $true", ou="OU=Staff,DC=minato,DC=local";
    B.winPs("dc",["New-ADOrganizationalUnit -Name Servers","New-ADOrganizationalUnit -Name PCs","New-ADOrganizationalUnit -Name Staff",
      "New-ADUser -Name \"Tanaka Taro\" -SamAccountName tanaka -UserPrincipalName tanaka@minato.local -Path \""+ou+"\""+pw,"New-ADUser -Name \"Suzuki Ichiro\" -SamAccountName suzuki -UserPrincipalName suzuki@minato.local -Path \""+ou+"\""+pw]);
    N.recompute(); ["stor","n1","n2"].forEach(function(id){ B.winJoin(id,"dc","OU=Servers,DC=minato,DC=local"); }); B.winJoin("pc","dc","OU=PCs,DC=minato,DC=local");
    B.winPs("stor",["Initialize-Disk -Number 1 -PartitionStyle GPT","New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter D","Format-Volume -DriveLetter D -FileSystem NTFS -NewFileSystemLabel Storage -Confirm:$false"]);
    N.recompute(); },
  notes:odaiNote(-280,40,["お題 126 フェイルオーバークラスタ","","① STOR01：iSCSI ターゲット","   Witness 1 GB と Data 100 GB（D:\\iSCSI）","   NODE01・NODE02 だけが接続できる","② NODE01・NODE02 から接続（再起動後も）","③ NODE01 で 2 つのディスクを初期化・フォーマット","④ 検証して MINATO-CL（10.126.10.50）を作る","   ディスク監視（Witness）でクォーラム","⑤ ファイルサーバー FS-CL（10.126.10.51）","   共有 Data（Domain Users は変更）","⑥ PC01 から \\\\FS-CL\\Data、切り替えても使える"])},
{id:"odai127",name:"お題 127 メールサーバー（Postfix）とプロキシ（Squid）（配置のみ）",tag:"お題",desc:"お題集のお題 127 の構成です。社内のサーバー（10.127.10.0/24）と PC（10.127.20.0/24）は、GW-RT のアクセスリストでインターネット（203.0.113.0/24）に直接は出られません。出られるのは PROXY01（Web）と MAIL01（SMTP）だけです。DNS01 は社内の名前とインターネットの名前を引ける DNS サーバー、EXT01 はインターネット側の Web（www.example.com など）と取引先のメールサーバー（mail.example.net）の役です。MAIL01・PROXY01・APP01 は Rocky Linux 9 を入れた直後、PC01 は Windows 11 です。",
  build:function(B){ const N=B.net;
    B.dev("router","rt","GW-RT",480,40); B.dev("switch","sws","SW-SRV",260,200); B.dev("switch","swc","SW-CL",700,200);
    B.dev("server","dns","DNS01",40,370); B.pc("dns","10.127.10.53","255.255.255.0","10.127.10.1");
    B.linux("mail","MAIL01",170,370,"10.127.10.25","255.255.255.0","10.127.10.1"); B.linux("proxy","PROXY01",300,370,"10.127.10.30","255.255.255.0","10.127.10.1"); B.linux("app","APP01",430,370,"10.127.10.21","255.255.255.0","10.127.10.1");
    B.win("pc","PC01",700,370,"10.127.20.101","255.255.255.0","10.127.20.1","cli",["10.127.10.53"]); B.linux("ext","EXT01",900,40,"203.0.113.10","255.255.255.0","203.0.113.1");
    B.link("rt","GigabitEthernet0/0","sws","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","swc","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/2","ext","Ethernet0");
    ["dns","mail","proxy","app"].forEach(function(id,i){ B.link("sws","FastEthernet0/"+(i+1),id,"Ethernet0"); }); B.link("swc","FastEthernet0/1","pc","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.127.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description CLIENT segment\n ip address 10.127.20.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/2\n description to Internet\n ip address 203.0.113.1 255.255.255.0\n ip access-group TO-INTERNET out\n no shutdown\nip access-list extended TO-INTERNET\n permit tcp host 10.127.10.30 any eq www\n permit tcp host 10.127.10.30 any eq 443\n permit tcp host 10.127.10.25 any eq smtp\n deny   ip any any\nntp master 3\n");
    B.dnsSrv("dns",[{name:"dns01.minato.local",ip:"10.127.10.53"},{name:"mail01.minato.local",ip:"10.127.10.25"},{name:"proxy01.minato.local",ip:"10.127.10.30"},{name:"app01.minato.local",ip:"10.127.10.21"},{name:"pc01.minato.local",ip:"10.127.20.101"},{name:"minato.local",mx:"10 mail01.minato.local"},
      {name:"www.example.com",ip:"203.0.113.10"},{name:"www.example.net",ip:"203.0.113.10"},{name:"www.games.example",ip:"203.0.113.10"},{name:"mail.example.net",ip:"203.0.113.10"},{name:"example.net",mx:"10 mail.example.net"}]);
    [["mail","mail01"],["proxy","proxy01"],["app","app01"]].forEach(function(x){ B.lxSet(x[0],{host:x[1]+".minato.local"}); N.dev(x[0]).cfg.dns=["10.127.10.53"]; });
    ["mail","app"].forEach(function(id){ lxOf(N.dev(id)).noInternet=true; }); B.winSet("pc",{host:"PC01"});
    B.lx("mail",["useradd -m ops1","echo 'ops1:Ops#Mail2026' | chpasswd"]);
    B.lxSet("ext",{host:"mail.example.net"}); N.dev("ext").cfg.dns=["203.0.113.53"]; B.lxPkgs("ext",["httpd","postfix"]);
    B.lxFile("ext","/etc/httpd/conf.d/vhosts.conf","<VirtualHost *:80>\n    ServerName www.example.com\n    DocumentRoot /var/www/example.com\n</VirtualHost>\n<VirtualHost *:80>\n    ServerName www.example.net\n    DocumentRoot /var/www/example.net\n</VirtualHost>\n<VirtualHost *:80>\n    ServerName www.games.example\n    DocumentRoot /var/www/games\n</VirtualHost>\n");
    B.lxFile("ext","/var/www/example.com/index.html","<h1>Example Domain</h1>\n<p>This domain is for use in illustrative examples in documents.</p>\n"); B.lxFile("ext","/var/www/example.net/index.html","<h1>Example Net</h1>\n<p>取引先のサイト</p>\n"); B.lxFile("ext","/var/www/games/index.html","<h1>Free Games!</h1>\n");
    B.lx("ext",["useradd -m partner","postconf -e 'inet_interfaces = all'","postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, example.net'","postconf -e 'mydomain = example.net'","systemctl enable --now httpd postfix","firewall-cmd --permanent --add-service=http --add-service=smtp","firewall-cmd --reload"]);
    N.recompute(); },
  notes:odaiNote(-280,40,["お題 127 メールとプロキシ","","① PROXY01 に Squid（3128/tcp）","   社内の 2 つのセグメントだけ使える","   .games.example は禁止","② PC01 はプロキシ経由で Web を見る","③ MAIL01・APP01 の dnf もプロキシ経由","④ MAIL01 に Postfix（minato.local のメール）","   Maildir、admin → ops1、サーバーだけ中継","⑤ APP01 は MAIL01 へ送るだけ（null client）","⑥ 取引先（example.net）へも届く","   PC01 からの外向きの中継は断られる"])},
{id:"odai128",name:"お題 128 Pacemaker の HA クラスター（VIP と Apache）（配置のみ）",tag:"お題",desc:"お題集のお題 128 の構成です。NODE1・NODE2（Rocky Linux 9、入れたばかり）で Pacemaker／Corosync のクラスター webcluster を作り、仮想 IP 10.128.10.100（www.minato.local）と Apache をまとめて片方で動かします。片方が止まっても、もう片方が引き継ぎます。DNS01 は名前を引ける DNS サーバー、CL01 は確認用の端末です。各ノードの /var/www/html/index.html には、どちらのノードが応えたか分かるように名前を書いてあります。",
  build:function(B){ const N=B.net;
    B.dev("router","rt","GW-RT",420,40); B.dev("switch","sws","SW-SRV",260,200); B.dev("switch","swc","SW-CL",620,200);
    B.dev("server","dns","DNS01",60,370); B.pc("dns","10.128.10.53","255.255.255.0","10.128.10.1");
    B.linux("n1","NODE1",220,370,"10.128.10.11","255.255.255.0","10.128.10.1"); B.linux("n2","NODE2",380,370,"10.128.10.12","255.255.255.0","10.128.10.1"); B.linux("cl","CL01",620,370,"10.128.20.50","255.255.255.0","10.128.20.1");
    B.link("rt","GigabitEthernet0/0","sws","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","swc","GigabitEthernet0/1");
    B.link("sws","FastEthernet0/1","dns","Ethernet0"); B.link("sws","FastEthernet0/2","n1","Ethernet0"); B.link("sws","FastEthernet0/3","n2","Ethernet0"); B.link("swc","FastEthernet0/1","cl","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.128.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description CLIENT segment\n ip address 10.128.20.1 255.255.255.0\n no shutdown\nntp master 3\n");
    B.dnsSrv("dns",[{name:"node1.minato.local",ip:"10.128.10.11"},{name:"node2.minato.local",ip:"10.128.10.12"},{name:"www.minato.local",ip:"10.128.10.100"},{name:"cl01.minato.local",ip:"10.128.20.50"}]);
    [["n1","node1"],["n2","node2"],["cl","cl01"]].forEach(function(x){ B.lxSet(x[0],{host:x[1]+".minato.local"}); N.dev(x[0]).cfg.dns=["10.128.10.53"]; });
    B.lxFile("n1","/var/www/html/index.html","<h1>MINATO Web</h1>\n<p>served by node1</p>\n"); B.lxFile("n2","/var/www/html/index.html","<h1>MINATO Web</h1>\n<p>served by node2</p>\n");
    N.recompute(); },
  notes:odaiNote(-280,40,["お題 128 Pacemaker の HA クラスター","","① 両ノード：HighAvailability リポジトリ","   pcs・pacemaker・httpd、firewalld、hacluster","② pcs host auth → cluster setup（webcluster）","③ STONITH（演習では無効にする理由）","④ Apache の server-status（ローカルから）","⑤ webgroup = VIP（10.128.10.100）＋ WEB","⑥ CL01 から www.minato.local","   standby・move・ノードの停止で切り替わる"])},
{id:"odai129",name:"お題 129 Apache → Tomcat → PostgreSQL（Java の 3 層）（配置のみ）",tag:"お題",desc:"お題集のお題 129 の構成です。WEB01（DMZ）・APP01（AP）・DB01（DB）は Rocky Linux 9 を入れた直後です。開発チームから業務アプリ minato-order（/root/minato-order.war）と表を作る SQL（/root/schema.sql）、設定ファイルの見本（/root/app.properties.sample）が APP01 に届いています。WEB01 の Apache を入口に、APP01 の Tomcat、DB01 の PostgreSQL の 3 層で動かし、CL01 から http://www.minato.local/order/ で使えるようにします。DNS01 は名前を引ける DNS サーバーです。",
  build:function(B){ const N=B.net;
    B.dev("router","rt","GW-RT",480,40); B.dev("switch","swd","SW-DMZ",120,200); B.dev("switch","swa","SW-AP",360,200); B.dev("switch","swb","SW-DB",600,200); B.dev("switch","swc","SW-CL",840,200);
    B.dev("server","dns","DNS01",40,370); B.pc("dns","10.129.10.53","255.255.255.0","10.129.10.1");
    B.linux("web","WEB01",200,370,"10.129.10.21","255.255.255.0","10.129.10.1"); B.linux("app","APP01",360,370,"10.129.20.21","255.255.255.0","10.129.20.1"); B.linux("db","DB01",600,370,"10.129.30.11","255.255.255.0","10.129.30.1"); B.linux("cl","CL01",840,370,"10.129.100.50","255.255.255.0","10.129.100.1");
    B.link("rt","GigabitEthernet0/0","swd","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","swa","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/2","swb","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/3","swc","GigabitEthernet0/1");
    B.link("swd","FastEthernet0/1","dns","Ethernet0"); B.link("swd","FastEthernet0/2","web","Ethernet0"); B.link("swa","FastEthernet0/1","app","Ethernet0"); B.link("swb","FastEthernet0/1","db","Ethernet0"); B.link("swc","FastEthernet0/1","cl","Ethernet0");
    B.conf("rt","hostname GW-RT\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description DMZ\n ip address 10.129.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description AP\n ip address 10.129.20.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/2\n description DB\n ip address 10.129.30.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/3\n description CLIENT\n ip address 10.129.100.1 255.255.255.0\n no shutdown\nntp master 3\n");
    B.dnsSrv("dns",[{name:"www.minato.local",ip:"10.129.10.21"},{name:"web01.minato.local",ip:"10.129.10.21"},{name:"app01.minato.local",ip:"10.129.20.21"},{name:"db01.minato.local",ip:"10.129.30.11"},{name:"cl01.minato.local",ip:"10.129.100.50"}]);
    [["web","web01"],["app","app01"],["db","db01"],["cl","cl01"]].forEach(function(x){ B.lxSet(x[0],{host:x[1]+".minato.local"}); N.dev(x[0]).cfg.dns=["10.129.10.53"]; });
    B.lxFile("app","/root/minato-order.war","PK\u0003\u0004 minato-order 1.4.2（Java の業務アプリ。Tomcat の webapps に置くと展開される）\n");
    B.lxFile("app","/root/schema.sql","-- minato-order schema (v1.4)\nCREATE TABLE orders (\n    id    serial PRIMARY KEY,\n    item  text NOT NULL,\n    qty   integer NOT NULL DEFAULT 1\n);\nINSERT INTO orders (item, qty) VALUES ('A4 paper', 10), ('toner', 2), ('stapler', 5);\n");
    B.lxFile("app","/root/app.properties.sample","# minato-order の設定（/etc/minato/app.properties に置く）\ndb.url=jdbc:postgresql://DB_HOST:5432/DB_NAME\ndb.user=DB_USER\ndb.password=DB_PASSWORD\n");
    N.recompute(); },
  notes:odaiNote(-280,40,["お題 129 Java の 3 層","","① DB01：PostgreSQL（appdb・ユーザー app）","   APP01 からだけパスワードで接続できる","② APP01：schema.sql で表を作る（psql）","③ APP01：Tomcat に minato-order.war","   /etc/minato/app.properties（tomcat だけ読める）","④ WEB01：Apache で /order/ を Tomcat へ","   （SELinux の httpd_can_network_connect）","⑤ CL01 から http://www.minato.local/order/","   注文の一覧と追加（POST）ができる"])}
];
TEMPLATES.push.apply(TEMPLATES,ODAI_TPL_P46);
